import { installTracks } from './content/roads';
/** The playable circuit and the track, stages and course settings shared by each mode. */
import { content } from './content/catalog';
import { setStages, type Stage } from './stages';
import { COAST_PROFILE, setActiveTrack, type RoadProfile, type Track } from './track';
import { gradeElevation, smoothstep, stagesByLength, stagesOf, type Jump, type Piece } from './trackPieces';
import { setLanes } from './traffic';
import { COMMON } from './physics/handling';
import { COURSES, getCourse, variantCourse, type CourseConfig, type CourseVariant } from './courses';
import { setRoadObstacles, wagonCut, type RoadObstacle } from './obstacles';

import type { GrandPrixId } from './tracks/grandPrix';
import type { ExpresswayId } from './tracks/japanExpressways';
import { FORJA_SOLAR } from './tracks/forjaSolar';
import { REINO_VULCAO } from './tracks/reinoVulcao';
import { REINO_SELVA } from './tracks/reinoSelva';
import { REINO_NUVENS } from './tracks/reinoNuvens';
import { REINO_GELO } from './tracks/reinoGelo';

import { ARCADE_CIRCUITS, type ArcadeCircuitId } from './tracks/arcadeCircuits';
export type CircuitId = ArcadeCircuitId | ExpresswayId | GrandPrixId | 'c1-inner' | 'kasumi-expressway' | 'aonami-crossway' | 'autumn-ring-mini' | 'coast' | 'touge' | 'yukimine' | 'valbrume' | 'forja-solar' | 'reino-vulcao' | 'reino-selva' | 'reino-nuvens' | 'reino-gelo' | 'sakura' | 'kurotake' | 'shiosai' | 'miami' | 'highway' | 'underground' | 'ghostline';

export interface CircuitConfig {
  id: CircuitId;
  name: string;
  jp: string;
  /** Short tag on the circuit card. */
  tag: string;
  place: string;
  text: string;
  stages: readonly Stage[];
  profile: RoadProfile;
  /** Built on first use (the centreline tables take a few milliseconds). */
  track(): Track;
  /** Right-positive lane centres. */
  lanes: readonly number[];
  /** Multiplies the course's traffic count (a mountain pass has two lanes). */
  trafficScale: number;
  /** Multiplies the course's clock: seconds at the start and at each checkpoint. */
  timeScale: { start: number; bonus: number };
  /** Time of day of the circuit used in gameplay. */
  /** Start banner and finish banner texts. */
  startBanner: [string, string];
  finishBanner: [string, string];
  /** Course select backdrop: share of the race distance shown for each course card. */
  previewShare: readonly number[];
  /** Accent colour of the circuit card. */
  accent: string;
  /** Road tunnels (world/tunnels.ts draws them; the audio reverb follows `tunnelAt`). */
  tunnels: readonly Tunnel[];
  /** A hill over each tunnel (mountain roads); a city tunnel has only its portals. */
  tunnelHill: boolean;
  /**
   * The circuit's own take on some courses (names, traffic, clock), by course id; null: a course this circuit does not
   * run (R305: the underground expressway has four, one per traffic level).
   */
  courses?: Partial<Record<CourseConfig['id'], CourseVariant | null>>;
  /** A straight acceleration run: speed missions only (no drift missions). */
  straight?: boolean;
  /** World height of the sea under a skyway (R287): the circuit select shows how high the road runs over it. */
  seaLevel?: number;
  /**
   * Extreme speed in its tunnels (R305): this much more speed blur and speed lines once inside (0..1), on top of what
   * the tube's walls and lights already stream past.
   */
  tunnelRush?: number;
  /** Height of the street over an underground road (R305): the circuit card says how far under it the road runs. */
  streetLevel?: number;
  /** The HUD note when the car hits the side (R305: the tube has a wall, not a guardrail); default NO GUARD-RAIL. */
  wallNote?: string;
  /** Wagons standing on the road (R357): solid, the cars hit them and the rivals and the traffic go around them. */
  obstacles?: readonly RoadObstacle[];
  pointToPointOnly?: boolean;
  snowfall?: boolean;
  /** The entire road has a packed snow surface, including the sheltered sections. */
  packedSnow?: boolean;
  /** Open-sided roofs keep precipitation off the road without triggering tunnel lighting or reverb. */
  snowShelter?: readonly { start: number; end: number }[];
  lapLength?: number;
  /** The jumps of the course, or of one lap (R418). */
  jumps?: readonly Jump[];
}

/** One tunnel: course distances of its portals, and the names on the portal sign. */
export interface Tunnel {
  start: number;
  end: number;
  name: string;
  jp: string;
}

/** Distance (m) over which a portal fades the tunnel in: from 10 m before it to `TUNNEL_FADE` m inside. */
export const TUNNEL_FADE = 30;

const smooth = smoothstep;

// ------------------------------------------------------------------ touge: Tsukimi pass, downhill at night

const TOUGE_STAGE = 2000;
const TOUGE_STAGES = stagesOf(TOUGE_STAGE, [
  ['summit', 'Tsukimi Summit', '月見峠・頂上'],
  ['hairpins', 'Hairpin Alley', '五連ヘアピン'],
  ['forest', 'Shirakaba Forest', '白樺林道'],
  ['lake', 'Mizuumi Finish', '湖畔ゴール'],
]);
const TOUGE_LENGTH = TOUGE_STAGES[TOUGE_STAGES.length - 1].end;
export const TOUGE_PROFILE: RoadProfile = { roadHalfWidth: 5.6, shoulderHalfWidth: 6.3, edgeLineOffset: 5.3, railOffset: 6.9, length: TOUGE_LENGTH, gradeShare: 1 };

