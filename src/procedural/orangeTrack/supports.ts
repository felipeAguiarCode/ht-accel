import * as THREE from 'three';
import { getRoadSample, ROAD_HALF_WIDTH, ROSSO_TRACK, roadPoint } from '../../track';
import { hasDeck } from '../../stunts';
import { addInstances, getRoadClearance, hash, UP, type Chunk, type Materials } from '../../world/common';

const BEAM = new THREE.BoxGeometry(1, 1, 1);
const FOOT = new THREE.CylinderGeometry(1, 1.15, 1, 12);
const pitch = 94;

export function orangeSupportMaterials(): Materials {
  return {
    orangeFooting: new THREE.MeshStandardMaterial({ color: '#65747b', roughness: .95 }),
    orangeTower: new THREE.MeshStandardMaterial({ color: '#237b99', roughness: .67, metalness: .22 }),
    orangeBrace: new THREE.MeshStandardMaterial({ color: '#5a9fb4', roughness: .58, metalness: .27 }),
  };
}

export function addOrangeSupports(chunk: Chunk, materials: Materials): void {
  const feet: THREE.Matrix4[] = [], towers: THREE.Matrix4[] = [], braces: THREE.Matrix4[] = [];
  const axis = new THREE.Vector3(), midpoint = new THREE.Vector3(), rotation = new THREE.Quaternion(), dimensions = new THREE.Vector3();
  const beam = (a: THREE.Vector3, b: THREE.Vector3, width: number) => {
    axis.subVectors(b, a);
    const height = axis.length();
    return new THREE.Matrix4().compose(midpoint.copy(a).lerp(b, .5), rotation.setFromUnitVectors(UP, axis.divideScalar(height)),
      dimensions.set(width, height, width));
  };
  const initial = Math.floor((chunk.start - 24) / pitch);
  for (let i = initial; i * pitch + 24 < chunk.end; i++) {
    const distance = i * pitch + 24;
    if (distance < chunk.start || !hasDeck(ROSSO_TRACK, distance, 9)) continue;
    const sample = getRoadSample(distance);
    const cap = Math.min(roadPoint(sample, -6.6).y, roadPoint(sample, 6.6).y) - 2.1;
    const center = sample.position;
    if (getRoadClearance()?.blocksAtHeight(center.x, center.z, 14, 0, cap, ROAD_HALF_WIDTH + .3)) continue;
    const baseY = 3;
    const span = 5.3 + hash(i * 47) * 1.6;
    const legs = [-1, 1].map(sign => {
      const base = center.clone().addScaledVector(sample.right, sign * (span + 1.25)).setY(baseY);
      const joint = center.clone().addScaledVector(sample.right, sign * span).setY(cap);
      const deck = roadPoint(sample, sign * span).addScaledVector(UP, -1.2);
      feet.push(new THREE.Matrix4().makeScale(3.9, 7, 3.9).setPosition(base.x, .5, base.z));
      towers.push(beam(base, joint, 2.1), beam(joint, deck, 1.85));
      return { base, joint };
    });
    const [a, b] = legs;
    towers.push(beam(a.joint, b.joint, 1.55));
    for (let j = 0, n = Math.ceil((cap - baseY) / 24); j < n; j++) {
      const from = j / n, to = (j + 1) / n;
      braces.push(beam(a.base.clone().lerp(a.joint, from), b.base.clone().lerp(b.joint, to), .66),
        beam(b.base.clone().lerp(b.joint, from), a.base.clone().lerp(a.joint, to), .66));
    }
  }
  addInstances(chunk.group, FOOT, materials.orangeFooting, feet);
  addInstances(chunk.group, BEAM, materials.orangeTower, towers);
  addInstances(chunk.group, BEAM, materials.orangeBrace, braces);
}
