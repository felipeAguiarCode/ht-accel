// R422: the parts of a car drawn together: what goes into a batch, what stays live and when it is poured again.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { batchCar, foldable, isCarBatch, isFolded } from '../src/render/carBatch.ts';
import { applyClearCoat, CLEAR_COAT, isPaint } from '../src/render/clearCoat.ts';
import { collectResources, emptyResources } from '../src/render/dispose.ts';

const box = () => new THREE.BoxGeometry(1, 1, 1);
const standard = (color: number, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, ...more });

function car() {
  const model = new THREE.Group(), body = new THREE.Group(), hub = new THREE.Group();
  model.name = 'Test car';
  model.position.set(12000, 8, -9000);
  model.rotation.y = .7;
  hub.position.set(1, .3, 1.4);
  body.add(hub);
  model.add(body);
  const add = <M extends THREE.Material>(parent: THREE.Object3D, material: M, at: [number, number, number] = [0, 0, 0]) => { const mesh = new THREE.Mesh(box(), material); mesh.position.set(...at); mesh.castShadow = true; parent.add(mesh); return mesh; };
  const picture = new THREE.Texture();
  const parts = {
    red: add(body, standard(0xff0000), [0, .5, 0]), blue: add(body, standard(0x0000ff, { metalness: .8, roughness: .3 }), [0, 1, 0]), wheel: add(hub, standard(0x111111)),
    decal: add(body, standard(0xffffff, { map: picture })), front: add(body, standard(0x00ff00, { side: THREE.DoubleSide })),
    glass: add(body, new THREE.MeshPhysicalMaterial({ transparent: true, opacity: .3, clearcoat: 1 })), hidden: add(body, standard(0xabcdef)),
    grille: add(body, standard(0x222222, { alphaTest: .5, map: picture })),
  };
  parts.hidden.visible = false;
  const resources = emptyResources(), batch = batchCar(model, resources);
  model.updateMatrixWorld(true);
  return { model, body, hub, parts, picture, batch, resources };
}
const rowsOf = (mesh: THREE.Mesh) => ((mesh.material as unknown as { partTable: THREE.DataTexture }).partTable.image.data as unknown as Float32Array);
const drawn = (model: THREE.Object3D) => { const list: THREE.Mesh[] = []; model.traverseVisible(node => { if (node instanceof THREE.Mesh && !isFolded(node)) list.push(node); }); return list; };
/** Where the batch puts a corner of the part: the row of its first vertex, applied to it. */
function corner(batch: THREE.Mesh, row: number, point: THREE.Vector3) {
  const d = rowsOf(batch), at = row * 24, m = new THREE.Matrix4().set(d[at], d[at + 1], d[at + 2], d[at + 3], d[at + 4], d[at + 5], d[at + 6], d[at + 7], d[at + 8], d[at + 9], d[at + 10], d[at + 11], 0, 0, 0, 1);
  return point.applyMatrix4(m).applyMatrix4(batch.matrixWorld);
}

test('R422: opaque parts that differ in colour and finish become one draw; pictures, sides and cut-outs have their own', () => {
  const { model, parts, batch } = car();
  assert.equal(batch.parts, 6);
  // Red, blue and the wheel together; the decal, the double-sided part and the grille by themselves.
  assert.equal(batch.meshes.length, 4);
  assert.deepEqual(drawn(model).filter(mesh => !isCarBatch(mesh)), [parts.glass]);
  assert.ok(!foldable(parts.glass) && !isFolded(parts.hidden));
  assert.equal(batch.meshes.reduce((sum, mesh) => sum + mesh.geometry.drawRange.count, 0), 6 * 36, 'every triangle once');
});

test('R422: the vertices are copied when the graphics card asks, into one memory for all the cars, and not kept', () => {
  const one = car().batch.meshes[0].geometry.attributes, two = car().batch.meshes[0].geometry.attributes;
  assert.equal(one.position.count, 6 * 24);
  const first = one.position.array;
  assert.equal(first.length, 6 * 24 * 3);
  assert.deepEqual([...first.slice(0, 72)], [...box().attributes.position.array], 'the part as it is, in its own space');
  const uv = [...one.uv.array];
  assert.deepEqual(uv.slice(0, 48), [...box().attributes.uv.array]);
  assert.ok([...one.color.array].every(value => value === 255), 'no colours of its own: white, whatever was in that memory');
  assert.equal(two.position.array.buffer, one.part.array.buffer, 'the same memory');
  assert.deepEqual([...one.uv.array], uv, 'the same again');
});

test('R422: the shadow takes one draw per side and one per cut-out, with every opaque triangle in it', () => {
  const { batch } = car(), casters = batch.meshes.filter(mesh => mesh.castShadow);
  assert.equal(casters.length, 3);
  let triangles = 0;
  for (const mesh of casters) {
    const shadow = mesh.onBeforeShadow as unknown as () => void, picture = mesh.onBeforeRender as unknown as () => void, own = mesh.geometry.drawRange.count;
    shadow(); triangles += mesh.geometry.drawRange.count;
    picture(); assert.equal(mesh.geometry.drawRange.count, own);
    assert.ok(mesh.customDepthMaterial);
  }
  assert.equal(triangles, 6 * 36);
});

