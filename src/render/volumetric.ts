/**
 * Volumetric light (R416): the haze over the course receives the light of the sun, of the lava and of the lamps, and the
 * things that stand in the way cut beams out of it. At half resolution a ray is walked from the camera to what the
 * pixel shows; at each step the sun's visibility is read from two shadow maps: the fine one around the car that the
 * scene already draws, and a wide one of its own (`shafts`), drawn again only when the car has moved on. Lamps are
 * added in closed form, without steps. A blur that respects the depth removes the pattern of the steps, and the ink
 * pass (post.ts) lays the result over the full picture.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { AirLight } from './airLights';

export const VOLUMETRIC = {
  /** Steps along a ray, and how far it is walked (m). */
  steps: 20, reach: 340,
  /** Half width of the wide shadow map (m), its texels, how far ahead of the car it is centred and how far the car moves before it is drawn again. */
  extent: 215, texels: 1024, ahead: 120, refresh: 26,
  /** How far toward the sun a thing can stand and still cast a beam (m). */
  tall: 760,
  /** Strength of the sun's beams, of the lamps and of the headlamps. */
  sun: 1.5, lamps: 1, headlamps: 9,
  /** Forward scattering of the haze, and the share scattered evenly. */
  forward: .64, even: .36,
  /** Sunlight between the clouds: the dim and the bright patches of the air. */
  gaps: new THREE.Vector2(.12, 2),
  /** How early strong light in the haze is held back. */
  hold: 1.15,
};
/** Lamps in the air at once. */
export const AIR_LIGHTS = 14;
/** Layers of what casts beams: solid things, and the crowns of the trees (cut out by their picture). */
export const SHAFT_LAYER = 5, LEAF_LAYER = 6;
/** The picture of the crowns of the circuit on show. */
export const leafPicture = { value: null as THREE.Texture | null };

export interface AirFrame {
  sun: THREE.DirectionalLight;
  /** Toward the sun (unit). */
  direction: THREE.Vector3;
  /** Light of the sun in the haze (colour × strength). */
  color: THREE.Color;
  /** Haze: share of the light scattered per metre at the ground, height of the ground (m) and metres to a third of it. */
  density: number;
  ground: number;
  height: number;
  /** Where the car is and where it goes (the wide shadow map follows it). */
  centre: THREE.Vector3;
  forward: THREE.Vector3;
  time: number;
  lights: readonly AirLight[];
  /** The headlamps at night: place, direction and strength (0: off). */
  headlamp: { position: THREE.Vector3; direction: THREE.Vector3; strength: number };
}

/** Light an even haze scatters toward the eye from a point lamp along a ray: ∫ dt / (d² + (t − b)²) from 0 to `end`. */
export function lampInHaze(distance: number, along: number, end: number): number {
  return (Math.atan((end - along) / distance) + Math.atan(along / distance)) / distance;
}

const VERTEX = /* glsl */`
  varying vec2 vUv;
  varying vec3 vRay;
  uniform mat4 uUnproject;
  uniform vec3 uEye;
  void main() {
    vUv = uv;
    // The ray of the pixel, as long as one metre of depth.
    vec4 far = uUnproject * vec4(position.xy, 1., 1.);
    vRay = far.xyz / far.w - uEye;
    gl_Position = vec4(position.xy, 0., 1.);
  }`;

