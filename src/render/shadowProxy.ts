/**
 * R293: a car's shadow in one or two draw calls instead of one per part.
 *
 * The realistic car models are made of dozens of meshes (body panels, glass, lamps, badges, wheels, brake discs…)
 * and every one of them cast its own shadow: about 50 draw calls in the shadow pass for the player's car alone, as
 * many again for the rival. Draw calls are what this game is short of (the GPU process translating WebGL commands
 * is the bottleneck, not the pixels), so the parts' geometry is merged once, in the car's own space, into a
 * stand-in that only the shadow pass draws, grouped by the side the shadow pass would have drawn anyway (opaque
 * parts their back faces, glass both). The parts stop casting; the shadow on the road and on the car is the same
 * outline, only the wheels stay at rest in it (a spinning wheel throws the same shadow).
 *
 * Parts the shadow pass cuts with a texture (alpha-tested grilles, mesh) keep casting their own shadow.
 */
import * as THREE from 'three';

/** The side the shadow pass draws for a material (three's WebGLShadowMap: opaque front faces → back faces). */
export function shadowSideOf(material: THREE.Material): THREE.Side {
  if (material.shadowSide !== null && material.shadowSide !== undefined) return material.shadowSide;
  return material.side === THREE.FrontSide ? THREE.BackSide : material.side === THREE.BackSide ? THREE.FrontSide : THREE.DoubleSide;
}

/** Whether the shadow pass cuts this material with a texture (then the part keeps its own shadow). */
export function cutByTexture(material: THREE.Material): boolean {
  const textured = material as THREE.Material & { map?: THREE.Texture | null; alphaMap?: THREE.Texture | null; displacementMap?: THREE.Texture | null; displacementScale?: number };
  return (material.alphaTest > 0 && (!!textured.map || !!textured.alphaMap)) || material.alphaToCoverage
    || (!!textured.displacementMap && (textured.displacementScale ?? 0) !== 0);
}

interface Bucket { positions: number[]; indices: number[]; vertices: number }

/** Models that have their stand-ins (kept out of userData: three copies userData as JSON when cloning). */
const attached = new WeakMap<THREE.Object3D, THREE.Mesh[]>();

/**
 * Merge the shadow of every casting mesh under `model` into stand-ins (children of `model`) and stop those meshes
 * casting. Returns the stand-ins. Calling it again on the same model does nothing.
 */
export function attachShadowProxy(model: THREE.Object3D): THREE.Mesh[] {
  const done = attached.get(model);
  if (done) return done;
  model.updateMatrixWorld(true);
  const toModel = model.matrixWorld.clone().invert();
  const relative = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const buckets = new Map<THREE.Side, Bucket>();
  const merged: THREE.Mesh[] = [];

  model.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || !mesh.castShadow || (mesh as unknown as THREE.InstancedMesh).isInstancedMesh || (mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (mesh.morphTargetInfluences?.length) return;
    const geometry = mesh.geometry;
    const position = geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!position || position.itemSize !== 3) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    // Ranges (in index units, or vertices when not indexed) and their material.
    const index = geometry.index;
    const total = index ? index.count : position.count;
    const ranges = Array.isArray(mesh.material) && geometry.groups.length
      ? geometry.groups.map(group => ({ start: group.start, count: group.count, material: materials[group.materialIndex ?? 0] }))
      : [{ start: 0, count: total, material: materials[0] }];
    const drawStart = geometry.drawRange.start;
    const drawEnd = Math.min(total, geometry.drawRange.start + geometry.drawRange.count);
    // A part that cannot join (cut by a texture) keeps casting on its own.
    if (ranges.some(range => range.material && range.material.visible && cutByTexture(range.material))) return;

    relative.multiplyMatrices(toModel, mesh.matrixWorld);
    const mirrored = relative.determinant() < 0;
    const used = new Map<Bucket, number>();
    for (const range of ranges) {
      if (!range.material || !range.material.visible) continue;
      const start = Math.max(range.start, drawStart);
      const end = Math.min(range.start + range.count, drawEnd);
      if (end <= start) continue;
      const side = shadowSideOf(range.material);
      let bucket = buckets.get(side);
      if (!bucket) { bucket = { positions: [], indices: [], vertices: 0 }; buckets.set(side, bucket); }
      // The part's vertices go into the bucket once, in the model's space.
      let base = used.get(bucket);
      if (base === undefined) {
        base = bucket.vertices;
        used.set(bucket, base);
        for (let i = 0; i < position.count; i++) {
          point.fromBufferAttribute(position, i).applyMatrix4(relative);
          bucket.positions.push(point.x, point.y, point.z);
        }
        bucket.vertices += position.count;
      }
      // Triangles of the range; a mirrored part has its winding flipped back (the shadow pass culls by it).
      for (let i = start; i + 2 < end; i += 3) {
        const a = index ? index.getX(i) : i;
        const b = index ? index.getX(i + 1) : i + 1;
        const c = index ? index.getX(i + 2) : i + 2;
        if (mirrored) bucket.indices.push(base + a, base + c, base + b);
        else bucket.indices.push(base + a, base + b, base + c);
      }
    }
    if (used.size) merged.push(mesh);
  });

  const proxies: THREE.Mesh[] = [];
  for (const [side, bucket] of buckets) {
    if (!bucket.indices.length) continue;
    const geometry = new THREE.BufferGeometry();
    // Named after its model, so the leak census of R294 (`__rossoDebug.leaks()`) can tell whose it is.
    geometry.name = `shadow-proxy ${model.name || model.type}`;
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(bucket.positions, 3));
    geometry.setIndex(bucket.vertices > 65535 ? new THREE.Uint32BufferAttribute(bucket.indices, 1) : new THREE.Uint16BufferAttribute(bucket.indices, 1));
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    // Seen by the shadow pass only: the main pass draws nothing of it (an empty draw range there).
    const material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    material.shadowSide = side;
    material.name = 'shadow-proxy';
    const proxy = new THREE.Mesh(geometry, material);
    proxy.name = 'shadow-proxy';
    proxy.castShadow = true;
    proxy.receiveShadow = false;
    proxy.userData.shadowProxy = true;
    proxy.onBeforeShadow = () => { geometry.setDrawRange(0, Infinity); };
    proxy.onBeforeRender = () => { geometry.setDrawRange(0, 0); };
    model.add(proxy);
    proxies.push(proxy);
  }
  for (const mesh of merged) mesh.castShadow = false;
  attached.set(model, proxies);
  return proxies;
}

/** Free the stand-ins' own geometry and material (the model's parts belong to its template). */
export function disposeShadowProxy(model: THREE.Object3D): void {
  model.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || !mesh.userData.shadowProxy) return;
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  });
}
