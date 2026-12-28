/**
 * Course geometry shared by the simulation, the physics world and the renderer.
 *
 * Conventions (world space is Three.js / Rapier: Y up, right-handed):
 * - heading h: forward = (sin h, 0, cos h).
 * - right = forward × up = (−cos h, 0, sin h). This is the driver's (and the chase camera's) right.
 * - curvature is right-positive: κ > 0 is a right-hand bend (heading decreases with distance).
 * - lateral offsets used by gameplay are right-positive.
 *
 * The scenery generator predates the corrected frame and places objects with "scenery lateral"
 * offsets: positive = inland (screen-left), negative = sea (screen-right). Use `sceneryPoint` for those.
 */
import * as THREE from 'three';
import { COAST_STAGES } from './stages';
import type { GapSpan, LoopSpan } from './stunts';

/**
 * Road cross-section of the selected circuit. Live bindings: `setActiveTrack` (called by `selectCircuit` in
 * circuits.ts) swaps them, together with `ROSSO_TRACK`, the centreline every module samples.
 */
export interface RoadProfile {
  roadHalfWidth: number;
  shoulderHalfWidth: number;
  edgeLineOffset: number;
  railOffset: number;
  /** Length of the race (the last stage's end). */
  length: number;
  /** Share of gravity along the grade felt by the car (a downhill pass pulls the car down the mountain). */
  gradeShare?: number;
}

export const COAST_PROFILE: RoadProfile = { roadHalfWidth: 8.2, shoulderHalfWidth: 9.1, edgeLineOffset: 7.91, railOffset: 9.6, length: COAST_STAGES[COAST_STAGES.length - 1].end };

export let ROAD_HALF_WIDTH = COAST_PROFILE.roadHalfWidth;
export let SHOULDER_HALF_WIDTH = COAST_PROFILE.shoulderHalfWidth;
export let EDGE_LINE_OFFSET = COAST_PROFILE.edgeLineOffset;
export let RAIL_OFFSET = COAST_PROFILE.railOffset;
export let TOTAL_LENGTH = COAST_PROFILE.length;
export let GRADE_SHARE = 0;

export interface TrackDefinition {
  heading(distance: number): number;
  elevation(distance: number): number;
  bank?(distance: number): number;
  start: number;
  end: number;
  step?: number;
}

/** Allocation-free sample of the course centreline. */
export interface FlatSample {
  x: number;
  y: number;
  z: number;
  heading: number;
  curvature: number;
  /** dy/ds, the road grade. */
  grade: number;
}

export interface TrackProjection {
  distance: number;
  lateral: number;
  heading: number;
  curvature: number;
}

export interface Track {
  /** Distinct drivable levels can occupy the same plan coordinates. */
  multilevel?: boolean;
  /** R427: height that keeps two stretches of the planar physics apart (the elevation, unless the road is unrolled). */
  level?(distance: number): number;
  /** R427: the loops of the course, and the pieces of road that are missing (R428). */
  loops?: readonly LoopSpan[];
  gaps?: readonly GapSpan[];
  /** R427: the road unrolled for the physics, and the ground under its loops for the terrain. */
  readonly flat?: Track;
  ground?: Track;
  /** The driven track, seen from its ground view. */
  driven?: Track;
  /** R427: inside a loop, the road's own axes (true when there is one here). */
  frameInto?(distance: number, frame: RoadFrame): boolean;
  readonly lapLength?: number;
  /** R427: the lap of an unrolled circuit, which never closes on itself. */
  readonly raceLap?: number;
  /** A route selection can move future rail segments while retaining the current track and vehicle bodies. */
  readonly revision?: number;
  /** Extra half-width of a shared junction, used by both driven models. */
  roadWiden?(distance: number): number;
  railEnabled?(distance: number, side: number): boolean;
  readonly start: number;
  readonly end: number;
  readonly step: number;
  heading(distance: number): number;
  elevation(distance: number): number;
  /** Crossfall angle in radians, positive with the right side uphill. */
  bank?(distance: number): number;
  curvature(distance: number): number;
  sampleInto(distance: number, out: FlatSample): FlatSample;
  /** World x/z → course distance and right-positive lateral offset. `hint` warm-starts the search. */
  project(x: number, z: number, hint: number): TrackProjection;
  /** dy/ds at a distance (negative downhill). */
  grade(distance: number): number;
}

/** The axes of a road that stands on its edge or hangs upside down (R427). */
export interface RoadFrame { forward: THREE.Vector3; right: THREE.Vector3; up: THREE.Vector3 }