const MARCH = /* glsl */`
  #include <packing>
  precision highp sampler2DShadow;
  varying vec2 vUv;
  varying vec3 vRay;
  uniform sampler2D tDepth;
  uniform sampler2DShadow tNear, tShafts;
  uniform mat4 uNearMatrix, uShaftMatrix;
  uniform float cameraNear, cameraFar, uTime, uReach;
  uniform vec2 uHasMap;
  uniform vec3 uEye, uForward, uSunDir, uSunColor;
  uniform vec4 uHaze;   // density, ground, 1 / height, evenly scattered share
  uniform vec4 uLamps[AIR_LIGHTS];      // place and radius
  uniform vec3 uLampColors[AIR_LIGHTS];
  uniform int uLampCount;
  uniform vec4 uHeadPlace;  // place and strength
  uniform vec3 uHeadDir, uAcross, uUpward;
  uniform vec2 uGaps;

  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float patches(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
  }
  // The clouds let the sun through in places: seen from the sun, bright and dim patches that drift, in the air long beams.
  float gaps(vec3 p) {
    vec2 at = vec2(dot(p, uAcross), dot(p, uUpward));
    float open = patches(at / 41. + uTime * .012) * .62 + patches(at / 14.5 - uTime * .021) * .38;
    return mix(uGaps.x, uGaps.y, smoothstep(.36, .66, open));
  }
  float haze(float y) { return uHaze.x * exp(-max(y - uHaze.y, 0.) * uHaze.z); }

  float lit(vec3 p) {
    float light = 1.;
    if (uHasMap.y > 0.) {
      vec3 at = (uShaftMatrix * vec4(p, 1.)).xyz;
      vec2 side = abs(at.xy - .5);
      // Outside the wide map the haze is lit evenly; the change is spread over its rim.
      float inside = 1. - smoothstep(.42, .5, max(side.x, side.y));
      if (inside > 0.) light = mix(.82, texture(tShafts, vec3(at.xy, at.z - .0012)), inside);
      else light = .82;
    }
    if (uHasMap.x > 0.) {
      vec3 at = (uNearMatrix * vec4(p, 1.)).xyz;
      vec2 side = abs(at.xy - .5);
      if (max(side.x, side.y) < .5 && at.z < 1.) light = min(light, texture(tNear, vec3(at.xy, at.z - .001)));
    }
    return light;
  }

  void main() {
    float depth = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, cameraNear, cameraFar);
    vec3 ray = vRay / max(dot(vRay, uForward), 1e-4);
    float stretch = length(ray);
    vec3 dir = ray / stretch;
    float whole = depth * stretch, end = min(whole, uReach);
    // A 4 × 4 pattern of starts: the blur averages exactly one of each.
    ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
    int order = ((cell.x ^ cell.y) & 1) * 8 + (cell.y & 1) * 4 + (((cell.x ^ cell.y) >> 1) & 1) * 2 + ((cell.y >> 1) & 1);
    float jitter = (float(order) + .5) / 16.;

    float toSun = dot(dir, uSunDir), g = ${VOLUMETRIC.forward.toFixed(3)};
    float phase = mix((1. - g * g) / pow(1. + g * g - 2. * g * toSun, 1.5), 1., uHaze.w) * .0795775;
    float seen = 1., beams = 0., head = 0., before = 0.;
    for (int i = 0; i < ${VOLUMETRIC.steps}; i++) {
      float x = (float(i) + 1.) / ${VOLUMETRIC.steps.toFixed(1)}, next = end * x * sqrt(x), stride = next - before;
      vec3 p = uEye + dir * (before + stride * jitter);
      float share = haze(p.y) * stride;
      beams += seen * share * lit(p) * gaps(p);
      if (uHeadPlace.w > 0.) {
        vec3 from = p - uHeadPlace.xyz; float far = length(from), cone = dot(from, uHeadDir) / max(far, .01);
        head += seen * share * smoothstep(.945, .995, cone) * smoothstep(.3, 2., far) / (1. + far * far * .012);
      }
      seen *= exp(-share);
      before = next;
    }
    vec3 light = uSunColor * phase * beams + vec3(.92, .96, 1.) * uHeadPlace.w * head;
    for (int i = 0; i < AIR_LIGHTS; i++) {
      if (i >= uLampCount) break;
      vec3 to = uLamps[i].xyz - uEye;
      float along = dot(to, dir), apart = length(to - dir * along), radius = uLamps[i].w;
      if (apart > radius) continue;
      float near = max(apart, radius * .05), window = 1. - apart * apart / (radius * radius);
      light += uLampColors[i] * window * window * (atan((whole - along) / near) + atan(along / near)) / near;
    }
    // Held back before it covers the picture, with its hue kept.
    light /= 1. + ${VOLUMETRIC.hold.toFixed(2)} * max(light.r, max(light.g, light.b));
    gl_FragColor = vec4(light, min(depth, 4000.));
  }`;

