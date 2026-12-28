/**
 * Post-processing for the arcade cel look (high quality only; the light mode renders directly):
 *   scene → volumetric light (half resolution, volumetric.ts) → ink outline (depth Laplacian), with the lit haze laid
 *         over it → sun glare (lens flare ghosts + anamorphic streak)
 *         → bloom → speed blur (radial, edges only) + the slipstream's wind tunnel + dynamic fisheye (barrel, by
 *         speed) → output (tone mapping with the colour grade, sRGB)
 * Built on three's EffectComposer, no extra dependency.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { highSpeedEffect } from './bodyMotion';
import { createPhotoGrade, type PhotoGrade } from './photoGrade';
import { finishFrame } from './colorGrade';
import { immersiveBloom } from './bloom';
import { AIR_COMPOSITE, createVolumetric, type AirFrame, type Volumetric } from './volumetric';

export const POST = {
  ink: { strength: 0.85, low: 0.012, high: 0.03, fadeStart: 90, fadeEnd: 260, color: new THREE.Color('#14102a') },
  bloom: { strength: 0.35, radius: 0.35, threshold: 1.3 },
  /** Haze light (R416): how much of it a pixel already bright turns down. */
  air: { keep: .8 },
  glare: { flare: 0.22, streak: 0.14, color: new THREE.Color('#ffe2a8') },
  /** Radial speed blur: starts at this km/h, full at `full`. */
  // R409: the reference keeps the scenery sharp at 300 km/h and puts the speed on the road (DECK_RUSH in surface.ts).
  speedBlur: { start: 200, full: 330, amount: 0.05 },
  /**
   * Dynamic fisheye: barrel distortion that grows with speed (0 below `start`, `amount` at `full`). The corners
   * stay pinned, so the frame never shows a border; the HUD is DOM and is not distorted.
   */
  fisheye: { start: 270, full: 340, amount: 0.185, blur: 0.016, extraAmount: 0.12, extraBlur: 0.05 },
  /**
   * The slipstream's wind tunnel (R292, NFS Underground 2 style): at full charge a strong radial blur that reaches
   * further in than the speed blur (from `inner` to `outer`, in screen heights from the centre), the edges cooled
   * toward blue (`cool`) and darkened (`darken`). The middle, where the car ahead is, stays sharp.
   */
  draftBlur: { amount: 0.045, inner: 0.12, outer: 0.62, cool: 0.55, darken: 0.22 },
};

import { content } from '../content/catalog';
POST.speedBlur.amount *= content.effects.blur ?? 1;

const VERTEX = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const sceneColor = /* glsl */`
  bool validColor(highp vec4 color) {
    // Test the IEEE exponent directly, including on drivers that optimize out isnan().
    highp uvec4 exponent = floatBitsToUint(color) & uvec4(0x7f800000u);
    return !any(equal(exponent, uvec4(0x7f800000u)));
  }

  vec4 sampleSceneColor(sampler2D frame, vec2 uv) {
    vec4 color = texture2D(frame, uv);
    if (validColor(color)) return color;

    // Keep a bad fragment local before the bloom or speed lens spreads it across the frame.
    ivec2 size = textureSize(frame, 0);
    ivec2 pixel = ivec2(clamp(uv, 0.0, 1.0) * vec2(size));
    vec4 sum = vec4(0.0);
    float count = 0.0;
    for (int i = 0; i < 4; i++) {
      int side = i % 2 == 0 ? -2 : 2;
      ivec2 offset = i < 2 ? ivec2(side, 0) : ivec2(0, side);
      vec4 neighbor = texelFetch(frame, clamp(pixel + offset, ivec2(0), size - 1), 0);
      if (validColor(neighbor)) {
        sum += neighbor;
        count += 1.0;
      }
    }
    return count > 0.0 ? sum / count : vec4(0.0, 0.0, 0.0, 1.0);
  }`;

