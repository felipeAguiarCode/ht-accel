/**
 * The picture inside a loop (R427). The chase camera works on the road unrolled, where the loop is a straight, and the
 * lens and its aim are then bent through the real road: it runs round behind the car, upside down at the top with it.
 */
import * as THREE from 'three';
import { getRoadSample, overRoad, roadPoint, type RoadSample, type Track } from '../track';
import { loopNear } from '../stunts';

/** How far from a loop the lens still has to be bent (m): what the camera trails, and its aim. */
const REACH = { behind: 34, after: 40, aim: 9 } as const;
/** Half the wheelbase (m): a car on a hollow road stands on its two axles, a little off the surface between them. */
const AXLE = 1.42;

/** How far the road bends off the line between the two axles here (m). */
export function axleLift(track: Track, distance: number): number {
  const near = loopNear(track, distance);
  if (!near) return 0;
  const bend = (near.loop.profile(near.along + 1).angle - near.loop.profile(near.along - 1).angle) / 2;
  return AXLE * AXLE * bend / 2;
}

/** The nose of a car turned `yaw` on the road's own plane, and its right. */
export function carAxes(road: RoadSample, yaw: number, forward: THREE.Vector3, right: THREE.Vector3): void {
  if (!road.up) { forward.set(Math.sin(yaw), 0, Math.cos(yaw)); right.set(-Math.cos(yaw), 0, Math.sin(yaw)); return; }
  forward.copy(road.forward).applyAxisAngle(road.up, yaw - road.heading);
  right.crossVectors(forward, road.up).normalize();
}

export function createLoopView() {
  const flatRight = new THREE.Vector3(), ahead = new THREE.Vector3(), from = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3();
  const axis = new THREE.Vector3(), flatUp = new THREE.Vector3();
  const bent = { point: new THREE.Vector3(), road: null as RoadSample | null, base: null as RoadSample | null };
  /** From the unrolled road to the driven one: the same place along it, across it and over it. */
  function bend(track: Track, flat: Track, point: THREE.Vector3, hint: number): typeof bent {
    const { distance } = flat.project(point.x, point.z, hint);
    const base = getRoadSample(distance, flat), road = getRoadSample(distance, track);
    ahead.copy(point).sub(base.position);
    const lateral = ahead.dot(flatRight.copy(base.right).setY(0));
    // Off the end of the projection's own step along the road.
    const along = ahead.x * Math.sin(base.heading) + ahead.z * Math.cos(base.heading);
    roadPoint(base, lateral, axis);
    const height = point.y - axis.y - along * base.forward.y;
    roadPoint(road, lateral, bent.point).addScaledVector(road.forward, along);
    overRoad(road, bent.point, height);
    bent.road = road;
    bent.base = base;
    return bent;
  }
  return {
    /**
     * Takes the lens from the unrolled road to the driven one. `flatCar` and `car`: the same car on both.
     */
    place(camera: THREE.PerspectiveCamera, track: Track, distance: number, flatCar: THREE.Vector3, car: THREE.Vector3): void {
      const flat = track.flat!;
      const near = loopNear(track, distance, REACH.behind) ?? loopNear(track, distance - REACH.after);
      if (!near) { camera.position.add(axis.copy(car).sub(flatCar)); return; }
      look.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(REACH.aim).add(camera.position);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      const lens = bend(track, flat, camera.position, distance - 6), { road, base } = lens;
      from.copy(lens.point);
      // The way up of the frame (its roll with it) turns with the road under the lens.
      flatUp.crossVectors(base!.right, base!.forward).normalize();
      const a = up.dot(base!.right), b = up.dot(flatUp), c = up.dot(base!.forward);
      const roadUp = road!.up ?? flatUp;
      camera.up.copy(road!.right).multiplyScalar(a).addScaledVector(roadUp, b).addScaledVector(road!.forward, c).normalize();
      const aim = bend(track, flat, look, distance + 3).point;
      camera.position.copy(from);
      camera.lookAt(aim);
    },
  };
}