const BLUR = /* glsl */`
  varying vec2 vUv;
  uniform sampler2D tAir;
  void main() {
    ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(tAir, 0) - 1;
    vec4 here = texelFetch(tAir, at, 0);
    vec3 sum = vec3(0.); float weight = 0.;
    for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) {
      vec4 other = texelFetch(tAir, clamp(at + ivec2(x, y), ivec2(0), last), 0);
      float w = max(1. - abs(other.a - here.a) / (.6 + here.a * .09), .0001);
      sum += other.rgb * w; weight += w;
    }
    gl_FragColor = vec4(sum / weight, here.a);
  }`;

/** For the full picture (post.ts): the haze light at a pixel, taken from the texels of the half picture at its own depth. */
export const AIR_COMPOSITE = /* glsl */`
  uniform sampler2D tAir;
  uniform float uAir;
  vec3 airLight(vec2 uv, float depth) {
    vec2 size = vec2(textureSize(tAir, 0)), at = uv * size - .5, f = fract(at);
    ivec2 base = ivec2(floor(at)), last = ivec2(size) - 1;
    vec3 sum = vec3(0.); float weight = 0.;
    for (int i = 0; i < 4; i++) {
      ivec2 step = ivec2(i & 1, i >> 1);
      vec4 texel = texelFetch(tAir, clamp(base + step, ivec2(0), last), 0);
      vec2 side = mix(1. - f, f, vec2(step));
      float w = side.x * side.y / (.02 + abs(texel.a - min(depth, 4000.)) / max(depth, 1.)) + 1e-5;
      sum += texel.rgb * w; weight += w;
    }
    return sum / weight * uAir;
  }`;

export interface Volumetric {
  readonly texture: THREE.Texture;
  setSize(width: number, height: number): void;
  /** Works out the light in the haze for the frame whose depth is given. */
  render(frame: AirFrame, camera: THREE.PerspectiveCamera, depth: THREE.Texture): void;
  /** Draws the wide map again on the next frame (another circuit, or the car was put somewhere else). */
  reset(): void;
  /** Times the wide map was drawn and the pictures of each step (tests). */
  readonly drawn: number;
  readonly targets: Record<'marched' | 'smooth' | 'shafts', THREE.WebGLRenderTarget>;
  dispose(): void;
}

