// The slipstream's look and sound. R254 made it streams of air round the car, cool speed lines and a hollow tunnel
// of air; R292 redid the look in the NFS Underground 2 spirit: the DRAFTING counter (points while in the draft,
// banked when the car pulls out), the wind tunnel on screen (post blur and a cold vignette), wind streaks rushing
// past the car and the camera, a wider buffeted view, and the counter's own sounds. The tunnel of air stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { DRAFT_RUN, createDraftRun, draftPoints, draftRate, stepDraftRun, type DraftRunEvent } from '../src/draftRun.ts';
import { DRAFT_METER, formatDraftPoints, litChevrons } from '../src/ui/draftMeter.ts';
import { DRAFT_STREAKS, airSpeed, coneScale, streakFade, streakLength, streakPoint, streakSpan } from '../src/render/draftStreaks.ts';
import { SPEED_LINES } from '../src/render/speedLines.ts';
import { POST } from '../src/render/post.ts';
import { CAMERA_PRESETS, DRAFT_CAM, createChaseRig, type ChaseInput } from '../src/render/camera.ts';
import { SLIP_SOUND, slipstreamSound } from '../src/audio/sfx.ts';
import { createGame } from '../src/game.ts';
import { createSkillChain, stepSkills, type SkillEvent } from '../src/skills.ts';
import { createTraffic } from '../src/traffic.ts';

const root = resolve(import.meta.dirname, '..', 'src');
const read = (...parts: string[]) => readFileSync(resolve(root, ...parts), 'utf8');
const STEP = 1 / 120;

/** Steps a run for `seconds` at a charge and speed, collecting its events. */
function hold(run = createDraftRun(), draft: number, speedKmh: number, seconds: number, broken = false): DraftRunEvent[] {
  const events: DraftRunEvent[] = [];
  for (let t = 0; t < seconds - 1e-9; t += STEP) events.push(...stepDraftRun(run, draft, speedKmh, STEP, broken));
  return events;
}

test('R292: the DRAFTING run starts at the slipstream mark at speed, and its points climb with the charge and the speed', () => {
  const run = createDraftRun();
  assert.deepEqual(hold(run, DRAFT_RUN.charge - 0.05, 220, 1), [], 'not drafting yet');
  assert.deepEqual(hold(run, 1, DRAFT_RUN.speed - 5, 1), [], 'too slow');
  assert.deepEqual(hold(run, 0.9, 220, 0.5).map(e => e.type), ['draft-start']);
  assert.ok(run.active && draftPoints(run) > 0);
  // More charge, more points; faster, more points; nothing under the mark.
  assert.ok(draftRate(1, 220) > draftRate(0.7, 220));
  assert.ok(draftRate(1, 300) > draftRate(1, 160));
  assert.ok(Math.abs(draftRate(1, DRAFT_RUN.speed) - DRAFT_RUN.rate) < 1e-9);
  assert.equal(draftRate(0.3, 300), 0);
  // Shown and paid in steps, never over the cap.
  assert.equal(draftPoints(run) % DRAFT_RUN.step, 0);
  const long = createDraftRun();
  hold(long, 1, 330, 60);
  assert.equal(draftPoints(long), DRAFT_RUN.cap);
});

