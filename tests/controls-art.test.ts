import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { DEFAULT_BINDINGS, DEFAULT_PAD_BINDINGS, PAD, isSonyPadId, type Bindings } from '../src/input.ts';
import { KEY_GROUPS, PAD_POINTS, keyLegend, keyTones, keyboardArt, padArt, padCallouts, padDiagram } from '../src/ui/controlArt.ts';
import { padHints, padModel } from '../src/ui/padToast.ts';
import { LOADING, LOADING_STEPS } from '../src/ui/loadingScreen.ts';

test('R185: pad family by id: DualShock/DualSense are PlayStation, every Xbox pad (also over Bluetooth) is not', () => {
  assert.equal(isSonyPadId('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'), true);
  assert.equal(isSonyPadId('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'), true);
  assert.equal(isSonyPadId('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)'), false);
  assert.equal(isSonyPadId('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), false);
  assert.match(padModel('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), /^XBOX \/ XINPUT · XBOX 360 CONTROLLER$/);
  assert.match(padModel('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'), /^PLAYSTATION/);
});

test('R185: the toast hints follow the gear buttons the player set', () => {
  assert.match(padHints('xbox', DEFAULT_PAD_BINDINGS), /RT ACELERA · LT FREIA · RB SOBE · LB REDUZ/);
  const swapped = { shiftUp: [PAD.X], shiftDown: [PAD.B] };
  assert.match(padHints('xbox', swapped), /X SOBE · B REDUZ/);
  assert.match(padHints('playstation', DEFAULT_PAD_BINDINGS), /R2 ACELERA · L2 FREIA/);
});

test('R185/R187: the controller is line art only (no fills, no logo, no image) and lights the parts called out', () => {
  const art = padArt('xbox', new Set(['RT', 'A']));
  assert.match(art, /^<svg class="pad-art"/);
  assert.doesNotMatch(art, /<image|<img|href=|xbox/i);
  assert.equal((art.match(/class="hot"/g) ?? []).length, 2);
  const callouts = padCallouts('xbox', DEFAULT_PAD_BINDINGS);
  assert.deepEqual(callouts.map(callout => callout.label), ['THROTTLE', 'BRAKE · TAP TO DRIFT', 'STEER', 'SHIFT UP', 'SHIFT DOWN', 'CAMERA', 'PAUSE', 'LOOK BACK']);
  assert.equal(callouts.find(callout => callout.label === 'SHIFT UP')?.part, 'RB');
  assert.equal(callouts.find(callout => callout.label === 'SHIFT DOWN')?.part, 'LB');
  assert.equal(callouts.find(callout => callout.label === 'LOOK BACK')?.part, 'X');
  // Y made a gear button: the camera moves to VIEW.
  const yGear = padCallouts('xbox', { shiftUp: [PAD.Y], shiftDown: [PAD.B] });
  assert.equal(yGear.find(callout => callout.label === 'CAMERA')?.part, 'VIEW');
  const diagram = padDiagram('playstation', callouts);
  assert.equal((diagram.match(/class="lead"/g) ?? []).length, callouts.length);
  assert.equal((diagram.match(/class="call"/g) ?? []).length, callouts.length);
  assert.match(diagram, /✕/);
  // Every part is inside the 320 × 220 drawing.
  for (const point of Object.values(PAD_POINTS)) assert.ok(point.x > 0 && point.x < 320 && point.y > 0 && point.y < 220);
});

test('R187: the keyboard miniature lights the bound keys in their group colour and the legend names them', () => {
  const art = keyboardArt(DEFAULT_BINDINGS);
  const tones = keyTones(DEFAULT_BINDINGS);
  assert.ok((art.match(/class="key hot"/g) ?? []).length >= 8);
  assert.doesNotMatch(art, /<image|<img|href=/);
  assert.equal(tones.get('KeyW'), 'throttle');
  assert.equal(tones.get('KeyS'), 'brake');
  assert.equal(tones.get('KeyA'), 'steer');
  const legend = keyLegend(DEFAULT_BINDINGS);
  assert.ok(legend.length >= 6);
  assert.match(legend.find(row => row.label === 'THROTTLE')!.keys, /W/);
  // Rebinding moves the light.
  const rebound: Bindings = { ...DEFAULT_BINDINGS, throttle: ['KeyI'] };
  assert.equal(keyTones(rebound).get('KeyI'), 'throttle');
  assert.equal(keyTones(rebound).has('KeyW'), false);
  assert.equal(KEY_GROUPS.length, new Set(KEY_GROUPS.map(group => group.tone)).size);
});

test('R187/R196: the loading screen stays a few seconds, cannot be skipped and waits for every preload step', () => {
  assert.ok(LOADING.minimum >= 4 && LOADING.minimum <= 8, `minimum ${LOADING.minimum}`);
  assert.equal('skipAfter' in LOADING, false);
  assert.deepEqual([...LOADING_STEPS], ['circuit', 'car', 'shaders', 'sound']);
});

test('R187: the callout leader lines do not cross (labels ordered by height and by distance to the column)', () => {
  const diagram = padDiagram('xbox', padCallouts('xbox', DEFAULT_PAD_BINDINGS));
  const leads = [...diagram.matchAll(/class="lead" d="M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)H/g)].map(m => m.slice(1, 5).map(Number));
  assert.ok(leads.length >= 8);
  const crosses = ([ax, ay, bx, by]: number[], [cx, cy, dx, dy]: number[]) => {
    const side = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
    return side(ax, ay, bx, by, cx, cy) * side(ax, ay, bx, by, dx, dy) < 0 && side(cx, cy, dx, dy, ax, ay) * side(cx, cy, dx, dy, bx, by) < 0;
  };
  for (let i = 0; i < leads.length; i++) for (let j = i + 1; j < leads.length; j++) assert.equal(crosses(leads[i], leads[j]), false, `leaders ${i} and ${j} cross`);
});

test('R299, R412: the warm-up overlays are drawn over the loading screen but never seen, and leave before it does', () => {
  const css = readFileSync(new URL('../src/styles/controls.css', import.meta.url), 'utf8');
  // The body of the rule that starts a line with exactly this selector.
  const rule = (selector: string) => {
    const start = css.indexOf(`\n${selector} {`);
    return start < 0 ? '' : css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  };
  const root = rule('.ld-root');
  const ghost = rule('.warm-ghost');
  const z = (body: string) => Number(/z-index: (\d+);/.exec(body)?.[1]);
  // Under an opaque layer the browser draws nothing, and the effects would be built during the countdown (R412).
  assert.ok(z(ghost) > z(root), `warm-ghost (${z(ghost)}) over the loading screen (${z(root)})`);
  const opacity = Number(/opacity: ([\d.]+);/.exec(ghost)?.[1]);
  assert.ok(opacity > 0, 'drawn for real');
  assert.ok(255 * opacity < 1, `white at ${opacity} is less than one step of an 8-bit colour`);
  // The loading screen paints an opaque base: the radial gradient's stops are solid colours, and only .leaving fades it.
  const radial = /radial-gradient\(([^;]*)\);/.exec(root)?.[1] ?? '';
  assert.ok(radial.length > 0);
  assert.doesNotMatch(radial, /rgba|transparent|hsla/);
  assert.match(root, /opacity: 1;/);
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.match(main, /\}, \(\) => \{\s*\/\/ R299[^\n]*\n\s*warm\?\.stop\(\);/, 'stopped when the loading screen starts to leave');
  assert.match(main, /raceLoading = false;\s*warm\?\.stop\(\);\s*loading\.hide\(\);/, 'and when the race is abandoned');
});
