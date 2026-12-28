import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getCircuit } from '../src/circuits';
import { orangeTrackLayout } from '../src/procedural/orangeTrack/layout';
import { createFlatSample, getRoadSample, roadPoint } from '../src/track';
import { courseDistance } from '../src/stunts';
import { FORJA_SOLAR } from '../src/tracks/forjaSolar';

test('Forja Solar generates a continuous, repeatable alignment with banked curves and a layered crossing', () => {
  const first = orangeTrackLayout(), again = orangeTrackLayout(), alternate = orangeTrackLayout(59);
  assert.deepEqual(first.joints, again.joints);
  assert.notDeepEqual(first.joints, alternate.joints);
  // R427: the course is the layout and its loops.
  assert.equal(courseDistance(FORJA_SOLAR.track(), first.length), FORJA_SOLAR.profile.length);
  assert.ok(first.length > 10000);
  const track = first.track;
  const a = track.sampleInto(2115, createFlatSample());
  const b = track.sampleInto(7036, createFlatSample());
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 14);
  assert.ok(b.y - a.y > 80);
  assert.ok(track.multilevel);

  let peakBank = 0, peakGrade = 0;
  for (let distance = 0; distance <= first.length; distance += 8) {
    const road = getRoadSample(distance, track);
    const bank = road.bank ?? 0;
    const across = roadPoint(road, 4).y - roadPoint(road, -4).y;
    assert.ok(Math.abs(across - Math.tan(bank) * 8) < 1e-10);
    assert.ok(Math.abs(bank - (track.bank?.(distance + 1) ?? 0)) < .024);
    assert.ok(bank * road.curvature <= .00015);
    peakBank = Math.max(peakBank, Math.abs(bank));
    peakGrade = Math.max(peakGrade, Math.abs(track.grade(distance)));
  }
  assert.ok(peakBank > .39 && peakBank < .51);
  // R428: the lips of the broken bridges climb more than any ramp of the road.
  assert.ok(peakGrade > .13 && peakGrade < .2);
  assert.equal(getCircuit('forja-solar').id, 'forja-solar');
  assert.equal(getCircuit('monaco').id, 'forja-solar');
});
