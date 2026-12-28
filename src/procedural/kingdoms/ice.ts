import * as THREE from 'three';
import { translucent } from '../../render/subsurface';
import { getRoadSample, sceneryPoint } from '../../track';
import { hash, type Materials } from '../../world/common';
import type { Fall } from './falls';

/** Ice lets light through (R405) and keeps a blue glow deep inside; `iceGlow` is the core of a frozen fall. */
export function iceMaterials(): Materials {
  const ice = translucent(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, side: THREE.DoubleSide, emissive: '#1c6fd0', emissiveIntensity: .34 }), 'ice');
  ice.userData.surfaceFinish = 'metal';
  const core = translucent(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, side: THREE.DoubleSide, emissive: '#1f8cff', emissiveIntensity: .62 }), 'ice');
  core.userData.surfaceFinish = 'metal';
  return { ice, iceCore: core };
}

const deep = new THREE.Color('#2a78c8'), clear = new THREE.Color('#a9dcf8'), white = new THREE.Color('#eef8ff'), color = new THREE.Color();

class Shell {
  positions: number[] = [];
  colors: number[] = [];
  triangle(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, tones: readonly [THREE.Color, THREE.Color, THREE.Color]): void {
    [a, b, c].forEach((p, i) => { this.positions.push(p.x, p.y, p.z); this.colors.push(tones[i].r, tones[i].g, tones[i].b); });
  }
  /** An icicle: a crooked cone that hangs from a point. */
  icicle(root: THREE.Vector3, length: number, radius: number, seed: number): void {
    const tip = root.clone().add(new THREE.Vector3((hash(seed) - .5) * radius, -length, (hash(seed + 1) - .5) * radius)), sides = 6;
    const ring = (y: number, r: number) => Array.from({ length: sides }, (_, i) => root.clone().add(new THREE.Vector3(Math.cos(i / sides * Math.PI * 2) * r, y, Math.sin(i / sides * Math.PI * 2) * r)));
    const top = ring(.6, radius * 1.15), waist = ring(-length * .45, radius * .56);
    const pale = white.clone().lerp(clear, hash(seed + 2) * .7), blue = clear.clone().lerp(deep, .3 + hash(seed + 3) * .5);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.triangle(top[i], waist[i], top[j], [pale, blue, pale]);
      this.triangle(top[j], waist[i], waist[j], [pale, blue, blue]);
      this.triangle(waist[i], tip, waist[j], [blue, white, blue]);
    }
  }
  mesh(material: THREE.Material, name: string): THREE.Mesh {
    const geometry = new THREE.BufferGeometry();
    geometry.name = name;
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.computeVertexNormals();
    const normal = geometry.getAttribute('normal');
    for (let i = 0; i < normal.count; i++) if (!(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > .5)) normal.setXYZ(i, 0, 1, 0);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    return mesh;
  }
}

