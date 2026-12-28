import assert from 'node:assert/strict';
import test from 'node:test';
import { CARS, createGame, getGearLimit, integrateSpeed } from '../src/game.ts';
import {
  LIMITER, METER_STYLES, METER_TYPES, SPEED_PIN, SWEEP, carMeter, limiterRpm, meterSpeedScale, stepNeedle, sweepShare, type Needle, type Spring,
} from '../src/ui/meters.ts';

/** Runs a needle at 60 fps towards `target` for `seconds`: the peak and the time to 90%. */
function response(spring: Spring, target: number, max: number, seconds = 1.5): { peak: number; t90: number; end: number } {
  const needle: Needle = { value: 0, velocity: 0 };
  let peak = 0;
  let t90 = Infinity;
  for (let t = 0; t < seconds; t += 1 / 60) {
    stepNeedle(needle, target, 1 / 60, spring, max);
    peak = Math.max(peak, needle.value);
    if (t90 === Infinity && needle.value >= target * 0.9) t90 = t;
  }
  return { peak, t90, end: needle.value };
}

test('R200: every car drives with its own standard meter, with the Hot Wheels dashboard style; the racing meter is one for all', () => {
  const styles = new Set<string>();
  for (const car of CARS) {
    const meter = carMeter(car);
    assert.ok(meter.style, car.id);
    assert.notEqual(meter.style.id, 'race', `${car.id} uses its own meter by default`);
    styles.add(meter.style.id);
    assert.equal(carMeter(car, 'race').style.id, 'race');
  }
  assert.deepEqual([...styles], ['toro-digital']);
  assert.deepEqual([...METER_TYPES], ['car', 'race']);

});

test('R200/R201: the speedometer ends at each car\'s top speed; the tach has the car\'s scale and red zone', () => {
  for (const car of CARS) {
    const { speed, tach } = carMeter(car);
    // The last mark is the top speed rounded down to 20 km/h: the needle gets there (R201).
    assert.ok(speed.max <= car.maxSpeed && car.maxSpeed - speed.max < 20, `${car.id}: dial ${speed.max} for ${car.maxSpeed}`);
    assert.equal(speed.max % 20, 0);
    assert.equal((speed.max - speed.labelFrom) % speed.label, 0, `${car.id}: the last mark is numbered`);
    assert.ok(speed.labelFrom === 0 || speed.labelFrom === 20, car.id);
    assert.ok((speed.max - speed.labelFrom) / speed.label + 1 <= 13, `${car.id}: the numbers fit`);
    assert.ok(Math.abs(speed.stop - speed.max * SPEED_PIN) < 1e-9);
    assert.ok(tach.max >= car.redline + 500, `${car.id}: tach ${tach.max} for redline ${car.redline}`);
    assert.ok(tach.redFrom < car.redline && tach.redFrom > tach.max * 0.5, car.id);
    assert.ok(tach.warnFrom < tach.redFrom, car.id);
  }
  // Scales differ between cars: a 270 km/h classic and a 355 km/h hypercar do not share a dial.
  assert.deepEqual(meterSpeedScale(270), { max: 260, label: 40, labelFrom: 20, tick: 10, stop: 260 * SPEED_PIN });
  assert.equal(meterSpeedScale(324).max, 320);
  assert.equal(meterSpeedScale(324).labelFrom, 0);
  assert.equal(meterSpeedScale(355).max, 340);
  assert.equal(meterSpeedScale(230).label, 20);
});

test('R200: needles are springs: the tach overshoots a touch and settles, the speed needle is slower and steadier', () => {
  for (const style of Object.values(METER_STYLES)) {
    const tach = response(style.tach, 5000, 10000);
    const overshoot = tach.peak / 5000 - 1;
    assert.ok(overshoot > 0.02 && overshoot < 0.25, `${style.id}: tach overshoot ${(overshoot * 100).toFixed(1)}%`);
    assert.ok(Math.abs(tach.end - 5000) < 50, `${style.id}: tach settles (${tach.end.toFixed(0)})`);
    assert.ok(tach.t90 < 0.2, `${style.id}: tach reaches 90% in ${tach.t90.toFixed(3)} s`);
    const speed = response(style.speed, 150, 360);
    assert.ok(speed.t90 > tach.t90, `${style.id}: speed needle slower than the tach`);
    assert.ok(speed.peak / 150 - 1 < 0.06, `${style.id}: speed needle barely overshoots`);
  }
});

