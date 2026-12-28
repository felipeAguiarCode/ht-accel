// R417, R418, R419, R421: jumps, rolls in the air and the reverse drift, in fixed steps with the game's own physics.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, BACK_SPIN, getRpm, type GameEvent, type GameInput, type GameState } from '../src/game.ts';
import { CIRCUITS, selectCircuit, tunnelAt } from '../src/circuits.ts';
import { FLIP, JUMP, createAir, flipsIn, rollAt, rollClearance, stepAir } from '../src/physics/air.ts';
import { initPhysics } from '../src/physics/rapier.ts';
import { createRapierModel } from '../src/physics/vehicle.ts';
import { ROSSO_TRACK, TOTAL_LENGTH, createTrack, type Track } from '../src/track.ts';
import { JUMP_SHAPES, jumpHeight, withJumps } from '../src/trackPieces.ts';
import { createTraffic } from '../src/traffic.ts';

const R = await initPhysics();
const STEP = 1 / 120, DEG = 180 / Math.PI, TURN = Math.PI * 2;
const flat = () => 0;
const bend = (radius: number) => createTrack({ heading: d => -Math.max(0, d) / radius, elevation: flat, start: -200, end: 5200 });
const ramp = (kind: 'relief' | 'bridge') => createTrack({ heading: flat, elevation: withJumps(flat, [{ at: 400, kind }]), start: -200, end: 3200 });

interface Point { t: number; angle: number; speed: number; lateral: number; height: number; roll: number; distance: number }
function drive(track: Track, kmh: number, seconds: number, control: (t: number, state: GameState) => Partial<GameInput>, { at = 50, rules = 'free' as GameState['rules'] } = {}) {
  const state = createGame('deora-ii', 'auto', 5);
  state.speed = kmh; state.distance = at; state.gear = state.car.gears; state.rules = rules;
  while (state.gear > 1 && getRpm(state) < state.car.redline * .62) state.gear--;
  state.rpm = getRpm(state);
  const traffic = createTraffic(1, 0), model = createRapierModel(R, track);
  model.reset(state, traffic);
  const points: Point[] = [], events: (GameEvent & { t: number })[] = [];
  for (let t = 0; t < seconds; t += STEP) {
    const input: GameInput = { throttle: 1, brake: 0, steer: 0, handbrake: false, ...control(t, state) };
    for (const event of model.step(state, traffic, input, STEP)) events.push({ ...event, t });
    points.push({ t, angle: state.slip * DEG, speed: state.speed, lateral: state.lateral, height: state.airHeight, roll: state.airRoll, distance: state.distance });
  }
  model.dispose();
  return { state, points, events, count: (type: string) => events.filter(event => event.type === type).length };
}
const hold = (_t: number, state: GameState): Partial<GameInput> => ({ steer: -.12 * state.lateral });

test('R421: no roll in a short flight, one as soon as there is room, up to three in a long one, always whole', () => {
  assert.equal(flipsIn(.5), 0);
  assert.equal(flipsIn(FLIP.start + FLIP.level + FLIP.least + .01), 1);
  assert.equal(flipsIn(1.7), 2);
  assert.equal(flipsIn(2.4), 3);
  assert.equal(flipsIn(JUMP.longest), FLIP.most);
  for (const flight of [.8, 1.2, 1.8, 2.4]) {
    const flips = flipsIn(flight);
    assert.equal(rollAt(0, flight, flips), 0);
    assert.ok(Math.abs(rollAt(flight - FLIP.level, flight, flips) - flips * TURN) < 1e-9, 'level before the wheels touch');
    let last = 0;
    for (let t = 0; t <= flight; t += .01) { const roll = rollAt(t, flight, flips); assert.ok(roll >= last - 1e-9); last = roll; }
  }
});

