import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CALL_PERSPECTIVE, letterScales, placeDuelCall } from '../src/ui/driftCall.ts';

const root = resolve(import.meta.dirname, '..', 'src');
const read = (...parts: string[]) => readFileSync(resolve(root, ...parts), 'utf8');

test('R256: letters shrink toward the centre of the screen, the vanishing point', () => {
  const left = letterScales('RIVAL CLOSING!', -1);
  const right = letterScales('RIVAL CLOSING!', 1);
  assert.equal(left[0], 1, 'on the left the first letter is the biggest');
  assert.equal(left.at(-1)!.toFixed(3), CALL_PERSPECTIVE.smallest.toFixed(3));
  assert.equal(right.at(-1), 1, 'on the right the last letter is the biggest');
  assert.equal(right[0].toFixed(3), CALL_PERSPECTIVE.smallest.toFixed(3));
  for (let i = 1; i < left.length; i++) {
    assert.ok(left[i] < left[i - 1], 'decreasing toward the centre (left)');
    assert.ok(right[i] > right[i - 1], 'decreasing toward the centre (right)');
  }
  assert.deepEqual(letterScales('YOU WIN!', 0), [1, 1, 1, 1, 1, 1, 1, 1], 'the outcome in the middle keeps them even');
  assert.equal(letterScales('NO LIFT!', 1).length, 8, 'one size per character, spaces included');
});

test('a duel call uses the available side and outcomes stay in the middle', () => {
  assert.equal(placeDuelCall(-1, null), -1);
  assert.equal(placeDuelCall(1, null), 1);
  assert.equal(placeDuelCall(0, 1), 0);
  assert.equal(placeDuelCall(1, 1), -1);
  assert.equal(placeDuelCall(-1, -1), 1);
});

test('R256: the duel calls use the drift calls\' places and slant, one box per letter', () => {
  const css = read('styles', 'hud.css');
  // The slant toward the centre: perspective on the box, turned about the outer edge.
  assert.match(css, /\.rh-call \{ perspective: \d+px; \}/);
  assert.match(css, /rotateY\(calc\(var\(--dir\) \* -\d+deg\)\)/);
  assert.match(css, /transform-origin: calc\(50% \+ var\(--dir\) \* 50%\) 50%/);
  // Same places as the drift words (52%, 26% / 74%): no duel override of those, with the outcome in the middle.
  assert.ok(!/\.rh-call\.duel \{[^}]*top:/.test(css), 'no separate duel height');
  assert.ok(!/\.rh-call\.duel\[data-side='right'\] \{[^}]*left:/.test(css), 'no separate duel side');
  assert.match(css, /\.rh-call\.duel\[data-side='center'\] \{ --dir: 0;/);
  // Letters in their own boxes with their own sizes; the word stays whole for screen readers; spaces kept.
  const view = read('ui', 'driftCall.ts');
  assert.match(view, /span\.style\.fontSize = `\$\{\(scales\[index\] \* 100\)\.toFixed\(1\)\}%`/);
  assert.match(view, /text\.setAttribute\('aria-label', call\.text\)/);
  assert.match(view, /letter === ' ' \? '\u00a0' : letter/);
  // main places each duel call with the drift word in mind; the shared ones alternate sides.
  const main = read('main.ts');
  assert.match(main, /placeDuelCall\(call\.side \|\| \(call\.strong \? 0 : \(sharedCallSide = -sharedCallSide\)\), driftCallView\.current\(\)\)/);
  assert.match(main, /battleCallView\.show\(call, side\)/);
});
