import type { CircuitConfig } from '../circuits';
import { createTrack } from '../track';
import { DEG, pieceHeading, piecesLength, withJumps, type Jump, type Piece } from '../trackPieces';
import { stuntCourse } from './pieceCourse';

/** The jumps of the course (R418), on its straights and clear of the gates and of the decks above. */
const JUMPS: readonly Jump[] = [
  { at: 2165, kind: 'relief' }, { at: 4395, kind: 'relief' }, { at: 5475, kind: 'relief' }, { at: 7875, kind: 'relief' },
  { at: 9200, kind: 'relief' }, { at: 9715, kind: 'broken' },
];

export function volcanoLayout(seed = 19287) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const start = -320;
  const pieces: Piece[] = [];
  const joints: number[] = [];
  let yaw = 0;
  let cursor = start;
  for (let i = 0; i < 28; i++) {
    const wide = i % 7 === 2 || i % 7 === 6;
    const nextYaw = (i % 2 ? -1 : 1) * (wide ? 28 + random() * 17 : 43 + random() * 14);
    const radius = wide ? 190 + random() * 58 : 93 + random() * 45;
    const approach = i === 0 ? 615 : 54 + random() * (wide ? 155 : 74);
    const turn = yaw - nextYaw;
    pieces.push([approach, radius, turn]);
    joints.push(cursor + approach);
    cursor += approach + radius * Math.abs(turn) * DEG;
    joints.push(cursor);
    yaw = nextYaw;
  }
  pieces.push([340, 140, yaw], [320, 1, 0]);
  const length = Math.floor((piecesLength(pieces) + start) / 40) * 40;
  const end = length + 840;
  const heading = pieceHeading(start, end, pieces, 69);
  const elevation = withJumps(s => length * .138 + 145 - s * .138 + 13.2 * Math.sin(s / 225) + 2.3 * Math.sin(s / 103), JUMPS);
  const bank = (s: number) => {
    const curvature = (heading(s - 29) - heading(s + 29)) / 58;
    return -22 * DEG * Math.tanh(183 * curvature);
  };
  return { track: createTrack({ start, end, heading, elevation, bank, step: 2 }), length, joints };
}

const RAIL = 8.85;
const layout = volcanoLayout();
const { track, length, jumps, quarters } = stuntCourse(layout.track, layout.length, { jumps: JUMPS, railOffset: RAIL });

export const REINO_VULCAO: CircuitConfig = {
  id: 'reino-vulcao', name: 'REINO DO VULCÃO', jp: '火山の王国',
  tag: 'DESCIDA DE MONTANHA', place: 'CORDILHEIRA DE BASALTO', accent: '#ff692e',
  text: 'Da cratera à garganta de lava, curvas fechadas e fortes rampas descem entre paredões de basalto e brasas.',
  stages: quarters([
    ['crater', 'Borda da Cratera', '火口縁'],
    ['ash', 'Serra de Cinzas', '灰の山脈'],
    ['basalt', 'Escarpas de Basalto', '玄武岩の崖'],
    ['lava', 'Garganta de Lava', '溶岩の峡谷'],
  ]),
  profile: { length, roadHalfWidth: 7.4, shoulderHalfWidth: 8.45, edgeLineOffset: 7.18, railOffset: RAIL, gradeShare: .83 },
  track: () => track, jumps, lanes: [-4.4, 0, 4.4], trafficScale: 0,
  timeScale: { start: 1, bonus: 1 },
  courses: { free: { time: { start: 114, bonus: 95 } } },
  startBanner: ['REINO DO VULCÃO', 'BORDA DA CRATERA'],
  finishBanner: ['GOAL', 'GARGANTA DE LAVA'],
  previewShare: [.075, .23, .48, .7, .92], tunnels: [], tunnelHill: false,
  wallNote: 'GUARDA-CORPO',
};
