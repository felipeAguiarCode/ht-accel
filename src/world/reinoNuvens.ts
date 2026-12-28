import * as THREE from 'three';
import { createCloudSea } from '../procedural/kingdoms/cloudSea';
import { puffMaterial, puffMesh, setAir, type Puff } from '../procedural/kingdoms/falls';
import { bendCentre, createTrackField } from '../procedural/kingdoms/field';
import { fbm, ridged } from '../procedural/kingdoms/noise';
import { kingdomRock } from '../procedural/kingdoms/rock';
import { createShowTracks, loopFrames, pathFrames, type Frame } from '../procedural/kingdoms/showTracks';
import { addMasts, createSteelwork, mastMaterials, steelMaterials } from '../procedural/kingdoms/steelwork';
import { translucent } from '../render/subsurface';
import { RAIL_OFFSET, TOTAL_LENGTH, getRoadSample, roadPoint, sceneryPoint } from '../track';
import { addInstances, getRoadClearance, hash } from './common';
import { kingdomTheme } from './kingdom';

/** The clouds lie around this height (m), their heads some way over it. */
const CLOUDS = { level: -52, height: 118 };
const BALL = new THREE.SphereGeometry(1, 18, 12);
const point = new THREE.Vector3();

export const REINO_NUVENS_THEME = kingdomTheme(track => {
  let mist: THREE.ShaderMaterial;
  return {
    materials() {
      mist = puffMaterial('#ffffff', .62, 5);
      return {
        ...track.materials(), ...mastMaterials('#8d4f2c', '#1f8f9c'), ...steelMaterials(), mist,
        snowPeak: translucent(kingdomRock(), 'snow'),
        ballPink: new THREE.MeshStandardMaterial({ color: '#f0569a', roughness: .35 }),
        ballWhite: new THREE.MeshStandardMaterial({ color: '#f4f7fb', roughness: .35 }),
      };
    },
    background(root, materials) {
      const field = createTrackField(), show = createShowTracks(), steel = createSteelwork();
      const sea = createCloudSea(root, CLOUDS.level, CLOUDS.height);
      const foot = CLOUDS.level + 6;

      // The tower inside the climbing spiral.
      const spiral = bendCentre(TOTAL_LENGTH * .21, TOTAL_LENGTH * .26);
      steel.tower(spiral.x, spiral.z, 21, foot, 286);
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2 + .4, a = new THREE.Vector3(spiral.x + Math.cos(angle) * 20, 64, spiral.z + Math.sin(angle) * 20);
        const b = new THREE.Vector3(spiral.x + Math.cos(angle) * (spiral.radius - 26), 64, spiral.z + Math.sin(angle) * (spiral.radius - 26));
        steel.truss(a, b, 9);
        steel.truss(b.clone().setY(foot), b.clone().setY(64), 9);
      }
      // White arches over the course, wide enough for the track to pass well inside.
      for (const [share, span, height] of [[.030, 190, 92], [.445, 230, 118], [.585, 210, 104], [.80, 220, 112], [.972, 200, 98]] as const) {
        const sample = getRoadSample(TOTAL_LENGTH * share), half = span / 2;
        const clear = [-1, 1].every(side => { roadPoint(sample, side * half, point); return field.headroom(point.x, point.z, 9) === Infinity; });
        if (clear) steel.arch(sample.position.clone().setY(sample.position.y - 8), sample.right, span, height, foot);
      }
      // Trusses on the level under the course, in a net: the frame of the stadium.
      for (let i = 0; i < 26; i++) {
        const sample = getRoadSample(TOTAL_LENGTH * (.03 + i * .037)), side = i % 2 ? 1 : -1;
        const a = sceneryPoint(sample, side * 46), b = sceneryPoint(sample, side * (190 + hash(i) * 90));
        const y = Math.min(field.headroom(a.x, a.z, 40), field.headroom(b.x, b.z, 40), sample.position.y - 16 - hash(i + 3) * 20) - 9;
        if (y < 52) continue;
        a.setY(y); b.setY(y + (hash(i + 5) - .5) * 6);
        steel.truss(a, b, 8.5);
        for (const p of [a, b]) if (field.headroom(p.x, p.z, 8) > y) steel.truss(p.clone().setY(foot), p, 7, 11);
      }
      steel.finish(root, materials);

      const keep = ({ position }: Frame) => field.clearAt(position.x, position.y, position.z, 11);
      for (const [share, side, offset, radius, turn] of [[.115, 1, 120, 46, .5], [.375, -1, 150, 58, -.35], [.52, 1, 210, 64, 1.1], [.69, -1, 130, 48, .2], [.905, 1, 140, 54, -.6]] as const) {
        const sample = getRoadSample(TOTAL_LENGTH * share), base = sceneryPoint(sample, side * offset).setY(sample.position.y - 4);
        const frames = loopFrames(base, sample.heading + turn, radius, 230, 30);
        show.add(frames, ['orange', 'orange', 'cobalt'], { keep });
        // A teal cradle at the top of each loop, and posts that go down into the clouds.
        const top = frames.reduce((best, frame) => frame.position.y > best.position.y ? frame : best);
        if (keep(top)) for (const x of [-1, 1]) {
          const p = top.position.clone().addScaledVector(top.right, x * (RAIL_OFFSET + 3));
          if (field.headroom(p.x, p.z, 3) === Infinity) steel.truss(p.clone().setY(foot), p.clone().setY(top.position.y + 14), 4.2, 9);
        }
      }
      for (const [share, side, level, colours] of [[.06, -1, 34, ['orange']], [.16, 1, -34, ['orange', 'cobalt']], [.33, 1, -58, ['orange']], [.41, -1, 38, ['aqua']], [.56, -1, -40, ['orange', 'lemon']], [.64, 1, 36, ['orange']], [.76, 1, -32, ['orange', 'cobalt']], [.86, -1, 40, ['aqua']]] as const) {
        const line = Array.from({ length: 9 }, (_, i) => {
          const sample = getRoadSample(TOTAL_LENGTH * share + (i - 4) * 175);
          return sceneryPoint(sample, side * (105 + 60 * Math.sin(i * 1.15 + share * 31))).setY(Math.max(62, sample.position.y + level + 22 * Math.sin(i * .9 + share * 17)));
        });
        show.add(pathFrames(line, { bank: 12 }), colours, { keep });
      }
      show.finish(root);
      addPeaks(root, materials.snowPeak, field.bounds);
      return {
        update(elapsed, distance) {
          const { position } = getRoadSample(distance);
          sea.update(elapsed, position.x, position.z);
          mist.uniforms.uTime.value = elapsed;
        },
        setAtmosphere(air) { sea.setAtmosphere(air); setAir(mist.uniforms, air); track.setAtmosphere(air); show.setGlow(.95); },
        dispose() { track.dispose(); show.dispose(); sea.dispose(); },
      };
    },
    chunk(chunk, materials) {
      track.addDeck(chunk, materials, 2);
      addMasts(chunk, materials, () => CLOUDS.level, { pitch: 82, above: 12, radius: .6 });
      const clearance = getRoadClearance(), puffs: Puff[] = [], balls: THREE.Matrix4[][] = [[], []], stems: THREE.Matrix4[] = [];
      for (let s = Math.ceil(chunk.start / 60) * 60; s < chunk.end; s += 60) {
        const sample = getRoadSample(s), seed = s * .37;
        for (const side of [-1, 1]) {
          // Cumulus heads beside and under the track, never where they would cover the road.
          for (let i = 0; i < 2; i++) {
            const size = 58 + hash(seed + i * 9 + side) * 64, lateral = side * (size * .62 + 34 + hash(seed + i * 3 + side * 5) * 120);
            sceneryPoint(sample, lateral, point);
            const y = Math.min(sample.position.y - size * .55 - 6, 46 + hash(seed + i * 13) * 44);
            if (clearance?.blocksAtHeight(point.x, point.z, size * .45, y - size * .5, y + size * .5, 9)) continue;
            for (let k = 0; k < 4; k++) puffs.push({ x: point.x + (hash(seed + k * 7 + i) - .5) * size, y: y + (hash(seed + k * 3) - .5) * size * .35, z: point.z + (hash(seed + k * 11 + i) - .5) * size, size: size * (.55 + .4 * hash(seed + k)), seed: seed + k * 3.1 + i * 17 + side });
          }
          // Balls on poles, pink and white, along the bends.
          if (hash(seed + side * 71) < .34) {
            sceneryPoint(sample, side * (RAIL_OFFSET + 8 + hash(seed + 2) * 9), point);
            const y = point.y + 9 + hash(seed + 6) * 15, radius = 1.5 + hash(seed + 8) * 1.5;
            if (clearance?.blocksAtHeight(point.x, point.z, radius + 1, CLOUDS.level, y + radius, RAIL_OFFSET + 1)) continue;
            balls[hash(seed + side) < .5 ? 0 : 1].push(new THREE.Matrix4().makeScale(radius, radius, radius).setPosition(point.x, y, point.z));
            stems.push(new THREE.Matrix4().makeScale(.16, y - CLOUDS.level, .16).setPosition(point.x, (y + CLOUDS.level) / 2, point.z));
          }
        }
      }
      if (puffs.length) chunk.group.add(puffMesh(puffs, materials.mist));
      addInstances(chunk.detail, BALL, materials.ballPink, balls[0]);
      addInstances(chunk.detail, BALL, materials.ballWhite, balls[1]);
      addInstances(chunk.detail, STEM, materials.steelBlue, stems);
    },
  };
});
const STEM = new THREE.CylinderGeometry(1, 1, 1, 6);

