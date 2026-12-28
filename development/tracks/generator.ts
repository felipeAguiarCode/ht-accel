/**
 * Base-track generator (R286): lays out the road of a new circuit from motifs (sweepers, S-bends, esses, hairpins,
 * switchback ladders, lobes, wavy runs, chicanes, expressway bends, straights) in the pieces format the game builds
 * (src/trackPieces.ts), so the layout it plans is the road circuits.ts will drive. A base to model on: the names, the
 * scenery, the sky, the tunnels and the clocks get tuned by hand afterwards.
 *
 * What the earlier circuits taught, built in:
 * - every circuit runs at night, and new ones have long stages (about 3 km or more) with room to link drifts (R276);
 * - stages have a character of their own (the Hanafubuki recipe: esses on the ridge and a hairpin off its end, a
 *   switchback ladder down the face, a lobe with a wavy run and a double hairpin, the last face and a finish run);
 * - the first straight runs 300 m before the start line, and the road never crosses itself or runs closer to an
 *   earlier part of itself than the rails and some scenery allow;
 * - the clocks come from a speed-envelope run with the margins of the Hanafubuki pass, level by level.
 * Pure and seeded (no Math.random): the same options give the same track.
 */
import { circuitCourses, circuitTime, getCircuit, type CircuitId } from '../../src/circuits.ts';
import { createFlatSample, createTrack, type RoadProfile, type Track } from '../../src/track.ts';
import { DEG, gradeElevation, pieceHeading, piecesLength, smoothstep, type Piece } from '../../src/trackPieces.ts';

export type TrackStyle = 'touge' | 'mountain' | 'coast' | 'city' | 'highway' | 'bridge' | 'underground' | 'elevated';
type Dir = 1 | -1;
export type MotifName = 'straight' | 'sweeper' | 'sBend' | 'esses' | 'hairpin' | 'ladder' | 'doubleHairpin' | 'lobe' | 'chicane' | 'wavy' | 'expressway' | 'loop' | 'span' | 'snake' | 'island' | 'tube' | 'kink';

/** The pieces start 300 m before the start line, as on every circuit. */
export const LEAD_IN = 300;
/** Points on the road closer than this along the road are neighbours, not a second pass. */
const NEIGHBOUR = 200;
/**
 * The game's own rule (tests/circuits.test.ts): no two points of the road 400 m or more apart along it come closer
 * than both roadsides plus 40 m for the scenery between them. The layout keeps 4 m more (each style's `clearance`).
 */
export const PASS_RULE = { along: 400, margin: 40 };
const STEP = 4;

// ------------------------------------------------------------------ seeded randomness

export interface Rng { next(): number; range(min: number, max: number): number; int(min: number, max: number): number; dir(): Dir; chance(p: number): boolean }

export function createRng(seed: number): Rng {
  let a = seed >>> 0 || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + (max - min) * next(),
    int: (min, max) => Math.floor(min + (max - min + 1) * next()),
    dir: () => (next() < 0.5 ? -1 : 1),
    chance: p => next() < p,
  };
}

// ------------------------------------------------------------------ motifs (right-positive degrees, like the circuits)

type Motif = (r: Rng, d: Dir) => Piece[];
const alt = (i: number, d: Dir): Dir => (i % 2 ? (-d as Dir) : d);
export const MOTIFS: Record<MotifName, Motif> = {
  straight: (r, d) => [[r.range(220, 420), r.range(700, 1000), d * r.range(4, 12)]],
  sweeper: (r, d) => [[r.range(60, 180), r.range(220, 380), d * r.range(22, 50)]],
  sBend: (r, d) => { const a = r.range(45, 75); return [[r.range(30, 80), r.range(110, 170), d * a], [r.range(25, 60), r.range(110, 170), -d * r.range(a - 10, a + 10)]]; },
  esses: (r, d) => Array.from({ length: r.int(3, 5) }, (_, i) => [r.range(30, 60), r.range(95, 140), alt(i, d) * r.range(55, 90)] as const),
  hairpin: (r, d) => [[r.range(80, 140), r.range(48, 66), d * r.range(150, 176)]],
  // Hairpins zig-zagging down a face: each leg about 2R from the last.
  ladder: (r, d) => Array.from({ length: r.int(4, 5) }, (_, i) => [i ? r.range(110, 130) : r.range(90, 120), r.range(46, 52), alt(i, d) * r.range(168, 176)] as const),
  doubleHairpin: (r, d) => [[r.range(60, 100), r.range(60, 66), d * r.range(92, 104)], [r.range(50, 70), r.range(58, 64), d * r.range(88, 100)]],
  lobe: (r, d) => [[r.range(180, 300), r.range(200, 260), d * r.range(60, 85)]],
  chicane: (r, d) => [[r.range(20, 40), r.range(70, 90), d * r.range(28, 40)], [r.range(12, 22), r.range(70, 90), -d * r.range(28, 40)]],
  wavy: (r, d) => Array.from({ length: 4 }, (_, i) => [r.range(40, 60), r.range(140, 165), alt(i, d) * r.range(30, 50)] as const),
  expressway: (r, d) => [[r.range(150, 250), r.range(220, 300), d * r.range(45, 65)], [r.range(140, 180), r.range(200, 260), -d * r.range(55, 72)]],
  /**
   * A circular area (R287): a keyhole loop, the road bearing out the other way, then round a constant-radius circle
   * of 200-250 degrees and bearing back in, a net turn of 150-170 degrees. A full circle would cross its own road (the
   * game has no flyovers), so the bear-out and bear-in keep the neck open: the way in and the way out run 60 m or
   * more apart.
   */
  loop: (r, d) => {
    const out = r.range(22, 32);
    const back = r.range(22, 34);
    const circle = r.range(150, 170) + out + back;
    return [[r.range(70, 120), r.range(48, 60), -d * out], [r.range(5, 10), r.range(56, 66), d * circle], [r.range(5, 12), r.range(48, 60), -d * back]];
  },
  /** Tight esses (R287): three or four bends of R 58-85 m and 70-115 degrees, one into the next, each a drift. */
  snake: (r, d) => Array.from({ length: r.int(3, 4) }, (_, i) => [r.range(30, 55), r.range(58, 85), alt(i, d) * r.range(70, 115)] as const),
  /** Over an island (R287): a calm stretch of 350 m or more for a tunnel through the island's hill. */
  island: (r, d) => [[r.range(230, 300), r.range(280, 380), d * r.range(25, 40)]],
  /** A main span: a long straight for a cable-stayed or suspension bridge, then a gentle bend off its end. */
  span: (r, d) => [[r.range(400, 560), r.range(900, 1300), d * r.range(4, 9)]],
  /** A long run of tunnel (R305): 0.9-1.5 km dead straight, then a bend so gentle it is taken flat out. */
  tube: (r, d) => [[r.range(900, 1500), r.range(1800, 2600), d * r.range(3, 7)]],
  /**
   * A short rough section (R305): an S of R 170-240 m and 38-58 degrees each way with little straight between, where
   * the tube dodges a foundation or a river crossing; the elevation drops and kicks up through it.
   */
  kink: (r, d) => { const a = r.range(38, 58); return [[r.range(50, 90), r.range(170, 240), d * a], [r.range(15, 35), r.range(170, 240), -d * r.range(a - 8, a + 8)]]; },
};

