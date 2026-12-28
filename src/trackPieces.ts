/**
 * Building blocks of a course centreline, shared by the circuits (circuits.ts) and the base-track generator
 * (development/tracks): a road made of straights and arcs, an elevation integrated from a grade, and stages cut by
 * length. Pure (no DOM, no three.js): the tests and the tools import it directly.
 */
import type { Stage } from './stages';

/** One piece of road: a straight of `straight` m, then an arc of `radius` m turning `degrees` (+ right). */
export type Piece = readonly [straight: number, radius: number, degrees: number];

export const DEG = Math.PI / 180;

export const smoothstep = (a: number, b: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Length of road the pieces cover: every straight plus every arc. */
export const piecesLength = (pieces: readonly Piece[]) => pieces.reduce((sum, [straight, radius, degrees]) => sum + straight + radius * Math.abs(degrees) * DEG, 0);

/**
 * Heading of straights and arcs with eased curvature at each end. The centred, raised-cosine ramp keeps
 * each bend's arc length and total turn. Opposing ramps sum where two bends meet, including short switchbacks.
 */
export function pieceHeading(start: number, end: number, pieces: readonly Piece[], transition = 36, initialHeading = 0): (distance: number) => number {
  const count = Math.ceil(end - start) + 2;
  const headings = new Float64Array(count);
  let cursor = 0;
  let turnSoFar = 0;
  let settled = 0;
  const ramps: { entry: number; exit: number; half: number; curvature: number; turn: number }[] = [];
  for (const [straight, radius, degrees] of pieces) {
    cursor += straight;
    const length = radius * Math.abs(degrees) * DEG;
    if (length > 0) ramps.push({
      entry: cursor, exit: cursor + length, half: Math.max(1, Math.min(transition * .69, radius * .42, length * .42)),
      curvature: Math.sign(degrees) / radius, turn: degrees * DEG,
    });
    cursor += length;
  }
  const integral = (x: number, half: number) => {
    if (x <= -half) return 0;
    if (x >= half) return x;
    const offset = x + half;
    return offset / 2 - half / Math.PI * Math.sin(Math.PI * offset / (2 * half));
  };
  for (let i = 0; i < count; i++) {
    while (settled < ramps.length && ramps[settled].exit + ramps[settled].half <= i) turnSoFar += ramps[settled++].turn;
    let rotation = turnSoFar;
    for (let bend = settled; bend < ramps.length && ramps[bend].entry <= i + transition; bend++) {
      const { entry, exit, half, curvature } = ramps[bend];
      rotation += curvature * (integral(i - entry, half) - integral(i - exit, half));
    }
    headings[i] = initialHeading - rotation;
  }
  const startHeading = headings[0] - initialHeading;
  return (distance: number) => {
    const x = Math.min(count - 1.000001, Math.max(0, distance - start));
    const i = Math.floor(x);
    return headings[i] - startHeading + (headings[i + 1] - headings[i]) * (x - i);
  };
}

/** Preserve the registered alignment of the two Aonami decks at their crossing. */
export function surveyedPieceHeading(start: number, end: number, pieces: readonly Piece[], transition: number): (distance: number) => number {
  const count = Math.ceil(end - start) + 2;
  const curvature = new Float64Array(count);
  let cursor = 0;
  for (const [straight, radius, degrees] of pieces) {
    cursor += straight;
    const length = radius * Math.abs(degrees) * DEG;
    curvature.fill(Math.sign(degrees) / radius, Math.round(cursor), Math.round(cursor + length));
    cursor += length;
  }
  const half = Math.max(1, Math.round(transition / 2));
  const prefix = new Float64Array(count + 1);
  for (let i = 0; i < count; i++) prefix[i + 1] = prefix[i] + curvature[i];
  const average = (i: number) => (prefix[Math.min(count, i + half + 1)] - prefix[Math.max(0, i - half)]) / (half * 2 + 1);
  const heading = new Float64Array(count);
  for (let i = 1; i < count; i++) heading[i] = heading[i - 1] - (average(i - 1) + average(i)) / 2;
  return distance => {
    const x = Math.min(count - 1.000001, Math.max(0, distance - start));
    const i = Math.floor(x);
    return heading[i] + (heading[i + 1] - heading[i]) * (x - i);
  };
}

/** Elevation from a grade function, integrated on a 1 m table. */
export function gradeElevation(start: number, end: number, top: number, grade: (distance: number) => number): (distance: number) => number {
  const count = Math.ceil(end - start) + 2;
  const heights = new Float64Array(count);
  heights[0] = top;
  for (let i = 1; i < count; i++) heights[i] = heights[i - 1] + grade(start + i - 0.5);
  return (distance: number) => {
    const x = Math.min(count - 1.000001, Math.max(0, distance - start));
    const i = Math.floor(x);
    return heights[i] + (heights[i + 1] - heights[i]) * (x - i);
  };
}

/** Stages of the same length, in order. */
export const stagesOf = (length: number, list: readonly [id: string, name: string, jp: string][]): Stage[] =>
  list.map(([id, name, jp], index) => ({ id, name, jp, start: index * length, end: (index + 1) * length, length }));

/** Stages of their own lengths, back to back from 0. */
export function stagesByLength(list: readonly [id: string, name: string, jp: string, length: number][]): Stage[] {
  let start = 0;
  return list.map(([id, name, jp, length]) => {
    const stage = { id, name, jp, start, end: start + length, length };
    start += length;
    return stage;
  });
}

/**
 * Height through [distance, height] knots (R403): a monotone cubic, so the road keeps climbing or falling between two
 * knots of the same slope sign and only levels out at a crest or a dip. Tabulated at 1 m.
 */
export function heightProfile(knots: readonly (readonly [distance: number, height: number])[]): (distance: number) => number {
  const slopes = knots.slice(1).map(([at, height], i) => (height - knots[i][1]) / (at - knots[i][0]));
  const tangents = knots.map((_, i) => {
    const before = slopes[i - 1], after = slopes[i];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    const near = knots[i][0] - knots[i - 1][0], far = knots[i + 1][0] - knots[i][0];
    return 3 * (near + far) / ((2 * far + near) / before + (far + 2 * near) / after);
  });
  const first = knots[0][0], count = Math.ceil(knots[knots.length - 1][0] - first) + 2;
  const heights = new Float64Array(count);
  for (let i = 0, knot = 0; i < count; i++) {
    const at = Math.min(first + i, knots[knots.length - 1][0]);
    while (knot < knots.length - 2 && at > knots[knot + 1][0]) knot++;
    const [from, low] = knots[knot], [to, high] = knots[knot + 1];
    const span = to - from, t = (at - from) / span, t2 = t * t, t3 = t2 * t;
    heights[i] = (2 * t3 - 3 * t2 + 1) * low + (t3 - 2 * t2 + t) * span * tangents[knot]
      + (3 * t2 - 2 * t3) * high + (t3 - t2) * span * tangents[knot + 1];
  }
  return distance => {
    const x = Math.min(count - 1.000001, Math.max(0, distance - first));
    const i = Math.floor(x);
    return heights[i] + (heights[i + 1] - heights[i]) * (x - i);
  };
}

/** A jump (R418): where its lip is (m) and what it is, a swell of the road or a bridge the road climbs onto. */
export interface Jump { at: number; kind: 'relief' | 'bridge' }

/**
 * How high the lip stands and how long the road takes to climb to it and to fall away behind it (m). The climb steepens
 * all the way to the lip, so the car leaves with an upward speed, and the long way down is where it lands.
 */
export const JUMP_SHAPES: Readonly<Record<Jump['kind'], { height: number; up: number; down: number }>> = {
  relief: { height: 2.3, up: 50, down: 66 },
  bridge: { height: 6, up: 88, down: 118 },
};
/** Half the length of road that rounds off the lip and both feet (m). */
const JUMP_EASE = 6;

/** Height a jump adds to the road, `along` metres past its lip. */
export function jumpHeight(kind: Jump['kind'], along: number): number {
  const { height, up, down } = JUMP_SHAPES[kind];
  if (along <= -up - JUMP_EASE || along >= down + JUMP_EASE) return 0;
  const raw = (x: number) => x <= 0 ? height * Math.max(0, 1 + x / up) ** 2 : height * (1 - smoothstep(0, down, x));
  let sum = 0;
  for (let i = -6; i <= 6; i++) sum += raw(along + i * JUMP_EASE / 6) * (Math.abs(i) === 6 ? .5 : 1);
  return sum / 12;
}

/** The jumps of a course on top of its own height: both feet meet the slope of the road. */
export function withJumps(height: (distance: number) => number, jumps: readonly Jump[]): (distance: number) => number {
  return distance => {
    let y = height(distance);
    for (const { at, kind } of jumps) y += jumpHeight(kind, distance - at);
    return y;
  };
}