const InkShader = {
  name: 'InkOutline',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    cameraNear: { value: 0.1 },
    cameraFar: { value: 1000 },
    uStrength: { value: POST.ink.strength },
    uLow: { value: POST.ink.low },
    uHigh: { value: POST.ink.high },
    uFade: { value: new THREE.Vector2(POST.ink.fadeStart, POST.ink.fadeEnd) },
    uInk: { value: POST.ink.color },
    tAir: { value: null as THREE.Texture | null },
    uAir: { value: 0 },
    uKeep: { value: POST.air.keep },
  },
  vertexShader: VERTEX,
  fragmentShader: /* glsl */`
    #include <packing>
    ${sceneColor}
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform vec2 uTexel;
    uniform float cameraNear;
    uniform float cameraFar;
    uniform float uStrength;
    uniform float uLow;
    uniform float uHigh;
    uniform vec2 uFade;
    uniform vec3 uInk;
    uniform float uKeep;
    varying vec2 vUv;
    ${AIR_COMPOSITE}
    float viewDepth(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cameraNear, cameraFar); }
    void main() {
      vec4 color = sampleSceneColor(tDiffuse, vUv);
      float d = viewDepth(vUv);
      float l = viewDepth(vUv - vec2(uTexel.x, 0.0));
      float r = viewDepth(vUv + vec2(uTexel.x, 0.0));
      float u = viewDepth(vUv + vec2(0.0, uTexel.y));
      float b = viewDepth(vUv - vec2(0.0, uTexel.y));
      // Laplacian of view depth, relative to depth: silhouettes and creases ink. That of the inverse depth is zero on any
      // plane, so the smaller of the two keeps a road seen at a grazing angle clean (R402).
      float near = min(min(min(l, r), min(u, b)), d);
      float lap = min(abs(l + r + u + b - 4.0 * d) / max(near, 0.3), abs(1.0 / l + 1.0 / r + 1.0 / u + 1.0 / b - 4.0 / d) * near);
      float ink = smoothstep(uLow, uHigh, lap) * (1.0 - smoothstep(uFade.x, uFade.y, near));
      // R401: alpha below 1 is the share of the pixel the tyre smoke left uncovered (effects.ts).
      color.rgb = mix(color.rgb, uInk, ink * uStrength * clamp(color.a, 0.0, 1.0));
      // The lit haze lies over lines and surfaces alike; what is already bright takes little of it and does not burn out.
      if (uAir > 0.) color.rgb += airLight(vUv, d) * max(vec3(0.), 1. - color.rgb * uKeep);
      gl_FragColor = vec4(color.rgb, 1.0);
    }`,
};

const skyMask = /* glsl */`
  #include <packing>
  uniform sampler2D tDepth;
  uniform float cameraNear;
  uniform float cameraFar;
  uniform vec2 uSun;
  uniform float uOnScreen;
  varying float vDiscVisibility;
  float sky(vec2 uv) {
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
    float z = -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cameraNear, cameraFar);
    return smoothstep(3000.0, 9000.0, z);
  }`;
