import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CIRCUITS, selectCircuit } from '../src/circuits';
import { fallGeometry } from '../src/procedural/kingdoms/falls';
import { bendCentre, createTrackField } from '../src/procedural/kingdoms/field';
import { iceBridge, iceFall, iceMaterials } from '../src/procedural/kingdoms/ice';
import { rockWall, towerPoints } from '../src/procedural/kingdoms/rock';
import { loopFrames, pathFrames } from '../src/procedural/kingdoms/showTracks';
import { buildTerrain } from '../src/procedural/kingdoms/terrain';
import { RAIL_OFFSET, ROSSO_TRACK, TOTAL_LENGTH, getRoadSample, onTrack, roadPoint } from '../src/track';

const KINGDOMS = ['reino-selva', 'reino-nuvens', 'reino-gelo'] as const;
const circuitOf = (id: string) => CIRCUITS.find(circuit => circuit.id === id)!;
const finite = (geometry: THREE.BufferGeometry) => Object.values(geometry.attributes).every(attribute => (attribute.array as Float32Array).every(Number.isFinite));

test('R403: three courses of four long stretches, each with a relief of its own', () => {
  const relief: Record<string, number[]> = {};
  for (const id of KINGDOMS) {
    const circuit = circuitOf(id), track = circuit.track(), { length } = circuit.profile;
    selectCircuit(id);
    assert.equal(circuit.stages.length, 4);
    for (const stage of circuit.stages) assert.ok(stage.end - stage.start > 2600 && stage.name && stage.jp, `${id}: ${stage.name}`);
    assert.equal(circuit.stages.at(-1)!.end, length);
    const heights: number[] = [];
    let left = 0, right = 0, lean = 0, steep = 0;
    for (let s = 0; s <= length; s += 8) {
      heights.push(track.elevation(s));
      const bend = track.curvature(s);
      if (bend > .002) right++; if (bend < -.002) left++;
      lean = Math.max(lean, Math.abs(getRoadSample(s).bank ?? 0));
      steep = Math.max(steep, Math.abs(track.grade(s)));
    }
    assert.ok(left > 150 && right > 150 && lean > .3 && steep < .38, `${id}: bends both ways, banked (${left}, ${right}, ${lean.toFixed(2)}, ${steep.toFixed(2)})`);
    relief[id] = [Math.min(...heights), Math.max(...heights), heights[0] - heights.at(-1)!];
  }
  assert.ok(relief['reino-gelo'][2] > 1000, 'the ice falls from the glacier to the lava');
  assert.ok(relief['reino-nuvens'][0] > 90, 'the stadium stays over the clouds');
  assert.ok(relief['reino-selva'][0] > 20 && relief['reino-selva'][1] > 110, 'the jungle climbs around the great falls');
  selectCircuit('forja-solar');
});

test('R403: the levels of a course that crosses itself leave room for the cars of the lower one', () => {
  for (const id of ['reino-selva', 'reino-nuvens'] as const) {
    selectCircuit(id);
    const step = 6, points = Array.from({ length: Math.floor(TOTAL_LENGTH / step) }, (_, i) => getRoadSample(i * step).position.clone());
    let crossings = 0;
    for (let i = 0; i < points.length; i++) for (let j = i + 60; j < points.length; j++) {
      const a = points[i], b = points[j];
      if (Math.abs(a.x - b.x) > 24 || Math.abs(a.z - b.z) > 24 || Math.hypot(a.x - b.x, a.z - b.z) > RAIL_OFFSET * 2) continue;
      crossings++;
      assert.ok(Math.abs(a.y - b.y) > 14, `${id}: ${i * step} m and ${j * step} m are ${Math.abs(a.y - b.y).toFixed(1)} m apart`);
    }
    assert.ok(crossings > 0, `${id} crosses itself`);
  }
  selectCircuit('forja-solar');
});

