// menu-debuts (R411): what is drawn for the first time once the first loading screen has left, screen by screen: effects
// of the interface and 3D programs, as start-debuts does for the start of a race. Each may freeze the picture for as
// long as the graphics driver takes to find it in its cache on disk, so the way to the cars must have none.
// options: --changes=4 (cars changed on the car screen) --hold=1500 (ms on each screen) --all=true (what came before too)
//          --settle=0 (ms on the title first: the other cars go on being prepared there)
import { withStorage } from '../driver.mjs';
import { printStalls, traceEffects, watchStalls } from '../stallWatch.mjs';

const SCREENS = ['mode', 'arcade', 'car', 'variant', 'paint', 'track', 'setup'];

export default async function menuDebuts(game, { changes = 4, hold = 1500, all = false, settle = 0 } = {}) {
  await withStorage(game, { 'rosso-driver-name': 'STALLS' });
  await watchStalls(game);
  const stop = await traceEffects(game);
  await game.waitFor(state => state.assetsReady, 110000);
  await game.debug('panel', false);
  await game.sleep(Number(settle));
  const steps = [];
  const step = async (name, action) => {
    const at = await game.evaluate(`(() => { performance.mark('stall:${name}'); const at = performance.now(); ${action}; return at; })()`);
    steps.push([name, at]);
    await game.sleep(Number(hold));
    for (let i = 0; i < 240 && await game.evaluate('window.__stalls.pending()') > 100; i++) await game.sleep(250);
  };
  for (const screen of SCREENS) {
    await step(screen, `window.__rossoDebug.menus('${screen}')`);
    if (screen === 'car') for (let i = 1; i <= Number(changes); i++) await step(`next car ${i}`, `document.querySelector('[data-strip="1"]').click()`);
  }
  const list = await stop();
  const from = list.find(entry => entry.mark === SCREENS[0])?.at;
  if (from === undefined) throw new Error('the trace lost its marks');
  let effects = 0;
  for (const entry of list) {
    if (entry.label && entry.at >= from) effects++;
    if (String(all) === 'true' || entry.at >= from) console.log(`  ${((entry.at - from) / 1000).toFixed(2)}s ${entry.mark ? `--- ${entry.mark}` : entry.label}`);
  }
  const start = steps[0][1];
  const programs = await game.evaluate(`window.__stalls.debuts(${start})`);
  const frozen = await game.evaluate(`window.__stalls.long(60, ${start})`);
  console.log('RESULT menus', JSON.stringify({ boot: await game.evaluate('window.__rossoDebug.boot?.() ?? null'), effectsLate: effects, programsLate: programs.length, frozenMs: frozen.map(f => Math.round(f.dt)) }));
  for (const [at, name] of programs) console.log(`  program +${((at - start) / 1000).toFixed(2)}s ${name}`);
  steps.forEach(([name, at], i) => console.log(`  ${name} +${((at - start) / 1000).toFixed(2)}s`, JSON.stringify(frozen.filter(f => f.at > at && f.at <= (steps[i + 1]?.[1] ?? Infinity)).map(f => Math.round(f.dt)))));
  printStalls(frozen, start);
}
