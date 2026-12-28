import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, ROSSO_TRACK, TOTAL_LENGTH, getRoadSample, onTrack, overRoad, sceneryPoint } from '../../track';
import { gapNear, hasDeck, roadParts } from '../../stunts';
import { addInstances, getMatrix, roadSection, type Chunk, type Materials } from '../../world/common';
import { trackLivery } from './livery';
import { mouldGrain, mouldedMaterial, mouldedUniforms, UNDERSIDE, type MouldedUniforms } from './surface';

/**
 * Side wall of the track, moulded in one piece with the deck (R402): from the rail line, metres out and up. The foot
 * is a tight curve, so a car scraping the rail keeps its tyres on the deck; the top rolls outwards into a round lip.
 */
export const WALL_PROFILE: readonly (readonly [number, number])[] = [
  [-.42, 0], [-.26, .012], [-.13, .05], [-.03, .13], [.05, .26], [.105, .42], [.14, .6], [.16, .78], [.17, .94],
  [.19, 1.04], [.25, 1.135], [.34, 1.175], [.44, 1.165], [.53, 1.105], [.58, 1.01], [.585, .89],
];
/** Hull under the deck, from the outside of the lip to the middle. */
const HULL: readonly (readonly [number, number])[] = [[.56, .1], [.56, -.8], [.5, -1.12], [-.3, -1.45]];
const PLATE = { half: 2.3, top: -1.46, bottom: -1.68 };

const CLIP = new THREE.BoxGeometry(1, 1, 1);

/** Distances of each point of a profile along it, measured from the rail line on the flat part of the wall. */
function along(profile: readonly (readonly [number, number])[], from: number): number[] {
  let run = from;
  return profile.map(([x, y], index) => {
    if (index) run += Math.hypot(x - profile[index - 1][0], y - profile[index - 1][1]);
    return run;
  });
}
const WALL_RUN = along(WALL_PROFILE, WALL_PROFILE[0][0]);

