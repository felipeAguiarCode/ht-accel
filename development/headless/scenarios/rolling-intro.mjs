import assert from 'node:assert/strict';
import { withStorage } from '../driver.mjs';

const dialogue = "document.querySelectorAll('.rc-root:not(.hidden) .sms, .rp, .tc, .bh-rbox').length";

export default async function rollingIntro(game, { circuit = 'forja-solar', course = 'free' } = {}) {
  await withStorage(game, { 'rosso-driver-name': 'ROSSO' });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  await game.debug('race', { game: 'race', circuit, car: 'rivited', course });
  const rolling = await game.waitFor(s => s.mode === 'countdown' && !s.loading && s.speed > 0, 60000);
  assert.equal(rolling.speed, 180);
  assert.equal(await game.evaluate(dialogue), 0);
  assert.equal((await game.debug('battleState')).battle, null);
  await game.press('Escape', 100);
  const paused = await game.getState();
  assert.equal(paused.mode, 'paused');
  await game.sleep(350);
  assert.equal((await game.getState()).startTime, paused.startTime);
  await game.press('Escape', 100);

  const countdown = await game.waitFor(s => s.mode === 'countdown' && s.startLight === 3);
  assert.equal(countdown.speed, 180);
  assert.ok(countdown.startTime > rolling.startTime);
  assert.equal(await game.evaluate(dialogue), 0);
  await game.waitFor(s => s.mode === 'race' && s.battle?.phase === 'duel');
  assert.equal(await game.evaluate(dialogue), 0);

  const instruments = await game.evaluate(`(() => {
    const box = selector => document.querySelector(selector).getBoundingClientRect();
    const map = box('.rh-map');
    const revs = box('.rh-revs');
    const speed = box('.rh-tach-readout');
    const gear = box('.rh-gear');
    const insideDial = readout => readout.left >= revs.left && readout.right <= revs.right
      && readout.top >= revs.top && readout.bottom <= revs.bottom;
    return {
      mapLowerLeft: map.right < innerWidth / 2 && map.top > innerHeight / 2,
      dialLowerRight: revs.left > innerWidth / 2 && revs.top > innerHeight / 2,
      speedAndGearInside: insideDial(speed) && insideDial(gear),
    };
  })()`);
  assert.deepEqual(instruments, { mapLowerLeft: true, dialLowerRight: true, speedAndGearInside: true });
  await game.sleep(900);
  await game.shot('gps', { png: true });

  await game.debug('restart');
  await game.waitFor(s => s.mode === 'countdown' && !s.loading && s.startTime > 1);
  await game.press('Enter', 100);
  const afterEnter = await game.getState();
  assert.ok(afterEnter.startTime < 3 && afterEnter.mode === 'countdown');
  await game.waitFor(s => s.mode === 'race');
  assert.equal(await game.evaluate(dialogue), 0);
  console.log('Rolling camera, pause/resume, countdown, instruments and restart passed.');
}
