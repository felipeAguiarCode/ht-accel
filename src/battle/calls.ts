/**
 * Duel calls (R216): the duel's moments shouted in the same type as the drift calls (R202, src/ui/driftCall.ts:
 * bold italic type, with the same punch-in and streak-out): who takes the lead,
 * SP running low (the player's or the rival's), the final stretch, the rival's start, crashes and contacts, side by
 * side, the rival closing in, pulling away or falling behind, and the outcome.
 *
 * Gold for good news, red for bad news, blue chrome for the big moments. A player's call bursts in from the left,
 * the rival's from the right, a shared one straight in the middle. One at a time: a short queue by priority, a gap
 * between calls, a cooldown per kind, stale ones dropped. Pure and seeded: the HUD shows them, the tests replay them.
 */
export interface CallWord { text: string }
export type CallTone = 'gold' | 'red' | 'blue';
/** -1: the player's side (left), 1: the rival's (right), 0: the middle. */
export type CallSide = -1 | 0 | 1;

export type BattleCallKind =
  | 'lead-player' | 'lead-rival' | 'final-stretch'
  | 'rival-launch-perfect' | 'rival-launch-bad' | 'rival-crash' | 'contact'
  | 'side-by-side' | 'rival-closing' | 'pulling-away' | 'falling-behind' | 'win' | 'lose';

interface CallSpec {
  words: readonly CallWord[];
  tone: CallTone;
  side: CallSide;
  /** Higher goes first. */
  priority: number;
  /** Seconds before the same kind can be called again. */
  cooldown: number;
  /** Bigger letters (the outcome). */
  strong?: boolean;
}

export const BATTLE_CALLS: Record<BattleCallKind, CallSpec> = {
  'lead-player': { words: [{ text: 'TAKE THE LEAD!' }, { text: 'OVERTAKE!' }, { text: "YOU'RE AHEAD!" }], tone: 'gold', side: -1, priority: 6, cooldown: 3 },
  'lead-rival': { words: [{ text: 'RIVAL AHEAD!' }, { text: 'OVERTAKEN!' }, { text: 'GET IT BACK!' }], tone: 'red', side: 1, priority: 6, cooldown: 3 },
  'final-stretch': { words: [{ text: 'FINAL STRETCH!' }], tone: 'blue', side: 0, priority: 7, cooldown: 30 },
  'rival-launch-perfect': { words: [{ text: 'RIVAL PERFECT START!' }], tone: 'red', side: 1, priority: 5, cooldown: 0 },
  'rival-launch-bad': { words: [{ text: 'RIVAL BOGGED DOWN!' }], tone: 'gold', side: 1, priority: 5, cooldown: 0 },
  'rival-crash': { words: [{ text: 'RIVAL CRASHED!' }, { text: 'RIVAL SPUN OUT!' }], tone: 'gold', side: 1, priority: 5, cooldown: 4 },
  contact: { words: [{ text: 'CONTACT!' }, { text: 'BUMP!' }], tone: 'blue', side: 0, priority: 4, cooldown: 5 },
  'side-by-side': { words: [{ text: 'SIDE BY SIDE!' }, { text: 'NECK AND NECK!' }], tone: 'blue', side: 0, priority: 3, cooldown: 14 },
  'rival-closing': { words: [{ text: 'RIVAL CLOSING IN!' }, { text: 'WATCH YOUR MIRROR!' }], tone: 'red', side: 1, priority: 3, cooldown: 12 },
  'pulling-away': { words: [{ text: 'PULLING AWAY!' }, { text: 'KEEP THE GAP!' }], tone: 'gold', side: -1, priority: 3, cooldown: 15 },
  'falling-behind': { words: [{ text: 'CATCH UP!' }, { text: "DON'T GIVE UP!" }], tone: 'red', side: 1, priority: 3, cooldown: 15 },
  win: { words: [{ text: 'YOU WIN!' }], tone: 'gold', side: 0, priority: 10, cooldown: 0, strong: true },
  lose: { words: [{ text: 'YOU LOSE' }], tone: 'red', side: 0, priority: 10, cooldown: 0, strong: true },
};

/** Timing (s) and distances (m) of the calls. */
export const BATTLE_CALL = {
  /** Quiet time between two calls (one has to be read before the next). */
  gap: 1.5,
  /** A call that waited longer than this is old news. */
  stale: 2.4,
  /** Side by side: within this gap for this long. */
  side: 3,
  sideHold: 1.2,
  /** The rival closing in from behind: between these gaps, closing faster than this (m/s) for this long. */
  closingFrom: 70,
  closingTo: 8,
  closingSpeed: 5,
  closingHold: 1,
  /** A lead this big (either way) is a breakaway. */
  far: 150,
} as const;

export interface BattleCall extends CallWord {
  kind: BattleCallKind;
  tone: CallTone;
  side: CallSide;
  strong: boolean;
}

