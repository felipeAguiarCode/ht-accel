import { CatmullRomCurve3, Vector3 } from 'three';
import type { CircuitConfig } from '../circuits';
import { withStunts, type LoopPlan, type StuntCourse } from '../stunts';
import type { Track } from '../track';
import { withJumps, type Jump } from '../trackPieces';
import { closedCircuit, RACE_LAPS } from './closedCircuit';
import { WALL } from './pieceCourse';

const layouts = {
  'anel-ambar': {
    name: 'ANEL DO ÂMBAR', place: 'BAÍA DO ÂMBAR', length: 1976, lift: 13,
    text: 'Suba pelo anel sobre a baía, emende o S peraltado e prepare a saída da chicane para a reta.',
    anchors: [[0, 0], [0, 140], [0, 265], [-56, 345], [-153, 325], [-185, 246], [-103, 193], [13, 219], [118, 284], [178, 440], [334, 466], [486, 393], [496, 259], [408, 155], [345, 80], [415, -48], [324, -160], [195, -194], [77, -162], [12, -101]],
    flyover: [175, 425, 650, 960, 27],
  },
  'pico-cobalto': {
    name: 'PICO COBALTO', place: 'SERRA DO COBALTO', length: 2508, lift: 32,
    text: 'Contorne a espiral e cruze por cima da própria pista antes de descer para a reta.',
    anchors: [[0, 0], [0, 139], [0, 268], [47, 368], [141, 419], [242, 385], [260, 303], [212, 238], [110, 221], [23, 245], [-60, 305], [-106, 410], [-35, 522], [143, 581], [354, 567], [565, 506], [666, 375], [643, 213], [504, 100], [445, -35], [350, -164], [171, -197], [45, -160], [3, -90]],
    flyover: [320, 625, 950, 1330, 32],
  },
  'volta-da-caldera': {
    name: 'VOLTA DA CALDERA', place: 'REINO DO VULCÃO', length: 2280, lift: 26,
    text: 'Contorne a cratera, freie para o cotovelo sobre a lava e prepare a saída para a reta.',
    anchors: [[0, 0], [0, 225], [-54, 390], [42, 554], [222, 600], [423, 560], [548, 448], [543, 306], [430, 213], [480, 93], [354, -75], [156, -160], [40, -150], [0, -90]],
    flyover: undefined,
  },
} as const;

export type ArcadeCircuitId = keyof typeof layouts;

/** The jumps of every lap (R418). */
const JUMPS: Readonly<Record<ArcadeCircuitId, readonly Jump[]>> = {
  'anel-ambar': [{ at: 64, kind: 'relief' }, { at: 940, kind: 'relief' }],
  'pico-cobalto': [{ at: 68, kind: 'relief' }, { at: 1190, kind: 'broken' }],
  'volta-da-caldera': [{ at: 82, kind: 'relief' }, { at: 1800, kind: 'relief' }],
};
/** R427: the loop of every lap, on the fast bend by the crater. */
const LOOPS: Partial<Record<ArcadeCircuitId, readonly LoopPlan[]>> = { 'volta-da-caldera': [{ at: 800, side: -1 }] };
const RAIL = 9.75;

function buildTrack(jumps: readonly Jump[], length: number, lift: number, anchors: readonly (readonly [number, number])[], flyover?: readonly [number, number, number, number, number]): Track {
  const centre = new CatmullRomCurve3(anchors.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
  centre.arcLengthDivisions = length * 2;
  const scale = length / centre.getLength();
  const points = centre.getSpacedPoints(length).map(point => point.multiplyScalar(scale));
  const ramp = (start: number, end: number, distance: number) => {
    const t = Math.max(0, Math.min(1, (distance - start) / (end - start)));
    return t * t * (3 - 2 * t);
  };
  const track = closedCircuit(points, withJumps(distance => {
    const angle = distance / length * Math.PI * 2;
    const rise = flyover ? flyover[4] * (ramp(flyover[0], flyover[1], distance) - ramp(flyover[2], flyover[3], distance)) : 0;
    return 42 + rise + lift * (.36 * (1 - Math.cos(angle)) + .19 * (1 - Math.cos(angle * 2)));
  }, jumps));
  track.bank = distance => {
    const turn = (track.heading(distance - 13) - track.heading(distance + 13)) / 26;
    return Math.max(-.23, Math.min(.23, turn * 23));
  };
  if (flyover) track.multilevel = true;
  return track;
}

export const ARCADE_CIRCUITS: readonly CircuitConfig[] = (Object.keys(layouts) as ArcadeCircuitId[]).map(id => {
  const layout = layouts[id];
  // The layout is laid when it is first needed: its length with the loops is the same sum either way.
  let course: StuntCourse | undefined;
  const lay = () => course ??= withStunts(buildTrack(JUMPS[id], layout.length, layout.lift, layout.anchors, layout.flyover),
    { length: layout.length, width: 2 * (RAIL + WALL), loops: LOOPS[id], jumps: JUMPS[id], laps: RACE_LAPS });
  const length = LOOPS[id] ? lay().length : layout.length;
  return {
    id, name: layout.name, jp: '', tag: 'CIRCUITO · 3 VOLTAS', place: layout.place, text: layout.text, accent: '#ff8d28',
    lapLength: length, jumps: LOOPS[id] ? JUMPS[id].map(jump => ({ ...jump, at: lay().toCourse(jump.at) })) : JUMPS[id], track: () => lay().track,
    stages: Array.from({ length: RACE_LAPS }, (_, lap) => ({
      id: `lap-${lap + 1}`, name: `Volta ${lap + 1}`, jp: '', start: lap * length, end: (lap + 1) * length, length,
    })),
    profile: { length: length * RACE_LAPS, roadHalfWidth: 8.4, shoulderHalfWidth: 9.2, edgeLineOffset: 8.14, railOffset: RAIL, gradeShare: .65 },
    lanes: [-5.7, -1.9, 1.9, 5.7], seaLevel: 0, trafficScale: 0, timeScale: { start: 1, bonus: 1 },
    startBanner: [layout.name, 'START / FINISH'], finishBanner: ['FINISH', layout.name],
    previewShare: [.016, .071, .153, .229, .303], tunnels: [], tunnelHill: false,
  };
});
