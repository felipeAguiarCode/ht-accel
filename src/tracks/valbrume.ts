import type { CircuitConfig } from '../circuits';
import type { CourseConfig, CourseVariant } from '../courses';
import { createTrack, type Track } from '../track';
import { gradeElevation, pieceHeading, piecesLength, smoothstep, stagesOf, type Piece } from '../trackPieces';

const stageLength = 3000;
const length = 4 * stageLength;
const start = -320;
const end = length + 800;
const seed = 19439;
const stages = stagesOf(stageLength, [
  ['reservoir', 'Represa', '貯水湖'],
  ['firs', 'Subida das Coníferas', '針葉樹の坂'],
  ['ridge', 'Crista Nevada', '雪の稜線'],
  ['village', 'Descida de Valbrume', '谷の集落'],
]);
const templates: readonly Piece[][] = [
  [[380, 310, 50], [150, 460, -64], [150, 265, 65], [140, 340, -51], [200, 500, -24], [120, 430, 24]],
  [[175, 140, 60], [190, 81, 168], [290, 85, -168], [270, 87, 165], [290, 89, -165], [190, 155, -60]],
  [[270, 245, -54], [350, 520, 36], [660, 670, 18], [92, 122, -110], [100, 125, 110], [100, 350, 22]],
  [[215, 140, -85], [190, 133, 125], [220, 155, -40], [435, 220, 65], [182, 220, -65], [245, 420, 22]],
];

/** Vary the road pieces within each sector, keeping the milestones at fixed distances. */
export function valbrumePlan(initialSeed = seed): Piece[][] {
  let state = initialSeed >>> 0;
  const variation = (range: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.round((state / 4294967296 * 2 - 1) * range);
  };
  return templates.map(template => {
    const pieces = template.map(([straight, radius, turn]): Piece => [straight + variation(8), radius + variation(3), turn]);
    return [...pieces, [stageLength - piecesLength(pieces), 300, 0]];
  });
}

const plan = valbrumePlan();
const ridgeStraight = stages[2].start + piecesLength(plan[2].slice(0, 2));
export const VALBRUME_GALLERY = { start: ridgeStraight + 96, end: ridgeStraight + 216 };
export const VALBRUME_TUNNEL = { start: ridgeStraight + 380, end: ridgeStraight + 625, name: 'Túnel da Agulha', jp: '針峰トンネル' };
export const VALBRUME_RESERVOIR = 465;
export const VALBRUME_VILLAGE = 10435;

const grades = [
  [0, .009], [1600, .024], [2910, .046], [4050, .061], [5220, .05],
  [6350, .033], [7360, .012], [8240, -.024], [9240, -.05], [10150, -.027],
  [10950, -.016], [11780, -.018], [12200, 0],
] as const;

function grade(distance: number): number {
  const index = grades.findIndex(([at]) => at >= distance);
  if (index <= 0) return grades[index === 0 ? 0 : grades.length - 1][1];
  const [from, low] = grades[index - 1];
  const [to, high] = grades[index];
  return low + (high - low) * smoothstep(from, to, distance);
}

// Stage speed envelope: 59 s, 77 s, 57 s and 61 s, using the project's mountain margins.
const courses: Partial<Record<CourseConfig['id'], CourseVariant>> = {
  free: { time: { start: 108, bonus: 109 } },
  easy: { time: { start: 94, bonus: 93 } },
  normal: { time: { start: 87, bonus: 86 } },
  hard: { time: { start: 82, bonus: 80 } },
  expert: { time: { start: 75, bonus: 74 } },
};

let track: Track | undefined;
export const VALBRUME: CircuitConfig = {
  id: 'valbrume', name: 'PASSO VALBRUME', jp: 'ヴァルブリュム峠',
  tag: 'PASSAGEM ALPINA', place: 'ALPES · EUROPA',
  text: 'Atravesse a represa, os pinheirais e a vila sob neve, com marcas de pneus na estrada compactada.',
  accent: '#91d5ed', stages,
  profile: { length, roadHalfWidth: 6.2, shoulderHalfWidth: 7.05, edgeLineOffset: 5.94, railOffset: 7.6, gradeShare: 1 },
  track: () => (track ??= createTrack({
    start, end, step: 2,
    heading: pieceHeading(start, end, [[-start, 300, 0], ...plan.flat()], 32),
    elevation: gradeElevation(start, end, 1250, grade),
  })),
  lanes: [-3.8, 0, 3.8], trafficScale: 0,
  timeScale: { start: 1, bonus: 1 }, courses,
  startBanner: ['PASSO VALBRUME', 'REPRESA · ALPES'], finishBanner: ['GOAL', 'VILA DE VALBRUME'],
  previewShare: [.085, .345, .615, .703, .925],
  tunnelHill: true, tunnels: [VALBRUME_TUNNEL], snowfall: true, packedSnow: true,
  snowShelter: [VALBRUME_GALLERY],
};
