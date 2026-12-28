/**
 * R338: Burnout-style crashes. The traffic car that is hit reacts:
 * - a nudge it recovers from;
 * - a wreck that is thrown, spun and launched, tumbles, bounces and slides to rest on its wheels or its roof, inside
 *   the rails;
 * - wrecks hit other traffic, one level deep at most;
 * - the cars behind swerve or brake.
 * The player's car is kicked (spin, shove) and its body jolts, every crash shakes the view, a hard frontal hit
 * leaves the hood smoking. Same results with the traffic pool on and off.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { createGame, getRpm, type GameEvent, type GameInput } from '../src/game.ts';
import { createTrack } from '../src/track.ts';
import { createTraffic, stepTraffic, LANES, TRAFFIC_RAIL_FACE, type TrafficCar, type TrafficState } from '../src/traffic.ts';
import { WRECK, chainWrecks, kickTraffic, onWheels, stepWreck, trafficVelocity, type WreckEvent } from '../src/wreck.ts';
import { poseWreck, createJolt } from '../src/render/wreckFx.ts';
import { initPhysics } from '../src/physics/rapier.ts';
import { createRapierModel, HIT_REACTION } from '../src/physics/vehicle.ts';
import { TRAFFIC_POOL } from '../src/physics/trafficPool.ts';

const STEP = 1 / 120;
const IDLE: GameInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

function lone(lateral = 2.05, speed = 80, direction: 1 | -1 = 1): TrafficCar {
  const traffic = createTraffic(3, 1);
  const car = traffic.cars[0];
  car.distance = car.previousDistance = 200;
  car.lateral = lateral;
  car.speed = speed;
  car.direction = direction;
  car.wreck = null;
  return car;
}

/** Steps a hit car until it rests (or `seconds` pass); returns what it went through. */
function settle(car: TrafficCar, lane: number, seconds = 20) {
  const events: WreckEvent[] = [];
  let maxHeight = 0;
  let maxLateral = 0;
  for (let i = 0; i < seconds / STEP && car.wreck && car.wreck.rest < 0.5; i++) {
    stepWreck(car, STEP, lane, TRAFFIC_RAIL_FACE, events);
    if (car.wreck) {
      maxHeight = Math.max(maxHeight, car.wreck.height);
      maxLateral = Math.max(maxLateral, Math.abs(car.lateral));
    }
  }
  return { events, maxHeight, maxLateral };
}

test('R338 nudge: a light tap knocks the car aside and its driver brings it back to its lane', () => {
  const car = lone();
  const wreck = kickTraffic(car, 2, 1.6, -2, 0.5);
  assert.equal(wreck.mode, 'nudge');
  assert.ok(wreck.vl > 0 && Math.abs(wreck.yawRate) > 0, 'pushed across and turned a little');
  const { maxLateral } = settle(car, 2.05, 6);
  assert.ok(maxLateral > 2.2, `knocked aside to ${maxLateral.toFixed(2)} m`);
  assert.equal(car.wreck, null, 'the nudge is over');
  assert.equal(car.lateral, 2.05, 'back in its lane');
});

test('nudged traffic waits until the rival has cleared its way back to the lane', () => {
  const traffic = createTraffic(3, 1);
  const car = traffic.cars[0];
  const lane = LANES[2];
  Object.assign(car, { distance: 200, previousDistance: 200, lateral: lane + 1.2, lane: 2, speed: 80, direction: 1 });
  const player = createGame('458', 'auto', 1);
  const rival = createGame('458', 'auto', 2);
  Object.assign(player, { distance: 0, lateral: LANES[0] });
  Object.assign(rival, { distance: car.distance, lateral: lane, speed: 80 });
  assert.equal(kickTraffic(car, 0, 1, 0, 0).mode, 'nudge');
  for (let i = 0; i < 2 / STEP; i++) {
    rival.distance += rival.speed / 3.6 * STEP;
    stepTraffic(traffic, player, STEP, false, undefined, [player, rival]);
    assert.ok(car.lateral >= lane + 1.2, 'stays out of the occupied lane');
  }
  assert.equal(car.wreck?.mode, 'nudge');
  rival.distance += 80;
  for (let i = 0; i < 4 / STEP && car.wreck; i++) {
    const lateral = car.lateral;
    rival.distance += rival.speed / 3.6 * STEP;
    stepTraffic(traffic, player, STEP, false, undefined, [player, rival]);
    assert.ok(Math.abs(car.lateral - lateral) < 0.06, 'steers back gradually');
  }
  assert.equal(car.wreck, null);
  assert.equal(car.lateral, lane);
});

