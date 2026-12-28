import assert from 'node:assert/strict';
import { withStorage } from '../driver.mjs';

// Check keyboard navigation and the confirmed choices when going back through Arcade setup.
export default async function arcadeOrder(game, { modes = 'challenge,race,race4,grid' } = {}) {
  const screen = async expected => {
    const deadline = Date.now() + 20000;
    while (await game.screen() !== expected && Date.now() < deadline) await game.sleep(80);
    assert.equal(await game.screen(), expected);
  };
  const go = async (key, expected) => {
    await game.tap(key);
    await screen(expected);
  };
  const click = selector => game.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  // The car screen ignores ENTER until its model is loaded: press again until it moves on.
  const customize = async () => {
    const end = Date.now() + 60000;
    while (await game.screen() === 'car' && Date.now() < end) await game.press('Enter', 1200);
    await screen('variant');
  };

  for (const mode of modes.split(',')) {
    await withStorage(game, { 'rosso-driver-name': 'TESTE', 'rosso-game-type': mode, 'rosso-circuit': 'forja-solar' });
    await game.waitFor(state => state.assetsReady && !state.mobileWarning, 90000);
    await game.debug('menus', 'arcade');
    await click(`[data-game="${mode}"]`);
    await screen('car');
    await customize();
    await click('[data-variant-next]');
    await screen('paint');
    await go('Enter', 'track');
    // CIRCUIT RACE lists the lap circuits, the other modes the point-to-point ones.
    const circuit = mode === 'grid' ? 'pico-cobalto' : 'reino-gelo';
    await click(`[data-circuit="${circuit}"]`);
    await go('Enter', 'setup');
    await go('Escape', 'track');
    assert.equal(await game.evaluate("document.querySelector('.cab-track.selected').dataset.circuit"), circuit);
    await go('Escape', 'paint');
    await go('Escape', 'variant');
    await go('Escape', 'car');
    await go('Escape', 'arcade');
    console.log(mode, 'Arcade choices and back navigation verified.');
  }
}
