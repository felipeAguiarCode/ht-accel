import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlatSample, getRoadSample } from '../src/track';
import { REINO_VULCAO, volcanoLayout } from '../src/tracks/reinoVulcao';
import { JUMP_SHAPES } from '../src/trackPieces.ts';

test('Reino do Vulcão is a repeatable mountain pass, downhill all the way between its jumps', () => {
  const { track, length, joints } = volcanoLayout();
  assert.equal(length, REINO_VULCAO.profile.length);
  assert.deepEqual(joints, volcanoLayout().joints);
  assert.notDeepEqual(joints, volcanoLayout(2).joints);
  assert.ok(track.elevation(0) - track.elevation(length) > 1300);
  const flat = createFlatSample();
  let maxGrade = 0;
  let maxBank = 0;
  for (let s = 0; s <= length; s += 8) {
    const { z } = track.sampleInto(s, flat);
    const { z: ahead } = track.sampleInto(s + 1, flat);
    assert.ok(ahead > z, `curve reverses the downhill corridor at ${s} m`);
    const grade = track.grade(s);
    // R418: a ramp climbs and falls away again on top of the pass.
    if (REINO_VULCAO.jumps!.some(({ at, kind }) => s > at - JUMP_SHAPES[kind].up - 12 && s < at + JUMP_SHAPES[kind].down + 12)) continue;
    assert.ok(grade < -.04 && grade > -.23, `grade at ${s} m: ${grade}`);
    maxGrade = Math.max(maxGrade, -grade);
    maxBank = Math.max(maxBank, Math.abs(getRoadSample(s, track).bank ?? 0));
  }
  assert.ok(maxGrade > .20 && maxBank > .34);
  assert.equal(REINO_VULCAO.stages.at(-1)?.end, length);
});
