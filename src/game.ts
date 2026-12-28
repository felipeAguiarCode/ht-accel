/** Deterministic arcade simulation. Distances are metres, speed is km/h. */
import { proceduralGarage } from './content/proceduralGarage';
import { content, installCars } from './content/catalog';
import { createTwoWheel, TWO_WHEEL, type TwoWheelEvent, type TwoWheelState } from './twoWheel';
import { createAir, type AirState } from './physics/air';
import { REFERENCE_DISTANCE, STAGES, TOTAL_DISTANCE } from './stages';
import { DEFAULT_COURSE, type CourseTime } from './courses';
import { shiftTiming } from './shiftTiming';

export { STAGES, TOTAL_DISTANCE };
export type Transmission = 'manual' | 'auto';
export type GameStatus = 'running' | 'finished' | 'failed';
export type ChallengeKind = 'distance' | 'duration' | 'score' | 'angle' | 'angle-hold' | 'near-miss' | 'near-miss-any'
  | 'drift-count' | 'switchback' | 'speed-drift' | 'single-score' | 'top-speed' | 'clean-run' | 'overtake' | 'perfect-shift';

export interface CarConfig {
  id: string;
  name: string;
  /** R313: the model's short name only, no maker (F40, F1 LM, AE86): shown over its card in the car select's strip. */
  short: string;
  brand: 'Ferrari' | 'Lamborghini' | 'McLaren' | 'Toyota' | 'Mazda' | 'Nissan' | 'Honda' | 'Porsche' | 'Police' | 'BMW' | 'Fiat' | 'Volkswagen' | 'Pagani' | 'Chrysler' | 'Dodge' | 'Mitsubishi' | 'Subaru' | 'Ford' | 'Koenigsegg' | 'RUF' | 'Mercedes-Benz' | 'Plymouth' | 'Alpine' | 'Jaguar' | 'Peugeot' | 'Hot Wheels';
  concept?: boolean;
  subtitle: string;
  color: string;
  /** Catalog power in metric horsepower. Fictional builds use a game specification. */
  powerPs: number;
  gears: number;
  maxSpeed: number;
  redline: number;
  shiftRpm: number;
  shiftSpeeds: number[];
  acceleration: number;
  handling: number;
  driftControl: number;
  /** Nominal body length in metres, used for collisions and rendering scale. */
  length: number;
  modelPath: string;
  procedural?: boolean;
  /** Engine sound profile in src/audio/engine.ts (defaults to the car id). */
  engineSound?: string;
  /** Paint baked into the model's texture atlas: the colour cannot be changed in the car select. */
  fixedPaint?: boolean;
}

export const CARS: CarConfig[] = proceduralGarage;
installCars(CARS);

export const byPower = (a: CarConfig, b: CarConfig): number => a.powerPs - b.powerPs;
export function carById(id: string): CarConfig {
  return CARS.find(car => car.id === id) ?? CARS[0];
}

export function carTitle(car: { brand: string; name: string }): string {
  const last = car.brand.split(' ').pop()!.toLowerCase();
  const [first, ...rest] = car.name.split(' ');
  return first.toLowerCase() === last && rest.length ? `${car.brand} ${rest.join(' ')}` : `${car.brand} ${car.name}`;
}

/** Engine sound profile of a car (cars share the recordings of the closest engine layout). */
export function engineSoundOf(carId: string): string {
  return CARS.find(car => car.id === carId)?.engineSound ?? carId;
}


export interface GameInput {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
  /** Two-wheel driving: modifier held, and the deliberate direction now (−1, 0, +1; 0 for none or both). */
  lean?: boolean;
  leanDirection?: number;
  /** Allow the physics recovery routine when an AI driver cannot make forward progress. */
  recoverIfStalled?: boolean;
}

export interface RoadState { curvature: number; halfWidth: number }

/**
 * OutRun 2 style drift techniques. `brake`: tap the brake while steering (instant with the throttle held,
 * otherwise on throttle within the window). `downshift`: shift down, steer and throttle. `flick`: shift down and
 * straight back up while steering. `button`: optional one-key shortcut. `transfer`: a new trigger toward the
 * other side during a drift flips it and keeps the combo.
 */
export type DriftEntryKind = 'brake' | 'downshift' | 'flick' | 'button' | 'transfer';
export const DRIFT_MIN_SPEED = 75;
export const BRAKE_TAP_MAX = 0.2;
export const BRAKE_ENTRY_WINDOW = 0.65;
export const DOWNSHIFT_ENTRY_WINDOW = 0.75;
export const SHIFT_FLICK_WINDOW = 0.45;
/** Yaw kick multiplier per technique (consumed by the drift director). */
export const DRIFT_KICK: Record<DriftEntryKind, number> = { brake: 1, downshift: 1, button: 1, flick: 1.15, transfer: 1.25 };
const BASE_ENTRY_SLIP = 0.28;

export interface GameEvent {
  type: 'drift-start' | 'drift-bank' | 'collision' | 'challenge-complete' | 'challenge-new'
    | 'checkpoint' | 'shift' | 'near-miss' | 'air-scrape' | 'finish' | 'timeout' | 'drift-transfer' | 'respawn'
    /** Two-wheel driving: lean start, back on four wheels, knocked down. `value` is the side (+1 right). */
    | TwoWheelEvent
    /**
     * R338: a hit traffic car (`other`) landing, bouncing off a rail, grinding on its roof or a side, or a wreck
     * sliding into it; `value` is its distance from the player along the course (m, sound and effects).
     */
    | 'wreck-land' | 'wreck-rail' | 'wreck-scrape' | 'wreck-hit'
    /** R410: the car leaves the ground over a crest, and comes back down (`severity` 0..1). */
    | 'jump' | 'land' | 'back-spin' | 'back-spin-out'
    /** R427: into a loop, out of it, and rolling back for want of speed (`value` km/h it asks for). R428: into the gap. */
    | 'loop' | 'looped' | 'rolled-back' | 'gap-fall';
  message?: string;
  value?: number;
  /** Collisions: what was hit and how hard (0..1.6), for sound and effects. `car`: the other duel car (OUTRUN). */
  kind?: 'traffic' | 'wall' | 'car';
  severity?: number;
  /** Collisions: the player's speed (km/h) at the moment of the hit, before the crash took it away (R199). */
  speed?: number;
  /** Index of the traffic car involved in an impact or air scrape. */
  other?: number;
  /** R357: a wall collision with a wagon standing on the road (the HUD says so). */
  obstacle?: boolean;
  /** Car-to-car contact (OUTRUN): this car's share of the blame (0..1). */
  blame?: number;
  /**
   * R338: collisions: where the car was hit, as the unit direction from its centre toward the contact in its own
   * frame (`right` +1 the right side, `forward` +1 the nose). Air scrapes use it for the side of the pass.
   */
  contact?: { right: number; forward: number };
}

export interface Challenge {
  id: string;
  kind: ChallengeKind;
  title: string;
  description: string;
  progress: number;
  target: number;
  unit: string;
  complete: boolean;
  baseline: number;
  completionTime: number;
  /** Threshold of parameterised missions (angle in degrees, speed in km/h). */
  param?: number;
}

