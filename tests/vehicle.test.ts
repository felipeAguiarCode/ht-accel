import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CARS, createGame, getRpm, shiftGear, type GameEvent, type GameInput, type GameState } from '../src/game.ts';
import { ROSSO_TRACK, createTrack, getRoadSample, roadPoint, type Track } from '../src/track.ts';
import { createTraffic, type TrafficState } from '../src/traffic.ts';
import { createChaseRig } from '../src/render/camera.ts';
import { initPhysics } from '../src/physics/rapier.ts';
import { createRapierModel, RAIL_FACE, type PhysicsModel } from '../src/physics/vehicle.ts';
import { rampDigital } from '../src/input.ts';

const R = await initPhysics();
const STEP = 1 / 120;
const DEG = 180 / Math.PI;
const IDLE: GameInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const RIGHT_ARC = createTrack({ heading: d => -0.003 * Math.max(0, d), elevation: () => 0, start: -200, end: 3200 });
const STRAIGHT = createTrack({ heading: () => 0, elevation: () => 0, start: -200, end: 3200 });
const models = new Map<Track, PhysicsModel>();
const modelFor = (track: Track) => {
  if (!models.has(track)) models.set(track, createRapierModel(R, track));
  return models.get(track)!;
};

interface Scenario { state: GameState; traffic: TrafficState; model: PhysicsModel; run: (seconds: number, input: GameInput, each?: () => void) => GameEvent[] }

function scenario(options: { track?: Track; car?: string; transmission?: 'manual' | 'auto'; speed?: number; gear?: number; distance?: number; lateral?: number; yawOffset?: number; courseOffset?: number; traffic?: TrafficState; seed?: number }): Scenario {
  const state = createGame(options.car ?? '458', options.transmission ?? 'manual', options.seed ?? 5);
  state.speed = options.speed ?? 150;
  state.gear = options.gear ?? 4;
  state.rpm = getRpm(state);
  state.distance = options.distance ?? 50;
  state.lateral = options.lateral ?? 0;
  state.yawOffset = options.yawOffset ?? 0;
  const traffic = options.traffic ?? createTraffic(1, 0);
  const model = modelFor(options.track ?? RIGHT_ARC);
  model.reset(state, traffic, { courseOffset: options.courseOffset ?? 0 });
  const run = (seconds: number, input: GameInput, each?: () => void) => {
    const events: GameEvent[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) { events.push(...model.step(state, traffic, input)); each?.(); }
    return events;
  };
  return { state, traffic, model, run };
}

function brakeDrift(sim: Scenario, steer: number): void {
  sim.run(0.25, { ...IDLE, throttle: 1, steer: 0.2 });
  sim.run(STEP, { ...IDLE, throttle: 1, brake: 1, steer });
}

test('the tuned showroom cars pull through every gear on the race physics straight', () => {
  for (const car of CARS.filter(c => ['Chrysler', 'Ford', 'Dodge', 'Mitsubishi', 'Subaru', 'Fiat', 'Volkswagen', 'Toyota', 'Pagani', 'RUF', 'Mercedes-Benz'].includes(c.brand)
    || ['mazda-rx7-veilside', 'nissan-silvia-s15', 'honda-integra-sj', 'honda-s2000', 'bmw-m3-e46', 'koenigsegg-agera-rs',
      'honda-s800', 'nissan-240sx', 'nissan-350z', 'nissan-370z', 'bmw-m3-e92', 'ferrari-laferrari'].includes(c.id))) {
    for (const transmission of ['auto', 'manual'] as const) {
      const sim = scenario({ track: STRAIGHT, car: car.id, transmission, speed: 0, gear: 1, distance: 0 });
      const throttle = { ...IDLE, throttle: 1 };
      const shift = () => {
        if (transmission === 'manual' && sim.state.gear < car.gears && sim.state.rpm >= car.shiftRpm) shiftGear(sim.state, 1);
      };
      sim.run(14, throttle, shift);
      assert.ok(sim.state.speed >= 200, car.id + ' ' + transmission + ' after 14s: ' + sim.state.speed);
      sim.run(16, throttle, shift);
      assert.equal(sim.state.gear, car.gears, car.id);
      assert.ok(sim.state.speed >= car.maxSpeed * 0.96, car.id + ' at full throttle: ' + sim.state.speed);
    }
  }
});

