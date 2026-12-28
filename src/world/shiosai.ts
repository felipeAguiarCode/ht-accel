/**
 * Shiosai Skyway (R287): a skyway of high Japanese bridges over the sea at night.
 *
 * The road runs on a box-girder deck about 30 m over the water, on single-column piers, behind a low concrete
 * parapet with a handrail (the sea stays in view from the car). An LED line along each fascia draws every curve on
 * the dark water, in the circuit's green on the circular areas. Two suspension and two cable-stayed main spans have
 * floodlit towers, lit cables, pearl lights along the main cables and blinking red aviation lights. Two islands are
 * crossed through tunnels, with pines, a fishing hamlet, a torii in the shallows and a lighthouse. Navigation lights
 * stand on piles in the middle of every loop. Fishing boats light the bay with their lamps (isaribi), rocky islets
 * dot the sea, the mainland coast glows under its mountains and a far suspension bridge hangs on the horizon.
 *
 * No petals and no cherry trees: those belong to the Hanafubuki alone (R281).
 */
import * as THREE from 'three';
import { rockGeometry } from '../procedural/sceneryRecipes';
import { CIRCUIT, type Tunnel } from '../circuits';
import { RAIL_OFFSET, ROSSO_TRACK, SHOULDER_HALF_WIDTH, TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../track';
import {
  KENNEY_HOUSE_WINDOWS, UP, addInstances, canvasTexture, createWater, ease, getMatrix, getPoolTexture, getRoadClearance, hash,
  markGuardrails, raceCentre, setWaterAtmosphere, type Chunk, type Materials, type WorldTheme,
} from './common';
import { crossingSign, destinationsSign } from '../procedural/roadSigns';
import { PINES, treeAt } from '../procedural/trees';
import { speedLimitTexture } from '../procedural/tougeArt';
import { TUNNEL, sweep } from './tunnels';

/** Sea level (world y): the deck runs about 30 m over it (`shiosaiElevation` in circuits.ts). */
export const SEA_LEVEL = 0;

/** A main span: the straight it stands on (course distances), its type, height of its towers over the deck, names. */
export interface BridgeSpan { from: number; to: number; kind: 'suspension' | 'stayed'; height: number; name: string; jp: string }

/** The four main spans, on the generator's `span` straights (development/tracks: `spanRanges` of seed 10). */
export const SHIOSAI_SPANS: readonly BridgeSpan[] = [
  { from: 2030, to: 2590, kind: 'suspension', height: 62, name: 'SHIOSAI OHASHI', jp: '潮騒大橋' },
  { from: 3810, to: 4245, kind: 'stayed', height: 54, name: 'KAMOME OHASHI', jp: 'かもめ大橋' },
  { from: 8150, to: 8655, kind: 'suspension', height: 68, name: 'TSUKINAMI OHASHI', jp: '月波大橋' },
  { from: 9790, to: 10230, kind: 'stayed', height: 56, name: 'ISARIBI OHASHI', jp: '漁火大橋' },
];

/** The eleven circular areas: course distances of each loop's constant-radius circle (the generator's `loop` motifs). */
export const SHIOSAI_LOOPS: readonly (readonly [number, number])[] = [
  [1377, 1605], [1757, 1992], [3098, 3311], [4486, 4702], [5834, 6074], [6933, 7165],
  [7305, 7517], [9222, 9464], [10448, 10686], [10839, 11066], [12428, 12675],
];

/** An island round a tunnel: how far it reaches before and after the portals along the road, and to the side. */
interface Island { tunnel: number; before: number; after: number; reach: number }
/** The second island starts just past the last loop of the bay, so it reaches back less. */
const ISLANDS: readonly Island[] = [
  { tunnel: 0, before: 70, after: 70, reach: 150 },
  { tunnel: 1, before: 22, after: 80, reach: 140 },
];

const LIGHT = {
  fascia: new THREE.Color('#8fd3ff').multiplyScalar(1.15),
  fasciaLoop: new THREE.Color('#4ff0d2').multiplyScalar(1.45),
  cable: new THREE.Color('#e4f1ff').multiplyScalar(0.85),
  pearl: new THREE.Color('#fff3d6').multiplyScalar(2.3),
  beacon: new THREE.Color('#ff2a1e').multiplyScalar(2.4),
  nav: new THREE.Color('#38ff7a').multiplyScalar(2.2),
  boat: new THREE.Color('#effff2').multiplyScalar(2.8),
  boatPool: new THREE.Color('#b9ffd6'),
};

const ROCK = new THREE.Color(0x4d4a44), PINE_GREEN = new THREE.Color(0x2c3f27), GRASS = new THREE.Color(0x4b5a31), SAND = new THREE.Color(0x8d826a);

// ------------------------------------------------------------------ helpers

/** One straight box between two world points (a leg, a cable, a hanger). */
function beam(from: THREE.Vector3, to: THREE.Vector3, thickness: number): THREE.Matrix4 {
  const direction = to.clone().sub(from);
  const length = direction.length();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize());
  return new THREE.Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), quaternion, new THREE.Vector3(thickness, length, thickness));
}

/** A point at a course distance, scenery lateral and world height. */
function at(s: number, lateral: number, y: number): THREE.Vector3 {
  const p = sceneryPoint(getRoadSample(s), lateral);
  p.y = y;
  return p;
}

const roadY = (s: number) => getRoadSample(s).position.y;

/** Parts of [start, end] outside the tunnels, each tunnel widened by `margin` (negative: the part runs into it). */
function openRanges(start: number, end: number, margin = 0): [number, number][] {
  let ranges: [number, number][] = [[start, end]];
  for (const tunnel of CIRCUIT.tunnels) {
    const a = tunnel.start - margin, b = tunnel.end + margin;
    ranges = ranges.flatMap(([from, to]): [number, number][] => {
      if (b <= from || a >= to) return [[from, to]];
      const out: [number, number][] = [];
      if (a > from) out.push([from, a]);
      if (b < to) out.push([b, to]);
      return out;
    });
  }
  return ranges.filter(([from, to]) => to - from > 0.5);
}

