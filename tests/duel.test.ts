import assert from 'node:assert/strict';
import test from 'node:test';
import { TOTAL_DISTANCE, applyLaunch, createGame, getRpm, type GameEvent, type GameInput, type GameState } from '../src/game.ts';
import { createTrack, ROSSO_TRACK, type Track } from '../src/track.ts';
import { createTraffic, LANES, type TrafficState } from '../src/traffic.ts';
import { COURSES } from '../src/courses.ts';
import { initPhysics } from '../src/physics/rapier.ts';
import { createDuelModel, RAIL_FACE, type CarContact, type DuelModel } from '../src/physics/vehicle.ts';
import { getHandling } from '../src/physics/handling.ts';
import { widthScale } from '../src/twoWheel.ts';
import { rivalById, rivalCar } from '../src/battle/rivals.ts';
import { aiStep, createDriver, type AiDriver } from '../src/ai/driver.ts';
import { ROAD_OBSTACLES, setRoadObstacles, wagonCut } from '../src/obstacles';

const R = await initPhysics();
const STEP = 1 / 120;
const STRAIGHT = createTrack({ heading: () => 0, elevation: () => 0, start: -200, end: 6000 });
const models = new Map<Track, DuelModel>();
const modelFor = (track: Track) => {
  if (!models.has(track)) models.set(track, createDuelModel(R, track));
  return models.get(track)!;
};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const BRAKE: GameInput = { throttle: 0, brake: 1, steer: 0, handbrake: false };

function rivalState(id: string, seed: number, at: { distance: number; lateral: number; speed: number }): GameState {
  const profile = rivalById(id);
  const state = createGame(profile.carId, 'auto', seed, 0, undefined, false, { rules: 'ai', car: rivalCar(profile) });
  state.speed = at.speed;
  state.gear = 5;
  state.rpm = getRpm(state);
  state.distance = at.distance;
  state.lateral = at.lateral;
  return state;
}

/** Traffic made of exactly these cars (km/h, direction −1 oncoming). */
function placed(cars: { distance: number; lateral: number; speed: number; direction?: 1 | -1 }[]): TrafficState {
  const traffic = createTraffic(3, cars.length);
  traffic.cars.forEach((car, i) => {
    const spec = cars[i];
    Object.assign(car, { distance: spec.distance, previousDistance: spec.distance, lateral: spec.lateral, speed: spec.speed, direction: spec.direction ?? 1, lane: Math.max(0, LANES.indexOf(spec.lateral)), previousDelta: 0, passed: false });
  });
  return traffic;
}

test('the four-car physics world reports two separate contacts in the same step', () => {
  const model = createDuelModel(R, STRAIGHT);
  const traffic = placed([]);
  const cars = [-3, 3].flatMap(lateral => [
    rivalState('nana-f', 3, { distance: 500, lateral, speed: 155 }),
    rivalState('nana-f', 4, { distance: 506, lateral, speed: 0 }),
  ]);
  const drive = { ...BRAKE, brake: 0, throttle: 1 };
  try {
    model.reset(cars, traffic);
    let sameStep: CarContact[] = [];
    for (let i = 0; i < 60; i++) {
      const { contacts } = model.step(cars, traffic, [drive, BRAKE, drive, BRAKE], STEP);
      if (contacts.length > 1) { sameStep = contacts; break; }
    }
    assert.deepEqual(sameStep.map(({ a, b }) => `${a}:${b}`).sort(), ['0:1', '2:3']);
    model.retire?.(3);
    assert.doesNotThrow(() => model.step(cars, traffic, [drive, BRAKE, drive, BRAKE], STEP));
  } finally { model.dispose(); }
});

interface Tally { traffic: number; wall: number; car: number; respawn: number }
const tally = (): Tally => ({ traffic: 0, wall: 0, car: 0, respawn: 0 });
function count(into: Tally, events: GameEvent[]) {
  for (const event of events) {
    if (event.type === 'collision' && event.kind) into[event.kind] += 1;
    if (event.type === 'respawn') into.respawn += 1;
  }
}

/** One rival alone on the straight (a parked car far behind fills the second slot). */
function solo(id: string, traffic: TrafficState, at: { distance: number; lateral: number; speed: number }, seconds: number, oncoming: number[] = []) {
  const state = rivalState(id, 1, at);
  const parked = createGame('458', 'auto', 2, 0, undefined, false, { rules: 'ai' });
  parked.speed = 0;
  parked.distance = -150;
  parked.lateral = -6.15;
  const model = modelFor(STRAIGHT);
  model.reset([state, parked], traffic);
  const driver = createDriver(rivalById(id), 7);
  const hits = tally();
  let lean = 0;
  let drifted = false;
  let furthestPastTraffic = -Infinity;
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const input = aiStep(driver, { self: state, other: null, traffic: traffic.cars, track: STRAIGHT, handling: getHandling(state.car.id), mode: 'duel', duelMeters: 1000, oncoming }, STEP).input;
    count(hits, model.step([state, parked], traffic, [input, BRAKE], STEP).events[0]);
    drifted ||= state.drifting;
    if (traffic.cars.length) furthestPastTraffic = Math.max(furthestPastTraffic, state.distance - traffic.cars[0].distance);
    lean = Math.max(lean, 1 - widthScale(state.twoWheel));
  }
  return { state, driver, hits, lean, drifted, furthestPastTraffic };
}

