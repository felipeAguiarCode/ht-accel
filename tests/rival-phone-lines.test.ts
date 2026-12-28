import test from 'node:test';
import assert from 'node:assert/strict';
import { bubbles, rivalLines } from '../src/battle/lines';

test('sprint opponents share generic messages independent of the car', () => {
  const messages = rivalLines('deora-ii');
  assert.equal(messages, rivalLines('rd-02'));
  assert.deepEqual(bubbles(messages.intro[0]), ['Boa corrida.']);
  assert.ok(messages.won[0] && messages.lost[0]);
});
