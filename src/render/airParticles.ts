/**
 * What falls or floats in the air of each circuit (R426): snow, embers, ash, leaves, confetti, ice dust.
 *
 * GPU particles: nothing is stored per particle. The vertex shader works out each one from its own number (a hash gives
 * its place, size, tone and pace) and the time, so the processor sends a handful of values a frame, however many there
 * are, and all of them are one draw call. They live in the world, not on the screen: each kind fills a box that travels
 * with the camera, and one that leaves it comes back on the opposite side. The shapes are drawn by the fragment shader.
 */
import * as THREE from 'three';
import type { CircuitId } from '../circuits';

/** Most kinds of particle on one circuit, and most cars that stir the air. */
const KINDS = 4, CARS = 4;

export const SHAPES = { flake: 0, ember: 1, ash: 2, leaf: 3, confetti: 4, glint: 5, puff: 6 } as const;

export interface ParticleKind {
  shape: keyof typeof SHAPES;
  /** Share of the circuit's particles. */
  share: number;
  /** Half the width and half the height (m) of the box round the camera they fill. */
  box: readonly [side: number, height: number];
  /** Diameter (m). */
  size: readonly [number, number];
  /** Slowest fall (m/s; the fastest falls 1.9 times as fast); negative: it rises. */
  fall: number;
  /** How much of the circuit's wind carries it. */
  wind: number;
  /** How far it sways (m) and how often (rad/s). */
  sway: readonly [reach: number, rate: number];
  /** Tumbling (rad/s). */
  spin?: number;
  /** Two tones it varies between. */
  tones: readonly [string, string];
  /** Brightness of its tone: above 1 it glows. */
  level?: number;
  alpha: number;
  /** 0 covers what is behind it … 1 only adds light. */
  glow?: number;
  /** 0 shines by itself … 1 takes the light of the place (and of the headlights). */
  lit?: number;
  /** 0 steady … 1 twinkles. */
  twinkle?: number;
  /** How thick it is along the course: [share of the course, 0 … 1]. Default: the same everywhere. */
  course?: readonly (readonly [at: number, amount: number])[];
}

export interface Air {
  /** Steady wind (m/s), its heading (rad, 0 = +z) and how much a gust adds. */
  wind: number; heading: number; gust: number;
  kinds: readonly ParticleKind[];
}

export const AIR = {
  count: { high: 3200, low: 1100 },
  /** How long the "shutter" is open (s): the faster the car, the longer the streak, up to `streak` m. */
  shutter: 1 / 80, streak: 1.15,
  /** A camera that moves more than this in a frame (m) was moved, not driven. */
  cut: 9,
} as const;

const snow: Omit<ParticleKind, 'share' | 'box' | 'size'> = {
  shape: 'flake', fall: 1.1, wind: 1, sway: [.35, 1.3], spin: .8, tones: ['#ffffff', '#d3e6ff'], alpha: .92, lit: 1,
};
const ember: Omit<ParticleKind, 'share' | 'box'> = {
  shape: 'ember', size: [.045, .14], fall: .55, wind: 1.1, sway: [.7, 1.6], tones: ['#ff4a0a', '#ffa028'], level: 2.6, alpha: .95, glow: .72, twinkle: .45,
};
const ash: Omit<ParticleKind, 'share' | 'box'> = {
  shape: 'ash', size: [.07, .20], fall: .5, wind: .8, sway: [.55, .9], spin: 1.5, tones: ['#57504f', '#b4aaa6'], alpha: .8, lit: 1,
};
const leaf: Omit<ParticleKind, 'share' | 'box' | 'tones'> = {
  shape: 'leaf', size: [.13, .27], fall: .75, wind: 1, sway: [.8, 1.1], spin: 2.2, alpha: 1, lit: 1,
};

