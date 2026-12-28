/**
 * Costa Rossa: the original coast road. Sea, islands and sailboats on the right; palms, cypresses, villas, hill
 * villages and rocks inland; the pine pass (stage 2), the windy cliffs (stage 4) and the red cape town (stage 5).
 *
 * Refined in R281 with models that were already downloaded:
 * - tall Italian cypresses (rows by the road, pairs at the villas, clumps on the hills) instead of plain cones;
 * - queen palms on the seafront and by the road, smaller palms in the gardens;
 * - hill villages (borghi) of tall coloured townhouses in terraces up the slope, and the Capo Rosso town on both
 *   sides of the road with its harbour row, many windows lit at night;
 * - Mediterranean villas (terracotta roofs, ochre and salmon walls) scattered on the hills;
 * - a dry-stone wall along the inland verge, shrubs and bougainvillea, agaves on the sea-side sand;
 * - fishing boats moored in the bays, sea-view lay-bys behind concrete barriers, rocks down the cliffs and
 *   white kilometre stones with a red cap.
 * Every prop stands on the very surface the terrain strips draw (`coastGround`).
 */
import * as THREE from 'three';
import { TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../track';
import { CIRCUIT } from '../circuits';
import { UP, addInstances, clamp, createWater, ease, getMatrix, getSignTexture, getTerrainStrip, hash, KENNEY_HOUSE_WINDOWS, raceCentre, setWaterAtmosphere, type Chunk, type Materials, type ModelGlow, type WorldTheme } from './common';
import { PALMS, PINES, BROADLEAVES, treeAt } from '../procedural/trees';
import { rockGeometry } from '../procedural/sceneryRecipes';
import { nearTunnel } from './tunnels';

type Zone = 'coast' | 'mountain' | 'cliffs' | 'cape';
export const coastZone = (s: number): Zone => s >= 3200 && s <= 7000 ? 'mountain' : s > 10500 && s <= 14000 ? 'cliffs' : s > 14000 ? 'cape' : 'coast';
const zoneAt = coastZone;

const SAND = new THREE.Color(0xcebd91);
const EARTH = new THREE.Color(0x8a9f65);
const ROCK = new THREE.Color(0xbcad8d);
/** Sea level (world y). */
export const SEA_LEVEL = -6.5;

/** Terrain columns (scenery laterals) inland (side 1) and on the sea side (−1). */
const INLAND = [8.2, 10, 16, 29, 56, 105, 190] as const;
const SEASIDE = [-190, -85, -38, -23, -15, -10, -8.2] as const;

/** Height over the road of terrain column `j` at `s` (the same numbers the strips are built from). */
function columnRise(s: number, side: 1 | -1, j: number, roadY: number): number {
  if (side > 0) return -0.09 + Math.max(0, INLAND[j] - 16) * 0.21 * (0.65 + 0.35 * Math.sin(s / 82 + j * 0.9));
  const offset = SEASIDE[j];
  return offset < -14 ? THREE.MathUtils.lerp(-0.2, -9 - roadY, ease(14, 85, -offset)) : -0.09;
}

/**
 * Height (m over the road at `s`) of the coast's ground at scenery lateral `lateral`: inland it rises from the
 * verge into the hills, on the sea side it stays level to the sand's edge and then drops into the water. The terrain
 * strips draw exactly this surface (linear between their columns), so props placed with it neither float nor sink.
 */
export function coastGround(s: number, lateral: number): number {
  const roadY = getRoadSample(s).position.y;
  const side: 1 | -1 = lateral >= 0 ? 1 : -1;
  const columns = side > 0 ? INLAND : SEASIDE;
  const o = clamp(lateral, columns[0], columns[columns.length - 1]);
  if (Math.abs(lateral) < 8.2) return 0;
  for (let j = 0; j < columns.length - 1; j++) {
    if (o >= columns[j] && o <= columns[j + 1]) {
      const t = (o - columns[j]) / (columns[j + 1] - columns[j]);
      return THREE.MathUtils.lerp(columnRise(s, side, j, roadY), columnRise(s, side, j + 1, roadY), t);
    }
  }
  return columnRise(s, side, side > 0 ? columns.length - 1 : 0, roadY);
}

/** The water's edge on the sea side at `s`: the scenery lateral where the ground meets the sea, or null if out of reach. */
export function shoreLateral(s: number, reach = 90): number | null {
  const water = SEA_LEVEL - getRoadSample(s).position.y;
  for (let lateral = -14; lateral >= -reach; lateral -= 0.5) if (coastGround(s, lateral) <= water) return lateral;
  return null;
}

/** Hill villages (borghi) on the inland slope, and the Capo Rosso town (houses on both sides, the harbour row). */
export const BORGHI: readonly { start: number; end: number; town?: boolean }[] = [
  { start: 850, end: 1250 },
  { start: 2350, end: 2700 },
  { start: 7550, end: 7950 },
  { start: 9250, end: 9650 },
  { start: 15400, end: 17360, town: true },
];
const borgoAt = (s: number) => BORGHI.find(borgo => s >= borgo.start && s <= borgo.end) ?? null;
/** Fishing anchorages on the sea side: boats moored in the bay off the shore. */
export const ANCHORAGES = [1520, 8480, 16380] as const;
/** Boats of an anchorage: [along the road, out to sea from the anchorage line, swing on the mooring]. */
const MOORINGS = [[-14, 0, 0.2], [6, -6, -0.35], [-26, -13, 0.6], [20, -10, 2.9], [-4, -21, 3.3], [34, -2, -0.1], [-40, -4, 2.7]] as const;
/** Sea-view lay-bys (belvedere) behind a row of concrete barriers, high over the water. */
export const BELVEDERES = [4420, 12880] as const;
const BELVEDERE_LENGTH = 54;

/** The townhouses (KayKit: red, ochre, the blue and orange pair) and villas, by how they light up at night. */
const TOWNHOUSES = ['coast_townhouse_a', 'coast_townhouse_b', 'coast_townhouse_c'] as const;
const VILLAS = ['coast_villa_a', 'coast_villa_b', 'building_house'] as const;
/** Turn (on top of the road's heading) that faces a townhouse's front, windows and door, to the road from the inland side. */
const TOWNHOUSE_FACING = Math.PI;
/** Window panes of the KayKit townhouses (two sets of panes; the Kenney houses use `KENNEY_HOUSE_WINDOWS`). */
const KAYKIT_WINDOWS: ModelGlow = { cells: [[[0, 1 / 4, 1 / 8, 2 / 4]], [[0, 3 / 4, 2 / 8, 1]], [[0, 1 / 4, 1 / 8, 2 / 4], [0, 3 / 4, 2 / 8, 1]]], lit: 0.86 };

function addIslands(root: THREE.Group): void {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true });
  const transforms = Array.from({ length: 3 }, () => [] as THREE.Matrix4[]);
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  for (let i = 0; -650 + i * 395 < TOTAL_LENGTH + 1300; i++) {
    const z = -650 + i * 395;
    const s = getRoadSample(clamp(z, 0, TOTAL_LENGTH));
    const x = s.position.x - 600 - hash(i * 11) * 900;
    matrix.compose(new THREE.Vector3(x, -28, s.position.z + hash(i) * 600), quaternion, new THREE.Vector3(220 + hash(i * 4) * 340, 70 + hash(i * 7) * 140, 160 + hash(i * 3) * 250));
    transforms[i % transforms.length].push(matrix.clone());
  }
  transforms.forEach((group, i) => {
    const island = addInstances(root, rockGeometry(2, 2, 104 + i * 31, false, '#819d94'), material, group);
    if (island) island.name = 'Coastal rocky islands';
  });
}