test('R200: the needles stop on their pins: no reading below zero, no swing past the end stop', () => {
  const spring = METER_STYLES.race.tach;
  const needle: Needle = { value: 2000, velocity: -40000 };
  stepNeedle(needle, 0, 1 / 60, spring, 9000);
  assert.ok(needle.value >= 0);
  const high: Needle = { value: 0, velocity: 0 };
  for (let i = 0; i < 120; i++) {
    stepNeedle(high, 20000, 1 / 60, spring, 9000);
    assert.ok(high.value <= 9000 * 1.035 + 1e-9);
  }
});

test('R200: opening sweep goes to full scale and back; the limiter flutters just under the redline', () => {
  const spring = METER_STYLES['italia-classic'].tach;
  const needle: Needle = { value: 0, velocity: 0 };
  let peak = 0;
  let t = 0;
  for (; sweepShare(t) !== null; t += 1 / 60) {
    stepNeedle(needle, sweepShare(t)! * 9000, 1 / 60, spring, 9000);
    peak = Math.max(peak, needle.value);
  }
  assert.ok(peak > 9000 * 0.95, `sweep peak ${peak.toFixed(0)}`);
  assert.ok(t >= SWEEP.up + SWEEP.hold + SWEEP.down - 1 / 60);
  assert.ok(needle.value < 9000 * 0.15, `back down at the end (${needle.value.toFixed(0)})`);
  assert.equal(sweepShare(-0.1), null);

  const values: number[] = [];
  for (let time = 0; time < 1; time += 1 / 240) values.push(limiterRpm(7800, time));
  assert.ok(Math.min(...values) >= 7800 - LIMITER.depth - 1e-9);
  assert.ok(Math.max(...values) <= 7800);
  assert.ok(Math.max(...values) - Math.min(...values) > LIMITER.depth * 0.8, 'the revs really dip');
});

test('R201: at the limiter the speed stops rising in every gear, and the speed needle holds still until the shift', () => {
  for (const car of CARS) {
    const { id } = car;
    const { speed: scale, style } = carMeter(car);
    for (let gear = 1; gear < car.gears; gear++) {
      const state = createGame(car.id, 'manual');
      state.gear = gear;
      state.launchBoost = 0;
      state.launchRpm = 0;
      const limit = getGearLimit(car, gear);
      const needle: Needle = { value: 0, velocity: 0 };
      const readings: number[] = [];
      for (let t = 0; t < 40; t += 1 / 120) {
        integrateSpeed(state, { throttle: 1, brake: 0, steer: 0, handbrake: false }, 1 / 120, { shoulderLoss: 0 });
        assert.ok(state.speed <= limit + 1e-9, `${id} gear ${gear}: ${state.speed} past ${limit}`);
        stepNeedle(needle, state.speed, 1 / 120, style.speed, scale.max, scale.stop);
        if (t > 38) readings.push(needle.value);
      }
      assert.ok(Math.abs(state.speed - limit) < 1e-6, `${id} gear ${gear}: on the limiter at ${limit.toFixed(0)} km/h`);
      assert.ok(Math.abs(state.rpm - car.redline) < 1e-6);
      // On the limiter the needle is still, at the gear's top speed, short of the end of the dial.
      assert.ok(Math.max(...readings) - Math.min(...readings) < 0.05, `${id} gear ${gear}: needle still`);
      assert.ok(Math.max(...readings) < scale.max * 0.97, `${id} gear ${gear}: short of the end`);
    }
  }
});

test('R201: at top speed in the last gear the speed needle reaches the far end of every dial and rests there', () => {
  for (const car of CARS) {
    const { speed: scale, style } = carMeter(car);
    const state = createGame(car.id, 'manual');
    state.gear = car.gears;
    state.speed = 200;
    state.launchBoost = 0;
    state.launchRpm = 0;
    const needle: Needle = { value: 0, velocity: 0 };
    let peak = 0;
    for (let t = 0; t < 60; t += 1 / 120) {
      integrateSpeed(state, { throttle: 1, brake: 0, steer: 0, handbrake: false }, 1 / 120, { shoulderLoss: 0 });
      stepNeedle(needle, state.speed, 1 / 120, style.speed, scale.max, scale.stop);
      peak = Math.max(peak, needle.value);
    }
    assert.ok(Math.abs(state.speed - car.maxSpeed) < 1e-6, `${car.id} reaches its top speed`);
    assert.ok(needle.value >= scale.max - 0.05, `${car.id}: needle ${needle.value.toFixed(1)} at the end mark ${scale.max}`);
    assert.ok(peak <= scale.stop + 1e-9, `${car.id}: never past the pin`);
  }
});
