import assert from 'node:assert/strict';
import test from 'node:test';
import { CARS, type GameEvent } from '../src/game.ts';
import { createBattle, stepBattle, tugOfWar, type BattleCar, type BattleEvent, type BattleState } from '../src/battle/rules.ts';
import { createRubberBand, limitBoostAfterImpact, stepRubberBand, type BandInput } from '../src/battle/rubberBand.ts';
import { DEFAULT_HANDICAP, HANDICAP_SLIDERS, parseHandicap, setHandicapSlider } from '../src/battle/handicap.ts';
import { duelCar, duelRivalCar } from '../src/battle/match.ts';
import { ALL_RIVALS, BOSS, LEVEL_BANDS, MASKED, RIVALS, RIVAL_GREEN, RIVAL_LEVELS, RIVAL_STYLES, REMOVED_RIVALS, isRival, migrateRivalId, rivalAccent, rivalById, rivalCar, rivalPaint } from '../src/battle/rivals.ts';
import { rivalSkill } from '../src/ai/skill.ts';
import { RIVAL_MIX, rivalMix } from '../src/audio.ts';
import { contactBlame } from '../src/physics/contact.ts';

const STEP = 1 / 120;
const NONE: [GameEvent[], GameEvent[]] = [[], []];
const car = (distance: number): BattleCar => ({ distance });

function run(battle: BattleState, seconds: number, at: (t: number) => [number, number]): BattleEvent[] {
  const out: BattleEvent[] = [];
  for (let i = 1; i <= Math.round(seconds / STEP); i++) {
    const [p, r] = at(i * STEP);
    out.push(...stepBattle(battle, [car(p), car(r)], NONE, STEP));
  }
  return out;
}

test('RACE: first across the line, interpolated inside the step; a lead over 1 km still gives the other car a chance to catch up', () => {
  const battle = createBattle({ rule: 'race', length: 3000, start: 0 });
  stepBattle(battle, [car(2990), car(2995)], NONE, STEP);
  // Player 2990 → 3010 crosses at 0.5 of the step, the rival 2995 → 3006 at 0.45: the rival first.
  stepBattle(battle, [car(3010), car(3006)], NONE, STEP);
  assert.deepEqual(battle.outcome, { winner: 1, reason: 'goal' });

  const far = createBattle({ rule: 'race', length: 6000, start: 0 });
  stepBattle(far, [car(1500), car(450)], NONE, STEP);
  assert.equal(far.outcome, null);
  assert.equal(tugOfWar(far), 1);
  stepBattle(far, [car(5500), car(6001)], NONE, STEP);
  assert.deepEqual(far.outcome, { winner: 1, reason: 'goal' });
});

test('lead changes, final stretch and the outcome fire once each', () => {
  const battle = createBattle({ rule: 'grid', length: 2000, start: 0 });
  const contact: GameEvent = { type: 'collision', kind: 'car', severity: 1 };
  stepBattle(battle, [car(100), car(90)], [[contact], [contact]], STEP);
  assert.equal(battle.contacts, 1);
  const out = run(battle, 44, t => [100 + 45 * t, 90 + 46 * t]);
  assert.equal(out.filter(e => e.type === 'lead-change').length, 1);
  assert.equal(out.filter(e => e.type === 'final-stretch').length, 1);
  assert.equal(out.filter(e => e.type === 'outcome').length, 1);
  assert.deepEqual(stepBattle(battle, [car(2050), car(2040)], NONE, STEP), []);
});

const bandInput = (gap: number, patch: Partial<BandInput> = {}): BandInput => ({
  player: { distance: 1000, speedMps: 50 }, rival: { distance: 1000 - gap, speedMps: 50 },
  finish: 5000, rivalRating: 50, policy: 'battle', active: true, ...patch,
});
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

function settled(input: BandInput) {
  const band = createRubberBand();
  for (let i = 0; i < 800; i++) stepRubberBand(band, input, 0.1);
  return band;
}

