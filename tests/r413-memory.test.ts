import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { drawnTexture, RELEASE_AFTER, RELEASE_FROM, repaintedTexture } from '../source-assets/procedural-cars/adapters/drawnTexture';
import { openField, packField } from '../source-assets/procedural-cars/adapters/packedField';
// @ts-expect-error a build script, without types
import { proceduralCars } from '../scripts/procedural-cars.mjs';
import { CARS } from '../src/game';
import { disposeResources, emptyResources } from '../src/render/dispose';

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const world = globalThis as unknown as Record<string, unknown>;
const saved = { document: world.document, canvas: world.HTMLCanvasElement, weak: world.WeakRef, timeout: world.setTimeout };

/** The browser's part: canvases that count their drawings, and a collector that runs when told. */
function page() {
  let collected = false;
  let made = 0;
  const timers: { run: () => void; ms: number }[] = [];
  class Canvas { width = 0; height = 0; getContext() { return { canvas: this }; } }
  world.HTMLCanvasElement = Canvas;
  world.document = { createElement: () => { made++; return new Canvas(); } };
  world.WeakRef = class { constructor(private readonly held: unknown) {} deref() { return collected ? undefined : this.held; } };
  world.setTimeout = (run: () => void, ms: number) => { timers.push({ run, ms }); return 0; };
  const draws: unknown[] = [];
  const texture = (width = 512, height = 256) => {
    const canvas = new Canvas();
    canvas.width = width; canvas.height = height;
    const map = new THREE.CanvasTexture(canvas as unknown as HTMLCanvasElement);
    return { canvas, map: drawnTexture(map, context => draws.push(context)) };
  };
  return { texture, draws, collect: () => { collected = true; }, timers, get made() { return made; } };
}
const released = (map: THREE.Texture) => !!(map.source as { released?: boolean }).released;
/** What three.js does when a texture reaches the card. */
const upload = (map: THREE.Texture) => { void map.image; map.onUpdate?.(map); };

afterEach(() => { world.document = saved.document; world.HTMLCanvasElement = saved.canvas; world.WeakRef = saved.weak; world.setTimeout = saved.timeout; });

test('R413: a texture gives its canvas back once it is on the card, and is drawn again when asked for', () => {
  const browser = page();
  const { canvas, map } = browser.texture();
  assert.equal(map.image, canvas);
  assert.equal(released(map), false);
  upload(map);
  assert.equal(released(map), true);
  browser.collect();
  const again = map.image as unknown as { width: number; height: number };
  assert.notEqual(again, canvas);
  assert.deepEqual([again.width, again.height, browser.draws.length, browser.made], [512, 256, 1, 1]);
  assert.equal(map.image, again as unknown, 'one new canvas until it is on the card again');
  upload(map);
  assert.equal(released(map), true, 'and back it goes');
});

test('R413: the same canvas comes back while the car still holds it', () => {
  const browser = page();
  const { canvas, map } = browser.texture();
  upload(map);
  assert.equal(map.image, canvas);
  assert.equal(browser.draws.length, 0);
});

test('R413: a skin nobody wears gives its canvas back without reaching the card', () => {
  const browser = page();
  const { map } = browser.texture();
  assert.equal(browser.timers[0].ms, RELEASE_AFTER);
  browser.timers[0].run();
  assert.equal(released(map), true);
});

test('R413: a gauge drawn again, a small texture and a replaced picture keep theirs', () => {
  const browser = page();
  const gauge = browser.texture();
  gauge.map.needsUpdate = true;
  upload(gauge.map);
  assert.equal(released(gauge.map), false);
  assert.equal(gauge.map.image, gauge.canvas);

  const small = browser.texture(64, 64);
  assert.ok(64 * 64 < RELEASE_FROM);
  upload(small.map);
  assert.equal(released(small.map), false);

  const replaced = browser.texture(), other = { width: 8, height: 8 };
  upload(replaced.map);
  replaced.map.image = other as unknown as HTMLCanvasElement;
  assert.equal(replaced.map.image, other as unknown as HTMLCanvasElement);
  upload(replaced.map);
  assert.equal(replaced.map.image, other as unknown as HTMLCanvasElement);
  assert.equal(browser.draws.length, 0);
});

test('R413: a livery painted over from edge to edge gives its canvas back too, whoever holds it', () => {
  const browser = page();
  // One car keeps the context of one canvas; the other makes a canvas for each finish.
  for (const fresh of [false, true]) {
    const { canvas, map } = browser.texture(3072, 768);
    let painted = 0;
    const seen: number[] = [];
    const paint = repaintedTexture(map, () => {
      painted++;
      seen.push((map.image as unknown as { width: number }).width);
      if (fresh) { const next = browser.texture(3072, 768).canvas; map.image = next as unknown as HTMLCanvasElement; }
      map.needsUpdate = true;
    });
    paint();
    assert.equal(painted, 1);
    const { version } = map;
    assert.ok(version > 1);
    upload(map);
    assert.equal(released(map), true);
    if (!fresh) assert.equal(canvas.width, 0, 'the pixels go although the car holds the canvas');
    const image = map.image as unknown as { width: number; height: number };
    assert.deepEqual([image.width, image.height, painted, map.version], [3072, 768, 2, version], 'painted again, nothing new to send');
    if (!fresh) assert.equal(image, canvas as unknown);
    upload(map);
    assert.equal(released(map), true);
    paint();
    assert.equal(painted, 3, 'a new finish paints once, not twice');
    assert.equal(map.version, version + 1);
    assert.deepEqual(seen, [3072, 3072, 3072]);
  }
});