// ------------------------------------------------------------------ styles

/** Required motifs of a stage, at a share of the stage's length. */
export type Recipe = readonly (readonly [motif: MotifName, at: number])[];

export interface ElevationStyle {
  kind: 'downhill' | 'rolling' | 'city' | 'flat' | 'bridge' | 'underground';
  /** underground: depth of the tube under the street (m, negative), the dip under each river and the jolts of a rough section. */
  depth?: number;
  riverDip?: readonly [number, number];
  jolt?: readonly [number, number];
  /** downhill: height of the summit (m) and the average fall per stage. */
  top?: readonly [number, number];
  /** bridge: height of the deck (m), the rise over each main span and the drop onto an island (tunnels). */
  deck?: number;
  spanRise?: readonly [number, number];
  islandDrop?: readonly [number, number];
  fall?: readonly [number, number];
  /** Amplitudes of the three rough-road waves of the grade (downhill), or of the swells (m, rolling). */
  rough: readonly [number, number, number];
  /** Crests and dips (downhill) or bridges (city) per km. */
  bumpsPerKm: number;
}

export interface StyleSpec {
  id: TrackStyle;
  label: string;
  profile: Omit<RoadProfile, 'length'>;
  lanes: readonly number[];
  /** Curvature filter of pieceHeading (m). */
  transition: number;
  radiusScale: number;
  minRadius: number;
  /** Least distance between two passes of the road (centre to centre, m): 2 × railOffset + 44, the game's rule + 4 m. */
  clearance: number;
  /** How far the road may turn away from its general direction (degrees). */
  maxDrift: number;
  stageLength: readonly [number, number];
  stages: number;
  weights: Partial<Record<MotifName, number>>;
  recipe(stage: number, stages: number): Recipe;
  elevation: ElevationStyle;
  trafficScale: number;
  timeScale: { start: number; bonus: number };
  envelope: Envelope;
  flowLabel: string;
}

/** Point-mass speed envelope: cornering, braking and engine budgets (m/s, m/s²). */
export interface Envelope { lateral: number; top: number; accel: number; brake: number }

/**
 * Calibrated on the Hanafubuki pass: the extra switchbacks bring its 12.9 km speed-envelope run to about 322 s
 * (81 / 90 / 74 / 78 s a stage). `tests/track-generator.test.ts` keeps it close.
 */
export const ENVELOPE: Envelope = { lateral: 12, top: 62, accel: 7.2, brake: 10 };

const downhillRecipe = (stage: number, stages: number): Recipe => {
  if (stage === 0) return [['esses', 0.12], ['hairpin', 0.82]];
  if (stage === stages - 1) return [['hairpin', 0.45]];
  return (stage % 2 === 1) ? [['ladder', 0.3]] : [['lobe', 0.05], ['wavy', 0.3], ['doubleHairpin', 0.6]];
};

/**
 * Bridges over the sea (R287): each stage has a main span and circular areas, with tight bends between them; the
 * first stage opens with esses and ends on a hairpin; the second and the last cross an island (a calm stretch for a
 * tunnel, near 40% and 85% of the run, where suggestTunnels looks) between their loops and tight esses.
 */
const bridgeRecipe = (stage: number, stages: number): Recipe => {
  if (stage === 0) return [['esses', 0.1], ['loop', 0.3], ['span', 0.5], ['hairpin', 0.8]];
  if (stage === stages - 1) return [['span', 0.04], ['loop', 0.24], ['island', 0.42], ['snake', 0.58], ['loop', 0.72]];
  return stage % 2 === 1 ? [['span', 0.02], ['loop', 0.22], ['snake', 0.42], ['island', 0.58], ['loop', 0.76]] : [['loop', 0.1], ['hairpin', 0.35], ['span', 0.5], ['loop', 0.75]];
};