test('R338 wreck: a hard rear-end launches it; it lands, bounces, slides and rests inside the rails, on its wheels or its roof', () => {
  const car = lone();
  const wreck = kickTraffic(car, 24, 3, -2.2, 0.4);
  assert.equal(wreck.mode, 'wreck');
  assert.ok(wreck.vy > 0, 'thrown up (Δv over the launch threshold)');
  assert.ok(wreck.vs > car.speed / 3.6 + 20, 'and forward');
  const { events, maxHeight, maxLateral } = settle(car, 2.05);
  assert.ok(maxHeight > 0.3, `airborne ${maxHeight.toFixed(2)} m`);
  assert.ok(events.some(event => event.kind === 'land'), 'lands');
  assert.ok(maxLateral <= TRAFFIC_RAIL_FACE + 1e-9, 'never past the rails');
  assert.ok(car.wreck && car.wreck.rest >= 0.5, 'comes to rest');
  const w = car.wreck!;
  assert.equal(w.height, 0);
  assert.ok(Math.abs(w.vs) + Math.abs(w.vl) < 1e-9);
  const upright = onWheels(w);
  const roof = Math.abs(Math.abs(w.roll) - Math.PI) < 0.05 && Math.abs(w.pitch) < 0.05;
  assert.ok(upright || roof, `rests on its wheels or roof (roll ${w.roll.toFixed(2)}, pitch ${w.pitch.toFixed(2)})`);
  assert.ok(Math.abs(w.pitch) <= Math.PI / 2 + 1e-9, 'the pose is folded to |pitch| ≤ 90°');
});

test('R338 signs: a blow from the left rolls the roof to the right, from behind dips the nose, off-centre spins it', () => {
  const across = kickTraffic(lone(), 0, 18, 0, -0.9);
  assert.ok(across.rollRate > 0, 'pushed right: the roof goes right (roll +)');
  const back = kickTraffic(lone(), 18, 0, -2.2, 0);
  assert.ok(back.pitchRate > 0, 'pushed forward: nose down (pitch +)');
  const right = kickTraffic(lone(), 8, 0, -2, 0.9);
  const left = kickTraffic(lone(), 8, 0, -2, -0.9);
  assert.ok(right.yawRate > 0 && left.yawRate < 0, 'a forward push on its right side turns it left, on its left side right');
  // An oncoming car (facing the other way) rolls the same way in road space: its own right is our left.
  const oncoming = kickTraffic(lone(-2.05, 80, -1), 0, 18, 0, -0.9);
  assert.ok(oncoming.rollRate < 0);
});

test('R338 deterministic: the same hit gives the same flight, to the bit', () => {
  const run = () => {
    const car = lone();
    kickTraffic(car, 21, -4, -2, -0.6);
    const out = settle(car, 2.05);
    return { car: JSON.stringify(car), events: JSON.stringify(out.events) };
  };
  assert.deepEqual(run(), run());
});

test('R338 chain: a wreck sliding into a car knocks it one level deeper; the chain stops at depth 2', () => {
  const traffic = createTraffic(5, 3);
  const [a, b, c] = traffic.cars;
  for (const [car, d] of [[a, 200], [b, 203], [c, 400]] as const) { car.distance = car.previousDistance = d; car.lateral = 2.05; car.speed = 60; car.direction = 1; car.wreck = null; }
  kickTraffic(a, 25, 0, -2, 0);
  a.wreck!.height = 0; a.wreck!.vy = 0;
  const hits: { index: number; severity: number }[] = [];
  chainWrecks(traffic.cars, hits);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].index, b.index);
  assert.equal(b.wreck?.depth, 1);
  assert.ok(trafficVelocity(b) > 60 / 3.6, 'b is pushed ahead');
  // A wreck already two levels deep strikes nobody.
  c.wreck = null;
  kickTraffic(c, 25, 0, -2, 0, 2);
  c.wreck!.height = 0; c.wreck!.vy = 0;
  const d = traffic.cars[1];
  d.wreck = null; d.distance = 403; d.lateral = 2.05;
  const more: { index: number; severity: number }[] = [];
  chainWrecks([c, d], more);
  assert.equal(more.length, 0);
  assert.equal(WRECK.chain.depth, 2);
  assert.ok(d.distance - c.distance >= (c.length + d.length) / 2, 'a stopped chain still separates both footprints');
});