for (const [kind, kmh, flips] of [['relief', 220, 1], ['bridge', 220, 2], ['bridge', 330, 3]] as const) {
  test(`R418, R421: a ${kind} at ${kmh} km/h throws the car up, ${flips} roll${flips > 1 ? 's' : ''} on its own, and it lands level`, () => {
    const { points, events, state, count } = drive(ramp(kind), kmh, 7, hold, { at: 200 });
    assert.equal(count('jump'), 1);
    assert.equal(count('land'), 1);
    assert.equal(count('collision'), 0);
    const jump = events.find(event => event.type === 'jump')!.t, land = events.find(event => event.type === 'land')!.t, air = points.filter(p => p.t > jump && p.t < land);
    assert.ok(land - jump > (kind === 'relief' ? .85 : 1.4) && land - jump < 3, `${(land - jump).toFixed(2)} s`);
    assert.ok(Math.max(...air.map(p => p.height)) > (kind === 'relief' ? 1.2 : 3.4));
    const turned = Math.max(...air.map(p => Math.abs(p.roll)));
    assert.ok(Math.abs(turned - flips * TURN) < 1e-6, `${(turned / TURN).toFixed(2)} rolls`);
    assert.ok(air.filter(p => p.t > land - .08).every(p => Math.abs(Math.sin(p.roll)) < 1e-6), 'level when it touches');
    assert.ok(air.every(p => p.height + rollClearance(p.roll) > -1e-6), 'no corner of the body goes through the road');
    assert.equal(state.airHeight, 0);
    assert.equal(state.airRoll, 0);
  });
}

test('R418: a slow car rolls over a jump on its wheels, and one held down does not take off', () => {
  assert.equal(drive(ramp('relief'), 90, 8, (_t, state) => ({ ...hold(0, state), throttle: state.speed < 90 ? .4 : 0 }), { at: 280 }).count('jump'), 0);
  const height = withJumps(flat, [{ at: 400, kind: 'bridge' }]), grade = (d: number) => (height(d + .05) - height(d - .05)) / .1, air = createAir();
  for (let d = 200; d < 700; d += 70 * STEP) stepAir(air, STEP, 70, d, { grade, held: true });
  assert.equal(air.jumps, 0);
});

test('R418: the flight is the same at any frame rate', () => {
  const height = withJumps(flat, [{ at: 400, kind: 'bridge' }]), grade = (d: number) => (height(d + .05) - height(d - .05)) / .1;
  const fly = (dt: number) => { const air = createAir(); let up = 0, t = 0; for (let d = 200; d < 900; d += 70 * dt, t += dt) { const what = stepAir(air, dt, 70, d, { grade }); if (what === 'jump') up = t; if (what === 'land') return t - up; } return 0; };
  assert.ok(fly(1 / 120) > 1.2);
  assert.ok(Math.abs(fly(1 / 120) - fly(1 / 480)) < .03);
});

test('R418: a jump begins and ends on the slope of the road, and its lip is its highest point', () => {
  for (const kind of ['relief', 'bridge'] as const) {
    const { height, up, down } = JUMP_SHAPES[kind];
    assert.equal(jumpHeight(kind, -up - 7), 0);
    assert.equal(jumpHeight(kind, down + 7), 0);
    let top = 0;
    for (let d = -up - 7; d < down + 7; d += .5) top = Math.max(top, jumpHeight(kind, d));
    assert.ok(top > height * .85 && top <= height);
    assert.ok(jumpHeight(kind, 0) > top * .95);
  }
});

test('R418: every circuit has its jumps, on straight road, out of the tunnels, clear of each other and of the stage lines', () => {
  const previous = CIRCUITS[0].id;
  for (const circuit of CIRCUITS) {
    selectCircuit(circuit.id);
    const jumps = circuit.jumps ?? [], length = circuit.lapLength ?? TOTAL_LENGTH;
    assert.ok(jumps.length >= 2, `${circuit.id}: ${jumps.length} jumps`);
    // R427, R428: some of the bridges are broken now, and the crater has a loop in place of its own.
    if (!['anel-ambar', 'volta-da-caldera'].includes(circuit.id)) assert.ok(jumps.some(jump => jump.kind !== 'relief'), `${circuit.id} has a bridge`);
    assert.ok(jumps.some(jump => jump.kind === 'relief'), `${circuit.id} has a relief`);
    const sorted = [...jumps].sort((a, b) => a.at - b.at);
    sorted.forEach(({ at, kind }, i) => {
      const { up, down } = JUMP_SHAPES[kind];
      assert.ok(at - up > 0 && at + down < length, `${circuit.id} ${at}`);
      if (i) assert.ok(at - up > sorted[i - 1].at + JUMP_SHAPES[sorted[i - 1].kind].down, `${circuit.id} ${at} overlaps`);
      for (let d = at; d < at + 40; d += 5) {
        assert.equal(tunnelAt(d, circuit), 0, `${circuit.id} ${at} in a tunnel`);
        assert.ok(Math.abs(ROSSO_TRACK.curvature(d)) < 1 / 190, `${circuit.id} ${at}: the road bends at ${d}`);
      }
    });
  }
  selectCircuit(previous);
});

