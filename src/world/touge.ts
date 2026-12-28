/**
 * Tsukimi Touge: a mountain pass run downhill at night. A forested massif shaped around the road (each road
 * point carves a cone of mountain under it), cuttings on the uphill side, guardrails with reflectors over the
 * drop, hairpin warning signs, a lake at the bottom and the lights of the valley town far below.
 *
 * Each stage has its own look (R244):
 * - the summit: grassy banks with pampas grass, sprayed-concrete cuts, a flat car park with the vending machines,
 *   the shrine and the wooden marker of the pass, snow poles over the drop;
 * - Hairpin Alley: tall cuts held by a concrete crib frame, a curve mirror, a floodlight, a numbered board and the
 *   rubber of earlier runs at each of the five hairpins;
 * - Shirakaba Forest: white birches by the road and a deciduous forest down the slopes, rockfall nets over mossy
 *   rock, deer warnings;
 * - Mizuumi Finish: low masonry walls, maples, reeds and cattails at the water, a jetty with rowboats, the village.
 *
 * Refined in R281 with models that were already downloaded (nothing reactive: the drifting petals stay on the
 * cherry-blossom pass): tall cedars among the pines at the summit and in the hairpins, a fern undergrowth on the
 * forest verges and the cut tops, the village windows lit at night, and a small lakeside railway halt after the
 * Kohan tunnel, its name boards lit.
 * Every prop stands on the very surface the terrain strips draw (`roadsideRise`), so none floats or sinks.
 */
import * as THREE from 'three';
import { BIRCHES, PINES, treeAt } from '../procedural/trees';
import { plant, plantSeed } from '../procedural/vegetation';
import { addStreetLampBeams } from './streetLamps';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, ROSSO_TRACK, SHOULDER_HALF_WIDTH, TOTAL_LENGTH, getRoadSample, sceneryPoint, type Track } from '../track';
import { buildMassif, CELL, massifHeight, useMassifRaycast, type Massif } from '../procedural/massif';
import { STAGES } from '../stages';
import { CIRCUIT } from '../circuits';
import { addInstances, markGuardrails, canvasTexture, clamp, createWater, ease, getMatrix, getRoadClearance, getTerrainStrip, hash, isCleared, KENNEY_HOUSE_WINDOWS, raceCentre, setWaterAtmosphere, type Chunk, type Materials, type WorldTheme } from './common';
import { nearTunnel } from './tunnels';
import type { RoadClearance } from './clearance';
import { arrowBoardTexture, cautionTexture, curveMirrorDisc, curveMirrorFrame, faceTexture, gutterTexture, hairpinBoardTexture, mirrorTexture, passMarkerTexture, skidTexture, snowPoleTexture, speedLimitTexture, type FaceKind } from '../procedural/tougeArt';

export const LAKE_LEVEL = -3;

const FOREST = new THREE.Color(0x2d4a33);
const FOREST_DARK = new THREE.Color(0x1f3526);
const FOREST_BIRCH = new THREE.Color(0x3f5a33);
const SHORE = new THREE.Color(0x6f6650);
const ROCK = new THREE.Color(0x8b8a84);
const CONCRETE = new THREE.Color(0xa7a59b);
const VERGE = new THREE.Color(0x56703f);
const PAMPAS = new THREE.Color(0x8a8150);

/** Scenery lateral (m past the centreline) where the roadside terrain starts: just inside the shoulder edge. */
export const tougeVerge = () => SHOULDER_HALF_WIDTH - 0.05;

/**
 * Which side the mountain rises on (scenery lateral sign: +1 = screen-left). The pass winds across the face of
 * the mountain, so the cutting changes side every few hundred metres; |value| < 1 blends both into banks.
 */
export function wallSide(s: number): number {
  return clamp(Math.sin(s / 260 + 1.7 * Math.sin(s / 610) + 0.6) * 2.6, -1, 1);
}

/** Stretch of the pass at course distance `s`: 0 summit, 1 Hairpin Alley, 2 Shirakaba Forest, 3 the lake (by stage). */
export function tougeZone(s: number): 0 | 1 | 2 | 3 {
  let zone = 0;
  for (let i = 1; i < Math.min(4, STAGES.length); i++) if (s >= STAGES[i].start) zone = i;
  return zone as 0 | 1 | 2 | 3;
}

/** A value per stretch, blended over 240 m around each stage line. */
function zoneMix(s: number, values: readonly [number, number, number, number]): number {
  let value = values[0];
  for (let i = 1; i < 4; i++) {
    const at = STAGES[i]?.start ?? Infinity;
    value += (values[i] - values[i - 1]) * ease(at - 120, at + 120, s);
  }
  return value;
}

/** Height of the cuttings (m over the road at 9 m from the verge): low banks at the summit, tall in the hairpins. */
const CUT_HEIGHT = [6.5, 10.5, 8, 4.5] as const;
/** How rough the ground is (the engineered faces are smooth). */
const ROUGHNESS = [1, 0.2, 0.7, 0.3] as const;
/** Slope of the hillside above the cutting (gentle around the lakeside village). */
const UPPER_SLOPE = [0.55, 0.55, 0.55, 0.25] as const;

/** Flat ground beside the road: the summit car park and a terrace under each roadside shrine. */
interface Flat { start: number; end: number; side: 1 | -1; depth: number; height: number }
const SHRINES = [2650, 5080, 6900] as const;
const shrineSide = (s: number): 1 | -1 => (wallSide(s) > 0 ? 1 : -1);
/** The lakeside railway halt (R281): course distance (after the Kohan tunnel) and metres past the verge, uphill side. */
export const STATION = { s: 7740, d: 10.5, half: 42 } as const;
export const stationSide = (): 1 | -1 => (wallSide(STATION.s) > 0 ? 1 : -1);
/** Turn (on top of the road's heading) that lays the halt's platforms and track along the road. */
const STATION_FACING = Math.PI / 2;
/** Inside the halt's terrace (with a margin): no trees, ferns or houses there. */
const nearStation = (s: number, side: 1 | -1, d: number): boolean => side === stationSide() && Math.abs(s - STATION.s) < STATION.half + 6 && d < 27;
const FLATS: readonly Flat[] = [
  { start: -150, end: -14, side: 1, depth: 15, height: 0.12 },
  ...SHRINES.map((s): Flat => ({ start: s - 16, end: s + 16, side: shrineSide(s), depth: 7.5, height: 0.2 })),
  { start: STATION.s - STATION.half, end: STATION.s + STATION.half, side: stationSide(), depth: 22, height: 0.15 },
];

