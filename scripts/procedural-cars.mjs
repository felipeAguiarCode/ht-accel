import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const source = resolve('source-assets/procedural-cars/vehicles');
const imported = {
  anthracite: 'buildAnthracite',
  bassline: 'buildBassline',
  'bone-shaker': 'buildBoneShaker',
  'celero-gt': 'buildCeleroGT',
  chicane: 'buildChicane',
  'deora-ii': 'buildDeora',
  hollowback: 'buildHollowback',
  'porsche-917-rsai': 'build917RSAI',
  'power-rage': 'buildPowerRage',
  'rd-02': 'buildRD02',
  rivited: 'buildRivited',
  'twin-mill': 'buildTwinMill',
};
export const studioPalette = (id, code) => Object.hasOwn(imported, id) ? /^const PAINTS = (\[[\s\S]*?\n\])/m.exec(code)?.[1] : undefined;

// The source's standalone viewer owns the page. Bind its unchanged car specification to the
// game's per-instance controls and clock instead. Keep the original files available verbatim.
export function proceduralEntries() {
  return Object.fromEntries(Object.keys(imported).map(id => [
    `cars/${id}`, resolve(source, id, 'src/main.ts'),
  ]));
}

export const proceduralCars = {
  name: 'procedural-cars',
  setup(build) {
    build.onLoad({ filter: /[\\/]src[\\/]main\.ts$/ }, async ({ path }) => {
      if (!path.startsWith(source + '/') && !path.startsWith(source + '\\')) return;
      const id = path.split(/[\\/]/).at(-3);
      if (!Object.hasOwn(imported, id)) return;
      const paints = studioPalette(id, await readFile(path, 'utf8'));
      if (!paints) throw Error(`No paint palette in ${path}`);
      return { loader: 'ts', contents: `
        import { ${imported[id]} as factory } from './car';
        import { beep, setRaceSound } from './rev';
        import { importedSpec } from '../../../adapters/imported';
        export const meta = { lights: false };
        export default () => importedSpec(${JSON.stringify(id)}, factory, beep, ${paints},
          ${id === 'deora-ii' ? "style => setRaceSound(style === 'teku')" : 'setRaceSound'});
      ` };
    });
    // R413: changes to what every car keeps in memory, made here so its files stay as they came. The canvas of each
    // texture goes back to the browser once the texture is on the graphics card, and the field that shades the wheels is
    // kept packed.
    const kept = {
      geometry: [`import { drawnTexture } from '../../../adapters/drawnTexture';`,
        ['const t = new T.CanvasTexture(canvas)', 'const t = drawnTexture(new T.CanvasTexture(canvas), draw)']],
      occlusion: [`import { openField, packField, type PackedVolume } from '../../../adapters/packedField';`,
        ['let wheelField: Volume[] | undefined', 'let wheelField: PackedVolume[] | undefined'],
        ['  wheelField = grid\n', '  wheelField = packField(grid)\n'],
        ['  for (const part of collect(wheels)) bake(part, wheelField)', '  const parts = collect(wheels), grid = parts.length ? openField(wheelField) : []\n  for (const part of parts) bake(part, grid)']],
    };
    // Two cars paint their whole livery again at each change, on one canvas a panel.
    const repaint = [`import { repaintedTexture } from '../../../adapters/drawnTexture';`,
      ['maps.push({ paint: p, draw })', 'maps.push({ paint: p, draw: repaintedTexture(map, draw) })']];
    build.onLoad({ filter: /[\\/]src[\\/](geometry|occlusion|livery)\.ts$/ }, async ({ path }) => {
      if (!path.startsWith(source + '/') && !path.startsWith(source + '\\')) return;
      if (!Object.hasOwn(imported, path.split(/[\\/]/).at(-3))) return;
      const id = path.split(/[\\/]/).at(-3), change = kept[path.split(/[\\/]/).at(-1).slice(0, -3)] ?? (['celero-gt', 'porsche-917-rsai'].includes(id) && repaint);
      if (!change) return;
      const [head, ...changes] = change;
      let code = (await readFile(path, 'utf8')).replaceAll('\r\n', '\n');
      for (const [from, to] of changes) {
        if (code.split(from).length !== 2) throw Error(`${path} changed: "${from.trim()}" is not there once`);
        code = code.replace(from, to);
      }
      return { loader: 'ts', contents: `${head}\n${code}` };
    });
  },
};
