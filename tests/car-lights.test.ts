import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolve } from 'node:path';
import { CARS } from '../src/game.ts';
import { flameHsl } from '../src/carLights.ts';
import { PROCEDURAL_OPTICS } from '../src/content/proceduralOptics.ts';
import { HEAD_BEAMS, poolBrightness, poolOnRoad } from '../src/render/headBeams.ts';
import { headlightLevel } from '../src/render/vehicleOptics.ts';

const root = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => fs.readFileSync(resolve(root, ...parts), 'utf8');

test('versus introductions turn the lamps on even in full daylight', () => {
  assert.equal(headlightLevel(0, false), 0);
  assert.equal(headlightLevel(0.6, false), 0.6);
  assert.equal(headlightLevel(0, true), 0.8);
});

test('the procedural chassis have distinct measured optics and exhaust ports', () => {
  const tints = new Set<string>();
  for (const car of CARS) {
    const optics = PROCEDURAL_OPTICS[car.id];
    assert.ok(optics && optics.front[0] < -1.6, car.id);
    assert.ok(optics.rear.every(([x, y]) => x > 1.5 && y > .25), car.id);
    if (car.engineSound === 'electric') assert.deepEqual(optics.exhaust, [], car.id);
    else if (optics.exhaustDirections) {
      assert.equal(optics.exhaust.length, 8, car.id);
      assert.equal(optics.exhaustDirections.length, optics.exhaust.length, car.id);
      for (const [index, [, height, side]] of optics.exhaust.entries()) {
        assert.ok(height > .18 && Math.abs(side) > .8, car.id);
        assert.ok(optics.exhaustDirections[index][2] * side > 0, car.id);
      }
    } else assert.ok(optics.exhaust.length && optics.exhaust.every(([x, y]) => x > 1.65 && y < .7), car.id);
    assert.equal(new Set(optics.exhaust.map(point => point.join(','))).size, optics.exhaust.length, car.id);
    tints.add(flameHsl(car.id).join(','));
  }
  assert.equal(tints.size, CARS.length);
  assert.equal(PROCEDURAL_OPTICS['toyota-mr2-aw11'].popup?.node, 'Pod');
  assert.equal(PROCEDURAL_OPTICS.f40.popup?.node, 'PopUp');
  const bmw = PROCEDURAL_OPTICS['bmw-m3-gtr-e46'];
  for (const skin of ['wanted', 'motorsport']) {
    assert.ok(bmw.exhaustBySkin?.[skin].every(([x, , z]) => x < .65 && z < -.9));
    assert.equal(bmw.exhaustYawBySkin?.[skin], Math.PI / 2);
  }
});

test('R253: the light pool on the road — dark under the bumper, bright a few metres ahead, gone at the far end, on the tarmac only', () => {
  const lampX = 0.6;
  assert.equal(poolBrightness(0, 0, lampX), 0, 'nothing under the bumper');
  const near = poolBrightness(lampX, 6, lampX);
  assert.ok(near > 0.5, `bright a few metres ahead (${near.toFixed(2)})`);
  assert.ok(poolBrightness(lampX, 20, lampX) < near, 'dims with the distance');
  assert.equal(poolBrightness(0, HEAD_BEAMS.poolFar, lampX), 0, 'gone at the far end');
  // Symmetric about the car's axis, darker far off to the side.
  assert.equal(poolBrightness(-1.1, 8, lampX).toFixed(6), poolBrightness(1.1, 8, lampX).toFixed(6));
  assert.ok(poolBrightness(4, 6, lampX) < poolBrightness(0.6, 6, lampX) * 0.2);
  // Widens with the distance: at 2 m off the axis there is more light at 15 m than at 4 m (relative to the lobe).
  assert.ok(poolBrightness(2, 15, lampX) / poolBrightness(lampX, 15, lampX) > poolBrightness(2, 4, lampX) / poolBrightness(lampX, 4, lampX));
  // On the tarmac all of it, past the shoulder none.
  assert.equal(poolOnRoad(0, 5.5, 7), 1);
  assert.equal(poolOnRoad(5.7, 5.5, 7), 1);
  assert.equal(poolOnRoad(-9, 5.5, 7), 0);
  // Cool white, not the street lamps' sodium orange.
  const blue = HEAD_BEAMS.color & 0xff, red = HEAD_BEAMS.color >> 16;
  assert.ok(blue >= red, 'cool white');
});