function flatAt(s: number, side: 1 | -1, d: number): { share: number; height: number } {
  let share = 0;
  let height = 0;
  for (const flat of FLATS) {
    if (flat.side !== side || s < flat.start || s > flat.end) continue;
    const value = ease(flat.start, flat.start + 12, s) * (1 - ease(flat.end - 12, flat.end, s)) * (1 - ease(flat.depth - 3, flat.depth, d));
    if (value > share) { share = value; height = flat.height; }
  }
  return { share, height };
}

/**
 * Height (m, over the road at `s`) of the roadside ground `d` m past the verge on `side` (+1 screen-left): the
 * cutting where the mountain rises on that side, the drop where it falls away, blended in between, flat at the
 * car park and the shrines. The terrain strips draw exactly this surface and every prop stands on it.
 */
export function roadsideRise(s: number, side: 1 | -1, d: number): number {
  const wall = clamp(wallSide(s) * side, 0, 1);
  const height = zoneMix(s, CUT_HEIGHT) + 3 * Math.sin(s / 71);
  const rough = (Math.sin(s / 23 + d * 0.4) * 0.8 + Math.sin(s / 13.7 + d * 0.9) * 0.3) * zoneMix(s, ROUGHNESS);
  const up = 0.15 * (1 - ease(0.5, 1, d)) + ease(0.8, 9, d) * height + Math.max(0, d - 9) * zoneMix(s, UPPER_SLOPE) + rough * ease(1, 6, d);
  const down = -0.05 - Math.max(0, d - 1.2) * 0.85;
  const y = THREE.MathUtils.lerp(down, up, wall);
  const flat = flatAt(s, side, d);
  return flat.share > 0 ? THREE.MathUtils.lerp(y, flat.height, flat.share) : y;
}

/** Where a prop `d` m past the verge stands: its scenery lateral and its height over the road. */
function spot(s: number, side: 1 | -1, d: number, sink = 0): { lateral: number; height: number } {
  return { lateral: side * (tougeVerge() + d), height: roadsideRise(s, side, d) - sink };
}

/** A sharp bend of the pass: where its curvature passes 1/110 m, its apex and its direction (+1 right-hand). */
export interface Bend { start: number; end: number; apex: number; sign: 1 | -1; radius: number }
let bendCache: { track: Track; bends: Bend[] } | null = null;

/** Every sharp bend of the selected course (the hairpins and the tightest corners), found once per track. */
export function sharpBends(): readonly Bend[] {
  if (bendCache?.track === ROSSO_TRACK) return bendCache.bends;
  const bends: Bend[] = [];
  let open: Bend | null = null;
  let peak = 0;
  for (let s = 0; s <= TOTAL_LENGTH + 400; s += 1) {
    const k = ROSSO_TRACK.curvature(s);
    if (Math.abs(k) > 1 / 110) {
      if (!open) { open = { start: s, end: s, apex: s, sign: k > 0 ? 1 : -1, radius: Infinity }; peak = 0; }
      if (Math.abs(k) > peak) { peak = Math.abs(k); open.apex = s; open.radius = 1 / peak; }
      open.end = s;
    } else if (open) {
      bends.push(open);
      open = null;
    }
  }
  bendCache = { track: ROSSO_TRACK, bends };
  return bends;
}

/** The hairpins of Hairpin Alley (stage 2), in order: the ones the numbered boards count. */
export function alleyHairpins(): readonly Bend[] {
  const stage = STAGES[1];
  return stage ? sharpBends().filter(bend => bend.radius < 90 && bend.apex >= stage.start && bend.apex < stage.end) : [];
}

const WINTER_SLOPE = new THREE.Color('#b8cbd4');
const WINTER_ROCK = new THREE.Color('#667884');

export function massifMesh(m: Massif, material: THREE.Material, winter: boolean | ((distance: number, elevation: number) => number) = false,
  shade?: (color: THREE.Color, index: number) => void): THREE.Mesh {
  const positions = new Float32Array(m.nx * m.nz * 3);
  const colors = new Float32Array(m.nx * m.nz * 3);
  const color = new THREE.Color();
  const snowColor = new THREE.Color();
  for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) {
    const k = j * m.nx + i;
    const y = m.height[k];
    positions.set([m.minX + i * CELL, y, m.minZ + j * CELL], k * 3);
    if (shade) shade(color, k);
    else {
      color.copy(FOREST).lerp(FOREST_DARK, hash(k * 0.37));
      // The birch forest's slopes are a lighter, yellower green.
      if (tougeZone(m.along[k]) === 2) color.lerp(FOREST_BIRCH, 0.6);
      if (y < LAKE_LEVEL + 6) color.lerp(SHORE, ease(LAKE_LEVEL + 6, LAKE_LEVEL, y));
      const snow = typeof winter === 'function' ? winter(m.along[k], y) : Number(winter);
      if (snow > 0) color.lerp(snowColor.copy(WINTER_SLOPE).lerp(WINTER_ROCK, hash(k * .37) * .72), snow);
    }
    colors.set([color.r, color.g, color.b], k * 3);
  }
  const indices: number[] = [];
  for (let j = 0; j < m.nz - 1; j++) for (let i = 0; i < m.nx - 1; i++) {
    const a = j * m.nx + i, b = a + m.nx;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  useMassifRaycast(mesh, m);
  mesh.receiveShadow = true;
  mesh.name = 'touge-massif';
  return mesh;
}

/** Width of a forest tree's base (a pine's cone, a broadleaf's canopy) per metre of height. */
export const PINE_RADIUS = 0.28;
/** Room (m) kept between a pine's base and the edge of the shoulder: the slope pines never lean into the road. */
export const PINE_ROAD_ROOM = 2.5;

export interface Pine { x: number; y: number; z: number; height: number; kind: 'pine' | 'birch' | 'maple' }

/**
 * The forest over the mountain (16–260 m from the road): tiered pines, broadleaf birches down the slopes of the
 * birch forest and maples near the lake. The massif's distance field only knows the road to within a cell (20 m),
 * so each tree is checked against the exact centreline (R188: a pine used to stand on the road at the way into
 * Shirakaba Forest); none stands in a tunnel or on the hill over it either.
 */
