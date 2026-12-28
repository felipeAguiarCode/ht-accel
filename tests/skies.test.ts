import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createAtmosphere, SKY_SUN } from '../src/render/atmosphere';
import { createSkyDome } from '../src/render/skyDome';
import { CIRCUITS } from '../src/circuits';
import { cloudVolume, VOLUME_SIZE } from '../src/render/hdri/cloudVolume';
import { skyRecipe } from '../src/render/hdri/recipes';

test('the shared courses keep daylight and use different procedural cloud cover', () => {
  const sky = createSkyDome(new THREE.Scene(), SKY_SUN);
  const air = createAtmosphere();
  for (const id of ['forja-solar', 'reino-vulcao'] as const) {
    for (const distance of [0, 4000, 14500]) {
      const palette = air.get(distance);
      assert.equal(palette.sunDisk, 1);
      assert.ok(palette.keyIntensity > 2);
      sky.apply(id, palette, distance);
      assert.equal(sky.state().circuit, id);
      assert.equal(sky.state().cloudCover, id === 'reino-vulcao' ? .46 : .34);
      assert.ok(sky.reflection.top.equals(palette.skyTop));
    }
  }
  sky.mesh.geometry.dispose();
  sky.material.dispose();
});

test('R404: every circuit has a sky of its own, and its clouds come from a volume without seams', () => {
  const skies = CIRCUITS.map(({ id }) => skyRecipe(id));
  assert.equal(new Set(skies.map(sky => sky.seed)).size, CIRCUITS.length);
  assert.equal(new Set(skies.map(sky => JSON.stringify([sky.cover, sky.bank, sky.base, sky.top, sky.size]))).size, CIRCUITS.length);
  for (const sky of skies) assert.ok(sky.top > sky.base + .5 && sky.cover >= 0 && sky.cover < .6 && /^#[0-9a-f]{6}$/.test(sky.ground));
  const volume = cloudVolume(), n = VOLUME_SIZE, at = (x: number, y: number, z: number) => volume[(z * n * n + y * n + x) * 2];
  assert.equal(volume.length, n ** 3 * 2);
  for (const face of [(i: number, j: number, k: number) => at(k, i, j), (i: number, j: number, k: number) => at(i, k, j), (i: number, j: number, k: number) => at(i, j, k)]) {
    let inside = 0, wrap = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { inside += Math.abs(face(i, j, n / 2) - face(i, j, n / 2 - 1)); wrap += Math.abs(face(i, j, 0) - face(i, j, n - 1)); }
    assert.ok(wrap < inside * 1.6 + n * n, `the volume wraps (${wrap} vs ${inside})`);
  }
});

test('R403: each kingdom has its hour: jungle and clouds by day into gold, ice under the stars', () => {
  const air = createAtmosphere();
  const at = (id: (typeof CIRCUITS)[number]['id'], share: number) => { const { profile } = CIRCUITS.find(circuit => circuit.id === id)!; const { sunDisk, stars, lamps, skyHorizon } = air.get(share * profile.length, id); return { sunDisk, stars, lamps, warm: skyHorizon.r / skyHorizon.b }; };
  for (const id of ['reino-selva', 'reino-nuvens'] as const) {
    assert.deepEqual([at(id, 0).sunDisk, at(id, 0).stars], [1, 0]);
    assert.ok(at(id, .95).warm > at(id, .1).warm * 1.5, `${id} ends in warm light`);
  }
  assert.deepEqual([at('reino-gelo', 0).sunDisk, at('reino-gelo', 0).stars, at('reino-gelo', 0).lamps], [0, 1, 1]);
  assert.ok(at('reino-gelo', .8).warm > at('reino-gelo', .1).warm * 2, 'the glow of the lava reaches the horizon');
});
