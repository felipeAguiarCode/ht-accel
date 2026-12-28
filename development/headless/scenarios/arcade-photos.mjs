import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { waitForRaceStart, withStorage } from '../driver.mjs';

// Camera positions in metres relative to the car or the road centreline.
const locations = [
  ['bone-shaker', 'anel-ambar', 138, [
    ['circuits/anel-ambar.webp', 9.4, 2.15, -2.8, .12],
    ['modes/arcade.webp', -7.8, 1.1, 3.7, -.24],
  ]],
  ['rd-02', 'pico-cobalto', 453, [
    ['circuits/pico-cobalto.webp', 8.6, 2.8, 2.9, -.26],
    ['modes/options.webp', 5.8, 3.2, -5.2, .10],
  ]],
  ['rivited', 'volta-da-caldera', 320, [
    ['circuits/volta-da-caldera.webp', -8.3, 2.4, -2.2, .21],
    ['modes/controls.webp', 8.0, 1.15, 4.1, -.09],
  ]],
  ['twin-mill', 'forja-solar', 3000, [
    ['modes/credits.webp', -7.2, 2.7, -4.1, -.16],
  ]],
  ['twin-mill', 'forja-solar', 3200, [
    ['modes/race4.webp', 7.8, 2.5, .2, .30],
  ], 'metal'],
  ['deora-ii', 'reino-vulcao', 1360, [
    ['modes/challenge.webp', 7.4, 2.85, -4.2, -.14],
  ]],
  ['bassline', 'forja-solar', 1550, [
    ['modes/garage.webp', 7.9, 1.4, 4.9, .13],
  ]],
  ['anthracite', 'reino-vulcao', 4950, [
    ['modes/race.webp', -6.1, 1.5, 3.5, -.25],
  ]],
  ['bone-shaker', 'volta-da-caldera', 630, [
    ['modes/grid.webp', 5.8, 2.9, -5.3, .11],
  ], 'teku'],
];

export default async function arcadePhotos(game, { write = 'true', only } = {}) {
  const out = write === 'true' ? 'dist/assets/ui' : game.outDir;
  const files = only?.split(',');
  await game.waitFor(state => state.assetsReady, 90000);
  for (const [car, circuit, distance, frames, skin] of locations) {
    const selected = files ? frames.filter(([file]) => files.includes(file)) : frames;
    if (!selected.length) continue;
    if (skin) {
      await withStorage(game, { 'rosso-procedural-variants': JSON.stringify({ [car]: { edition: 'original', skin, options: {} } }) });
      await game.waitFor(state => state.assetsReady, 90000);
    }
    await game.debug('panel', false);
    const loop = ['anel-ambar', 'pico-cobalto', 'volta-da-caldera'].includes(circuit);
    await game.debug('race', { circuit, car, game: loop ? 'grid' : 'challenge' });
    await game.debug('skipLoading');
    await waitForRaceStart(game);
    for (const [file, ahead, up, left, slip] of selected) {
      const smoke = file === 'modes/challenge.webp' || file === 'modes/race4.webp';
      const pose = { distance, lateral: 0, speed: 130, slip: smoke ? slip : 0, steering: slip, yawOffset: slip };
      const camera = { ahead: ahead * .74, up: .48 + up * .61, left: left * .74, lookAhead: 0, lookUp: .57 };
      const frame = await game.evaluate(`(() => {
        const dbg = window.__rossoDebug;
        dbg.view(${JSON.stringify(camera)});
        for (let i = 0; i < 6; i++) if (!dbg.cinematicFrame(30 + i / 24, 1 / 24, ${JSON.stringify(pose)}, null)) throw Error('Race is not ready');
        const canvas = Object.assign(document.createElement('canvas'), { width: 960, height: 540 });
        canvas.getContext('2d', { alpha: false }).drawImage(dbg.three().renderer.domElement, 0, 0, 960, 540);
        return canvas.toDataURL('image/jpeg', .96).split(',')[1];
      })()`);
      const target = join(out, file);
      mkdirSync(dirname(target), { recursive: true });
      await sharp(Buffer.from(frame, 'base64')).webp({ quality: 89 }).toFile(target);
      console.log(file, car, circuit);
    }
  }
}
