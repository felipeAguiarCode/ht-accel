// R317: the menus' SELECT TIME clock with the highway cabinets' effects and count animation; R318: the wheel and pedals
// on the MODE SELECT too; R320: the car select's strip from edge to edge, in a loop, on a
// bar, with arrows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { STRIP_GAP, STRIP_SLOT, stripLayout } from '../src/ui/stripLayout';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');

test('R317: the clock has a red arc, a running light and an afterimage, and counts with a punch each second', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  const css = read('src', 'styles', 'wangan.css');
  assert.match(menu, /<i class="cab-timer-arc" aria-hidden="true"><\/i><i class="cab-timer-spark" aria-hidden="true"><\/i>/);
  assert.match(menu, /<b class="cab-timer-ghost" data-r="timeGhost" aria-hidden="true"><\/b><b data-r="time">/);
  // Each new second: the old number goes to the afterimage and the count animation restarts.
  assert.match(menu, /if \(ghost\) ghost\.textContent = time\.textContent;\n\s*time\.textContent = shown;\n\s*clock\.classList\.remove\('tick'\); void clock\.offsetWidth; clock\.classList\.add\('tick'\);/);
  for (const [name, limit] of [['hurry', 10], ['low', 5], ['last', 3]] as const) assert.ok(menu.includes(`clock.classList.toggle('${name}', timer <= ${limit});`), name);
  assert.match(menu, /clock\.style\.setProperty\('--left', left\)/, 'the arc follows the time left');
  assert.match(css, /conic-gradient\(#ff2d47 0 calc\(var\(--left, 1\) \* 360deg\)/);
  for (const name of ['wm-timer-in', 'wm-timer-spark', 'wm-count-in', 'wm-count-in-hurry', 'wm-count-out', 'wm-timer-flash', 'wm-timer-shake', 'wm-timer-out']) {
    assert.match(css, new RegExp(`@keyframes ${name} \\{`), name);
  }
  assert.match(css, /\.cab-root \.cab-timer\.hurry\.tick b\[data-r='time'\] \{ animation: wm-count-in-hurry/);
  assert.match(css, /\.cab-root \.cab-timer\.last\.tick \{ animation: wm-timer-shake/);
});

test('R317: the clock beeps in its last ten seconds, higher in the last three, and flashes at zero', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  const audio = read('src', 'audio', 'arcade.ts');
  assert.match(menu, /if \(Math\.ceil\(timer\) !== before && timer > 0 && timer <= 10\) host\.playUi\(timer <= 3 \? 'count-last' : 'count'\);/);
  assert.match(menu, /q\('\[data-r="timer"\]'\)\?\.classList\.add\('out'\)/);
  assert.match(audio, /export type UiCue = [^;]*'count' \| 'count-last'[^;]*;/);
  assert.match(audio, /case 'count':\n[^\n]*\n\s*blip\(84,/);
  assert.match(audio, /case 'count-last':\n[^\n]*\n\s*blip\(91, now, 0\.05, 0\.075\); blip\(91, now \+ 0\.075,/);
});

test('The main menu and Arcade share the selection list and the selected entry controls the preview', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  const theme = read('src', 'styles', 'hotwheels.css');
  assert.match(menu, /mode: buildSelection, arcade: buildSelection/);
  assert.match(menu, /photo\.src = image/);
  assert.match(theme, /\.cab-feature-body > \.cab-selection-deck \{[\s\S]*?flex-direction: column/);
});

test('R320: the strip\'s pitch puts a card cut in half at each edge on every screen shape', () => {
  for (const [width, height] of [[1280, 720], [1920, 1080], [1024, 768], [1920, 1200], [2560, 1080], [1366, 768], [800, 600]]) {
    const { step, shown } = stripLayout(width, height);
    const u = Math.min(height, width * 1.7778) / 100;
    const half = width / u / 2;
    const slots = half / step;
    assert.ok(Math.abs(slots - Math.round(slots)) < 1e-9, `${width}×${height}: whole slots each side (${slots})`);
    assert.ok(step > STRIP_SLOT * 0.85 && step < STRIP_SLOT * 1.15, `${width}×${height}: pitch near 14.8u (${step.toFixed(2)})`);
    assert.ok(shown >= Math.round(slots) + 1, `${width}×${height}: the edge cards are drawn`);
    // The chosen card (×1.14) and its neighbour (×0.92) do not touch.
    const card = step - STRIP_GAP;
    assert.ok(card * 1.14 / 2 + card * 0.92 / 2 < step, `${width}×${height}: cards apart`);
  }
  assert.ok(Math.abs(stripLayout(1280, 720).step - 14.815) < 0.01, '16:9 keeps the 14.8u pitch');
  assert.ok(Math.abs(stripLayout(1024, 768).step - 13.333) < 0.01, '4:3 has five cards each side');
});

test('R320: the strip loops from edge to edge on a full-width bar, with arrows at both ends', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  const css = read('src', 'styles', 'wangan.css');
  assert.match(menu, /let offset = \(\(i - index\) % count \+ count\) % count;\n\s*if \(offset > count \/ 2\) offset -= count;/, 'offsets wrap round');
  assert.match(menu, /if \(previous === null \|\| Math\.abs\(offset - previous\) > layout\.shown\) \{\n\s*card\.classList\.add\('jump'\);/, 'a card going round jumps');
  assert.match(menu, /q\('\.cab-strip'\)\?\.style\.setProperty\('--strip-step', layout\.step\.toFixed\(3\)\);/);
  assert.match(menu, /window\.addEventListener\('resize', \(\) => \{ if \(screen === 'car' && built === 'car'\) renderGarage\(\); \}\);/);
  assert.match(menu, /<button class="cab-arrow prev" data-strip="-1"[^>]*><\/button>\n\s*<div class="cab-strip-view">/);
  assert.match(menu, /<button class="cab-arrow next" data-strip="1"/);
  assert.match(css, /\.cab-root\[data-screen='car'\] \.cab-strip::before \{ content: ''; position: absolute; inset: [\d.]+% 0 0;/, 'the bar spans the screen');
  assert.match(css, /\.cab-root \.cab-strip-view \{ left: 0; right: 0; \}/, 'no margins');
  assert.match(css, /\.cab-root \.cab-strip-card \{[^}]*transform: translateX\(calc\(var\(--slot, 0\) \* var\(--u\) \* var\(--strip-step, 14\.8\)\)\) scale\(\.92\);/);
  assert.match(css, /\.cab-root \.cab-strip-card\.jump \{ transition: none; \}/);
  assert.match(css, /\.cab-root \.cab-strip-card\.far \{ visibility: hidden; transition: none; \}/);
});