test('R422: a part keeps its place to the millimetre far from the origin, and turns, hides and changes colour as before', () => {
  const { model, hub, parts, batch } = car(), wheelRow = 0, mesh = batch.meshes[0];
  const placed = (part: THREE.Mesh) => new THREE.Vector3(.5, .5, .5).applyMatrix4(part.matrixWorld);
  assert.ok(corner(mesh, wheelRow, new THREE.Vector3(.5, .5, .5)).distanceTo(placed(parts.wheel)) < 1e-3);
  hub.rotation.set(0, .4, 1.1);
  parts.red.material.color.set(0x00ffff);
  parts.blue.material.emissive.set(0xffffff); parts.blue.material.emissiveIntensity = 3;
  const before = (mesh.material as unknown as { partTable: THREE.DataTexture }).partTable.version;
  model.updateMatrixWorld(true);
  assert.ok(corner(mesh, wheelRow, new THREE.Vector3(.5, .5, .5)).distanceTo(placed(parts.wheel)) < 1e-3, 'the wheel turned');
  const data = rowsOf(mesh);
  assert.deepEqual([...data.slice(24 + 12, 24 + 15)], [0, 1, 1]);
  assert.deepEqual([...data.slice(48 + 16, 48 + 19)], [3, 3, 3]);
  assert.ok((mesh.material as unknown as { partTable: THREE.DataTexture }).partTable.version > before);
  parts.red.visible = false;
  model.updateMatrixWorld(true);
  assert.ok([...data.slice(24, 36)].every(value => value === 0), 'a hidden part has no size');
  parts.red.visible = true;
  model.updateMatrixWorld(true);
  assert.ok(data[24] !== 0);
  assert.equal(batch.builds, 1, 'nothing of this pours the buffers again');
  const still = (mesh.material as unknown as { partTable: THREE.DataTexture }).partTable.version;
  model.updateMatrixWorld(true);
  assert.equal((mesh.material as unknown as { partTable: THREE.DataTexture }).partTable.version, still, 'a car that stands still sends nothing');
});

test('R422: a mirrored part keeps facing outwards', () => {
  const model = new THREE.Group(), left = new THREE.Mesh(box(), standard(1)), right = new THREE.Mesh(box(), standard(2));
  right.scale.x = -1;
  model.add(left, right);
  const batch = batchCar(model, emptyResources());
  model.updateMatrixWorld(true);
  const index = batch.meshes[0].geometry.index!.array, own = box().index!.array;
  assert.deepEqual([...index.slice(0, 3)], [...own.slice(0, 3)]);
  assert.deepEqual([...index.slice(36, 39)].map(value => value - 24), [own[0], own[2], own[1]]);
});

test('R422: another picture, shape or material pours it again; put to sleep it wakes; without it the parts draw themselves', () => {
  const { model, parts, batch, resources } = car();
  parts.decal.material.map = new THREE.Texture();
  model.updateMatrixWorld(true);
  assert.equal(batch.builds, 2);
  parts.red.geometry = box();
  model.updateMatrixWorld(true);
  assert.equal(batch.builds, 3);
  assert.equal(batch.meshes.length, 4);
  // As the garage does with a car nobody sees.
  for (const geometry of collectResources(model, emptyResources()).geometries) geometry.dispose();
  model.updateMatrixWorld(true);
  assert.equal(batch.builds, 4);
  for (const mesh of batch.meshes) assert.ok(resources.geometries.has(mesh.geometry) && resources.materials.has(mesh.material as THREE.Material));
  batch.enable(false);
  model.updateMatrixWorld(true);
  assert.equal(batch.meshes.length, 0);
  assert.equal(resources.geometries.size, 0);
  assert.equal(drawn(model).length, 7);
  batch.enable(true);
  model.updateMatrixWorld(true);
  assert.equal(drawn(model).length, 5);
});

test('R420: paint gets a full, polished layer of varnish; glass, plates and trim stay as they are', () => {
  const layer = (clearcoat: number, more: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ clearcoat, clearcoatRoughness: .16, ...more });
  const paint = layer(.19), livery = layer(.52), plate = layer(.22), glass = layer(.9, { transparent: true }), rubber = standard(0x111111), model = new THREE.Group();
  for (const material of [paint, livery, plate, glass, rubber]) model.add(new THREE.Mesh(box(), material));
  applyClearCoat(model, paint);
  for (const material of [paint, livery]) assert.deepEqual([material.clearcoat, material.clearcoatRoughness], [CLEAR_COAT.layer, CLEAR_COAT.roughness]);
  assert.deepEqual([plate.clearcoat, glass.clearcoat, isPaint(rubber)], [.22, .9, false]);
  // A skin sets its own layer again: the varnish comes back, once.
  const step = paint.onBeforeCompile;
  paint.clearcoat = .4;
  applyClearCoat(model, paint);
  assert.equal(paint.clearcoat, CLEAR_COAT.layer);
  assert.equal(paint.onBeforeCompile, step);
});
