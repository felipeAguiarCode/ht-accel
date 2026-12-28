// R409, R410: the arcade handling measured frame by frame on the reference, in fixed steps with the game's own physics.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CARS, createGame, getRpm, type GameEvent, type GameInput, type GameState } from '../src/game.ts';
import { createTrack, type Track } from '../src/track.ts';
import { createTraffic } from '../src/traffic.ts';
import { initPhysics } from '../src/physics/rapier.ts';
import { createRapierModel } from '../src/physics/vehicle.ts';
import { COMMON, getHandling, gripAt, slideAt } from '../src/physics/handling.ts';
import { targetAngle } from '../src/physics/director.ts';
import { JUMP, createAir, stepAir } from '../src/physics/air.ts';
import { BROW, withBrows } from '../src/trackPieces.ts';
import { CIRCUITS, selectCircuit, tunnelAt } from '../src/circuits.ts';
import { ROSSO_TRACK, TOTAL_LENGTH } from '../src/track.ts';
import { ATTITUDE, BodySuspension } from '../src/render/bodyMotion.ts';
import { CAMERA_PRESETS, createChaseRig, type ChaseInput } from '../src/render/camera.ts';

const R = await initPhysics();
const STEP = 1 / 120, DEG = 180 / Math.PI;
const flat = () => 0;
const bend = (radius: number) => createTrack({ heading: d => -Math.max(0, d) / radius, elevation: flat, start: -200, end: 3200 });
const STRAIGHT = createTrack({ heading: flat, elevation: flat, start: -200, end: 3200 });
const CAR = 'deora-ii';

interface Point { t: number; angle: number; speed: number; lateral: number; height: number }
function drive(track: Track, kmh: number, seconds: number, control: (t: number, state: GameState) => Partial<GameInput>, at = 50) {
  const state = createGame(CAR, 'auto', 5);
  state.speed = kmh; state.distance = at; state.gear = state.car.gears;
  while (state.gear > 1 && getRpm(state) < state.car.redline * .62) state.gear--;
  state.rpm = getRpm(state);
  const traffic = createTraffic(1, 0), model = createRapierModel(R, track);
  model.reset(state, traffic);
  const points: Point[] = [], events: (GameEvent & { t: number })[] = [];
  for (let t = 0; t < seconds; t += STEP) {
    const input: GameInput = { throttle: 1, brake: 0, steer: 0, handbrake: false, ...control(t, state) };
    for (const event of model.step(state, traffic, input, STEP)) events.push({ ...event, t });
    points.push({ t, angle: state.slip * DEG, speed: state.speed, lateral: state.lateral, height: state.airHeight });
  }
  model.dispose();
  return { state, points, events, hits: events.filter(event => event.type === 'collision').length };
}
const slide = (hold: number, wheel = .72) => (t: number) => t < hold ? { steer: t < .5 ? 1 : wheel, brake: t < .12 ? 1 : 0 } : { steer: 0 };
const at = (points: Point[], test: (point: Point) => boolean) => points.find(test)?.t ?? Infinity;

test('R410: a slide opens to 35° in under half a second, overshoots a little and settles', () => {
  const { points, hits } = drive(bend(245), 250, 2.6, slide(2.6));
  assert.ok(at(points, p => p.angle >= 15) < .22);
  const wide = at(points, p => p.angle >= 35);
  assert.ok(wide > .25 && wide < .5, `35° at ${wide.toFixed(2)} s`);
  const peak = Math.max(...points.map(p => p.angle)), held = points.filter(p => p.t > 1.4).map(p => p.angle);
  assert.ok(peak > Math.max(...held) + 3 && peak < 55, `peak ${peak.toFixed(0)}°`);
  assert.ok(Math.min(...held) > 32 && Math.max(...held) < 44, `held ${Math.min(...held).toFixed(0)}–${Math.max(...held).toFixed(0)}°`);
  assert.equal(hits, 0);
});

test('R410: the slide bites 3 to 10% of the speed on the way in and then keeps pulling', () => {
  const { points } = drive(bend(245), 250, 3, slide(3));
  const low = points.filter(p => p.t < 1).reduce((a, b) => b.speed < a.speed ? b : a), end = points.at(-1)!;
  const lost = 1 - low.speed / 250;
  assert.ok(lost > .03 && lost < .1, `lost ${(lost * 100).toFixed(1)}%`);
  const pull = (end.speed - low.speed) / (end.t - low.t);
  assert.ok(pull > 8, `${pull.toFixed(1)} km/h per second sideways`);
  assert.ok(end.speed > 250, 'out faster than in');
});

test('R410: letting go straightens the car in about 0.45 s with a small swing past centre', () => {
  const { points } = drive(bend(245), 250, 3.6, slide(2));
  const out = points.filter(p => p.t >= 2), straight = at(out, p => p.angle < 3) - 2;
  assert.ok(straight > .25 && straight < .6, `straight after ${straight.toFixed(2)} s`);
  const swing = Math.min(...out.map(p => p.angle));
  assert.ok(swing < -1.5 && swing > -9, `swing ${swing.toFixed(1)}°`);
  assert.ok(out.filter(p => p.t > 3.2).every(p => Math.abs(p.angle) < 1.5), 'settled');
});

