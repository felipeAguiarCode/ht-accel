/**
 * Hanafubuki Touge (R268): a cherry-blossom downhill at night on a rugged mountain road. The massif is shaped around
 * the road like the moon-viewing pass (each road point carves a cone of mountain under it), with jagged rock cuts
 * on the uphill side, the drop over the guardrail on the other, and cherry groves in pink patches down the slopes.
 *
 * Each stage has its own look:
 * - Kasumi Ridge (the summit): banks of cherry trees along the crest, a line of red paper lanterns from the start,
 *   a roadside shrine on its terrace;
 * - Tsuzura Switchbacks: tall, rough rock faces and boulders, pines, a floodlight, a warning sign and a numbered
 *   board at each of the five hairpins, the rubber of earlier runs;
 * - Yozakura Sweep (night cherry): the trees crowd both sides, their canopies over the road and lit from below,
 *   lantern lines on both sides, petals drifted over the whole road;
 * - Hanami Valley: the foot of the mountain, the pagoda on its terrace, the village and the river.
 * Petals fall through the air all the way down (render/petals.ts) and lie drifted along the road edges. Every prop
 * stands on the surface the terrain strips draw (`sakuraRise`), and the verge follows the live road width.
 */
import * as THREE from 'three';
import { PINES, treeAt } from '../procedural/trees';
import { plant, plantSeed } from '../procedural/vegetation';
import { addStreetLampBeams } from './streetLamps';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, ROSSO_TRACK, SHOULDER_HALF_WIDTH, TOTAL_LENGTH, getRoadSample, sceneryPoint, type Track } from '../track';
import { STAGES } from '../stages';
import { CIRCUIT } from '../circuits';
import { addInstances, canvasTexture, clamp, createWater, ease, getMatrix, getRibbon, getRoadClearance, getTerrainStrip, hash, isCleared, markGuardrails, raceCentre, setWaterAtmosphere, type Chunk, type Materials, type WorldTheme } from './common';
import { nearTunnel } from './tunnels';
import { addSkidMarks, alleyHairpins, hairpinSign, sharpBends, wallSide } from './touge';
import { buildMassif, massifHeight, useMassifRaycast, type Massif } from '../procedural/massif';
import { hairpinBoardTexture, skidTexture } from '../procedural/tougeArt';

/** Water in the valley at the foot of the mountain (m): the river widening into a lake. */
export const RIVER_LEVEL = 26;
const CELL = 20;

const FOREST = new THREE.Color(0x24402c);
const FOREST_DARK = new THREE.Color(0x182c20);
const GROVE = new THREE.Color(0xd890b2);
const GROVE_PALE = new THREE.Color(0xf0c4d8);
const ROCK = new THREE.Color(0x77716b);
const ROCK_DARK = new THREE.Color(0x4f4b48);
const VERGE = new THREE.Color(0x4f6a3a);
const PETALS = new THREE.Color(0xe9a9c4);
const SHORE = new THREE.Color(0x6a6352);

/** Scenery lateral (m past the centreline) where the roadside terrain starts: just inside the live shoulder edge. */
export const sakuraVerge = (): number => SHOULDER_HALF_WIDTH - 0.05;