/** The pass, as built: start at the summit car park, switchbacks in stage 2, S-bends in the birch forest, the lake. */
const TOUGE_PIECES: readonly Piece[] = [
  // Stage 1: summit, flowing bends and the first hairpin.
  [420, 240, 38], [70, 170, -62], [60, 140, 66], [90, 120, -78], [100, 72, 160], [120, 200, -46], [70, 130, 58], [90, 95, -92],
  // Stage 2: switchbacks down the face of the mountain.
  [110, 64, 172], [140, 68, -176], [130, 62, 174], [150, 66, -170], [90, 150, 36], [110, 64, -168], [120, 70, 165],
  // Stage 3: birch forest S-bends and two broad switchbacks after Shirakaba Tunnel.
  [80, 120, 68], [40, 110, -74], [50, 140, 62], [65, 81, -160], [155, 86, 160], [72, 130, -56], [80, 160, -55],
  // Stage 4: down to the lake: fast sweepers, a last hairpin and the finish straight.
  [100, 260, 42], [120, 300, -48], [150, 82, 150], [160, 220, -44], [120, 240, 30], [140, 180, -36],
];

/**
 * The pass's five runs (R244): no traffic on any of them (a pure drift downhill), so each level is its own clock,
 * from a free practice run to one at the limit. Sized by a speed-envelope estimate of the descent (about 50–60 s a
 * stage at the limit, the hairpins slowest): the free run and the first descent leave plenty of room, the attack a
 * fair margin, the night downhill little, and the last one only a clean run through the hairpins.
 */
const TOUGE_COURSES: Partial<Record<CourseConfig['id'], CourseVariant>> = {
  free: {
    name: 'MOONLIGHT PRACTICE', jp: '月夜の練習走行', tag: 'FREE RUN · 練習', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'An empty mountain road and a generous clock. Learn the hairpins, pick your braking points, and practice drifting downhill.',
    time: { start: 120, bonus: 92 },
  },
  easy: {
    name: 'FIRST DESCENT', jp: 'はじめての下り', tag: 'BEGINNER · 初級', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'Your first descent gives you time to learn when to brake, rotate the car, and exit each corner cleanly.',
    time: { start: 104, bonus: 79 },
  },
  normal: {
    name: 'TOUGE ATTACK', jp: '峠アタック', tag: 'INTERMEDIATE · 中級', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'The clock gets tighter. Hairpin Alley rewards a clean entry and a drift all the way out.',
    time: { start: 98, bonus: 73 },
  },
  hard: {
    name: 'NIGHT DOWNHILL', jp: '夜のダウンヒル', tag: 'ADVANCED · 上級', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'Time is tight. Drift clear of the guardrails and get back on the throttle early on the forest straights.',
    time: { start: 90, bonus: 67 },
  },
  expert: {
    name: 'GENKAI DOWNHILL', jp: '限界ダウンヒル', tag: 'EXPERT · 超級', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'One mistake can cost the run. Learn the descent from the summit to the lake.',
    time: { start: 84, bonus: 62 },
  },
};

function tougeGrade(distance: number): number {
  const base = 0.028 + 0.034 * smooth(1700, 2300, distance) * (1 - smooth(4000, 4600, distance)) + 0.012 * smooth(5800, 6400, distance);
  // Irregular mountain road: crests, dips and short steep drops.
  const rough = 0.022 * Math.sin(distance / 96) + 0.014 * Math.sin(distance / 37 + 1.3) + 0.009 * Math.sin(distance / 21 + 0.4);
  const startFlat = smooth(-60, 260, distance);
  const endFlat = 1 - smooth(TOUGE_LENGTH + 40, TOUGE_LENGTH + 260, distance);
  return -(base + rough) * startFlat * endFlat;
}


// ------------------------------------------------------------------ sakura: Hanafubuki pass, downhill through the cherry trees (R268)

/**
 * Four long stages, 12.9 km in all (R276: each about 3 km or more, room to link drifts; the reference map's rhythm,
 * stretched). The curves follow it on a layout of their own: S-bends along the ridge and a first hairpin off its end,
 * a traverse down to five hairpins zig-zagging down the face and the sweepers out of them, the long lobe with its
 * wavy run and the double hairpin, then the last face, the loop at its foot and the run out to the valley.
 */
const SAKURA_STAGES: Stage[] = stagesByLength([
  ['ridge', 'Kasumi Ridge', '霞の尾根', 3000],
  ['switchbacks', 'Tsuzura Switchbacks', 'つづら折り', 3300],
  ['yozakura', 'Yozakura Sweep', '夜桜スイープ', 3200],
  ['valley', 'Hanami Valley', '花見谷ゴール', 3400],
]);
const SAKURA_LENGTH = SAKURA_STAGES[SAKURA_STAGES.length - 1].end;
/**
 * A wide mountain road (R275): two lanes each way, 3.5 m each (14.4 m of asphalt), so two cars fit side by side with
 * room to spare in either direction, and a version with traffic has its lanes ready.
 */
export const SAKURA_PROFILE: RoadProfile = { roadHalfWidth: 7.2, shoulderHalfWidth: 7.9, edgeLineOffset: 6.95, railOffset: 8.5, length: SAKURA_LENGTH, gradeShare: 1 };
export const SAKURA_LANES: readonly number[] = [-5.25, -1.75, 1.75, 5.25];

/** The pass, as built (the first straight runs 300 m before the start line). */
const SAKURA_PIECES: readonly Piece[] = [
  // Stage 1 (0–3000): along the ridge, two broad switchbacks, and a tight hairpin off its end.
  [470, 320, 16], [60, 160, -55], [30, 120, 70], [35, 115, -78], [105, 81, 160], [72, 86, -160], [72, 130, 24],
  [90, 260, 22], [60, 170, -50], [40, 140, 62], [100, 300, -22], [50, 125, 40], [90, 54, 130],
  // Stage 2 (3000–6300): the traverse down the face, five hairpins zig-zagging down it, the sweepers out of them.
  [260, 220, -36], [60, 170, 50], [50, 150, -56], [60, 200, 46],
  [110, 50, -172], [125, 48, 174], [120, 46, -176], [125, 48, 172], [125, 50, -174],
  [130, 190, 44], [70, 150, -52], [80, 210, 50], [70, 160, -36],
  // Stage 3 (6300–9500): the long lobe, the wavy run, the double hairpin and the sweepers back across the slope.
  [300, 230, 80], [60, 260, -30], [60, 150, 50], [40, 140, -55], [50, 160, 46], [40, 145, -40], [40, 230, 30], [80, 64, 100], [60, 62, 95],
  [110, 170, -64], [70, 150, -60], [80, 170, 44], [70, 130, -60], [90, 240, 30], [60, 120, -40],
  // Stage 4 (9500–12900): switchbacks down the last face, the loop at its foot, and the run out to the valley.
  [170, 280, 30], [90, 230, -44], [155, 70, 160], [72, 75, -160], [244, 130, 22], [80, 80, -125], [80, 115, 58],
  [80, 150, -50], [90, 260, 36], [100, 180, -40], [100, 300, 28], [200, 400, -20],
];

