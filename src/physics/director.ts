/**
 * OutRun 2 style drift director (pure, no Rapier). Every fixed step it turns the driver's wheel/pedals and the
 * car's measured slip into two commands applied at velocity level: a yaw acceleration for the body and a turn
 * rate for the direction of travel. GRIP → ENTRY → DRIFT → RECOVERY, and DRIFT → SPIN → DRIFT for the backwards slide.
 *
 * Conventions: every angle and rate is right-positive (the driver's right). β = drift angle (nose right of the
 * velocity is positive), r = yaw rate, θc = direction of travel relative to the road heading, κ = road
 * curvature (positive bends right).
 */
import { DRIFT_KICK, type DriftEntryKind, type DriftPhase } from '../game';
import { COMMON, gripAt, slideAt, type HandlingConfig } from './handling';

export interface DirectorInput {
  dt: number;
  /** Planar speed, m/s. */
  speed: number;
  beta: number;
  yawRate: number;
  courseOffset: number;
  curvatureAhead: number;
  lateral: number;
  /** The shared junction apron adds pavement outside the regular road. */
  edgeExtra?: number;
  /** Smoothed wheel −1..1 (right-positive). */
  steering: number;
  /** The wheel as the driver holds it now: letting go is felt at once, not when the smoothing gets there (R410). */
  wheel?: number;
  throttle: number;
  brake: number;
  /** Rules: a drift is active / its side / how it was started. */
  drifting: boolean;
  driftDirection: number;
  entryKind: DriftEntryKind | '';
  /** Lateral grip share for the grip law (two-wheel driving leans on 85%); 1 when absent. Drift law untouched. */
  gripScale?: number;
  /** R419: the rules want the car backwards, and the driver still holds it there. */
  spin?: boolean;
  spinHeld?: boolean;
  /** The brake pedal is asking for that slide: it does not end the drift. */
  backing?: boolean;
  /** R417: a wheel let go in a bend that turns the slide's way keeps the slide; only the straight ends it. */
  holdsBend?: boolean;
}

export interface DirectorOutput {
  yawAccel: number;
  courseRate: number;
  /** Instant change of the yaw rate (entry/transfer kick). */
  yawImpulse: number;
  /** Tyre scrub (m/s²): a slide asked for more turn than its budget bleeds speed instead of the line. */
  scrub: number;
  /** The car has come all the way round (this step). */
  spun?: boolean;
}

export interface DirectorState {
  phase: DriftPhase;
  side: number;
  lambda: number;
  phaseTime: number;
  neutralTime: number;
  offThrottleTime: number;
  brakeTime: number;
  counter: boolean;
  wasDrifting: boolean;
  lastDirection: number;
  lastKind: DriftEntryKind | '';
  /** Last target angle, for the debug overlay. */
  targetBeta: number;
  /** SPIN: how far the nose has turned from the way the car goes, toward the slide's side, without wrapping (rad). */
  turned: number;
  lastBeta: number;
}

export function createDirector(): DirectorState {
  return { phase: 'grip', side: 0, lambda: 0, phaseTime: 0, neutralTime: 0, offThrottleTime: 0, brakeTime: 0, counter: false, wasDrifting: false, lastDirection: 0, lastKind: '', targetBeta: 0, turned: 0, lastBeta: 0 };
}

