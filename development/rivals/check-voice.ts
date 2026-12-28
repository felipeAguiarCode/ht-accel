/**
 * Check a rival's voice sheet (src/battle/lines/persona/<id>.ts) on its own, before it is registered in
 * src/battle/lines/persona/index.ts (R340): the same rules the tests hold every rival to (tests/rival-phone-lines,
 * rival-talk, rival-voices, rival-emoji), so a sheet can be written and fixed without the rest of the
 * game knowing about it yet.
 *
 * usage: node --import tsx development/rivals/check-voice.ts <rival-id> [<rival-id> ...]
 * Exit code 1 if any sheet breaks a rule; every problem is listed.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LINE_KINDS, LINE_MINIMUM, bubbles, variants, type Chat, type LineKind, type RivalLines } from '../../src/battle/lines.ts';
import { ALL_RIVALS } from '../../src/battle/rivals.ts';
import { EMOJI_STYLES } from '../../src/battle/emoji.ts';

const ROOT = resolve(import.meta.dirname, '..', '..');
// The forbidden names live in the phone test; read them from there so the two never drift apart (importing the test
// file would run it).
const phoneTest = readFileSync(resolve(ROOT, 'tests', 'rival-phone-lines.test.ts'), 'utf8');
const forbiddenSource = /export const FORBIDDEN = \/(.*)\/i;/.exec(phoneTest)?.[1];
if (!forbiddenSource) throw new Error('FORBIDDEN not found in tests/rival-phone-lines.test.ts');
const FORBIDDEN = new RegExp(forbiddenSource, 'i');
const SWEARING = /porra|caralho|merda|\bput[ao]s?\b|\bfod[aei]|viad|retardad|mongol|aleijad|macac|favelad|\bcu\b|buceta|piroca/i;

const cap = (kind: LineKind) => kind === 'intro' ? 110 : 125;

async function check(id: string): Promise<string[]> {
  const problems: string[] = [];
  const say = (text: string) => problems.push(text);
  const rival = ALL_RIVALS.find(r => r.id === id);
  if (!rival) return [`${id}: not in src/battle/rivals.ts`];
  const file = resolve(ROOT, 'src', 'battle', 'lines', 'persona', `${id}.ts`);
  if (!existsSync(file)) return [`${id}: no sheet at ${file}`];
  const source = readFileSync(file, 'utf8');
  if (source.includes('\r\n')) say(`${id}: the sheet must use LF line endings`);
  const module = (await import(pathToFileURL(file).href)) as { LINES?: RivalLines; QUOTE?: string };
  const lines = module.LINES;
  if (!lines) return [`${id}: no LINES export`];
  if (module.QUOTE !== rival.quote) say(`${id}: QUOTE "${module.QUOTE}" differs from rivals.ts "${rival.quote}"`);
  let versions = 0;
  let tokens = 0;
  for (const kind of LINE_KINDS) {
    const pool = lines[kind] as readonly Chat[] | undefined;
    if (!pool) { say(`${id}: no "${kind}" lines`); continue; }
    const min = LINE_MINIMUM[kind];
    if (pool.length < min) say(`${id} ${kind}: ${pool.length} lines, needs ${min}`);
    const keys = pool.map(chat => JSON.stringify(chat));
    if (new Set(keys).size !== keys.length) say(`${id} ${kind}: a message repeats`);
    for (const chat of pool) {
      if (kind !== 'intro' && typeof chat !== 'string') say(`${id} ${kind}: must be one plain string: ${JSON.stringify(chat)}`);
      if (typeof chat !== 'string') {
        if (chat.length < 1 || chat.length > 3) say(`${id} intro: 3 bubbles at most: ${JSON.stringify(chat)}`);
        for (const bubble of chat) {
          if (typeof bubble !== 'string') {
            if (bubble.length < 2) say(`${id} ${kind}: a choice needs 2+ versions: ${JSON.stringify(bubble)}`);
            versions++;
          }
        }
      }
      for (const text of variants(chat)) {
        if (!text.trim()) say(`${id} ${kind}: empty bubble`);
        if (text !== text.trim()) say(`${id} ${kind}: spaces around "${text}"`);
        if (FORBIDDEN.test(text)) say(`${id}: a forbidden name in "${text}"`);
        if (SWEARING.test(text)) say(`${id}: swearing or a slur in "${text}"`);
        if (text.length > cap(kind)) say(`${id} ${kind}: too long (${text.length} > ${cap(kind)}): "${text}"`);
        for (const [, name] of text.matchAll(/\{([^}]*)\}/g)) {
          if (kind !== 'intro' || name !== 'player') say(`${id} ${kind}: unsupported token {${name}} in "${text}"`);
          tokens++;
        }
        if (/[{}]/.test(text.replace(/\{player\}/g, ''))) say(`${id} ${kind}: stray brace in "${text}"`);
      }
    }
  }
  if (!EMOJI_STYLES[id]) say(`${id}: no EMOJI_STYLES entry`);
  console.log(`${id}: ${lines.intro.length} arrival messages, ${lines.won.length + lines.lost.length} result lines, ${versions} bubbles with versions, ${tokens} tokens`);
  return problems;
}

const ids = process.argv.slice(2);
if (!ids.length) {
  console.error('usage: node --import tsx development/rivals/check-voice.ts <rival-id> [...]');
  process.exit(2);
}
let failed = false;
for (const id of ids) {
  const problems = await check(id);
  if (problems.length) {
    failed = true;
    console.log(`\n${id}: ${problems.length} problem(s)`);
    for (const problem of problems) console.log(`  - ${problem}`);
  } else console.log(`${id}: OK`);
}
process.exit(failed ? 1 : 0);
