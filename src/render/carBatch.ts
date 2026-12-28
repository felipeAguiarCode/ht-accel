/**
 * R422: a car in some twenty draw calls instead of three hundred and fifty.
 *
 * The cars are built from 160 to 250 separate parts with 60 to 115 materials that mostly differ in colour and finish,
 * and each part was a draw call in the picture and another one in the sun's shadow. Here the opaque parts of a car go
 * into one set of vertex buffers, drawn once per real difference (another picture, another side, another shader). What
 * is each part's own stays live: a small table on the graphics card holds, for every part, its place, colour, glow and
 * finish, read by the vertex shader through the part's number. Wheels turn, wings open, lamps light and parts hide as
 * before, because the parts stay where they are in the model; only the drawing of them is done together.
 *
 * Left on their own: glass and everything see-through (they need their order), and whatever a batch cannot carry.
 */
import * as THREE from 'three';
import { shadowSideOf } from './shadowProxy';
import { extendShader } from './shaderSteps';
import type { Resources } from './dispose';

type Paint = THREE.MeshStandardMaterial;
interface Part { mesh: THREE.Mesh; material: Paint; geometry: THREE.BufferGeometry; shape: number }

/** What makes two materials two draw calls. The rest of a material is a row of the table. */
const STATE = ['map', 'alphaMap', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'lightMap', 'envMap',
  'side', 'shadowSide', 'transparent', 'alphaTest', 'vertexColors', 'flatShading', 'depthTest', 'depthWrite', 'polygonOffset', 'fog', 'toneMapped',
  'onBeforeCompile'] as const;
/** Features a batch does not carry: a part that has one is drawn on its own. */
const APART = ['transmission', 'iridescence', 'sheen', 'anisotropy', 'dispersion', 'alphaHash', 'alphaToCoverage', 'wireframe', 'displacementMap',
  'clearcoatMap', 'clearcoatRoughnessMap', 'clearcoatNormalMap', 'specularColorMap', 'specularIntensityMap', 'clippingPlanes'] as const;
const CARRIED = new Set(['position', 'normal', 'uv', 'color']);

/** Texels of a part: three for its place, one for colour and metalness, one for glow and roughness, one for the varnish. */
const TEXELS = 6;
const EMPTY = new Float32Array(0);

const field = (material: Paint, name: string) => (material as unknown as Record<string, unknown>)[name];
/** A part whose drawing a batch has taken over. It keeps its place, its visibility and its material in the model. */
export const isFolded = (object: THREE.Object3D): boolean => object.layers.mask === 0;
export const isCarBatch = (object: THREE.Object3D): boolean => object.userData.carBatch === true;