export function forestPines(m: Massif, clearance: RoadClearance | null): Pine[] {
  const pines: Pine[] = [];
  const spacing = 17;
  for (let z = m.minZ; z < m.minZ + m.nz * CELL; z += spacing) for (let x = m.minX; x < m.minX + m.nx * CELL; x += spacing) {
    const n = hash(x * 0.131 + z * 0.917);
    const px = x + (hash(n * 91.7) - 0.5) * spacing, pz = z + (hash(n * 13.1) - 0.5) * spacing;
    const i = clamp(Math.round((px - m.minX) / CELL), 0, m.nx - 1), j = clamp(Math.round((pz - m.minZ) / CELL), 0, m.nz - 1);
    const d = m.distance[j * m.nx + i];
    if (d > 260 || n < 0.12) continue;
    const y = massifHeight(m, px, pz);
    if (y < LAKE_LEVEL + 2) continue;
    const h = 9 + hash(n * 5.3) * 9;
    if (clearance) {
      const exact = clearance.distance(px, pz);
      if (exact < clearance.halfWidth + h * PINE_RADIUS + PINE_ROAD_ROOM || exact < 16) continue;
      if (exact < 72 && isCleared(clearance.nearestAlong(px, pz), exact, 4)) continue;
    } else if (d < 16) continue;
    const zone = tougeZone(m.along[j * m.nx + i]);
    const pick = hash(n * 37.9);
    const kind = zone === 2 && pick < 0.7 ? 'birch' : zone === 3 && pick < 0.25 ? 'maple' : 'pine';
    pines.push({ x: px, y, z: pz, height: h, kind });
  }
  return pines;
}

function addForest(root: THREE.Group, m: Massif): void {
  for (const { x, y, z, height, kind } of forestPines(m, getRoadClearance()))
    plant(root, { x, y: y - .24, z, height, kind, seed: plantSeed(x, z, 2), distant: true });
}

