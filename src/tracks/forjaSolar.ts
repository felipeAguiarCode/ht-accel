import type { CircuitConfig } from '../circuits';
import { FORJA_SOLAR_JUMPS, orangeTrackLayout } from '../procedural/orangeTrack/layout';
import { stagesOf } from '../trackPieces';

const { length, track, joints } = orangeTrackLayout();
export const FORJA_SOLAR_JOINTS = joints;

export const FORJA_SOLAR: CircuitConfig = {
  id: 'forja-solar', name: 'FORJA SOLAR', jp: 'ソーラーフォージ',
  tag: 'PISTA AÉREA', place: 'BAÍA DO ÂMBAR', accent: '#ff722d',
  text: 'Pista laranja sobre a baía, com subidas, curvas peraltadas e um cruzamento em dois níveis.',
  stages: stagesOf(length / 4, [
    ['dock', 'Doca do Âmbar', '琥珀の波止場'], ['crown', 'Curva da Coroa', '王冠カーブ'],
    ['crossing', 'Ponte Dupla', '二層橋'], ['furnace', 'Descida da Fornalha', '炉の下り'],
  ]),
  profile: { length, roadHalfWidth: 7.35, shoulderHalfWidth: 8, edgeLineOffset: 7.06, railOffset: 8.45, gradeShare: .7 },
  track: () => track, jumps: FORJA_SOLAR_JUMPS, lanes: [-4.25, 0, 4.25], trafficScale: 0,
  seaLevel: 0, timeScale: { start: 1, bonus: 1 },
  courses: {
    free: { time: { start: 125, bonus: 111 } }, easy: { time: { start: 108, bonus: 99 } },
    normal: { time: { start: 96, bonus: 87 } }, hard: { time: { start: 87, bonus: 79 } },
    expert: { time: { start: 80, bonus: 71 } },
  },
  startBanner: ['FORJA SOLAR', 'DOCA DO ÂMBAR'], finishBanner: ['GOAL', 'DESCIDA DA FORNALHA'],
  previewShare: [.071, .444, .498, .716, .902], tunnels: [], tunnelHill: false,
  wallNote: 'BORDA DA PISTA',
};