/** The air of each circuit. */
export const AIRS: Record<CircuitId, Air> = {
  // The forge under the sun: golden sparks carried up from the bay, and dust that catches the light.
  'forja-solar': { wind: 1.6, heading: .7, gust: 1.2, kinds: [
    { ...ember, share: .55, box: [22, 9], fall: -.45, tones: ['#ff7a10', '#ffc93c'], level: 2.2, glow: .35 },
    { shape: 'glint', share: .45, box: [20, 8], size: [.07, .17], fall: .3, wind: .7, sway: [.4, .7], tones: ['#ffd98a', '#fff6dc'], level: 1.5, alpha: .95, glow: .5, twinkle: 1 },
  ] },
  // Down from the crater: embers falling through the ash.
  'reino-vulcao': { wind: 2.4, heading: 2.1, gust: 1.6, kinds: [
    { ...ember, share: .58, box: [22, 9] },
    { ...ash, share: .42, box: [24, 10] },
  ] },
  // The canopy: leaves coming down, and pollen in the sun.
  'reino-selva': { wind: 1.3, heading: 1.2, gust: 1.5, kinds: [
    { ...leaf, share: .40, box: [23, 9], tones: ['#4f9a2c', '#c3cf3a'] },
    { shape: 'glint', share: .60, box: [18, 7], size: [.04, .10], fall: .12, wind: .5, sway: [.7, .6], tones: ['#fff2a8', '#f4ffcf'], level: 1.3, alpha: .8, glow: .4, twinkle: .6 },
  ] },
  // A stadium in the sky: confetti over the track and wisps of the clouds it runs through.
  'reino-nuvens': { wind: 1.8, heading: -.6, gust: 1.4, kinds: [
    { shape: 'confetti', share: .22, box: [24, 10], size: [.13, .24], fall: .9, wind: 1, sway: [.6, 1.6], spin: 5, tones: ['#ffffff', '#4aa8ff'], alpha: 1, lit: 1 },
    { shape: 'confetti', share: .22, box: [24, 10], size: [.13, .24], fall: .9, wind: 1, sway: [.6, 1.6], spin: 5, tones: ['#ff3d3d', '#ffc21f'], alpha: 1, lit: 1 },
    { shape: 'glint', share: .52, box: [20, 8], size: [.05, .12], fall: .35, wind: 1, sway: [.3, .8], tones: ['#ffffff', '#d5edff'], level: 1.4, alpha: .85, glow: .4, twinkle: 1 },
    { shape: 'puff', share: .04, box: [46, 13], size: [2.2, 5.2], fall: .1, wind: 1.6, sway: [.8, .3], tones: ['#ffffff', '#e8f3ff'], alpha: .15, lit: 1 },
  ] },
  // Snow on the crown of ice; down in the gorge the lava takes over.
  'reino-gelo': { wind: 3.2, heading: .3, gust: 2.6, kinds: [
    { ...snow, share: .46, box: [15, 7], size: [.045, .11], course: [[.34, 1], [.58, .16]] },
    { ...snow, share: .22, box: [38, 13], size: [.10, .21], fall: 1.5, course: [[.34, 1], [.58, .12]] },
    { ...ember, share: .24, box: [20, 8], fall: -.5, course: [[.38, 0], [.56, 1]] },
    { ...ash, share: .08, box: [24, 10], course: [[.42, 0], [.60, 1]] },
  ] },
  // Amber leaves off the trees on the rocks.
  'anel-ambar': { wind: 2, heading: 2.6, gust: 1.6, kinds: [
    { ...leaf, share: .45, box: [23, 9], tones: ['#d4570f', '#ffbe2e'] },
    { shape: 'glint', share: .55, box: [19, 7], size: [.05, .13], fall: .25, wind: .8, sway: [.4, .7], tones: ['#ffb13d', '#ffe9b0'], level: 1.5, alpha: .9, glow: .45, twinkle: 1 },
  ] },
  // The peak: ice crystals that flash blue in the sun, and a light snow.
  'pico-cobalto': { wind: 3, heading: -1.1, gust: 2.4, kinds: [
    { shape: 'glint', share: .55, box: [18, 8], size: [.06, .16], fall: .6, wind: 1, sway: [.3, 1], tones: ['#3f8dff', '#d2eeff'], level: 1.8, alpha: .95, glow: .35, twinkle: 1 },
    { ...snow, share: .45, box: [22, 9], size: [.05, .13] },
  ] },
  // Inside the caldera the ash is thick and the embers rise from the lake.
  'volta-da-caldera': { wind: 2, heading: 1.6, gust: 1.8, kinds: [
    { ...ash, share: .58, box: [24, 10], size: [.07, .22] },
    { ...ember, share: .42, box: [21, 9], fall: -.7 },
  ] },
};

