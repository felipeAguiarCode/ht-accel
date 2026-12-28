import * as THREE from 'three';
import { CIRCUIT } from '../circuits';
import { createAir, stepAir } from '../physics/air';
import { ROAD_OBSTACLES } from '../obstacles';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, ROSSO_TRACK, getRoadSample, roadPoint } from '../track';
import type { RaceWorld } from '../world';

export interface TrackFinding {
  distance: number;
  lateral: number;
  kind: 'surface-gap' | 'surface-height' | 'unsupported-rail' | 'intrusion';
  object?: string;
  metres?: number;
  planned?: boolean;
}

/** Open space over the road (m), and what is added over the flight of the fastest car past a jump (R418). */
const CLEARANCE = 2.4;
const FASTEST = 345 / 3.6;
const SURFACE_TOLERANCE = 0.18;
const ABOVE_MARKINGS = 0.1;
const ROAD_SURFACE = 'driveable road surface';
export { ROAD_SURFACE };
export const ROADBED_SURFACE = 'shoulder and guardrail foundation';

/** Height over the road of the fastest car's flight past each jump, by distance: the room it needs is the highest one. */
function flights(): (distance: number) => number {
  const paths = (CIRCUIT.jumps ?? []).map(({ at }) => {
    const air = createAir(), path: [number, number][] = [];
    for (let s = at - 40; s < at + 320; s += FASTEST / 120) {
      stepAir(air, 1 / 120, FASTEST, s, { grade: ROSSO_TRACK.grade });
      if (air.airborne) path.push([s, air.height]);
    }
    return path;
  });
  return distance => {
    let height = 0;
    for (const path of paths) {
      if (!path.length || distance < path[0][0] || distance > path[path.length - 1][0]) continue;
      height = Math.max(height, path.find(([s]) => s >= distance)![1] + .4);
    }
    return height;
  };
}

/** Samples the rendered road against the physics centreline and probes its open driving space. */
export function auditRoad(world: RaceWorld, from: number, to: number, step: number, playerDistance: number, elapsed: number) {
  const findings: TrackFinding[] = [];
  const down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0);
  const ray = new THREE.Raycaster();
  const surface = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const candidates: THREE.Mesh[] = [];
  const bounds = new Map<THREE.Mesh, THREE.Box3>();
  const edge = ROAD_HALF_WIDTH * 0.92;
  const laterals = [...new Set([-edge, ...CIRCUIT.lanes, 0, edge])].sort((a, b) => a - b);
  const dividers = ROAD_OBSTACLES.filter(obstacle => obstacle.kind === 'divider');
  const flight = flights();
  let windowEnd = -Infinity;
  let samples = 0;
  let minGrade = Infinity, maxGrade = -Infinity;
  let maxSurfaceError = 0;
  const active: THREE.Mesh[] = [];
  const beds: THREE.Mesh[] = [];
  world.root.updateWorldMatrix(true, true);
  try {
    for (let s = from + 0.37; s <= to; s += step) {
      if (s >= windowEnd) {
        windowEnd = s + 110;
        world.update(s, elapsed, false, true);
        active.length = 0;
        beds.length = 0;
        world.root.traverseVisible(node => {
          if (!(node instanceof THREE.Mesh)) return;
          if ([node.material].flat().every(material => !material.visible || (material.transparent && !material.depthWrite))) return;
          if (!bounds.has(node)) {
            const shape = node instanceof THREE.InstancedMesh ? node : node.geometry;
            if (!shape.boundingBox) shape.computeBoundingBox();
            bounds.set(node, shape.boundingBox!.clone().applyMatrix4(node.matrixWorld));
          }
          active.push(node);
          if (node.name === ROADBED_SURFACE) beds.push(node);
        });
      }
      const sample = getRoadSample(s);
      const VEHICLE_CLEARANCE = CLEARANCE + flight(s);
      const grade = ROSSO_TRACK.grade(s);
      minGrade = Math.min(minGrade, grade);
      maxGrade = Math.max(maxGrade, grade);
      const rail = RAIL_OFFSET + (ROSSO_TRACK.roadWiden?.(s) ?? 0);
      for (const lateral of [-rail, rail]) {
        roadPoint(sample, lateral, surface);
        ray.set(origin.copy(surface).addScaledVector(up, 0.45), down);
        ray.far = 1;
        const supported = beds.some(mesh => {
          const box = bounds.get(mesh)!;
          return surface.x >= box.min.x && surface.x <= box.max.x && surface.z >= box.min.z && surface.z <= box.max.z
            && ray.intersectObject(mesh, false).length > 0;
        });
        if (!supported) findings.push({ distance: s, lateral, kind: 'unsupported-rail' });
        samples++;
      }
      const divider = dividers.find(obstacle => s > obstacle.start + 1 && s < obstacle.end - 1);
      for (const lateral of divider ? [...laterals, divider.lateral] : laterals) {
        samples++;
        roadPoint(sample, lateral, surface);
        candidates.length = 0;
        for (const mesh of active) {
          const box = bounds.get(mesh)!;
          if (surface.x < box.min.x || surface.x > box.max.x || surface.z < box.min.z || surface.z > box.max.z ||
              box.max.y < surface.y - 0.6 || box.min.y > surface.y + VEHICLE_CLEARANCE) continue;
          candidates.push(mesh);
        }
        ray.set(origin.copy(surface).addScaledVector(up, VEHICLE_CLEARANCE), down);
        ray.far = VEHICLE_CLEARANCE + 0.6;
        const hits = ray.intersectObjects(candidates, false);
        const road = hits.find(hit => hit.object.name === ROAD_SURFACE);
        if (!road) findings.push({ distance: s, lateral, kind: 'surface-gap' });
        else {
          const metres = road.point.y - surface.y;
          maxSurfaceError = Math.max(maxSurfaceError, Math.abs(metres));
          if (Math.abs(metres) > SURFACE_TOLERANCE) findings.push({ distance: s, lateral, kind: 'surface-height', metres });
        }
        const pavementY = road?.point.y ?? surface.y;
        const blocks = (hit: THREE.Intersection) => hit.object.name !== ROAD_SURFACE &&
          hit.point.y > pavementY + ABOVE_MARKINGS && hit.point.y <= pavementY + VEHICLE_CLEARANCE;
        let obstruction = hits.find(blocks);
        if (!obstruction) {
          ray.set(origin.copy(surface).addScaledVector(up, ABOVE_MARKINGS), up);
          ray.ray.origin.y = pavementY + ABOVE_MARKINGS;
          ray.far = VEHICLE_CLEARANCE - ABOVE_MARKINGS;
          obstruction = ray.intersectObjects(candidates, false).find(blocks);
        }
        if (obstruction) {
          const object = obstruction.object.name || obstruction.object.parent?.name || obstruction.object.type;
          const planned = ROAD_OBSTACLES.some(wagon =>
            (wagon.model ? object === wagon.model : /^ghost_(boxcar|subway_car|tank_car)(-lod)?$/.test(object)) &&
            s >= wagon.start - 0.2 && s <= wagon.end + 0.2 && Math.abs(lateral - wagon.lateral) <= wagon.halfWidth + 0.2);
          findings.push({ distance: s, lateral, kind: 'intrusion', metres: obstruction.point.y - pavementY,
            object, ...(planned ? { planned: true } : {}) });
        }
      }
    }
  } finally {
    world.update(playerDistance, elapsed, false, true);
  }
  return { samples, minGrade, maxGrade, maxSurfaceError, findings };
}
