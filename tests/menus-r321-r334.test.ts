// R321/R333: no shaking between the options on the wheel screens; R322/R323: the circuit print and the course box as
// plain boxes; R324/R325: the makers in the middle with the wheel under them, no band; R326: the car select always on
// the hi-res model, with a spinner while it loads; R327: the rival's board lower, no count, the short model on the cards;
// Direct loading; R329/R330/R334: sharper cars, track and traffic on the high quality; R331: the console
// pause and its options grid; R332: the RIVAL SELECT's parked rival in a car park.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WHEEL, createWheel, stepWheel } from '../src/ui/steeringWheel';
import { HIGH_LOAD_STEPS, LOAD_STEPS, loadSteps } from '../src/render/frameGovernor';
import { SHARPNESS, setTextureSharpness, sharpTexture, textureSharpness } from '../src/render/sharpTextures';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');

test('R321/R333: the wheel screens do not shake: a critically damped wheel, no kick, no lean, no jumping arrows', () => {
  assert.ok(WHEEL.damping / (2 * Math.sqrt(WHEEL.stiffness)) >= 1, 'no overshoot (damping ratio ≥ 1)');
  // A tap left: the wheel turns a little and comes back without crossing the centre.
  const state = createWheel();
  let peak = 0;
  let crossed = false;
  for (let t = 0; t < 2; t += WHEEL.step) {
    const angle = stepWheel(state, t < 0.08 ? -1 : 0, WHEEL.step);
    peak = Math.min(peak, angle);
    if (angle > 0.01) crossed = true;
  }
  assert.ok(peak < -1 && peak > -0.5 * WHEEL.maxAngle, `tap peak ${peak.toFixed(1)}°`);
  assert.equal(crossed, false, 'never past the centre');
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.doesNotMatch(menu, /kickWheel/);
  assert.doesNotMatch(menu.split('function buildSetup')[1].split('type OptionRow')[0], /steeringWheelHtml/);

});

test('R322/R323: the circuit print and the course box are upright boxes (no slanted children)', () => {
  const css = read('src', 'styles', 'wangan.css');
  assert.match(css, /\.cab-root \.cab-plate\.cab-cc > \* \{ transform: none; \}/);
  assert.match(css, /\.cab-root \.cab-cc-label > \* \{ max-width: 100%; transform: none; \}/);
});

test('The Arcade goes directly to the car list and the car screen goes back to Arcade', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /'mode', 'arcade', 'car', 'variant', 'paint'/);
  assert.match(menu, /const cars = \[\.\.\.CARS\]\.sort\(byPower\)/);
  assert.doesNotMatch(menu, /data-return-arcade|data-customize-car|cab-bench-shot/);
  assert.doesNotMatch(menu, /buildMaker|selectMaker|'maker'/);
});

test('R326/R332: the car select and the RIVAL SELECT wait for the hi-res model with a spinner where the car stands', () => {
  const renderer = read('src', 'renderer.ts');
  assert.match(renderer, /garageView\.shot === 'rival' && rivalWait !== null/);
  assert.match(renderer, /loadingPoint\.copy\(cameraTarget\)\.project\(camera\);/);
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /carLoading\(\): \{ x: number; y: number \} \| null;/);
});

test('the setup shows the number of rivals, with no manual selection', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /const rivals = rivalsForGame\(mode\);/);
  assert.doesNotMatch(menu, /buildRivals|cab-rival-card/);
});

