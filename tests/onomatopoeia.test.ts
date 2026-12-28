import test from 'node:test';
import assert from 'node:assert/strict';
import { SFX_WORDS, layoutSfxWord } from '../src/ui/onomatopoeia';

/** Repeatable "random" numbers for the layout. */
function sequence(seed = 7): () => number {
  let state = seed;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}

test('sound effect words are recognizable Latin engine and tyre sounds', () => {
  const words = Object.values(SFX_WORDS).flat();
  assert.ok(words.includes('VRUMM'));
  assert.ok(words.includes('SKRRR'));
  for (const word of words) assert.match(word, /^[A-Z]{3,7}$/);
});

test('the tyre sound keeps reading order on both sides of the car', () => {
  for (const side of [1, -1]) {
    const letters = layoutSfxWord('VRUMM', side, sequence());
    assert.equal(letters.map(letter => letter.char).join(''), 'VRUMM');
    assert.ok(letters.every((letter, index) => !index || letter.x > letters[index - 1].x));
    const [foot, ...etc] = side > 0 ? letters : letters.slice().reverse();
    const tip = etc.at(-1)!;
    assert.ok(Math.abs(tip.x) > Math.abs(foot.x));
    assert.ok(tip.y > foot.y && tip.size > foot.size);
  }
});
