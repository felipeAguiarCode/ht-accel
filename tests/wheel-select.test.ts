// R303 / R304 / R306: the ARCADE MODE screen is the cabinet's wheel select: the top half of a steering wheel at the
// bottom centre turns with every move (a spring), one big card over it shows the chosen game, the accelerator decides
// and the brake goes back, as on a racing arcade machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LED_ANGLES, WHEEL, createWheel, pedalHtml, stepWheel, steeringWheelHtml, wheelLeds } from '../src/ui/steeringWheel.ts';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');
const run = (state: ReturnType<typeof createWheel>, steer: number, seconds: number) => {
  const angles: number[] = [];
  for (let t = 0; t < seconds; t += 1 / 60) angles.push(stepWheel(state, steer, 1 / 60));
  return angles;
};

test('R303 (R333): a tap turns the wheel a little and it comes back to the centre without swinging past it', () => {
  // R333: no kick on a menu move any more (it shook between the options): only the held input turns the wheel.
  const wheel = createWheel();
  const out = run(wheel, 1, 0.1);
  const peak = Math.max(...out);
  assert.ok(peak > 5 && peak < WHEEL.maxAngle * 0.6, `a tap turns it a little (${peak.toFixed(1)}°)`);
  const back = run(wheel, 0, 1.2);
  assert.ok(Math.min(...back) >= 0, `never past the centre (${Math.min(...back).toFixed(2)}°)`);
  // One swell out and straight back: after its peak the angle only falls (it may carry on a frame or two after the key).
  const all = [...out, ...back];
  const top = all.indexOf(Math.max(...all));
  assert.ok(all.slice(top).every((angle, index, rest) => index === 0 || angle <= rest[index - 1] + 1e-9), 'straight back, no swing');
  assert.equal(back.at(-1), 0, 'settles exactly on the centre (the page stops writing)');
  // Left is the mirror image.
  const left = createWheel();
  assert.ok(Math.min(...run(left, -1, 0.1)) < -5);
});

test('R303 (R333): the live steering input turns it as far as it is pushed, to full lock, with no overshoot either way', () => {
  const wheel = createWheel();
  const going = run(wheel, -1, 1.5);
  assert.ok(Math.abs(wheel.angle + WHEEL.maxAngle) < 0.5, `full lock left (${wheel.angle.toFixed(1)}°)`);
  assert.ok(Math.min(...going) >= -WHEEL.maxAngle - 1e-9, 'never past full lock');
  const released = run(wheel, 0.5, 1.5);
  assert.ok(Math.abs(wheel.angle - WHEEL.maxAngle / 2) < 0.5, 'half the stick, half the lock');
  assert.ok(Math.max(...released) <= WHEEL.maxAngle / 2 + 1e-9, 'no swing past the half');
  // A frozen tab (several seconds in one step) is clamped and integrated in small steps.
  const frozen = createWheel();
  const angle = stepWheel(frozen, 1, 5);
  assert.ok(Number.isFinite(angle) && Math.abs(angle) <= WHEEL.maxAngle * 1.001);
  // Spring constants: critically damped (R303 was 0.61 of critical, about 9 % overshoot).
  const zeta = WHEEL.damping / (2 * Math.sqrt(WHEEL.stiffness));
  assert.ok(zeta >= 1 && zeta < 1.05, `damping ratio ${zeta.toFixed(3)}`);
});

test('R303: the shift-light LEDs light from the centre out toward the side it turns', () => {
  assert.equal(LED_ANGLES.length, WHEEL.leds);
  assert.deepEqual(wheelLeds(0), { side: 0, count: 0 });
  assert.deepEqual(wheelLeds(WHEEL.maxAngle), { side: 1, count: WHEEL.leds / 2 });
  assert.deepEqual(wheelLeds(-WHEEL.maxAngle / 2), { side: -1, count: 3 });
  assert.equal(wheelLeds(WHEEL.maxAngle * 2).count, WHEEL.leds / 2, 'never more than half');
});

