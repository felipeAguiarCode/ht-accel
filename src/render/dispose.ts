/**
 * Freeing GPU and memory resources of models that leave the game (a car model out of the garage window, an old
 * circuit, a replaced rival, thumbnail renders). Three.js keeps a mesh's buffers, a material's programs and a
 * texture's upload on the GPU until `dispose()`, and the JS objects (with their vertex arrays and decoded images)
 * live as long as anything still refers to them, so both have to be let go.
 */
import * as THREE from 'three';
import { getToonRamp } from './toon';

/**
 * Geometries, materials and textures reachable from some objects, and (R294) the instanced meshes: an
 * InstancedMesh owns GPU buffers of its own (its instance matrices and colours), which only its own dispose()
 * frees. Disposing the geometry and the material is not enough: before R294 every circuit change left the matrix
 * buffers of all its props on the GPU (from about 450 on the highway to 3100 on the coast), and the GPU process grew
 * by about 250 MB for every six races.
 */
export interface Resources {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
  instanced?: Set<THREE.InstancedMesh>;
}

export function emptyResources(): Resources {
  return { geometries: new Set(), materials: new Set(), textures: new Set(), instanced: new Set() };
}

/** A material and the textures it samples. */
export function addMaterial(into: Resources, material: THREE.Material): Resources {
  into.materials.add(material);
  for (const value of Object.values(material)) if (value instanceof THREE.Texture) into.textures.add(value);
  return into;
}

/** Everything drawn under `root` (meshes, instanced meshes, points, lines, sprites). */
export function collectResources(root: THREE.Object3D, into: Resources = emptyResources()): Resources {
  root.traverse(object => {
    const node = object as THREE.Object3D & { geometry?: unknown; material?: THREE.Material | THREE.Material[] };
    if (node.geometry instanceof THREE.BufferGeometry) into.geometries.add(node.geometry);
    if ((object as THREE.InstancedMesh).isInstancedMesh) (into.instanced ??= new Set()).add(object as THREE.InstancedMesh);
    if (node.material) for (const material of Array.isArray(node.material) ? node.material : [node.material]) addMaterial(into, material);
  });
  return into;
}

/**
 * Dispose `resources`, except what `keep` lists and the shared toon ramp. `closeImages` also releases decoded
 * ImageBitmaps right away (glTF textures) instead of waiting for the garbage collector.
 */
export function disposeResources(resources: Resources, options: { keep?: Resources; closeImages?: boolean } = {}): void {
  const { keep, closeImages = false } = options;
  const ramp = getToonRamp();
  const retainedImages = new Set(closeImages && keep ? [...keep.textures].map(texture => texture.image) : []);
  for (const geometry of resources.geometries) if (!keep?.geometries.has(geometry)) geometry.dispose();
  for (const mesh of resources.instanced ?? []) if (!keep?.instanced?.has(mesh)) mesh.dispose();
  for (const material of resources.materials) if (!keep?.materials.has(material)) material.dispose();
  for (const texture of resources.textures) {
    if (texture === ramp || keep?.textures.has(texture)) continue;
    texture.dispose();
    // R413: asking for a released canvas draws it again (adapters/drawnTexture.ts), here for nothing.
    if (!closeImages) continue;
    const image = texture.image as unknown;
    if (typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap && !retainedImages.has(image)) {
      image.close();
      retainedImages.add(image);
    }
  }
}

/**
 * Remove the toon-cache entries of these materials (as source or as converted material) and return every material
 * those entries held, so the caller can dispose them. Without this, the cache keeps old materials, and through
 * them their textures and images, alive for the whole session.
 */
export function forgetToon(cache: Map<THREE.Material, THREE.Material>, materials: Set<THREE.Material>): Set<THREE.Material> {
  const removed = new Set<THREE.Material>();
  for (const [source, toon] of cache) {
    if (!materials.has(source) && !materials.has(toon)) continue;
    cache.delete(source);
    removed.add(source);
    removed.add(toon);
  }
  return removed;
}