function addSailboats(root: THREE.Group): void {
  const hullMaterial = new THREE.MeshStandardMaterial({ color: 0xf3ebd9, roughness: 0.65 });
  const mastMaterial = new THREE.MeshStandardMaterial({ color: 0xc6ac80, roughness: 0.75 });
  const hulls: THREE.Matrix4[] = [];
  const masts: THREE.Matrix4[] = [];
  const sails: THREE.Matrix4[] = [];
  for (let i = 0; i * 340 + 350 < TOTAL_LENGTH + 300; i++) {
    const sample = getRoadSample(i * 340 + 350);
    const p = sceneryPoint(sample, -130 - hash(i * 3) * 180);
    p.y = -5.9;
    const rotation = new THREE.Quaternion().setFromAxisAngle(UP, hash(i * 5) * Math.PI);
    hulls.push(new THREE.Matrix4().compose(p, rotation, new THREE.Vector3(2.4, 0.9, 9)));
    masts.push(new THREE.Matrix4().compose(p.clone().add(new THREE.Vector3(0, 5, 0)), rotation, new THREE.Vector3(0.12, 11, 0.12)));
    sails.push(new THREE.Matrix4().compose(p.clone().add(new THREE.Vector3(0, 1.5, 0)), rotation, new THREE.Vector3(1, 1, 1)));
  }
  addInstances(root, new THREE.BoxGeometry(1, 1, 1), hullMaterial, hulls);
  addInstances(root, new THREE.BoxGeometry(1, 1, 1), mastMaterial, masts);
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 9, 0, 0, 0, 5.3], 3));
  sail.computeVertexNormals();
  addInstances(root, sail, new THREE.MeshStandardMaterial({ color: 0xfff9e4, side: THREE.DoubleSide, roughness: 1 }), sails);
}

