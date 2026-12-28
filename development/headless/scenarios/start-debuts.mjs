// start-debuts (R412): what is drawn for the first time once NOW LOADING has left: effects of the interface (Chrome's
// compositor builds a program for each) and 3D programs. Each one may freeze the picture for as long as the graphics
// driver takes to find it in its cache on disk (70 ms to 35 s were measured), so the start must have none. Unlike the
// length of a freeze, the count does not depend on how busy the machine is. The throttle is held down all along.
// options: --game=race|race4|grid|challenge --circuit=forja-solar --lap=anel-ambar (for grid) --after=9 (s watched)
//          --all=true (also lists what was built under the loading screen) --quality=high|low|ultra
import { withStorage } from '../driver.mjs';
import { printStalls, traceEffects, watchStalls } from '../stallWatch.mjs';

// Marks in the trace: the loading screen's state, the game's mode and each half second of the countdown.
const MARKS = `(() => {
  let was = '', at = '';
  const mark = name => performance.mark('stall:' + name);
  const look = () => {
    const screen = document.querySelector('.ld-root')?.className ?? '';
    if (screen !== was) { was = screen; mark('loading ' + screen); if (/leaving/.test(screen)) window.__left ??= performance.now(); }
    const { mode, startTime } = window.__rossoCoast.getState();
    const now = mode + ' ' + (mode === 'countdown' ? Math.floor((startTime ?? 0) * 2) / 2 : '');
    if (window.__left && now !== at) { at = now; mark(now); }
    requestAnimationFrame(look);
  };
  look();
})()`;

export default async function startDebuts(game, { game: mode = 'challenge', circuit = 'forja-solar', lap = 'anel-ambar', after = 9, all = false, quality = '' } = {}) {
  await withStorage(game, { 'rosso-driver-name': 'STALLS', ...(quality ? { 'rosso-quality': quality } : {}) });
  await watchStalls(game);
  const stop = await traceEffects(game);
  await game.waitFor(state => state.assetsReady, 110000);
  await game.debug('panel', false);
  await game.evaluate(MARKS);
  const asked = await game.evaluate('performance.now()');
  await game.debug('race', { game: mode, circuit: mode === 'grid' ? lap : circuit, course: 'free' });
  // As for a player: the loading screen leaves by itself.
  let left = 0;
  for (let i = 0; i < 440 && !left; i++) { left = await game.evaluate('window.__left ?? 0'); if (!left) await game.sleep(250); }
  if (!left) throw new Error('the loading screen did not leave');
  await game.down('KeyW');
  await game.sleep(Number(after) * 1000);
  // A freeze still going on is waited for, so its cause is in the list.
  for (let i = 0; i < 160 && await game.evaluate('window.__stalls.pending()') > 100; i++) await game.sleep(250);
  await game.sleep(500);
  await game.up('KeyW');
  const list = await stop();
  const from = list.find(entry => entry.mark?.includes('leaving'))?.at;
  if (from === undefined) throw new Error('the trace lost its marks');
  const effects = list.filter(entry => entry.label);
  const programs = await game.evaluate(`window.__stalls.debuts(${left})`);
  const frozen = await game.evaluate(`window.__stalls.long(60, ${left})`);
  // What the loading itself waited for: its parts (ms), and the pictures held over a second (the driver, on a cold cache).
  const parts = await game.evaluate('window.__rossoDebug.loadTimes?.() ?? null');
  const held = (await game.evaluate(`window.__stalls.long(1000, ${asked}, ${left})`)).map(f => `${Math.round(f.dt)} (script ${Math.round(f.js)}, ${f.linked.length} programs, ${f.slow[0] ?? '-'})`);
  for (const entry of list) if (String(all) === 'true' || entry.at >= from) console.log(`  ${((entry.at - from) / 1000).toFixed(2)}s ${entry.mark ? `--- ${entry.mark}` : entry.label}`);
  console.log('RESULT', mode, JSON.stringify({ loadingS: +((left - asked) / 1000).toFixed(1), parts, loadingFrozenMs: held, rehearsal: await game.evaluate('window.__rossoDebug.rehearsal?.() ?? null'), effectsWarmed: effects.filter(({ at }) => at < from).length, effectsLate: effects.filter(({ at }) => at >= from).length, programsLate: programs, frozenMs: frozen.map(f => Math.round(f.dt)) }));
  printStalls(frozen, left);
}