export interface GameState {
  car: CarConfig;
  transmission: Transmission;
  /** Free run: no traffic on the road, so no traffic missions. */
  noTraffic: boolean;
  /** A straight acceleration run (the Neon Highway): speed missions only, no drift missions. */
  straight: boolean;
  /** Wrong way: every car comes at the player, so there is nothing to overtake. */
  wrongWay: boolean;
  status: GameStatus;
  distance: number;
  speed: number;
  lateral: number;
  slip: number;
  gear: number;
  rpm: number;
  timeLeft: number;
  elapsed: number;
  stageIndex: number;
  score: number;
  comboScore: number;
  multiplier: number;
  drifting: boolean;
  driftTime: number;
  driftDistance: number;
  totalDriftDistance: number;
  bestDrift: number;
  challenge: Challenge;
  challengesCompleted: number;
  collisions: number;
  nearMisses: number;
  collisionCooldown: number;
  shiftFeedback: string;
  shiftFeedbackTime: number;
  /** Internal integrator/mission state; read-only to the presentation layer. */
  lateralVelocity: number;
  steering: number;
  driftGrace: number;
  driftEntryWindow: number;
  brakeWasDown: boolean;
  handbrakeWasDown: boolean;
  shiftCooldown: number;
  shiftCut: number;
  shiftBoost: number;
  /**
   * Launch from the start lights (R180): engine share and how long it lasts (s), the revs held at the line that
   * drop as the clutch bites, the wheelspin smoke 0..1 and the grade of the start.
   */
  launchBoost: number;
  launchScale: number;
  launchRpm: number;
  launchSpin: number;
  launchGrade: LaunchGrade | '';
  /** Perfect start (R193): seconds left of the front lift (the nose rises a little and settles). */
  launchLift: number;
  totalDriftScore: number;
  totalAngleTime: number;
  driftNearMisses: number;
  bestDriftTime: number;
  lastNearMissTime: number;
  rngState: number;
  challengeNumber: number;
  maxMultiplier: number;
  /** Drift technique state. */
  brakeHeldTime: number;
  entryWindowKind: 'brake' | 'downshift';
  flickWindow: number;
  flickFromGear: number;
  flickEntryWindow: number;
  driftDirection: number;
  driftEntryKind: DriftEntryKind | '';
  /** Right-positive body yaw relative to the road heading (render yaw = heading − yawOffset). */
  yawOffset: number;
  /** Physics drift director phase (legacy model stays 'grip'/'drift'). */
  driftPhase: DriftPhase;
  /** Outside the asphalt (shoulder drag applies). */
  offRoad: boolean;
  /** Body touching a rail or a fixed obstacle this step (sparks, scrape sound). */
  scraping: boolean;
  /** Body touching a guard rail this step. */
  railContact: boolean;
  /** Side of the surface against the body, right-positive. */
  scrapeSide?: number;
  /** Active body-to-body contact in the car's frame, for sustained friction effects. */
  carScrape?: { right: number; forward: number };
  /** Counters for missions. */
  driftsBanked: number;
  /** R349: the points of the confirmed drifts only (DRIFT CONFIRMADO, 25 points and more); a drift lost in a crash
   *  never gets here. The result's DRIFT POINTS (the score itself is unchanged). */
  driftPoints: number;
  driftTransfers: number;
  carsPassed: number;
  perfectShifts: number;
  lastCollisionDistance: number;
  /** Where this run starts (0 = the start line; a later stage only for practice and tests). */
  courseStart: number;
  /** Seconds added at each checkpoint (set by the course). */
  checkpointBonus: number;
  /** Two-wheel driving (src/twoWheel.ts): flat on four wheels unless the player leans. */
  twoWheel: TwoWheelState;
  /** R410: the jump over a crest, and the car's height over the road (m, blended between steps for the picture). */
  air: AirState;
  airHeight: number;
  /** R421: how far the car has rolled about its own length in the air (rad, right-positive; 0 on the road). */
  airRoll: number;
  /** R427: rolling backwards out of a loop it had no speed for. */
  rollingBack: boolean;
  /** R419: the car is going round to slide backwards, with the throttle down; seconds the driver still holds it there. */
  backSpin: boolean;
  backSpinHeld: number;
  /** Seconds left to tap back again, how long the pedal has been down, and the seconds spent backwards. */
  backTapWindow: number;
  backTapDown: number;
  backSpinTime: number;
  /**
   * Which rules run on this car: `challenge` (the clock, checkpoints, missions and finish),
   * `battle` (the player in a duel: drift scoring only, the duel session decides the end) or `ai` (the rival:
   * dynamics and drift scoring, which drives its smoke/spark/fire tiers).
   */
  rules: CarRules;
  /** The AI's fixed upshift point, as a share of the car's optimum. */
  aiShiftPoint?: number;
  /** Performance multipliers (rubber band, OUTRUN): top speed, engine and grip. 1 = the car as it is. */
  perf: { top: number; accel: number; grip: number };
  /** Slipstream charge 0..1 (src/slipstream.ts): more top speed and engine while tucked behind a car. */
  draft: number;
}

export type CarRules = 'challenge' | 'battle' | 'ai';

export function hasRaceClock(rules: CarRules): boolean {
  return rules === 'challenge';
}

/** Slipstream gains at full charge (R208): top speed share and engine share. */
export const DRAFT_GAIN = { top: 0.06, accel: 0.30 } as const;

/** The car's top speed now: its own, times the performance multiplier, plus the slipstream (R206, R208). */
export function topSpeed(state: GameState): number {
  return state.car.maxSpeed * (state.perf?.top ?? 1) * (1 + DRAFT_GAIN.top * (state.draft ?? 0));
}

export type DriftPhase = 'grip' | 'entry' | 'drift' | 'spin' | 'recovery';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const finite = (value: number, fallback = 0) => Number.isFinite(value) ? value : fallback;
const approach = (value: number, target: number, speed: number, dt: number) =>
  value + (target - value) * (1 - Math.exp(-speed * dt));

function getRandom(state: GameState): number {
  let seed = state.rngState | 0;
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  state.rngState = seed >>> 0;
  return state.rngState / 4294967296;
}

export function getGearLimit(car: CarConfig, gear: number): number {
  if (gear >= car.gears) return car.maxSpeed;
  return car.shiftSpeeds[Math.max(0, gear - 1)] * car.redline / car.shiftRpm;
}

export function getRpm(state: GameState): number {
  return clamp(state.speed / getGearLimit(state.car, state.gear) * state.car.redline, 1100, state.car.redline);
}

function getChallengeBaseline(state: GameState, kind: ChallengeKind): number {
  switch (kind) {
    case 'distance': return state.totalDriftDistance;
    case 'score': return state.totalDriftScore;
    case 'near-miss': return state.driftNearMisses;
    case 'near-miss-any': return state.nearMisses;
    case 'drift-count': return state.driftsBanked;
    case 'switchback': return state.driftTransfers;
    case 'overtake': return state.carsPassed;
    case 'perfect-shift': return state.perfectShifts;
    case 'clean-run': return state.distance;
    case 'duration': return state.driftTime;
    default: return 0;
  }
}

