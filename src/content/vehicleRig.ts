import * as THREE from 'three';
import type { CarConfig } from '../game';
import { content } from './catalog';

export type PaintModel = Pick<CarConfig, 'id' | 'fixedPaint'>;
export const paintMaterials: Record<string, string> = {
  f40: 'material',
  '458': 'Body_Color',
  aventador: 'Body',
};
export function paintMaterialOf(car: PaintModel, base = content.cars[car.id]?.base ?? car.id): string {
  return paintMaterials[base] ?? 'rc_paint';
}

/** Use child-index paths since GLBs may have repeated or unnamed nodes. Resolve before changing the tree. */
export function wheelCandidates(root: THREE.Object3D) {
  const nodes = new Map<string, THREE.Object3D>();
  function visit(parent: THREE.Object3D, prefix: string) {
    parent.children.forEach((node, i) => {
      const path = prefix + i;
      if ((node as THREE.Mesh).isMesh || node.children.length) nodes.set(path, node);
      visit(node, path + '/');
    });
  }
  visit(root, '');
  return nodes;
}

export function assignWheelNodes(root: THREE.Object3D, mapping: Record<string, string> | undefined) {
  if (!mapping || !Object.keys(mapping).length) return;
  const nodes = wheelCandidates(root);
  root.updateWorldMatrix(true, true);
  for (const [corner, path] of Object.entries(mapping)) {
    const node = nodes.get(path),
      parent = node?.parent;
    if (!node || !parent) continue;
    const name = 'rc_wheel_' + corner;
    if (node.name === name) continue;
    const old = root.getObjectByName(name);
    if (old) old.name = name + '_original';
    const box = new THREE.Box3().setFromObject(node);
    if (box.isEmpty()) continue;
    const pivot = new THREE.Group();
    pivot.name = name;
    parent.add(pivot);
    pivot.position.copy(parent.worldToLocal(box.getCenter(new THREE.Vector3())));
    pivot.attach(node);
  }
  root.updateWorldMatrix(true, true);
}