test('R410: with the key held down for the whole bend the car hugs the inside and never meets the rail', () => {
  for (const radius of [150, 180, 245]) {
    const { points, hits } = drive(bend(radius), 220, 4, slide(4, 1));
    assert.equal(hits, 0, `R ${radius}`);
    assert.ok(points.at(-1)!.lateral > 1 && Math.max(...points.map(p => p.lateral)) < 6.2, `R ${radius}: ${points.at(-1)!.lateral.toFixed(1)} m`);
  }
});

test('R410: a tight bend and high speed open the nose further; the slide corners harder than the grip', () => {
  const handling = getHandling(CAR);
  const open = targetAngle(handling, .7), tight = targetAngle(handling, .7, 1 / 40), fast = targetAngle(handling, .7, 0, 85);
  assert.ok((tight - open) * DEG > 12 && (fast - open) * DEG > 3);
  assert.equal(targetAngle(handling, .7, -1 / 40), open, 'a bend the other way opens nothing');
  assert.ok(targetAngle(handling, 1, .05, 90) < COMMON.spinLimitAngle, 'never past the spin limit');
  for (const car of CARS) for (const v of [30, 60, 90]) assert.ok(slideAt(getHandling(car.id), v) >= 1.05 * gripAt(getHandling(car.id), v), `${car.id} ${v}`);
});

test('R410: the faster it goes the harder the car holds its line; a flat-out sweep is taken on grip', () => {
  const handling = getHandling(CAR);
  assert.equal(gripAt(handling, 30), handling.gripAccel, 'town speeds drive as before');
  assert.ok(gripAt(handling, 84) > handling.gripAccel * 1.2);
  for (let v = 10; v < 100; v += 5) assert.ok(gripAt(handling, v + 5) >= gripAt(handling, v));
  const { points, hits, state } = drive(bend(290), 300, 2.4, (_t, now) => ({ steer: .97 - .1 * now.lateral }));
  assert.equal(hits, 0);
  assert.ok(state.speed > 300, `${state.speed.toFixed(0)} km/h`);
  assert.ok(points.every(p => Math.abs(p.lateral) < 5 && Math.abs(p.angle) < 3), `${Math.max(...points.map(p => Math.abs(p.lateral))).toFixed(1)} m wide`);
});

test('R410: a car over a brow flies for about half a second above the road, lands once and can still be steered', () => {
  const brow = createTrack({ heading: flat, elevation: withBrows(flat, [300]), start: -200, end: 3200 });
  const { points, events, hits } = drive(brow, 260, 2.4, (_t, state) => ({ steer: .12 * (1.5 - state.lateral) }), 230);
  assert.deepEqual(events.filter(event => event.type === 'jump' || event.type === 'land').map(event => event.type), ['jump', 'land']);
  const [jump, land] = events.filter(event => event.type === 'jump' || event.type === 'land');
  assert.ok(land.t - jump.t > .35 && land.t - jump.t < .65, `${(land.t - jump.t).toFixed(2)} s in the air`);
  const high = Math.max(...points.map(p => p.height));
  assert.ok(high > .2 && high < .7, `${high.toFixed(2)} m`);
  assert.ok((land.severity ?? 0) > .4 && hits === 0);
  assert.equal(points.at(-1)!.height, 0);
  assert.ok(points.at(-1)!.lateral > .8, 'the wheel works in the air and after it');
  const slow = drive(brow, 100, 4, () => ({ throttle: .25 }), 230);
  assert.ok(slow.events.every(event => event.type !== 'jump'), 'a slow car rolls over it');
});

test('R410: the flight is the same at any frame rate and nothing takes off on a level road or while held down', () => {
  const fly = (dt: number) => {
    const air = createAir(); let time = 0, up = 0;
    for (let d = 0; d < 200; d += 70 * dt) {
      const crest = -.0017 * Math.max(0, 1 - Math.abs(d - 60) / 30);
      if (stepAir(air, dt, 70, crest, d) === 'jump') up = time;
      time += dt;
      if (air.jumps && !air.airborne) return time - up;
    }
    return 0;
  };
  assert.ok(fly(1 / 120) > .25);
  assert.ok(Math.abs(fly(1 / 120) - fly(1 / 480)) < .02);
  for (const [crest, held] of [[0, false], [.002, false], [-.002, true]] as const) {
    const air = createAir();
    for (let i = 0; i < 240; i++) stepAir(air, STEP, 80, i < 120 ? crest : crest * .5, i, held);
    assert.equal(air.jumps, 0);
  }
});