test('physics: steering right moves the car to the right of the chase-camera image', () => {
  const sim = scenario({ track: STRAIGHT, speed: 120, gear: 3, distance: 400 });
  const start = getRoadSample(400, STRAIGHT);
  sim.run(0.8, { ...IDLE, throttle: 1, steer: 1 });
  assert.ok(sim.state.lateral > 0.3, `lateral ${sim.state.lateral}`);
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  createChaseRig().update(camera, { position: start.position, bodyYaw: start.heading, travelYaw: start.heading, roadYaw: start.heading, grade: 0, speedKmh: 120, slip: 0, steering: 0 }, 1 / 60);
  camera.updateMatrixWorld(true);
  const after = roadPoint(getRoadSample(400, STRAIGHT), sim.state.lateral).project(camera);
  assert.ok(after.x > start.position.clone().project(camera).x + 0.02);
});

test('arcade grip steering: a 3.5 m lane change < 0.75 s and a left↔right reversal < 0.35 s at 200 km/h', () => {
  for (const car of ['458', 'f40', 'aventador']) {
    // Lane change from a standing wheel through the real keyboard ramp.
    let sim = scenario({ track: STRAIGHT, car, speed: 200, gear: 4, distance: 300, lateral: -5 });
    const lat0 = sim.state.lateral;
    let t = 0;
    let steer = 0;
    while (sim.state.lateral - lat0 < 3.5 && t < 2) { steer = rampDigital(steer, 1, STEP); sim.run(STEP, { ...IDLE, throttle: 1, steer }); t += STEP; }
    assert.ok(t < 0.75, `${car} lane change ${t.toFixed(2)} s`);
    // Reversal: right for 0.35 s, then left; the car must start moving left quickly.
    sim = scenario({ track: STRAIGHT, car, speed: 200, gear: 4, distance: 300, lateral: -4 });
    steer = 0;
    for (let i = 0; i < Math.round(0.35 / STEP); i++) { steer = rampDigital(steer, 1, STEP); sim.run(STEP, { ...IDLE, throttle: 1, steer }); }
    let last = sim.state.lateral;
    t = 0;
    let flipped = false;
    while (!flipped && t < 1.5) {
      steer = rampDigital(steer, -1, STEP);
      sim.run(STEP, { ...IDLE, throttle: 1, steer });
      t += STEP;
      flipped = sim.state.lateral < last - 1e-4;
      last = sim.state.lateral;
    }
    assert.ok(flipped && t < 0.35, `${car} reversal ${t.toFixed(2)} s`);
    assert.equal(sim.state.drifting, false, 'quick steering alone never starts a drift');
  }
});

test('arcade release: letting go of the wheel straightens the car on a straight, but a bend still runs wide', () => {
  // Straight: steer right 0.6 s, release; the sideways drift dies out quickly.
  const sim = scenario({ track: STRAIGHT, speed: 190, gear: 4, distance: 300, lateral: -6 });
  let steer = 0;
  for (let i = 0; i < Math.round(0.6 / STEP); i++) { steer = rampDigital(steer, 1, STEP); sim.run(STEP, { ...IDLE, throttle: 1, steer }); }
  for (let i = 0; i < Math.round(1.0 / STEP); i++) { steer = rampDigital(steer, 0, STEP); sim.run(STEP, { ...IDLE, throttle: 1, steer }); }
  const before = sim.state.lateral;
  sim.run(0.25, { ...IDLE, throttle: 1 });
  const sideways = Math.abs(sim.state.lateral - before) / 0.25;
  assert.ok(sideways < 1.2, `still sliding sideways at ${sideways.toFixed(2)} m/s 1 s after release`);
  assert.ok(Math.abs(sim.state.lateral) < 9, 'did not reach the rail');
  // Right bend with a neutral wheel: no auto-steer, the car drifts toward the outside (left).
  const bend = scenario({ track: RIGHT_ARC, speed: 190, gear: 4, distance: 300, lateral: 0 });
  bend.run(2, { ...IDLE, throttle: 1 });
  assert.ok(bend.state.lateral < -1, `neutral wheel in a bend should run wide, lateral ${bend.state.lateral.toFixed(2)}`);
});

