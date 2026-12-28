/**
 * The rival's driver (R209): skilled, never impossible. It drives the car through the same `GameInput` as the
 * player — wheel, throttle, brake, the two-wheel modifier — so its drifts, fire and leans come from the
 * very same rules.
 *
 * - Line and speed (`line.ts`): out-in-out through the bends, the corner speed of its grip (or drift) budget, and
 *   brakes early enough for everything in sight, with the margins of its level.
 * - Traffic (`planner.ts`, 10 Hz): picks a lateral among lanes, gaps and the line, decided after its reaction
 *   time; follows when every path is shut; a reflex re-plan (and hard braking) when something is under a second
 *   away; two wheels through a gap only two cars wide.
 * - Duel: defends its line with the player right behind, lines up the slipstream and pulls out to pass.
 * - Drift: brake-entry with the throttle held (the OutRun 2 rule), the wheel holds the line through the carve law,
 *   a transfer through an S, counter-steer out. Plain braking keeps the throttle shut and the pedal down for over
 *   0.2 s, so it never throws the car sideways by accident.
 * - Mistakes (`mistakes.ts`): rare, by level, never in the first 400 m.
 * - Showing off (`showOff.ts`, R236, R237): far ahead on an open road, past its own lead, it plays with the
 *   player: every bend it can in a slide, a snake of drifts flicked side to side down the straights, or a stretch
 *   on two wheels; it stops when the player closes in, near the end, or when anything gets in the way.
 * Pure: a seeded xorshift, never `Math.random`; no DOM, no physics.
 */
import { DRIFT_MIN_SPEED, topSpeed, type GameInput, type GameState } from '../game';
import { COMMON, gripAt, type HandlingConfig } from '../physics/handling';
import { ROAD_HALF_WIDTH, type Track } from '../track';
import { LANES, type TrafficCar } from '../traffic';
import { trafficHalfWidth, trafficLateralVelocity, trafficVelocity } from '../wreck';
import { ROAD_OBSTACLES } from '../obstacles';
import { gapNear, loopNear } from '../stunts';
import type { RivalLevel, RivalProfile } from '../battle/rivals';
import { cornerSpeed, planSpeed, racingLine, meanCurvature } from './line';
import { candidates, chooseLane, overlap, pathLimit, reachTime, slideHalf, CAR_HALF, LEAN_HALF, type LaneChoice, type Obstacle, type PlanInput } from './planner';
import { MISTAKE_TIME, MISTAKES, mistakeChance, mistakeEffect, pickMistake, type Mistake } from './mistakes';
import { rivalSkill, type DriverSkill } from './skill';
import { handlingScale, TWO_WHEEL, widthScale } from '../twoWheel';
import { SHOW, createShowOff, hasRoom, nextAct, showOffProfile, showOffWanted, type ShowAct, type ShowOffState } from './showOff';

export type AiMode = 'cruise' | 'rolling' | 'duel' | 'wait';

export interface AiContext {
  self: GameState;
  /** The other duel car (the player). */
  other: GameState | null;
  /** Width share of the other car (two wheels: 0.7). */
  otherWidth?: number;
  opponents?: readonly GameState[];
  traffic: readonly TrafficCar[];
  track: Track;
  handling: HandlingConfig;
  mode: AiMode;
  /** km/h: cruising speed (cruise), the cap while waiting and rolling. */
  cruiseKmh?: number;
  /** Rolling start: the lateral to pair at. */
  pairLateral?: number;
  /** Metres of duel so far (no mistakes in the first 400). */
  duelMeters?: number;
  /** Laterals (m) of the lanes oncoming traffic drives in (the course's): it only goes there to get by. */
  oncoming?: readonly number[];
  /** Metres of duel left (no showing off near the end, R236). */
  remain?: number;
  /** In an assisted duel's last stretch, prioritize a clear passing line. */
  finalAttack?: boolean;
}

export type DriftPlan = 'none' | 'entry' | 'hold' | 'exit';
type DuelTactic = 'line' | 'recover' | 'defend' | 'draft' | 'pass';

export interface AiDebug {
  target: number;
  line: number;
  speedTarget: number;
  follow: number;
  ttc: number;
  drift: DriftPlan;
  lean: boolean;
  mistake: string;
  braking: boolean;
  tactic: DuelTactic;
  /** The show-off act playing ('' when it is not showing off, 'on' between acts; R236). */
  show: string;
}

export interface AiDriver {
  profile: RivalProfile;
  level: RivalLevel;
  skill: DriverSkill;
  rng: number;
  time: number;
  /** Active plan: lateral, two wheels, speed cap from what stays in the way, time to it. */
  target: number;
  lean: boolean;
  follow: number;
  ttc: number;
  /** How risky even the best plan is (traffic cost): it eases off when every option is bad. */
  risk: number;
  /** Plans waiting for the reaction time to pass. */
  queue: { at: number; choice: LaneChoice }[];
  planTimer: number;
  /** What the other car did (perceived after the reaction time). */
  history: { t: number; distance: number; lateral: number; speed: number }[];
  braking: boolean;
  brakeHold: number;
  hardBrake: boolean;
  /** Brake pedal of the last step (a drift entry needs a fresh press). */
  lastBrake: number;
  /** Speed the road and the mode allow (m/s), from the last step: the pace it judges traffic at. */
  desired: number;
  drift: { phase: DriftPlan; side: number; timer: number; held: number; bendEnd: number; decided: number; weaving: boolean; weaveUntil: number; countered: boolean; brakeOut: boolean };
  leanState: { on: boolean; side: number; timer: number; cooldown: number };
  noise: number;
  mistake: Mistake | null;
  lastDistance: number;
  /** Lateral a step ago and the smoothed lateral speed (m/s): where the car is heading across the road. */
  lastLateral: number;
  latVel: number;
  tactics: { defendUntil: number; defendAgain: number; blockAt: number; passUntil: number; passSide: number };
  emergency: number;
  /** Its reflex fired this step (something nearly hit it). */
  hazard: boolean;
  /** Showing off (R236, R237): its lead to start, its act, the state. */
  showLead: number | null;
  showAct: ShowAct;
  show: ShowOffState;
  stats: { mistakes: number; drifts: number; transfers: number; leans: number; emergencies: number; bends: number; tooCostly: number; busy: number; shows: number; snakes: number; wheelies: number };
  debug: AiDebug;
  /** The last plan's input (debug overlay and tests). */
  lastPlan?: PlanInput;
}

