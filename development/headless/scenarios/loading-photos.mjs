import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { waitForRaceStart } from '../driver.mjs';

const circuits = [
  ['forja-solar', 'challenge', ['bassline', 'twin-mill'], [460, 2185, 7090, 10400]],
  ['reino-vulcao', 'challenge', ['bone-shaker', 'anthracite'], [420, 1480, 5210, 7800]],
  ['reino-selva', 'challenge', ['deora-ii', 'rivited'], [1430, 5420, 6330, 7620]],
  ['reino-nuvens', 'challenge', ['rd-02', 'bassline'], [1300, 2900, 5080, 9330]],
  ['reino-gelo', 'challenge', ['celero-gt', 'chicane'], [2440, 2760, 4500, 8000]],
  ['anel-ambar', 'grid', ['deora-ii', 'rd-02'], [110, 435, 885, 1550]],
  ['pico-cobalto', 'grid', ['rivited', 'anthracite'], [190, 360, 744, 1740]],
  ['volta-da-caldera', 'grid', ['twin-mill', 'bone-shaker'], [350, 675, 1150, 1935]],
];
const cameras = [
  { ahead: 6.2, up: 1.58, left: -3.8, lookUp: .59 },
  { ahead: -5.3, up: 1.46, left: 4.4, lookUp: .64 },
  { ahead: -3.8, up: 7.4, left: -8.6, lookUp: .59 },
  { ahead: 2.9, up: 2.05, left: 5.9, lookUp: .55 },
];

export default async function loadingPhotos(game, { circuit: selected, write = 'true' } = {}) {
  const destination = write === 'true' ? 'dist/assets/ui/loading' : game.outDir;
  const ids = selected?.split(',');
  await mkdir(destination, { recursive: true });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  for (const [circuit, mode, cars, spots] of circuits) {
    if (ids && !ids.includes(circuit)) continue;
    for (const [pair, car] of cars.entries()) {
      await game.debug('race', { circuit, game: mode, car });
      await game.debug('skipLoading');
      await waitForRaceStart(game);
      for (let frame = pair * 2; frame < pair * 2 + 2; frame++) {
        const pose = { distance: spots[frame], lateral: 0, speed: 145, slip: frame === 3 ? .16 : 0, steering: -.11, yawOffset: .18 * (frame % 2 ? -1 : 1) };
        const jpeg = await game.evaluate(`(() => {
          const game = window.__rossoDebug;
          game.view(${JSON.stringify(cameras[frame])});
          for (let index = 0; index < 6; index++) game.cinematicFrame(18 + index / 24, 1 / 24, ${JSON.stringify(pose)}, null);
          return game.three().renderer.domElement.toDataURL('image/jpeg', .93).split(',')[1];
        })()`);
        const print = await sharp(Buffer.from(jpeg, 'base64')).resize(960, 540).webp({ quality: 86 }).toBuffer();
        await writeFile(join(destination, `${circuit}-${frame + 1}.webp`), print);
        console.log(circuit, frame + 1, car);
      }
    }
  }
}
