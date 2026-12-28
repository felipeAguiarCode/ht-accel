import type { CircuitConfig } from '../circuits';
import { createTrack, type Track } from '../track';
import { piecesLength, smoothstep, stagesByLength, surveyedPieceHeading, type Piece } from '../trackPieces';

const START = -360;
// Plan vertices in metres. The low line at x=440 reappears below the upper run at z=2300.
const PLAN: readonly (readonly [x: number, z: number, radius: number])[] = [
  [0, START, 0], [0, 1050, 270], [440, 1690, 260], [440, 3210, 340],
  [1120, 3750, 270], [1960, 3420, 204], [1960, 2400, 210], [1560, 1980, 245],
  [1060, 2300, 235], [-810, 2300, 310], [-1470, 2770, 340], [-1470, 3880, 255],
  [-2080, 4430, 240], [-2080, 5440, 325], [-1360, 6040, 390], [-1120, 6950, 300],
  [80, 7390, 325], [430, 8050, 0],
];

function alignment(): Piece[] {
  const legs = PLAN.slice(1).map(([x, z], index) => {
    const [fromX, fromZ] = PLAN[index];
    return { heading: Math.atan2(x - fromX, z - fromZ), length: Math.hypot(x - fromX, z - fromZ) };
  });
  const pieces: Piece[] = [];
  let previousTangent = 0;
  for (let i = 0; i + 1 < legs.length; i++) {
    const change = legs[i].heading - legs[i + 1].heading;
    const turn = Math.atan2(Math.sin(change), Math.cos(change));
    const radius = PLAN[i + 1][2];
    const tangent = radius * Math.tan(Math.abs(turn) / 2);
    const straight = legs[i].length - previousTangent - tangent;
    if (straight < 0) throw new Error(`Overlapping Aonami bends at plan vertex ${i + 1}`);
    pieces.push([straight, radius, turn * 180 / Math.PI]);
    previousTangent = tangent;
  }
  pieces.push([legs[legs.length - 1].length - previousTangent, 1, 0]);
  return pieces;
}

const pieces = alignment();
const LENGTH = Math.floor((piecesLength(pieces) + START) / 10) * 10;
const END = LENGTH + 840;
const LEVELS = [
  [START, 5.2], [360, 5.9], [1000, 8.7], [1800, 5.8], [2450, 5.2], [3120, 7.4],
  [3670, 12.3], [4320, 9.7], [4870, 2], [5250, -6.4], [5740, -6.4], [6200, 10.4],
  [6900, 27], [7560, 35.5], [8260, 33.5], [9080, 23.5], [9850, 17.4], [10620, 8.2],
  [11150, 2.7], [11680, -8], [12240, -8.8], [12630, -0.9], [13350, 17.5],
  [14200, 30.4], [15100, 41.8], [15700, 43.4], [LENGTH, 31.9], [END, 31.9],
];

function elevation(distance: number): number {
  const index = LEVELS.findIndex(([end]) => end > distance);
  if (index === 0) return LEVELS[0][1];
  if (index === -1) return LEVELS[LEVELS.length - 1][1];
  const [start, from] = LEVELS[index - 1], [end, to] = LEVELS[index];
  return from + (to - from) * smoothstep(start, end, distance);
}

export const AONAMI_GUIDES: readonly (readonly [start: number, end: number])[] = [
  [125, 425], [770, 1190], [1810, 2630], [3020, 3480], [4790, 5060],
  [5900, 6290], [6810, 7270], [7480, 8030], [8710, 9110], [9690, 10090],
  [11190, 11500], [12440, 13050], [13770, 14150], [14960, 15430], [16100, LENGTH],
];

/** The two visits to the same physical interchange, below and above its freight yards. */
export const AONAMI_STACK = { lower: 2427, upper: 7759 };

const oneWay = { oncomingLanes: [], oncomingShare: 0 };
let track: Track | undefined;

export const AONAMI_CROSSWAY: CircuitConfig = {
  id: 'aonami-crossway',
  name: 'AONAMI CROSSWAY',
  jp: '青波連絡線',
  place: 'TOKYO BAY · JAPAN',
  tag: 'A8 · BAY INTERCHANGE',
  text: 'Start at the quays, dive beneath the waterline and climb over your own route at Aonami Stack before the run to Signal Ridge.',
  profile: { length: LENGTH, roadHalfWidth: 6.35, shoulderHalfWidth: 7, edgeLineOffset: 6.03, railOffset: 7.35, gradeShare: 0.62 },
  lanes: [-3.95, 0, 3.95],
  stages: stagesByLength([
    ['quays', 'Aonami Quays', '青波埠頭', 3550],
    ['nakahama', 'Nakahama Cut', '中浜', 3610],
    ['stack', 'Aonami Stack', '青波立体', 3140],
    ['spillway', 'Shinkawa Floodway', '新川放水路', 2740],
    ['signal', 'Signal Ridge', '信号台', LENGTH - 13040],
  ]),
  track: () => (track ??= Object.assign(createTrack({
    start: START, end: END, step: 2, heading: surveyedPieceHeading(START, END, pieces, 80), elevation,
  }), { multilevel: true })),
  pointToPointOnly: true,

  trafficScale: 0.81,
  timeScale: { start: 1, bonus: 1 },
  startBanner: ['AONAMI CROSSWAY', 'SOUTH QUAYS'],
  finishBanner: ['SIGNAL RIDGE', 'A8 · EAST TERMINUS'],
  previewShare: [0.025, 0.124, 0.466, 0.705, 0.912],
  accent: '#ff784d',
  tunnels: [
    { start: 5090, end: 5960, name: 'Nakahama Tube', jp: '中浜トンネル' },
    { start: 11525, end: 12480, name: 'Shinkawa Floodway', jp: '新川放水路' },
  ],
  tunnelHill: false,
  seaLevel: 0,
  wallNote: 'BARREIRA DE ROTA',
  courses: {
    normal: { name: 'QUAY RUN', jp: '埠頭線', text: 'Use the three lanes to build a lead before the road drops below the docks.', traffic: oneWay },
    hard: { name: 'CROSSTOWN', jp: '連絡線', flowLabel: 'ONE WAY', text: 'Thread the traffic through the ramps of the stacked interchange.', traffic: oneWay },
    expert: { name: 'SIGNAL RIDGE', jp: '信号台', flowLabel: 'ONE WAY', text: 'Climb to the highest deck and hold your line through the last high-speed bends.', traffic: oneWay },
  },
};
