/**
 * One run with rivals (R204–R209, R212): both cars side by side at the start line, then from the
 * green the rival's driving, the rubber band, the shared physics world and the rules, stepped together at the
 * fixed rate. DOM-free: main.ts feeds it the player's input and draws what it returns; the tests and the debug
 * hooks drive it the same way.
 */
import { TOTAL_DISTANCE, getRpm, type GameEvent, type GameInput, type GameState } from '../game';
import type { Track } from '../track';
import type { TrafficState } from '../traffic';
import type { CarContact, DuelModel, DuelStep, RivalRecovery } from '../physics/vehicle';
import type { HandlingConfig } from '../physics/handling';
import { widthScale } from '../twoWheel';
import { aiStep, createDriver, forceMistake, resetDriver, type AiDriver, type AiMode } from '../ai/driver';
import type { MistakeKind } from '../ai/mistakes';
import { rivalPowerUse } from '../ai/skill';
import { createPhase, enterPhase, stepPhase, type PhaseEvent, type PhaseState } from './phase';
import { createBattle, stepBattle, type BattleEvent, type BattleRule, type BattleState } from './rules';
import { createRubberBand, limitBoostAfterImpact, resetRubberBand, stepRubberBand, type BoostCompetitor, type BoostPolicy, type RubberBand } from './rubberBand';
import type { HandicapTuning } from './handicap';
import type { RivalProfile } from './rivals';
import { createPackRace, PACK_INTRO_SECONDS, packRollingGap, stepPackRace, type PackRace } from './packRace';

export const ROLLING_START = { speed: 180, countdown: 3, rivalLead: 8, approach: 3.3, pass: 2 };
const RIVAL_RUN_IN = 15;
const RIVAL_RESPONSE_CAP = 0.095;
const RAIL_SCRAPE = { touch: 0.006, perSecond: 0.014, decay: 0.005, cap: 0.035, rearm: 0.18, minSpeed: 4 };
const RIVAL_UNSTICK = { gap: 240, playerClearance: 120 };
const NO_BOOST_BRAKE_TIME = 0.75;

const smooth = (t: number) => t * t * (3 - 2 * t);
const smoothRate = (t: number) => 6 * t * (1 - t);

/** Both cars cruise throughout the shot. Only the rival gains speed to draw level and then pass. */
function rollingPose(left: number, introSeconds: number) {
  if (left <= ROLLING_START.countdown) return { gap: ROLLING_START.rivalLead, closing: 0, entryOffset: 0 };
  const arrival = Math.min(1, Math.max(0, (introSeconds + ROLLING_START.countdown - left) / ROLLING_START.approach));
  const pass = Math.min(1, Math.max(0, 1 - (left - ROLLING_START.countdown) / ROLLING_START.pass));
  const entryOffset = 1 - smooth(arrival);
  return {
    gap: -RIVAL_RUN_IN * entryOffset + ROLLING_START.rivalLead * smooth(pass),
    closing: (RIVAL_RUN_IN * smoothRate(arrival) / ROLLING_START.approach
      + ROLLING_START.rivalLead * smoothRate(pass) / ROLLING_START.pass) * 3.6,
    entryOffset,
  };
}

export interface BattleSetupOptions {
  rule: BattleRule;
  rival: RivalProfile;
  boost?: BoostPolicy;
  handicap?: HandicapTuning;
  /** Laterals of the lanes oncoming traffic drives in. */
  oncoming: readonly number[];
  seed: number;
  pack?: { others: readonly { state: GameState; profile: RivalProfile; handling: HandlingConfig }[]; lanes: readonly number[] };
}

export interface PackRival {
  state: GameState;
  profile: RivalProfile;
  input: GameInput;
  retired: boolean;
}

export interface BattleStepResult {
  player: GameEvent[];
  rival: GameEvent[];
  battle: BattleEvent[];
  phase: PhaseEvent[];
  contacts: CarContact[];
  /** The rival's pedals and wheel this step (its lamps and its engine follow them). */
  rivalInput: GameInput;
}