/** Lights of the valley town and the lakeside: warm points that only show at night (not fogged). */
function addValleyLights(root: THREE.Group, centre: THREE.Vector3): THREE.PointsMaterial {
  const positions: number[] = [];
  const colors: number[] = [];
  const end = getRoadSample(TOTAL_LENGTH + 400).position;
  const away = end.clone().sub(centre).setY(0).normalize();
  const side = new THREE.Vector3(-away.z, 0, away.x);
  const warm = new THREE.Color('#ffc477'), cool = new THREE.Color('#d8ecff'), sodium = new THREE.Color('#ff9a3c');
  for (let i = 0; i < 2600; i++) {
    const n = hash(i * 1.37);
    // Town on the far shore: a dense core and scattered houses along two roads.
    const along = 1300 + hash(i * 7.1) ** 1.6 * 2600;
    const across = (hash(i * 3.3) - 0.5) * (n < 0.6 ? 900 : 2600);
    const p = end.clone().addScaledVector(away, along).addScaledVector(side, across);
    positions.push(p.x, LAKE_LEVEL + 1 + hash(i * 9.9) * 6, p.z);
    const c = n < 0.2 ? cool : n < 0.75 ? warm : sodium;
    colors.push(c.r, c.g, c.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.name = 'valley-lights';
  root.add(points);
  return material;
}

/** Yellow diamond warning sign with a hairpin arrow (Japanese road-sign style, drawn here). */
export function hairpinSign(left: boolean): THREE.CanvasTexture {
  return canvasTexture(128, 128, ctx => {
    ctx.translate(64, 64);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#111';
    ctx.fillRect(-44, -44, 88, 88);
    ctx.fillStyle = '#ffd400';
    ctx.fillRect(-39, -39, 78, 78);
    ctx.rotate(-Math.PI / 4);
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const dir = left ? -1 : 1;
    ctx.moveTo(-14 * dir, 30);
    ctx.lineTo(-14 * dir, -6);
    ctx.arc(0, -6, 14, Math.PI, 0, dir < 0);
    ctx.lineTo(14 * dir, 14);
    ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.moveTo(14 * dir - 10, 12); ctx.lineTo(14 * dir + 10, 12); ctx.lineTo(14 * dir, 26); ctx.fill();
  });
}

/** Lit vending machines at the summit car park (a mountain-pass staple, drawn here). */
function vendingTexture(): THREE.CanvasTexture {
  return canvasTexture(64, 128, ctx => {
    ctx.fillStyle = '#e8f4ff'; ctx.fillRect(0, 0, 64, 128);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
      ctx.fillStyle = ['#e33', '#36c', '#fc3', '#3a5', '#f80'][(r + c * 2) % 5];
      ctx.fillRect(5 + c * 11, 10 + r * 16, 8, 12);
    }
    ctx.fillStyle = '#223'; ctx.fillRect(8, 82, 48, 30);
  });
}

/** Slope protection of each stretch, how far up the cut it reaches (m past the verge) and its tile (m). */
const FACE_BY_ZONE: readonly FaceKind[] = ['shotcrete', 'crib', 'net', 'masonry'];
const FACE_SPAN: Record<FaceKind, readonly [number, number]> = { shotcrete: [1.1, 8.4], crib: [1.0, 9.4], net: [1.2, 8.6], masonry: [0.9, 4.4] };
const FACE_TILE: Record<FaceKind, number> = { shotcrete: 6, crib: 4.2, net: 4.5, masonry: 2.6 };
/** Lift (m) of the faces and the ditch over the ground they cover. */
const FACE_LIFT = 0.06;

/**
 * A surface laid on the roadside ground from `d0` to `d1` past the verge on `side` (the face of a cutting, the
 * ditch at its foot), only where the cutting is (it narrows to nothing as the wall fades, at the flats and at the
 * tunnels). `across`: the texture's u runs across the strip (the ditch) instead of along the road (the faces).
 */
function roadsideSurface(start: number, end: number, side: 1 | -1, d0: number, d1: number, tile: number, rows: number, across = false): THREE.BufferGeometry | null {
  const step = 3;
  const count = Math.max(1, Math.ceil((end - start) / step));
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const point = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const reachAt = (s: number) => ease(0.55, 0.85, clamp(wallSide(s) * side, 0, 1)) * (1 - flatAt(s, side, d0).share) * (nearTunnel(CIRCUIT, s, 12) ? 0 : 1);
  const reaches = Array.from({ length: count + 1 }, (_, i) => reachAt(THREE.MathUtils.lerp(start, end, i / count)));
  if (!reaches.some(reach => reach > 0.02)) return null;
  for (let i = 0; i <= count; i++) {
    const s = THREE.MathUtils.lerp(start, end, i / count);
    const sample = getRoadSample(s);
    // Never quite zero wide: a collapsed column has no normal, and one NaN pixel would bloom over the whole view.
    const top = d0 + Math.max(0.05, (d1 - d0) * reaches[i]);
    let v = 0;
    for (let j = 0; j <= rows; j++) {
      const d = d0 + (top - d0) * (j / rows);
      sceneryPoint(sample, side * (tougeVerge() + d), point);
      point.y = sample.position.y + roadsideRise(s, side, d) + FACE_LIFT;
      if (j > 0) v += point.distanceTo(previous) / tile;
      previous.copy(point);
      positions.push(point.x, point.y, point.z);
      uvs.push(across ? j / rows : s / tile, across ? s / tile : v);
      // Only where the cutting is (on one end of the quad at least).
      if (i < count && j < rows && (reaches[i] > 0.02 || reaches[i + 1] > 0.02)) {
        const a = i * (rows + 1) + j, b = a + rows + 1;
        // The terrain strips wind left → right; going outward on the right-hand side runs the other way.
        if (side > 0) indices.push(a, b, a + 1, a + 1, b, b + 1);
        else indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Rubber left on the road by earlier runs through a sharp bend: pairs of rear-tyre streaks swinging from the
 * outside on the way in to the apex and back out, fading at both ends (only the part inside the chunk).
 */
export function addSkidMarks(chunk: Chunk, materials: Materials): void {
  for (const bend of sharpBends()) {
    const from = Math.max(chunk.start, bend.start - 30), to = Math.min(chunk.end, bend.end + 30);
    if (to - from < 2 || nearTunnel(CIRCUIT, bend.apex, 30)) continue;
    const outside = bend.sign;
    const reach = Math.max(25, (bend.end - bend.start) * 0.45);
    const limit = ROAD_HALF_WIDTH - 0.9;
    for (let mark = 0; mark < 3; mark++) {
      const n = hash(bend.apex * 0.13 + mark * 7.7);
      const offset = (mark - 1) * 0.65 + (n - 0.5) * 0.4;
      const swing = reach * (0.85 + n * 0.3);
      const lateral = (s: number) => clamp(outside * (2.4 - 5.2 * Math.exp(-(((s - bend.apex - (n - 0.5) * 8) / swing) ** 2))) + offset, -limit, limit);
      for (const tyre of [-0.78, 0.78]) {
        const positions: number[] = [];
        const colors: number[] = [];
        const uvs: number[] = [];
        const indices: number[] = [];
        const count = Math.ceil((to - from) / 1.5);
        const point = new THREE.Vector3();
        for (let i = 0; i <= count; i++) {
          const s = THREE.MathUtils.lerp(from, to, i / count);
          const sample = getRoadSample(s);
          const fade = ease(bend.start - 30, bend.start + 5, s) * (1 - ease(bend.end - 5, bend.end + 30, s)) * (0.55 + 0.45 * n);
          for (const edge of [-0.13, 0.13]) {
            sceneryPoint(sample, lateral(s) + tyre + edge, point);
            positions.push(point.x, point.y + 0.016, point.z);
            colors.push(1, 1, 1, fade);
            uvs.push(edge > 0 ? 1 : 0, s / 9 + mark * 0.31);
          }
          if (i < count) { const p = i * 2; indices.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        const mesh = new THREE.Mesh(geometry, materials.skid);
        mesh.renderOrder = 1;
        mesh.name = 'touge-skid';
        chunk.group.add(mesh);
      }
    }
  }
}

/** Road signs along the pass (besides the hairpin warnings): speed limits, falling rocks, deer. */
const ROADSIDE_SIGNS: readonly { s: number; kind: 'limit' | 'rocks' | 'deer' }[] = [
  { s: 170, kind: 'limit' }, { s: 1480, kind: 'rocks' }, { s: 2070, kind: 'limit' }, { s: 2620, kind: 'rocks' }, { s: 3420, kind: 'rocks' },
  { s: 4080, kind: 'limit' }, { s: 4820, kind: 'deer' }, { s: 5420, kind: 'rocks' }, { s: 5760, kind: 'deer' }, { s: 6090, kind: 'limit' },
  { s: 6560, kind: 'rocks' },
];

/** The shore of the lake on the valley side at `s`: metres past the verge, or null where the water is out of reach. */
function shoreAt(s: number): { side: 1 | -1; d: number } | null {
  const side: 1 | -1 = wallSide(s) > 0 ? -1 : 1;
  const roadY = getRoadSample(s).position.y;
  for (let d = 1; d <= 40; d += 0.5) if (roadY + roadsideRise(s, side, d) <= LAKE_LEVEL + 0.15) return { side, d };
  return null;
}

export const TOUGE_THEME: WorldTheme = {
  models: [
    'touge_pine_tall', ...PINES, ...BIRCHES, 'touge_rock_tall', 'touge_boulder', 'touge_bush', 'touge_pole', 'touge_lantern', 'touge_torii', 'touge_vending', 'touge_house_a', 'touge_house_b',
    'touge_birch', 'touge_maple', 'touge_susuki', 'touge_reeds', 'touge_cattail', 'touge_dock', 'touge_boat',
    'sakura_cedar', 'touge_fern', 'touge_station',
  ],
  // The village windows lit at night; the halt's green name boards lit from inside.
  modelGlow: {
    touge_house_a: KENNEY_HOUSE_WINDOWS,
    touge_house_b: KENNEY_HOUSE_WINDOWS,
    touge_station: { materials: ['mat10'], color: 0x8dffa8, intensity: 0.9 },
  },
  lamps: { spacing: 140, layout: 'alternate' },
  reflectors: false,
  kerbs: false,
  solidCentre: true,
  mountainDepth: ['massif', 'terrain', 'faceShotcrete', 'faceCrib', 'faceNet', 'faceMasonry'],
  shoulderMaterial: 'gravel',
  materials: () => {
    const face = (kind: FaceKind) => new THREE.MeshStandardMaterial({ map: faceTexture(kind), roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const lit = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5 });
    const boards: Materials = {};
    const pins = alleyHairpins().length || 5;
    for (let i = 1; i <= pins; i++) boards[`hairpinBoard${i}`] = new THREE.MeshBasicMaterial({ map: hairpinBoardTexture(i, pins) });
    return {
      gravel: new THREE.MeshStandardMaterial({ color: 0x6f6d66, roughness: 1 }),
      massif: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
      reflector: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a1e').multiplyScalar(1.6), toneMapped: false }),
      reflectorWhite: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.3), toneMapped: false }),
      signPost: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.5, metalness: 0.4 }),
      signLeft: new THREE.MeshBasicMaterial({ map: hairpinSign(true) }),
      signRight: new THREE.MeshBasicMaterial({ map: hairpinSign(false) }),
      vendingGlow: new THREE.MeshBasicMaterial({ map: vendingTexture(), color: new THREE.Color(1.25, 1.25, 1.25), toneMapped: false }),
      faceShotcrete: face('shotcrete'),
      faceCrib: face('crib'),
      faceNet: face('net'),
      faceMasonry: face('masonry'),
      gutter: new THREE.MeshStandardMaterial({ map: gutterTexture(), roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
      skid: new THREE.MeshBasicMaterial({ map: skidTexture(), color: 0x0a0a0a, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      signLimit: lit(speedLimitTexture(40)),
      signRocks: lit(cautionTexture('rocks')),
      signDeer: lit(cautionTexture('deer')),
      snowPole: new THREE.MeshStandardMaterial({ map: snowPoleTexture(), roughness: 0.6 }),
      arrowBoard: new THREE.MeshStandardMaterial({ map: arrowBoardTexture(), roughness: 0.5, side: THREE.DoubleSide }),
      mirrorFrame: new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.45, metalness: 0.2 }),
      mirrorGlass: new THREE.MeshBasicMaterial({ map: mirrorTexture() }),
      passMarker: new THREE.MeshStandardMaterial({ map: passMarkerTexture(), roughness: 0.85 }),
      woodPost: new THREE.MeshStandardMaterial({ color: 0x4a301c, roughness: 0.9 }),
      ...boards,
    };
  },
  background(root, materials) {
    const centre = raceCentre(TOTAL_LENGTH);
    const lake = createWater(root, centre, LAKE_LEVEL, 30000, 'lake');
    const massif = buildMassif();
    root.add(massifMesh(massif, materials.massif));
    addForest(root, massif);
    const lights = addValleyLights(root, centre);
    // A lit vending-machine panel by the machines at the summit car park (the glow at night).
    addInstances(root, new THREE.PlaneGeometry(1, 1.6), materials.vendingGlow, [getMatrix(-58, RAIL_OFFSET + 2.55, 1.05 + roadsideRise(-58, 1, RAIL_OFFSET + 2.55 - tougeVerge()), new THREE.Vector3(1, 1, 1), -Math.PI / 2)]);
    return {
      update(elapsed) { lake.uniforms.time.value = elapsed; },
      setAtmosphere(atmosphere, glitter) {
        setWaterAtmosphere(lake, atmosphere, glitter);
        lights.opacity = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.2, 0.9);
        lights.visible = lights.opacity > 0.01;
      },
    };
  },
  chunk(chunk: Chunk, materials: Materials) {
    const cubes = new THREE.BoxGeometry(1, 1, 1);
    const plane = new THREE.PlaneGeometry(1, 1);
    // Roadside: the cutting rises on the uphill side, the verge drops away on the other (into the massif).
    for (const side of [1, -1] as const) {
      // Scenery laterals must run left → right (ascending), whichever side the strip is on.
      const distances = [0, 0.5, 0.8, 1.6, 2.6, 4, 6, 8.5, 11, 14, 18, 23, 28];
      const offsets = distances.map(d => side * (tougeVerge() + d));
      if (side < 0) offsets.reverse();
      const strip = getTerrainStrip(chunk.start, chunk.end, offsets, (s, offset, _j, roadY) => {
        const d = Math.abs(offset) - tougeVerge();
        const wall = clamp(wallSide(s) * side, 0, 1);
        const y = roadY + roadsideRise(s, side, d);
        const cut = ease(0.8, 12, d) * wall;
        const zone = tougeZone(s);
        const verge = zone === 0 ? VERGE.clone().lerp(PAMPAS, 0.45) : VERGE.clone();
        const color = verge.lerp(d < 9 ? CONCRETE : ROCK, cut).lerp(zone === 2 ? FOREST_BIRCH : FOREST, ease(14, 30, d) * wall);
        if (y < LAKE_LEVEL + 2.5) color.lerp(SHORE, ease(LAKE_LEVEL + 2.5, LAKE_LEVEL + 0.5, y));
        color.multiplyScalar(0.9 + hash(s * 0.71 + d) * 0.16);
        return { y, color };
      }, 6);
      const mesh = new THREE.Mesh(strip, materials.terrain);
      mesh.receiveShadow = true;
      chunk.group.add(mesh);
      // The slope protection of the stretch on the face of the cutting, and the concrete ditch at its foot.
      for (let zone = 0; zone < 4; zone++) {
        const from = Math.max(chunk.start, zone === 0 ? -Infinity : STAGES[zone]?.start ?? Infinity);
        const to = Math.min(chunk.end, zone === 3 ? Infinity : STAGES[zone + 1]?.start ?? Infinity);
        if (to - from < 3) continue;
        const kind = FACE_BY_ZONE[zone];
        const [d0, d1] = FACE_SPAN[kind];
        const face = roadsideSurface(from, to, side, d0, d1, FACE_TILE[kind], 8);
        if (face) {
          const faceMesh = new THREE.Mesh(face, materials[`face${kind[0].toUpperCase()}${kind.slice(1)}`]);
          faceMesh.receiveShadow = true;
          chunk.group.add(faceMesh);
        }
      }
      const ditch = roadsideSurface(chunk.start, chunk.end, side, 0.02, 0.62, 2, 1, true);
      if (ditch) chunk.group.add(new THREE.Mesh(ditch, materials.gutter));
    }
    // Guardrail reflectors (orange on the left, white on the right, Japanese style) every 15 m.
    const orange: THREE.Matrix4[] = [];
    const white: THREE.Matrix4[] = [];
    const scale = new THREE.Vector3(0.1, 0.12, 0.12);
    for (let s = Math.ceil(chunk.start / 15) * 15; s < chunk.end; s += 15) {
      orange.push(getMatrix(s, RAIL_OFFSET - 0.08, 1.02, scale));
      white.push(getMatrix(s, -(RAIL_OFFSET - 0.08), 1.02, scale));
    }
    markGuardrails(chunk, addInstances(chunk.group, cubes, materials.reflector, orange), addInstances(chunk.group, cubes, materials.reflectorWhite, white));
    // Hairpin warnings 70 m before the sharp bends, on the outside of the turn; in Hairpin Alley a numbered board
    // under each ("2/5").
    const signs: Record<'signLeft' | 'signRight', THREE.Matrix4[]> = { signLeft: [], signRight: [] };
    const posts: THREE.Matrix4[] = [];
    const alley = alleyHairpins();
    for (let s = Math.ceil(chunk.start / 10) * 10; s < chunk.end; s += 10) {
      const k = ROSSO_TRACK.curvature(s + 70);
      const before = ROSSO_TRACK.curvature(s + 50);
      if (Math.abs(k) < 1 / 95 || Math.abs(before) >= 1 / 95) continue;
      const right = k > 0;
      const side = right ? 1 : -1;
      const { lateral, height: base } = spot(s, side, RAIL_OFFSET + 1.3 - tougeVerge());
      const top = Math.max(2.3, base + 2.1);
      signs[right ? 'signRight' : 'signLeft'].push(getMatrix(s, lateral, top, new THREE.Vector3(1.2, 1.2, 1.2), Math.PI));
      posts.push(getMatrix(s, lateral, (base + top - 0.4) / 2, new THREE.Vector3(0.08, top - 0.4 - base, 0.08)));
      const number = alley.findIndex(bend => bend.start > s + 30 && bend.start < s + 110) + 1;
      const board = materials[`hairpinBoard${number}`];
      if (number > 0 && board) {
        const mesh = new THREE.Mesh(plane, board);
        getMatrix(s, lateral, top - 1.0, new THREE.Vector3(1.0, 0.5, 1), Math.PI).decompose(mesh.position, mesh.quaternion, mesh.scale);
        mesh.name = `hairpin-board-${number}`;
        chunk.group.add(mesh);
      }
    }
    addInstances(chunk.group, plane, materials.signLeft, signs.signLeft);
    addInstances(chunk.group, plane, materials.signRight, signs.signRight);
    // Speed limits, falling rocks by the cuttings, deer in the forest.
    const roadSigns: Record<'signLimit' | 'signRocks' | 'signDeer', THREE.Matrix4[]> = { signLimit: [], signRocks: [], signDeer: [] };
    for (const sign of ROADSIDE_SIGNS) {
      if (sign.s < chunk.start || sign.s >= chunk.end || nearTunnel(CIRCUIT, sign.s, 15)) continue;
      const side: 1 | -1 = sign.kind === 'rocks' ? (wallSide(sign.s) > 0 ? 1 : -1) : 1;
      const { lateral, height: base } = spot(sign.s, side, RAIL_OFFSET + 1.0 - tougeVerge());
      const top = base + 2.3;
      roadSigns[sign.kind === 'limit' ? 'signLimit' : sign.kind === 'rocks' ? 'signRocks' : 'signDeer'].push(getMatrix(sign.s, lateral, top, new THREE.Vector3(1.05, 1.05, 1), Math.PI));
      posts.push(getMatrix(sign.s, lateral, (base + top - 0.45) / 2, new THREE.Vector3(0.08, top - 0.45 - base, 0.08)));
    }
    for (const key of ['signLimit', 'signRocks', 'signDeer'] as const) addInstances(chunk.group, plane, materials[key], roadSigns[key]);
    addInstances(chunk.group, cubes, materials.signPost, posts);
    // At each sharp bend: a curve mirror on the outside, a floodlight over the apex and the rubber of earlier runs.
    const mirrorFrames: THREE.Matrix4[] = [];
    const lampPosts: THREE.Matrix4[] = [];
    const lampHeads: THREE.Matrix4[] = [];
    const lampPools: THREE.Matrix4[] = [];
    for (const bend of sharpBends()) {
      if (bend.apex < chunk.start || bend.apex >= chunk.end || nearTunnel(CIRCUIT, bend.apex, 20)) continue;
      const side = bend.sign;
      const mirrorAt = bend.apex - 12;
      const mirror = spot(mirrorAt, side, RAIL_OFFSET + 1.15 - tougeVerge());
      mirrorFrames.push(getMatrix(mirrorAt, mirror.lateral, mirror.height, new THREE.Vector3(1, 1, 1), Math.PI + side * 0.55));
      const lamp = spot(bend.apex, side, RAIL_OFFSET + 1.6 - tougeVerge());
      const lampTop = lamp.height + 9;
      lampPosts.push(getMatrix(bend.apex, lamp.lateral, (lamp.height + lampTop) / 2, new THREE.Vector3(0.24, lampTop - lamp.height, 0.24)));
      lampPosts.push(getMatrix(bend.apex, lamp.lateral - side * 1.6, lampTop, new THREE.Vector3(3.4, 0.16, 0.16)));
      lampHeads.push(getMatrix(bend.apex, lamp.lateral - side * 3.1, lampTop - 0.16, new THREE.Vector3(1.1, 0.18, 0.5)));
      lampPools.push(getMatrix(bend.apex, lamp.lateral - side * 6.5, 0.05, new THREE.Vector3(19, 1, 22)));
    }
    if (mirrorFrames.length) {
      addInstances(chunk.group, curveMirrorFrame(), materials.mirrorFrame, mirrorFrames);
      addInstances(chunk.group, curveMirrorDisc(), materials.mirrorGlass, mirrorFrames);
    }
    addInstances(chunk.group, cubes, materials.lampPost, lampPosts);
    addInstances(chunk.group, cubes, materials.lampHead, lampHeads);
    addStreetLampBeams(chunk.group, materials.lampBeam, lampHeads, lampPools);
    const pools = addInstances(chunk.group, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), materials.lampPool, lampPools);
    if (pools) { pools.renderOrder = 2; pools.name = 'lamp-pools'; }
    addSkidMarks(chunk, materials);
    // Snow poles over the drop (summit, forest and lake): red and white, the arrow board pointing at the road edge.
    const snowPoles: THREE.Matrix4[] = [];
    const arrows: THREE.Matrix4[] = [];
    for (let s = Math.ceil(chunk.start / 36) * 36; s < chunk.end; s += 36) {
      if (tougeZone(s) === 1 || nearTunnel(CIRCUIT, s, 15) || s < 0) continue;
      const side: 1 | -1 = wallSide(s) > 0 ? -1 : 1;
      const pole = spot(s, side, RAIL_OFFSET + 0.75 - tougeVerge());
      snowPoles.push(getMatrix(s, pole.lateral, pole.height + 2.1, new THREE.Vector3(0.07, 4.4, 0.07)));
      arrows.push(getMatrix(s, pole.lateral - side * 0.24, pole.height + 3.85, new THREE.Vector3(0.36, 0.54, 1), Math.PI));
    }
    addInstances(chunk.group, cubes, materials.snowPole, snowPoles);
    addInstances(chunk.group, plane, materials.arrowBoard, arrows);
    // Trees by the road: on top of the cutting or down the slope. Pines over most of the pass, white birches in the
    // forest, maples by the lake; bushes and boulders on the verge.
    // Tall cedars (R281) stand among the pines at the summit and in Hairpin Alley.
    const tree = (s: number, side: 1 | -1, d: number, n: number) => {
      if (nearStation(s, side, d)) return;
      const zone = tougeZone(s);
      const pick = hash(s * 0.3 + side * 1.9);
      const cedar = zone <= 1 && hash(s * 0.53 + side * 4.7) < 0.32;
      const birch = zone === 2 && pick < 0.78;
      const pine = pick < 0.44 ? 'touge_pine_tall' : treeAt(PINES, s + side * 17);
      const kind = cedar ? 'sakura_cedar' : birch ? (pick < 0.34 ? 'touge_birch' : treeAt(BIRCHES, s + side))
        : zone === 3 && pick < 0.3 ? 'touge_maple' : pine;
      const at = spot(s, side, d, 0.4);
      const size = kind === 'sakura_cedar' ? 15 + n * 9 : birch ? 9 + n * 6 : kind === 'touge_maple' ? 6 + n * 3 : 10 + n * 9;
      chunk.placements[kind].push({ distance: s, lateral: at.lateral, height: at.height, angle: n * 6, scale: size });
    };
    for (let s = Math.ceil(chunk.start / 19) * 19; s < chunk.end; s += 19) {
      const n = hash(s * 1.7);
      for (const side of [1, -1] as const) {
        const d = 12 + hash(s * 3.1 + side) * 16;
        if (hash(s + side * 7) < 0.72) tree(s + n * 9, side, d, n);
        // The birch forest crowds the road: a second row close in, on the cut top or just down the slope.
        if (tougeZone(s) === 2 && hash(s * 5.3 + side) < 0.75) {
          const wall = clamp(wallSide(s) * side, 0, 1) > 0.5;
          tree(s + 9 + n * 6, side, wall ? 9.8 + hash(s * 2.9 + side) * 2 : 3.2 + hash(s * 2.9 + side) * 4, hash(s * 7.1 + side));
        }
        if (hash(s * 2.3 + side) < 0.3) {
          const distance = s + 6;
          const cutTop = FACE_SPAN[FACE_BY_ZONE[tougeZone(distance)]][1];
          const soil = wallSide(distance) * side > 0.45 ? cutTop + 1.4 + n : 2.2;
          const at = spot(distance, side, soil, 0.2);
          chunk.placements.touge_bush.push({ distance, lateral: at.lateral, height: at.height, angle: n * 4, scale: 1.2 + n });
        }
      }
      if (n < 0.16) {
        const side = wallSide(s) > 0 ? 1 : -1;
        const at = spot(s, side, 2.6, 0.3);
        chunk.placements[n < 0.07 ? 'touge_rock_tall' : 'touge_boulder'].push({ distance: s, lateral: at.lateral, height: at.height, angle: n * 9, scale: n < 0.07 ? 3.5 + n * 20 : 1.4 + n * 8 });
      }
    }
    // Ground cover: pampas grass at the summit (the moon-viewing pass), reeds by the forest and the lake.
    for (let s = Math.ceil(chunk.start / 7) * 7; s < chunk.end; s += 7) {
      const zone = tougeZone(s);
      const n = hash(s * 0.91);
      for (const side of [1, -1] as const) {
        const wall = clamp(wallSide(s) * side, 0, 1) > 0.5;
        if (zone === 0 && hash(s * 1.3 + side) < 0.6) {
          const d = wall ? 0.75 + n * 0.5 : 1.2 + hash(s * 4.1 + side) * 6;
          const at = spot(s, side, d, 0.1);
          chunk.placements.touge_susuki.push({ distance: s, lateral: at.lateral, height: at.height, angle: n * 6, scale: 1.1 + n * 0.8 });
        } else if ((zone === 2 || zone === 3) && hash(s * 1.7 + side) < 0.35) {
          const at = spot(s, side, wall ? 0.8 : 1.3 + n * 4, 0.1);
          chunk.placements.touge_reeds.push({ distance: s, lateral: at.lateral, height: at.height, angle: n * 6, scale: 1.0 + n * 0.7 });
        }
      }
    }
    // Fern undergrowth (R281) under the trees: on the verges down the slope and along the top of the cuttings (the
    // summit keeps its pampas grass, the village its gardens).
    for (let s = Math.ceil(chunk.start / 9) * 9; s < chunk.end; s += 9) {
      const zone = tougeZone(s);
      if (zone === 0 || nearTunnel(CIRCUIT, s, 20) || s > TOTAL_LENGTH - 900) continue;
      for (const side of [1, -1] as const) {
        const n = hash(s * 1.37 + side * 5.1);
        if (n > (zone === 2 ? 0.55 : 0.32)) continue;
        const wall = clamp(wallSide(s) * side, 0, 1) > 0.5;
        const d = wall ? 9.6 + n * 3.5 : 1.4 + n * 7;
        if (nearStation(s, side, d)) continue;
        const at = spot(s + n * 5, side, d, 0.12);
        chunk.placements.touge_fern.push({ distance: s + n * 5, lateral: at.lateral, height: at.height, angle: n * 11, scale: 0.75 + n * 1.1 });
      }
    }
    // Utility poles down the valley side, every 46 m.
    for (let s = Math.ceil(chunk.start / 46) * 46; s < chunk.end; s += 46) {
      const side = wallSide(s) > 0 ? -1 : 1;
      const at = spot(s, side, RAIL_OFFSET + 1.6 - tougeVerge(), 0.3);
      chunk.placements.touge_pole.push({ distance: s, lateral: at.lateral, height: at.height, angle: Math.PI / 2, scale: 9 });
    }
    // Summit car park (behind the start, on flat ground): vending machines, the wooden marker of the pass, a torii
    // and stone lanterns, marked bays.
    if (chunk.start <= -40 && chunk.end > -40) {
      for (const s of [-55, -61]) chunk.placements.touge_vending.push({ distance: s, lateral: RAIL_OFFSET + 3, height: 0.12, angle: -Math.PI / 2, scale: 1.9 });
      chunk.placements.touge_torii.push({ distance: -95, lateral: RAIL_OFFSET + 9, height: 0.12, angle: 0, scale: 6.5 });
      for (const s of [-102, -88]) chunk.placements.touge_lantern.push({ distance: s, lateral: RAIL_OFFSET + 4.5, height: 0.12, angle: 0, scale: 2.2 });
      const park = new THREE.Mesh(getParkRibbon(-138, -22, RAIL_OFFSET + 0.4, RAIL_OFFSET + 7.6), materials.road);
      park.receiveShadow = true;
      chunk.group.add(park);
      const bays: THREE.Matrix4[] = [];
      for (let s = -132; s <= -66; s += 2.8) bays.push(getMatrix(s, RAIL_OFFSET + 6, 0.16, new THREE.Vector3(3, 0.02, 0.12)));
      addInstances(chunk.group, cubes, materials.white, bays);
      const marker = new THREE.Mesh(plane, materials.passMarker);
      getMatrix(-30, RAIL_OFFSET + 2.4, 2.0, new THREE.Vector3(3.2, 1.6, 1), -Math.PI / 2).decompose(marker.position, marker.quaternion, marker.scale);
      marker.name = 'pass-marker';
      chunk.group.add(marker);
      for (const ds of [-1.45, 1.45]) addInstances(chunk.group, cubes, materials.woodPost, [getMatrix(-30 + ds, RAIL_OFFSET + 2.45, 1.4, new THREE.Vector3(0.16, 2.8, 0.16))]);
    }
    // Roadside shrines on their terraces: a torii, two stone lanterns and the maples around them.
    for (const shrine of SHRINES) {
      if (shrine < chunk.start || shrine >= chunk.end) continue;
      const side = shrineSide(shrine);
      chunk.placements.touge_torii.push({ distance: shrine, lateral: side * (tougeVerge() + 3.5), height: 0.2, angle: 0, scale: 5.5 });
      for (const ds of [-6, 6]) chunk.placements.touge_lantern.push({ distance: shrine + ds, lateral: side * (tougeVerge() + 1.9), height: 0.2, angle: 0, scale: 2 });
      for (const ds of [-11, 10]) chunk.placements.touge_maple.push({ distance: shrine + ds, lateral: side * (tougeVerge() + 5.5), height: roadsideRise(shrine + ds, side, 5.5) - 0.1, angle: ds, scale: 6.5 });
    }
    // The lakeside village before the finish, on the gentle slope above the low walls.
    for (let s = Math.ceil(chunk.start / 34) * 34; s < chunk.end; s += 34) {
      if (s < TOTAL_LENGTH - 900 || s > TOTAL_LENGTH + 500) continue;
      const n = hash(s * 4.4);
      const side: 1 | -1 = wallSide(s) > 0 ? 1 : -1;
      const d = RAIL_OFFSET + 10 + n * 12 - tougeVerge();
      if (nearStation(s, side, d)) continue;
      const at = spot(s, side, d - 2.5, 0.3);
      chunk.placements[n < 0.25 || n > 0.75 ? 'touge_house_a' : 'touge_house_b'].push({ distance: s, lateral: side * (tougeVerge() + d), height: at.height, angle: side > 0 ? -Math.PI / 2 : Math.PI / 2, scale: 6 + n * 3 });
    }
    // The lakeside halt on its terrace: the platforms along the road, a lamp over the forecourt.
    if (STATION.s >= chunk.start && STATION.s < chunk.end) {
      const side = stationSide();
      const at = spot(STATION.s, side, STATION.d);
      chunk.placements.touge_station.push({ distance: STATION.s, lateral: at.lateral, height: at.height, angle: STATION_FACING, scale: 6 });
      const lampAt = STATION.s - 9;
      const lamp = spot(lampAt, side, 2.4);
      const top = lamp.height + 6.5;
      addInstances(chunk.group, cubes, materials.lampPost, [
        getMatrix(lampAt, lamp.lateral, (lamp.height + top) / 2, new THREE.Vector3(0.2, top - lamp.height, 0.2)),
        getMatrix(lampAt, lamp.lateral - side * 0.9, top, new THREE.Vector3(1.9, 0.14, 0.14)),
      ]);
      const head = getMatrix(lampAt, lamp.lateral - side * 1.7, top - 0.14, new THREE.Vector3(0.9, 0.16, 0.45));
      const target = getMatrix(lampAt + 3, side * (tougeVerge() + 1.8), lamp.height + 0.06, new THREE.Vector3(12, 1, 16));
      addInstances(chunk.group, cubes, materials.lampHead, [head]);
      addStreetLampBeams(chunk.group, materials.lampBeam, [head], [target]);
      const pool = addInstances(chunk.group, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), materials.lampPool, [target]);
      if (pool) pool.renderOrder = 2;
    }
    // At the water: cattails and reeds along the shore, a jetty with rowboats moored by it.
    for (let s = Math.ceil(chunk.start / 8) * 8; s < chunk.end; s += 8) {
      if (s < TOTAL_LENGTH - 380) continue;
      const shore = shoreAt(s);
      if (!shore) continue;
      const roadY = getRoadSample(s).position.y;
      const n = hash(s * 2.17);
      const d = shore.d + (n - 0.35) * 3;
      chunk.placements[n < 0.6 ? 'touge_cattail' : 'touge_reeds'].push({ distance: s, lateral: shore.side * (tougeVerge() + d), height: LAKE_LEVEL - roadY - 0.25, angle: n * 6, scale: n < 0.6 ? 2 + n : 1.4 });
    }
    const jetty = TOTAL_LENGTH - 60;
    if (jetty >= chunk.start && jetty < chunk.end) {
      const shore = shoreAt(jetty);
      if (shore) {
        const roadY = getRoadSample(jetty).position.y;
        const water = LAKE_LEVEL - roadY;
        chunk.placements.touge_dock.push({ distance: jetty, lateral: shore.side * (tougeVerge() + shore.d + 5.5), height: water - 1.4, angle: Math.PI / 2, scale: 4.6 });
        for (const [ds, dd, angle] of [[-4.5, 7, 0.15], [4.6, 9.5, -0.2], [-5, 12.5, 0.1]] as const) {
          chunk.placements.touge_boat.push({ distance: jetty + ds, lateral: shore.side * (tougeVerge() + shore.d + dd), height: water - 0.3, angle: Math.PI / 2 + angle, scale: 0.95 });
        }
      }
    }
  },
};

/** The car park's asphalt: a ribbon beside the road on its flat ground (screen-left of the summit). */
function getParkRibbon(start: number, end: number, left: number, right: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const steps = Math.ceil((end - start) / 4);
  const point = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const s = THREE.MathUtils.lerp(start, end, i / steps);
    const sample = getRoadSample(s);
    for (const lateral of [left, right]) {
      sceneryPoint(sample, lateral, point);
      point.y = sample.position.y + roadsideRise(s, 1, lateral - tougeVerge()) + 0.03;
      positions.push(point.x, point.y, point.z);
      uvs.push(lateral / 7, s / 7);
    }
    if (i < steps) { const p = i * 2; indices.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
