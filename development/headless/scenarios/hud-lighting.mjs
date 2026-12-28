// Exercise the pause HUD through its real controls, then drive through track lights at night.
import assert from 'node:assert/strict';
import { waitForRaceStart } from '../driver.mjs';

export default async function hudLighting(game) {
  async function race(gameType = 'challenge') {
    const ready = await game.waitFor(s => s.assetsReady, 90000);
    if (ready.mobileWarning) await game.press('Enter');
    await game.debug('race', { game: gameType, circuit: 'forja-solar', course: 'free' });
    await game.debug('skipLoading');
    await waitForRaceStart(game);
    await game.debug('panel', false);
  }
  const click = async (selector, text) => {
    const ok = await game.evaluate(`(() => { const button = [...document.querySelectorAll(${JSON.stringify(selector)})].find(b => b.textContent.trim().startsWith(${JSON.stringify(text)})); if (!button) return false; button.click(); return true; })()`);
    assert.ok(ok, 'Missing control ' + text);
    await game.sleep(130);
  };
  const display = selector => game.evaluate('getComputedStyle(document.querySelector(' + JSON.stringify(selector) + ')).display');
  const set = async (label, value) => {
    if (await game.evaluate('!!document.querySelector(".pz-root[data-page=hud]")')) {
      await click('.pz-hud-row', label);
      await game.press(value === 'ON' ? 'ArrowRight' : 'ArrowLeft');
      return;
    }
    await click('.pz-card', label); await click('.pz-choice', value); await game.press('Escape');
  };
  await race();
  await game.press('Escape');
  await game.waitFor(s => s.mode === 'paused');
  await click('.pz-button', 'HUD');
  await game.shot('pause-hud');
  const hudValue = label => game.evaluate(
    `[...document.querySelectorAll('.pz-hud-row')].find(card => card.querySelector('span').textContent === ${JSON.stringify(label)})?.querySelector('[data-value]').textContent`);
  assert.equal(await hudValue('DRIFT BOX SYSTEM'), 'OFF');
  assert.equal(await hudValue('CURVE WARNING SYSTEM'), 'ON');
  await set('DRIFT BOX SYSTEM', 'ON');
  assert.equal(await hudValue('DRIFT BOX SYSTEM'), 'ON');
  assert.equal(await hudValue('CURVE WARNING SYSTEM'), 'OFF');
  await set('CURVE WARNING SYSTEM', 'OFF');
  assert.equal(await hudValue('CURVE WARNING SYSTEM'), 'OFF');
  await set('CURVE WARNING SYSTEM', 'ON');
  assert.equal(await hudValue('CURVE WARNING SYSTEM'), 'ON');
  assert.equal(await hudValue('DRIFT BOX SYSTEM'), 'OFF');
  assert.equal(await game.evaluate("localStorage.getItem('rosso-hud-assist')"), 'corner');
  await set('CURVE WARNING SYSTEM', 'OFF');
  await set('SPEEDOMETER', 'OFF');
  assert.equal(await display('.rh-tach-readout'), 'none');
  assert.notEqual(await display('.rh-gear'), 'none');
  await set('MINIMAP', 'OFF');
  assert.equal(await display('.rh-map'), 'none');
  await set('MINIMAP', 'ON');
  assert.notEqual(await display('.rh-map'), 'none');
  await set('DISTANCE REMAINING', 'OFF');
  assert.equal(await display('.rh-nav-distance'), 'none');
  assert.notEqual(await display('.rh-map'), 'none');
  await set('DISTANCE REMAINING', 'ON');
  assert.notEqual(await display('.rh-nav-distance'), 'none');
  assert.equal(await display('.rh-tach-readout'), 'none');
  await click('.pz-tab', 'DISPLAY');
  await set('TIME OF DAY', 'NIGHT');
  await game.press('Escape'); await game.press('Escape');
  await game.waitFor(s => s.mode === 'race');
  await game.debug('teleport', 3500, 0, 1, 0);
  await game.sleep(350);
  const night = await game.debug('sky');
  await game.shot('forja-night');
  await game.evaluate('setTimeout(() => location.reload(), 20); true');
  await game.sleep(1200);
  await race('grid');
  assert.ok(Number.isFinite((await game.debug('meter')).rpmAngle), 'The tachometer reports its needle angle');
  assert.equal(await display('.rh-tach-readout'), 'none');
  assert.notEqual(await display('.rh-map'), 'none');
  assert.notEqual(await display('.rh-gear'), 'none');
  assert.equal(await game.evaluate("!!document.querySelector('.rh-gearbox')"), false);
  await game.debug('teleport', 3500, 0, 1, 0);
  await game.sleep(350);
  assert.notDeepEqual((await game.debug('sky')).top, night.top);
  await game.shot('forja-day');
}
