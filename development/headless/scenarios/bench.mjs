// bench: the frame-rate benchmark (R293, "at least 30 FPS, always"). Goes round every circuit and the heaviest
// moments of a race: dense traffic, a long drift (smoke, sparks, wheel fire), the slipstream, the crash shot, the
// petals of Hanafubuki, the Miami city and a Race duel with the rival alongside. Each scene is measured in the page
// (the time between animation frames, no DevTools traffic while it runs) after a warm-up, and reported as mean FPS,
// the 1% low (the frame rate 99% of the frames reach: 1000 / the 99th percentile of the frame time), the worst frame
// and the share of frames under 30 FPS.
//
// A scene passes when its mean is at least --min FPS and its 1% low too, with the display's timing in mind: the
// browser paces frames to the screen (at 60 Hz a frame lasts 16.7, 33.3 or 50 ms), so a frame "at 30 FPS" is
// measured anywhere up to ~34.5 ms (33.3 ms plus timer jitter) and the 99th percentile may be that long. A single
// hitch (a shader seen for the first time) shows in the worst frame, not in the verdict.
//
// By default the frame-rate governor is on (the guarantee as players get it): it starts from the chosen quality and
// lowers the load if it has to. Each new race gets --settle seconds first (default 8) for the governor to find its
// step there (around the scene's spot), as it has by a player's second race (the step found is kept); then each
// scene starts at its spot and gets --warmup seconds. The run's first race settles twice as long (the governor
// starts it from the chosen quality, step 0, and may have to come down most of the way). --governor=off freezes the load at --step (default 0: the
// quality untouched) to measure the raw cost of a step; --load=scale,msaa,reach freezes a load of its own.
// Fails (exit code 1) when a scene's mean FPS or 1% low is under --min.
//
// The machine around it: the headless Chrome shares the GPU with every other program (a video, another browser, a
// second headless run), and a few seconds of that drop the frame rate for reasons that are not the game's. On
// Windows the bench samples the 3D engine's use per process meanwhile (development/headless/gpuLoad.mjs) and reports,
// for each scene, how much the other programs took. A scene that fails is measured once more (--retries=1) and the
// report keeps both measurements: a scene fails only if every try does.
// Run it on the built game: npm run build, then npm run bench (1920×1080, about four minutes with the retries).
//
// options: --scenes=coast,drift,draft,crash,touge,sakura,shiosai,miami,highway,duel --seconds=6 --warmup=3 --settle=8
//          --governor=on|off --step=0 --load=scale,msaa,reach --quality=ultra|high|low --min=30 --course=expert --retries=1
//          (run.mjs: --w=1920 --h=1080 by default here through npm run bench)
// Writes bench.json and bench.md to the output folder.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withStorage } from '../driver.mjs';
import { watchGpu } from '../gpuLoad.mjs';

const ALL = ['coast', 'drift', 'draft', 'crash', 'touge', 'sakura', 'shiosai', 'miami', 'highway', 'duel'];

/** Where each circuit is measured (m along the course) and how fast the car runs there. */
const SPOTS = {
  coast: { circuit: 'coast', at: 1500, kmh: 230 },
  drift: { circuit: 'coast', at: 4200, kmh: 150 },
  draft: { circuit: 'coast', at: 2600, kmh: 250 },
  crash: { circuit: 'coast', at: 6000, kmh: 240 },
  touge: { circuit: 'touge', at: 2500, kmh: 170 },
  sakura: { circuit: 'sakura', at: 3000, kmh: 170 },
  shiosai: { circuit: 'shiosai', at: 2000, kmh: 230 },
  miami: { circuit: 'miami', at: 7900, kmh: 200 },
  highway: { circuit: 'highway', at: 4000, kmh: 260 },
  duel: { circuit: 'miami', at: 3000, kmh: 220 },
};

const SAMPLER = `(() => {
  if (window.__bench) return true;
  const bench = { on: false, last: 0, frames: [] };
  const tick = time => {
    if (bench.on && bench.last) bench.frames.push(time - bench.last);
    bench.last = time;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__bench = bench;
  return true;
})()`;

