// draft-duel: the slipstream in a Race duel (R292). The rival is put just ahead in the player's lane at speed, so
// the player drafts it for real (the counter, the tunnel, the streaks, with the duel's HUD); then just behind, so
// the rival drafts the player and its own streaks show, filmed from behind both cars.
// options: --circuit=coast --rival=agent-nitro --at=1500 --kmh=230 --gap=11
import { startRace } from '../driver.mjs';

export default async function draftDuel(game, { circuit = 'coast', rival = 'agent-nitro', at = '1500', kmh = '230', gap = '11' } = {}) {
  await startRace(game, { circuit, course: 'free' });
  await game.debug('battle', { rival, rule: 'grid', course: 'free' });
  for (let i = 0; i < 400; i++) {
    const state = await game.getState();
    if (state.loading) await game.debug('skipLoading');
    if (state.mode === 'arrival') await game.debug('battleSkipArrival');
    if (state.mode === 'versus') await game.debug('battleSkipVersus');
    if (state.mode === 'race' && (await game.debug('battleState'))?.phase === 'duel') break;
    await game.sleep(250);
  }
  const log = async label => {
    const s = await game.getState();
    const duel = await game.debug('battleState');
    const meter = await game.evaluate(`(() => { const el = document.querySelector('.dm'); return { on: el?.classList.contains('on'), points: el?.querySelector('.dm-points')?.textContent }; })()`);
    console.log(label, JSON.stringify({ speed: Math.round(s.speed), draft: +(s.draft ?? 0).toFixed(2), gap: duel ? +(duel.rival.distance - s.distance).toFixed(1) : null, rivalLateral: duel ? +duel.rival.lateral.toFixed(1) : null, lateral: +s.lateral.toFixed(1), meter }));
  };
  // The player behind the rival, in its lane: a real tow.
  await game.down('KeyW');
  await game.debug('teleport', Number(at), Number(kmh), 5, 0);
  await game.debug('setGap', Number(gap));
  for (let k = 0; k < 6; k++) {
    await game.sleep(500);
    await log(`tow t${((k + 1) * 0.5).toFixed(1)}`);
    if (k === 3) await game.shot('duel-tow');
  }
  await game.shot('duel-tow-b');
  // The rival behind the player: it drafts us. Filmed from behind both.
  await game.debug('teleport', Number(at) + 600, Number(kmh), 5, 0);
  await game.debug('setGap', -Number(gap));
  await game.debug('view', { ahead: -Number(gap) - 16, up: 3.2, left: 2.5, lookAhead: 8 });
  for (let k = 0; k < 6; k++) {
    await game.sleep(500);
    const duel = await game.debug('battleState');
    console.log(`rival-tow t${((k + 1) * 0.5).toFixed(1)}`, JSON.stringify({ rivalDraft: duel?.rival?.draft ?? null, gap: duel ? +(duel.rival.distance - (await game.getState()).distance).toFixed(1) : null }));
    if (k === 3) await game.shot('duel-rival-tow');
  }
  await game.debug('view', null);
  await game.up('KeyW');
  console.log('fps', await game.fps());
}