/** Stretch of the pass at course distance `s`: 0 ridge, 1 switchbacks, 2 night cherry, 3 the valley (by stage). */
export function sakuraZone(s: number): 0 | 1 | 2 | 3 {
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

/** Height of the rock cuts (m over the road at 8 m from the verge): tallest down the switchbacks. */
const CUT_HEIGHT = [5.5, 12.5, 7.5, 4] as const;
/** How jagged the rock is: the whole mountain is rough, the switchback faces most of all. */
const ROUGHNESS = [1, 1.5, 1.05, 0.6] as const;
/** Slope of the hillside above the cut. */
const UPPER_SLOPE = [0.5, 0.78, 0.6, 0.3] as const;
/** How many cherry trees line the road (share of the slots filled) and how many petals lie on it. */
const CHERRY = [0.78, 0.32, 0.96, 0.72] as const;

/** Flat ground beside the road: the start terrace and a terrace under each roadside shrine. */
interface Flat { start: number; end: number; side: 1 | -1; depth: number; height: number }
export const SAKURA_SHRINES = [980, 6160, 9410] as const;
const shrineSide = (s: number): 1 | -1 => (wallSide(s) > 0 ? 1 : -1);
const FLATS: readonly Flat[] = [
  { start: -150, end: -14, side: 1, depth: 14, height: 0.12 },
  ...SAKURA_SHRINES.map((s): Flat => ({ start: s - 16, end: s + 16, side: shrineSide(s), depth: 7.5, height: 0.2 })),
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
 * Height (m, over the road at `s`) of the roadside ground `d` m past the verge on `side` (+1 screen-left): a jagged
 * rock cut where the mountain rises on that side, a rough drop where it falls away, blended in between, flat at the
 * terraces. The terrain strips draw exactly this surface and every prop stands on it.
 */
export function sakuraRise(s: number, side: 1 | -1, d: number): number {
  const wall = clamp(wallSide(s) * side, 0, 1);
  const height = Math.max(2.8, zoneMix(s, CUT_HEIGHT) + 3.4 * Math.sin(s / 67) + 1.6 * Math.sin(s / 23 + 1.1));
  // Jagged rock: three octaves, the finest only up the face.
  const rough = (Math.sin(s / 19 + d * 0.5) * 0.9 + Math.sin(s / 9.3 + d * 1.3) * 0.45 + Math.sin(s / 4.1 + d * 2.1) * 0.22 * ease(2, 6, d)) * zoneMix(s, ROUGHNESS);
  const up = 0.15 * (1 - ease(0.5, 1, d)) + ease(0.8, 8, d) * height + Math.max(0, d - 8) * zoneMix(s, UPPER_SLOPE) + rough * ease(1, 5, d);
  const down = -0.05 - Math.max(0, d - 1.2) * 0.9 + rough * 0.4 * ease(3, 9, d);
  const y = THREE.MathUtils.lerp(down, up, wall);
  const flat = flatAt(s, side, d);
  return flat.share > 0 ? THREE.MathUtils.lerp(y, flat.height, flat.share) : y;
}

/** Where a prop `d` m past the verge stands: its scenery lateral and its height over the road. */
function spot(s: number, side: 1 | -1, d: number, sink = 0): { lateral: number; height: number } {
  return { lateral: side * (sakuraVerge() + d), height: sakuraRise(s, side, d) - sink };
}

/** Cherry groves over the mountain: pink patches where this is high (shared by the slope colour and the far trees). */
function groveAt(x: number, z: number): number {
  return Math.sin(x / 90 + 1.3 * Math.sin(z / 130)) * Math.cos(z / 110 + 0.7) + 0.45 * Math.sin((x - z) / 57);
}

/** The temple pagoda in the valley: on a terrace of its own, well away from every stretch of the road. */
export interface Pagoda { s: number; side: 1 | -1; d: number; x: number; z: number; y: number }

let massifCache: { track: Track; massif: Massif; pagoda: Pagoda | null } | null = null;

/** Where the pagoda stands: the first spot down the valley side of the last stage that is far from the road and dry. */
function findPagoda(m: Massif): Pagoda | null {
  const stage = STAGES[3];
  if (!stage) return null;
  const clearance = getRoadClearance();
  const point = new THREE.Vector3();
  for (let s = stage.start + 260; s < TOTAL_LENGTH - 250; s += 30) {
    if (nearTunnel(CIRCUIT, s, 90)) continue;
    const sample = getRoadSample(s);
    for (const side of [wallSide(s) > 0 ? -1 : 1, wallSide(s) > 0 ? 1 : -1] as const) {
      for (const d of [62, 78, 94]) {
        sceneryPoint(sample, side * (sakuraVerge() + d), point);
        const y = massifHeight(m, point.x, point.z);
        if (y < RIVER_LEVEL + 4) continue;
        const i = clamp(Math.round((point.x - m.minX) / CELL), 0, m.nx - 1), j = clamp(Math.round((point.z - m.minZ) / CELL), 0, m.nz - 1);
        if (m.distance[j * m.nx + i] < 48) continue;
        if (clearance && clearance.distance(point.x, point.z) < 50) continue;
        return { s, side, d, x: point.x, z: point.z, y };
      }
    }
  }
  return null;
}

/** The mountain of the selected track (built once per track), with the pagoda's terrace levelled into it. */
export function sakuraMassif(): { massif: Massif; pagoda: Pagoda | null } {
  if (massifCache?.track === ROSSO_TRACK) return massifCache;
  const massif = buildMassif({ floor: RIVER_LEVEL - 14, ridges: 9 });
  const pagoda = findPagoda(massif);
  if (pagoda) {
    for (let j = 0; j < massif.nz; j++) for (let i = 0; i < massif.nx; i++) {
      const x = massif.minX + i * CELL, z = massif.minZ + j * CELL;
      const share = 1 - ease(24, 46, Math.hypot(x - pagoda.x, z - pagoda.z));
      if (share > 0) massif.height[j * massif.nx + i] = THREE.MathUtils.lerp(massif.height[j * massif.nx + i], pagoda.y, share);
    }
  }
  massifCache = { track: ROSSO_TRACK, massif, pagoda };
  return massifCache;
}

function massifMesh(m: Massif, material: THREE.Material): THREE.Mesh {
  const positions = new Float32Array(m.nx * m.nz * 3);
  const colors = new Float32Array(m.nx * m.nz * 3);
  const color = new THREE.Color();
  for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) {
    const k = j * m.nx + i;
    const x = m.minX + i * CELL, z = m.minZ + j * CELL;
    const y = m.height[k];
    positions.set([x, y, z], k * 3);
    color.copy(FOREST).lerp(FOREST_DARK, hash(k * 0.37));
    // Cherry groves in pink patches; bare rock on the steep faces near the road.
    const grove = groveAt(x, z);
    if (grove > 0.45) color.lerp(hash(k * 1.7) < 0.5 ? GROVE : GROVE_PALE, ease(0.45, 0.8, grove) * 0.85);
    const ridge = Math.sin(x / 37 + z / 53) * Math.sin(z / 29 - x / 61);
    if (ridge > 0.55 && m.distance[k] < 160) color.lerp(ROCK, 0.6);
    if (y < RIVER_LEVEL + 5) color.lerp(SHORE, ease(RIVER_LEVEL + 5, RIVER_LEVEL, y));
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
  mesh.receiveShadow = true;
  mesh.name = 'sakura-massif';
  useMassifRaycast(mesh, m);
  return mesh;
}

/** Width of a far tree's base per metre of height, and the room kept between it and the shoulder. */
const FAR_TREE_RADIUS = 0.3;
const FAR_TREE_ROOM = 2.5;

export interface FarTree { x: number; y: number; z: number; height: number; kind: 'pine' | 'blossom' }

/**
 * The forest over the mountain (16–260 m from the road): dark pines, and round pink canopies in the cherry groves.
 * Each tree is checked against the exact centreline (none on another stretch of the road) and kept off the pagoda's
 * terrace and out of the water.
 */
export function sakuraForest(m: Massif, pagoda: Pagoda | null): FarTree[] {
  const trees: FarTree[] = [];
  const clearance = getRoadClearance();
  const spacing = 16;
  for (let z = m.minZ; z < m.minZ + m.nz * CELL; z += spacing) for (let x = m.minX; x < m.minX + m.nx * CELL; x += spacing) {
    const n = hash(x * 0.131 + z * 0.917);
    const px = x + (hash(n * 91.7) - 0.5) * spacing, pz = z + (hash(n * 13.1) - 0.5) * spacing;
    const i = clamp(Math.round((px - m.minX) / CELL), 0, m.nx - 1), j = clamp(Math.round((pz - m.minZ) / CELL), 0, m.nz - 1);
    const d = m.distance[j * m.nx + i];
    if (d > 260 || n < 0.1) continue;
    const y = massifHeight(m, px, pz);
    if (y < RIVER_LEVEL + 2) continue;
    if (pagoda && Math.hypot(px - pagoda.x, pz - pagoda.z) < 30) continue;
    const blossom = groveAt(px, pz) > 0.4 + (hash(n * 3.9) - 0.5) * 0.3;
    const h = blossom ? 7 + hash(n * 5.3) * 5 : 9 + hash(n * 5.3) * 9;
    if (clearance) {
      const exact = clearance.distance(px, pz);
      if (exact < clearance.halfWidth + h * FAR_TREE_RADIUS + FAR_TREE_ROOM || exact < 16) continue;
      if (exact < 72 && isCleared(clearance.nearestAlong(px, pz), exact, 4)) continue;
    } else if (d < 16) continue;
    trees.push({ x: px, y, z: pz, height: h, kind: blossom ? 'blossom' : 'pine' });
  }
  return trees;
}

function addForest(root: THREE.Group, m: Massif, pagoda: Pagoda | null): void {
  for (const { x, y, z, height, kind } of sakuraForest(m, pagoda))
    plant(root, { x, y: y - .32, z, height, kind: kind === 'blossom' ? 'cherry' : 'pine', seed: plantSeed(x, z, 3), distant: true });
}

/** Lights of the village in the valley and along the river: warm points that only show at night. */
function addValleyLights(root: THREE.Group, centre: THREE.Vector3): THREE.PointsMaterial {
  const positions: number[] = [];
  const colors: number[] = [];
  const end = getRoadSample(TOTAL_LENGTH + 400).position;
  const away = end.clone().sub(centre).setY(0).normalize();
  const side = new THREE.Vector3(-away.z, 0, away.x);
  const warm = new THREE.Color('#ffc477'), pink = new THREE.Color('#ff9ccc'), sodium = new THREE.Color('#ff9a3c');
  for (let i = 0; i < 2200; i++) {
    const n = hash(i * 1.71);
    const along = 900 + hash(i * 7.3) ** 1.5 * 2400;
    const across = (hash(i * 3.7) - 0.5) * (n < 0.6 ? 800 : 2400);
    const p = end.clone().addScaledVector(away, along).addScaledVector(side, across);
    positions.push(p.x, RIVER_LEVEL + 1 + hash(i * 9.1) * 6, p.z);
    // Mostly warm windows and street lights; the lit cherry trees of the river park in pink.
    const c = n < 0.18 ? pink : n < 0.78 ? warm : sodium;
    colors.push(c.r, c.g, c.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.name = 'sakura-valley-lights';
  root.add(points);
  return material;
}

/** Soft round glow (lanterns, the lit canopies): white, the material gives the colour. */
function glowTexture(): THREE.CanvasTexture {
  return canvasTexture(64, 64, ctx => {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.25, 'rgba(255,255,255,.6)');
    gradient.addColorStop(0.6, 'rgba(255,255,255,.12)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  });
}

/** Fallen petals over a 7 m tile (transparent between them): pinks and a few white ones, each a little notched oval. */
export function petalDriftTexture(count: number, seed: number): THREE.CanvasTexture {
  return canvasTexture(256, 256, ctx => {
    const tones = ['#f7c3d8', '#f2a6c4', '#fbe1ec', '#e98cb3', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const x = hash(i * 1.37 + seed) * 256, y = hash(i * 7.91 + seed * 3.1) * 256;
      const size = 2.2 + hash(i * 3.3 + seed) * 2.6;
      // Drawn on all four wraps so the tile repeats without seams.
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        const px = x + dx, py = y + dy;
        if (px < -8 || px > 264 || py < -8 || py > 264) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(hash(i * 5.1 + seed) * Math.PI * 2);
        ctx.fillStyle = tones[Math.floor(hash(i * 9.7 + seed) * tones.length)];
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        // The notch at the tip of a cherry petal.
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(size * 1.05, 0, size * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }, true);
}

/** A stretch of course [from, to] split at the stage lines, each piece with its stretch. */
function byZone(start: number, end: number): { from: number; to: number; zone: 0 | 1 | 2 | 3 }[] {
  const cuts = [start, ...STAGES.slice(1).map(stage => stage.start).filter(at => at > start && at < end), end];
  return cuts.slice(0, -1).map((from, i) => ({ from, to: cuts[i + 1], zone: sakuraZone((from + cuts[i + 1]) / 2) }));
}

/** Red paper lanterns strung between wooden poles beside the road: the start, the ridge and the night-cherry stretch. */
export function lanternStretch(s: number): boolean {
  const ridge = STAGES[1]?.start ?? 0;
  const night = STAGES[2];
  return (s >= -140 && s < Math.min(720, ridge - 80)) || (!!night && s >= night.start + 40 && s < night.end - 60);
}

/**
 * How thick fallen petals lie on the road (R274), 0 none … 1 a carpet: all through the night cherry, drifts of
 * 60–150 m along the ridge and the valley (one in every 320–380 m), a few thin ones down the switchbacks among the
 * pines, never in the tunnels. The cars blow them up as they pass (render/petalCarpet.ts).
 */
export function sakuraPetalCarpet(s: number): number {
  if (s < -60 || s > TOTAL_LENGTH + 150 || nearTunnel(CIRCUIT, s, 12)) return 0;
  const night = STAGES[2];
  const carpet = night ? ease(night.start, night.start + 60, s) * (1 - ease(night.end - 60, night.end, s)) * (0.82 + 0.18 * Math.sin(s / 37) * Math.sin(s / 13 + 0.7)) : 0;
  const zone = sakuraZone(s);
  if (zone === 2) return carpet;
  const cell = zone === 1 ? 700 : zone === 0 ? 320 : 380;
  const index = Math.floor(s / cell);
  const length = zone === 1 ? 40 + hash(index * 1.73 + zone) * 40 : 60 + hash(index * 1.73 + zone) * 90;
  const start = index * cell + hash(index * 2.91 + zone * 5) * (cell - length);
  const patch = ease(start, start + 15, s) * (1 - ease(start + length - 15, start + length, s)) * (zone === 1 ? 0.35 : 0.8);
  return Math.max(carpet, patch);
}

/** The roadside cherries (R273): six shapes of blossom tree, mixed at random down the rows. */
const CHERRY_MODELS = ['sakura_tree_a', 'sakura_tree_b', 'sakura_tree_c', 'sakura_tree_d', 'sakura_tree_e', 'sakura_tree_f'] as const;
/** Weeping cherries by the shrines, the terraces and here and there along the ridge and the valley. */
const WEEPING = 'sakura_weeping';
/** Red Japanese maples among the cherries and the pines, and tall mountain cedars down the switchbacks. */
const MAPLES = ['sakura_maple_a', 'sakura_maple_b'] as const;
const CEDAR = 'sakura_cedar';

export const SAKURA_THEME: WorldTheme = {
  models: [
    ...CHERRY_MODELS, WEEPING, ...MAPLES, CEDAR, 'sakura_lantern', 'sakura_pagoda',
    'touge_pine_tall', ...PINES, 'touge_rock_tall', 'touge_boulder', 'touge_bush', 'touge_lantern', 'touge_torii', 'touge_house_a', 'touge_house_b', 'touge_reeds',
  ],
  // Petals fall from every blossom crown (R273): the middle of the crown two thirds up a cherry, lower on the
  // weeping one whose branches hang down.
  canopies: { ...Object.fromEntries(CHERRY_MODELS.map(name => [name, 0.66])), [WEEPING]: 0.56 },
  petalCarpet: sakuraPetalCarpet,
  // The imported rocks use a dark grey that keeps their colour under night lighting.
  modelTints: {
    touge_rock_tall: { dirt: 0x75706a, grass: 0x5a6155 },
    touge_boulder: { dirt: 0x75706a, grass: 0x5a6155 },
  },
  lamps: { spacing: 150, layout: 'alternate' },
  reflectors: false,
  kerbs: false,
  solidCentre: true,
  mountainDepth: ['massif', 'terrain'],
  shoulderMaterial: 'gravel',
  petals: true,
  materials: () => {
    const boards: Materials = {};
    const pins = alleyHairpins().length || 5;
    for (let i = 1; i <= pins; i++) boards[`hairpinBoard${i}`] = new THREE.MeshBasicMaterial({ map: hairpinBoardTexture(i, pins) });
    const glow = glowTexture();
    const drift = (count: number, seed: number) => new THREE.MeshStandardMaterial({ map: petalDriftTexture(count, seed), transparent: true, alphaTest: 0.35, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    return {
      gravel: new THREE.MeshStandardMaterial({ color: 0x67625c, roughness: 1 }),
      massif: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
      reflector: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a1e').multiplyScalar(1.6), toneMapped: false }),
      reflectorWhite: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(1.3), toneMapped: false }),
      signPost: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.5, metalness: 0.4 }),
      signLeft: new THREE.MeshBasicMaterial({ map: hairpinSign(true) }),
      signRight: new THREE.MeshBasicMaterial({ map: hairpinSign(false) }),
      skid: new THREE.MeshBasicMaterial({ map: skidTexture(), color: 0x0a0a0a, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      woodPost: new THREE.MeshStandardMaterial({ color: 0x4a301c, roughness: 0.9 }),
      lanternWire: new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.8 }),
      // Additive glows (not cel-converted): the lanterns' warm red, the lit canopies' pink.
      lanternGlow: new THREE.PointsMaterial({ map: glow, color: new THREE.Color('#ff6a3a'), size: 2.4, sizeAttenuation: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      blossomGlow: new THREE.PointsMaterial({ map: glow, color: new THREE.Color('#ff9ccd'), size: 11, sizeAttenuation: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      uplight: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd6e6').multiplyScalar(0.55), toneMapped: false }),
      petalDrift: drift(150, 1),
      petalSparse: drift(36, 2),
      petalScatter: drift(14, 3),
      ...boards,
    };
  },
  background(root, materials) {
    const centre = raceCentre(TOTAL_LENGTH);
    const water = createWater(root, centre, RIVER_LEVEL, 30000, 'river');
    const { massif, pagoda } = sakuraMassif();
    root.add(massifMesh(massif, materials.massif));
    addForest(root, massif, pagoda);
    const lights = addValleyLights(root, centre);
    // Warm lanterns round the pagoda's terrace (it stands dark against the slope otherwise).
    if (pagoda) {
      const positions: number[] = [];
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2;
        positions.push(pagoda.x + Math.cos(angle) * 17, pagoda.y + 1.2, pagoda.z + Math.sin(angle) * 17);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const points = new THREE.Points(geometry, materials.lanternGlow);
      points.name = 'pagoda-lanterns';
      root.add(points);
    }
    const lanternGlow = materials.lanternGlow as THREE.PointsMaterial;
    const blossomGlow = materials.blossomGlow as THREE.PointsMaterial;
    return {
      update(elapsed) { water.uniforms.time.value = elapsed; },
      setAtmosphere(atmosphere, glitter) {
        setWaterAtmosphere(water, atmosphere, glitter);
        const night = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.15, 0.85);
        lights.opacity = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.2, 0.9);
        lights.visible = lights.opacity > 0.01;
        lanternGlow.opacity = 0.2 + 0.7 * night;
        blossomGlow.opacity = 0.05 + 0.25 * night;
      },
    };
  },
  chunk(chunk: Chunk, materials: Materials) {
    const cubes = new THREE.BoxGeometry(1, 1, 1);
    const plane = new THREE.PlaneGeometry(1, 1);
    const verge = sakuraVerge();
    // Roadside: the jagged cut on the uphill side, the rough drop on the other (into the massif).
    for (const side of [1, -1] as const) {
      const distances = [0, 0.5, 0.8, 1.6, 2.6, 4, 5.5, 7, 8.5, 11, 14, 18, 23, 28];
      const offsets = distances.map(d => side * (verge + d));
      if (side < 0) offsets.reverse();
      const strip = getTerrainStrip(chunk.start, chunk.end, offsets, (s, offset, _j, roadY) => {
        const d = Math.abs(offset) - verge;
        const wall = clamp(wallSide(s) * side, 0, 1);
        const y = roadY + sakuraRise(s, side, d);
        const cut = ease(0.8, 9, d) * wall;
        const zone = sakuraZone(s);
        // Grass with fallen petals near the road, rock up the cut (darker and blotchier down the switchbacks).
        const color = VERGE.clone().lerp(PETALS, CHERRY[zone] * 0.5 * (1 - ease(1, 7, d)));
        const rock = ROCK.clone().lerp(ROCK_DARK, hash(Math.round(s / 3) * 0.37 + Math.round(d) * 1.3) * (zone === 1 ? 0.9 : 0.5));
        color.lerp(rock, cut).lerp(FOREST, ease(14, 28, d) * wall);
        if (y < RIVER_LEVEL + 2.5) color.lerp(SHORE, ease(RIVER_LEVEL + 2.5, RIVER_LEVEL + 0.5, y));
        color.multiplyScalar(0.88 + hash(s * 0.71 + d) * 0.2);
        return { y, color };
      }, 4);
      const mesh = new THREE.Mesh(strip, materials.terrain);
      mesh.receiveShadow = true;
      chunk.group.add(mesh);
    }
    // Fallen petals drifted along both edges of the road (thin down the switchbacks) and, through the night cherry,
    // scattered over the whole road.
    for (const { from, to, zone } of byZone(chunk.start, chunk.end)) {
      if (to - from < 2) continue;
      const edge = zone === 1 ? materials.petalSparse : materials.petalDrift;
      for (const side of [1, -1] as const) {
        const inner = side * (ROAD_HALF_WIDTH - 1.3), outer = side * SHOULDER_HALF_WIDTH;
        const ribbon = new THREE.Mesh(getRibbon(from, to, Math.min(inner, outer), Math.max(inner, outer), 0.03), edge);
        ribbon.renderOrder = 1;
        ribbon.name = 'petal-drift';
        chunk.group.add(ribbon);
      }
      if (zone === 2 || zone === 0) {
        const scatter = new THREE.Mesh(getRibbon(from, to, -(ROAD_HALF_WIDTH - 1.3), ROAD_HALF_WIDTH - 1.3, 0.029), materials.petalScatter);
        scatter.renderOrder = 1;
        scatter.name = 'petal-scatter';
        chunk.group.add(scatter);
      }
    }
    // Guardrail reflectors (orange on the left, white on the right, Japanese style) every 15 m.
    const orange: THREE.Matrix4[] = [];
    const white: THREE.Matrix4[] = [];
    const reflectorScale = new THREE.Vector3(0.1, 0.12, 0.12);
    for (let s = Math.ceil(chunk.start / 15) * 15; s < chunk.end; s += 15) {
      orange.push(getMatrix(s, RAIL_OFFSET - 0.08, 1.02, reflectorScale));
      white.push(getMatrix(s, -(RAIL_OFFSET - 0.08), 1.02, reflectorScale));
    }
    markGuardrails(chunk, addInstances(chunk.group, cubes, materials.reflector, orange), addInstances(chunk.group, cubes, materials.reflectorWhite, white));
    // Hairpin warnings 70 m before the sharp bends, on the outside of the turn; down the switchbacks a numbered board
    // under each ("2/5").
    const signs: Record<'signLeft' | 'signRight', THREE.Matrix4[]> = { signLeft: [], signRight: [] };
    const posts: THREE.Matrix4[] = [];
    const switchbacks = alleyHairpins();
    for (let s = Math.ceil(chunk.start / 10) * 10; s < chunk.end; s += 10) {
      const k = ROSSO_TRACK.curvature(s + 70);
      const before = ROSSO_TRACK.curvature(s + 50);
      if (Math.abs(k) < 1 / 95 || Math.abs(before) >= 1 / 95) continue;
      const right = k > 0;
      const side = right ? 1 : -1;
      const { lateral, height: base } = spot(s, side, RAIL_OFFSET + 1.3 - verge);
      const top = Math.max(2.3, base + 2.1);
      signs[right ? 'signRight' : 'signLeft'].push(getMatrix(s, lateral, top, new THREE.Vector3(1.2, 1.2, 1.2), Math.PI));
      posts.push(getMatrix(s, lateral, (base + top - 0.4) / 2, new THREE.Vector3(0.08, top - 0.4 - base, 0.08)));
      const number = switchbacks.findIndex(bend => bend.start > s + 30 && bend.start < s + 110) + 1;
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
    addInstances(chunk.group, cubes, materials.signPost, posts);
    // A floodlight over the apex of each sharp bend, on the outside, and the rubber of earlier runs.
    const lampPosts: THREE.Matrix4[] = [];
    const lampHeads: THREE.Matrix4[] = [];
    const lampPools: THREE.Matrix4[] = [];
    for (const bend of sharpBends()) {
      if (bend.apex < chunk.start || bend.apex >= chunk.end || nearTunnel(CIRCUIT, bend.apex, 20)) continue;
      const side = bend.sign;
      const lamp = spot(bend.apex, side, RAIL_OFFSET + 1.6 - verge);
      const lampTop = lamp.height + 9;
      lampPosts.push(getMatrix(bend.apex, lamp.lateral, (lamp.height + lampTop) / 2, new THREE.Vector3(0.24, lampTop - lamp.height, 0.24)));
      lampPosts.push(getMatrix(bend.apex, lamp.lateral - side * 1.6, lampTop, new THREE.Vector3(3.4, 0.16, 0.16)));
      lampHeads.push(getMatrix(bend.apex, lamp.lateral - side * 3.1, lampTop - 0.16, new THREE.Vector3(1.1, 0.18, 0.5)));
      lampPools.push(getMatrix(bend.apex, lamp.lateral - side * 6.5, 0.05, new THREE.Vector3(19, 1, 22)));
    }
    addInstances(chunk.group, cubes, materials.lampPost, lampPosts);
    addInstances(chunk.group, cubes, materials.lampHead, lampHeads);
    addStreetLampBeams(chunk.group, materials.lampBeam, lampHeads, lampPools);
    const pools = addInstances(chunk.group, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), materials.lampPool, lampPools);
    if (pools) { pools.renderOrder = 2; pools.name = 'lamp-pools'; }
    addSkidMarks(chunk, materials);
    // Cherry trees by the road: a row close in (in the night cherry, close enough for the canopies to meet over the
    // road, each lit from below), a second row further up or down the slope; pines and rock down the switchbacks.
    const glows: number[] = [];
    const uplights: THREE.Matrix4[] = [];
    const point = new THREE.Vector3();
    const cherry = (s: number, side: 1 | -1, d: number, n: number, lit: boolean, weeping = false) => {
      const at = spot(s, side, d, 0.3);
      const kind = weeping ? WEEPING : CHERRY_MODELS[Math.floor(hash(s * 0.73 + side * 3.1) * CHERRY_MODELS.length)];
      const size = weeping ? 6 + n * 3 : 7.5 + n * 4;
      chunk.placements[kind].push({ distance: s, lateral: at.lateral, height: at.height, angle: hash(s * 1.9 + side) * Math.PI * 2, scale: size });
      if (!lit) return;
      sceneryPoint(getRoadSample(s), at.lateral, point);
      glows.push(point.x, point.y + at.height + size * 0.55, point.z);
      uplights.push(getMatrix(s, at.lateral - side * 0.9, at.height + 0.12, new THREE.Vector3(0.22, 0.14, 0.22)));
    };
    for (let s = Math.ceil(chunk.start / 11) * 11; s < chunk.end; s += 11) {
      if (s < -150) continue;
      const zone = sakuraZone(s);
      const n = hash(s * 1.7);
      for (const side of [1, -1] as const) {
        const pick = hash(s * 2.3 + side * 5.7);
        const wall = clamp(wallSide(s) * side, 0, 1) > 0.5;
        if (pick < CHERRY[zone]) {
          const close = zone === 2 ? 1.7 + hash(s * 3.1 + side) * 2.6 : zone === 1 ? 3 + hash(s * 3.1 + side) * 9 : 2 + hash(s * 3.1 + side) * 7;
          // Now and then a weeping cherry along the ridge and the valley (R273).
          const weeping = (zone === 0 || zone === 3) && hash(s * 7.7 + side * 2.3) < 0.08;
          cherry(s + n * 5, side, close, hash(s * 4.7 + side), zone === 2 || (zone === 0 && hash(s * 6.1 + side) < 0.35), weeping);
        }
        // The second row: cherries over the ridge, the night cherry and the valley, a red maple among them now and
        // then; pines and tall cedars down the switchbacks (and far up the slope elsewhere), a maple here and there.
        if (hash(s * 5.3 + side) < (zone === 1 ? 0.7 : 0.55)) {
          const d = (wall ? 10 : 7) + hash(s * 2.9 + side) * 15;
          const pick = hash(s * 9.1 + side);
          const maple = zone !== 2 && hash(s * 8.9 + side * 1.7) < (zone === 1 ? 0.15 : 0.12);
          if (maple) {
            const at = spot(s + 5, side, d, 0.3);
            chunk.placements[MAPLES[pick < 0.5 ? 0 : 1]].push({ distance: s + 5, lateral: at.lateral, height: at.height, angle: n * 6 + side, scale: 5 + hash(s * 6.3 + side) * 3 });
          } else if (zone === 1 || (d > 14 && hash(s * 8.3 + side) < 0.3)) {
            const at = spot(s + 5, side, d, 0.4);
            if (pick < 0.42) chunk.placements[CEDAR].push({ distance: s + 5, lateral: at.lateral, height: at.height, angle: n * 6, scale: 12 + hash(s * 4.9 + side) * 8 });
            else chunk.placements[pick < 0.65 ? 'touge_pine_tall' : treeAt(PINES, s + side * 21)].push({ distance: s + 5, lateral: at.lateral, height: at.height, angle: n * 6, scale: 10 + n * 8 });
          } else cherry(s + 5, side, d, hash(s * 7.1 + side), false);
        }
        if (hash(s * 2.1 + side) < 0.18) {
          const at = spot(s + 7, side, 2.2, 0.2);
          chunk.placements.touge_bush.push({ distance: s + 7, lateral: at.lateral, height: at.height, angle: n * 4, scale: 1.2 + n });
        }
      }
      // Rock at the foot of the cuts: piles of it down the switchbacks, now and then elsewhere.
      if (n < (zone === 1 ? 0.45 : 0.14)) {
        const side = wallSide(s) > 0 ? 1 : -1;
        const at = spot(s + 3, side, 2.4 + hash(s * 3.7) * 1.4, 0.3);
        const tall = hash(s * 4.3) < 0.4;
        chunk.placements[tall ? 'touge_rock_tall' : 'touge_boulder'].push({ distance: s + 3, lateral: at.lateral, height: at.height, angle: n * 9, scale: tall ? 3.5 + hash(s * 6.7) * 4 : 1.3 + hash(s * 6.7) * 2.2 });
      }
    }
    // Lantern lines: wooden poles every 24 m just behind the rail, a wire along their tops and a red paper lantern
    // every 4 m (they glow at night).
    const poles: THREE.Matrix4[] = [];
    const wires: THREE.Matrix4[] = [];
    const lanternGlows: number[] = [];
    for (let s = Math.ceil(chunk.start / 4) * 4; s < chunk.end; s += 4) {
      if (!lanternStretch(s) || nearTunnel(CIRCUIT, s, 15)) continue;
      for (const side of [1, -1] as const) {
        const d = RAIL_OFFSET + 0.6 - verge;
        const at = spot(s, side, d);
        const top = at.height + 3.6;
        if (Math.round(s / 4) % 6 === 0) poles.push(getMatrix(s, at.lateral, (at.height + top) / 2, new THREE.Vector3(0.14, top - at.height, 0.14)));
        wires.push(getMatrix(s + 2, at.lateral, top - 0.1, new THREE.Vector3(0.03, 0.03, 4.04)));
        const hang = top - 0.75;
        chunk.placements.sakura_lantern.push({ distance: s + 2, lateral: at.lateral, height: hang, angle: 0, scale: 0.72 });
        sceneryPoint(getRoadSample(s + 2), at.lateral, point);
        lanternGlows.push(point.x, point.y + hang + 0.36, point.z);
      }
    }
    addInstances(chunk.group, cubes, materials.woodPost, poles);
    addInstances(chunk.group, cubes, materials.lanternWire, wires);
    addInstances(chunk.group, cubes, materials.uplight, uplights);
    for (const [list, material, name] of [[lanternGlows, materials.lanternGlow, 'lantern-glow'], [glows, materials.blossomGlow, 'blossom-glow']] as const) {
      if (!list.length) continue;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
      const points = new THREE.Points(geometry, material);
      points.name = name;
      points.renderOrder = 3;
      chunk.detail.add(points);
    }
    // The start terrace: a torii and stone lanterns; roadside shrines on their terraces down the pass.
    // Weeping cherries (R273) over the start terrace and either side of each shrine, and round the pagoda.
    if (chunk.start <= -60 && chunk.end > -60) {
      chunk.placements.touge_torii.push({ distance: -95, lateral: verge + 8.5, height: 0.12, angle: 0, scale: 6.5 });
      for (const s of [-104, -86]) chunk.placements.touge_lantern.push({ distance: s, lateral: verge + 4.5, height: 0.12, angle: 0, scale: 2.2 });
      for (const [s, d, size] of [[-124, 7, 8.5], [-68, 7.5, 7.5], [-40, 6, 7]] as const) chunk.placements[WEEPING].push({ distance: s, lateral: verge + d, height: 0.1, angle: hash(s * 1.3) * 6, scale: size });
    }
    for (const shrine of SAKURA_SHRINES) {
      if (shrine < chunk.start || shrine >= chunk.end) continue;
      const side = shrineSide(shrine);
      chunk.placements.touge_torii.push({ distance: shrine, lateral: side * (verge + 3.5), height: 0.2, angle: 0, scale: 5.5 });
      for (const ds of [-6, 6]) chunk.placements.touge_lantern.push({ distance: shrine + ds, lateral: side * (verge + 1.9), height: 0.2, angle: 0, scale: 2 });
      for (const ds of [-12, 12]) chunk.placements[WEEPING].push({ distance: shrine + ds, lateral: side * (verge + 5.2), height: 0.15, angle: hash(shrine + ds) * 6, scale: 7 + hash(shrine * 0.3 + ds) * 1.5 });
    }
    // The pagoda on its terrace in the valley, weeping cherries round it.
    const { massif, pagoda } = sakuraMassif();
    if (pagoda && pagoda.s >= chunk.start && pagoda.s < chunk.end) {
      const roadY = getRoadSample(pagoda.s).position.y;
      chunk.placements.sakura_pagoda.push({ distance: pagoda.s, lateral: pagoda.side * (verge + pagoda.d), height: pagoda.y - roadY - 0.4, angle: 0.3, scale: 27 });
      for (const [ds, dd] of [[-17, -4], [16, -6], [-12, 13], [14, 12]] as const) {
        const s = pagoda.s + ds, lateral = pagoda.side * (verge + pagoda.d + dd);
        sceneryPoint(getRoadSample(s), lateral, point);
        const away = Math.hypot(point.x - pagoda.x, point.z - pagoda.z);
        if (away < 11 || away > 26) continue;
        chunk.placements[WEEPING].push({ distance: s, lateral, height: massifHeight(massif, point.x, point.z) - getRoadSample(s).position.y - 0.3, angle: ds * 0.4, scale: 8 + hash(ds * 3.1) * 1.5 });
      }
    }
    // The village before the finish, on the gentle slope above the road; reeds where the drop reaches the river.
    for (let s = Math.ceil(chunk.start / 36) * 36; s < chunk.end; s += 36) {
      if (s < TOTAL_LENGTH - 700 || s > TOTAL_LENGTH + 500) continue;
      const n = hash(s * 4.4);
      const side: 1 | -1 = wallSide(s) > 0 ? 1 : -1;
      const d = RAIL_OFFSET + 10 + n * 12 - verge;
      const at = spot(s, side, d - 2.5, 0.3);
      chunk.placements[n < 0.5 ? 'touge_house_a' : 'touge_house_b'].push({ distance: s, lateral: side * (verge + d), height: at.height, angle: side > 0 ? -Math.PI / 2 : Math.PI / 2, scale: 6 + n * 3 });
    }
    for (let s = Math.ceil(chunk.start / 9) * 9; s < chunk.end; s += 9) {
      if (s < TOTAL_LENGTH - 600) continue;
      const side: 1 | -1 = wallSide(s) > 0 ? -1 : 1;
      const roadY = getRoadSample(s).position.y;
      for (let d = 2; d <= 30; d += 1) {
        if (roadY + sakuraRise(s, side, d) > RIVER_LEVEL + 0.2) continue;
        const n = hash(s * 2.17);
        chunk.placements.touge_reeds.push({ distance: s, lateral: side * (verge + d + n * 2), height: RIVER_LEVEL - roadY - 0.25, angle: n * 6, scale: 1.2 + n * 0.6 });
        break;
      }
    }
  },
};
