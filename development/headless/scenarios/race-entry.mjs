import assert from 'node:assert/strict';
import { waitForRaceStart, withStorage } from '../driver.mjs';

export default async function raceEntry(game) {
  await withStorage(game, {
    'rosso-driver-name': 'TESTE', 'rosso-game-type': 'challenge', 'rosso-course': 'expert', 'rosso-circuit': 'forja-solar',
  });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  const waitScreen = async expected => {
    const end = Date.now() + 20000;
    while (await game.screen() !== expected && Date.now() < end) await game.sleep(100);
    assert.equal(await game.screen(), expected);
  };
  const click = selector => game.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  // The car screen ignores ENTER until its model is loaded: press again until it moves on.
  const customize = async () => {
    const end = Date.now() + 60000;
    while (await game.screen() === 'car' && Date.now() < end) await game.press('Enter', 1200);
    await waitScreen('variant');
  };
  await game.debug('menus', 'arcade');
  assert.deepEqual(await game.evaluate(`Array.from(document.querySelectorAll('[data-game]'), button => button.dataset.game)`), ['challenge', 'race', 'race4', 'grid']);
  assert.equal((await game.getState()).gameType, 'challenge');
  await click('[data-game="race4"]');
  await waitScreen('car');
  await customize();
  await click('[data-variant-next]');
  await waitScreen('paint');
  await game.tap('Enter');
  await waitScreen('track');
  await click('[data-circuit="reino-vulcao"]');
  assert.equal(await game.evaluate(`document.querySelector('.cab-track.selected').dataset.circuit`), 'reino-vulcao');
  await game.tap('Enter');
  await waitScreen('setup');
  assert.match(await game.evaluate(`document.querySelector('.cab-summary').textContent`), /REINO DO VULCÃO.*3 ADVERSÁRIOS/);

  await game.evaluate(`window.raceEntryRandom = Math.random; Math.random = () => .999`);
  await click('[data-choice="manual"]');
  await game.waitFor(state => state.loading, 20000);
  await game.debug('skipLoading');
  const field = async () => {
    const state = await waitForRaceStart(game);
    const pack = await game.debug('packState');
    const rivals = pack.rivals.map(({ id, skin }) => ({ id, skin }));
    assert.equal(new Set(rivals.map(({ id }) => id)).size, 3);
    assert.deepEqual([state.renderer.rival.skin, ...state.renderer.packSkins], rivals.map(({ skin }) => skin));
    assert.equal((await game.debug('traffic')).count, 0);
    return rivals;
  };
  const rivals = await field();
  assert.equal((await game.debug('circuit')).id, 'reino-vulcao');
  await game.evaluate(`Math.random = window.raceEntryRandom; delete window.raceEntryRandom`);
  await game.shot('quatro-carros');
  await game.debug('restart');
  await game.debug('skipLoading');
  assert.deepEqual(await field(), rivals, 'Restart keeps the same drivers and skins');

  for (const mode of ['challenge', 'race', 'grid']) {
    // CIRCUIT RACE runs three laps, on the lap circuits only.
    const circuit = mode === 'grid' ? 'anel-ambar' : 'reino-vulcao';
    await game.debug('race', { circuit, game: mode, course: 'expert' });
    await game.debug('skipLoading');
    await waitForRaceStart(game);
    assert.equal((await game.debug('traffic')).count, 0, mode);
    const duel = await game.debug('battleState');
    assert.equal((await game.debug('circuit')).id, circuit, mode);
    if (mode !== 'grid') assert.equal(await game.debug('packState'), null, mode);
    if (mode === 'challenge') assert.equal(duel, null);
    else {
      assert.equal((await game.getState()).gameType, mode);
      assert.equal((await game.getState()).renderer.rival.skin, duel.rival.skin);
    }
  }
  console.log('Arcade menu, four fields, skin mounting, restart and no-traffic races verified.');
}