test('Starting a race opens loading before its first asynchronous wait', () => {
  const main = read('src', 'main.ts');
  const start = main.slice(main.indexOf('async function startRace('), main.indexOf('  await ', main.indexOf('async function startRace(')));
  assert.match(start, /showLoading\(course,/);
  assert.doesNotMatch(start, /\bawait\b|letsRace|lets-race/);
});

test('R331: the pause places its buttons over the frozen race and OPTIONS is a tabbed grid of cards', () => {
  const pause = read('src', 'ui', 'pauseMenu.ts');
  assert.match(pause, /<ol class="pz-buttons" data-buttons aria-label="Pause"><\/ol>/);
  assert.match(pause, /<dl class="pz-data" data-race-data><\/dl>/);
  assert.match(pause, /<div class="pz-grid-wrap" data-grid-wrap><ol class="pz-grid" data-grid><\/ol><\/div>/);
  assert.match(pause, /export type MenuEdge = 'up' \| 'down' \| 'left' \| 'right' \| 'confirm' \| 'back' \| 'prevTab' \| 'nextTab';/);
  const css = read('src', 'styles', 'wangan.css');
  assert.match(css, /body:has\(#pause-overlay:not\(\.hidden\)\) :is\(#hud, #sfx-layer, #race-banner, #notification\) \{ visibility: hidden; \}/, 'the HUD hides under the film');
  assert.match(css, /mask-image: linear-gradient\(180deg, #000 calc\(100% - var\(--u\) \* 2\.6\), transparent\)/, 'a long tab fades at the bottom');
  // The card kinds must not reuse the choice list's class (R331: a choice card looked like a list row).
  assert.match(pause, /class="pz-card pz-card-\$\{item\.kind\}"/);
  const main = read('src', 'main.ts');
  assert.match(main, /info: pauseInfo/);
  assert.match(main, /label: 'BEST DRIFT'/);
});

test('R332: the RIVAL SELECT shows the rival parked in a minimal car park, still and hi-res', () => {
  const studio = read('src', 'render', 'parkingStudio.ts');
  assert.match(studio, /export const PARKING_VIEW = \{ ahead: 0\.74, side: 0\.6 \};/);
  const renderer = read('src', 'renderer.ts');
  assert.match(renderer, /const PARKING = \{ range: 1\.5, height: 0\.72, aim: 0\.6, fov: 32,/);
});

test('R330/R334: on the high quality the governor never goes under 80% of the screen and sheds effects first', () => {
  assert.equal(HIGH_LOAD_STEPS.length, LOAD_STEPS.length, 'same rungs, so a saved step keeps its place');
  assert.deepEqual(HIGH_LOAD_STEPS[0], LOAD_STEPS[0]);
  const renderer = read('src', 'renderer.ts');
  const ratio = /export const RENDER_RATIO = \{ ultraMin: ULTRA\.renderMin, ultraMax: ULTRA\.renderMax, highMin: ([\d.]+), highMax: ([\d.]+), low: 1 \};/.exec(renderer);
  assert.ok(ratio, 'RENDER_RATIO');
  const highMin = Number(ratio![1]);
  assert.ok(highMin >= 1.25, 'supersampling on a plain monitor');
  for (let i = 1; i < HIGH_LOAD_STEPS.length; i++) {
    const [before, step] = [HIGH_LOAD_STEPS[i - 1], HIGH_LOAD_STEPS[i]];
    assert.ok(step.scale <= before.scale && step.msaa <= before.msaa && step.reach <= before.reach && step.smoke <= before.smoke, `step ${i} is lighter`);
    assert.ok(step.scale * highMin >= 0.8 - 1e-9, `step ${i}: ${step.scale * highMin}× of the screen`);
  }
  assert.ok(Math.min(...LOAD_STEPS.map(step => step.scale)) < 0.5, 'the light quality keeps the old floor');
  assert.equal(loadSteps('high'), HIGH_LOAD_STEPS);
  assert.equal(loadSteps('low'), LOAD_STEPS);
  assert.match(renderer, /const SHADOW_MAP_SIZE = 3072;/);
  assert.match(read('src', 'main.ts'), /applyLoad\(loadSteps\(quality\)\[governor.step\]\);/);
});

test('R329/R330: registered textures follow the quality\'s anisotropy (16× high, 4× light) and leave when disposed', () => {
  const listeners = new Map<string, (this: unknown) => void>();
  const texture = {
    anisotropy: 1, needsUpdate: false,
    addEventListener(type: string, listener: (this: unknown) => void) { listeners.set(type, listener); },
  };
  setTextureSharpness('low', 16);
  sharpTexture(texture as never);
  assert.equal(texture.anisotropy, SHARPNESS.low);
  texture.needsUpdate = false;
  assert.equal(setTextureSharpness('high', 16), 16);
  assert.equal(texture.anisotropy, 16);
  assert.equal(texture.needsUpdate, true, 're-uploaded once');
  assert.equal(setTextureSharpness('high', 8), 8, 'capped by the GPU');
  const before = textureSharpness().textures;
  listeners.get('dispose')!.call(texture);
  assert.equal(textureSharpness().textures, before - 1);
  setTextureSharpness('low', 16);
  // The asphalt, the touge faces, the tunnel walls and every car map register.
  assert.match(read('src', 'world', 'common.ts'), /return sharpTexture\(texture\);/);
  assert.match(read('src', 'procedural', 'tougeArt.ts'), /return sharpTexture\(texture\);/);
  assert.match(read('src', 'world', 'underground.ts'), /return sharpTexture\(texture\);/);
  const renderer = read('src', 'renderer.ts');
  assert.equal(renderer.match(/sharpenModel\(gltf\.scene\);/g)?.length, 2, 'hi-res and LOD models');
});

test('R329/R334: the car files carry sharper maps from their sources (player up to 1024 px, LOD 256 px)', () => {
  const tool = read('development', 'models', 'upgrade-textures.mjs');
  assert.match(tool, /const HI = Number\(flag\('hi', 1024\)\);/);
  assert.match(tool, /const LOD = Number\(flag\('lod', 256\)\);/);
  assert.match(tool, /const QUALITY = Number\(flag\('quality', 95\)\);/);
  /** Largest image width in a GLB (WebP VP8/VP8L/VP8X headers). */
  const widest = (file: string) => {
    const buf = readFileSync(resolve(project, 'dist', 'assets', 'models', file));
    const jsonLength = buf.readUInt32LE(12);
    const json = JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8'));
    const bin = buf.subarray(20 + jsonLength + 8);
    let max = 0;
    for (const image of json.images ?? []) {
      const view = json.bufferViews[image.bufferView];
      const data = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
      if (data.toString('ascii', 0, 4) !== 'RIFF') continue;
      const kind = data.toString('ascii', 12, 16);
      const width = kind === 'VP8 ' ? data.readUInt16LE(26) & 0x3fff : kind === 'VP8L' ? (data.readUInt32LE(21) & 0x3fff) + 1 : 1 + data.readUIntLE(24, 3);
      max = Math.max(max, width);
    }
    return max;
  };
  for (const id of ['honda-nsx', 'toyota-supra', 'mclaren-f1lm', 'lamborghini-countach']) {
    if (!existsSync(resolve(project, 'dist', 'assets', 'models', `${id}.glb`))) continue;
    assert.equal(widest(`${id}.glb`), 1024, `${id} player maps`);
    assert.equal(widest(`${id}-lod.glb`), 256, `${id} LOD maps`);
  }
});