export const createFlatSample = (): FlatSample => ({ x: 0, y: 0, z: 0, heading: 0, curvature: 0, grade: 0 });

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function createTrack(definition: TrackDefinition): Track {
  const step = definition.step ?? 2;
  const start = definition.start;
  const count = Math.floor((definition.end - start) / step) + 1;
  const end = start + (count - 1) * step;
  const xs = new Float64Array(count);
  const zs = new Float64Array(count);
  const hs = new Float64Array(count);
  let x = 0;
  let z = start;
  for (let i = 0; i < count; i++) {
    const s = start + i * step;
    if (i > 0) {
      // Midpoint heading keeps the integrated centreline identical to the original course.
      const mid = definition.heading(s - step / 2);
      x += Math.sin(mid) * step;
      z += Math.cos(mid) * step;
    }
    xs[i] = x;
    zs[i] = z;
    hs[i] = definition.heading(s);
  }

  const heading = (distance: number) => definition.heading(clamp(distance, start, end));
  const elevation = (distance: number) => definition.elevation(clamp(distance, start, end));
  const curvature = (distance: number) => -(heading(distance + 1) - heading(distance - 1)) / 2;

  /** Cubic Hermite interpolation of x/z between nodes, using the analytic heading as the tangent. */
  function positionInto(distance: number, out: FlatSample): void {
    const d = clamp(distance, start, end - 1e-6);
    const index = Math.min(count - 2, Math.floor((d - start) / step));
    const t = (d - start - index * step) / step;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    const h0 = hs[index];
    const h1 = hs[index + 1];
    out.x = h00 * xs[index] + h10 * step * Math.sin(h0) + h01 * xs[index + 1] + h11 * step * Math.sin(h1);
    out.z = h00 * zs[index] + h10 * step * Math.cos(h0) + h01 * zs[index + 1] + h11 * step * Math.cos(h1);
    // Beyond the sampled range, extend along the end tangent so callers never see a frozen point.
    if (distance > end) {
      out.x += Math.sin(hs[count - 1]) * (distance - end);
      out.z += Math.cos(hs[count - 1]) * (distance - end);
    } else if (distance < start) {
      out.x += Math.sin(hs[0]) * (distance - start);
      out.z += Math.cos(hs[0]) * (distance - start);
    }
  }

  function sampleInto(distance: number, out: FlatSample): FlatSample {
    positionInto(distance, out);
    out.y = elevation(distance);
    out.heading = heading(distance);
    out.curvature = curvature(distance);
    out.grade = (elevation(distance + 1) - elevation(distance - 1)) / 2;
    return out;
  }

  const scratch = createFlatSample();

  function project(px: number, pz: number, hint: number): TrackProjection {
    // Walk the 2 m polyline from the hint until the point falls inside a segment.
    let index = clamp(Math.floor((clamp(hint, start, end) - start) / step), 0, count - 2);
    let t = 0;
    for (let guard = 0; guard < count; guard++) {
      const ax = xs[index];
      const az = zs[index];
      const bx = xs[index + 1] - ax;
      const bz = zs[index + 1] - az;
      t = ((px - ax) * bx + (pz - az) * bz) / (bx * bx + bz * bz);
      if (t < 0 && index > 0) index--;
      else if (t > 1 && index < count - 2) index++;
      else break;
    }
    let distance = start + (index + clamp(t, index === 0 ? -1e9 : 0, index === count - 2 ? 1e9 : 1)) * step;
    // Two Newton refinements on the smooth curve.
    for (let i = 0; i < 2; i++) {
      positionInto(distance, scratch);
      const h = heading(distance);
      distance += (px - scratch.x) * Math.sin(h) + (pz - scratch.z) * Math.cos(h);
    }
    positionInto(distance, scratch);
    const h = heading(distance);
    const lateral = (px - scratch.x) * -Math.cos(h) + (pz - scratch.z) * Math.sin(h);
    return { distance, lateral, heading: h, curvature: curvature(distance) };
  }

  const grade = (distance: number) => (elevation(distance + 1) - elevation(distance - 1)) / 2;

  return { start, end, step, heading, elevation, curvature, sampleInto, project, grade,
    ...(definition.bank ? { bank: definition.bank } : {}) };
}

// ---------------------------------------------------------------------------------------------
// The coast course, Costa Rossa (17.5 km, five stages). The first three stages (0–10.5 km) are unchanged;
// stage 4 climbs the windy cliffs, stage 5 sweeps down to the red cape.

const smooth = (a: number, b: number, value: number) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function getCourseHeading(distance: number): number {
  const s = Math.max(0, distance - 180);
  const coastal = 0.48 * Math.sin(s / 390) + 0.19 * Math.sin(s / 155);
  const mountain = 0.63 * Math.sin(s / 240) + 0.21 * Math.sin(s / 115);
  const sunset = 0.53 * Math.sin(s / 310) + 0.18 * Math.sin(s / 125);
  // Stage 4: tighter cliff-top sweepers. Stage 5: long, fast bends out to the cape.
  const cliffs = 0.58 * Math.sin(s / 260) + 0.2 * Math.sin(s / 122);
  const cape = 0.5 * Math.sin(s / 380) + 0.2 * Math.sin(s / 150);
  const mountainBlend = smooth(2900, 3650, distance) * (1 - smooth(6250, 7050, distance));
  const endBlend = smooth(6500, 7300, distance);
  const cliffBlend = smooth(10500, 11400, distance) * (1 - smooth(13700, 14600, distance));
  const capeBlend = smooth(13700, 14600, distance);
  let base = lerp(coastal, sunset, endBlend);
  base = lerp(base, mountain, mountainBlend);
  base = lerp(base, cliffs, cliffBlend);
  base = lerp(base, cape, capeBlend);
  return base * smooth(160, 520, distance);
}