test('R338 the cars behind a wreck swerve to a free lane of their way, or brake when boxed in', () => {
  const setup = (boxed: boolean) => {
    const traffic: TrafficState = createTraffic(9, 4);
    const [wreck, follower, left, right] = traffic.cars;
    const place = (car: TrafficCar, distance: number, lane: number, speed: number) => {
      car.distance = car.previousDistance = distance; car.lane = lane; car.lateral = LANES[lane]; car.speed = speed; car.direction = 1; car.wreck = null;
    };
    place(wreck, 260, 2, 60);
    place(follower, 225, 2, 90);
    place(left, boxed ? 225 : 900, 1, 90);
    place(right, boxed ? 225 : 900, 3, 90);
    kickTraffic(wreck, 0, 0.5, 0, 0);
    wreck.wreck!.mode = 'wreck';
    wreck.wreck!.vs = 1;
    const state = createGame('458', 'auto', 2);
    state.distance = 0;
    state.speed = 0;
    for (let i = 0; i < 0.6 / STEP; i++) stepTraffic(traffic, state, STEP, false);
    return { follower, speed: follower.speed };
  };
  const free = setup(false);
  assert.equal(free.follower.swerving, true, 'steers around');
  assert.notEqual(free.follower.lane, 2);
  const boxed = setup(true);
  assert.notEqual(boxed.follower.swerving, true);
  assert.equal(boxed.follower.lane, 2);
  assert.ok(boxed.follower.cruise === 90 && boxed.speed < 90 - 5, `brakes: ${boxed.speed.toFixed(1)} km/h`);
});

const R = await initPhysics();
const STRAIGHT = createTrack({ heading: () => 0, elevation: () => 0, start: -200, end: 3200 });
const MODEL = createRapierModel(R, STRAIGHT);

function crash(speed: number, offset: number, seconds: number) {
  const state = createGame('458', 'manual', 5);
  state.speed = speed;
  state.gear = 6;
  state.rpm = getRpm(state);
  state.distance = 100;
  state.lateral = 2.05 + offset;
  const traffic = createTraffic(3, 1);
  const car = traffic.cars[0];
  car.distance = car.previousDistance = 116;
  car.previousDelta = 116;
  car.lateral = 2.05;
  car.speed = 80;
  car.direction = 1;
  MODEL.reset(state, traffic);
  const events: GameEvent[] = [];
  let maxHeight = 0;
  let yawMax = 0;
  const poses: string[] = [];
  for (let i = 0; i < seconds / STEP; i++) {
    events.push(...MODEL.step(state, traffic, { ...IDLE, throttle: 0.4 }));
    if (car.wreck) maxHeight = Math.max(maxHeight, car.wreck.height);
    yawMax = Math.max(yawMax, Math.abs(state.yawOffset));
    if (i % 12 === 0) poses.push(`${car.distance.toFixed(4)} ${car.lateral.toFixed(4)} ${car.wreck ? `${car.wreck.height.toFixed(4)} ${car.wreck.roll.toFixed(4)} ${car.wreck.yaw.toFixed(4)}` : '-'} ${state.lateral.toFixed(4)} ${state.speed.toFixed(3)}`);
  }
  return { state, car, events, maxHeight, yawMax, poses };
}

test('R338 in the physics: a 240 km/h rear-end throws the car hit into the air; the event says where the contact was', () => {
  const hard = crash(240, 0, 2.5);
  const hit = hard.events.find(event => event.type === 'collision' && event.kind === 'traffic');
  assert.ok(hit, 'a traffic collision');
  assert.ok(hit!.contact && hit!.contact.forward > 0.7, `contact ahead of the player: ${JSON.stringify(hit!.contact)}`);
  assert.equal(hard.car.wreck?.mode, 'wreck');
  assert.ok(hard.maxHeight > 0.4, `the car hit flies ${hard.maxHeight.toFixed(2)} m`);
  assert.ok(hard.events.some(event => event.type === 'wreck-land'), 'and lands (event for the sound and the dust)');
});

