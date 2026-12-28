import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CARS, carTitle, createGame, engineSoundOf, getRpm, shiftGear, type GameEvent } from '../src/game';
import { TRAFFIC_CARS } from '../src/trafficFleet';
import { createTraffic } from '../src/traffic';
import { getHandling } from '../src/physics/handling';
import { ENGINE_PROFILES } from '../src/audio/engine';
import { STYLE_RANKS, createSkillChain, stepSkills } from '../src/skills';
import { initPhysics } from '../src/physics/rapier';
import { createRapierModel } from '../src/physics/vehicle';
import { createTrack } from '../src/track';
import { vehicleEditions, vehicleOptions, vehicleSkins } from '../src/content/vehicleSetup';
import { paintChoices } from '../src/paints';

const DIST = path.resolve(import.meta.dirname, '..', 'dist');
const SOURCE = path.resolve(import.meta.dirname, '..', 'source-assets/procedural-cars/vehicles');
function glbMetadata(file: string) {
  const bytes = fs.readFileSync(file);
  const length = bytes.readUInt32LE(12);
  return JSON.parse(bytes.subarray(20, 20 + length).toString('utf8')) as {
    nodes: { name?: string; mesh?: number; translation?: number[] }[];
    scene?: number;
    scenes: { extras?: { trafficRefined?: boolean } }[];
    materials: { name?: string; alphaMode?: string }[];
    meshes: { primitives: { material?: number; attributes: { POSITION: number; NORMAL?: number } }[] }[];
    accessors: { count: number; min: number[]; max: number[] }[];
  };
}

function glbNodeNames(file: string): string[] {
  return (glbMetadata(file).nodes ?? []).map(node => node.name ?? '');
}

test('the best style rank of the race survives the chain being lost', () => {
  const state = createGame('458', 'manual', 7);
  state.speed = 180;
  state.drifting = true;
  state.slip = 0.6;
  const chain = createSkillChain();
  assert.equal(chain.bestRank, -1);
  const kinds = ['brake', 'downshift', 'flick', 'button'] as const;
  for (let i = 0; i < 16; i++) {
    state.driftEntryKind = kinds[i % kinds.length];
    stepSkills(chain, state, null, [i % 2 ? { type: 'drift-transfer' } : { type: 'drift-start' }], 1 / 120);
    for (let t = 0; t < 0.5; t += 1 / 120) stepSkills(chain, state, null, [], 1 / 120);
  }
  const reached = chain.rank;
  assert.ok(reached >= 2, `rank ${reached}`);
  assert.equal(chain.bestRank, reached);
  const crash: GameEvent = { type: 'collision', message: 'x' };
  stepSkills(chain, state, null, [crash], 1 / 120);
  assert.ok(chain.rank < reached, `rank after crash ${chain.rank}`);
  assert.equal(chain.bestRank, reached);
  assert.ok(chain.bestRank < STYLE_RANKS.length);
});


test('the twelve Hot Wheels models are available in the garage', () => {
  assert.deepEqual(CARS.map(car => car.id), ['anthracite', 'bassline', 'bone-shaker', 'deora-ii', 'rd-02', 'rivited', 'twin-mill',
    'celero-gt', 'chicane', 'hollowback', 'porsche-917-rsai', 'power-rage']);
  for (const car of CARS) {
    assert.equal(car.brand, 'Hot Wheels');
    assert.equal(car.modelPath, 'cars/' + car.id + '.js');
    assert.equal(car.procedural, true);
    assert.ok(fs.existsSync(path.join(SOURCE, car.id, 'src/car.ts')), car.id);
    assert.ok(ENGINE_PROFILES[engineSoundOf(car.id)], car.id);
    assert.ok(getHandling(car.id).wheelbase > 2, car.id);
    assert.equal(car.gears - 1, car.shiftSpeeds.length, car.id);
    assert.ok(car.shiftSpeeds.every((v, i, shifts) => !i || v > shifts[i - 1]), car.id);
  }
  assert.equal(carTitle(CARS[3]), 'Hot Wheels Deora II');
});

test('the Hot Wheels skins and customization are available for the retained models', () => {
  const authored: Record<string, string[]> = {
    anthracite: ['veil', 'solar'], bassline: ['pulse', 'apex'], 'bone-shaker': ['maniacs', 'teku'], 'deora-ii': ['teku', 'sunset'],
    'rd-02': ['ion', 'ember'], rivited: ['inferno', 'glacier'], 'twin-mill': ['teku', 'metal'],
    'celero-gt': ['teku', 'apex'], chicane: ['team', 'sakura'], hollowback: ['pulse', 'rally'], 'porsche-917-rsai': ['gulf', 'hippie'],
    'power-rage': ['pulse', 'carbon'],
  };
  for (const car of CARS) {
    const [original, ...skins] = vehicleSkins(car.id);
    assert.equal(original.id, 'original');
    assert.deepEqual(skins.map(skin => skin.id), authored[car.id]);
    assert.ok(skins.every(skin => skin.fixedPaint));
    assert.ok(vehicleOptions(car.id).some(option => option.id === 'wing'));
    assert.ok(vehicleEditions(car.id).some(edition => edition.id === 'display'));
  }
});

test('all cars reach their last gear and stay within the arcade calibration', async () => {
  const physics = await initPhysics();
  const line = createTrack({ heading: () => 0, elevation: () => 0, start: -200, end: 4500 });
  const curve = createTrack({ heading: d => -.003 * Math.max(0, d), elevation: () => 0, start: -200, end: 1200 });
  const straight = createRapierModel(physics, line);
  const corner = createRapierModel(physics, curve);
  const times: number[] = [];
  const distances: number[] = [];
  for (const car of CARS) {
    for (const transmission of ['auto', 'manual'] as const) {
      const traffic = createTraffic(123, 0);
      const state = createGame(car.id, transmission, 123, 0, undefined, true);
      straight.reset(state, traffic);
      let time = 0;
      for (let step = 0; step < 3600; step++) {
        if (transmission === 'manual' && state.rpm >= car.shiftRpm && state.gear < car.gears) shiftGear(state, 1);
        straight.step(state, traffic, { throttle: 1, brake: 0, steer: 0, handbrake: false });
        if (!time && state.speed >= 200) time = (step + 1) / 120;
      }
      assert.ok(time > 0 && state.speed >= 310 && state.speed <= 324.01, car.id);
      assert.equal(state.gear, car.gears, car.id);
      times.push(time);
    }
    const traffic = createTraffic(123, 0);
    const state = createGame(car.id, 'manual', 123, 0, undefined, true);
    state.distance = 80;
    state.speed = 150;
    state.gear = 3;
    state.rpm = getRpm(state);
    corner.reset(state, traffic);
    for (let step = 0; step < 360; step++) {
      const steer = Math.max(-1, Math.min(1, -.22 - state.lateral * .08 + state.yawOffset * 1.5));
      const events = corner.step(state, traffic, { throttle: .4, brake: 0, steer, handbrake: false });
      assert.ok(events.every(event => event.type !== 'collision'), car.id);
    }
    distances.push(state.distance - 80);
  }
  for (const measures of [times, distances]) {
    measures.sort((a, b) => a - b);
    const median = (measures[Math.floor((measures.length - 1) / 2)] + measures[Math.floor(measures.length / 2)]) / 2;
    assert.ok(measures.every(value => Math.abs(value / median - 1) <= .05), JSON.stringify(measures));
  }
});
