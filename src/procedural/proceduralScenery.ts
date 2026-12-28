import * as THREE from 'three';
import type { CircuitConfig } from '../circuits';
import { content, type TrackEdit } from '../content/catalog';
import type { InspectablePlacement } from '../content/scene';
import { SHOULDER_HALF_WIDTH } from '../track';
import type { RoadClearance } from '../world/clearance';
import { getMatrix, hash, isCleared, type Chunk } from '../world/common';
import { sceneryClearance } from '../world/sceneryClearance';
import { createSceneryMaterial } from './sceneryMaterial';
import { sceneryGeometry, sceneryRecipe } from './sceneryRecipes';

const CELL = 120;
const FAR_MARGIN = 92;
type Shape = { near: THREE.BufferGeometry; far: THREE.BufferGeometry; radius: number; clear: ReturnType<typeof sceneryClearance>[] };
type Entry = { id: string; matrix: THREE.Matrix4; seed: number; shape: Shape; source?: InspectablePlacement };
type Cell = { group: THREE.Object3D; centre: THREE.Vector3; entries: Entry[]; mesh?: THREE.Mesh; detailed?: boolean };

interface DirectPlacement {
  id: string;
  matrix: THREE.Matrix4;
  seed: number;
}
const direct = new WeakMap<THREE.Object3D, DirectPlacement[]>();

/** A world-space transform can fix a prop to the terrain. */
export function queueScenery(group: THREE.Object3D, id: string, matrix: THREE.Matrix4, seed: number): void {
  let list = direct.get(group);
  if (!list) {
    list = [];
    direct.set(group, list);
  }
  list.push({ id, matrix, seed });
}

export function usesProceduralScenery(id: string): boolean {
  return !!sceneryRecipe(id) && !Object.hasOwn(content.assets, id);
}

function visible(group: THREE.Object3D): boolean {
  for (let node: THREE.Object3D | null = group; node; node = node.parent) if (!node.visible) return false;
  return true;
}

