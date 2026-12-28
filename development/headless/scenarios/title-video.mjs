import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { waitForRaceStart, withStorage } from '../driver.mjs';

const fps = 24;
const courseShots = [
  { circuit: 'forja-solar', at: 1025, speed: 155, side: 1 },
  { circuit: 'reino-vulcao', at: 1390, speed: 136, side: -1 },
];

export default async function titleVideo(game, { frames = '72', write = 'true', preview = 'false', stage } = {}) {
  const count = preview === 'true' ? 4 : Number(frames);
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError('Use a positive frame count');
  const destination = write === 'true' && preview !== 'true' ? 'dist/assets/ui' : game.outDir;
  const output = join(game.outDir, 'frames');
  mkdirSync(output, { recursive: true });
  await withStorage(game, { 'rosso-driver-name': 'REPLAY', 'rosso-quality': 'high', 'rosso-circuit': 'forja-solar' });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  const render = (player, rival, view, time = 0) => game.evaluate(`(() => {
    const dbg = window.__rossoDebug;
    dbg.view(${JSON.stringify(view)});
    if (!dbg.cinematicFrame(${time}, ${1 / fps}, ${JSON.stringify(player)}, ${JSON.stringify(rival)})) throw Error('Replay not ready');
    const { renderer } = dbg.three();
    const output = window.cinematicCanvas ??= Object.assign(document.createElement('canvas'), { width: 960, height: 540 });
    output.getContext('2d', { alpha: false }).drawImage(renderer.domElement, 0, 0, output.width, output.height);
    return output.toDataURL('image/jpeg', .93).split(',')[1];
  })()`);
  const still = async (name, frame, size) => {
    const target = join(destination, name);
    mkdirSync(join(target, '..'), { recursive: true });
    const photo = sharp(Buffer.from(frame, 'base64'));
    if (size) photo.resize(...size);
    await photo.webp({ quality: 89 }).toFile(target);
  };

  let index = 0;
  let poster;
  for (const [shotIndex, shot] of courseShots.entries()) {
    if (stage && shot.circuit !== stage) continue;
    await game.debug('race', { circuit: shot.circuit, car: 'deora-ii' });
    await game.debug('skipLoading');
    await waitForRaceStart(game);
    await game.debug('battle', { rival: 'rd-02', rule: 'race', car: 'deora-ii' });
    await game.debug('skipLoading');
    await waitForRaceStart(game);
    if ((await game.debug('battleState')).rival.car !== 'rd-02') throw Error('Wrong rival for the intro');

    const pose = (t, other = false) => {
      const drift = shot.side * (.39 + .13 * Math.sin(t * 1.7));
      return {
        distance: shot.at + t * shot.speed / 3.6 + (other ? .6 + .4 * Math.sin(t * 1.9) : 0),
        lateral: (other ? 2.45 : -2.05) + .35 * Math.sin(t * 1.3 + Number(other)),
        speed: shot.speed, slip: drift, yawOffset: drift,
        steering: drift * .94,
      };
    };
    const forward = (t) => ({ ahead: 10.3, up: 2.08 + .27 * Math.sin(t), left: 0, lookUp: .67,
      rail: { lateral: (shotIndex ? -2 : 1.05) + t * .38, lookLateral: .25 } });
    const reverse = { ahead: -9.7, up: 2.35, left: 0, lookAhead: 1.7, lookUp: .27, rail: { lateral: 1.35, lookLateral: .1 } };
    for (let frame = -8; frame < count; frame++) {
      const t = frame / fps;
      const jpeg = await render(pose(t), pose(t, true), forward(t), 30 + t);
      if (frame < 0) continue;
      if (shotIndex === 0 && frame === Math.min(12, count - 1)) poster = jpeg;
      if (frame === 0) await still(shotIndex === 0 ? 'modes/deora-duelo.webp' : 'modes/vulcao-duelo.webp', jpeg);
      writeFileSync(join(output, `f${String(index++).padStart(4, '0')}.jpg`), Buffer.from(jpeg, 'base64'));
    }

    let jpeg;
    for (let step = 0; step < 8; step++) {
      const t = 1.4 + step / fps;
      jpeg = await render(pose(t), pose(t, true), reverse, 32 + t);
    }
    await still(`circuits/${shot.circuit}.webp`, jpeg, [960, 540]);
    if (shotIndex === 0) {
      for (let step = 0; step < 14; step++) {
        const t = 2 + step / fps;
        jpeg = await render(pose(t), null, forward(t), 34 + t);
      }
      await still('modes/forja-deora.webp', jpeg);
    }
    console.log(shot.circuit, count, 'frames');
  }
  if (preview === 'true' || stage) return;
  if (index < 2 || !poster) throw Error('No footage');
  const input = ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(fps), '-i', join(output, 'f%04d.jpg'), '-an', '-frames:v', String(index)];
  execFileSync('ffmpeg', [...input, '-c:v', 'libx264', '-preset', 'fast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', join(destination, 'title-drift.mp4')]);
  execFileSync('ffmpeg', [...input, '-c:v', 'libaom-av1', '-cpu-used', '7', '-crf', '34', '-b:v', '0', '-pix_fmt', 'yuv420p', join(destination, 'title-drift.webm')]);
  await sharp(Buffer.from(poster, 'base64')).webp({ quality: 90 }).toFile(join(destination, 'title-drift.webp'));
}
