#!/usr/bin/env node
// Run a headless check of the game (no window; with sound since R350): node development/headless/run.mjs <scenario> [--key=value…]
//
//   common options: --out=<dir> (default development/output/<scenario>-<time>) --url=<game url with ?debug>
//                   --w=1280 --h=720 --serve (start scripts/serve.mjs on the URL's port if nothing answers)
//                   --keep-profile (keep the run's Chrome profile; by default it is deleted at the end)
//                   --mute (no sound on the PC, as before R350: Chrome's --mute-audio)
//   scenarios (development/headless/scenarios/*.mjs; each file documents its own options):
//     smoke       title → race, drive, a drift; screenshots, state and console errors
//     tour        captures along a circuit (--circuit=miami --at=1500,7900 [--side=1] [--fps])
//     sky         the daytime sky of a circuit: chase, sun, horizon and zenith views
//     menus       every menu screen from the title to the setup
//     cover       the goal magazine cover with long names, both magazines: text clipped by the cover's edge
//     goal-cover  a real race finished on the spot, both magazines photographed
//     draft       the slipstream at speed: no draft, half, full, the DRAFTING counter and its bank (R292)
//     bench       the frame-rate benchmark over every circuit and the heaviest moments (R293; npm run bench)
//     profile     a CPU profile of a race frame: the functions with the most self time (R293)
//   <file.mjs>    any scenario file outside the folder (one-off experiments kept out of the project)
// Prints what the scenario reports, then the console errors (shader-compiler noise filtered). Exit code 1 on failure
// or when the page logged errors.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DEFAULT_URL, openGame, sleep } from './driver.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const [name, ...rest] = process.argv.slice(2);
const options = Object.fromEntries(rest.map(arg => {
  const [key, ...value] = arg.replace(/^--/, '').split('=');
  return [key, value.length ? value.join('=') : true];
}));
const scenarioFile = name && name.endsWith('.mjs') && existsSync(resolve(name)) ? resolve(name) : join(here, 'scenarios', `${name}.mjs`);
if (!name || !existsSync(scenarioFile)) {
  console.error('usage: node development/headless/run.mjs <smoke|tour|sky|menus|cover|goal-cover|draft|bench|profile|file.mjs> [--key=value…]');
  process.exit(2);
}

const url = options.url ?? DEFAULT_URL;
let server = null;
const answers = async () => { try { return (await fetch(new URL('/', url))).ok; } catch { return false; } };
if (!(await answers())) {
  if (!options.serve) { console.error(`nothing answers at ${url}: run \`npm run build\` and serve dist (or pass --serve)`); process.exit(2); }
  server = spawn(process.execPath, [join(root, 'scripts', 'serve.mjs')], { env: { ...process.env, ROSSO_PORT: new URL(url).port || '80' }, stdio: 'ignore' });
  for (let i = 0; i < 50 && !(await answers()); i++) await sleep(200);
}

const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
const outDir = resolve(options.out ?? join(root, 'development', 'output', `${name}-${stamp}`));
const game = await openGame({ url, outDir, width: Number(options.w ?? 1280), height: Number(options.h ?? 720), mute: !!options.mute });
let failed = false;
try {
  const { default: scenario } = await import(pathToFileURL(scenarioFile).href);
  await scenario(game, options);
} catch (error) {
  failed = true;
  console.error('FAILED', error.message);
  await game.shot('fail').catch(() => {});
} finally {
  const errors = game.errors();
  console.log(`--- console errors: ${errors.length} ---`);
  for (const entry of errors) console.log(`[${entry.level}] ${entry.text}`);
  if (errors.length) failed = true;
  console.log(`output: ${outDir}`);
  // The Chrome profile is thrown away unless --keep-profile (R292: they filled the disk).
  await game.close({ keepProfile: !!options['keep-profile'] });
  server?.kill();
}
process.exit(failed ? 1 : 0);
