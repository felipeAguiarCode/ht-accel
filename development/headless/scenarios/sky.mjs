// sky: the procedural sky of a circuit: a chase shot at speed, then fixed views toward the sun, away from it, high up
// and to the side, plus the sky values the shader got there (window.__rossoDebug.sky()).
// options: --circuit=touge --at=600,5200 --fps
import { startRace } from '../driver.mjs';

const DIRS = [['sun', [-.46, .36, .88]], ['away', [0.42, 0.12, 0.87]], ['high', [0.25, 0.9, -0.3]], ['side', [0.87, 0.06, -0.42]]];

export default async function sky(game, { circuit = 'forja-solar', at = '600', fps } = {}) {
  await startRace(game, { circuit });
  await game.sleep(1500);
  for (const d of String(at).split(',').map(Number)) {
    await game.down('KeyW');
    await game.debug('teleport', d, 120, 3, 0);
    await game.sleep(1800);
    await game.shot(`${circuit}-d${d}-chase`);
    if (fps) console.log('d', d, 'fps', await game.fps());
    await game.up('KeyW');
    await game.debug('teleport', d, 10, 1, 0);
    await game.sleep(900);
    const state = await game.debug('sky');
    console.log('d', d, 'sky', JSON.stringify(state));
    for (const [name, dir] of DIRS) {
      await game.debug('view', { ahead: 0, up: 2.2, left: 0, dir });
      await game.sleep(900);
      await game.shot(`${circuit}-d${d}-${name}`);
    }
    await game.debug('view', null);
  }
}
