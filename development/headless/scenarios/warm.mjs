// warm (R299): does the R293 overlay warm-up still pay off? After a real NOW LOADING (not skipped), it shows the
// crash title and onomatopoeia and records the longest frame in the 1.5 s after each, against the 1.5 s before.
// With --trace=true it also records a Chrome trace over each 1.5 s and counts the GPU shader and program builds in
// it (event names matching compile, link, program or shader), first over 1.5 s with nothing shown (the control):
// a first time that was warmed builds nothing new. Frame times are noisy on a busy GPU; the build count is not.
// options: --game=race|grid|challenge --circuit=forja-solar --course=free --trace=false --settle=3000 (ms of race before the
//          first measure: the race's own first-time builds right after the start fall in the control otherwise)
//          --warm=built (default: as the build places it, over the screen at .2% since R412) | none (the overlays never reach the page) | top (pre-R299: 1%)
import { pressStart, GHOST_ON_TOP } from './loading.mjs';

const RECORDER = `(() => {
  if (window.__ft) return;
  window.__ft = [];
  let last = performance.now();
  const loop = now => { window.__ft.push([now, now - last]); last = now; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})()`;

/** Trace categories where Chrome logs its GPU shader and program builds (Skia, ANGLE, the GPU service). */
const TRACE_CATEGORIES = ['gpu', 'gpu.angle', 'gpu.service', 'skia', 'skia.shaders', 'viz', 'disabled-by-default-skia', 'disabled-by-default-skia.shaders', 'disabled-by-default-skia.gpu', 'disabled-by-default-gpu.service', 'disabled-by-default-gpu.angle'];
const BUILD = /compil|link|program|shader/i;

/** Runs `fn`, waits `ms` and returns the builds Chrome traced meanwhile, counted by event name. */
async function tracedBuilds(game, fn, ms) {
  const events = [];
  const stopData = game.listen(message => { if (message.method === 'Tracing.dataCollected') events.push(...message.params.value); });
  const complete = new Promise(resolve => { const stop = game.listen(message => { if (message.method === 'Tracing.tracingComplete') { stop(); resolve(); } }); });
  await game.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: TRACE_CATEGORIES } });
  const result = await fn();
  await game.sleep(ms);
  await game.send('Tracing.end');
  await complete;
  stopData();
  const counts = {};
  for (const event of events) {
    // Complete ('X') and begin ('B') events: one per build.
    if ((event.ph === 'X' || event.ph === 'B') && BUILD.test(event.name)) counts[event.name] = (counts[event.name] ?? 0) + 1;
  }
  return { result, builds: Object.values(counts).reduce((a, b) => a + b, 0), names: Object.fromEntries(Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8)) };
}

export default async function warm(game, { game: gameType = 'race', circuit = 'forja-solar', course = 'free', warm: how = 'built', trace = 'false', settle = 3000 } = {}) {
  const setup = {
    built: null,
    // Removed as soon as it is added, before any paint: the race starts with nothing warmed.
    none: `new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.classList?.contains('warm-ghost')) n.remove(); }).observe(document.body, { childList: true })`,
    top: `document.head.insertAdjacentHTML('beforeend', '<style>${GHOST_ON_TOP}</style>')`,
  }[how];
  if (setup === undefined) throw new Error(`--warm=${how}: built, none or top`);
  const tracing = String(trace) === 'true';
  await pressStart(game, { circuit, course, gameType, before: setup ? () => game.evaluate(setup) : undefined });
  // The loading screen leaves by itself; a duel then has the arrival and the VS, skipped here.
  for (let i = 0; i < 400; i++) {
    const state = await game.getState();
    if (state.mode === 'race') break;
    if (state.mode === 'arrival') await game.debug('battleSkipArrival');
    if (state.mode === 'versus') await game.debug('battleSkipVersus');
    await game.sleep(150);
  }
  await game.waitFor(state => state.mode === 'race', 30000);
  await game.evaluate(RECORDER);
  await game.sleep(Number(settle));
  const frames = (t0, t1) => game.evaluate(`(() => {
    const f = window.__ft.filter(([t]) => t > ${t0} && t <= ${t1}).map(([, d]) => d);
    return { frames: f.length, max: Math.round(Math.max(0, ...f)), over50: f.filter(d => d > 50).length };
  })()`);
  const events = [['crash', `window.__rossoDebug.crash(240)`]];
  // The control: 1.5 s of race with nothing new shown.
  if (tracing) events.unshift(['nothing', `true`]);
  const out = {};
  for (const [name, js] of events) {
    const t0 = await game.evaluate(`performance.now()`);
    let ok;
    let gpu = null;
    if (tracing) {
      const traced = await tracedBuilds(game, () => game.evaluate(js), 1500);
      ok = traced.result;
      gpu = { builds: traced.builds, names: traced.names };
    } else {
      ok = await game.evaluate(js);
      await game.sleep(1500);
    }
    const t1 = await game.evaluate(`performance.now()`);
    const before = await frames(t0 - 1500, t0);
    const after = await frames(t0, t1);
    out[name] = { ok, before, after, ...(gpu ? { gpu } : {}) };
    console.log(name, JSON.stringify(out[name]));
    // The crash shot runs about 2 s more; let it end before the next first time.
    await game.sleep(name === 'crash' ? 3500 : 2000);
  }
  console.log('summary', JSON.stringify({ gameType, warm: how, ...Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.after.max])) }));
  if (tracing) console.log('builds', JSON.stringify({ gameType, warm: how, ...Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.gpu.builds])) }));
}