const enter = (t: number): Partial<GameInput> => ({ steer: t < .5 ? 1 : .6, brake: t < .12 ? 1 : 0 });
const tapped = (t: number, times: number[]) => times.some(from => t >= from && t < from + .1);
const taps = (...times: number[]) => (t: number): Partial<GameInput> => ({ ...enter(t), brake: t < .12 || tapped(t, times) ? 1 : 0 });

test('R419: back tapped twice in a slide with the throttle down turns the car round and it keeps gaining speed', () => {
  const { points, count, state } = drive(bend(245), 250, 4.6, taps(1.2, 1.6));
  assert.equal(count('back-spin'), 1);
  assert.equal(count('back-spin-out'), 1);
  assert.equal(count('collision'), 0);
  assert.ok(points.some(p => Math.abs(p.angle) > 150), 'all the way backwards');
  const from = points.find(p => p.t >= 1.6)!.speed, around = points.filter(p => p.t > 1.7 && p.t < 3);
  assert.ok(Math.min(...around.map(p => p.speed)) > from - 2, 'no speed lost');
  assert.ok(around.at(-1)!.speed > from + 5, 'still accelerating');
  assert.ok(points.filter(p => p.t > 3.4).every(p => p.angle > 25 && p.angle < 50), 'back in the slide');
  assert.equal(state.backSpin, false);
});

test('R419: more taps, or the pedal held, keep the car backwards for longer, but never for ever', () => {
  const backwards = (control: (t: number) => Partial<GameInput>) => drive(bend(245), 250, 6, control).points.filter(p => Math.abs(p.angle) > 120).length * STEP;
  const two = backwards(taps(1.2, 1.6)), many = backwards(taps(1.2, 1.5, 1.8, 2.1, 2.4, 2.7)), held = backwards(t => ({ ...enter(t), brake: t < .12 || t > 1.2 ? 1 : 0 }));
  assert.ok(many > two + .6, `${two.toFixed(2)} s, then ${many.toFixed(2)} s`);
  assert.ok(held < 3.5, `${held.toFixed(2)} s with the pedal down all along`);
});

test('R419: it depends on the speed, on the throttle and on a slide; the brakes are the brakes otherwise', () => {
  assert.equal(drive(bend(120), BACK_SPIN.minSpeed - 15, 2.4, taps(1, 1.3, 1.6)).count('back-spin'), 0, 'too slow');
  assert.equal(drive(bend(245), 250, 2.4, t => ({ ...taps(1, 1.3)(t), throttle: t < .9 ? 1 : 0 })).count('back-spin'), 0, 'off the throttle');
  assert.equal(drive(bend(245), 250, 1.4, taps(1.2)).count('back-spin'), 0, 'one tap is not enough');
  const braking = drive(createTrack({ heading: flat, elevation: flat, start: -200, end: 3200 }), 250, 1.5, t => ({ brake: tapped(t, [.2, .5]) ? 1 : 0, throttle: 0 }));
  assert.equal(braking.count('back-spin'), 0);
  assert.ok(braking.points.at(-1)!.speed < 242, 'on grip a tap brakes');
  assert.equal(drive(bend(245), 250, 3, taps(1.2, 1.6), { rules: 'ai' }).count('back-spin'), 0, 'the rivals do not do it');
});
