import * as THREE from 'three';
import { ROSSO_TRACK, SHOULDER_HALF_WIDTH, TOTAL_LENGTH, createFlatSample, getRoadSample } from '../track';
import { clamp, ease } from '../world/common';

export const CELL = 20;
/** Depth of the ground under a broken bridge (m, R428). */
export const CHASM = 34;
/** Slope of the mountain falling away from the road (m per m). */
const MOUNTAIN_SLOPE = 0.62;

export interface Massif { minX: number; minZ: number; nx: number; nz: number; height: Float32Array; distance: Float32Array; along: Float32Array }

/**
 * Heightfield of the mountain: max-plus distance transform of the road (a cone of slope MOUNTAIN_SLOPE under every
 * road point), plus the plain distance to the road for placing the forest and the course distance of the nearest
 * road point (which stretch of the pass a slope belongs to).
 */
export function buildMassif(options: { floor?: number; ridges?: number; carveRoad?: boolean; roadDepth?: number; alpine?: boolean } = {}): Massif {
  const floor = options.floor ?? -17;
  const ridgeHeight = options.ridges ?? 7;
  const flat = createFlatSample();
  const points: { x: number; y: number; z: number; s: number }[] = [];
  for (let s = -300; s <= TOTAL_LENGTH + 700; s += 6) { ROSSO_TRACK.sampleInto(s, flat); points.push({ x: flat.x, y: flat.y, z: flat.z, s }); }
  const margin = 900;
  const minX = Math.min(...points.map(p => p.x)) - margin, maxX = Math.max(...points.map(p => p.x)) + margin;
  const minZ = Math.min(...points.map(p => p.z)) - margin, maxZ = Math.max(...points.map(p => p.z)) + margin;
  const nx = Math.ceil((maxX - minX) / CELL) + 1, nz = Math.ceil((maxZ - minZ) / CELL) + 1;
  const height = new Float32Array(nx * nz).fill(-1e9);
  const distance = new Float32Array(nx * nz).fill(1e9);
  const along = new Float32Array(nx * nz).fill(0);
  for (const p of points) {
    const i = Math.round((p.x - minX) / CELL), j = Math.round((p.z - minZ) / CELL);
    const k = j * nx + i;
    const offset = Math.hypot(p.x - (minX + i * CELL), p.z - (minZ + j * CELL));
    height[k] = Math.max(height[k], p.y - 2.2 - offset * MOUNTAIN_SLOPE);
    if (offset < distance[k]) { distance[k] = offset; along[k] = p.s; }
  }
  const straight = CELL, diagonal = CELL * Math.SQRT2;
  const relax = (k: number, n: number, step: number) => {
    const h = height[n] - step * MOUNTAIN_SLOPE;
    if (h > height[k]) height[k] = h;
    const d = distance[n] + step;
    if (d < distance[k]) { distance[k] = d; along[k] = along[n]; }
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (i > 0) relax(k, k - 1, straight);
      if (j > 0) { relax(k, k - nx, straight); if (i > 0) relax(k, k - nx - 1, diagonal); if (i < nx - 1) relax(k, k - nx + 1, diagonal); }
    }
    for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
      const k = j * nx + i;
      if (i < nx - 1) relax(k, k + 1, straight);
      if (j < nz - 1) { relax(k, k + nx, straight); if (i < nx - 1) relax(k, k + nx + 1, diagonal); if (i > 0) relax(k, k + nx - 1, diagonal); }
    }
  }
  // Rolling ridges so the slopes are not perfect cones; the foot of the mountain sinks into the lake.
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i;
    const x = minX + i * CELL, z = minZ + j * CELL;
    const ridges = (Math.sin(x / 140 + Math.sin(z / 230)) * Math.cos(z / 170) + 0.5 * Math.sin((x + z) / 63)) * ridgeHeight * ease(25, 90, distance[k]);
    const d = distance[k];
    const spine = 0.5 + 0.5 * Math.sin(x / 212 + Math.cos(z / 284)) * Math.cos(z / 157 - x / 397);
    const alpine = options.alpine ? (52 + 130 * spine ** 1.8) * ease(39, 144, d) * (1 - ease(177, 440, d)) : 0;
    height[k] = Math.max(floor, height[k] + ridges + alpine);
  }
  if (options.carveRoad !== false) {
    // At switchbacks a higher road leg can raise the terrain across the lower one.
    // Lower all four vertices of each cell touched by the lower road corridor.
    const corridor = SHOULDER_HALF_WIDTH + 1;
    for (let s = -300; s <= TOTAL_LENGTH + 700; s += 4) {
      const sample = getRoadSample(s);
      for (let lane = -3; lane <= 3; lane++) {
        const lateral = lane * corridor / 3;
        const x = sample.position.x + sample.right.x * lateral;
        const z = sample.position.z + sample.right.z * lateral;
        const i = Math.floor((x - minX) / CELL);
        const j = Math.floor((z - minZ) / CELL);
        const k = j * nx + i;
        const ceiling = sample.position.y - (options.roadDepth ?? 0.45);
        for (const vertex of [k, k + 1, k + nx, k + nx + 1]) {
          height[vertex] = Math.min(height[vertex], ceiling);
        }
      }
    }
  }
  // R428: a chasm under every broken bridge.
  for (const gap of ROSSO_TRACK.gaps ?? []) for (let s = gap.start + 27; s <= gap.end - 27; s += 5) {
    const sample = getRoadSample(s);
    for (let lateral = -58; lateral <= 58; lateral += 8) {
      const x = sample.position.x + sample.right.x * lateral, z = sample.position.z + sample.right.z * lateral;
      const k = Math.floor((z - minZ) / CELL) * nx + Math.floor((x - minX) / CELL);
      const ceiling = sample.position.y - (options.roadDepth ?? .45) - CHASM * (1 - ease(26, 60, Math.abs(lateral)));
      for (const vertex of [k, k + 1, k + nx, k + nx + 1]) height[vertex] = Math.min(height[vertex], ceiling);
    }
  }
  return { minX, minZ, nx, nz, height, distance, along };
}