test('R403: the scenery is built around the track: ground, walls and show tracks keep off every level', () => {
  for (const id of KINGDOMS) {
    selectCircuit(id);
    // R427: the land follows the ground under a loop, as in the world it is built for.
    const field = onTrack(ROSSO_TRACK.ground, () => createTrackField()), root = new THREE.Group();
    // A land that wants to be higher than the road everywhere: the field is what holds it down.
    const terrain = buildTerrain(root, new THREE.MeshBasicMaterial(), field, { name: 'Test land', shape: (_x, _z, road) => road.y + 60, paint: (_x, _y, _z, _slope, _road, out) => { out.set('#888888'); } });
    const at = new THREE.Vector3();
    for (let s = 30; s < TOTAL_LENGTH - 30; s += 41) {
      const sample = getRoadSample(s);
      if (sample.up) continue;
      for (const lateral of [-RAIL_OFFSET, -5, 0, 5, RAIL_OFFSET]) {
        roadPoint(sample, lateral, at);
        const ground = terrain.height(at.x, at.z);
        assert.ok(Number.isNaN(ground) || ground < at.y - 1.5, `${id}: ground ${ground.toFixed(1)} under ${at.y.toFixed(1)} at ${s} m, ${lateral}`);
      }
      assert.equal(field.clearAt(sample.position.x, sample.position.y + 8, sample.position.z, 11), false, 'nothing may pass low over the road');
      assert.ok(field.headroom(sample.position.x, sample.position.z, 2) < sample.position.y - 4);
      const near = field.near(sample.position.x, sample.position.z);
      // The search goes by steps of 32 m first: at a crossing it may answer with the other deck.
      assert.ok(near.distance < 12);
    }
    // A wall drawn across the road is cut under it.
    const middle = getRoadSample(TOTAL_LENGTH * .4), wall = Array.from({ length: 21 }, (_, i) => {
      const p = middle.position.clone().addScaledVector(middle.right, (i - 10) * 7);
      return { x: p.x, z: p.z, nx: middle.forward.x, nz: middle.forward.z, base: p.y - 60, top: p.y + 80 };
    });
    const palette = { dark: new THREE.Color('#222222'), light: new THREE.Color('#555555'), ledge: new THREE.Color('#ffffff'), cap: new THREE.Color('#ffffff') };
    const geometry = rockWall(wall, palette, field, { seed: 3 }), position = geometry.getAttribute('position');
    assert.ok(finite(geometry));
    let tall = 0;
    for (let i = 0; i < position.count; i++) {
      at.fromBufferAttribute(position, i);
      const { distance, y } = field.near(at.x, at.z);
      if (at.y > y + 20) tall++;
      if (distance < RAIL_OFFSET) assert.ok(at.y < y - 2, `${id}: rock ${at.y.toFixed(1)} on the road at ${y.toFixed(1)}`);
    }
    assert.ok(tall > 100, 'beside the road the wall is as tall as asked');
  }
  selectCircuit('forja-solar');
});

test('R403: the tower of the great falls stands inside the bend that goes around it', () => {
  selectCircuit('reino-selva');
  const { x, z, radius } = bendCentre(TOTAL_LENGTH * .548, TOTAL_LENGTH * .598);
  assert.ok(Math.abs(radius - 178) < 2, `radius ${radius}`);
  for (const p of towerPoints(x, z, radius - 74, 0, 172, 4.7)) assert.ok(createTrackField().near(p.x, p.z).distance > 24);
  selectCircuit('forja-solar');
});

test('R403: water, ice and show tracks are whole: no broken vertex, the loop closes and turns over', () => {
  const falls = [{ x: 0, z: 0, nx: 1, nz: 0, top: 90, bottom: 0, width: 24, seed: 5 }, { x: 60, z: 9, nx: 0, nz: 1, top: 40, bottom: 38, width: 12, seed: 8 }];
  const water = fallGeometry(falls);
  assert.ok(finite(water));
  water.computeBoundingBox();
  assert.ok(water.boundingBox!.min.y > -.01 && water.boundingBox!.max.y < 91);
  const frames = loopFrames(new THREE.Vector3(0, 100, 0), .4, 40, 180);
  const top = frames.reduce((best, frame) => frame.position.y > best.position.y ? frame : best);
  assert.ok(top.position.y > 170 && top.up.y < -.95, 'upside down at the top');
  assert.ok(Math.abs(frames[0].position.y - frames.at(-1)!.position.y) < 1e-6);
  for (let i = 1; i < frames.length; i++) assert.ok(frames[i].position.distanceTo(frames[i - 1].position) < 26);
  for (const { right, up } of pathFrames([new THREE.Vector3(0, 0, 0), new THREE.Vector3(120, 10, 60), new THREE.Vector3(200, 0, 220), new THREE.Vector3(90, 14, 330)]))
    assert.ok(Math.abs(right.dot(up)) < 1e-6 && Math.abs(up.length() - 1) < 1e-6 && up.y > .7);
  selectCircuit('reino-gelo');
  const group = new THREE.Group(), materials = iceMaterials();
  iceFall(group, materials, falls[0]);
  iceBridge(group, materials, TOTAL_LENGTH * .292, 9);
  for (const child of group.children) assert.ok(finite((child as THREE.Mesh).geometry), child.name);
  // The bridge and its icicles leave the cars and the camera all the room they need.
  const bridge = group.children[1] as THREE.Mesh, position = bridge.geometry.getAttribute('position'), at = new THREE.Vector3();
  const field = createTrackField();
  let lowest = Infinity;
  for (let i = 0; i < position.count; i++) { at.fromBufferAttribute(position, i); const { distance, y } = field.near(at.x, at.z); if (distance < RAIL_OFFSET + 1) lowest = Math.min(lowest, at.y - y); }
  assert.ok(lowest > 9, `icicles ${lowest.toFixed(1)} m over the road`);
  selectCircuit('forja-solar');
});
