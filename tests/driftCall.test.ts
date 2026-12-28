import assert from 'node:assert/strict';
import test from 'node:test';
import { CALL_FIT, DRIFT_CALL, DRIFT_CALL_WORDS, LETS_GO, callFontScale, createDriftCaller, type DriftCall } from '../src/ui/driftCall.ts';

/** Small seeded generator, so each run is the same. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Shown { at: number; driftTime: number; call: DriftCall }

/** Runs a race of drifts (seconds each) with straights between them at 60 fps; every call shown and when. */
function race(drifts: number[], seed: number, straight = 4): Shown[] {
  const caller = createDriftCaller(seeded(seed));
  const shown: Shown[] = [];
  const dt = 1 / 60;
  let clock = 0;
  for (const length of drifts) {
    for (let t = 0; t < length; t += dt) {
      clock += dt;
      const call = caller.step(dt, true, t);
      if (call) shown.push({ at: clock, driftTime: t, call });
    }
    for (let t = 0; t < straight; t += dt) { clock += dt; assert.equal(caller.step(dt, false, 0), null); }
  }
  return shown;
}

test('R202: short drifts never get a call, only long ones do', () => {
  for (let seed = 1; seed <= 200; seed++) {
    assert.deepEqual(race([3.0, 2.5, 1.2, 3.1], seed), [], `seed ${seed}`);
    for (const shown of race([12], seed)) assert.ok(shown.driftTime >= DRIFT_CALL.minDrift + DRIFT_CALL.firstWait[0] - 1e-9);
  }
});

test('R202: calls are random and occasional: not every long drift, at most two per drift, a long quiet time between', () => {
  let withCall = 0;
  const words = new Set<string>();
  for (let seed = 1; seed <= 300; seed++) {
    const shown = race([9], seed);
    if (shown.length) withCall++;
    assert.ok(shown.length <= DRIFT_CALL.maxPerDrift, `seed ${seed}: ${shown.length} calls`);
    shown.forEach(item => words.add(item.call.text));
  }
  // Some long drifts get a word, others none.
  assert.ok(withCall > 300 * 0.3 && withCall < 300 * 0.97, `${withCall} of 300 long drifts had a call`);
  assert.ok(words.size >= 6, 'the words vary');
  // A whole race of long drifts: the calls keep the quiet time between them and stay rare (R353: the king's line of a
  // drift that reaches ×5 skips the quiet time, but never lands on a word still on screen).
  for (let seed = 1; seed <= 50; seed++) {
    const shown = race(Array.from({ length: 12 }, (_, i) => 5 + (i % 4) * 2.5), seed);
    for (let i = 1; i < shown.length; i++) {
      const gap = shown[i].at - shown[i - 1].at;
      if (shown[i].call.king) assert.ok(gap >= (shown[i - 1].call.king ? DRIFT_CALL.kingLife : DRIFT_CALL.life) + DRIFT_CALL.kingGap - 1e-6, `seed ${seed}: a king's line over a word`);
      else assert.ok(gap >= DRIFT_CALL.cooldown - 1e-6, `seed ${seed}: calls too close`);
    }
    for (let i = 1; i < shown.length; i++) assert.notEqual(shown[i].call.text, shown[i - 1].call.text, 'the same word twice in a row');
    assert.ok(shown.filter(item => !item.call.king).length <= 12, `seed ${seed}: ${shown.length} calls in 12 drifts`);
  }
});

test('R202: the louder lines only come in a very long drift; every word has its Japanese line', () => {
  for (let seed = 1; seed <= 200; seed++) {
    for (const shown of race([14], seed)) {
      if (shown.call.king) { assert.ok(shown.driftTime >= DRIFT_CALL.kingAt); continue; }
      assert.equal(shown.call.strong, shown.driftTime >= DRIFT_CALL.strongAt);
      const pool = shown.call.strong ? DRIFT_CALL_WORDS.strong : DRIFT_CALL_WORDS.normal;
      assert.ok(pool.some(word => word.text === shown.call.text));
    }
  }
  for (const word of [...DRIFT_CALL_WORDS.normal, ...DRIFT_CALL_WORDS.strong, ...DRIFT_CALL_WORDS.king]) {
    assert.ok(word.text.length > 0 && word.text === word.text.toUpperCase());
  }
});

