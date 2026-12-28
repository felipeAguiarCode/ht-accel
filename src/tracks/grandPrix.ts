import { CatmullRomCurve3, Vector3 } from 'three';
import type { CircuitConfig } from '../circuits';
import type { Track } from '../track';
import { GP_PLANS } from './gpPlans';
import { closedCircuit, RACE_LAPS } from './closedCircuit';

export type GrandPrixId = keyof typeof GP_PLANS;
interface Venue {
  name: string; jp: string; place: string; text: string; accent: string;
  length: number; width: number; rail: number;
  // Metres from the timing line and local elevation. Both ends meet on the pit straight.
  heights: [number, number][];
}
const venues: Record<GrandPrixId, Venue> = {
  'nurburgring-gp': {
    name: 'NÜRBURGRING GP', jp: 'ニュルブルクリンク', place: 'EIFEL · GERMANY', accent: '#e04639',
    text: 'Brake for the Mercedes Arena, descend to the Dunlop hairpin and climb through the Schumacher S before the final chicane.',
    length: 5148, width: 7, rail: 11.4,
    heights: [[0,43],[650,36],[1050,40],[1500,27],[1950,18],[2470,4],[2950,27],[3430,46],[3720,47],[4170,59],[4600,52],[4900,45],[5148,43]],
  },
  monaco: {
    name: 'CIRCUIT DE MONACO', jp: 'モンテカルロ', place: 'MONTE CARLO · MONACO', accent: '#e94153',
    text: 'Climb from Sainte Dévote to Casino Square, wind down the Grand Hotel hairpin and emerge from the tunnel onto Port Hercule.',
    length: 3337, width: 4.5, rail: 5.7,
    heights: [[0,4],[275,5],[625,34],[890,45],[1020,44],[1200,32],[1310,24],[1440,16],[1570,9],[1900,6],[2150,3.8],[2460,4.2],[2770,4.2],[3030,3.8],[3337,4]],
  },
  suzuka: {
    name: 'SUZUKA CIRCUIT', jp: '鈴鹿サーキット', place: 'MIE · JAPAN', accent: '#de4d34',
    text: 'Link the Esses and both Degners, double back at the hairpin and carry speed from Spoon across the bridge into 130R.',
    length: 5807, width: 6.5, rail: 10.2,
    heights: [[0,23],[525,8],[660,6],[900,13],[1250,21],[1550,26],[1830,46],[2000,40],[2250,23],[2380,20],[2710,30],[3150,38],[3600,51],[3800,54],[4160,48],[4560,35],[4770,33],[5050,38],[5300,41],[5520,33],[5807,23]],
  },
};

function buildTrack(id: GrandPrixId, venue: Venue): Track {
  const anchors = GP_PLANS[id].map(([x, z]) => new Vector3(x, 0, z));
  const points: Vector3[] = [];
  anchors.forEach((a, i) => {
    const b = anchors[(i + 1) % anchors.length];
    // Keep long surveyed straights straight on either side of the spline tangent.
    const n = Math.ceil(a.distanceTo(b) / 24);
    for (let j = 0; j < n; j++) points.push(a.clone().lerp(b, j / n));
  });
  const curve = new CatmullRomCurve3(points, true);
  curve.arcLengthDivisions = venue.length * 3;
  const scale = venue.length / curve.getLength();
  const ys = new Float64Array(venue.length + 1);
  for (let i = 1; i < venue.heights.length; i++) {
    const [from, y0] = venue.heights[i - 1], [to, y1] = venue.heights[i];
    for (let s = from; s <= to; s++) {
      const t = (s - from) / (to - from);
      ys[s] = y0 + (y1 - y0) * t * t * (3 - 2 * t);
    }
  }
  const track = closedCircuit(curve.getSpacedPoints(venue.length).map(p => p.multiplyScalar(scale)), s => {
    const i = Math.floor(s);
    return ys[i] + (ys[i + 1] - ys[i]) * (s - i);
  });
  if (id === 'suzuka') track.multilevel = true;
  return track;
}

export function grandPrix(id: GrandPrixId): CircuitConfig {
  const v = venues[id], length = v.length;
  let track: Track | undefined;
  return {
    id, name: v.name, jp: v.jp, tag: 'GRAND PRIX · 周回', place: v.place, text: v.text, accent: v.accent,
    lapLength: length, track: () => track ??= buildTrack(id, v),
    stages: Array.from({ length: RACE_LAPS }, (_, i) => ({
      id: 'lap-' + (i+1), name: 'Lap ' + (i+1), jp: (i+1) + ' 周目', start: i*length, end: (i+1)*length, length,
    })),
    profile: { length: length * RACE_LAPS, roadHalfWidth: v.width, edgeLineOffset: v.width - 0.2,
      shoulderHalfWidth: v.width + 0.65, railOffset: v.rail, gradeShare: 0.65 },
    lanes: [-v.width / 2, v.width / 2], timeScale: { start: 1, bonus: 1 }, trafficScale: 0,
    startBanner: [v.name,'START / FINISH'], finishBanner: ['FINISH',v.name], previewShare: [0.01,0.13,0.19,0.23,0.28],
    tunnels: id === 'monaco' ? [{ start: 1580, end: 1985, name: 'TUNNEL DU PORT', jp: '港トンネル' }] : [], tunnelHill: false,
  };
}