test('R410: every circuit has a brow to jump, on a straight, out of the tunnels and clear of the lines', () => {
  const previous = CIRCUITS[0].id;
  for (const circuit of CIRCUITS) {
    selectCircuit(circuit.id);
    const length = circuit.lapLength ?? TOTAL_LENGTH, spots: number[] = [];
    for (let d = 60; d < length - 60; d += 2) {
      const crest = (ROSSO_TRACK.grade(d + JUMP.reach) - ROSSO_TRACK.grade(d - JUMP.reach)) / (2 * JUMP.reach);
      if (-crest * (240 / 3.6) ** 2 / 9.81 > .55 && Math.abs(ROSSO_TRACK.curvature(d)) < .0036) spots.push(d);
    }
    assert.ok(spots.length > 3, circuit.id);
    assert.ok(spots.every(d => tunnelAt(d, circuit) === 0 && circuit.stages.every(stage => Math.abs(stage.end - d) > BROW.reach / 2)), circuit.id);
  }
  selectCircuit(previous);
});

test('R410: on grip the body noses into the bend and rolls out of it; in a slide its real angle takes over', () => {
  const run = (turn: number, slip: number) => {
    const shell = new THREE.Group(), body = new BodySuspension(shell, getHandling(CAR), CAR);
    const car = { distance: 0, speed: 230, steering: 0, lateral: 0, slip, yawOffset: slip };
    let heading = 0;
    for (let i = 0; i < 120; i++) { car.distance += car.speed / 3.6 / 60; heading += turn / 60; body.update(1 / 60, car, heading, 0, 0, () => 0); }
    return { nose: body.attitude, roll: shell.rotation.z };
  };
  const left = run(.24, 0), right = run(-.24, 0);
  assert.ok(left.nose * DEG > 6 && left.nose <= ATTITUDE.perG * 1.4 + 1e-6, `${(left.nose * DEG).toFixed(1)}°`);
  assert.ok(Math.abs(left.nose + right.nose) < 1e-6);
  assert.ok(Math.abs(left.roll) * DEG > 2 && Math.abs(left.roll) * DEG < 7 && left.roll * right.roll < 0, `${(left.roll * DEG).toFixed(1)}° of roll`);
  assert.ok(Math.abs(run(.24, .6).nose) < .01);
});

test('R410: a landing squats the body on its springs and it settles in about 0.4 s', () => {
  const shell = new THREE.Group(), body = new BodySuspension(shell, getHandling(CAR), CAR);
  const car = { distance: 0, speed: 200, steering: 0, lateral: 0, slip: 0, yawOffset: 0 };
  const step = () => { car.distance += car.speed / 3.6 / 60; body.update(1 / 60, car, 0, 0, 0, () => 0); return shell.position.y; };
  for (let i = 0; i < 30; i++) step();
  body.land(1);
  const heights = Array.from({ length: 40 }, step);
  assert.ok(Math.min(...heights) < -.025, `squat ${Math.min(...heights).toFixed(3)} m`);
  assert.ok(heights.slice(27).every(height => Math.abs(height) < .012), 'settled');
});

function view(change: Partial<ChaseInput>, seconds = 2.5) {
  const camera = new THREE.PerspectiveCamera(70, 16 / 9, .1, 2000), rig = createChaseRig();
  rig.setPreset(CAMERA_PRESETS.findIndex(preset => preset.id === 'high'));
  const position = new THREE.Vector3();
  for (let t = 0; t < seconds; t += 1 / 60) {
    position.z += 70 / 60;
    rig.update(camera, { position, bodyYaw: 0, travelYaw: 0, roadYaw: 0, grade: 0, speedKmh: 250, slip: 0, steering: 0, drifting: false, driftTime: change.drifting ? t : 0, ...change }, 1 / 60);
  }
  camera.updateMatrixWorld(true);
  const horizon = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  return { roll: Math.asin(horizon.y) * DEG, x: position.clone().project(camera).x, height: camera.position.y - position.y };
}

test('R409: the ALTA camera follows the path through a slide and leans into it, up to about 12°', () => {
  const calm = view({}), slideLeft = view({ drifting: true, slip: -.65, bodyYaw: .65 }), slideRight = view({ drifting: true, slip: .65, bodyYaw: -.65 });
  assert.ok(Math.abs(calm.roll) < .1 && Math.abs(calm.x) < .02);
  assert.ok(slideLeft.roll * slideRight.roll < 0 && Math.abs(slideLeft.roll + slideRight.roll) < .1);
  assert.ok(Math.abs(slideLeft.roll) > 8 && Math.abs(slideLeft.roll) < 16, `${slideLeft.roll.toFixed(1)}°`);
  assert.ok(Math.abs(slideLeft.x) < .2, 'the car keeps its place in the frame');
  assert.ok(Math.abs(slideLeft.height - calm.height) < .15, 'at the same height');
  // A banked bend leans the view the same way the bend's own slide does (it used to tip it outwards).
  assert.ok(view({ bank: .3 }).roll * slideLeft.roll > 0, 'bank > 0: a left-hand bend');
  assert.ok(view({ airHeight: .4 }).height > calm.height + .1, 'the view rises with a jump, less than the car');
  assert.ok(view({ airHeight: .4 }).height < calm.height + .4);
});