const GlareShader = {
  name: 'SunGlare',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tDepth: { value: null as THREE.Texture | null },
    cameraNear: { value: 0.1 },
    cameraFar: { value: 1000 },
    uSun: { value: new THREE.Vector2(0.5, 0.5) },
    uOnScreen: { value: 0 },
    uAspect: { value: 16 / 9 },
    uFlare: { value: POST.glare.flare },
    uStreak: { value: POST.glare.streak },
    uColor: { value: POST.glare.color },
  },
  // Every screen pixel used the same 25 depth samples for the sun disc. Compute that
  // value at the three vertices of the fullscreen triangle instead.
  vertexShader: /* glsl */`
    ${skyMask}
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      float disc = 0.0;
      for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) disc += sky(uSun + vec2(float(x), float(y)) * 0.006);
      vDiscVisibility = disc / 25.0 * uOnScreen;
    }`,
  fragmentShader: /* glsl */`
    ${skyMask}
    uniform sampler2D tDiffuse;
    uniform float uAspect;
    uniform float uFlare;
    uniform float uStreak;
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
      vec4 color = texture2D(tDiffuse, vUv);
      if (uOnScreen <= 0.001) { gl_FragColor = color; return; }
      vec2 aspect = vec2(uAspect, 1.0);
      float visible = vDiscVisibility;
      // Lens flare ghosts on the sun → centre axis, a halo and an anamorphic streak through the sun.
      vec2 axis = vec2(0.5) - uSun;
      float flare = 0.0;
      vec3 tint = vec3(0.0);
      for (int i = 0; i < 5; i++) {
        float k = 0.35 + float(i) * 0.42;
        vec2 ghost = uSun + axis * k * 1.6;
        float radius = 0.025 + 0.018 * float(i % 3);
        float dist = length((vUv - ghost) * aspect);
        float ring = 1.0 - smoothstep(radius * 0.6, radius, dist);
        vec3 hue = 0.5 + 0.5 * cos(6.2831 * (float(i) * 0.19 + vec3(0.0, 0.33, 0.67)));
        tint += hue * ring * (0.22 - float(i) * 0.03);
      }
      float haloRadius = length((vUv - (uSun + axis * 0.9)) * aspect);
      float halo = (1.0 - smoothstep(0.28, 0.32, haloRadius)) * smoothstep(0.26, 0.29, haloRadius);
      float streak = exp(-abs(vUv.y - uSun.y) * 140.0) * (1.0 - smoothstep(0.0, 0.6, abs(vUv.x - uSun.x)));
      float core = exp(-length((vUv - uSun) * aspect) * 18.0);
      vec3 glow = uColor * (core * 0.38 * visible + streak * uStreak * visible) + (tint + vec3(halo * 0.08)) * uFlare * visible;
      // Laid over the picture like the bloom (R407): a sky already bright takes little of it and does not burn out.
      color.rgb += glow * max(vec3(0.), 1. - color.rgb * .82);
      gl_FragColor = color;
    }`,
};

