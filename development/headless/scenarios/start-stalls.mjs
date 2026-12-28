// start-stalls (R412): the frames that freeze from the end of NOW LOADING to the first seconds of the race. It starts a
// race as a player does (the loading screen leaves when it is ready), keeps the throttle down and lists every frame
// longer than --over ms, with what held it: script, a shader program, an upload, or the graphics card.
// options: --game=race|race4|grid|challenge (several with commas) --circuit=forja-solar --lap=anel-ambar (for grid)
//          --over=30 --after=4 (s of race) --fresh=true (shaders the driver has never seen) --quality=high|low|ultra
//          --trace=true (what Chrome's processes were doing: the graphics one stalls the picture with the page idle)
//          --boot=true (lists the opening's stalls too) --garage=true (goes through the car select first)
import { withStorage } from '../driver.mjs';
import { printStalls, traceLong, watchStalls } from '../stallWatch.mjs';

export default async function startStalls(game, { game: modes = 'race', circuit = 'forja-solar', lap = 'anel-ambar', over = 30, after = 4, fresh = false, quality = '', boot = false, garage = false, car = '', trace = false } = {}) {
  await withStorage(game, { 'rosso-driver-name': 'STALLS', ...(quality ? { 'rosso-quality': quality } : {}) });
  await watchStalls(game, { fresh });
  await game.waitFor(state => state.assetsReady, 110000);
  console.log('title ready', await game.evaluate('Math.round(performance.now())'), 'ms');
  if (String(boot) === 'true') printStalls(await game.evaluate(`window.__stalls.long(100)`));
  await game.debug('panel', false);
  if (String(garage) === 'true') { await game.debug('menus', 'car'); await game.sleep(2500); }
  for (const mode of String(modes).split(',')) {
    const from = await game.evaluate('performance.now()');
    await game.debug('race', { game: mode, circuit: mode === 'grid' ? lap : circuit, course: 'free', ...(car ? { car } : {}) });
    // As for a player: the loading screen leaves by itself. The trace starts just before.
    const loaded = (test, limit = 90) => game.evaluate(`new Promise(done => { let left = ${limit} * 60; const look = () => { const ld = document.querySelector('.ld-root'); if (${test} || !left--) done(performance.now()); else requestAnimationFrame(look); }; look(); })`);
    const traced = String(trace) === 'true' ? (await loaded(`ld?.classList.contains('loaded')`), await traceLong(game, Number(over))) : null;
    const left = await loaded(`ld?.classList.contains('leaving')`);
    await game.down('KeyW');
    // The page is not asked anything during the countdown: a question is work in the frame being measured.
    await game.sleep((mode === 'grid' ? 0 : 7500) + Number(after) * 1000);
    await game.up('KeyW');
    if (traced) {
      const { long, built } = await traced();
      for (const event of long.filter(({ name }) => !/RunTask|Toplevel|ThreadController/.test(name))) console.log(`  trace ${event.at}s ${event.ms} ms ${event.name} [${event.where}] ${event.args}`);
      console.log(`  interface effects built after the loading screen: ${built.length}, ${Math.round(built.reduce((sum, { ms }) => sum + ms, 0))} ms`);
      for (const { at, ms, label } of built) console.log(`    ${at}s ${ms} ms ${label}`);
    }
    const list = await game.evaluate(`window.__stalls.long(${Number(over)}, ${left})`);
    const stats = await game.evaluate(`(() => { const f = window.__stalls.frames.filter(x => x.at > ${left}).map(x => x.dt).sort((a, b) => a - b); return { frames: f.length, pending: Math.round(window.__stalls.pending()), median: f[f.length >> 1], p99: f[Math.floor(f.length * .99)], worst: f.at(-1) }; })()`);
    const state = await game.getState();
    console.log('RESULT', mode, JSON.stringify({ loadingS: +((left - from) / 1000).toFixed(1), frames: stats.frames, medianMs: +stats.median.toFixed(1), p99Ms: +stats.p99.toFixed(1), worstMs: +stats.worst.toFixed(1), long: list.length, ...(stats.pending > 100 ? { stillFrozenMs: stats.pending } : {}), programs: state.renderer.programs, mode: state.mode }));
    console.log('  rehearsal', JSON.stringify(await game.evaluate(`window.__rossoDebug.rehearsal?.() ?? null`)));
    printStalls(list, left);
    await game.debug('menus', 'mode');
    await game.sleep(300);
  }
}