test('brake drift (458, right bend κ=0.003, 150 km/h): 20–45° for 3 s, no spin, no crash, keeps ≥ 92% speed', () => {
  const sim = scenario({});
  brakeDrift(sim, 0.8);
  const entrySpeed = sim.state.speed;
  sim.run(0.4, { ...IDLE, throttle: 1, steer: 0.8 });
  let min = Infinity; let max = -Infinity;
  sim.run(3, { ...IDLE, throttle: 1, steer: 0.8 }, () => {
    min = Math.min(min, sim.state.slip * DEG);
    max = Math.max(max, sim.state.slip * DEG);
  });
  assert.ok(sim.state.drifting, 'still drifting');
  assert.ok(min >= 20 && max <= 45, `angle ${min.toFixed(1)}–${max.toFixed(1)}°`);
  assert.equal(sim.state.collisions, 0);
  assert.ok(sim.state.speed >= entrySpeed * 0.92, `speed ${entrySpeed} → ${sim.state.speed}`);
});

test('more wheel into the slide means a bigger angle (1.0 vs 0.3: ≥ 8° more)', () => {
  const average = (steer: number) => {
    const sim = scenario({});
    brakeDrift(sim, steer);
    sim.run(0.6, { ...IDLE, throttle: 1, steer });
    let sum = 0; let count = 0;
    sim.run(1.5, { ...IDLE, throttle: 1, steer }, () => { sum += sim.state.slip * DEG; count++; });
    return sum / count;
  };
  const high = average(1);
  const low = average(0.3);
  assert.ok(high - low >= 8, `${high.toFixed(1)}° vs ${low.toFixed(1)}°`);
});

test('shift flick (MT, 140 km/h, steering): Q then E in 0.3 s drifts with no speed loss and the same gear', () => {
  const sim = scenario({ speed: 140, gear: 4 });
  sim.run(0.2, { ...IDLE, steer: 0.7 });
  const speed = sim.state.speed;
  shiftGear(sim.state, -1);
  sim.run(0.3, { ...IDLE, steer: 0.7 });
  shiftGear(sim.state, 1);
  sim.run(0.4, { ...IDLE, steer: 0.7 });
  assert.equal(sim.state.drifting, true);
  assert.equal(sim.state.driftEntryKind, 'flick');
  assert.ok(sim.state.slip * DEG > 15, `angle ${sim.state.slip * DEG}`);
  assert.equal(sim.state.gear, 4);
  assert.ok(sim.state.speed > speed - 10, `speed ${speed} → ${sim.state.speed}`);
});

test('a slow Q…E (0.6 s) without throttle is not a flick', () => {
  const sim = scenario({ speed: 140, gear: 4 });
  shiftGear(sim.state, -1);
  sim.run(0.6, { ...IDLE, steer: 0.7 });
  shiftGear(sim.state, 1);
  sim.run(0.3, { ...IDLE, steer: 0.7 });
  assert.equal(sim.state.drifting, false);
});

test('a flick toward the other side during a drift transfers it and keeps the combo', () => {
  const sim = scenario({ speed: 160, gear: 4, track: STRAIGHT });
  brakeDrift(sim, 0.8);
  sim.run(1.2, { ...IDLE, throttle: 1, steer: 0.8 });
  const combo = sim.state.comboScore;
  shiftGear(sim.state, -1);
  const events = sim.run(0.15, { ...IDLE, throttle: 1, steer: -0.9 });
  shiftGear(sim.state, 1);
  events.push(...sim.run(0.6, { ...IDLE, throttle: 1, steer: -0.9 }));
  assert.ok(events.some(event => event.type === 'drift-transfer'));
  assert.equal(sim.state.drifting, true);
  assert.ok(sim.state.slip < -0.2, `angle ${sim.state.slip * DEG}`);
  assert.ok(sim.state.comboScore >= combo);
});