export const STYLES: Record<TrackStyle, StyleSpec> = {
  touge: {
    id: 'touge', label: 'Descida de serra estreita, mão dupla (como a Tsukimi)',
    profile: { roadHalfWidth: 5.6, shoulderHalfWidth: 6.3, edgeLineOffset: 5.3, railOffset: 6.9, gradeShare: 1 },
    lanes: [-2.7, 2.7], transition: 30, radiusScale: 1, minRadius: 44, clearance: 58, maxDrift: 150,
    stageLength: [3000, 3400], stages: 4,
    weights: { esses: 3, sBend: 3, hairpin: 2.4, sweeper: 2, lobe: 1, wavy: 1.4, chicane: 0.6, doubleHairpin: 0.7 },
    recipe: downhillRecipe,
    elevation: { kind: 'downhill', top: [480, 640], fall: [0.03, 0.065], rough: [0.022, 0.014, 0.009], bumpsPerKm: 0.6 },
    trafficScale: 0, timeScale: { start: 0.82, bonus: 0.95 }, envelope: ENVELOPE, flowLabel: 'DESCIDA',
  },
  mountain: {
    id: 'mountain', label: 'Descida de serra larga, quatro faixas e acidentada (como a Hanafubuki)',
    profile: { roadHalfWidth: 7.2, shoulderHalfWidth: 7.9, edgeLineOffset: 6.95, railOffset: 8.5, gradeShare: 1 },
    lanes: [-5.25, -1.75, 1.75, 5.25], transition: 30, radiusScale: 1, minRadius: 46, clearance: 61, maxDrift: 150,
    stageLength: [3000, 3400], stages: 4,
    weights: { esses: 2.6, sBend: 3, sweeper: 2.6, hairpin: 1.6, lobe: 1.2, wavy: 1.6, chicane: 0.5, doubleHairpin: 0.6 },
    recipe: downhillRecipe,
    elevation: { kind: 'downhill', top: [600, 720], fall: [0.03, 0.065], rough: [0.026, 0.018, 0.01], bumpsPerKm: 2.1 },
    trafficScale: 0, timeScale: { start: 0.82, bonus: 0.95 }, envelope: ENVELOPE, flowLabel: 'DESCIDA',
  },
  coast: {
    id: 'coast', label: 'Estrada costeira rápida, quatro faixas (como a Costa Rossa)',
    profile: { roadHalfWidth: 8.2, shoulderHalfWidth: 9.1, edgeLineOffset: 7.91, railOffset: 9.6 },
    lanes: [-6.15, -2.05, 2.05, 6.15], transition: 48, radiusScale: 1.6, minRadius: 140, clearance: 64, maxDrift: 110,
    stageLength: [3000, 3600], stages: 5,
    weights: { sweeper: 4, straight: 2, sBend: 1.6, lobe: 1.2, esses: 0.6, chicane: 0.3, wavy: 0.8 },
    recipe: (stage, stages) => (stage === 0 ? [['straight', 0.1]] : stage === Math.floor(stages / 2) ? [['lobe', 0.3], ['esses', 0.6]] : [['sweeper', 0.3]]),
    elevation: { kind: 'rolling', rough: [4.5, 1.8, 0.6], bumpsPerKm: 0 },
    trafficScale: 1, timeScale: { start: 1, bonus: 1 }, envelope: { ...ENVELOPE, top: 80 }, flowLabel: 'MÃO ÚNICA',
  },
  city: {
    id: 'city', label: 'Via expressa de cidade à noite, com pontes (como Midnight Miami)',
    profile: { roadHalfWidth: 8.2, shoulderHalfWidth: 9.1, edgeLineOffset: 7.91, railOffset: 9.6 },
    lanes: [-6.15, -2.05, 2.05, 6.15], transition: 60, radiusScale: 1.4, minRadius: 200, clearance: 64, maxDrift: 110,
    stageLength: [3000, 3400], stages: 5,
    weights: { expressway: 3, sweeper: 3, straight: 2.6, sBend: 1, chicane: 0.3 },
    recipe: () => [['expressway', 0.4]],
    elevation: { kind: 'city', rough: [0.6, 0, 0], bumpsPerKm: 0.25 },
    trafficScale: 1, timeScale: { start: 0.95, bonus: 0.9 }, envelope: { ...ENVELOPE, top: 80 }, flowLabel: 'MÃO ÚNICA',
  },
  highway: {
    id: 'highway', label: 'Reta de arrancada de seis faixas (como a Neon Highway)',
    profile: { roadHalfWidth: 12.2, shoulderHalfWidth: 13.4, edgeLineOffset: 11.85, railOffset: 14 },
    lanes: [-9.75, -5.85, -1.95, 1.95, 5.85, 9.75], transition: 60, radiusScale: 1, minRadius: 1e9, clearance: 0, maxDrift: 0,
    stageLength: [3000, 3000], stages: 4,
    weights: {}, recipe: () => [],
    elevation: { kind: 'flat', rough: [0.5, 0, 0], bumpsPerKm: 0.1 },
    trafficScale: 1, timeScale: { start: 1, bonus: 1 }, envelope: { ...ENVELOPE, top: 95, lateral: 30 }, flowLabel: 'MÃO ÚNICA',
  },
  bridge: {
    id: 'bridge', label: 'Pontes altas sobre o mar, quatro faixas, laços circulares e curvas fechadas (R287)',
    profile: { roadHalfWidth: 7.2, shoulderHalfWidth: 7.9, edgeLineOffset: 6.95, railOffset: 8.5, gradeShare: 1 },
    lanes: [-5.25, -1.75, 1.75, 5.25], transition: 30, radiusScale: 1, minRadius: 46, clearance: 61, maxDrift: 160,
    stageLength: [3100, 3400], stages: 4,
    weights: { loop: 2.4, snake: 2.4, hairpin: 2.2, esses: 1.4, sBend: 1.2, doubleHairpin: 1.2, chicane: 0.8, wavy: 0.4, sweeper: 0.4 },
    recipe: bridgeRecipe,
    elevation: { kind: 'bridge', deck: 30, spanRise: [14, 22], islandDrop: [13, 17], rough: [1.2, 0, 0], bumpsPerKm: 0 },
    trafficScale: 0, timeScale: { start: 0.82, bonus: 0.95 }, envelope: ENVELOPE, flowLabel: 'PONTES',
  },
  underground: {
    id: 'underground', label: 'Via expressa subterrânea de três faixas, um túnel quase sem fim: retas longas e trechos curtos acidentados (R305)',
    profile: { roadHalfWidth: 6.2, shoulderHalfWidth: 7.2, edgeLineOffset: 5.9, railOffset: 7.6, gradeShare: 1 },
    lanes: [-3.6, 0, 3.6], transition: 36, radiusScale: 1, minRadius: 160, clearance: 60, maxDrift: 120,
    stageLength: [3200, 3600], stages: 4,
    weights: { tube: 3.2, kink: 1, sweeper: 0.4 },
    // Every stage opens on a long run of tube, has its rough section near the middle and runs long again after it.
    recipe: (stage, stages) => (stage === stages - 1 ? [['tube', 0], ['kink', 0.38]] : [['tube', 0], ['kink', 0.42], ['tube', 0.5]]),
    elevation: { kind: 'underground', depth: -14, riverDip: [8, 12], jolt: [2.2, 3.6], rough: [0.5, 0, 0], bumpsPerKm: 0 },
    trafficScale: 1, timeScale: { start: 1, bonus: 1 }, envelope: { ...ENVELOPE, top: 92 }, flowLabel: 'MÃO ÚNICA',
  },
  /**
   * R357: a straight avenue of an American city under an elevated train line, at night. Four lanes, almost flat, long
   * runs of 0.9-1.5 km (`tube`: a straight bearing off a few degrees) with one gentle sweeper per stage to drift
   * (R 290-490 m) and now and then a shorter straight; nothing tight, no climbs.
   */
  elevated: {
    id: 'elevated', label: 'Avenida reta de cidade americana sob a linha de trem elevada, quatro faixas, poucas curvas e quase plana (R357)',
    profile: { roadHalfWidth: 8.2, shoulderHalfWidth: 9.1, edgeLineOffset: 7.91, railOffset: 9.6 },
    lanes: [-6.15, -2.05, 2.05, 6.15], transition: 60, radiusScale: 1.3, minRadius: 280, clearance: 64, maxDrift: 70,
    stageLength: [3200, 3400], stages: 4,
    weights: { tube: 3, straight: 1.2, sweeper: 0.6 },
    recipe: () => [['tube', 0], ['sweeper', 0.45], ['tube', 0.55]],
    elevation: { kind: 'flat', rough: [0.3, 0, 0], bumpsPerKm: 0 },
    trafficScale: 1, timeScale: { start: 1, bonus: 1 }, envelope: { ...ENVELOPE, top: 88 }, flowLabel: 'MÃO DUPLA',
  },
};

/**
 * Underground (R305): where the road runs under the street, and how it dives in and climbs out: the start line in
 * an open cut a metre down, the portal where the road is half its depth down (the crown under the street), and the
 * goal climbing back out into the open.
 */
export const UNDERGROUND_RAMP = { inFrom: -100, inTo: 500, outFrom: 450, outTo: -100 };

/** How far down the underground road runs at `distance` (0 at the street … 1 at its full depth). */
export function undergroundDepth(distance: number, length: number): number {
  return smoothstep(UNDERGROUND_RAMP.inFrom, UNDERGROUND_RAMP.inTo, distance) * (1 - smoothstep(length - UNDERGROUND_RAMP.outFrom, length - UNDERGROUND_RAMP.outTo, distance));
}

// ------------------------------------------------------------------ plan