/** Crests and dips of the rugged road (R268): course distance, height (m, + crest / - dip) and half-width (m). */
export const SAKURA_BUMPS: readonly (readonly [at: number, height: number, half: number])[] = [
  [420, 2.2, 42], [760, -1.7, 38], [1180, 2.6, 40], [1560, -2.0, 44], [1960, 2.4, 42], [2330, -2.2, 40],
  [3230, 2.0, 40], [3620, -2.4, 42], [5300, 2.6, 44], [5980, -1.8, 38], [6200, 2.2, 40],
  [6560, 2.8, 46], [6960, -2.0, 40], [7330, 2.4, 40], [7620, -1.8, 38], [8300, 2.2, 42], [8700, -2.4, 44], [9080, 2.6, 42], [9420, -1.6, 38],
  [9780, 2.8, 44], [10150, -2.2, 42], [10520, 2.4, 40], [10800, -1.8, 36], [11380, 2.2, 40], [12150, -2.4, 46], [12480, 2.2, 40], [12760, -1.5, 38],
];

/** How steep each stage falls on average: the ridge gently, the switchbacks down the face, the lobe, the last face. */
const SAKURA_FALL = [0.03, 0.065, 0.045, 0.05] as const;

function sakuraGrade(distance: number): number {
  let base: number = SAKURA_FALL[0];
  for (let i = 1; i < SAKURA_STAGES.length; i++) {
    const at = SAKURA_STAGES[i].start;
    base += (SAKURA_FALL[i] - SAKURA_FALL[i - 1]) * smooth(at - 160, at + 160, distance);
  }
  // A rough mountain road: rolls, short steep drops and kicks back uphill on the ridge.
  const rough = 0.026 * Math.sin(distance / 85 + 0.7) + 0.018 * Math.sin(distance / 33 + 1.3) + 0.01 * Math.sin(distance / 19 + 0.4);
  const startFlat = smooth(-60, 240, distance);
  const endFlat = 1 - smooth(SAKURA_LENGTH + 40, SAKURA_LENGTH + 260, distance);
  return -(base + rough) * startFlat * endFlat;
}

let sakuraFlow: ((distance: number) => number) | null = null;

/** Elevation of the pass: the graded descent plus the crests and dips (flat at the start line). */
export function sakuraElevation(distance: number): number {
  sakuraFlow ??= gradeElevation(-300, SAKURA_LENGTH + 900, 670, sakuraGrade);
  let bumps = 0;
  for (const [at, height, half] of SAKURA_BUMPS) bumps += height * Math.exp(-(((distance - at) / half) ** 2));
  return sakuraFlow(distance) + bumps;
}

/**
 * The pass's five runs (no traffic: a drift downhill like the moon-viewing pass), the clock tightening by level. Set
 * from a speed-envelope run of the course (about 322 s for the 12.9 km at a 12 m/s² cornering budget: 81 / 90 / 74 /
 * 78 s a stage) with the same margins as the moon-viewing pass level by level: from 1.7× that time over the whole run
 * on the free run to 1.17× on the expert one, the first stage a little roomier (the start covers it alone).
 */
const SAKURA_COURSES: Partial<Record<CourseConfig['id'], CourseVariant>> = {
  free: {
    name: 'PETAL PRACTICE', jp: '花びらの練習走行', tag: 'FREE RUN · 練習', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'An empty mountain road with time to learn the bumps, switchbacks, and blind crests beneath the cherry trees.',
    time: { start: 179, bonus: 141 },
  },
  easy: {
    name: 'FIRST BLOSSOM', jp: 'はじめての桜', tag: 'BEGINNER · 初級', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'Take time to learn where to brake before the drops and how to settle the car over uneven pavement.',
    time: { start: 156, bonus: 120 },
  },
  normal: {
    name: 'SAKURA ATTACK', jp: '桜アタック', tag: 'INTERMEDIATE · 中級', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'The clock gets tighter. Enter Tsuzura’s five hairpins cleanly and hold your drift through Yozakura’s loop.',
    time: { start: 145, bonus: 112 },
  },
  hard: {
    name: 'YOZAKURA DOWNHILL', jp: '夜桜ダウンヒル', tag: 'ADVANCED · 上級', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'Drift downhill with room to spare at the rails and carry speed over the blind crests.',
    time: { start: 136, bonus: 103 },
  },
  expert: {
    name: 'HANAFUBUKI LIMIT', jp: '花吹雪リミット', tag: 'EXPERT · 超級', flowLabel: 'DOWNHILL', densityLabel: 'ZERO',
    text: 'Race a tight clock from Mount Kasumi to the valley through a shower of petals.',
    time: { start: 126, bonus: 95 },
  },
};

// ------------------------------------------------------------------ Miami: the city at night

const MIAMI_STAGE = 3000;
const MIAMI_STAGES = stagesOf(MIAMI_STAGE, [
  ['ocean', 'Ocean Drive', 'オーシャン・ドライブ'],
  ['causeway', 'MacArthur Causeway', 'マッカーサー・コーズウェイ'],
  ['brickell', 'Brickell Skyline', 'ブリッケル'],
  ['rickenbacker', 'Rickenbacker Bridge', 'リッケンバッカー'],
  ['key', 'Key Biscayne', 'キー・ビスケーン'],
]);
const MIAMI_LENGTH = MIAMI_STAGES[MIAMI_STAGES.length - 1].end;
export const MIAMI_PROFILE: RoadProfile = { ...COAST_PROFILE, length: MIAMI_LENGTH };

