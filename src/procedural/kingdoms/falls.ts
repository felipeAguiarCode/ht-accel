import * as THREE from 'three';
import type { Atmosphere } from '../../render/atmosphere';
import { canvasTexture, hash } from '../../world/common';

/** A sheet of water (or of ice) that leaves the top of a wall: its lip, the way it faces and where it lands. */
export interface Fall { x: number; z: number; nx: number; nz: number; top: number; bottom: number; width: number; seed: number }

const COLUMNS = 7, ROWS = 12;

/** The sheets of a stretch in one mesh: over the lip, out in an arc and down. UV: across, metres fallen; `fall`: width, seed. */
export function fallGeometry(falls: readonly Fall[]): THREE.BufferGeometry {
  const positions: number[] = [], uvs: number[] = [], extra: number[] = [], indices: number[] = [];
  for (const { x, z, nx, nz, top, bottom, width, seed } of falls) {
    const first = positions.length / 3, drop = top - bottom;
    const reach = 3.2 + Math.sqrt(drop) * .62;
    for (let row = 0; row <= ROWS; row++) {
      const t = row / ROWS, down = row < 2 ? 0 : (t - 2 / ROWS) / (1 - 2 / ROWS);
      const out = row === 0 ? -9 : row === 1 ? -1.5 : reach * Math.sqrt(down) + 1;
      const spread = 1 + .14 * down;
      for (let column = 0; column <= COLUMNS; column++) {
        const u = column / COLUMNS, side = (u - .5) * width * spread;
        const bow = (1 - (2 * u - 1) ** 2) * 1.5 + (hash(seed + column * 3.1) - .5) * 1.4;
        positions.push(x + nx * (out + bow) - nz * side, top + (row < 2 ? .5 : 0) - drop * down, z + nz * (out + bow) + nx * side);
        uvs.push(u, drop * down + (row < 2 ? -(2 - row) * 6 : 0));
        extra.push(width, seed % 97, drop);
        if (row < ROWS && column < COLUMNS) {
          const a = first + row * (COLUMNS + 1) + column, b = a + COLUMNS + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.name = 'Falling sheets';
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('fall', new THREE.Float32BufferAttribute(extra, 3));
  geometry.setIndex(indices);
  return geometry;
}

const AIR = /* glsl */`
  uniform vec3 uFog; uniform vec2 uFogRange;
  vec3 throughAir(vec3 color, float depth) { return mix(color, uFog, smoothstep(uFogRange.x, uFogRange.y, depth)); }`;
export const airUniforms = () => ({ uFog: { value: new THREE.Color() }, uFogRange: { value: new THREE.Vector2(100, 1300) }, uLight: { value: new THREE.Color(1, 1, 1) } });
const neutral = new THREE.Color();
/** Fog and light of the hour for the shaders of the kingdoms, which three.js does not light. */
export function setAir(uniforms: Record<string, THREE.IUniform>, air: Atmosphere): void {
  uniforms.uFog.value.copy(air.fog);
  uniforms.uFogRange.value.set(air.fogNear, air.fogFar);
  const light = uniforms.uLight.value as THREE.Color;
  light.copy(air.hemiSky).multiplyScalar(air.hemi * .30);
  light.r += air.key.r * air.keyIntensity * .19; light.g += air.key.g * air.keyIntensity * .19; light.b += air.key.b * air.keyIntensity * .19;
  // White water stays white under a warm sun: part of the hue only.
  const grey = light.r * .2126 + light.g * .7152 + light.b * .0722;
  light.lerp(neutral.setRGB(grey, grey, grey * 1.04), .5);
}

/** Water: white threads that stretch as they fall, over a clear blue sheet. `speed` 0 freezes it. */
export function fallMaterial(deep: THREE.ColorRepresentation, foam: THREE.ColorRepresentation, speed: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'Procedural waterfall', transparent: true, side: THREE.DoubleSide, depthWrite: false,
    uniforms: { ...airUniforms(), uTime: { value: 0 }, uSpeed: { value: speed }, uDeep: { value: new THREE.Color(deep) }, uFoam: { value: new THREE.Color(foam) } },
    vertexShader: /* glsl */`
      attribute vec3 fall;
      varying vec2 vUv; varying vec3 vFall; varying float vDepth;
      void main() {
        vUv = uv; vFall = fall;
        vec4 view = modelViewMatrix * vec4(position, 1.);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; varying vec3 vFall; varying float vDepth;
      uniform float uTime, uSpeed; uniform vec3 uDeep, uFoam, uLight;
      ${AIR}
      float cell(vec2 p) { p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(cell(i), cell(i + vec2(1., 0.)), f.x), mix(cell(i + vec2(0., 1.)), cell(i + 1.), f.x), f.y);
      }
      void main() {
        float down = max(vUv.y, 0.), across = vUv.x * vFall.x;
        // Water speeds up as it falls: equal steps of time are longer and longer stretches of the sheet.
        float fallen = sqrt(down + 1.) * 6. - uTime * uSpeed;
        float wander = (noise(vec2(across * .3, fallen * .11)) - .5) * 1.6;
        float broad = noise(vec2(across * .26 + vFall.y, fallen * .10)), threads = noise(vec2((across + wander) * 1.25 + vFall.y * 3., fallen * .17)), fine = noise(vec2((across + wander) * 3.8, fallen * .42));
        float foam = smoothstep(.20, .74, broad * .40 + threads * .42 + fine * .22 + .22 * smoothstep(0., vFall.z, down));
        float edge = min(vUv.x, 1. - vUv.x) * vFall.x;
        float rag = smoothstep(.1, 1.9 + 1.4 * threads, edge);
        float gaps = smoothstep(.06, .30, broad * .55 + threads * .5 + .12 * (1. - down / max(vFall.z, 1.)));
        vec3 color = mix(uDeep, uFoam, foam) * uLight;
        color += uFoam * uLight * .12 * smoothstep(.72, 1., threads);
        gl_FragColor = vec4(throughAir(color, vDepth), rag * mix(.72, .98, foam) * mix(.5, 1., gaps));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Soft white puffs: mist where water lands, breath of the ice, the edges of a cloud. */
export interface Puff { x: number; y: number; z: number; size: number; seed: number }

let puffs: THREE.CanvasTexture | undefined;
function puffTexture(): THREE.CanvasTexture {
  if (puffs) return puffs;
  const size = 128;
  puffs = canvasTexture(size, size, ctx => {
    ctx.clearRect(0, 0, size, size);
    for (let i = 0; i < 46; i++) {
      const angle = hash(i * 3.3) * Math.PI * 2, far = hash(i * 7.9) ** .7 * size * .27, r = size * (.09 + hash(i * 5.1) * .13);
      const x = size / 2 + Math.cos(angle) * far, y = size / 2 + Math.sin(angle) * far * .86;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, 'rgba(255,255,255,.17)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  puffs.name = 'Soft puff';
  return puffs;
}

export function puffMaterial(color: THREE.ColorRepresentation, opacity: number, rise: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'Procedural mist', transparent: true, depthWrite: false,
    uniforms: { ...airUniforms(), uTime: { value: 0 }, uMap: { value: puffTexture() }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uRise: { value: rise } },
    vertexShader: /* glsl */`
      attribute vec4 puff; attribute float seed;
      uniform float uTime, uRise;
      varying vec2 vUv; varying float vDepth, vFade;
      void main() {
        float life = fract(seed * 7.31 + uTime * (.045 + .03 * fract(seed * 3.7)));
        float wave = sin(life * 3.14159);
        float size = puff.w * (.72 + .5 * life);
        vec4 view = modelViewMatrix * vec4(puff.xyz + vec3(sin(seed * 41. + uTime * .13) * 2.5, uRise * life, cos(seed * 23. + uTime * .11) * 2.5), 1.);
        float turn = seed * 6.28 + uTime * .035 * (fract(seed * 5.) - .5);
        view.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy * size;
        vDepth = -view.z;
        // Never a white screen: a puff thins out before the camera goes through it.
        vFade = wave * smoothstep(size * .35, size * 1.1 + 6., vDepth);
        vUv = uv;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vUv; varying float vDepth, vFade;
      uniform sampler2D uMap; uniform vec3 uColor, uLight; uniform float uOpacity;
      ${AIR}
      void main() {
        float body = texture2D(uMap, vUv).a;
        vec3 color = uColor * uLight * (.86 + .22 * vUv.y);
        gl_FragColor = vec4(throughAir(color, vDepth), body * uOpacity * vFade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

const QUAD = new THREE.PlaneGeometry(1, 1);
export function puffMesh(entries: readonly Puff[], material: THREE.Material): THREE.Mesh {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.name = 'Mist puffs';
  geometry.index = QUAD.index;
  geometry.setAttribute('position', QUAD.getAttribute('position'));
  geometry.setAttribute('uv', QUAD.getAttribute('uv'));
  geometry.setAttribute('puff', new THREE.InstancedBufferAttribute(new Float32Array(entries.flatMap(({ x, y, z, size }) => [x, y, z, size])), 4));
  geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(entries.map(({ seed }) => hash(seed))), 1));
  geometry.instanceCount = entries.length;
  const box = new THREE.Box3();
  for (const { x, y, z, size } of entries) box.expandByPoint(new THREE.Vector3(x - size, y - size, z - size)).expandByPoint(new THREE.Vector3(x + size, y + size, z + size));
  geometry.boundingBox = box;
  geometry.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Mist';
  mesh.renderOrder = 3;
  mesh.raycast = () => {};
  return mesh;
}