export interface StagePlan { id: string; name: string; jp: string; start: number; end: number; length: number; motifs: string[] }
export interface PieceGroup { stage: number; motif: string; pieces: Piece[] }
export interface ElevationPlan {
  kind: ElevationStyle['kind'];
  top: number;
  /** Average fall of each stage (downhill). */
  fall: number[];
  rough: readonly [number, number, number];
  /** Course distance, height (m, + crest / − dip or a bridge) and half-width (m). */
  bumps: [at: number, height: number, half: number][];
  /** A raised section: from, to, height (rolling climbs, the city's elevated expressway). */
  rises: [from: number, to: number, height: number][];
  base: number;
}
export interface TrackPlan {
  id: string;
  style: TrackStyle;
  seed: number;
  /** The seed the layout came from (a seed that cannot be laid out moves on to the next). */
  usedSeed: number;
  /** Seeds tried before it, and why each could not be laid out. */
  skipped: { seed: number; reason: string }[];
  stages: StagePlan[];
  length: number;
  groups: PieceGroup[];
  pieces: Piece[];
  profile: RoadProfile;
  lanes: readonly number[];
  transition: number;
  elevation: ElevationPlan;
}

export interface GenerateOptions {
  id?: string;
  style?: TrackStyle;
  seed?: number;
  stages?: number;
  /** Length of each stage (m); default: the style's range, at random. */
  stageLength?: number;
  names?: readonly string[];
}

const roundPiece = ([straight, radius, degrees]: Piece, minRadius: number): Piece =>
  [Math.max(5, Math.round(straight / 5) * 5), Math.max(Math.ceil(minRadius), Math.round(radius)), Math.round(degrees)];
const turnOf = (pieces: readonly Piece[]) => pieces.reduce((sum, piece) => sum + piece[2], 0);
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

interface Cursor { x: number; z: number; h: number; s: number }

/** Points every STEP m along pieces laid from `from` (headings as pieceHeading: right turns lower the heading). */
function lay(pieces: readonly Piece[], from: Cursor): { points: Cursor[]; end: Cursor } {
  const points: Cursor[] = [];
  let { x, z, h, s } = from;
  for (const [straight, radius, degrees] of pieces) {
    const n = Math.max(1, Math.ceil(straight / STEP));
    for (let i = 0; i < n; i++) { const ds = straight / n; x += Math.sin(h) * ds; z += Math.cos(h) * ds; s += ds; points.push({ x, z, h, s }); }
    const length = radius * Math.abs(degrees) * DEG;
    const m = Math.max(1, Math.ceil(length / STEP));
    const dh = -(degrees * DEG) / m;
    for (let i = 0; i < m; i++) {
      const ds = length / m;
      const mid = h + dh / 2;
      x += Math.sin(mid) * ds; z += Math.cos(mid) * ds; h += dh; s += ds;
      points.push({ x, z, h, s });
    }
  }
  return { points, end: { x, z, h, s } };
}

/** Spatial hash of the points laid so far, for the clearance test. */
class Field {
  private cells = new Map<string, Cursor[]>();
  constructor(private size: number) {}
  private key(x: number, z: number) { return `${Math.floor(x / this.size)},${Math.floor(z / this.size)}`; }
  add(points: readonly Cursor[]) { for (const p of points) { const k = this.key(p.x, p.z); const list = this.cells.get(k); if (list) list.push(p); else this.cells.set(k, [p]); } }
  remove(fromS: number) { for (const [k, list] of this.cells) { const kept = list.filter(p => p.s < fromS); if (kept.length) this.cells.set(k, kept); else this.cells.delete(k); } }
  /** The first point closer than `clearance` that is not a neighbour along the road. */
  clash(p: Cursor, clearance: number, neighbour = NEIGHBOUR): Cursor | null {
    const cx = Math.floor(p.x / this.size);
    const cz = Math.floor(p.z / this.size);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const q of this.cells.get(`${cx + i},${cz + j}`) ?? []) {
        if (Math.abs(p.s - q.s) < neighbour) continue;
        if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 < clearance * clearance) return q;
      }
    }
    return null;
  }
}

