// battle: a Race duel on a circuit, the rival put just ahead of the player before a bend or loop, watched from above
// while it drives through (R287: rivals drift round the Shiosai loops). Logs the duel state as it goes.
// options: --circuit=shiosai --rival=agent-nitro --at=6720,12220 (where the player waits) --gap=20 (rival metres ahead)
//          --speed=110 (rival km/h when placed) --up=70 --look=230 (camera height and how far ahead it looks) --tag=
import { startRace } from '../driver.mjs';

export default async function battle(game, { circuit = 'shiosai', rival = 'agent-nitro', at = '6720,12220', gap = '20', speed = '110', up = '70', look = '230', tag } = {}) {
  const prefix = tag ?? `${circuit}-battle`;
  await startRace(game, { circuit, course: 'free' });
  await game.debug('battle', { rival, rule: 'grid', course: 'free' });
  // NOW LOADING, the rival's arrival and the VS screen, then the start lights and the GO.
  for (let i = 0; i < 400; i++) {
    const state = await game.getState();
    if (state.loading) await game.debug('skipLoading');
    if (state.mode === 'arrival') await game.debug('battleSkipArrival');
    if (state.mode === 'versus') await game.debug('battleSkipVersus');
    if (state.mode === 'race') {
      const duel = await game.debug('battleState');
      if (duel?.phase === 'duel') break;
    }
    await game.sleep(250);
  }
  const ready = await game.debug('battleState');
  console.log('phase', ready?.phase, 'rival', ready?.rival?.car);
  for (const d of String(at).split(',').map(Number)) {
    await game.debug('teleport', d, Number(speed), 3, 0);
    await game.debug('setGap', Number(gap));
    await game.debug('teleport', d, 0, 1, 0);
    await game.debug('view', { ahead: -10, up: Number(up), left: 0, lookAhead: Number(look) });
    let drifting = 0, samples = 0;
    for (let k = 0; k < 12; k++) {
      await game.sleep(500);
      const s = await game.debug('battleState');
      if (!s) break;
      samples++;
      if (s.rival.drifting) drifting++;
      console.log(`d${d} t${((k + 1) * 0.5).toFixed(1)} rival at ${s.rival.distance.toFixed(0)} m, ${s.rival.speed.toFixed(0)} km/h, lateral ${s.rival.lateral.toFixed(1)}, ${s.rival.drifting ? 'DRIFT x' + s.rival.multiplier : 'grip'}`);
      if (k === 3 || k === 7 || k === 11) await game.shot(`${prefix}-d${d}-t${k + 1}`);
    }
    console.log(`d${d}: rival sideways ${drifting}/${samples} samples`);
    await game.debug('view', null);
  }
  const stats = await game.evaluate('window.__rossoCoast.getState().renderer');
  console.log('renderer', JSON.stringify(stats?.rival ?? null));
}
