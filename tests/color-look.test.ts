import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUITS } from '../src/circuits';
import { BLOOM, bloomOver, bloomShare } from '../src/render/bloom';
import { gradeColor } from '../src/render/colorGrade';
import { GRADED_CIRCUITS, STUDIO_LOOK, lookAt, type Look } from '../src/render/looks';
import { createAtmosphere } from '../src/render/atmosphere';

const SHARES = [0, .1, .25, .4, .55, .7, .85, 1];
const looks: [string, Look][] = CIRCUITS.flatMap(({ id }) => SHARES.map((share): [string, Look] => [`${id} ${share}`, lookAt(id, share)]));
const luma = ([r, g, b]: readonly number[]) => r * .2126 + g * .7152 + b * .0722;
const hue = ([r, g, b]: readonly number[]) => (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180 / Math.PI + 360) % 360;
const away = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
/** Lit colours of the game, in linear light: the orange track, blue and yellow pieces, foliage, silver paint. */
const PAINTS = { orange: [.90, .16, .02], blue: [.01, .07, .62], yellow: [.80, .72, .03], leaf: [.10, .34, .05], silver: [.42, .43, .45] };

test('R408: every circuit is developed on its own, and its look moves with the course without steps', () => {
  assert.deepEqual([...GRADED_CIRCUITS].sort(), CIRCUITS.map(circuit => circuit.id).sort());
  for (const { id } of CIRCUITS) {
    let before = gradeColor(PAINTS.silver, lookAt(id, 0));
    for (let share = .01; share <= 1; share += .01) {
      const now = gradeColor(PAINTS.silver, lookAt(id, share));
      assert.ok(now.every((value, i) => Math.abs(value - before[i]) < .012), `${id}: step at ${share.toFixed(2)}`);
      before = now;
    }
  }
});

test('R406: shadows lean to blue and lights to gold, over a curve that keeps its order', () => {
  for (const [where, look] of looks) {
    const dark = gradeColor([.02, .02, .02], look), light = gradeColor([.6, .6, .6], look);
    assert.ok(dark[2] / dark[0] > light[2] / light[0] * 1.12, `${where}: two temperatures`);
    let before = -1;
    for (let value = 0; value <= 3; value += .01) {
      const tone = luma(gradeColor([value, value, value], look));
      assert.ok(tone >= before - 1e-6, `${where}: ${value} got darker than what is below it`);
      before = tone;
    }
  }
});

test('R406/R408: blacks keep detail, whites do not clip and the colours of the game are still themselves', () => {
  for (const [where, look] of looks) {
    const black = gradeColor([0, 0, 0], look);
    assert.ok(luma(black) < .002, `${where}: black stays black`);
    assert.ok(luma(gradeColor([.012, .012, .012], look)) > luma(black) * 1.5 + .0004, `${where}: detail in the dark`);
    assert.ok(Math.min(...gradeColor([.75, .75, .75], look)) < .97, `${where}: sunlit white has room above it`);
    for (const [name, paint] of Object.entries(PAINTS)) {
      const shown = gradeColor(paint, look);
      if (name === 'silver') assert.ok(Math.max(...shown) / Math.min(...shown) < 1.6, `${where}: silver is not tinted: ${shown}`);
      else assert.ok(away(hue(shown), hue(paint)) < 16, `${where}: ${name} turned ${away(hue(shown), hue(paint)).toFixed(0)}°`);
    }
  }
});

test('the garage shows the paint as it is', () => {
  for (const paint of Object.values(PAINTS)) {
    const shown = gradeColor(paint, STUDIO_LOOK);
    assert.ok(away(hue(shown), hue(paint)) < 8);
    assert.ok(Math.abs(Math.sqrt(luma(shown)) - Math.sqrt(luma(paint))) < .07);
  }
});

test('R407: only lights glow, softly from the threshold up, and the glow never reaches white', () => {
  const air = createAtmosphere();
  for (const { id, profile } of CIRCUITS) for (const share of SHARES) {
    const { bloomThreshold, bloomStrength } = air.get(share * profile.length, id);
    // Cloud, snow and sunlit track stay under the knee; the sun, the lava and the lamps are over it.
    assert.equal(bloomShare(bloomThreshold * (1 - BLOOM.knee) - .001, bloomThreshold), 0);
    assert.ok(bloomThreshold * (1 - BLOOM.knee) >= .69 && bloomStrength <= .6, `${id} ${share}`);
  }
  let before = 0;
  for (let level = .5; level < 6; level += .01) {
    const share = bloomShare(level, 1.2);
    assert.ok(share >= before - 1e-9 && share < 1 && share - before < .03, `soft at ${level.toFixed(2)}`);
    before = share;
  }
  assert.ok(Math.abs(BLOOM.rings.reduce((sum, ring) => sum + ring, 0) - 1) < 1e-9);
  for (const picture of [0, .2, .6, .95]) for (const glow of [0, .1, 1, 5]) {
    const shown = bloomOver(picture, glow);
    assert.ok(shown >= picture && shown < 1 + 1e-9);
  }
});
