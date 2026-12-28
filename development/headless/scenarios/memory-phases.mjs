// memory-phases (R413): what each phase of a session holds in memory, and what it costs to go to the next one. Goes
// title → car select → transmission → race → back to the menus → the menus once their cars are ready again, --races
// times on different circuits. At each stop it forces two garbage collections and prints:
// - heap: live JS objects; arrays: typed arrays outside them (vertex data, images handed to JS), both in MB;
// - gpu: bytes asked of WebGL by kind (the `?meter`), audio: decoded clips and music, cars: garage cars held;
// - gpuProcess, page: private memory of Chrome's graphics process and of the game's page (what `?meter` does not see);
// - awake: garage cars with something on the graphics card (the others keep only their body);
// - by: the vertex data still held in JS, by part of the scene.
// For each race: the parts of NOW LOADING (ms since it came up) and, over --drive seconds at speed, the frames and the
// garbage collector's pauses. Ends with the growth between the first and the last race.
// options: --races=3 --modes=race,race4,grid,challenge --circuits=forja-solar,reino-gelo,… --drive=10 --meter=true
//          --setup=2500 (ms on the transmission screen, as a player stays) --cars=anthracite --menu=true (car changes after) --largest=true (the biggest textures)
import { withStorage } from '../driver.mjs';
import { processMemory } from '../processMemory.mjs';

const mb = bytes => +((bytes ?? 0) / 1048576).toFixed(1);
const FRAMES = `(() => {
  if (window.__flow) return;
  const flow = window.__flow = { on: false, last: 0, frames: [] };
  const tick = now => { if (flow.on && flow.last) flow.frames.push(now - flow.last); flow.last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})()`;
/** Vertex arrays still referenced from the scene, by its top-level child (a geometry counts once). */
const HELD = `(() => {
  const { scene } = window.__rossoDebug.three(), seen = new Set(), by = {};
  for (const child of scene.children) {
    let bytes = 0;
    child.traverse(o => { const g = o.geometry; if (!g || seen.has(g)) return; seen.add(g);
      for (const a of [g.index, ...Object.values(g.attributes)]) { if (a?.name === 'poured') continue; const array = a?.array ?? a?.data?.array; if (array && !seen.has(array)) { seen.add(array); bytes += array.byteLength; } }
      if (o.instanceMatrix && !seen.has(o.instanceMatrix.array)) { seen.add(o.instanceMatrix.array); bytes += o.instanceMatrix.array.byteLength; } });
    const name = child.name || child.type; by[name] = (by[name] ?? 0) + bytes;
  }
  return Object.fromEntries(Object.entries(by).filter(([, b]) => b > 262144).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, b]) => [k, +(b / 1048576).toFixed(1)]));
})()`;

async function collector(game) {
  const events = [];
  const stop = game.listen(message => { if (message.method === 'Tracing.dataCollected') events.push(...message.params.value); });
  const complete = new Promise(resolve => { const off = game.listen(message => { if (message.method === 'Tracing.tracingComplete') { off(); resolve(); } }); });
  await game.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: ['devtools.timeline'] } });
  return async () => {
    await game.send('Tracing.end');
    await complete;
    stop();
    const pauses = events.filter(event => /^(MajorGC|MinorGC)$/.test(event.name) && event.dur);
    const of = name => pauses.filter(event => event.name === name).map(event => event.dur / 1000);
    const sum = list => +list.reduce((a, b) => a + b, 0).toFixed(1), worst = list => +Math.max(0, ...list).toFixed(1);
    return { minor: of('MinorGC').length, minorMs: sum(of('MinorGC')), minorWorst: worst(of('MinorGC')), major: of('MajorGC').length, majorMs: sum(of('MajorGC')), majorWorst: worst(of('MajorGC')) };
  };
}

