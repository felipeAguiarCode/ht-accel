import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');
const menu = read('src', 'ui', 'arcadeMenu.ts');
const css = read('src', 'styles', 'cabinet.css');
const build = menu.slice(menu.indexOf('  function buildTitle(): string {'), menu.indexOf('  /** R341: the title\'s print is up'));
test('the intro plays local prerecorded footage with a poster and the start prompt', () => {
  assert.match(build, /autoplay muted loop playsinline/);
  assert.match(build, /reducedMotion\(\) \? ''/);
  assert.match(build, /poster="\$\{TITLE_PHOTO\}"/);
  for (const name of ['title-drift.mp4', 'title-drift.webm', 'title-drift.webp']) {
    assert.ok(readFileSync(resolve(project, 'dist/assets/ui', name)).length > 10000, name);
  }
  assert.match(build, /data-r="press" data-confirm="1"/);
  assert.doesNotMatch(menu, /insertCoin|licenseClass/);
  assert.doesNotMatch(build, /cab-title-top|cab-title-foot|cab-series/);
});

test('the title and garage header serve the supplied AcceleRacers logo locally', () => {
  const logo = 'assets/ui/acceleracers-logo.png';
  assert.ok(menu.includes('assets/ui/acceleracers-logo.webp'));
  assert.ok(read('src', 'index.html').includes('assets/ui/acceleracers-logo.webp'));
  const image = readFileSync(resolve(project, 'dist', logo));
  assert.equal(image.toString('ascii', 12, 16), 'IHDR');
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [3270, 1399]);
  const display = readFileSync(resolve(project, 'dist/assets/ui/acceleracers-logo.webp'));
  assert.equal(display.toString('ascii', 8, 12), 'WEBP');
  assert.ok(display.length < image.length / 4);
});

test('the title floats horizontally centered in front of the reel', () => {
  assert.match(css, /\.cab-title \{[^}]*left: 50%[^}]*translate: -50% -50%/);
  assert.match(css, /animation: cab-logo-float/);
  assert.match(css, /object-fit: cover/);
});