const MIAMI_PIECES: readonly Piece[] = [
  // Ocean Drive: beach boulevard, gentle bends.
  [520, 520, -24], [260, 420, 32], [300, 480, -28], [240, 380, 26], [280, 600, -18],
  // MacArthur Causeway: long and fast over the bay.
  [420, 900, 22], [520, 800, -26], [600, 1000, 14],
  // Brickell: downtown expressway, tighter sweepers between the towers.
  [220, 230, 58], [150, 210, -72], [160, 260, 64], [140, 240, -60], [180, 300, 44],
  // Rickenbacker: the high bridge.
  [480, 700, -20], [600, 850, 18], [360, 650, -16],
  // Key Biscayne: palms and S-bends to the lighthouse.
  [200, 300, 46], [120, 280, -52], [140, 320, 40], [150, 260, -44], [200, 400, 30],
];

function miamiElevation(distance: number): number {
  const bridge = (centre: number, half: number, height: number) => height * Math.exp(-(((distance - centre) / half) ** 2));
  const causeway = 3 * smooth(2700, 3300, distance) * (1 - smooth(5700, 6200, distance));
  const expressway = 11 * smooth(5800, 6400, distance) * (1 - smooth(8700, 9300, distance));
  const rickenbacker = 2.5 * smooth(8800, 9300, distance) * (1 - smooth(11800, 12300, distance));
  return 3.2 + causeway + expressway + rickenbacker
    + bridge(3900, 180, 9) + bridge(5100, 160, 7)
    + bridge(10450, 420, 19)
    + 0.6 * Math.sin(distance / 210);
}

// ------------------------------------------------------------------ highway: Akari City at night, dead straight

const HIGHWAY_STAGE = 2200;
const HIGHWAY_STAGES = stagesOf(HIGHWAY_STAGE, [
  ['gate', 'Akari Gate', '灯りゲート'],
  ['canyon', 'Glass Canyon', 'ガラスの谷'],
  ['harbor', 'Harbor Span', 'ハーバー大橋'],
  ['neon', 'Neon Elevated', 'ネオン高架'],
  ['final', 'Final Mile', 'ファイナル・マイル'],
]);
const HIGHWAY_LENGTH = HIGHWAY_STAGES[HIGHWAY_STAGES.length - 1].end;
/** Six 3.9 m lanes, wide shoulders: a big city expressway. */
export const HIGHWAY_LANES: readonly number[] = [-9.75, -5.85, -1.95, 1.95, 5.85, 9.75];
export const HIGHWAY_PROFILE: RoadProfile = { roadHalfWidth: 12.2, shoulderHalfWidth: 13.4, edgeLineOffset: 11.85, railOffset: 14, length: HIGHWAY_LENGTH };
/** Street level of the city (m); the road climbs onto the harbour bridge and the elevated, and dips under the last block. */
export const HIGHWAY_GROUND = 4;

/** Elevation of the highway: flat launch at the toll gate, the harbour bridge, the neon elevated, the underpass. */
export function highwayElevation(distance: number): number {
  const bridge = 20 * smooth(4300, 5000, distance) * (1 - smooth(6100, 6800, distance));
  const elevated = 9 * smooth(6000, 6600, distance) * (1 - smooth(8500, 8950, distance));
  const underpass = -6.5 * smooth(9000, 9280, distance) * (1 - smooth(9820, 10100, distance));
  // Gentle swells on the street-level stretches (none at the start line, where the launch happens).
  const swell = 0.5 * Math.sin(distance / 170) * smooth(500, 900, distance) * (1 - smooth(4100, 4300, distance));
  return HIGHWAY_GROUND + bridge + elevated + underpass + swell;
}

const ALL_HIGHWAY_LANES = HIGHWAY_LANES.map((_, index) => index);

/**
 * The highway's five runs: no traffic, light traffic, light traffic on the wrong way (every car comes at the
 * player), heavy traffic, heavy traffic on the wrong way. Clocks sized for a flat-out straight: flat out, the
 * first stage (the launch) takes 30–36 s and the others 24–30 s, from the fastest car to the slowest.
 */
const HIGHWAY_COURSES: Partial<Record<CourseConfig['id'], CourseVariant>> = {
  free: {
    name: 'OPEN ROAD', jp: 'オープンロード', flowLabel: 'NO TRAFFIC', densityLabel: 'ZERO',
    text: 'An empty highway with just you, the gearbox, and the speedometer. See how fast you can launch.',
    time: { start: 60, bonus: 42 },
  },
  easy: {
    name: 'LATE NIGHT', jp: 'レイトナイト', flowLabel: 'ONE WAY', densityLabel: 'LIGHT',
    text: 'Light traffic moves in your direction. Change lanes while staying on the throttle.',
    traffic: { count: 14, oncomingLanes: [], oncomingShare: 0, speed: [80, 120], spacing: 75 },
    time: { start: 50, bonus: 36 },
  },
  normal: {
    name: 'WRONG WAY', jp: '逆走', flowLabel: 'WRONG WAY', densityLabel: 'LIGHT',
    text: 'Traffic is light, but every car in the six lanes is coming toward you.',
    traffic: { count: 14, wrongWay: true, oncomingLanes: ALL_HIGHWAY_LANES, oncomingShare: 1, oncomingSpeed: [85, 125], spacing: 80 },
    time: { start: 52, bonus: 37 },
  },
  hard: {
    name: 'RUSH HOUR', jp: 'ラッシュアワー', flowLabel: 'ONE WAY', densityLabel: 'HEAVY',
    text: 'All six lanes are busy in your direction. Pick your gaps at 300 km/h.',
    traffic: { count: 34, oncomingLanes: [], oncomingShare: 0, speed: [70, 115], spacing: 30 },
    time: { start: 54, bonus: 38 },
  },
  expert: {
    name: 'WRONG WAY RUSH', jp: '逆走ラッシュ', flowLabel: 'WRONG WAY', densityLabel: 'INTENSE',
    text: 'Six lanes of heavy oncoming traffic leave very little room.',
    traffic: { count: 34, wrongWay: true, oncomingLanes: ALL_HIGHWAY_LANES, oncomingShare: 1, oncomingSpeed: [85, 130], spacing: 34 },
    time: { start: 56, bonus: 39 },
  },
};

// ------------------------------------------------------------------ shiosai: Shiosai Skyway, bridges over the sea (R287)