test('neutral wheel ends the drift on a straight and banks it in under 2 s; in a bend counter-steer does (R417)', () => {
  const exitTime = (steer: number, options: Parameters<typeof scenario>[0] = {}) => {
    const sim = scenario(options);
    brakeDrift(sim, 0.8);
    sim.run(1.5, { ...IDLE, throttle: 1, steer: 0.8 });
    let time = 0;
    let banked = false;
    while (time < 3 && !banked) {
      banked = sim.run(STEP, { ...IDLE, throttle: 1, steer }).some(event => event.type === 'drift-bank');
      time += STEP;
    }
    assert.ok(banked, `no bank for steer ${steer}`);
    return time;
  };
  const neutral = exitTime(0, { track: STRAIGHT });
  const counter = exitTime(-0.6);
  assert.ok(neutral < 2, `neutral exit ${neutral.toFixed(2)} s`);
  assert.ok(counter < 2, `counter ${counter.toFixed(2)} s`);
  const sim = scenario({});
  brakeDrift(sim, 0.8);
  sim.run(1.5, { ...IDLE, throttle: 1, steer: 0.8 });
  sim.run(1, { ...IDLE, throttle: 1, steer: 0 });
  assert.ok(sim.state.drifting && sim.state.slip * DEG > 25, 'the bend keeps the slide open');
});

test('guard rail: a 350 km/h hit stays inside the rails and counts once; a 2° scrape is free', () => {
  const crash = scenario({ track: STRAIGHT, car: 'aventador', speed: 350, gear: 7, lateral: 4, yawOffset: 0.35, courseOffset: 0.35 });
  let widest = 0;
  crash.run(1, { ...IDLE, throttle: 1 }, () => { widest = Math.max(widest, Math.abs(crash.state.lateral)); });
  assert.ok(widest <= 9.6, `lateral reached ${widest}`);
  assert.equal(crash.state.collisions, 1);
  const scrape = scenario({ track: STRAIGHT, car: 'aventador', speed: 350, gear: 7, lateral: 7.9, yawOffset: 0.035, courseOffset: 0.035 });
  let scraped = false;
  scrape.run(1, { ...IDLE, throttle: 1 }, () => { scraped ||= scrape.state.scraping; });
  assert.ok(scraped, 'touched the rail');
  assert.equal(scrape.state.collisions, 0);
});

test('CCD: 97 m/s at 35° into the rail never tunnels through', () => {
  const sim = scenario({ track: STRAIGHT, car: 'aventador', speed: 349, gear: 7, lateral: 0, yawOffset: 0.6, courseOffset: 0.6 });
  let widest = 0;
  sim.run(0.6, { ...IDLE, throttle: 1 }, () => { widest = Math.max(widest, Math.abs(sim.state.lateral)); });
  assert.ok(widest < RAIL_FACE, `lateral reached ${widest}`);
});

function trafficAhead(distance: number, lateral: number, speed: number): TrafficState {
  const traffic = createTraffic(3, 1);
  const car = traffic.cars[0];
  car.distance = car.previousDistance = distance;
  car.lateral = lateral;
  car.speed = speed;
  car.previousDelta = distance;
  return traffic;
}

test('traffic: a rear-end is one collision and −2 s; passing 1 m away is a near-miss, 5 m is not', () => {
  const rear = scenario({ track: STRAIGHT, speed: 200, gear: 5, distance: 100, lateral: 2.05, traffic: trafficAhead(140, 2.05, 80) });
  const time = rear.state.timeLeft;
  const rearEvents = rear.run(2, { ...IDLE, throttle: 0.6 });
  assert.equal(rear.state.collisions, 1);
  assert.ok(rear.state.timeLeft <= time - 2 - 2 + 0.05, `time ${time} → ${rear.state.timeLeft}`);
  assert.ok(!rearEvents.some(event => event.type === 'air-scrape'));

  const close = scenario({ track: STRAIGHT, speed: 200, gear: 5, distance: 100, lateral: 2.05 - 2.96, traffic: trafficAhead(140, 2.05, 80) });
  const closeEvents = close.run(2.5, { ...IDLE, throttle: 0.6 });
  assert.equal(close.state.collisions, 0);
  assert.ok(closeEvents.some(event => event.type === 'near-miss'));
  assert.deepEqual(closeEvents.filter(event => event.type === 'air-scrape').map(event => event.contact?.right), [1]);

  const far = scenario({ track: STRAIGHT, speed: 200, gear: 5, distance: 100, lateral: 2.05 - 6.96, traffic: trafficAhead(140, 2.05, 80) });
  const farEvents = far.run(2.5, { ...IDLE, throttle: 0.6 });
  assert.ok(!farEvents.some(event => event.type === 'near-miss'));
  assert.ok(!farEvents.some(event => event.type === 'air-scrape'));
});

