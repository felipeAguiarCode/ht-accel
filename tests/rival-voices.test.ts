import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { CARS } from '../src/game';
import { ALL_RIVALS } from '../src/battle/rivals';
import { drawRivals } from '../src/battle/packRace';

test('AI opponents reuse the collection and do not depend on character assets', () => {
  assert.deepEqual(ALL_RIVALS.map(driver => driver.carId), CARS.map(car => car.id));
  assert.ok(ALL_RIVALS.every(driver => driver.id === driver.carId && !driver.quote));
  for (const path of ['src/battle/lines/persona','source-assets/rivals','dist/assets/faces','dist/assets/ui/rivals']) {
    assert.equal(existsSync(path), false, path);
  }
  assert.equal(readdirSync('dist/assets/models').some(file => file.startsWith('traffic-')), false);
  const pack = drawRivals(3, undefined, () => .43, CARS[0].id);
  assert.equal(new Set([CARS[0].id, ...pack.map(driver => driver.carId)]).size, 4);
});
