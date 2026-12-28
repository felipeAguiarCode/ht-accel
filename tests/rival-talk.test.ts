import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ALL_RIVALS } from '../src/battle/rivals.ts';
import { LINE_KINDS, LINE_MINIMUM, RIVAL_LINES, variants, type Chat } from '../src/battle/lines.ts';
import { createTalk, createTalkMemory, pickLine, sayIntro, sayLine } from '../src/battle/talk.ts';

const root = resolve(import.meta.dirname, '..');
test('Rival dialogue is wired to arrival and result screens only', () => {
  const read = (...path: string[]) => readFileSync(resolve(root, ...path), 'utf8');
  const main = read('src', 'main.ts');
  assert.match(main, /sayIntro\(rivalDialogue\)/);
  assert.match(main, /rivalCard\.say\(rivalSpeaker\(\), arrivalLines\)/);
  assert.match(main, /sayLine\(rivalDialogue, win \? 'lost' : 'won'\)/);
  assert.doesNotMatch(main, /talkEvents|stepTalk|stepMood|rivalPhone/);
  assert.match(read('src', 'ui', 'rivalCard.ts'), /createIntroSms\(sound\)/);
  assert.match(read('src', 'ui', 'battleResult.ts'), /createStoryBox\('br-talk'/);
  assert.doesNotMatch(read('src', 'ui', 'battleHud.ts'), /createTauntCutIn|createRivalPhone|bh-rbox/);
});