test('handicap controls affect the current duel, and saved threshold pairs stay valid', () => {
  const tuning = { ...DEFAULT_HANDICAP };
  const input = bandInput(-500, { tuning });
  const band = settled(input);
  close(band.player.accel, 1.12);
  const power = HANDICAP_SLIDERS.find(field => field.key === 'playerScale')!;
  setHandicapSlider(tuning, power, 200);
  stepRubberBand(band, input, .1);
  close(band.player.accel, 1.24);
  close(band.rival.accel, 1);

  const restored = parseHandicap(JSON.stringify({ ...tuning, engageM: 240, releaseM: 210, approachS: 44, lockS: 24 }));
  assert.deepEqual([restored.playerScale, restored.engageM, restored.releaseM, restored.approachS, restored.lockS], [2, 240, 210, 44, 24]);
  const release = HANDICAP_SLIDERS.find(field => field.key === 'releaseM')!;
  setHandicapSlider(restored, release, 275);
  assert.equal(restored.releaseM, 239);
  assert.deepEqual(parseHandicap('invalid'), DEFAULT_HANDICAP);
});

test('catch-up has a neutral zone, a hysteresis latch and fixed caps by rival skill', () => {
  for (const gap of [0, 29, 40, 49]) assert.equal(settled(bandInput(gap)).rival.accel, 1);
  const ramp = settled(bandInput(250));
  assert.ok(ramp.rival.accel > 1 && ramp.rival.accel < 1.12);
  assert.equal(ramp.player.accel, 1);
  assert.ok(ramp.rival.top > 1 && ramp.rival.top < 1.03);

  for (const [rating, playerCap, rivalCap] of [[0, .25, .05], [25, .2, .08], [50, .12, .12], [75, .08, .15], [100, .05, .20]]) {
    const trailing = settled(bandInput(500, { rivalRating: rating }));
    const leading = settled(bandInput(-500, { rivalRating: rating }));
    close(trailing.rival.accel, 1 + rivalCap);
    close(leading.player.accel, 1 + playerCap);
    close(trailing.rival.top, 1.03);
    assert.equal(trailing.player.top, 1);
  }
  stepRubberBand(ramp, bandInput(45), .1);
  assert.ok(ramp.rival.engaged && ramp.rival.target > 0);
  stepRubberBand(ramp, bandInput(30), .1);
  assert.ok(!ramp.rival.engaged && ramp.rival.target === 0 && ramp.rival.accel > 1);
  stepRubberBand(ramp, bandInput(45), .1);
  assert.equal(ramp.rival.target, 0);
});

test('catch-up starts neutral and smooths independently of the simulation tick', () => {
  const input = bandInput(600);
  const band = createRubberBand();
  for (let i = 0; i < 12; i++) stepRubberBand(band, input, 0.25);
  assert.equal(band.elapsed, 3);
  assert.equal(band.rival.accel, 1);
  for (const dt of [0.01, 0.1, 0.2]) {
    const state = { ...createRubberBand(), elapsed: 7 };
    for (let i = 0; i < Math.round(2 / dt); i++) stepRubberBand(state, input, dt);
    close(state.rival.intensity, 1 - Math.exp(-2 / 1.5));
  }
});

test('catch-up power fades while the trailing driver brakes and builds again under throttle', () => {
  for (const trailing of ['player', 'rival'] as const) {
    const input = bandInput(trailing === 'player' ? -750 : 750);
    const band = settled(input);
    const max = band[trailing].accel;
    const braking = { ...input, [trailing]: { ...input[trailing], requestingPower: false } };
    for (let i = 0; i < 80; i++) stepRubberBand(band, braking, 0.1);
    assert.equal(band[trailing].target, 0);
    assert.equal(band[trailing].accel, 1);
    assert.equal(band[trailing].top, 1);
    stepRubberBand(band, input, 0.1);
    assert.ok(band[trailing].accel > 1 && band[trailing].accel < 1 + (max - 1) / 4);
    for (let i = 0; i < 240; i++) stepRubberBand(band, input, 0.1);
    assert.ok(band[trailing].accel > max - 0.001);
  }
});

