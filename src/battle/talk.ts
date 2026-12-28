/** Dialogue before the start and after the result. */
import { bubbles, rivalLines, type LineKind, type RivalLines } from './lines';
import { addEmoji } from './emoji';
export const TALK = {
  /** The story box types this many characters a second (R228). */
  typeRate: 42,
  typing: { base: 0.95, perChar: 0.034, max: 2.6, jitter: 0.15 },
  between: { base: 0.55, perChar: 0.012, max: 1.5, jitter: 0.3 },
} as const;

/** A steady wobble in [−1, 1] read off a text: the natural variation of a conversation, the same every time. */
function wobble(text: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return ((h >>> 0) % 2001) / 1000 - 1;
}

/** Seconds of "typing…" before a bubble lands (R241). */
export function typingSeconds(text: string): number {
  const t = TALK.typing;
  return Math.min(t.max, t.base + text.length * t.perChar) * (1 + t.jitter * wobble(text, 7));
}

/** Seconds between a bubble landing and the next one's "typing…" (R241): reading it, then picking the phone up again. */
export function pauseSeconds(landed: string): number {
  const b = TALK.between;
  return Math.max(0.35, Math.min(b.max, b.base + landed.length * b.perChar) + b.jitter * wobble(landed, 3));
}

/**
 * The intro messages (R238, R239, R243): over the license card the phone rings first (a minimalist handset
 * shaking, its ring waves), then the first text lands as a floating message; the next ones are typed and land one
 * after the other below it, the earlier ones scrolling up; the last stays to be read.
 */
export const INTRO_SMS = { ring: 1.2, read: { base: 1.8, perChar: 0.03, max: 4.6 } } as const;

/** When each bubble of a message starts typing and lands (s from the ring), and when it all goes. */
export interface PhoneTimeline {
  bubbles: { text: string; typing: number; lands: number }[];
  seconds: number;
}

/** The intro's timeline: the first bubble lands as the ring ends; the others type in turn. */
export function introTimeline(lines: readonly string[]): PhoneTimeline {
  let clock: number = INTRO_SMS.ring;
  const list = lines.map((text, index) => {
    if (index === 0) return { text, typing: clock, lands: clock };
    const typing = clock + pauseSeconds(lines[index - 1]);
    const lands = typing + typingSeconds(text);
    clock = lands;
    return { text, typing, lands };
  });
  const last = list[list.length - 1];
  const read = Math.min(INTRO_SMS.read.max, INTRO_SMS.read.base + (last?.text.length ?? 0) * INTRO_SMS.read.perChar);
  return { bubbles: list, seconds: (last?.lands ?? INTRO_SMS.ring) + read };
}

/** Seconds from the ring to the end of the intro's reading time. */
export function introSeconds(lines: string | readonly string[]): number {
  return introTimeline(typeof lines === 'string' ? [lines] : lines).seconds;
}

/** The lines each rival said recently, per kind ("id:kind" → indexes, latest last): kept across races (R242). */
export type TalkMemory = Map<string, number[]>;
export function createTalkMemory(): TalkMemory {
  return new Map();
}
/** How many recent picks of a kind are kept (each pick avoids up to half the pool of them). */
const RECENT = 12;

export interface TalkState {
  id: string;
  lines: RivalLines;
  memory: TalkMemory;
  rng: number;
  player: string;
}
function random(talk: TalkState): number {
  let x = talk.rng || 0x9e3779b9;
  x ^= x << 13; x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5; x >>>= 0;
  talk.rng = x;
  return x / 4294967296;
}

export function createTalk(id: string, seed: number, memory: TalkMemory = createTalkMemory(), player = 'GUEST'): TalkState {
  return { id, lines: rivalLines(id), memory, rng: (seed >>> 0) || 0x2545f491, player };
}

/** A line of `kind`, never one this rival said recently (up to half the pool is held back, R242). */
export function pickLine<K extends LineKind>(talk: TalkState, kind: K): RivalLines[K][number] {
  const pool = talk.lines[kind] as readonly RivalLines[K][number][];
  const key = `${talk.id}:${kind}`;
  const recent = talk.memory.get(key) ?? [];
  const avoid = new Set(recent.slice(-Math.min(RECENT, Math.floor(pool.length / 2))));
  const fresh = pool.map((_, index) => index).filter(index => !avoid.has(index));
  const choices = fresh.length ? fresh : pool.map((_, index) => index);
  const index = choices[Math.floor(random(talk) * choices.length)];
  talk.memory.set(key, [...recent, index].slice(-RECENT));
  return pool[index];
}

/** The rival’s result line. */
export function sayLine(talk: TalkState, kind: 'won' | 'lost'): string {
  return pickLine(talk, kind);
}

/** The intro (R243): its bubbles. */
export function sayIntro(talk: TalkState): string[] {
  const chat = pickLine(talk, 'intro');
  const lines = bubbles(chat, count => Math.floor(random(talk) * count));
  return addEmoji(talk.id, lines).map(text => text.replace(/\{player\}/g, () => talk.player));
}

/** The face it says a line with: before the race or on the result screen. */
