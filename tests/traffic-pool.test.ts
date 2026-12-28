/**
 * R295: Object Pooling + Traffic Bubble for the traffic's physical side. The pool's rules with a host that only
 * records what it is asked (lifecycle, bubble, hysteresis, contacts, growth, no duplicates, no inherited state), then
 * the real Rapier world: far cars have no body, every car near the driven cars has one in time, and the pool on and
 * off give the same race to the bit.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, type GameInput, type GameState } from '../src/game.ts';
import { ROSSO_TRACK } from '../src/track.ts';
import { createTraffic, resetTraffic, configureTraffic, type TrafficCar, type TrafficState } from '../src/traffic.ts';
import { DEFAULT_COURSE } from '../src/courses.ts';
import { circuitCourse, selectCircuit } from '../src/circuits.ts';
import { initPhysics } from '../src/physics/rapier.ts';
import { createDuelModel, createRapierModel, PHYSICS_STEP } from '../src/physics/vehicle.ts';
import { TRAFFIC_POOL, createTrafficPool, zoneFor, type TrafficPoolConfig, type TrafficPoolHost } from '../src/physics/trafficPool.ts';

const R = await initPhysics();

interface FakeBody { id: number; car: TrafficCar | null; enabled: boolean; contacts: boolean; touching: boolean; follows: number; teleports: number }
function fakeHost() {
  const log: string[] = [];
  const bodies: FakeBody[] = [];
  const host: TrafficPoolHost<FakeBody> = {
    create() { const body: FakeBody = { id: bodies.length, car: null, enabled: false, contacts: false, touching: false, follows: 0, teleports: 0 }; bodies.push(body); log.push(`create ${body.id}`); return body; },
    bind(body, car) { assert.equal(body.car, null, 'a body is bound to one car at a time'); body.car = car; body.enabled = true; body.contacts = false; body.teleports++; log.push(`bind ${body.id} car ${car.index}`); },
    activate(body) { body.contacts = true; log.push(`activate ${body.id}`); },
    follow(body, car) { assert.equal(body.car, car); body.follows++; },
    release(body) { log.push(`release ${body.id} car ${body.car?.index}`); body.car = null; body.enabled = false; body.contacts = false; },
    touching: body => body.touching,
  };
  return { host, log, bodies };
}

const config = (overrides: Partial<TrafficPoolConfig> = {}): TrafficPoolConfig => ({ ...TRAFFIC_POOL, ...overrides });
/** Logical cars at fixed distances (km/h, way). */
function road(distances: number[], speed = 100, direction: 1 | -1 = 1): TrafficState {
  return {
    rng: 1, config: DEFAULT_COURSE.traffic,
    cars: distances.map((distance, index) => ({ index, carId: 'x', length: 4.5, distance, previousDistance: distance, lateral: 2.05, speed, direction, lane: 2, previousDelta: 1, passed: false })),
  };
}

test('zones by distance along the course, pushed out by the closing speed', () => {
  const settings = config();
  const car = road([0]).cars[0];
  const at = (distance: number, driverSpeed: number | null, held = false, carSpeed = 100, direction: 1 | -1 = 1) => {
    car.distance = distance; car.speed = carSpeed; car.direction = direction;
    return zoneFor(car, { distance: 0, speed: 0 }, driverSpeed, held, settings);
  };
  // The player at the cars' pace (100 km/h ≈ 27.8 m/s): closing only by the acceleration allowance (15 m/s → 22.5 m).
  assert.equal(at(50, 27.78), 'active');
  assert.equal(at(70, 27.78), 'preparation');
  assert.equal(at(110, 27.78), 'inactive');
  assert.equal(at(110, 27.78, true), 'retention', 'past the edge, a car with a body keeps it within the margin');
  assert.equal(at(140, 27.78, true), 'inactive');
  // Flat out (300 km/h) toward an oncoming car at 140 km/h: 83 + 39 + 15 m/s × 1.5 s pushes the zones 206 m out
  // (active to 246 m, preparation to 286 m).
  assert.equal(at(240, 83.3, false, 140, -1), 'active');
  assert.equal(at(270, 83.3, false, 140, -1), 'preparation');
  assert.equal(at(300, 83.3, false, 140, -1), 'inactive');
  // Behind: a car coming up at 140 km/h on a stopped player is active from 40 + (39 + 15) × 1.5 ≈ 121 m back.
  assert.equal(at(-110, 0, false, 140), 'active');
  assert.equal(at(-130, 0, false, 140), 'inactive');
  // Unknown speed (right after a reset): the top closing speed, the widest bubble.
  assert.equal(at(250, null), 'active');
});

