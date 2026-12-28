import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getRoadSample, sceneryPoint } from '../../track';
import { addInstances, getRoadClearance, hash } from '../../world/common';
import { stonework } from '../kingdoms/rock';

const strata = [0, .095, .38, .64, .83, .96, 1];
const widths = [1.17, 1.1, .89, .74, .65, .66, .49];
const sandstone = ['#54524e', '#614f47', '#8b6d5a', '#b19170', '#998d73', '#677654', '#81945e'].map(color => new THREE.Color(color));
const variants = ['#4d6341', '#657a4e', '#81995c'].map(color => new THREE.MeshStandardMaterial({ color, flatShading: true }));
const needles = new THREE.ConeGeometry(1, 1, 7);
const trunk = new THREE.CylinderGeometry(.26, .41, 1, 6);
const bark = new THREE.MeshStandardMaterial({ color: '#534538', roughness: .97 });

/** A terraced, slightly crooked limestone sea stack. Each horizontal ring shares its colour and silhouette. */
function rock(x: number, z: number, radius: number, height: number, seed: number) {
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  const n = 11, shiftX = (hash(seed + 1) - .5) * radius, shiftZ = (hash(seed + 2) - .5) * radius;
  const tint = new THREE.Color();
  for (let band = 0; band < strata.length; band++) {
    const vertical = strata[band];
    for (let side = 0; side < n; side++) {
      const key = seed + side * 31;
      const angle = (side + hash(key) * .57) * 2 * Math.PI / n;
      const width = radius * widths[band] * (.8 + .27 * hash(key + band * 17));
      positions.push(x + vertical * shiftX + Math.cos(angle) * width,
        -4 + height * vertical + (band === 0 || band === strata.length - 1 ? 0 : (hash(key + 6) - .5) * height * .041),
        z + vertical * shiftZ + Math.sin(angle) * width);
      tint.copy(sandstone[band]).multiplyScalar(.79 + .26 * hash(key + 8 + band));
      colors.push(tint.r, tint.g, tint.b);
      if (band > 0) {
        const a = (band - 1) * n + side, b = (band - 1) * n + (side + 1) % n;
        const c = band * n + side, d = band * n + (side + 1) % n;
        indices.push(a, c, b, b, c, d);
      }
    }
  }
  const cap = (strata.length - 1) * n;
  for (let side = 1; side < n - 1; side++) indices.push(cap, cap + side + 1, cap + side);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, topX: x + shiftX, topZ: z + shiftZ, topY: height - 4 };
}

export function addOrangeIslets(root: THREE.Group, length: number): void {
  const stones: THREE.BufferGeometry[] = [];
  const canopies: THREE.Matrix4[][] = variants.map(() => []);
  const stems: THREE.Matrix4[] = [];
  for (let i = 0; i <= Math.ceil(length / 420); i++) {
    const sample = getRoadSample(Math.min(length + 200, 140 + i * 420));
    for (const side of [-1, 1]) {
      for (let group = 0; group < 2; group++) {
        const seed = i * 319 + 42 + group * 251 + side * 8;
        const radius = 26 + hash(seed) * (group ? 94 : 51);
        const position = sceneryPoint(sample, side * (group ? 270 + hash(seed + 23) * 225 : 80 + radius + hash(seed + 9) * 108));
        const height = 56 + hash(seed + 17) * (group ? 136 : 129);
        if (getRoadClearance()?.blocksAtHeight(position.x, position.z, radius * 1.42, -4, height + 16, 12)) continue;
        const { geometry, topX, topZ, topY } = rock(position.x, position.z, radius, height, seed);
        stones.push(geometry);
        for (let j = 0; j < 3 + Math.floor(radius / 9); j++) {
          const index = seed + j * 33, angle = hash(index + 11) * Math.PI * 2, delta = radius * (.055 + hash(index + 1) * .185);
          const x = topX + Math.cos(angle) * delta, z = topZ + Math.sin(angle) * delta;
          const size = 4.5 + hash(index + 7) * 8.5;
          stems.push(new THREE.Matrix4().makeScale(1.0, size * .71, 1.0).setPosition(x, topY + size * .35 - .12, z));
          canopies[j % variants.length].push(new THREE.Matrix4().makeScale(size * .34, size, size * .34).setPosition(x, topY + size * .73, z));
        }
      }
    }
  }
  if (stones.length) {
    const island = new THREE.Mesh(mergeGeometries(stones), stonework(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .96 })));
    island.name = 'layered islands and cliffs';
    island.receiveShadow = true;
    root.add(island);
    stones.forEach(geometry => geometry.dispose());
  }
  addInstances(root, trunk, bark, stems);
  variants.forEach((material, index) => addInstances(root, needles, material, canopies[index]));
}
