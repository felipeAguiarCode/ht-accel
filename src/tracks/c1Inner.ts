import { CatmullRomCurve3, Vector3 } from 'three';
import type { CircuitConfig } from '../circuits';
import type { Track } from '../track';
import { stagesByLength } from '../trackPieces';
import { closedCircuit } from './closedCircuit';
import map from '../../dist/assets/maps/c1-alignment.json';

export const C1_RING = map.length;
export const C1_SITES = map.sites;
export const C1_TREES = map.trees;
// Heights are an authored vertical profile. The horizontal alignment and the positions
// of the covered streets and tunnels come from the mapped inward carriageway.
const levels = [
  [0, 16],
  [620, 18],
  [1130, 25],
  [1610, 20],
  [2000, 15],
  [2360, 4],
  [2900, 3],
  [4400, 4],
  [4900, 13],
  [5250, 19],
  [6100, 15],
  [7230, 12],
  [7660, 8],
  [7900, 4],
  [8220, 7],
  [8540, 4],
  [9630, 3],
  [9810, 6],
  [10020, 4],
  [10750, 4],
  [11130, 17],
  [11550, 27],
  [12500, 21],
  [13170, 19],
  [C1_RING, 16],
];
export function c1Height(s: number): number {
  const i = levels.findIndex((point) => point[0] >= s);
  if (i <= 0) return levels[0][1];
  const [a, y] = levels[i - 1],
    [b, z] = levels[i];
  const t = (s - a) / (b - a);
  return y + (z - y) * t * t * (3 - 2 * t);
}
export const C1_TUNNELS = map.tunnels.map(([start, end]) => {
  const [name, jp] =
    start < 3000
      ? ['Shiodome Tunnel', '汐留トンネル']
      : start < 4800
        ? ['Ginza street crossing', '築地川区間']
        : start < 8300
          ? ['Kitanomaru Tunnel', '北の丸トンネル']
          : start < 9900
            ? ['Chiyoda Tunnel', '千代田トンネル']
            : ['Kasumigaseki Tunnel', '霞が関トンネル'];
  return { start, end, name, jp };
});

let track: Track | undefined;
function alignment() {
  const points: Vector3[] = [];
  for (let i = 0; i < map.points.length; i += 2) points.push(new Vector3(map.points[i], 0, map.points[i + 1]));
  const curve = new CatmullRomCurve3(points, true);
  curve.arcLengthDivisions = C1_RING * 2;
  return closedCircuit(curve.getSpacedPoints(C1_RING), c1Height);
}
export const C1_INNER: CircuitConfig = {
  id: 'c1-inner',
  name: 'C1 INNER',
  jp: '首都高速 都心環状線・内回り',
  tag: 'SHUTOKO · 内回り',
  place: 'TOKYO · JAPAN',
  text: 'Start above Shiba Park, follow the Nihonbashi River and dive beneath Chiyoda before the run back to Minato. Map © OpenStreetMap contributors.',
  accent: '#58c7a9',

  pointToPointOnly: true,
  stages: stagesByLength([
    ['shiba', 'Shiba Park', '芝公園', 2110],
    ['ginza', 'Shiodome / Ginza', '汐留・銀座', 3000],
    ['nihonbashi', 'Nihonbashi River', '日本橋川', 2590],
    ['chiyoda', 'Chiyoda / Kasumigaseki', '千代田・霞が関', 3325],
    ['azabu', 'Tanimachi / Azabu', '谷町・麻布', map.finish - 11025],
  ]),
  profile: {
    length: map.finish,
    roadHalfWidth: 5.55,
    shoulderHalfWidth: 6.12,
    railOffset: 6.42,
    edgeLineOffset: 5.21,
    gradeShare: 0.8,
  },
  track: () => (track ??= alignment()),
  lanes: [-3.45, 0, 3.45],
  trafficScale: 0.75,
  timeScale: { start: 1, bonus: 1 },
  courses: {
    normal: { text: 'Pass the evening traffic on the three inward lanes around central Tokyo.' },
    hard: {
      name: 'SHUTOKO EXPRESS',
      jp: '首都高',
      flowLabel: 'ONE WAY',
      text: 'Pass the expressway traffic through the river bends.',
      traffic: { oncomingLanes: [], oncomingShare: 0 },
    },
    expert: {
      name: 'C1 INNER RUN',
      jp: '内回り',
      flowLabel: 'ONE WAY',
      text: 'Find space between cars before the narrow tunnel entries.',
      traffic: { oncomingLanes: [], oncomingShare: 0 },
    },
  },
  previewShare: [0.015, 0.091, 0.378, 0.554, 0.831],
  startBanner: ['C1 INNER', 'SHIBA PARK'],
  finishBanner: ['FINISH', 'SHIBA-KOEN'],
  tunnels: C1_TUNNELS,
  tunnelHill: false,
  wallNote: 'CONCRETE BARRIER',
};