/** Whether `s` is on a circular area (with `margin` m of its approach and exit). */
export function onLoop(s: number, margin = 0): boolean {
  return SHIOSAI_LOOPS.some(([from, to]) => s >= from - margin && s <= to + margin);
}

/** Splits [start, end] where the loop lighting starts and stops: [from, to, loop][]. */
function byLoop(start: number, end: number, margin: number): [number, number, boolean][] {
  const cuts = new Set<number>([start, end]);
  for (const [from, to] of SHIOSAI_LOOPS) for (const s of [from - margin, to + margin]) if (s > start && s < end) cuts.add(s);
  const sorted = [...cuts].sort((a, b) => a - b);
  return sorted.slice(0, -1).map((from, i): [number, number, boolean] => [from, sorted[i + 1], onLoop((from + sorted[i + 1]) / 2, margin)]);
}

/** Centre of a loop's circle (world), from its curvature at the middle (right-positive: the centre is on the right). */
export function loopCentre([from, to]: readonly [number, number]): THREE.Vector3 {
  const middle = (from + to) / 2;
  const kappa = ROSSO_TRACK.curvature(middle);
  return at(middle, -Math.sign(kappa) / Math.max(Math.abs(kappa), 1e-4), SEA_LEVEL);
}

/** Road points every 20 m, for keeping far scenery off the road. */
let roadPoints: { x: number; z: number }[] = [];
function distanceToRoad(x: number, z: number): number {
  let best = Infinity;
  for (const p of roadPoints) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2);
  return Math.sqrt(best);
}

// ------------------------------------------------------------------ islands

/** The hill over a tunnel reaches this far from the centreline (world/tunnels.ts); the island's own ground starts there. */
const islandInner = () => RAIL_OFFSET + TUNNEL.wallGap + TUNNEL.hillReach;
/** Course range an island covers. */
function islandRange(island: Island): [number, number] {
  const tunnel = CIRCUIT.tunnels[island.tunnel];
  return [tunnel.start - island.before, tunnel.end + island.after];
}

/**
 * Ground of an island (world y) at a course distance and scenery lateral (at least `islandInner` from the road): from
 * the flank of the hill over the tunnel (6 m under the road) up to a pine ridge on each side, then down to the shore;
 * past the portals it sinks into the sea within the island's reach along the road.
 */
export function islandGround(island: Island, s: number, lateral: number): number {
  const tunnel: Tunnel = CIRCUIT.tunnels[island.tunnel];
  const outside = Math.max(0, tunnel.start - s, s - tunnel.end);
  const along = 1 - ease(0, s < tunnel.start ? island.before : island.after, outside);
  const inner = islandInner();
  const d = Math.max(0, Math.abs(lateral) - inner);
  const road = roadY(s);
  const crest = road + 9 + 10 * hash(Math.round(s / 24) * 1.3 + Math.sign(lateral) * 7.7);
  const top = road - 6 + (crest - road + 6) * ease(0, 22, d);
  const shore = SEA_LEVEL - 4;
  return shore + (top - shore) * (1 - ease(26, island.reach - inner, d)) * along;
}

/** Laterals of an island strip past the hill: a cliff foot, then the ground out to the shore (metres past `islandInner`). */
const ISLAND_D = [-0.6, 0, 6, 14, 22, 32, 45, 60, 76, 94];

/**
 * One side of an island as a terrain strip along the road. On the inside of a bend the offsets shrink so the strip
 * never folds over the centre of the turn, and ground that would come near another stretch of the road sinks.
 */