function pickMotif(r: Rng, weights: Partial<Record<MotifName, number>>): MotifName {
  const entries = Object.entries(weights) as [MotifName, number][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = r.next() * total;
  for (const [name, w] of entries) { roll -= w; if (roll <= 0) return name; }
  return entries[entries.length - 1][0];
}

class LayoutError extends Error {}

function layout(spec: StyleSpec, stages: StagePlan[], r: Rng): PieceGroup[] {
  const groups: PieceGroup[] = [];
  const field = new Field(Math.max(10, spec.clearance));
  let cursor: Cursor = { x: 0, z: -LEAD_IN, h: 0, s: -LEAD_IN };
  const scale = (pieces: Piece[]) => pieces.map(([a, radius, c]) => roundPiece([a, radius * spec.radiusScale, c], spec.minRadius));
  const length = stages[stages.length - 1].end;

  /** Lay `pieces` if they keep clear of the road so far and of the drift limit. */
  const tryPlace = (pieces: Piece[], stage: number, motif: string): boolean => {
    const { points, end } = lay(pieces, cursor);
    if (Math.abs(wrap(end.h)) > spec.maxDrift * DEG + 1e-9) return false;
    if (spec.clearance > 0) {
      const local = new Field(Math.max(10, spec.clearance));
      for (const p of points) {
        if (field.clash(p, spec.clearance) || local.clash(p, spec.clearance)) return false;
        local.add([p]);
      }
    }
    field.add(points);
    groups.push({ stage, motif, pieces });
    cursor = end;
    return true;
  };
  const undo = () => {
    const last = groups.pop();
    if (!last) throw new LayoutError('nothing to undo');
    const start = groups.length ? lay(groups.flatMap(g => g.pieces), { x: 0, z: -LEAD_IN, h: 0, s: -LEAD_IN }).end : { x: 0, z: -LEAD_IN, h: 0, s: -LEAD_IN };
    field.remove(start.s + 1e-6);
    cursor = start;
    return last;
  };
  /** A motif in whichever direction keeps the road nearer its general heading (most of the time). */
  const draw = (name: MotifName): Piece[] => {
    const d: Dir = r.dir();
    const a = scale(MOTIFS[name](r, d));
    const b = a.map(([s, radius, deg]) => [s, radius, -deg] as Piece);
    const headA = Math.abs(wrap(cursor.h - turnOf(a) * DEG));
    const headB = Math.abs(wrap(cursor.h - turnOf(b) * DEG));
    return (headA <= headB) === r.chance(0.72) ? a : b;
  };

  // Lead-in: the first straight runs LEAD_IN m before the start line, then a long gentle bend.
  const lead = scale([[LEAD_IN + r.range(120, 200), r.range(260, 340), r.dir() * r.range(12, 24)]]);
  if (spec.id === 'highway') {
    groups.push({ stage: 0, motif: 'straight', pieces: [[LEAD_IN + length + 900, 1e6, 0]] });
    return groups;
  }
  if (!tryPlace(lead, 0, 'lead')) throw new LayoutError('lead-in');

  let guard = 0;
  /** Drop the last motif (never the lead-in); a required motif of stage `k` goes back on its list. */
  const drop = (k: number, required: [MotifName, number][]) => {
    if (groups.length <= 1) throw new LayoutError('stuck at the start');
    const dropped = undo();
    const back = spec.recipe(dropped.stage, stages.length).find(([m]) => m === dropped.motif);
    if (back && dropped.stage === k && !required.some(([m]) => m === dropped.motif)) required.unshift([back[0], back[1]]);
  };
  /** Free motifs, and the required ones once their share of the stage comes up, until the cursor reaches `until`. */
  const fill = (k: number, until: number, required: [MotifName, number][], limit = Infinity) => {
    const stage = stages[k];
    while (cursor.s < until) {
      if (++guard > 6000) throw new LayoutError('too many attempts');
      const progress = (cursor.s - stage.start) / stage.length;
      const due = required.length && required[0][1] <= progress ? required[0][0] : null;
      let placed = false;
      for (let attempt = 0; attempt < 14 && !placed; attempt++) {
        const name = due ?? pickMotif(r, spec.weights);
        const pieces = draw(name);
        // On the last stage nothing may run past `limit`: the finish needs its straight.
        if (cursor.s + piecesLength(pieces) > limit) continue;
        placed = tryPlace(pieces, k, name);
        if (placed && due) required.shift();
      }
      // Back off: drop the last motif and try again from there.
      if (!placed) drop(k, required);
    }
  };
  /** The required motifs still waiting (a stage that ran out before their turn lays them now). */
  const placeRequired = (k: number, required: [MotifName, number][]) => {
    while (required.length) {
      let placed = false;
      for (let attempt = 0; attempt < 20 && !placed; attempt++) placed = tryPlace(draw(required[0][0]), k, required[0][0]);
      if (!placed) return false;
      required.shift();
    }
    return true;
  };

  for (let k = 0; k < stages.length; k++) {
    const stage = stages[k];
    const required = spec.recipe(k, stages.length).map(([m, at]) => [m, at] as [MotifName, number]);
    if (k < stages.length - 1) {
      for (let tries = 0; ; tries++) {
        if (tries > 12) throw new LayoutError(`no room for the ${required[0]?.[0]} of stage ${k + 1}`);
        fill(k, stage.end - 40, required);
        if (placeRequired(k, required)) break;
        for (let i = 0; i < 2 && groups[groups.length - 1].stage === k && groups.length > 1; i++) drop(k, required);
      }
      continue;
    }
    // The last stage: its motifs, then the run to the finish (a long bend, then a straight past the line and on for
    // the run-out). Without room for it, the last motifs are laid again another way.
    for (let tries = 0; ; tries++) {
      if (tries > 16) throw new LayoutError('no room for the finish');
      fill(k, stage.end - 520, required, stage.end - 160);
      if (placeRequired(k, required)) {
        const mark = groups.length;
        // A last gentle bend when there is room, then the straight: the finish line at least 100 m past the bend.
        const gap = stage.end - cursor.s;
        let bend = gap < 460;
        for (let attempt = 0; attempt < 12 && !bend; attempt++) {
          bend = tryPlace(scale([[r.range(40, Math.min(250, gap - 400)), r.range(300, 450), r.dir() * r.range(12, 24)]]), k, 'finish');
        }
        if (bend && cursor.s <= stage.end - 100) {
          const run = stage.end - cursor.s + 200;
          for (let attempt = 0; attempt < 6; attempt++) {
            if (tryPlace(scale([[run, r.range(380, 600), r.dir() * r.range(6, 20)]]), k, 'finish')) return groups;
          }
        }
        while (groups.length > mark) undo();
      }
      for (let i = 0; i < 3 && groups[groups.length - 1].stage === k && groups.length > 1; i++) drop(k, required);
    }
  }
  return groups;
}

function planElevation(spec: StyleSpec, stages: StagePlan[], groups: PieceGroup[], r: Rng): ElevationPlan {
  const style = spec.elevation;
  const length = stages[stages.length - 1].end;
  const bumps: [number, number, number][] = [];
  const rises: [number, number, number][] = [];
  const fall: number[] = [];
  let top = 0;
  let base = 0;
  if (style.kind === 'downhill') {
    top = Math.round(r.range(...style.top!));
    for (let k = 0; k < stages.length; k++) {
      const steep = groups.some(g => g.stage === k && (g.motif === 'ladder' || g.motif === 'doubleHairpin'));
      const [lo, hi] = style.fall!;
      fall.push(+(k === 0 ? lo : steep ? r.range(hi - 0.006, hi) : r.range(lo + 0.012, hi - 0.012)).toFixed(3));
    }
    // The summit high enough for the whole descent to end above the valley floor (60 m or more).
    const descent = stages.reduce((sum, stage, k) => sum + fall[k] * stage.length, 0);
    top = Math.max(top, Math.ceil((descent + 60) / 10) * 10);
    const count = Math.round(style.bumpsPerKm * length / 1000);
    let sign = 1;
    for (let i = 0; i < count; i++) {
      const at = Math.round((300 + (length - 500) * (i + r.range(0.2, 0.8)) / count) / 10) * 10;
      bumps.push([at, +(sign * r.range(1.5, 2.8)).toFixed(1), Math.round(r.range(36, 46))]);
      sign = -sign;
    }
  } else if (style.kind === 'rolling') {
    base = 8;
    // One climb over the sea cliffs (a stage in the middle), like the coast's mountain section.
    const k = Math.max(1, Math.floor(stages.length / 2));
    rises.push([stages[k].start + 200, stages[k].end - 300, Math.round(r.range(30, 48))]);
  } else if (style.kind === 'city') {
    base = 3.2;
    const k = Math.max(1, Math.floor(stages.length / 2));
    rises.push([stages[k].start + 300, stages[k].end - 300, 11]);
    // Bridges on the longest straights.
    const lays = lay(groups.flatMap(g => g.pieces), { x: 0, z: -LEAD_IN, h: 0, s: -LEAD_IN });
    void lays;
    let s = -LEAD_IN;
    const straights: [number, number][] = [];
    for (const [straight, radius, degrees] of groups.flatMap(g => g.pieces)) { if (straight > 300 && s > 400 && s + straight < length - 300) straights.push([s, straight]); s += straight + radius * Math.abs(degrees) * DEG; }
    straights.sort((a, b) => b[1] - a[1]);
    for (const [from, run] of straights.slice(0, Math.max(1, Math.round(style.bumpsPerKm * length / 1000)))) bumps.push([Math.round(from + run / 2), Math.round(r.range(7, 19)), Math.round(Math.min(run / 2.4, r.range(160, 420)))]);
  } else if (style.kind === 'bridge') {
    // The deck high over the sea, a hump over each main span (the shipping lane under it) and down onto the islands
    // where the tunnels go: the road on a flat sketch of itself finds them, as suggestTunnels does on the built one.
    base = style.deck!;
    let s = -LEAD_IN;
    for (const group of groups) {
      if (group.motif === 'span') {
        const straight = group.pieces[0][0];
        bumps.push([Math.round((s + straight / 2) / 10) * 10, Math.round(r.range(...style.spanRise!)), Math.round(Math.max(280, straight * 0.62))]);
      }
      s += piecesLength(group.pieces);
    }
    const pieces = groups.flatMap(g => g.pieces);
    const sketch = { stages, length, style: spec.id, groups, pieces, transition: spec.transition } as unknown as TrackPlan;
    const flat = createTrack({ heading: pieceHeading(-LEAD_IN, length + 900, pieces, spec.transition), elevation: () => 0, start: -LEAD_IN, end: length + 800, step: 2 });
    for (const tunnel of suggestTunnels(sketch, flat)) {
      const at = Math.round((tunnel.start + tunnel.end) / 20) * 10;
      // A hump too close to the island would make the grade too steep: the island wins, the hump goes.
      for (let i = bumps.length - 1; i >= 0; i--) if (Math.abs(bumps[i][0] - at) < 700) bumps.splice(i, 1);
      bumps.push([at, -Math.round(r.range(...style.islandDrop!)), 420]);
    }
    bumps.sort((a, b) => a[0] - b[0]);
  } else if (style.kind === 'underground') {
    // The tube under the street: each rough section drops, kicks up and drops again (the road dodging a foundation),
    // and on each middle stage the longest straight dives under a river and climbs back.
    base = style.depth!;
    const [lo, hi] = style.jolt!;
    const tubes: [from: number, run: number, stage: number][] = [];
    let s = -LEAD_IN;
    for (const group of groups) {
      const run = piecesLength(group.pieces);
      if (group.motif === 'kink') {
        bumps.push([Math.round((s + group.pieces[0][0] * 0.6) / 10) * 10, -+r.range(lo, hi).toFixed(1), Math.round(r.range(40, 55))]);
        bumps.push([Math.round((s + run * 0.55) / 10) * 10, +(r.range(lo, hi) * 0.8).toFixed(1), Math.round(r.range(38, 50))]);
        bumps.push([Math.round((s + run + 40) / 10) * 10, -+(r.range(lo, hi) * 0.7).toFixed(1), Math.round(r.range(36, 48))]);
      }
      if (group.motif === 'tube' && s > 900 && s + group.pieces[0][0] < length - 900) tubes.push([s, group.pieces[0][0], group.stage]);
      s += run;
    }
    // The river dip in the middle of the straight's run inside the stage, away from its checkpoint lines.
    for (let k = 1; k < stages.length - 1; k++) {
      const inside = (tube: [number, number, number]): [number, number] => [Math.max(tube[0], stages[k].start + 350), Math.min(tube[0] + tube[1], stages[k].end - 350)];
      const longest = tubes.filter(tube => tube[2] === k).map(inside).filter(([a, b]) => b - a > 500).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0];
      if (longest) bumps.push([Math.round((longest[0] + longest[1]) / 20) * 10, -Math.round(r.range(...style.riverDip!)), Math.round(Math.min((longest[1] - longest[0]) / 2.6, r.range(260, 340)))]);
    }
    bumps.sort((a, b) => a[0] - b[0]);
  } else {
    base = 4;
    // The highway's harbour bridge; R357: none on a style without bumps (the flat avenue under the elevated line).
    if (style.bumpsPerKm > 0) bumps.push([Math.round(length * 0.45), 20, 500]);
  }
  return { kind: style.kind, top, fall, rough: style.rough, bumps, rises, base };
}

