import type { LoopPlan } from '../../stunts';
import { createTrack, type Track } from '../../track';
import { DEG, pieceHeading, piecesLength, smoothstep, withJumps, type Jump, type Piece } from '../../trackPieces';

const START = -320;
const WAYPOINTS = [
  [0, START, 0], [0, 900, 285], [450, 1500, 250], [450, 2700, 265],
  [1100, 3230, 235], [1900, 2940, 238], [1990, 2050, 221], [1540, 1700, 228],
  [1120, 1980, 194], [-700, 1980, 263], [-1170, 2400, 257], [-1290, 3300, 274],
  [-1950, 3670, 260], [-1820, 4500, 262], [-1090, 5090, 235], [-450, 4880, 211],
  [160, 5380, 245], [850, 5900, 0],
] as const;

const DECK_LEVELS = [
  [0, 47], [.055, 53], [.145, 46], [.237, 93], [.306, 111], [.37, 81], [.406, 130],
  [.444, 139], [.516, 155], [.599, 111], [.68, 126], [.743, 92],
  [.82, 70], [.878, 108], [.94, 82], [1, 56],
] as const;

/** The jumps of the course (R418), on its straights and clear of the gates and of the decks above. */
export const FORJA_SOLAR_JUMPS: readonly Jump[] = [
  { at: 480, kind: 'bridge' }, { at: 1250, kind: 'relief' }, { at: 2100, kind: 'broken' }, { at: 3200, kind: 'relief' },
  { at: 4000, kind: 'bridge' }, { at: 6750, kind: 'bridge' }, { at: 7750, kind: 'relief' }, { at: 8450, kind: 'relief' },
  { at: 9150, kind: 'bridge' }, { at: 10030, kind: 'relief' }, { at: 11600, kind: 'broken' }, { at: 13150, kind: 'bridge' },
  { at: 13980, kind: 'relief' },
];
/** R427: on the longest straight, well past the gate of the double bridge. */
export const FORJA_SOLAR_LOOPS: readonly LoopPlan[] = [{ at: 7330, side: 1 }];

export function orangeTrackLayout(seed = 49103): { track: Track; length: number; joints: number[] } {
  let randomState = seed >>> 0;
  const jitter = (range: number) => {
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
    return (randomState / 4294967296 * 2 - 1) * range;
  };
  const vertices = WAYPOINTS.map(([x, z, radius], index) => index > 1 && index < WAYPOINTS.length - 1
    ? [x + jitter(20), z + jitter(20), radius + jitter(11)] : [x, z, radius]);
  const legs = vertices.slice(1).map(([x, z], index) => {
    const [a, b] = vertices[index];
    return { yaw: Math.atan2(x - a, z - b), length: Math.hypot(x - a, z - b) };
  });
  const pieces: Piece[] = [];
  const joints: number[] = [];
  let previous = 0;
  let cursor = START;
  for (let i = 0; i < legs.length - 1; i++) {
    const turn = legs[i].yaw - legs[i + 1].yaw;
    const angle = Math.atan2(Math.sin(turn), Math.cos(turn));
    const radius = vertices[i + 1][2];
    const tangent = radius * Math.tan(Math.abs(angle) / 2);
    const straight = legs[i].length - previous - tangent;
    if (straight < 0) throw Error('Overlapping orange-track bends');
    pieces.push([straight, radius, angle / DEG]);
    joints.push(cursor + straight, cursor + straight + radius * Math.abs(angle));
    cursor = joints[joints.length - 1];
    previous = tangent;
  }
  pieces.push([legs[legs.length - 1].length - previous, 1, 0]);
  const length = Math.floor((piecesLength(pieces) + START) / 40) * 40;
  const end = length + 800;
  const heading = pieceHeading(START, end, pieces, 116);
  const elevation = withJumps(distance => {
    const fraction = Math.max(0, Math.min(1, distance / length));
    if (fraction === 0) return DECK_LEVELS[0][1];
    const index = DECK_LEVELS.findIndex(([at]) => at >= fraction);
    const [from, low] = DECK_LEVELS[index - 1], [to, high] = DECK_LEVELS[index];
    return low + (high - low) * smoothstep(from, to, fraction);
  }, FORJA_SOLAR_JUMPS);
  const bank = (distance: number) => {
    const curvature = (heading(distance - 30) - heading(distance + 30)) / 60;
    return -26 * DEG * Math.tanh(238 * curvature) / .8;
  };
  return { track: Object.assign(createTrack({ start: START, end, heading, elevation, bank, step: 2 }), { multilevel: true }), length, joints };
}
