import { CARS, type CarConfig } from '../game';
import { vehicleSkins } from '../content/vehicleSetup';

export type RivalLevel = 'D' | 'C' | 'B' | 'A' | 'S' | 'X';
export const RIVAL_LEVELS: readonly RivalLevel[] = ['D', 'C', 'B', 'A', 'S', 'X'];

/**
 * Difficulty (R218): every rival has its own rating, 0 (a rookie who barely knows the road) to 100 (the boss), in
 * smooth steps along the roster. The bands anchor the AI and its launch behavior, so no two rivals in a band
 * drive the same.
 */
export const LEVEL_BANDS: Record<RivalLevel, readonly [number, number]> = { D: [0, 15], C: [15, 35], B: [35, 55], A: [55, 75], S: [75, 92], X: [92, 100] };
/** Where each level's table value sits on the rating scale. */
export const LEVEL_ANCHOR: Record<RivalLevel, number> = { D: 6, C: 25, B: 45, A: 65, S: 84, X: 97 };
/** A per-level table read at a rating: linear between the anchors, flat past the ends. */
export function byRating(table: Record<RivalLevel, number>, rating: number): number {
  const levels = RIVAL_LEVELS;
  if (rating <= LEVEL_ANCHOR[levels[0]]) return table[levels[0]];
  for (let i = 1; i < levels.length; i++) {
    const [a, b] = [levels[i - 1], levels[i]];
    if (rating <= LEVEL_ANCHOR[b]) {
      const t = (rating - LEVEL_ANCHOR[a]) / (LEVEL_ANCHOR[b] - LEVEL_ANCHOR[a]);
      return table[a] + (table[b] - table[a]) * t;
    }
  }
  return table[levels[levels.length - 1]];
}

/**
 * Kinds of rival (R218), spread over every level: how it races besides how well.
 * - drift: throws the car sideways in every bend it can;
 * - grip: clean lines on the tyres, a touch faster through the bends;
 * - block: shuts the door on the player and leaves little room;
 * - slip: hunts the slipstream, sits in it and slingshots past;
 * - launch: nails the start;
 * - wild: pushes past its limits, quick but erratic, errs a lot more;
 * - clean: surgical, almost never errs, a little safe.
 */
export type RivalStyle = 'drift' | 'grip' | 'block' | 'slip' | 'launch' | 'wild' | 'clean';
export const RIVAL_STYLES: readonly RivalStyle[] = ['drift', 'grip', 'block', 'slip', 'launch', 'wild', 'clean'];
export const STYLE_LABEL: Record<RivalStyle, { label: string; jp: string }> = {
  drift: { label: 'DRIFTER', jp: 'ドリフト' },
  grip: { label: 'GRIP', jp: 'グリップ' },
  block: { label: 'FECHA A PORTA', jp: 'ブロック' },
  slip: { label: 'CAÇADOR DE VÁCUO', jp: 'スリップ' },
  launch: { label: 'LARGADOR', jp: 'ロケットスタート' },
  wild: { label: 'IRREGULAR', jp: '暴走' },
  clean: { label: 'CIRÚRGICO', jp: '精密' },
};

/** How a rival reacts (0..1 each). */
export interface Temper {
  /** Gloats when ahead, smirks when the player struggles. */
  cocky: number;
  /** Gets angry when hit, passed or left behind. */
  fuse: number;
  /** Sweats and panics under pressure. */
  nerves: number;
  /** Keeps a poker face: changes face less often, holds a focused look. */
  cool: number;
  /** Laughs, grins and poses. */
  playful: number;
}

export interface RivalProfile {
  id: string;
  /** Driver name, nickname (latin, the sheet's name) and nickname (Japanese). */
  name: string;
  nick: string;
  nickJp: string;
  level: RivalLevel;
  /** Difficulty 0..100 (R218), inside the level's band. */
  rating: number;
  /** The kind of rival (R218). */
  style: RivalStyle;
  /** The garage car that suits the character best (R217). */
  carId: string;
  /** Paint (null: the car's factory colour, the only choice on a fixed-paint car). */
  paint: string | null;
  /** Factory livery selected for this race. */
  skin?: string;
  /** The line on the card and in the challenge cut-in. */
  quote: string;
  /** 0..1: how often the rival throws the car sideways in a bend. */
  drift: number;
  /** 0..1: how hard the rival defends its line and pushes past. */
  aggression: number;
  /** Manual gearbox (shifts at the shift light) or automatic. */
  transmission: 'manual' | 'auto';
  temper: Temper;
}

// The sprint roster uses the same cars as the garage, with no character assets.
const sprintStyles: readonly RivalStyle[] = ['grip', 'drift', 'block', 'slip', 'launch', 'wild', 'clean'];
export const RIVALS: readonly RivalProfile[] = CARS.map((car, index) => {
  const style = sprintStyles[index % sprintStyles.length];
  return {
    id: car.id, name: car.name, nick: car.short, nickJp: '', carId: car.id, paint: null,
    level: 'A', rating: 56 + index % 10 * 2, style, quote: '',
    drift: style === 'drift' ? .82 : .22, aggression: style === 'block' ? .77 : .29,
    transmission: style === 'launch' ? 'manual' : 'auto',
    temper: { cocky: 0, fuse: 0, nerves: 0, cool: .6, playful: 0 },
  };
});
export const MASKED: readonly RivalProfile[] = [];
export const ALL_RIVALS = RIVALS;
export const BOSS = RIVALS[RIVALS.length - 1];
export const REMOVED_RIVALS: readonly string[] = [];
export const migrateRivalId = (id: string): string => id;
export const isRival = (id: string): boolean => RIVALS.some(rival => rival.id === id);

export function rivalById(id: string | null | undefined): RivalProfile {
  return RIVALS.find(rival => rival.id === id) ?? RIVALS[0];
}

export function rivalCar(rival: RivalProfile): CarConfig {
  return CARS.find(car => car.id === rival.carId) ?? CARS[0];
}

/** The rival's paint: its own colour if the car can be repainted, else the factory colour. */
export function rivalPaint(rival: RivalProfile): string {
  const car = rivalCar(rival);
  if (rival.skin) return vehicleSkins(car.id).find(skin => skin.id === rival.skin)?.color ?? car.color;
  return car.fixedPaint || !rival.paint ? car.color : rival.paint;
}

/** The rival's colour on the screens (HUD bar, plates, map dot): its paint, or the duel green when that is too dark to read. */
export const RIVAL_GREEN = '#3ddc6a';
export function rivalAccent(rival: RivalProfile): string {
  const paint = rivalPaint(rival);
  const hex = /^#?([0-9a-f]{6})$/i.exec(paint)?.[1];
  if (!hex) return RIVAL_GREEN;
  const value = parseInt(hex, 16);
  const luma = (0.2126 * ((value >> 16) & 255) + 0.7152 * ((value >> 8) & 255) + 0.0722 * (value & 255)) / 255;
  return luma >= 0.2 ? paint : RIVAL_GREEN;
}
