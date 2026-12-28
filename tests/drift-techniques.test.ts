import assert from 'node:assert/strict';
import test from 'node:test';
import { BRAKE_TAP_MAX, CARS, createGame, getRpm, shiftGear, stepGame } from '../src/game.ts';
import { shiftTiming } from '../src/shiftTiming';
import type { GameEvent, GameInput, GameState } from '../src/game.ts';

const STEP = 1 / 120;
const ROAD = { curvature: 0, halfWidth: 8.2 };
const IDLE: GameInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };

function cruising(transmission: 'manual' | 'auto' = 'manual', speed = 140, gear = 3): GameState {
  const state = createGame('458', transmission, 11);
  state.speed = speed;
  state.gear = gear;
  state.rpm = getRpm(state);
  return state;
}

function run(state: GameState, seconds: number, input: GameInput): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) events.push(...stepGame(state, input, STEP, ROAD));
  return events;
}

test('every car has its own shift time and the engine uses the profile during an upshift and a downshift', () => {
  const times = CARS.map(shiftTiming);
  assert.equal(new Set(times.map(({ up, down }) => `${up}/${down}`)).size, CARS.length);
  const old = createGame('deora-ii', 'manual', 11);
  const fast = createGame('rd-02', 'manual', 11);
  for (const state of [old, fast]) {
    state.speed = state.car.shiftSpeeds[0];
    assert.ok(shiftGear(state, 1));
    assert.equal(state.shiftCut, shiftTiming(state.car).up);
    while (state.shiftCooldown > 0) stepGame(state, { ...IDLE, throttle: 0.5 }, STEP, ROAD);
    assert.ok(shiftGear(state, -1));
    assert.equal(state.shiftCut, shiftTiming(state.car).down);
  }
  assert.notEqual(shiftTiming(fast.car).up, shiftTiming(old.car).up);
});

test('shift flick: down then straight back up within 0.45 s throws a drift with no speed penalty', () => {
  const state = cruising('manual', 140, 4);
  const startGear = state.gear;
  run(state, 0.1, { ...IDLE, steer: 0.7 });
  shiftGear(state, -1);
  run(state, 0.3, { ...IDLE, steer: 0.7 });
  const speedBefore = state.speed;
  const event = shiftGear(state, 1);
  assert.equal(event?.message, 'TROCA RÁPIDA');
  const events = run(state, 0.4, { ...IDLE, steer: 0.7 });
  assert.equal(state.drifting, true);
  assert.equal(state.driftEntryKind, 'flick');
  assert.ok(events.some(e => e.type === 'drift-start' && e.message === 'SHIFT DRIFT'));
  assert.ok(Math.abs(state.slip) * 180 / Math.PI > 15);
  assert.equal(state.gear, startGear);
  assert.ok(state.speed > speedBefore - 8, `speed ${speedBefore} → ${state.speed}`);
  assert.notEqual(state.shiftFeedback, 'TROCA ANTECIPADA');
  assert.notEqual(state.shiftFeedback, 'REDUÇÃO ALTA');
});

test('a quick Q→E works inside the normal shift cooldown', () => {
  const state = cruising('manual', 150, 4);
  shiftGear(state, -1);
  run(state, 0.05, { ...IDLE, steer: 0.6 });
  assert.ok(shiftGear(state, 1), 'flick upshift must not be blocked by the 0.18 s cooldown');
  run(state, 0.05, { ...IDLE, steer: 0.6 });
  assert.equal(state.drifting, true);
});

test('a slow down-up (0.6 s) is not a flick; the deferred over-rev engine brake still applies', () => {
  const state = cruising('manual', 280, 6);
  shiftGear(state, -1);
  run(state, 0.3, { ...IDLE, steer: 0.6 });
  const beforeBrake = state.speed;
  assert.ok(beforeBrake > 270, 'no engine braking while the flick is still possible');
  run(state, 0.3, { ...IDLE, steer: 0.6 });
  assert.ok(shiftGear(state, 1), 'a late upshift is a normal shift');
  assert.equal(state.drifting, false, 'no throttle, no flick: no drift');
  assert.ok(state.speed < beforeBrake - 8, `deferred engine brake applied (${state.speed})`);
});

test('downshift + throttle while steering still enters (0.75 s window)', () => {
  const state = cruising('manual', 160, 4);
  shiftGear(state, -1);
  run(state, 0.3, { ...IDLE, steer: -0.6 });
  run(state, 0.05, { ...IDLE, throttle: 1, steer: -0.6 });
  assert.equal(state.drifting, true);
  assert.equal(state.driftEntryKind, 'downshift');
  assert.ok(state.slip < 0);
});

test('automatic gearbox never arms the flick', () => {
  const state = cruising('auto', 150, 4);
  shiftGear(state, -1);
  assert.equal(state.flickWindow, 0);
});

test('brake tap with the throttle pinned throws the car on the tap itself', () => {
  const state = cruising();
  const events = stepGame(state, { throttle: 1, brake: 1, steer: 0.6, handbrake: false }, STEP, ROAD);
  assert.equal(state.drifting, true);
  assert.equal(state.driftEntryKind, 'brake');
  assert.ok(events.some(e => e.type === 'drift-start'));
});

test('holding the brake beyond the tap limit is braking, not a drift entry', () => {
  const state = cruising('manual', 160, 3);
  run(state, BRAKE_TAP_MAX + 0.1, { ...IDLE, brake: 1, steer: 0.6 });
  run(state, 0.1, { ...IDLE, throttle: 1, steer: 0.6 });
  assert.equal(state.drifting, false);
  const tapped = cruising('manual', 160, 3);
  run(tapped, 0.1, { ...IDLE, brake: 1, steer: 0.6 });
  run(tapped, 0.05, { ...IDLE, throttle: 1, steer: 0.6 });
  assert.equal(tapped.drifting, true, 'a short tap followed by throttle drifts');
});

test('a new trigger toward the other side transfers the drift and keeps the combo', () => {
  const state = cruising('manual', 170, 4);
  stepGame(state, { throttle: 1, brake: 1, steer: 0.7, handbrake: false }, STEP, ROAD);
  run(state, 1.2, { ...IDLE, throttle: 1, steer: 0.7 });
  const combo = state.comboScore;
  assert.ok(combo > 0);
  const events = run(state, 0.05, { throttle: 1, brake: 1, steer: -0.8, handbrake: false });
  assert.ok(events.some(e => e.type === 'drift-transfer'));
  assert.equal(state.drifting, true);
  assert.equal(state.driftDirection, -1);
  assert.ok(state.comboScore >= combo);
});

test('Q with the throttle pinned enters as a downshift; the E completing the flick upgrades it', () => {
  const state = cruising('manual', 150, 4);
  shiftGear(state, -1);
  run(state, 0.1, { ...IDLE, throttle: 1, steer: -0.7 });
  assert.equal(state.driftEntryKind, 'downshift');
  shiftGear(state, 1);
  run(state, 0.05, { ...IDLE, throttle: 1, steer: -0.7 });
  assert.equal(state.driftEntryKind, 'flick');
  assert.equal(state.gear, 4);
});
