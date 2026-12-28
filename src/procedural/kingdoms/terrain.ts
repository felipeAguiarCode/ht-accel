import * as THREE from 'three';
import type { NearRoad, TrackField } from './field';

/** What a theme makes of a point of the map. `heat` (0..1) is the glow of the lava on the rock. */
export interface Ground { y: number; color: THREE.Color; heat?: number }
export type Shape = (x: number, z: number, near: NearRoad) => number;

export interface Terrain {
  /** Height of the ground under a point, as it is drawn. */
  height(x: number, z: number): number;
}

/**
 * Cells on a side of a piece of the land, near and far. A cell is only two triangles: small pieces spared a few thousand
 * of them behind the camera and cost a draw call each, 199 in one view of the ice (R422).
 */
const TILES = [42, 28] as const;

/**
 * The land around the course (R403): a grid near the road and a coarse one to the horizon, both cut under every level
 * of the track by the field, so no hill can stand on the road.
 */
export function buildTerrain(root: THREE.Group, material: THREE.Material, field: TrackField, options: {
  shape: Shape;
  paint(x: number, y: number, z: number, slope: number, near: NearRoad, out: THREE.Color): number | void;
  /** Cell and reach of the near grid (m), then of the far one. */
  near?: readonly [cell: number, reach: number];
  far?: readonly [cell: number, reach: number];
  name: string;
}): Terrain {
  const { shape, paint, near = [18, 390], far = [84, 1650], name } = options;
  const limited = (x: number, z: number, road: NearRoad) => Math.min(shape(x, z, road), field.ceiling(x, z));
  const grids = [near, far].map(([cell, reach], level) => {
    const x0 = Math.floor((field.bounds.min.x - reach) / cell), z0 = Math.floor((field.bounds.min.y - reach) / cell);
    const nx = Math.ceil((field.bounds.max.x + reach) / cell) - x0 + 1, nz = Math.ceil((field.bounds.max.y + reach) / cell) - z0 + 1;
    const heights = new Float32Array(nx * nz).fill(NaN);
    const roads: (NearRoad | undefined)[] = new Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = (x0 + i) * cell, z = (z0 + j) * cell, road = field.near(x, z);
      if (road.distance > reach) continue;
      const at = j * nx + i;
      roads[at] = road;
      heights[at] = limited(x, z, road);
      // The coarse grid passes under the fine one and rises to meet it at its edge.
      if (level) heights[at] -= 26 * (1 - THREE.MathUtils.smoothstep(road.distance, near[1] - 130, near[1] + 6));
    }
    return { cell, x0, z0, nx, nz, heights, roads, reach };
  });
  const color = new THREE.Color();
  for (const [level, grid] of grids.entries()) {
    const { cell, x0, z0, nx, nz, heights, roads } = grid, tile = TILES[level];
    const height = (i: number, j: number, fallback: number) => {
      const y = i < 0 || j < 0 || i >= nx || j >= nz ? NaN : heights[j * nx + i];
      return Number.isNaN(y) ? fallback : y;
    };
    for (let tz = 0; tz < nz - 1; tz += tile) for (let tx = 0; tx < nx - 1; tx += tile) {
      const index = new Map<number, number>();
      const positions: number[] = [], normals: number[] = [], colors: number[] = [], heats: number[] = [], indices: number[] = [];
      const vertex = (i: number, j: number) => {
        const at = j * nx + i;
        const known = index.get(at);
        if (known !== undefined) return known;
        const x = (x0 + i) * cell, z = (z0 + j) * cell, y = heights[at];
        const dx = (height(i + 1, j, y) - height(i - 1, j, y)) / (2 * cell), dz = (height(i, j + 1, y) - height(i, j - 1, y)) / (2 * cell);
        const scale = 1 / Math.hypot(dx, 1, dz);
        const heat = paint(x, y, z, Math.hypot(dx, dz), roads[at]!, color) ?? 0;
        positions.push(x, y, z); normals.push(-dx * scale, scale, -dz * scale); colors.push(color.r, color.g, color.b); heats.push(heat);
        const next = index.size;
        index.set(at, next);
        return next;
      };
      for (let j = tz; j < Math.min(nz - 1, tz + tile); j++) for (let i = tx; i < Math.min(nx - 1, tx + tile); i++) {
        const corners = [j * nx + i, j * nx + i + 1, (j + 1) * nx + i, (j + 1) * nx + i + 1];
        if (corners.some(at => Number.isNaN(heights[at]))) continue;
        // The far grid leaves out what the near one covers.
        if (level && corners.every(at => roads[at]!.distance < near[1] - cell * 1.5)) continue;
        const [a, b, c, d] = [vertex(i, j), vertex(i + 1, j), vertex(i, j + 1), vertex(i + 1, j + 1)];
        // Split along the flatter diagonal: crests stay sharp.
        if (Math.abs(heights[corners[0]] - heights[corners[3]]) < Math.abs(heights[corners[1]] - heights[corners[2]])) indices.push(a, d, b, a, c, d);
        else indices.push(a, c, b, b, c, d);
      }
      if (!indices.length) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.name = name;
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setAttribute('heat', new THREE.Float32BufferAttribute(heats, 1));
      geometry.setIndex(indices);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.receiveShadow = level === 0;
      root.add(mesh);
    }
  }
  const [fine] = grids;
  return {
    height(x, z) {
      const u = x / fine.cell - fine.x0, v = z / fine.cell - fine.z0, i = Math.floor(u), j = Math.floor(v);
      if (i < 0 || j < 0 || i >= fine.nx - 1 || j >= fine.nz - 1) return NaN;
      const at = j * fine.nx + i, s = u - i, t = v - j, { heights: h, nx } = fine;
      return (h[at] * (1 - s) + h[at + 1] * s) * (1 - t) + (h[at + nx] * (1 - s) + h[at + nx + 1] * s) * t;
    },
  };
}