test('R292: pulling out banks the points; a short dip is forgiven; a run too short or a crash pays nothing', () => {
  const run = createDraftRun();
  hold(run, 1, 240, 3);
  const before = draftPoints(run);
  // A car ahead swerves for a moment: the counter holds and the run goes on.
  assert.deepEqual(hold(run, 0.2, 240, DRAFT_RUN.grace * 0.6), []);
  assert.equal(draftPoints(run), before, 'held, not counting');
  hold(run, 1, 240, 1);
  const points = draftPoints(run);
  assert.ok(points > before);
  const banked = hold(run, 0, 240, DRAFT_RUN.grace + 0.1);
  assert.equal(banked.length, 1);
  assert.deepEqual(banked[0], { type: 'draft-bank', points, time: banked[0].type === 'draft-bank' ? banked[0].time : 0 });
  assert.ok(banked[0].type === 'draft-bank' && banked[0].time > 3.9);
  assert.equal(run.active, false);
  // Under the minimum time: lost.
  const short = createDraftRun();
  hold(short, 1, 240, DRAFT_RUN.minTime * 0.5);
  assert.deepEqual(hold(short, 0, 240, DRAFT_RUN.grace + 0.1).map(e => e.type), ['draft-lost']);
  // A crash ends it at once, unpaid, and no run starts while it lasts.
  const crash = createDraftRun();
  hold(crash, 1, 240, 3);
  assert.deepEqual(stepDraftRun(crash, 1, 240, STEP, true).map(e => e.type), ['draft-lost']);
  assert.deepEqual(hold(crash, 1, 240, 0.5, true), []);
});

test('R292: the skill chain pays the run as DRAFTING with its own points, and tells the HUD when it starts and banks', () => {
  const state = createGame('458', 'manual', 3);
  state.speed = 240;
  const chain = createSkillChain();
  const traffic = createTraffic(2, 0);
  const events: SkillEvent[] = [];
  state.draft = 1;
  for (let i = 0; i < 4 / STEP; i++) events.push(...stepSkills(chain, state, traffic, [], STEP));
  state.draft = 0;
  for (let i = 0; i < 1 / STEP; i++) events.push(...stepSkills(chain, state, traffic, [], STEP));
  const types = events.map(e => e.type);
  assert.ok(types.indexOf('draft-start') < types.indexOf('draft-bank'));
  const bank = events.find(e => e.type === 'draft-bank') as Extract<SkillEvent, { type: 'draft-bank' }>;
  const skill = events.find(e => e.type === 'skill' && e.id === 'slipstream') as Extract<SkillEvent, { type: 'skill' }>;
  assert.equal(skill.name, 'DRAFTING');
  assert.equal(skill.points, bank.points);
  assert.ok(bank.points >= 4 * DRAFT_RUN.rate * 0.9, `${bank.points} for 4 s in a full draft`);
  assert.equal(chain.skillPoints, bank.points);
});

test('R292: the counter: chevrons light with the charge, English number formatting, a softer vignette under the post blur', () => {
  assert.equal(litChevrons(0.3), 0);
  assert.equal(litChevrons(DRAFT_RUN.charge), 1);
  assert.equal(litChevrons(1), DRAFT_METER.chevrons);
  for (let charge = DRAFT_RUN.charge; charge < 1; charge += 0.05) assert.ok(litChevrons(charge + 0.05) >= litChevrons(charge));
  assert.equal(formatDraftPoints(1240), '1,240');
  assert.equal(formatDraftPoints(80), '80');
  assert.ok(DRAFT_METER.tunnel.withBlur < DRAFT_METER.tunnel.alone);
  const css = readFileSync(resolve(root, 'styles', 'hud.css'), 'utf8');
  for (const rule of ['.dm {', '.dm.on {', '.dm.banked .dm-points', '.dm-chev i.lit', '.draft-tunnel {']) assert.ok(css.includes(rule), rule);
});

