// profile: where a race frame's CPU time goes (R293). Starts a CHALLENGE race at a spot, then records a CPU profile
// over the DevTools protocol for a few seconds and prints the functions with the most self time, the share of
// garbage collection and idle time, and the frame rate meanwhile. Saves profile.cpuprofile (open it in Chrome's
// DevTools, Performance panel) to the output folder. Build with `node scripts/build.mjs --profile` first for
// readable names (rebuild normally afterwards).
// options: --circuit=coast --course=expert --at=1500 --kmh=230 --seconds=5 --top=45 --step=0 (governor frozen at it)
//          --scene=cruise|drift|duel|draft
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withStorage } from '../driver.mjs';

export default async function profile(game, { circuit = 'coast', course = 'expert', at = 1500, kmh = 230, seconds = 5, top = 45, step = 0, scene = 'cruise' } = {}) {
  await game.sleep(800);
  await withStorage(game, { 'rosso-driver-name': 'PROFILE', 'rosso-circuit': circuit, 'rosso-course': course, 'rosso-load-high': '0' });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.sleep(1500);
  await game.debug('load', Number(step), false);
  await game.debug('panel', false);
  await game.debug('race', { circuit, course });
  const ready = async () => {
    for (let i = 0; i < 600; i++) {
      const state = await game.getState();
      if (state.loading) await game.debug('skipLoading');
      if (state.mode === 'arrival') await game.debug('battleSkipArrival');
      if (state.mode === 'versus') await game.debug('battleSkipVersus');
      if (state.mode === 'race' && !state.loading && (!state.battle || state.battle.phase === 'duel')) return;
      await game.sleep(200);
    }
    throw new Error('the race did not start');
  };
  await ready();
  if (scene === 'duel') {
    await game.debug('battle', { rival: 'rose-rivalz', rule: 'grid', course });
    await ready();
  }
  await game.down('KeyW');
  await game.debug('teleport', Number(at), Number(kmh), 5, 0);
  if (scene === 'duel') await game.debug('setGap', 9);
  if (scene === 'draft') await game.debug('draft', 1);
  if (scene === 'drift') { await game.down('KeyD'); await game.sleep(150); await game.tap('KeyS', 180); }
  await game.sleep(2500);

  await game.send('Profiler.enable');
  await game.send('Profiler.setSamplingInterval', { interval: 200 });
  const frames0 = (await game.getState()).frames;
  const t0 = Date.now();
  await game.send('Profiler.start');
  await game.sleep(Number(seconds) * 1000);
  const { profile: cpu } = await game.send('Profiler.stop');
  const fps = ((await game.getState()).frames - frames0) / ((Date.now() - t0) / 1000);
  await game.up('KeyW');
  await game.up('KeyD');
  writeFileSync(join(game.outDir, 'profile.cpuprofile'), JSON.stringify(cpu));

  // Self time per node, from the samples and their time deltas.
  const self = new Map();
  cpu.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + (cpu.timeDeltas[i] ?? 0)));
  const byFunction = new Map();
  let total = 0;
  for (const node of cpu.nodes) {
    const time = self.get(node.id) ?? 0;
    total += time;
    const frame = node.callFrame;
    const file = frame.url ? frame.url.split('/').pop().split('?')[0] : '';
    const key = `${frame.functionName || '(anonymous)'} ${file}:${frame.lineNumber + 1}`;
    byFunction.set(key, (byFunction.get(key) ?? 0) + time);
  }
  const rows = [...byFunction.entries()].sort((a, b) => b[1] - a[1]);
  const share = time => `${(100 * time / total).toFixed(1)}%`;
  const named = name => rows.filter(([key]) => key.startsWith(name)).reduce((sum, [, time]) => sum + time, 0);
  console.log(`fps ${fps.toFixed(1)} · ${(total / 1000).toFixed(0)} ms sampled · idle ${share(named('(idle)'))} · gc ${share(named('(garbage collector)'))} · program ${share(named('(program)'))}`);
  for (const [key, time] of rows.slice(0, Number(top))) console.log(`${share(time).padStart(6)}  ${(time / 1000 / Number(seconds)).toFixed(1).padStart(6)} ms/s  ${key}`);

  // Inclusive time of the game's main entry points (what each subsystem costs a second).
  const byId = new Map(cpu.nodes.map(node => [node.id, node]));
  const memo = new Map();
  const inclusive = id => {
    if (!memo.has(id)) memo.set(id, (self.get(id) ?? 0) + (byId.get(id).children ?? []).reduce((sum, child) => sum + inclusive(child), 0));
    return memo.get(id);
  };
  const totals = new Map();
  const walk = (node, inside) => {
    const name = node.callFrame.functionName;
    const counted = inside.has(name);
    if (!counted && name) totals.set(name, (totals.get(name) ?? 0) + inclusive(node.id));
    const next = counted || !name ? inside : new Set([...inside, name]);
    for (const child of node.children ?? []) walk(byId.get(child), next);
  };
  walk(cpu.nodes[0], new Set());
  const watch = ['animate', 'render', 'step', 'stepSkills', 'drawTraffic', 'updateEffects', 'renderBufferDirect', 'renderObjects', 'projectObject', 'update', 'updateHud', 'stepTraffic', 'setProgram', 'getProgram', 'uploadTexture', 'compileShader', 'renderScene', 'shadowMapRender'];
  console.log('--- inclusive (ms/s) ---');
  for (const name of watch) if (totals.has(name)) console.log(`${(totals.get(name) / 1000 / Number(seconds)).toFixed(1).padStart(7)}  ${name}`);
}
