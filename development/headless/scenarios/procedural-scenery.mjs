// Run with node --import tsx development/headless/run.mjs procedural-scenery --serve.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { proceduralSceneryIds } from '../../../src/procedural/sceneryRecipes.ts';
import { vegetationSpecies } from '../../../src/procedural/vegetation.ts';
import { placeForPhoto, waitForRaceStart, withStorage } from '../driver.mjs';

const sites = [
  { circuit: 'coast', where: 340, remote: 4400, weather: 'dry', lighting: 'day', left: 7, lookLeft: 5 },
  { circuit: 'touge', where: 7706, remote: 3630, weather: 'dry', lighting: 'night', left: 4, lookLeft: 5 },
  { circuit: 'sakura', where: 9705, remote: 1500, weather: 'rain', lighting: 'night', left: 7, lookLeft: 48 },
  { circuit: 'miami', where: 1400, remote: 7900, weather: 'dry', lighting: 'day', left: 5, lookLeft: -5 },
  { circuit: 'c1-inner', game: 'race', where: 2200, remote: 6450, weather: 'dry', lighting: 'night', left: 6, lookLeft: 8 },
  { circuit: 'kasumi-expressway', game: 'race', where: 8910, remote: 6264, weather: 'dry', lighting: 'day', left: 10, lookLeft: 14 },
  { circuit: 'aonami-crossway', game: 'race', where: 1090, remote: 14300, weather: 'dry', lighting: 'day', left: 11, lookLeft: 19 },
];

export default async function proceduralScenery(game, { quality = 'high', circuits = '' } = {}) {
  const selected = circuits ? new Set(circuits.split(',')) : null;
  await withStorage(game, { 'rosso-quality': quality, 'rosso-driver-name': 'SCENERY' });
  await game.evaluate('performance.setResourceTimingBufferSize(8000)');
  const ready = await game.waitFor(state => state.assetsReady, 90000);
  if (ready.mobileWarning) await game.press('Enter');
  await game.debug('load', 0, false);
  const report = [];
  for (const site of sites.filter(site => !selected || selected.has(site.circuit))) {
    const started = Date.now();
    await game.debug('race', { circuit: site.circuit, course: 'free', game: site.game ?? 'challenge' });
    await game.debug('skipLoading');
    const start = await waitForRaceStart(game);
    const readyMs = Date.now() - started;
    assert.ok(start.renderer.scenery.placements > 0, site.circuit);
    await game.debug('panel', false);
    await game.evaluate(`document.head.append(Object.assign(document.createElement('style'), {
      textContent: 'body:has(#garage.hidden) > :not(#viewport) { visibility: hidden !important; }'
    })) && true`);
    await game.debug('view', { ahead: -11, up: 7, left: site.left, lookAhead: 35, lookLeft: site.lookLeft, road: true });
    const visit = async distance => {
      const { frames } = await game.getState();
      await placeForPhoto(game, distance, 0, 1, 0);
      return game.waitFor(s => s.frames > frames + 3 && Math.abs(s.distance - distance) < 3 &&
        s.renderer.scenery.visible > 0 && s.renderer.scenery.queued === 0, 90000);
    };
    const initial = await visit(site.where);
    const intensity = await game.evaluate("window.__rossoDebug.three().scene.getObjectByName('player-headlight').intensity");
    assert.ok(Number.isFinite(intensity), `${site.circuit} has a valid headlight intensity`);
    if (site.circuit === 'miami') assert.equal(intensity, 0, 'Daylight on Ocean Drive with the lamps switched off');
    await game.shot(`${site.circuit}-${site.weather}`);
    const watched = await game.evaluate(`(() => {
      let watched = 0;
      window.__sceneryDisposals = 0;
      window.__rossoDebug.three().scene.traverseVisible(node => {
        if (!node.userData.sceneryCount) return;
        watched++;
        node.geometry.addEventListener('dispose', () => window.__sceneryDisposals++);
      });
      return watched;
    })()`);
    assert.ok(watched > 0, site.circuit);
    const remote = await visit(site.remote);
    const released = await game.evaluate('window.__sceneryDisposals');
    assert.ok(released > 0, `${site.circuit} released scenery geometry while streaming`);
    if (site.circuit === 'kasumi-expressway' || site.circuit === 'aonami-crossway') await game.shot(`${site.circuit}-remote`);
    await game.debug('view', null);
    report.push({ circuit: site.circuit, initial: initial.renderer.scenery, remote: remote.renderer.scenery, released, readyMs });
    console.log(site.circuit, 'released', released, 'ready', readyMs, 'ms');
  }
  const resources = await game.evaluate("performance.getEntriesByType('resource').map(entry => entry.name)");
  const retired = new Set(proceduralSceneryIds.flatMap(id => [id + '.glb', id + '-lod.glb']));
  const legacy = resources.filter(url => {
    const file = new URL(url).pathname.split('/').at(-1);
    return retired.has(file) || (file.endsWith('.glb') && vegetationSpecies(file.slice(0, -4)));
  });
  assert.deepEqual(legacy, []);
  writeFileSync(join(game.outDir, 'scenery.json'), JSON.stringify({ report, legacyRequests: legacy }, null, 2));
}