/** What the continuous calls watch, once per frame of the duel. */
export interface CallWatch {
  /** Rival distance − player distance (m): positive, the rival leads. */
  gap: number;
  /** Only the running duel watches (not the grid, not the result). */
  active: boolean;
}

export interface BattleCaller {
  /** Queue a call (ignored while that kind cools down). */
  push(kind: BattleCallKind): void;
  /** The continuous calls: side by side, the rival closing in, breakaways. */
  watch(view: CallWatch, dt: number): void;
  /** One frame: the call to show now, if any. */
  step(dt: number): BattleCall | null;
  reset(): void;
  /** Hold every call back for `seconds` (the start's GO! has the screen first, R227). */
  hold(seconds: number): void;
  /** Debug and tests: queued kinds. */
  readonly queued: readonly BattleCallKind[];
}

export function createBattleCaller(seed = 1): BattleCaller {
  let rng = (seed >>> 0) || 1;
  const random = () => {
    rng ^= rng << 13; rng ^= rng >>> 17; rng ^= rng << 5;
    rng >>>= 0;
    return rng / 4294967296;
  };
  let time = 0;
  let wait = 0;
  let queue: { kind: BattleCallKind; at: number }[] = [];
  const cool = new Map<BattleCallKind, number>();
  const lastWord = new Map<BattleCallKind, string>();
  let lastGap = NaN;
  let closing = 0;
  let sideTime = 0;
  let closingTime = 0;
  let far: 'ahead' | 'behind' | null = null;
  const push = (kind: BattleCallKind) => {
    const spec = BATTLE_CALLS[kind];
    if (time < (cool.get(kind) ?? -Infinity)) return;
    cool.set(kind, time + spec.cooldown);
    if (kind === 'win' || kind === 'lose') { queue = []; wait = 0; }
    queue = queue.filter(entry => entry.kind !== kind);
    queue.push({ kind, at: time });
  };
  return {
    get queued() { return queue.map(entry => entry.kind); },
    push,
    watch(view, dt) {
      const gap = view.gap;
      if (Number.isFinite(lastGap) && dt > 0) {
        // How fast the car behind reels the other in (m/s, positive: the gap shrinks), smoothed.
        const shrink = (Math.abs(lastGap) - Math.abs(gap)) / dt;
        closing += (shrink - closing) * (1 - Math.exp(-3 * dt));
      }
      lastGap = gap;
      if (!view.active) { sideTime = 0; closingTime = 0; return; }
      sideTime = Math.abs(gap) < BATTLE_CALL.side ? sideTime + dt : 0;
      if (sideTime >= BATTLE_CALL.sideHold) { push('side-by-side'); sideTime = -Infinity; }
      if (Math.abs(gap) >= BATTLE_CALL.side) sideTime = Math.max(0, sideTime);
      // The player leads (gap < 0) and the rival comes up from behind.
      const behind = -gap;
      closingTime = behind > BATTLE_CALL.closingTo && behind < BATTLE_CALL.closingFrom && closing > BATTLE_CALL.closingSpeed ? closingTime + dt : 0;
      if (closingTime >= BATTLE_CALL.closingHold) { push('rival-closing'); closingTime = 0; }
      const now = gap < -BATTLE_CALL.far ? 'ahead' : gap > BATTLE_CALL.far ? 'behind' : null;
      if (now && now !== far) push(now === 'ahead' ? 'pulling-away' : 'falling-behind');
      far = now;
    },
    step(dt) {
      time += dt;
      wait -= dt;
      queue = queue.filter(entry => time - entry.at <= BATTLE_CALL.stale || BATTLE_CALLS[entry.kind].priority >= 10);
      if (wait > 0 || !queue.length) return null;
      let best = 0;
      for (let i = 1; i < queue.length; i++) if (BATTLE_CALLS[queue[i].kind].priority > BATTLE_CALLS[queue[best].kind].priority) best = i;
      const [entry] = queue.splice(best, 1);
      const spec = BATTLE_CALLS[entry.kind];
      let word = spec.words[Math.floor(random() * spec.words.length) % spec.words.length];
      if (spec.words.length > 1 && word.text === lastWord.get(entry.kind)) word = spec.words[(spec.words.indexOf(word) + 1) % spec.words.length];
      lastWord.set(entry.kind, word.text);
      wait = BATTLE_CALL.gap;
      return { ...word, kind: entry.kind, tone: spec.tone, side: spec.side, strong: !!spec.strong };
    },
    hold(seconds) { wait = Math.max(wait, seconds); },
    reset() {
      time = 0; wait = 0; queue = []; cool.clear(); lastWord.clear();
      lastGap = NaN; closing = 0; sideTime = 0; closingTime = 0; far = null;
    },
  };
}