const VERTEX = /* glsl */`
#define KINDS ${KINDS}
#define CARS ${CARS}
uniform vec3 uOrigin[KINDS]; // the box's place among the particles, so that they stay still in the world
uniform vec3 uCentre[KINDS]; // its centre, from the camera
uniform vec4 uBox[KINDS];    // half side, half height, how thick here, share where the kind ends
uniform float uFall[KINDS];
uniform vec4 uForm[KINDS];   // shape, smallest and largest radius, spin
uniform vec4 uSway[KINDS];   // reach, rate, twinkle, alpha
uniform vec4 uToneA[KINDS];  // colour, glow
uniform vec4 uToneB[KINDS];  // colour, lit
uniform vec3 uMove[KINDS];   // how far the camera sees it go while the shutter is open (m)
uniform vec4 uCar[CARS];     // from the camera, speed 0..1
uniform vec3 uCarWay[CARS];  // ahead (x, z), here
uniform vec3 uLight;
uniform float uTime, uAmount, uPixel, uLamps, uStreak;
varying vec2 vPoint;
varying float vStretch, vShape, vDetail, vFlip;
varying vec2 vTurn;
varying vec3 vTone;
varying vec2 vAlpha; // how much it shows, how much it covers

vec3 chance(uint n, uint salt) {
  uvec3 v = uvec3(n, salt, n ^ 0x9E3779B9u) * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v >> 8u) / 16777216.0;
}

void main() {
  uint number = uint(gl_InstanceID);
  vec3 lot = chance(number, 1u), place = chance(number, 2u), way = chance(number, 3u);
  int k = 0;
  for (int i = 0; i < KINDS - 1; i++) if (lot.x >= uBox[i].w) k = i + 1;
  vec4 box = uBox[k], sway = uSway[k], form = uForm[k];
  vec3 span = 2.0 * vec3(box.x, box.y, box.x);
  // Eight paces of fall, so that the distance fallen can start again without a jump.
  vec3 at = place * span + uOrigin[k];
  at.y -= uFall[k] * (1.0 + floor(way.z * 8.0) / 8.0);
  at = mod(at, span) - 0.5 * span;
  float show = (1.0 - smoothstep(0.72, 1.0, length(at.xz) / box.x)) * (1.0 - smoothstep(0.78, 1.0, abs(at.y) / box.y));
  float beat = uTime * sway.y * (0.7 + 0.6 * way.x) + way.x * 40.0;
  at += uCentre[k] + sway.x * vec3(sin(beat), 0.35 * sin(beat * 1.7 + 1.0), cos(beat * 0.83 + way.y * 9.0));

  // The cars: their headlights, the air that goes round the body, and the wake that rolls behind it.
  float beam = 0.0;
  for (int i = 0; i < CARS; i++) {
    if (uCarWay[i].z < 0.5) continue;
    vec3 off = at - uCar[i].xyz, ahead = vec3(uCarWay[i].x, 0.0, uCarWay[i].y), right = vec3(ahead.z, 0.0, -ahead.x);
    float along = dot(off, ahead), side = dot(off, right), up = off.y - 0.55, speed = uCar[i].w;
    if (along > 1.5 && along < 42.0 && up < 4.0)
      beam += (1.0 - along / 42.0) * max(0.0, 1.0 - pow(side / (1.6 + 0.26 * along), 2.0));
    float behind = (1.0 - smoothstep(-2.6, 0.4, along)) * smoothstep(-6.0 - 18.0 * speed, -3.0, along);
    float stir = speed * behind * exp(-0.30 * side * side - 0.40 * up * up);
    float roll = stir * (2.6 + 1.2 * sin(along * 0.9 + uTime * 11.0)) * (side < 0.0 ? -1.0 : 1.0);
    vec2 turned = vec2(side * cos(roll) - up * sin(roll), side * sin(roll) + up * cos(roll)) * (1.0 + 0.7 * stir);
    side = turned.x; up = turned.y + stir * 0.9;
    float skin = length(vec3(side / 1.4, up / 1.05, along / 2.9));
    if (skin < 1.0) { side /= max(skin, 0.3); up = abs(up) / max(skin, 0.3); }
    at = uCar[i].xyz + right * side + ahead * along + vec3(0.0, up + 0.55, 0.0);
  }

  vec3 eye = mat3(viewMatrix) * at;
  float depth = max(-eye.z, 0.05), radius = mix(form.y, form.z, lot.z * lot.z);
  // Never thinner than a pixel: a smaller one is drawn a pixel wide and fainter, so it does not flicker.
  float pixels = radius * uPixel / depth, faint = min(1.0, pixels / 1.1);
  radius /= max(faint, 0.12);
  // Stretched along the way the camera sees it go.
  vec3 ray = normalize(eye), go = mat3(viewMatrix) * uMove[k];
  go -= ray * dot(go, ray);
  float gone = length(go), run = min(gone, min(uStreak, depth * 0.16));
  vec3 axis = gone > 0.0001 ? go / gone : normalize(vec3(0.0, 1.0, 0.0) - ray * ray.y);
  vStretch = 0.5 * run / radius;
  vPoint = vec2(position.x, position.y * (1.0 + vStretch));
  eye += cross(axis, ray) * position.x * radius + axis * vPoint.y * radius;

  show *= clamp((box.z * uAmount * 1.09 - lot.y) * 12.0, 0.0, 1.0) * smoothstep(0.7, 2.4, depth) * faint * sway.w;
  show /= 1.0 + 0.22 * vStretch;
  show *= mix(1.0, 0.12 + 1.1 * pow(0.5 + 0.5 * sin(uTime * (2.0 + 5.0 * way.x) + way.y * 50.0), 3.0), sway.z);
  float turn = way.x * 6.2832 + uTime * form.w * (way.z - 0.5);
  vTurn = vec2(cos(turn), sin(turn));
  vFlip = cos(uTime * form.w * (0.7 + 0.6 * way.z) + way.y * 30.0);
  vShape = form.x;
  vDetail = smoothstep(3.5, 9.0, pixels) * (1.0 - smoothstep(0.05, 0.6, vStretch));
  vec4 a = uToneA[k], b = uToneB[k];
  vTone = mix(a.rgb, b.rgb, way.y) * mix(vec3(1.0), uLight + vec3(1.0, 0.95, 0.86) * min(beam, 1.2) * uLamps, b.w);
  vAlpha = vec2(show, 1.0 - a.w);
  gl_Position = projectionMatrix * vec4(eye, 1.0);
  if (show < 0.004) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}`;

