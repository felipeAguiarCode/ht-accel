// tyre-smoke (R401): the smoke off the tyres, frame by frame, in a real drift held by a script (__rossoDebug.drive).
// --mode=film   the page's clock is replaced: every step is exactly 1/60 s of game, however slow the capture is. Films
//               the entry, the held drift and the exit in contact sheets, and logs how many sprites live in each frame.
// --mode=line   the car keeps its lane, no slide (R410): a jump over a brow, a bend on grip or a straight at speed.
// --mode=launch the wheelspin start: the soft cloudlets behind the car.
// --mode=fps    the same drift in real time: mean FPS, 1% low, worst frame, sprites and JS per frame. Run it on two
//               builds, one after the other and interleaved (--url=), for a before and after at the same spot.
// options: --circuit=forja-solar --at=1300 --speed=150 --side=1 (wheel side) --lane=0 --quality=high --car=deora-ii --hold=2.4 (s of drift; 7 for fps)
//          --frames=48 --every=1 --cols=8 --crop=.18,.3,.64,.7 --load=0 (governor step, frozen)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { waitForRaceStart, withStorage } from '../driver.mjs';
import { stats } from './bench.mjs';

const SETUP = cfg => `(() => {
  const cfg = ${JSON.stringify(cfg)}, dbg = window.__rossoDebug, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const run = window.__smoke = { phase: 'approach', t: 0, clock: 0, queue: null, frames: [], sprites: [], js: [], last: 0, seen: 0 };
  let lat = null, integral = 0;
  run.steer = dt => {
    const s = window.__rossoCoast.getState();
    run.state = s;
    if (s.mode !== 'race') return;
    const drift = lat === null ? 0 : (s.lateral - lat) / dt;
    lat = s.lateral;
    run.t += dt;
    integral = clamp(integral + (cfg.speed - s.speed) * dt, -40, 40);
    const throttle = clamp(.6 + .06 * (cfg.speed - s.speed) + .05 * integral, .15, 1);
    const across = cfg.side * (s.lateral - cfg.lane), speed = cfg.side * drift;
    if (cfg.line) run.phase = 'line';
    else if (run.phase === 'approach' && run.t > .4) { run.phase = 'entry'; run.t = 0; }
    else if (run.phase === 'entry' && run.t > .45) { run.phase = 'hold'; run.t = 0; }
    else if (run.phase === 'hold' && run.t > cfg.hold) { run.phase = 'exit'; run.t = 0; }
    if (run.phase === 'line' || run.phase === 'approach' || run.phase === 'exit') dbg.drive({ throttle, brake: 0, steer: run.phase === 'exit' && run.t < .55 ? 0 : clamp(.22 * (cfg.lane - s.lateral) - .28 * drift, -.6, .6), handbrake: false });
    else if (run.phase === 'entry') dbg.drive({ throttle: 1, brake: run.t < .2 ? 1 : 0, steer: -.9 * cfg.side, handbrake: false });
    else dbg.drive({ throttle, brake: 0, steer: -cfg.side * clamp(.45 + .1 * Math.sin(run.t * 2.5) + .2 * across + .35 * speed, .2, 1), handbrake: false });
  };
  /** From here on the page only moves when run.step() says so. */
  run.freeze = () => {
    // Ten seconds ahead: real frames still on their way when the page freezes stay in the past (the game clamps the jump).
    run.wake = performance.now() + 10000;
    run.queue = [];
    window.requestAnimationFrame = callback => run.queue.push(callback);
    performance.now = () => run.wake + run.clock;
    // The game's own frame can reach the queue after the HUD's: true once it is the page's clock that draws it.
    run.ready = () => { const { frames } = __rossoCoast.getState(); for (const callback of run.queue.splice(0)) callback(run.wake); return __rossoCoast.getState().frames > frames; };
  };
  run.step = ms => {
    run.clock += ms;
    run.steer(ms / 1000);
    for (const callback of run.queue.splice(0)) callback(run.wake + run.clock);
  };
  run.sheet = (count, every, cols, crop) => {
    const source = dbg.three().renderer.domElement, w = Math.round(1880 / cols), h = Math.round(w * crop[3] * source.height / (crop[2] * source.width));
    const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(count / cols) * h }), draw = sheet.getContext('2d', { alpha: false });
    const log = [];
    draw.font = '12px monospace';
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < every; k++) run.step(1000 / 60);
      const x = i % cols * w, y = Math.floor(i / cols) * h, alive = window.__rossoCoast.getState().renderer.effects.smoke;
      draw.drawImage(source, crop[0] * source.width, crop[1] * source.height, crop[2] * source.width, crop[3] * source.height, x, y, w, h);
      const label = run.phase + ' ' + run.t.toFixed(2) + (run.phase === 'line' ? ' ' + Math.round(run.state.speed) + (run.state.air ? ' air ' + run.state.air.toFixed(2) : '') : ' n' + alive);
      draw.fillStyle = '#000a'; draw.fillRect(x, y, 132, 15); draw.fillStyle = '#fff'; draw.fillText(label, x + 3, y + 11);
      log.push(alive);
    }
    return { jpeg: sheet.toDataURL('image/jpeg', .9).split(',')[1], alive: log, state: run.state && { v: Math.round(run.state.speed), d: Math.round(run.state.distance), drift: run.state.drift, slip: +run.state.slip.toFixed(2) } };
  };
  return true;
})()`;

