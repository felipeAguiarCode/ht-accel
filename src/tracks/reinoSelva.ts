import type { CircuitConfig } from '../circuits';
import type { LoopPlan } from '../stunts';
import type { Jump, Piece } from '../trackPieces';
import { pieceCourse } from './pieceCourse';

/** Sweepers over a river valley; the third stage climbs a full turn over itself, around the great falls (R403). */
const PIECES: readonly Piece[] = [
  // Canopy: out of the forest and down to the river.
  [900, 240, -50], [190, 230, 105], [240, 210, -110], [170, 280, 75], [240, 200, -95],
  // Fern gorge: along the walls with the first falls.
  [330, 190, 75], [170, 200, -150], [270, 170, 130], [210, 220, -95], [210, 240, 110],
  // The spiral of the cataracts.
  [420, 178, -290], [330, 210, -80], [220, 190, 100], [180, 230, -125],
  // Emerald lagoon: long bends low over the water.
  [430, 260, 85], [260, 210, -75], [200, 250, 60], [260, 320, -30], [760, 1, 0],
];
const LEVELS = [
  [0, 74], [.045, 80], [.115, 47], [.165, 58], [.225, 30], [.29, 61], [.345, 48], [.41, 74], [.455, 62], [.50, 84], [.575, 139],
  [.625, 128], [.68, 86], [.735, 96], [.80, 46], [.845, 55], [.905, 27], [.955, 38], [1, 30],
] as const;

/** The jumps of the course (R418), on its straights and clear of the gates and of the decks above. */
const JUMPS: readonly Jump[] = [
  { at: 330, kind: 'bridge' }, { at: 1480, kind: 'relief' }, { at: 2660, kind: 'relief' }, { at: 3250, kind: 'bridge' },
  { at: 4530, kind: 'relief' }, { at: 6500, kind: 'relief' }, { at: 7750, kind: 'bridge' }, { at: 8345, kind: 'relief' },
  { at: 9650, kind: 'broken' }, { at: 10920, kind: 'relief' },
];
/** R427: the loop of the last straight, in front of the falls. */
const LOOPS: readonly LoopPlan[] = [{ at: 11900, side: 1 }];

const RAIL = 8.85;
const { track, length, jumps, quarters } = pieceCourse({ pieces: PIECES, levels: LEVELS, bank: [25, 235], multilevel: true, jumps: JUMPS, loops: LOOPS, railOffset: RAIL });

export const REINO_SELVA: CircuitConfig = {
  id: 'reino-selva', name: 'REINO DA SELVA', jp: '密林の谷',
  tag: 'SELVA DAS CATARATAS', place: 'VALE DAS CATARATAS', accent: '#43c06b',
  text: 'A pista corre entre as copas da floresta, passa rente aos paredões de cachoeira e dá uma volta inteira sobre si mesma.',
  stages: quarters([
    ['canopy', 'Copa da Floresta', '森の道'],
    ['ferns', 'Garganta das Samambaias', 'シダの谷'],
    ['spiral', 'Espiral das Cataratas', '水の輪'],
    ['lagoon', 'Lagoa Esmeralda', 'エメラルドの湖'],
  ]),
  profile: { length, roadHalfWidth: 7.6, shoulderHalfWidth: 8.4, edgeLineOffset: 7.3, railOffset: RAIL, gradeShare: .7 },
  track: () => track, jumps, lanes: [-4.4, 0, 4.4], trafficScale: 0,
  seaLevel: 0, timeScale: { start: 1, bonus: 1 },
  courses: { free: { time: { start: 125, bonus: 111 } } },
  startBanner: ['REINO DA SELVA', 'COPA DA FLORESTA'], finishBanner: ['GOAL', 'LAGOA ESMERALDA'],
  previewShare: [.06, .30, .52, .62, .90], tunnels: [], tunnelHill: false,
  wallNote: 'BORDA DA PISTA',
};
