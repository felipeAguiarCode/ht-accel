/**
 * Clock check (R305, the lesson of R287): a whole AI run of each circuit given, in Node with the game's physics, timed
 * stage by stage and set against the clocks of each of its courses (the ratio clock ÷ AI time; compare it with a circuit
 * of the same kind). With --traffic, one run per course in that course's traffic.
 *
 *   node --import tsx development/tracks/clock.ts underground highway [--traffic] [--walls]
 *   node --import tsx development/tracks/clock.ts reino-gelo --pack
 *
 * --pack races four rivals from the grid to the end of the circuit, all driven by the AI as in Point-to-Point 4 (R410).
 * --walls tells where, how fast and in which phase of a slide each rail hit happened (R410).
 */
import { initPhysics } from '../../src/physics/rapier';
import { createDuelModel } from '../../src/physics/vehicle';
import { createGame, getRpm, type GameState } from '../../src/game';
import { createTraffic } from '../../src/traffic';
import { getHandling } from '../../src/physics/handling';
import { RIVALS, rivalById, rivalCar } from '../../src/battle/rivals';
import { aiStep, createDriver } from '../../src/ai/driver';
import { COURSES } from '../../src/courses';
import * as C from '../../src/circuits';
import * as T from '../../src/track';
import * as S from '../../src/stages';

const R = await initPhysics();
const STEP = 1 / 120;

