/**
 * Handling lab (R410): the same script drives a car through a drift and a grip bend in fixed steps, with the game's own
 * rules and physics, and prints the numbers measured frame by frame on the reference (docs/verification.md, R410):
 * how fast the slide opens, its peak and held angle, the speed it costs and wins back, and how fast it closes.
 *
 *   node --import tsx development/perf/handling.ts [--car=deora-ii,f40] [--circuit=forja-solar] [--at=3600] [--kmh=250] [--wheel=line|full|tap] [--trace]
 *
 * --wheel: `line` places the car as a pad would; `full` holds the key down for the whole slide; `tap` presses and lets go
 * (0.25 s and 0.1 s), as a keyboard player trims the line.
 */
import { CARS, createGame, getRpm, type GameInput, type GameState } from '../../src/game';
import { createTraffic } from '../../src/traffic';
import { COURSES } from '../../src/courses';
import { initPhysics } from '../../src/physics/rapier';
import { createRapierModel } from '../../src/physics/vehicle';
import { selectCircuit } from '../../src/circuits';
import { rampDigital } from '../../src/input';
import * as T from '../../src/track';

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? 'true']));
const DEG = 180 / Math.PI, STEP = 1 / 120;
const R = await initPhysics();
selectCircuit((args.circuit ?? 'forja-solar') as never);
const at = Number(args.at ?? 3600), kmh = Number(args.kmh ?? 250);
const bend = T.ROSSO_TRACK.curvature(at + 60), side = Math.sign(bend) || 1;

interface Sample { t: number; angle: number; speed: number; lateral: number; phase: string }
function drive(car: string, seconds: number, control: (t: number, state: GameState) => Partial<GameInput>): { samples: Sample[]; hits: number } {
  const state = createGame(car, 'auto', 11, 0, undefined, false);
  const traffic = createTraffic(5, { ...COURSES[0].traffic, count: 0 });
  const model = createRapierModel(R, T.ROSSO_TRACK);
  state.status = 'running'; state.distance = at; state.speed = kmh; state.lateral = 0;
  state.gear = state.car.gears;
  while (state.gear > 1 && getRpm(state) < state.car.redline * .62) state.gear--;
  state.rpm = getRpm(state);
  model.reset(state, traffic);
  const samples: Sample[] = [];
  let hits = 0;
  for (let t = 0; t < seconds; t += STEP) {
    const input = { throttle: 1, brake: 0, steer: 0, handbrake: false, shiftUp: false, shiftDown: false, ...control(t, state) } as GameInput;
    for (const event of model.step(state, traffic, input, STEP)) if (event.type === 'collision') hits++;
    samples.push({ t, angle: state.slip * side * DEG, speed: state.speed, lateral: state.lateral * side, phase: String((state as { driftPhase?: string }).driftPhase) });
  }
  model.dispose();
  return { samples, hits };
}
const first = (list: Sample[], test: (s: Sample) => boolean) => list.find(test)?.t;
const show = (value: number | undefined, digits = 2) => value === undefined ? '—' : value.toFixed(digits);

console.log(`${args.circuit ?? 'forja-solar'} ${at} m, ${kmh} km/h, bend radius ${Math.round(1 / Math.abs(bend))} m to the ${side > 0 ? 'right' : 'left'}`);
for (const car of String(args.car ?? 'deora-ii').split(',')) {
  if (!CARS.some(entry => entry.id === car)) { console.log('no car', car); continue; }
  const hold = Number(args.hold ?? 2.6);
  // Tap the brake with the throttle down and the wheel in, hold the wheel in, then let it go straight.
  let lane = 0, digital = 0;
  const wheel = args.wheel ?? 'line';
  const { samples, hits } = drive(car, hold + 1.4, (t, state) => {
    lane = state.lateral * side;
    if (wheel !== 'line') {
      const pressed = t < hold && (wheel === 'full' || t < .6 || t % .35 < .25);
      digital = rampDigital(digital, pressed ? side : 0, STEP);
      return { steer: digital, brake: t < .12 ? 1 : 0 };
    }
    if (t < hold) return { steer: side * Math.min(1, Math.max(.35, t < .5 ? 1 : .72 - .05 * lane)), brake: t < .12 ? 1 : 0 };
    return { steer: 0 };
  });
  const held = samples.filter(s => s.t > 1.2 && s.t < hold), peak = samples.filter(s => s.t < 1.2).reduce((a, b) => b.angle > a.angle ? b : a);
  const low = samples.filter(s => s.t < 1).reduce((a, b) => b.speed < a.speed ? b : a), end = held.at(-1)!;
  const out = samples.filter(s => s.t >= hold), start = out[0].angle;
  console.log(`${car}: 15° ${show(first(samples, s => s.angle >= 15))} s, 25° ${show(first(samples, s => s.angle >= 25))}, 35° ${show(first(samples, s => s.angle >= 35))}; peak ${peak.angle.toFixed(0)}° at ${peak.t.toFixed(2)} s; held ${(held.reduce((n, s) => n + s.angle, 0) / held.length).toFixed(0)}° (${Math.min(...held.map(s => s.angle)).toFixed(0)}–${Math.max(...held.map(s => s.angle)).toFixed(0)})`);
  console.log(`  speed ${kmh} → ${low.speed.toFixed(0)} (${((low.speed / kmh - 1) * 100).toFixed(1)}%) at ${low.t.toFixed(2)} s, then ${((end.speed - low.speed) / (end.t - low.t)).toFixed(1)} km/h per s → ${end.speed.toFixed(0)}; lateral ${Math.min(...held.map(s => s.lateral)).toFixed(1)}…${Math.max(...held.map(s => s.lateral)).toFixed(1)} m, hits ${hits}`);
  console.log(`  exit from ${start.toFixed(0)}°: half ${show((first(out, s => s.angle <= start / 2) ?? NaN) - hold)} s, 3° ${show((first(out, s => s.angle <= 3) ?? NaN) - hold)} s, swings back to ${Math.min(...out.map(s => s.angle)).toFixed(1)}°`);
  const line = drive(car, 2.4, (_t, state) => ({ steer: Math.max(-1, Math.min(1, side * .25 - .12 * state.lateral + side * 60 * Math.abs(T.ROSSO_TRACK.curvature(state.distance + 30)))) }));
  const last = line.samples.at(-1)!;
  console.log(`  grip bend: ${kmh} → ${last.speed.toFixed(0)} km/h, lateral ${last.lateral.toFixed(1)} m, body angle ${Math.max(...line.samples.map(s => Math.abs(s.angle))).toFixed(1)}° at most, hits ${line.hits}`);
  if (args.trace) console.log(samples.filter((_, i) => i % 12 === 0).map(s => `${s.t.toFixed(1)}s ${s.angle.toFixed(0)}° ${s.speed.toFixed(0)} ${s.lateral.toFixed(1)} ${s.phase}`).join(' | '));
}
