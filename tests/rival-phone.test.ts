import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { INTRO_SMS, introSeconds, introTimeline } from '../src/battle/talk.ts';

const read = (...parts: string[]) => readFileSync(resolve(import.meta.dirname, '..', ...parts), 'utf8');

test('the intro in several bubbles (R243): the first as the ring ends, the next typed below it, the earlier gliding up', () => {
  const one = introTimeline(['Só uma.']);
  assert.equal(one.bubbles[0].lands, INTRO_SMS.ring);
  const three = introTimeline(['Primeira mensagem.', 'Segunda, um pouco maior que a outra.', 'Terceira!']);
  assert.equal(three.bubbles[0].lands, INTRO_SMS.ring);
  for (let i = 1; i < 3; i++) {
    assert.ok(three.bubbles[i].typing >= three.bubbles[i - 1].lands + 0.35);
    assert.ok(three.bubbles[i].lands - three.bubbles[i].typing >= 0.8);
  }
  assert.ok(introSeconds(['Primeira mensagem.', 'Segunda, um pouco maior que a outra.', 'Terceira!']) > introSeconds('Terceira!') + 2, 'the scene waits for all of them');
  const ui = read('src', 'ui', 'rivalTalk.ts');
  assert.match(ui, /typing\.className = 'sms-card sms-typing'/);
  assert.match(ui, /old\.classList\.add\('sms-old'\)/);
  const css = read('src', 'styles', 'battle.css');
  assert.match(css, /\.sms-stack \{[^}]*flex-direction: column/);
  assert.match(css, /\.sms-card\.sms-old \{[^}]*scale: \.94/);
  assert.match(css, /\.sms \{[^}]*bottom: calc\(100% \+ 22px\)/, 'anchored above the card: a new one below pushes the others up');
});
