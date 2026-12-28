import assert from 'node:assert/strict';
import test from 'node:test';
import { CARS, createGame, getRpm, type GameEvent, type GameInput, type GameState } from '../src/game.ts';
import { createTrack } from '../src/track.ts';
import { createTraffic, type TrafficState } from '../src/traffic.ts';
import { initPhysics } from '../src/physics/rapier.ts';
import { createRapierModel } from '../src/physics/vehicle.ts';

const R = await initPhysics();
const STEP = 1 / 120;
const IDLE: GameInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const STRAIGHT = createTrack({ heading: () => 0, elevation: () => 0, start: -200, end: 6200 });
const model = createRapierModel(R, STRAIGHT);

function trafficAhead(distance: number, lateral: number, speed: number): TrafficState {
  const traffic = createTraffic(3, 1);
  const car = traffic.cars[0];
  car.distance = car.previousDistance = distance;
  car.lateral = lateral;
  car.speed = speed;
  car.previousDelta = distance;
  return traffic;
}

function scenario(options: { car?: string; speed?: number; gear?: number; lateral?: number; traffic?: TrafficState }) {
  const state: GameState = createGame(options.car ?? '458', 'manual', 5);
  state.speed = options.speed ?? 200;
  state.gear = options.gear ?? 5;
  state.rpm = getRpm(state);
  state.distance = 100;
  state.lateral = options.lateral ?? 0;
  const traffic = options.traffic ?? trafficAhead(4000, 6, 0);
  model.reset(state, traffic);
  const run = (seconds: number, input: GameInput) => {
    const events: GameEvent[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) events.push(...model.step(state, traffic, input));
    return events;
  };
  return { state, traffic, run };
}

test('retired lean inputs cannot alter the vehicle at speed', () => {
  const physics = (input: GameInput) => {
    const { state, run } = scenario({ traffic: createTraffic(3, 0) });
    const events = run(1.5, input);
    assert.equal(state.twoWheel.phase, 'normal');
    assert.equal(events.some(event => event.type.startsWith('two-wheel')), false);
    return [state.speed, state.lateral, state.distance];
  };
  const driving = { ...IDLE, throttle: .55 };
  assert.deepEqual(physics({ ...driving, lean: true, leanDirection: 1 }), physics(driving));
  assert.deepEqual(physics({ ...driving, lean: true, leanDirection: -1 }), physics(driving));
});
