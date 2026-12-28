// draw-calls (R422): what every draw call of a frame belongs to, on one or two builds, at the same poses. The frame is
// drawn by cinematicFrame (the race does not run), so two builds count the same view. Files: draw-calls.json and one
// picture per spot, <circuit>-<share>.jpg (<...>-other.jpg for the second build).
//
// options: --circuits=forja-solar,… (default: the eight playable ones) --shares=0.12,0.5 --car=bone-shaker
//          --view=ahead,up,left,lookAhead,lookLeft,lookUp (m around the car) --top=14 (rows printed per spot)
//          --against=http://localhost:<port>/?debug (another build, served on a port of its own)
//          --garage (the turntable too) --by=root|mesh (what the rows are grouped by)
//          --same (each spot drawn again with the cars' parts one by one: calls, time, and how far the two pictures are
//          from each other, next to how far two pictures of the same frame are)
//          --live=forja-solar (the starting grid, every car in view: calls and time per frame with the batches, without, with, without)
//          --game=race4 (the mode of --live: three rivals on a point-to-point course; default: the course's own) and its picture, grid-<circuit>.jpg
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { waitForRaceStart } from '../driver.mjs';

const LOOPS = ['anel-ambar', 'pico-cobalto', 'volta-da-caldera'];
const ALL = ['forja-solar', 'reino-vulcao', 'reino-selva', 'reino-nuvens', 'reino-gelo', ...LOOPS];

/** Counts the calls of the frames that `draw` makes: { calls, shadow, rows: [origin, pass, calls, triangles][] }. */
const COUNT = `(by => async draw => {
  const { renderer, scene } = window.__rossoDebug.three(), was = renderer.renderBufferDirect, rows = new Map();
  let calls = 0, shadow = 0;
  const label = object => {
    const own = object.name || object.type + ' ' + [object.material].flat().map(m => m?.name || m?.type).join('+');
    let node = object, path = [];
    while (node.parent && node.parent !== scene) { node = node.parent; if (node.name || node.userData.size) path.push(node.name || 'car'); }
    const root = path.length ? path.at(-1) : own;
    return by === 'mesh' ? root + ' / ' + own : root;
  };
  renderer.renderBufferDirect = function (camera, owner, geometry, material, object, group) {
    const before = renderer.info.render.calls, triangles = renderer.info.render.triangles;
    const result = was.apply(this, arguments);
    const made = renderer.info.render.calls - before;
    if (made) {
      const pass = material.isMeshDepthMaterial || material.isMeshDistanceMaterial || camera.isOrthographicCamera && object.castShadow ? 'shadow' : 'picture';
      calls += made; if (pass === 'shadow') shadow += made;
      const key = pass + ' ' + label(object), row = rows.get(key) ?? [0, 0];
      row[0] += made; row[1] += renderer.info.render.triangles - triangles; rows.set(key, row);
    }
    return result;
  };
  try { await draw(); } finally { renderer.renderBufferDirect = was; }
  return { calls, shadow, rows: [...rows].map(([key, [n, t]]) => [key, n, t]).sort((a, b) => b[1] - a[1]) };
})`;