/** Whether a batch can draw this part. */
export function foldable(object: THREE.Object3D): object is THREE.Mesh<THREE.BufferGeometry, Paint> {
  const mesh = object as THREE.Mesh, material = mesh.material as Paint;
  if (!mesh.isMesh || isCarBatch(mesh) || Array.isArray(material) || !material.isMeshStandardMaterial || material.transparent) return false;
  if ((mesh as unknown as THREE.InstancedMesh).isInstancedMesh || (mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh || mesh.morphTargetInfluences?.length) return false;
  if (mesh.customDepthMaterial || Object.prototype.hasOwnProperty.call(mesh, 'onBeforeRender')) return false;
  if (material.blending !== THREE.NormalBlending || APART.some(name => field(material, name))) return false;
  const { attributes, drawRange, index } = mesh.geometry;
  return attributes.position?.itemSize === 3 && !!attributes.normal && Object.keys(attributes).every(name => CARRIED.has(name) || name === 'vinylPosition')
    && drawRange.start === 0 && drawRange.count >= (index ?? attributes.position).count;
}

/** Changes when a part's vertices do, or how many of them are drawn. */
const shapeOf = ({ attributes, drawRange }: THREE.BufferGeometry): number => (attributes.position as THREE.BufferAttribute).version + drawRange.start + (Number.isFinite(drawRange.count) ? drawRange.count / 1e7 : 0);

const numbers = new WeakMap<object, number>();
let numbered = 0;
function numberOf(value: object): number {
  let number = numbers.get(value);
  if (number === undefined) numbers.set(value, number = ++numbered);
  return number;
}

function keyOf({ mesh, material }: { mesh: THREE.Mesh; material: Paint }): string {
  const physical = material as THREE.MeshPhysicalMaterial, coat = physical.isMeshPhysicalMaterial && physical.clearcoat > 0;
  const state = STATE.map(name => {
    const value = field(material, name);
    if (name === 'onBeforeCompile') return material.customProgramCacheKey();
    return value && typeof value === 'object' ? numberOf(value) : value;
  });
  return [material.type, coat, ...state, material.normalMap && material.normalScale.toArray(), material.bumpMap && material.bumpScale,
    physical.isMeshPhysicalMaterial && [physical.ior, physical.specularIntensity, physical.specularColor.getHex()],
    mesh.renderOrder, mesh.receiveShadow, Object.keys(mesh.geometry.attributes).filter(name => !CARRIED.has(name))].join('|');
}

/** Reads the part's row in the vertex shader. `finish`: the picture's shaders need its colours too, the shadow's do not. */
function readTable(material: THREE.Material, table: { value: THREE.DataTexture }, finish: boolean, coat: boolean): void {
  const passed = finish ? ['vec3 diffuse', 'vec3 emissive', 'float roughness', 'float metalness', ...(coat ? ['float clearcoat', 'float clearcoatRoughness'] : [])] : [];
  extendShader(material, 'car-batch', shader => {
    shader.uniforms.partTable = table;
    shader.vertexShader = `attribute float part;\nuniform highp sampler2D partTable;\n${passed.map(name => `flat varying ${name};`).join('\n')}\n` + shader.vertexShader
      .replace('#include <uv_vertex>', /* glsl */`
        #define PART(x) texelFetch(partTable, ivec2(x, int(part + .5)), 0)
        mat4 partPose = transpose(mat4(PART(0), PART(1), PART(2), vec4(0., 0., 0., 1.)));
        ${finish ? 'vec4 partColour = PART(3), partGlow = PART(4); diffuse = partColour.rgb; metalness = partColour.a; emissive = partGlow.rgb; roughness = partGlow.a;' : ''}
        ${finish && coat ? 'vec4 partCoat = PART(5); clearcoat = partCoat.x; clearcoatRoughness = partCoat.y;' : ''}
        #include <uv_vertex>`)
      .replace('#include <beginnormal_vertex>', /* glsl */`
        #include <beginnormal_vertex>
        mat3 partTurn = mat3(partPose);
        objectNormal = partTurn * (objectNormal / max(vec3(dot(partTurn[0], partTurn[0]), dot(partTurn[1], partTurn[1]), dot(partTurn[2], partTurn[2])), 1e-12));`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = (partPose * vec4(transformed, 1.)).xyz;');
    for (const name of passed) shader.fragmentShader = shader.fragmentShader.replace(`uniform ${name};`, `flat varying ${name};`);
  });
}

export interface CarBatch {
  /** The batches as they are drawn now, and the parts in them. */
  readonly meshes: readonly THREE.Mesh[];
  readonly parts: number;
  /** How often it was built: once per car and change of livery. */
  readonly builds: number;
  /** After a change of livery or of parts: built again at the next `sync`. */
  stale(): void;
  /** Up to date with the model (every update of the model's matrices does it). */
  sync(): void;
  /** Gives the buffers back and lets the parts draw themselves again. The next `sync` builds it anew. */
  drop(): void;
  /** Off: the parts draw themselves (to compare). */
  enable(on: boolean): void;
}

/** Draws the parts of `model` together from now on. What the batch puts on the graphics card is listed in `resources`. */
export function batchCar(model: THREE.Object3D, resources: Resources): CarBatch {
  let parts: Part[] = [], meshes: THREE.Mesh[] = [], waiting = true, on = true, builds = 0;
  let paints = new Map<Paint, unknown[]>();
  let geometries: THREE.BufferGeometry[] = [];
  let data = EMPTY;
  const table: { value: THREE.DataTexture } = { value: new THREE.DataTexture(new Float32Array(4 * TEXELS), TEXELS, 1, THREE.RGBAFormat, THREE.FloatType) };
  const materials = new Map<string, Paint>(), depths = new Map<string, THREE.MeshDepthMaterial>();
  const inverse = new THREE.Matrix4(), place = new THREE.Matrix4();

  function release(): void {
    for (const { mesh } of parts) mesh.layers.mask = 1;
    for (const mesh of meshes) mesh.removeFromParent();
    for (const geometry of geometries) { resources.geometries.delete(geometry); geometry.dispose(); }
    parts = []; meshes = []; geometries = []; paints = new Map();
  }

  const shown = (node: THREE.Object3D | null): boolean => {
    for (; node && node !== model; node = node.parent) if (!node.visible) return false;
    return node === model;
  };

  function build(): void {
    release();
    waiting = false;
    const groups = new Map<string, Part[]>();
    model.traverse(object => {
      if (!foldable(object) || object.layers.mask !== 1 || !shown(object)) return;
      const part = { mesh: object, material: object.material, geometry: object.geometry, shape: shapeOf(object.geometry) };
      const key = keyOf(part);
      const group = groups.get(key);
      if (group) group.push(part); else groups.set(key, [part]);
    });
    if (!groups.size) return;
    builds++;
    // The shadow draws one run of triangles per side it culls: those groups lie next to each other. Cut parts apart.
    const order = [...groups].map(([key, list]) => {
      const { material } = list[0];
      return { key, list, cut: material.alphaTest > 0, side: shadowSideOf(material), vinyl: !!list[0].geometry.attributes.vinylPosition };
    }).sort((a, b) => Number(a.vinyl) - Number(b.vinyl) || Number(a.cut) - Number(b.cut) || a.side - b.side);
    for (const { list } of order) for (const part of list) parts.push(part);
    const rows = parts.length;
    if (data.length !== rows * TEXELS * 4) {
      table.value.dispose();
      resources.textures.delete(table.value);
      data = new Float32Array(rows * TEXELS * 4);
      table.value = new THREE.DataTexture(data, TEXELS, rows, THREE.RGBAFormat, THREE.FloatType);
      table.value.name = 'car-batch parts';
    }
    resources.textures.add(table.value);
    model.updateWorldMatrix(true, false);
    inverse.copy(model.matrixWorld).invert();

    let row = 0;
    for (const vinyl of [false, true]) {
      const own = order.filter(group => group.vinyl === vinyl);
      if (!own.length) continue;
      const pool = pour(own.flatMap(group => group.list), row, vinyl);
      let from = 0, caster: { side: THREE.Side; start: number; count: number } | null = null;
      for (const { key, list, cut, side } of own) {
        const count = list.reduce((sum, part) => sum + pool.triangles.get(part)!, 0), start = from;
        from += count;
        const geometry = pool.view(start, count);
        geometries.push(geometry);
        resources.geometries.add(geometry);
        const source = list[0].material;
        let material = materials.get(key);
        if (!material) {
          material = source.clone();
          material.name = 'car-batch ' + source.name;
          material.onBeforeCompile = source.onBeforeCompile;
          material.customProgramCacheKey = source.customProgramCacheKey;
          readTable(material, table, true, (source as THREE.MeshPhysicalMaterial).clearcoat > 0);
          // Seen by whoever looks through a material for its textures.
          Object.defineProperty(material, 'partTable', { enumerable: true, get: () => table.value });
          materials.set(key, material);
          resources.materials.add(material);
        }
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = 'car-batch';
        mesh.userData.carBatch = true;
        mesh.renderOrder = list[0].mesh.renderOrder;
        mesh.receiveShadow = list[0].mesh.receiveShadow;
        // The first group of a side casts for all of them; a part cut by a picture casts through it.
        if (cut || !caster || caster.side !== side) {
          const depthKey = `${vinyl}|${cut ? key : side}`;
          let depth = depths.get(depthKey);
          if (!depth) {
            depth = new THREE.MeshDepthMaterial({ side });
            if (cut) Object.assign(depth, { map: source.map, alphaMap: source.alphaMap, alphaTest: source.alphaTest });
            readTable(depth, table, false, false);
            depths.set(depthKey, depth);
            resources.materials.add(depth);
          }
          mesh.customDepthMaterial = depth;
          mesh.castShadow = true;
          const range: { side: THREE.Side; start: number; count: number } = { side, start, count: 0 };
          mesh.onBeforeShadow = () => geometry.setDrawRange(range.start, range.count);
          mesh.onBeforeRender = () => geometry.setDrawRange(start, count);
          caster = cut ? null : range;
          if (cut) range.count = count;
        }
        if (caster) caster.count += count;
        mesh.matrixAutoUpdate = false;
        model.add(mesh);
        mesh.matrixWorld.copy(model.matrixWorld);
        meshes.push(mesh);
      }
      row += pool.parts;
    }
    for (const { mesh, material } of parts) {
      mesh.layers.mask = 0;
      if (!paints.has(material)) paints.set(material, STATE.map(name => field(material, name)));
    }
  }

  /** The vertices of these parts in one set of buffers, in their own space, each with its part's row. */
  function pour(list: Part[], firstRow: number, vinyl: boolean) {
    let vertices = 0, corners = 0;
    const triangles = new Map<Part, number>(), bounds = new THREE.Box3(), box = new THREE.Box3();
    const placed = list.map((part, i) => {
      const { attributes, index } = part.geometry;
      place.multiplyMatrices(inverse, part.mesh.matrixWorld);
      if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
      bounds.union(box.copy(part.geometry.boundingBox!).applyMatrix4(place));
      const count = attributes.position.count, whole = (index ?? attributes.position).count, total = whole - whole % 3;
      // A mirrored part shows its other side: its triangles are turned round, as three.js does for one part at a time.
      const own = { attributes, index, base: vertices, corner: corners, count, total, turned: place.determinant() < 0, row: firstRow + i };
      triangles.set(part, total);
      vertices += count;
      corners += total;
      return own;
    });
    // Room for turned wheels, open wings and the body's sway.
    bounds.expandByScalar(.35);
    const each = (name: string, width: number, full: number) => (to: Numbers) => {
      for (const { attributes, base } of placed) if (attributes[name]) copy(attributes[name], to, base * width, width, full);
    };
    const buffers: Record<string, THREE.BufferAttribute> = {
      position: poured(Float32Array, vertices, 3, false, each('position', 3, 1)), normal: poured(Int16Array, vertices, 4, true, each('normal', 4, 32767)),
      uv: poured(Float32Array, vertices, 2, false, each('uv', 2, 1)), color: poured(Uint8Array, vertices, 3, true, to => { to.fill(255); each('color', 3, 255)(to); }),
      part: poured(Float32Array, vertices, 1, false, to => { for (const { row, base, count } of placed) to.fill(row, base, base + count); }),
      ...(vinyl ? { vinylPosition: poured(Uint16Array, vertices, 3, true, each('vinylPosition', 3, 65535)) } : {}),
    };
    const order = poured(vertices > 65535 ? Uint32Array : Uint16Array, corners, 1, false, to => {
      for (const { index, base, corner, total, turned } of placed) {
        const from = index?.array, second = turned ? 2 : 1, third = 3 - second;
        for (let t = 0; t < total; t += 3) {
          to[corner + t] = base + (from ? from[t] : t);
          to[corner + t + 1] = base + (from ? from[t + second] : t + second);
          to[corner + t + 2] = base + (from ? from[t + third] : t + third);
        }
      }
    });
    return {
      parts: list.length, triangles,
      view(start: number, count: number): THREE.BufferGeometry {
        const geometry = new THREE.BufferGeometry();
        geometry.name = 'car-batch ' + model.name;
        for (const [name, buffer] of Object.entries(buffers)) geometry.setAttribute(name, buffer);
        geometry.setIndex(order);
        geometry.setDrawRange(start, count);
        // The garage puts a car it does not show to sleep: its buffers go, and are poured again when it wakes.
        geometry.addEventListener('dispose', () => { waiting = true; });
        geometry.boundingBox = bounds.clone();
        geometry.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
        return geometry;
      },
    };
  }

  /** A part got another shape, material or picture: what is poured no longer fits. */
  function changed(): boolean {
    for (const { mesh, material, geometry, shape } of parts) if (mesh.material !== material || mesh.geometry !== geometry || shapeOf(geometry) !== shape) return true;
    for (const [material, state] of paints) for (let i = 0; i < STATE.length; i++) if (field(material, STATE[i]) !== state[i]) return true;
    return false;
  }

  function write(): void {
    let at = 0, moved = false;
    const put = (value: number) => {
      const short = Math.fround(value);
      if (data[at] !== short) { data[at] = short; moved = true; }
      at++;
    };
    inverse.copy(model.matrixWorld).invert();
    for (const { mesh, material } of parts) {
      if (material.visible && shown(mesh)) {
        const m = place.multiplyMatrices(inverse, mesh.matrixWorld).elements;
        for (let r = 0; r < 3; r++) { put(m[r]); put(m[r + 4]); put(m[r + 8]); put(m[r + 12]); }
      } else for (let i = 0; i < 12; i++) put(0);
      const { color, emissive, emissiveIntensity: glow } = material, coat = material as THREE.MeshPhysicalMaterial;
      put(color.r); put(color.g); put(color.b); put(material.metalness);
      put(emissive.r * glow); put(emissive.g * glow); put(emissive.b * glow); put(material.roughness);
      put(coat.clearcoat ?? 0); put(coat.clearcoatRoughness ?? 0); put(0); put(0);
    }
    if (moved) table.value.needsUpdate = true;
  }

  const batch: CarBatch = {
    get meshes() { return meshes; }, get parts() { return parts.length; }, get builds() { return builds; },
    stale() { waiting = true; },
    sync() {
      if (!on) return;
      if (waiting || changed()) build();
      if (parts.length) write();
    },
    drop() { release(); waiting = true; },
    enable(value) { on = value; if (!on) batch.drop(); },
  };
  const update = model.updateMatrixWorld;
  model.updateMatrixWorld = function (force) { update.call(this, force); batch.sync(); };
  return batch;
}

type Numbers = Float32Array | Int16Array | Uint8Array | Uint16Array | Uint32Array;
/**
 * A buffer filled when the graphics card asks for it, and not kept: some 20 MB a car, which the parts hold already.
 * Cars that are ready but never drawn (the garage has twelve) cost nothing. All of them are filled in the same memory,
 * one after the other: what `array` gives is good until the next one is asked for. Asking copies: a tool that only wants
 * to know what is held in memory skips them (`isPoured`).
 */
function poured(Kind: NumbersOf, count: number, width: number, normalized: boolean, fill: (to: Numbers) => void): THREE.BufferAttribute {
  const buffer = new THREE.BufferAttribute(new Kind(0), width, normalized), length = count * width;
  buffer.name = POURED;
  Object.defineProperty(buffer, 'count', { value: count });
  Object.defineProperty(buffer, 'array', {
    get() {
      if (bench.byteLength < length * Kind.BYTES_PER_ELEMENT) bench = new ArrayBuffer(length * Kind.BYTES_PER_ELEMENT);
      const to = new Kind(bench, 0, length);
      to.fill(0);
      fill(to);
      return to;
    },
  });
  return buffer;
}
let bench = new ArrayBuffer(0);
const POURED = 'poured';
/** A buffer of a batch: it holds nothing in memory. */
export const isPoured = (attribute: unknown): boolean => (attribute as THREE.BufferAttribute | null | undefined)?.name === POURED;
type NumbersOf = { new (length: number): Numbers; new (memory: ArrayBuffer, from: number, length: number): Numbers; readonly BYTES_PER_ELEMENT: number };

/** Copies `from` into `to` from `at` on, `width` numbers a vertex, `full` standing for 1 where `to` holds whole numbers. */
function copy(from: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, to: Numbers, at: number, width: number, full: number): void {
  const own = from as THREE.BufferAttribute, size = Math.min(from.itemSize, width, 3);
  if (own.isBufferAttribute && own.itemSize === width && own.array.constructor === to.constructor && (full === 1 || own.normalized)) {
    to.set(own.array.subarray ? own.array.subarray(0, own.count * width) : own.array, at);
    return;
  }
  for (let i = 0; i < from.count; i++) for (let k = 0; k < size; k++) {
    const value = from.getComponent(i, k);
    to[at + i * width + k] = full === 1 ? value : Math.round(value * full);
  }
}