test('the rival goes around a slow car', () => {
  for (const id of ['trouble-double', 'agent-nitro']) {
    const traffic = placed([{ distance: 500, lateral: 2.05, speed: 70 }]);
    const { state, hits, furthestPastTraffic } = solo(id, traffic, { distance: 300, lateral: 2.05, speed: 200 }, 9);
    assert.deepEqual(hits, tally(), `${id}: clean`);
    assert.ok(furthestPastTraffic > 15, `${id}: overtook the traffic car by ${furthestPastTraffic.toFixed(1)} m`);
    assert.ok(state.speed > Math.min(200, state.car.maxSpeed * 0.85), `${id}: keeps pace after the pass`);
  }
});

test('a distant rival gets out of a dead stop after hitting a wagon and resumes shifting', async () => {
  const { createBattleSession } = await import('../src/battle/session.ts');
  const previousObstacles = ROAD_OBSTACLES;
  setRoadObstacles([wagonCut(510, 6.15, 'boxcar')]);
  const model = createDuelModel(R, STRAIGHT);
  try {
    const player = createGame('458', 'manual', 4, 0, undefined, true, { rules: 'battle' });
    const profile = rivalById('rose-rivalz');
    const rival = rivalState(profile.id, 42, { distance: 501, lateral: 6.15, speed: 110 });
    const traffic = createTraffic(13, 0);
    const session = createBattleSession(model, player, rival, traffic, STRAIGHT, getHandling(rival.car.id), {
      rule: 'race', rival: profile, oncoming: [], seed: 10, boost: 'battle',
    });
    session.go();
    Object.assign(player, { distance: 1101, lateral: 2.05, speed: 50, gear: 1 });
    Object.assign(rival, { distance: 501, lateral: 6.15, speed: 110, gear: 3 });
    model.reset([player, rival], traffic);
    let struck = false;
    let stopped = false;
    let recoveredAt = 0;
    let largestGap = player.distance - rival.distance;
    for (let i = 0; i < 9 / STEP; i++) {
      const result = session.step({ ...BRAKE, brake: 0, throttle: 1 }, STEP);
      struck ||= result.rival.some(event => event.type === 'collision' && event.obstacle);
      stopped ||= struck && rival.speed < 6;
      if (result.rival.some(event => event.type === 'respawn')) recoveredAt = rival.distance;
      largestGap = Math.max(largestGap, player.distance - rival.distance);
    }
    assert.ok(struck && stopped, 'the collision actually stopped the damaged rival');
    assert.ok(recoveredAt >= 501 && recoveredAt < 509, `recovered beside the wagon at ${recoveredAt} m`);
    assert.ok(rival.distance > 615 && rival.speed > 115 && rival.gear > 1, `resumed the race at ${rival.distance} m and ${rival.speed} km/h`);
    assert.ok(largestGap - (player.distance - rival.distance) > 6, 'closes the gap while the player holds first gear');
  } finally {
    model.dispose();
    setRoadObstacles(previousObstacles);
  }
});

test('local rival recovery waits for a free position and leaves the blocked lane clear of traffic', () => {
  const previousObstacles = ROAD_OBSTACLES;
  setRoadObstacles(LANES.map(lateral => wagonCut(510, lateral, 'boxcar')));
  const model = createDuelModel(R, STRAIGHT);
  try {
    const player = createGame('458', 'manual', 4, 0, undefined, true, { rules: 'battle' });
    const rival = rivalState('rose-rivalz', 12, { distance: 501, lateral: 2.05, speed: 0 });
    const traffic = placed([{ distance: 543, lateral: 2.05, speed: 0 }]);
    player.distance = 900;
    player.lateral = 6.15;
    model.reset([player, rival], traffic);
    const inputs = [BRAKE, { ...BRAKE, recoverIfStalled: true }];
    const oncoming = [-6.15, -2.05];
    for (let i = 0; i < 240; i++) model.step([player, rival], traffic, inputs, STEP, { limit: 520, oncoming });
    assert.equal(model.debug(1).respawns, 0);
    assert.ok(Math.abs(rival.distance - 501) < 1);

    for (let i = 0; i < 240 && model.debug(1).respawns === 0; i++) {
      model.step([player, rival], traffic, inputs, STEP, { limit: 560, oncoming });
    }
    assert.equal(model.debug(1).respawns, 1);
    assert.ok(rival.distance > 523 && rival.distance <= 560, `local recovery at ${rival.distance} m`);
    assert.equal(rival.lateral, 6.15);
    assert.ok(rival.speed >= 90 && rival.gear > 1);
  } finally {
    model.dispose();
    setRoadObstacles(previousObstacles);
  }
});

