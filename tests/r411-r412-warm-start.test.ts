import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CARS, byPower } from '../src/game';
import { BOOT, carsFrom, createBootScreen, holdPictures } from '../src/ui/bootScreen';
import { MENU_WARM, rehearseMenus } from '../src/ui/warmMenus';
import { menuPictures, skinPictures } from '../src/ui/arcadeMenu';
import { LOADING, createCalm } from '../src/ui/loadingScreen';
import { WARM } from '../src/ui/warmOverlays';

const source = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('R411: the cars built first are the saved one and its neighbours on the strip, whatever the car', () => {
  const strip = [...CARS].sort(byPower).map(car => car.id);
  for (let chosen = 0; chosen < strip.length; chosen++) {
    const order = carsFrom(strip, chosen);
    assert.equal(order[0], strip[chosen]);
    assert.deepEqual([...order].sort(), [...strip].sort(), 'every car once');
    const first = new Set(order.slice(0, BOOT.cars));
    for (const step of [-1, 1]) assert.ok(first.has(strip[(chosen + step + strip.length) % strip.length]), 'one press away');
  }
  assert.deepEqual(carsFrom(['a', 'b'], 1), ['b', 'a']);
  assert.deepEqual(carsFrom([], 0), []);
});

test('R411: every picture held for the menus exists', () => {
  const pictures = menuPictures(id => `assets/ui/vehicles/${id}.webp`);
  for (const path of [...pictures, ...skinPictures()]) assert.ok(existsSync(new URL(`../dist/${path}`, import.meta.url)), path);
});

test('R411: a picture that fails does not hold the first screen', async () => {
  const shares: number[] = [];
  const original = (globalThis as { Image?: unknown }).Image;
  (globalThis as { Image?: unknown }).Image = class { src = ''; decode() { return this.src === 'broken' ? Promise.reject(new Error('404')) : Promise.resolve(); } };
  try { await holdPictures(['a', 'broken', 'a', 'b'], share => shares.push(share)); }
  finally { (globalThis as { Image?: unknown }).Image = original; }
  assert.deepEqual(shares, [1 / 3, 2 / 3, 1]);
});

test('R411: the first screen only moves forward and leaves once', () => {
  const parts: Record<string, { style: Record<string, string>; textContent: string }> = {};
  const classes: string[] = [];
  const attributes: Record<string, string> = {};
  const element = {
    querySelector: (selector: string) => (parts[selector] ??= { style: {}, textContent: '' }),
    setAttribute: (name: string, value: string) => { attributes[name] = value; },
    classList: { add: (name: string) => classes.push(name) }, remove() {},
  } as unknown as HTMLElement;
  const boot = createBootScreen(element);
  const shown = () => Number(attributes['aria-valuenow'] ?? 0);
  boot.progress('cars', .5, 'Carros · 3 de 5');
  const half = shown();
  assert.ok(half > 0);
  assert.equal(parts['.boot-status'].textContent, 'Carros · 3 de 5');
  boot.progress('cars', .2);
  assert.equal(shown(), half, 'never back');
  boot.progress('cars', 1); boot.progress('pictures', 1); boot.progress('physics', 1); boot.progress('menus', 1);
  assert.equal(shown(), 99, 'full only when it leaves');
  boot.leave(); boot.leave();
  assert.equal(shown(), 100);
  assert.deepEqual(classes, ['leaving']);
  assert.equal(boot.active, false);
});

test('R411: the first screen is in the page itself and cannot trap the player', () => {
  const html = source('src/index.html');
  assert.ok(html.indexOf('id="boot"') < html.indexOf('game.js'), 'up before the script is read');
  const main = source('src/main.ts');
  assert.match(main, /Promise\.race\(\[\s*Promise\.all\(\[bootPictures, bootCars, bootMenus\]\)[\s\S]{0,400}?new Promise\(resolve => setTimeout\(resolve, Math\.max\(0, BOOT\.limit \* 1000 - \(performance\.now\(\) - bootFrom\)\)\)\),\s*\]\)/);
  assert.match(main, /\}\)\.catch\(error => \{\s*leaveBoot\(\);/, 'and leaves when the physics fails, for the error to show');
  assert.ok(BOOT.whole < BOOT.limit, 'the rest of the strip stops well before the limit');
});

