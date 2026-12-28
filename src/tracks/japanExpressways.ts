import type { CircuitConfig } from '../circuits';
import { createTrack, type Track } from '../track';
import { DEG, smoothstep, stagesByLength } from '../trackPieces';
import alignments from '../../dist/assets/maps/wangan-alignments.json';

export type ExpresswayId = keyof typeof alignments;

type Survey = {
  levels: [number, number][];
  checkpoints: [id: string, name: string, jp: string, metres: number][];
} & Pick<
  CircuitConfig,
  'name' | 'jp' | 'place' | 'tag' | 'accent' | 'text' | 'startBanner' | 'finishBanner' | 'tunnels' | 'previewShare'
>;

// Horizontal bearings follow OSM's mapped carriageways. Vertical profiles and stage boundaries are authored for racing.
const surveys: Record<ExpresswayId, Survey> = {
  'wangan-west': {
    name: 'WANGAN WEST',
    jp: '湾岸線・西行き',
    place: 'TOKYO BAY · JAPAN',
    tag: 'B · BAYSHORE',
    accent: '#60c9e5',
    text: 'Take the three-lane Bayshore Route from Oi through the airport tunnels, then climb over the port to Daikoku.',
    levels: [
      [0, 9],
      [2800, 13],
      [4250, 22],
      [5400, 2],
      [6950, 3],
      [7800, 13],
      [8850, 4],
      [9970, 3],
      [14500, 3],
      [15800, 17],
      [17800, 24],
      [19900, 14],
      [21400, 51],
      [22100, 54],
      [22944, 20],
    ],
    checkpoints: [
      ['oi', 'Oi Wharf', '大井ふ頭', 0],
      ['haneda', 'Haneda Airport', '羽田空港', 4900],
      ['tama', 'Kawasaki Ukishima', '川崎浮島', 9520],
      ['ogishima', 'Higashi-Ogishima', '東扇島', 15300],
      ['tsurumi', 'Tsurumi Tsubasa Bridge', '鶴見つばさ橋', 21000],
    ],
    tunnels: [
      { start: 5400, end: 6918, name: 'Airport North Tunnel', jp: '空港北トンネル' },
      { start: 8797, end: 9049, name: 'Airport Underpass', jp: '羽田空港' },
      { start: 9978, end: 12170, name: 'Tamagawa Tunnel', jp: '多摩川トンネル' },
      { start: 12706, end: 14674, name: 'Kawasaki Fairway Tunnel', jp: '川崎航路トンネル' },
    ],
    startBanner: ['WANGAN WEST', 'OI WHARF'],
    finishBanner: ['DAIKOKU', 'YOKOHAMA'],
    previewShare: [0.035, 0.935, 0.338, 0.508, 0.752],
  },
  'yokohane-down': {
    name: 'YOKOHANE DOWN',
    jp: '横羽線・下り',
    place: 'KAWASAKI · JAPAN',
    tag: 'K1 · YOKOHANE',
    accent: '#e9a25b',
    text: 'Follow Route 1 south from Heiwajima. The Haneda tunnel leads into the tighter bends of the elevated Kawasaki industrial corridor.',
    levels: [
      [0, 13],
      [1500, 17],
      [2900, 7],
      [4200, 5],
      [4670, 2],
      [4930, 2],
      [5500, 15],
      [7200, 20],
      [8500, 12],
      [10400, 16],
      [12800, 21],
      [14400, 13],
      [16028, 16],
    ],
    checkpoints: [
      ['heiwajima', 'Heiwajima', '平和島', 0],
      ['haneda', 'Haneda', '羽田', 3300],
      ['daishi', 'Daishi', '大師', 6850],
      ['hama', 'Hamakawasaki', '浜川崎', 10300],
      ['namamugi', 'Namamugi', '生麦', 14200],
    ],
    tunnels: [{ start: 4626, end: 4971, name: 'Haneda Tunnel', jp: '羽田トンネル' }],
    startBanner: ['YOKOHANE', 'HEIWAJIMA'],
    finishBanner: ['NAMAMUGI', 'YOKOHAMA'],
    previewShare: [0.018, 0.455, 0.27, 0.62, 0.83],
  },
  'hanshin-run': {
    name: 'HANSHIN OSAKA',
    jp: '阪神高速・環状線',
    place: 'OSAKA · JAPAN',
    tag: '1 / 16 · OSAKA PORT',
    accent: '#f18eb3',
    text: 'From Utsubo, follow the Nakanoshima river bends to Minatomachi. Take the westbound Route 16 at Awaza for the run towards Osaka Port.',
    levels: [
      [0, 13],
      [850, 15],
      [1450, 21],
      [2300, 17],
      [3200, 19],
      [4190, 13],
      [5210, 16],
      [6060, 20],
      [6670, 14],
      [7371, 12],
      [8250, 16],
      [9500, 14],
      [10300, 22],
      [11250, 17],
      [12900, 14],
    ],
    checkpoints: [
      ['utsubo', 'Utsubo', '靱', 0],
      ['river', 'Nakanoshima', '中之島', 1200],
      ['honmachi', 'Honmachi', '本町', 3400],
      ['dotonbori', 'Dotonbori', '道頓堀', 5350],
      ['minato', 'Minatomachi', '湊町', 6570],
      ['awaza', 'Awaza Junction', '阿波座', 10180],
    ],
    tunnels: [],
    startBanner: ['HANSHIN', 'UTSUBO'],
    finishBanner: ['OSAKA PORT LINE', 'KUJO'],
    previewShare: [0.028, 0.245, 0.473, 0.714, 0.91],
  },
};