export interface AiOutput {
  input: GameInput;
  /** Something is about to be hit (reflex in progress). */
  hazard: boolean;
}

/** R410: the share of the slide's cornering budget a rival plans with; the rest is its room to correct the line. */
const SLIDE_SHARE = 0.86;

/** A bend worth throwing the car sideways for (|κ|), and its shortest length (m). */
export const DRIFT_BEND = { curvature: 0.0009, length: 80, minKmh: 95 } as const;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function random(driver: AiDriver): number {
  let seed = driver.rng | 0;
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  driver.rng = seed >>> 0;
  return driver.rng / 4294967296;
}

function gaussian(driver: AiDriver): number {
  const u = Math.max(1e-9, random(driver));
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random(driver));
}

export function createDriver(profile: RivalProfile, seed = 1): AiDriver {
  return {
    profile, level: profile.level, skill: rivalSkill(profile), rng: (seed * 2654435761) >>> 0 || 1, time: 0,
    target: 0, lean: false, follow: Infinity, ttc: Infinity, risk: 0, queue: [], planTimer: 0, history: [],
    braking: false, brakeHold: 0, hardBrake: false, lastBrake: 0, desired: Infinity,
    drift: { phase: 'none', side: 0, timer: 0, held: 0, bendEnd: 0, decided: -Infinity, weaving: false, weaveUntil: -Infinity, countered: false, brakeOut: false },
    leanState: { on: false, side: 1, timer: 0, cooldown: 0 },
    noise: 0, mistake: null, lastDistance: NaN, lastLateral: NaN, latVel: 0, tactics: { defendUntil: 0, defendAgain: 0, blockAt: 0, passUntil: 0, passSide: 0 }, emergency: 0, hazard: false,
    showLead: showOffProfile(profile).lead, showAct: showOffProfile(profile).act, show: createShowOff(),
    stats: { mistakes: 0, drifts: 0, transfers: 0, leans: 0, emergencies: 0, bends: 0, tooCostly: 0, busy: 0, shows: 0, snakes: 0, wheelies: 0 },
    debug: { target: 0, line: 0, speedTarget: 0, follow: Infinity, ttc: Infinity, drift: 'none', lean: false, mistake: '', braking: false, show: '', tactic: 'line' },
  };
}

/** The road ahead runs straight for a while (the show's acts on the straights). */
export function straightAhead(track: Track, s: number, v: number): boolean {
  const reach = Math.max(60, v * SHOW.straightSeconds);
  for (let d = 0; d <= reach; d += 10) {
    if (Math.abs(track.curvature(clamp(s + d, track.start, track.end))) >= SHOW.straight) return false;
  }
  return true;
}

const between = (driver: AiDriver, range: readonly [number, number]) => range[0] + (range[1] - range[0]) * random(driver);

/** Put the driver back to a clean state at a new place (respawn, restart, teleport). */
export function resetDriver(driver: AiDriver, lateral: number): void {
  driver.target = lateral;
  driver.lean = false;
  driver.follow = Infinity;
  driver.risk = 0;
  driver.ttc = Infinity;
  driver.planTimer = 0;
  driver.queue = [];
  driver.history = [];
  driver.braking = driver.hardBrake = false;
  driver.brakeHold = driver.lastBrake = 0;
  driver.desired = Infinity;
  driver.drift = { phase: 'none', side: 0, timer: 0, held: 0, bendEnd: 0, decided: -Infinity, weaving: false, weaveUntil: -Infinity, countered: false, brakeOut: false };
  driver.leanState = { on: false, side: 1, timer: 0, cooldown: 0.5 };
  driver.mistake = null;
  driver.lastDistance = NaN;
  driver.lastLateral = NaN;
  driver.latVel = 0;
  driver.tactics = { defendUntil: 0, defendAgain: 0, blockAt: 0, passUntil: 0, passSide: 0 };
  driver.emergency = 0;
  driver.hazard = false;
  driver.show = createShowOff();
}

/** Force a mistake now (debug and tests). */
export function forceMistake(driver: AiDriver, kind: Mistake['kind']): void {
  driver.mistake = { kind, time: MISTAKE_TIME[kind] };
  driver.stats.mistakes += 1;
}

/** R427, R428: the last of the run-up to a loop or a broken lip, and the loop itself: flat out and straight. */
export function onRunUp(track: Track, distance: number, v: number): boolean {
  const reach = clamp(v * 2.1, 90, 170);
  return !!loopNear(track, distance, reach) || !!gapNear(track, distance, reach);
}

/** The next bend over `threshold` between `from` and `to` metres ahead: where it starts and ends, its side, peak. */
export function findBend(track: Track, s: number, from: number, to: number, threshold = DRIFT_BEND.curvature): { start: number; end: number; side: number; peak: number } | null {
  // On an absolute 5 m grid, so the same bend gives the same start and end from step to step.
  for (let d = Math.ceil((s + from) / 5) * 5; d <= s + to; d += 5) {
    const k = track.curvature(clamp(d, track.start, track.end));
    if (Math.abs(k) < threshold) continue;
    const side = Math.sign(k);
    let start = d;
    while (start - 5 > s - 300 && side * track.curvature(start - 5) >= threshold * 0.6) start -= 5;
    let end = d;
    let peak = Math.abs(k);
    while (end - start < 800 && end + 5 < track.end) {
      const next = side * track.curvature(end + 5);
      if (next < threshold * 0.6) break;
      peak = Math.max(peak, next);
      end += 5;
    }
    return { start, end, side, peak };
  }
  return null;
}

/** The lane it cruises in before the duel: the inner lane of its own side on a four-lane road. */
export function cruiseLane(): number {
  return LANES.length >= 4 ? LANES[LANES.length - 2] : LANES[LANES.length - 1] ?? 0;
}

function perceive(driver: AiDriver, other: GameState | null, reaction: number) {
  if (!other) return null;
  driver.history.push({ t: driver.time, distance: other.distance, lateral: other.lateral, speed: other.speed / 3.6 });
  while (driver.history.length > 2 && driver.history[1].t <= driver.time - reaction) driver.history.shift();
  const seen = driver.history[0];
  const earlier = driver.history.find(sample => sample.t >= seen.t + 0.045) ?? seen;
  // Where it saw it, moved on by what it saw: the lateral lags, the distance is extrapolated.
  const age = driver.time - seen.t;
  const lateralSpeed = earlier === seen ? 0 : clamp((earlier.lateral - seen.lateral) / (earlier.t - seen.t), -6, 6);
  return { distance: seen.distance + seen.speed * age, lateral: seen.lateral, speed: seen.speed, lateralSpeed };
}

