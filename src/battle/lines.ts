/** A bubble has fixed text or several versions to choose from. */
export type Bubble = string | readonly string[];
export type Chat = string | readonly Bubble[];

export interface RivalLines {
  intro: readonly Chat[];
  won: readonly string[];
  lost: readonly string[];
}

export const LINE_KINDS = ['intro', 'won', 'lost'] as const;
export type LineKind = (typeof LINE_KINDS)[number];
export const LINE_MINIMUM: Record<LineKind, number> = { intro: 8, won: 3, lost: 3 };

const raceMessages: RivalLines = {
  intro: ['Boa corrida.'],
  won: ['At? a pr?xima corrida.'],
  lost: ['Boa chegada.'],
};

export const RIVAL_LINES: Readonly<Record<string, RivalLines>> = {};
export function rivalLines(_id: string): RivalLines { return raceMessages; }

/** A message as its bubbles: each bubble's version picked by `pick(count)` (the first one without it). */
export function bubbles(chat: Chat, pick: (count: number) => number = () => 0): string[] {
  if (typeof chat === 'string') return [chat];
  return chat.map(bubble => (typeof bubble === 'string' ? bubble : bubble[Math.min(bubble.length - 1, pick(bubble.length))]));
}

/** Every text a message may show (all the versions of every bubble): for the checks. */
export function variants(chat: Chat): string[] {
  if (typeof chat === 'string') return [chat];
  return chat.flatMap(bubble => (typeof bubble === 'string' ? [bubble] : [...bubble]));
}