test('R411: the menus are walked under the first screen, out of reach, and given back at the title', async () => {
  const seen: string[] = [];
  let clock = 0;
  const frames = (gap: () => number) => async () => { clock += gap(); return clock; };
  await rehearseMenus((screen, part) => seen.push(`${screen} ${part}`), ['car', 'title'], () => false, frames(() => 1000 / 60));
  assert.deepEqual(seen, ['car enter', 'car move', 'car decide', 'title enter', 'title move'], 'nothing flashes on the title the player gets');
  // A machine that never keeps up goes on after the limit of each screen.
  clock = 0;
  await rehearseMenus(() => undefined, MENU_WARM.flat, () => false, frames(() => 200));
  assert.ok(clock <= MENU_WARM.flat.length * (MENU_WARM.limit * 1000 + 400), `${clock} ms`);
  // And one told to stop does nothing more.
  seen.length = 0;
  await rehearseMenus((screen, part) => seen.push(`${screen} ${part}`), MENU_WARM.flat, () => true, frames(() => 16));
  assert.deepEqual(seen, []);
  const html = source('src/index.html'), main = source('src/main.ts'), css = source('src/styles/boot.css');
  assert.match(html, /<body class="booting">[\s\S]*<main id="garage"[^>]* inert>/);
  assert.match(main, /menuRoot\.inert = false;\s*document\.body\.classList\.remove\('booting'\);/);
  assert.match(main, /if \(raceLoading \|\| booting\) return;/, 'no key reaches them');
  assert.match(main, /playUi: cue => \{\s*if \(booting\) return;/, 'and they are silent');
  assert.match(css, /body\.booting #garage \{ z-index: 201; opacity: \.002; pointer-events: none; \}/);
  assert.match(main, /if \(!walked\) menu\?\.open\('title'\);/, 'cut short, it still ends on a clean title');
  // Changing the car saves it: not during the walk, which gives the player's own back. The paint is never touched.
  assert.match(main, /if \(!booting\) setSaved\('rosso-procedural-car', car\.id\);/);
  assert.match(main, /if \(selectedCar !== bootCar\) void setCar\(bootCar\);\s*booting = false;/);
  const walk = source('src/ui/arcadeMenu.ts').match(/    rehearse\(next, part\) \{[\s\S]*?\n    \},/)![0];
  assert.doesNotMatch(walk, /host\.set|selectPaint|confirm\(/);
  assert.match(walk, /screen !== 'paint'\) move\('right'\)/);
});

test('R412: the loading screen leaves once the frames flow, and never waits for ever', () => {
  const run = (gaps: number[]) => { const calm = createCalm(); let now = 1000; if (calm(now)) return 0; for (let i = 0; i < gaps.length; i++) { now += gaps[i]; if (calm(now)) return now - 1000; } return null; };
  const smooth = 1000 / 60;
  assert.ok(run(Array(20).fill(smooth))! < 200, 'a machine that keeps up leaves at once');
  const stalled = run([smooth, smooth, 4000, ...Array(20).fill(smooth)])!;
  assert.ok(stalled > 4000 && stalled < 4300, 'a freeze is waited for, then the count starts again');
  const slow = run(Array(400).fill(70))!;
  assert.ok(slow >= LOADING.calmLimit * 1000 && slow < LOADING.calmLimit * 1000 + 100, 'a slow machine waits the limit, no more');
});

test('R412: the opening is rehearsed under the loading screen, before it can leave', () => {
  const main = source('src/main.ts');
  assert.match(main, /prepareRace\(false, state\.distance\)\)\.then\(\(\) => \{ loadMark\('programs'\); return rehearseStart\(\); \}\)/);
  // The tracking shot is chosen before the rehearsal, so what is rehearsed is what plays.
  const begin = main.slice(main.indexOf('function beginRollingStart()'), main.indexOf('const rollingStart ='));
  assert.doesNotMatch(begin, /rollingIntroAt|IntroIndex\+\+/);
});

test('R412: a part switched off by its material is drawn in both rehearsals, and switched off again', () => {
  const renderer = source('src/renderer.ts');
  for (const name of ['function drawOnce(', 'async function primePrograms(']) {
    const body = renderer.slice(renderer.indexOf(name), renderer.indexOf('\n  }\n', renderer.indexOf(name)));
    assert.match(body, /showMaterials\((part|object), off\);/, name);
    assert.match(body.slice(body.indexOf('finally')), /for \(const material of off\) material\.visible = false;/, name);
  }
});

test('R412: the race\'s own HUD rehearses its whole start, and the loading screen waits for one round of it', () => {
  assert.ok(0 < WARM.red && WARM.red < WARM.yellow && WARM.yellow < WARM.green && WARM.green < WARM.drift && WARM.drift < WARM.round);
  // The gantry's entry animation is over before the lamp, and a lamp's flash (0.2 s) before the next one.
  assert.ok(WARM.red > .35 && WARM.yellow - WARM.red > .2 && WARM.green - WARM.yellow > .2);
  assert.ok(WARM.fullShapes.every(size => Number.isInteger(Math.log2(size + 2))), 'shapes that fill a texture with their border');
  assert.ok(WARM.digits > .1 && WARM.digits + WARM.digit * 3 <= WARM.green + 1e-9, 'the three digits before the GO!');
  assert.ok(WARM.limit > WARM.round * 2 && WARM.limit <= 10, 'never waits for ever');
  const main = source('src/main.ts');
  assert.match(main, /const rehearsal = warm = warmOverlays\(warmStage\(/);
  assert.match(main, /await Promise\.allSettled\(\[[\s\S]*?\r?\n    \]\);\r?\n    for \(const result of prepared\)[^\n]*\n    await rehearsal\.rehearsed\(\);\s*\} finally \{ loading\.markReady\(\);/, 'after the rest, before the screen may leave');
  const warm = source('src/ui/warmOverlays.ts');
  // What a start shows: the needles' sweep, the song's tag, the lamps, the grade, the digits, a change of place, the draft.
  for (const call of ['hud.sweep()', 'hud.nowPlaying(', 'lights.update(phase', 'lights.result(', 'lights.rollingCue(', 'hud.checkpoint(', 'stage.battle(', 'draft.update(']) assert.ok(warm.includes(call), call);
  assert.match(warm, /\{ \.\.\.state, challenge: \{ \.\.\.state\.challenge \} \}/, 'on a copy of the race');
});

test('R412: the race does not write on the HUD while it is rehearsed, and gets it back as it was', () => {
  const main = source('src/main.ts');
  assert.match(main, /if \(!warm\?\.playing\) updateHud\(mode === 'paused' \? 0 : dt\);/);
  assert.match(main, /if \(!warm\?\.playing\) draftMeter\.update\(/);
  assert.match(main, /if \(session && mode !== 'result' && !warm\?\.playing\) \{/);
  const restore = /restore\(\) \{([^}]*)\}/.exec(main)?.[1] ?? '';
  for (const call of ['startLights.hide()', 'draftMeter.reset()', 'driftCallView.clear()', 'battleCallView.clear()', 'hud.reset()', 'hud.setCar(state)', 'battleHud.show(', 'hud.update(state, skillChain, 0, null)']) assert.ok(restore.includes(call), call);
  const warm = source('src/ui/warmOverlays.ts');
  const stop = warm.slice(warm.indexOf('function stop()'), warm.indexOf('// Frames actually drawn'));
  assert.match(stop, /classList\.add\('rh-still'\);\s*stage\.restore\(\);[\s\S]*void root\.offsetWidth;\s*root\.classList\.remove\('rh-still'\);\s*document\.body\.classList\.remove\('warming'\);/, 'back in place before it can be seen');
  assert.match(source('src/styles/controls.css'), /#hud\.rh-still \* \{ transition: none !important; animation: none !important; \}/);
});