const SpeedBlurShader = {
  name: 'SpeedBlur',
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uAmount: { value: 0 },
    uDraft: { value: 0 },
    uFisheye: { value: 0 },
    uLensBlur: { value: 0 },
    uCenter: { value: new THREE.Vector2(0.5, 0.45) },
    uAspect: { value: 16 / 9 },
  },
  vertexShader: VERTEX,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uAmount;
    uniform float uDraft;
    uniform float uFisheye;
    uniform float uLensBlur;
    uniform vec2 uCenter;
    uniform float uAspect;
    varying vec2 vUv;
    #ifdef DIRECT_LENS_OUTPUT
      ${sceneColor}
      #define SPEED_SAMPLE sampleSceneColor
    #else
      #define SPEED_SAMPLE texture2D
    #endif
    void main() {
      // Barrel distortion normalised to the corner: the centre swells, the edges bow, the corners stay put.
      vec2 uv = vUv;
      if (uFisheye > 0.0005) {
        vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
        float corner = 0.25 * (uAspect * uAspect + 1.0);
        float field = dot(p, p) / corner;
        p *= 1.0 - uFisheye * (1.0 - field * field);
        uv = p / vec2(uAspect, 1.0) + 0.5;
      }
      vec2 dir = uv - uCenter;
      float radius = length(dir * vec2(uAspect, 1.0));
      float mask = smoothstep(0.24, 0.78, radius);
      // The slipstream's tunnel (R292) reaches further in than the speed blur, the centre still clear.
      float tunnel = uDraft * smoothstep(${POST.draftBlur.inner.toFixed(3)}, ${POST.draftBlur.outer.toFixed(3)}, radius);
      float amount = uAmount * mask + uLensBlur * smoothstep(0.34, 0.80, radius) + ${POST.draftBlur.amount.toFixed(4)} * tunnel;
      vec4 color = SPEED_SAMPLE(tDiffuse, uv);
      if (amount >= 0.0005) {
        vec2 trail = dir * amount;
        color *= 2.0;
        float weights = 2.0;
        float phase = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        for (int i = 0; i < 12; i++) {
          float t = (float(i) + phase) / 12.0;
          float weight = 1.0 - t * 0.65;
          color += SPEED_SAMPLE(tDiffuse, uv + trail * t) * weight;
          weights += weight;
        }
        color /= weights;
      }
      // Cold and a little darker toward the edges, with the charge.
      color.rgb = mix(color.rgb, color.rgb * vec3(0.78, 0.9, 1.08), tunnel * ${POST.draftBlur.cool.toFixed(3)});
      color.rgb *= 1.0 - ${POST.draftBlur.darken.toFixed(3)} * tunnel * tunnel;
      gl_FragColor = color;
      #ifdef DIRECT_LENS_OUTPUT
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      #endif
    }`,
};

export function speedLensIntensity(speedKmh: number): number {
  return THREE.MathUtils.smoothstep(speedKmh, POST.fisheye.start, POST.fisheye.full);
}

function setSpeedLens(uniforms: typeof SpeedBlurShader.uniforms, speedKmh: number, scale: number): void {
  const lens = speedLensIntensity(speedKmh);
  const fast = highSpeedEffect(speedKmh);
  uniforms.uFisheye.value = (POST.fisheye.amount * lens + POST.fisheye.extraAmount * fast) * scale;
  uniforms.uLensBlur.value = (POST.fisheye.blur * lens + POST.fisheye.extraBlur * fast) * scale;
}

/**
 * Sun occlusion probe: the share of a small disc around the sun that sees the sky (scene depth), written to a
 * 1×1 target and read back asynchronously. The lens flare overlay (render/sunFlare.ts) fades with it.
 */
const SunProbeShader = {
  uniforms: {
    tDepth: { value: null as THREE.Texture | null },
    uSun: { value: new THREE.Vector2(0.5, 0.5) },
    uRadius: { value: new THREE.Vector2(0.01, 0.018) },
    cameraNear: { value: 0.1 },
    cameraFar: { value: 1000 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    #include <packing>
    uniform sampler2D tDepth;
    uniform vec2 uSun;
    uniform vec2 uRadius;
    uniform float cameraNear;
    uniform float cameraFar;
    void main() {
      float visible = 0.0;
      for (int x = -3; x <= 3; x++) for (int y = -3; y <= 3; y++) {
        vec2 uv = uSun + vec2(float(x), float(y)) / 3.0 * uRadius;
        float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
        float z = -perspectiveDepthToViewZ(texture2D(tDepth, clamp(uv, 0.0, 1.0)).x, cameraNear, cameraFar);
        visible += inside * smoothstep(3000.0, 9000.0, z);
      }
      gl_FragColor = vec4(vec3(visible / 49.0), 1.0);
    }
  `,
};

export interface PostFrame {
  speedKmh: number;
  photo?: PhotoGrade;
  /** World direction toward the sun disc (the moon at night). */
  sunDirection: THREE.Vector3;
  /** Glare scale (1 = POST.glare), tint, and bloom for the time of day. */
  glare?: number;
  glareColor?: THREE.Color;
  bloomStrength?: number;
  bloomThreshold?: number;
  /** Scale of the speed fisheye (1 on the chase cameras, less from the bumper; speedKmh is 0 in menus). */
  fisheye?: number;
  /** Extra share of the speed blur (two-wheel driving adds a touch); 0 when absent. Centre stays clear. */
  blurBoost?: number;
  /** The slipstream's charge 0..1 (R292): the wind tunnel; 0 when absent. */
  draft?: number;
  /**
   * Read the sun's occlusion back (the daytime lens flare needs it); off at night (R293). The read back waits for the
   * GPU to finish the frame in Chrome: every third frame it took a third of the CPU time at night for nothing.
   */
  probe?: boolean;
  /** The haze over the course and its lights (R416); absent in the studios. */
  air?: AirFrame;
}

