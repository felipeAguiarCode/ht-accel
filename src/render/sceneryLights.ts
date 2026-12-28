import * as THREE from 'three';
import type { Materials } from '../world/common';

interface Fixture {
  position: THREE.Vector3;
  color: THREE.Color;
  owner: THREE.Object3D;
  power: number;
  radius: number;
  day: number;
  flicker?: THREE.MeshBasicMaterial;
}

const CELL = 40;
type Grid = Map<string, Fixture[]>;
export interface FixtureIndex { cells: Grid; count: number }

export function indexSceneryLights(root: THREE.Group, materials: Materials, mountainLamps = false): FixtureIndex {
  const cells: Grid = new Map();
  const settings = new Map<THREE.Material, { power: number; radius: number; day: number; color?: string; flickers: boolean }>();
  for (const [name, mat] of Object.entries(materials)) {
    const tube = /^(tunnelLight|tubeLight\d+|flicker\d+|canopyLight)$/.test(name);
    const lamp = name === 'lampHead' || name === 'lamp';
    const neon = /^(neon|neonCyan|underGlow|casinoPink|casinoCyan|landmarkLight|uplight)$/.test(name);
    if (tube || lamp || neon) settings.set(mat, {
      // The continuous bridge LEDs sit almost against the reflective guardrail.
      power: lamp ? (mountainLamps ? 137 : 154) : tube ? (name === 'canopyLight' ? 60 : 36) : name === 'neonCyan' ? 9 : name === 'uplight' ? 12 : 62,
      radius: lamp ? 38 : tube ? 25 : 20,
      day: tube ? 0.85 : 0, color: name === 'lampHead' ? (mountainLamps ? '#ffc992' : '#ffd7a1') : undefined, flickers: name.startsWith('flicker'),
    });
  }
  let count = 0;
  function insert(fixture: Fixture) {
    const p = fixture.position;
    const key = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL);
    const bucket = cells.get(key) ?? [];
    // Continuous LED strips can be made of several coincident trim pieces.
    if (bucket.some(other => other.owner === fixture.owner && other.position.distanceToSquared(p) < 16)) return;
    bucket.push(fixture);
    cells.set(key, bucket);
    count++;
  }
  const local = new THREE.Matrix4(), instanceColor = new THREE.Color();
  root.updateWorldMatrix(true, true);
  root.traverse(owner => {
    const gate = owner.userData.gantryLight;
    if (gate) {
      insert({ owner, position: owner.localToWorld(new THREE.Vector3(0, gate.height, 0)),
        color: new THREE.Color(gate.color), power: 62, radius: 26, day: 0.07 });
    }
    if (!(owner instanceof THREE.Mesh)) return;
    const setup = settings.get(owner.material);
    if (!setup) return;
    const instanced = owner instanceof THREE.InstancedMesh;
    for (let i = 0; i < (instanced ? owner.count : 1); i++) {
      if (instanced) owner.getMatrixAt(i, local); else local.identity();
      const position = new THREE.Vector3().setFromMatrixPosition(local).applyMatrix4(owner.matrixWorld);
      const color = setup.color ? new THREE.Color(setup.color) : owner.material.color.clone();
      if (instanced && owner.instanceColor) { owner.getColorAt(i, instanceColor); color.multiply(instanceColor); }
      color.multiplyScalar(1 / Math.max(0.001, color.r, color.g, color.b));
      insert({ position, color, owner, power: setup.power, radius: setup.radius, day: setup.day,
        flicker: setup.flickers ? owner.material : undefined });
    }
  });
  return { cells, count };
}

// Only the fixtures illuminating the nearby vehicles occupy GPU light slots. Slots remain stable across
// frames and tracks so passing a mast never changes the scene's shader program.
export function createSceneryLighting(scene: THREE.Scene) {
  const lamps = Array.from({ length: 6 }, () => {
    const light = new THREE.PointLight(0xffffff, 0, 30, 2);
    light.visible = false;
    scene.add(light);
    return light;
  });
  const selected: Fixture[] = [], candidates: Fixture[] = [], scores: number[] = [];
  function pick(index: FixtureIndex, target: THREE.Vector3, limit: number, night: number) {
    candidates.length = scores.length = 0;
    const x = Math.floor(target.x / CELL), z = Math.floor(target.z / CELL);
    for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) {
      const bucket = index.cells.get(i + ',' + j);
      if (!bucket) continue;
      for (const f of bucket) {
        const strength = f.day + (1 - f.day) * night;
        const d2 = target.distanceToSquared(f.position);
        if (strength < 0.015 || d2 >= f.radius * f.radius || selected.includes(f)) continue;
        let node: THREE.Object3D | null = f.owner;
        while (node?.visible) node = node.parent;
        if (node) continue;
        const score = f.power * strength * (1 - d2 / (f.radius * f.radius)) ** 2 / (3 + d2);
        let k = candidates.length;
        while (k > 0 && score > scores[k - 1]) k--;
        if (k >= limit) continue;
        candidates.splice(k, 0, f); scores.splice(k, 0, score);
        if (candidates.length > limit) { candidates.pop(); scores.pop(); }
      }
    }
    selected.push(...candidates);
  }
  return {
    update(index: FixtureIndex, player: THREE.Vector3, rival: THREE.Vector3 | null, traffic: THREE.Vector3 | null, night: number, enabled: boolean) {
      selected.length = 0;
      if (enabled) {
        pick(index, player, 3, night);
        if (rival) pick(index, rival, 2, night);
        if (traffic) pick(index, traffic, lamps.length - selected.length, night);
        if (selected.length < lamps.length) pick(index, player, lamps.length - selected.length, night);
      }
      lamps.forEach((light, i) => {
        const f = selected[i];
        // Keep one shader variant for lit stretches and one for daylight away from any fixture.
        light.visible = enabled && (night > 0.02 || selected.length > 0);
        light.intensity = f ? f.power * (f.day + (1 - f.day) * night) : 0;
        if (!f) return;
        if (f.flicker) light.intensity *= THREE.MathUtils.clamp(f.flicker.color.g, 0, 1);
        light.position.copy(f.position); light.distance = f.radius; light.color.copy(f.color);
      });
    },
    warmVariants<T>(prepare: () => T) {
      const saved = lamps[0].visible;
      try {
        for (const lamp of lamps) lamp.visible = false;
        const daylight = prepare();
        for (const lamp of lamps) lamp.visible = true;
        return Promise.all([daylight, prepare()]);
      } finally {
        for (const lamp of lamps) lamp.visible = saved;
      }
    },
    stats() { return lamps.filter(l => l.intensity > 0).map(l => ({ position: l.position.toArray(), color: l.color.getHexString(), intensity: l.intensity })); },
  };
}
