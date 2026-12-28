import type { CircuitConfig } from '../circuits';
import type { Jump, Piece } from '../trackPieces';
import { pieceCourse } from './pieceCourse';

/** Down from the glacier to the lava, with one steep straight between the two (R403). */
const PIECES: readonly Piece[] = [
  // Glacier crown: wide bends along the ice.
  [820, 210, -52], [120, 165, 98], [130, 175, -96], [120, 150, 104], [190, 260, -54],
  // Ice bridge: the plunge into the gorge.
  [240, 700, -9], [760, 420, 24], [170, 170, -62], [120, 150, 94], [110, 170, -90],
  // Ember gorge.
  [230, 210, 82], [100, 130, -97], [90, 125, 101], [90, 150, -96], [250, 240, 88], [110, 135, -92],
  // Red rift.
  [100, 150, 96], [300, 280, -84], [120, 145, 90], [110, 170, -92], [260, 230, 60], [240, 300, -31], [700, 1, 0],
];
const LEVELS = [
  [0, 1180], [.055, 1172], [.12, 1112], [.155, 1106], [.215, 1064], [.236, 1052], [.330, 842], [.355, 826], [.40, 770], [.47, 672],
  [.50, 655], [.58, 528], [.61, 514], [.70, 352], [.735, 338], [.81, 196], [.84, 184], [.92, 66], [.96, 42], [1, 34],
] as const;

/** The jumps of the course (R418), on its straights and clear of the gates and of the decks above. */
const JUMPS: readonly Jump[] = [
  { at: 330, kind: 'relief' }, { at: 1980, kind: 'relief' }, { at: 3100, kind: 'broken' }, { at: 3560, kind: 'relief' },
  { at: 4810, kind: 'relief' }, { at: 6330, kind: 'relief' }, { at: 7620, kind: 'bridge' }, { at: 9070, kind: 'relief' },
  { at: 10130, kind: 'bridge' },
];

const RAIL = 8.85;
const { track, length, jumps, quarters } = pieceCourse({ pieces: PIECES, levels: LEVELS, bank: [23, 190], jumps: JUMPS, railOffset: RAIL });

export const REINO_GELO: CircuitConfig = {
  id: 'reino-gelo', name: 'REINO DO GELO', jp: '雪と火の谷',
  tag: 'DESCIDA NOTURNA', place: 'CÂNION DE GELO E LAVA', accent: '#57b6ff',
  text: 'Da coroa de gelo, à noite, a pista despenca sob uma ponte congelada e segue o rio de lava no fundo do cânion.',
  stages: quarters([
    ['crown', 'Coroa Glacial', '雪山の頂'],
    ['bridge', 'Ponte de Gelo', 'アイスブリッジ'],
    ['embers', 'Garganta de Brasa', '火の谷'],
    ['rift', 'Fenda Rubra', '赤い谷'],
  ]),
  profile: { length, roadHalfWidth: 7.6, shoulderHalfWidth: 8.4, edgeLineOffset: 7.3, railOffset: RAIL, gradeShare: .75 },
  track: () => track, jumps, lanes: [-4.4, 0, 4.4], trafficScale: 0,
  timeScale: { start: .84, bonus: .90 },
  courses: { free: { time: { start: 114, bonus: 95 } } },
  startBanner: ['REINO DO GELO', 'COROA GLACIAL'], finishBanner: ['GOAL', 'FENDA RUBRA'],
  previewShare: [.06, .27, .45, .66, .90], tunnels: [], tunnelHill: false,
  wallNote: 'BORDA DA PISTA',
};