export interface PostPipeline {
  warm(quality: 'high' | 'low', air?: AirFrame): void;
  /** Draws the casters of the beams once, for their programs (R416). */
  primeAir(air: AirFrame): void;
  /** The lit haze by itself (tests). */
  readonly volumetric: Volumetric;
  /** The course changed: the wide shadow map of the beams is drawn anew. */
  resetAir(): void;
  render(frame: PostFrame): void;
  renderSpeedLens(speedKmh: number, scale: number): boolean;
  /** 0..1: how much of the sun disc is unoccluded (read back a frame or two late; 0 when off screen). */
  readonly sunVisibility: number;
  setSize(width: number, height: number, pixelRatio: number): void;
  /** R293: the scene target's multisampling (the governor drops it on its last steps); rebuilt only on a change. */
  setSamples(samples: number): void;
  dispose(): void;
}

export function createPost(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera): PostPipeline {
  const size = renderer.getSize(new THREE.Vector2());
  const ratio = renderer.getPixelRatio();
  // The scene renders into its own multisampled target with a depth texture; the composer chain starts from
  // it (its own buffers have no depth, so the depth texture is never attached while it is sampled).
  const sceneTarget = new THREE.WebGLRenderTarget(size.x * ratio, size.y * ratio, {
    type: THREE.HalfFloatType,
    samples: 4,
    depthTexture: new THREE.DepthTexture(size.x * ratio, size.y * ratio, THREE.UnsignedIntType),
  });
  const chainTarget = new THREE.WebGLRenderTarget(size.x * ratio, size.y * ratio, { type: THREE.HalfFloatType, depthBuffer: false });
  const composer = new EffectComposer(renderer, chainTarget);
  // textureID 'tSource' does not exist: the ink pass reads the scene target set below, not the read buffer.
  const ink = new ShaderPass(InkShader, 'tSource');
  ink.uniforms.tDiffuse.value = sceneTarget.texture;
  ink.uniforms.tDepth.value = sceneTarget.depthTexture;
  const volumetric = createVolumetric(renderer, scene);
  volumetric.setSize(size.x * ratio, size.y * ratio);
  ink.uniforms.tAir.value = volumetric.texture;
  const glare = new ShaderPass(GlareShader);
  glare.uniforms.tDepth.value = sceneTarget.depthTexture;
  const bloom = immersiveBloom(new UnrealBloomPass(new THREE.Vector2(size.x, size.y), POST.bloom.strength, POST.bloom.radius, POST.bloom.threshold));
  const speed = new ShaderPass(SpeedBlurShader);
  let speedTarget: THREE.WebGLRenderTarget | undefined;
  let speedQuad: FullScreenQuad | undefined;
  const speedMaterial = new THREE.ShaderMaterial({
    ...SpeedBlurShader, uniforms: THREE.UniformsUtils.clone(SpeedBlurShader.uniforms),
    defines: { DIRECT_LENS_OUTPUT: 1 }, depthTest: false, depthWrite: false,
  });
  const speedSize = new THREE.Vector2();
  composer.addPass(ink);
  composer.addPass(glare);
  composer.addPass(bloom);
  composer.addPass(speed);
  const photo = createPhotoGrade(sceneTarget.depthTexture);
  composer.addPass(photo.pass);
  composer.addPass(finishFrame(new OutputPass()));
  const sunPoint = new THREE.Vector3();
  const toSun = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const probeTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false });
  const probeMaterial = new THREE.ShaderMaterial({ ...SunProbeShader, uniforms: THREE.UniformsUtils.clone(SunProbeShader.uniforms), depthTest: false, depthWrite: false });
  probeMaterial.uniforms.tDepth.value = sceneTarget.depthTexture;
  const probeQuad = new FullScreenQuad(probeMaterial);
  const probePixel = new Uint8Array(4);
  let probePending = false;
  let probeFrame = 0;
  let sunVisibility = 0;

  /** Every third frame while the sun is on screen: occlusion around it, read back without stalling. */
  function probeSun(onScreen: boolean): void {
    if (!onScreen) { sunVisibility = 0; return; }
    if (probePending || (probeFrame++ % 3) !== 0) return;
    probeMaterial.uniforms.uSun.value.copy(glare.uniforms.uSun.value);
    probeMaterial.uniforms.uRadius.value.set(0.012 / camera.aspect, 0.012);
    probeMaterial.uniforms.cameraNear.value = camera.near;
    probeMaterial.uniforms.cameraFar.value = camera.far;
    renderer.setRenderTarget(probeTarget);
    probeQuad.render(renderer);
    renderer.setRenderTarget(null);
    probePending = true;
    renderer.readRenderTargetPixelsAsync(probeTarget, 0, 0, 1, 1, probePixel)
      .then(() => { sunVisibility = probePixel[0] / 255; })
      .catch(() => { sunVisibility = 0; })
      .finally(() => { probePending = false; });
    // three leaves its pixel-pack buffer bound while the read is in flight, which breaks any synchronous
    // readPixels in the meantime (the car thumbnails came out blank). It binds it again itself to collect the data.
    const gl = renderer.getContext() as WebGL2RenderingContext;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  }

  return {
    volumetric,
    primeAir(air) { volumetric.reset(); volumetric.render(air, camera, sceneTarget.depthTexture!); volumetric.reset(); },
    resetAir() { volumetric.reset(); },
    warm(quality, air) {
      // The glare and speed passes can stay off for an entire countdown. Create their programs
      // while the loading screen covers the canvas, before the sun or a slipstream comes into view.
      if (quality === 'low') { this.renderSpeedLens(POST.fisheye.full, 1); return; }
      photo.pass.enabled = false;
      glare.enabled = speed.enabled = true;
      const previous = renderer.getRenderTarget();
      try {
        renderer.setRenderTarget(sceneTarget);
        renderer.render(scene, camera);
        if (air) volumetric.render(air, camera, sceneTarget.depthTexture!);
        ink.uniforms.uAir.value = air ? 1 : 0;
        renderer.setRenderTarget(probeTarget);
        probeQuad.render(renderer);
        renderer.setRenderTarget(null);
        composer.render();
      } finally { renderer.setRenderTarget(previous); }
    },
    get sunVisibility() { return sunVisibility; },
    render(frame) {
      photo.update(frame.photo, camera, sceneTarget.width, sceneTarget.height);
      for (const pass of [ink, glare]) {
        pass.uniforms.cameraNear.value = camera.near;
        pass.uniforms.cameraFar.value = camera.far;
      }
      // Whole pixels: at a half (ULTRA on a 720p window) the two sides are read at different distances, and a flat road inks.
      const scale = Math.max(1, Math.round(sceneTarget.height / 720));
      ink.uniforms.uTexel.value.set(scale / sceneTarget.width, scale / sceneTarget.height);
      // Sun on screen?
      camera.getWorldDirection(forward);
      toSun.copy(frame.sunDirection).normalize();
      const facing = forward.dot(toSun);
      sunPoint.copy(camera.position).addScaledVector(toSun, 1000).project(camera);
      const inside = Math.abs(sunPoint.x) < 1.25 && Math.abs(sunPoint.y) < 1.25 && facing > 0;
      glare.uniforms.uSun.value.set(sunPoint.x * 0.5 + 0.5, sunPoint.y * 0.5 + 0.5);
      glare.uniforms.uOnScreen.value = inside ? THREE.MathUtils.smoothstep(facing, 0.35, 0.8) * (1 - THREE.MathUtils.smoothstep(Math.max(Math.abs(sunPoint.x), Math.abs(sunPoint.y)), 0.9, 1.25)) : 0;
      glare.uniforms.uAspect.value = camera.aspect;
      const glareScale = frame.glare ?? 1;
      glare.uniforms.uFlare.value = POST.glare.flare * glareScale;
      glare.uniforms.uStreak.value = POST.glare.streak * glareScale;
      glare.uniforms.uColor.value.copy(frame.glareColor ?? POST.glare.color);
      if (glareScale <= 0.001) glare.uniforms.uOnScreen.value = 0;
      glare.enabled = glare.uniforms.uOnScreen.value > 0.001;
      bloom.strength = frame.bloomStrength ?? POST.bloom.strength;
      bloom.threshold = frame.bloomThreshold ?? POST.bloom.threshold;
      speed.uniforms.uAspect.value = camera.aspect;
      speed.uniforms.uAmount.value = POST.speedBlur.amount * THREE.MathUtils.smoothstep(frame.speedKmh, POST.speedBlur.start, POST.speedBlur.full) * (1 + Math.min(0.3, frame.blurBoost ?? 0));
      speed.uniforms.uDraft.value = Math.min(1, Math.max(0, frame.draft ?? 0));
      setSpeedLens(speed.uniforms as typeof SpeedBlurShader.uniforms, frame.speedKmh, frame.fisheye ?? 1);
      speed.enabled = speed.uniforms.uAmount.value > 0 || speed.uniforms.uDraft.value > 0 || speed.uniforms.uFisheye.value > 0;
      renderer.setRenderTarget(sceneTarget);
      renderer.render(scene, camera);
      ink.uniforms.uAir.value = frame.air ? 1 : 0;
      if (frame.air) volumetric.render(frame.air, camera, sceneTarget.depthTexture!);
      renderer.setRenderTarget(null);
      probeSun(frame.probe !== false && inside && glare.uniforms.uOnScreen.value > 0.001);
      composer.render();
    },
    renderSpeedLens(speedKmh, scale) {
      if (speedKmh <= POST.speedBlur.start) return false;
      renderer.getDrawingBufferSize(speedSize);
      speedTarget ??= new THREE.WebGLRenderTarget(speedSize.x, speedSize.y, { type: THREE.HalfFloatType });
      speedQuad ??= new FullScreenQuad(speedMaterial);
      speedTarget.setSize(speedSize.x, speedSize.y);
      speedMaterial.uniforms.tDiffuse.value = speedTarget.texture;
      speedMaterial.uniforms.uAspect.value = camera.aspect;
      speedMaterial.uniforms.uAmount.value = POST.speedBlur.amount * THREE.MathUtils.smoothstep(speedKmh, POST.speedBlur.start, POST.speedBlur.full);
      setSpeedLens(speedMaterial.uniforms as typeof SpeedBlurShader.uniforms, speedKmh, scale);
      renderer.setRenderTarget(speedTarget);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      speedQuad.render(renderer);
      return true;
    },
    setSamples(samples) {
      if (sceneTarget.samples === samples) return;
      sceneTarget.samples = samples;
      // three rebuilds the framebuffers (and the depth texture) on the next use of a disposed target.
      sceneTarget.dispose();
    },
    setSize(width, height, pixelRatio) {
      sceneTarget.setSize(Math.round(width * pixelRatio), Math.round(height * pixelRatio));
      volumetric.setSize(sceneTarget.width, sceneTarget.height);
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
      bloom.resolution.set(width, height);
    },
    dispose() {
      composer.dispose();
      volumetric.dispose();
      photo.pass.dispose();
      probeQuad.dispose();
      probeMaterial.dispose();
      probeTarget.dispose();
      sceneTarget.dispose();
      chainTarget.dispose();
      bloom.dispose();
      speedQuad?.dispose();
      speedMaterial.dispose();
      speedTarget?.dispose();
    },
  };
}
