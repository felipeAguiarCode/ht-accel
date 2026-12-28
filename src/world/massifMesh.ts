import * as THREE from 'three';
import { CELL, useMassifRaycast, type Massif } from '../procedural/massif';

/** The mountain as one mesh, coloured point by point by `shade`. */
export function massifMesh(m: Massif, material: THREE.Material, shade: (color: THREE.Color, index: number) => void): THREE.Mesh {
  const positions = new Float32Array(m.nx * m.nz * 3);
  const colors = new Float32Array(m.nx * m.nz * 3);
  const color = new THREE.Color();
  for (let j = 0; j < m.nz; j++) for (let i = 0; i < m.nx; i++) {
    const k = j * m.nx + i;
    const y = m.height[k];
    positions.set([m.minX + i * CELL, y, m.minZ + j * CELL], k * 3);
    shade(color, k);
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
  mesh.name = 'massif';
  return mesh;
}
