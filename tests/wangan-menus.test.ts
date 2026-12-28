// R309: the main menus in the look of the Japanese highway racing cabinets' select screens (wangan.css); R310: the
// CIRCUIT SELECT with in-game prints of each circuit's main stretch over its map; R311: the car select's turntable garage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { CIRCUITS } from '../src/circuits';
import { circuitShot } from '../src/ui/arcadeMenu';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');

test('each circuit ships a daylight close-up and leads straight to transmission', () => {
  for (const circuit of CIRCUITS) {
    const shot = readFileSync(resolve(project, 'dist', circuitShot(circuit.id)));
    assert.equal(shot.toString('ascii', 8, 12), 'WEBP', circuit.id);
  }
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /'track', 'setup'/);
  assert.match(menu, /label: 'MY COLLECTION'/);
  assert.doesNotMatch(menu, /buildTime|buildWeather|data-lighting|data-weather/);
});
test('R309: the Hot Wheels theme layers over the shared menu styles', () => {
  const html = read('src', 'index.html');
  const links = [...html.matchAll(/<link rel="stylesheet" href="\.\/styles\/([\w-]+)\.css">/g)].map(match => match[1]);
  assert.equal(links.at(-1), 'hotwheels');
  assert.ok(links.indexOf('cabinet') < links.indexOf('wangan'));
  assert.ok(links.indexOf('wangan') < links.indexOf('hotwheels'));
  const theme = read('src', 'styles', 'hotwheels.css');
  assert.match(theme, /--hw-orange:/);
  assert.match(theme, /\.pz-root \.pz-button\.selected/);
  const css = read('src', 'styles', 'wangan.css');
  // Scoped to the menus and (R314) the pause; the result (.rs-root) keeps its look and the title its own.
  assert.match(css, /^\.cab-root:not\(\[data-screen='title'\]\), \.cab-pause \{/m);
  assert.doesNotMatch(css, /\.rs-root/);
  // The palette: charcoal glass, chrome ring, red gel, yellow, teal.
  for (const name of ['--wm-panel', '--wm-ring', '--wm-red-gel', '--wm-yellow', '--wm-teal', '--wm-chev', '--wm-chev-red']) assert.match(css, new RegExp(`${name}:`), name);
});

test('R309: title bar, selection timer and control hints', () => {
  const css = read('src', 'styles', 'wangan.css');
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /<div class="cab-top-title"><h2>\$\{heading\}<\/h2>/);
  assert.match(css, /:is\(\.cab-root, \.cab-pause\) \.cab-top::before \{/);
  // TIME: a round badge (14.6u), the word TIME over the red digits.
  const timer = /\.cab-root \.cab-timer \{([^}]*)\}/.exec(css)?.[1] ?? '';
  assert.match(timer, /width: calc\(var\(--u\) \* 14\.6\);/);
  assert.match(timer, /height: calc\(var\(--u\) \* 14\.6\);/);
  assert.match(css, /\.cab-root \.cab-timer::before \{ content: 'TIME';/);
  // The control pill: one row of keys, a teal stroke between two calls.
  assert.match(css, /:is\(\.cab-root, \.cab-pause\) \.cab-keys \{\s*display: flex;/);
  assert.match(css, /:is\(\.cab-root, \.cab-pause\) \.cab-hint-key \+ \.cab-hint-key::before \{ content: '';/);
});

test('R309: the heavy Japanese gothic M PLUS 1p (OFL) is subset, declared and credited everywhere', () => {
  const css = read('src', 'styles', 'wangan.css');
  assert.match(css, /--wm-jp: 'M PLUS 1p',/);
  const manifest = JSON.parse(read('assets.manifest.json')) as { id: string; license: string; output: string; process?: { subset?: string } }[];
  const font = manifest.find(entry => entry.id === 'font-mplus1p-extrabold');
  assert.ok(font, 'in the asset manifest');
  assert.equal(font.license, 'OFL-1.1');
  assert.equal(font.process?.subset, 'latin+ui-ja');
  assert.ok(existsSync(resolve(project, font.output)), 'the subset ships');
  assert.ok(statSync(resolve(project, font.output)).size < 120_000, 'a small subset, not the whole font');
  assert.ok(existsSync(resolve(project, 'dist', 'assets', 'licenses', 'MPLUS1p-OFL.txt')), 'its licence ships');
  assert.match(read('dist', 'assets', 'fonts', 'fonts.css'), /font-family: 'M PLUS 1p';/);
  assert.match(read('docs', 'credits.md'), /\*\*M PLUS 1p\*\* ExtraBold \(The M\+ Project Authors\)/);
  assert.match(read('LICENSES.md'), /\| M PLUS 1p ExtraBold \(subconjunto com os caracteres usados\) \| SIL OFL 1\.1 \|/);
  assert.match(read('dist', 'assets', 'CREDITS.txt'), /"M PLUS 1p ExtraBold" by The M\+ Project Authors/);
  assert.match(read('src', 'ui', 'credits.ts'), /Dela Gothic One, M PLUS 1p, Yuji Syuku/, 'the in-game credits');
});

test('R310: CIRCUIT SELECT cards carry an in-game print of each circuit, the map and the facts below', () => {
  // A print per circuit, captured from the game by development/headless/scenarios/circuit-shots.mjs (480 × 270 webp).
  assert.ok(existsSync(resolve(project, 'development', 'headless', 'scenarios', 'circuit-shots.mjs')));
  for (const circuit of CIRCUITS) {
    const file = resolve(project, 'dist', circuitShot(circuit.id));
    assert.ok(existsSync(file), `print of ${circuit.id}`);
    const bytes = readFileSync(file);
    assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP', `${circuit.id} is a webp`);
    // Lossy (VP8) or extended (VP8X) WebP: the frame's size from its header.
    const chunk = bytes.subarray(12, 16).toString('ascii');
    const size = chunk === 'VP8X' ? [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1] : [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
    assert.equal(chunk.startsWith('VP8'), true, `${circuit.id}: ${chunk}`);
    assert.deepEqual(size, [960, 540], `${circuit.id} is 960 × 540`);
  }
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /<img class="cab-track-shot" data-shot="\$\{circuitShot\(circuit\.id\)\}" alt="" draggable="false" decoding="async">/);
  assert.ok(menu.includes(".cab-track:not(.far) img[data-shot]:not([src])"));
  assert.match(menu, /<span class="cab-cc-label"><b>\$\{escape\(circuit\.name\)\}<\/b>/);
  assert.ok(menu.includes('data-r="trackFacts"'));
  assert.ok(menu.includes('data-r="trackElevation"'));
  assert.match(menu, /setText\('trackText', circuit\.text\);/);
  const map = read('src', 'ui', 'circuitMap.ts');
  assert.ok(map.includes('const length = circuit.lapLength ?? circuit.profile.length'));
  assert.ok(map.includes('<mpath href="#cab-selected-route"/>'));
});

test('R311: the car selector displays the chosen paint and keeps its carousel controls', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /host\.setView\(\{ shot: 'turntable', configuring: true \}\)/);
  assert.match(menu, /<button class="cab-arrow prev" data-strip="-1"/);
  assert.match(menu, /<button class="cab-arrow next" data-strip="1"/);
  assert.match(menu, /host\.setView\(\{ shot: 'turntable', paint: \{ color: choice\?\.color \?\? null \}, configuring: true \}\)/);
  const renderer = read('src', 'renderer.ts');
  assert.match(renderer, /shot: 'title' \| 'scenery' \| 'battle' \| 'showroom' \| 'course' \| 'rival' \| 'turntable';/);
  // The car parks in the middle and turns (about 21 s a turn); the world, the sky and the petals leave the studio.
  assert.match(renderer, /const TURNTABLE = \{ speed: 0\.3,/);
  assert.match(renderer, /turntableSpin = garageView\.paint \|\| garageView\.inspect \? 0 : \(turntableSpin \+ TURNTABLE\.speed \* dt\) % \(Math\.PI \* 2\);/);
  // R332: the RIVAL SELECT's parking bay hides them too (studioOn = the turntable or the bay).
  assert.match(renderer, /const studioOn = garage \|\| parked;/);
  assert.match(renderer, /if \(world\) world\.root\.visible = !studioOn;/);
  assert.match(renderer, /active: !studioOn && world\.petals, camera,/);
  assert.match(renderer, /density: studioOn \? null : world\.petalCarpet,/);
  // The stage lights stay put while their parent (the car) turns.
  assert.match(renderer, /const spin = garage \? turntableSpin : 0;/);
  assert.match(renderer, /showroomKey\.position\.copy\(STUDIO_KEY\)\.applyAxisAngle\(UP, -spin\);/);
  // A 4:3 screen backs the lens off so the car keeps its share of the width.
  assert.match(renderer, /const narrowness = \(\) => Math\.max\(1, \(16 \/ 9\) \/ camera\.aspect\);/);
  const studio = read('src', 'render', 'turntableStudio.ts');
  assert.match(studio, /export const TURNTABLE_RADIUS = 3\.4;/);
  for (const part of ['wall', 'lower-light', 'suspended-body', 'plate', 'rim-light']) assert.match(studio, new RegExp(`'${part}'`), part);
  // Everything self-coloured and out of the fog, so the hour of the circuit never changes the studio.
  assert.match(studio, /new THREE\.MeshBasicMaterial\(\{ fog: false, \.\.\.options \}\)/);
});

test('the showroom has one manufacturer, with the stats at left and its cars in the strip', () => {
  const css = read('src', 'styles', 'wangan.css');
  assert.match(css, /\.cab-root\[data-screen='car'\] :is\(\.cab-player, \.cab-prompt\) \{ display: none; \}/);
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.doesNotMatch(menu, /\.scrollIntoView\??\.?\(/, 'scrollIntoView dragged the whole menu sideways in 4:3');
  assert.match(menu, /const cards = cars\.map/);
  assert.doesNotMatch(menu, /data-tab=/);
  // The rival's board takes the top-left corner of RIVAL SELECT (the driver's card used to cover it).
  // R327: and the band with the rival count went too.
  assert.match(css, /\.cab-root\[data-screen='rival'\] :is\(\.cab-player, \.cab-prompt\) \{ display: none; \}/);
});
