import * as THREE from 'three';
import { RAIL_OFFSET, ROSSO_TRACK, getRoadSample } from '../../track';
import { courseDistance } from '../../stunts';
import { type Chunk, type Materials } from '../../world/common';

const halo = new THREE.TorusGeometry(12, 0.51, 8, 44);
const trim = new THREE.TorusGeometry(12, .14, 6, 44, Math.PI * .65);
const shoe = new THREE.BoxGeometry(1.8, 5, 3.2);

export function addOrangeGates(chunk: Chunk, materials: Materials, length: number): void {
  for (const distance of [...[440, 2840, 7060, 10350].map(at => courseDistance(ROSSO_TRACK, at)), length - 430]) {
    if (distance < chunk.start || distance >= chunk.end) continue;
    const pose = getRoadSample(distance);
    const gate = new THREE.Group();
    gate.name = 'Forja Solar calibration arch';
    gate.position.copy(pose.position);
    // The ring passes outside the lip of the walls on the wider tracks too (R402).
    gate.scale.setScalar((RAIL_OFFSET + 1.25) / Math.cos(pose.bank ?? 0) / Math.sqrt(12 ** 2 - 8.25 ** 2));
    gate.rotation.set(-Math.asin(pose.forward.y), pose.heading, -(pose.bank ?? 0), 'YXZ');
    const shell = new THREE.Mesh(halo, materials.orangeLip);
    shell.position.set(0, 8.25, 0);
    gate.add(shell);
    for (const depth of [-.46, .46]) for (const facing of [0, Math.PI]) {
      const segment = new THREE.Mesh(trim, materials.orangeReflector);
      segment.position.set(0, 8.25, depth);
      segment.rotation.z = .18 * Math.PI + facing;
      gate.add(segment);
    }
    for (const side of [-1, 1]) {
      const clamp = new THREE.Mesh(shoe, materials.orangeTower);
      clamp.position.set(side * 9.3, 0, 0);
      clamp.rotation.z = side * -.57;
      gate.add(clamp);
    }
    chunk.group.add(gate);
  }
}
