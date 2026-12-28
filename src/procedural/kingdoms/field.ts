import * as THREE from 'three';
import { RAIL_OFFSET, TOTAL_LENGTH, getRoadSample } from '../../track';

/**
 * Where the course is, seen from any point of the map (R403). The scenery of the kingdoms is built from it: how far
 * and on which side the road is, and how high something may stand there without reaching any level of the track.
 */
export interface NearRoad {
  /** Plan distance to the centreline (m), signed offset (positive: scenery left), course distance and deck height there. */
  distance: number;
  lateral: number;
  along: number;
  y: number;
}

export interface TrackField {
  near(x: number, z: number): NearRoad;
  /** Highest point terrain may reach here: under every deck close by, climbing away from it. */
  ceiling(x: number, z: number): number;
  /** Highest point something solid of this footprint may reach: no limit beside the road, under the deck below it. */
  headroom(x: number, z: number, radius: number): number;
  /** Whether a decorative structure this wide may pass here at this height, over or under every level of the track. */
  clearAt(x: number, y: number, z: number, halfWidth: number): boolean;
  bounds: THREE.Box2;
}

const STEP = 8, COARSE = 4, CELL = 96;
/** The deck, its hull and the lowest edge of a banked one (m under the centreline). */
const HULL = 4.4;

export function createTrackField(from = -340, to = TOTAL_LENGTH + 760): TrackField {
  const count = Math.floor((to - from) / STEP) + 1;
  const xs = new Float64Array(count), ys = new Float64Array(count), zs = new Float64Array(count);
  const rx = new Float64Array(count), rz = new Float64Array(count), low = new Float64Array(count);
  const bounds = new THREE.Box2();
  const cells = new Map<number, number[]>();
  const key = (i: number, j: number) => i * 65537 + j;
  for (let i = 0; i < count; i++) {
    const { position, right, bank = 0 } = getRoadSample(from + i * STEP);
    xs[i] = position.x; ys[i] = position.y; zs[i] = position.z; rx[i] = right.x; rz[i] = right.z;
    low[i] = position.y - Math.abs(Math.tan(bank)) * (RAIL_OFFSET + .8);
    bounds.expandByPoint(new THREE.Vector2(position.x, position.z));
    const k = key(Math.floor(position.x / CELL), Math.floor(position.z / CELL));
    const list = cells.get(k);
    if (list) list.push(i); else cells.set(k, [i]);
  }
  const around = function* (x: number, z: number, reach: number): Generator<number> {
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++)
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) yield* cells.get(key(i, j)) ?? [];
  };
  return {
    bounds,
    near(x, z) {
      let best = Infinity, at = 0;
      for (let i = 0; i < count; i += COARSE) { const d = (x - xs[i]) ** 2 + (z - zs[i]) ** 2; if (d < best) { best = d; at = i; } }
      for (let i = Math.max(0, at - COARSE); i <= Math.min(count - 1, at + COARSE); i++) { const d = (x - xs[i]) ** 2 + (z - zs[i]) ** 2; if (d < best) { best = d; at = i; } }
      const lateral = -((x - xs[at]) * rx[at] + (z - zs[at]) * rz[at]);
      return { distance: Math.sqrt(best), lateral, along: from + at * STEP, y: ys[at] };
    },
    ceiling(x, z) {
      let top = Infinity;
      for (const i of around(x, z, 150)) {
        const d = Math.hypot(x - xs[i], z - zs[i]);
        // Two metres of slack for the spacing of the samples and of the terrain grid.
        top = Math.min(top, low[i] - HULL - 2 + Math.max(0, d - RAIL_OFFSET - 6) * 1.15);
      }
      return top;
    },
    headroom(x, z, radius) {
      let top = Infinity;
      const reach = RAIL_OFFSET + 5 + radius;
      for (const i of around(x, z, reach + STEP)) if (Math.hypot(x - xs[i], z - zs[i]) < reach + STEP * .5) top = Math.min(top, low[i] - HULL - 1);
      return top;
    },
    clearAt(x, y, z, halfWidth) {
      const reach = RAIL_OFFSET + halfWidth + 6;
      for (const i of around(x, z, reach + STEP)) {
        if (Math.hypot(x - xs[i], z - zs[i]) > reach + STEP * .5) continue;
        if (y > low[i] - 15 && y < ys[i] + 21) return false;
      }
      return true;
    },
  };
}

/** Centre and radius of a long bend, from three points of it. */
export function bendCentre(from: number, to: number): { x: number; z: number; radius: number } {
  const [a, b, c] = [from, (from * 2 + to) / 3, (from + to * 2) / 3].map(at => getRoadSample(at).position);
  const d = 2 * (a.x * (b.z - c.z) + b.x * (c.z - a.z) + c.x * (a.z - b.z));
  const p = (v: THREE.Vector3) => v.x * v.x + v.z * v.z;
  const x = (p(a) * (b.z - c.z) + p(b) * (c.z - a.z) + p(c) * (a.z - b.z)) / d;
  const z = (p(a) * (c.x - b.x) + p(b) * (a.x - c.x) + p(c) * (b.x - a.x)) / d;
  return { x, z, radius: Math.hypot(a.x - x, a.z - z) };
}