/** Frame-time statistics: mean FPS, the 1% low (1000 / p99 of the frame time), the worst frame, frames under 30 FPS. */
export function stats(frames) {
  if (!frames.length) return { frames: 0, fps: 0, low1: 0, worst: 0, worstMs: 0, under30: 0, p50: 0, p99: 0 };
  const sorted = [...frames].sort((a, b) => a - b);
  const total = frames.reduce((sum, value) => sum + value, 0);
  const at = share => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];
  const r1 = value => Math.round(value * 10) / 10;
  return {
    frames: frames.length, fps: r1(1000 * frames.length / total), low1: r1(1000 / at(0.99)), worst: r1(1000 / sorted[sorted.length - 1]),
    worstMs: r1(sorted[sorted.length - 1]), under30: Math.round(1000 * frames.filter(value => value > 36).length / frames.length) / 1000,
    p50: r1(at(0.5)), p99: r1(at(0.99)),
  };
}

/** Passes at `min` FPS: the mean at least `min` and 99% of the frames within a display frame at `min` (+1.2 ms of jitter). */
export function passes(result, min) {
  return result.fps >= min && result.p99 <= 1000 / min + 1.2;
}

async function waitRace(game) {
  for (let i = 0; i < 600; i++) {
    const state = await game.getState();
    if (state.loading) await game.debug('skipLoading');
    if (state.mode === 'arrival') await game.debug('battleSkipArrival');
    if (state.mode === 'versus') await game.debug('battleSkipVersus');
    if (state.mode === 'race' && !state.loading) {
      const duel = state.battle ? await game.debug('battleState') : null;
      if (!state.battle || duel?.phase === 'duel') return state;
    }
    await game.sleep(200);
  }
  throw new Error('the race did not start');
}