function makeBatch(entries: readonly Entry[], material: THREE.Material, detailed: boolean, inspect: boolean) {
  const combined = entries.map(entry => detailed ? entry.shape.near : entry.shape.far);
  const vertices = combined.reduce((sum, geo) => sum + geo.getAttribute('position').count, 0);
  const indexCount = combined.reduce((sum, geo) => sum + geo.index!.count, 0);
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const color = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const surface = new Float32Array(vertices);
  const seeds = new Float32Array(vertices);
  const indices = vertices > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
  const sources: (InspectablePlacement | undefined)[] = [];
  const spans: { start: number; count: number }[] = [];
  const faces: number[] = [];
  const point = new THREE.Vector3(), faceNormal = new THREE.Vector3();
  const transform = new THREE.Matrix3();
  let vertex = 0, index = 0;
  for (const [at, entry] of entries.entries()) {
    const source = combined[at];
    const p = source.getAttribute('position'), n = source.getAttribute('normal');
    transform.getNormalMatrix(entry.matrix);
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(entry.matrix);
      faceNormal.fromBufferAttribute(n, i).applyMatrix3(transform).normalize();
      point.toArray(position, (vertex + i) * 3);
      faceNormal.toArray(normal, (vertex + i) * 3);
    }
    color.set(source.getAttribute('color').array, vertex * 3);
    uv.set(source.getAttribute('uv').array, vertex * 2);
    surface.set(source.getAttribute('scenerySurface').array, vertex);
    seeds.fill(Math.floor(entry.seed * 1024), vertex, vertex + p.count);
    const count = source.index!.count;
    for (let i = 0; i < count; i++) indices[index + i] = vertex + source.index!.getX(i);
    if (inspect) {
      sources.push(entry.source);
      spans.push({ start: vertex, count: p.count });
      for (let i = 0; i < count / 3; i++) faces.push(at);
    }
    vertex += p.count;
    index += count;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setAttribute('scenerySurface', new THREE.BufferAttribute(surface, 1));
  geometry.setAttribute('scenerySeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Procedural roadside scenery';
  mesh.userData.sceneryCount = entries.length;
  if (inspect && sources.some(Boolean)) {
    Object.assign(mesh.userData, { mdkPlacements: sources, mdkBatchSpans: spans, mdkBatchFaces: faces });
  }
  return mesh;
}

export function createProceduralScenery(root: THREE.Group, circuit: CircuitConfig, chunks: readonly Chunk[],
  clearance: RoadClearance | null, edit: TrackEdit | undefined, inspect: boolean) {
  const grid = new Map<string, Cell[]>();
  const byGroup = new WeakMap<THREE.Object3D, Map<string, Cell>>();
  const shapes = new Map<string, Shape>();
  const resident = new Set<Cell>();
  const track = circuit.track().ground ?? circuit.track();
  const position = new THREE.Vector3();
  const authored = new Set(edit?.props?.map(p => p.id));
  let station = false;
  let companies = false;
  let placements = 0;
  const origin = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);
  const probe = new THREE.Raycaster(origin, down, 0, 2.4);
  const hits: THREE.Intersection[] = [];
  const lots = chunks.flatMap(chunk => Object.entries(chunk.placements).flatMap(([id, list]) => {
    const recipe = sceneryRecipe(id);
    if (!recipe || recipe.form === 'rock') return [];
    return list.filter(prop => !isCleared(prop.distance, prop.lateral, prop.height)).map(prop => {
      const m = getMatrix(prop.distance, prop.lateral, prop.height, new THREE.Vector3(1, 1, 1), prop.angle, track).elements;
      return {
        x: m[12], y: m[13], z: m[14], rightX: m[0], rightZ: m[2], frontX: m[8], frontZ: m[10],
        width: recipe.width * prop.scale / 2, depth: recipe.depth * prop.scale / 2, height: prop.scale,
      };
    });
  }));

  function shape(id: string, seed: number): Shape {
    const variant = Math.floor(seed * 4);
    const key = id + '/' + variant;
    let result = shapes.get(key);
    if (result) return result;
    const near = sceneryGeometry(id, variant, true)!;
    const far = sceneryGeometry(id, variant, false)!;
    const box = near.boundingBox!.clone().union(far.boundingBox!);
    const radius = Math.hypot(Math.max(Math.abs(box.min.x), box.max.x), Math.max(Math.abs(box.min.z), box.max.z));
    const clearanceFor = [near, far].map(geometry => {
      const container = new THREE.Group();
      container.add(new THREE.Mesh(geometry, []));
      return sceneryClearance(container, new THREE.Matrix4(), 1);
    });
    result = { near, far, radius, clear: clearanceFor };
    shapes.set(key, result);
    return result;
  }

  function place(group: THREE.Object3D, entry: Entry) {
    position.setFromMatrixPosition(entry.matrix);
    const x = Math.floor(position.x / CELL), z = Math.floor(position.z / CELL);
    const y = Math.floor(position.y / CELL);
    const key = `${x},${z}`;
    const levelKey = `${key},${y}`;
    let local = byGroup.get(group);
    if (!local) {
      local = new Map();
      byGroup.set(group, local);
    }
    let cell = local.get(levelKey);
    if (!cell) {
      cell = { group, centre: new THREE.Vector3((x + .5) * CELL, position.y, (z + .5) * CELL), entries: [] };
      local.set(levelKey, cell);
      const samePlace = grid.get(key);
      if (samePlace) samePlace.push(cell);
      else grid.set(key, [cell]);
    }
    cell.entries.push(entry);
    station ||= entry.id === 'touge_station';
    companies ||= entry.id.startsWith('business_');
    placements++;
  }

  for (const chunk of chunks) {
    const procedural = Object.entries(chunk.placements).filter(([id]) => usesProceduralScenery(id));
    if (!procedural.length) continue;
    const terrain: THREE.Mesh[] = [];
    if (procedural.some(([, list]) => list.length)) {
      chunk.group.updateWorldMatrix(true, true);
      chunk.group.traverse(node => {
        if (node instanceof THREE.Mesh && node.geometry.userData.vegetationGround) terrain.push(node);
      });
    }
    for (const [id, list] of procedural) {
      delete chunk.placements[id];
      const stone = sceneryRecipe(id)!.form === 'rock';
      for (const prop of list) {
        if (isCleared(prop.distance, prop.lateral, prop.height)) continue;
        const seed = hash(prop.distance * .751 + prop.lateral * 7.13);
        const geometry = shape(id, seed);
        const explicit = !!(prop.id && authored.has(prop.id)) || !!edit?.groups?.[id];
        const matrix = getMatrix(prop.distance, prop.lateral, prop.height, new THREE.Vector3().setScalar(prop.scale), prop.angle, track);
        position.setFromMatrixPosition(matrix);
        if (!explicit) {
          if (stone && terrain.length) {
            // Follow the bank closest to the designed elevation, including where another deck crosses overhead.
            origin.set(position.x, position.y + 1.2, position.z);
            probe.set(origin, down);
            hits.length = 0;
            probe.intersectObjects(terrain, false, hits);
            const ground = hits.reduce((best, hit) =>
              Math.abs(hit.point.y - position.y) < Math.abs(best - position.y) ? hit.point.y : best, position.y - 1.2);
            if (Math.abs(ground - position.y) < .72) position.y = ground;
          }
          position.y -= Math.min(stone ? .46 : .17, prop.scale * (stone ? .056 : .018));
          matrix.setPosition(position);
        }
        if (!prop.solid) {
          if (clearance && geometry.clear.some(blocked =>
            blocked(matrix, prop.scale, clearance, circuit.profile.roadHalfWidth + .15))) continue;
        }
        if (stone && !explicit && !prop.solid) {
          const radius = geometry.radius * prop.scale;
          if (lots.some(lot => {
            if (position.y + prop.scale < lot.y || position.y > lot.y + lot.height) return false;
            const x = position.x - lot.x, z = position.z - lot.z;
            if (Math.abs(x) > lot.width + lot.depth + radius || Math.abs(z) > lot.width + lot.depth + radius) return false;
            const side = Math.max(0, Math.abs(x * lot.rightX + z * lot.rightZ) - lot.width);
            const front = Math.max(0, Math.abs(x * lot.frontX + z * lot.frontZ) - lot.depth);
            return side * side + front * front < radius * radius;
          })) continue;
        }
        const source = inspect && prop.id ? { ...prop, id: prop.id, model: id } : undefined;
        // Scenery can be read from the next turn or across a viaduct. Keep its silhouette with the main chunk.
        place(chunk.group, { id, seed, matrix, shape: geometry, source });
      }
    }
  }
  root.traverse(group => {
    const list = direct.get(group);
    if (!list) return;
    direct.delete(group);
    for (const { id, matrix, seed } of list) {
      const value = hash(seed);
      place(group, { id, matrix, seed: value, shape: shape(id, value) });
    }
  });

  const ink = placements ? createSceneryMaterial(station, false, companies) : undefined;
  let queue: { cell: Cell; detailed: boolean }[] = [];
  let last = new THREE.Vector3(Infinity, Infinity, Infinity);
  let oldRange = NaN, oldDetail = NaN;

  const evict = (cell: Cell) => {
    cell.mesh?.removeFromParent();
    cell.mesh?.geometry.dispose();
    cell.mesh = undefined;
    resident.delete(cell);
  };
  function mount(cell: Cell, detailed: boolean) {
    if (!ink) return;
    evict(cell);
    cell.mesh = makeBatch(cell.entries, ink.material, detailed, inspect);
    cell.detailed = detailed;
    cell.group.add(cell.mesh);
    resident.add(cell);
  }
  function update(focus: THREE.Vector3, range: number, detail: number, sync = false) {
    if (!ink) return;
    if (sync || focus.distanceToSquared(last) >= 26 ** 2 || range !== oldRange || detail !== oldDetail) {
      last.copy(focus);
      oldRange = range;
      oldDetail = detail;
      const reach = range + CELL;
      const distance = (cell: Cell) => cell.centre.distanceToSquared(focus);
      for (const cell of resident) {
        if (!visible(cell.group) || distance(cell) > (reach + FAR_MARGIN) ** 2) evict(cell);
      }
      queue = [];
      for (let x = Math.floor((focus.x - reach) / CELL); x <= Math.floor((focus.x + reach) / CELL); x++) {
        for (let z = Math.floor((focus.z - reach) / CELL); z <= Math.floor((focus.z + reach) / CELL); z++) {
          for (const cell of grid.get(`${x},${z}`) ?? []) {
            const distanceSq = distance(cell);
            if (distanceSq > reach ** 2 || !visible(cell.group)) continue;
            const detailed = inspect || distanceSq < (detail + (cell.detailed ? 44 : 0)) ** 2;
            if (!cell.mesh || cell.detailed !== detailed) queue.push({ cell, detailed });
          }
        }
      }
      // Missing silhouettes come before an upgrade on an existing mesh.
      queue.sort((a, b) => Number(!!b.cell.mesh) - Number(!!a.cell.mesh) || distance(b.cell) - distance(a.cell));
    }
    if (queue.length) do {
      const { cell, detailed } = queue.pop()!;
      mount(cell, detailed);
    } while (sync && queue.length);
  }

  return {
    update,
    invalidate() { oldRange = NaN; },
    atmosphere: ink?.atmosphere,
    upload: ink?.upload,
    stats: () => ({
      placements,
      cells: resident.size,
      visible: [...resident].reduce((count, cell) => count + cell.entries.length, 0),
      queued: queue.length,
    }),
    dispose() {
      for (const cell of resident) evict(cell);
      for (const definition of shapes.values()) {
        definition.near.dispose();
        definition.far.dispose();
      }
      ink?.dispose();
      grid.clear();
      shapes.clear();
      queue.length = 0;
    },
  };
}