test('a blocked rival 300 m behind restarts on a clear part of the same stretch with catch-up off', async () => {
  const { createBattleSession } = await import('../src/battle/session.ts');
  const previousObstacles = ROAD_OBSTACLES;
  setRoadObstacles(LANES.map(lateral => wagonCut(510, lateral, 'boxcar')));
  const model = createDuelModel(R, STRAIGHT);
  try {
    const player = createGame('458', 'manual', 4, 0, undefined, true, { rules: 'battle' });
    const profile = rivalById('rose-rivalz');
    const rival = rivalState(profile.id, 42, { distance: 501, lateral: 2.05, speed: 0 });
    const traffic = placed([{ distance: 543, lateral: 2.05, speed: 0 }]);
    const session = createBattleSession(model, player, rival, traffic, STRAIGHT, getHandling(rival.car.id), {
      rule: 'race', rival: profile, oncoming: [-6.15, -2.05], seed: 10, boost: 'battle',
    });
    for (let i = 0; i < 100; i++) session.holdBrakeForNoBoost(BRAKE, STEP);
    assert.equal(session.boost, 'off');
    session.go();
    Object.assign(player, { distance: 801, lateral: 2.05, speed: 0, gear: 1 });
    Object.assign(rival, { distance: 501, lateral: 2.05, speed: 0, gear: 1 });
    model.reset([player, rival], traffic);

    let restart: { distance: number; lateral: number; gear: number } | undefined;
    for (let i = 0; i < 4 / STEP; i++) {
      const result = session.step(BRAKE, STEP);
      if (result.rival.some(event => event.type === 'respawn')) {
        assert.equal(restart, undefined, 'the rival should not respawn repeatedly at the jam');
        restart = { distance: rival.distance, lateral: rival.lateral, gear: rival.gear };
      }
    }

    assert.ok(restart, `still at ${rival.distance.toFixed(1)} m after four seconds`);
    assert.ok(restart.distance > 523 && restart.distance < 580, JSON.stringify(restart));
    assert.equal(restart.lateral, 6.15, 'the lane with stopped traffic must stay clear');
    assert.ok(restart.gear > 1 && rival.distance > restart.distance + 30);
    assert.equal(session.band.rivalPursuit, false, 'the extended catch-up boost should not engage');
  } finally {
    model.dispose();
    setRoadObstacles(previousObstacles);
  }
});

test('a running rival over 600 m behind closes more ground at full throttle without a relocation', async () => {
  const { createBattleSession } = await import('../src/battle/session.ts');
  const pedal = { throttle: 1, brake: 0, steer: 0, handbrake: false };
  const profile = rivalById('blue-chip');
  const run = (boost: 'battle' | 'off') => {
    const player = createGame('458', 'auto', 4, 0, undefined, true, { rules: 'battle' });
    const rival = createGame('458', 'auto', 5, 0, undefined, true, { rules: 'ai' });
    const traffic = createTraffic(13, 0);
    const model = modelFor(STRAIGHT);
    const session = createBattleSession(model, player, rival, traffic, STRAIGHT, getHandling(rival.car.id), {
      rule: 'race', rival: profile, oncoming: [], seed: 10, boost,
    });
    session.go();
    Object.assign(player, { distance: 1500, lateral: -2.05, speed: player.car.maxSpeed, gear: player.car.gears });
    Object.assign(rival, { distance: 680, lateral: 2.05, speed: rival.car.maxSpeed, gear: rival.car.gears });
    model.reset([player, rival], traffic);
    session.driveRival(pedal);
    let peak = rival.speed;
    for (let i = 0; i < 33 / STEP; i++) {
      session.step(pedal, STEP);
      peak = Math.max(peak, rival.speed);
    }
    assert.equal(model.debug(1).respawns, 0);
    return { gap: player.distance - rival.distance, peak };
  };
  const off = run('off');
  const on = run('battle');
  assert.ok(on.peak > off.peak + 18 && on.gap < off.gap - 125, JSON.stringify({ off, on }));
});

test('a drift specialist can slide into a clear lane while passing slow traffic', () => {
  const traffic = placed([{ distance: 363, lateral: 2.05, speed: 70 }]);
  const { hits, drifted, furthestPastTraffic } = solo('bassline', traffic, { distance: 300, lateral: 2.05, speed: 190 }, 4);
  assert.deepEqual(hits, tally());
  assert.ok(drifted && furthestPastTraffic > 10, 'the rival drifted and cleared the slow car');
});