function expressway(id: ExpresswayId): CircuitConfig {
  const map = alignments[id],
    survey = surveys[id];
  const wide = id === 'wangan-west';
  const half = wide ? 5.9 : 5.6;
  const traffic = { oncomingLanes: [], oncomingShare: 0 };
  let track: Track | undefined;
  return {
    id,
    name: survey.name,
    jp: survey.jp,
    place: survey.place,
    tag: survey.tag,
    accent: survey.accent,
    text: survey.text + ' Map © OpenStreetMap contributors.',
    pointToPointOnly: true,

    lanes: wide ? [-3.65, 0, 3.65] : [-3.5, 0, 3.5],
    profile: {
      length: map.length,
      roadHalfWidth: half,
      shoulderHalfWidth: half + 0.65,
      railOffset: half + 1,
      edgeLineOffset: half - 0.28,
    },
    stages: stagesByLength(
      survey.checkpoints.map(([key, name, jp, start], i) => [
        key,
        name,
        jp,
        (survey.checkpoints[i + 1]?.[3] ?? map.length) - start,
      ]),
    ),
    track: () =>
      (track ??= Object.assign(createTrack({
        start: -320,
        end: map.length + 800,
        step: 2,
        heading(s) {
          const x = Math.min(map.heading.length - 1, Math.max(0, s / map.step));
          const i = Math.min(Math.floor(x), map.heading.length - 2);
          return ((map.heading[i] + (x - i) * (map.heading[i + 1] - map.heading[i])) * DEG) / 100;
        },
        elevation(s) {
          const levels = survey.levels;
          const i = levels.findIndex(([end]) => end >= s);
          if (i < 0) return levels[levels.length - 1][1];
          if (!i) return levels[0][1];
          const [a, y] = levels[i - 1],
            [b, z] = levels[i];
          return y + (z - y) * smoothstep(a, b, s);
        },
      }), { multilevel: id === 'hanshin-run' })),
    tunnels: survey.tunnels,
    tunnelHill: false,
    seaLevel: 0,
    startBanner: survey.startBanner,
    finishBanner: survey.finishBanner,
    previewShare: survey.previewShare,
    trafficScale: wide ? 1 : 0.74,
    timeScale: { start: Math.max(0.72, map.length / 17000), bonus: Math.max(0.64, map.length / 17000) },
    courses: {
      normal: { text: wide ? 'Pick a gap across the three bayside lanes.' : 'Work past slower cars on the three expressway lanes.', flowLabel: 'ONE WAY', traffic },
      hard: { name: 'EXPRESS RUN', jp: '急行', text: 'Pass the evening traffic between junctions.', flowLabel: 'ONE WAY', traffic },
      expert: { name: 'LAST EXPRESS', jp: '最終便', text: 'Hold your line through the busiest stretches before the final exit.', flowLabel: 'ONE WAY', traffic },
    },
  };
}

export const JAPAN_EXPRESSWAYS = (Object.keys(surveys) as ExpresswayId[]).map(expressway);