test('R413: letting a car go does not draw its textures again', () => {
  const browser = page();
  const { map } = browser.texture();
  upload(map);
  browser.collect();
  const resources = emptyResources();
  resources.textures.add(map);
  disposeResources(resources);
  assert.equal(browser.draws.length, 0);
});

test('R413: the field that shades the wheels comes back from its packing byte for byte', () => {
  let seed = 7;
  const random = () => (seed = Math.imul(seed, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff;
  const field = new Uint8Array(200_000);
  // Shells in empty air, with gaps of every size, touching both ends.
  for (let i = 0; i < field.length; i += 1 + Math.floor(random() ** 6 * 9000)) for (let k = 0; k < random() * 60; k++) field[i + k] = 1 + random() * 254;
  field[0] = 9; field[field.length - 1] = 200;
  const levels = [{ width: 40, slice: 1600, field }, { width: 20, slice: 400, field: new Uint8Array(25_000) }, { width: 1, slice: 1, field: Uint8Array.of(5, 6) }];
  const packed = packField(levels), opened = openField(packed);
  assert.equal(opened.length, 3);
  opened.forEach((level, k) => {
    assert.deepEqual([level.width, level.slice], [levels[k].width, levels[k].slice]);
    assert.ok(Buffer.from(level.field).equals(Buffer.from(levels[k].field)), `level ${k}`);
  });
  assert.equal(packed[1].full.length, 0, 'empty air costs nothing');
  assert.ok(packed[0].full.byteLength + packed[0].runs.byteLength < field.length);
});

test('R413: the build changes what every car keeps in memory, and the car files stay as they came', async () => {
  type Load = (file: { path: string }) => Promise<{ contents: string } | undefined>;
  const hooks: { filter: RegExp; load: Load }[] = [];
  proceduralCars.setup({ onLoad: ({ filter }: { filter: RegExp }, load: Load) => hooks.push({ filter, load }) } as never);
  const built = async (path: string) => {
    if (!existsSync(path)) return undefined;
    for (const { filter, load } of hooks) if (filter.test(path)) { const result = await load({ path }); if (result) return result.contents; }
    return undefined;
  };
  for (const { id } of CARS) {
    const file = (name: string) => fileURLToPath(new URL(`../source-assets/procedural-cars/vehicles/${id}/src/${name}.ts`, import.meta.url));
    const geometry = await built(file('geometry')), occlusion = await built(file('occlusion'));
    assert.match(geometry ?? '', /const t = drawnTexture\(new T\.CanvasTexture\(canvas\), draw\)/, id);
    assert.match(occlusion ?? '', /wheelField = packField\(grid\)/, id);
    assert.match(occlusion ?? '', /openField\(wheelField\)/, id);
    assert.ok(!/bake\(part, wheelField\)/.test(occlusion ?? ''), id);
    const livery = await built(file('livery'));
    if (/^(celero-gt|porsche-917-rsai)$/.test(id)) assert.match(livery ?? '', /draw: repaintedTexture\(map, draw\)/, id);
    else assert.equal(livery, undefined, id);
    for (const name of ['geometry', 'occlusion']) assert.ok(!/drawnTexture|packField/.test(readFileSync(file(name), 'utf8')), `${id} ${name}`);
  }
});

test('R413: a race lends the garage’s bodies to the rivals and only frees the card of the others', () => {
  const renderer = source('src/renderer.ts');
  const borrow = renderer.slice(renderer.indexOf('function borrowBody'), renderer.indexOf('function returnBody'));
  assert.match(borrow, /template === shownTemplate \|\| chassis\.children\.includes\(entry\.model\)/, 'never the player’s');
  assert.match(borrow, /preparedCars\.delete\(template\)/, 'one owner at a time');
  assert.equal(renderer.match(/borrowBody\(car, template\)/g)?.length, 3, 'the duel rival, the pack and the check');
  const sleep = renderer.slice(renderer.indexOf('function sleepCar'), renderer.indexOf('function closeGarage'));
  assert.match(sleep, /materials: new Set\(\)/, 'the programs stay');
  assert.match(sleep, /source\.renew\(\)/, 'doors opened in the garage are shut after the race, as when it was built again');
  assert.match(sleep, /warmedTextures\.delete\(texture\)/, 'the garage sends the textures again before showing the car');
  // Whatever puts a car back on the card says so, or its memory would never be freed again.
  for (const name of ['function applyCar', 'async function prepareGarage', 'function warmCar', 'function borrowBody']) {
    const from = renderer.indexOf(name);
    assert.ok(from > 0 && renderer.slice(from, from + 5200).includes('asleep.delete(template)'), name);
  }
  assert.match(source('src/main.ts'), /renderer\.leaveGarage\(rivals\.map\(entry => entry\.carId\)\)/);
});

test('R413: the transmission screen prepares the engine sound, and leaves the circuit to NOW LOADING', () => {
  assert.match(source('src/ui/arcadeMenu.ts'), /render\(\);\n    if \(next === 'setup'\) host\.prepare\(\);/);
  const main = source('src/main.ts');
  const prepare = main.match(/\n  prepare: \(\) => \{.*\n/)?.[0] ?? '';
  assert.match(prepare, /if \(!booting && mode === 'garage'\) void audio\.prepareCar\(selectedCar\)/, 'not while the first screen walks the menus');
  // Tried: the circuit's programs and the canvases of its signs held that screen for up to 3.5 s on a first visit.
  assert.doesNotMatch(prepare, /renderer|selectCircuit/);
});

test('R413: a rehearsal spoiled by the loading starts over at once', () => {
  assert.match(source('src/ui/warmOverlays.ts'), /if \(worst > WARM\.smooth && time !== Infinity\) \{ round\+\+; begin\(\); \}/);
});
