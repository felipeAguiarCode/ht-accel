// Verifies the procedural cutover and checks that leaving a stretch of road disposes its plant geometry.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { waitForRaceStart, withStorage } from '../driver.mjs';

const PLANT_ASSET = /\/(?:tree_(?:pine|oak|palm)|woodland_[^/]+|touge_(?:pine_\w+|birch|maple|bush|fern|reeds|susuki|cattail)|sakura_(?:tree_\w+|maple_\w+|weeping|cedar)|coast_(?:agave|bougainvillea|cypress|palm)|miami_palm(?:_curved)?)\.glb$/i;
const SITES = [
  ['coast', 1500, 4500, 'day', 'dry'],
  ['sakura', 1350, 5150, 'night', 'rain'],
  ['miami', 1500, 13200, 'day', 'dry'],
];

function localPopulation(game) {
  return game.evaluate(`(() => {
    const { scene, camera } = window.__rossoDebug.three();
    const plants = [];
    const center = camera.position.clone();
    scene.traverseVisible(node => {
      if (!node.userData.plants) return;
      node.geometry.boundingBox.getCenter(center);
      if (Math.hypot(center.x - camera.position.x, center.z - camera.position.z) > 205) return;
      plants.push([center.x, center.z, node.userData.plants].join(','));
    });
    return plants.sort();
  })()`);
}

export default async function vegetation(game, { quality = 'high', capture = 'true' } = {}) {
  await withStorage(game, { 'rosso-quality': quality, 'rosso-driver-name': 'VEGETAÇÃO' });
  await game.evaluate('performance.setResourceTimingBufferSize(5000)');
  const ready = await game.waitFor(state => state.assetsReady, 90000);
  if (ready.mobileWarning) await game.press('Enter');
  await game.debug('load', 0, false);
  const report = [];
  for (const [circuit, first, second, lighting, weather] of SITES) {
    await game.debug('race', { circuit, course: 'free' });
    await game.debug('skipLoading');
    const start = await waitForRaceStart(game);
    assert.ok(start.renderer.vegetation.atlases > 0, `${circuit} prepared an atlas on the loading screen`);
    assert.equal(start.renderer.weather.choice, weather);
    await game.debug('panel', false);
    await game.debug('view', { ahead: -14, up: 5, left: 5.5, lookAhead: 32, road: true });
    const visit = async distance => {
      const { frames } = await game.getState();
      await game.debug('teleport', distance, 0, 1, 0);
      try {
        return await game.waitFor(state => state.frames > frames + 2 && Math.abs(state.distance - distance) < 3 &&
          state.renderer.vegetation.plants > 0 && state.renderer.vegetation.queued === 0, 90000);
      } catch (cause) {
        const state = await game.getState();
        throw new Error(`${circuit} at ${distance} m: ${JSON.stringify(state.renderer.vegetation)}`, { cause });
      }
    };
    const initial = await visit(first);
    const initialPlants = await localPopulation(game);
    assert.ok(initialPlants.length > 0, `${circuit} grew plants near the camera`);
    const watched = await game.evaluate(`(() => {
      let count = 0;
      const disposed = [];
      window.__vegetationDisposed = disposed;
      window.__rossoDebug.three().scene.traverse(node => {
        if (!node.userData.plants) return;
        count++;
        node.geometry.addEventListener('dispose', () => disposed.push(node.id));
      });
      return count;
    })()`);
    assert.ok(watched > 0, `${circuit} made plant batches`);
    const next = await visit(second);
    const disposed = await game.evaluate('window.__vegetationDisposed.length');
    assert.ok(disposed > 0, `${circuit} released plant geometry while streaming`);
    if (capture !== 'false') {
      await game.shot(`${circuit}-${weather}`);
    }
    await visit(first);
    assert.deepEqual(await localPopulation(game), initialPlants,
      `${circuit} recreated the same plant population after eviction`);
    await game.debug('view', null);
    report.push({ circuit, initial: initial.renderer.vegetation, next: next.renderer.vegetation, disposed });
  }
  const requested = await game.evaluate("performance.getEntriesByType('resource').map(entry => entry.name)");
  const legacy = requested.filter(url => PLANT_ASSET.test(new URL(url).pathname));
  assert.deepEqual(legacy, []);
  writeFileSync(join(game.outDir, 'vegetation.json'), JSON.stringify({ report, legacyRequests: legacy }, null, 2));
  console.log(report, 'legacy GLB requests', legacy.length);
}
