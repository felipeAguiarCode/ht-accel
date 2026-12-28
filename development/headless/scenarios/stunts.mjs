// stunts (R427, R428): every loop and broken bridge of a circuit from the outside, and driven: fast enough and too slow.
// One picture of each from the side, from the run-up and from behind, and stunts.json with the numbers of every run.
//
// options: --circuit=forja-solar --game=challenge|grid --car=deora-ii --fast=290 --slow=120 --runs (drive them too)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { waitForRaceStart } from '../driver.mjs';

const LOOPS = ['anel-ambar', 'pico-cobalto', 'volta-da-caldera'];

export default async function stunts(game, { circuit = 'forja-solar', game: mode, car = 'deora-ii', fast = '290', slow = '120', runs }) {
  await game.waitFor(state => state.assetsReady, 240000);
  await game.debug('panel', false);
  await game.debug('load', 0, false);
  await game.debug('race', { circuit, car, game: mode ?? (LOOPS.includes(circuit) ? 'grid' : 'challenge'), course: 'free' });
  await game.debug('skipLoading');
  await waitForRaceStart(game);
  const { loops, gaps } = await game.debug('circuit');
  const report = { circuit, loops, gaps, runs: [] };
  const places = [...loops.map(({ start, end, side }, i) => ({ name: `loop-${i + 1}`, at: start, side, loop: true, length: end - start })),
    ...gaps.map(({ start, end }, i) => ({ name: `bridge-${i + 1}`, at: start, side: 1, length: end - start }))];
  for (const place of places) {
    const views = place.loop
      ? { side: [30, { ahead: 60, up: 24, left: place.side * 88, lookAhead: 60, lookUp: 19, lookLeft: 0 }], 'run-up': [92, { ahead: -9, up: 4, left: 0, lookAhead: 60, lookUp: 12 }], corner: [30, { ahead: -34, up: 15, left: place.side * 48, lookAhead: 58, lookUp: 19 }] }
      : { side: [20, { ahead: 62, up: 15, left: 78, lookAhead: 62, lookUp: -2 }], 'run-up': [70, { ahead: -9, up: 4, left: 0, lookAhead: 60, lookUp: 6 }], lip: [16, { ahead: -6, up: 11, left: 7, lookAhead: 70, lookUp: -4 }] };
    for (const [name, [back, view]] of Object.entries(views)) {
      await game.debug('teleport', place.at - back, 0, 1, 0);
      await game.debug('view', view);
      await game.sleep(1600);
      await game.shot(`${circuit}-${place.name}-${name}`);
    }
    await game.debug('view', null);
    if (!runs) continue;
    for (const [pace, kmh] of [['fast', Number(fast)], ['slow', Number(slow)]]) {
      const run = await game.evaluate(`(async () => {
        const dbg = window.__rossoDebug, state = window.__rossoCoast.getState, at = ${place.at}, length = ${place.length}, kmh = ${kmh};
        dbg.teleport(at - ${pace === 'fast' ? 120 : 40}, kmh, 5, 0);
        const began = performance.now(), rows = [];
        let top = 0, slowest = 1e9, low = 0, back = 0;
        const input = { throttle: ${pace === 'fast' ? 1 : .3}, brake: 0, steer: 0, handbrake: false };
        while (performance.now() - began < 24000) {
          const s = state();
          input.steer = Math.max(-1, Math.min(1, -s.lateral * .12));
          if (s.distance > at - 2) input.throttle = 1;
          dbg.drive({ ...input });
          top = Math.max(top, s.air ?? 0); low = Math.min(low, s.air ?? 0); slowest = Math.min(slowest, s.speed);
          back = Math.max(back, at - s.distance);
          if (s.distance > at + length + 12 && !(s.air > 0)) break;
          await new Promise(done => requestAnimationFrame(done));
        }
        dbg.drive(null);
        const s = state();
        return { seconds: +((performance.now() - began) / 1000).toFixed(1), kmh: Math.round(s.speed), slowest: Math.round(slowest), top: +top.toFixed(1), low: +low.toFixed(1), distance: Math.round(s.distance - at), through: s.distance > at + length };
      })()`);
      report.runs.push({ place: place.name, pace, from: kmh, ...run });
      console.log(circuit, place.name, pace, JSON.stringify(run));
    }
  }
  writeFileSync(join(game.outDir, 'stunts.json'), JSON.stringify(report, null, 1));
}