test('a lead over 600 m recruits extra rival acceleration and top speed that taper as the gap closes', () => {
  const normal = settled(bandInput(600));
  const long = settled(bandInput(750));
  assert.ok(long.rival.accel > normal.rival.accel + 0.13);
  assert.ok(long.rival.top > normal.rival.top + 0.07);
  assert.equal(settled(bandInput(-750)).player.top, normal.rival.top);

  for (let i = 0; i < 90; i++) stepRubberBand(long, bandInput(460), 0.1);
  assert.ok(long.rivalPursuit && long.rival.comeback > 0 && long.rival.comeback < 0.6);
  stepRubberBand(long, bandInput(340), 0.1);
  assert.equal(long.rivalPursuit, false);
  assert.equal(long.rival.comeback, 0);

  const damaged = settled(bandInput(750));
  limitBoostAfterImpact(damaged.rival, 1.2, false);
  stepRubberBand(damaged, bandInput(750), STEP);
  assert.equal(damaged.rival.top, 1);
  assert.equal(damaged.rival.accel, 1);
  stepRubberBand(damaged, bandInput(750, { finish: 1250 }), STEP);
  assert.equal(damaged.rival.comeback, 0);
  assert.equal(damaged.rivalPursuit, false);
});

test('closing speed softens catch-up, then the approach fades assistance and locks both cars', () => {
  const input = bandInput(250);
  const approaching = { ...input, rival: { ...input.rival, speedMps: 56 } };
  const normal = settled(input);
  const closing = settled(approaching);
  close(closing.rival.target, .75 * normal.rival.target);
  const final = settled({ ...input, finish: 1625 });
  close(final.finishSeconds, 12.5);
  close(final.finalScale, .5);
  close(final.rival.accel - 1, .5 * (normal.rival.accel - 1));
  stepRubberBand(final, { ...input, finish: 1250 }, .1);
  assert.equal(final.finalScale, 0);
  assert.equal(final.rival.reason, 'final-lock');
  assert.equal(final.rival.accel, 1);
  assert.equal(final.rival.top, 1);
  stepRubberBand(final, { ...input, finish: 5000 }, .1);
  assert.equal(final.finalScale, 0, 'slowing down or losing the lead cannot re-open the final lock');
});

test('passing cancels assistance to the new leader, with immediate reset for OFF or invalid snapshots', () => {
  const input = bandInput(600);
  const band = settled(input);
  const swapped = { ...input, player: input.rival, rival: input.player };
  stepRubberBand(band, swapped, .1);
  assert.equal(band.rival.accel, 1);
  assert.equal(band.rival.top, 1);
  assert.equal(band.rival.intensity, 0);
  assert.ok(band.player.accel > 1);
  for (const invalid of [
    { ...input, policy: 'off' as const }, { ...input, active: false }, { ...input, finish: 1000 },
    { ...input, lapLength: 600 }, { ...input, player: { ...input.player, speedMps: NaN } },
  ]) {
    const state = settled(input);
    stepRubberBand(state, invalid, STEP);
    assert.equal(state.rival.accel, 1);
    assert.equal(state.rival.top, 1);
    assert.equal(state.player.accel, 1);
    assert.equal(state.rival.intensity, 0);
  }
  for (const dt of [-1, 0.3, Infinity]) {
    const state = settled(input);
    stepRubberBand(state, input, dt);
    assert.equal(state.rival.accel, 1);
  }
});

