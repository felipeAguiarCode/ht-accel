import * as THREE from 'three';
import type { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/**
 * The glow of the lights in the air (R407): wide and soft around the sun, the lava, the water and the lamps, and never
 * a white blot. Three things keep it so: the light fades into the glow over a soft knee instead of a hard cut, what one
 * pixel may give is bounded, and the glow is laid over the picture with a screen blend, which cannot pass white.
 */
export const BLOOM = {
  /** Width of the knee under the threshold, as a share of the threshold. */
  knee: .30,
  /** Most light one pixel may give to the glow. */
  limit: 3,
  /** Share of the ordinary bright parts of the picture that hazes into the widest rings. */
  veil: .045,
  /** Weight of each ring, from the tight one around the light to the one that fills the view. They add up to 1. */
  rings: [.20, .19, .20, .21, .20],
  /** Gain of the whole glow at a strength of 1. */
  gain: 3,
} as const;

/** The share of a pixel this bright that goes into the glow (what the shader does). */
export function bloomShare(brightness: number, threshold: number): number {
  const knee = threshold * BLOOM.knee, over = Math.max(0, Math.min(2 * knee, brightness - threshold + knee));
  return Math.max(over * over / (4 * knee), brightness - threshold) / Math.max(brightness, 1e-4);
}

/** What the glow leaves on a pixel: a screen blend, so a picture within white stays within white. */
export const bloomOver = (picture: number, glow: number): number => { const light = 1 - Math.exp(-glow); return picture * (1 - light) + light; };

export function immersiveBloom(pass: UnrealBloomPass): UnrealBloomPass {
  const bright = pass.materialHighPassFilter;
  bright.fragmentShader = /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float luminosityThreshold;
    varying vec2 vUv;
    void main() {
      vec3 light = max(texture2D(tDiffuse, vUv).rgb, vec3(0.));
      float peak = max(light.r, max(light.g, light.b));
      // Between brightness and strongest channel: lava and coloured lamps glow as well as white ones do.
      float level = mix(dot(light, vec3(.2126, .7152, .0722)), peak, .5);
      float knee = luminosityThreshold * ${BLOOM.knee.toFixed(3)}, over = clamp(level - luminosityThreshold + knee, 0., 2. * knee);
      float share = max(over * over / (4. * knee), level - luminosityThreshold) / max(level, 1e-4);
      share = max(share, ${BLOOM.veil.toFixed(4)} * smoothstep(.45, 1., level));
      gl_FragColor = vec4(light * share * min(1., ${BLOOM.limit.toFixed(2)} / max(peak, 1e-4)), 1.);
    }`;
  const composite = pass.compositeMaterial;
  composite.fragmentShader = /* glsl */`
    varying vec2 vUv;
    uniform sampler2D blurTexture1, blurTexture2, blurTexture3, blurTexture4, blurTexture5;
    uniform float bloomStrength;
    void main() {
      vec3 glow = ${BLOOM.rings.map((ring, i) => `texture2D(blurTexture${i + 1}, vUv).rgb * ${ring.toFixed(3)}`).join('\n        + ')};
      gl_FragColor = vec4(1. - exp(-glow * bloomStrength * ${BLOOM.gain.toFixed(2)}), 1.);
    }`;
  // picture · (1 − glow) + glow
  const blend = pass.blendMaterial;
  blend.blending = THREE.CustomBlending;
  blend.blendEquation = THREE.AddEquation;
  blend.blendSrc = THREE.OneFactor;
  blend.blendDst = THREE.OneMinusSrcColorFactor;
  blend.blendSrcAlpha = THREE.ZeroFactor;
  blend.blendDstAlpha = THREE.OneFactor;
  return pass;
}