test('lifecycle: available → reserved → active → releasing → available, the logical car untouched', () => {
  const { host, log, bodies } = fakeHost();
  const pool = createTrafficPool(host, config({ initialCapacity: 2 }));
  assert.deepEqual(log, ['create 0', 'create 1'], 'made up front, at the set-up');
  assert.ok(pool.entities.every(entity => entity.state === 'available'));
  const traffic = road([60, 2000]);
  const drivers = [{ distance: 0, speed: 100 }];
  pool.step(traffic, drivers, PHYSICS_STEP, true);
  const entity = pool.entityOf(traffic.cars[0])!;
  assert.equal(entity.state, 'reserved', 'bound and placed on its car, contacts still off');
  assert.equal(bodies[entity.id].contacts, false);
  assert.equal(pool.entityOf(traffic.cars[1]), undefined, '2 km ahead: logical only');
  pool.step(traffic, drivers, PHYSICS_STEP);
  assert.equal(entity.state, 'active', 'contacts on after one step moving with its car');
  assert.equal(bodies[entity.id].contacts, true);
  const before = { ...traffic.cars[0] };
  traffic.cars[0].distance = 3000;
  for (let i = 0; i < TRAFFIC_POOL.managementInterval * 2; i++) pool.step(traffic, [{ distance: 0, speed: 100 }], PHYSICS_STEP);
  assert.equal(entity.state, 'available');
  assert.equal(entity.car, null);
  assert.equal(bodies[entity.id].enabled, false, 'disabled, not just hidden');
  assert.ok(log.includes(`release ${entity.id} car 0`));
  assert.deepEqual({ ...traffic.cars[0], distance: before.distance }, before, 'releasing the body leaves the logical car as it was');
});

test('bound before it can be reached: at 300 km/h toward a 140 km/h oncoming car, a body long before contact', () => {
  const { host } = fakeHost();
  const pool = createTrafficPool(host, config());
  const traffic = road([1500], 140, -1);
  let driver = { distance: 0, speed: 300 };
  let boundAt = -1;
  let activeAt = -1;
  for (let i = 0; i < 2400 && traffic.cars[0].distance - driver.distance > 0; i++) {
    traffic.cars[0].distance -= 140 / 3.6 * PHYSICS_STEP;
    driver = { distance: driver.distance + 300 / 3.6 * PHYSICS_STEP, speed: 300 };
    pool.step(traffic, [driver], PHYSICS_STEP);
    const entity = pool.entityOf(traffic.cars[0]);
    const gap = traffic.cars[0].distance - driver.distance;
    if (entity && boundAt < 0) boundAt = gap;
    if (entity?.state === 'active' && activeAt < 0) activeAt = gap;
  }
  assert.ok(boundAt > 250, `bound ${boundAt.toFixed(0)} m away`);
  assert.ok(activeAt > 240, `contacts on ${activeAt.toFixed(0)} m away (a contact needs under 5 m)`);
});

test('hysteresis: a car hovering at the edge is bound once, not over and over', () => {
  const { host, log } = fakeHost();
  const pool = createTrafficPool(host, config());
  const traffic = road([0]);
  // Same speed as the driver: the active edge sits at 40 + 15 × 1.5 = 62.5 m, preparation to 102.5 m.
  for (let i = 0; i < 1200; i++) {
    traffic.cars[0].distance = 102.5 + Math.sin(i / 40) * 12;
    pool.step(traffic, [{ distance: 0, speed: 100 }], PHYSICS_STEP);
    if (i === 0) pool.step(traffic, [{ distance: 0, speed: 100 }], PHYSICS_STEP);
  }
  assert.equal(log.filter(line => line.startsWith('bind')).length, 1);
  assert.equal(log.filter(line => line.startsWith('release')).length, 0);
});

test('a car in a contact, or hit in the last 2.5 s, keeps its body whatever the distance', () => {
  const { host, bodies } = fakeHost();
  const pool = createTrafficPool(host, config());
  const traffic = road([20]);
  const drivers = [{ distance: 0, speed: 100 }];
  pool.step(traffic, drivers, PHYSICS_STEP, true);
  const entity = pool.entityOf(traffic.cars[0])!;
  pool.hit(entity);
  traffic.cars[0].distance = 5000;
  for (let i = 0; i < 2 * 120; i++) pool.step(traffic, drivers, PHYSICS_STEP);
  assert.equal(pool.entityOf(traffic.cars[0]), entity, 'held for the hit');
  bodies[entity.id].touching = true;
  for (let i = 0; i < 2 * 120; i++) pool.step(traffic, drivers, PHYSICS_STEP);
  assert.equal(pool.entityOf(traffic.cars[0]), entity, 'held while touching');
  bodies[entity.id].touching = false;
  for (let i = 0; i < 12; i++) pool.step(traffic, drivers, PHYSICS_STEP);
  assert.equal(pool.entityOf(traffic.cars[0]), undefined, 'released once every condition holds');
});