interface ChallengeSpec { title: string; description: string; target: number; unit: string; param?: number }
const pickFrom = <T,>(state: GameState, list: readonly T[]): T => list[Math.floor(getRandom(state) * list.length) % list.length];
const decimal = (value: number) => value.toFixed(1);
const thousands = (value: number) => Math.round(value).toLocaleString('en-US');

/** Every mission, parameterised by level (stage 0..4 → level 0..3) so targets and thresholds vary from run to run. */
const CHALLENGES: Record<ChallengeKind, (state: GameState, level: number) => ChallengeSpec> = {
  distance: (_s, level) => {
    const target = 180 + level * 70;
    return { title: `${target} M DRIFTING`, description: 'Cover distance in a drift while holding your line.', target, unit: 'm' };
  },
  duration: (_s, level) => {
    const target = 3.5 + level * 0.7;
    return { title: `DRIFT FOR ${decimal(target)} s`, description: 'Hold a single drift under control.', target, unit: 's' };
  },
  score: (_s, level) => {
    const target = 1300 + level * 650;
    return { title: `BANK ${thousands(target)} PTS`, description: 'Exit your drifts cleanly to bank the points.', target, unit: 'pts' };
  },
  angle: (state, level) => {
    const param = pickFrom(state, [25, 30, 35]);
    const target = 2.5 + level * 0.6;
    return { title: `${decimal(target)} s ABOVE ${param}°`, description: `Accumulate time above a ${param}° drift angle.`, target, unit: 's', param };
  },
  'angle-hold': (state, level) => {
    const param = pickFrom(state, [30, 35, 40]);
    const target = 1.6 + level * 0.5;
    return { title: `${param}° FOR ${decimal(target)} s`, description: `Hold over ${param}° in a single drift.`, target, unit: 's', param };
  },
  'near-miss': (_s, level) => {
    const target = 1 + Math.floor(level / 2);
    return { title: `${target}× CLOSE PASSES WHILE DRIFTING`, description: 'Pass close to traffic while drifting.', target, unit: 'times' };
  },
  'near-miss-any': (_s, level) => {
    const target = 3 + level;
    return { title: `${target} CLOSE PASSES`, description: 'Pass close to cars without contact.', target, unit: 'times' };
  },
  'drift-count': (_s, level) => {
    const target = 3 + level;
    return { title: `${target} CLEAN DRIFTS`, description: 'Start, hold, and exit each drift without contact.', target, unit: 'drifts' };
  },
  switchback: (_s, level) => {
    const target = 2 + level;
    return { title: `SWITCH DRIFT DIRECTION ${target}×`, description: 'Switch drift direction with the brake or a quick shift.', target, unit: 'times' };
  },
  'speed-drift': (state, level) => {
    const requested = pickFrom(state, [180, 200, 220]) + level * 10;
    const param = Math.min(requested, Math.floor(state.car.maxSpeed * 0.9 / 5) * 5);
    const target = 2 + level * 0.6;
    return { title: `DRIFT AT ${param} KM/H`, description: `Hold a drift above ${param} km/h for ${decimal(target)} s.`, target, unit: 's', param };
  },
  'single-score': (_s, level) => {
    const target = 1800 + level * 1200;
    return { title: `${thousands(target)} PTS IN ONE DRIFT`, description: 'Score the target in a single drift.', target, unit: 'pts' };
  },
  'top-speed': (state, level) => {
    const target = Math.min(state.car.maxSpeed - 8, 260 + level * 20);
    return { title: `REACH ${target} KM/H`, description: 'Use full throttle on a straight and time your shifts.', target, unit: 'km/h' };
  },
  'clean-run': (_s, level) => {
    const target = 1200 + level * 400;
    return { title: `${thousands(target)} M WITHOUT CONTACT`, description: 'Avoid the guardrails and traffic.', target, unit: 'm' };
  },
  overtake: (_s, level) => {
    const target = 6 + level * 3;
    return { title: `PASS ${target} CARS`, description: 'Get past traffic however you can.', target, unit: 'cars' };
  },
  'perfect-shift': (_s, level) => {
    const target = 3 + level;
    return { title: `${target} PERFECT SHIFTS`, description: 'Shift up when the tachometer flashes.', target, unit: 'shifts' };
  },
};

const FIRST_CHALLENGES: ChallengeKind[] = ['distance', 'duration', 'angle', 'drift-count', 'overtake', 'top-speed'];
/** Missions that need cars on the road. */
const TRAFFIC_CHALLENGES: readonly ChallengeKind[] = ['overtake', 'near-miss', 'near-miss-any'];
/** Missions of a straight acceleration run: speed, shifts and traffic, no drifting. */
export const STRAIGHT_CHALLENGES: readonly ChallengeKind[] = ['top-speed', 'perfect-shift', 'clean-run', 'overtake', 'near-miss-any'];

export function createChallenge(state: GameState, initial = false): Challenge {
  const all = Object.keys(CHALLENGES) as ChallengeKind[];
  const kinds = (state.straight ? STRAIGHT_CHALLENGES : initial ? FIRST_CHALLENGES : all)
    .filter(kind => kind !== 'perfect-shift' || state.transmission === 'manual')
    .filter(kind => !state.noTraffic || !TRAFFIC_CHALLENGES.includes(kind))
    .filter(kind => kind !== 'overtake' || !state.wrongWay);
  const previous = state.challenge?.kind;
  const pool = kinds.filter(kind => kind !== previous);
  const kind = pool[Math.floor(getRandom(state) * pool.length)];
  const spec = CHALLENGES[kind](state, Math.min(state.stageIndex, 3));
  state.challengeNumber += 1;
  return {
    id: `${state.stageIndex}-${state.challengeNumber}-${kind}`,
    kind, ...spec, progress: 0, complete: false,
    baseline: getChallengeBaseline(state, kind), completionTime: 0,
  };
}

/**
 * Every course runs the whole coast (five stages). `startStage` > 0 starts at that stage's checkpoint
 * (practice and tests); `time` is the course's clock (start seconds, checkpoint bonus).
 */