/** Snowy peaks that stand out of the clouds on the horizon. */
function addPeaks(root: THREE.Group, material: THREE.Material, bounds: THREE.Box2): void {
  const centre = bounds.getCenter(new THREE.Vector2()), reach = bounds.getSize(new THREE.Vector2()).length() / 2;
  const snow = new THREE.Color('#eef5ff'), rock = new THREE.Color('#6d7788'), shade = new THREE.Color('#4b566b'), color = new THREE.Color();
  for (let i = 0; i < 9; i++) {
    const angle = i / 9 * Math.PI * 2 + .3, far = reach + 700 + hash(i * 3) * 900;
    const x0 = centre.x + Math.cos(angle) * far, z0 = centre.y + Math.sin(angle) * far;
    const radius = 420 + hash(i * 7) * 330, height = 330 + hash(i * 11) * 330;
    const cells = 26, positions: number[] = [], colors: number[] = [], indices: number[] = [];
    for (let j = 0; j <= cells; j++) for (let k = 0; k <= cells; k++) {
      const u = k / cells * 2 - 1, v = j / cells * 2 - 1, d = Math.hypot(u, v);
      const x = x0 + u * radius, z = z0 + v * radius;
      const cone = Math.max(0, 1 - d) ** 1.25;
      const y = CLOUDS.level - 30 + height * cone * (.72 + .5 * ridged(x / 210, z / 210, i)) + fbm(x / 80, z / 80, 3, i) * 34 * cone;
      positions.push(x, y, z);
      const cold = Math.min(1, Math.max(0, (y - 90) / 120 + ridged(x / 60, z / 60, i + 40) * .7 - .3));
      color.copy(rock).lerp(shade, ridged(x / 90, z / 90, i + 9) * .7).lerp(snow, cold);
      colors.push(color.r, color.g, color.b);
      if (j < cells && k < cells) { const a = j * (cells + 1) + k, b = a + cells + 1; indices.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.name = 'Snowy peak';
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('heat', new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3), 1));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'Snowy peak';
    root.add(mesh);
  }
}
