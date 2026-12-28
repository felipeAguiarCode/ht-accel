import * as THREE from 'three';
import { SKY_SUN, type Atmosphere } from '../../render/atmosphere';
import { hash } from '../../world/common';

const SIZE = 512;
/** Metres of cloud that the height map covers before it repeats. */
const SPAN = 2100;
/** Heights of a sea of cumulus seen from above: round heads of four sizes heaped on each other, tileable. */
function billows(): THREE.DataTexture {
  const heights = new Float32Array(SIZE * SIZE);
  const at = (x: number, y: number) => ((y % SIZE + SIZE) % SIZE) * SIZE + (x % SIZE + SIZE) % SIZE;
  let key = 1;
  // Each size sits on the ones before it, so that small heads crown the large ones.
  for (const [count, from, to] of [[46, 40, 78], [190, 18, 34], [760, 8, 15], [2400, 3.6, 7]] as const) {
    const ground = heights.slice();
    for (let i = 0; i < count; i++) {
      const x = hash(key++) * SIZE, y = hash(key++ * 1.7) * SIZE, r = from + hash(key++ * 2.3) * (to - from);
      const base = ground[at(Math.round(x), Math.round(y))] - r * .34;
      if (from < 18 && base < 9) continue;
      for (let j = Math.ceil(y - r); j <= y + r; j++) for (let k = Math.ceil(x - r); k <= x + r; k++) {
        const d = (k - x) ** 2 + (j - y) ** 2;
        if (d >= r * r) continue;
        const cell = at(k, j);
        heights[cell] = Math.max(heights[cell], base + Math.sqrt(r * r - d) * .82);
      }
    }
  }
  let most = 0;
  for (const height of heights) most = Math.max(most, height);
  const data = new Uint16Array(SIZE * SIZE);
  heights.forEach((height, i) => { data[i] = THREE.DataUtils.toHalfFloat(height / most); });
  const texture = new THREE.DataTexture(data, SIZE, SIZE, THREE.RedFormat, THREE.HalfFloatType);
  texture.name = 'Cloud billows';
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/**
 * The floor of a kingdom in the sky (R403): a sea of clouds that follows the camera, raised by its own height map and
 * lit through like the clouds of the panorama, down to the haze of the horizon.
 */
export function createCloudSea(root: THREE.Group, level: number, height: number) {
  const map = billows();
  const uniforms = {
    uMap: { value: map }, uTime: { value: 0 }, uLevel: { value: level }, uHeight: { value: height }, uCentre: { value: new THREE.Vector2() },
    uFog: { value: new THREE.Color() }, uFogRange: { value: new THREE.Vector2() }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uSun: { value: SKY_SUN },
  };
  const material = new THREE.ShaderMaterial({
    name: 'Sea of clouds', uniforms,
    vertexShader: /* glsl */`
      uniform sampler2D uMap; uniform vec2 uCentre; uniform float uLevel, uHeight, uTime;
      varying vec3 vWorld; varying float vHeight;
      void main() {
        vec2 at = position.xy + uCentre;
        vec2 uv = at / ${SPAN}. + vec2(uTime * .0008, uTime * .0003);
        vHeight = textureLod(uMap, uv, clamp(log2(length(position.xy) / 260.), 0., 4.)).r;
        vWorld = vec3(at.x, uLevel + uHeight * vHeight, at.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; uniform float uTime, uHeight; uniform vec3 uFog, uLit, uShade, uGlow, uSun; uniform vec2 uFogRange;
      varying vec3 vWorld; varying float vHeight;
      void main() {
        vec2 uv = vWorld.xz / ${SPAN}. + vec2(uTime * .0008, uTime * .0003);
        vec3 sight = vWorld - cameraPosition;
        float far = length(sight), step = 1.1 / ${SIZE}. + far * 2.4e-7, metres = step * ${SPAN}.;
        float h = texture2D(uMap, uv).r, dx = texture2D(uMap, uv + vec2(step, 0.)).r - h, dz = texture2D(uMap, uv + vec2(0., step)).r - h;
        vec3 n = normalize(vec3(-dx * uHeight * 2.1, metres, -dz * uHeight * 2.1));
        // The light goes in and comes out all around: the shaded side is blue, never dark, and the crests glow.
        float lit = smoothstep(-.35, .80, dot(n, uSun));
        float mass = textureLod(uMap, uv, 5.).r, open = smoothstep(-.20, .16, h - mass) * .65 + .35 * smoothstep(.08, .6, h);
        float through = pow(max(0., dot(sight / far, uSun)), 5.) * (.3 + .7 * open);
        vec3 color = mix(uShade, uLit, lit * mix(.10, 1., open)) + uGlow * through;
        color = mix(color, uLit, .14 * open);
        float air = max(smoothstep(uFogRange.x * 1.4, uFogRange.y * 2.8, far) * .92, smoothstep(5200., 9000., far));
        gl_FragColor = vec4(mix(color, uFog, air), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  // Rings that widen with the distance: the same detail on screen from the road to the horizon.
  const rings = 74, sectors = 128, positions: number[] = [], indices: number[] = [];
  for (let ring = 0; ring <= rings; ring++) {
    const radius = ring === 0 ? 0 : 26 * (Math.exp(ring * .0795) - 1) * 1.02;
    for (let sector = 0; sector < sectors; sector++) {
      const angle = (sector + (ring % 2) * .5) / sectors * Math.PI * 2;
      positions.push(Math.cos(angle) * radius * 1.0, Math.sin(angle) * radius, 0);
      if (ring < rings) {
        const a = ring * sectors + sector, b = ring * sectors + (sector + 1) % sectors;
        indices.push(a, b, a + sectors, b, b + sectors, a + sectors);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.name = 'Sea of clouds';
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  material.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Sea of clouds';
  mesh.frustumCulled = false;
  root.add(mesh);
  return {
    mesh,
    update(time: number, x: number, z: number) { uniforms.uTime.value = time; uniforms.uCentre.value.set(Math.round(x / 40) * 40, Math.round(z / 40) * 40); },
    setAtmosphere(air: Atmosphere) {
      uniforms.uFog.value.copy(air.fog);
      uniforms.uFogRange.value.set(air.fogNear, air.fogFar);
      uniforms.uLit.value.copy(air.cloud).multiply(air.key).multiplyScalar(.36 * air.keyIntensity);
      uniforms.uShade.value.copy(air.skyHorizon).lerp(air.skyTop, .44).lerp(air.cloud, .16).multiplyScalar(.84);
      uniforms.uGlow.value.copy(air.key).multiplyScalar(.42 * air.sunDisk);
    },
    dispose() { map.dispose(); },
  };
}