export function createGame(carId: string, transmission: Transmission, seed = Date.now(), startStage = 0, time: CourseTime = DEFAULT_COURSE.time, noTraffic = false, run: { straight?: boolean; wrongWay?: boolean; rules?: CarRules; car?: CarConfig } = {}): GameState {
  const car = run.car ?? CARS.find(candidate => candidate.id === carId) ?? CARS[0];
  const state: GameState = {
    car, transmission, noTraffic, straight: !!run.straight, wrongWay: !!run.wrongWay, status: 'running', distance: 0, speed: 0, lateral: 0, slip: 0,
    gear: 1, rpm: 1100, timeLeft: time.start, elapsed: 0, stageIndex: 0, score: 0,
    comboScore: 0, multiplier: 1, drifting: false, driftTime: 0, driftDistance: 0,
    totalDriftDistance: 0, bestDrift: 0, challenge: undefined as unknown as Challenge,
    challengesCompleted: 0, collisions: 0, nearMisses: 0, collisionCooldown: 0,
    shiftFeedback: '', shiftFeedbackTime: 0, lateralVelocity: 0, steering: 0,
    driftGrace: 0, driftEntryWindow: 0, brakeWasDown: false, handbrakeWasDown: false,
    shiftCooldown: 0, shiftCut: 0, shiftBoost: 0, launchBoost: 0, launchScale: 1, launchRpm: 0, launchSpin: 0, launchGrade: '', launchLift: 0, totalDriftScore: 0,
    totalAngleTime: 0, driftNearMisses: 0, bestDriftTime: 0, lastNearMissTime: -10,
    rngState: (seed >>> 0) || 0x6d2b79f5, challengeNumber: 0, maxMultiplier: 1,
    brakeHeldTime: 0, entryWindowKind: 'brake', flickWindow: 0, flickFromGear: 0, flickEntryWindow: 0,
    driftDirection: 0, driftEntryKind: '', yawOffset: 0, driftPhase: 'grip', offRoad: false, scraping: false, railContact: false,
    driftsBanked: 0, driftPoints: 0, driftTransfers: 0, carsPassed: 0, perfectShifts: 0, lastCollisionDistance: -1,
    courseStart: 0, checkpointBonus: time.bonus,
    twoWheel: createTwoWheel(), air: createAir(), airHeight: 0, airRoll: 0, rollingBack: false,
    backSpin: false, backSpinHeld: 0, backTapWindow: 0, backTapDown: 0, backSpinTime: 0,
    rules: run.rules ?? 'challenge', perf: { top: 1, accel: 1, grip: 1 }, draft: 0,
  };
  const stage = Math.max(0, Math.min(STAGES.length - 1, Math.floor(startStage)));
  if (stage > 0) {
    state.stageIndex = stage;
    state.distance = STAGES[stage].start;
    state.lastCollisionDistance = state.distance - 1;
    state.courseStart = state.distance;
  }
  state.challenge = createChallenge(state, true);
  return state;
}

export type ResultRank = 'S' | 'A' | 'B' | 'C' | 'D';

/**
 * Final grade: D when the clock ran out; otherwise score, distance drifted and missions completed (S also
 * needs ≤ 5 collisions). The targets are for the whole coast road (17.5 km) and scale with the distance run, so
 * a shorter circuit or a later start needs proportionally less.
 */
export function getResultRank(state: GameState): ResultRank {
  if (state.status !== 'finished') return 'D';
  const share = Math.max(0.2, (TOTAL_DISTANCE - state.courseStart) / REFERENCE_DISTANCE);
  const meets = (score: number, drift: number, missions: number) =>
    state.score >= score * share && state.totalDriftDistance >= drift * share && state.challengesCompleted >= Math.ceil(missions * share);
  if (meets(30000, 3300, 10) && state.collisions <= 5) return 'S';
  if (meets(15000, 2000, 7)) return 'A';
  if (meets(6000, 850, 3)) return 'B';
  return 'C';
}

function openEntryWindow(state: GameState, kind: 'brake' | 'downshift', seconds: number): void {
  if (seconds >= state.driftEntryWindow) {
    state.driftEntryWindow = seconds;
    state.entryWindowKind = kind;
  }
}

/** Engine braking of a downshift above the lower gear's limit. Deferred during a possible shift flick. */
function applyDownshiftCut(state: GameState): void {
  const limit = getGearLimit(state.car, state.gear);
  if (state.speed <= limit) return;
  state.speed = Math.max(limit, state.speed * 0.87);
  state.shiftFeedback = 'REDUÇÃO ALTA';
  state.shiftFeedbackTime = 1.15;
  state.shiftCut = shiftTiming(state.car).down + 0.14;
  state.rpm = getRpm(state);
}

export function shiftGear(state: GameState, direction: 1 | -1): GameEvent | null {
  if (state.status !== 'running') return null;
  const nextGear = clamp(state.gear + direction, 1, state.car.gears);
  if (nextGear === state.gear) return null;
  // Shift flick: back up toward the gear held before the downshift, inside the window. Ignores the cooldown
  // so a quick Q then E works, and carries no early-shift or over-rev penalty.
  const flick = direction > 0 && state.flickWindow > 0 && nextGear <= state.flickFromGear;
  if (state.shiftCooldown > 0 && !flick) return null;
  const rpm = getRpm(state);
  const ratio = rpm / state.car.shiftRpm;
  const timing = shiftTiming(state.car);
  const cut = direction > 0 ? timing.up : timing.down;
  state.shiftCooldown = flick ? 0.08 : cut + 0.06;
  state.shiftCut = cut;
  state.shiftFeedbackTime = 1.15;
  if (flick) {
    state.shiftFeedback = 'TROCA RÁPIDA';
    state.shiftCut = 0;
    if (nextGear === state.flickFromGear) state.flickWindow = 0;
    if (state.speed > DRIFT_MIN_SPEED) state.flickEntryWindow = 0.16;
  } else if (direction > 0) {
    state.flickWindow = 0;
    if (ratio >= 0.965 && ratio <= 1.035) {
      state.shiftFeedback = 'TROCA PERFEITA';
      state.shiftBoost = 0.65;
      state.perfectShifts += 1;
      if (state.transmission === 'manual') state.score += 75;
    } else if (ratio > 1.035) {
      state.shiftFeedback = 'NO LIMITADOR';
      state.shiftCut = cut + 0.13;
    } else if (ratio >= 0.87) {
      state.shiftFeedback = 'BOA TROCA';
    } else {
      state.shiftFeedback = 'TROCA ANTECIPADA';
      state.shiftCut = cut + 0.23;
    }
  } else {
    state.shiftFeedback = 'FREIO MOTOR';
    if (state.speed > DRIFT_MIN_SPEED) openEntryWindow(state, 'downshift', DOWNSHIFT_ENTRY_WINDOW);
    if (state.transmission === 'manual' && state.speed > DRIFT_MIN_SPEED) {
      if (state.flickWindow <= 0) state.flickFromGear = state.gear;
      state.flickWindow = SHIFT_FLICK_WINDOW;
    }
  }
  state.gear = nextGear;
  if (direction < 0 && state.flickWindow <= 0) applyDownshiftCut(state);
  state.rpm = getRpm(state);
  return { type: 'shift', message: state.shiftFeedback, value: state.gear };
}

/**
 * The backwards slide (R419). In a drift, with the throttle down, tapping back again and again (or holding it) throws the
 * tail right round: the car slides on backwards for as long as the taps go on and the speed carries it, then comes round
 * to the front. The pedal turns the car there and does not brake it. Reference: 0.72 to 1.1 s a turn, gaining speed.
 */
export const BACK_SPIN = {
  minSpeed: 140,
  /** Two taps this close together start it, or the pedal held down this long (s). */
  window: 0.75, hold: 0.32,
  /** Seconds into the drift from which the pedal means this. */
  after: 0.4,
  /** Every tap keeps the car backwards this much longer (s). */
  keep: 0.5,
  /** Longest slide backwards at the lowest and at the full speed (s, km/h). */
  longest: [0.35, 2.2], fullSpeed: 280,
  /** Share of the brakes left while the pedal is asking for it. */
  brake: 0.08,
} as const;