test('run dry, the pool grows (counted and logged) and never leaves a relevant car without a body', () => {
  const { host } = fakeHost();
  const pool = createTrafficPool(host, config({ initialCapacity: 3, expansionSize: 4 }));
  const traffic = road([10, 20, 30, 40, 50, -10, -20, 3000]);
  pool.step(traffic, [{ distance: 0, speed: 100 }], PHYSICS_STEP, true);
  const stats = pool.stats(traffic.cars.length);
  assert.equal(stats.capacity, 7);
  assert.equal(stats.expansions, 1);
  assert.deepEqual(stats.log.map(entry => [entry.from, entry.to]), [[3, 7]]);
  for (const car of traffic.cars.slice(0, 7)) assert.ok(pool.entityOf(car), `car ${car.index} has a body`);
  assert.equal(pool.entityOf(traffic.cars[7]), undefined);
});

test('no duplicates and nothing inherited: each car one body, each body one car, reused with a clean slate', () => {
  const { host, bodies } = fakeHost();
  const pool = createTrafficPool(host, config({ initialCapacity: 4 }));
  const traffic = road(Array.from({ length: 30 }, (_, i) => 40 + i * 35), 90);
  let driver = 0;
  for (let i = 0; i < 120 * 60; i++) {
    driver += 160 / 3.6 * PHYSICS_STEP;
    for (const car of traffic.cars) car.distance += 90 / 3.6 * PHYSICS_STEP;
    // The treadmill: cars left 75 m behind go to the front (as stepTraffic does).
    const furthest = Math.max(...traffic.cars.map(car => car.distance));
    for (const car of traffic.cars) if (car.distance < driver - 75) { car.distance = furthest + 50; car.respawned = true; } else car.respawned = false;
    if (i % 600 === 0) pool.hit(pool.entities.find(entity => entity.car) ?? pool.entities[0]);
    pool.step(traffic, [{ distance: driver, speed: 160 }], PHYSICS_STEP);
    const boundCars = pool.entities.filter(entity => entity.car).map(entity => entity.car!.index);
    assert.equal(new Set(boundCars).size, boundCars.length, 'a car is never bound twice');
    for (const body of bodies) if (body.car) assert.equal(pool.entityOf(body.car)?.handle, body);
  }
  const stats = pool.stats(traffic.cars.length);
  assert.ok(stats.recycled > 20, `bodies reused (${stats.recycled})`);
  assert.ok(stats.capacity <= 12, `the pool stays small (${stats.capacity})`);
  for (const entity of pool.entities) if (!entity.car) assert.equal(entity.lastHit, -Infinity, 'a free body forgets its last hit');
});

test('another course (a new car list) or a new race: every body comes back first, then the bubble starts over', () => {
  const { host } = fakeHost();
  const pool = createTrafficPool(host, config());
  const one = road([30, 60]);
  pool.step(one, [{ distance: 0, speed: 100 }], PHYSICS_STEP, true);
  assert.equal(pool.stats(2).active, 2);
  const two = road([40]);
  pool.step(two, [{ distance: 0, speed: 100 }], PHYSICS_STEP);
  assert.equal(pool.entityOf(one.cars[0]), undefined);
  assert.equal(pool.entityOf(one.cars[1]), undefined);
  assert.ok(pool.entityOf(two.cars[0]));
  pool.releaseAll();
  assert.equal(pool.stats(1).active, 0);
});

// --- the real Rapier world ---

const lanes = [-6.15, -2.05, 2.05, 6.15];
const weave = (period: number) => (t: number, state: GameState): GameInput => ({ throttle: 1, brake: 0, steer: Math.max(-0.6, Math.min(0.6, (lanes[Math.floor(t / period) % 4] - state.lateral) * 0.08 - state.yawOffset * 0.9)), handbrake: false });

function raceWithoutTraffic(pool: boolean, seconds: number, script: (t: number, state: GameState) => GameInput) {
  TRAFFIC_POOL.enabled = pool;
  selectCircuit();
  const traffic = createTraffic(4242, 0);
  const state = createGame('rivited', 'auto', 4242, 0, circuitCourse('free').time, true);
  const model = createRapierModel(R, ROSSO_TRACK);
  model.reset(state, traffic);
  const samples: string[] = [];
  const events: string[] = [];
  let maxBodies = 0;
  for (let i = 0; i < seconds / PHYSICS_STEP; i++) {
    for (const event of model.step(state, traffic, script(i * PHYSICS_STEP, state))) events.push(`${i}:${event.type}:${event.kind ?? ''}:${event.other ?? ''}`);
    maxBodies = Math.max(maxBodies, model.world.bodies.len());
    if (i % 30 === 0) samples.push(`${state.distance} ${state.lateral} ${state.speed} ${state.yawOffset} ${state.carsPassed} ${state.score} ${state.collisions}`);
  }
  model.dispose();
  TRAFFIC_POOL.enabled = true;
  selectCircuit('coast');
  return { samples, events, maxBodies };
}

