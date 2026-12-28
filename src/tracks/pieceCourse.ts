import type { Stage } from '../stages';
import { withStunts, type LoopPlan } from '../stunts';
import { createTrack, type Track } from '../track';
import { DEG, heightProfile, pieceHeading, piecesLength, withJumps, type Jump, type Piece } from '../trackPieces';

/** The deck starts this far before the start line and runs this far past the goal (m). */
const RUN_UP = 320, RUN_OFF = 840;

/** Half width of the road with its walls, past the rail line (m). */
export const WALL = .6;

export interface PieceCourse {
  track: Track;
  length: number;
  /** The jumps where they are in the course, its loops included (R427). */
  jumps: readonly Jump[];
  quarters(names: readonly [id: string, name: string, jp: string][]): Stage[];
}

/** A base layout with its loops and broken bridges, and everything placed on it moved along with them. */
export function stuntCourse(base: Track, length: number, { jumps, loops, railOffset }: { jumps: readonly Jump[]; loops?: readonly LoopPlan[]; railOffset: number }): PieceCourse & { toCourse(base: number): number } {
  const course = withStunts(base, { length, width: 2 * (railOffset + WALL), loops, jumps });
  return {
    track: course.track, length: course.length, toCourse: course.toCourse,
    jumps: jumps.map(jump => ({ ...jump, at: course.toCourse(jump.at) })),
    quarters: names => names.map(([id, name, jp], i) => {
      const start = course.toCourse(i * length / 4), end = i === 3 ? course.length : course.toCourse((i + 1) * length / 4);
      return { id, name, jp, start, end, length: end - start };
    }),
  };
}

/**
 * A point-to-point course on the moulded track (R403): straights and arcs, the height through knots given as shares of
 * the race distance, and a bank that follows the bends. `levels` crossings need `multilevel`.
 */
export function pieceCourse({ pieces, levels, bank, multilevel, jumps = [], loops, railOffset }: {
  pieces: readonly Piece[];
  levels: readonly (readonly [share: number, height: number])[];
  /** Steepest bank (degrees) and how quickly it is reached with the curvature. */
  bank: readonly [degrees: number, gain: number];
  multilevel?: boolean;
  jumps?: readonly Jump[];
  loops?: readonly LoopPlan[];
  railOffset: number;
}): PieceCourse {
  const start = -RUN_UP;
  const length = Math.floor((piecesLength(pieces) + start) / 40) * 40;
  const end = length + RUN_OFF;
  const heading = pieceHeading(start, end, pieces, 90);
  const elevation = withJumps(heightProfile([[start, levels[0][1]], ...levels.map(([share, height]) => [Math.max(20, share * length), height] as const), [end, levels[levels.length - 1][1]]]), jumps);
  const [steepest, gain] = bank;
  const lean = (distance: number) => -steepest * DEG * Math.tanh(gain * (heading(distance - 30) - heading(distance + 30)) / 60);
  const track = createTrack({ start, end, heading, elevation, bank: lean, step: 2 });
  if (multilevel) track.multilevel = true;
  return stuntCourse(track, length, { jumps, loops, railOffset });
}
