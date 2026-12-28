import { ALL_RIVALS, type RivalProfile } from './rivals';
import { vehicleSkins } from '../content/vehicleSetup';
import { CARS } from '../game';

export const PACK_COLORS = ['#ff6b88', '#5de2a7', '#ffd36b'] as const;
export const PACK_INTRO_SECONDS = 4.5;

/** Circuit races draw three distinct models from the shared collection. */
export function drawCircuitEntrants(player: string, random = Math.random): RivalProfile[] {
  const pool = CARS.filter(car => car.id !== player);
  return Array.from({ length: 3 }, (_, index) => {
    const [car] = pool.splice(Math.floor(random() * pool.length), 1);
    const skins = vehicleSkins(car.id);
    const skin = skins[Math.floor(random() * skins.length)];
    return {
      id: `entrant-${index + 1}`, name: car.name, nick: car.short, nickJp: '', carId: car.id, skin: skin?.id,
      level: 'A', rating: 56 + Math.floor(random() * 18), style: index === 2 ? 'clean' : 'grip', paint: null,
      drift: .22, aggression: .29, quote: '', transmission: 'auto',
      temper: { cocky: 0, fuse: 0, nerves: 0, cool: .6, playful: 0 },
    };
  });
}

/** Draw each driver once per grid. Debug races may pin the first slot. */
export function drawRivals(count: 0 | 1 | 3, first?: RivalProfile, random: () => number = Math.random, player?: string): RivalProfile[] {
  if (!count) return [];
  const pool = ALL_RIVALS.filter(rival => rival.id !== first?.id && rival.carId !== player);
  const rivals = first ? [first] : [];
  while (rivals.length < count) {
    const [driver] = pool.splice(Math.floor(random() * pool.length), 1);
    const skins = vehicleSkins(driver.carId);
    const skin = skins[Math.floor(random() * skins.length)];
    rivals.push(skin ? { ...driver, skin: skin.id } : driver);
  }
  return rivals;
}

export interface PackRace {
  readonly finish: number;
  previous: number[];
  finishedAt: (number | null)[];
  order: number[];
  elapsed: number;
  place: number | null;
  lapLength: number;
  lapStartedAt: number;
  completedLaps: number;
}

export function createPackRace(finish: number, positions: readonly number[], lapLength = 0): PackRace {
  return { finish, previous: [...positions], finishedAt: positions.map(() => null),
    order: positions.map((_, i) => i).sort((a, b) => positions[b] - positions[a] || a - b), elapsed: 0, place: null,
    lapLength, lapStartedAt: 0, completedLaps: 0 };
}

/** Score crossings within the fixed physics step. A rival crossing never stops the player's clock. */
export function stepPackRace(race: PackRace, positions: readonly number[], dt: number): void {
  if (race.place !== null) return;
  if (race.lapLength) {
    const nextLine = (race.completedLaps + 1) * race.lapLength;
    const current = positions[0], previous = race.previous[0];
    if (nextLine < race.finish && current >= nextLine && current > previous) {
      race.completedLaps = Math.min(Math.floor(race.finish / race.lapLength) - 1, Math.floor(current / race.lapLength));
      const line = race.completedLaps * race.lapLength;
      race.lapStartedAt = race.elapsed + dt * Math.max(0, (line - previous) / (current - previous));
    }
  }
  const crossings: { slot: number; at: number }[] = [];
  for (let slot = 0; slot < positions.length; slot++) {
    if (race.finishedAt[slot] !== null || positions[slot] < race.finish) continue;
    const previous = race.previous[slot];
    const fraction = previous >= race.finish ? 0 : (race.finish - previous) / (positions[slot] - previous);
    crossings.push({ slot, at: race.elapsed + dt * fraction });
  }
  crossings.sort((a, b) => a.at - b.at || a.slot - b.slot);
  race.elapsed += dt;
  for (const { slot, at } of crossings) {
    race.finishedAt[slot] = at;
    if (slot === 0) { race.elapsed = at; break; }
  }
  race.order.sort((a, b) => {
    const first = race.finishedAt[a];
    const second = race.finishedAt[b];
    if (first === null && second === null) return positions[b] - positions[a] || a - b;
    if (first === null) return 1;
    if (second === null) return -1;
    return first - second || a - b;
  });
  if (race.finishedAt[0] !== null) race.place = race.order.indexOf(0) + 1;
  for (let slot = 0; slot < positions.length; slot++) race.previous[slot] = positions[slot];
}

/** Stagger both pairs of cars when the circuit has just three lanes. */
export function packRollingGap(slot: number, seconds: number): { gap: number; closing: number } {
  const duration = 2.75;
  const t = Math.max(0, Math.min(1, (seconds - slot * .65) / duration));
  const from = -12 - slot * 9;
  const to = [18, 12, 7][slot];
  return { gap: from + (to - from) * t * t * (3 - 2 * t), closing: (to - from) * 6 * t * (1 - t) / duration * 3.6 };
}
