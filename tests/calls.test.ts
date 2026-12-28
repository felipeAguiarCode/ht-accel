import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BATTLE_CALL, BATTLE_CALLS, createBattleCaller, type BattleCall, type BattleCallKind } from '../src/battle/calls.ts';
import { DRIFT_CALL_WORDS } from '../src/ui/driftCall.ts';

const STEP = 1 / 60;
function drain(caller: ReturnType<typeof createBattleCaller>, seconds: number, watch?: (t: number) => number): BattleCall[] {
  const out: BattleCall[] = [];
  for (let t = 0; t < seconds; t += STEP) {
    if (watch) caller.watch({ gap: watch(t), active: true }, STEP);
    const call = caller.step(STEP);
    if (call) out.push(call);
  }
  return out;
}

test('duel calls (R216): every duel moment has words in the drift-call style (latin shout + Japanese line)', () => {
  const kinds: BattleCallKind[] = ['lead-player', 'lead-rival', 'final-stretch', 'rival-launch-perfect', 'rival-launch-bad', 'rival-crash', 'contact', 'side-by-side', 'rival-closing', 'pulling-away', 'falling-behind', 'win', 'lose'];
  assert.deepEqual(Object.keys(BATTLE_CALLS).sort(), [...kinds].sort());
  const shout = /^[A-Z0-9 '!.?]+$/;
  for (const kind of kinds) {
    const spec = BATTLE_CALLS[kind];
    assert.ok(spec.words.length >= 1);
    for (const word of spec.words) {
      assert.match(word.text, shout, `${kind}: ${word.text}`);
    }
  }
  // The same family as NO LIFT! / FULL SLIDE!.
  assert.ok(DRIFT_CALL_WORDS.normal.some(w => w.text === 'NO LIFT!') && DRIFT_CALL_WORDS.strong.some(w => w.text === 'FULL SLIDE!'));
  // Good news gold from the player's side, bad news red, the rival's from the right.
  assert.equal(BATTLE_CALLS['lead-player'].tone, 'gold');
  assert.equal(BATTLE_CALLS['lead-player'].side, -1);
  assert.equal(BATTLE_CALLS['lead-rival'].tone, 'red');
  assert.equal(BATTLE_CALLS['lead-rival'].side, 1);
  assert.equal(BATTLE_CALLS['final-stretch'].tone, 'blue');
});

test('duel calls: one at a time, by priority, spaced out, stale ones dropped, cooldowns per kind', () => {
  const caller = createBattleCaller(5);
  caller.push('contact');
  caller.push('lead-rival');
  caller.push('final-stretch');
  const first = caller.step(STEP)!;
  assert.equal(first.kind, 'final-stretch', 'the most urgent first');
  assert.equal(caller.step(STEP), null, 'a gap before the next');
  const rest = drain(caller, 4);
  assert.deepEqual(rest.map(call => call.kind), ['lead-rival'], 'the contact went stale while waiting');
  // The same kind inside its cooldown is ignored; after it, it is called again.
  caller.push('lead-player');
  assert.equal(drain(caller, 0.1)[0]?.kind, 'lead-player');
  caller.push('lead-player');
  assert.deepEqual(drain(caller, 2), []);
  for (let t = 0; t < BATTLE_CALLS['lead-player'].cooldown; t += STEP) caller.step(STEP);
  caller.push('lead-player');
  assert.equal(drain(caller, 0.1)[0]?.kind, 'lead-player');
  // The outcome jumps the queue at once.
  caller.push('final-stretch');
  caller.step(STEP);
  caller.push('rival-crash');
  caller.push('win');
  const won = caller.step(STEP)!;
  assert.equal(won.kind, 'win');
  assert.ok(won.strong);
  assert.deepEqual(caller.queued, []);
});

test('duel calls: the moments the duel watches: side by side, the rival closing in, breakaways', () => {
  const side = createBattleCaller(9);
  assert.deepEqual(drain(side, 3, () => 1).map(c => c.kind), ['side-by-side'], 'once per spell side by side');
  const closing = createBattleCaller(9);
  // The player 60 m ahead, the rival closing at 10 m/s.
  assert.ok(drain(closing, 4, t => -60 + t * 10).some(c => c.kind === 'rival-closing'));
  const away = createBattleCaller(9);
  assert.deepEqual(drain(away, 6, t => -100 - t * 20).map(c => c.kind), ['pulling-away']);
  const behind = createBattleCaller(9);
  assert.deepEqual(drain(behind, 6, t => 100 + t * 20).map(c => c.kind), ['falling-behind']);
  // Nothing while the duel is not running.
  const idle = createBattleCaller(9);
  for (let t = 0; t < 3; t += STEP) idle.watch({ gap: 1, active: false }, STEP);
  assert.equal(idle.step(STEP), null);
  assert.ok(BATTLE_CALL.gap >= 1 && BATTLE_CALL.stale > BATTLE_CALL.gap);
});

test('duel calls: seeded word choice, not the same line twice in a row when there are others', () => {
  const words = (seed: number) => {
    const caller = createBattleCaller(seed);
    const out: string[] = [];
    for (let i = 0; i < 6; i++) {
      caller.push('lead-player');
      out.push(drain(caller, 0.1)[0].text);
      for (let t = 0; t < 4; t += STEP) caller.step(STEP);
    }
    return out;
  };
  assert.deepEqual(words(3), words(3));
  const seq = words(4);
  for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i - 1]);
});

test('duel calls: the old centred line is gone; the calls use the drift-call view', () => {
  const root = resolve(import.meta.dirname, '..', 'src');
  const hud = readFileSync(resolve(root, 'ui', 'battleHud.ts'), 'utf8');
  const main = readFileSync(resolve(root, 'main.ts'), 'utf8');
  assert.ok(!hud.includes('bh-callout') && !main.includes('battleHud.callout'));
  assert.match(main, /createDriftCallView\(getElement\('hud'\), 'duel'\)/);
});

test('duel calls: held back while the start\'s GO! has the screen (R227), then they come', () => {
  const caller = createBattleCaller(3);
  caller.hold(1.3);
  caller.push('rival-launch-perfect');
  assert.deepEqual(drain(caller, 1.2), [], 'nothing over the GO!');
  assert.equal(drain(caller, 0.3)[0]?.kind, 'rival-launch-perfect', 'right after it, not stale');
});
