import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createGame, getRpm, type GameInput, type GameState } from '../src/game.ts';
import { createTrack } from '../src/track.ts';
import { createTraffic, LANES, type TrafficState } from '../src/traffic.ts';
import { initPhysics } from '../src/physics/rapier.ts';
import { createDuelModel } from '../src/physics/vehicle.ts';
import { getHandling } from '../src/physics/handling.ts';
import { widthScale } from '../src/twoWheel.ts';
import { ALL_RIVALS, rivalById, rivalCar } from '../src/battle/rivals.ts';
import { aiStep, createDriver } from '../src/ai/driver.ts';
import { SHOW, SHOW_OFF, nextAct, showOffProfile, showOffWanted } from '../src/ai/showOff.ts';
import { INTRO_SMS, introSeconds } from '../src/battle/talk.ts';

const root = resolve(import.meta.dirname, '..');
const read = (...path: string[]) => readFileSync(resolve(root, ...path), 'utf8');

// ---------- R237: every rival's own show ----------

test('show-off (R236): past its lead on an open road, kept down to 70% of it, never near the end, hurt or slow', () => {
  const ok = { gap: 100, remain: 3000, kmh: 180, ok: true };
  assert.equal(showOffWanted({ on: false }, 90, ok), true);
  assert.equal(showOffWanted({ on: false }, 120, ok), false, 'not far enough ahead');
  assert.equal(showOffWanted({ on: true }, 120, ok), true, 'once on, it holds down to 70% of the lead');
  assert.equal(showOffWanted({ on: true }, 120, { ...ok, gap: 80 }), false);
  assert.equal(showOffWanted({ on: true }, 60, { ...ok, gap: 44 }), false, 'never with the player right there');
  assert.equal(showOffWanted({ on: false }, 90, { ...ok, remain: SHOW.finalMeters - 1 }), false, 'not near the end');
  assert.equal(showOffWanted({ on: false }, 90, { ...ok, kmh: 80 }), false);
  assert.equal(showOffWanted({ on: false }, 90, { ...ok, ok: false }), false, 'traffic near, hurt, erring or dodging');
  assert.equal(showOffWanted({ on: false }, null, { ...ok, gap: 999 }), false, 'the cold ones never');
  assert.deepEqual([0, 1, 2, 3].map(n => nextAct('mixed', n)), ['snake', 'wheels', 'snake', 'wheels']);
  assert.equal(nextAct('drift', 5), 'snake');
  assert.equal(nextAct('wheels', 0), 'wheels');
});

// ---------- R236 on the Rapier model: the acts themselves ----------

const R = await initPhysics();
const STEP = 1 / 120;
const STRAIGHT = createTrack({ heading: () => 0, elevation: () => 0, start: -400, end: 8000 });
const model = createDuelModel(R, STRAIGHT);
const BRAKE: GameInput = { throttle: 0, brake: 1, steer: 0, handbrake: false };

function placed(cars: { distance: number; lateral: number; speed: number }[]): TrafficState {
  const traffic = createTraffic(3, cars.length);
  traffic.cars.forEach((car, i) => {
    const spec = cars[i];
    Object.assign(car, { distance: spec.distance, previousDistance: spec.distance, lateral: spec.lateral, speed: spec.speed, direction: 1, lane: Math.max(0, LANES.indexOf(spec.lateral)), previousDelta: 0, passed: false });
  });
  return traffic;
}

/** A rival far ahead of a player parked `lead` metres back, on an open straight (or with `traffic`). */
function showRun(id: string, lead: number, seconds: number, options: { traffic?: TrafficState; remain?: number } = {}) {
  const profile = rivalById(id);
  const state: GameState = createGame(profile.carId, 'auto', 1, 0, undefined, false, { rules: 'ai', car: rivalCar(profile) });
  Object.assign(state, { speed: 210, gear: 5, distance: 300, lateral: 2.05 });
  state.rpm = getRpm(state);
  const player = createGame('458', 'auto', 2, 0, undefined, false, { rules: 'battle' });
  Object.assign(player, { speed: 0, distance: 300 - lead, lateral: -6.15 });
  const traffic = options.traffic ?? createTraffic(1, 0);
  model.reset([state, player], traffic);
  const driver = createDriver(profile, 9);
  const hits = { traffic: 0, wall: 0, respawn: 0 };
  let lean = 0;
  let maxLateral = 0;
  let multiplier = 1;
  let showTime = 0;
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    const input = aiStep(driver, {
      self: state, other: player, traffic: traffic.cars, track: STRAIGHT, handling: getHandling(state.car.id), mode: 'duel', duelMeters: 1500,
      remain: options.remain ?? 5000,
    }, STEP).input;
    const out = model.step([state, player], traffic, [input, BRAKE], STEP);
    for (const event of out.events[0]) {
      if (event.type === 'collision' && (event.kind === 'traffic' || event.kind === 'wall')) hits[event.kind] += 1;
      if (event.type === 'respawn') hits.respawn += 1;
    }
    lean = Math.max(lean, 1 - widthScale(state.twoWheel));
    maxLateral = Math.max(maxLateral, Math.abs(state.lateral));
    multiplier = Math.max(multiplier, state.multiplier);
    if (driver.show.on) showTime += STEP;
  }
  return { state, driver, hits, lean, maxLateral, multiplier, showTime };
}

// ---------- R235: more situations; R234: the box's effects ----------

test('the intro message (R238, R239): the phone rings first, then the message floats in 3D over the license card', () => {
  assert.equal(introSeconds(''), INTRO_SMS.ring + INTRO_SMS.read.base);
  assert.ok(introSeconds('x'.repeat(100)) > introSeconds('x'.repeat(20)));
  assert.equal(introSeconds('x'.repeat(400)), INTRO_SMS.ring + INTRO_SMS.read.max, 'the reading time is capped');
  const talk = read('src', 'ui', 'rivalTalk.ts');
  assert.match(talk, /export const PHONE_GLYPH/);
  assert.match(talk, /sms-ring phone-badge">\$\{PHONE_GLYPH\}/);
  assert.match(talk, /timeline = introTimeline\(lines\)/, 'the messages follow the intro timeline (the first lands as the ring ends)');
  const card = read('src', 'ui', 'rivalCard.ts');
  assert.match(card, /slot\.append\(sms\.root\)/, 'over the card, in its slot');
  const css = read('src', 'styles', 'battle.css');
  assert.match(css, /\.sms \{[^}]*left: 50%; bottom: calc\(100% \+ 22px\)/, 'centred over the license card');
  assert.match(css, /@keyframes sms-float/);
  assert.match(css, /\.sms-stack \{[^}]*rotateX\(12deg\) rotateY\(-16deg\)/);
  assert.match(css, /@keyframes pg-ripple/);
  assert.match(css, /\.ringing \.phone-glyph \{ animation: pg-shake/);
  assert.doesNotMatch(css, /\.rc-talk/, 'the old bottom-left box is gone');
  const main = read('src', 'main.ts');
  assert.match(main, /createRivalCard\(document\.body, cue => audio\.playBattle\(cue === 'ring' \? 'phone' : 'message'\)\)/);
});