function obstaclesFor(ctx: AiContext, seen: { distance: number; lateral: number; speed: number; lateralSpeed: number } | null): Obstacle[] {
  const list: Obstacle[] = [];
  const s = ctx.self.distance;
  for (const car of ctx.traffic) {
    if (Math.abs(car.distance - s) > 400) continue;
    // A wreck (R338) at its own pace, wider while it slides sideways or spins.
    const half = trafficHalfWidth(car);
    const wide = car.wreck ? half * Math.abs(Math.cos(car.wreck.yaw)) + Math.abs(Math.sin(car.wreck.yaw)) * car.length / 2 : half;
    list.push({ distance: car.distance, lateral: car.lateral, lateralSpeed: trafficLateralVelocity(car), speed: trafficVelocity(car), halfLength: car.length / 2, halfWidth: wide });
  }
  if (seen && Math.abs(seen.distance - s) < 400) {
    list.push({ ...seen, halfLength: (ctx.other?.car.length ?? 4.4) / 2, halfWidth: CAR_HALF * (ctx.otherWidth ?? 1), player: true });
  }
  for (const car of ctx.opponents ?? []) {
    if (Math.abs(car.distance - s) >= 400) continue;
    const halfWidth = CAR_HALF + Math.abs(Math.sin(car.yawOffset)) * car.car.length / 2;
    list.push({ distance: car.distance, lateral: car.lateral, lateralSpeed: car.lateralVelocity, speed: car.speed / 3.6, halfLength: car.car.length / 2, halfWidth });
  }
  // R357: the wagons standing on the road, which never move.
  for (const wagon of ROAD_OBSTACLES) {
    if (wagon.end < s - 60 || wagon.start > s + 400) continue;
    list.push({ distance: (wagon.start + wagon.end) / 2, lateral: wagon.lateral, speed: 0, halfLength: (wagon.end - wagon.start) / 2, halfWidth: wagon.halfWidth, fixed: true });
  }
  return list;
}

const smoothstep = (edge0: number, edge1: number, value: number) => { const t = clamp((value - edge0) / (edge1 - edge0), 0, 1); return t * t * (3 - 2 * t); };

/**
 * Lateral closing: a rate (1/s) near the target and a lateral acceleration budget (m/s²) farther out (it moves
 * over briskly and settles without creeping); heading gain (1/s) and the steepest path angle (rad) in grip.
 */
export const STEER = { lateralRate: 2.5, lateralAccel: 5, headingGain: 3.2, maxHeading: 0.12 } as const;

/** Plan cost of a lane oncoming traffic drives in (duel). */
export const ONCOMING_LANE_COST = 1.6;

/**
 * Steering for a lateral target in grip: a path heading toward the target (closing the gap at a steady rate), the
 * yaw rate that turns the path onto it on top of the bend's own curvature, and the wheel that asks the grip law
 * for that rate — undoing the arcade self-alignment a light wheel gets, so small corrections are not lost.
 */
export function pursuitSteer(state: GameState, track: Track, handling: HandlingConfig, target: number, gripShare = 1, lateralVelocity?: number): number {
  const v = Math.max(3, state.speed / 3.6);
  const heading = state.yawOffset - state.slip;
  // The feedback reads how fast it really moves across the road when it knows (on two wheels, or nudged by a
  // contact, the body's heading and its path part ways); the grip law below still needs the body's heading.
  const moving = lateralVelocity === undefined ? heading : lateralVelocity / v;
  const error = target - state.lateral;
  const across = Math.sign(error) * Math.min(STEER.lateralRate * Math.abs(error), Math.sqrt(2 * STEER.lateralAccel * Math.abs(error)));
  const wanted = clamp(across / v, -STEER.maxHeading, STEER.maxHeading);
  const kappa = track.curvature(clamp(state.distance + 0.25 * v, track.start, track.end));
  const rate = v * kappa + STEER.headingGain * (wanted - moving);
  const gripAccel = gripAt(handling, v) * (state.perf?.grip ?? 1) * gripShare;
  const cap = Math.min(v * Math.tan(COMMON.maxSteerAngle) / handling.wheelbase, COMMON.understeerAssist * gripAccel / v);
  // Grip law: rate = wheel·cap − straighten·heading·weight, the weight full for a light wheel or one turning back
  // toward the road. One fixed-point pass is plenty.
  let steer = rate / cap;
  for (let pass = 0; pass < 2; pass++) {
    const band = smoothstep(0.04, COMMON.straightenSteerBand, Math.abs(steer));
    const correcting = steer * -heading > 0 ? band : 0;
    const weight = Math.max(1 - band, correcting);
    steer = (rate + COMMON.straightenRate * heading * weight) / cap;
  }
  return clamp(steer, -1, 1);
}

/**
 * Side guard: never steer across a car that is alongside (a plan made a reaction time ago may not know it is
 * there). The aim stops short of it with a little room; squeezed from both sides, it holds the middle.
 */
export function sideGuard(distance: number, lateral: number, target: number, half: number, obstacles: readonly Obstacle[]): number {
  let lo = -Infinity;
  let hi = Infinity;
  for (const o of obstacles) {
    if (Math.abs(o.distance - distance) > 2.2 + o.halfLength + 2.5) continue;
    const need = half + o.halfWidth + 0.3;
    if (o.lateral >= lateral) hi = Math.min(hi, o.lateral - need);
    else lo = Math.max(lo, o.lateral + need);
  }
  if (lo > hi) return (lo + hi) / 2;
  return clamp(target, lo, hi);
}

