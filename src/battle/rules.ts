/** Race order and finish crossing for a player and one rival. */
import type { GameEvent } from '../game';

export type BattleRule = 'race' | 'grid';
const BATTLE = {
  /** Share of the distance left that is the final stretch. */
  finalStretch: 0.15,
  /** RACE: the tug-of-war bar is full at this lead (m). */
  tugSpan: 150,
} as const;

export interface BattleSetup {
  rule: BattleRule;
  /** Distance of the duel (m), from `start`. */
  length: number;
  /** Where the duel starts along the course (m). */
  start: number;
}

export interface BattleOutcome { winner: 0 | 1; reason: 'goal' }

export type BattleEvent =
  | { type: 'lead-change'; leader: 0 | 1 }
  | { type: 'final-stretch' }
  | { type: 'outcome'; winner: 0 | 1; reason: 'goal' };

export interface BattleState {
  rule: BattleRule;
  start: number;
  finish: number;
  length: number;
  /** Rival distance − player distance (m): positive when the rival is ahead. */
  gap: number;
  leader: 0 | 1;
  elapsed: number;
  /** Distance left for the car ahead (m). */
  remain: number;
  /** Longest lead each car held (m). */
  maxLead: [number, number];
  contacts: number;
  finalStretch: boolean;
  previous: [number, number];
  outcome: BattleOutcome | null;
}

/** What the rules need of each car this step. */
export interface BattleCar { distance: number }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function createBattle(setup: BattleSetup): BattleState {
  return {
    rule: setup.rule, start: setup.start, finish: setup.start + setup.length, length: setup.length,
    gap: 0, leader: 0, elapsed: 0, remain: setup.length, maxLead: [0, 0], contacts: 0,
    finalStretch: false, previous: [setup.start, setup.start], outcome: null,
  };
}

/** RACE: the tug-of-war, −1 (rival far ahead) .. +1 (player far ahead). */
export const tugOfWar = (battle: BattleState) => clamp(-battle.gap / BATTLE.tugSpan, -1, 1);

/** One fixed step of the rules, after both cars moved. `events` are each car's game events this step. */
export function stepBattle(battle: BattleState, cars: [BattleCar, BattleCar], events: [GameEvent[], GameEvent[]], dt: number): BattleEvent[] {
  const out: BattleEvent[] = [];
  if (battle.outcome) return out;
  battle.elapsed += dt;
  const [player, rival] = cars;
  battle.gap = rival.distance - player.distance;
  const leader: 0 | 1 = battle.gap > 0 ? 1 : 0;
  if (leader !== battle.leader && Math.abs(battle.gap) > 0.5) {
    battle.leader = leader;
    out.push({ type: 'lead-change', leader });
  }
  const lead = Math.abs(battle.gap);
  battle.maxLead[battle.leader] = Math.max(battle.maxLead[battle.leader], lead);
  const ahead = Math.max(player.distance, rival.distance);
  battle.remain = Math.max(0, battle.finish - ahead);
  if (!battle.finalStretch && battle.remain <= battle.length * BATTLE.finalStretch) {
    battle.finalStretch = true;
    out.push({ type: 'final-stretch' });
  }

  // Car-to-car contacts (both cars get the event; count it once).
  for (const event of events[0]) if (event.type === 'collision' && event.kind === 'car') battle.contacts += 1;

  // RACE: first across the line, the crossing interpolated inside the step.
  const crossing = (car: 0 | 1) => {
    const from = battle.previous[car];
    const to = cars[car].distance;
    if (to < battle.finish || from >= battle.finish) return Infinity;
    return to > from ? (battle.finish - from) / (to - from) : 0;
  };
  const t0 = crossing(0);
  const t1 = crossing(1);
  if (t0 !== Infinity || t1 !== Infinity) battle.outcome = { winner: t0 <= t1 ? 0 : 1, reason: 'goal' };
  battle.previous = [player.distance, rival.distance];
  if (battle.outcome) out.push({ type: 'outcome', ...battle.outcome });
  return out;
}
