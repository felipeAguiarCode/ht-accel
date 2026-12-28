import { installTracks } from './content/roads';
/** The playable circuit and the track, stages and course settings shared by each mode. */
import { content } from './content/catalog';
import { setStages, type Stage } from './stages';
import { setActiveTrack, type RoadProfile, type Track } from './track';
import { smoothstep, type Jump } from './trackPieces';
import { setLanes } from './traffic';
import { COMMON } from './physics/handling';
import { COURSES, getCourse, variantCourse, type CourseConfig, type CourseVariant } from './courses';
import { setRoadObstacles, type RoadObstacle } from './obstacles';

import { FORJA_SOLAR } from './tracks/forjaSolar';
import { REINO_VULCAO } from './tracks/reinoVulcao';
import { REINO_SELVA } from './tracks/reinoSelva';
import { REINO_NUVENS } from './tracks/reinoNuvens';
import { REINO_GELO } from './tracks/reinoGelo';

import { ARCADE_CIRCUITS, type ArcadeCircuitId } from './tracks/arcadeCircuits';
export type CircuitId = 'forja-solar' | 'reino-vulcao' | 'reino-selva' | 'reino-nuvens' | 'reino-gelo' | ArcadeCircuitId;

export interface CircuitConfig {
  id: CircuitId;
  name: string;
  jp: string;
  /** Short tag on the circuit card. */
  tag: string;
  place: string;
  text: string;
  stages: readonly Stage[];
  profile: RoadProfile;
  /** Built on first use (the centreline tables take a few milliseconds). */
  track(): Track;
  /** Right-positive lane centres. */
  lanes: readonly number[];
  /** Multiplies the course's traffic count (a mountain pass has two lanes). */
  trafficScale: number;
  /** Multiplies the course's clock: seconds at the start and at each checkpoint. */
  timeScale: { start: number; bonus: number };
  /** Time of day of the circuit used in gameplay. */
  /** Start banner and finish banner texts. */
  startBanner: [string, string];
  finishBanner: [string, string];
  /** Course select backdrop: share of the race distance shown for each course card. */
  previewShare: readonly number[];
  /** Accent colour of the circuit card. */
  accent: string;
  /** Road tunnels (world/tunnels.ts draws them; the audio reverb follows `tunnelAt`). */
  tunnels: readonly Tunnel[];
  /** A hill over each tunnel (mountain roads); a city tunnel has only its portals. */
  tunnelHill: boolean;
  /**
   * The circuit's own take on some courses (names, traffic, clock), by course id; null: a course this circuit does not
   * run (R305: the underground expressway has four, one per traffic level).
   */
  courses?: Partial<Record<CourseConfig['id'], CourseVariant | null>>;
  /** A straight acceleration run: speed missions only (no drift missions). */
  straight?: boolean;
  /** World height of the sea under a skyway (R287): the circuit select shows how high the road runs over it. */
  seaLevel?: number;
  /**
   * Extreme speed in its tunnels (R305): this much more speed blur and speed lines once inside (0..1), on top of what
   * the tube's walls and lights already stream past.
   */
  tunnelRush?: number;
  /** Height of the street over an underground road (R305): the circuit card says how far under it the road runs. */
  streetLevel?: number;
  /** The HUD note when the car hits the side (R305: the tube has a wall, not a guardrail); default NO GUARD-RAIL. */
  wallNote?: string;
  /** Wagons standing on the road (R357): solid, the cars hit them and the rivals and the traffic go around them. */
  obstacles?: readonly RoadObstacle[];
  pointToPointOnly?: boolean;
  snowfall?: boolean;
  /** The entire road has a packed snow surface, including the sheltered sections. */
  packedSnow?: boolean;
  /** Open-sided roofs keep precipitation off the road without triggering tunnel lighting or reverb. */
  snowShelter?: readonly { start: number; end: number }[];
  lapLength?: number;
  /** The jumps of the course, or of one lap (R418). */
  jumps?: readonly Jump[];
}

/** One tunnel: course distances of its portals, and the names on the portal sign. */
export interface Tunnel {
  start: number;
  end: number;
  name: string;
  jp: string;
}

/** Distance (m) over which a portal fades the tunnel in: from 10 m before it to `TUNNEL_FADE` m inside. */
export const TUNNEL_FADE = 30;

const smooth = smoothstep;

// ------------------------------------------------------------------ registry