/**
 * Laid out by the base-track generator (`npm run track -- --style=bridge --seed=10 --name=shiosai`, R287): a skyway
 * of high bridges over the sea at night, 13 km in four long stages, eleven circular areas (keyhole loops round a
 * constant-radius circle of 200-230 degrees, R 57-65 m) and six hairpins between tight esses, so every stage is a
 * drift chain; four main spans (two suspension, two cable-stayed) and two islands, each crossed through a tunnel.
 * No traffic: a pure drift run, like the passes, the levels only change the clock.
 */
const SHIOSAI_STAGES: Stage[] = stagesByLength([
  ['viaduct', 'Shiokaze Viaduct', '潮風高架橋', 3300],
  ['loops', 'Kamome Loops', 'かもめループ', 3100],
  ['ohashi', 'Tsukinami Ohashi', '月波大橋', 3200],
  ['bay', 'Isaribi Bay', '漁火湾', 3400],
]);
const SHIOSAI_LENGTH = SHIOSAI_STAGES[SHIOSAI_STAGES.length - 1].end;
export const SHIOSAI_PROFILE: RoadProfile = { roadHalfWidth: 7.2, shoulderHalfWidth: 7.9, edgeLineOffset: 6.95, railOffset: 8.5, length: SHIOSAI_LENGTH, gradeShare: 1 };
export const SHIOSAI_LANES: readonly number[] = [-5.25, -1.75, 1.75, 5.25];

/** The road, as built (the first straight runs 300 m before the start line). */
export const SHIOSAI_PIECES: readonly Piece[] = [
  // Stage 1 (0–3300): lead, chicane, esses, loop, loop, span, hairpin, loop.
  [480, 318, 23], [25, 71, -35], [15, 75, 30], [35, 134, -62], [55, 125, 56], [60, 124, -77], [60, 137, 68], [105, 52, 28],
  [10, 61, -214], [10, 55, 27], [85, 54, -28], [5, 59, 228], [10, 49, -33], [560, 1152, -5], [125, 63, -158], [80, 54, -25],
  [5, 61, 200], [10, 52, -24],
  // Stage 2 (3300–6400): snake, span, loop, snake, island, loop, hairpin.
  [50, 84, 87], [50, 75, -87], [30, 61, 89], [435, 1152, -6], [95, 50, 24], [5, 57, -218], [10, 56, 32], [35, 62, 85],
  [40, 61, -85], [50, 64, 86], [40, 63, -73], [260, 311, 31], [100, 59, -27], [10, 63, 219], [10, 51, -27], [95, 64, -172],
  // Stage 3 (6400–9600): sBend, loop, loop, hairpin, hairpin, span, hairpin, loop, hairpin.
  [70, 153, -52], [30, 160, 55], [115, 54, -26], [5, 60, 222], [10, 59, -28], [70, 52, 29], [5, 57, -213], [5, 55, 32],
  [110, 66, 167], [100, 65, -173], [505, 1074, -7], [115, 61, 160], [115, 50, 28], [10, 65, -213], [10, 51, 27], [105, 62, 172],
  // Stage 4 (9600–13000): span, loop, loop, island, sweeper, snake, loop, finish.
  [440, 1198, -5], [80, 56, 25], [10, 62, -220], [10, 53, 31], [80, 59, -23], [10, 63, 207], [5, 51, -23], [230, 301, -30],
  [170, 351, -25], [50, 84, -103], [35, 63, 80], [55, 75, -90], [90, 55, -30], [10, 62, 228], [10, 60, -33], [480, 383, 10],
];

/**
 * Elevation of the skyway: the deck 30 m over the sea (world 0 is the sea level of world/shiosai.ts), a hump over
 * each main span (the shipping lane under it) and down onto the two islands, where the tunnels go.
 */
export function shiosaiElevation(distance: number): number {
  const rises = 0;
  const bumps = 21 * Math.exp(-(((distance - 2310) / 347) ** 2)) + 19 * Math.exp(-(((distance - 4030) / 280) ** 2)) + -13 * Math.exp(-(((distance - 5460) / 420) ** 2)) + 16 * Math.exp(-(((distance - 8400) / 313) ** 2)) + 15 * Math.exp(-(((distance - 10010) / 280) ** 2)) + -15 * Math.exp(-(((distance - 11300) / 420) ** 2));
  return 30 + rises + bumps + 1.2 * Math.sin(distance / 210) * smooth(500, 900, distance);
}

/**
 * The five runs (R287), from a speed-envelope run of the skyway (382 s: 97 / 93 / 96 / 97 s a stage) with the
 * margins of the Hanafubuki pass: no traffic on any of them, each level is its own clock.
 */
const SHIOSAI_COURSES: Partial<Record<CourseConfig['id'], CourseVariant>> = {
  free: {
    name: 'SEA BREEZE PRACTICE', jp: '潮風の練習走行', tag: 'FREE RUN · 練習', flowLabel: 'BRIDGES', densityLabel: 'ZERO',
    text: 'The bridges are empty and the clock is generous. Learn the loops and practice long drifts over the sea.',
    time: { start: 216, bonus: 166 },
  },
  easy: {
    name: 'FIRST CROSSING', jp: 'はじめての渡橋', tag: 'BEGINNER · 初級', flowLabel: 'BRIDGES', densityLabel: 'ZERO',
    text: 'Take time to drift the full loop and exit cleanly onto the next span.',
    time: { start: 187, bonus: 142 },
  },
  normal: {
    name: 'LOOP ATTACK', jp: 'ループアタック', tag: 'INTERMEDIATE · 中級', flowLabel: 'BRIDGES', densityLabel: 'ZERO',
    text: 'Eleven loops against a tighter clock. Drift all the way around and keep off the rails.',
    time: { start: 174, bonus: 134 },
  },
  hard: {
    name: 'MIDNIGHT SPANS', jp: '真夜中の大橋', tag: 'ADVANCED · 上級', flowLabel: 'BRIDGES', densityLabel: 'ZERO',
    text: 'Link the loops and hairpins, then accelerate early onto the long sea crossings.',
    time: { start: 162, bonus: 122 },
  },
  expert: {
    name: 'GENKAI SKYWAY', jp: '限界スカイウェイ', tag: 'EXPERT · 超級', flowLabel: 'BRIDGES', densityLabel: 'ZERO',
    text: 'Race a tight clock across the bay, from the viaduct to the fishing harbor.',
    time: { start: 151, bonus: 112 },
  },
};