/** In a drift that is under way (the tap that threw the car into it still brakes), throttle down, fast enough. */
const mayBackSpin = (state: GameState, input: GameInput): boolean => state.rules !== 'ai' && state.drifting
  && state.driftTime > BACK_SPIN.after && input.throttle > 0.5 && state.speed >= BACK_SPIN.minSpeed;

/** The pedal is a call for the backwards slide and not for the brakes. */
export const backTapping = (state: GameState): boolean => state.backSpin || state.backTapDown > 0;

export function clearBackSpin(state: GameState): void {
  state.backSpin = false;
  state.backSpinHeld = state.backTapWindow = state.backTapDown = state.backSpinTime = 0;
}

/** The car came all the way round. */
export function endBackSpin(state: GameState, events: GameEvent[]): void {
  clearBackSpin(state);
  events.push({ type: 'back-spin-out' });
}

function updateBackSpin(state: GameState, input: GameInput, dt: number, events: GameEvent[]): void {
  const down = input.brake > 0.1, tapped = down && !state.brakeWasDown;
  state.backTapWindow = Math.max(0, state.backTapWindow - dt);
  if (state.backSpin) {
    state.backSpinTime += dt;
    const { longest: [short, long], minSpeed, fullSpeed, keep } = BACK_SPIN;
    const longest = short + (long - short) * clamp((state.speed - minSpeed) / (fullSpeed - minSpeed), 0, 1);
    state.backSpinHeld = input.throttle < 0.2 || state.backSpinTime > longest + 0.45 ? 0 : tapped || down ? keep : Math.max(0, state.backSpinHeld - dt);
    return;
  }
  // A wheel turned the other way asks for a change of sides, as before.
  const asked = down && mayBackSpin(state, input) && input.steer * state.driftDirection > -0.2 && state.airHeight === 0;
  state.backTapDown = asked && (tapped || state.backTapDown > 0) ? state.backTapDown + dt : 0;
  if (!asked) return;
  const again = tapped && state.backTapWindow > 0;
  if (tapped) state.backTapWindow = BACK_SPIN.window;
  if (!again && state.backTapDown < BACK_SPIN.hold) return;
  clearBackSpin(state);
  state.backSpin = true;
  state.backSpinHeld = BACK_SPIN.keep;
  events.push({ type: 'back-spin', message: 'REVERSE DRIFT' });
}

function clearDrift(state: GameState): void {
  clearBackSpin(state);
  state.drifting = false;
  state.driftTime = 0;
  state.driftDistance = 0;
  state.comboScore = 0;
  state.multiplier = 1;
  state.driftGrace = 0;
  state.driftDirection = 0;
  state.driftEntryKind = '';
}

export function bankDrift(state: GameState): GameEvent | null {
  const points = Math.round(state.comboScore);
  state.bestDrift = Math.max(state.bestDrift, points);
  state.bestDriftTime = Math.max(state.bestDriftTime, state.driftTime);
  state.totalDriftScore += points;
  state.score += points;
  clearDrift(state);
  if (points >= 25) { state.driftsBanked += 1; state.driftPoints += points; }
  return points >= 25 ? { type: 'drift-bank', message: 'DRIFT CONFIRMADO', value: points } : null;
}

/**
 * Register a crash. `severity` scales the speed penalty (1 = the classic full hit); the physics model derives it
 * from the approach speed along the contact normal. Time penalty and combo loss are fixed.
 */
export function collide(state: GameState, kind: 'traffic' | 'wall' | 'car', severity = 1, blame?: number, resolvedSpeed?: number): GameEvent[] {
  if (state.status !== 'running' || state.collisionCooldown > 0) return [];
  const level = clamp(finite(severity, 1), 0, 1.6);
  const impactSpeed = state.speed;
  if (kind === 'car') {
    // Two duel cars rubbing: a smaller speed loss, a short cooldown, and the drift survives a light touch.
    state.collisionCooldown = 0.5;
    state.speed = resolvedSpeed ?? state.speed * Math.max(0.5, 1 - 0.10 * level);
    const lost = level >= 0.9 ? Math.round(state.comboScore) : 0;
    if (level >= 0.9) {
      state.collisions += 1;
      state.lastCollisionDistance = state.distance;
      state.slip *= 0.4;
      state.driftEntryWindow = 0;
      state.flickEntryWindow = 0;
      clearDrift(state);
    }
    return [{ type: 'collision', message: 'CONTATO', value: lost, kind, severity: level, speed: impactSpeed, blame }];
  }
  const lost = Math.round(state.comboScore);
  state.collisions += 1;
  state.lastCollisionDistance = state.distance;
  state.collisionCooldown = kind === 'traffic' ? 1.35 : 1.08;
  if (level >= .62) state.shiftBoost = 0;
  const loss = (kind === 'traffic' ? 0.46 : 0.35) * level;
  state.speed = resolvedSpeed ?? state.speed * Math.max(0.3, 1 - loss);
  const clock = hasRaceClock(state.rules);
  if (clock) state.timeLeft = Math.max(0, state.timeLeft - (kind === 'traffic' ? 2 : 1));
  state.slip *= 0.22;
  state.lateralVelocity *= -0.14;
  state.driftEntryWindow = 0;
  state.flickEntryWindow = 0;
  clearDrift(state);
  const message = kind === 'traffic' ? (clock ? 'COLISÃO · −2s' : 'COLISÃO') : (clock ? 'GUARD RAIL · −1s' : 'GUARD RAIL');
  return [{ type: 'collision', message, value: lost, kind, severity: level, speed: impactSpeed }];
}

export function registerNearMiss(state: GameState): GameEvent[] {
  if (state.status !== 'running' || state.collisionCooldown > 0 || state.speed < 85) return [];
  if (state.elapsed - state.lastNearMissTime < 0.65) return [];
  state.lastNearMissTime = state.elapsed;
  state.nearMisses += 1;
  const points = state.drifting ? 350 * state.multiplier : 100;
  if (state.drifting) {
    state.driftNearMisses += 1;
    state.comboScore += points;
  } else state.score += points;
  return [{ type: 'near-miss', message: state.drifting ? 'DRIFT POR UM FIO' : 'POR UM FIO', value: points }];
}

function updateTimers(state: GameState, dt: number): void {
  state.elapsed += dt;
  if (hasRaceClock(state.rules)) state.timeLeft = Math.max(0, state.timeLeft - dt);
  if (state.flickWindow > 0 && state.flickWindow <= dt) {
    state.flickWindow = 0;
    applyDownshiftCut(state);
  }
  for (const key of ['collisionCooldown', 'shiftCooldown', 'shiftFeedbackTime', 'shiftCut', 'shiftBoost', 'launchBoost', 'launchLift', 'driftEntryWindow', 'flickWindow', 'flickEntryWindow'] as const) {
    state[key] = Math.max(0, state[key] - dt);
  }
  // Off the line: the held revs fall as the clutch bites, the wheelspin smoke clears.
  state.launchRpm = Math.max(0, state.launchRpm - LAUNCH.clutchDrop * dt);
  state.launchSpin = Math.max(0, state.launchSpin - dt / LAUNCH.spinFade);
  if (state.shiftFeedbackTime === 0) state.shiftFeedback = '';
}