test('R292: the wind streaks come off the car ahead, open into a cone round the car (never under it) and run past the camera', () => {
  const shape = { half: 2.2, halfWidth: 0.86, roof: 1.25 };
  const { front, back } = streakSpan(shape);
  assert.ok(front > shape.half + 8, 'from the leading car’s tail');
  assert.ok(back < -shape.half - 8, 'past the chase camera');
  for (let z = back; z <= front; z += 0.25) {
    for (let angle = -DRAFT_STREAKS.sweep; angle <= DRAFT_STREAKS.sweep + 1e-9; angle += 0.125) {
      for (const out of [0, DRAFT_STREAKS.spread / 2, DRAFT_STREAKS.spread]) {
        const p = streakPoint(shape, z, angle, out);
        assert.ok(p.y >= DRAFT_STREAKS.floor - 1e-9, `above the road at z ${z.toFixed(2)}`);
        if (Math.abs(z) < shape.half) assert.ok(Math.abs(p.x) > shape.halfWidth || p.y > shape.roof, `clear of the body at z ${z.toFixed(2)}, angle ${angle.toFixed(2)}`);
      }
    }
  }
  // Narrow off the car ahead, the body's size round it, wider behind.
  assert.ok(coneScale(shape, front) < 0.5);
  assert.ok(Math.abs(coneScale(shape, 0) - 1) < 1e-9);
  assert.ok(coneScale(shape, back) > 1.25);
  // Faster and longer with speed.
  assert.ok(airSpeed(300) > airSpeed(180));
  assert.equal(airSpeed(0), DRAFT_STREAKS.minFlow);
  assert.ok(streakLength(300) > streakLength(150) + 1.5);
});

test('R292: streaks show with the charge only: bright heads, fading tails, fading in off the car ahead and out behind', () => {
  const shape = { half: 2.2, halfWidth: 0.86, roof: 1.25 };
  const { front, back } = streakSpan(shape);
  assert.equal(streakFade(shape, 0, 0, 0), 0);
  assert.equal(streakFade(shape, 0, 0, DRAFT_STREAKS.minimum / 2), 0);
  assert.equal(streakFade(shape, front, 0, 1), 0);
  assert.equal(streakFade(shape, back, 0, 1), 0);
  assert.ok(streakFade(shape, 0, 0, 1) > streakFade(shape, 0, 0.7, 1), 'the head outshines the tail');
  assert.ok(streakFade(shape, 0, 0, 1) > streakFade(shape, 0, 0, 0.4));
  assert.ok(streakFade(shape, 0, 0, 1) <= DRAFT_STREAKS.strength + 1e-9);
});

test('R292: the wind tunnel on screen: a radial blur that reaches further in than the speed blur, cold and darker edges', () => {
  assert.ok(POST.draftBlur.amount > 0);
  assert.ok(POST.draftBlur.inner < 0.22, 'reaches further in than the speed blur');
  assert.ok(POST.draftBlur.inner > 0.05, 'the middle, where the car ahead is, stays sharp');
  assert.ok(POST.draftBlur.cool > 0 && POST.draftBlur.darken > 0);
  const post = read('render', 'post.ts');
  assert.match(post, /uniform float uDraft;/);
  assert.match(post, /speed\.uniforms\.uDraft\.value = Math\.min\(1, Math\.max\(0, frame\.draft \?\? 0\)\)/);
  assert.match(read('renderer.ts'), /draft: mode === 'race' \? state\.draft \?\? 0 : 0,/);
});

test('R292: in the draft the view widens a little and the air buffets it; it eases back out', () => {
  const run = (draft: number, seconds: number) => {
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
    const rig = createChaseRig();
    rig.setPreset(CAMERA_PRESETS.findIndex(preset => !preset.mounted));
    const position = new THREE.Vector3();
    const input: ChaseInput = { position, bodyYaw: 0, travelYaw: 0, roadYaw: 0, grade: 0, speedKmh: 240, slip: 0, steering: 0, draft };
    for (let t = 0; t < seconds; t += 1 / 60) {
      position.z += 66 / 60;
      rig.update(camera, input, 1 / 60);
    }
    return camera.fov;
  };
  const free = run(0, 3);
  const towed = run(1, 3);
  assert.ok(towed - free > DRAFT_CAM.fov * 0.85 && towed - free < DRAFT_CAM.fov * 1.05, `${(towed - free).toFixed(2)}°`);
  assert.ok(DRAFT_CAM.buffet > 0 && DRAFT_CAM.buffet < 0.004, 'a buffet, not a shake');
  assert.match(read('renderer.ts'), /launchRev, draft: mode === 'race' \? state\.draft \?\? 0 : 0,/);
});