export function createVolumetric(renderer: THREE.WebGLRenderer, scene: THREE.Scene): Volumetric {
  const target = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const marched = target(), smooth = target();
  marched.texture.name = 'Haze light (steps)';
  smooth.texture.name = 'Haze light';
  const shaftDepth = new THREE.DepthTexture(VOLUMETRIC.texels, VOLUMETRIC.texels, THREE.UnsignedIntType);
  shaftDepth.compareFunction = THREE.LessEqualCompare;
  shaftDepth.minFilter = shaftDepth.magFilter = THREE.LinearFilter;
  shaftDepth.name = 'Wide shadow map of the beams';
  const shafts = new THREE.WebGLRenderTarget(VOLUMETRIC.texels, VOLUMETRIC.texels, { format: THREE.RedFormat, type: THREE.UnsignedByteType, depthTexture: shaftDepth });
  const { extent } = VOLUMETRIC;
  const view = new THREE.OrthographicCamera(-extent, extent, extent, -extent, 1, VOLUMETRIC.tall * 2);
  const solid = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, fog: false });
  solid.name = 'Beam caster';
  const leaves = new THREE.ShaderMaterial({
    name: 'Beam caster (crowns)', side: THREE.DoubleSide, colorWrite: false,
    uniforms: { map: leafPicture, uSide: { value: new THREE.Vector2(1, 0) } },
    // The quads of vegetation.ts: a crown that turns to the camera turns to the sun here.
    vertexShader: /* glsl */`
      attribute vec4 vegetationShape;
      uniform vec2 uSide;
      varying vec2 vUv;
      void main() {
        vec3 p = position;
        if (vegetationShape.z != 0.) p.xz = vegetationShape.xy + uSide * vegetationShape.z;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map;
      varying vec2 vUv;
      void main() { if (texture2D(map, vUv).a < .43) discard; gl_FragColor = vec4(1.); }`,
  });
  const uniforms = {
    tDepth: { value: null as THREE.Texture | null }, tNear: { value: null as THREE.Texture | null }, tShafts: { value: shaftDepth as THREE.Texture },
    uNearMatrix: { value: new THREE.Matrix4() }, uShaftMatrix: { value: new THREE.Matrix4() }, uHasMap: { value: new THREE.Vector2() },
    cameraNear: { value: .1 }, cameraFar: { value: 1000 }, uTime: { value: 0 }, uReach: { value: VOLUMETRIC.reach },
    uUnproject: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uForward: { value: new THREE.Vector3() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() }, uHaze: { value: new THREE.Vector4() },
    uLamps: { value: Array.from({ length: AIR_LIGHTS }, () => new THREE.Vector4()) },
    uLampColors: { value: Array.from({ length: AIR_LIGHTS }, () => new THREE.Color()) }, uLampCount: { value: 0 },
    uAcross: { value: new THREE.Vector3(1, 0, 0) }, uUpward: { value: new THREE.Vector3(0, 1, 0) }, uGaps: { value: VOLUMETRIC.gaps },
    uHeadPlace: { value: new THREE.Vector4() }, uHeadDir: { value: new THREE.Vector3(0, 0, 1) },
  };
  const march = new FullScreenQuad(new THREE.ShaderMaterial({
    name: 'Volumetric light', uniforms, defines: { AIR_LIGHTS }, vertexShader: VERTEX, fragmentShader: MARCH, depthTest: false, depthWrite: false, toneMapped: false,
  }));
  const blur = new FullScreenQuad(new THREE.ShaderMaterial({
    name: 'Volumetric light blur', uniforms: { tAir: { value: marched.texture } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: BLUR, depthTest: false, depthWrite: false, toneMapped: false,
  }));

  const centre = new THREE.Vector3(), drawnAt = new THREE.Vector3(Infinity, 0, 0), across = new THREE.Vector3(), upward = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  let drawn = 0;
  // The things of the scene under a scene of their own. The camera of this map sees no lamp, and three.js keeps the
  // lamps it last saw per scene: drawn as the race's scene, the next frame picked the program of every material again,
  // and the car's shadow asked for programs without lamps that nothing had prepared (8 s frozen at a start).
  const casters = new THREE.Scene();
  casters.matrixWorldAutoUpdate = false;

  function drawShafts(frame: AirFrame): void {
    centre.copy(frame.centre).addScaledVector(frame.forward, VOLUMETRIC.ahead);
    if (centre.distanceToSquared(drawnAt) < VOLUMETRIC.refresh ** 2) return;
    drawnAt.copy(centre);
    drawn++;
    // Whole texels, so that the edge of a beam stays where it is when the map is drawn again.
    const texel = extent * 2 / VOLUMETRIC.texels, u = centre.dot(across), v = centre.dot(upward);
    centre.addScaledVector(across, Math.round(u / texel) * texel - u).addScaledVector(upward, Math.round(v / texel) * texel - v);
    view.position.copy(centre).addScaledVector(frame.direction, VOLUMETRIC.tall);
    view.up.copy(upward);
    view.lookAt(centre);
    view.updateMatrixWorld();
    uniforms.uShaftMatrix.value.multiplyMatrices(bias, view.projectionMatrix).multiply(view.matrixWorldInverse);
    leaves.uniforms.uSide.value.set(across.x, across.z).normalize();
    const { autoClear } = renderer;
    casters.children = scene.children;
    try {
      renderer.setRenderTarget(shafts);
      casters.overrideMaterial = solid;
      view.layers.set(SHAFT_LAYER);
      renderer.autoClear = true;
      renderer.render(casters, view);
      if (leafPicture.value) {
        casters.overrideMaterial = leaves;
        view.layers.set(LEAF_LAYER);
        renderer.autoClear = false;
        renderer.render(casters, view);
      }
    } finally {
      casters.children = [];
      renderer.autoClear = autoClear;
    }
  }

  const eye = new THREE.Vector3(), forward = new THREE.Vector3(), to = new THREE.Vector3();
  function pickLamps(lights: readonly AirLight[]): void {
    let count = 0;
    for (const light of lights) {
      to.subVectors(light.position, eye);
      const ahead = to.dot(forward), far = to.length();
      if (far > light.carry || ahead < -light.radius) continue;
      // It comes in from afar and goes out behind the camera little by little.
      const share = THREE.MathUtils.smoothstep(light.carry - far, 0, light.carry * .35) * THREE.MathUtils.smoothstep(ahead, -light.radius, light.radius * .3);
      if (share <= .002) continue;
      const slot = count < AIR_LIGHTS ? count++ : -1;
      if (slot < 0) break;
      uniforms.uLamps.value[slot].set(light.position.x, light.position.y, light.position.z, light.radius);
      uniforms.uLampColors.value[slot].copy(light.color).multiplyScalar(light.power * share * VOLUMETRIC.lamps);
    }
    uniforms.uLampCount.value = count;
  }

  return {
    get texture() { return smooth.texture; },
    get drawn() { return drawn; },
    targets: { marched, smooth, shafts },
    setSize(width, height) {
      const w = Math.max(1, Math.ceil(width / 2)), h = Math.max(1, Math.ceil(height / 2));
      marched.setSize(w, h);
      smooth.setSize(w, h);
    },
    render(frame, camera, depth) {
      const previous = renderer.getRenderTarget();
      camera.getWorldPosition(eye);
      camera.getWorldDirection(forward);
      const strength = Math.max(frame.color.r, frame.color.g, frame.color.b) * VOLUMETRIC.sun;
      across.crossVectors(UP, frame.direction).normalize();
      upward.crossVectors(frame.direction, across).normalize();
      if (strength > .001) drawShafts(frame);
      const near = frame.sun.castShadow ? frame.sun.shadow.map?.depthTexture ?? null : null;
      uniforms.tNear.value = near;
      uniforms.uHasMap.value.set(near && renderer.shadowMap.enabled ? 1 : 0, strength > .001 ? 1 : 0);
      uniforms.uNearMatrix.value.copy(frame.sun.shadow.matrix);
      uniforms.tDepth.value = depth;
      uniforms.cameraNear.value = camera.near;
      uniforms.cameraFar.value = camera.far;
      uniforms.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      uniforms.uEye.value.copy(eye);
      uniforms.uForward.value.copy(forward);
      uniforms.uTime.value = frame.time % 4000;
      uniforms.uReach.value = VOLUMETRIC.reach;
      uniforms.uSunDir.value.copy(frame.direction);
      uniforms.uAcross.value.copy(across);
      uniforms.uUpward.value.copy(upward);
      uniforms.uSunColor.value.copy(frame.color).multiplyScalar(VOLUMETRIC.sun);
      uniforms.uHaze.value.set(frame.density, frame.ground, 1 / Math.max(1, frame.height), VOLUMETRIC.even);
      uniforms.uHeadPlace.value.set(frame.headlamp.position.x, frame.headlamp.position.y, frame.headlamp.position.z, frame.headlamp.strength * VOLUMETRIC.headlamps);
      uniforms.uHeadDir.value.copy(frame.headlamp.direction);
      pickLamps(frame.lights);
      renderer.setRenderTarget(marched);
      march.render(renderer);
      renderer.setRenderTarget(smooth);
      blur.render(renderer);
      renderer.setRenderTarget(previous);
    },
    reset() { drawnAt.set(Infinity, 0, 0); },
    dispose() {
      for (const quad of [march, blur]) { (quad.material as THREE.Material).dispose(); quad.dispose(); }
      marched.dispose();
      smooth.dispose();
      shafts.dispose();
      shaftDepth.dispose();
      solid.dispose();
      leaves.dispose();
    },
  };
}