/** One fixed step: the input for the rival's car. */
export function aiStep(driver: AiDriver, ctx: AiContext, dt: number): AiOutput {
  const state = ctx.self;
  const skill = driver.skill;
  const v = Math.max(0, state.speed / 3.6);
  const kmh = state.speed;
  driver.time += dt;
  const moved = Number.isFinite(driver.lastDistance) ? Math.max(0, state.distance - driver.lastDistance) : 0;
  driver.lastDistance = state.distance;
  if (Number.isFinite(driver.lastLateral) && dt > 0) driver.latVel += ((state.lateral - driver.lastLateral) / dt - driver.latVel) * (1 - Math.exp(-dt / 0.1));
  driver.lastLateral = state.lateral;

  // Mistakes: rare, by level, a little likelier under pressure, one at a time.
  if (driver.mistake) {
    driver.mistake.time -= dt;
    if (driver.mistake.time <= 0) driver.mistake = null;
  }
  const duel = ctx.mode === 'duel';
  const pressured = !!ctx.other && ctx.other.distance < state.distance && state.distance - ctx.other.distance < MISTAKES.pressureRange;
  if (duel && !driver.mistake && (ctx.duelMeters ?? 0) > MISTAKES.graceMeters && random(driver) < mistakeChance(skill.mistakesPerKm, moved, pressured)) {
    forceMistake(driver, pickMistake(random(driver), state.drifting));
  }
  const fx = mistakeEffect(driver.mistake);
  const reaction = skill.reaction * fx.reactionScale;
  const clearance = skill.clearance * fx.clearanceScale;
  const horizon = skill.trafficHorizon * fx.horizonScale;

  const seen = perceive(driver, ctx.other, reaction);
  const obstacles = obstaclesFor(ctx, seen);
  const roadHalf = ROAD_HALF_WIDTH - 1.25;
  const gap = duel && seen ? state.distance - seen.distance : 0;
  const recovery = smoothstep(1.6, 3.5, -gap / Math.max(25, v));

  // Its line: the racing line in the duel (with its level's wander, and a wide moment when it errs), its lane
  // while cruising, the pairing lateral at the rolling start.
  const tau = 2.5;
  driver.noise += (-driver.noise / tau) * dt + skill.lineNoise * Math.sqrt(2 / tau) * Math.sqrt(dt) * gaussian(driver);
  let line: number;
  if (ctx.mode === 'rolling') line = ctx.pairLateral ?? cruiseLane();
  else if (ctx.mode === 'duel') {
    const near = meanCurvature(ctx.track, state.distance, 0, 40);
    line = racingLine(ctx.track, state.distance, 1.6, recovery) + driver.noise * (1 - 0.8 * recovery) - Math.sign(near) * fx.wide;
  } else line = cruiseLane() + driver.noise * 0.3;
  line = clamp(line, -roadHalf, roadHalf);

  let tactic: DuelTactic = recovery > 0.1 ? 'recover' : 'line';
  const extraTargets: number[] = [];
  let bias: ((lateral: number) => number) | undefined;
  const tactics = driver.tactics;
  const fixedHazard = obstacles.some(o => o.fixed && o.distance + o.halfLength > state.distance - 6 && o.distance - o.halfLength < state.distance + Math.max(30, v * 2.6));
  if (duel && seen && ctx.other && !fixedHazard && state.collisionCooldown <= 0) {
    const aggression = 0.18 + 0.82 * driver.profile.aggression;
    const closing = seen.speed - v;
    const playerLane = clamp(seen.lateral + seen.lateralSpeed * (reaction + 0.52), -roadHalf, roadHalf);
    const defendRange = Math.min(93, 28 + v * 0.88);
    const attackRange = Math.min(129, 32 + v * Math.min(1.35, skill.draftPull)) + (ctx.finalAttack ? 18 : 0);
    if (gap > 7.5 && gap < defendRange && ctx.other.distance < state.distance - 7.5) {
      const movingOut = Math.abs(playerLane - state.lateral) > 0.72;
      const timeToOverlap = (gap - 5.2) / Math.max(0.1, closing);
      const timeToCover = reaction + 0.14 + Math.sqrt(Math.abs(playerLane - state.lateral) / STEER.lateralAccel) * 1.14;
      if (driver.time >= tactics.defendAgain && movingOut && (closing > 0.4 || gap < 24 && closing > -1.7) && timeToOverlap > timeToCover) {
        tactics.blockAt = playerLane;
        tactics.defendUntil = driver.time + 0.87 + 0.75 * aggression;
        tactics.defendAgain = tactics.defendUntil + 0.20 + 0.28 * (1 - aggression);
      }
      if (driver.time < tactics.defendUntil && timeToOverlap > 0.53) {
        const target = tactics.blockAt;
        tactic = 'defend';
        extraTargets.push(target);
        bias = lateral => -(6.3 + 5.0 * aggression) * clamp(1 - Math.abs(lateral - target) / 3.15, 0, 1);
      }
    } else if (gap <= 5 && gap >= -attackRange) {
      const beside = ctx.other.distance - state.distance < 8;
      const closingWindow = 13 + 4 * aggression + Math.max(0, -closing) * 1.6;
      const pullOut = beside || -gap < closingWindow ||
        (state.draft >= 0.36 && closing < -0.25 && -gap < 34) ||
        (ctx.finalAttack && closing < -2 && -gap < 34);
      if (pullOut || driver.time < tactics.passUntil) {
        tactic = 'pass';
        const clearanceAtPlayer = 2.60 - 0.36 * aggression;
        const rearQuarter = clamp(seen.lateral + seen.lateralSpeed * 0.32, -roadHalf, roadHalf);
        extraTargets.push(rearQuarter - clearanceAtPlayer, rearQuarter + clearanceAtPlayer, rearQuarter - 3.5, rearQuarter + 3.5);
        const side = tactics.passSide;
        bias = lateral => {
          const separation = lateral - rearQuarter;
          const commitment = Math.sign(separation) === side ? 2.3 : 0;
          const quarter = clamp(1 - Math.abs(Math.abs(separation) - clearanceAtPlayer) / 2.4, 0, 1);
          return 8 * clamp(1 - Math.abs(separation) / clearanceAtPlayer, 0, 1) - commitment - (4.3 + aggression) * quarter;
        };
      } else {
        tactic = 'draft';
        extraTargets.push(seen.lateral);
        bias = lateral => -3.7 * Math.min(1.55, skill.draftPull) * clamp(1 - Math.abs(lateral - seen.lateral) / 3, 0, 1);
      }
    }
  } else if (ctx.mode !== 'duel') {
    // Before the duel it keeps to its own side of the road.
    bias = lateral => (LANES.length >= 4 && lateral < 0 ? 3 : 0);
  }
  // In the duel the oncoming lanes are for passing only: a head-on closes at both speeds.
  const oncoming = ctx.oncoming ?? [];
  if (duel && oncoming.length && oncoming.length < LANES.length) {
    const own = bias;
    const laneGap = LANES.length > 1 ? Math.abs(LANES[1] - LANES[0]) : 4;
    bias = lateral => (own?.(lateral) ?? 0) + ONCOMING_LANE_COST * Math.max(...oncoming.map(lane => 1 - clamp(Math.abs(lateral - lane) / laneGap, 0, 1)));
  }

  const drifting = state.drifting;
  const leaning = driver.leanState.on;
  // Sideways, the car is far wider than on its wheels; on two wheels it narrows as it rises: plan and react with
  // the width it really takes.
  const selfHalf = Math.max(slideHalf(state.yawOffset) * (leaning ? 0.7 : 1), CAR_HALF * widthScale(state.twoWheel));
  // The plan always weighs the car on four wheels (its two-wheel option separately): otherwise, once up on two
  // wheels, it would find it no longer needs them and drop back down in the middle of the gap.
  const planHalf = slideHalf(state.yawOffset);
  const canLean = false;
  if (duel) {
    const approach = Math.max(18, v) * horizon;
    for (const obstacle of obstacles) {
      const gapAhead = obstacle.distance - state.distance;
      if (obstacle.player || obstacle.fixed || gapAhead < -9 || gapAhead > approach || Math.abs(obstacle.lateral - state.lateral) > 6.5) continue;
      const lateral = obstacle.lateral + clamp((obstacle.lateralSpeed ?? 0) * .55, -1, 1);
      const room = obstacle.halfWidth + planHalf + Math.min(.38, clearance);
      extraTargets.push(lateral - room, lateral + room);
      if (canLean) extraTargets.push(lateral - obstacle.halfWidth - LEAN_HALF - .12, lateral + obstacle.halfWidth + LEAN_HALF + .12);
    }
  }
  const planInput = {
    distance: state.distance, lateral: state.lateral, speed: v,
    desired: Math.min(topSpeed(state) / 3.6, driver.desired),
    halfLength: state.car.length / 2, line, current: driver.target,
    obstacles, horizon, clearance, roadHalf, half: planHalf, lateralRate: drifting ? 1.5 : undefined, candidates: [...candidates(LANES, line, driver.target), ...extraTargets], canLean: canLean && duel,
    brakeMargin: skill.brakeMargin, bias, defending: tactic === 'defend',
    hysteresis: tactic === 'recover' || tactic === 'pass' ? 0.25 : undefined,
  };

  driver.lastPlan = planInput;
  // 10 Hz plan, applied once the reaction time has passed.
  driver.planTimer -= dt;
  if (driver.planTimer <= 0) {
    driver.planTimer = 0.1;
    const choice = chooseLane(planInput);
    if (tactic === 'pass' && seen && Math.abs(choice.lateral - seen.lateral) >= 1.95 && choice.risk < 3) {
      const side = Math.sign(choice.lateral - seen.lateral);
      if (driver.time >= tactics.passUntil || side !== tactics.passSide && choice.risk < .5) {
        tactics.passSide = side;
        tactics.passUntil = driver.time + 1.7;
      }
    } else if (driver.time >= tactics.passUntil) tactics.passSide = 0;
    driver.queue.push({ at: driver.time + reaction, choice });
  }
  while (driver.queue.length && driver.queue[0].at <= driver.time) {
    const { choice } = driver.queue.shift()!;
    driver.target = choice.lateral;
    driver.lean = choice.lean;
    driver.follow = choice.follow;
    driver.ttc = choice.ttc;
    driver.risk = choice.risk;
  }

  // Reflex: something in its corridor under a second away. After half a reaction it re-plans at once with a short
  // horizon (two wheels allowed), and stands on the brakes if even that path is shut.
  let firstHit = Infinity;
  let rearThreat = false;
  for (const obstacle of obstacles) {
    const reach = reachTime({ ...planInput, actual: v }, obstacle, 2);
    if (!reach || reach.t <= 0) continue;
    // Where it is heading across the road too: a car still sliding over carries on into the next lane.
    const predicted = clamp(state.lateral + driver.latVel * Math.min(reach.t, 1), -ROAD_HALF_WIDTH, ROAD_HALF_WIDTH);
    if (Math.max(overlap(state.lateral, selfHalf, obstacle, 0, reach.t), overlap(predicted, selfHalf, obstacle, 0, reach.t)) < 0.5) continue;
    if (obstacle.distance < state.distance) rearThreat = true;
    else firstHit = Math.min(firstHit, reach.t);
  }
  // A car closing from behind in its corridor: never stand on the brakes in front of it.
  for (const obstacle of obstacles) {
    const rel = state.distance - obstacle.distance;
    if (rel > 0 && rel < 30 && obstacle.speed > v - 3 && overlap(state.lateral, selfHalf, obstacle, 0.2) > 0.3) rearThreat = true;
  }
  driver.emergency = firstHit < .95 && (fixedHazard || driver.ttc < 1.05 || driver.risk > 3) ? driver.emergency + dt : 0;
  driver.hardBrake = false;
  const hazard = driver.emergency >= reaction * 0.5;
  if (hazard) {
    if (driver.emergency - dt < reaction * 0.5) driver.stats.emergencies += 1;
    const escape = chooseLane({ ...planInput, horizon: 1.6, hysteresis: 0.4, canLean, clearance: clearance * 0.5, bias: undefined, defending: false });
    driver.target = escape.lateral;
    driver.lean = escape.lean;
    driver.follow = escape.follow;
    driver.ttc = escape.ttc;
    driver.risk = escape.risk;
    driver.queue = [];
    driver.hardBrake = escape.ttc < (rearThreat ? .43 : .83);
  }
  driver.hazard = hazard;
  const runUp = onRunUp(ctx.track, state.distance, v);
  const drift = driver.drift;
  const lean = driver.leanState;

  // Showing off (R236, R237): past its lead, never near the end, hurt, erring or dodging; each act needs room.
  const show = driver.show;
  const lead = seen ? state.distance - seen.distance : 0;
  const room = (kind: keyof typeof SHOW.room) => hasRoom(obstacles, state.distance, state.lateral, v, SHOW.room[kind]);
  const wantShow = showOffWanted(show, driver.showLead, {
    gap: lead, remain: ctx.remain ?? Infinity, kmh,
    ok: duel && !runUp && !ctx.finalAttack && !hazard && !driver.mistake && state.collisionCooldown <= 0,
  });
  if (wantShow && !show.on) driver.stats.shows += 1;
  if (!wantShow && show.on) {
    // The show is over: out of the slide (the plain way, no brake) or back on four wheels.
    if (show.act === 'snake' && (drift.phase === 'entry' || drift.phase === 'hold')) {
      drift.phase = 'exit';
      drift.timer = 0;
      drift.countered = false;
      drift.brakeOut = false;
    }
    show.act = 'none';
    show.timer = 0;
  }
  show.on = wantShow;
  if (show.on) show.time += dt;
  show.rest = Math.max(0, show.rest - dt);
  const straight = show.on && !runUp && straightAhead(ctx.track, state.distance, v);
  if (show.on && show.act === 'none' && show.rest <= 0 && straight && drift.phase === 'none' && !drifting && !leaning) {
    const act = nextAct(driver.showAct, show.acts);
    if (act === 'snake' && kmh > DRIFT_BEND.minKmh && room('snake')) {
      // A snake down the straight: a brake-tap slide to one side, flicked to the other a few times.
      show.act = 'snake';
      show.center = clamp(state.lateral, -roadHalf + SHOW.snake.swing + 0.6, roadHalf - SHOW.snake.swing - 0.6);
      show.flips = Math.round(between(driver, SHOW.snake.flips));
      show.timer = between(driver, SHOW.snake.hold);
      drift.phase = 'entry';
      drift.weaving = false;
      drift.side = random(driver) < 0.5 ? -1 : 1;
      drift.timer = 0.22;
      drift.held = 0;
      drift.bendEnd = state.distance + 1e5;
      drift.decided = drift.bendEnd;
      driver.stats.drifts += 1;
      driver.stats.snakes += 1;
      show.acts += 1;
    } else if (act === 'wheels' && kmh > 66 && lean.cooldown <= 0 && room('wheels')) {
      // Up on two wheels for a stretch, just because it can.
      show.act = 'wheels';
      show.timer = between(driver, SHOW.wheels);
      lean.on = true;
      lean.timer = 0;
      lean.side = random(driver) < 0.5 ? -1 : 1;
      driver.stats.leans += 1;
      driver.stats.wheelies += 1;
      show.acts += 1;
    }
  }
  if (show.act === 'wheels') {
    show.timer -= dt;
    // Done, a bend coming that it would rather take on four wheels, or traffic closing on its line.
    if (show.timer <= 0 || !straight || !lean.on || !room('keepWheels')) { show.act = 'none'; show.timer = 0; show.rest = between(driver, SHOW.rest); }
  }
  if (show.act === 'snake' && (drift.phase === 'entry' || drift.phase === 'hold') && !room('keepSnake')) {
    // Traffic closing on its line: out of the snake (the plain way; the brakes come below if it must).
    drift.phase = 'exit';
    drift.timer = 0;
    drift.countered = false;
    drift.brakeOut = false;
  }
  if (show.act === 'snake' && drift.phase === 'none' && driver.time > 0) {
    // The slide ended (out of it, or knocked out): rest a moment before the next act.
    if (!drifting) { show.act = 'none'; show.rest = between(driver, SHOW.rest); }
  }

  // Speed: what the bends allow (with the drift budget through a bend it means to slide), what the traffic in its
  // path allows, and the mode's cap.
  // On two wheels the car has less grip and a lighter wheel (src/twoWheel.ts): plan the speed with the grip it
  // has, keep a reserve for corrections, and give the wheel what the lean takes away.
  const leanScale = handlingScale(state.twoWheel);
  const gripShare = Math.min(leanScale.grip, leaning ? TWO_WHEEL.grip : 1);
  const gripAccel = ctx.handling.gripAccel * (state.perf?.grip ?? 1) * gripShare;
  const driftAccel = ctx.handling.driftAccel * (state.perf?.grip ?? 1);
  // The grip a bend is taken with depends on the speed it is taken at (gripAt): two passes settle it.
  const bendGrip = (k: number) => {
    let grip = gripAccel;
    for (let pass = 0; pass < 2; pass++) grip = gripAccel * gripAt(ctx.handling, cornerSpeed(k, grip, margin)) / ctx.handling.gripAccel;
    return grip;
  };
  const margin = clamp(skill.cornerMargin + 0.025 * recovery, 0.5, 0.995) * fx.cornerScale * (leaning ? 0.88 : 1);
  const brakeMargin = clamp(skill.brakeMargin + 0.025 * recovery, 0.4, 0.98);
  const slideTo = driver.drift.phase === 'entry' || driver.drift.phase === 'hold' ? driver.drift.bendEnd : -Infinity;
  const plan = planSpeed(ctx.track, state.distance, v, {
    // Sideways there is no brake to lean on, only the pedal and the scrub: a bend that tightens is seen to earlier.
    budget: (k, d) => (d <= slideTo ? driftAccel * SLIDE_SHARE : bendGrip(k)), margin, brakeMargin: slideTo > 0 ? brakeMargin * 0.45 : brakeMargin, reaction,
  });
  let speedTarget = plan.target;
  if (ctx.mode === 'cruise') speedTarget = Math.min(speedTarget, (ctx.cruiseKmh ?? 110) / 3.6);
  else if (ctx.mode === 'wait') speedTarget = Math.min(speedTarget, 75 / 3.6);
  else if (ctx.mode === 'rolling' && seen) {
    const pair = seen.speed + clamp((seen.distance - state.distance) * 0.4, -6, 6);
    speedTarget = Math.min(speedTarget, clamp(pair, 0, ((ctx.cruiseKmh ?? 110) + 15) / 3.6));
  }
  driver.desired = speedTarget;
  speedTarget = Math.min(speedTarget, driver.follow);
  // Boxed in (a car alongside keeps it from the lane it planned): follow whatever is ahead where it can go.
  const livePlayer = ctx.other && Math.abs(ctx.other.distance - state.distance) < 12 ? ctx.other : null;
  const beside = livePlayer ? [
    ...obstacles.filter(o => !o.player),
    { distance: livePlayer.distance, lateral: livePlayer.lateral, speed: livePlayer.speed / 3.6, halfLength: 2.2, halfWidth: slideHalf(livePlayer.yawOffset) * (ctx.otherWidth ?? 1) },
  ] : obstacles;
  const aim = sideGuard(state.distance, state.lateral, driver.target, selfHalf, beside);
  if (Math.abs(aim - driver.target) > 0.3) speedTarget = Math.min(speedTarget, pathLimit(planInput, aim, selfHalf).follow);
  // Every gap closing at once: ease off until a way opens (a skilled driver lifts into a wall of traffic; it does
  // not brake for it, the traffic behind would not).
  const caution = rearThreat || v < 30 || driver.follow >= v ? 0 : clamp((driver.risk - 5) / 10, 0, .8);
  if (rearThreat && driver.follow > v - 2.5) speedTarget = Math.max(speedTarget, Math.min(v, driver.desired));
  speedTarget = Math.max(0, speedTarget);
  if (duel && fixedHazard && speedTarget < 4 && v < 6 && Math.abs(aim - state.lateral) > 1.25 && !driver.hardBrake) {
    // Check the lane change at walking pace. At race pace the same opening looks too short to move into.
    const crawl = pathLimit({ ...planInput, desired: 4 }, aim, selfHalf).follow;
    speedTarget = Math.max(speedTarget, Math.min(4, crawl));
  }

  // Drift: decide once per bend, by personality, if the slide costs little and the road ahead is clear; showing
  // off (R236) it slides every bend it can, and pays a little more for it.
  if (drift.phase === 'hold' && !drifting) drift.phase = 'none';
  // A slide it never meant (a short stab at the brake in a bend): catch it instead of riding it out (R410).
  if (drift.phase === 'none' && drifting) { drift.phase = 'exit'; drift.timer = 0; drift.countered = drift.brakeOut = drift.weaving = false; }
  if (state.collisionCooldown > 0 && drift.phase !== 'none') drift.phase = 'none';
  const weaveOffset = aim - state.lateral;
  if (drift.phase === 'none' && !runUp && duel && driver.profile.drift >= .48 && kmh > 115 && kmh < 247 &&
      !drifting && !leaning && !driver.lean && !hazard && !fixedHazard && !driver.braking && show.act !== 'snake' &&
      state.collisionCooldown <= 0 && state.distance > drift.weaveUntil &&
      Math.abs(weaveOffset) >= 1.65 && Math.abs(weaveOffset) <= 4.4 && Math.abs(ctx.track.curvature(state.distance + .7 * v)) < .004) {
    const trafficOnly = { ...planInput, obstacles: obstacles.filter(obstacle => !obstacle.player && obstacle.speed >= 0) };
    const ahead = pathLimit(trafficOnly, state.lateral, CAR_HALF);
    const escape = pathLimit(planInput, aim, slideHalf(.27));
    if (ahead.ttc > .9 && ahead.ttc < 1.85 && escape.ttc > 1.9 && Math.abs(aim) < roadHalf - 0.65) {
      drift.phase = 'entry';
      drift.weaving = true;
      drift.side = Math.sign(weaveOffset);
      drift.timer = .21;
      drift.held = 0;
      drift.bendEnd = state.distance + v * .87;
      drift.weaveUntil = state.distance + v * 2.4;
      driver.stats.drifts += 1;
    }
  }
  if (drift.phase === 'none' && !runUp && duel && recovery < 0.65 && kmh > DRIFT_BEND.minKmh && !leaning && !hazard && state.collisionCooldown <= 0) {
    const bend = findBend(ctx.track, state.distance, 0, v * 1.2 + 30);
    if (bend && bend.end - bend.start >= DRIFT_BEND.length && bend.end !== drift.decided && state.distance >= bend.start - v * 0.45 && state.distance <= bend.start + 25) {
      drift.decided = bend.end;
      const vGrip = cornerSpeed(bend.peak, bendGrip(bend.peak), margin);
      const vDrift = cornerSpeed(bend.peak, driftAccel * SLIDE_SHARE, margin);
      const loss = 1 - vDrift / Math.max(1, Math.min(v, vGrip));
      const allowed = 0.06 + 0.2 * driver.profile.drift + (show.on ? SHOW.boldLoss : 0);
      driver.stats.bends += 1;
      // Only with the bend's corridor clear: sideways the car takes about two lanes' worth of road.
      const span = Math.min(2, (bend.end - state.distance) / Math.max(v, 1) + 1);
      const lo = Math.min(state.lateral, line);
      const hi = Math.max(state.lateral, line);
      const clear = obstacles.every(o => {
        const reach = reachTime(planInput, o, span);
        if (!reach) return true;
        const need = slideHalf(0.5) + o.halfWidth + 0.2;
        return o.lateral < lo - need || o.lateral > hi + need;
      });
      if (loss > allowed) driver.stats.tooCostly += 1;
      else if (!clear) driver.stats.busy += 1;
      if (loss <= allowed && clear && (show.on || random(driver) < 0.35 + 0.6 * driver.profile.drift)) {
        drift.phase = 'entry';
        drift.weaving = false;
        drift.side = bend.side;
        drift.timer = 0.22;
        drift.held = 0;
        drift.bendEnd = bend.end;
        driver.stats.drifts += 1;
      }
    }
  }

  // Two wheels through a narrow gap: lean while the plan says so, at least 0.6 s, until the cars beside are past
  // (or for as long as the show lasts, R236).
  lean.cooldown = Math.max(0, lean.cooldown - dt);
  if (!lean.on && driver.lean && canLean) {
    lean.on = true;
    lean.timer = 0;
    const nearest = obstacles.reduce<Obstacle | null>((best, o) => (o.distance > state.distance && (!best || o.distance < best.distance) ? o : best), null);
    lean.side = nearest ? (driver.target >= nearest.lateral ? 1 : -1) : 1;
    driver.stats.leans += 1;
  }
  if (lean.on) {
    lean.timer += dt;
    const beside = obstacles.some(o => Math.abs(o.distance - state.distance) < 2.2 + o.halfLength + 4 && overlap(state.lateral, CAR_HALF, o, 0.1) > 0.3);
    const showing = show.act === 'wheels' && show.timer > 0;
    if ((lean.timer > 0.6 && !driver.lean && !beside && !showing) || drifting || kmh < 45 || drift.phase !== 'none') {
      lean.on = false;
      lean.cooldown = 0.5;
    }
  }

  // Wheel, throttle and brake.
  let steer = clamp(pursuitSteer(state, ctx.track, ctx.handling, aim, gripShare, driver.latVel) / Math.max(0.5, leanScale.steer), -1, 1);
  let throttle = 0;
  let brake = 0;
  const err = speedTarget - v;
  if (drift.phase === 'entry') {
    // Brake with the throttle held and the wheel in: the brake-tap entry. The pedal stays down just past the tap
    // window, so letting go never opens a second trigger. A pedal still down from braking is lifted first.
    steer = drift.side * 0.65;
    throttle = 1;
    if (driver.lastBrake > 0.1) brake = 0;
    else {
      drift.timer -= dt;
      brake = 0.5;
    }
    if (drift.timer <= 0) drift.phase = drifting ? 'hold' : 'none';
    driver.braking = false;
  } else if (drift.phase === 'hold') {
    drift.held += dt;
    // The carve law turns the wheel into the line: more wheel tightens, less opens.
    // Path heading wanted relative to the road, measured into the bend (the carve range of the wheel 0.15..1).
    // In the snake (R236) it swings across its line, out to the side it slides toward.
    const holdTarget = show.act === 'snake' ? show.center + drift.side * SHOW.snake.swing : driver.target;
    const inward = clamp(drift.side * (holdTarget - state.lateral) / Math.max(20, (drift.weaving ? 0.55 : 1.1) * v), -0.02, drift.weaving ? 0.06 : 0.036);
    const into = clamp(COMMON.carvePivot + inward / COMMON.carveSteerAngle + fx.intoExtra, 0.15, 1);
    steer = drift.side * into;
    // R410: a slide no longer slows the car by itself, so the pedal holds the pace (never shut: that would end it).
    throttle = clamp(0.8 + err * 0.16, 0.14, 1);
    // Well over what the bend ahead takes: drag the brake without letting the slide go (a firm pedal would end it).
    if (err < -3) brake = clamp(-err * 0.06, 0, COMMON.brakeInSlide);
    const ending = state.distance > drift.bendEnd - v * 0.25;
    const tooSlow = kmh < 85;
    const tooLong = drift.held > (show.on ? SHOW.boldHold : 8);
    const blocked = (hazard && driver.hardBrake) || (drift.weaving ? pathLimit(planInput, aim, selfHalf).ttc < .82 : firstHit < 1.6);
    const snakeFlip = show.act === 'snake' && drift.held > show.timer && !blocked && !tooSlow;
    if (blocked && !rearThreat) {
      // Something in the way: brake out of the slide at once (the brake ends it, and sheds speed while it does).
      drift.phase = 'exit';
      drift.timer = 0;
      drift.countered = true;
      drift.brakeOut = true;
      driver.braking = true;
      driver.brakeHold = 0.26;
    } else if (snakeFlip) {
      if (show.on && show.flips > 0 && straight && room('keepSnake')) {
        // The snake goes on: flick it to the other side (a transfer).
        show.flips -= 1;
        show.timer = between(driver, SHOW.snake.hold);
        drift.phase = 'entry';
        drift.side = -drift.side;
        drift.timer = 0.22;
        drift.held = 0;
        driver.stats.transfers += 1;
      } else {
        drift.phase = 'exit';
        drift.timer = 0;
        drift.countered = false;
        drift.brakeOut = false;
      }
    } else if (drift.held > (drift.weaving ? .40 : .8) && (ending || tooSlow || tooLong || blocked)) {
      const next = !drift.weaving && ending && !tooSlow && !blocked ? findBend(ctx.track, state.distance, 0, v * 0.6 + 20) : null;
      if (next && next.side === -drift.side && next.end - next.start >= 50) {
        // An S: a new tap toward the other side flips the slide (a transfer, the combo carries on).
        drift.phase = 'entry';
        drift.side = next.side;
        drift.timer = 0.22;
        drift.held = 0;
        drift.bendEnd = next.end;
        drift.decided = next.end;
        driver.stats.transfers += 1;
      } else {
        drift.phase = 'exit';
        drift.timer = 0;
        drift.countered = false;
        drift.brakeOut = false;
      }
    }
  }
  if (drift.phase === 'exit') {
    drift.timer += dt;
    throttle = drift.brakeOut ? 0 : 0.7;
    if (drift.brakeOut && firstHit < 1.6 && !rearThreat && !driver.braking) { driver.braking = true; driver.brakeHold = 0.26; }
    // Counter-steer until the (smoothed) wheel is past the exit threshold, then a calm wheel that never reaches
    // back into the slide (no recapture).
    if (!drift.countered && drift.side * state.steering <= COMMON.counterSteer - 0.02) drift.countered = true;
    if (!drift.countered && drift.timer < 0.6) steer = -drift.side * 0.6;
    else {
      steer = drift.side > 0 ? Math.min(steer, 0.25) : Math.max(steer, -0.25);
      // Braking on the way out goes by the same rule: throttle shut, pedal down longer than a tap.
      if ((driver.hardBrake || (firstHit < 1.2 && !rearThreat)) && !driver.braking) { driver.braking = true; driver.brakeHold = 0.26; }
      if (driver.braking) {
        driver.brakeHold -= dt;
        throttle = 0;
        brake = 1;
        if (driver.brakeHold <= 0 && !driver.hardBrake) driver.braking = false;
      }
    }
    if ((drift.timer > 0.4 && !drifting) || drift.timer > 1.2) drift.phase = 'none';
  } else if (drift.phase === 'none') {
    // Plain driving: lift first; brake only with the throttle shut and for longer than a tap.
    if (driver.braking) {
      driver.brakeHold -= dt;
      if (err > -0.3 && driver.brakeHold <= 0 && !driver.hardBrake) driver.braking = false;
    } else if (err < -2.2 || driver.hardBrake) {
      driver.braking = true;
      driver.brakeHold = 0.26;
    }
    if (driver.braking) {
      throttle = 0;
      brake = driver.hardBrake ? 1 : clamp(0.25 - err * 0.18, 0.3, rearThreat ? 0.45 : 1);
    } else {
      throttle = Math.min(err > 1 ? 1 : clamp(0.35 + err * 0.6, 0, 1), 1 - 0.8 * caution);
    }
  }
  if (kmh < DRIFT_MIN_SPEED && drift.phase !== 'none') drift.phase = 'none';
  if (runUp && !drifting && !(driver.hardBrake && kmh > 235)) {
    // It takes speed to get round, or across: nothing but the throttle, and the wheel for its own line.
    throttle = 1;
    brake = 0;
    driver.braking = false;
    if (loopNear(ctx.track, state.distance)) steer = clamp((aim - state.lateral) * .3, -.7, .7);
  }

  driver.lastBrake = brake;
  const input: GameInput = { throttle, brake, steer, handbrake: false };
  if (lean.on) {
    input.lean = true;
    input.leanDirection = lean.timer < 0.12 ? lean.side : 0;
  }
  driver.debug = {
    target: driver.target, line, speedTarget: speedTarget * 3.6, follow: driver.follow * 3.6, ttc: driver.ttc,
    drift: drift.phase, lean: lean.on, mistake: driver.mistake?.kind ?? '', braking: driver.braking,
    show: show.on ? (show.act === 'none' ? 'on' : show.act) : '', tactic,
  };
  return { input, hazard };
}