const FRAGMENT = /* glsl */`
varying vec2 vPoint;
varying float vStretch, vShape, vDetail, vFlip;
varying vec2 vTurn;
varying vec3 vTone;
varying vec2 vAlpha;

/** Ice crystal: six arms with two pairs of twigs. */
float crystal(vec2 p) {
  float angle = atan(p.y, p.x), fold = abs(mod(angle + 0.5236, 1.0472) - 0.5236), r = length(p);
  vec2 arm = r * vec2(cos(fold), sin(fold));
  float line = 1.0 - smoothstep(0.05, 0.10, arm.y);
  for (float from = 0.34; from < 0.7; from += 0.28) {
    vec2 q = arm - vec2(from, 0.0);
    float along = clamp(dot(q, vec2(0.5, 0.866)), 0.0, 0.52 - from * 0.42);
    line = max(line, 1.0 - smoothstep(0.035, 0.085, length(q - vec2(0.5, 0.866) * along)));
  }
  return line * (1.0 - smoothstep(0.90, 0.98, r));
}

void main() {
  // The nearest point of the streak: the shape swept along the way it goes.
  vec2 p = vec2(vPoint.x, vPoint.y - clamp(vPoint.y, -vStretch, vStretch));
  float r = length(p);
  if (r > 1.0) discard;
  vec2 q = vec2(p.x * vTurn.x - p.y * vTurn.y, p.x * vTurn.y + p.y * vTurn.x);
  float soft = 1.0 - smoothstep(0.25, 1.0, r), cover = soft;
  vec3 tone = vTone;
  int shape = int(vShape + 0.5);
  if (shape == ${SHAPES.flake}) cover = mix(soft, max(crystal(q), 0.35 * soft), vDetail);
  else if (shape == ${SHAPES.ember}) {
    float core = 1.0 - smoothstep(0.10, 0.45, r);
    cover = max(core, 0.55 * (1.0 - r) * (1.0 - r));
    tone = tone * (0.75 + 0.5 * core) + vec3(0.9, 0.55, 0.18) * core * core;
  } else if (shape == ${SHAPES.ash}) {
    float angle = atan(q.y, q.x);
    float rim = 0.62 + 0.17 * sin(angle * 3.0 + vTone.r * 60.0) + 0.10 * sin(angle * 7.0 + 1.3);
    cover = 1.0 - smoothstep(rim - 0.22, rim, r);
    tone *= 0.82 + 0.3 * abs(vFlip);
  } else if (shape == ${SHAPES.leaf}) {
    // A blade seen more or less edge on as it tumbles, with its midrib.
    float half_ = 0.52 * (1.0 - q.y * q.y) * (0.75 + 0.25 * q.y) * max(0.18, abs(vFlip));
    cover = 1.0 - smoothstep(half_ - 0.07, half_ + 0.02, abs(q.x));
    tone *= (vFlip > 0.0 ? 1.0 : 0.74) * (1.0 - 0.32 * vDetail * (1.0 - smoothstep(0.015, 0.05, abs(q.x))));
  } else if (shape == ${SHAPES.confetti}) {
    vec2 paper = abs(q) / vec2(0.78 * max(0.14, abs(vFlip)), 0.5);
    cover = 1.0 - smoothstep(0.88, 1.0, max(paper.x, paper.y));
    tone *= vFlip > 0.0 ? 1.05 : 0.78;
  } else if (shape == ${SHAPES.glint}) {
    // Four points of light; swept, only its heart.
    float star = max(0.0, 1.0 - r) * (0.10 / (0.10 + 6.0 * abs(q.x * q.y))) , heart = 1.0 - smoothstep(0.05, 0.42, r);
    cover = mix(0.8 * soft * soft + 0.5 * heart, max(heart, star * star * 1.3), vDetail);
  } else cover = soft * soft * (0.72 + 0.28 * sin(q.x * 5.0 + vTurn.x * 9.0) * sin(q.y * 4.0 + 2.0));
  // The far end of a streak is where it was: fainter.
  float show = min(cover, 1.0) * vAlpha.x * mix(1.0, 0.45 + 0.55 * smoothstep(-1.0, 0.6, vPoint.y / (1.0 + vStretch)), min(1.0, vStretch));
  if (show < 0.004) discard;
  gl_FragColor = vec4(tone, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * show, show * vAlpha.y);
}`;