test('the rival gets out of the way of an oncoming car', () => {
  const traffic = placed([{ distance: 900, lateral: -2.05, speed: 100, direction: -1 }]);
  const { hits, state } = solo('trouble-double', traffic, { distance: 300, lateral: -2.05, speed: 200 }, 6, [-6.15, -2.05]);
  assert.deepEqual(hits, tally());
  assert.ok(state.lateral > 0, 'back on its own side');
});

test('the rival tucks into the slipstream and goes past its top speed', () => {
  const profile = rivalById('nana-f');
  const states = [0, 1].map(i => rivalState(profile.id, 1 + i, { distance: i ? 400 : 419.4, lateral: 2.05, speed: 220 }));
  const traffic = createTraffic(1, 0);
  const model = modelFor(STRAIGHT);
  model.reset(states, traffic);
  const drivers = [createDriver(profile, 3), createDriver(profile, 4)];
  let draft = 0;
  let over = -Infinity;
  for (let i = 0; i < 14 / STEP; i++) {
    const inputs = states.map((s, k) => aiStep(drivers[k], { self: s, other: states[1 - k], traffic: traffic.cars, track: STRAIGHT, handling: getHandling(s.car.id), mode: 'duel', duelMeters: 1000 }, STEP).input);
    model.step(states, traffic, inputs, STEP);
    draft = Math.max(draft, states[1].draft);
    over = Math.max(over, states[1].speed - states[1].car.maxSpeed);
  }
  assert.ok(draft > 0.5, `drafting (${draft.toFixed(2)})`);
  assert.ok(over > 3, `faster than its own top speed (${over.toFixed(1)} km/h over)`);
});

function pair(a: { distance: number; lateral: number; speed: number }, b: { distance: number; lateral: number; speed: number }, inputs: [GameInput, GameInput], seconds: number, track = STRAIGHT) {
  const states = [a, b].map((at, i) => {
    const state = createGame('458', 'auto', 1 + i, 0, undefined, false, { rules: i ? 'ai' : 'battle' });
    state.speed = at.speed;
    state.gear = 4;
    state.rpm = getRpm(state);
    state.distance = at.distance;
    state.lateral = at.lateral;
    return state;
  });
  const traffic = createTraffic(1, 0);
  const model = modelFor(track);
  model.reset(states, traffic);
  const contacts: CarContact[] = [];
  const hits = [tally(), tally()];
  const blame: number[][] = [[], []];
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const out = model.step(states, traffic, inputs, STEP);
    contacts.push(...out.contacts);
    out.events.forEach((events, k) => {
      count(hits[k], events);
      for (const event of events) if (event.type === 'collision' && event.kind === 'car') blame[k].push(event.blame ?? 1);
    });
  }
  return { states, contacts, hits, blame };
}

test('car-to-car contact: the car that swerves takes the blame, the other is pushed aside', () => {
  const { states, contacts, blame } = pair({ distance: 300, lateral: -1.3, speed: 120 }, { distance: 300, lateral: 1.3, speed: 120 },
    [{ throttle: 0.5, brake: 0, steer: 0.6, handbrake: false }, { throttle: 0.5, brake: 0, steer: 0, handbrake: false }], 1.5);
  assert.ok(contacts.length >= 1);
  assert.ok(contacts[0].blame[0] > 0.7, `blame ${contacts[0].blame[0].toFixed(2)}`);
  assert.ok(contacts[0].severity >= 0.25 && contacts[0].severity <= 1.6);
  assert.ok(blame[0][0] > 0.7 && blame[1][0] < 0.3, 'each car gets its own share');
  assert.ok(states[1].lateral > 2.3, 'the victim was shoved');
  assert.ok(Number.isFinite(contacts[0].x) && Number.isFinite(contacts[0].z));
});

test('car-to-car contact: running into the back of the other car is the trailing car\'s fault', () => {
  const { contacts } = pair({ distance: 290, lateral: 0, speed: 170 }, { distance: 300, lateral: 0, speed: 100 },
    [{ throttle: 1, brake: 0, steer: 0, handbrake: false }, { throttle: 0.3, brake: 0, steer: 0, handbrake: false }], 1.5);
  assert.ok(contacts.length >= 1);
  assert.ok(contacts[0].blame[0] > 0.8);
  assert.ok(contacts[0].severity > 1);
});

test('each car meets its own guard rails, even far from the other', () => {
  const { hits } = pair({ distance: 300, lateral: 0, speed: 120 }, { distance: 2500, lateral: 0, speed: 150 },
    [{ throttle: 0.5, brake: 0, steer: 0, handbrake: false }, { throttle: 0.5, brake: 0, steer: 1, handbrake: false }], 3);
  assert.ok(hits[1].wall >= 1);
  assert.equal(hits[0].wall, 0);
});

