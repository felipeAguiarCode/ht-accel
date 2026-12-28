// stunt-film (R417, R418, R419, R421, R427, R428): a slide, a jump, a loop or the turn right round, filmed frame by frame on any build of the
// game. The page's clock is stepped by hand (1/60 s a frame), so two builds get the same input at the same instants and a
// busy machine changes nothing. One contact sheet per shot: <circuit>-<what>[-<at>].jpg, and stunt-film.json with the
// numbers of each picture (speed, angle, height, roll).
//
// options: --circuit=reino-gelo --shots="jump@3100,drift@1500,spin@1500" (what@metre; a jump is filmed from 48 m before it, a loop@entry from 20 m)
//          --kmh=260 --seconds=2.6 --every=0.2 (s between pictures) --columns=4 --width=640 (of each picture)
//          --side=1 (the way the wheel is turned in a slide) --car=bone-shaker --game=challenge|grid --quality=high|low
//          --against=http://localhost:<port>/?debug (the same shots on another build; its files end in -other)
//          --camera=0 (index of the camera preset) --hold=KeyV (another key held: the look back) --rivals (a race4 or grid pack put just ahead)
//          --hud (whole screenshots of the last picture, HUD included)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { waitForRaceStart } from '../driver.mjs';

const LOOPS = ['anel-ambar', 'pico-cobalto', 'volta-da-caldera'];