const DEFAULT_NAMES = ['Trecho 1', 'Trecho 2', 'Trecho 3', 'Trecho 4', 'Trecho 5', 'Trecho 6', 'Trecho 7', 'Trecho 8'];
const JP_NUMBERS = ['一', '二', '三', '四', '五', '六', '七', '八'];

/** Lay out a base track. Throws if no seed from `seed` to `seed + 40` can be laid out. */
export function generateTrack(options: GenerateOptions = {}): TrackPlan {
  const style = options.style ?? 'mountain';
  const spec = STYLES[style];
  if (!spec) throw new Error(`unknown style ${style}; styles: ${Object.keys(STYLES).join(', ')}`);
  const seed = options.seed ?? 1;
  const count = options.stages ?? spec.stages;
  const skipped: { seed: number; reason: string }[] = [];
  for (let used = seed; used < seed + 40; used++) {
    const r = createRng(used * 2654435761);
    let start = 0;
    const stages: StagePlan[] = Array.from({ length: count }, (_, k) => {
      const length = Math.round((options.stageLength ?? r.range(...spec.stageLength)) / 100) * 100;
      const stage = { id: `stage${k + 1}`, name: options.names?.[k] ?? DEFAULT_NAMES[k] ?? `Trecho ${k + 1}`, jp: `第${JP_NUMBERS[k] ?? k + 1}区間`, start, end: start + length, length, motifs: [] as string[] };
      start += length;
      return stage;
    });
    let groups: PieceGroup[];
    try { groups = layout(spec, stages, r); } catch (error) { if (error instanceof LayoutError) { skipped.push({ seed: used, reason: error.message }); continue; } throw error; }
    for (const group of groups) if (group.motif !== 'finish' && group.motif !== 'lead') stages[group.stage].motifs.push(group.motif);
    const length = stages[stages.length - 1].end;
    const plan: TrackPlan = {
      id: options.id ?? `${style}-${seed}`, style, seed, usedSeed: used, skipped, stages, length, groups,
      pieces: groups.flatMap(group => group.pieces),
      profile: { ...spec.profile, length }, lanes: spec.lanes, transition: spec.transition,
      elevation: planElevation(spec, stages, groups, r),
    };
    // The built road is smoothed by the curvature filter: one that comes too close to itself goes to the next seed.
    const issues = clearanceIssues(plan);
    if (issues.length) { skipped.push({ seed: used, reason: `built road ${issues[0].distance} m from itself at ${issues[0].from}/${issues[0].to} m` }); continue; }
    return plan;
  }
  throw new Error(`no layout for style ${style} from seed ${seed} to ${seed + 39}`);
}

// ------------------------------------------------------------------ the plan as the game would build it

/** Elevation function of a plan: the same formulas the generated circuits.ts code uses. */
export function elevationOf(plan: TrackPlan): (distance: number) => number {
  const e = plan.elevation;
  const length = plan.length;
  const bumps = (distance: number) => e.bumps.reduce((sum, [at, height, half]) => sum + height * Math.exp(-(((distance - at) / half) ** 2)), 0);
  if (e.kind === 'downhill') {
    const grade = (distance: number) => {
      let base = e.fall[0];
      for (let i = 1; i < plan.stages.length; i++) {
        const at = plan.stages[i].start;
        base += (e.fall[i] - e.fall[i - 1]) * smoothstep(at - 160, at + 160, distance);
      }
      const rough = e.rough[0] * Math.sin(distance / 85 + 0.7) + e.rough[1] * Math.sin(distance / 33 + 1.3) + e.rough[2] * Math.sin(distance / 19 + 0.4);
      return -(base + rough) * smoothstep(-60, 240, distance) * (1 - smoothstep(length + 40, length + 260, distance));
    };
    const flow = gradeElevation(-LEAD_IN, length + 900, e.top, grade);
    return distance => flow(distance) + bumps(distance);
  }
  const rises = (distance: number) => e.rises.reduce((sum, [from, to, height]) => sum + height * smoothstep(from - 600, from + 600, distance) * (1 - smoothstep(to - 600, to + 600, distance)), 0);
  if (e.kind === 'rolling') {
    return distance => {
      const rolling = e.base + e.rough[0] * Math.sin(distance / 620) + e.rough[1] * Math.sin(distance / 195);
      return e.base + (rolling - e.base) * smoothstep(100, 700, distance) + rises(distance) + bumps(distance);
    };
  }
  if (e.kind === 'underground') {
    // Down into the tube past the start line, the jolts and the river dips, a slight swell, and back up to the goal.
    return distance => e.base * undergroundDepth(distance, length) + bumps(distance)
      + e.rough[0] * Math.sin(distance / 210) * smoothstep(600, 1000, distance) * (1 - smoothstep(length - 1000, length - 600, distance));
  }
  // city, flat and bridge: a base level, raised sections and humps (bridges) or dips (islands), a gentle swell.
  return distance => e.base + rises(distance) + bumps(distance) + e.rough[0] * Math.sin(distance / 210) * smoothstep(500, 900, distance);
}

