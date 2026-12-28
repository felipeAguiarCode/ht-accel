/** Palettes of the sky and the light: daylight that warms along the longer courses, and those of the three kingdoms (R403). */
import * as THREE from 'three';
import type { CircuitId } from '../circuits';
import type { SkyPictures } from './hdri/panorama';

/** Low over the water on the coastal straight, high enough to light the road over a crest. */
export const SKY_SUN = new THREE.Vector3(-0.46, 0.36, 0.88).normalize();

export interface Atmosphere {
  skyTop: THREE.Color;
  skyHorizon: THREE.Color;
  /** Resolved circuit sky for reflection, including the night palette and horizon haze. */
  waterSky?: { top: THREE.Color; horizon: THREE.Color; pictures?: SkyPictures };
  /** Low band over the horizon: afterglow at sunset, the coast's neon haze at night. */
  skyGlow: THREE.Color;
  glow: number;
  sunDisk: number;
  /** Stars, the band of the galaxy and the moon: 0 by day, 1 in a clear night (R403). */
  stars: number;
  fog: THREE.Color;
  fogNear: number;
  fogFar: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemi: number;
  /** Sun or moon light. */
  key: THREE.Color;
  keyIntensity: number;
  environment: number;
  seaDeep: THREE.Color;
  seaShallow: THREE.Color;
  seaFar: THREE.Color;
  /** Sun/moon glitter path on the sea. */
  glitter: number;
  glitterColor: THREE.Color;
  cloud: THREE.Color;
  cloudOpacity: number;
  smoke: THREE.Color;
  bloomStrength: number;
  bloomThreshold: number;
  glare: number;
  glareColor: THREE.Color;
  /** Street lamps, headlights and tail lights (0 off .. 1 full). */
  lamps: number;
  /** Haze that receives light (R416): share scattered per kilometre by the road, and metres up to a third of it. */
  haze: number;
  hazeHeight: number;
}

/** Raw shader values (linear) for the sky and sea; hex for scene lights and fog. */
const rgb = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b);
const hex = (value: string) => new THREE.Color(value);

const DAY: Atmosphere = {
  skyTop: rgb(0.095, 0.43, 0.80), skyHorizon: rgb(0.64, 0.84, 0.93), skyGlow: rgb(1, 0.83, 0.56), glow: 0,
  sunDisk: 1, stars: 0,
  fog: hex('#b5d5d5'), fogNear: 240, fogFar: 1450,
  hemiSky: hex('#f3faff'), hemiGround: hex('#a28e78'), hemi: 1.75,
  key: rgb(1, 0.91, 0.75), keyIntensity: 2.6, environment: 0.6,
  seaDeep: rgb(0.045, 0.47, 0.56), seaShallow: rgb(0.075, 0.68, 0.69), seaFar: rgb(0.54, 0.77, 0.79),
  glitter: 0.85, glitterColor: rgb(1, 0.92, 0.72),
  cloud: hex('#fffaf0'), cloudOpacity: 0.6, smoke: hex('#e8e6e0'),
  // Threshold well above 1: only real light sources bloom (no white lane dashes, no sunlit paint).
  bloomStrength: 0.3, bloomThreshold: 1.35, glare: 0.8, glareColor: hex('#ffe2a8'), lamps: 0,
  haze: 1.35, hazeHeight: 90,
};

const SUNSET: Atmosphere = {
  skyTop: rgb(0.22, 0.3, 0.56), skyHorizon: rgb(1, 0.6, 0.36), skyGlow: rgb(1, 0.42, 0.24), glow: 0.55,
  sunDisk: 1, stars: 0,
  fog: hex('#e6ad8a'), fogNear: 200, fogFar: 1300,
  hemiSky: hex('#ffe0c4'), hemiGround: hex('#776670'), hemi: 1.5,
  key: rgb(1, 0.7, 0.44), keyIntensity: 2.4, environment: 0.45,
  seaDeep: rgb(0.08, 0.26, 0.42), seaShallow: rgb(0.2, 0.38, 0.5), seaFar: rgb(0.86, 0.6, 0.48),
  glitter: 1, glitterColor: rgb(1, 0.72, 0.42),
  cloud: hex('#ffc59c'), cloudOpacity: 0.72, smoke: hex('#ffd9a0'),
  bloomStrength: 0.35, bloomThreshold: 1.25, glare: 0.9, glareColor: hex('#ffad6a'), lamps: 0.3,
  haze: 2, hazeHeight: 90,
};