function islandStrip(island: Island, from: number, to: number, side: 1 | -1): THREE.BufferGeometry {
  const inner = islandInner();
  const step = 8;
  const count = Math.max(1, Math.ceil((to - from) / step));
  const n = ISLAND_D.length;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const clearance = getRoadClearance();
  // Ascending laterals (right to left), as getTerrainStrip takes them, so the faces point up.
  const order = side > 0 ? ISLAND_D.map((_, j) => j) : ISLAND_D.map((_, j) => n - 1 - j);
  for (let i = 0; i <= count; i++) {
    const s = THREE.MathUtils.lerp(from, to, i / count);
    const sample = getRoadSample(s);
    const kappa = ROSSO_TRACK.curvature(s);
    const insideBend = kappa > 0 ? side < 0 : side > 0;
    const limit = insideBend ? 0.8 / Math.max(Math.abs(kappa), 1e-6) : Infinity;
    const scale = THREE.MathUtils.clamp((limit - inner) / ISLAND_D[n - 1], 0.04, 1);
    for (let k = 0; k < n; k++) {
      const j = order[k];
      const lateral = side * (inner + ISLAND_D[j] * (ISLAND_D[j] > 0 ? scale : 1));
      const p = sceneryPoint(sample, lateral);
      let y = j === 0 ? SEA_LEVEL - 4 : islandGround(island, s, lateral);
      if (clearance && clearance.distance(p.x, p.z, [s - 260, s + 260]) < 34) y = Math.min(y, SEA_LEVEL - 3);
      positions.push(p.x, y, p.z);
      const height = y - SEA_LEVEL;
      const color = height < 2.5 ? SAND.clone() : ROCK.clone().lerp(height > 9 ? PINE_GREEN : GRASS, ease(2.5, 12, height) * (0.6 + 0.4 * hash(s * 0.21 + j)));
      colors.push(color.r, color.g, color.b);
      if (i < count && k < n - 1) {
        const a = i * n + k;
        const b = a + n;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Whether a prop at a course distance and scenery lateral stands `margin` m or more off every stretch of the road. */
function offRoad(s: number, lateral: number, margin = 34): boolean {
  const clearance = getRoadClearance();
  if (!clearance) return true;
  const p = sceneryPoint(getRoadSample(s), lateral);
  return clearance.distance(p.x, p.z) > margin;
}

/** Pines on the ridges, the hamlet and its jetty, and a torii in the shallows (first island), in one chunk. */
function islandProps(chunk: Chunk, island: Island, from: number, to: number): void {
  const inner = islandInner();
  const tunnel = CIRCUIT.tunnels[island.tunnel];
  const place = (model: string, placement: { distance: number; lateral: number; height: number; angle: number; scale: number }) => {
    if (offRoad(placement.distance, placement.lateral)) chunk.placements[model].push(placement);
  };
  for (let s = Math.ceil(from / 11) * 11; s < to; s += 11) {
    const road = roadY(s);
    for (const side of [1, -1] as const) {
      for (let k = 0; k < 2; k++) {
        const n = hash(s * 0.37 + side * 5.1 + k * 2.3);
        const lateral = side * (inner + 6 + n * 52);
        const ground = islandGround(island, s, lateral);
        if (ground < SEA_LEVEL + 4 || hash(s * 1.7 + k + side) < 0.25) continue;
        place(n < 0.32 ? 'touge_pine_tall' : treeAt(PINES, s + k * 11 + side), { distance: s, lateral, height: ground - road - 0.5, angle: n * 9, scale: 7 + hash(s + k * 3.3) * 6 });
      }
      // Rocks along the cliff foot and the shore.
      if (hash(s * 2.9 + side) < 0.3) {
        const lateral = side * (inner + 70 + hash(s * 4.1) * 20);
        const ground = islandGround(island, s, lateral);
        if (ground > SEA_LEVEL - 3) place('touge_rock_tall', { distance: s, lateral, height: Math.max(ground, SEA_LEVEL - 1.5) - road - 0.8, angle: hash(s) * 6, scale: 4 + hash(s * 1.1) * 6 });
      }
    }
  }
  if (island.tunnel !== 0) return;
  // Hotaru-jima: a fishing hamlet on the right-hand slope, its jetty and boats, a torii standing in the shallows.
  const middle = (tunnel.start + tunnel.end) / 2;
  for (const [ds, d, kind] of [[-120, 30, 'touge_house_a'], [-70, 36, 'touge_house_b'], [-20, 30, 'touge_house_a'], [40, 34, 'touge_house_b'], [95, 30, 'touge_house_a']] as const) {
    const s = middle + ds;
    if (s < from || s >= to) continue;
    const lateral = -(inner + d);
    place(kind, { distance: s, lateral, height: islandGround(island, s, lateral) - roadY(s) - 0.3, angle: Math.PI / 2, scale: 6.5 + hash(s) * 2 });
  }
  const jetty = middle + 10;
  if (jetty >= from && jetty < to) {
    const road = roadY(jetty);
    place('touge_dock', { distance: jetty, lateral: -(inner + 98), height: SEA_LEVEL - 1.4 - road, angle: Math.PI / 2, scale: 4.6 });
    for (const [ds, dd] of [[-9, 104], [8, 106], [22, 101]] as const) place('touge_boat', { distance: jetty + ds, lateral: -(inner + dd), height: SEA_LEVEL - 0.3 - road, angle: Math.PI / 2 + hash(ds) * 0.6, scale: 1.1 });
  }
  if (middle >= from && middle < to) place('touge_torii', { distance: middle, lateral: inner + 100, height: SEA_LEVEL - 0.4 - roadY(middle), angle: Math.PI / 2, scale: 9 });
}

// ------------------------------------------------------------------ the main spans (drawn once, seen from afar)

function addSpans(root: THREE.Group, materials: Materials): void {
  const box = new THREE.BoxGeometry(1, 1, 1);
  const legs: THREE.Matrix4[] = [];
  const cables: THREE.Matrix4[] = [];
  const hangers: THREE.Matrix4[] = [];
  const pearls: THREE.Matrix4[] = [];
  const beacons: THREE.Matrix4[] = [];
  const beacon = (p: THREE.Vector3) => beacons.push(new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(1.5, 1.5, 1.5)));
  const pearl = (p: THREE.Vector3) => pearls.push(new THREE.Matrix4().compose(p, new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
  for (const span of SHIOSAI_SPANS) {
    const length = span.to - span.from;
    if (span.kind === 'suspension') {
      // Two H towers on the water, three cross beams; self-anchored main cables from deck end to deck end.
      const towers = [span.from + 0.2 * length, span.to - 0.2 * length];
      const lateral = RAIL_OFFSET + 2.6;
      const tops = towers.map(s => roadY(s) + span.height);
      towers.forEach((s, i) => {
        const road = roadY(s);
        for (const side of [1, -1]) {
          legs.push(getMatrix(s, side * lateral, (SEA_LEVEL - 2 + tops[i]) / 2 - road, new THREE.Vector3(3.2, tops[i] - SEA_LEVEL + 2, 4.6)));
          beacon(at(s, side * lateral, tops[i] + 1.3));
        }
        for (const h of [-4.2, span.height * 0.52, span.height - 2.4]) legs.push(getMatrix(s, 0, h, new THREE.Vector3(lateral * 2 + 3.2, h < 0 ? 2.6 : 2.2, 3.6)));
        legs.push(getMatrix(s, 0, SEA_LEVEL - 0.6 - road, new THREE.Vector3(lateral * 2 + 12, 2.4, 14)));
      });
      const cableLateral = RAIL_OFFSET + 1.9;
      const mid = (towers[0] + towers[1]) / 2;
      const sag = (tops[0] + tops[1]) / 2 - (roadY(mid) + 3.2);
      const cableY = (s: number): number => {
        if (s <= towers[0]) { const t = (s - span.from) / (towers[0] - span.from); const a = roadY(span.from) + 1.4; return a + (tops[0] - a) * t - 0.05 * (tops[0] - a) * 4 * t * (1 - t); }
        if (s >= towers[1]) { const t = (span.to - s) / (span.to - towers[1]); const a = roadY(span.to) + 1.4; return a + (tops[1] - a) * t - 0.05 * (tops[1] - a) * 4 * t * (1 - t); }
        const t = (s - towers[0]) / (towers[1] - towers[0]);
        return tops[0] + (tops[1] - tops[0]) * t - sag * 4 * t * (1 - t);
      };
      for (const side of [1, -1]) {
        let previous = at(span.from, side * cableLateral, cableY(span.from));
        for (let s = span.from + 8; s <= span.to + 0.1; s += 8) {
          const point = at(Math.min(s, span.to), side * cableLateral, cableY(Math.min(s, span.to)));
          cables.push(beam(previous, point, 0.55));
          previous = point;
        }
        for (let s = span.from + 10; s < span.to - 5; s += 10) {
          const y = cableY(s);
          const deck = roadY(s) + 1.1;
          if (y - deck > 1.2) hangers.push(beam(at(s, side * cableLateral, y), at(s, side * cableLateral, deck), 0.09));
          pearl(at(s + 5, side * cableLateral, cableY(s + 5) + 0.4));
        }
      }
    } else {
      // Two inverted-Y towers (legs spread under the deck, joining over the road), a harp of stays to both edges.
      const towers = [span.from + 0.27 * length, span.to - 0.27 * length];
      for (const s of towers) {
        const road = roadY(s);
        const top = road + span.height;
        const join = road + span.height * 0.55;
        for (const side of [1, -1]) {
          const base = at(s, side * 16, SEA_LEVEL - 2);
          const knee = at(s, side * (RAIL_OFFSET + 3.3), road - 1);
          const head = at(s, side * 1.6, join);
          legs.push(beam(base, knee, 3));
          legs.push(beam(knee, head, 2.8));
        }
        legs.push(beam(at(s, 0, join - 2), at(s, 0, top), 3.2));
        legs.push(getMatrix(s, 0, -3.6, new THREE.Vector3((RAIL_OFFSET + 3.3) * 2 + 2, 2.4, 3.6)));
        legs.push(getMatrix(s, 0, SEA_LEVEL - 0.6 - road, new THREE.Vector3(38, 2.4, 14)));
        beacon(at(s, 0, top + 1.3));
        for (const side of [1, -1]) for (const direction of [1, -1]) for (let k = 1; k <= 9; k++) {
          const along = s + direction * (8 + k * 10.5);
          const head = at(s, side * 0.9, top - 3 - (k - 1) * (span.height * 0.36 / 8));
          const anchor = at(along, side * (RAIL_OFFSET + 0.9), roadY(along) + 1.2);
          cables.push(beam(head, anchor, 0.13));
          if (k % 3 === 0) pearl(anchor.clone().lerp(head, 0.5));
        }
      }
    }
  }
  addInstances(root, box, materials.tower, legs, true);
  addInstances(root, box, materials.cable, cables);
  addInstances(root, box, materials.cable, hangers);
  addInstances(root, new THREE.IcosahedronGeometry(0.45, 0), materials.pearl, pearls);
  addInstances(root, box, materials.beacon, beacons);
}

// ------------------------------------------------------------------ the bay

/** Navigation lights on piles in the middle of every loop. */
function addLoopLights(root: THREE.Group, materials: Materials): void {
  const piles: THREE.Matrix4[] = [];
  const lamps: THREE.Matrix4[] = [];
  for (const loop of SHIOSAI_LOOPS) {
    const centre = loopCentre(loop);
    piles.push(new THREE.Matrix4().compose(new THREE.Vector3(centre.x, SEA_LEVEL + 3.5, centre.z), new THREE.Quaternion(), new THREE.Vector3(1, 9, 1)));
    lamps.push(new THREE.Matrix4().compose(new THREE.Vector3(centre.x, SEA_LEVEL + 8.6, centre.z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
  }
  addInstances(root, new THREE.CylinderGeometry(1.1, 1.4, 1, 8), materials.pile, piles);
  addInstances(root, new THREE.IcosahedronGeometry(0.7, 1), materials.nav, lamps);
}

/** Fishing boats with their lamps out on the bay (most by Isaribi Bay), and the glow of the lamps on the water. */
function addBoats(root: THREE.Group, materials: Materials): void {
  const hulls: THREE.Matrix4[] = [];
  const cabins: THREE.Matrix4[] = [];
  const lamps: THREE.Matrix4[] = [];
  const pools: THREE.Matrix4[] = [];
  const quaternion = new THREE.Quaternion();
  let placed = 0;
  for (let i = 0; i < 140 && placed < 38; i++) {
    const bay = hash(i * 3.1) < 0.6;
    const s = bay ? 9400 + hash(i * 1.9) * 4000 : -200 + hash(i * 1.9) * (TOTAL_LENGTH + 400);
    const lateral = (hash(i * 7.3) < 0.5 ? 1 : -1) * (170 + hash(i * 5.7) ** 1.4 * 1100);
    const p = at(Math.min(s, TOTAL_LENGTH + 500), lateral, SEA_LEVEL);
    if (p.x > 1900 || distanceToRoad(p.x, p.z) < 110) continue;
    placed++;
    quaternion.setFromAxisAngle(UP, hash(i * 4.4) * Math.PI * 2);
    hulls.push(new THREE.Matrix4().compose(p.clone().setY(SEA_LEVEL + 0.4), quaternion, new THREE.Vector3(3.2, 1.6, 12)));
    cabins.push(new THREE.Matrix4().compose(p.clone().setY(SEA_LEVEL + 1.9), quaternion, new THREE.Vector3(2.2, 1.6, 3)));
    // A line of bright lamps on a wire over the deck, fore and aft.
    const along = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion);
    for (let k = -2; k <= 2; k++) lamps.push(new THREE.Matrix4().compose(p.clone().addScaledVector(along, k * 2.4).setY(SEA_LEVEL + 4.2), quaternion, new THREE.Vector3(0.7, 0.5, 0.7)));
    pools.push(new THREE.Matrix4().compose(p.clone().setY(SEA_LEVEL + 0.06), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), new THREE.Vector3(34, 34, 1)));
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  addInstances(root, box, materials.hull, hulls);
  addInstances(root, box, materials.hull, cabins);
  addInstances(root, box, materials.boatLamp, lamps);
  const glow = addInstances(root, new THREE.PlaneGeometry(1, 1), materials.boatPool, pools);
  if (glow) glow.renderOrder = 2;
}

/** Rocky islets off the road, some with a dark cap of pines. */
function addIslets(root: THREE.Group, materials: Materials): void {
  const rocks: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];
  const quaternion = new THREE.Quaternion();
  for (let i = 0, placed = 0; i < 200 && placed < 46; i++) {
    const s = -300 + hash(i * 2.3) * (TOTAL_LENGTH + 900);
    const lateral = (hash(i * 6.1) < 0.5 ? 1 : -1) * (240 + hash(i * 3.9) ** 1.3 * 1700);
    const radius = 22 + hash(i * 8.7) ** 1.6 * 90;
    const p = at(Math.min(s, TOTAL_LENGTH + 500), lateral, SEA_LEVEL);
    if (p.x > 1800 || distanceToRoad(p.x, p.z) < radius + 70) continue;
    placed++;
    const height = 8 + hash(i * 1.3) * 34 * (radius / 60);
    quaternion.setFromAxisAngle(UP, hash(i * 9.9) * 6);
    rocks.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, SEA_LEVEL - height * 0.25, p.z), quaternion, new THREE.Vector3(radius, height, radius * (0.6 + hash(i * 2.2) * 0.6))));
    colors.push(ROCK.clone().lerp(PINE_GREEN, hash(i * 5.5) * 0.7).multiplyScalar(0.7 + hash(i * 4.7) * 0.4));
  }
  for (let variant = 0; variant < 3; variant++) {
    const mesh = addInstances(root, rockGeometry(2, 2, 48 + variant * 37, false, '#ffffff'), materials.islet,
      rocks.filter((_, index) => index % 3 === variant));
    if (mesh) {
      mesh.name = 'Shiosai rocky islets';
      colors.filter((_, index) => index % 3 === variant).forEach((color, index) => mesh.setColorAt(index, color));
    }
  }
}

/** World x of the mainland shore at world z (east of the whole course). */
const shoreX = (z: number) => 2600 + 280 * Math.sin(z / 1500 + 0.6) + 120 * Math.sin(z / 430);

/**
 * The mainland: a dark silhouette of mountains behind the shore (never fogged away, it is the line the coast
 * lights sit under) and the lights of its towns and harbour, only at night.
 */
function addMainland(root: THREE.Group): THREE.PointsMaterial {
  const columns = [0, 120, 400, 900, 1600, 2400, 3400, 4600];
  const heights = [-3, 14, 70, 170, 330, 470, 400, 240];
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const rows = 100;
  for (let i = 0; i <= rows; i++) {
    const z = -4000 + i * 140;
    const shore = shoreX(z);
    for (let j = 0; j < columns.length; j++) {
      const n = 0.55 + 0.45 * Math.sin(z / 820 + j * 1.7) * Math.sin(z / 310 + j) + 0.25 * hash(i * 3.1 + j);
      positions.push(shore + columns[j], SEA_LEVEL + (j < 2 ? heights[j] : heights[j] * n), z);
      const shade = 0.018 + 0.012 * hash(i + j * 7);
      colors.push(shade * 0.8, shade, shade * 1.4);
      if (i < rows && j < columns.length - 1) {
        const a = i * columns.length + j;
        const b = a + columns.length;
        indices.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  const land = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  land.name = 'shiosai-mainland';
  root.add(land);
  // Town lights along the shore and up the lower slopes; a brighter harbour with red crane lights.
  const lights: number[] = [];
  const lightColors: number[] = [];
  const warm = new THREE.Color('#ffc477'), sodium = new THREE.Color('#ff9a3c'), cool = new THREE.Color('#d8ecff'), red = new THREE.Color('#ff3b2e');
  for (let i = 0; i < 3400; i++) {
    const z = -3000 + hash(i * 1.37) * 11000;
    const harbour = hash(i * 8.3) < 0.18;
    const zz = harbour ? 5200 + (hash(i * 2.9) - 0.5) * 900 : z;
    const back = hash(i * 3.3) ** (harbour ? 2.4 : 1.6) * (harbour ? 260 : 900);
    const x = shoreX(zz) + back - 20;
    lights.push(x, SEA_LEVEL + 1.5 + back * 0.07 + hash(i * 9.9) * 4, zz);
    const n = hash(i * 5.5);
    const color = harbour && n < 0.08 ? red : n < 0.25 ? cool : n < 0.72 ? warm : sodium;
    lightColors.push(color.r, color.g, color.b);
  }
  return lightPoints(root, lights, lightColors, 'shiosai-coast-lights', 2.2);
}

/** A far suspension bridge on the northern horizon: dark towers, its deck lamps and the pearl lights of its cables. */
function addFarBridge(root: THREE.Group, materials: Materials): THREE.PointsMaterial {
  const z = 8700, deck = 42, top = 190;
  const ends = [-4600, shoreX(z) - 60];
  const towers = [-2350, -150];
  const legs: THREE.Matrix4[] = [];
  const beacons: THREE.Matrix4[] = [];
  for (const x of towers) {
    for (const dz of [-14, 14]) {
      legs.push(new THREE.Matrix4().compose(new THREE.Vector3(x, (SEA_LEVEL + top) / 2, z + dz), new THREE.Quaternion(), new THREE.Vector3(9, top - SEA_LEVEL, 7)));
      beacons.push(new THREE.Matrix4().compose(new THREE.Vector3(x, top + 3, z + dz), new THREE.Quaternion(), new THREE.Vector3(5, 5, 5)));
    }
    legs.push(new THREE.Matrix4().compose(new THREE.Vector3(x, top - 8, z), new THREE.Quaternion(), new THREE.Vector3(9, 6, 34)));
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  addInstances(root, box, materials.farTower, legs);
  addInstances(root, box, materials.beacon, beacons);
  const points: number[] = [];
  const colors: number[] = [];
  const lamp = new THREE.Color('#ffd28a'), pearl = new THREE.Color('#f4f8ff');
  for (let x = ends[0]; x <= ends[1]; x += 14) {
    points.push(x, deck, z - 12, x, deck, z + 12);
    colors.push(lamp.r, lamp.g, lamp.b, lamp.r, lamp.g, lamp.b);
  }
  const cable = (x: number): number => {
    if (x < towers[0]) { const t = (x - ends[0]) / (towers[0] - ends[0]); return deck + 4 + (top - deck - 4) * t * t; }
    if (x > towers[1]) { const t = (ends[1] - x) / (ends[1] - towers[1]); return deck + 4 + (top - deck - 4) * t * t; }
    const t = (x - towers[0]) / (towers[1] - towers[0]);
    return top - (top - deck - 6) * 4 * t * (1 - t);
  };
  for (let x = ends[0]; x <= ends[1]; x += 22) {
    for (const dz of [-14, 14]) { points.push(x, cable(x), z + dz); colors.push(pearl.r, pearl.g, pearl.b); }
  }
  return lightPoints(root, points, colors, 'shiosai-far-bridge', 2.6);
}

function lightPoints(root: THREE.Group, positions: number[], colors: number[], name: string, size: number): THREE.PointsMaterial {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.name = name;
  root.add(points);
  return material;
}

/** The lighthouse on the ridge of the second island, with two beams sweeping round. */
function addLighthouse(root: THREE.Group, materials: Materials): THREE.Group {
  const island = ISLANDS[1];
  const tunnel = CIRCUIT.tunnels[island.tunnel];
  const s = (tunnel.start + tunnel.end) / 2 + 40;
  const lateral = islandInner() + 24;
  const ground = islandGround(island, s, lateral);
  const base = at(s, lateral, ground - 1);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(2, 3.1, 22, 14), materials.lighthouse);
  tower.position.set(base.x, ground + 10, base.z);
  root.add(tower);
  // A copy of the pearl lights' material: they are instanced, the lantern is not, and one material drawn both ways
  // makes three.js switch programs at every change of kind (R294).
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 2.4, 10), materials.pearl.clone());
  lantern.position.set(base.x, ground + 22.4, base.z);
  root.add(lantern);
  const beams = new THREE.Group();
  beams.position.set(base.x, ground + 22.4, base.z);
  const cone = new THREE.ConeGeometry(7, 260, 18, 1, true).rotateZ(-Math.PI / 2).translate(-130, 0, 0);
  for (const turn of [0, Math.PI]) {
    const mesh = new THREE.Mesh(cone, materials.lightBeam);
    mesh.rotation.y = turn;
    beams.add(mesh);
  }
  root.add(beams);
  return beams;
}

// ------------------------------------------------------------------ signs

/** Loop warning: a yellow diamond with a circling arrow over a white plate (ループ · R 60 m). */
function loopSign(): THREE.CanvasTexture {
  return canvasTexture(256, 340, ctx => {
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.moveTo(128, 4); ctx.lineTo(252, 128); ctx.lineTo(128, 252); ctx.lineTo(4, 128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd400';
    ctx.beginPath(); ctx.moveTo(128, 16); ctx.lineTo(240, 128); ctx.lineTo(128, 240); ctx.lineTo(16, 128); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 15;
    ctx.beginPath(); ctx.arc(128, 128, 50, Math.PI * 0.7, Math.PI * 2.35); ctx.stroke();
    ctx.fillStyle = '#111';
    const tip = Math.PI * 2.35;
    const tx = 128 + 50 * Math.cos(tip), ty = 128 + 50 * Math.sin(tip);
    ctx.beginPath(); ctx.moveTo(tx + 20, ty - 4); ctx.lineTo(tx - 10, ty - 22); ctx.lineTo(tx - 8, ty + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, 262, 200, 72);
    ctx.strokeStyle = '#111'; ctx.lineWidth = 4; ctx.strokeRect(28, 262, 200, 72);
    ctx.fillStyle = '#111';
    ctx.textAlign = 'center';
    ctx.font = '700 34px "Yu Gothic", "Noto Sans JP", sans-serif';
    ctx.fillText('ループ', 128, 296);
    ctx.font = '700 24px Arial, sans-serif';
    ctx.fillText('LOOP · R 60 m', 128, 325);
  });
}

const GUIDES: readonly (readonly [number, readonly (readonly [string, string, string])[]])[] = [
  [260, [['月波大橋', 'TSUKINAMI OHASHI', '8 km'], ['漁火湾', 'ISARIBI BAY', '13 km']]],
  [4780, [['蛍島', 'HOTARU-JIMA', '0.5 km'], ['月波大橋', 'TSUKINAMI OHASHI', '3 km']]],
  [9330, [['漁火大橋', 'ISARIBI OHASHI', '0.5 km'], ['漁火湾', 'ISARIBI BAY', '4 km']]],
];

// ------------------------------------------------------------------ theme

export const SHIOSAI_THEME: WorldTheme = {
  models: ['touge_pine_tall', ...PINES, 'touge_rock_tall', 'touge_house_a', 'touge_house_b', 'touge_dock', 'touge_boat', 'touge_torii'],
  // The hamlet's windows lit at night.
  modelGlow: { touge_house_a: KENNEY_HOUSE_WINDOWS, touge_house_b: KENNEY_HOUSE_WINDOWS },
  lamps: { spacing: 36, layout: 'alternate' },
  kerbs: false,
  shoulderMaterial: 'deckShoulder',
  materials: () => ({
    deck: new THREE.MeshStandardMaterial({ color: 0x8b9196, roughness: 0.85, flatShading: true, side: THREE.DoubleSide }),
    deckShoulder: new THREE.MeshStandardMaterial({ color: 0x6c7074, roughness: 0.95 }),
    parapet: new THREE.MeshStandardMaterial({ color: 0xb3b7b8, roughness: 0.9, flatShading: true, side: THREE.DoubleSide }),
    handrail: new THREE.MeshStandardMaterial({ color: 0x9aa7ad, roughness: 0.45, metalness: 0.5 }),
    fascia: new THREE.MeshBasicMaterial({ color: LIGHT.fascia, toneMapped: false, side: THREE.DoubleSide }),
    fasciaLoop: new THREE.MeshBasicMaterial({ color: LIGHT.fasciaLoop, toneMapped: false, side: THREE.DoubleSide }),
    pier: new THREE.MeshStandardMaterial({ color: 0x858a8e, roughness: 0.95 }),
    footing: new THREE.MeshStandardMaterial({ color: 0x55595d, roughness: 1 }),
    tower: new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.7, emissive: new THREE.Color('#9fb8dc'), emissiveIntensity: 0.25 }),
    farTower: new THREE.MeshBasicMaterial({ color: 0x0a0d14, fog: false }),
    cable: new THREE.MeshBasicMaterial({ color: LIGHT.cable, toneMapped: false }),
    pearl: new THREE.MeshBasicMaterial({ color: LIGHT.pearl, toneMapped: false }),
    beacon: new THREE.MeshBasicMaterial({ color: LIGHT.beacon.clone(), toneMapped: false }),
    nav: new THREE.MeshBasicMaterial({ color: LIGHT.nav.clone(), toneMapped: false }),
    pile: new THREE.MeshStandardMaterial({ color: 0x6b6f70, roughness: 0.9 }),
    hull: new THREE.MeshStandardMaterial({ color: 0x1f262c, roughness: 0.8 }),
    boatLamp: new THREE.MeshBasicMaterial({ color: LIGHT.boat, toneMapped: false }),
    boatPool: new THREE.MeshBasicMaterial({ map: getPoolTexture(), color: LIGHT.boatPool, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }),
    islet: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }),
    lighthouse: new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.7 }),
    lightBeam: new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2cf'), transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    signPost: new THREE.MeshStandardMaterial({ color: 0xb8bcc0, roughness: 0.5, metalness: 0.4 }),
    gantry: new THREE.MeshStandardMaterial({ color: 0x8c949a, roughness: 0.5, metalness: 0.4 }),
    signLoop: new THREE.MeshBasicMaterial({ map: loopSign(), transparent: true, alphaTest: 0.5 }),
    signLimit: new THREE.MeshBasicMaterial({ map: speedLimitTexture(40), transparent: true, alphaTest: 0.5 }),
    ...Object.fromEntries(SHIOSAI_SPANS.map((span, index) => [`plate-${index}`, new THREE.MeshBasicMaterial({ map: crossingSign(span.name, span.jp, span.to - span.from, 'bridge') })])),
    ...Object.fromEntries(GUIDES.map(([s, lines]) => [`guide-${s}`, new THREE.MeshBasicMaterial({ map: destinationsSign(lines) })])),
  }),
  background(root, materials) {
    roadPoints = [];
    for (let s = -300; s <= TOTAL_LENGTH + 600; s += 20) { const p = getRoadSample(s).position; roadPoints.push({ x: p.x, z: p.z }); }
    const sea = createWater(root, raceCentre(TOTAL_LENGTH), SEA_LEVEL);
    addSpans(root, materials);
    addLoopLights(root, materials);
    addBoats(root, materials);
    addIslets(root, materials);
    const coast = addMainland(root);
    const far = addFarBridge(root, materials);
    const beams = addLighthouse(root, materials);
    const beacon = materials.beacon as THREE.MeshBasicMaterial;
    const nav = materials.nav as THREE.MeshBasicMaterial;
    const tower = materials.tower as THREE.MeshStandardMaterial;
    const lightBeam = materials.lightBeam as THREE.MeshBasicMaterial;
    let night = 1;
    return {
      update(elapsed) {
        sea.uniforms.time.value = elapsed;
        // Aviation lights blink together (on 0.6 s of every 1.5 s); the loop lights flash green every 4 s.
        beacon.color.copy(LIGHT.beacon).multiplyScalar(elapsed % 1.5 < 0.6 ? 1 : 0.12);
        nav.color.copy(LIGHT.nav).multiplyScalar((elapsed + 0.7) % 4 < 0.9 ? 1 : 0.1);
        beams.rotation.y = elapsed * 0.7;
        lightBeam.opacity = 0.09 * night;
      },
      setAtmosphere(atmosphere, glitter) {
        setWaterAtmosphere(sea, atmosphere, glitter);
        night = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.1, 0.8);
        coast.opacity = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.2, 0.9);
        far.opacity = coast.opacity;
        tower.emissiveIntensity = 0.06 + 0.24 * night;
      },
    };
  },
  chunk(chunk: Chunk, materials: Materials) {
    const edge = RAIL_OFFSET + 1.2;
    const shoulder = SHOULDER_HALF_WIDTH - 0.05;
    // Box girder under the road (it runs a few metres into each portal, so no gap shows there).
    const deck: [number, number][] = [[-shoulder, -0.04], [-edge, -0.04], [-edge, -1.05], [-(edge - 0.6), -1.3], [-6.2, -2.7], [6.2, -2.7], [edge - 0.6, -1.3], [edge, -1.05], [edge, -0.04], [shoulder, -0.04]];
    for (const [from, to] of openRanges(chunk.start, chunk.end, -4)) {
      const mesh = new THREE.Mesh(sweep(from, to, deck, 4, 0.25), materials.deck);
      mesh.receiveShadow = true;
      chunk.group.add(mesh);
    }
    // Parapet, handrail and the fascia LED line, stopping at the portals.
    const parapets: THREE.Object3D[] = [];
    for (const [from, to] of openRanges(chunk.start, chunk.end, 1)) {
      for (const side of [1, -1]) {
        const inner = side * (RAIL_OFFSET + 0.5), outer = side * (edge - 0.15);
        const parapet = new THREE.Mesh(sweep(from, to, [[inner, -0.05], [inner, 0.78], [outer, 0.78], [outer, -0.05]], 4, 0.25), materials.parapet);
        chunk.group.add(parapet);
        parapets.push(parapet);
        for (const [a, b, loop] of byLoop(from, to, 30)) {
          chunk.group.add(new THREE.Mesh(sweep(a, b, [[side * (edge + 0.02), -0.62], [side * (edge + 0.02), -0.4]], 4, 0.25), loop ? materials.fasciaLoop : materials.fascia));
        }
      }
    }
    markGuardrails(chunk, ...parapets);
    const box = new THREE.BoxGeometry(1, 1, 1);
    const rails: THREE.Matrix4[] = [];
    const posts: THREE.Matrix4[] = [];
    for (let s = Math.ceil(chunk.start / 5) * 5; s < chunk.end; s += 5) {
      if (CIRCUIT.tunnels.some(tunnel => s > tunnel.start - 6 && s < tunnel.end + 1)) continue;
      for (const side of [1, -1]) {
        const lateral = side * (edge - 0.4);
        rails.push(getMatrix(s + 2.5, lateral, 1.2, new THREE.Vector3(0.07, 0.07, 5.05)));
        posts.push(getMatrix(s, lateral, 0.99, new THREE.Vector3(0.07, 0.42, 0.07)));
        posts.push(getMatrix(s + 2.5, lateral, 0.99, new THREE.Vector3(0.07, 0.42, 0.07)));
      }
    }
    markGuardrails(chunk, addInstances(chunk.detail, box, materials.handrail, rails), addInstances(chunk.detail, box, materials.handrail, posts));
    // Single-column piers with a hammerhead every 40 m (the main spans hang from their towers), twin piers at the
    // ends of each main span.
    const columns: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];
    const footings: THREE.Matrix4[] = [];
    const pier = (s: number, laterals: readonly number[], width: number) => {
      const road = roadY(s);
      const top = road - 2.7;
      const height = top - (SEA_LEVEL - 1);
      if (height < 3) return;
      for (const lateral of laterals) columns.push(getMatrix(s, lateral, (top + SEA_LEVEL - 1) / 2 - road, new THREE.Vector3(width, height, 4.4)));
      caps.push(getMatrix(s, 0, -3.35, new THREE.Vector3(laterals.length > 1 ? 17 : 13, 1.3, 4.8)));
      footings.push(getMatrix(s, 0, SEA_LEVEL - 0.4 - road, new THREE.Vector3(laterals.length > 1 ? 18 : 8, 1.6, 9)));
    };
    for (let s = Math.ceil(chunk.start / 40) * 40; s < chunk.end; s += 40) {
      if (CIRCUIT.tunnels.some(tunnel => s > tunnel.start - 30 && s < tunnel.end + 30)) continue;
      if (SHIOSAI_SPANS.some(span => s > span.from - 15 && s < span.to + 15)) continue;
      pier(s, [0], 3.4);
    }
    for (const span of SHIOSAI_SPANS) for (const s of [span.from, span.to]) if (s >= chunk.start && s < chunk.end) pier(s, [-5.5, 5.5], 2.8);
    addInstances(chunk.group, box, materials.pier, columns);
    addInstances(chunk.group, box, materials.pier, caps);
    addInstances(chunk.group, box, materials.footing, footings);
    // Signs: a loop warning and a 40 limit before each circular area, the bridge's name plate before each main span,
    // green guide signs on gantries.
    const plane = new THREE.PlaneGeometry(1, 1);
    const signPosts: THREE.Matrix4[] = [];
    const loopSigns: THREE.Matrix4[] = [];
    const limits: THREE.Matrix4[] = [];
    const signLateral = RAIL_OFFSET + 0.75;
    for (const [from] of SHIOSAI_LOOPS) {
      const warn = from - 140, limit = from - 95;
      if (warn >= chunk.start && warn < chunk.end) {
        signPosts.push(getMatrix(warn, signLateral, 1.4, new THREE.Vector3(0.12, 2.8, 0.12)));
        loopSigns.push(getMatrix(warn, signLateral, 3.4, new THREE.Vector3(1.7, 2.25, 1), Math.PI));
      }
      if (limit >= chunk.start && limit < chunk.end) {
        signPosts.push(getMatrix(limit, signLateral, 1.4, new THREE.Vector3(0.12, 2.8, 0.12)));
        limits.push(getMatrix(limit, signLateral, 3.2, new THREE.Vector3(1.3, 1.3, 1), Math.PI));
      }
    }
    addInstances(chunk.detail, plane, materials.signLoop, loopSigns);
    addInstances(chunk.detail, plane, materials.signLimit, limits);
    SHIOSAI_SPANS.forEach((span, index) => {
      const s = span.from - 45;
      if (s < chunk.start || s >= chunk.end) return;
      for (const offset of [-2.9, 2.9]) signPosts.push(getMatrix(s, signLateral + 1.4 + offset * 0.0, 1.6, new THREE.Vector3(0.14, 3.2, 0.14), 0));
      addInstances(chunk.detail, plane, materials[`plate-${index}`], [getMatrix(s, signLateral + 1.4, 3.4, new THREE.Vector3(7, 2.1, 1), Math.PI)]);
    });
    const gantries: THREE.Matrix4[] = [];
    for (const [s] of GUIDES) {
      if (s < chunk.start || s >= chunk.end) continue;
      for (const side of [-1, 1]) gantries.push(getMatrix(s, side * (RAIL_OFFSET + 0.4), 3.9, new THREE.Vector3(0.45, 7.8, 0.45)));
      gantries.push(getMatrix(s, 0, 7.7, new THREE.Vector3((RAIL_OFFSET + 0.4) * 2, 0.4, 0.4)));
      addInstances(chunk.group, plane, materials[`guide-${s}`], [getMatrix(s, 0, 6.2, new THREE.Vector3(10.5, 3.1, 1), Math.PI)]);
    }
    addInstances(chunk.detail, box, materials.signPost, signPosts);
    addInstances(chunk.group, box, materials.gantry, gantries);
    // The islands round the tunnels.
    for (const island of ISLANDS) {
      const [a, b] = islandRange(island);
      const from = Math.max(a, chunk.start), to = Math.min(b, chunk.end);
      if (to - from < 1) continue;
      for (const side of [1, -1] as const) {
        const mesh = new THREE.Mesh(islandStrip(island, from, to, side), materials.terrain);
        mesh.receiveShadow = true;
        chunk.group.add(mesh);
      }
      islandProps(chunk, island, from, to);
    }
  },
};

