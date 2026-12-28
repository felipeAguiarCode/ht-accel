import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { createAtmosphere } from '../src/render/atmosphere';
import { setWaterAtmosphere, waterMaterial } from '../src/procedural/water';

test('sea and bank meshes share the ripple data and can be lit and unloaded independently', () => {
  const sea = waterMaterial('sea'), lake = waterMaterial('lake', true);
  const oceanTile = sea.uniforms.uRipples.value, lakeTile = lake.uniforms.uRipples.value;
  assert.equal(oceanTile.source, lakeTile.source);
  assert.notEqual(oceanTile, lakeTile);
  assert.equal(lake.vertexColors, true);
  const sky = createAtmosphere().get();
  sky.waterSky = { top: new THREE.Color('#12303c'), horizon: new THREE.Color('#517780') };
  setWaterAtmosphere(lake, sky, new THREE.Vector3(0, 1, 0));
  assert.ok(lake.uniforms.uHorizon.value.equals(sky.waterSky.horizon));
  assert.ok(sea.uniforms.uWave.value.x > lake.uniforms.uWave.value.x);
  let released = 0;
  oceanTile.addEventListener('dispose', () => { released++; });
  lake.dispose();
  assert.equal(released, 0);
  sea.dispose();
  assert.equal(released, 1);
});