/** The centreline the game would build from the plan (pieceHeading + createTrack, as circuits.ts does). */
export function trackOf(plan: TrackPlan): Track {
  return createTrack({
    heading: plan.style === 'highway' ? () => 0 : pieceHeading(-LEAD_IN, plan.length + 900, plan.pieces, plan.transition),
    elevation: elevationOf(plan),
    start: -LEAD_IN, end: plan.length + 800, step: 2,
  });
}

// ------------------------------------------------------------------ checks and numbers

export interface Clearance { from: number; to: number; distance: number }

/** Passes of the built road that break the game's rule (PASS_RULE; none in a good layout). */
export function clearanceIssues(plan: TrackPlan, track = trackOf(plan)): Clearance[] {
  if (plan.style === 'highway') return [];
  const limit = plan.profile.railOffset * 2 + PASS_RULE.margin;
  const sample = createFlatSample();
  const points: Cursor[] = [];
  for (let s = 0; s <= plan.length; s += 10) { track.sampleInto(s, sample); points.push({ x: sample.x, z: sample.z, h: sample.heading, s }); }
  const field = new Field(limit);
  const issues: Clearance[] = [];
  for (const p of points) {
    const q = field.clash(p, limit, PASS_RULE.along);
    if (q && !issues.some(issue => Math.abs(issue.from - q.s) < 200 && Math.abs(issue.to - p.s) < 200)) issues.push({ from: Math.round(q.s), to: Math.round(p.s), distance: +Math.hypot(p.x - q.x, p.z - q.z).toFixed(1) });
    field.add([p]);
  }
  return issues;
}

/** Closest pass of the built road under the game's rule (m). */
export function closestPass(plan: TrackPlan, track = trackOf(plan)): number {
  if (plan.style === 'highway') return Infinity;
  const sample = createFlatSample();
  const points: { x: number; z: number; s: number }[] = [];
  for (let s = 0; s <= plan.length; s += 20) { track.sampleInto(s, sample); points.push({ x: sample.x, z: sample.z, s }); }
  let gap = Infinity;
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
    if (points[j].s - points[i].s < PASS_RULE.along) continue;
    gap = Math.min(gap, Math.hypot(points[i].x - points[j].x, points[i].z - points[j].z));
  }
  return gap;
}

export interface RunEstimate { total: number; stages: number[]; speed: Float64Array; step: number }

/** Lap time of a point mass on the built road: cornering, braking and engine budgets, gravity along the grade. */
export function speedEnvelope(track: Track, stages: readonly { start: number; end: number }[], envelope: Envelope = ENVELOPE, gradeShare = 1): RunEstimate {
  const step = 2;
  const end = stages[stages.length - 1].end;
  const n = Math.floor(end / step) + 1;
  const limit = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const kappa = Math.abs(track.curvature(i * step));
    limit[i] = Math.min(envelope.top, Math.sqrt(envelope.lateral / Math.max(kappa, 1e-6)));
  }
  const g = 9.81 * gradeShare;
  for (let i = n - 2; i >= 0; i--) {
    const decel = envelope.brake - g * track.grade(i * step);
    limit[i] = Math.min(limit[i], Math.sqrt(limit[i + 1] ** 2 + 2 * Math.max(1, decel) * step));
  }
  const speed = new Float64Array(n);
  speed[0] = 0;
  for (let i = 1; i < n; i++) {
    const v = speed[i - 1];
    const accel = envelope.accel * Math.max(0.05, 1 - v / envelope.top) - g * track.grade(i * step);
    speed[i] = Math.min(limit[i], Math.sqrt(Math.max(0, v * v + 2 * accel * step)));
  }
  const times = stages.map(() => 0);
  let k = 0;
  for (let i = 1; i < n; i++) {
    const s = i * step;
    while (k < stages.length - 1 && s > stages[k].end) k++;
    times[k] += step / Math.max(1, (speed[i] + speed[i - 1]) / 2);
  }
  return { total: +times.reduce((a, b) => a + b, 0).toFixed(1), stages: times.map(t => +t.toFixed(1)), speed, step };
}

export type CourseLevel = 'free' | 'easy' | 'normal' | 'hard' | 'expert';
export interface Clock { start: number; bonus: number }
/** A course's clock: the values for the circuit's CourseVariant, and what the player gets (× the circuit's timeScale). */
export interface SuggestedClock extends Clock { play: Clock }

/** The circuit whose clock margins a new course starts from. */
const CLOCK_REFERENCE: CircuitId = 'forja-solar';

const marginCache = new Map<TrackStyle, Record<CourseLevel, { margin: number; startShare: number }>>();

/**
 * How much clock the reference circuit gives over its own estimate, level by level, as the player gets it: the whole
 * run (start + every bonus) over the estimated run, and the start over that share of the first stage. Read from the
 * game's courses each time, so the suggestions follow when the circuits' clocks are tuned. The Hanafubuki pass gives
 * from about 1.7× on the free run to 1.17× on the expert one (R276).
 */
export function clockMargins(style: TrackStyle): Record<CourseLevel, { margin: number; startShare: number }> {
  const cached = marginCache.get(style);
  if (cached) return cached;
  const circuit = getCircuit(CLOCK_REFERENCE);
  const estimate = speedEnvelope(circuit.track(), circuit.stages, STYLES[style].envelope, circuit.profile.gradeShare ?? 0);
  const out = {} as Record<CourseLevel, { margin: number; startShare: number }>;
  for (const course of circuitCourses(circuit)) {
    const clock = circuitTime(circuit, course.time);
    const margin = (clock.start + (circuit.stages.length - 1) * clock.bonus) / estimate.total;
    out[course.id as CourseLevel] = { margin: +margin.toFixed(3), startShare: +(clock.start / (margin * estimate.stages[0])).toFixed(3) };
  }
  marginCache.set(style, out);
  return out;
}

