// R278: emojis in some of the rivals' messages, as on WhatsApp.
import test from 'node:test';
import assert from 'node:assert/strict';
import { emojiOnly } from '../src/battle/emoji.ts';

test('emoji-only bubbles (R278) are told apart, so they can show bigger', () => {
  for (const text of ['😤', '😂😂😂', '👍🏽', '👁️', '🌶️ ']) assert.ok(emojiOnly(text), text);
  for (const text of ['', 'Hmpf. 😤', 'ok', '3 km']) assert.ok(!emojiOnly(text), text);
});