test('the same impact thresholds and gradual recovery apply to either driver', () => {
  for (const [gap, car] of [[600, 'rival'], [-600, 'player']] as const) {
    const input = bandInput(gap);
    const band = settled(input);
    const full = band[car].accel;
    for (const [severity, scrape, expected] of [[.3, true, 1], [.4, false, .8], [.6, false, .6], [.9, false, .25], [1.2, false, 0]] as const) {
      const sample = settled(input);
      limitBoostAfterImpact(sample[car], severity, scrape);
      stepRubberBand(sample, input, STEP);
      close(sample[car].availability, expected);
      close(sample[car].accel, 1 + (full - 1) * expected);
    }
    stepRubberBand(band, { ...input, [car]: { ...input[car], recovering: true } }, STEP);
    assert.equal(band[car].accel, 1);
    assert.equal(band[car].intensity, 0);
    for (let i = 0; i < 8; i++) stepRubberBand(band, input, .1);
    assert.ok(band[car].accel > 1 && band[car].accel < full);
    for (let i = 0; i < 100; i++) stepRubberBand(band, input, .1);
    assert.ok(band[car].accel > full - .001);
  }
});

test('duels retain the calibrated garage performance and gearing', () => {
  const tops = CARS.map(car => duelCar(car).maxSpeed);
  assert.equal(Math.min(...tops), 320);
  assert.equal(Math.max(...tops), 323);
  for (const car of CARS) {
    const balanced = duelCar(car);
    assert.equal(balanced.id, car.id);
    assert.equal(balanced.gears, car.gears);
    assert.equal(balanced.shiftRpm, car.shiftRpm);
    balanced.shiftSpeeds.forEach((speed, i) => close(speed, car.shiftSpeeds[i] * balanced.maxSpeed / car.maxSpeed));
  }
  assert.ok(CARS.every(car => duelCar(car) === car));
});

test('duel matching changes the powertrain of only a lower-powered rival', () => {
  const player = duelCar(CARS.find(car => car.id === 'rd-02')!);
  const rival = CARS.find(car => car.id === 'deora-ii')!;
  const balanced = duelRivalCar(rival, player);
  assert.ok(rival.powerPs < player.powerPs);
  assert.equal(balanced.maxSpeed, player.maxSpeed);
  assert.equal(balanced.acceleration, player.acceleration);
  assert.equal(balanced.powerPs, rival.powerPs);
  assert.equal(balanced.id, rival.id);
  assert.equal(balanced.gears, rival.gears);
  balanced.shiftSpeeds.forEach((speed, i) => close(speed, rival.shiftSpeeds[i] * player.maxSpeed / rival.maxSpeed));
  for (const powerPs of [player.powerPs, player.powerPs + 1]) {
    const other = { ...rival, powerPs };
    assert.deepEqual(duelRivalCar(other, player), duelCar(other));
  }
});

test('contact blame: the car that swerves or runs into the other takes it', () => {
  // Heading 0: forward is +z, right is −x.
  const side = contactBlame({ vx: -3, vz: 30, distance: 100, steer: 0.5 }, { vx: 0, vz: 30, distance: 100, steer: 0 }, -1, 0, 0);
  assert.ok(side.blame[0] > 0.9, `the swerving car (${side.blame[0].toFixed(2)})`);
  assert.ok(Math.abs(side.blame[0] + side.blame[1] - 1) < 1e-12);
  const rear = contactBlame({ vx: 0, vz: 40, distance: 100, steer: 0 }, { vx: 0, vz: 30, distance: 104, steer: 0 }, 0, 1, 0);
  assert.ok(rear.blame[0] > 0.9, 'the car behind');
  assert.ok(Math.abs(rear.closing - 10) < 1e-9);
  assert.ok(Math.abs(rear.severity - (0.25 + 10 / 12)) < 1e-9);
  const brush = contactBlame({ vx: 0, vz: 30, distance: 100, steer: 0 }, { vx: 0, vz: 30, distance: 100, steer: 0 }, -1, 0, 0);
  assert.equal(brush.severity, 0.25);
  assert.ok(Math.abs(brush.blame[0] - 0.5) < 1e-12, 'nobody did anything: shared');
});