/** A fall frozen on the rock: pillars of ice side by side, thick at the lip, ending in icicles. */
export function iceFall(group: THREE.Group, materials: Materials, { x, z, nx, nz, top, bottom, width, seed }: Fall): void {
  const shell = new Shell(), pillars = Math.max(5, Math.round(width / 1.9)), drop = top - bottom;
  if (drop < 9) return;
  const at = (side: number, out: number, y: number) => new THREE.Vector3(x + nx * out - nz * side, y, z + nz * out + nx * side);
  // A sheet frozen on the rock behind them, blue where it is thick.
  const columns = 12, rows = 9;
  const sheet = (column: number, row: number) => {
    const u = column / columns - .5, t = row / rows, key = seed + column * 5.3 + row * 9.1;
    return at(u * width * (1.06 - .3 * t * t), (row ? .9 : -5) + 2.1 * (1 - 4 * u * u) + hash(key) * 1.5, top + (row ? 0 : .7) - drop * t * (1 - .16 * hash(seed + column * 3.3) * t));
  };
  const tint = (column: number, row: number) => color.copy(white).lerp(clear, Math.min(1, row / 2.2)).lerp(deep, Math.min(.85, row / rows * .55 + hash(seed + column * 7 + row) * .35)).clone();
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const a = tint(column, row), b = tint(column + 1, row), c = tint(column, row + 1), d = tint(column + 1, row + 1);
    shell.triangle(sheet(column, row), sheet(column, row + 1), sheet(column + 1, row), [a, c, b]);
    shell.triangle(sheet(column + 1, row), sheet(column, row + 1), sheet(column + 1, row + 1), [b, c, d]);
  }
  for (let i = 0; i < pillars; i++) {
    const key = seed * 3.7 + i * 11.3, side = (i + .5) / pillars - .5;
    const long = drop * (.42 + .56 * hash(key)) * (1 - .34 * Math.abs(side)), radius = width / pillars * (.62 + .5 * hash(key + 1));
    const rows = 6, sides = 7;
    const ring = (row: number) => {
      const t = row / rows, r = radius * (1.15 - .62 * t ** 1.8) * (1 + .22 * Math.sin(t * 9 + key)), out = 2.2 + 3.4 * Math.sin(Math.min(1, t * 1.6) * 1.5) + hash(key + 2) * 1.6;
      return Array.from({ length: sides }, (_, k) => {
        const angle = k / (sides - 1) * Math.PI;
        return at(side * width + Math.cos(angle) * r, out + Math.sin(angle) * r, top - long * t);
      });
    };
    let previous = ring(0);
    for (let row = 1; row <= rows; row++) {
      const next = ring(row), t = row / rows;
      const upper = color.copy(white).lerp(clear, Math.min(1, (t - 1 / rows) * 1.5)).lerp(deep, hash(key + row) * .4).clone();
      const lower = color.copy(white).lerp(clear, Math.min(1, t * 1.5)).lerp(deep, hash(key + row + 1) * .4).clone();
      for (let k = 0; k < sides - 1; k++) {
        shell.triangle(previous[k], next[k], previous[k + 1], [upper, lower, upper]);
        shell.triangle(previous[k + 1], next[k], next[k + 1], [upper, lower, lower]);
      }
      previous = next;
    }
    shell.icicle(at(side * width, 5.2 + hash(key + 2) * 1.6, top - long), Math.min(9, long * .2), radius * .52, key + 5);
  }
  const mesh = shell.mesh(materials.iceCore, 'Frozen fall');
  group.add(mesh);
}

/** An arch of ice across the gorge, over the course, with icicles that stay well over the cars. */
export function iceBridge(group: THREE.Group, materials: Materials, distance: number, seed: number): void {
  const sample = getRoadSample(distance), shell = new Shell();
  const half = 58, sections = 22, sides = 9, along = new THREE.Vector3(sample.forward.x, 0, sample.forward.z).normalize();
  // Icicles hang lowest at the sides; the road, which drops away under the arch, keeps 15 m and more.
  const crown = 27;
  const centre = (t: number) => sceneryPoint({ ...sample, bank: 0 }, (t * 2 - 1) * half).setY(sample.position.y + crown - 34 * Math.abs(t * 2 - 1) ** 2.6);
  const ring = (i: number) => {
    const t = i / sections, middle = centre(t), swell = 1 + 1.1 * Math.abs(t * 2 - 1) ** 2;
    return Array.from({ length: sides }, (_, k) => {
      const angle = k / sides * Math.PI * 2, key = seed + i * 3.1 + k * 7.7;
      const wide = (7.6 + hash(key) * 2.2) * swell, tall = (3.4 + hash(key + 1) * 1.3) * swell;
      return middle.clone().addScaledVector(along, Math.cos(angle) * wide).add(new THREE.Vector3(0, Math.sin(angle) * tall, 0));
    });
  };
  let previous = ring(0);
  for (let i = 1; i <= sections; i++) {
    const next = ring(i);
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides, up = Math.sin((k + .5) / sides * Math.PI * 2);
      const tone = color.copy(up > .3 ? white : clear).lerp(up > .3 ? clear : deep, hash(seed + i * 5 + k) * .5 + (up < -.3 ? .25 : 0)).clone();
      shell.triangle(previous[k], next[k], previous[j], [tone, tone, tone]);
      shell.triangle(previous[j], next[k], next[j], [tone, tone, tone]);
    }
    previous = next;
  }
  for (let i = 0; i < 46; i++) {
    const t = .1 + .8 * hash(seed + i * 2.3), root = centre(t).addScaledVector(along, (hash(seed + i * 5.9) - .5) * 11);
    root.y -= 3.4;
    const over = Math.abs(t * 2 - 1) * half < 13;
    const room = root.y - sample.position.y - 15;
    const length = over ? Math.min(6, room) : 4 + hash(seed + i) * 9;
    if (length > 1.2) shell.icicle(root, length, .5 + hash(seed + i * 3) * .6, seed + i);
  }
  group.add(shell.mesh(materials.ice, 'Ice bridge'));
}