export interface BattleSession {
  readonly player: GameState;
  readonly rival: GameState;
  readonly pack: { rivals: readonly PackRival[]; race: PackRace | null } | null;
  readonly phase: PhaseState;
  readonly band: RubberBand;
  /** Effective policy for this duel, including the player's choice on the grid. */
  readonly boost: BoostPolicy;
  readonly driver: AiDriver;
  readonly setup: BattleSetupOptions;
  /** Additional rival engine share following a player impact. */
  readonly impactBoost: number;
  /** Additional rival engine share following a player guardrail scrape. */
  readonly railScrapeBoost: number;
  /** Additional rival engine share after the player gets up on two wheels. */
  readonly twoWheelBoost: number;
  /** Null until the green. */
  battle: BattleState | null;
  /** Move the two cars along their lanes before the Point-to-Point clock starts. */
  rollToLine(secondsLeft: number, introSeconds?: number): void;
  holdBrakeForNoBoost(input: GameInput, dt: number): void;
  /** The green: the duel starts from where the cars stand (the start line). */
  go(): void;
  /** One fixed step; on the grid nothing moves. */
  step(input: GameInput, dt: number): BattleStepResult;
  clearBoost(): void;
  setBoostPolicy(policy: BoostPolicy): void;
  /** Debug: put the rival `gap` metres ahead of the player (negative: behind) at the player's speed. */
  setGap(gap: number): void;
  /** Debug (R342): drive the rival with these inputs instead of its AI (null gives it back). */
  driveRival(input: GameInput | null): void;
  forceMistake(kind: MistakeKind): void;
}

/**
 * The two grid slots at the start line (R212), as laterals: two neighbouring lanes, the pair with the most lanes
 * that run our way (oncoming lanes only when the road has no two of ours), nearest the middle. The player takes a
 * lane of our way (the right one when both are, so the rival shows on the left of the chase view, clear of the
 * gauges), the rival the other. A one-lane road: side by side across it.
 */
export function gridLanes(lanes: readonly number[], oncoming: readonly number[]): { player: number; rival: number } {
  const sorted = [...lanes].sort((a, b) => a - b);
  if (sorted.length < 2) return { player: (sorted[0] ?? 0) + 1.4, rival: (sorted[0] ?? 0) - 1.4 };
  const ours = (lane: number) => !oncoming.some(other => Math.abs(other - lane) < 0.01);
  let best = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < sorted.length - 1; i++) {
    const count = Number(ours(sorted[i])) + Number(ours(sorted[i + 1]));
    const score = count * 100 - Math.abs(sorted[i] + sorted[i + 1]);
    if (score > bestScore) { bestScore = score; best = i; }
  }
  const [left, right] = [sorted[best], sorted[best + 1]];
  return ours(right) || !ours(left) ? { player: right, rival: left } : { player: left, rival: right };
}

/** Both cars stopped side by side at the start line (the player's distance), first gear, engines at idle. */
export function placeOnGrid(player: GameState, rival: GameState, slots: { player: number; rival: number }): void {
  for (const [car, lateral] of [[player, slots.player], [rival, slots.rival]] as const) {
    car.distance = player.distance;
    car.lateral = lateral;
    car.speed = 0;
    car.gear = 1;
    car.yawOffset = 0;
    car.slip = 0;
  }
}

