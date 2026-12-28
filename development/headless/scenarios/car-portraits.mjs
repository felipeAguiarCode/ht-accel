import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

export default async function carPortraits(game, { cars, rivals, skins }) {
  if (!cars && !rivals) throw Error('Pass --cars=id,id or --rivals.');
  await game.waitFor(state => state.assetsReady, 90000);
  const folder = rivals ? 'dist/assets/ui/rivals/vehicles' : 'dist/assets/ui/vehicles';
  const ids = typeof rivals === 'string' ? rivals.split(',') : rivals ? await game.debug('rivalPortraitIds') : cars.split(',');
  await mkdir(folder, { recursive: true });
  for (const id of ids) {
    if (!/^[a-z0-9-]+$/.test(id)) throw Error('Invalid car ID: ' + id);
    if (skins !== 'only' || rivals) {
      const png = await game.debug(rivals ? 'rivalPortrait' : 'carPortrait', id);
      const picture = sharp(Buffer.from(png.split(',')[1], 'base64'));
      const { channels } = await picture.clone().stats();
      if (channels.length !== 4 || channels[3].min !== 0 || channels[3].max !== 255) throw Error('Empty or opaque portrait: ' + id);
      await writeFile(folder + '/' + id + '.webp', await picture.webp({ quality: 94 }).toBuffer());
    }
    if (skins && !rivals) {
      const variants = await game.debug('carSkins', id);
      await mkdir(folder + '/skins', { recursive: true });
      for (const skin of variants.filter(skin => skin !== 'original')) {
        const png = await game.debug('carPortrait', id, skin);
        const picture = sharp(Buffer.from(png.split(',')[1], 'base64'));
        const { channels } = await picture.clone().stats();
        if (channels.length !== 4 || channels[3].min !== 0 || channels[3].max !== 255) throw Error(`Empty or opaque portrait: ${id} ${skin}`);
        await picture.webp({ quality: 87 }).toFile(`${folder}/skins/${id}-${skin}.webp`);
      }
    }
  }
}
