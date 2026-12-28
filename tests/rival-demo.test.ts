// R264: in the RIVAL SELECT the car on show was the rival's own, alone, in a demo: a grip run and a drift taking
// turns, and now and then (rarely) a stretch up on two wheels. R332 parked the rival instead (the module stays, unused).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { RIVAL_DEMO, createRivalDemo, nextAct, stepRivalDemo, type DemoAct } from '../src/render/rivalDemo.ts';

const root = resolve(import.meta.dirname, '..', 'src');
const read = (...parts: string[]) => readFileSync(resolve(root, ...parts), 'utf8');

/** The acts a demo plays over `seconds`, in order, and its poses every `dt`. */
function play(seed: number, seconds: number, dt = 1 / 30) {
  const demo = createRivalDemo(seed);
  const acts: DemoAct[] = [];
  const poses = [];
  for (let t = 0; t < seconds; t += dt) {
    const pose = stepRivalDemo(demo, dt);
    if (acts[acts.length - 1] !== pose.act) acts.push(pose.act);
    poses.push(pose);
  }
  return { acts, poses };
}

test('R264: grip runs and drifts take turns; two wheels now and then, rarely, never twice running', () => {
  assert.equal(nextAct('drive', 0, 9, -Infinity), 'drift');
  assert.equal(nextAct('two', 0, 9, 8), 'drift');
  assert.equal(nextAct('drift', 0, 1, -Infinity), 'drive', 'not in the first acts');
  assert.equal(nextAct('drift', 0, 6, 4), 'drive', 'a gap between two of them');
  assert.equal(nextAct('drift', 0, 9, -Infinity), 'two');
  assert.equal(nextAct('drift', RIVAL_DEMO.two.chance + 0.01, 9, -Infinity), 'drive');
  let total = 0;
  let two = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { acts } = play(seed, 600, 1 / 10);
    assert.equal(acts[0], 'drive');
    assert.equal(acts[1], 'drift');
    for (let i = 1; i < acts.length; i++) {
      assert.notEqual(acts[i], acts[i - 1]);
      // Every other act is a drift.
      assert.equal(acts[i] === 'drift', acts[i - 1] !== 'drift', `${seed}: ${acts.slice(i - 1, i + 1)}`);
    }
    total += acts.length;
    two += acts.filter(act => act === 'two').length;
  }
  const share = two / total;
  assert.ok(share > 0.02 && share < 0.1, `two wheels ${(share * 100).toFixed(1)}% of the acts (rare)`);
});

test('R264: the poses: straight and smokeless on grip, sideways in smoke in the drift, rolled up only on two wheels', () => {
  const { poses } = play(7, 900);
  const by = (act: DemoAct) => poses.filter(pose => pose.act === act);
  assert.ok(by('two').length > 0, 'this seed reaches two wheels');
  const drive = by('drive').filter(pose => pose.distance > 0 && Math.abs(pose.lean) < 1e-6);
  assert.ok(drive.length && drive.every(pose => Math.abs(pose.slip) < 0.1));
  assert.ok(Math.max(...by('drift').map(pose => Math.abs(pose.slip))) > RIVAL_DEMO.drift.angle * 0.9);
  assert.ok(by('drift').some(pose => pose.drifting) && by('drift').some(pose => !pose.drifting), 'straight at both ends of a drift');
  assert.ok(Math.max(...by('two').map(pose => Math.abs(pose.lean))) > 0.95);
  assert.ok(by('two').every(pose => !pose.drifting));
  assert.ok(poses.filter(pose => pose.act !== 'two').every(pose => Math.abs(pose.lean) < 0.05));
  // Each act eases into the next: no jumps from one frame to the next.
  for (let i = 1; i < poses.length; i++) {
    const a = poses[i - 1], b = poses[i];
    assert.ok(Math.abs(b.slip - a.slip) < 0.12 && Math.abs(b.lateral - a.lateral) < 0.25 && Math.abs(b.lean - a.lean) < 0.15 && Math.abs(b.speed - a.speed) < 1.5, `jump at ${i}: ${JSON.stringify([a, b])}`);
    assert.ok(b.distance > a.distance, 'always moving');
  }
});

test('the demo remains detached from the menus and race renderer', () => {
  const menu = read('ui', 'arcadeMenu.ts');
  assert.doesNotMatch(menu, /shot: 'rival'|RIVAL SELECT/);
  const renderer = read('renderer.ts');
  // R332 took the demo out (the module stays, unused): the rival stands still in its parking bay.
  assert.doesNotMatch(renderer, /rivalDemo|stepRivalDemo|forceRivalDemo/);
  assert.match(renderer, /const empty = mode === 'garage' && \(garageView\.shot === 'scenery' \|\| garageView\.shot === 'rival'/);
  assert.match(renderer, /template === rivalTemplate/);
});