test('a high-speed rail impact loses meaningful speed in the rigid body, and a shallow scrape loses less', t => {
  const model = modelFor(STRAIGHT);
  const input = { throttle: 1, brake: 0, steer: 0, handbrake: false };
  const run = (angle: number, rules: 'battle' | 'ai' = 'battle') => {
    const state = createGame('458', 'auto', 1, 0, undefined, true, { rules });
    Object.assign(state, { distance: 350, lateral: RAIL_FACE - 1.42, speed: 290, gear: 5, yawOffset: angle });
    const traffic = createTraffic(1, 0);
    model.reset([state], traffic, [{ courseOffset: angle }]);
    for (let i = 0; i < 100; i++) {
      const before = state.speed;
      const out = model.step([state], traffic, [input], STEP);
      if (!state.scraping && !out.events[0].some(event => event.kind === 'wall')) continue;
      const after = state.speed;
      model.step([state], traffic, [input], STEP);
      assert.ok(state.speed < after + 2, 'the loss survives the next simulation step');
      return before - after;
    }
    assert.fail('the car should reach the guardrail');
  };
  const crash = run(.17);
  const scrape = run(.018);
  assert.ok(Math.abs(run(.17, 'ai') - crash) < 0.5, 'the rival loses as much speed as the player in the same impact');
  assert.ok(Math.abs(run(.018, 'ai') - scrape) < 0.5, 'the rival scrapes under the same rules');
  t.diagnostic(`290 km/h entry: sharp contact lost ${crash.toFixed(1)} km/h, scrape lost ${scrape.toFixed(1)} km/h`);
  assert.ok(crash > 48, `sharp contact should take at least 48 km/h, lost ${crash}`);
  assert.ok(scrape >= 4 && scrape < crash * 0.4, `shallow contact should take a smaller share, lost ${scrape}`);
});

test('shallow guardrail contacts accumulate extra acceleration alongside impact and distance boosts', async () => {
  const { createBattleSession } = await import('../src/battle/session.ts');
  const model = modelFor(STRAIGHT);
  const traffic = createTraffic(1, 0);
  const player = createGame('458', 'auto', 11, 0, undefined, true, { rules: 'battle' });
  const rival = createGame('458', 'auto', 12, 0, undefined, true, { rules: 'ai' });
  const pedal = { throttle: 1, brake: 0, steer: 0, handbrake: false };
  Object.assign(player, { distance: 650, lateral: -2.05, speed: 290, gear: 5 });
  Object.assign(rival, { distance: 440, lateral: 2.05, speed: 150, gear: 4 });
  model.reset([player, rival], traffic);
  const session = createBattleSession(model, player, rival, traffic, STRAIGHT, getHandling(rival.car.id), {
    rule: 'grid', rival: rivalById('blue-chip'), oncoming: [], seed: 5, boost: 'battle',
  });
  session.driveRival(pedal);
  session.go();

  function drive(seconds: number) {
    for (let tick = 0; tick < Math.round(seconds / STEP); tick++) session.step(pedal, STEP);
  }

  function contact(angle: number) {
    Object.assign(player, { lateral: RAIL_FACE - 1.42, speed: 290, gear: 5, yawOffset: angle });
    model.reset([player, rival], traffic, [{ courseOffset: angle }, {}]);
    for (let tick = 0; tick < 100; tick++) {
      const frame = session.step(pedal, STEP);
      if (player.railContact) return frame.player.some(event => event.type === 'collision' && event.kind === 'wall');
    }
    assert.fail('the player should reach the guardrail');
  }

  function clearRail() {
    Object.assign(player, { lateral: -2.05, yawOffset: 0 });
    model.reset([player, rival], traffic);
    drive(0.24);
  }

  drive(6);
  assert.equal(contact(0.018), false, 'the first graze has no collision event');
  const firstScrape = session.railScrapeBoost;
  assert.ok(firstScrape > 0 && firstScrape < 0.01);
  assert.equal(session.impactBoost, 0);
  clearRail();
  assert.ok(session.railScrapeBoost < firstScrape && session.railScrapeBoost > 0);
  assert.equal(contact(0.018), false, 'a second light touch stacks with the first');
  assert.ok(session.railScrapeBoost > firstScrape);

  clearRail();
  const beforeImpact = session.railScrapeBoost;
  assert.equal(contact(0.17), true, 'a sharper contact remains a collision');
  const impact = session.impactBoost;
  assert.ok(impact > firstScrape);
  assert.ok(session.railScrapeBoost <= beforeImpact, 'the impact does not also count as a fresh graze');
  session.step(pedal, STEP);
  assert.ok(session.band.rival.accel > 1, 'the existing distance boost is active');
  assert.ok(rival.perf!.accel > session.band.rival.accel + impact, 'all three contributions reach the rival engine');
});