function updateDriftEntry(state: GameState, input: GameInput, dt: number, events: GameEvent[]): void {
  const brakeDown = input.brake > 0.1;
  const throttleOn = input.throttle > 0.12;
  let trigger: DriftEntryKind | null = null;
  updateBackSpin(state, input, dt, events);
  if (brakeDown && !state.brakeWasDown) {
    state.brakeHeldTime = 0;
    if (throttleOn) trigger = 'brake'; // OutRun 2: with the throttle pinned the tap itself throws the car
  } else if (brakeDown) {
    state.brakeHeldTime += dt;
  } else if (state.brakeWasDown && state.brakeHeldTime <= BRAKE_TAP_MAX) {
    openEntryWindow(state, 'brake', BRAKE_ENTRY_WINDOW); // a tap, not a braking zone
  }
  if (!trigger && state.driftEntryWindow > 0 && throttleOn) trigger = state.entryWindowKind;
  if (input.handbrake && !state.handbrakeWasDown) trigger = 'button';
  if (state.flickEntryWindow > 0) trigger = 'flick';
  state.brakeWasDown = brakeDown;
  state.handbrakeWasDown = input.handbrake;
  if (state.backSpin || !trigger || state.speed <= DRIFT_MIN_SPEED || Math.abs(input.steer) <= 0.2 || state.collisionCooldown > 0) return;
  const side = Math.sign(input.steer);
  if (state.drifting) {
    if (side === state.driftDirection) {
      // Q with the throttle pinned already threw the car; the E that completes the flick upgrades the entry.
      if (trigger === 'flick' && state.driftEntryKind === 'downshift') {
        state.driftEntryKind = 'flick';
        state.slip = side * Math.max(Math.abs(state.slip), BASE_ENTRY_SLIP * DRIFT_KICK.flick);
        state.flickEntryWindow = 0;
      }
      return; // same side: keep holding the drift
    }
    state.driftDirection = side;
    state.driftEntryKind = 'transfer';
    state.slip = side * BASE_ENTRY_SLIP * DRIFT_KICK.transfer;
    state.driftGrace = 0.7;
    state.driftEntryWindow = state.flickEntryWindow = 0;
    state.driftTransfers += 1;
    events.push({ type: 'drift-transfer', message: 'TRANSIÇÃO' });
    return;
  }
  state.drifting = true;
  state.driftDirection = side;
  state.driftEntryKind = trigger;
  state.slip = side * BASE_ENTRY_SLIP * DRIFT_KICK[trigger];
  state.driftGrace = 0.7;
  state.driftEntryWindow = state.flickEntryWindow = 0;
  state.driftTime = 0;
  state.driftDistance = 0;
  state.comboScore = 0;
  events.push({ type: 'drift-start', message: trigger === 'flick' ? 'SHIFT DRIFT' : 'DRIFT' });
}

export interface SpeedOptions {
  /** Extra deceleration (km/h per s) off the asphalt. */
  shoulderLoss: number;
  /** km/h per second added by the road grade (downhill > 0). */
  gradeAccel?: number;
  /** Engine share kept while drifting. */
  driftEngineScale?: number;
  /** km/h per second the slide itself costs; the original law (by the angle) when absent. */
  driftLoss?: number;
  /** Two-wheel driving penalties (1 = none): engine and brake shares. */
  accelScale?: number;
  brakeScale?: number;
  /** Eased two-wheel lean (0..1), adding drag and easing down the top speed. */
  lean?: number;
}

/**
 * Two-wheel engine share: fade the torque penalty near top speed, where lean drag and the lowered speed cap apply.
 */
function leanEngineShare(state: GameState, share = 1): number {
  if (share >= 1) return 1;
  const t = clamp((state.speed / state.car.maxSpeed - 0.85) / 0.12, 0, 1);
  return 1 - (1 - share) * (1 - t * t * (3 - 2 * t));
}

/** Engine, gearbox, drag and brakes on `state.speed` (km/h), including the gear limiter. */
export function integrateSpeed(state: GameState, input: GameInput, dt: number, options: SpeedOptions): void {
  const rpmRatio = getRpm(state) / state.car.redline;
  const torque = state.gear === 1 ? Math.max(0.68, rpmRatio / 0.5) : rpmRatio / 0.52;
  const speedDrag = 1.2 + 0.000055 * state.speed * state.speed;
  const highGearLoss = 1 - (state.gear - 1) * 0.028;
  const shiftLoss = state.shiftCut > 0 ? 0.08 : 1;
  const boost = state.shiftBoost > 0 ? 1.14 : 1;
  const launch = state.launchBoost > 0 ? state.launchScale : 1;
  const driftEngine = state.drifting ? options.driftEngineScale ?? 1 : 1;
  // Rubber band and slipstream (R206, R208): engine share and top speed; 1 and 0 for an ordinary car.
  const recovery = clamp((state.collisionCooldown - .58) / .65, 0, 1);
  const perfAccel = (1 + ((state.perf?.accel ?? 1) - 1) * (1 - recovery)) * (1 + DRAFT_GAIN.accel * (state.draft ?? 0) * (1 - recovery));
  const lean = options.lean ?? 0;
  const top = topSpeed(state) * (1 - (1 - TWO_WHEEL.speed) * lean);
  const engine = state.car.acceleration * (1 - state.speed / state.car.maxSpeed * 0.68) * perfAccel
    * clamp(torque, 0.09, 1) * highGearLoss * shiftLoss * boost * launch * driftEngine * leanEngineShare(state, options.accelScale)
    * (1 - .62 * recovery);
  const driftLoss = state.drifting ? options.driftLoss ?? (2 + Math.abs(state.slip) * 7) : 0;
  const coastLoss = input.throttle < 0.05 ? 4.2 : 0;
  const deceleration = input.brake * 85 * (options.brakeScale ?? 1) + (input.handbrake ? 33 : 0)
    + speedDrag + driftLoss + coastLoss + options.shoulderLoss + TWO_WHEEL.drag * lean;
  // When a temporary speed ceiling recedes, ease off the excess as the engine loses its pull.
  const ceiling = Math.max(top, state.speed - 18 * dt);
  state.speed = clamp(state.speed + (engine * input.throttle - deceleration + (options.gradeAccel ?? 0)) * dt, 0, ceiling);
  // During a shift flick the over-revved lower gear does not scrub speed (the limiter bounces instead).
  const limitGear = state.flickWindow > 0 ? Math.max(state.gear, state.flickFromGear) : state.gear;
  const limit = limitGear >= state.car.gears ? top : getGearLimit(state.car, limitGear);
  if (limitGear < state.car.gears && state.speed > limit) state.speed = Math.max(limit, state.speed - 130 * dt);
  // Just after the start the engine comes down from the revs held at the line instead of dropping to the wheels'.
  state.rpm = Math.max(getRpm(state), Math.min(state.car.redline, state.launchRpm));
}

/**
 * Start lights (R180), in the spirit of NFS ProStreet's launch: the car waits at the line while the lights go red,
 * yellow, green, and the accelerator already works: the engine revs freely (it never moves). At the green the
 * revs decide the start. Shares of the redline: inside `perfect` a PERFECT start (a strong pull and the boost's
 * nitro), inside `good` a good one, below it the engine bogs, at the limiter (`spin` and up) the tyres spin up in
 * smoke. Times in seconds, rates in rpm per second.
 */
