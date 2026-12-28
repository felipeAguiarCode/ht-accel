import { CatmullRomCurve3, Vector3 } from 'three';
import type { CircuitConfig } from './circuits';
import { closedCircuit, RACE_LAPS } from './tracks/closedCircuit';
export { RACE_LAPS, raceLap } from './tracks/closedCircuit';

export const AUTUMN_LAP = 1281;

// Survey points read from the published plan, starting on the pit straight in the
// normal direction. Map west becomes world +Z. Metric scale is fixed by the GT6 lap.
// Plan (figure 1, reverse direction): https://people.cs.pitt.edu/~afc13/research/ML/report.pdf
// GT6 dimensions: https://www.gtplanet.net/forum/threads/full-gt6-track-list-sorted.300702/
const plan = [
  [250,480], [196,480], [152,480], [143,478], [137,472], [136,463], [140,453], [151,445],
  [193,420], [233,398], [246,386], [250,376], [248,366], [240,356], [223,345], [206,335],
  [199,328], [196,319], [193,287], [193,275], [198,267], [210,262], [257,245],
  [300,230], [312,228], [323,231], [346,244], [353,250], [356,261], [356,284], [353,295],
  [345,302], [331,311], [326,318], [326,335], [326,358], [329,368], [344,381], [359,395],
  [362,404], [363,429], [363,452], [360,463], [351,474], [342,479], [330,480], [293,480],
];
const curve = new CatmullRomCurve3(plan.map(([x, y]) => new Vector3(y - 480, 0, 250 - x)), true);
curve.arcLengthDivisions = 6000;
const scale = AUTUMN_LAP / curve.getLength();
// One spatial table for rendering, tyres and both drivers. Distances stay unwrapped for timing.
const points = curve.getSpacedPoints(AUTUMN_LAP).map(point => point.multiplyScalar(scale));
const zMin = Math.min(...points.map(p => p.z)), zMax = Math.max(...points.map(p => p.z));
export function autumnElevation(z: number): number {
  const t = Math.max(0, Math.min(1, (z - zMin) / (zMax - zMin)));
  return 8 + 16.2 * (1 - t * t * (3 - 2 * t));
}
const track = closedCircuit(points, (_s, _x, z) => autumnElevation(z));
export const AUTUMN_RING: CircuitConfig = {
  id: 'autumn-ring-mini', name: 'AUTUMN RING MINI', jp: 'オータムリンク・ミニ', tag: 'CLUB CIRCUIT · 周回',
  place: 'AUTUMN MOTOR PARK', text: 'Brake downhill for the hairpin, climb through the woodland bends and link the double chicane back to the pit straight.',
  lapLength: AUTUMN_LAP, stages: Array.from({ length: RACE_LAPS }, (_, i) => ({
    id: 'lap-' + (i + 1), name: 'Lap ' + (i + 1), jp: (i + 1) + ' 周目', start: i * AUTUMN_LAP, end: (i + 1) * AUTUMN_LAP, length: AUTUMN_LAP,
  })),
  profile: { length: RACE_LAPS * AUTUMN_LAP, roadHalfWidth: 5.5, edgeLineOffset: 5.3, shoulderHalfWidth: 6.5, railOffset: 9, gradeShare: 0.6 },
  track: () => track, lanes: [-2.65, 2.65], trafficScale: 0, timeScale: { start: 1, bonus: 1 },
  startBanner: ['AUTUMN RING MINI', 'START / FINISH'], finishBanner: ['FINISH', 'AUTUMN RING MINI'],
  previewShare: [0.01, 0.04, 0.1, 0.18, 0.27], tunnels: [], tunnelHill: false, accent: '#ffae56',
};
