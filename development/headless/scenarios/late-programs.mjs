// late-programs (R422): shader programs asked for only once the car is somewhere down the track. The scenery comes into
// the scene as the car gets near, so a part with a shader of its own escapes the loading screen's warm-up, and its first
// picture waits for the graphics driver (2 s were measured on a cold cache). Every circuit must have none.
// Prints, for each one, what was drawn, in which pass and at which metre, and fails.
// options: --circuits=forja-solar,anel-ambar (default: all eight) --step=60 (m between stops) --game=race4
import assert from 'node:assert/strict';
import { withStorage } from '../driver.mjs';

const LOOPS = ['anel-ambar', 'pico-cobalto', 'volta-da-caldera'];
const ALL = ['forja-solar', 'reino-vulcao', 'reino-selva', 'reino-nuvens', 'reino-gelo', ...LOOPS];

export default async function latePrograms(game, { circuits, step = '60', game: mode } = {}) {
  await withStorage(game, { 'rosso-driver-name': 'PROGRAMS' });
  await game.waitFor(state => state.assetsReady, 240000);
  await game.debug('panel', false);
  await game.debug('load', 0, false);
  const late = [];
  for (const circuit of circuits ? String(circuits).split(',') : ALL) {
    await game.debug('race', { game: mode ?? (LOOPS.includes(circuit) ? 'grid' : 'race4'), circuit, course: 'free' });
    await game.debug('skipLoading');
    await game.waitFor(state => !state.loading && state.mode === 'race', 150000);
    const found = await game.evaluate(`(async () => {
      const dbg = window.__rossoDebug, { renderer, scene } = dbg.three(), was = renderer.renderBufferDirect, log = [];
      const known = new Set(renderer.info.programs.map(program => program.id)), first = known.size, { total } = dbg.circuit();
      let metre = 0;
      const path = object => { const names = []; for (let node = object; node && node !== scene; node = node.parent) names.push(node.name || node.type); return names.reverse().join(' > '); };
      renderer.renderBufferDirect = function (camera, owner, geometry, material, object) {
        const from = performance.now(), result = was.apply(this, arguments), ms = Math.round(performance.now() - from);
        for (const program of renderer.info.programs) if (!known.has(program.id)) { known.add(program.id); log.push(metre + ' m, ' + ms + ' ms: ' + material.type + ' of ' + path(object) + ' (' + [object.material].flat().map(m => m?.name || m?.type).join('+') + ')'); }
        return result;
      };
      try {
        for (metre = 0; metre < total - 30; metre += ${Number(step)}) {
          dbg.teleport(metre, 200, 5, 0);
          for (let i = 0; i < 3; i++) await new Promise(done => requestAnimationFrame(done));
        }
      } finally { renderer.renderBufferDirect = was; }
      return { first, total, log };
    })()`);
    console.log(circuit.padEnd(18), `${found.first} programs at the start, ${found.log.length} later, over ${Math.round(found.total)} m`);
    for (const line of found.log) { console.log('   ', line); late.push(`${circuit} ${line}`); }
  }
  console.log('RESULT', JSON.stringify({ late: late.length }));
  assert.equal(late.length, 0, late[0]);
}