const LIVE = `(() => {
  const run = window.__smoke, raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = callback => raf(time => { const start = performance.now(); callback(time); run.cost = (run.cost || 0) + performance.now() - start; });
  const tick = time => {
    const dt = run.last ? time - run.last : 16.7;
    if (run.phase === 'hold' && run.t > 1) { run.frames.push(dt); run.js.push(run.cost || 0); if (run.frames.length % 10 === 0) run.sprites.push(window.__rossoCoast.getState().renderer.effects.smoke); }
    run.cost = 0; run.last = time;
    run.steer(Math.max(.001, Math.min(.05, dt / 1000)));
    raf(tick);
  };
  raf(tick);
})()`;

export default async function tyreSmoke(game, options = {}) {
  const { mode = 'film', circuit = 'forja-solar', quality = 'high' } = options;
  const at = Number(options.at ?? 1300), speed = Number(options.speed ?? 150), hold = Number(options.hold ?? (mode === 'fps' ? 7 : 2.4));
  const frames = Number(options.frames ?? 48), cols = Number(options.cols ?? 8), every = Number(options.every ?? 1);
  const crop = String(options.crop ?? '.18,.3,.64,.7').split(',').map(Number);
  const cfg = { line: mode === 'line', speed, hold, side: Number(options.side ?? 1), lane: Number(options.lane ?? 0) };
  await withStorage(game, { 'rosso-driver-name': 'TESTE', 'rosso-quality': quality, 'rosso-circuit': circuit });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('race', { circuit, car: options.car ?? 'deora-ii' });
  await game.debug('skipLoading');
  await waitForRaceStart(game);
  await game.debug('panel', false);
  await game.debug('load', Number(options.load ?? 0), false);
  await game.evaluate(SETUP(cfg));
  // The frame already asked of the browser comes first; from it on the game queues on the page's own clock.
  const freeze = async () => { await game.evaluate('window.__smoke.freeze()'); for (let i = 0; i < 80 && !await game.evaluate('window.__smoke.ready()'); i++) await game.sleep(50); };
  const film = async name => {
    const shot = await game.evaluate(`window.__smoke.sheet(${frames}, ${every}, ${cols}, ${JSON.stringify(crop)})`);
    writeFileSync(join(game.outDir, `${name}.jpg`), Buffer.from(shot.jpeg, 'base64'));
    console.log(name, JSON.stringify(shot.state), 'sprites', shot.alive.join(' '));
    return shot;
  };

  if (mode === 'launch') {
    // The race starts over with the pedal held flat at the lights: the wheelspin start.
    await game.evaluate('(() => { __rossoDebug.launchPedal(1); window.__smoke.steer = () => { window.__smoke.state = __rossoCoast.getState(); }; })()');
    await game.debug('race', { circuit, car: options.car ?? 'deora-ii' });
    for (let i = 0; i < 100; i++) {
      const state = await game.getState();
      if (state.loading) await game.debug('skipLoading');
      else if (state.mode === 'countdown') break;
      await game.sleep(150);
    }
    await freeze();
    const steps = await game.evaluate('(() => { let n = 0; do { window.__smoke.step(1000 / 60); n++; } while (window.__smoke.state.mode !== "race" && n < 900); return n; })()');
    const shot = await film('launch');
    console.log('green after', steps, 'steps, start:', (await game.getState()).launch);
    if (!shot.alive.some(Boolean)) throw new Error('no smoke at the launch');
    return;
  }

  await game.debug('teleport', at, speed + 3, 4, cfg.lane);
  if (mode === 'fps') {
    await game.evaluate(LIVE);
    let result;
    for (let i = 0; i < 80 && result?.phase !== 'exit'; i++) {
      await game.sleep(500);
      result = await game.evaluate('(() => { const { frames, js, sprites, state, phase } = window.__smoke; return { frames, js, sprites, phase, hits: state?.collisions, speed: state?.speed }; })()');
    }
    const mean = list => list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);
    console.log('RESULT', JSON.stringify({ ...stats(result.frames), jsMs: +mean(result.js).toFixed(2), sprites: Math.round(mean(result.sprites)), hits: result.hits, kmh: Math.round(result.speed) }));
    await game.shot('hold');
    if (result.frames.length < 60) throw new Error('the drift did not hold');
    return;
  }

  await freeze();
  if (mode === 'line') {
    await film('line');
    return;
  }
  await game.evaluate('for (let i = 0; i < 22; i++) window.__smoke.step(1000 / 60)');
  const entry = await film('entry');
  await game.evaluate('for (let i = 0; i < 20; i++) window.__smoke.step(1000 / 60)');
  const held = await film('hold');
  await game.evaluate('while (window.__smoke.phase !== "exit") window.__smoke.step(1000 / 60)');
  await film('exit');
  // Half a second after the car grips again nothing hangs in the air.
  const left = await game.evaluate(`(() => { const run = window.__smoke; for (let i = 0; i < 240 && run.state.drift; i++) run.step(1000 / 60); for (let i = 0; i < 32; i++) run.step(1000 / 60); return { drift: run.state.drift, sprites: __rossoCoast.getState().renderer.effects.smoke, collisions: run.state.collisions }; })()`);
  console.log('after', JSON.stringify(left));
  if (!held.state.drift) throw new Error('the drift did not hold');
  if (!entry.alive.some(Boolean) || !held.alive.every(Boolean)) throw new Error('the slide left no smoke');
  if (!left.drift && left.sprites > 2) throw new Error(`the smoke stays after the drift (${left.sprites} sprites)`);
}
