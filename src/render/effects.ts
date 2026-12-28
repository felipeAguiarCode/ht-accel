/**
 * Arcade drift and speed effects, each one instanced draw call:
 * - smoke (R401): what a tyre throws, not a cloud that lingers. Sharp white fans off the rear contact patches,
 *   redrawn every few frames; flat dashes along the road under them; and, on a hard slide, tall curtains of vertical
 *   streaks that stand where they were born and are gone in about a third of a second. Slow slides leave only thin
 *   lines, a launch rolls out small round cloudlets, and sand comes up as low dust;
 * Everything builds up with time, smoothly: the smoke starts thin and thickens over the first seconds of a drift,
 * and a held (or linked) drift heats the rear wheels up: small licks of flame grow into the full
 * fire. A higher multiplier or style rank heats them faster; between drifts they cool off slowly and the flames die
 * down instead of vanishing.
 */
import * as THREE from 'three';
import { ARCADE_FLAME_FRAGMENT } from '../procedural/arcadeFlame';
import { SMOKE_ATLAS, SMOKE_VARIANTS, createSmokeAtlas } from '../procedural/smokeAtlas';

export interface EffectsFrame {
  /** Emission allowed (racing). */
  active: boolean;
  /** World positions of the tyre contact points: rear-left, rear-right, front-left, front-right. */
  wheels: THREE.Vector3[];
  forward: THREE.Vector3;
  right: THREE.Vector3;
  /** Car velocity in world space (m/s). */
  velocity: THREE.Vector3;
  speedKmh: number;
  /** Right-positive drift angle (rad). */
  slip: number;
  drifting: boolean;
  /** Drift multiplier (a higher one heats the tyres up faster). */
  multiplier: number;
  /** Style rank −1..6 (D..SSS): a higher rank heats the tyres up a little faster. */
  styleRank: number;
  throttle: number;
  /** Hard braking above ~80 km/h (lock-up smoke). */
  braking: boolean;
  /** Launch wheelspin 0..1 off the start lights (R180): rear tyre smoke even at low speed. */
  wheelspin?: number;
  offRoad: boolean;
  /** Tyre heat builds up during a race. */
  heat?: boolean;
  /** Touching a rail, and on which side of the car (+1 = right). */
  scraping: boolean;
  scrapeSide: number;
  scrapePoint?: THREE.Vector3;
  /** Smoke colour of the current stage light (white on the Riviera, golden at sunset). */
  smokeColor: THREE.Color;
  /** World direction toward the sun, to light the smoke. */
  camera: THREE.Camera;
  /**
   * Two-wheel driving: grounded side (+1 right wheels), lean 0..1, apparent underbody scrape 0..1 and how
   * unsettled it is 0..1. Lifted wheels make no smoke; the grounded sill throws sparks when it scrapes.
   */
  twoWheel?: { side: number; lean: number; scrape: number; unsettled: number };
}

const MAX = {
  smoke: { high: 640, low: 320 },
  sparks: { high: 840, low: 300 },
  flames: { high: 200, low: 90 },
  wind: { high: 160, low: 70 },
};

export const EFFECTS = {
  /** R401, per second and rear tyre at full slide: fans, road dashes, low-speed lines and cloudlets (launch, sand). */
  smokeRate: { high: 62, low: 30 },
  mistRate: { high: 24, low: 12 },
  whiskerRate: { high: 30, low: 15 },
  puffRate: { high: 34, low: 17 },
  /** Lives (s): a fan holds for 5 to 9 frames, a curtain for about 0.36 s. */
  fanLife: [0.075, 0.15] as const,
  mistLife: [0.13, 0.25] as const,
  whiskerLife: [0.09, 0.17] as const,
  puffLife: [0.3, 0.46] as const,
  columnLife: [0.32, 0.41] as const,
  /** Reach of a fan's longest rays and height of a curtain at full strength (m), and the time between curtains (s). */
  fanReach: [1.7, 2.75] as const,
  columnHeight: [4.3, 5.7] as const,
  /**
   * R409, the reference's slide: soft, see-through tufts low behind both rear tyres that come and go. Sprites per
   * second and tyre while a tuft lasts, its life, the seconds it blows and rests, and how solid it is. The cut fans
   * and curtains of R401 stay under it, smaller, so the close camera keeps the road in sight.
   */
  tuftRate: { high: 46, low: 22 },
  tuftLife: [0.22, 0.34] as const,
  tuftBlow: [0.1, 0.2] as const,
  tuftRest: [0.12, 0.34] as const,
  tuftAlpha: 0.6,
  heldFan: 0.2,
  heldColumn: 0.2,
  /**
   * R417, the slide of the reference: thin, pale smoke low behind both rear tyres, torn back along the way the car goes
   * and a little outward, for as long as the slide lasts. Clouds per second and tyre, their life (s), and the share of the
   * car's speed they keep.
   */
  tornRate: { high: 86, low: 40 },
  tornLife: [0.24, 0.42] as const,
  tornFollow: [0.8, 0.93] as const,
  columnGap: [0.46, 0.84] as const,
  /** The inner rear tyre's share of the outer one's smoke. */
  smokeInner: 0.8,
  /** Fans take over from the thin lines across these speeds (km/h). */
  fanSpeed: [62, 118] as const,
  /** Flame licks per second per rear wheel at full heat. */
  flameRate: { high: 51, low: 27 },
  /**
   * Smoke: seconds for the first fans to open fully, their share of a long drift's size, and the seconds the drift
   * takes to reach it (and to lose it again).
   */
  smokeAttack: 0.3,
  smokeStart: 0.68,
  smokeBuildTime: 3.5,
  smokeFadeTime: 1.4,
  /**
   * Heat: seconds of drifting at ×1 to reach full fire (a higher multiplier and style rank go faster), seconds to
   * cool down from full, and the heat range where the flames fade in.
   */
  burnTime: 11,
  burnCoolTime: 4.5,
  flameHeat: [0.36, 1] as const,
  /** Wind streaks: speed range, tube around the camera path (m) and streak stretch (s). */
  windStart: 110,
  windFull: 300,
  windRadius: [2.0, 8] as const,
  windStretch: 0.07,
};

import { content } from '../content/catalog';
const sparkDensity = content.effects.sparks ?? 1;
for (const tier of ['high', 'low'] as const) {
  for (const rate of [EFFECTS.smokeRate, EFFECTS.mistRate, EFFECTS.whiskerRate, EFFECTS.puffRate, EFFECTS.tuftRate, EFFECTS.tornRate]) rate[tier] *= content.effects.smoke ?? 1;
  EFFECTS.flameRate[tier] *= content.effects.fire ?? 1;
}

