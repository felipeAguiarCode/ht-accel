// light-shots (R416): the same frames of the race on any build of the game, to compare materials and light side by side,
// and what each of them costs the GPU. The car is put at a pose (cinematicFrame: the race does not run between frames),
// so two builds draw exactly the same view. Files: <circuit>-<share>.jpg in the output folder, and gpu.json.
//
// options: --circuits=forja-solar,… (default: the eight playable ones) --shares=0.12,0.5,0.8 --kmh=190
//          --gpu=40 (frames timed at each view; 0: pictures only) --quality=high|low|ultra --hud (keep the HUD)
//          --drive=300 (frames of a run along the course from each spot, 60 to the second: GPU and CPU time of each, with
//          what is worked out only now and then along the way; the same frames on every build, whatever the screen's rate. On a busy machine compare gpu10 and frame10,
//          the fastest tenth: other programs only ever add time)
//          --view=ahead,up,left,lookAhead,lookLeft,lookUp (the lens around the car, m) --view=chase (the race's own
//          camera, which still settles from one run to the next)
//          --set="volumetric.sun=2;surface.x=1.4" (tries values of __rossoDebug.light(), without a build; several sets
//          separated by | give one picture each at every spot: <circuit>-<share>-<n>.jpg)
//          --against=http://localhost:<port>/?debug (another build, served on a port of its own: the same browser goes
//          this, that, that, this, so that a busy machine weighs on both; its files end in -other)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { waitForRaceStart } from '../driver.mjs';

const LOOPS = ['anel-ambar', 'pico-cobalto', 'volta-da-caldera'];
const ALL = ['forja-solar', 'reino-vulcao', 'reino-selva', 'reino-nuvens', 'reino-gelo', ...LOOPS];

export default async function lightShots(game, { circuits, shares = '0.12,0.5,0.8', kmh = '190', gpu = '40', drive = '0', quality, hud, set, against, view = '-7.6,2.7,0,16,0,1.2' } = {}) {
  const lens = view !== 'chase' && (([ahead, up, left, lookAhead = 0, lookLeft = 0, lookUp = 0]) => ({ ahead, up, left, lookAhead, lookLeft, lookUp }))(String(view).split(',').map(Number));
  const sets = set ? String(set).split('|').map(one => `{ const light = window.__rossoDebug.light(); ${one.split(';').filter(Boolean).map(entry => 'light.' + entry).join(';')} }`) : [''];
  const report = {};
  const passes = against ? [game.url, against, against, game.url] : [game.url];
  for (const [pass, url] of passes.entries()) {
    if (pass) await game.navigate(url);
    await game.waitFor(state => state.assetsReady, 240000);
    if (quality) {
      await game.evaluate(`localStorage.setItem('rosso-quality', ${JSON.stringify(quality)})`);
      await game.navigate(url);
      await game.waitFor(state => state.assetsReady, 240000);
    }
    await game.debug('panel', false);
    // The same resolution all along: the frame-rate governor is held at its first step.
    await game.debug('load', 0, false);
    const other = url === against ? '-other' : '';
    for (const circuit of circuits ? String(circuits).split(',') : ALL) {
      await game.debug('race', { circuit, car: 'bone-shaker', game: LOOPS.includes(circuit) ? 'grid' : 'challenge', course: 'free' });
      await game.debug('skipLoading');
      await waitForRaceStart(game);
      const { total } = await game.debug('circuit');
      for (const share of String(shares).split(',').map(Number)) {
        const result = await game.evaluate(`(async () => {
          const dbg = window.__rossoDebug, { renderer } = dbg.three(), gl = renderer.getContext();
          dbg.view(${JSON.stringify(lens || null)});
          const distance = ${Math.round(total * share)}, frames = ${Number(gpu)};
          const pose = { distance, lateral: 0, speed: ${Number(kmh)}, slip: 0, steering: 0, yawOffset: 0 };
          // The sky and the scenery of the spot catch up over real frames, then the pose is drawn on its own.
          window.__rossoDebug.teleport(distance, ${Number(kmh)}, 4, 0);
          await new Promise(done => setTimeout(done, 1100));
          const draw = i => { if (!dbg.cinematicFrame(30 + i / 60, 1 / 60, pose, null)) throw Error('Race is not ready'); };
          for (let i = 0; i < 47; i++) draw(i);
          const pictures = [];
          for (const apply of [${sets.map(one => `() => { ${one} }`).join(', ')}]) {
          apply();
          for (let i = 0; i < 3; i++) draw(47 + i);
          const canvas = Object.assign(document.createElement('canvas'), { width: renderer.domElement.width, height: renderer.domElement.height });
          canvas.getContext('2d', { alpha: false }).drawImage(renderer.domElement, 0, 0);
          pictures.push(canvas.toDataURL('image/jpeg', .92).split(',')[1]);
          }
          const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
          const times = [], work = [], drive = ${Number(drive)};
          if (timer) for (let i = 0; i < (drive || frames); i++) {
            if (drive) pose.distance = distance + i * ${Number(kmh) / 3.6 / 60};
            const query = gl.createQuery();
            gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
            const began = performance.now();
            draw(50 + i);
            work.push(performance.now() - began);
            gl.endQuery(timer.TIME_ELAPSED_EXT);
            await new Promise(done => setTimeout(done, 4));
            for (let wait = 0; wait < 200 && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE); wait++) await new Promise(done => setTimeout(done, 1));
            if (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(timer.GPU_DISJOINT_EXT)) times.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
            gl.deleteQuery(query);
          }
          // The same run once more, each frame drawn and read back: the whole cost, however the card shares its time.
          const whole = [], pixel = new Uint8Array(4);
          for (let i = 0; i < drive; i++) {
            pose.distance = distance + i * ${Number(kmh) / 3.6 / 60};
            const began = performance.now();
            draw(50 + i);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            whole.push(performance.now() - began);
            if (i % 10 === 9) await new Promise(done => setTimeout(done, 0));
          }
          renderer.resetState();
          const at = (list, share) => { const sorted = [...list].sort((a, b) => a - b); return sorted.length ? +sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))].toFixed(2) : null; };
          return { pictures, error: gl.getError(), gpu: at(times, .5), run: drive ? { gpu10: at(times, .1), gpu: at(times, .5), gpu95: at(times, .95), cpu10: at(work, .1), cpu: at(work, .5), cpu95: at(work, .95), cpuMax: at(work, 1), frame10: at(whole, .1), frame: at(whole, .5), frames: times.length } : null, size: renderer.domElement.width + 'x' + renderer.domElement.height };
        })()`);
        // A draw the driver refuses leaves no message on the console.
        if (result.error) throw Error(`WebGL error ${result.error} at ${circuit} ${share}`);
        result.pictures.forEach((picture, i) => writeFileSync(join(game.outDir, `${circuit}-${share}${sets.length > 1 ? '-' + i : ''}${other}.jpg`), Buffer.from(picture, 'base64')));
        (report[`${circuit}-${share}${other}`] ??= []).push(result.run ?? result.gpu);
        console.log(against ? other ? 'other' : 'this ' : '', circuit, share, result.size, 'GPU ms (median):', result.gpu ?? 'not measured', result.run ? JSON.stringify(result.run) : '');
      }
    }
  }
  writeFileSync(join(game.outDir, 'gpu.json'), JSON.stringify(report, null, 1));
  if (hud) await game.shot('hud', { png: true });
}