export const LAUNCH = {
  idle: 1100,
  /** Shares of the redline at the green. PERFECT is a narrow slot in the middle of the meter (R193). */
  perfect: [0.63, 0.68] as const,
  good: [0.45, 0.86] as const,
  spin: 0.94,
  /** Free revving: rise and fall at full pedal, and how far the limiter cuts back. */
  riseRate: 9000,
  fallRate: 4600,
  limiterCut: 380,
  /** After the green: the held revs fall this fast, the wheelspin smoke clears in this long. */
  clutchDrop: 7000,
  spinFade: 1.3,
  /** Perfect start (R193): rear tyre smoke 0..1, and the front lift (s, peak nose-up angle in rad). */
  perfectSmoke: 0.65,
  lift: { time: 1.15, angle: 0.072 },
  grades: {
    perfect: { scale: 1.72, time: 1.8, boost: 1.4, label: 'LARGADA PERFEITA!', tone: 'good' },
    good: { scale: 1.22, time: 1.0, boost: 0, label: 'BOA LARGADA', tone: 'good' },
    bog: { scale: 0.62, time: 0.9, boost: 0, label: 'LARGADA LENTA', tone: 'bad' },
    spin: { scale: 0.55, time: 1.1, boost: 0, label: 'PATINOU NA LARGADA', tone: 'bad' },
  },
} as const;
export type LaunchGrade = keyof typeof LAUNCH.grades;

/** The start a car gets from these revs at the green. */
export function launchGrade(car: CarConfig, rpm: number): LaunchGrade {
  const share = rpm / car.redline;
  if (share >= LAUNCH.spin) return 'spin';
  if (share >= LAUNCH.perfect[0] && share <= LAUNCH.perfect[1]) return 'perfect';
  if (share >= LAUNCH.good[0] && share <= LAUNCH.good[1]) return 'good';
  return share > LAUNCH.good[1] ? 'spin' : 'bog';
}

/**
 * Nose-up angle (rad) of a perfect start (R193) from the lift time left: rises in under 0.2 s, holds, eases back
 * down by the end with a small dip as the front lands. The renderer pivots the body on the rear axle.
 */
export function launchLiftAngle(left: number): number {
  if (left <= 0 || left > LAUNCH.lift.time) return 0;
  const step = (x: number, a: number, b: number) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const elapsed = LAUNCH.lift.time - left;
  const rise = step(elapsed, 0, 0.18);
  const fall = 1 - step(elapsed, 0.42, LAUNCH.lift.time - 0.16);
  const landing = LAUNCH.lift.time - 0.2;
  const land = elapsed > landing ? -0.16 * Math.sin((elapsed - landing) / 0.2 * Math.PI) : 0;
  return LAUNCH.lift.angle * (rise * fall + land);
}

/**
 * Revving at the line: the revs climb toward the pedal's share of the range and fall back when it is released;
 * at the redline the limiter cuts them back (the bounce). The car stays put; the tachometer and the engine sound
 * follow `state.rpm`.
 */
export function revInPlace(state: GameState, throttle: number, dt: number): void {
  const pedal = clamp(throttle, 0, 1);
  const redline = state.car.redline;
  const target = LAUNCH.idle + pedal * (redline * 1.04 - LAUNCH.idle);
  const rpm = state.rpm < target
    ? Math.min(target, state.rpm + LAUNCH.riseRate * (0.35 + 0.65 * pedal) * dt)
    : Math.max(target, state.rpm - LAUNCH.fallRate * dt);
  state.rpm = rpm >= redline ? redline - LAUNCH.limiterCut : Math.max(LAUNCH.idle, rpm);
  state.speed = 0;
}

/** The green: the grade of the start from the revs now, and its pull (or bog) for the first metres. */
export function applyLaunch(state: GameState): LaunchGrade {
  const grade = launchGrade(state.car, state.rpm);
  const effect = LAUNCH.grades[grade];
  state.launchGrade = grade;
  state.launchScale = effect.scale;
  state.launchBoost = effect.time;
  state.launchRpm = state.rpm;
  state.launchSpin = grade === 'spin' ? 1 : grade === 'perfect' ? LAUNCH.perfectSmoke : 0;
  // A perfect start bites through the rear tyres: the nose lifts a little (renderer) while they smoke.
  state.launchLift = grade === 'perfect' ? LAUNCH.lift.time : 0;
  if (effect.boost > 0) state.shiftBoost = Math.max(state.shiftBoost, effect.boost);
  return grade;
}

/** Wheel smoothing shared by both models: quicker with grip, calmer while sliding. */
export function smoothSteering(state: GameState, input: GameInput, dt: number, gripRate = 6.5, driftRate = 4.6): void {
  state.steering = approach(state.steering, input.steer, state.drifting ? driftRate : gripRate, dt);
}

function updateSteering(state: GameState, input: GameInput, road: RoadState, dt: number): void {
  const speedMps = state.speed / 3.6;
  smoothSteering(state, input, dt);
  if (state.drifting) {
    const absSteer = Math.abs(state.steering);
    const targetSlip = absSteer > 0.08 ? Math.sign(state.steering) * (0.22 + 0.58 * absSteer) : 0;
    const control = state.car.driftControl * (input.throttle > 0.15 ? 1.9 : 3.4);
    state.slip = approach(state.slip, targetSlip, control, dt);
  } else {
    state.slip = approach(state.slip, state.steering * Math.min(0.085, speedMps * 0.003), 5, dt);
  }
  const centrifugal = road.curvature * speedMps * speedMps * (state.drifting ? 0.20 : 0.25);
  const steeringPower = state.drifting ? 0.072 : 0.105;
  const driftSideways = state.drifting ? state.slip * speedMps * 0.034 : 0;
  const desiredLateralSpeed = state.steering * speedMps * steeringPower * state.car.handling
    + driftSideways - centrifugal;
  state.lateralVelocity = approach(state.lateralVelocity, desiredLateralSpeed, state.drifting ? 3.4 : 5.5, dt);
  state.lateral += state.lateralVelocity * dt;
}

function updateDriftScore(state: GameState, input: GameInput, dt: number, distanceStep: number, events: GameEvent[]): void {
  if (!state.drifting) return;
  // Backwards, the angle counts as square to the road.
  const angle = Math.min(90, Math.abs(state.slip) * 180 / Math.PI);
  const validDrift = state.speed >= 65 && (state.backSpin || angle >= 11 && (input.brake < 0.75 || backTapping(state)));
  if (!validDrift) state.driftGrace -= dt;
  else state.driftGrace = 0.55;
  if (state.driftGrace <= 0 || state.speed < 45) {
    const event = bankDrift(state);
    if (event) events.push(event);
    return;
  }
  if (!validDrift) return;
  state.driftTime += dt;
  state.driftDistance += distanceStep;
  state.totalDriftDistance += distanceStep;
  state.bestDriftTime = Math.max(state.bestDriftTime, state.driftTime);
  state.multiplier = Math.min(5, 1 + Math.floor(state.driftTime / 2.5));
  state.maxMultiplier = Math.max(state.maxMultiplier, state.multiplier);
  state.comboScore += (state.speed * 0.78 + angle * 7.5) * state.multiplier * dt;
  if (angle > 28) state.totalAngleTime += dt;
}

