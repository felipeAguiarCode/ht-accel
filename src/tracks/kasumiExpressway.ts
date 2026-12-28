import type { CircuitConfig } from '../circuits';
import { createTrack, type Track } from '../track';
import { pieceHeading, smoothstep, stagesByLength, type Piece } from '../trackPieces';

const LENGTH = 11640;
const START = -320;
const END = LENGTH + 800;
const pieces: readonly Piece[] = [
  [680, 240, 32], [195, 150, -71], [320, 240, 58], [160, 115, 50],
  [240, 145, -96], [235, 240, 44], [295, 235, -28],
  [260, 175, -61], [350, 260, 43], [380, 133, 62], [195, 150, -75],
  [360, 320, 31], [310, 220, -25],
  [270, 265, 49], [470, 280, -38], [230, 147, -66], [260, 135, 79],
  [340, 260, -22], [360, 255, 42],
  [430, 210, 32], [300, 106, -82], [245, 148, 73], [335, 126, -77],
  [300, 280, 37], [470, 230, -21],
];

const levels = [
  [START, 8.6], [240, 9], [1180, 17.8], [2180, 18], [2820, 14.3],
  [3400, 7.3], [3860, 2.7], [4470, 3], [5010, 13.2], [5750, 15.6],
  [6810, 12.4], [7660, 19.2], [8390, 20.4], [9210, 14.5], [10530, 16.5], [END, 18],
];

const elevation = (distance: number): number => {
  const next = levels.findIndex(([end]) => end > distance);
  if (next === 0) return levels[0][1];
  if (next === -1) return levels[levels.length - 1][1];
  const [start, from] = levels[next - 1], [end, to] = levels[next];
  return from + (to - from) * smoothstep(start, end, distance);
};

const oneWay = { oncomingLanes: [], oncomingShare: 0 };
let track: Track | undefined;

export const KASUMI_EXPRESSWAY: CircuitConfig = {
  id: 'kasumi-expressway',
  name: 'KASUMI EXPRESSWAY',
  jp: '霞線',
  place: 'TOKYO · JAPAN',
  tag: 'K7 · NIGHT EXPRESSWAY',
  text: 'Climb above the shopping district, descend through Kitasaka Tunnel and pass the freight yards before the covered approach to East Gate.',
  profile: { length: LENGTH, roadHalfWidth: 5.85, shoulderHalfWidth: 6.4, railOffset: 6.75, edgeLineOffset: 5.57 },
  lanes: [-3.62, 0, 3.62],
  stages: stagesByLength([
    ['market', 'Kasumi Market', '霞市場', 3000],
    ['kitasaka', 'Kitasaka Tunnel', '北坂トンネル', 2530],
    ['shinmachi', 'Shinmachi Freight', '新町貨物', 2870],
    ['east-gate', 'Kasumi East Gate', '霞東口', LENGTH - 8400],
  ]),
  track: () => (track ??= createTrack({ start: START, end: END, step: 2, heading: pieceHeading(START, END, pieces, 64), elevation })),

  trafficScale: 0.83,
  timeScale: { start: 0.8, bonus: 0.78 },
  startBanner: ['KASUMI EXPRESSWAY', 'MARKET ON-RAMP'],
  finishBanner: ['KASUMI EAST GATE', 'K7 · TOKYO'],
  previewShare: [0.046, 0.107, 0.369, 0.612, 0.877],
  accent: '#62e8c0',
  tunnels: [
    { start: 3810, end: 4570, name: 'Kitasaka Tunnel', jp: '北坂トンネル' },
    { start: 10220, end: 10570, name: 'Higashi Underpass', jp: '東地下道' },
  ],
  tunnelHill: false,
  wallNote: 'PAREDE DE CONCRETO',
  courses: {
    normal: { name: 'MARKET RUSH', jp: '市場ラッシュ', text: 'Pick a gap in the three one-way lanes before the tunnel entrance.', traffic: oneWay },
    hard: { name: 'NIGHT FREIGHT', jp: '夜間貨物', flowLabel: 'ONE WAY', text: 'Pass the freight traffic and brake before the flyover bends.', traffic: oneWay },
    expert: { name: 'LAST EXPRESS', jp: '最終急行', flowLabel: 'ONE WAY', text: 'Find a clean line through heavy traffic all the way to the East Gate.', traffic: oneWay },
  },
};