export default async function bench(game, options = {}) {
  const scenes = String(options.scenes ?? ALL.join(',')).split(',').filter(Boolean);
  for (const scene of scenes) if (!SPOTS[scene]) throw new Error(`unknown scene ${scene} (${ALL.join(', ')})`);
  const seconds = Number(options.seconds ?? 6);
  const warmup = Number(options.warmup ?? 3);
  const settle = Number(options.settle ?? 8);
  const min = Number(options.min ?? 30);
  const course = String(options.course ?? 'expert');
  const governorOn = String(options.governor ?? 'on') !== 'off';
  const quality = options.quality === 'low' || options.quality === 'ultra' ? options.quality : 'high';
  const step = Number(options.step ?? 0);
  // With the governor frozen (raw cost of a step) a retry measures the same thing again: no retries by default.
  const retries = Math.max(0, Number(options.retries ?? (governorOn ? 1 : 0)));
  const gpuWatch = watchGpu(game.pid);

  // A clean start: the chosen quality, the governor from step 0 (no step kept from an earlier run).
  await game.sleep(800);
  await withStorage(game, { 'rosso-quality': quality, 'rosso-load-high': '0', 'rosso-load-low': '0', 'rosso-load-ultra': '0', 'rosso-driver-name': 'BENCH', 'rosso-circuit': 'coast', 'rosso-course': course });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.sleep(1500);
  const gpu = await game.evaluate(`(() => { const gl = document.createElement('canvas').getContext('webgl2'); const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl ? gl.getParameter(gl.RENDERER) : 'no webgl2'); })()`);
  await game.evaluate(SAMPLER);
  // The ?debug panel is not part of the game players get.
  await game.debug('panel', false);
  // --load=scale,msaa,reach: a load of its own, frozen (tuning the governor's steps).
  const custom = options.load ? Object.fromEntries(String(options.load).split(',').map((value, i) => [['scale', 'msaa', 'reach'][i], Number(value)])) : undefined;
  await game.debug('load', governorOn ? 0 : step, governorOn && !custom, custom);

  /** One measurement of `scene` at its spot: `settleFor` s around it first (the governor finding its step), then the warm-up. */
  async function measure(scene, spot, settleFor) {
    await game.down('KeyW');
    if (settleFor > 0) {
      // The governor finds its step on this circuit first (around the spot), then the scene starts over at the spot:
      // every run measures the same stretch of road.
      await game.debug('teleport', spot.at, spot.kmh, 5, 0);
      if (scene === 'duel') await game.debug('setGap', 9);
      await game.sleep(settleFor * 1000);
    }
    await game.debug('teleport', spot.at, spot.kmh, 5, 0);
    if (scene === 'duel') await game.debug('setGap', 9);
    if (scene === 'draft') await game.debug('draft', 1);
    if (scene === 'drift') {
      // A long drift: brake tap with the wheel turned, then held with the throttle (smoke, then sparks and fire).
      await game.down('KeyD');
      await game.sleep(150);
      await game.tap('KeyS', 180);
    }
    if (scene === 'crash') {
      await game.sleep(600);
      await game.debug('crash', 240);
    }
    await game.sleep(scene === 'crash' ? 300 : warmup * 1000);
    // Measure: nothing goes over DevTools while the frames are counted.
    await game.evaluate(`(() => { window.__bench.frames = []; window.__bench.last = 0; window.__bench.on = true; })()`);
    const before = await game.getState();
    const t0 = Date.now();
    await game.sleep(seconds * 1000);
    const t1 = Date.now();
    const frames = await game.evaluate(`(() => { window.__bench.on = false; return window.__bench.frames; })()`);
    const state = await game.getState();
    if (scene === 'drift') await game.up('KeyD');
    if (scene === 'draft') await game.debug('draft', null);
    const r = state.renderer;
    const result = {
      scene, circuit: spot.circuit, ...stats(frames),
      step: state.load.step, stepStart: before.load.step, scale: r.buffer.load.scale, buffer: `${r.buffer.width}x${r.buffer.height}`,
      calls: r.calls, triangles: r.triangles, programs: r.programs,
      // GPU objects alive and the JS heap (a long run must not pile up the circuits it left).
      memory: { geometries: r.memory.geometries, textures: r.memory.textures, heapMB: await game.evaluate('Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576)') },
      effects: { smoke: r.effects.smoke, sparks: r.effects.sparks, flames: r.effects.flames, petals: r.petals.air + r.petals.shed + r.petals.flying, rival: r.rival.visible },
      speed: Math.round(state.speed), drift: state.drift, crash: r.body.crash, draft: +(state.draft ?? 0).toFixed(2),
    };
    // The other programs' use of the GPU while the frames were counted (Windows; null elsewhere).
    result.gpu = gpuWatch?.between(t0, t1) ?? null;
    result.pass = passes(result, min);
    const busy = result.gpu ? `  gpu bench ${result.gpu.self}% others ${result.gpu.othersMean}% (peak ${result.gpu.othersPeak}%${result.gpu.top[0] ? ` ${result.gpu.top[0].name}` : ''})` : '';
    console.log(`${scene.padEnd(8)} ${String(result.fps).padStart(5)} fps  1% ${String(result.low1).padStart(5)} (p99 ${String(result.p99).padStart(5)} ms)  worst ${String(result.worstMs).padStart(6)} ms  <30 ${(result.under30 * 100).toFixed(1).padStart(5)}%  step ${result.stepStart}→${result.step} (${result.buffer})  calls ${result.calls}  geo ${result.memory.geometries} tex ${result.memory.textures} heap ${result.memory.heapMB} MB${busy}  ${result.pass ? 'OK' : 'FAIL'}`);
    return result;
  }

  const results = [];
  let circuit = null;
  let battle = false;
  for (const scene of scenes) {
    const spot = SPOTS[scene];
    const wantBattle = scene === 'duel';
    let fresh = false;
    if (spot.circuit !== circuit || wantBattle !== battle || scene === 'crash') {
      fresh = scene !== 'crash';
      await game.up('KeyW');
      if (wantBattle) {
        await game.debug('race', { circuit: spot.circuit, course });
        await waitRace(game);
        await game.debug('battle', { rival: 'rose-rivalz', rule: 'grid', course });
      } else {
        await game.debug('race', { circuit: spot.circuit, course });
      }
      await waitRace(game);
      circuit = spot.circuit;
      battle = wantBattle;
    }
    let result = await measure(scene, spot, fresh && governorOn && settle > 0 ? (results.length === 0 ? 2 : 1) * settle : 0);
    // A failed scene is measured again (the machine may have been busy for a few seconds): it fails if every try does.
    const tries = [result];
    while (!result.pass && tries.length <= retries) {
      if (scene === 'crash') { await game.up('KeyW'); await game.debug('race', { circuit: spot.circuit, course }); await waitRace(game); }
      result = await measure(scene, spot, 0);
      tries.push(result);
    }
    if (tries.length > 1) result = { ...result, tries: tries.map(({ fps, low1, p99, worstMs, under30, step: s, gpu, pass }) => ({ fps, low1, p99, worstMs, under30, step: s, gpu, pass })) };
    results.push(result);
  }
  await game.up('KeyW');
  gpuWatch?.stop();

  const summary = {
    date: new Date().toISOString(), gpu, viewport: `${game.width}x${game.height}`, quality, governor: custom ? `off (load ${options.load})` : governorOn ? 'on' : `off (step ${step})`,
    course, seconds, warmup, settle, min, retries, pass: results.every(result => result.pass), results,
  };
  writeFileSync(join(game.outDir, 'bench.json'), JSON.stringify(summary, null, 2));
  /** The other programs' share of the GPU during a measurement: mean (peak) and the busiest one; '–' where unknown. */
  const busy = g => g ? `${g.othersMean}% (${g.othersPeak}%${g.othersPeak >= 5 && g.top[0] ? ` ${g.top[0].name.replace(/\.exe$/i, '')}` : ''})` : '–';
  const rows = results.map(r => `| ${r.scene} | ${r.circuit} | ${r.fps} | ${r.low1} (${r.p99} ms) | ${r.worstMs} | ${(r.under30 * 100).toFixed(1)}% | ${r.stepStart}→${r.step} | ${r.buffer} | ${r.calls} | ${busy(r.gpu)} | ${r.tries ? `${r.tries.length}ª (antes: ${r.tries.slice(0, -1).map(t => `${t.fps} FPS, p99 ${t.p99} ms, outros ${busy(t.gpu)}`).join('; ')})` : '1ª'} | ${r.pass ? 'OK' : 'FALHOU'} |`);
  writeFileSync(join(game.outDir, 'bench.md'), [
    `# Benchmark de FPS (${summary.date.slice(0, 10)})`, '',
    `GPU: ${gpu} · janela ${summary.viewport} · qualidade ${quality} · governador ${summary.governor} · percurso ${course} · ${seconds} s por cena após ${warmup} s (mais ${settle} s no começo de cada corrida com o governador)`, '',
    '| cena | circuito | FPS médio | 1% low (p99) | pior quadro (ms) | quadros < 30 FPS | passo | buffer | draw calls | GPU de outros programas | medição | resultado |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |', ...rows, '',
    '1% low: a taxa que 99% dos quadros alcançam (1000 / percentil 99 do tempo de quadro). Passa com média ≥ ' + min + ' FPS e percentil 99 ≤ ' + (1000 / min + 1.2).toFixed(1) + ' ms (um quadro de tela a ' + min + ' FPS mais a variação do relógio).', '',
    `GPU de outros programas: uso médio (pico) do motor 3D da GPU pelos programas fora do Chrome do bench durante a medição (Windows). Uma cena que falha é medida de novo ${retries === 1 ? 'uma vez' : `até ${retries} vezes`} e só falha se todas as medições falharem${retries ? '' : ' (sem novas medições nesta rodada)'}.`, '',
    summary.pass ? `Todas as cenas a ${min} FPS ou mais.` : `Cenas abaixo de ${min} FPS: ${results.filter(r => !r.pass).map(r => r.scene).join(', ')}.`, '',
  ].join('\n'));
  console.log(summary.pass ? `PASS: every scene at ${min} FPS or more` : `FAIL: under ${min} FPS in ${results.filter(r => !r.pass).map(r => r.scene).join(', ')}`);
  if (!summary.pass) throw new Error(`under ${min} FPS`);
}