/** Inland (side 1): sand rising into green hills. Sea side (−1): sand and rock dropping into the water. */
function coastTerrain(start: number, end: number, side: 1 | -1): THREE.BufferGeometry {
  return getTerrainStrip(start, end, side === 1 ? INLAND : SEASIDE, (s, offset, j, roadY) => {
    const elevation = roadY + columnRise(s, side, j, roadY);
    const color = side < 0 ? SAND.clone().lerp(ROCK, ease(14, 60, -offset)) : SAND.clone().lerp(EARTH, ease(14, 100, offset));
    // Same per-vertex variation as before the circuits were split (index i of the strip ~ distance / 10).
    color.multiplyScalar(0.91 + hash(Math.round((s - start) / 10) * 107 + j + start) * 0.15);
    return { y: elevation, color };
  });
}

/** The asphalt of a sea-view lay-by: a ribbon on the level sand behind the rail. */
function laybyRibbon(start: number, end: number, left: number, right: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const steps = Math.ceil((end - start) / 3);
  const point = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const s = THREE.MathUtils.lerp(start, end, i / steps);
    const sample = getRoadSample(s);
    for (const lateral of [left, right]) {
      sceneryPoint(sample, lateral, point);
      point.y = sample.position.y + coastGround(s, lateral) + 0.04;
      positions.push(point.x, point.y, point.z);
    }
    if (i < steps) { const p = i * 2; indices.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export const COAST_THEME: WorldTheme = {
  models: [
    ...PALMS, ...PINES, ...BROADLEAVES, 'rock_large', 'rock_medium', 'rock_small', 'building_house', 'building_tower',
    'coast_cypress', 'coast_palm', 'miami_palm_curved', ...TOWNHOUSES, 'coast_villa_a', 'coast_villa_b',
    'coast_agave', 'coast_bougainvillea', 'touge_bush', 'touge_boat', 'road_barrier',
  ],
  modelGlow: {
    coast_villa_a: KENNEY_HOUSE_WINDOWS,
    coast_villa_b: KENNEY_HOUSE_WINDOWS,
    building_house: KENNEY_HOUSE_WINDOWS,
    coast_townhouse_a: KAYKIT_WINDOWS,
    coast_townhouse_b: KAYKIT_WINDOWS,
    coast_townhouse_c: { ...KAYKIT_WINDOWS, cells: [[[0, 3 / 4, 2 / 8, 1]]], lit: 0.8 },
  },
  lamps: { spacing: 32, layout: 'alternate' },
  kerbs: true,
  materials: () => ({
    trunk: new THREE.MeshStandardMaterial({ color: 0x8f6947, roughness: 1 }),
    stoneWall: new THREE.MeshStandardMaterial({ color: 0xb3a387, roughness: 1, flatShading: true }),
    wallCap: new THREE.MeshStandardMaterial({ color: 0xd8ccb4, roughness: 0.95 }),
    layby: new THREE.MeshStandardMaterial({ color: 0x5f676b, roughness: 0.95 }),
  }),
  background(root) {
    const sea = createWater(root, raceCentre(TOTAL_LENGTH), SEA_LEVEL);
    addIslands(root);
    addSailboats(root);
    return {
      update(elapsed) { sea.uniforms.time.value = elapsed; },
      setAtmosphere(atmosphere, glitter) { setWaterAtmosphere(sea, atmosphere, glitter); },
    };
  },
  chunk(chunk: Chunk, materials: Materials) {
    for (const side of [-1, 1] as const) {
      const terrain = new THREE.Mesh(coastTerrain(chunk.start, chunk.end, side), materials.terrain);
      terrain.receiveShadow = true;
      chunk.group.add(terrain);
    }
    const cubes = new THREE.BoxGeometry(1, 1, 1);
    const place = (model: string, s: number, lateral: number, scale: number, angle: number, sink = 0) => {
      chunk.placements[model].push({ distance: s, lateral, height: coastGround(s, lateral) - sink, angle, scale });
    };
    const quiet = (s: number, margin = 14) => nearTunnel(CIRCUIT, s, margin);

    // Roadside trees: palms by the sea and in the villages, wind-bent pines on the pass and the cliffs; a row of tall
    // cypresses behind the wall on every other slot; oaks up the hills.
    for (let s = Math.ceil(chunk.start / 31) * 31; s < chunk.end; s += 31) {
      const n = hash(s);
      const zone = zoneAt(s);
      const slot = Math.floor(s / 31);
      const coastal = zone === 'coast' || zone === 'cape' || (zone === 'cliffs' && n > 0.62);
      if (coastal) place(n > 0.48 ? treeAt(PALMS, s + 17) : 'coast_palm', s, 12.6 + n * 2.5, n > 0.78 ? 7 + n * 3 : 9 + n * 4, n * Math.PI * 2, 0.2);
      else place(treeAt(PINES, s + 19), s, 12.6 + n * 2.5, 8 + n * 9, n * Math.PI * 2, 0.3);
      // Seafront: queen palms (and now and then a leaning one) on the sand, closer together in the villages.
      if (zone !== 'mountain' && (slot % 3 === 0 || (borgoAt(s) && slot % 3 === 1))) {
        place(n > 0.7 ? 'miami_palm_curved' : 'coast_palm', s + 8, -12.6 - n * 1.4, n > 0.7 ? 9 + n * 3 : 10 + n * 4, n * 5, 0.2);
      }
      if (zone === 'mountain' || zone === 'cliffs') place(treeAt(PINES, s + 11), s + 12, 24 + n * 20, 13 + n * 8, n, 0.4);
      if (slot % 2 === 0 && !borgoAt(s + 8)) place('coast_cypress', s + 8, 18.7 + n * 1.5, 10 + n * 4, n * 6, 0.2);
      if (slot % 4 === 0) place(treeAt(BROADLEAVES, s + 13), s + 6, 34 + n * 19, 8 + n * 5, n, 0.3);
      // Clumps of cypresses on the hills of the pass and the coast (two or three together).
      if (hash(s * 1.9) < (zone === 'mountain' ? 0.45 : 0.22) && !borgoAt(s)) {
        const lateral = 38 + hash(s * 2.7) * 40;
        for (let k = 0; k < 2 + Math.floor(hash(s * 3.3) * 2); k++) place('coast_cypress', s + k * 4.2, lateral + k * 2.6, 11 + hash(s + k) * 6, k, 0.3);
      }
    }

    // Dry-stone wall along the inland verge (coast, villages, cape), with a pale cap; gaps at the villa drives.
    const wall: THREE.Matrix4[] = [];
    const cap: THREE.Matrix4[] = [];
    for (let s = Math.ceil(chunk.start / 4) * 4; s < chunk.end; s += 4) {
      const zone = zoneAt(s);
      if (zone === 'mountain' || (zone === 'cliffs' && !borgoAt(s)) || quiet(s, 10) || hash(Math.floor(s / 120) * 7.7) < 0.12 && (s % 120) < 8) continue;
      const lateral = 11.3;
      const ground = coastGround(s, lateral);
      wall.push(getMatrix(s + 2, lateral, ground + 0.42, new THREE.Vector3(0.62, 0.95, 4.04)));
      cap.push(getMatrix(s + 2, lateral, ground + 0.94, new THREE.Vector3(0.74, 0.1, 4.06)));
    }
    addInstances(chunk.detail, cubes, materials.stoneWall, wall);
    addInstances(chunk.detail, cubes, materials.wallCap, cap);

    // Shrubs behind the wall, some of them a flowering bougainvillea; agaves on the sea-side sand and cliff tops.
    for (let s = Math.ceil(chunk.start / 23) * 23; s < chunk.end; s += 23) {
      if (quiet(s)) continue;
      const n = hash(s * 4.3);
      const zone = zoneAt(s);
      if (zone !== 'mountain') {
        place(n < 0.35 ? 'coast_bougainvillea' : 'touge_bush', s, 12.4 + n * 0.8, n < 0.35 ? 1.5 + n * 1.5 : 1.2 + n * 1.2, n * 6, 0.15);
        if (n > 0.5) place('touge_bush', s + 5, 13.6, 1.1 + n, n * 3, 0.15);
      }
      if (zone !== 'mountain' || n < 0.3) {
        for (let k = 0; k < 1 + Math.floor(hash(s * 6.1) * 3); k++) {
          const lateral = -10.6 - hash(s * 2.1 + k) * 3.2;
          place('coast_agave', s + k * 2.3 + n * 8, lateral, 0.9 + hash(s + k * 3) * 0.9, hash(s * k + 1) * 6, 0.05);
        }
      }
    }

    // Rocks: boulders up the hills, small ones on the sand; down the cliffs, tall rocks and boulders to the water.
    for (let s = Math.ceil(chunk.start / 53) * 53; s < chunk.end; s += 53) {
      const n = hash(s * 5);
      const file = Math.floor(s / 53) % 2 ? 'rock_large' : 'rock_medium';
      if (!borgoAt(s)) place(file, s, 31 + n * 30, 7 + n * 15, n * 5, 0.8);
      place('rock_small', s + 16, -23 - n * 3, 2.5 + n * 3.5, n * 6, 0.4);
      // Down the cliffs: tall rocks and stones on the slope to the water, low enough to keep the sea in view.
      if (zoneAt(s) === 'cliffs' || zoneAt(s) === 'mountain') {
        for (let k = 0; k < 3; k++) {
          const lateral = -19 - k * 6.5 - hash(s * 3 + k) * 4;
          place(k === 1 ? 'rock_small' : 'rock_medium', s + 10 + k * 13, lateral, k === 1 ? 2.2 + hash(s + k) * 2.5 : 3.2 + hash(s + k * 9) * 3.5, hash(s * 7 + k) * 6, 0.9);
        }
      }
    }

    // Villas on the hills (terracotta roofs, ochre, salmon and cream walls), with two cypresses and a young palm.
    for (let s = Math.ceil(chunk.start / 105) * 105; s < chunk.end; s += 105) {
      const n = hash(s * 3);
      const zone = zoneAt(s);
      if (borgoAt(s) || (zone === 'mountain' && n < 0.55) || (zone === 'cliffs' && n < 0.6) || quiet(s, 30)) continue;
      const villa = VILLAS[Math.floor(hash(s * 1.3) * VILLAS.length)];
      const lateral = 29 + n * 12;
      place(villa, s + 12, lateral, 7.5 + n * 4, Math.PI * 0.5, 0.4);
      place('coast_cypress', s + 3, lateral - 5.5, 9 + n * 3, 0, 0.2);
      place('coast_cypress', s + 21, lateral - 5.5, 9.5 + n * 3, 1, 0.2);
      place(treeAt(PALMS, s + 33), s + 12, lateral - 7, 5 + n * 2, n * 4, 0.2);
      if (Math.floor(s / 105) % 2 === 0) {
        const far = 49 + n * 24;
        place(VILLAS[Math.floor(hash(s * 2.9) * VILLAS.length)], s + 35, far, 7 + n * 5, -0.25, 0.5);
        place('coast_cypress', s + 26, far - 4, 10 + n * 3, 2, 0.3);
      }
    }

    // Hill villages and the cape town: terraces of tall coloured townhouses facing the sea, each row higher up.
    for (const borgo of BORGHI) {
      if (borgo.end < chunk.start || borgo.start >= chunk.end) continue;
      const rows = borgo.town ? [21, 32, 44, 57, 71] : [23, 35, 48, 62];
      rows.forEach((lateral, row) => {
        for (let s = Math.max(chunk.start, borgo.start) + row * 5; s < Math.min(chunk.end, borgo.end); s += 15.5) {
          const n = hash(s * 7.9 + row * 13.1);
          if (n < 0.14 || quiet(s, 24)) continue;
          const house = TOWNHOUSES[Math.floor(hash(s * 1.7 + row) * TOWNHOUSES.length)];
          const tall = house === 'coast_townhouse_c' ? 13 + n * 4 : 10.5 + n * 3;
          place(house, s, lateral + (n - 0.5) * 3, tall, TOWNHOUSE_FACING + (n - 0.5) * 0.18, 0.6);
          if (n > 0.8) place('coast_cypress', s + 7, lateral + 4, 9 + n * 3, n, 0.3);
        }
      });
      if (!borgo.town) continue;
      // The harbour row across the road, its back to the water, with palms on the promenade in front.
      for (let s = Math.max(chunk.start, borgo.start + 40); s < Math.min(chunk.end, borgo.end - 40); s += 16) {
        const n = hash(s * 2.3);
        // Gaps between the houses keep glimpses of the sea and the moored boats.
        if (n < 0.38 || quiet(s, 24) || Math.abs(s - ANCHORAGES[2]) < 70) continue;
        place(TOWNHOUSES[Math.floor(hash(s * 4.1) * TOWNHOUSES.length)], s, -19.5 - n * 2, 10 + n * 3, TOWNHOUSE_FACING + Math.PI + (n - 0.5) * 0.12, 0.5);
      }
    }

    // Fishing anchorages: boats moored out in the bay, where the water shows past the convex slope (the shoreline
    // itself, ~80 m out and ~20 m down, is never in sight from the road).
    for (const anchorage of ANCHORAGES) {
      if (anchorage < chunk.start || anchorage >= chunk.end) continue;
      const shore = shoreLateral(anchorage);
      if (shore === null) continue;
      for (const [ds, dl, angle] of MOORINGS) {
        // Heights are over the road at each boat's own distance: the waterline there.
        const water = SEA_LEVEL - getRoadSample(anchorage + ds).position.y;
        chunk.placements.touge_boat.push({ distance: anchorage + ds, lateral: shore - 42 + dl, height: water - 0.5, angle: Math.PI / 2 + angle, scale: 3 });
      }
    }

    // Sea-view lay-bys: level asphalt behind the rail, a row of concrete barriers on the cliff edge.
    const barriers: [number, number][] = [];
    for (const belvedere of BELVEDERES) {
      const from = Math.max(chunk.start, belvedere), to = Math.min(chunk.end, belvedere + BELVEDERE_LENGTH);
      if (to - from < 2) continue;
      const pad = new THREE.Mesh(laybyRibbon(from, to, -15.6, -9.9), materials.layby);
      pad.receiveShadow = true;
      chunk.group.add(pad);
      for (let s = from + 0.7; s < to; s += 1.45) barriers.push([s, -16.1]);
    }
    for (const [s, lateral] of barriers) chunk.placements.road_barrier.push({ distance: s, lateral, height: coastGround(s, lateral) + 0.02, angle: Math.PI / 2, scale: 0.85 });

    // White kilometre stones with a red cap on the inland verge.
    const stones: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    for (let s = Math.ceil(chunk.start / 1000) * 1000; s < chunk.end; s += 1000) {
      if (s <= 0 || quiet(s, 10)) continue;
      const ground = coastGround(s, 10.3);
      stones.push(getMatrix(s, 10.3, ground + 0.36, new THREE.Vector3(0.42, 0.72, 0.24)));
      caps.push(getMatrix(s, 10.3, ground + 0.79, new THREE.Vector3(0.44, 0.16, 0.26)));
    }
    addInstances(chunk.detail, cubes, materials.white, stones);
    addInstances(chunk.detail, cubes, materials.red, caps);

    // Distant towers on the hills.
    if (chunk.start % 1500 === 0 && chunk.start > 0) place('building_tower', chunk.start + 130, 63, 23, 0.5, 1);
    if (zoneAt(chunk.start) === 'cape' && chunk.start % 600 === 0) place('building_tower', chunk.start + 210, 82 + hash(chunk.start) * 26, 19 + hash(chunk.start * 3) * 9, -0.4, 1);
  },
};