export default async function stuntFilm(game, { circuit = 'reino-gelo', shots = 'jump@3100', kmh = '260', seconds = '2.6', every = '0.2', columns = '4', width = '640', side = '1',
  car = 'bone-shaker', game: mode, quality, against, hud, camera, hold, rivals }) {
  const report = {};
  for (const url of against ? [game.url, against] : [game.url]) {
    if (url !== game.url) await game.navigate(url);
    await game.waitFor(state => state.assetsReady, 240000);
    if (quality) {
      await game.evaluate(`localStorage.setItem('rosso-quality', ${JSON.stringify(quality)})`);
      await game.navigate(url);
      await game.waitFor(state => state.assetsReady, 240000);
    }
    await game.debug('panel', false);
    await game.debug('load', 0, false);
    await game.debug('race', { circuit, car, game: mode ?? (LOOPS.includes(circuit) ? 'grid' : 'challenge'), course: 'free' });
    await game.debug('skipLoading');
    await waitForRaceStart(game);
    const other = url === against ? '-other' : '';
    for (const shot of String(shots).split(',')) {
      const [what, metre] = shot.split('@');
      // The key is really held: the smoke and the flames follow the pedal, not the scripted drive.
      await game.down('KeyW');
      if (camera !== undefined) await game.debug('studioSetup', 1, 'auto', Number(camera));
      if (hold) await game.down(hold);
      const film = await game.evaluate(`(async () => {
        const dbg = window.__rossoDebug, { renderer } = dbg.three(), real = window.requestAnimationFrame.bind(window);
        const what = ${JSON.stringify(what)}, at = ${Number(metre)}, side = ${Number(side)}, kmh = ${Number(kmh)}, every = ${Number(every)}, seconds = ${Number(seconds)};
        const stunt = what === 'jump' || what === 'loop', before = what === 'loop' ? 20 : 48;
        const from = stunt ? at - 150 : at;
        // The scenery of the spot comes up in real time first.
        dbg.teleport(Math.max(0, from - 20), 60, 5, 0);
        await new Promise(done => setTimeout(done, 1500));
        let next = null;
        window.requestAnimationFrame = callback => { next = callback; return 1; };
        while (!next) await new Promise(done => setTimeout(done, 20));
        // The game's last picture may be stamped later than this clock, and the car would stand still until it is passed:
        // one step a second ahead first, before the car is put in its place.
        let now = Math.max(performance.now(), window.__filmed ?? 0) + 1000;
        const step = () => { const call = next; next = null; window.__filmed = now += 1000 / 60; call?.(now); };
        const drive = window.__rossoCoast.getState;
        step(); step();
        dbg.teleport(from, kmh, 5, stunt ? 0 : -side * 1.5);
        if (${Boolean(rivals)}) for (let slot = 0; slot < 3; slot++) dbg.packPlaceRival(slot, from + 14 + slot * 13, kmh, [-3.6, 3.2, 0][slot]);
        const input = { throttle: 1, brake: 0, steer: 0, handbrake: false };
        const taps = what === 'spin' ? [1.25, 1.55, 1.85] : [];
        const pictures = [], rows = [];
        let time = 0, due = 0, lift = 0;
        while (time < 12 && pictures.length < Math.round(seconds / every) + 1) {
          const s = drive();
          if (stunt) {
            input.steer = Math.max(-1, Math.min(1, -s.lateral * .15));
            input.throttle = s.speed < kmh ? 1 : .4;
          } else {
            input.steer = side * (time < .5 ? 1 : .7);
            input.brake = time < .12 || taps.some(tap => time >= tap && time < tap + .1) ? 1 : 0;
            if (what === 'exit' && time > 1.2) input.steer = 0;
          }
          dbg.drive({ ...input });
          step();
          const height = s.air ?? 0;
          if (stunt && !lift && s.distance > at - before) { lift = time; due = time; }
          if ((!stunt || lift) && time >= due - 1e-6) {
            due += every;
            const w = ${Number(width)}, h = Math.round(w * renderer.domElement.height / renderer.domElement.width);
            const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
            const draw = canvas.getContext('2d', { alpha: false });
            draw.drawImage(renderer.domElement, 0, 0, w, h);
            pictures.push(canvas);
            const deg = value => Math.round((value ?? 0) * 180 / Math.PI);
            const row = { t: +(time - lift).toFixed(2), kmh: Math.round(s.speed), slip: deg(s.slip), height: +height.toFixed(2), roll: deg(s.airRoll), metre: Math.round(s.distance) };
            rows.push(row);
            draw.font = '600 17px sans-serif'; draw.fillStyle = '#000a'; draw.fillRect(0, 0, 330, 25);
            draw.fillStyle = '#fff'; draw.fillText(row.t.toFixed(2) + ' s  ' + row.kmh + ' km/h  ' + (stunt ? row.height + ' m  ' + row.roll + '°' : row.slip + '°'), 7, 18);
          }
          time += 1 / 60;
          if (Math.round(time * 60) % 12 === 0) await new Promise(done => setTimeout(done, 0));
        }
        if (!pictures.length) throw Error('The car never reached ' + at + ' m: ' + JSON.stringify({ mode: drive().mode, distance: drive().distance }));
        dbg.drive(null);
        window.requestAnimationFrame = real;
        if (next) real(next);
        const columns = ${Number(columns)}, w = pictures[0].width, h = pictures[0].height;
        const sheet = Object.assign(document.createElement('canvas'), { width: w * columns, height: h * Math.ceil(pictures.length / columns) });
        const draw = sheet.getContext('2d', { alpha: false });
        pictures.forEach((picture, i) => draw.drawImage(picture, i % columns * w, Math.floor(i / columns) * h));
        return { sheet: sheet.toDataURL('image/jpeg', .88).split(',')[1], rows };
      })()`);
      await game.up('KeyW');
      if (hold) await game.up(hold);
      const name = `${circuit}-${what}-${metre}${other}`;
      writeFileSync(join(game.outDir, `${name}.jpg`), Buffer.from(film.sheet, 'base64'));
      report[name] = film.rows;
      console.log(name, film.rows.map(row => `${row.t}s ${row.kmh} ${what === 'jump' || what === 'loop' ? `${row.height}m ${row.roll}°` : `${row.slip}°`}`).join(' | '));
      if (hud) await game.shot(`${name}-hud`);
    }
  }
  writeFileSync(join(game.outDir, 'stunt-film.json'), JSON.stringify(report, null, 1));
}
