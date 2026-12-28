// circuit-shots (R310): the pictures on the CIRCUIT SELECT cards, captured from the game itself. For each circuit it
// starts a race, moves the car to the circuit's main stretch (the second course card's preview point, previewShare[1]),
// hides every page overlay (HUD, banners, top bar), lifts the lens over the car looking down the road and captures the
// frame; then writes dist/assets/ui/circuits/<id>.webp (960 × 540) with sharp. Daylight under the circuit’s race lighting.
// options: --circuits=coast,touge,… (default all) --share=<0..1> (override the point) --ahead=<m> --up=<m> --look=<m>
//          --kmh=60 --write=false (only the captures in the output folder, for a look first)
//          --try=0.2,0.45,0.6 (captures at several shares of the race in one go, nothing written: to pick a point)
// Some circuits' card point is not the second course's: SHOT_SHARE (a tunnel, a gantry or a big sign was in the way).
// needs: npm run build first; npm install --prefix development (sharp)
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { withStorage, placeForPhoto } from '../driver.mjs';
const pointToPoint = new Set(['c1-inner','wangan-west','yokohane-down','hanshin-run','aonami-crossway']);
const taxi = new Set(['lunar-coast','night-observatory','cassino-laguna']);

const ALL = ['coast', 'touge', 'yukimine', 'valbrume', 'forja-solar', 'reino-selva', 'reino-nuvens', 'reino-gelo', 'sakura', 'kurotake', 'shiosai', 'miami', 'highway', 'underground', 'ghostline', 'kasumi-expressway', ...pointToPoint, ...taxi];
/** The card's point (share of the race) where previewShare[1] does not show the circuit well. */
const SHOT_SHARE = {
  'reino-selva': .50, // the hexagon deck, the tower of the great falls and the level above
  'reino-nuvens': .45, // the white arch, a loop and the tower over the clouds
  'reino-gelo': .292, // the plunge between the frozen falls, with the ice bridge ahead
  'forja-solar': .2425, // the orange deck leaning into the first checkpoint (the second course opens on a grey piece)
  'wangan-west': .938, 'yokohane-down': .441, 'hanshin-run': .245,
  'c1-inner': 0.128, // Shiodome towers, adjacent carriageways and the bilingual direction sign
  'kasumi-expressway': 0.080, // The Market viaduct with towers flanking the upper crossing
  'aonami-crossway': 0.139, // Luminous barriers and the two levels of Aonami Stack
  kurotake: 0.029, // the first sweep under the cedars with the moon visible
  yukimine: 0.058,
  valbrume: 0.596,
  sakura: 0.5, // the cherry trees, the lanterns and the hazy moon (the second course opens on a bare slope)
  shiosai: 0.62, // the suspension bridge with the moon on the sea (a chevron board filled the frame)
  miami: 0.22, // the palms, the sea and the skyline (the second course point is inside a tunnel)
  highway: 0.62, // the neon signs between the towers (an overhead gantry darkened the bottom)
  ghostline: 0.2, // the El with a train on it, the fire escapes and a shop sign (the second course point is the yard)
};
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const target = join(project, 'dist', 'assets', 'ui', 'circuits');

export default async function circuitShots(game, { circuits, share, ahead = '3', up = '3.6', look = '70', kmh = '60', write = 'true', try: tries } = {}) {
  const ids = circuits ? String(circuits).split(',') : ALL;
  if (write !== 'false') mkdirSync(target, { recursive: true });
  for (const id of ids) {
    await game.waitFor(s => s.assetsReady,90000);
    await game.debug('race', {game:pointToPoint.has(id) ? 'race' : taxi.has(id) ? 'taxi' : 'challenge', circuit:id, course:'free'});
    await game.debug('skipLoading');
    const ready = await game.waitFor(s => s.mode==='race' || (s.mode==='countdown' && !s.loading),90000);
    if (ready.mode==='countdown') await game.debug('auditStart');
    await game.waitFor(s=>s.mode==='race',90000);
    await game.sleep(1200);
    const info = await game.debug('circuit');
    if (info.id !== id) throw new Error('Unexpected circuit '+info.id+' for '+id);
    if (tries) {
      for (const point of String(tries).split(',').map(Number)) {
        await place(game, Math.round(info.total * point), { ahead, up, look, kmh });
        await game.shot(`try-${id}-${point}`, { png: true });
        await unplace(game);
      }
      continue;
    }
    const at = Math.round(info.total * (share !== undefined ? Number(share) : SHOT_SHARE[id] ?? info.previewShare[1] ?? 0.3));
    await place(game, at, { ahead, up, look, kmh });
    const file = await game.shot(`circuit-${id}`, { png: true });
    console.log(id, 'at', at, 'm of', Math.round(info.total), 'fps', await game.fps(1200));
    if (write !== 'false') {
      const out = join(target, `${id}.webp`);
      await sharp(file).resize(960, 540, { fit: 'cover' }).webp({ quality: 86 }).toFile(out);
      console.log('  ->', out);
    }
    await unplace(game);
  }
}

/** The car at `at` m, the overlays hidden and the lens lifted over it looking down the road. */
async function place(game, at, { ahead, up, look, kmh }) {
  await game.down('KeyW');
  await placeForPhoto(game, at, Number(kmh), 3);
  await game.sleep(1400);
  await game.up('KeyW');
  // The lens above and a little ahead of the car, looking far down the road: the car stays under the frame.
  await game.debug('view', { ahead: Number(ahead), up: Number(up), left: 0, lookAhead: Number(look), lookUp: -1.2 });
  await game.evaluate(`(() => {
      const style = document.createElement('style');
      style.id = 'circuit-shot-hide';
      style.textContent = 'body > *:not(#viewport) { visibility: hidden !important; }';
      document.head.append(style);
    })()`);
  await game.sleep(2200);
}

async function unplace(game) {
  await game.evaluate(`document.getElementById('circuit-shot-hide')?.remove()`);
  await game.debug('view', null);
}