test('R202: a new race forgets the quiet time', () => {
  const caller = createDriftCaller(() => 0);
  let first: DriftCall | null = null;
  for (let t = 0; t < 6 && !first; t += 1 / 60) first = caller.step(1 / 60, true, t);
  assert.ok(first);
  caller.reset();
  let again: DriftCall | null = null;
  for (let t = 0; t < 6 && !again; t += 1 / 60) again = caller.step(1 / 60, true, t);
  assert.ok(again, 'a call right away in the next race');
});

test('R353: a much bigger repertoire, every line original-looking, uppercase, with its Japanese line, none repeated', () => {
  assert.ok(DRIFT_CALL_WORDS.normal.length >= 16, `${DRIFT_CALL_WORDS.normal.length} normal lines`);
  assert.ok(DRIFT_CALL_WORDS.strong.length >= 14, `${DRIFT_CALL_WORDS.strong.length} strong lines`);
  assert.ok(DRIFT_CALL_WORDS.king.length >= 10, `${DRIFT_CALL_WORDS.king.length} king's lines`);
  const all = [...DRIFT_CALL_WORDS.normal, ...DRIFT_CALL_WORDS.strong, ...DRIFT_CALL_WORDS.king];
  assert.equal(new Set(all.map(word => word.text)).size, all.length, 'a line in two pools');
  for (const word of all) assert.ok(word.text.length <= 24, `${word.text}: too long for a call`);
  // R354: LET'S GO! took YOU ARE THE DRIFT KING!'s place; the drift king lives in the skill chain box now.
  assert.equal(LETS_GO.text, "LET'S GO!");
  assert.equal(DRIFT_CALL_WORDS.king[0], LETS_GO);
  assert.ok(!all.some(word => /DRIFT KING/.test(word.text)), 'YOU ARE THE DRIFT KING! is not a side call any more');
  assert.ok(DRIFT_CALL.kingAt >= DRIFT_CALL.strongAt && DRIFT_CALL.kingLife > DRIFT_CALL.life);
});

test('R353: the drift that reaches ×5 always gets one king\'s line; the first of a race is LET\'S GO! (R354)', () => {
  const kings = new Set<string>();
  for (let seed = 1; seed <= 200; seed++) {
    // Short of ×5: never a king's line.
    assert.ok(!race([9.9, 9.5], seed).some(item => item.call.king), `seed ${seed}: a king's line before ×5`);
    const shown = race([12, 6, 11, 13], seed);
    const crowned = shown.filter(item => item.call.king);
    // One per drift that reached 10 s (three here), each at or past 10 s, in the king's chrome.
    assert.equal(crowned.length, 3, `seed ${seed}: ${crowned.length} king's lines`);
    for (const item of crowned) {
      assert.ok(item.driftTime >= DRIFT_CALL.kingAt);
      assert.equal(item.call.tone, 'king');
      assert.ok(DRIFT_CALL_WORDS.king.some(word => word.text === item.call.text));
    }
    assert.equal(crowned[0].call.text, LETS_GO.text, `seed ${seed}: the first king's line`);
    crowned.slice(1).forEach(item => kings.add(item.call.text));
  }
  assert.ok(kings.size >= 6, `the later king's lines vary (${kings.size})`);
});

test('R353: a new race starts the king\'s lines with LET\'S GO! again (R354)', () => {
  const caller = createDriftCaller(seeded(7));
  const firstKing = () => {
    for (let t = 0; t < 14; t += 1 / 60) { const call = caller.step(1 / 60, true, t); if (call?.king) return call.text; }
    return null;
  };
  assert.equal(firstKing(), LETS_GO.text);
  caller.step(1 / 60, false, 0);
  assert.notEqual(firstKing(), null);
  caller.reset();
  assert.equal(firstKing(), LETS_GO.text);
});

test('R353: a long line shrinks to fit its side (half the screen) or the middle; a short one keeps its size', () => {
  assert.equal(callFontScale(300, 1024, 1), 1);
  assert.ok(Math.abs(callFontScale(700, 1024, -1) - (1024 * CALL_FIT.side) / 700) < 1e-9);
  assert.ok(callFontScale(700, 1024, -1) * 700 <= 1024 * 0.5);
  assert.equal(callFontScale(900, 1024, 0), 1);
  assert.ok(callFontScale(1200, 1920, 0) === 1 && callFontScale(1200, 1280, 0) < 1);
  assert.equal(callFontScale(0, 1024, 1), 1);
});