const SMOKE_SHADE = new THREE.Color('#a5a7ad');
const DUST = new THREE.Color('#d9c29a');
const bleach = new THREE.Color();
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const smooth = (edge0: number, edge1: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Plumes stretch away from the point of emission in world space and turn their width toward the camera. */
const FLAME_VERTEX = /* glsl */`
attribute vec3 iPos;
attribute vec3 iVel; // vector from root to tip of the plume
attribute vec4 iData; // width, opacity, phase, age
varying vec2 vUv;
varying float vOpacity;
varying float vPhase;
varying float vAge;
varying float vTyreDepth;
void main() {
  vUv = vec2(position.x * 2.0, position.y + 0.5);
  vec4 root = viewMatrix * vec4(iPos, 1.0);
  vec3 axis = mat3(viewMatrix) * iVel;
  vec2 side = vec2(axis.y, -axis.x);
  float span = length(side);
  side = span > 0.0001 ? side / span : vec2(1.0, 0.0);
  vec4 mv = root + vec4(axis * vUv.y, 0.0);
  mv.xy += side * position.x * iData.x;
  vTyreDepth = -mv.z;
  vOpacity = iData.y;
  vPhase = iData.z;
  vAge = iData.w;
  gl_Position = projectionMatrix * mv;
  if (root.z > -0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}`;

/**
 * Smoke sprites, one cell of the procedural atlas each. A cloud (iAxis zero) is a billboard turned by its own angle;
 * a jet is rooted at iPos, stretches along iAxis in the world and turns its width toward the camera.
 */
const SMOKE_VERTEX = /* glsl */`
attribute vec3 iPos;
attribute vec4 iData; // size, alpha, rotation (jet: break-up 0..1, negative: mirrored), variant + shade (fract)
attribute float iGround; // road height under the sprite
attribute vec3 iAxis; // jet: root to tip (m)
varying vec2 vUv;
varying vec2 vCell;
varying float vAlpha;
varying float vShade;
varying float vFade;
varying float vHeight;
varying float vBreak;
uniform vec2 uGrid;
uniform vec3 uRoadUp; // the road's normal under the car: jets are cut along it, clouds along a level floor
void main() {
  vUv = position.xy + 0.5;
  vec3 up = viewMatrix[1].xyz;
  float variant = floor(iData.w);
  vShade = fract(iData.w);
  vCell = vec2(mod(variant, uGrid.x), floor(variant / uGrid.x));
  vec4 mv = viewMatrix * vec4(iPos, 1.0);
  vec3 axis = mat3(viewMatrix) * iAxis;
  float far = max(-mv.z, -mv.z - axis.z);
  vec3 offset;
  if (dot(iAxis, iAxis) > 0.0001) {
    vec2 side = vec2(axis.y, -axis.x);
    float span = length(side);
    side = span > 0.0001 ? side / span : vec2(1.0, 0.0);
    offset = axis * vUv.y + vec3(side * position.x * iData.x, 0.0);
    if (iData.z < 0.0) vUv.x = 1.0 - vUv.x;
    vBreak = abs(iData.z);
    up = mat3(viewMatrix) * uRoadUp;
  } else {
    float c = cos(iData.z), s = sin(iData.z);
    offset = vec3(c * position.x - s * position.y, s * position.x + c * position.y, 0.0) * iData.x;
    vBreak = 0.0;
  }
  mv.xyz += offset;
  // Height of this corner above the road.
  vHeight = iPos.y - iGround + dot(up, offset);
  vFade = smoothstep(0.9, 2.8, -mv.z);
  vAlpha = iData.y;
  gl_Position = projectionMatrix * mv;
  // R293: a sprite that cannot show (dead, or faded out against the camera, where it would fill the whole view)
  // is clipped whole here: the fragment stage would only have thrown every one of its pixels away.
  if (vAlpha * smoothstep(0.9, 2.8, far) < 0.004) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}`;

/** Shapes cut from the procedural atlas in two tones. A jet breaks up from its flanks and tips into single strokes. */
const SMOKE_FRAGMENT = /* glsl */`
uniform sampler2D uAtlas;
uniform vec2 uGrid;
uniform vec3 uLight;
uniform vec3 uShadow;
uniform vec3 uInk;
varying vec2 vUv;
varying vec2 vCell;
varying float vAlpha;
varying float vShade;
varying float vFade;
varying float vHeight;
varying float vBreak;
void main() {
  vec4 texel = texture2D(uAtlas, (vCell + vUv) / uGrid);
  float cover = texel.a * smoothstep(vBreak * .9 - .24, vBreak * .9 + .02, texel.b);
  float alpha = cover * vFade * vAlpha * smoothstep(-.08, .045, vHeight);
  if (alpha < .012) discard;
  vec3 paint = mix(uLight, uShadow, texel.g) * (.95 + .10 * vShade);
  gl_FragColor = vec4(mix(paint, uInk, texel.r * .89), alpha);
  #include <colorspace_fragment>
}`;

const STREAK_VERTEX = /* glsl */`
attribute vec3 iPos;
attribute vec3 iVel;
attribute vec3 iData; // width, alpha, heat
uniform float uStretch;
varying vec2 vUv;
varying float vAlpha;
varying float vHeat;
void main() {
  vec4 head = viewMatrix * vec4(iPos, 1.0);
  vec4 tail = viewMatrix * vec4(iPos - iVel * uStretch, 1.0);
  vec2 dir = head.xy - tail.xy;
  float len = length(dir);
  dir = len > 1e-5 ? dir / len : vec2(0.0, 1.0);
  vec4 mv = mix(tail, head, position.y + 0.5);
  // Keep the plane's front face toward the lens for every projected streak direction.
  mv.xy += vec2(dir.y, -dir.x) * position.x * iData.x;
  vUv = position.xy;
  vAlpha = iData.y;
  vHeat = iData.z;
  gl_Position = projectionMatrix * mv;
}`;

const STREAK_FRAGMENT = /* glsl */`
uniform vec3 uHot;
uniform vec3 uCore;
varying vec2 vUv;
varying float vAlpha;
varying float vHeat;
void main() {
  float across = 1.0 - abs(vUv.x) * 2.0;
  float along = vUv.y + 0.5;
  float alpha = across * smoothstep(0.0, 0.55, along) * vAlpha;
  if (alpha < 0.005) discard;
  vec3 color = mix(uHot, uCore, clamp(across * along * vHeat, 0.0, 1.0));
  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

interface Pool {
  mesh: THREE.Mesh;
  geometry: THREE.InstancedBufferGeometry;
  pos: Float32Array;
  data: Float32Array;
  vel?: Float32Array;
  count: number;
  cursor: number;
}

function createPool(count: number, dataSize: 3 | 4, material: THREE.ShaderMaterial, withVelocity: boolean, renderOrder: number): Pool {
  const geometry = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.getAttribute('position'));
  const pos = new Float32Array(count * 3);
  const data = new Float32Array(count * dataSize);
  geometry.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('iData', new THREE.InstancedBufferAttribute(data, dataSize).setUsage(THREE.DynamicDrawUsage));
  let vel: Float32Array | undefined;
  if (withVelocity) {
    vel = new Float32Array(count * 3);
    geometry.setAttribute('iVel', new THREE.InstancedBufferAttribute(vel, 3).setUsage(THREE.DynamicDrawUsage));
  }
  geometry.instanceCount = count;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = renderOrder;
  return { mesh, geometry, pos, data, vel, count, cursor: 0 };
}

function markDirty(pool: Pool): void {
  (pool.geometry.getAttribute('iPos') as THREE.InstancedBufferAttribute).needsUpdate = true;
  (pool.geometry.getAttribute('iData') as THREE.InstancedBufferAttribute).needsUpdate = true;
  if (pool.vel) (pool.geometry.getAttribute('iVel') as THREE.InstancedBufferAttribute).needsUpdate = true;
}

interface Particle {
  alive: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number;
  size: number; grow: number; alpha: number; seed: number; ground: number; heat: number;
  /** Smoke only: rotation (a jet: ±1, mirrored or not), spin (rad/s), atlas variant, brightness, growth rate, swirl. */
  rot: number; spin: number; variant: number; shade: number; growRate: number; swirl: number;
  /** A jet: its root to tip at birth (m), the length it ends its life with (×) and the seconds it takes to open. */
  jet: boolean; /** A cloudlet that travels with the road's slope under the car. */ ride: boolean; ax: number; ay: number; az: number; stretch: number; open: number;
}
interface FlameParticle extends Particle { trail: THREE.Vector3 }
const makeParticles = (count: number): Particle[] => Array.from({ length: count }, () => ({
  alive: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1, size: 1, grow: 1, alpha: 0, seed: 0, ground: 0, heat: 1,
  rot: 0, spin: 0, variant: 0, shade: 0, growRate: 2.4, swirl: 0,
  jet: false, ride: false, ax: 0, ay: 0, az: 0, stretch: 1, open: 0,
}));
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export interface DriftEffects {
  update(dt: number, frame: EffectsFrame): void;
  /** A curtain of streaks off the outer rear tyre and a flurry of fans (drift entry, transfer, multiplier up). */
  smokeBurst(frame: EffectsFrame, puffs: number): void;
  /** A crash burst at the contact, with an optional direction away from the struck surface. */
  sparkBurst(position: THREE.Vector3, velocity: THREE.Vector3, count: number, away?: THREE.Vector3): void;
  /**
   * Guard rail impact: a short spark fan along the rail and back over the road
   * (`away`: unit direction from the rail toward the road; `severity` 0.35..1.4).
   */
  railShower(position: THREE.Vector3, velocity: THREE.Vector3, away: THREE.Vector3, severity: number): void;
  /** Back on four wheels: a puff from the tyres that came down (+ a few sparks on a hard landing). */
  twoWheelLanding(frame: EffectsFrame, side: number, strength: number): void;
  /** R410: down from a jump: white smoke off the rear tyres as they take the weight, a wisp off the fronts. */
  touchdown(frame: EffectsFrame, strength: number): void;
  /** A puff of grey dust and debris smoke at a hit. */
  dustBurst(position: THREE.Vector3, velocity: THREE.Vector3, away: THREE.Vector3, count: number): void;
  /**
   * R338: one puff at a world point: a wreck's skidding tyres, its crashed engine, the player's dented hood. `size`
   * the puff's start (it grows ×2.5), `shade` 0 black … 1 white, `alpha` its opacity, `life` in seconds.
   */
  smokePuff(position: THREE.Vector3, velocity: THREE.Vector3, size: number, shade: number, alpha: number, life: number): void;
  setQuality(quality: 'high' | 'low'): void;
  setFlameColor(color: THREE.Color): void;
  /**
   * R293: smoke density 0.4..1 from the frame-rate governor's lightest steps. Fewer jets, each a little more
   * opaque, so the drift's smoke reads the same while the GPU blends fewer layers of it.
   */
  setDensity(density: number): void;
  reset(): void;
  readonly light: THREE.PointLight;
  stats(): { smoke: number; sparks: number; flames: number; wind: number; build: number; heat: number };
  /** Smoke build-up and wheel heat, 0..1 (tyre marks darken with the build-up). */
  levels(): { build: number; heat: number };
  dispose(): void;
}

export function createDriftEffects(scene: THREE.Scene): DriftEffects {
  let quality: 'high' | 'low' = 'high';
  const atlas = createSmokeAtlas();
  const roadUp = new THREE.Vector3(0, 1, 0);
  const smokeMaterial = new THREE.ShaderMaterial({
    vertexShader: SMOKE_VERTEX, fragmentShader: SMOKE_FRAGMENT, transparent: true, depthWrite: false, toneMapped: false,
    // Plain alpha blending for the colour. The frame's own alpha keeps what the smoke leaves uncovered, and the ink pass
    // (post.ts) reads it: the car's outline goes under the smoke in front of it instead of being drawn over it.
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      uAtlas: { value: atlas },
      uGrid: { value: new THREE.Vector2(SMOKE_ATLAS.columns, SMOKE_ATLAS.rows) },
      uLight: { value: new THREE.Color('#ffffff') },
      uShadow: { value: new THREE.Color('#b9c4d6') },
      uInk: { value: new THREE.Color('#23364f') },
      uRoadUp: { value: roadUp },
    },
  });
  const flameMaterial = new THREE.ShaderMaterial({
    defines: { TYRE_FLAME: 1 },
    uniforms: { uFlame: { value: new THREE.Color('#ff7624') }, uJet: { value: 0 } },
    vertexShader: FLAME_VERTEX, fragmentShader: ARCADE_FLAME_FRAGMENT, transparent: true, depthWrite: false, toneMapped: false,
  });
  const sparkMaterial = new THREE.ShaderMaterial({
    // Normal blending: additive sparks vanish over white smoke; these stay hot orange/yellow anywhere.
    vertexShader: STREAK_VERTEX, fragmentShader: STREAK_FRAGMENT, transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { uStretch: { value: 0.079 }, uHot: { value: new THREE.Color('#ff7615').multiplyScalar(1.25) }, uCore: { value: new THREE.Color('#fff5b9').multiplyScalar(1.48) } },
  });
  const windMaterial = new THREE.ShaderMaterial({
    vertexShader: STREAK_VERTEX, fragmentShader: STREAK_FRAGMENT, transparent: true, depthWrite: false,
    uniforms: { uStretch: { value: EFFECTS.windStretch }, uHot: { value: new THREE.Color('#ffffff') }, uCore: { value: new THREE.Color('#ffffff') } },
  });
  const smokePool = createPool(MAX.smoke.high, 4, smokeMaterial, false, 5);
  const smokeGround = new Float32Array(MAX.smoke.high);
  const smokeGroundAttribute = new THREE.InstancedBufferAttribute(smokeGround, 1).setUsage(THREE.DynamicDrawUsage);
  smokePool.geometry.setAttribute('iGround', smokeGroundAttribute);
  const smokeAxis = new Float32Array(MAX.smoke.high * 3);
  const smokeAxisAttribute = new THREE.InstancedBufferAttribute(smokeAxis, 3).setUsage(THREE.DynamicDrawUsage);
  smokePool.geometry.setAttribute('iAxis', smokeAxisAttribute);
  const flamePool = createPool(MAX.flames.high, 4, flameMaterial, true, 7);
  flamePool.geometry.name = 'tyre-flame-trails';
  flamePool.geometry.instanceCount = 0;
  const sparkPool = createPool(MAX.sparks.high, 3, sparkMaterial, true, 8);
  const windPool = createPool(MAX.wind.high, 3, windMaterial, true, 9);
  const smoke = makeParticles(MAX.smoke.high);
  const flames: FlameParticle[] = makeParticles(MAX.flames.high).map(particle => ({ ...particle, trail: new THREE.Vector3() }));
  const sparks = makeParticles(MAX.sparks.high);
  const wind = makeParticles(MAX.wind.high);
  scene.add(smokePool.mesh, flamePool.mesh, sparkPool.mesh, windPool.mesh);
  const light = new THREE.PointLight(0xff7a2a, 0, 9, 1.6);
  scene.add(light);
  const carry = { smoke: [0, 0, 0, 0], mist: [0, 0, 0, 0], whiskers: [0, 0, 0, 0], puffs: [0, 0, 0, 0], tufts: [0, 0, 0, 0], torn: [0, 0, 0, 0], flames: [0, 0, 0, 0], wind: 0, scrape: 0, underbody: 0 };
  const lastWheels = Array.from({ length: 4 }, () => new THREE.Vector3());
  let lastWheelsValid = false;
  const lastScrapePoint = new THREE.Vector3();
  let hasScrapePoint = false;
  const along = new THREE.Vector3();
  const point = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const flameFlow = new THREE.Vector3();
  const cameraPosition = new THREE.Vector3();
  const cameraForward = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let flicker = 0;
  let smokeBuild = 0;
  /** How far the fans have opened since the tyres let go, and the seconds to the next curtain. */
  let smokeOpen = 0;
  let columnWait = 0;
  let heat = 0;
  let tyreFlare = 0;
  let flareWait = 0;
  /** R293: share of the jets emitted, and how much more opaque each one is to make up for the rest. */
  let density = 1;
  let densityAlpha = 1;

  const limit = (kind: keyof typeof MAX) => MAX[kind][quality];
  function take<T extends Particle>(list: T[], pool: Pool, kind: keyof typeof MAX): T {
    const max = limit(kind);
    const particle = list[pool.cursor % max];
    pool.cursor = (pool.cursor + 1) % max;
    return particle;
  }

  /** The outside of the slide: +1 right, −1 left (a positive slip turns right). */
  const outerSide = (frame: EffectsFrame) => frame.slip > 0 ? -1 : 1;

  /** The road's normal from the four contact patches: on a banked bend the jets lean with it instead of cutting into it. */
  function readRoad(frame: EffectsFrame): void {
    const [rl, rr, fl, fr] = frame.wheels;
    point.copy(fl).add(fr).sub(rl).sub(rr);
    spot.copy(rr).add(fr).sub(rl).sub(fl);
    roadUp.crossVectors(point, spot);
    if (roadUp.y < 0) roadUp.negate();
    if (frame.twoWheel || roadUp.y < 0.5 * roadUp.length()) roadUp.set(0, 1, 0);
    else roadUp.normalize();
  }

  /** The direction the road takes the smoke: against the car's travel (its tail when it hardly moves). */
  function trail(frame: EffectsFrame): THREE.Vector3 {
    along.set(-frame.velocity.x, 0, -frame.velocity.z);
    if (along.lengthSq() < 1) along.set(-frame.forward.x, 0, -frame.forward.z);
    return along.normalize();
  }

  /**
   * One jet rooted at `at`: `out`, `up` and `back` are its reach (m) to the tyre's side, off the road and against the
   * travel; `follow` is the share of the car's speed it keeps, `age` how long ago in this frame it was born.
   */
  function emitJet(kind: 'fan' | 'column' | 'mist' | 'whisker', frame: EffectsFrame, at: THREE.Vector3, side: number, out: number, up: number, back: number, width: number, follow: number, alpha: number, life: number, age = 0): Particle {
    const p = take(smoke, smokePool, 'smoke');
    const flow = trail(frame);
    p.alive = p.jet = true;
    p.x = at.x; p.y = at.y + 0.02; p.z = at.z;
    p.ground = at.y - 0.04;
    // Along the road and off it: the flat directions are laid onto the road's plane.
    const flatX = frame.right.x * side * out + flow.x * back, flatZ = frame.right.z * side * out + flow.z * back;
    p.ax = flatX + roadUp.x * up;
    p.ay = roadUp.y * up - (flatX * roadUp.x + flatZ * roadUp.z) / roadUp.y;
    p.az = flatZ + roadUp.z * up;
    p.vx = frame.velocity.x * follow; p.vz = frame.velocity.z * follow;
    p.vy = -(p.vx * roadUp.x + p.vz * roadUp.z) / roadUp.y;
    p.age = age;
    p.x += p.vx * age; p.y += p.vy * age; p.z += p.vz * age;
    p.life = life;
    p.size = width;
    p.grow = width * 1.18;
    p.alpha = Math.min(0.97, alpha);
    p.rot = Math.random() < 0.5 ? -1 : 1;
    p.spin = p.swirl = 0;
    p.variant = pick(SMOKE_VARIANTS[kind]);
    p.shade = rand(0.5, 0.99);
    p.seed = Math.random();
    p.heat = 1;
    p.stretch = 1.3;
    p.open = 0.022;
    return p;
  }

  function emitFan(frame: EffectsFrame, at: THREE.Vector3, side: number, strength: number, age = 0): void {
    // About one in six flares up well past the others.
    const flare = Math.random() < 0.16 ? 1.4 : 1;
    const reach = rand(EFFECTS.fanReach[0], EFFECTS.fanReach[1]) * (0.34 + 0.66 * strength) * flare * (frame.drifting ? EFFECTS.heldFan : 1);
    emitJet('fan', frame, at, side, reach * rand(0.32, 0.86), reach * rand(0.56, 0.98), reach * rand(0.1, 0.5),
      reach * rand(1.35, 1.8), rand(0.3, 0.62), (0.74 + 0.24 * strength) * densityAlpha, rand(EFFECTS.fanLife[0], EFFECTS.fanLife[1]), age);
  }

  /** The curtain: one wide sheet and two thinner ones beside it, standing still on the road. */
  function emitColumn(frame: EffectsFrame, at: THREE.Vector3, side: number, strength: number): void {
    const height = rand(EFFECTS.columnHeight[0], EFFECTS.columnHeight[1]) * (0.5 + 0.5 * strength) * EFFECTS.heldColumn;
    const sheets = quality === 'high' && density > 0.7 ? 3 : 1;
    for (let i = 0; i < sheets; i++) {
      const main = i === 0;
      const apart = main ? 0 : (i === 1 ? 1 : -0.6) * rand(0.55, 1);
      point.copy(at).addScaledVector(frame.right, side * (0.3 + apart)).addScaledVector(trail(frame), main ? 0.3 : rand(0.4, 1.5));
      const p = emitJet('column', frame, point, side, rand(0.05, 0.3), height * (main ? 1 : rand(0.5, 0.82)), rand(0, 0.3),
        height * (main ? rand(0.42, 0.5) : rand(0.2, 0.3)), 0.015, main ? 0.97 : 0.84, rand(EFFECTS.columnLife[0], EFFECTS.columnLife[1]) * (main ? 1 : 0.8));
      p.stretch = 0.42;
      p.grow = p.size * 0.86;
      p.open = 0.034;
    }
  }

  let lastPuff: Particle | null = null;
  /** A soft round cloudlet left behind: a launch, a landing, sand under the tyres. */
  function emitPuff(frame: EffectsFrame, at: THREE.Vector3, side: number, strength: number, age = 0): void {
    const p = take(smoke, smokePool, 'smoke');
    p.alive = true;
    p.jet = p.ride = false;
    p.x = at.x - frame.forward.x * 0.25 + rand(-0.14, 0.14);
    p.y = at.y + rand(0.12, 0.3);
    p.z = at.z - frame.forward.z * 0.25 + rand(-0.14, 0.14);
    p.ground = at.y - 0.04;
    lastPuff = p;
    const back = rand(0.8, 2.6), out = side * rand(0.3, 1.7);
    p.vx = frame.velocity.x * 0.06 - frame.forward.x * back + frame.right.x * out;
    p.vy = rand(0.25, 0.8);
    p.vz = frame.velocity.z * 0.06 - frame.forward.z * back + frame.right.z * out;
    p.age = age;
    p.life = rand(EFFECTS.puffLife[0], EFFECTS.puffLife[1]) * (0.75 + 0.25 * strength);
    p.size = rand(0.5, 0.75);
    p.grow = rand(1.4, 2.15) * (0.65 + 0.35 * strength);
    p.growRate = rand(5, 8);
    p.alpha = Math.min(0.95, (0.5 + 0.4 * strength) * densityAlpha);
    p.rot = Math.random() * Math.PI * 2;
    p.spin = rand(-0.9, 0.9);
    p.variant = pick(SMOKE_VARIANTS.puff);
    p.shade = rand(0.5, 0.99);
    p.seed = Math.random();
    p.swirl = Math.random() * Math.PI * 2;
    p.heat = 1;
  }

  /** A tuft of the held slide: a cloudlet that stays low, see-through and short-lived. */
  function emitTuft(frame: EffectsFrame, at: THREE.Vector3, side: number, strength: number, age = 0): void {
    emitPuff(frame, at, side, strength, age);
    const p = lastPuff!;
    // It keeps most of the car's speed, so it hangs behind the wheel for its whole life instead of jumping past the lens.
    const follow = rand(0.82, 0.9);
    p.vx = frame.velocity.x * follow + frame.right.x * side * rand(0.4, 1.8);
    p.vz = frame.velocity.z * follow + frame.right.z * side * rand(0.4, 1.8);
    // Along the road's own slope: at this speed a climb would swallow it within its life.
    p.vy = rand(0.25, 0.7) - (p.vx * roadUp.x + p.vz * roadUp.z) / roadUp.y;
    p.ride = true;
    p.life = rand(EFFECTS.tuftLife[0], EFFECTS.tuftLife[1]);
    p.size = rand(0.5, 0.75);
    p.grow = rand(1.5, 2.3);
    p.alpha = EFFECTS.tuftAlpha * rand(0.75, 1.15) * densityAlpha;
  }

  /** The smoke of a slide (R417): low, thin, and left behind faster than a tuft. */
  function emitTorn(frame: EffectsFrame, at: THREE.Vector3, side: number, strength: number, age: number): void {
    emitPuff(frame, at, side, strength, age);
    const p = lastPuff!, follow = rand(EFFECTS.tornFollow[0], EFFECTS.tornFollow[1]), out = side * rand(0.4, 4.2);
    p.vx = frame.velocity.x * follow + frame.right.x * out;
    p.vz = frame.velocity.z * follow + frame.right.z * out;
    p.vy = rand(0.1, 0.6) - (p.vx * roadUp.x + p.vz * roadUp.z) / roadUp.y;
    p.ride = true;
    p.life = rand(EFFECTS.tornLife[0], EFFECTS.tornLife[1]);
    p.size = rand(0.45, 0.72);
    p.grow = rand(1.5, 2.6);
    p.alpha = rand(0.6, 0.92) * (0.4 + 0.6 * strength) * densityAlpha;
  }

  /** Emit `rate` per second from a wheel, spread over the path it travelled this frame (no gaps at speed). */
  function stream(bank: number[], index: number, wheel: THREE.Vector3, rate: number, dt: number, emit: (at: THREE.Vector3, age: number) => void): void {
    const before = bank[index];
    bank[index] += rate * dt;
    const count = Math.floor(bank[index]);
    for (let k = 0; k < count; k++) {
      const fraction = Math.min(1, (k + 1 - before) / Math.max(1e-6, bank[index] - before));
      emit(spot.copy(lastWheels[index]).lerp(wheel, fraction), (1 - fraction) * dt);
    }
    bank[index] -= count;
  }

  function emitSpark(x: number, y: number, z: number, vx: number, vy: number, vz: number, ground: number, life: number, width: number, heat = 1): void {
    const p = take(sparks, sparkPool, 'sparks');
    p.alive = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.age = 0;
    p.life = life;
    p.size = width;
    p.ground = ground;
    p.heat = heat;
    p.alpha = 1;
  }

  /** One flame; `level` 0..1 grows it from a small lick to a full tongue of fire. */
  function emitFlame(frame: EffectsFrame, wheel: THREE.Vector3, level = 1): void {
    const p = take(flames, flamePool, 'flames');
    const length = rand(0.85, 1.5) * (0.39 + 0.61 * level) * (0.92 + 1.25 * smooth(50, 245, frame.speedKmh));
    const spread = rand(-0.18, 0.18) * length;
    p.alive = true;
    p.x = wheel.x - flameFlow.x * 0.12 + rand(-0.12, 0.12);
    p.y = wheel.y + rand(0.04, 0.16);
    p.z = wheel.z - flameFlow.z * 0.12 + rand(-0.12, 0.12);
    p.trail.set(-flameFlow.x * length + flameFlow.z * spread, rand(0.24, 0.58) + length * 0.14,
      -flameFlow.z * length - flameFlow.x * spread);
    p.vx = frame.velocity.x * 0.77 + rand(-0.4, 0.4);
    p.vy = rand(0.9, 2.2) * (0.45 + 0.55 * level);
    p.vz = frame.velocity.z * 0.77 + rand(-0.4, 0.4);
    p.age = 0;
    p.life = rand(0.14, 0.24) * (0.62 + 0.38 * level);
    p.size = rand(0.42, 0.83) * (0.43 + 0.57 * level);
    p.alpha = 0.75 + 0.25 * level;
    p.seed = Math.random();
  }

  function emitWind(frame: EffectsFrame, level: number): void {
    const p = take(wind, windPool, 'wind');
    const speed = frame.velocity.length();
    if (speed < 1) return;
    tmp.copy(frame.velocity).divideScalar(speed);
    // A ring around the travel axis ahead of the camera, kept off the car and mostly off the road surface.
    const angle = rand(-Math.PI * 0.95, Math.PI * 0.95) + Math.PI / 2;
    const radius = rand(EFFECTS.windRadius[0], EFFECTS.windRadius[1]);
    const lateral = Math.cos(angle) * radius;
    const up = Math.abs(Math.sin(angle)) * radius * 0.55 + 0.4;
    const ahead = rand(14, 40);
    p.alive = true;
    p.x = cameraPosition.x + tmp.x * ahead + frame.right.x * lateral;
    p.y = cameraPosition.y - 1.2 + up;
    p.z = cameraPosition.z + tmp.z * ahead + frame.right.z * lateral;
    // Static in the world: the streak is stretched by the car's own velocity (relative wind).
    p.vx = frame.velocity.x;
    p.vy = 0;
    p.vz = frame.velocity.z;
    p.age = 0;
    p.life = rand(0.3, 0.55);
    p.size = rand(0.03, 0.075);
    p.alpha = rand(0.18, 0.42) * (0.4 + 0.6 * level);
  }

  function writeSmoke(): number {
    const pool = smokePool;
    const max = limit('smoke');
    let alive = 0;
    for (let i = 0; i < max; i++) {
      const p = smoke[i];
      if (!p.alive) continue;
      const o3 = alive * 3, o4 = alive * 4;
      const t = p.age / p.life;
      pool.pos[o3] = p.x; pool.pos[o3 + 1] = p.y; pool.pos[o3 + 2] = p.z;
      // A jet rides on the road, whatever its slope.
      smokeGround[alive] = p.jet ? p.y - 0.06 : p.ride ? p.y - 0.2 : p.ground;
      if (p.jet) {
        // Shoots out in a frame or two, then either stretches (fans) or sinks back to the road (curtains).
        const reach = Math.min(1, 0.4 + 0.6 * p.age / p.open) * (1 + (p.stretch - 1) * t ** 1.3);
        smokeAxis[o3] = p.ax * reach; smokeAxis[o3 + 1] = p.ay * reach; smokeAxis[o3 + 2] = p.az * reach;
        pool.data[o4] = p.size + (p.grow - p.size) * t;
        pool.data[o4 + 1] = p.alpha * (1 - t * t);
        pool.data[o4 + 2] = p.rot * (0.02 + 0.92 * t ** 1.5);
      } else {
        smokeAxis[o3] = smokeAxis[o3 + 1] = smokeAxis[o3 + 2] = 0;
        pool.data[o4] = p.size + (p.grow - p.size) * (1 - Math.exp(-p.growRate * p.age));
        pool.data[o4 + 1] = p.alpha * Math.min(1, p.age / 0.05) * (1 - t) ** 1.35;
        pool.data[o4 + 2] = p.rot;
      }
      pool.data[o4 + 3] = p.variant + Math.min(0.999, p.shade);
      alive++;
    }
    // One hidden sprite stays in the draw, so the first puff of a race does not meet a cold pipeline.
    if (!alive) pool.data[1] = 0;
    pool.geometry.instanceCount = Math.max(1, alive);
    markDirty(pool);
    smokeGroundAttribute.needsUpdate = true;
    smokeAxisAttribute.needsUpdate = true;
    return alive;
  }

  function writeFlames(): number {
    const pool = flamePool;
    const max = limit('flames');
    let alive = 0;
    for (let i = 0; i < max; i++) {
      const p = flames[i];
      if (!p.alive) continue;
      const o3 = alive * 3, o4 = alive * 4;
      const t = p.age / p.life;
      const reach = 0.66 + 0.76 * t;
      pool.pos[o3] = p.x; pool.pos[o3 + 1] = p.y; pool.pos[o3 + 2] = p.z;
      pool.vel![o3] = p.trail.x * reach; pool.vel![o3 + 1] = p.trail.y; pool.vel![o3 + 2] = p.trail.z * reach;
      pool.data[o4] = p.size * (1 - t * 0.43);
      pool.data[o4 + 1] = p.alpha * (1 - t * t) ** 1.1;
      pool.data[o4 + 2] = p.seed;
      pool.data[o4 + 3] = t;
      alive++;
    }
    pool.geometry.instanceCount = alive;
    if (alive > 0) markDirty(pool);
    return alive;
  }

  function writeStreaks(list: Particle[], pool: Pool, kind: 'sparks' | 'wind'): number {
    const max = limit(kind);
    let alive = 0;
    for (let i = 0; i < pool.count; i++) {
      const p = list[i];
      const o3 = i * 3;
      if (!p.alive || i >= max) { pool.data[o3] = 0; pool.data[o3 + 1] = 0; continue; }
      alive++;
      pool.pos[o3] = p.x; pool.pos[o3 + 1] = p.y; pool.pos[o3 + 2] = p.z;
      pool.vel![o3] = p.vx; pool.vel![o3 + 1] = p.vy; pool.vel![o3 + 2] = p.vz;
      const t = p.age / p.life;
      pool.data[o3] = p.size;
      pool.data[o3 + 1] = kind === 'wind' ? p.alpha * Math.min(1, t * 5) * Math.min(1, (1 - t) * 3) : p.alpha * (1 - t * t);
      pool.data[o3 + 2] = kind === 'wind' ? 1 : p.heat * (1 - t * 0.6);
    }
    pool.geometry.instanceCount = max;
    markDirty(pool);
    return alive;
  }

  const counts = { smoke: 0, sparks: 0, flames: 0, wind: 0 };
  /** The two rear tyres' tufts: seconds left blowing (> 0) or resting (< 0). */
  const tuftClock = [0, 0];

  return {
    setFlameColor(color) {
      flameMaterial.uniforms.uFlame.value.copy(color);
      light.color.copy(color);
    },
    light,
    update(rawDt, frame) {
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      frame.camera.getWorldPosition(cameraPosition);
      frame.camera.getWorldDirection(cameraForward);
      const uniforms = smokeMaterial.uniforms;
      // The stage's light, bleached: the smoke stays the whitest thing on the road at any hour.
      const { r, g, b } = frame.smokeColor, peak = Math.max(r, g, b);
      uniforms.uLight.value.copy(frame.smokeColor).lerp(bleach.setRGB(peak, peak, peak), .5);
      uniforms.uShadow.value.copy(uniforms.uLight.value).multiplyScalar(.67).lerp(SMOKE_SHADE, .35);
      const [rl, rr, fl, fr] = frame.wheels;
      if (frame.active && dt > 0) {
        const slip = Math.abs(frame.slip);
        const pace = smooth(45, 200, frame.speedKmh);
        const sliding = frame.drifting && frame.speedKmh > 45;
        // Build-up: the fans grow with the seconds of a drift; heat climbs over a long one.
        smokeBuild = sliding ? Math.min(1, smokeBuild + dt / EFFECTS.smokeBuildTime) : Math.max(0, smokeBuild - dt / EFFECTS.smokeFadeTime);
        const heatRate = (0.75 + 0.12 * (frame.multiplier - 1)) * (1 + 0.06 * Math.max(0, frame.styleRank)) * (0.6 + 0.4 * pace) / EFFECTS.burnTime;
        heat = frame.heat && sliding ? Math.min(1, heat + heatRate * dt) : Math.max(0, heat - dt / EFFECTS.burnCoolTime);
        const thickness = EFFECTS.smokeStart + (1 - EFFECTS.smokeStart) * smooth(0, 1, smokeBuild);
        // Drift smoke, plus lighter smoke from a sliding grip turn or a lock-up.
        let strength = 0;
        if (sliding) strength = Math.max(0.45, Math.min(1, slip / 0.45)) * (0.4 + 0.6 * pace)
          // R410: the smoke comes off the driven wheels: off the throttle the slide only writes on the road.
          * (0.18 + 0.82 * frame.throttle) * smooth(0.05, 0.2, slip) * thickness;
        else if (slip > 0.1 && frame.speedKmh > 70) strength = 0.3 * smooth(0.1, 0.3, slip);
        if (frame.braking) strength = Math.max(strength, 0.32);
        const dust = frame.offRoad && frame.speedKmh > 40;
        if (!lastWheelsValid || lastWheels[0].distanceToSquared(rl) > 16) {
          lastWheels.forEach((point, index) => point.copy(frame.wheels[index]));
        }
        // Two wheels: the lifted pair makes no smoke at all (wheel side −1 = left, +1 = right).
        const tipped = frame.twoWheel && frame.twoWheel.lean > 0.35 ? frame.twoWheel : null;
        const lifted = (wheelSide: number) => tipped !== null && wheelSide === -tipped.side;
        // The nose points into the bend: the loaded, smoking tyre is the one on the other side.
        const driftSide = outerSide(frame);
        if (tipped && strength < 0.3 && frame.speedKmh > 60) {
          // A little smoke off the grounded tyres while it works to keep its balance.
          strength = Math.max(strength, 0.32 * smooth(0.15, 0.8, tipped.unsettled));
        }
        readRoad(frame);
        smokeOpen = strength > 0 ? Math.min(1, smokeOpen + dt / EFFECTS.smokeAttack) : Math.max(0, smokeOpen - dt / 0.12);
        // Launch and sand: round cloudlets the car leaves behind.
        const cloudlets = Math.max(frame.wheelspin ?? 0, dust ? 0.45 + 0.35 * pace : 0);
        const fans = smooth(EFFECTS.fanSpeed[0], EFFECTS.fanSpeed[1], frame.speedKmh);
        const chain = 1 + 0.08 * (frame.multiplier - 1);
        frame.wheels.forEach((wheel, index) => {
          const side = index % 2 === 0 ? -1 : 1, rear = index < 2;
          if (lifted(side)) { carry.smoke[index] = carry.mist[index] = carry.whiskers[index] = carry.puffs[index] = 0; return; }
          if (rear && cloudlets > 0) stream(carry.puffs, index, wheel, EFFECTS.puffRate[quality] * density * cloudlets, dt, (at, age) => emitPuff(frame, at, side, cloudlets, age));
          else carry.puffs[index] = 0;
          // The outer rear tyre throws the most; the front pair only when it locks or the car is almost sideways.
          const share = rear ? (!sliding || side === driftSide ? 1 : EFFECTS.smokeInner) : frame.braking || (frame.drifting && slip > 0.85) ? 0.3 : 0;
          const level = strength * smokeOpen * share;
          if (level <= 0) { carry.smoke[index] = carry.mist[index] = carry.whiskers[index] = 0; return; }
          const rate = (0.55 + 0.45 * share) * density * chain * (dust ? 0.5 : 1);
          if (rear && sliding) {
            const was = tuftClock[index];
            tuftClock[index] = was > 0 ? Math.max(0, was - dt) : Math.min(0, was + dt);
            if (tuftClock[index] === 0) tuftClock[index] = was > 0 ? -rand(EFFECTS.tuftRest[0], EFFECTS.tuftRest[1]) : rand(EFFECTS.tuftBlow[0], EFFECTS.tuftBlow[1]);
            if (tuftClock[index] > 0) stream(carry.tufts, index, wheel, EFFECTS.tuftRate[quality] * density * (0.6 + 0.4 * strength), dt, (at, age) => emitTuft(frame, at, side, strength, age));
          }
          if (rear && sliding) stream(carry.torn, index, wheel, EFFECTS.tornRate[quality] * density * (0.45 + 0.55 * strength) * fans, dt, (at, age) => emitTorn(frame, at, driftSide, strength, age));
          stream(carry.smoke, index, wheel, EFFECTS.smokeRate[quality] * rate * fans, dt, (at, age) => emitFan(frame, at, side, level, age));
          stream(carry.mist, index, wheel, EFFECTS.mistRate[quality] * rate * fans, dt, (at, age) => {
            emitJet('mist', frame, at, side, rand(0.1, 0.5), rand(0.26, 0.5) * (0.6 + 0.4 * level), rand(0, 0.3), rand(1.5, 2.7) * (0.55 + 0.45 * level),
              rand(0.45, 0.7), (0.4 + 0.35 * level) * densityAlpha, rand(EFFECTS.mistLife[0], EFFECTS.mistLife[1]), age);
          });
          stream(carry.whiskers, index, wheel, EFFECTS.whiskerRate[quality] * density * share * (1 - 0.72 * fans), dt, (at, age) => {
            emitJet('whisker', frame, at, side, rand(0.7, 1.7), rand(0.22, 0.75), rand(0.6, 1.7), rand(0.5, 0.95),
              rand(0.2, 0.5), (0.5 + 0.4 * level) * densityAlpha, rand(EFFECTS.whiskerLife[0], EFFECTS.whiskerLife[1]), age);
          });
        });
        // A hard slide keeps sending curtains up off the outer tyre.
        columnWait = Math.max(0, columnWait - dt);
        if (sliding && !dust && columnWait === 0 && slip > 0.2 && fans > 0.6 && smokeOpen === 1 && !lifted(driftSide)) {
          emitColumn(frame, driftSide < 0 ? rl : rr, driftSide, strength);
          columnWait = rand(EFFECTS.columnGap[0], EFFECTS.columnGap[1]) / (chain * (0.7 + 0.3 * strength));
        }
        if (dust) {
          smokeMaterial.uniforms.uLight.value.lerp(DUST, 0.6);
          smokeMaterial.uniforms.uShadow.value.lerp(DUST, 0.5);
        }
        // Brief pulses give the heat-driven flames variation over a long drift.
        tyreFlare *= Math.exp(-8 * dt);
        flareWait = Math.max(0, flareWait - dt);
        const traction = smooth(0.17, 0.46, slip) * smooth(85, 185, frame.speedKmh);
        if (frame.heat && sliding && !dust && heat > 0.15 && traction > 0.2 && flareWait === 0) {
          tyreFlare = traction * (0.39 + 0.61 * heat);
          flareWait = rand(0.55, 1.25) / (0.7 + 0.45 * heat);
        }
        const flameHeat = smooth(EFFECTS.flameHeat[0], EFFECTS.flameHeat[1], heat);
        const flameLevel = Math.min(1, flameHeat * (0.73 + tyreFlare * 0.77));
        if (flameLevel > 0.01) {
          flameFlow.set(frame.velocity.x, 0, frame.velocity.z);
          if (flameFlow.lengthSq() < 1) flameFlow.set(frame.forward.x, 0, frame.forward.z);
          flameFlow.normalize();
          frame.wheels.forEach((wheel, index) => {
            if (index >= 2 || lifted(index % 2 === 0 ? -1 : 1)) { carry.flames[index] = 0; return; }
            // Fill the distance travelled this frame so the trails stay continuous at speed.
            const before = carry.flames[index];
            const emitted = EFFECTS.flameRate[quality] * flameLevel ** 0.8 * dt;
            carry.flames[index] += emitted;
            const count = Math.floor(carry.flames[index]);
            for (let k = 0; k < count; k++) {
              const fraction = Math.min(1, (k + 1 - before) / emitted);
              emitFlame(frame, tmp.copy(lastWheels[index]).lerp(wheel, fraction), flameLevel);
            }
            carry.flames[index] -= count;
          });
        }
        // Two wheels: the grounded sill touches the road when the body sways to the limit, on the weight transfer
        // and when unsettled: yellow-white sparks thrown back off that side, streaking longer the faster it goes.
        const ground = frame.twoWheel;
        if (ground && ground.lean > 0.3 && ground.scrape > 0.02) {
          const level = ground.scrape * smooth(55, 250, frame.speedKmh) * Math.min(1, ground.lean * 1.4);
          carry.underbody += (quality === 'high' ? 300 : 120) * level * sparkDensity * dt;
          const [back, front] = ground.side > 0 ? [rr, fr] : [rl, fl];
          while (carry.underbody >= 1) {
            tmp.copy(back).lerp(front, Math.random() * 0.9).addScaledVector(frame.right, -ground.side * rand(0.05, 0.22));
            const throwBack = rand(3, 10), out = rand(0.3, 3) * ground.side;
            emitSpark(tmp.x, tmp.y + 0.05, tmp.z,
              frame.velocity.x * 0.6 - frame.forward.x * throwBack + frame.right.x * out,
              rand(0.6, 3.2),
              frame.velocity.z * 0.6 - frame.forward.z * throwBack + frame.right.z * out,
              tmp.y, rand(0.22, 0.55), rand(0.03, 0.06), rand(0.9, 1.25));
            carry.underbody -= 1;
          }
        } else carry.underbody = 0;
        // Sweep the emitter along the contact between frames so the jet follows the rail at speed.
        const contact = frame.scrapePoint;
        if (contact && frame.speedKmh > 12) {
          const pace = smooth(12, 245, frame.speedKmh);
          const side = frame.scrapeSide || 1;
          const rate = (quality === 'high' ? 520 : 215) * (0.45 + 0.55 * pace) * (frame.scraping ? 1 : 0.64) * sparkDensity;
          carry.scrape += rate * dt;
          const count = Math.floor(carry.scrape);
          carry.scrape -= count;
          if (!hasScrapePoint || lastScrapePoint.distanceToSquared(contact) > 64) lastScrapePoint.copy(contact);
          for (let i = 0; i < count; i++) {
            const spray = i % 3 === 0;
            const scatter = spray ? rand(7, 20) : rand(0.8, 6.5);
            const momentum = spray ? rand(-0.12, 0.35) : rand(0.29, 0.64);
            tmp.copy(lastScrapePoint).lerp(contact, (i + 0.5) / count);
            emitSpark(tmp.x, tmp.y + rand(-0.045, 0.045), tmp.z,
              frame.velocity.x * momentum - frame.right.x * side * scatter,
              spray ? rand(2, 11) : rand(0.6, 4.2), frame.velocity.z * momentum - frame.right.z * side * scatter,
              tmp.y - 0.42, rand(0.23, 0.58), spray ? rand(0.045, 0.10) : rand(0.027, 0.064), spray ? 2.6 : 1.6);
          }
          lastScrapePoint.copy(contact);
          hasScrapePoint = true;
        } else {
          carry.scrape = 0;
          hasScrapePoint = false;
        }
        // Wind streaks rushing past at speed (more and longer the faster you go).
        const windLevel = smooth(EFFECTS.windStart, EFFECTS.windFull, frame.speedKmh);
        if (windLevel > 0.01) {
          carry.wind += (quality === 'high' ? 190 : 85) * windLevel ** 1.3 * dt;
          while (carry.wind >= 1) { emitWind(frame, windLevel); carry.wind -= 1; }
        }
        // Fire light.
        flicker += dt * 30;
        // Lights the road and the smoke behind the car more than the bodywork (a strong light under the bumper burns it white).
        const glow = flameLevel > 0.01 ? (0.8 + 3.4 * flameLevel) + (Math.sin(flicker) * 1.2 + Math.sin(flicker * 2.7) * 0.7) * flameLevel : 0;
        light.intensity += (glow - light.intensity) * (1 - Math.exp(-14 * dt));
        light.position.copy(rl).lerp(rr, 0.5).addScaledVector(frame.forward, -1.6);
        light.position.y += 0.35;
        lastWheels.forEach((point, index) => point.copy(frame.wheels[index]));
        lastWheelsValid = true;
      } else if (!frame.active) {
        light.intensity = 0;
        lastWheelsValid = false;
      }

      if (dt > 0) {
        for (const p of smoke) {
          if (!p.alive) continue;
          p.age += dt;
          if (p.age >= p.life) { p.alive = false; continue; }
          const drag = Math.exp(-1.5 * dt);
          p.vx *= drag; p.vz *= drag;
          if (p.jet) {
            p.vy *= drag;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            continue;
          }
          p.vy = p.vy * Math.exp(-0.8 * dt) + 0.12 * dt;
          // Lazy turbulence: each puff wanders on its own slow circle.
          p.swirl += dt * 0.9;
          const wander = 0.35 * Math.min(1, p.age);
          p.x += (p.vx + Math.cos(p.swirl) * wander) * dt; p.y += p.vy * dt; p.z += (p.vz + Math.sin(p.swirl) * wander) * dt;
          p.rot += p.spin * dt;
          p.spin *= Math.exp(-0.3 * dt);
        }
        for (const p of flames) {
          if (!p.alive) continue;
          p.age += dt;
          if (p.age >= p.life) { p.alive = false; continue; }
          p.vx *= Math.exp(-3 * dt); p.vz *= Math.exp(-3 * dt);
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        }
        for (const p of sparks) {
          if (!p.alive) continue;
          p.age += dt;
          if (p.age >= p.life) { p.alive = false; continue; }
          p.vy -= 13 * dt;
          const drag = Math.exp(-1.2 * dt);
          p.vx *= drag; p.vz *= drag;
          p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.y < p.ground) { p.y = p.ground; p.vy *= -0.32; p.vx *= 0.65; p.vz *= 0.65; }
        }
        for (const p of wind) {
          if (!p.alive) continue;
          p.age += dt;
          // Behind the camera: gone.
          tmp.set(p.x - cameraPosition.x, p.y - cameraPosition.y, p.z - cameraPosition.z);
          if (p.age >= p.life || tmp.dot(cameraForward) < 0.5) p.alive = false;
        }
      }
      counts.smoke = writeSmoke();
      counts.flames = writeFlames();
      counts.sparks = writeStreaks(sparks, sparkPool, 'sparks');
      counts.wind = writeStreaks(wind, windPool, 'wind');
    },
    smokeBurst(frame, puffs) {
      readRoad(frame);
      const side = outerSide(frame);
      const strength = Math.min(1, 0.5 + puffs / 40) * smooth(EFFECTS.fanSpeed[0], EFFECTS.fanSpeed[1], frame.speedKmh);
      if (strength <= 0) return;
      emitColumn(frame, frame.wheels[side < 0 ? 0 : 1], side, strength);
      columnWait = Math.max(columnWait, EFFECTS.columnGap[0]);
      const count = Math.round(puffs * (quality === 'high' ? 0.35 : 0.2) * density);
      for (let i = 0; i < count; i++) emitFan(frame, frame.wheels[i % 3 ? side < 0 ? 0 : 1 : side < 0 ? 1 : 0], i % 3 ? side : -side, strength);
    },
    sparkBurst(position, velocity, count, away) {
      const total = Math.round(count * (quality === 'high' ? 1 : 0.5) * sparkDensity);
      for (let i = 0; i < total; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = rand(3, 11);
        const scatter = away ? rand(2, 9) : 0;
        emitSpark(position.x, position.y, position.z,
          velocity.x * 0.5 + Math.cos(angle) * speed + (away?.x ?? 0) * scatter,
          rand(1.5, 7), velocity.z * 0.5 + Math.sin(angle) * speed + (away?.z ?? 0) * scatter,
          position.y - 0.48, away ? rand(0.15, 0.34) : rand(0.35, 0.8), rand(0.04, 0.085), away ? 1.7 : 1);
      }
    },
    touchdown(frame, strength) {
      const puffs = Math.round((quality === 'high' ? 8 : 4) * (0.4 + 0.6 * strength));
      // R417: a hard one also strikes sparks off the floor of the car and lights the road for a moment.
      const hard = Math.max(0, strength - 0.35) / 0.65;
      const sparks = Math.round((quality === 'high' ? 15 : 6) * hard * sparkDensity);
      for (const [index, side] of [[0, -1], [1, 1], [2, -1], [3, 1]] as const) {
        const rear = index < 2, wheel = frame.wheels[index];
        for (let i = 0; i < (rear ? puffs : Math.ceil(puffs / 3)); i++) emitTuft(frame, wheel, side, rear ? strength : 0.5 * strength, i * 0.012);
        for (let i = 0; i < sparks; i++) {
          const back = rand(-6, 16), out = side * rand(-2, 9);
          emitSpark(wheel.x - frame.right.x * side * rand(0, 0.5), wheel.y + 0.06, wheel.z - frame.right.z * side * rand(0, 0.5),
            frame.velocity.x * 0.72 - frame.forward.x * back + frame.right.x * out, rand(0.8, 5.5),
            frame.velocity.z * 0.72 - frame.forward.z * back + frame.right.z * out,
            wheel.y, rand(0.16, 0.46), rand(0.02, 0.05), 1.4);
        }
      }
      light.intensity += 9 * hard;
    },
    twoWheelLanding(frame, side, strength) {
      // The tyres that were up come down: a puff each, and on a hard landing a short spray of sparks.
      const [back, front] = side > 0 ? [frame.wheels[0], frame.wheels[2]] : [frame.wheels[1], frame.wheels[3]];
      const puffs = Math.round((quality === 'high' ? 5 : 2) * strength);
      for (let i = 0; i < puffs; i++) {
        emitPuff(frame, back, -side, strength);
        if (i % 2 === 0) emitPuff(frame, front, -side, 0.7 * strength);
      }
      if (strength > 0.8) {
        const total = Math.round((quality === 'high' ? 26 : 10) * sparkDensity);
        for (let i = 0; i < total; i++) {
          tmp.copy(back).lerp(front, Math.random());
          emitSpark(tmp.x, tmp.y + 0.05, tmp.z,
            frame.velocity.x * 0.6 - frame.forward.x * rand(1, 6) + frame.right.x * rand(-2, 2),
            rand(1, 4), frame.velocity.z * 0.6 - frame.forward.z * rand(1, 6) + frame.right.z * rand(-2, 2),
            tmp.y, rand(0.25, 0.5), rand(0.035, 0.06));
        }
      }
    },
    railShower(position, velocity, away, severity) {
      const level = Math.min(1.4, Math.max(0.35, severity));
      const total = Math.round((quality === 'high' ? 185 : 74) * level * sparkDensity);
      for (let i = 0; i < total; i++) {
        // Most fly forward with the car and out over the road; a hot core bursts radially from the contact.
        const core = i % 5 === 0;
        const carry = core ? rand(-0.25, 0.25) : rand(0.15, 0.63);
        const out = core ? rand(0, 10) : rand(6, 22);
        const angle = Math.random() * Math.PI * 2;
        const radial = core ? rand(4, 12) : rand(0, 2.5);
        emitSpark(position.x + rand(-0.14, 0.14), position.y + rand(-0.08, 0.13), position.z + rand(-0.14, 0.14),
          velocity.x * carry + away.x * out + Math.cos(angle) * radial,
          rand(1.5, 11) * (0.7 + 0.3 * level),
          velocity.z * carry + away.z * out + Math.sin(angle) * radial,
          position.y - 0.45, rand(0.19, 0.52) * (0.85 + 0.15 * level), rand(0.023, 0.077), core ? 2.6 : 1.7);
      }
    },
    dustBurst(position, velocity, away, count) {
      const total = Math.round(count * (quality === 'high' ? 1 : 0.5));
      for (let i = 0; i < total; i++) {
        const p = take(smoke, smokePool, 'smoke');
        p.alive = true;
        p.x = position.x + rand(-0.5, 0.5);
        p.y = position.y + rand(-0.2, 0.4);
        p.z = position.z + rand(-0.5, 0.5);
        p.ground = position.y - 0.6;
        const out = rand(0.5, 3);
        p.vx = velocity.x * rand(0.2, 0.5) + away.x * out + rand(-1, 1);
        p.vy = rand(0.4, 1.6);
        p.vz = velocity.z * rand(0.2, 0.5) + away.z * out + rand(-1, 1);
        p.age = 0;
        p.life = rand(1.1, 2.1);
        p.size = rand(0.8, 1.4);
        p.grow = rand(2.4, 3.6);
        p.growRate = rand(2.2, 3.4);
        p.alpha = rand(0.55, 0.8);
        p.seed = Math.random();
        p.rot = Math.random() * Math.PI * 2;
        p.spin = rand(-1, 1);
        p.jet = false;
        p.variant = pick(SMOKE_VARIANTS.ball);
        // Grey-brown: dust and burnt paint, darker than tyre smoke.
        p.shade = rand(0.12, 0.42);
        p.swirl = Math.random() * Math.PI * 2;
        p.heat = 1;
      }
    },
    smokePuff(position, velocity, size, shade, alpha, life) {
      if (quality !== 'high' && Math.random() < 0.5) return;
      const p = take(smoke, smokePool, 'smoke');
      p.alive = true;
      p.x = position.x + rand(-0.15, 0.15);
      p.y = position.y + rand(-0.05, 0.1);
      p.z = position.z + rand(-0.15, 0.15);
      p.ground = position.y - 0.6;
      p.vx = velocity.x + rand(-0.4, 0.4);
      p.vy = velocity.y + rand(0.3, 0.9);
      p.vz = velocity.z + rand(-0.4, 0.4);
      p.age = 0;
      p.life = life * rand(0.8, 1.2);
      p.size = size * rand(0.8, 1.2);
      p.grow = p.size * rand(2.2, 2.8);
      p.growRate = rand(1.6, 2.6);
      p.alpha = alpha * density;
      p.seed = Math.random();
      p.rot = Math.random() * Math.PI * 2;
      p.spin = rand(-1, 1);
      p.jet = false;
      p.variant = pick(SMOKE_VARIANTS.ball);
      p.shade = Math.min(0.999, Math.max(0, shade + rand(-0.06, 0.06)));
      p.swirl = Math.random() * Math.PI * 2;
      p.heat = 1;
    },
    setQuality(next) {
      // Only an actual change clears the pools (the renderer sets the rival's quality every frame: clearing then
      // left its smoke, sparks and flames one frame long).
      if (next === quality) return;
      quality = next;
      for (const list of [smoke, sparks, flames, wind]) list.forEach(p => { p.alive = false; });
      smokePool.cursor = sparkPool.cursor = flamePool.cursor = windPool.cursor = 0;
      carry.flames.fill(0);
      flamePool.geometry.instanceCount = counts.flames = 0;
    },
    setDensity(next) {
      density = Math.max(0.4, Math.min(1, next));
      // N layers at alpha a cover like N·d layers at 1 − (1 − a)^(1/d); ^0.75 of the boost is close for a ≈ 0.4–0.8.
      densityAlpha = (1 / density) ** 0.75;
    },
    reset() {
      for (const list of [smoke, sparks, flames, wind]) list.forEach(p => { p.alive = false; });
      carry.scrape = 0;
      hasScrapePoint = false;
      carry.flames.fill(0);
      flamePool.geometry.instanceCount = counts.flames = 0;
      light.intensity = 0;
      smokeBuild = smokeOpen = columnWait = 0;
      heat = 0;
      tyreFlare = flareWait = 0;
      lastWheelsValid = false;
    },
    stats: () => ({ ...counts, build: Math.round(smokeBuild * 100) / 100, heat: Math.round(heat * 100) / 100 }),
    levels: () => ({ build: smokeBuild, heat }),
    dispose() {
      atlas.dispose();
      for (const pool of [smokePool, flamePool, sparkPool, windPool]) {
        pool.geometry.dispose();
        (pool.mesh.material as THREE.Material).dispose();
        pool.mesh.removeFromParent();
      }
      light.removeFromParent();
    },
  };
}