test('R338 in the physics: an offset hit spins the player a little and the control comes back fast', () => {
  const glancing = crash(220, 1.25, 1.6);
  assert.ok(glancing.events.some(event => event.type === 'collision' && event.kind === 'traffic'));
  assert.ok(glancing.yawMax > 0.02, `yaw kick ${glancing.yawMax.toFixed(3)} rad`);
  assert.ok(Math.abs(glancing.state.yawOffset) < glancing.yawMax, 'it fades');
  assert.ok(HIT_REACTION.spin.decay < 0.5 && HIT_REACTION.shove.decay < 0.5, 'spin and shove fade in well under a second');
  assert.ok(Math.abs(glancing.car.wreck?.yawRate ?? 0) > 0 || Math.abs(glancing.car.wreck?.yaw ?? 0) > 0, 'the car hit turns');
});

test('R338 traffic pool on and off: the same wreck, the same flight', () => {
  TRAFFIC_POOL.enabled = true;
  const on = crash(240, 0.4, 3);
  TRAFFIC_POOL.enabled = false;
  const off = crash(240, 0.4, 3);
  TRAFFIC_POOL.enabled = true;
  assert.deepEqual(on.poses, off.poses);
  assert.deepEqual(on.events.map(event => event.type), off.events.map(event => event.type));
});

test('R338 render: a wreck on its roof rests on the roof (origin two half-heights up), on its side on the side', () => {
  const car = lone();
  const wreck = kickTraffic(car, 0, 0, 0, 0);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3(0, 0, 0);
  const origin = new THREE.Vector3();
  const pose = (roll: number) => {
    wreck.roll = wreck.prev.roll = roll;
    wreck.pitch = wreck.prev.pitch = 0;
    wreck.height = wreck.prev.height = 0;
    poseWreck(matrix, position, 0, 0, wreck, 1, 2.2);
    return origin.setFromMatrixPosition(matrix).clone();
  };
  assert.ok(Math.abs(pose(0).y) < 1e-6, 'upright: origin on the road');
  assert.ok(Math.abs(pose(Math.PI).y - 2 * WRECK.halfHeight) < 1e-6, 'on the roof: the origin hangs at the roof line');
  const side = pose(Math.PI / 2);
  assert.ok(side.y > WRECK.halfHeight && side.y < WRECK.halfHeight + WRECK.halfWidth + 1e-6, `on its side: ${side.y.toFixed(3)}`);
});

test('R338 render: the body jolt leans away from a side hit, dips on a front hit and settles', () => {
  const jolt = createJolt();
  jolt.kick({ right: 1, forward: 0 }, 1);
  for (let i = 0; i < 6; i++) jolt.update(STEP);
  assert.ok(jolt.roll < 0, 'hit on the right: the roof leans left');
  jolt.reset();
  jolt.kick({ right: 0, forward: 1 }, 1);
  for (let i = 0; i < 6; i++) jolt.update(STEP);
  assert.ok(jolt.pitch > 0, 'hit in front: the nose dips');
  for (let i = 0; i < 240; i++) jolt.update(STEP);
  assert.ok(Math.abs(jolt.pitch) < 0.01 && Math.abs(jolt.roll) < 0.01, 'and settles in 2 s');
});

test('R338 renderer and the rest of the game: body jolt, directional sparks and wreck effects; no wake from a wreck', () => {
  const source = (path: string) => readFileSync(resolve(import.meta.dirname, '..', path), 'utf8');
  const renderer = source('src/renderer.ts');
  assert.match(renderer, /jolt\.kick\(/);
  assert.doesNotMatch(renderer, /setCrash|hoodSmoke|updateCrashCamera/);
  assert.match(renderer, /fx\.sparkBurst\(impactPoint, frame\.velocity, .*impactAway\)/);
  assert.match(renderer, /wreckFx\.handle\(event\)/);
  assert.match(renderer, /poseWreck\(/);
  assert.match(source('src/slipstream.ts'), /car\.wreck\?\.mode === 'wreck'\) continue/);
  assert.match(source('src/audio/sfx.ts'), /wreck-land/);
});
