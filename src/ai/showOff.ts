/**
 * Showing off (R236, R237): far enough ahead, the rival plays with the player the way a street racer rubs it in:
 * bolder drifts in every bend it can, a snake of drifts flicked side to side down the straights, a stretch on two
 * wheels. Each rival has its own lead to start (the cocky ones from a short lead, the cool ones only from a huge
 * one, a few never) and its own act (drifts, two wheels, or both in turn).
 * The mood comes past its lead (never in the last metres of the duel, never hurt, erring or dodging something) and
 * ends as soon as the player closes in; each act then waits for room on its line (no traffic near it ahead or just
 * behind) and stops when the room runs out. The show costs it time (a slide scrubs speed): a player who keeps
 * pushing gets back in it.
 * Pure (no DOM, no physics): the driver (driver.ts) asks it each step.
 */
import type { RivalProfile } from '../battle/rivals';

/** What it does to show off: drifts (the snake on the straights), two wheels, or both in turn. */
export type ShowAct = 'drift' | 'wheels' | 'mixed';

export interface ShowOffProfile {
  /** Lead (m) it starts showing off from; null: it never does. */
  lead: number | null;
  act: ShowAct;
}

export const SHOW_OFF: Readonly<Record<string, ShowOffProfile>> = {};

export function showOffProfile(rival: Pick<RivalProfile, 'id' | 'temper' | 'drift'>): ShowOffProfile {
  const t = rival.temper;
  const lead = Math.round((60 + 320 * (1 - .6 * t.cocky - .4 * t.playful) * (.6 + .4 * t.cool)) / 10) * 10;
  return { lead: rival.drift >= .6 && t.cool < .95 ? lead : null, act: 'drift' };
}

export const SHOW = {
  /** It keeps the show on down to this share of its lead (hysteresis), and never with the player nearer than `minLead` (m). */
  exitShare: 0.7,
  minLead: 45,
  /** None in the last metres of the duel; only from this speed (km/h). */
  finalMeters: 450,
  minKmh: 100,
  /** The room each act needs to start (and to go on, `keep`): nothing within `lateral` m of its line from `behind`
   * m back to `seconds` of travel ahead (at least `min` m). */
  room: {
    snake: { seconds: 2.6, min: 90, behind: 20, lateral: 4.6 },
    wheels: { seconds: 1.6, min: 50, behind: 10, lateral: 3 },
    keepSnake: { seconds: 1.5, min: 50, behind: 0, lateral: 4.2 },
    keepWheels: { seconds: 1, min: 35, behind: 0, lateral: 2.6 },
  },
  /** A straight (or a long sweeper) for the acts on it: |κ| under this (radius over ~600 m) over the next
   * `straightSeconds` of road; about half the coast road qualifies. */
  straight: 0.0016,
  straightSeconds: 2.2,
  /** The snake of drifts: each slide (s), how far across it swings either side (m), how many flips. */
  snake: { hold: [1, 1.5] as const, swing: 2, flips: [3, 6] as const },
  /** Two wheels: how long (s); after any act a rest (s) before the next. */
  wheels: [2.6, 4.4] as const,
  rest: [1.4, 3.2] as const,
  /** In the bends: the extra slide cost it accepts (share of the corner speed), and how long a slide may last (s). */
  boldLoss: 0.14,
  boldHold: 12,
} as const;

export type ShowActNow = 'none' | 'snake' | 'wheels';

export interface ShowOffState {
  /** In the mood: far enough ahead on an open road. */
  on: boolean;
  /** The act playing now. */
  act: ShowActNow;
  /** Seconds left of the current slide (snake) or of the two wheels. */
  timer: number;
  /** Seconds before the next act may start. */
  rest: number;
  /** Flips left in the snake, and the lateral it swings about. */
  flips: number;
  center: number;
  /** Acts played (the mixed ones take turns). */
  acts: number;
  /** Seconds in the mood this duel (debug and tests). */
  time: number;
}

export function createShowOff(): ShowOffState {
  return { on: false, act: 'none', timer: 0, rest: 0, flips: 0, center: 0, acts: 0, time: 0 };
}

export interface ShowOffInput {
  /** Its lead over the player (m). */
  gap: number;
  /** Metres of duel left. */
  remain: number;
  kmh: number;
  /** Duel on, not hurt, not erring, no reflex. */
  ok: boolean;
}

export interface ShowRoom { seconds: number; min: number; behind: number; lateral: number }

/** Room for an act: no traffic car within `room.lateral` of its line over the stretch of road the act takes. */
export function hasRoom(obstacles: readonly { distance: number; lateral: number; player?: boolean }[], s: number, lateral: number, speed: number, room: ShowRoom): boolean {
  const ahead = s + Math.max(room.min, speed * room.seconds);
  return obstacles.every(o => o.player || o.distance < s - room.behind || o.distance > ahead || Math.abs(o.lateral - lateral) > room.lateral);
}

/** Whether it is in the mood to show off: past its lead (down to 70% of it once started), not near the end. */
export function showOffWanted(state: Pick<ShowOffState, 'on'>, lead: number | null, input: ShowOffInput): boolean {
  if (lead === null || !input.ok || input.remain < SHOW.finalMeters || input.kmh < SHOW.minKmh) return false;
  const threshold = state.on ? Math.max(SHOW.minLead, lead * SHOW.exitShare) : lead;
  return input.gap >= threshold;
}

/** The act to play next for a rival's kind of show (the mixed ones take turns, drifts first). */
export function nextAct(act: ShowAct, played: number): Exclude<ShowActNow, 'none'> {
  if (act === 'drift') return 'snake';
  if (act === 'wheels') return 'wheels';
  return played % 2 === 0 ? 'snake' : 'wheels';
}