/** `value` inside [0, span). */
const wrap = (value: number, span: number) => ((value % span) + span) % span;

/** How thick a kind is at a share of the course. */
export function amountAt(kind: ParticleKind, share: number): number {
  const keys = kind.course;
  if (!keys?.length) return 1;
  const next = keys.findIndex(([at]) => at > share);
  if (next === 0) return keys[0][1];
  if (next < 0) return keys[keys.length - 1][1];
  const [from, a] = keys[next - 1], [to, b] = keys[next];
  return a + (b - a) * THREE.MathUtils.smoothstep(share, from, to);
}

/** The wind at `time` (m/s, x and z): steady, turning slowly, with gusts. */
export function windAt(air: Air, time: number, target = new THREE.Vector2()): THREE.Vector2 {
  const heading = air.heading + .45 * Math.sin(time * .05), gust = Math.max(0, Math.sin(time * .31) * Math.sin(time * .13 + 1.1));
  return target.set(Math.sin(heading), Math.cos(heading)).multiplyScalar(air.wind + air.gust * gust);
}

/** A car in the air: where it is, where it heads (rad) and its speed (m/s). */
export interface AirCar { position: THREE.Vector3; yaw: number; speed: number }

export interface AirFrame {
  circuit: CircuitId;
  /** Share of the course (or of the lap) already done. */
  share: number;
  camera: THREE.PerspectiveCamera;
  /** Height of the drawing buffer (px). */
  pixels: number;
  /** 0 none … 1 all (inside a tunnel: none). */
  amount: number;
  /** Light of the place on what does not shine by itself (linear). */
  light: THREE.Color;
  /** Headlights: 0 off … 1 on. */
  lamps: number;
  cars: readonly AirCar[];
}