const playable = [FORJA_SOLAR, REINO_VULCAO, REINO_SELVA, REINO_NUVENS, REINO_GELO, ...ARCADE_CIRCUITS];
const authoredCircuits = installTracks(playable);
export const CIRCUITS: readonly CircuitConfig[] = authoredCircuits.filter(track => playable.some(base => base.id === track.id));
export let CIRCUIT = CIRCUITS[0];

export function getCircuit(id?: string | null): CircuitConfig {
  return CIRCUITS.find(circuit => circuit.id === id) ?? CIRCUITS[0];
}

/** Make `id` the circuit every module uses (stages, centreline, road width, lanes, drift road limits). */
export function selectCircuit(id?: string | null): CircuitConfig {
  const preview = typeof location !== 'undefined' && location.pathname.startsWith('/preview/');
  const circuit = (preview && authoredCircuits.find(track => track.id === id)) || getCircuit(id);
  CIRCUIT = circuit;
  setStages(circuit.stages);
  setActiveTrack(circuit.track(), circuit.profile);
  setLanes(circuit.lanes, circuit.profile.railOffset);
  setRoadObstacles(circuit.obstacles ?? []);
  // The carve law starts steering away from the edge 2.4 m inside it; off-road begins 0.6 m inside.
  COMMON.edgeStart = circuit.profile.roadHalfWidth - 2.4;
  COMMON.offRoadLateral = circuit.profile.roadHalfWidth - 0.6;
  return circuit;
}

/**
 * How far inside a tunnel `distance` is on `circuit` (default: the selected one): 0 in the open, rising from
 * 10 m before a portal to 1 at `TUNNEL_FADE` m inside, and back down toward the exit.
 */
export function tunnelAt(distance: number, circuit: CircuitConfig = CIRCUIT): number {
  if (circuit.lapLength) distance = ((distance % circuit.lapLength) + circuit.lapLength) % circuit.lapLength;
  let inside = 0;
  for (const tunnel of circuit.tunnels) {
    const depth = Math.min(distance - tunnel.start, tunnel.end - distance);
    if (depth <= -10) continue;
    const t = Math.min(1, (depth + 10) / (TUNNEL_FADE + 10));
    inside = Math.max(inside, t * t * (3 - 2 * t));
  }
  return inside;
}

/** R305: how much harder the radial blur works inside a tunnel built for speed (the speed lines: SPEED_LINES.tunnelBoost). */
export const TUNNEL_RUSH = { blur: 0.3 };

/** The circuit's tunnel rush at `distance` (0 in the open or on circuits without one … its `tunnelRush` deep inside). */
export function tunnelRushAt(distance: number, circuit: CircuitConfig = CIRCUIT): number {
  return (circuit.tunnelRush ?? 0) * tunnelAt(distance, circuit);
}

const circuitCourseCache = new Map<CircuitId, readonly CourseConfig[]>();

/** The five courses as `circuit` (default: the selected one) runs them: its own variants applied, built once. */
export function circuitCourses(circuit: CircuitConfig = CIRCUIT): readonly CourseConfig[] {
  let list = circuitCourseCache.get(circuit.id);
  if (!list) {
    // A course the circuit does not run (null) is left out (R305).
    list = COURSES.filter(course => circuit.courses?.[course.id] !== null).map(course => variantCourse(course, circuit.courses?.[course.id] ?? undefined));
    list = list.map(course => content.traffic.courses?.[course.id] ? { ...course, traffic: { ...course.traffic, ...content.traffic.courses[course.id] } } : course);
    circuitCourseCache.set(circuit.id, list);
  }
  return list;
}

/**
 * One course (by id, the default for an unknown id) as `circuit` runs it; on a circuit that does not run it, its
 * hardest course below that level (R305: the expert run on the underground expressway is its heavy traffic).
 */
export function circuitCourse(id: string | null | undefined, circuit: CircuitConfig = CIRCUIT): CourseConfig {
  const base = getCourse(id);
  const list = circuitCourses(circuit);
  return list.find(course => course.id === base.id) ?? list.filter(course => course.level <= base.level).at(-1) ?? list[0];
}

/** The course's clock on this circuit. */
export function circuitTime(circuit: CircuitConfig, time: { start: number; bonus: number }): { start: number; bonus: number } {
  return { start: Math.round(time.start * circuit.timeScale.start), bonus: Math.round(time.bonus * circuit.timeScale.bonus) };
}