test('the traffic pool leaves a Forja Solar run unchanged on an empty track', () => {
  const disabled = raceWithoutTraffic(false, 25, weave(3));
  const enabled = raceWithoutTraffic(true, 25, weave(3));
  assert.deepEqual(enabled, disabled);
  assert.equal(enabled.maxBodies, 1);
});

test('far cars have no body; restarts and course changes reuse the same bodies (no growth, no leak)', () => {
  TRAFFIC_POOL.enabled = true;
  selectCircuit('coast');
  const traffic = createTraffic(7, circuitCourse('expert').traffic);
  const model = createRapierModel(R, ROSSO_TRACK);
  const counts: number[] = [];
  for (let round = 0; round < 12; round++) {
    configureTraffic(traffic, circuitCourse(['expert', 'hard', 'normal', 'easy'][round % 4]).traffic);
    const state = createGame('f40', 'auto', round, 0, { start: 3600, bonus: 0 });
    resetTraffic(traffic, round, 0);
    model.reset(state, traffic);
    for (let i = 0; i < 600; i++) model.step(state, traffic, weave(3)(i * PHYSICS_STEP, state));
    const report = model.trafficPool(traffic.cars.length)!;
    for (const car of traffic.cars) {
      const far = Math.abs(car.distance - state.distance) > 700;
      if (far) assert.equal(report.zoneOf[car.index], 'inactive', `car ${car.index} ${Math.round(car.distance - state.distance)} m away has no body`);
    }
    counts.push(model.world.bodies.len());
  }
  const report = model.trafficPool(traffic.cars.length)!;
  assert.deepEqual(new Set(counts).size, 1, `the world keeps ${counts[0]} bodies round after round`);
  assert.equal(report.expansions, 0);
  assert.ok(report.recycled > 15, `bodies reused ${report.recycled} times`);
  model.dispose();
});

test('switched off and on in the middle of a race: one body per car, then the pool again, nothing left behind', () => {
  selectCircuit('coast');
  const traffic = createTraffic(9, circuitCourse('expert').traffic);
  const state = createGame('f40', 'auto', 9, 0, { start: 3600, bonus: 0 });
  TRAFFIC_POOL.enabled = true;
  const model = createRapierModel(R, ROSSO_TRACK);
  model.reset(state, traffic);
  const step = (count: number) => { for (let i = 0; i < count; i++) model.step(state, traffic, weave(3)(i * PHYSICS_STEP, state)); };
  step(240);
  const pooled = model.world.bodies.len();
  TRAFFIC_POOL.enabled = false;
  step(240);
  assert.equal(model.world.bodies.len(), traffic.cars.length + 1, 'every logical car with a body, plus the player');
  assert.equal(model.trafficPool(traffic.cars.length), null);
  TRAFFIC_POOL.enabled = true;
  step(240);
  assert.equal(model.world.bodies.len(), pooled);
  model.dispose();
});

test('a duel: the bubble follows both cars, the rival meets traffic with bodies too', () => {
  TRAFFIC_POOL.enabled = true;
  selectCircuit('miami');
  const traffic = createTraffic(5, circuitCourse('expert').traffic);
  const player = createGame('f40', 'auto', 5, 0, { start: 3600, bonus: 0 });
  const rival = createGame('f40', 'auto', 5, 0, { start: 3600, bonus: 0 });
  rival.lateral = 2.05;
  const duel = createDuelModel(R, ROSSO_TRACK);
  duel.reset([player, rival], traffic);
  let late = 0;
  for (let i = 0; i < 20 / PHYSICS_STEP; i++) {
    duel.step([player, rival], traffic, [weave(3)(i * PHYSICS_STEP, player), { ...weave(4.5)(i * PHYSICS_STEP, rival), throttle: i % 600 < 300 ? 1 : 0.4 }]);
    const report = duel.trafficPool(traffic.cars.length)!;
    for (const car of traffic.cars) for (const driver of [player, rival]) if (Math.abs(car.distance - driver.distance) < 30 && report.zoneOf[car.index] === 'inactive') late++;
  }
  assert.equal(late, 0);
  duel.dispose();
  selectCircuit('coast');
});