function updateChallenge(state: GameState, events: GameEvent[], dt: number): void {
  const challenge = state.challenge;
  if (challenge.complete) {
    if (state.elapsed - challenge.completionTime >= 3.2) {
      state.challenge = createChallenge(state);
      events.push({ type: 'challenge-new', message: state.challenge.title });
    }
    return;
  }
  const angle = Math.abs(state.slip) * 180 / Math.PI;
  const param = challenge.param ?? 0;
  switch (challenge.kind) {
    case 'duration':
      // A mission that begins halfway through a drift counts only its remaining duration.
      challenge.progress = Math.max(challenge.progress, state.driftTime - challenge.baseline);
      if (!state.drifting) challenge.baseline = 0;
      break;
    case 'angle':
      if (state.drifting && angle > param) challenge.progress += dt;
      break;
    case 'angle-hold':
      // `baseline` holds the current unbroken streak above the angle.
      challenge.baseline = state.drifting && angle > param ? challenge.baseline + dt : 0;
      challenge.progress = Math.max(challenge.progress, challenge.baseline);
      break;
    case 'speed-drift':
      if (state.drifting && state.speed >= param) challenge.progress += dt;
      break;
    case 'single-score':
      challenge.progress = Math.max(challenge.progress, state.drifting ? state.comboScore : 0);
      break;
    case 'top-speed':
      challenge.progress = Math.max(challenge.progress, state.speed);
      break;
    case 'clean-run':
      challenge.progress = state.distance - Math.max(challenge.baseline, state.lastCollisionDistance);
      break;
    default:
      challenge.progress = getChallengeBaseline(state, challenge.kind) - challenge.baseline;
  }
  challenge.progress = clamp(challenge.progress, 0, challenge.target);
  if (challenge.progress + 1e-6 < challenge.target) return;
  challenge.complete = true;
  challenge.completionTime = state.elapsed;
  state.challengesCompleted += 1;
  const bonus = 500 + state.stageIndex * 250;
  state.score += bonus;
  state.timeLeft += 4;
  events.push({ type: 'challenge-complete', message: 'DESAFIO COMPLETO · +4s', value: bonus });
}

function updateProgress(state: GameState, events: GameEvent[]): void {
  if (state.distance >= TOTAL_DISTANCE) {
    state.distance = TOTAL_DISTANCE;
    const bank = bankDrift(state);
    if (bank) events.push(bank);
    state.status = 'finished';
    state.score += Math.round(state.timeLeft * 25) + 2000;
    events.push({ type: 'finish', message: 'COSTA CONQUISTADA', value: state.score });
    return;
  }
  const stage = STAGES[state.stageIndex];
  if (state.distance >= stage.end) {
    state.timeLeft += state.checkpointBonus;
    state.stageIndex += 1;
    state.score += 1000;
    if (state.rules === 'challenge') state.challenge = createChallenge(state);
    events.push({ type: 'checkpoint', message: `CHECKPOINT · +${state.checkpointBonus}s`, value: state.stageIndex });
  }
  if (state.timeLeft <= 0) {
    const bank = bankDrift(state);
    if (bank) events.push(bank);
    state.status = 'failed';
    events.push({ type: 'timeout', message: 'TEMPO ESGOTADO', value: state.score });
  }
}

export function sanitizeInput(rawInput: GameInput): GameInput {
  return {
    throttle: clamp(finite(rawInput.throttle), 0, 1), brake: clamp(finite(rawInput.brake), 0, 1),
    steer: clamp(finite(rawInput.steer), -1, 1), handbrake: Boolean(rawInput.handbrake),
    lean: Boolean(rawInput.lean), leanDirection: Math.sign(finite(rawInput.leanDirection ?? 0)),
    recoverIfStalled: rawInput.recoverIfStalled === true,
  };
}

export interface StepStart { input: GameInput; dt: number; events: GameEvent[] }

/** Rules before any motion: timers, drift-technique triggers and transfers. Null when nothing should run. */
export function beginStep(state: GameState, rawInput: GameInput, delta: number): StepStart | null {
  if (state.status !== 'running') return null;
  const dt = clamp(finite(delta), 0, 0.1);
  if (dt <= 0) return null;
  const input = sanitizeInput(rawInput);
  const events: GameEvent[] = [];
  updateTimers(state, dt);
  updateDriftEntry(state, input, dt, events);
  return { input, dt, events };
}

/** Rules after motion: drift scoring, automatic gearbox, challenges, checkpoints and the finish. */
export function endStep(state: GameState, input: GameInput, dt: number, distanceStep: number, events: GameEvent[]): GameEvent[] {
  updateDriftScore(state, input, dt, distanceStep, events);
  // The duel rival's AI drives the pedals and the wheel only: its gearbox always shifts by itself (R212: from a
  // standing start a manual rival would otherwise stay in first).
  if (state.transmission === 'auto' || state.rules === 'ai') {
    // Off the line the gearbox goes by the wheels, not by the revs still held from the start lights.
    const rpm = state.launchRpm > 0 ? getRpm(state) : state.rpm;
    const shiftPoint = state.car.shiftRpm * (state.aiShiftPoint ?? 1);
    const direction = rpm >= shiftPoint ? 1 : rpm < state.car.redline * 0.36 ? -1 : 0;
    if (direction !== 0) {
      const event = shiftGear(state, direction);
      if (event) events.push(event);
    }
  }
  if (state.rules === 'challenge') updateChallenge(state, events, dt);
  if (hasRaceClock(state.rules)) updateProgress(state, events);
  return events;
}

/**
 * Legacy road-space model (distance + lateral offset), kept as the reference and for `?model=legacy`.
 * The game runs a fixed 1/120 s tick for repeatable feel.
 */
export function stepGame(state: GameState, rawInput: GameInput, delta: number, rawRoad: RoadState): GameEvent[] {
  const start = beginStep(state, rawInput, delta);
  if (!start) return [];
  const { input, dt, events } = start;
  const road = { curvature: clamp(finite(rawRoad.curvature), -0.035, 0.035), halfWidth: Math.max(3, finite(rawRoad.halfWidth, 8.5)) };
  integrateSpeed(state, input, dt, { shoulderLoss: Math.abs(state.lateral) > road.halfWidth - 0.75 ? 19 : 0 });
  updateSteering(state, input, road, dt);
  if (Math.abs(state.lateral) > road.halfWidth) {
    state.lateral = Math.sign(state.lateral) * (road.halfWidth - 0.18);
    events.push(...collide(state, 'wall'));
  }
  const distanceStep = state.speed / 3.6 * dt * (state.drifting ? 0.985 : 1);
  state.distance += distanceStep;
  state.yawOffset = state.slip;
  state.driftPhase = state.drifting ? 'drift' : 'grip';
  return endStep(state, input, dt, distanceStep, events);
}