// ------------------------------------------------------------------ underground: Infinita Underground Expressway (R305)

/**
 * Laid out by the base-track generator (`npm run track -- --style=underground --seed=2 --name=underground`, R305): an
 * expressway under Akari City at night, 13.8 km in four long stages and one tube from just past the start line to just
 * before the goal (13.4 km). Long straights of 0.9-1.3 km taken flat out, few bends, and each stage has one short
 * rough section, an S of R 172-239 m that drops, kicks up and drops again; the middle stages dive under a river and a
 * canal. Three one-way lanes; the four runs are the traffic levels (none, light, intermediate, heavy).
 */
const UNDERGROUND_STAGES: Stage[] = stagesByLength([
  ['portal', 'Sodium Portal', 'ナトリウム坑口', 3500],
  ['river', 'Kawazoko Dive', '川底ダイブ', 3400],
  ['canal', 'Unga Crossing', '運河横断', 3500],
  ['exit', 'Last Light', '出口の光', 3400],
]);
const UNDERGROUND_LENGTH = UNDERGROUND_STAGES[UNDERGROUND_STAGES.length - 1].end;
/** Three 3.6 m lanes between the tube's walls (a narrow shoulder and a raised walkway on each side). */
export const UNDERGROUND_LANES: readonly number[] = [-3.6, 0, 3.6];
export const UNDERGROUND_PROFILE: RoadProfile = { roadHalfWidth: 6.2, shoulderHalfWidth: 7.2, edgeLineOffset: 5.9, railOffset: 7.6, length: UNDERGROUND_LENGTH, gradeShare: 1 };
/** How deep the tube runs under the street (m). */
export const UNDERGROUND_DEPTH = 14;

/** The road, as built (the first straight runs 300 m before the start line). */
const UNDERGROUND_PIECES: readonly Piece[] = [
  // Stage 1 (0–3500): out of the open cut into the portal, a long run, the first rough S, another run, a sweeper.
  [475, 290, -16], [1115, 2294, 5], [75, 172, 42], [35, 232, -44], [915, 2090, 7], [120, 281, 50],
  // Stage 2 (3500–6900): two long runs (the dive under the river), the rough S, a long run.
  [1135, 2463, -6], [1005, 2517, -5], [80, 202, 51], [25, 183, -58], [1160, 2268, -6],
  // Stage 3 (6900–10400): a long run, the rough S, the longest run (the dive under the canal).
  [1200, 2316, 6], [60, 195, 51], [20, 203, -45], [1285, 2230, -6],
  // Stage 4 (10400–13800): a long run, the last rough S, a sweeper and up out of the tube to the goal.
  [1100, 2042, 5], [60, 239, 58], [25, 227, -53], [100, 333, 41], [465, 494, -19],
];

/** Jolts of the rough sections (dip, kick, dip) and the dives under the river and the canal: course distance, height (m), half-width (m). */
export const UNDERGROUND_BUMPS: readonly (readonly [at: number, height: number, half: number])[] = [
  [1620, -2.5, 43], [1800, 2.5, 42], [2030, -2, 37], [5420, -9, 332], [6190, -2.8, 41], [6400, 2.1, 50],
  [6650, -2.2, 43], [8610, -8, 318], [9480, -3, 50], [9680, 2.4, 42], [9900, -2.5, 39], [12690, -2.4, 53],
  [12950, 2.1, 42], [13240, -1.9, 47],
];

/**
 * Elevation of the road: the start line in an open cut a metre down, down into the tube (the portal where the crown
 * passes under the street), the jolts and the dives, and back up into the open for the goal.
 */
export function undergroundElevation(distance: number): number {
  const depth = smooth(-100, 500, distance) * (1 - smooth(UNDERGROUND_LENGTH - 450, UNDERGROUND_LENGTH + 100, distance));
  let bumps = 0;
  for (const [at, height, half] of UNDERGROUND_BUMPS) bumps += height * Math.exp(-(((distance - at) / half) ** 2));
  const swell = 0.5 * Math.sin(distance / 210) * smooth(600, 1000, distance) * (1 - smooth(UNDERGROUND_LENGTH - 1000, UNDERGROUND_LENGTH - 600, distance));
  return -UNDERGROUND_DEPTH * depth + bumps + swell;
}

/**
 * The four runs (R305), one per traffic level: none, light, intermediate and heavy, all one way in the three lanes.
 * Clocks checked with a whole AI run in Node (development/tracks/clock.ts): 204.5 s with no traffic (58 / 50 /
 * 48.5 / 48 s a stage, as the generator's envelope said); with each run's traffic in the three lanes 275 / 314 / 313 s.
 * The clocks give 1.63 / 1.42 / 1.44 / 1.47 times the empty run (the Neon Highway: 1.49 / 1.26 / 1.30 / 1.34 with six
 * lanes), 0.94 to 1.06 times the AI's runs in traffic. No fifth run.
 */
const UNDERGROUND_COURSES: Partial<Record<CourseConfig['id'], CourseVariant | null>> = {
  free: {
    name: 'EMPTY TUBE', jp: '無人のチューブ', tag: 'FREE RUN · 練習', flowLabel: 'NO TRAFFIC', densityLabel: 'ZERO',
    text: 'An empty tunnel under sodium lights. Learn the rough sections and build speed on the straights.',
    traffic: { count: 0 },
    time: { start: 94, bonus: 80 },
  },
  easy: {
    name: 'LAST TRAIN GONE', jp: '終電のあと', tag: 'LIGHT · 小', flowLabel: 'ONE WAY', densityLabel: 'LIGHT',
    text: 'After the last train, light traffic moves in your direction across all three lanes.',
    traffic: { count: 10, oncomingLanes: [], oncomingShare: 0, speed: [85, 125], spacing: 90 },
    time: { start: 80, bonus: 70 },
  },
  normal: {
    name: 'NIGHT FREIGHT', jp: '夜間物流', tag: 'MEDIUM · 中', flowLabel: 'ONE WAY', densityLabel: 'MEDIUM',
    text: 'Cars and delivery vans fill the tunnel. Pick a gap before each rough section.',
    traffic: { count: 20, oncomingLanes: [], oncomingShare: 0, speed: [75, 115], spacing: 55 },
    time: { start: 82, bonus: 71 },
  },
  hard: {
    name: 'GRIDLOCK RUSH', jp: '渋滞ラッシュ', tag: 'HEAVY · 大', flowLabel: 'ONE WAY', densityLabel: 'HEAVY',
    text: 'All three lanes are busy inside the tunnel. Gaps go by fast at 300 km/h.',
    traffic: { count: 34, oncomingLanes: [], oncomingShare: 0, speed: [65, 105], spacing: 32 },
    time: { start: 84, bonus: 72 },
  },
  expert: null,
};