export function massifHeight(m: Massif, x: number, z: number): number {
  const fx = clamp((x - m.minX) / CELL, 0, m.nx - 1.001), fz = clamp((z - m.minZ) / CELL, 0, m.nz - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const k = j * m.nx + i;
  const h = m.height;
  return (h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + m.nx] * (1 - u) + h[k + m.nx + 1] * u) * v;
}

/** Vertical clearance probes only intersect the two triangles in their grid cell. */
export function useMassifRaycast(mesh: THREE.Mesh, m: Massif): void {
  const inverse = new THREE.Matrix4();
  const ray = new THREE.Ray();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const point = new THREE.Vector3();
  const positions = mesh.geometry.getAttribute('position');
  const indices = mesh.geometry.getIndex()!;
  const normalRaycast = mesh.raycast;
  mesh.raycast = (caster, hits) => {
    if (Math.abs(caster.ray.direction.y) !== 1) { normalRaycast.call(mesh, caster, hits); return; }
    ray.copy(caster.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
    if (Math.abs(ray.direction.y) < 0.999999) { normalRaycast.call(mesh, caster, hits); return; }
    const i = Math.floor((ray.origin.x - m.minX) / CELL);
    const j = Math.floor((ray.origin.z - m.minZ) / CELL);
    if (i < 0 || j < 0 || i >= m.nx - 1 || j >= m.nz - 1) return;
    const first = (j * (m.nx - 1) + i) * 6;
    for (let n = first; n < first + 6; n += 3) {
      a.fromBufferAttribute(positions, indices.getX(n));
      b.fromBufferAttribute(positions, indices.getX(n + 1));
      c.fromBufferAttribute(positions, indices.getX(n + 2));
      if (!ray.intersectTriangle(a, b, c, true, point)) continue;
      point.applyMatrix4(mesh.matrixWorld);
      const distance = point.distanceTo(caster.ray.origin);
      if (distance >= caster.near && distance <= caster.far) hits.push({ distance, object: mesh, point: point.clone() });
    }
  };
}