/** Four rivals from the grid to the end: times, slides, jumps, bumps, rail hits and recoveries. */
function racePack(id: string): void {
  const profiles = RIVALS.slice(0, 4);
  const cars = profiles.map((profile, i) => {
    const state = createGame(profile.carId, 'auto', 11 + i, 0, undefined, false, { rules: 'ai', car: rivalCar(profile) });
    state.speed = 0; state.gear = 1; state.rpm = getRpm(state);
    state.distance = 24 - 8 * i; state.lateral = i % 2 ? 2.4 : -2.4;
    return state;
  });
  const drivers = profiles.map((profile, i) => createDriver(profile, 41 + i));
  const traffic = createTraffic(5, { ...COURSES[0].traffic, count: 0 });
  const model = createDuelModel(R, T.ROSSO_TRACK);
  model.reset(cars, traffic);
  const end = T.TOTAL_LENGTH - 40, tally = cars.map(() => ({ walls: 0, bumps: 0, jumps: 0, flips: 0, air: 0, longest: 0, landing: 0, respawns: 0, loops: 0, backs: 0, falls: 0, slide: 0, time: 0 }));
  const rough: string[] = [];
  for (let t = 0; t < 420 && tally.some(car => !car.time); t += STEP) {
    const inputs = cars.map((self, i) => ({
      ...aiStep(drivers[i], {
        self, other: cars[i ? 0 : 1], opponents: cars.filter(car => car !== self), traffic: traffic.cars, track: T.ROSSO_TRACK,
        handling: getHandling(self.car.id), mode: tally[i].time ? 'cruise' : 'duel', cruiseKmh: 200, duelMeters: self.distance,
      }, STEP).input, recoverIfStalled: true,
    }));
    const { events } = model.step(cars, traffic, inputs, STEP);
    cars.forEach((car, i) => {
      const own = tally[i];
      if (own.time) return;
      if (car.distance >= end) own.time = t;
      if (car.drifting) own.slide += STEP;
      if (car.air.airborne) { own.air += STEP; own.longest = Math.max(own.longest, car.air.time); }
      for (const event of events[i]) {
        if (event.type === 'jump') { own.jumps++; own.flips += car.air.flips; }
        else if (event.type === 'respawn') own.respawns++;
        else if (event.type === 'looped') own.loops++;
        else if (event.type === 'rolled-back') own.backs++;
        else if (event.type === 'gap-fall') own.falls++;
        else if (event.type === 'collision') {
          if (event.kind === 'wall') own.walls++; else own.bumps++;
          if (event.kind === 'wall' && (car.air.airborne || car.air.time < 1.5)) { own.landing++; rough.push(`${Math.round(car.distance % (C.CIRCUIT.lapLength ?? 1e9))} m`); }
        }
      }
    });
  }
  model.dispose();
  console.log(`${id} pack: ${tally.map((car, i) => `${profiles[i].id} ${car.time ? car.time.toFixed(1) + ' s' : 'NOT FINISHED at ' + Math.round(cars[i].distance) + ' m'}, sideways ${car.slide.toFixed(0)} s, jumps ${car.jumps} (${car.flips} flips, ${(car.air / Math.max(1, car.jumps)).toFixed(2)} s each, longest ${car.longest.toFixed(2)} s), bumps ${car.bumps}, walls ${car.walls} (${car.landing} in the air or just after), respawns ${car.respawns}, loops ${car.loops} (${car.backs} rolled back), falls ${car.falls}`).join(' | ')}${rough.length ? `\n  rail while landing at ${rough.join(', ')}` : ''}`);
}
const withTraffic = process.argv.includes('--traffic');
for (const id of process.argv.slice(2).filter(a => !a.startsWith('--'))) {
  C.selectCircuit(id);
  const circuit = C.getCircuit(id);
  if (process.argv.includes('--pack')) { racePack(id); continue; }
  for (const run of withTraffic ? C.circuitCourses(circuit) : [null]) {
  const profile = rivalById('mike-777');
  const state: GameState = createGame(profile.carId, 'auto', 11, 0, undefined, false, { rules: 'ai', car: rivalCar(profile) });
  state.speed = 0; state.gear = 1; state.rpm = getRpm(state); state.distance = 0; state.lateral = 0;
  const other: GameState = createGame(profile.carId, 'auto', 12, 0, undefined, false, { rules: 'ai', car: rivalCar(profile) });
  other.distance = -5000; other.lateral = 0;
  const traffic = createTraffic(5, run ? run.traffic : { ...COURSES[0].traffic, count: 0 });
  const model = createDuelModel(R, T.ROSSO_TRACK);
  model.reset([state], traffic);
  const driver = createDriver(profile, 41);
  const step = 1 / 120;
  let drifting = 0;
  const jumps: string[] = [];
  let takeoff = '', high = 0;
  let t = 0, walls = 0, top = 0, hits = 0;
  const splits: number[] = [];
  const lines = S.STAGES.map(s => s.end);
  while (state.distance < T.TOTAL_LENGTH && t < 900) {
    const input = aiStep(driver, { self: state, other, traffic: traffic.cars, track: T.ROSSO_TRACK, handling: getHandling(state.car.id), mode: 'duel', duelMeters: state.distance }, step).input;
    const out = model.step([state], traffic, [input], step);
    for (const e of out.events[0]) { if (e.type === 'jump') { takeoff = `${Math.round(state.distance)} m at ${Math.round(state.speed)} km/h`; high = t; } else if (e.type === 'land') jumps.push(`${takeoff}: ${(t - high).toFixed(2)} s, ${(e.severity ?? 0).toFixed(2)}`); else if (e.type === 'collision' && e.kind === 'wall') { walls++; if (process.argv.includes('--walls')) console.log(`  wall at ${Math.round(state.distance)} m, ${Math.round(e.speed ?? state.speed)} km/h, lateral ${state.lateral.toFixed(1)}, slide ${driver.drift.phase} ${(state.slip * 57.3).toFixed(0)}°, bend ${(T.ROSSO_TRACK.curvature(state.distance) * 1000).toFixed(1)}/km, ${drifting.toFixed(1)} s after the last slide`); } else if (e.type === 'collision') hits++; }
    drifting = state.drifting ? 0 : drifting + step;
    t += step; top = Math.max(top, state.speed);
    while (splits.length < lines.length && state.distance >= lines[splits.length]) splits.push(t);
  }
  model.dispose();
  const stageTimes = splits.map((s, i) => s - (i ? splits[i - 1] : 0));
  if (run) {
    const time = C.circuitTime(circuit, run.time);
    const total = time.start + time.bonus * (S.STAGES.length - 1);
    const worst = Math.min(...splits.map((x, i) => (time.start + time.bonus * i) / x));
    console.log(`${id} ${run.id.padEnd(6)} ${run.traffic.count} cars: ${t.toFixed(1)} s, avg ${(T.TOTAL_LENGTH / t * 3.6).toFixed(0)} km/h, car hits ${hits}, walls ${walls}; clock ${time.start}/${time.bonus} = ${total} s, ratio ${(total / t).toFixed(2)}, tightest ${worst.toFixed(2)}`);
    continue;
  }
  console.log(`${id}: ${t.toFixed(1)} s for ${(T.TOTAL_LENGTH / 1000).toFixed(1)} km, avg ${(T.TOTAL_LENGTH / t * 3.6).toFixed(0)} km/h, top ${top.toFixed(0)}, walls ${walls}`);
  console.log(`  jumps ${jumps.length} (take-off, time in the air, landing 0..1): ${jumps.join(' · ')}`);
  console.log(`  stages: ${stageTimes.map(x => x.toFixed(1)).join(' / ')}`);
  for (const course of C.circuitCourses(circuit)) {
    const time = C.circuitTime(circuit, course.time);
    const total = time.start + time.bonus * (S.STAGES.length - 1);
    const firstRatio = time.start / stageTimes[0];
    const worst = Math.min(...stageTimes.map((x, i) => (time.start + time.bonus * i) / splits[i]));
    console.log(`  ${course.id.padEnd(6)} ${course.traffic.count ?? 0} cars clock ${time.start}/${time.bonus} total ${total} s  ratio total ${(total / t).toFixed(2)}  first ${firstRatio.toFixed(2)}  tightest cumulative ${worst.toFixed(2)}`);
  }
}
}