// ------------------------------------------------------------------ ghostline: Ghost Line (R357)

/**
 * Laid out by the base-track generator (`npm run track -- --style=elevated --seed=1 --name=ghostline`, R357): an
 * avenue of an American city at night (Brickport, made up), 13.1 km in four stages of 3.2-3.3 km under and beside
 * an elevated steel train line. Very straight and flat: long runs of 1.1-1.4 km, one gentle sweeper a stage to drift
 * (R 323-469 m) and nothing tight. The avenue under the El, the freight yard with its grade crossings, the abandoned
 * Vesper Street station (a train shed the road runs through, R357), and the last stretch to the El's last stop.
 * Four lanes, the coast's traffic.
 */
const GHOSTLINE_STAGES: Stage[] = stagesByLength([
  ['rivet', 'Rivet Avenue', 'リベット・アベニュー', 3300],
  ['yard', 'Boxcar Yard', '貨車ヤード', 3300],
  ['vesper', 'Vesper St. Station', 'ヴェスパー駅跡', 3200],
  ['laststop', 'Last Stop', '終点', 3300],
]);
const GHOSTLINE_LENGTH = GHOSTLINE_STAGES[GHOSTLINE_STAGES.length - 1].end;
export const GHOSTLINE_PROFILE: RoadProfile = { roadHalfWidth: 8.2, shoulderHalfWidth: 9.1, edgeLineOffset: 7.91, railOffset: 9.6, length: GHOSTLINE_LENGTH };
export const GHOSTLINE_LANES: readonly number[] = [-6.15, -2.05, 2.05, 6.15];

/** The road, as built (the first straight runs 300 m before the start line). */
const GHOSTLINE_PIECES: readonly Piece[] = [
  // Stage 1 (0–3300): lead, a long run, an S, a long run.
  [490, 411, -18], [1185, 2398, 5], [175, 469, -36], [1315, 3165, 4],
  // Stage 2 (3300–6600): a long run past the yard, the sweeper, a long run.
  [1340, 2557, 6], [110, 394, 50], [1260, 3221, -4],
  // Stage 3 (6600–9800): the station's long straight, a sweeper, a long run.
  [1355, 3216, 5], [170, 461, -36], [1120, 3006, 3],
  // Stage 4 (9800–13100): two short runs, a tight-ish S, a long run, the finish.
  [270, 942, 5], [290, 1181, 10], [90, 323, -27], [960, 3091, -4], [395, 644, 18],
];

/** Elevation of the road: flat (an avenue at street level), with a faint swell in the asphalt. */
export function ghostlineElevation(distance: number): number {
  return 4 + 0.3 * Math.sin(distance / 210) * smooth(500, 900, distance);
}

/** The abandoned Vesper Street station: the train shed over the road (course distances). */
export const GHOSTLINE_STATION = { start: 7350, end: 8050 } as const;

/**
 * The tracks of the road (course distances and the lateral of each track's middle). R357 set street tracks in the
 * asphalt in a few stretches; R358 ("o chão dessa nova pista deve ser trilhos de vagão e não de asfalto normal") made
 * the whole road railway: one track in every lane, from the lead-in before the start to past the goal. The wagons on
 * the road stand on them.
 */
export const GHOSTLINE_TRACKS: readonly { start: number; end: number; lateral: number }[] =
  GHOSTLINE_LANES.map(lateral => ({ start: -300, end: GHOSTLINE_LENGTH + 900, lateral }));

/** Grade crossings of the freight yard: tracks across the road (course distance, skew in degrees, how many tracks). */
export const GHOSTLINE_CROSSINGS: readonly { at: number; skew: number; tracks: number }[] = [
  { at: 3660, skew: 24, tracks: 3 },
  { at: 5150, skew: -18, tracks: 2 },
  { at: 6220, skew: 30, tracks: 4 },
];

/**
 * The wagons standing on the road (R357): a cut of boxcars on the avenue, a few on the yard's street track, eleven
 * through the station throat and shed (one lane taken at a time, three always free, 120-150 m apart) and two on the
 * last stage. Middle, lane, kind, coupled cars.
 */
export const GHOSTLINE_WAGONS: readonly (RoadObstacle & { kind: import('./obstacles').WagonKind })[] = ([
  [2700, 0, 'boxcar', 2],
  [4150, 3, 'tank', 1], [4620, 3, 'boxcar', 3],
  [6900, 3, 'boxcar', 1], [7020, 0, 'tank', 1], [7150, 2, 'subway', 1], [7290, 1, 'boxcar', 2], [7430, 3, 'subway', 2],
  [7570, 0, 'subway', 1], [7700, 2, 'tank', 2], [7840, 1, 'subway', 2], [7980, 3, 'boxcar', 1], [8120, 0, 'subway', 1],
  [8260, 2, 'boxcar', 1],
  [10250, 3, 'tank', 1], [12350, 0, 'subway', 2],
] as const).map(([centre, lane, kind, cars]) => wagonCut(centre, GHOSTLINE_LANES[lane], kind, cars));

/**
 * The five runs: the coast's traffic (one way, then two way). Clocks from a whole AI run in Node
 * (development/tracks/clock.ts: 183.4 s, 50.1 / 45.8 / 43.5 / 44.0 s a stage, no wagon touched) with the coast's
 * margins: clock ÷ AI time 1.49 expert … 1.56 beginner and 1.85 free run (coast 1.50 … 1.60, 1.92), and in each
 * course's traffic 0.83 expert, 1.09 advanced, 1.40 intermediate, 1.44 beginner (coast 0.82, 1.18, 1.44, 1.44).
 */