/** Jungle: a humid morning, the haze of the falls in the third stage, a golden lagoon. */
const CANOPY: Atmosphere = {
  ...DAY,
  skyTop: rgb(0.045, 0.29, 0.80), skyHorizon: rgb(0.54, 0.79, 0.96), skyGlow: rgb(1, 0.87, 0.62), glow: 0.10,
  fog: hex('#b0d0d8'), fogNear: 150, fogFar: 1380,
  hemiSky: hex('#eaf8f4'), hemiGround: hex('#7d9a52'), hemi: 1.62,
  key: rgb(1, 0.92, 0.74), keyIntensity: 2.85,
  seaDeep: rgb(0.02, 0.27, 0.27), seaShallow: rgb(0.06, 0.52, 0.42), seaFar: rgb(0.50, 0.74, 0.74),
  cloudOpacity: 0.75, haze: 1.9, hazeHeight: 70,
};
const FALLS: Atmosphere = {
  ...CANOPY,
  skyTop: rgb(0.065, 0.33, 0.80), skyHorizon: rgb(0.64, 0.85, 0.96),
  fog: hex('#c0dae2'), fogNear: 95, fogFar: 1180, hemi: 1.74, keyIntensity: 2.7, cloudOpacity: 0.9, haze: 2,
};
const LAGOON: Atmosphere = {
  ...CANOPY,
  skyTop: rgb(0.13, 0.36, 0.68), skyHorizon: rgb(0.96, 0.80, 0.60), skyGlow: rgb(1, 0.62, 0.30), glow: 0.34,
  fog: hex('#d9cfa9'), fogNear: 150, fogFar: 1360,
  hemiSky: hex('#fdeed3'), hemiGround: hex('#8a9152'), hemi: 1.55, key: rgb(1, 0.82, 0.54), keyIntensity: 2.8,
  seaShallow: rgb(0.12, 0.48, 0.38), glitter: 1, glitterColor: rgb(1, 0.82, 0.50), cloud: hex('#ffeccb'),
};

/** Over the clouds: thin, very blue air and light coming up from the white below. */
const ZENITH: Atmosphere = {
  ...DAY,
  skyTop: rgb(0.030, 0.205, 0.66), skyHorizon: rgb(0.44, 0.73, 0.97), skyGlow: rgb(1, 0.92, 0.78), glow: 0.08,
  fog: hex('#bfdcf7'), fogNear: 260, fogFar: 1450,
  hemiSky: hex('#e6f2ff'), hemiGround: hex('#c9d8ea'), hemi: 1.82, key: rgb(1, 0.95, 0.84), keyIntensity: 2.95, environment: 0.7,
  cloud: hex('#ffffff'), cloudOpacity: 1, haze: 1.1, hazeHeight: 130,
};
const SUNWAY: Atmosphere = {
  ...ZENITH,
  skyTop: rgb(0.075, 0.23, 0.62), skyHorizon: rgb(0.99, 0.78, 0.62), skyGlow: rgb(1, 0.56, 0.34), glow: 0.36,
  fog: hex('#eccfc6'), hemiSky: hex('#ffeede'), hemiGround: hex('#d9c1cb'), hemi: 1.7, key: rgb(1, 0.80, 0.56), keyIntensity: 2.8,
  cloud: hex('#ffe3cb'), glareColor: hex('#ffc890'),
};