/** Two rivals racing each other on the coast in rush-hour traffic. */
function coastDuel(seed: number, seconds: number, ids: [string, string]) {
  const states = ids.map((id, i) => rivalState(id, seed + i, { distance: 300 + i * 12, lateral: i ? 2.05 : 6.15, speed: 140 }));
  const traffic = createTraffic(seed * 7 + 3, COURSES[2].traffic);
  const model = modelFor(ROSSO_TRACK);
  model.reset(states, traffic);
  const drivers: AiDriver[] = ids.map((id, i) => createDriver(rivalById(id), seed * 31 + i));
  const start = states.map(s => s.distance);
  const hits = [tally(), tally()];
  let finite = true;
  let multiplier = 0;
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const inputs = states.map((s, k) => aiStep(drivers[k], { self: s, other: states[1 - k], traffic: traffic.cars, track: ROSSO_TRACK, handling: getHandling(s.car.id), mode: 'duel', duelMeters: s.distance - start[k] }, STEP).input);
    const out = model.step(states, traffic, inputs, STEP);
    out.events.forEach((events, k) => count(hits[k], events));
    for (const s of states) {
      if (!Number.isFinite(s.distance) || !Number.isFinite(s.lateral) || !Number.isFinite(s.speed)) finite = false;
      if (s.drifting) multiplier = Math.max(multiplier, s.multiplier);
    }
  }
  return { states, drivers, hits, finite, multiplier, km: states.map((s, k) => (s.distance - start[k]) / 1000) };
}

test('two rivals duel on the coast in traffic: fast, rarely hitting anything, drifting on four wheels', () => {
  const total = { km: 0, traffic: 0, wall: 0, respawn: 0, drifts: 0, leans: 0 };
  let multiplier = 0;
  for (const seed of [1, 2, 3]) {
    const run = coastDuel(seed, 45, ['trouble-double', 'agent-nitro']);
    assert.ok(run.finite, `seed ${seed}: no NaN`);
    run.states.forEach((_, k) => {
      total.km += run.km[k];
      total.traffic += run.hits[k].traffic;
      total.wall += run.hits[k].wall;
      total.respawn += run.hits[k].respawn;
      total.drifts += run.drivers[k].stats.drifts;
      total.leans += run.drivers[k].stats.leans;
    });
    multiplier = Math.max(multiplier, run.multiplier);
  }
  const avg = total.km / (6 * 45) * 3600;
  assert.ok(avg > 170, `average ${avg.toFixed(0)} km/h`);
  assert.ok(total.traffic / total.km < 0.5, `${(total.traffic / total.km).toFixed(2)} traffic hits per km`);
  assert.ok(total.wall <= 1 && total.respawn <= 1, JSON.stringify(total));
  assert.ok(total.drifts >= 2, `drifts ${total.drifts}, best multiplier ${multiplier}`);
  assert.equal(total.leans, 0);
});

test('the duel is deterministic', () => {
  const a = coastDuel(5, 12, ['mike-777', 'nana-f']);
  const b = coastDuel(5, 12, ['mike-777', 'nana-f']);
  assert.deepEqual(a.states.map(s => [s.distance, s.lateral, s.speed]), b.states.map(s => [s.distance, s.lateral, s.speed]));
  assert.deepEqual(a.drivers.map(d => d.stats), b.drivers.map(d => d.stats));
});