test('R303: the wheel is drawn in three layers: the shadow, the wheel that turns, the fixed light and arrows in front', () => {
  const html = steeringWheelHtml();
  assert.match(html, /class="cab-wheel-layer cab-wheel-back"[\s\S]*class="cab-wheel-layer cab-wheel-turn"[\s\S]*class="cab-wheel-layer cab-wheel-front"/);
  // The wheel itself: rim with perforated grips at 9 and 3, stitching, the gold band at 12, three spokes, LEDs, hub badge.
  assert.equal((html.match(/class="cw-grip"/g) ?? []).length, 2);
  assert.equal((html.match(/class="cw-stitch"/g) ?? []).length, 2);
  assert.match(html, /class="cw-mark"/);
  assert.equal((html.match(/class="cw-spoke/g) ?? []).length, 3);
  assert.equal((html.match(/class="cw-led /g) ?? []).length, WHEEL.leds);
  // R306: no text on the wheel (the MMD badge is gone); the hub keeps a plain chevron emblem.
  assert.doesNotMatch(html, /<text\b/, 'no text drawn on the wheel');
  assert.doesNotMatch(html, /MMD/);
  assert.match(html, /<g class="cw-badge"><path d="M-13 -6/);
  // In front and fixed: the sheen, the glow, the sweep along the rim and the two curved arrows (buttons).
  assert.match(html, /class="cws-sheen"/);
  assert.match(html, /class="cws-sweep" r="99" pathLength="360"/);
  assert.match(html, /class="cws-arrow l" data-wheel-step="-1"/);
  assert.match(html, /class="cws-arrow r" data-wheel-step="1"/);
  // The pedals: brake (back) and accelerator (decide), with the device's key.
  assert.match(pedalHtml('brake'), /data-pedal="brake"[\s\S]*<b>BRAKE<\/b>/);
  assert.match(pedalHtml('accel'), /data-pedal="accel"[\s\S]*<b>ACCEL<\/b>/);
});

test('The transmission setup retains steering controls', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /lastTurn = Math\.sign\(direction\);/);
  assert.match(menu, /decide\('\.cab-selection-card\.selected', \(\) => goTo\(nextArcadeStep\(\)\)\);/);
  // The cockpit reflects pedal presses. Menu navigation takes discrete input from the controller.
  assert.match(menu, /classList\.toggle\('pressed', value >= 0\.57\)/);
  assert.match(menu, /stepPedal\('accel', host\.throttle\(\)\);\s*stepPedal\('brake', host\.brake\(\)\);/);
  // The live input reaches the menu from the game's own input sampling.
  const main = read('src', 'main.ts');
  assert.match(main, /steer: \(\) => input\.steer,\s*throttle: \(\) => input\.throttle,\s*brake: \(\) => input\.brake,/);
  assert.match(main, /controls\.poll\(pedalMenu && !inspecting\)/);
  // A drag on the wheel moves the selection past a third of the lock.
  assert.match(menu, /Math\.abs\(drag\.steer\) > 0\.33/);
});

test('R303/R306: the layout leaves the card and the wheel their own bands and fits the screen down to 4:3', () => {
  const css = read('src', 'styles', 'cabinet.css');
  const vars = /\.cab-wheel-body \{([^}]*)\}/.exec(css)?.[1] ?? '';
  const u = (name: string) => Number(new RegExp(`--${name}: calc\\(var\\(--u\\) \\* ([\\d.]+)\\)`).exec(vars)?.[1]);
  const wheelY = u('wheel-y'), wheelR = u('wheel-r');
  assert.ok(wheelY < 100 && wheelY + 0 > 95, 'the hub just over the bottom edge: the top half of the wheel shows');
  // The pedals clear the rim and the arrows (107 of 100 units round the hub, the head 9 more).
  const pedal = /\.cab-pedal\[data-pedal='accel'\] \{ left: calc\(50% \+ var\(--u\) \* ([\d.]+)\); \}/.exec(css);
  assert.ok(pedal && Number(pedal[1]) - 6 > wheelR * 1.16, 'the pedals stand clear of the wheel and its arrows');
  const wangan = readFileSync(resolve(project, 'src', 'styles', 'wangan.css'), 'utf8');
  assert.match(wangan, /\.cab-root:is\([^)]*\[data-screen='arcade'\][^)]*\) \.cab-bg-band \{ display: none; \}/);
  assert.match(wangan, /:is\(\.cab-root, \.cab-pause\) \.cab-bg-manga \{ display: none; \}/);
});
