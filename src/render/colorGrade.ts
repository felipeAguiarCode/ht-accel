import * as THREE from 'three';
import type { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { Look } from './looks';

/**
 * Colour correction (R408) and grade (R406) of the finished picture. Both are part of the tone mapping: they cost no
 * pass of their own, and the light quality, which draws straight to the screen, gets them too. three.js already hands
 * one value to every tone mapped shader, the exposure; here that value is a matrix that carries the whole look.
 */
export const VIGNETTE = .18;

/** The correction and the grade in numbers, step by step as the shader does them; linear light in and out, 0..1. */
export function gradeColor(color: readonly number[], look: Look): [number, number, number] {
  const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
  const curve = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
  let tone = neutral(color.map((value, i) => value * look.balance[i] * look.exposure)).map(value => Math.sqrt(Math.max(0, value)));
  tone = tone.map(value => {
    const bent = value < look.pivot ? value * value / look.pivot : 1 - (1 - value) ** 2 / (1 - look.pivot);
    return mixed(value, bent, look.contrast);
  });
  const luma = tone[0] * .299 + tone[1] * .587 + tone[2] * .114;
  const vivid = Math.max(...tone) - Math.min(...tone);
  const gain = 1 + look.vibrance * (1 - Math.min(1, vivid * 1.35)) * curve(vivid / .10);
  tone = tone.map(value => Math.max(0, luma + (value - luma) * gain));
  const light = curve((luma - .12) / .72);
  tone = tone.map((value, i) => Math.min(1, value * mixed(look.shadows[i], look.lights[i], light) * (1 - look.lift[i]) + look.lift[i]));
  return tone.map(value => value * value) as [number, number, number];
}

/** three.js's neutral tone mapping: colours below .76 pass as they are, brighter ones roll off without turning hue. */
function neutral(color: number[]): number[] {
  const x = Math.min(...color), offset = x < .08 ? x - 6.25 * x * x : .04;
  const out = color.map(value => value - offset), peak = Math.max(...out);
  if (peak < .76) return out;
  const rolled = 1 - .24 * .24 / (peak + .24 - .76), fade = 1 - 1 / (.15 * (peak - rolled) + 1);
  return out.map(value => { const kept = value * rolled / peak; return kept + (rolled - kept) * fade; });
}

const FUNCTION = /* glsl */`
vec3 CustomToneMapping(vec3 color) {
  vec4 balance = toneMappingExposure[0], shadows = toneMappingExposure[1], lights = toneMappingExposure[2], lift = toneMappingExposure[3];
  vec3 tone = sqrt(max(NeutralToneMapping(color * balance.rgb), vec3(0.)));
  vec3 rest = 1. - tone;
  tone = mix(tone, mix(1. - rest * rest / (1. - lights.a), tone * tone / lights.a, step(tone, vec3(lights.a))), balance.a);
  float luma = dot(tone, vec3(.299, .587, .114));
  float vivid = max(tone.r, max(tone.g, tone.b)) - min(tone.r, min(tone.g, tone.b));
  float gain = 1. + shadows.a * (1. - min(1., vivid * 1.35)) * smoothstep(0., .10, vivid);
  tone = max(vec3(0.), mix(vec3(luma), tone, gain));
  tone *= mix(shadows.rgb, lights.rgb, smoothstep(.12, .84, luma));
  tone = min(vec3(1.), tone * (1. - lift.rgb) + lift.rgb);
  return tone * tone;
}`;

/** Puts the look in three.js's slot for a custom tone mapping. Before the first shader is compiled. */
export function installGrade(renderer: THREE.WebGLRenderer, first: Look): (look: Look) => void {
  const declared = 'uniform float toneMappingExposure;';
  const [head, functions] = THREE.ShaderChunk.tonemapping_pars_fragment.split(declared);
  if (functions !== undefined) {
    // The uniform keeps the name three.js looks for; its own functions read a plain exposure of 1.
    THREE.ShaderChunk.tonemapping_pars_fragment = head + 'uniform mat4 toneMappingExposure;'
      + functions.replaceAll('toneMappingExposure', '1.').replace('vec3 CustomToneMapping( vec3 color ) { return color; }', FUNCTION);
  }
  renderer.toneMapping = THREE.CustomToneMapping;
  const matrix = new THREE.Matrix4();
  (renderer as unknown as { toneMappingExposure: THREE.Matrix4 }).toneMappingExposure = matrix;
  let shown: Look | undefined;
  const set = (look: Look) => {
    if (look === shown) return;
    shown = look;
    const [r, g, b] = look.balance;
    matrix.fromArray([
      r * look.exposure, g * look.exposure, b * look.exposure, look.contrast,
      ...look.shadows, look.vibrance, ...look.lights, look.pivot, ...look.lift, 0,
    ]);
  };
  set(first);
  return set;
}

/** The last pass also darkens the corners and breaks up the steps of an 8-bit sky. */
export function finishFrame(pass: OutputPass): OutputPass {
  const material = pass.material as THREE.RawShaderMaterial;
  material.fragmentShader = material.fragmentShader
    .replace('gl_FragColor = texture2D( tDiffuse, vUv );', `gl_FragColor = texture2D( tDiffuse, vUv );
      vec2 corner = (vUv - .5) * vec2(1.12, 1.);
      float shade = smoothstep(.10, .62, dot(corner, corner) * 1.45);`)
    .replace('// color space', `#ifdef CUSTOM_TONE_MAPPING
        gl_FragColor.rgb *= 1. - ${VIGNETTE.toFixed(4)} * shade;
      #endif
      // color space`)
    .replace(/(gl_FragColor = sRGBTransferOETF\( gl_FragColor \);)/, `$1
      gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;`);
  return pass;
}