test('R292: the anime lines stay white and add only a little in the draft; the tunnel and the streaks carry it', () => {
  assert.ok(SPEED_LINES.draftBoost > 0 && SPEED_LINES.draftBoost <= 0.15);
  assert.ok(!('draftTint' in SPEED_LINES));
  assert.doesNotMatch(read('render', 'speedLines.ts'), /rgba\(\$\{tint\}/);
});

test('R254: the tunnel of air swells with the charge (at speed), the open wind ducks under it', () => {
  const none = slipstreamSound(0, 220);
  assert.equal(none.tunnel, 0);
  assert.equal(none.wind, 1);
  const full = slipstreamSound(1, 220);
  assert.ok(Math.abs(full.tunnel - SLIP_SOUND.tunnel) < 1e-9);
  assert.ok(Math.abs(full.wind - SLIP_SOUND.duck) < 1e-9);
  let last = -1;
  for (let draft = 0; draft <= 1; draft += 0.1) {
    const sound = slipstreamSound(draft, 220);
    assert.ok(sound.tunnel >= last);
    last = sound.tunnel;
  }
  assert.equal(slipstreamSound(1, 60).tunnel, 0, 'no slipstream sound at a crawl');
  assert.ok(slipstreamSound(1, 300).band > slipstreamSound(1, 120).band, 'it climbs with speed');
});

test('R292: the counter has its own sounds (sucked in, the cash-in) in place of the old ping when the charge filled', () => {
  const sfx = read('audio', 'sfx.ts');
  assert.match(sfx, /const slip = slipstreamSound\(state\.draft \?\? 0, state\.speed\)/);
  assert.match(sfx, /setSmooth\(tunnelGain\.gain, slip\.tunnel, context, 0\.18\)/);
  assert.doesNotMatch(sfx, /slipCueFires|slipstreamCue/);
  const arcade = read('audio', 'arcade.ts');
  assert.match(arcade, /draft\(kind, points = 0\) \{/);
  const main = read('main.ts');
  assert.match(main, /event\.type === 'draft-start'\) audio\.playDraft\('in'\)/);
  assert.match(main, /event\.type === 'draft-bank'\) \{ draftMeter\.bank\(event\.points\); audio\.playDraft\('bank', event\.points\);/);
  assert.match(main, /if \(event\.id !== 'slipstream'\) audio\.playSkill/);
});

test('R292: wired for both cars, the counter in every mode (CHALLENGE and duel), the duel’s SLIPSTREAM tag gone', () => {
  const renderer = read('renderer.ts');
  assert.match(renderer, /const wake = createDraftStreaks\(\);\n {2}carGroup\.add\(wake\.mesh\)/);
  assert.match(renderer, /const rivalWake = createDraftStreaks\(\);/);
  assert.match(renderer, /wake\.update\(mode === 'paused' \? 0 : dt, racing \? state\.draft \?\? 0 : 0, state\.speed, camera\)/);
  assert.match(renderer, /rivalWake\.update\(mode === 'paused' \? 0 : dt, racing \? s\.draft \?\? 0 : 0, s\.speed, camera\)/);
  const main = read('main.ts');
  assert.match(main, /const draftMeter = createDraftMeter\(getElement\('hud'\), getElement\('viewport'\)\);/);
  assert.match(main, /draftMeter\.update\(\{ run: skillChain\.draft, charge: state\.draft \?\? 0, active: mode === 'race', blur: quality !== 'low' \}/);
  assert.match(main, /skillChain = createSkillChain\(\);\n {2}draftMeter\.reset\(\);/);
  assert.doesNotMatch(read('ui', 'battleHud.ts'), /bh-slip/);
  assert.doesNotMatch(readFileSync(resolve(root, 'styles', 'battle.css'), 'utf8'), /bh-slip/);
  // The slipstream itself is the same for the CHALLENGE and the duel (traffic and the other car).
  assert.match(read('physics', 'vehicle.ts'), /bestWake\(/);
});