/** Ice: moonlight on the glacier, then the glow of the lava coming up from the floor of the gorge. */
const GLACIER: Atmosphere = {
  ...DAY,
  skyTop: rgb(0.0055, 0.013, 0.046), skyHorizon: rgb(0.036, 0.080, 0.205), skyGlow: rgb(0.16, 0.34, 0.72), glow: 0.16,
  sunDisk: 0, stars: 1,
  fog: hex('#142446'), fogNear: 130, fogFar: 1300,
  hemiSky: hex('#86aef0'), hemiGround: hex('#4c5f96'), hemi: 1.5, key: rgb(0.58, 0.75, 1), keyIntensity: 2.0, environment: 0.7,
  seaDeep: rgb(0.01, 0.05, 0.12), seaShallow: rgb(0.03, 0.14, 0.26), seaFar: rgb(0.05, 0.10, 0.20),
  glitter: 0.4, glitterColor: rgb(0.6, 0.78, 1), cloud: hex('#4c639a'), cloudOpacity: 0.45, smoke: hex('#a9b8d6'),
  bloomStrength: 0.5, bloomThreshold: 1.0, glare: 0.12, glareColor: hex('#bcd4ff'), lamps: 1,
  haze: 1.1, hazeHeight: 60,
};
const EMBERS: Atmosphere = {
  ...GLACIER,
  skyTop: rgb(0.0075, 0.012, 0.038), skyHorizon: rgb(0.105, 0.066, 0.135), skyGlow: rgb(1, 0.30, 0.07), glow: 0.13,
  fog: hex('#33202f'), fogNear: 120, fogFar: 1260,
  hemiSky: hex('#8fa6e4'), hemiGround: hex('#d2602c'), hemi: 1.55, keyIntensity: 1.8, cloud: hex('#6a5570'), smoke: hex('#c4aaa8'), haze: 1.5,
};

/** What the sky of a circuit is at shares of its course; the others keep the shared daylight. */
const COURSES: Partial<Record<CircuitId, { length: number; keys: readonly (readonly [share: number, palette: Atmosphere])[] }>> = {
  'reino-selva': { length: 12480, keys: [[0, CANOPY], [.34, CANOPY], [.50, FALLS], [.66, FALLS], [.86, LAGOON]] },
  'reino-nuvens': { length: 11920, keys: [[0, ZENITH], [.58, ZENITH], [.90, SUNWAY]] },
  'reino-gelo': { length: 10560, keys: [[0, GLACIER], [.26, GLACIER], [.46, EMBERS]] },
};

function mix(a: Atmosphere, b: Atmosphere, t: number, out: Atmosphere): Atmosphere {
  for (const key of Object.keys(a) as (keyof Atmosphere)[]) {
    const from = a[key];
    const to = b[key];
    if (from instanceof THREE.Color) (out[key] as THREE.Color).copy(from).lerp(to as THREE.Color, t);
    else (out as unknown as Record<string, number>)[key] = (from as number) + ((to as number) - (from as number)) * t;
  }
  return out;
}

function clone(source: Atmosphere): Atmosphere {
  const out = { ...source };
  for (const key of Object.keys(out) as (keyof Atmosphere)[]) {
    const value = out[key];
    if (value instanceof THREE.Color) (out as unknown as Record<string, THREE.Color>)[key] = value.clone();
  }
  return out;
}

/** Reusable lighting values for the current point in a course. */
export function createAtmosphere() {
  const out = clone(DAY);
  return {
    get(distance = 0, circuit?: CircuitId): Atmosphere {
      const course = circuit && COURSES[circuit];
      if (course) {
        const share = distance / course.length, { keys } = course;
        const next = keys.findIndex(([at]) => at > share);
        if (next === 0) return mix(keys[0][1], keys[0][1], 0, out);
        const [from, palette] = keys[next < 0 ? keys.length - 1 : next - 1];
        if (next < 0) return mix(palette, palette, 0, out);
        return mix(palette, keys[next][1], THREE.MathUtils.smoothstep(share, from, keys[next][0]), out);
      }
      return mix(DAY, SUNSET, THREE.MathUtils.smoothstep(distance, 9000, 16500) * .52, out);
    },
  };
}