test('Rapier duel catch-up closes more of the gap, and shadow preserves the OFF trajectory', async t => {
  const { createBattleSession } = await import('../src/battle/session.ts');
  const profile = rivalById('blue-chip');
  const pedal = { throttle: 0.75, brake: 0, steer: 0, handbrake: false };
  const run = (boost: 'off' | 'shadow' | 'battle') => {
    const player = createGame('458', 'auto', 11, 0, undefined, true, { rules: 'battle' });
    const rival = createGame('458', 'auto', 12, 0, undefined, true, { rules: 'ai' });
    Object.assign(player, { distance: 400, lateral: -2.05, gear: 4, speed: 150 });
    Object.assign(rival, { distance: 400, lateral: 2.05, gear: 4, speed: 150 });
    const traffic = createTraffic(4, 0);
    const model = modelFor(STRAIGHT);
    model.reset([player, rival], traffic);
    const session = createBattleSession(model, player, rival, traffic, STRAIGHT, getHandling(rival.car.id), {
      rule: 'grid', rival: profile, oncoming: [], seed: 5, boost,
    });
    session.driveRival(pedal);
    session.go();
    session.setGap(250);
    let maxBoost = 1;
    let maxTop = 1;
    let maxRequest = 1;
    let meanGap = 0;
    const count = 16 / STEP;
    for (let tick = 0; tick < count; tick++) {
      session.step(pedal, STEP);
      maxBoost = Math.max(maxBoost, player.perf!.accel);
      maxTop = Math.max(maxTop, player.perf!.top);
      maxRequest = Math.max(maxRequest, session.band.player.accel);
      meanGap += (rival.distance - player.distance) / count;
      assert.equal(player.perf?.grip, 1);
      assert.equal(rival.perf?.accel, 1);
      assert.equal(rival.perf?.top, 1);
    }
    const gap = rival.distance - player.distance;
    session.clearBoost();
    assert.equal(player.perf?.accel, 1);
    assert.equal(player.perf?.top, 1);
    assert.equal(rival.distance - player.distance, gap);
    return { gap, meanGap, speeds: [player.speed, rival.speed], maxBoost, maxTop, maxRequest };
  };
  const off = run('off');
  const shadow = run('shadow');
  const enabled = run('battle');
  assert.equal(shadow.maxBoost, 1);
  assert.equal(shadow.maxTop, 1);
  assert.equal(off.maxTop, 1);
  assert.equal(shadow.gap, off.gap);
  assert.deepEqual(shadow.speeds, off.speeds);
  assert.ok(shadow.maxRequest > 1);
  assert.ok(enabled.maxBoost > 1 && enabled.maxBoost <= 1.25);
  assert.ok(enabled.maxTop > 1 && enabled.maxTop <= 1.03);
  assert.ok(enabled.gap > 0 && enabled.gap < off.gap - 8 && enabled.meanGap < off.meanGap - 2, JSON.stringify({ off, enabled }));
  t.diagnostic(`Mean gap ${off.meanGap.toFixed(1)} m OFF vs ${enabled.meanGap.toFixed(1)} m ON; gap at 16 s ${off.gap.toFixed(1)} m vs ${enabled.gap.toFixed(1)} m`);
});

test('an assisted rival gains ground before the finish and returns to natural speed as the final lock takes effect', async t => {
  const { createBattleSession } = await import('../src/battle/session.ts');
  const profile = rivalById('blue-chip');
  const track = createTrack({ heading: () => 0, elevation: () => 0, start: -200, end: TOTAL_DISTANCE + 100 });
  const throttle = { throttle: 1, brake: 0, steer: 0, handbrake: false };
  const run = (boost: 'off' | 'battle') => {
    const player = createGame('458', 'auto', 11, 0, undefined, true, { rules: 'battle' });
    const rival = createGame('458', 'auto', 12, 0, undefined, true, { rules: 'ai' });
    const model = modelFor(track);
    const traffic = createTraffic(4, 0);
    model.reset([player, rival], traffic);
    const session = createBattleSession(model, player, rival, traffic, track, getHandling(rival.car.id), {
      rule: 'race', rival: profile, oncoming: [], seed: 5, boost,
    });
    session.go();
    const finish = session.battle!.finish;
    Object.assign(player, { distance: finish - 2650, lateral: -2.05, speed: 325, gear: 7 });
    Object.assign(rival, { distance: player.distance - 280, lateral: 2.05, speed: 325, gear: 7 });
    model.place(0, player);
    model.place(1, rival);
    session.driveRival(throttle);
    let peak = rival.speed;
    let maxApproach = 1;
    let locked = 0;
    for (let tick = 0; !session.battle!.outcome && tick < 35 / STEP; tick++) {
      const before = rival.speed;
      session.step(throttle, STEP);
      peak = Math.max(peak, rival.speed);
      if (session.band.finalScale > 0 && session.band.finalScale < 1) maxApproach = Math.max(maxApproach, rival.perf!.top);
      if (session.band.finalScale === 0) {
        locked += STEP;
        assert.equal(rival.perf!.top, 1);
        assert.equal(rival.perf!.accel, 1);
        assert.ok(rival.speed >= before - .25, 'the ceiling recedes without a snap in speed');
      }
    }
    assert.deepEqual(session.battle!.outcome, { winner: 0, reason: 'goal' });
    assert.equal(rival.perf?.top, 1);
    return { gap: player.distance - rival.distance, peak, maxApproach, locked };
  };
  const off = run('off');
  const on = run('battle');
  assert.ok(on.peak > off.peak + 2 && on.gap < off.gap - 12, JSON.stringify({ off, on }));
  assert.ok(on.maxApproach > 1 && on.locked >= 4.8 && on.locked <= 5.1, JSON.stringify(on));
  t.diagnostic(`Gap at finish ${off.gap.toFixed(1)} m OFF vs ${on.gap.toFixed(1)} m ON; rival peak ${on.peak.toFixed(1)} km/h`);
});

