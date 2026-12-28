import { createTrack, type Track } from '../track';
import { DEG, heightProfile, withBrows, pieceHeading, piecesLength, stagesOf, type Piece } from '../trackPieces';

/** The deck starts this far before the start line and runs this far past the goal (m). */
const RUN_UP = 320, RUN_OFF = 840;

export interface PieceCourse { track: Track; length: number }

/**
 * A point-to-point course on the moulded track (R403): straights and arcs, the height through knots given as shares of
 * the race distance, and a bank that follows the bends. `levels` crossings need `multilevel`.
 */
export function pieceCourse({ pieces, levels, bank, multilevel, brows = [] }: {
  pieces: readonly Piece[];
  levels: readonly (readonly [share: number, height: number])[];
  /** Steepest bank (degrees) and how quickly it is reached with the curvature. */
  bank: readonly [degrees: number, gain: number];
  multilevel?: boolean;
  /** Jumps (R410): where the road breaks over a brow (m). */
  brows?: readonly number[];
}): PieceCourse {
  const start = -RUN_UP;
  const length = Math.floor((piecesLength(pieces) + start) / 40) * 40;
  const end = length + RUN_OFF;
  const heading = pieceHeading(start, end, pieces, 90);
  const elevation = withBrows(heightProfile([[start, levels[0][1]], ...levels.map(([share, height]) => [Math.max(20, share * length), height] as const), [end, levels[levels.length - 1][1]]]), brows);
  const [steepest, gain] = bank;
  const lean = (distance: number) => -steepest * DEG * Math.tanh(gain * (heading(distance - 30) - heading(distance + 30)) / 60);
  const track = createTrack({ start, end, heading, elevation, bank: lean, step: 2 });
  if (multilevel) track.multilevel = true;
  return { track, length };
}

export const quarters = (length: number, names: Parameters<typeof stagesOf>[1]) => stagesOf(length / 4, names);