/** A strip that follows the road through `profile` (offset, height, across); `across` goes to the UVs of the surface. */
function mould(start: number, end: number, profile: readonly (readonly [number, number, number])[], step: number): THREE.BufferGeometry {
  const steps = Math.ceil((end - start) / step), columns = profile.length;
  const positions = new Float32Array((steps + 1) * columns * 3), uvs = new Float32Array((steps + 1) * columns * 2);
  const indices: number[] = [];
  const point = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    const s = THREE.MathUtils.lerp(start, end, i / steps);
    const sample = getRoadSample(s);
    profile.forEach(([offset, height, across], column) => {
      const at = i * columns + column;
      overRoad(sample, sceneryPoint(sample, offset, point), height);
      positions.set([point.x, point.y, point.z], at * 3);
      uvs.set([across / 7, s / 7], at * 2);
      if (i < steps && column < columns - 1) indices.push(at, at + columns, at + 1, at + 1, at + columns, at + columns + 1);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Both walls and the hull of a stretch of track, for the moulded surface. */
export function trackWalls(start: number, end: number, step = 3): THREE.BufferGeometry {
  const rail = RAIL_OFFSET, under = rail + UNDERSIDE;
  const wall: [number, number, number][] = [[ROAD_HALF_WIDTH - .05, -.004, ROAD_HALF_WIDTH - .05],
    ...WALL_PROFILE.map(([x, y], index): [number, number, number] => [rail + x, y, rail + WALL_RUN[index]])];
  // Left to right as the road is drawn: the walls face up on both sides, the hull down.
  const mirror = (profile: [number, number, number][]) => profile.map(([x, y, across]): [number, number, number] => [-x, y, -across]).reverse();
  const half = [WALL_PROFILE[WALL_PROFILE.length - 1], ...HULL].map(([x, y]): [number, number, number] => [rail + x, y, under + 1]);
  const hull = [...half, ...half.map(([x, y, across]): [number, number, number] => [-x, y, across]).reverse()];
  const parts = [mould(start, end, wall, step), mould(start, end, mirror(wall), step),
    mould(start, end, hull, step)];
  const merged = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  return merged;
}

/** Materials of the track of a circuit; `uniforms.deckGlow` follows the time of day. */
export function orangeDeckMaterials(circuit: string): { materials: Materials; uniforms: MouldedUniforms } {
  const { lapLength } = ROSSO_TRACK;
  const course = { length: TOTAL_LENGTH, lapLength };
  const livery = trackLivery(circuit, course, distance => ROSSO_TRACK.curvature(distance));
  const uniforms = mouldedUniforms(livery, ROAD_HALF_WIDTH, RAIL_OFFSET, course);
  const grain = mouldGrain();
  return {
    uniforms,
    materials: {
      road: mouldedMaterial(uniforms, { map: grain }),
      trackWall: mouldedMaterial(uniforms, { map: grain, side: THREE.DoubleSide }),
      orangeShoulder: new THREE.MeshStandardMaterial({ color: '#8d3a1c', roughness: .6 }),
      // The gates and arches keep the orange plastic of their own.
      orangeLip: new THREE.MeshStandardMaterial({ color: '#fa6122', roughness: .34, side: THREE.DoubleSide }),
      orangeReflector: new THREE.MeshStandardMaterial({ color: '#d8fcff', roughness: .54, emissive: '#2192bc', emissiveIntensity: .32 }),
      trackConnector: new THREE.MeshStandardMaterial({ color: '#173f9d', roughness: .5, side: THREE.DoubleSide }),
      trackClip: new THREE.MeshStandardMaterial({ color: '#1b2029', roughness: .7 }),
    },
  };
}

/** Pieces of road in a loop (m): short enough for a round one (R427). */
export const LOOP_STEP = 1.4;

/** The theme lays its ground under the course; the deck is laid on the course itself. */
export function addOrangeDeck(chunk: Chunk, materials: Materials, piece: number, step = 3): void {
  onTrack(ROSSO_TRACK.driven, () => layDeck(chunk, materials, piece, step));
}

function layDeck(chunk: Chunk, materials: Materials, piece: number, step: number): void {
  const { start, end, group } = chunk;
  const stretches = roadParts(ROSSO_TRACK, start, end).map(part => trackWalls(part.start, part.end, part.loop ? LOOP_STEP : step));
  if (!stretches.length) return;
  const walls = new THREE.Mesh(stretches.length > 1 ? mergeGeometries(stretches) : stretches[0], materials.trackWall);
  if (stretches.length > 1) stretches.forEach(part => part.dispose());
  walls.name = 'moulded track walls';
  walls.receiveShadow = true;
  group.add(walls);

  // Seen from the decks below: the plate that joins two pieces, and the clips along the outside of the lip.
  const plates: THREE.BufferGeometry[] = [];
  const clips: THREE.Matrix4[] = [];
  const reach = RAIL_OFFSET - 1.1;
  for (let index = Math.floor((start - PLATE.half) / piece); index * piece < end + PLATE.half; index++) {
    const joint = index * piece;
    const from = Math.max(start, joint - PLATE.half), to = Math.min(end, joint + PLATE.half);
    if (from < to && hasDeck(ROSSO_TRACK, joint, PLATE.half)) plates.push(roadSection(from, to, [[-reach - .2, PLATE.top], [-reach, PLATE.bottom], [reach, PLATE.bottom], [reach + .2, PLATE.top]], 2.3));
    for (let part = 0; part < 4; part++) {
      const at = joint + (part + .5) * piece / 4;
      if (at < start || at >= end || gapNear(ROSSO_TRACK, at)) continue;
      for (const side of [-1, 1]) {
        clips.push(getMatrix(at, side * (RAIL_OFFSET + .60), .74, new THREE.Vector3(.13, .52, .62)),
          getMatrix(at, side * (RAIL_OFFSET + .71), .92, new THREE.Vector3(.2, .17, .3)));
      }
    }
  }
  if (plates.length) {
    const plate = new THREE.Mesh(plates.length > 1 ? mergeGeometries(plates) : plates[0], materials.trackConnector);
    if (plates.length > 1) plates.forEach(part => part.dispose());
    plate.name = 'track connector plates';
    chunk.detail.add(plate);
  }
  const brackets = addInstances(chunk.detail, CLIP, materials.trackClip, clips);
  if (brackets) brackets.name = 'track clips';
}
