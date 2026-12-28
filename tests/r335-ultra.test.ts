// Ultra defaults and adaptive render load.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ULTRA, baseQuality } from '../src/render/quality';
import { HIGH_LOAD_STEPS, LOAD_STEPS, ULTRA_LOAD_STEPS, loadSteps } from '../src/render/frameGovernor';
import { CANVAS_DETAIL_MAX, canvasTexture, getCanvasDetail, setCanvasDetail } from '../src/world/common';
import { CARS } from '../src/game';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');

test('the default rendering quality is High and saved settings are respected', () => {
  assert.equal(baseQuality('ultra'), 'high');
  assert.match(read('src', 'main.ts'), /const quality = parseQuality\(getSaved\('rosso-quality', 'high'\)\)/);
  assert.doesNotMatch(read('src', 'index.html'), /quality-button/);
});

test('Ultra starts at full quality and adapts to sustained frame pressure', () => {
  assert.equal(ULTRA_LOAD_STEPS.length, LOAD_STEPS.length);
  assert.deepEqual(ULTRA_LOAD_STEPS[0], { scale: 1, msaa: 8, reach: 1, hudBlur: true, smoke: 1 });
  for (const [index, previous] of ULTRA_LOAD_STEPS.slice(0, -1).entries()) {
    const next = ULTRA_LOAD_STEPS[index + 1];
    for (const cost of ['scale', 'msaa', 'reach', 'smoke'] as const) assert.ok(next[cost] <= previous[cost]);
  }
  assert.ok(ULTRA_LOAD_STEPS.at(-1)!.scale < 1);
  assert.equal(loadSteps('ultra'), ULTRA_LOAD_STEPS);
  assert.equal(loadSteps('high'), HIGH_LOAD_STEPS);
  assert.ok(ULTRA_LOAD_STEPS[0].msaa >= HIGH_LOAD_STEPS[0].msaa);
  const main = read('src', 'main.ts');
  assert.match(main, /createFrameGovernor\(0\)/);
  assert.match(main, /stepGovernor\(governor, interval\)/);
});

test('R335: ULTRA draws above ALTA: 1.5×–2× the screen, the GPU\'s samples up to 8×, a 4096 shadow map', () => {
  assert.ok(ULTRA.renderMin > 1.25 && ULTRA.renderMax >= ULTRA.renderMin);
  assert.equal(ULTRA.msaa, 8);
  assert.equal(ULTRA.shadowMap, 4096);
  const renderer = read('src', 'renderer.ts');
  assert.match(renderer, /export const RENDER_RATIO = \{ ultraMin: ULTRA\.renderMin, ultraMax: ULTRA\.renderMax, highMin: 1\.25,/);
  assert.match(renderer, /export const shadowMapSize = \(quality: Quality\) => \(quality === 'ultra' \? ULTRA\.shadowMap : SHADOW_MAP_SIZE\);/);
  assert.match(renderer, /const msaaFor = \(samples: number\) => Math\.min\(samples, renderer\.capabilities\.maxSamples \|\| 4\);/);
  assert.match(renderer, /post\?\.setSamples\(msaaFor\(load\.msaa\)\);/);
  assert.match(renderer, /const extent = turntable \? TURNTABLE_SHADOW_EXTENT : SHADOW_EXTENT;/, 'the showroom fits its shadow map to the platform');
  assert.match(renderer, /const texel = \(extent \* 2\) \/ sun\.shadow\.mapSize\.x;/, 'the shadow snapping follows the active camera and map size');
  // Everything the high quality turns on (post, flare, traffic range) is on for ULTRA too.
  assert.doesNotMatch(renderer, /quality === 'high'(?!\s*\?)/);
});

test('R335: the generated textures are drawn at twice the resolution on ULTRA, capped, with per-pixel noise laid in unsmoothed', () => {
  const calls: string[] = [];
  // One 2D context per canvas, like a browser (the texture's and its scratch canvas each have their own).
  const contexts: { imageSmoothingEnabled: boolean }[] = [];
  const newContext = (scratch: boolean) => {
    const context = {
      imageSmoothingEnabled: true,
      scale(x: number, y: number) { calls.push(`scale ${x} ${y}`); },
      putImageData(data: { width: number }) { if (!scratch) calls.push(`put ${data.width}`); },
      drawImage(_: unknown, dx: number, dy: number) { calls.push(`draw ${dx} ${dy} smooth ${this.imageSmoothingEnabled}`); },
      fillRect() { calls.push('fill'); },
    };
    contexts.push(context);
    return context;
  };
  const canvases: { width: number; height: number }[] = [];
  const fakeDocument = { createElement: () => { const index = canvases.length; let context: ReturnType<typeof newContext> | undefined; const canvas = { width: 0, height: 0, getContext: () => (context ??= newContext(false)) }; void index; canvases.push(canvas); return canvas; } };
  const saved = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = fakeDocument;
  try {
    setCanvasDetail(1);
    canvasTexture(256, 128, ctx => ctx.fillRect(0, 0, 1, 1));
    assert.deepEqual([canvases[0].width, canvases[0].height], [256, 128], 'ALTA: as drawn');
    assert.deepEqual(calls, ['fill']);
    setCanvasDetail(ULTRA.canvasDetail);
    assert.equal(getCanvasDetail(), 2);
    calls.length = 0;
    canvasTexture(256, 128, ctx => ctx.putImageData({ width: 256 } as ImageData, 0, 0));
    const ultra = canvases.at(-2)!;
    assert.deepEqual([ultra.width, ultra.height], [512, 256], 'ULTRA: twice the pixels');
    // The pixels land on a scratch canvas at the logical size, then go through the scale, nearest-neighbour.
    assert.deepEqual(calls, ['scale 2 2', 'put 256', 'draw 0 0 smooth false'], 'noise goes through the scale, nearest-neighbour');
    assert.ok(contexts.every(context => context.imageSmoothingEnabled), 'smoothing restored');
    canvasTexture(1024, 307, () => undefined);
    const sign = canvases.at(-2)!;
    assert.deepEqual([sign.width, sign.height], [CANVAS_DETAIL_MAX, 614], 'a 1024 sign doubles up to the cap');
    canvasTexture(2048, 64, () => undefined);
    assert.equal(canvases.at(-1)!.width, CANVAS_DETAIL_MAX, 'never past the cap (no scaling, so no scratch canvas)');
  } finally {
    setCanvasDetail(1);
    (globalThis as { document?: unknown }).document = saved;
  }
  // The sign draws in its logical size (it used to read the canvas' own size).
  assert.match(read('src', 'world', 'common.ts'), /const width = size, height = Math\.round\(size \* 0\.3\);/);
  // The next race rebuilds the circuit if the generated texture resolution changed.
  assert.match(read('src', 'renderer.ts'), /if \(worldCircuit === CIRCUIT && worldDetail === getCanvasDetail\(\)\) return circuitBuild;/);
  assert.match(read('src', 'main.ts'), /await Promise\.all\(\[\s+renderer\.setCircuit\(\),\s+renderer\.setCar\(selectedCar, true\),\s+\]\);/);
});

test('the procedural cars load their original models at Ultra', () => {
  assert.ok(CARS.every(car => car.procedural && car.modelPath.endsWith('.js')));
  assert.match(read('src', 'renderer.ts'), /if \(car\.procedural\) return loadHiRes\(car\)/);
});