export function resetDirector(director: DirectorState): void {
  Object.assign(director, createDirector());
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const smoothstep = (a: number, b: number, value: number) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Steering into the slide (a = side × wheel) mapped to the target drift angle magnitude. The bend itself opens it
 * further (`bend`: curvature toward the slide's side, 1/m; R410): a hairpin is taken almost broadside, and the nose
 * comes back by itself as the road straightens. So does high speed.
 */
export function targetAngle(handling: HandlingConfig, into: number, bend = 0, speed = 0): number {
  if (into < COMMON.neutralBand) return handling.betaNeutral;
  const t = Math.pow(clamp((into - COMMON.neutralBand) / (1 - COMMON.neutralBand), 0, 1), 0.8);
  return handling.betaMin + (handling.betaMax - handling.betaMin) * t
    + (0.4 + 0.6 * t) * (COMMON.tightAngle * smoothstep(COMMON.tightFrom, COMMON.tightFull, bend) + COMMON.fastAngle * smoothstep(COMMON.fastFrom, COMMON.fastFull, speed));
}

function kickFor(handling: HandlingConfig, speed: number, kind: DriftEntryKind): number {
  return handling.kick * clamp(speed / 30, 0.7, 1.2) * (DRIFT_KICK[kind] ?? 1);
}

function setPhase(director: DirectorState, phase: DriftPhase): void {
  if (director.phase === phase) return;
  director.phase = phase;
  director.phaseTime = 0;
}

export function stepDirector(director: DirectorState, handling: HandlingConfig, input: DirectorInput): DirectorOutput {
  const { dt, speed, beta, yawRate } = input;
  const output: DirectorOutput = { yawAccel: 0, courseRate: 0, yawImpulse: 0, scrub: 0 };
  director.phaseTime += dt;
  const absBeta = Math.abs(beta);

  // 1. Follow the rules' drift flag: entries on its rising edge, transfers when its side flips.
  const risingEdge = input.drifting && !director.wasDrifting;
  const flipped = input.drifting && director.wasDrifting && input.driftDirection !== 0 && input.driftDirection !== director.lastDirection;
  if (risingEdge && input.driftDirection !== 0) {
    director.side = input.driftDirection;
    director.counter = false;
    director.neutralTime = director.offThrottleTime = director.brakeTime = 0;
    setPhase(director, 'entry');
    output.yawImpulse = director.side * kickFor(handling, speed, (input.entryKind || 'brake') as DriftEntryKind);
  } else if (flipped) {
    director.side = input.driftDirection;
    director.counter = false;
    director.neutralTime = 0;
    director.phase = 'entry';
    director.phaseTime = 0;
    output.yawImpulse = director.side * kickFor(handling, speed, 'transfer');
  } else if (input.drifting && input.entryKind === 'flick' && director.lastKind === 'downshift') {
    // The E that completed a shift flick tops up the entry kick.
    output.yawImpulse = director.side * kickFor(handling, speed, 'flick') * 0.15;
  }
  director.wasDrifting = input.drifting;
  director.lastDirection = input.driftDirection;
  director.lastKind = input.entryKind;
  if (!input.drifting && (director.phase === 'entry' || director.phase === 'drift')) setPhase(director, 'recovery');
  // R419: round to the back and, when the driver lets go, on round to the front.
  if (director.phase === 'spin') director.turned += director.side * wrap(beta - director.lastBeta);
  else if (input.spin && (director.phase === 'entry' || director.phase === 'drift')) {
    director.turned = director.side * beta;
    setPhase(director, 'spin');
  }
  director.lastBeta = beta;

  const side = director.side || Math.sign(beta) || 1;
  const into = side * input.steering;
  const carried = input.holdsBend === true && side * input.curvatureAhead > COMMON.holdBend;
  const angle = targetAngle(handling, carried && into > -COMMON.neutralBand ? Math.max(into, COMMON.holdSteer) : into, side * input.curvatureAhead, speed);

  // 2. Exit and recapture.
  director.neutralTime = Math.abs(input.wheel ?? input.steering) < COMMON.neutralBand && !carried ? director.neutralTime + dt : 0;
  director.offThrottleTime = input.throttle < 0.1 ? director.offThrottleTime + dt : 0;
  director.brakeTime = input.brake > COMMON.brakeInSlide && !input.backing ? director.brakeTime + dt : 0;
  // Exits only once settled: right after an entry or transfer the smoothed wheel still points the old way.
  if (director.phase === 'entry' && absBeta >= COMMON.spinLimitAngle) setPhase(director, 'recovery');
  if (director.phase === 'drift') {
    const counter = into <= COMMON.counterSteer;
    if (counter || director.neutralTime > handling.neutralTime || director.offThrottleTime > COMMON.offThrottleTime
      || director.brakeTime > COMMON.brakeTime || speed < COMMON.minDriftSpeed || absBeta >= COMMON.spinLimitAngle) {
      director.counter = counter;
      setPhase(director, 'recovery');
    }
  } else if (director.phase === 'recovery' && input.drifting && into >= COMMON.recaptureSteer && absBeta >= COMMON.recaptureAngle && speed >= COMMON.minDriftSpeed) {
    setPhase(director, 'drift');
  }
  if (director.phase === 'entry') {
    if (director.phaseTime >= COMMON.entryTime || absBeta >= angle * 0.95) setPhase(director, 'drift');
  }

  if (director.phase === 'spin' && !input.spinHeld) {
    const front = 2 * Math.PI + (input.drifting && into > -COMMON.neutralBand ? 0.8 * angle : 0);
    // A touch or a lost drift before the half turn swings back the short way.
    if (!input.spin && director.turned < Math.PI / 2 || director.turned > front - 0.3) {
      output.spun = director.turned > Math.PI;
      setPhase(director, input.drifting ? 'drift' : 'recovery');
    }
  }

  // 3. Drift law: PD on the drift angle plus the carve law for the direction of travel.
  const sliding = director.phase !== 'grip';
  let targetBeta = 0;
  let gains = handling.drift;
  if (director.phase === 'entry' || director.phase === 'drift') {
    targetBeta = side * angle;
    gains = director.phase === 'entry' ? handling.entry : handling.drift;
  } else if (director.phase === 'recovery') {
    gains = { omega: director.counter ? handling.recoveryCounterOmega : handling.recoveryNeutralOmega, zeta: COMMON.recoveryZeta };
  }
  director.targetBeta = targetBeta;
  let kp = gains.omega * gains.omega;
  const kd = 2 * gains.zeta * gains.omega;
  if (absBeta > COMMON.spinGuardAngle) kp *= COMMON.spinGuardGain;

  const againstCurve = side * Math.sign(input.curvatureAhead) < 0;
  const share = againstCurve ? COMMON.againstCurveShare : 1;
  const edgeStart = COMMON.edgeStart + (input.edgeExtra ?? 0);
  const edge = Math.abs(input.lateral) > edgeStart ? -Math.sign(input.lateral) * COMMON.edgeGain * (Math.abs(input.lateral) - edgeStart) : 0;
  // Line control while sliding: more wheel than the pivot tightens the line, less opens it; neutral holds it.
  const lineSteer = director.phase === 'recovery' || into < COMMON.neutralBand ? 0 : into - COMMON.carvePivot;
  // R410: a key held down all the way brings the car to the inside of the bend and leaves it there, instead of into the rail.
  const room = lineSteer > 0 ? 1 - smoothstep(edgeStart - COMMON.insideRoom, edgeStart - 0.4, side * input.lateral) : 1;
  const courseGoal = side * COMMON.carveSteerAngle * lineSteer * room + edge;
  const driftLimit = slideAt(handling, speed) / Math.max(speed, 1);
  const wide = -side * input.lateral - edgeStart;
  const caught = driftLimit * (1 + COMMON.edgeCatch * clamp(wide / COMMON.edgeCatchWidth, 0, 1));
  const carveDemand = share * speed * input.curvatureAhead + handling.carveGain * (courseGoal - input.courseOffset);
  const driftCourse = clamp(carveDemand, -caught, caught);
  let driftYaw = kp * (targetBeta - beta) + kd * (driftCourse - yawRate);
  if (director.phase === 'spin') {
    // Held, the car stays most of the way round, its tail leading into the bend; let go, it goes on round to the front.
    const goal = input.spinHeld ? COMMON.spinBack : 2 * Math.PI + (into > -COMMON.neutralBand ? 0.8 * angle : 0);
    const pace = COMMON.spinRate[0] + (COMMON.spinRate[1] - COMMON.spinRate[0]) * smoothstep(38, 80, speed);
    driftYaw = COMMON.spinGain * (driftCourse + side * clamp(COMMON.spinEase * (goal - director.turned), -pace, pace) - yawRate);
    director.targetBeta = side * goal;
  }

  // 4. Grip law: yaw rate follows the wheel within the grip budget; the course aligns with the body.
  const gripAccel = gripAt(handling, speed) * (input.gripScale ?? 1);
  const gripCap = Math.min(speed * Math.tan(COMMON.maxSteerAngle) / handling.wheelbase, COMMON.understeerAssist * gripAccel / Math.max(speed, 1));
  // Arcade alignment (courseOffset > 0: the road points left of the path). A released wheel steers back
  // parallel to the road; steering back toward the road's direction gets that alignment on top of the wheel
  // (extra authority for corrections), while steering away from it keeps the plain grip budget.
  const correction = -COMMON.straightenRate * input.courseOffset;
  const released = 1 - smoothstep(0.04, COMMON.straightenSteerBand, Math.abs(input.steering));
  const correcting = input.steering * correction > 0 ? smoothstep(0.04, COMMON.straightenSteerBand, Math.abs(input.steering)) : 0;
  const assist = Math.max(released, correcting) * correction;
  const assistCap = gripCap + correcting * Math.abs(correction);
  const gripRate = clamp(input.steering * gripCap + assist, -assistCap, assistCap);
  const gripYaw = clamp(COMMON.gripYawGain * (gripRate - yawRate), -COMMON.gripMaxYawAccel, COMMON.gripMaxYawAccel);
  const gripLimit = 1.4 * gripAccel / Math.max(speed, 1);
  // Arcade path lead: the course starts turning with the wheel while the body is still catching up.
  const gripCourse = clamp(yawRate + COMMON.gripAlign * beta + COMMON.gripCourseLead * (gripRate - yawRate), -gripLimit, gripLimit);

  // 5. Blend: λ rises on entry, follows the remaining angle in recovery.
  if (director.phase === 'entry') director.lambda = Math.min(1, director.lambda + COMMON.lambdaRise * dt);
  else if (director.phase === 'drift' || director.phase === 'spin') director.lambda = Math.min(1, director.lambda + COMMON.lambdaRise * dt);
  else if (director.phase === 'recovery') {
    const swing = Math.hypot(beta, (yawRate - driftCourse) / gains.omega);
    director.lambda = Math.min(director.lambda, smoothstep(COMMON.recoveryLow, COMMON.recoveryHigh, swing));
    if (director.lambda <= 1e-3 && director.phaseTime > 0.1) { setPhase(director, 'grip'); director.lambda = 0; director.side = 0; }
  } else director.lambda = Math.max(0, director.lambda - COMMON.lambdaRise * dt);
  const lambda = sliding ? director.lambda : 0;

  // Coming out of the spin the slide's own laws take the rest of the turn off.
  const spinning = director.phase === 'spin' || Math.abs(yawRate) > COMMON.maxYawRate;
  const yawAccelLimit = spinning ? COMMON.spinYawAccel : COMMON.maxYawAccel + (1 - lambda) * (COMMON.gripMaxYawAccel - COMMON.maxYawAccel);
  output.yawAccel = clamp(lambda * driftYaw + (1 - lambda) * gripYaw, -yawAccelLimit, yawAccelLimit);
  output.courseRate = lambda * driftCourse + (1 - lambda) * gripCourse;
  output.scrub = lambda * Math.min(COMMON.scrubMax, COMMON.scrubGain * Math.max(0, Math.abs(carveDemand) - driftLimit) * speed);
  return output;
}