export default async function memoryPhases(game, { races = 3, modes = 'race,race4,grid,challenge', circuits = 'forja-solar,reino-gelo,anel-ambar,pico-cobalto', drive = 10, meter = true, setup = 2500, cars = 'anthracite', menu = true, largest = false } = {}) {
  const metered = String(meter) !== 'false';
  await game.send('Runtime.enable');
  await withStorage(game, { 'rosso-driver-name': 'PHASES', 'rosso-procedural-car': String(cars) });
  if (metered && !game.url.includes('meter')) { game.url += `${game.url.includes('?') ? '&' : '?'}meter`; await game.navigate(game.url); }
  await game.waitFor(state => state.assetsReady, 110000);
  await game.debug('panel', false);
  await game.evaluate(FRAMES);
  const rows = [];
  const measure = async phase => {
    for (let i = 0; i < 2; i++) { await game.send('HeapProfiler.collectGarbage'); await game.sleep(300); }
    const heap = await game.send('Runtime.getHeapUsage');
    const state = await game.getState();
    const audio = await game.evaluate('window.__rossoCoast.audio()');
    const gpu = state.renderer.memory.bytes?.gpu;
    const held = await game.debug('garageCars');
    const whole = processMemory(game.pid).byType;
    const row = { phase, heap: mb(heap.usedSize), arrays: mb(heap.backingStorageSize), gpu: gpu ? mb(gpu.total) : null, buffers: mb(gpu?.buffers), images: mb(gpu?.images), targets: mb((gpu?.targets ?? 0) + (gpu?.renderbuffers ?? 0)),
      audio: mb((audio?.bytes ?? 0) + (audio?.music?.bytes ?? 0) + (audio?.menu?.bytes ?? 0)), gpuProcess: Math.round(whole['gpu-process']?.private ?? 0), page: Math.round(whole.renderer?.private ?? 0), cars: held.built, awake: held.built - (held.asleep ?? 0), geometries: state.renderer.memory.geometries, textures: state.renderer.memory.textures, programs: state.renderer.programs, by: await game.evaluate(HELD) };
    rows.push(row);
    console.log('PHASE', JSON.stringify(row));
    if (String(largest) === 'true' && gpu?.largest) for (const [name, bytes] of Object.entries(gpu.largest)) console.log(`    ${String(mb(bytes)).padStart(7)} MB  ${name}`);
    if (String(largest) === 'true') console.log('    js copies', JSON.stringify(state.renderer.memory.bytes?.cpuCopies ?? state.renderer.memory.bytes));
    return row;
  };
  await game.sleep(2500);
  await measure('title');
  await game.debug('menus', 'car');
  await game.sleep(1500);
  await measure('car select');
  const modeList = String(modes).split(','), circuitList = String(circuits).split(',');
  for (let race = 0; race < Number(races); race++) {
    const mode = modeList[race % modeList.length], circuit = mode === 'grid' ? 'anel-ambar' : circuitList[race % circuitList.length];
    const label = `${race + 1} ${mode} ${circuit}`;
    // The player's way: the circuit's card, its confirm, the transmission screen.
    await game.evaluate(`localStorage.setItem('rosso-game-type', '${mode}')`);
    await game.debug('menus', 'track');
    await game.sleep(900);
    // Once to choose it, once more to confirm (the one already chosen confirms at once).
    const card = `!document.querySelector('.cab-shift-choice') && document.querySelector('.cab-track[data-circuit="${circuit}"]')?.click()`;
    await game.evaluate(card);
    await game.sleep(700);
    await game.evaluate(card);
    for (let i = 0; i < 20 && !(await game.evaluate(`!!document.querySelector('.cab-shift-choice')`)); i++) await game.sleep(150);
    if (!(await game.evaluate(`!!document.querySelector('.cab-shift-choice')`))) await game.debug('menus', 'setup');
    await game.sleep(Number(setup));
    await game.debug('race', { game: mode, circuit, course: 'free' });
    for (let i = 0; i < 500 && !(await game.debug('loadTimes').catch(() => ({ left: 1 }))).left; i++) await game.sleep(200);
    console.log('RESULT loading', label, JSON.stringify(await game.debug('loadTimes').catch(() => null)));
    await game.waitFor(state => state.mode === 'race', 60000);
    const gc = await collector(game);
    await game.evaluate('(() => { __flow.frames = []; __flow.last = 0; __flow.on = true; })()');
    await game.down('KeyW');
    for (let i = 0; i < Number(drive) / 2.5; i++) { await game.debug('teleport', 600 + i * 260, 240, 5, 0); await game.sleep(2500); }
    await game.up('KeyW');
    const frames = (await game.evaluate('(() => { __flow.on = false; return __flow.frames; })()')).sort((a, b) => a - b);
    const pauses = await gc();
    const at = q => +frames[Math.min(frames.length - 1, Math.floor(frames.length * q))].toFixed(1);
    console.log('RESULT flow', label, JSON.stringify({ fps: +(1000 * frames.length / frames.reduce((a, b) => a + b, 0)).toFixed(1), p99: at(.99), worst: at(1), over25: frames.filter(ms => ms > 25).length, frames: frames.length, gc: pauses }));
    await measure(`race ${label}`);
    await game.debug('menus', 'mode');
    await game.sleep(1200);
    await measure(`menu after ${label}`);
    if (String(menu) !== 'false') {
      const changes = await game.evaluate(`(async () => {
        const out = []; let last = performance.now(), worst = 0, on = true;
        const tick = now => { worst = Math.max(worst, now - last); last = now; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
        window.__rossoDebug.menus('car');
        for (let i = 0; i < 6; i++) {
          if (i) document.querySelector('[data-strip="1"]').click();
          const from = performance.now(); worst = 0;
          await new Promise(done => requestAnimationFrame(done));
          while (performance.now() - from < 20000 && window.__rossoDebug.garageCars().shown !== localStorage.getItem('rosso-procedural-car')) await new Promise(done => requestAnimationFrame(done));
          const ms = performance.now() - from;
          await new Promise(done => setTimeout(done, 500));
          out.push([Math.round(ms), Math.round(worst)]);
        }
        on = false;
        return out;
      })()`);
      console.log('RESULT cars after', label, JSON.stringify({ worstWait: Math.max(...changes.map(([ms]) => ms)), worstFrame: Math.max(...changes.map(([, ms]) => ms)), changes }));
      await game.debug('menus', 'title');
      for (let i = 0, still = 0, built = -1; i < 60 && still < 8; i++) { await game.sleep(500); const garage = await game.debug('garageCars'), now = garage.built - (garage.asleep ?? 0); still = now === built ? still + 1 : 0; built = now; }
      await measure(`menu settled ${label}`);
    }
  }
  const settled = rows.filter(row => row.phase.startsWith('menu settled'));
  const first = settled[0], last = settled.at(-1);
  if (first && last && first !== last) console.log('RESULT growth', JSON.stringify({ heap: +(last.heap - first.heap).toFixed(1), arrays: +(last.arrays - first.arrays).toFixed(1), gpu: +((last.gpu ?? 0) - (first.gpu ?? 0)).toFixed(1), geometries: last.geometries - first.geometries, textures: last.textures - first.textures }));
}
