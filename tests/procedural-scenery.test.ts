import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import * as THREE from 'three';
import { defaults } from '../development/studio/defaults';
// @ts-expect-error The Studio validation module is JavaScript.
import { validate } from '../development/studio/validation.mjs';
import { content, emptyCatalog } from '../src/content/catalog';
import { createProceduralScenery, usesProceduralScenery } from '../src/procedural/proceduralScenery';
import { proceduralSceneryIds, sceneryGeometry, SURFACE } from '../src/procedural/sceneryRecipes';
import { CIRCUITS, selectCircuit } from '../src/circuits';
import { setClearZones, type Chunk } from '../src/world/common';
import { getRoadSample } from '../src/track';

test('procedural models fit their placement envelope and share stable attributes across both detail levels', () => {
  for (const id of proceduralSceneryIds) {
    const full = sceneryGeometry(id, 2)!;
    const simplified = sceneryGeometry(id, 2, false)!;
    const again = sceneryGeometry(id, 2)!;
    assert.deepEqual(full.getAttribute('position').array, again.getAttribute('position').array, id);
    assert.ok(simplified.index!.count <= full.index!.count, id);
    assert.ok(full.boundingBox!.min.y >= 0 && full.boundingBox!.max.y <= 1.02, id);
    assert.ok(full.boundingBox!.max.y > .88, id);
    for (const geometry of [full, simplified, again]) {
      for (const name of ['position', 'normal', 'uv', 'color', 'scenerySurface']) {
        assert.equal(geometry.getAttribute(name).count, geometry.getAttribute('position').count, id);
        assert.ok(geometry.getAttribute(name).array.every(value => Number.isFinite(value)), id);
      }
      geometry.dispose();
    }
  }
  const positionOfRock = (variant: number) => {
    const geometry = sceneryGeometry('rock_large', variant)!;
    const result = geometry.getAttribute('position').array.slice();
    geometry.dispose();
    return result;
  };
  assert.notDeepEqual(positionOfRock(1), positionOfRock(2));
  const station = sceneryGeometry('touge_station')!;
  assert.ok(station.getAttribute('scenerySurface').array.includes(SURFACE.sign));
  station.dispose();
});

test('the Studio validates old prop IDs and advertises their generator without a distributed GLB', async () => {
  const catalog = emptyCatalog();
  catalog.tracks['forja-solar'] = {
    base: 'forja-solar',
    props: [{ id: 'old-rock', model: 'rock_small', distance: 120, lateral: 19, height: 0, scale: 2, angle: .2 }],
  };
  const base = await defaults();
  validate(catalog, base);
  for (const id of proceduralSceneryIds) {
    const object = base.objects.find(entry => entry.id === id);
    assert.ok(object && 'procedural' in object && object.procedural, id);
    assert.ok(!existsSync(`dist/assets/environment/${id}.glb`), id);
  }
});

test('scenery keeps a custom GLB override and batches an authored rock at the original height', () => {
  const model = 'rock_small';
  const root = new THREE.Group();
  const group = new THREE.Group(), detail = new THREE.Group();
  group.add(detail);
  root.add(group);
  const prop = { id: 'edited-rock', distance: 120, lateral: 50, height: 3.5, angle: .4, scale: 2 };
  const chunk: Chunk = { group, detail, start: 0, end: 300, placements: { [model]: [prop] } };
  const saved = content.assets[model];
  try {
    assert.ok(usesProceduralScenery(model));
    content.assets[model] = { name: 'rock', file: 'custom.glb', author: 'artist', license: 'CC0', source: 'studio' };
    assert.equal(usesProceduralScenery(model), false);
    delete content.assets[model];
    selectCircuit('forja-solar');
    const circuit = CIRCUITS.find(c => c.id === 'forja-solar')!;
    const scenery = createProceduralScenery(root, circuit, [chunk], null, {
      base: 'forja-solar', props: [{ model, ...prop }],
    }, true);
    const road = getRoadSample(prop.distance);
    scenery.update(road.position, 500, 250, true);
    const mesh = group.children.find(node => node.userData.sceneryCount) as THREE.Mesh;
    assert.ok(mesh);
    assert.equal(mesh.userData.mdkPlacements[0].id, prop.id);
    mesh.geometry.computeBoundingBox();
    assert.ok(Math.abs(mesh.geometry.boundingBox!.min.y - (road.position.y + prop.height)) < .15);
    let disposed = false;
    mesh.geometry.addEventListener('dispose', () => { disposed = true; });
    scenery.update(road.position.clone().addScalar(4000), 500, 250, true);
    assert.ok(disposed);
    assert.equal(scenery.stats().cells, 0);
    scenery.dispose();
  } finally {
    if (saved) content.assets[model] = saved;
    else delete content.assets[model];
    setClearZones([]);
    selectCircuit('forja-solar');
  }
});
