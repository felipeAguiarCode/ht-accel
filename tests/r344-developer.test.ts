// R344: OPTIONS › DEVELOPER, in the main menu and the pause: a performance overlay like the PC games' ones (FPS; FPS
// with the frame time and the 1% low; the full one with the frame time graph, CPU, GPU, memory, resolution and the
// quality's governor step), in a corner, over the race and the menus, cheap, saved, off by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GROUP_OPTIONS, MENU_ICONS, OPTION_GROUPS, OPTION_TEXT, PAUSE_TEXT } from '../src/ui/menuOptions.ts';
import { PERF_CORNERS, PERF_GRAPH_FRAMES, PERF_KEYS, PERF_LEVELS, PERF_REFRESH_MS, PERF_RING, compactCount, createPerfOverlay, frameStats, perfLines, type PerfReadings } from '../src/ui/perfOverlay.ts';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');
const READINGS: PerfReadings = { calls: 412, triangles: 1234567, programs: 38, geometries: 410, textures: 96, width: 1600, height: 900, ratio: 1.25, quality: 'ALTA', step: 1, steps: 5 };

test('R344: DEVELOPER is the sixth OPTIONS group, with an icon and two settings', () => {
  const group = OPTION_GROUPS[OPTION_GROUPS.length - 1];
  assert.deepEqual({ id: group.id, label: group.label, icon: group.icon }, { id: 'developer', label: 'DEVELOPER', icon: 'developer' });
  assert.equal(OPTION_GROUPS.length, 6);
  assert.deepEqual(GROUP_OPTIONS.developer, ['perfOverlay', 'perfCorner']);
  for (const key of GROUP_OPTIONS.developer) {
    const text = OPTION_TEXT[key];
    assert.ok(text.hint && MENU_ICONS[text.icon], `${key}: hint and icon`);
  }
  assert.equal(OPTION_TEXT.perfOverlay.label, 'PERFORMANCE OVERLAY');
  assert.match(PAUSE_TEXT.options.hint, /developer/);
  assert.deepEqual([...PERF_LEVELS], ['DESLIGADO', 'FPS', 'FPS + MS', 'COMPLETO']);
  assert.equal(PERF_CORNERS.length, 4);
  // Both menus build their rows from these keys (the tsc checks the records are complete).
  assert.match(read('src', 'ui', 'pauseMenu.ts'), /perfOverlay: choice\('perf-overlay', 'perfOverlay', \(\) => \[\.\.\.PERF_LEVELS\], \(\) => host\.perf\.level\.get\(\), index => host\.perf\.level\.set\(index\)\),/);
  const pause = read('src', 'ui', 'pauseMenu.ts');
  assert.match(pause, /label: 'DEBUG MODE'/);
  assert.match(pause, /\.\.\.groupItems\('developer'\),/);
  assert.match(read('src', 'ui', 'arcadeMenu.ts'), /perfOverlay: \{ key: 'perfOverlay', options: \(\) => \[\.\.\.PERF_LEVELS\], index: \(\) => host\.perf\.level\.get\(\), choose: index => host\.perf\.level\.set\(index\) \},/);
});

test('R344: the stats: FPS and frame time over the last second, the 1% low over the frames kept, the JS per frame', () => {
  const intervals = new Float32Array(PERF_RING);
  const js = new Float32Array(PERF_RING);
  // 200 frames at 60 Hz with two hitches of 50 ms, JS 4 ms (8 ms on the hitches).
  let head = 0;
  for (let index = 0; index < 200; index++) {
    const hitch = index === 120 || index === 190;
    intervals[head] = hitch ? 50 : 1000 / 60;
    js[head] = hitch ? 8 : 4;
    head = (head + 1) % PERF_RING;
  }
  const stats = frameStats(intervals, js, 200, head);
  assert.ok(stats.fps > 55 && stats.fps < 60, `fps ${stats.fps}`);
  assert.equal(stats.max, 50);
  // 1% of 200 frames = the two slowest: both 50 ms → 20 FPS.
  assert.equal(Math.round(stats.low), 20);
  assert.equal(stats.jsMax, 8);
  assert.ok(stats.js > 4 && stats.js < 4.2);
  // An empty ring.
  assert.deepEqual(frameStats(intervals, js, 0, 0), { fps: 0, ms: 0, low: 0, max: 0, js: 0, jsMax: 0 });
  assert.equal(compactCount(1234567), '1.23 M');
  assert.equal(compactCount(45678), '45.7 K');
  assert.equal(compactCount(412), '412');
});