test('holding only the brake on the grid disables catch-up for this duel', async () => {
  const { createBattleSession } = await import('../src/battle/session.ts');
  const profile = rivalById('trouble-double');
  const setup = { rule: 'grid', rival: profile, oncoming: [], seed: 5, boost: 'battle' } as const;
  const create = () => {
    const player = createGame('458', 'auto', 1);
    const rival = rivalState(profile.id, 2, { distance: player.distance, lateral: LANES[3], speed: 0 });
    const traffic = createTraffic(3, 0);
    const model = modelFor(STRAIGHT);
    model.reset([player, rival], traffic);
    return createBattleSession(model, player, rival, traffic, STRAIGHT, getHandling(rival.car.id), setup);
  };
  const session = create();
  const hold = (input: GameInput, ticks: number) => {
    for (let i = 0; i < ticks; i++) session.holdBrakeForNoBoost(input, STEP);
  };
  hold(BRAKE, 50);
  hold({ ...BRAKE, throttle: 1 }, 100);
  hold(BRAKE, 50);
  assert.equal(session.boost, 'battle', 'a tap and holding both pedals do not disable boost');
  hold(BRAKE, 45);
  session.go();
  session.step({ ...BRAKE, brake: 0, throttle: 1 }, STEP);
  assert.equal(session.boost, 'off');
  assert.equal(session.band.rival.accel, 1);
  assert.equal(session.setup.boost, 'battle');

  const next = create();
  next.go();
  for (let i = 0; i < 100; i++) next.holdBrakeForNoBoost(BRAKE, STEP);
  assert.equal(next.boost, 'battle', 'braking during the race cannot change its rules');
});

test('a whole session (R212): side by side on the grid, nothing moves until the green, then the duel from the line', async () => {
  const { createBattleSession, gridLanes, placeOnGrid } = await import('../src/battle/session.ts');
  const { PHASE } = await import('../src/battle/phase.ts');
  // PAPER LANTERN drives a manual gearbox: the AI must shift by itself (it never did before R212).
  const profile = { ...rivalById('rd-02'), transmission: 'manual' as const };
  assert.equal(profile.transmission, 'manual');
  const player = createGame('458', 'auto', 11, 0, undefined, true, { rules: 'battle' });
  const rival = createGame(profile.carId, profile.transmission, 12, 0, undefined, true, { rules: 'ai', car: rivalCar(profile) });
  player.distance = 400;
  const slots = gridLanes(LANES, []);
  placeOnGrid(player, rival, slots);
  const traffic = createTraffic(4, 0);
  const model = modelFor(ROSSO_TRACK);
  model.reset([player, rival], traffic);
  const session = createBattleSession(model, player, rival, traffic, ROSSO_TRACK, getHandling(rival.car.id), {
    rule: 'grid', rival: profile, oncoming: [], seed: 5,
  });
  assert.equal(session.phase.phase, 'grid');
  assert.ok(Math.abs(rival.distance - player.distance) < 1e-3, 'level at the line');
  const line = player.distance;
  assert.ok(Math.abs(rival.lateral - player.lateral) > 3, 'in the next lane');
  assert.equal(player.speed + rival.speed, 0);
  assert.equal(player.gear + rival.gear, 2);
  const seen: string[] = [];
  const drive = (seconds: number, throttle = 1) => {
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      // Hold the lane: a light correction toward it keeps the player off the rails.
      const steer = clamp((slots.player - player.lateral) * 0.08, -0.3, 0.3);
      const out = session.step({ throttle, brake: 0, steer, handbrake: false }, STEP);
      for (const event of out.phase) seen.push(event.type);
      if (session.phase.phase === 'grid') assert.equal(out.rivalInput.throttle, 0);
    }
  };
  // The start lights: full throttle on the grid moves nobody, and there is no duel yet.
  drive(1);
  assert.equal(player.distance, line);
  assert.ok(Math.abs(rival.distance - line) < 1e-3);
  assert.equal(session.battle, null);
  // The green: each car launches from the revs it holds.
  player.rpm = 0.655 * player.car.redline;
  rival.rpm = 0.5 * rival.car.redline;
  assert.equal(applyLaunch(player), 'perfect');
  assert.equal(applyLaunch(rival), 'good');
  session.go();
  assert.equal(session.phase.phase, 'duel');
  assert.equal(session.battle!.start, line);
  assert.equal(session.battle!.finish, TOTAL_DISTANCE);
  drive(7);
  assert.ok(Number.isFinite(rival.distance) && rival.distance > line + 80, `the rival races (${(rival.distance - line).toFixed(0)} m)`);
  assert.ok(rival.gear >= 3, `the rival shifted up by itself (gear ${rival.gear}, ${rival.speed.toFixed(0)} km/h)`);
  assert.ok(player.distance > line + 80);
  Object.assign(player, { distance: TOTAL_DISTANCE - 1, speed: 100, gear: 3 });
  model.place(0, player);
  drive(0.3);
  assert.deepEqual(session.battle!.outcome, { winner: 0, reason: 'goal' });
  assert.equal(session.phase.phase, 'result');
  drive(PHASE.resultHold + 0.2);
  assert.ok(seen.includes('result-ready'));
});
