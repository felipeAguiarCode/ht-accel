// air-particles: what falls or floats in the air of each circuit (R426), photographed at speed with the chase camera,
// with the frame rate and the number of particles, and once with the car slow, to look at the shapes up close.
// options: --circuits=reino-gelo,reino-vulcao (default: all eight) --at=0.12,0.62 (shares of the course)
//          --kmh=230 --slow (adds the slow photo) --tag=<file prefix>
import { waitForRaceStart } from '../driver.mjs';

const ALL = 'forja-solar,reino-vulcao,reino-selva,reino-nuvens,reino-gelo,anel-ambar,pico-cobalto,volta-da-caldera';
const CLOSED = new Set(['anel-ambar', 'pico-cobalto', 'volta-da-caldera']);

export default async function airParticles(game, { circuits = ALL, at = '0.12,0.62', kmh = '230', slow, tag = 'ar' } = {}) {
  const ready = await game.waitFor(state => state.assetsReady, 110000);
  if (ready.mobileWarning) await game.press('Enter');
  await game.debug('panel', false);
  for (const circuit of String(circuits).split(',')) {
    await game.debug('race', { circuit, course: 'free', game: CLOSED.has(circuit) ? 'grid' : 'challenge' });
    await game.debug('skipLoading');
    await waitForRaceStart(game);
    const total = await game.debug('circuit').then(c => c.total);
    for (const share of String(at).split(',').map(Number)) {
      const d = Math.round(total * share);
      await game.down('KeyW');
      await game.debug('teleport', d, Number(kmh), 5, 0);
      await game.sleep(1300);
      await game.shot(`${tag}-${circuit}-${share}`);
      const state = await game.getState();
      console.log(circuit, share, 'fps', await game.fps(), 'calls', state.renderer.calls, 'particles', state.renderer.air ?? 0);
      await game.up('KeyW');
      if (slow === undefined) continue;
      await game.debug('teleport', d, 12, 1, 0);
      await game.sleep(1500);
      await game.shot(`${tag}-${circuit}-${share}-devagar`);
    }
  }
}