test('R344: the levels: FPS; FPS + ms + 1% low; the full lines with CPU, GPU, memory, resolution and quality', () => {
  const stats = { fps: 59.6, ms: 16.78, low: 48.2, max: 22.4, js: 4.31, jsMax: 6.02 };
  assert.deepEqual(perfLines(0, stats, null, null), []);
  assert.deepEqual(perfLines(1, stats, null, null), ['60 FPS']);
  assert.deepEqual(perfLines(2, stats, null, null), ['60 FPS', '16.8 ms · 1% LOW 48']);
  assert.deepEqual(perfLines(3, stats, READINGS, 182.4), [
    '60 FPS',
    '16.8 ms · 1% LOW 48 · MAX 22.4 ms',
    'CPU  JS 4.3 ms · MAX 6.0',
    'GPU  412 DRAW · 1.23 M TRI · 38 PROG',
    'MEM  HEAP 182 MB · TEX 96 · GEO 410',
    'RES  1600×900 ×1.25',
    'QUAL ALTA · PASSO 1/4',
  ]);
  assert.equal(perfLines(3, stats, { ...READINGS, drawn: false }, null)[3], 'GPU  3D NÃO DESENHADO (TÍTULO)');
  assert.equal(perfLines(3, stats, READINGS, null)[4], 'MEM  HEAP — · TEX 96 · GEO 410');
});

test('R344: cheap: every frame fills the rings, the text is worked out four times a second and only when on', () => {
  let reads = 0;
  const overlay = createPerfOverlay({ readings: () => { reads++; return READINGS; } }, { doc: null });
  assert.equal(overlay.level, 0, 'off by default');
  for (let frame = 0; frame <= 120; frame++) overlay.frame(frame * 1000 / 60, 3);
  assert.equal(overlay.debug().paints, 0, 'off: nothing worked out');
  overlay.setLevel(3);
  for (let frame = 121; frame <= 240; frame++) overlay.frame(frame * 1000 / 60, 3);
  // Two seconds at 60 FPS: one paint right away, then one every 250 ms.
  const { paints, lines, stats } = overlay.debug();
  assert.ok(paints >= 8 && paints <= 9, `paints ${paints}`);
  assert.equal(reads, paints, 'the game read once per paint');
  assert.equal(lines[0], '60 FPS');
  assert.ok(stats && Math.abs(stats.ms - 1000 / 60) < 0.01);
  assert.equal(PERF_REFRESH_MS, 250);
  assert.equal(PERF_GRAPH_FRAMES, 120);
  // A long gap (a hidden tab) is not a frame.
  overlay.frame(240 * 1000 / 60 + 5000, 3);
  assert.ok(overlay.debug().stats!.max < 20);
  overlay.setLevel(9);
  assert.equal(overlay.level, 3, 'clamped');
  overlay.setCorner(-2);
  assert.equal(overlay.debug().corner, 'top-left');
});

test('R344: wired in the game: saved off by default, measured around the whole frame, over the menus and the race', () => {
  const main = read('src', 'main.ts');
  assert.deepEqual({ ...PERF_KEYS }, { level: 'rosso-dev-perf', corner: 'rosso-dev-perf-corner' });
  assert.match(main, /\{ level: Number\(getSaved\(PERF_KEYS\.level, '0'\)\), corner: Number\(getSaved\(PERF_KEYS\.corner, '0'\)\) \}/);
  assert.match(main, /setSaved\(PERF_KEYS\.level, String\(perfOverlay\.level\)\)/);
  assert.match(main, /function frame\(timestamp: number\): void \{\n  requestAnimationFrame\(frame\);\n  const start = performance\.now\(\);\n  try \{ animate\(timestamp\); \} finally \{ perfOverlay\.frame\(timestamp, performance\.now\(\) - start\); \}\n\}/);
  assert.doesNotMatch(main, /requestAnimationFrame\(animate\)/);
  assert.equal((main.match(/  perf: perfSetting,/g) ?? []).length, 2, 'the pause and the main menu');
  const css = read('src', 'styles', 'hud.css');
  assert.match(css, /\.perf-overlay \{[^}]*position: fixed;[^}]*z-index: 150;[^}]*white-space: nowrap;[^}]*pointer-events: none;/);
  for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) assert.match(css, new RegExp(`\\.perf-overlay\\[data-corner='${corner}'\\]`));
  assert.match(css, /\.perf-overlay\[data-level='3'\] \.perf-graph \{ display: block; \}/);
});