function getCourseElevation(distance: number): number {
  const rolling = 8 + 4.5 * Math.sin(distance / 620) + 1.8 * Math.sin(distance / 195);
  const mountain = 48 * smooth(3000, 4400, distance) * (1 - smooth(5900, 7350, distance));
  // The cliff road rises over the sea, then drops back down toward the cape.
  const cliffs = 30 * smooth(10700, 11900, distance) * (1 - smooth(13300, 14700, distance));
  return lerp(8, rolling, smooth(100, 700, distance)) + mountain + cliffs;
}

/** The coast road. */
export const COAST_TRACK = createTrack({ heading: getCourseHeading, elevation: getCourseElevation, start: -300, end: COAST_PROFILE.length + 800, step: 2 });

/** Centreline of the selected circuit (the coast road until another circuit is selected). */
export let ROSSO_TRACK: Track = COAST_TRACK;

/** Switch the centreline and the road cross-section (see `selectCircuit`). */
export function setActiveTrack(track: Track, profile: RoadProfile): void {
  ROSSO_TRACK = track;
  ROAD_HALF_WIDTH = profile.roadHalfWidth;
  SHOULDER_HALF_WIDTH = profile.shoulderHalfWidth;
  EDGE_LINE_OFFSET = profile.edgeLineOffset;
  RAIL_OFFSET = profile.railOffset;
  TOTAL_LENGTH = profile.length;
  GRADE_SHARE = profile.gradeShare ?? 0;
}

// ---------------------------------------------------------------------------------------------
// Three.js helpers used by the renderer and scenery.

export interface RoadSample {
  position: THREE.Vector3;
  /** Unit tangent including the grade. */
  forward: THREE.Vector3;
  /** Horizontal unit vector to the driver's right (forward × up). */
  right: THREE.Vector3;
  heading: number;
  /** Right-positive curvature, 1/m. */
  curvature: number;
  bank?: number;
  /** Inside a loop (R427): the way up of the road there. */
  up?: THREE.Vector3;
}

const sampleScratch = createFlatSample();

/** Distance along the fixed course; positive lateral offsets are to the driver's right. */
export function getRoadSample(distance: number, track: Track = ROSSO_TRACK): RoadSample {
  const s = track.sampleInto(distance, sampleScratch);
  const h = s.heading;
  if (track.loops) {
    const frame = { forward: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3() };
    if (track.frameInto?.(distance, frame)) return { position: new THREE.Vector3(s.x, s.y, s.z), heading: h, curvature: 0, ...frame };
  }
  return {
    position: new THREE.Vector3(s.x, s.y, s.z),
    forward: new THREE.Vector3(Math.sin(h), s.grade, Math.cos(h)).normalize(),
    right: new THREE.Vector3(-Math.cos(h), 0, Math.sin(h)),
    heading: h,
    curvature: s.curvature,
    bank: track.bank?.(distance),
  };
}

/** Point on the road plane at a gameplay (right-positive) lateral offset. */
export function roadPoint(sample: RoadSample, lateral: number, target = new THREE.Vector3()): THREE.Vector3 {
  target.copy(sample.position).addScaledVector(sample.right, lateral);
  if (sample.bank) target.y += lateral * Math.tan(sample.bank);
  return target;
}

/** Point at a scenery lateral offset (positive = inland / screen-left, negative = sea / screen-right). */
export function sceneryPoint(sample: RoadSample, sceneryLateral: number, target = new THREE.Vector3()): THREE.Vector3 {
  return roadPoint(sample, -sceneryLateral, target);
}

/** Point over (or under) the road, `height` along its own way up. */
export function overRoad(sample: RoadSample, point: THREE.Vector3, height: number): THREE.Vector3 {
  if (sample.up) return point.addScaledVector(sample.up, height);
  point.y += height;
  return point;
}

/** Runs `build` with another view of the selected course: the ground under its loops, for the terrain (R427). */
export function onTrack<T>(track: Track | undefined, build: () => T): T {
  if (!track || track === ROSSO_TRACK) return build();
  const driven = ROSSO_TRACK;
  ROSSO_TRACK = track;
  try { return build(); } finally { ROSSO_TRACK = driven; }
}