export default async function drawCalls(game, { circuits, shares = '0.12,0.5', car = 'bone-shaker', view = '-7.6,2.7,0,16,0,1.2', top = '14', game: mode, against, garage = false, by = 'root', same = false, live = '' } = {}) {
  const [ahead, up, left, lookAhead = 0, lookLeft = 0, lookUp = 0] = String(view).split(',').map(Number), report = {};
  const print = (name, count) => {
    report[name] = count;
    console.log(name.padEnd(30), `${count.calls} calls (${count.shadow} in the shadow pass)`);
    for (const [key, calls, triangles] of count.rows.slice(0, Number(top))) console.log('   ', String(calls).padStart(4), String(Math.round(triangles / 1000)).padStart(5) + 'k', key);
  };
  for (const url of against ? [game.url, against] : [game.url]) {
    const other = url === against ? '-other' : '';
    if (other) await game.navigate(url);
    await game.waitFor(state => state.assetsReady, 240000);
    await game.debug('panel', false);
    await game.debug('load', 0, false);
    if (garage) {
      await game.debug('selectCar', car);
      await game.debug('menus', 'car');
      for (let i = 0; i < 80 && (await game.debug('garageCars')).shown !== car; i++) await game.sleep(150);
      await game.sleep(800);
      print('garage-' + car + other, await game.evaluate(`${COUNT}(${JSON.stringify(by)})(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))`));
    }
    for (const circuit of String(live).split(',').filter(Boolean)) {
      await game.debug('race', { circuit, car, game: mode ?? (LOOPS.includes(circuit) ? 'grid' : 'challenge'), course: 'free' });
      await game.debug('skipLoading');
      // On the grid, every car in view: the count of the start.
      await game.waitFor(state => !state.loading && ['countdown', 'race'].includes(state.mode), 150000);
      // NOW LOADING fades away over the first pictures.
      await game.evaluate(`(async () => { for (let i = 0; i < 100 && document.querySelector('.ld-root'); i++) await new Promise(done => setTimeout(done, 50)); })()`);
      const rows = [], can = !other;
      await game.shot(`grid-${circuit}${other}`);
      for (const on of can ? [true, false, true, false] : [false]) {
        if (can) await game.debug('batches', on);
        await game.sleep(150);
        rows.push(await game.evaluate(`(async () => {
          const { renderer } = window.__rossoDebug.three(), was = renderer.render, times = [];
          const count = await ${COUNT}('root')(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
          // The processor's time inside the renderer, per frame.
          let spent = 0;
          renderer.render = function () { const from = performance.now(); const result = was.apply(this, arguments); spent += performance.now() - from; return result; };
          await new Promise(done => { const next = () => { times.push(spent); spent = 0; times.length < 24 ? requestAnimationFrame(next) : done(); }; requestAnimationFrame(next); });
          renderer.render = was;
          times.sort((a, b) => a - b);
          return { on: ${on}, calls: Math.round(count.calls / 2), shadow: Math.round(count.shadow / 2), median: +times[12].toFixed(2), slow: +times[22].toFixed(2), cars: (window.__rossoDebug.batches?.() ?? []).length };
        })()`));
      }
      report['live-' + circuit + other] = rows;
      for (const row of rows) console.log('live', circuit + other, row.on ? 'batched ' : 'one by one', JSON.stringify(row));
      if (can) await game.debug('batches', true);
    }
    for (const circuit of circuits === 'none' ? [] : circuits ? String(circuits).split(',') : ALL) {
      await game.debug('race', { circuit, car, game: LOOPS.includes(circuit) ? 'grid' : 'challenge', course: 'free' });
      await game.debug('skipLoading');
      await waitForRaceStart(game);
      const { total } = await game.debug('circuit');
      for (const share of String(shares).split(',').map(Number)) {
        const found = await game.evaluate(`(async () => {
          const dbg = window.__rossoDebug, { renderer } = dbg.three(), distance = ${Math.round(total * share)};
          dbg.view(${JSON.stringify({ ahead, up, left, lookAhead, lookLeft, lookUp })});
          const pose = { distance, lateral: 0, speed: 190, slip: 0, steering: 0, yawOffset: 0 };
          dbg.teleport(distance, 190, 4, 0);
          await new Promise(done => setTimeout(done, 900));
          const draw = i => { if (!dbg.cinematicFrame(30 + i / 60, 1 / 60, pose, null)) throw Error('Race is not ready'); };
          for (let i = 0; i < 40; i++) draw(i);
          const count = await ${COUNT}(${JSON.stringify(by)})(() => draw(40));
          const canvas = Object.assign(document.createElement('canvas'), { width: renderer.domElement.width, height: renderer.domElement.height });
          canvas.getContext('2d', { alpha: false }).drawImage(renderer.domElement, 0, 0);
          // What the processor spends on the frame, the fastest tenth: other programs only ever add time.
          const times = [];
          for (let i = 0; i < 60; i++) { const from = performance.now(); draw(41 + i); times.push(performance.now() - from); if (i % 10 === 9) await new Promise(done => setTimeout(done, 0)); }
          times.sort((a, b) => a - b);
          let alike = null;
          if (${!!same}) {
            const read = () => { const c = Object.assign(document.createElement('canvas'), { width: 800, height: 450 }), d = c.getContext('2d', { alpha: false, willReadFrequently: true }); d.drawImage(renderer.domElement, 0, 0, 800, 450); return d.getImageData(0, 0, 800, 450).data; };
            const far = (a, b) => { let sum = 0, over = 0; for (let i = 0; i < a.length; i += 4) { const e = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += e; if (e > 12) over++; } return (sum / (a.length / 4)).toFixed(3) + ' mean, ' + (400 * over / a.length).toFixed(3) + '% over 12'; };
            const still = () => { for (let i = 0; i < 3; i++) if (!dbg.cinematicFrame(32, 0, pose, null)) throw Error('Race is not ready'); return read(); };
            still(); const one = still(), again = still();
            dbg.batches(false);
            const apart = await ${COUNT}('root')(() => { still(); }), loose = still();
            const slow = [];
            for (let i = 0; i < 60; i++) { const from = performance.now(); draw(141 + i); slow.push(performance.now() - from); if (i % 10 === 9) await new Promise(done => setTimeout(done, 0)); }
            slow.sort((a, b) => a - b);
            dbg.batches(true);
            alike = { sameFrame: far(one, again), oneByOne: far(one, loose), calls: Math.round(apart.calls / 3), cpu: +slow[6].toFixed(2) };
          }
          dbg.view(null);
          return { count: { ...count, ...(alike && { alike }), cpu: +times[6].toFixed(2), programs: renderer.info.programs.length, geometries: renderer.info.memory.geometries }, picture: canvas.toDataURL('image/jpeg', .92).split(',')[1] };
        })()`);
        const name = `${circuit}-${share}${other}`;
        writeFileSync(join(game.outDir, `${name}.jpg`), Buffer.from(found.picture, 'base64'));
        print(name, found.count);
        console.log('    cpu', found.count.cpu, 'ms, programs', found.count.programs, 'geometries', found.count.geometries, found.count.alike ? '\n    one by one: ' + JSON.stringify(found.count.alike) : '');
      }
    }
  }
  writeFileSync(join(game.outDir, 'draw-calls.json'), JSON.stringify(report, null, 1));
}