export interface AirParticles {
  readonly object: THREE.Mesh;
  /** Particles drawn now. */
  readonly count: number;
  /** `dt` 0 holds them still (pause, photo). */
  update(dt: number, frame: AirFrame): void;
  hide(): void;
  setQuality(quality: 'high' | 'low'): void;
  /** Share of the quality's particles drawn (the frame-rate governor). */
  setDensity(density: number): void;
  dispose(): void;
}

export function createAirParticles(): AirParticles {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const vectors = <T>(length: number, make: () => T) => ({ value: Array.from({ length }, make) });
  const uniforms = {
    uOrigin: vectors(KINDS, () => new THREE.Vector3()), uCentre: vectors(KINDS, () => new THREE.Vector3()),
    uBox: vectors(KINDS, () => new THREE.Vector4(1, 1, 0, 1)), uFall: { value: new Array<number>(KINDS).fill(0) },
    uForm: vectors(KINDS, () => new THREE.Vector4()), uSway: vectors(KINDS, () => new THREE.Vector4()),
    uToneA: vectors(KINDS, () => new THREE.Vector4()), uToneB: vectors(KINDS, () => new THREE.Vector4()),
    uMove: vectors(KINDS, () => new THREE.Vector3()),
    uCar: vectors(CARS, () => new THREE.Vector4()), uCarWay: vectors(CARS, () => new THREE.Vector3()),
    uLight: { value: new THREE.Color(1, 1, 1) }, uTime: { value: 0 }, uAmount: { value: 0 }, uPixel: { value: 1 },
    uLamps: { value: 0 }, uStreak: { value: AIR.streak },
  };
  const material = new THREE.ShaderMaterial({
    name: 'air particles', uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    // Colour already multiplied by its cover: the same draw holds what covers (snow, leaves) and what only adds light.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'air particles';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.raycast = () => {};
  mesh.renderOrder = 4;

  let quality: 'high' | 'low' = 'high', density = 1, air: Air | null = null, circuit: CircuitId | null = null, time = 0, seen = false;
  /** How far the wind has carried the air, and each kind has fallen (m). */
  const carried = new THREE.Vector2(), fallen = new Array<number>(KINDS).fill(0);
  const wind = new THREE.Vector2(), ahead = new THREE.Vector3(), last = new THREE.Vector3(), velocity = new THREE.Vector3(), step = new THREE.Vector3();
  const count = () => { geometry.instanceCount = Math.max(1, Math.round(AIR.count[quality] * density)); };
  count();

  function choose(id: CircuitId): void {
    circuit = id;
    air = AIRS[id] ?? null;
    carried.set(0, 0);
    fallen.fill(0);
    seen = false;
    let end = 0;
    const tone = new THREE.Color();
    for (let k = 0; k < KINDS; k++) {
      const kind = air?.kinds[k];
      end += kind?.share ?? 0;
      uniforms.uBox.value[k].set(kind?.box[0] ?? 1, kind?.box[1] ?? 1, 0, !air || k >= air.kinds.length - 1 ? 2 : end);
      if (!kind) continue;
      uniforms.uForm.value[k].set(SHAPES[kind.shape], kind.size[0] / 2, kind.size[1] / 2, kind.spin ?? 0);
      uniforms.uSway.value[k].set(kind.sway[0], kind.sway[1], kind.twinkle ?? 0, kind.alpha);
      const level = kind.level ?? 1;
      tone.set(kind.tones[0]);
      uniforms.uToneA.value[k].set(tone.r * level, tone.g * level, tone.b * level, kind.glow ?? 0);
      tone.set(kind.tones[1]);
      uniforms.uToneB.value[k].set(tone.r * level, tone.g * level, tone.b * level, kind.lit ?? 0);
    }
  }

  return {
    object: mesh,
    get count() { return mesh.visible && uniforms.uAmount.value > 0 ? geometry.instanceCount : 0; },
    update(dt, frame) {
      if (frame.circuit !== circuit) choose(frame.circuit);
      mesh.visible = !!air;
      if (!air) return;
      const { camera } = frame;
      time += dt;
      windAt(air, time, wind);
      carried.addScaledVector(wind, dt);
      // How the camera moves through the air; held while the picture is held, forgotten when it is moved elsewhere.
      step.subVectors(camera.position, last);
      if (!seen || step.length() > AIR.cut) velocity.set(0, 0, 0);
      else if (dt > 0) velocity.lerp(step.divideScalar(dt), 1 - Math.exp(-dt / .05));
      last.copy(camera.position);
      seen = true;
      camera.getWorldDirection(ahead).setY(0);
      if (ahead.lengthSq() > 1e-6) ahead.normalize();
      air.kinds.forEach((kind, k) => {
        const [side, height] = kind.box, span = side * 2, tall = height * 2;
        fallen[k] = wrap(fallen[k] + kind.fall * dt, tall * 8);
        uniforms.uFall.value[k] = fallen[k];
        const centre = uniforms.uCentre.value[k].set(ahead.x * side * .62, height * .32, ahead.z * side * .62);
        uniforms.uOrigin.value[k].set(
          wrap(carried.x * kind.wind - camera.position.x - centre.x + side, span),
          wrap(-camera.position.y - centre.y + height, tall),
          wrap(carried.y * kind.wind - camera.position.z - centre.z + side, span),
        );
        uniforms.uBox.value[k].z = amountAt(kind, frame.share);
        uniforms.uMove.value[k].set(wind.x * kind.wind - velocity.x, -1.4 * kind.fall - velocity.y, wind.y * kind.wind - velocity.z).multiplyScalar(AIR.shutter);
      });
      for (let i = 0; i < CARS; i++) {
        const car = frame.cars[i], here = uniforms.uCarWay.value[i];
        here.set(0, 1, 0);
        if (!car) continue;
        here.set(Math.sin(car.yaw), Math.cos(car.yaw), 1);
        uniforms.uCar.value[i].set(car.position.x - camera.position.x, car.position.y - camera.position.y, car.position.z - camera.position.z,
          THREE.MathUtils.clamp(car.speed / 60, 0, 1));
      }
      uniforms.uLight.value.copy(frame.light);
      uniforms.uTime.value = time;
      uniforms.uAmount.value = THREE.MathUtils.clamp(frame.amount, 0, 1);
      uniforms.uPixel.value = frame.pixels * .5 * camera.projectionMatrix.elements[5];
      uniforms.uLamps.value = frame.lamps;
    },
    hide() { mesh.visible = false; seen = false; },
    setQuality(value) { quality = value; count(); },
    setDensity(value) { density = THREE.MathUtils.clamp(value, .2, 1); count(); },
    dispose() { mesh.removeFromParent(); geometry.dispose(); material.dispose(); },
  };
}