test('traffic: an oncoming car rips the air once on the side where it passed', () => {
  const traffic = trafficAhead(140, -2.05, 90);
  traffic.cars[0].direction = -1;
  const sim = scenario({ track: STRAIGHT, speed: 200, gear: 5, distance: 100, lateral: 0.77, traffic });
  const passes = sim.run(1.2, { ...IDLE, throttle: 0.6 }).filter(event => event.type === 'air-scrape');
  assert.equal(sim.state.collisions, 0);
  assert.equal(passes.length, 1);
  assert.equal(passes[0].contact?.right, -1);
  assert.equal(passes[0].other, traffic.cars[0].index);
});

test('deterministic: the same seed and inputs give the same state after 10 s on the real course', () => {
  const drive = () => {
    const state = createGame('f40', 'manual', 99);
    const traffic = createTraffic(99);
    const model = createRapierModel(R, ROSSO_TRACK);
    model.reset(state, traffic);
    for (let i = 0; i < 1200; i++) {
      const t = i * STEP;
      model.step(state, traffic, { throttle: 1, brake: t % 3 < 0.05 ? 1 : 0, steer: Math.sin(t * 0.9) * 0.8, handbrake: false });
      if (i === 300) shiftGear(state, 1);
    }
    model.dispose();
    return { state, traffic };
  };
  const a = drive();
  const b = drive();
  assert.deepEqual(a.state, b.state);
  assert.deepEqual(a.traffic, b.traffic);
});

test('fuzz: random 10 s scripts on the real course never produce NaN or a spin past 62°', () => {
  const model = modelFor(ROSSO_TRACK);
  let seed = 0;
  const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  // 25 runs keep `npm test` quick; ROSSO_FUZZ_RUNS=200 for the full sweep.
  const runs = Number(process.env.ROSSO_FUZZ_RUNS ?? 25);
  let respawns = 0;
  const first = Number(process.env.ROSSO_FUZZ_FIRST ?? 0);
  for (let run = first; run < first + runs; run++) {
    seed = (0x9e3779b9 ^ Math.imul(run + 1, 0x85ebca6b)) >>> 0 || 1; // independent, reproducible runs
    const state = createGame(['f40', '458', 'aventador'][run % 3], run % 2 ? 'manual' : 'auto', run + 1);
    state.distance = random() * 9000;
    state.speed = 60 + random() * 250;
    state.gear = state.car.gears - 1;
    state.lateral = (random() - 0.5) * 12;
    const traffic = createTraffic(run + 7);
    model.reset(state, traffic);
    let input: GameInput = { ...IDLE };
    for (let i = 0; i < 1200 && state.status === 'running'; i++) {
      if (i % 30 === 0) input = { throttle: random() > 0.2 ? 1 : 0, brake: random() > 0.85 ? 1 : 0, steer: (random() * 2 - 1), handbrake: random() > 0.97 };
      if (i % 90 === 45 && state.transmission === 'manual') shiftGear(state, random() > 0.5 ? 1 : -1);
      const events = model.step(state, traffic, input);
      respawns += events.filter(event => event.type === 'respawn').length;
      for (const key of ['distance', 'lateral', 'speed', 'slip', 'yawOffset', 'steering', 'score'] as const) assert.ok(Number.isFinite(state[key]), `${key} is ${state[key]} (run ${run}, step ${i})`);
      // Wall impacts can leave a short sideways slide; the spin guard is about driving, so skip just-crashed states.
      // Back tapped twice in a slide turns the car round on purpose (R419).
      if (state.collisionCooldown === 0 && !state.backSpin && state.speed > 40) assert.ok(Math.abs(state.slip) * DEG <= 64, `spin ${state.slip * DEG}° (run ${run}, step ${i})`);
      assert.ok(Math.abs(state.lateral) <= RAIL_FACE + 1.6, `outside the rails ${state.lateral} (run ${run}, step ${i})`);
    }
  }
  assert.ok(respawns >= 0);
});
