import * as THREE from 'three';
import type { Atmosphere } from '../../render/atmosphere';

/** Lava on the floor of a gorge (R403): dark plates that drift and break up, with the melt bright between them. */
export function lavaRiver(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'Procedural lava river', side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uFog: { value: new THREE.Color() }, uFogRange: { value: new THREE.Vector2(100, 1300) } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying float vDepth;
      void main() {
        vUv = uv;
        vec4 view = modelViewMatrix * vec4(position, 1.);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    // UV in metres: across from the middle of the river, and along it.
    fragmentShader: /* glsl */`
      varying vec2 vUv; varying float vDepth;
      uniform float uTime; uniform vec3 uFog; uniform vec2 uFogRange;
      vec2 hash22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash22(i).x, hash22(i + vec2(1., 0.)).x, f.x), mix(hash22(i + vec2(0., 1.)).x, hash22(i + 1.).x, f.x), f.y);
      }
      void main() {
        vec2 p = vUv * vec2(1., .72);
        // One speed from bank to bank: a faster middle would stretch the plates more and more as the race goes on.
        p.y -= uTime * 1.4;
        p += (vec2(noise(p * .21), noise(p * .21 + 9.)) - .5) * 5.;
        // Two nearest plates: where they are equally near, the crust is open.
        vec2 cell = floor(p / 5.2), at = p / 5.2; float first = 9., second = 9.; vec2 plate = vec2(0.);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 c = cell + vec2(x, y), o = hash22(c); float d = length(c + .15 + .7 * o - at);
          if (d < first) { second = first; first = d; plate = o; } else second = min(second, d);
        }
        float blur = clamp(vDepth / 700., 0., .5);
        float crack = 1. - smoothstep(.0, .17 + blur * .6, second - first), fine = noise(p * 1.9);
        float melt = clamp(crack * .92 + .40 * smoothstep(.45, .95, noise(p * .16 + 4.)) + .20 * fine - .06 + .20 * (plate.x - .5), 0., 1.);
        vec3 color = mix(vec3(.13, .012, .006), vec3(.86, .10, .010), smoothstep(.02, .40, melt));
        color = mix(color, vec3(1.32, .40, .045), smoothstep(.38, .78, melt));
        color = mix(color, vec3(1.55, .86, .22), smoothstep(.86, 1.05, melt));
        gl_FragColor = vec4(mix(color, uFog, smoothstep(uFogRange.x, uFogRange.y, vDepth) * .85), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
export function setLavaAir({ uniforms }: THREE.ShaderMaterial, air: Atmosphere): void {
  uniforms.uFog.value.copy(air.fog);
  uniforms.uFogRange.value.set(air.fogNear, air.fogFar);
}
