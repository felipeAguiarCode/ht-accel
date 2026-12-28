import type { CircuitConfig } from '../circuits';
import type { LoopPlan } from '../stunts';
import type { Jump, Piece } from '../trackPieces';
import { pieceCourse } from './pieceCourse';

/** A stadium of tracks over the clouds (R403): a climbing spiral, a figure of eight and the way back under it. */
const PIECES: readonly Piece[] = [
  // White gate.
  [900, 230, 62], [170, 210, -124], [220, 200, 92],
  // Zenith spiral: a turn and a quarter around the tower.
  [280, 190, 450], [430, 240, -120],
  // Cloud arena: the figure of eight.
  [240, 175, -165], [340, 205, 250], [560, 215, -235], [230, 190, 95],
  // Sun walkway.
  [300, 250, -80], [210, 200, 95], [250, 230, -140], [320, 300, 45], [720, 1, 0],
];
const LEVELS = [
  [0, 120], [.05, 128], [.12, 98], [.17, 112], [.21, 104], [.35, 205], [.40, 214], [.46, 172], [.52, 148], [.60, 126], [.67, 158],
  [.73, 148], [.79, 112], [.845, 131], [.90, 96], [.95, 110], [1, 102],
] as const;

/** The jumps of the course (R418), on its straights and clear of the gates and of the decks above. */
const JUMPS: readonly Jump[] = [
  { at: 320, kind: 'bridge' }, { at: 1530, kind: 'relief' }, { at: 2100, kind: 'relief' },
  { at: 4780, kind: 'relief' }, { at: 5550, kind: 'bridge' }, { at: 6900, kind: 'broken' }, { at: 8200, kind: 'relief' },
  { at: 9380, kind: 'relief' }, { at: 9950, kind: 'relief' }, { at: 10770, kind: 'bridge' },
];
/** R427: one on the way out of the spiral, one before the goal. */
const LOOPS: readonly LoopPlan[] = [{ at: 3860, side: -1 }, { at: 11390, side: 1 }];

const RAIL = 8.85;
const { track, length, jumps, quarters } = pieceCourse({ pieces: PIECES, levels: LEVELS, bank: [27, 240], multilevel: true, jumps: JUMPS, loops: LOOPS, railOffset: RAIL });

export const REINO_NUVENS: CircuitConfig = {
  id: 'reino-nuvens', name: 'REINO DAS NUVENS', jp: 'クラウドキングダム',
  tag: 'ESTÁDIO NO CÉU', place: 'ARQUIPÉLAGO DO CÉU', accent: '#4aa8ff',
  text: 'Um estádio suspenso sobre as nuvens: espiral em volta da torre, oito em dois níveis e arcos brancos gigantes.',
  stages: quarters([
    ['gate', 'Portal Branco', '白いゲート'],
    ['zenith', 'Espiral do Zênite', '頂上スパイラル'],
    ['arena', 'Arena das Nuvens', 'クラウドアリーナ'],
    ['sunway', 'Passarela do Sol', '光の道'],
  ]),
  profile: { length, roadHalfWidth: 7.6, shoulderHalfWidth: 8.4, edgeLineOffset: 7.3, railOffset: RAIL, gradeShare: .7 },
  track: () => track, jumps, lanes: [-4.4, 0, 4.4], trafficScale: 0,
  seaLevel: 0, timeScale: { start: 1, bonus: 1 },
  courses: { free: { time: { start: 125, bonus: 111 } } },
  startBanner: ['REINO DAS NUVENS', 'PORTAL BRANCO'], finishBanner: ['GOAL', 'PASSARELA DO SOL'],
  previewShare: [.06, .28, .47, .62, .88], tunnels: [], tunnelHill: false,
  wallNote: 'BORDA DA PISTA',
};