const GHOSTLINE_COURSES: Partial<Record<CourseConfig['id'], CourseVariant>> = {
  free: {
    name: 'EMPTY LINE', jp: '無人の線路', tag: 'FREE RUN · 練習',
    text: 'An empty avenue beneath the elevated tracks. Learn where the parked railcars sit and build speed between them.',
    time: { start: 115, bonus: 75 },
  },
  easy: {
    name: 'SUNDAY SERVICE', jp: '日曜ダイヤ', tag: 'BEGINNER · 初級',
    text: 'Light Sunday traffic moves in your direction, with plenty of time to go around the parked railcars.',
    time: { start: 98, bonus: 63 },
  },
  normal: {
    name: 'RUSH HOUR LOCAL', jp: 'ラッシュの各停', tag: 'INTERMEDIATE · 中級',
    text: 'Rush hour fills all four lanes. Watch for gaps around the railcars blocking the avenue.',
    time: { start: 96, bonus: 62 },
  },
  hard: {
    name: 'CROSSTOWN', jp: 'クロスタウン', tag: 'ADVANCED · 上級',
    text: 'Traffic approaches in the left lanes, and parked railcars sit on both sides of the station.',
    time: { start: 96, bonus: 62 },
  },
  expert: {
    name: 'LAST TRAIN EXPRESS', jp: '終電急行', tag: 'EXPERT · 超級',
    text: 'A tight clock and heavy two-way traffic. Thread through the abandoned station without contact.',
    time: { start: 94, bonus: 60 },
  },
};

// ------------------------------------------------------------------ registry

const playable = [FORJA_SOLAR, REINO_VULCAO, REINO_SELVA, REINO_NUVENS, REINO_GELO, ...ARCADE_CIRCUITS];
const authoredCircuits = installTracks(playable);
export const CIRCUITS: readonly CircuitConfig[] = authoredCircuits.filter(track => playable.some(base => base.id === track.id));
export let CIRCUIT = CIRCUITS[0];

export function getCircuit(id?: string | null): CircuitConfig {
  return CIRCUITS.find(circuit => circuit.id === id) ?? CIRCUITS[0];
}

/** Make `id` the circuit every module uses (stages, centreline, road width, lanes, drift road limits). */
export function selectCircuit(id?: string | null): CircuitConfig {
  const preview = typeof location !== 'undefined' && location.pathname.startsWith('/preview/');
  const circuit = (preview && authoredCircuits.find(track => track.id === id)) || getCircuit(id);
  CIRCUIT = circuit;
  setStages(circuit.stages);
  setActiveTrack(circuit.track(), circuit.profile);
  setLanes(circuit.lanes, circuit.profile.railOffset);
  setRoadObstacles(circuit.obstacles ?? []);
  // The carve law starts steering away from the edge 2.4 m inside it; off-road begins 0.6 m inside.
  COMMON.edgeStart = circuit.profile.roadHalfWidth - 2.4;
  COMMON.offRoadLateral = circuit.profile.roadHalfWidth - 0.6;
  return circuit;
}

/**
 * How far inside a tunnel `distance` is on `circuit` (default: the selected one): 0 in the open, rising from
 * 10 m before a portal to 1 at `TUNNEL_FADE` m inside, and back down toward the exit.
 */
export function tunnelAt(distance: number, circuit: CircuitConfig = CIRCUIT): number {
  if (circuit.lapLength) distance = ((distance % circuit.lapLength) + circuit.lapLength) % circuit.lapLength;
  let inside = 0;
  for (const tunnel of circuit.tunnels) {
    const depth = Math.min(distance - tunnel.start, tunnel.end - distance);
    if (depth <= -10) continue;
    const t = Math.min(1, (depth + 10) / (TUNNEL_FADE + 10));
    inside = Math.max(inside, t * t * (3 - 2 * t));
  }
  return inside;
}

/** R305: how much harder the radial blur works inside a tunnel built for speed (the speed lines: SPEED_LINES.tunnelBoost). */
export const TUNNEL_RUSH = { blur: 0.3 };

/** The circuit's tunnel rush at `distance` (0 in the open or on circuits without one … its `tunnelRush` deep inside). */
export function tunnelRushAt(distance: number, circuit: CircuitConfig = CIRCUIT): number {
  return (circuit.tunnelRush ?? 0) * tunnelAt(distance, circuit);
}

const circuitCourseCache = new Map<CircuitId, readonly CourseConfig[]>();

/** The five courses as `circuit` (default: the selected one) runs them: its own variants applied, built once. */
export function circuitCourses(circuit: CircuitConfig = CIRCUIT): readonly CourseConfig[] {
  let list = circuitCourseCache.get(circuit.id);
  if (!list) {
    // A course the circuit does not run (null) is left out (R305).
    list = COURSES.filter(course => circuit.courses?.[course.id] !== null).map(course => variantCourse(course, circuit.courses?.[course.id] ?? undefined));
    list = list.map(course => content.traffic.courses?.[course.id] ? { ...course, traffic: { ...course.traffic, ...content.traffic.courses[course.id] } } : course);
    circuitCourseCache.set(circuit.id, list);
  }
  return list;
}

/**
 * One course (by id, the default for an unknown id) as `circuit` runs it; on a circuit that does not run it, its
 * hardest course below that level (R305: the expert run on the underground expressway is its heavy traffic).
 */
export function circuitCourse(id: string | null | undefined, circuit: CircuitConfig = CIRCUIT): CourseConfig {
  const base = getCourse(id);
  const list = circuitCourses(circuit);
  return list.find(course => course.id === base.id) ?? list.filter(course => course.level <= base.level).at(-1) ?? list[0];
}

/** The course's clock on this circuit. */
export function circuitTime(circuit: CircuitConfig, time: { start: number; bonus: number }): { start: number; bonus: number } {
  return { start: Math.round(time.start * circuit.timeScale.start), bonus: Math.round(time.bonus * circuit.timeScale.bonus) };
}