test('rival engine mix: louder near and ahead, panned to its side, muffled far, silent past range, a small Doppler', () => {
  const near = rivalMix(5, 2, 0);
  const far = rivalMix(200, 0, 0);
  assert.ok(near.gain > far.gain);
  assert.ok(rivalMix(10, 0, 0).gain > rivalMix(-10, 0, 0).gain, 'ahead is a little louder');
  assert.ok(near.pan > 0 && rivalMix(5, -2, 0).pan < 0);
  assert.ok(Math.abs(rivalMix(0, 100, 0).pan) <= RIVAL_MIX.maxPan);
  assert.ok(near.lowpass > far.lowpass && far.lowpass >= RIVAL_MIX.lowpassMin);
  assert.equal(rivalMix(RIVAL_MIX.silentBeyond + 10, 0, 0).gain, 0);
  assert.ok(rivalMix(20, 0, 30).doppler > 1 && rivalMix(20, 0, -30).doppler < 1);
  assert.ok(rivalMix(20, 0, 300).doppler <= RIVAL_MIX.dopplerMax && rivalMix(20, 0, -300).doppler >= RIVAL_MIX.dopplerMin);
});

test('rival accent: a paint too dark to read on the HUD becomes the duel green', () => {
  assert.equal(rivalAccent({ ...RIVALS[0], paint: '#101010' }), RIVAL_GREEN);
  assert.equal(rivalAccent(rivalById('trouble-double')), rivalPaint(rivalById('trouble-double')));
  for (const rival of ALL_RIVALS) assert.match(rivalAccent(rival), /^#[0-9a-f]{6}$/i);
});

// ---------- R212: grid start, the rival's arrival, its launch ----------
import { gridLanes } from '../src/battle/session.ts';
import { ARRIVAL, ARRIVAL_FROM, ARRIVAL_STOP, LAUNCH_SPREAD, arrivalPose, launchSpread, rivalLaunchPedal, rivalLaunchShare } from '../src/battle/arrival.ts';
import { LAUNCH, createGame, launchGrade, revInPlace } from '../src/game.ts';
import { START_LIGHTS } from '../src/ui/startLights.ts';

test('grid slots: two neighbouring lanes of our way, nearest the middle; the player in a lane of our way', () => {
  const coast = [-6.15, -2.05, 2.05, 6.15];
  // The player on the right, the rival on its left (seen clear of the gauges at the bottom right).
  assert.deepEqual(gridLanes(coast, []), { player: 2.05, rival: -2.05 });
  // Oncoming on the left: both cars on the right half, still side by side.
  assert.deepEqual(gridLanes(coast, [-6.15, -2.05]), { player: 6.15, rival: 2.05 });
  // A two-lane touge with one oncoming lane: the player keeps to its own lane, the rival lines up across.
  assert.deepEqual(gridLanes([-2.7, 2.7], [-2.7]), { player: 2.7, rival: -2.7 });
  assert.deepEqual(gridLanes([2.7, -2.7], [2.7]), { player: -2.7, rival: 2.7 });
  // A one-lane road: side by side across it.
  assert.deepEqual(gridLanes([0], []), { player: 1.4, rival: -1.4 });
});

test('the arrival: up from behind flat out, a sliding stop exactly in its slot at the line, then still', () => {
  const line = 500;
  const lane = 2.05;
  const first = arrivalPose(0, line, lane, 1);
  assert.ok(Math.abs(first.distance - (line - ARRIVAL_FROM)) < 1e-9);
  assert.ok(ARRIVAL_FROM > 80 && ARRIVAL_FROM < 140, `shows up ${ARRIVAL_FROM.toFixed(0)} m behind`);
  assert.equal(first.speed, ARRIVAL.speed);
  assert.equal(first.shot, 'approach');
  assert.ok(first.lateral < lane, 'comes up on the inside of its slot');
  let previous = first.distance;
  let maxSlide = 0;
  let drifted = false;
  for (let t = 0; t <= ARRIVAL.length; t += 1 / 120) {
    const pose = arrivalPose(t, line, lane, 1);
    assert.ok(pose.distance >= previous - 1e-9 && pose.distance <= line + 1e-9, 'never backs up nor passes the line');
    previous = pose.distance;
    maxSlide = Math.max(maxSlide, Math.abs(pose.yawOffset));
    drifted ||= pose.drifting;
    assert.ok(pose.revs >= 0 && pose.revs <= 1);
    assert.ok(Math.abs(pose.lateral - lane) < 1.2, 'stays near its own lane');
  }
  assert.ok(drifted && maxSlide > 0.4 && maxSlide < 0.7, `slides (${maxSlide.toFixed(2)} rad)`);
  assert.equal(arrivalPose(ARRIVAL.cruise + 0.5, line, lane, 1).shot, 'slide');
  for (const t of [ARRIVAL_STOP, ARRIVAL.flashAt, ARRIVAL.length]) {
    const still = arrivalPose(t, line, lane, 1);
    assert.ok(Math.abs(still.distance - line) < 1e-6 && Math.abs(still.lateral - lane) < 1e-6 && Math.abs(still.yawOffset) < 1e-6);
    assert.equal(still.speed, 0);
    assert.ok(still.stopped && still.shot === 'stop' && !still.drifting && still.brake === 0);
  }
  // The angry blips after the stop.
  assert.ok(arrivalPose(ARRIVAL.blips[0] + 0.12, line, lane, 1).revs > 0.6);
  // Mirrored on the other side.
  const left = arrivalPose(2, line, -2.05, -1);
  const right = arrivalPose(2, line, 2.05, 1);
  assert.ok(Math.abs(left.lateral + right.lateral) < 1e-9 && Math.abs(left.yawOffset + right.yawOffset) < 1e-9);
  // The card shows once it has stopped; the scene is skippable before that.
  assert.ok(ARRIVAL.cardAt >= ARRIVAL_STOP && ARRIVAL.cardAt < ARRIVAL.length && ARRIVAL.skipAfter < ARRIVAL.cruise);
});

test('the rival launch: a better rival nails the PERFECT slot more often', () => {
  let seed = 12345;
  const random = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed + 0.5) / 4294967296; };
  const rate = (level: keyof typeof LAUNCH_SPREAD) => {
    let perfect = 0;
    for (let i = 0; i < 4000; i++) {
      const share = rivalLaunchShare(level, random(), random());
      assert.ok(share >= 0.3 && share <= 0.99);
      if (share >= LAUNCH.perfect[0] && share <= LAUNCH.perfect[1]) perfect++;
    }
    return perfect / 4000;
  };
  const rates = (['D', 'C', 'B', 'A', 'S', 'X'] as const).map(rate);
  for (let i = 1; i < rates.length; i++) assert.ok(rates[i] > rates[i - 1], rates.map(r => r.toFixed(2)).join(' '));
  assert.ok(rates[1] > 0.12 && rates[1] < 0.32, `C ${rates[1]}`);
  assert.ok(rates[4] > 0.4 && rates[4] < 0.62, `S ${rates[4]}`);
  // A starter (R218) is far surer than its rating alone.
  const starter = RIVALS.find(driver => driver.style === 'launch')!;
  assert.equal(starter.style, 'launch');
  assert.ok(launchSpread(starter) < 0.6 * launchSpread({ rating: starter.rating, style: 'grip' }));
});

test('the rival pedal at the lights holds the revs it picked for the green', () => {
  for (const share of [0.5, 0.655, 0.8]) {
    const state = createGame('f40', 'manual');
    state.rpm = LAUNCH.idle;
    let blipped = 0;
    for (let t = 0; t < START_LIGHTS.green; t += 1 / 60) {
      revInPlace(state, rivalLaunchPedal(t, START_LIGHTS.yellow, share, state.car.redline), 1 / 60);
      if (t < START_LIGHTS.yellow) blipped = Math.max(blipped, state.rpm);
    }
    assert.ok(blipped > 0.6 * state.car.redline, 'blips under the red');
    assert.ok(Math.abs(state.rpm / state.car.redline - share) < 0.01, `${share}: ${(state.rpm / state.car.redline).toFixed(3)}`);
    assert.equal(launchGrade(state.car, state.rpm), launchGrade(state.car, share * state.car.redline));
  }
});
