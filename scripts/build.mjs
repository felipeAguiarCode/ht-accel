import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { proceduralCars, proceduralEntries } from './procedural-cars.mjs';
await mkdir('dist', { recursive: true });
// `--profile` (R293): readable names for CPU profiles (development/headless profile scenario); never ship it.
const profile = process.argv.includes('--profile');
// Resolve content before the modules construct their registries. Older deployments without a catalog use the built-in game.
const catalogLoader = `try {
  const response = await fetch('./assets/mdk/catalog.json', {cache:'no-store'});
  if (response.ok) globalThis.midnightContent = await response.json();
} catch (error) { console.warn('Midnight Studio: catálogo indisponível', error); }`;
const entries = proceduralEntries();
const bundle = await build({
  entryPoints: { game: 'src/main.ts', ...entries },
  bundle: true, splitting: true, format: 'esm', target: 'es2022', outdir: 'dist', chunkNames: 'chunks/[name]-[hash]',
  minify: !profile, sourcemap: false, legalComments: 'eof',
  plugins: [proceduralCars], metafile: true,
});
// Remove generated modules left by older builds so retired cars cannot be loaded from dist.
const outputs = new Set(Object.keys(bundle.metafile.outputs).map(path => path.replaceAll('\\', '/')));
for (const dir of ['cars', 'chunks']) {
  const files = await readdir(`dist/${dir}`);
  await Promise.all(files.filter(name => name.endsWith('.js') && !outputs.has(`dist/${dir}/${name}`))
    .map(name => rm(`dist/${dir}/${name}`)));
}
await writeFile('dist/game.js', `${catalogLoader}\n${await readFile('dist/game.js', 'utf8')}`);
// The eurobeat songs are pre-rendered files (dist/assets/audio/music/, made by `npm run music`); no worker anymore.
await rm('dist/eurobeat-worker.js', { force: true });
await copyFile('src/style.css', 'dist/style.css');
await mkdir('dist/styles', { recursive: true });
const sheets = (await readdir('src/styles')).filter(name => name.endsWith('.css'));
await Promise.all(sheets.map(name => copyFile(`src/styles/${name}`, `dist/styles/${name}`)));
// Cache busting: every stylesheet and the game script get a `?v=` with the hash of this build's files, so a browser
// (or any other static server) never mixes a new game.js with an old stylesheet.
const hash = createHash('sha256');
for (const file of [...Object.keys(bundle.metafile.outputs).sort(), 'dist/style.css', ...sheets.map(name => `dist/styles/${name}`)]) hash.update(await readFile(file));
const version = hash.digest('hex').slice(0, 10);
const page = (await readFile('src/index.html', 'utf8')).replace(/(href|src)="(\.\/(?:style\.css|styles\/[\w-]+\.css|game\.js))"/g, `$1="$2?v=${version}"`);
await writeFile('dist/index.html', page);
console.log('Hot Wheels AcceleRacers built. All runtime assets are local.');