/** Start time and checkpoint bonus per course level, with the reference circuit's margins over the estimate. */
export function suggestClocks(stageTimes: readonly number[], style: TrackStyle): Record<CourseLevel, SuggestedClock> {
  const total = stageTimes.reduce((a, b) => a + b, 0);
  const scale = STYLES[style].timeScale;
  const out = {} as Record<CourseLevel, SuggestedClock>;
  for (const [level, { margin, startShare }] of Object.entries(clockMargins(style)) as [CourseLevel, { margin: number; startShare: number }][]) {
    const start = Math.round(startShare * margin * stageTimes[0]);
    const bonus = stageTimes.length > 1 ? Math.round((margin * total - start) / (stageTimes.length - 1)) : 0;
    out[level] = { start: Math.round(start / scale.start), bonus: Math.round(bonus / scale.bonus), play: { start, bonus } };
  }
  return out;
}

/** Course distances of the straight of every main span (bridge style). */
export function spanRanges(plan: Pick<TrackPlan, 'groups'>): [from: number, to: number][] {
  const out: [number, number][] = [];
  let s = -LEAD_IN;
  for (const group of plan.groups ?? []) {
    if (group.motif === 'span') out.push([s, s + group.pieces[0][0]]);
    s += piecesLength(group.pieces);
  }
  return out;
}

/**
 * Where a tunnel fits (each circuit has two, one near 40% of the run and one near 85%): a stretch without tight bends,
 * away from the stage lines. The existing tunnels hold bends down to R 110 m (Tsukimi) and R 150 m (Hanafubuki), so
 * the search starts with R 300 m and relaxes to R 110 m before giving up.
 */
export function suggestTunnels(plan: TrackPlan, track = trackOf(plan), count = 2): { start: number; end: number }[] {
  // Underground (R305): one tube from the portal past the start line to the one before the goal, where the road is
  // half its depth down (deep enough for the crown to pass under the street).
  if (plan.elevation?.kind === 'underground') {
    const deep = plan.elevation.base / 2;
    let start = 0;
    while (start < plan.length && track.elevation(start) > deep) start += 10;
    let end = plan.length;
    while (end > start && track.elevation(end) > deep) end -= 10;
    return [{ start, end }];
  }
  const lines = [0, ...plan.stages.map(stage => stage.end)];
  // Not on a main span (a tunnel on a bridge), nor so near one that the island under it steepens the span's ramps.
  const spans = spanRanges(plan);
  const span = plan.style === 'mountain' || plan.style === 'touge' || plan.style === 'bridge' ? 360 : 450;
  const tightest = (from: number) => { let bend = 0; for (let d = from; d <= from + span; d += 10) bend = Math.max(bend, Math.abs(track.curvature(d))); return bend; };
  const candidates: { start: number; bend: number }[] = [];
  for (let s = 600; s < plan.length - 800; s += 20) {
    if (lines.some(line => line > s - 250 && line < s + span + 250)) continue;
    if (spans.some(([from, to]) => s + span > from - 650 && s < to + 650)) continue;
    candidates.push({ start: s, bend: tightest(s) });
  }
  const picked: { start: number; end: number }[] = [];
  const shares = count === 2 ? [0.4, 0.85] : Array.from({ length: count }, (_, i) => (i + 1) / (count + 1));
  for (const share of shares) {
    const target = plan.length * share;
    for (const radius of [300, 200, 140, 110]) {
      const best = candidates
        .filter(c => c.bend < 1 / radius && Math.abs(c.start - target) < plan.length * 0.2 && !picked.some(p => Math.abs(p.start - c.start) < 1500))
        .sort((a, b) => Math.abs(a.start - target) - Math.abs(b.start - target))[0];
      if (best) { picked.push({ start: Math.round(best.start / 10) * 10, end: Math.round((best.start + span) / 10) * 10 }); break; }
    }
  }
  return picked.sort((a, b) => a.start - b.start);
}

export interface TrackStats {
  length: number;
  pieces: number;
  hairpins: number[];
  /** Circular areas (loop motifs) per stage. */
  loops: number[];
  minRadius: number;
  /** Tightest radius of the built road (the filter softens the pieces' arcs). */
  builtMinRadius: number;
  drop: number;
  stageDrops: number[];
  /** Steepest grade of the built road (%). */
  maxGrade: number;
  estimate: RunEstimate;
  clocks: Record<CourseLevel, SuggestedClock>;
  clearance: Clearance[];
  /** Closest pass under the game's rule (m) and the least it may be (2 × railOffset + 40). */
  closestPass: number;
  passLimit: number;
  tunnels: { start: number; end: number }[];
  extent: { width: number; depth: number };
}

export function statsOf(plan: TrackPlan): TrackStats {
  const track = trackOf(plan);
  const spec = STYLES[plan.style];
  // Hairpins: each one of a hairpin or a ladder, a double hairpin as one, and any other turn of 120° or more.
  const hairpins = plan.stages.map(() => 0);
  let s = -LEAD_IN;
  for (const group of plan.groups) {
    for (const [index, [straight, radius, degrees]] of group.pieces.entries()) {
      s += straight;
      const counts = group.motif === 'loop' ? false : group.motif === 'doubleHairpin' ? index === 0 : Math.abs(degrees) >= 120;
      if (counts) hairpins[Math.max(0, plan.stages.findIndex(stage => s < stage.end))] += 1;
      s += radius * Math.abs(degrees) * DEG;
    }
  }
  const loops = plan.stages.map((_, k) => plan.groups.filter(group => group.stage === k && group.motif === 'loop').length);
  let maxGrade = 0;
  for (let d = 0; d <= plan.length; d += 4) maxGrade = Math.max(maxGrade, Math.abs(track.grade(d)));
  let builtKappa = 0;
  for (let d = 0; d <= plan.length; d += 2) builtKappa = Math.max(builtKappa, Math.abs(track.curvature(d)));
  const sample = createFlatSample();
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let d = -LEAD_IN; d <= plan.length; d += 10) { track.sampleInto(d, sample); minX = Math.min(minX, sample.x); maxX = Math.max(maxX, sample.x); minZ = Math.min(minZ, sample.z); maxZ = Math.max(maxZ, sample.z); }
  const estimate = speedEnvelope(track, plan.stages, spec.envelope, plan.profile.gradeShare ?? 0);
  return {
    length: plan.length,
    pieces: plan.pieces.length,
    hairpins,
    loops,
    minRadius: Math.min(...plan.pieces.filter(p => p[2] !== 0).map(p => p[1])),
    builtMinRadius: builtKappa > 0 ? Math.round(1 / builtKappa) : Infinity,
    drop: +(track.elevation(0) - track.elevation(plan.length)).toFixed(1),
    stageDrops: plan.stages.map(stage => +(track.elevation(stage.start) - track.elevation(stage.end)).toFixed(1)),
    maxGrade: +(maxGrade * 100).toFixed(1),
    estimate,
    clocks: suggestClocks(estimate.stages, plan.style),
    clearance: clearanceIssues(plan, track),
    closestPass: +closestPass(plan, track).toFixed(1),
    passLimit: +(plan.profile.railOffset * 2 + PASS_RULE.margin).toFixed(1),
    tunnels: suggestTunnels(plan, track),
    extent: { width: Math.round(maxX - minX), depth: Math.round(maxZ - minZ) },
  };
}

export { piecesLength };