export function createBattleSession(duel: DuelModel, player: GameState, rival: GameState, traffic: TrafficState, track: Track, handling: HandlingConfig, setup: BattleSetupOptions): BattleSession {
  const phase = createPhase();
  const band = createRubberBand();
  let boost = setup.boost ?? 'off';
  let duelElapsed = 0;
  let brakeHeld = 0;
  const playerPerf = { top: 1, accel: 1, grip: 1 };
  const rivalPerf = { top: 1, accel: 1, grip: 1 };
  player.perf = playerPerf;
  rival.perf = rivalPerf;
  const accelerating = (input: GameInput) => input.throttle > 0.05 && input.brake < 0.05 && !input.handbrake;
  const competitor = (car: GameState, index: number, input: GameInput): BoostCompetitor => {
    const alongTrack = Math.cos(car.slip - car.yawOffset);
    return {
      distance: car.distance, speedMps: car.speed / 3.6 * alongTrack,
      unsafe: car.offRoad || car.railContact || alongTrack <= 0.5,
      recovering: duel.debug(index).ghost > 0,
      requestingPower: accelerating(input),
    };
  };
  const driver = createDriver(setup.rival, setup.seed);
  const powerUse = rivalPowerUse(setup.rival.rating);
  rival.aiShiftPoint = powerUse.shiftPoint;
  let impactBoost = 0;
  let railScrapeBoost = 0;
  let clearOfRail = RAIL_SCRAPE.rearm;
  let twoWheelBoost = 0;
  resetDriver(driver, rival.lateral);
  let battle: BattleState | null = null;
  const startLine = player.courseStart;
  const peakClosing = Math.max(RIVAL_RUN_IN / ROLLING_START.approach, ROLLING_START.rivalLead / ROLLING_START.pass) * smoothRate(0.5) * 3.6;
  const cruise = Math.min(ROLLING_START.speed, player.car.maxSpeed, rival.car.maxSpeed - peakClosing);
  const metresPerSecond = cruise / 3.6;
  const playerLane = player.lateral, rivalLane = rival.lateral;
  const laneSide = Math.sign(playerLane - rivalLane) || 1;
  const held: GameInput = { throttle: 0, brake: 1, steer: 0, handbrake: false };
  const pack = setup.pack ? {
    rivals: [{ state: rival, profile: setup.rival, input: held, retired: false },
      ...setup.pack.others.map(({ state, profile }) => ({ state, profile, input: held, retired: false }))],
    race: null as PackRace | null,
  } : null;
  const entrants = [player, ...(pack?.rivals.map(entry => entry.state) ?? [rival])];
  const spareLane = setup.pack?.lanes.find(lane => Math.abs(lane - playerLane) > 2.4 && Math.abs(lane - rivalLane) > 2.4) ?? rivalLane;
  const packLanes = [rivalLane, spareLane, rivalLane];
  const packPace = Math.min(140, (startLine - track.start - 37) * 3.6 / (PACK_INTRO_SECONDS + ROLLING_START.countdown),
    ...entrants.map(car => car.car.maxSpeed - 72));
  const extraDrivers = setup.pack?.others.map(({ state, profile, handling: carHandling }, i) => {
    const ai = createDriver(profile, setup.seed + (i + 1) * 8191);
    const power = rivalPowerUse(profile.rating);
    state.aiShiftPoint = power.shiftPoint;
    const perf = { top: 1, accel: 1, grip: 1 };
    state.perf = perf;
    return { ai, handling: carHandling, power, perf, band: createRubberBand() };
  }) ?? [];
  const setRollingRpm = (car: GameState, speed: number) => {
    if (car.speed === speed) return;
    car.speed = speed;
    car.gear = 1;
    while (car.gear < car.car.gears && speed > car.car.shiftSpeeds[car.gear - 1]) car.gear++;
    car.rpm = getRpm(car);
  };

  /** Debug (R342): inputs that replace the AI's (title video capture). */
  let rivalOverride: GameInput | null = null;
  const session: BattleSession = {
    player, rival, pack, phase, band, driver, setup,
    get boost() { return boost; },
    get impactBoost() { return impactBoost; },
    get railScrapeBoost() { return railScrapeBoost; },
    get twoWheelBoost() { return twoWheelBoost; },
    get battle() { return battle; },
    set battle(value) { battle = value; },
    rollToLine(secondsLeft, introSeconds = 0) {
      if (setup.rule !== 'race' || phase.phase !== 'grid') return;
      if (pack) {
        player.distance = startLine - Math.max(0, secondsLeft) * packPace / 3.6;
        setRollingRpm(player, packPace);
        const elapsed = PACK_INTRO_SECONDS + ROLLING_START.countdown - secondsLeft;
        // The loop's lead-in is also its finishing straight. Film beyond the gantry before cutting to the countdown.
        if (track.lapLength && elapsed < PACK_INTRO_SECONDS) player.distance += 65 + (PACK_INTRO_SECONDS + ROLLING_START.countdown) * packPace / 3.6;
        for (const [i, entrant] of pack.rivals.entries()) {
          const pose = packRollingGap(i, elapsed);
          entrant.state.distance = player.distance + pose.gap;
          entrant.state.lateral = packLanes[i];
          setRollingRpm(entrant.state, packPace + pose.closing);
          entrant.input = { throttle: .28 + pose.closing * .006, brake: 0, steer: 0, handbrake: false };
        }
        return;
      }
      const pose = rollingPose(secondsLeft, introSeconds);
      const runUp = (introSeconds + ROLLING_START.countdown) * metresPerSecond;
      let distance = startLine - Math.max(0, secondsLeft) * metresPerSecond;
      if (secondsLeft > ROLLING_START.countdown && startLine - runUp - RIVAL_RUN_IN < track.start) {
        // Film the opening stretch when the approach is too short. On loops this also keeps the
        // finish gantry out of the reverse angle. The countdown cuts to the actual grid approach.
        distance += runUp + 100;
      }
      player.distance = distance;
      rival.distance = distance + pose.gap;
      player.lateral = playerLane - laneSide * pose.entryOffset * 0.55;
      rival.lateral = rivalLane + laneSide * pose.entryOffset * 0.35;
      player.yawOffset = laneSide * pose.entryOffset * 0.18;
      rival.yawOffset = laneSide * pose.entryOffset * 0.29;
      for (const car of [player, rival]) {
        car.slip = car.yawOffset;
        car.drifting = Math.abs(car.slip) > 0.07;
        car.steering = -car.yawOffset * 1.6;
        const speed = cruise + (car === rival ? pose.closing : 0);
        if (car.speed === speed) continue;
        car.speed = speed;
        car.gear = 1;
        while (car.gear < car.car.gears && car.speed > car.car.shiftSpeeds[car.gear - 1]) car.gear++;
        car.rpm = getRpm(car);
      }
    },
    holdBrakeForNoBoost(input, dt) {
      if (phase.phase !== 'grid' || boost !== 'battle') return;
      brakeHeld = input.brake >= 0.7 && input.throttle < 0.1 ? brakeHeld + dt : 0;
      if (brakeHeld < NO_BOOST_BRAKE_TIME) return;
      session.setBoostPolicy('off');
    },
    setBoostPolicy(policy) {
      if (boost === policy) return;
      boost = policy;
      session.clearBoost();
      if (policy !== 'off') band.elapsed = duelElapsed;
    },
    go() {
      if (phase.phase !== 'grid') return;
      if (setup.rule === 'race') {
        session.rollToLine(0);
        entrants.forEach((car, i) => duel.place(i, car));
      }
      const start = setup.rule === 'race' ? startLine : player.distance;
      battle = createBattle({ rule: setup.rule, length: TOTAL_DISTANCE - start, start });
      if (setup.rule === 'race') {
        // The rival already held this position in the countdown. Its first physics step isn't a pass.
        battle.previous = [player.distance, rival.distance];
        battle.gap = rival.distance - player.distance;
        battle.leader = 1;
        battle.remain = battle.finish - rival.distance;
      }
      if (pack) {
        pack.race = createPackRace(battle.finish, entrants.map(car => car.distance), track.lapLength);
        extraDrivers.forEach(({ ai }, i) => resetDriver(ai, entrants[i + 2].lateral));
      }
      resetDriver(driver, rival.lateral);
      enterPhase(phase, 'duel');
    },
    step(input, dt) {
      // On the grid the cars wait at the line (the start lights rev their engines in place, in main.ts).
      if (phase.phase === 'grid') return { player: [], rival: [], battle: [], phase: [], contacts: [], rivalInput: held };
      // The rival races in the duel and cruises home after the outcome.
      const mode: AiMode = phase.phase === 'duel' ? 'duel' : 'cruise';
      const duelMeters = battle ? rival.distance - battle.start : 0;
      const remain = battle ? battle.start + battle.length - rival.distance : Infinity;
      const packRace = pack?.race;
      const isFinished = (slot: number) => packRace?.finishedAt[slot] != null;
      if (pack && battle && packRace) for (const [i, entry] of pack.rivals.entries()) {
        const crossed = packRace.finishedAt[i + 1];
        if (!entry.retired && crossed !== null && (entry.state.distance >= battle.finish + 65 || packRace.elapsed - crossed >= 4)) {
          entry.retired = true;
          duel.retire?.(i + 1);
        }
      }
      const opponents = pack?.rivals.filter(entry => !entry.retired).map(entry => entry.state);
      const ai = aiStep(driver, {
        self: rival, other: player, otherWidth: widthScale(player.twoWheel), traffic: traffic.cars, track, handling, mode, cruiseKmh: 90,
        opponents: opponents?.filter(other => other !== rival),
        duelMeters, oncoming: setup.oncoming, remain,
        finalAttack: battle !== null && battle.finish - Math.max(player.distance, rival.distance) < Math.max(35, Math.max(player.speed, rival.speed) / 3.6) * 20,
      }, dt);
      const rivalDriving = rivalOverride ?? (isFinished(1) ? { throttle: .28, brake: 0, steer: ai.input.steer, handbrake: false }
        : { ...ai.input, throttle: ai.input.throttle * powerUse.throttle, recoverIfStalled: mode === 'duel' });
      const activeBattle = battle && !battle.outcome && phase.phase === 'duel' ? battle : null;
      if (activeBattle) duelElapsed += dt;
      if (boost !== 'off' && activeBattle) {
        const playerCompetitor = competitor(player, 0, input);
        const rivalCompetitor = competitor(rival, 1, rivalDriving);
        stepRubberBand(band, {
          player: playerCompetitor, rival: rivalCompetitor, finish: activeBattle.finish, lapLength: track.lapLength,
          rivalRating: setup.rival.rating, policy: boost, active: true, tuning: setup.handicap,
        }, dt);
        const applyBoost = boost === 'battle';
        impactBoost = Math.max(0, impactBoost - dt * 0.022);
        twoWheelBoost = Math.max(0, twoWheelBoost - dt * 0.004);
        const rivalInControl = rivalCompetitor.requestingPower && !rivalCompetitor.unsafe
          && !rivalCompetitor.recovering && rivalCompetitor.speedMps > 29 / 3.6;
        const release = band.elapsed > 3 ? band.finalScale : 0;
        const accumulated = Math.min(RIVAL_RESPONSE_CAP, impactBoost + railScrapeBoost + twoWheelBoost);
        const response = rivalInControl ? accumulated * band.rival.availability * release : 0;
        playerPerf.accel = applyBoost ? band.player.accel : 1;
        rivalPerf.accel = applyBoost ? band.rival.accel + response : 1;
        playerPerf.top = applyBoost ? band.player.top : 1;
        const impactTop = Math.min(Math.max(0, 1.03 - band.rival.top), response * 0.16);
        rivalPerf.top = applyBoost ? band.rival.top + impactTop : 1;
      }
      let recovery: RivalRecovery | undefined;
      if (!rivalOverride && mode === 'duel' && battle && !battle.outcome
        && player.distance - rival.distance >= RIVAL_UNSTICK.gap) {
        // Physical recovery is available independently of the catch-up boost. Keep it well behind the player,
        // within the same lap and before the finish.
        const lapEnd = track.lapLength
          ? battle.start + (Math.floor((rival.distance - battle.start) / track.lapLength) + 1) * track.lapLength
          : track.end;
        recovery = { limit: Math.min(lapEnd - 4, battle.finish - 4, player.distance - RIVAL_UNSTICK.playerClearance), oncoming: setup.oncoming };
      }
      const wasEnteringLean = player.twoWheel.phase === 'entering';
      const inputs = [input, rivalDriving];
      if (pack) {
        pack.rivals[0].input = rivalDriving;
        for (const [i, extra] of extraDrivers.entries()) {
          const entry = pack.rivals[i + 1];
          const self = entry.state;
          const finished = isFinished(i + 2);
          let driving = held;
          if (!entry.retired) {
            const next = aiStep(extra.ai, {
              self, other: player, otherWidth: widthScale(player.twoWheel), opponents: opponents?.filter(other => other !== self),
              traffic: traffic.cars, track, handling: extra.handling, mode: finished ? 'cruise' : mode, cruiseKmh: 90,
              oncoming: setup.oncoming, duelMeters: battle ? self.distance - battle.start : 0,
              remain: battle ? battle.finish - self.distance : Infinity,
            }, dt).input;
            driving = { ...next, throttle: next.throttle * extra.power.throttle, recoverIfStalled: !finished && mode === 'duel' };
            if (boost !== 'off' && activeBattle && !finished) {
              stepRubberBand(extra.band, {
                player: competitor(player, 0, input), rival: competitor(self, i + 2, driving), finish: activeBattle.finish,
                lapLength: track.lapLength, rivalRating: entry.profile.rating, policy: boost, active: true, tuning: setup.handicap,
              }, dt);
              if (boost === 'battle') {
                extra.perf.accel = extra.band.rival.accel;
                extra.perf.top = extra.band.rival.top;
                if (packRace?.order.find(slot => slot !== 0 && !isFinished(slot)) === i + 2) {
                  playerPerf.accel = extra.band.player.accel;
                  playerPerf.top = extra.band.player.top;
                }
              }
            }
          }
          entry.input = driving;
          inputs.push(driving);
        }
      }
      const step: DuelStep = duel.step(entrants, traffic, inputs, dt, isFinished(1) ? undefined : recovery);
      const [playerEvents, rivalEvents] = step.events;
      if (rivalEvents.some(event => event.type === 'respawn')) resetDriver(driver, rival.lateral);
      extraDrivers.forEach(({ ai }, i) => {
        if (step.events[i + 2].some(event => event.type === 'respawn')) resetDriver(ai, entrants[i + 2].lateral);
      });

      const battleEvents: BattleEvent[] = [];
      if (battle && phase.phase === 'duel') {
        if (boost !== 'off') {
          for (const [events, availability] of [[playerEvents, band.player], [rivalEvents, band.rival]] as const) {
            for (const event of events) {
              if (event.type === 'collision') limitBoostAfterImpact(availability, event.severity ?? 1, event.kind === 'wall' && !event.obstacle);
              else if (event.type === 'respawn') limitBoostAfterImpact(availability, 1.2, false);
            }
          }
          if (wasEnteringLean && player.twoWheel.phase === 'active') {
            twoWheelBoost = Math.min(0.036, twoWheelBoost + 0.012);
          }
          let railImpact = false;
          for (const event of playerEvents) {
            if (event.type !== 'collision' || (event.kind === 'car' && (event.blame ?? 0) < 0.65)) continue;
            const hitRail = event.kind === 'wall' && !event.obstacle;
            const gain = hitRail ? 0.025 : 0.05;
            impactBoost = Math.min(RIVAL_RESPONSE_CAP, impactBoost + gain * Math.min(1.4, event.severity ?? 1));
            railImpact ||= hitRail;
          }
          if (player.railContact && player.speed >= RAIL_SCRAPE.minSpeed) {
            // The impact already counts on the first frame of a hard hit. A continuing scrape builds from there.
            if (!railImpact) {
              const touch = clearOfRail >= RAIL_SCRAPE.rearm ? RAIL_SCRAPE.touch : 0;
              railScrapeBoost = Math.min(RAIL_SCRAPE.cap, railScrapeBoost + touch + RAIL_SCRAPE.perSecond * dt);
            }
          } else {
            railScrapeBoost = Math.max(0, railScrapeBoost - RAIL_SCRAPE.decay * dt);
          }
          // Crossing the joint between two rail segments is still one touch.
          clearOfRail = player.railContact || railImpact ? 0 : Math.min(RAIL_SCRAPE.rearm, clearOfRail + dt);
        }
        if (packRace && packRace.place === null) {
          const positions = entrants.map(car => car.distance);
          stepPackRace(packRace, positions, dt);
          const closest = Math.max(...positions.slice(1));
          const lead = packRace.order[0] === 0 ? 0 : 1;
          if (lead !== battle.leader) battleEvents.push({ type: 'lead-change', leader: lead });
          battle.leader = lead;
          battle.gap = closest - player.distance;
          battle.remain = Math.max(0, battle.finish - Math.max(...positions));
          battle.elapsed = packRace.elapsed;
          battle.previous = [player.distance, closest];
          battle.contacts += step.contacts.filter(contact => contact.a === 0 || contact.b === 0).length;
          if (!battle.finalStretch && battle.finish - player.distance <= battle.length * .15) {
            battle.finalStretch = true;
            battleEvents.push({ type: 'final-stretch' });
          }
          if (packRace.place !== null) {
            battle.outcome = { winner: packRace.place === 1 ? 0 : 1, reason: 'goal' };
            battleEvents.push({ type: 'outcome', ...battle.outcome });
          }
        } else if (!packRace) battleEvents.push(...stepBattle(battle, [player, rival], [playerEvents, rivalEvents], dt));
        if (battle.outcome) session.clearBoost();
      }
      const phaseEvents = stepPhase(phase, { outcome: !!battle?.outcome }, dt);
      return { player: playerEvents, rival: rivalEvents, battle: battleEvents, phase: phaseEvents, contacts: step.contacts, rivalInput: rivalDriving };
    },
    clearBoost() {
      const elapsed = band.elapsed;
      brakeHeld = 0;
      impactBoost = 0;
      railScrapeBoost = 0;
      clearOfRail = RAIL_SCRAPE.rearm;
      twoWheelBoost = 0;
      resetRubberBand(band, boost === 'off' ? 'off' : 'inactive');
      for (const extra of extraDrivers) {
        resetRubberBand(extra.band, boost === 'off' ? 'off' : 'inactive');
        extra.perf.accel = extra.perf.top = 1;
      }
      band.elapsed = elapsed;
      playerPerf.accel = rivalPerf.accel = 1;
      playerPerf.top = rivalPerf.top = 1;
    },
    setGap(gap) {
      session.clearBoost();
      rival.distance = player.distance + gap;
      rival.speed = player.speed;
      rival.yawOffset = 0;
      duel.place(1, rival);
    },
    driveRival(input) { rivalOverride = input; },
    forceMistake(kind) { forceMistake(driver, kind); },
  };
  session.clearBoost();
  return session;
}

