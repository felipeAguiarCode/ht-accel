import * as THREE from 'three';
import type { InspectablePlacement } from '../content/scene';
import { SKY_SUN, type Atmosphere } from '../render/atmosphere';
import { LEAF_LAYER, leafPicture } from '../render/volumetric';
import { getRoadSample, sceneryPoint } from '../track';
import { hash } from '../world/common';
import { plantAtlas, type Species } from './vegetationAtlas';
import { MOUNTAIN_BANKS, MOUNTAIN_SCENERY, type MountainDepth } from './mountainDepth';

/** Side of a piece of forest (m), one draw call each: 57 of them with a dozen plants in one view at 120 m (R422). */
const TILE = 240;
/** What a leaf leaves of the light that crosses it. */
const LEAF = new THREE.Color().setRGB(.86, 1, .22);
type SpeciesStyle = { width: number; low?: boolean };
const styles: Record<Species, SpeciesStyle> = {
  cedar: { width: .4 }, pine: { width: .55 }, cypress: { width: .29 },
  birch: { width: .62 }, goldenBirch: { width: .62 }, oak: { width: .76 }, maple: { width: .78 },
  cherry: { width: .82 }, weeping: { width: .86 }, palm: { width: .63 }, bentPalm: { width: .73 },
  spruce: { width: .44 }, larch: { width: .54 }, umbrellaPine: { width: .83 },
  aspen: { width: .51 }, willow: { width: .92 }, poplar: { width: .39 },
  snowFir: { width: .47 }, snowPine: { width: .66 }, winterBirch: { width: .65 },
  snowShrub: { width: 1.2, low: true },
  fern: { width: 1.1, low: true }, shrub: { width: 1.32, low: true }, flowers: { width: 1.37, low: true },
  agave: { width: 1.14, low: true }, reed: { width: .69, low: true }, cattail: { width: .57, low: true }, pampas: { width: .91, low: true },
  olive: { width: .92 }, fanPalm: { width: .81 }, juniper: { width: 1.05, low: true },
  heather: { width: 1.1, low: true }, wildflowers: { width: .89, low: true },
  jungle: { width: .98 }, kapok: { width: 1.06 },
};

const exactAliases: Readonly<Record<string, Species>> = {
  touge_pine_dark: 'cedar', touge_pine_tall: 'cedar', tree_pine: 'pine',
  tree_oak: 'oak', tree_palm: 'palm', coast_cypress: 'cypress', coast_palm: 'palm',
  miami_palm: 'palm', miami_palm_curved: 'bentPalm', woodland_palm_4: 'bentPalm',
  coast_agave: 'agave', coast_bougainvillea: 'flowers',
  touge_fern: 'fern', touge_bush: 'shrub', touge_reeds: 'reed', touge_susuki: 'pampas',
  touge_cattail: 'cattail', touge_maple: 'maple', touge_birch: 'birch', sakura_weeping: 'weeping',
  sakura_cedar: 'cedar',
};

/** The Studio keeps its old ids as handles for the procedural species. */
export function vegetationSpecies(model: string): Species | undefined {
  if (Object.hasOwn(exactAliases, model)) return exactAliases[model];
  if (/^woodland_pine_\d(?:-lod)?$/.test(model)) return 'pine';
  if (/^woodland_birch_\d(?:-lod)?$/.test(model)) return 'birch';
  if (/^woodland_broadleaf_\d$/.test(model)) return 'oak';
  if (/^woodland_palm_\d$/.test(model)) return 'palm';
  if (/^sakura_tree_[a-f]$/.test(model)) return 'cherry';
  if (/^sakura_maple_[ab]$/.test(model)) return 'maple';
  return undefined;
}

export function plantSeed(x: number, z: number, salt = 0): number {
  return x * .17041 + z * .7317 + salt * 17.31;
}

export function plantWidth(species: Species, height: number, seed: number) {
  return styles[species].width * height * (.86 + .24 * hash(seed + 6.3));
}

/** Uses the same canopy art and proportions as a roadside instance in the Studio preview. */
export function createPlantPreview(species: Species): THREE.Group {
  const preview = new THREE.Group();
  const atlas = plantAtlas(new Set([species]), !!styles[species].low, false);
  const material = new THREE.MeshBasicMaterial({ map: atlas.texture, alphaTest: .43, side: THREE.DoubleSide });
  for (let plane = 0; plane < 2; plane++) {
    const geometry = new THREE.PlaneGeometry(plantWidth(species, 1, 0), 1);
    const [u, v, U, V] = atlas.uv(species, plane);
    const uv = geometry.getAttribute('uv');
    for (let vertex = 0; vertex < uv.count; vertex++)
      uv.setXY(vertex, THREE.MathUtils.lerp(u, U, uv.getX(vertex)), THREE.MathUtils.lerp(v, V, uv.getY(vertex)));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.y = plane * Math.PI / 2;
    mesh.position.y = .5;
    preview.add(mesh);
  }
  return preview;
}

export function winterTree(seed: number): Species {
  const pick = hash(seed + 171);
  return pick < .53 ? 'snowFir' : pick < .82 ? 'snowPine' : 'winterBirch';
}

export interface Plant {
  x: number;
  y: number;
  z: number;
  height: number;
  kind: Species;
  seed: number;
  yaw?: number;
  width?: number;
  distant?: boolean;
  source?: InspectablePlacement;
}

// Theme builders submit coordinates while their own terrain frame is active. The scene owns the queues until they
// are drained into render cells, so an abandoned world cannot leave plants in the next circuit's queue.
const pending = new WeakMap<THREE.Object3D, Plant[]>();

export function plant(parent: THREE.Object3D, entry: Plant): void {
  let entries = pending.get(parent);
  if (!entries) { entries = []; pending.set(parent, entries); }
  if (Number.isFinite(entry.y) && entry.height > 0) entries.push(entry);
}

export function roadsidePlant(parent: THREE.Object3D, kind: Species, distance: number, lateral: number, height: number, size: number, salt = 0): void {
  const sample = getRoadSample(distance);
  const point = sceneryPoint(sample, lateral);
  plant(parent, { x: point.x, y: point.y + height, z: point.z, height: size, kind, seed: plantSeed(point.x, point.z, salt) });
}

interface Tile {
  parent: THREE.Object3D;
  x: number;
  z: number;
  trees: Plant[];
  cover: Plant[];
  meshes: THREE.Mesh[] | null;
}

function visible(parent: THREE.Object3D): boolean {
  for (let node: THREE.Object3D | null = parent; node; node = node.parent) if (!node.visible) return false;
  return true;
}

export function createVegetation(root: THREE.Group, low: boolean, inspect: boolean, mountainDepth?: MountainDepth) {
  const cells = new Map<string, Tile[]>();
  const kinds = [new Set<Species>(), new Set<Species>()];
  root.traverse(parent => {
    const entries = pending.get(parent);
    if (!entries) return;
    pending.delete(parent);
    const byCell = new Map<string, Tile>();
    for (const entry of entries) {
      const x = Math.floor(entry.x / TILE), z = Math.floor(entry.z / TILE);
      const key = `${x},${z}`;
      let cell = byCell.get(key);
      if (!cell) {
        cell = { parent, x: (x + .5) * TILE, z: (z + .5) * TILE, trees: [], cover: [], meshes: null };
        byCell.set(key, cell);
        const at = cells.get(key);
        if (at) at.push(cell); else cells.set(key, [cell]);
      }
      const undergrowth = styles[entry.kind].low;
      (undergrowth ? cell.cover : cell.trees).push(entry);
      kinds[undergrowth ? 1 : 0].add(entry.kind);
    }
  });
  const resident = new Set<Tile>();
  let queue: Tile[] = [];
  let lastX = Infinity, lastZ = Infinity, lastReach = NaN;
  let fullDensity = !low;
  const clock = { value: 0 }, air = { value: new THREE.Color() }, sunlight = { value: new THREE.Color(0, 0, 0) };
  const atlases: (ReturnType<typeof plantAtlas> | undefined)[] = [];
  const materials: (THREE.MeshBasicMaterial | undefined)[] = [];

  function atlas(group: number) {
    const atlas = atlases[group] ??= plantAtlas(kinds[group], group === 1, low);
    if (!materials[group]) {
      const mat = new THREE.MeshBasicMaterial({
        name: group ? 'Procedural undergrowth' : 'Procedural canopy',
        map: atlas.texture, color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, alphaTest: .43,
      });
      mat.customProgramCacheKey = () => mountainDepth ? 'rosso-vegetation-mountain-depth' : 'rosso-vegetation';
      mat.onBeforeCompile = shader => {
        shader.uniforms.vegetationTime = clock;
        shader.uniforms.vegetationAir = air;
        shader.uniforms.vegetationSun = sunlight;
        shader.uniforms.vegetationSunDirection = { value: SKY_SUN };
        shader.vertexShader = `
          attribute vec4 vegetationShape;
          uniform float vegetationTime;
          varying vec3 vVegetationWorld;
          varying float vVegetationHeight;
        ` + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vec2 anchor = vegetationShape.xy;
          if (vegetationShape.z != 0.0) {
            vec2 eye = cameraPosition.xz - anchor;
            vec2 right = vec2(eye.y, -eye.x) / max(.01, length(eye));
            transformed.xz = anchor + right * vegetationShape.z;
          }
          float height = vegetationShape.w;
          float breeze = sin(vegetationTime * 1.13 + dot(anchor, vec2(.039, .053)));
          transformed.xz += vec2(.087, .044) * (breeze * smoothstep(.1, 5.0, height));
          vVegetationWorld = transformed;
          vVegetationHeight = height;
        `);
        shader.fragmentShader = `
          uniform vec3 vegetationAir, vegetationSun, vegetationSunDirection;
          varying vec3 vVegetationWorld;
          varying float vVegetationHeight;
        ` + shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          // Leaves let the sun through (R405): against the light the crown glows yellow green, most of all near the top.
          vec3 sight = normalize(vVegetationWorld - cameraPosition);
          float against = pow(max(0., dot(sight, vegetationSunDirection)), 3.) * smoothstep(.0, 9., vVegetationHeight + 2.);
          diffuseColor.rgb += diffuseColor.rgb * vegetationSun * against;
        `);
        if (mountainDepth) {
          Object.assign(shader.uniforms, mountainDepth.uniforms);
          shader.vertexShader = `
            varying float vMountainBank;
            uniform vec2 mountainDepthStrength;
            ${MOUNTAIN_BANKS}
          ` + shader.vertexShader.replace('#include <project_vertex>', `
            #include <project_vertex>
            vMountainBank = mountainDepthStrength.x > 0. ? mountainBanks(vegetationShape.xy) : 0.;
          `);
          shader.fragmentShader = `
            varying float vMountainBank;
            ${MOUNTAIN_SCENERY}
          ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
            #ifdef USE_FOG
              if (mountainDepthStrength.y > 0. && vFogDepth > 18.)
                outgoingLight = mountainScenery(outgoingLight, vFogDepth, vVegetationHeight, vMountainBank);
            #endif
            #include <opaque_fragment>
          `);
        }
      };
      materials[group] = mat;
    }
    return atlas;
  }

  kinds.forEach((species, group) => { if (species.size) atlas(group); });

  function batch(entries: readonly Plant[], group: number): THREE.Mesh | undefined {
    if (!entries.length) return;
    const image = atlas(group);
    const quads = entries.reduce((total, entry) => total + (entry.distant && !inspect ? 1 : 2), 0);
    const positions = new Float32Array(quads * 12), shapes = new Float32Array(quads * 16);
    const colors = new Float32Array(quads * 12), uvs = new Float32Array(quads * 8);
    const indices = quads * 4 > 65535 ? new Uint32Array(quads * 6) : new Uint16Array(quads * 6);
    const picks: (InspectablePlacement | undefined)[] = [];
    const spans: { start: number; count: number }[] = [];
    const faces: number[] = [];
    let quad = 0;
    let margin = 0.12;
    for (const entry of entries) {
      const first = quad * 4;
      const billboard = entry.distant && !inspect;
      const variant = Math.floor(hash(entry.seed + .116) * image.variants);
      const yaw = entry.yaw ?? hash(entry.seed + 21.2) * Math.PI;
      const width = (entry.width ?? plantWidth(entry.kind, entry.height, entry.seed)) * .5;
      margin = Math.max(margin, billboard ? width + .12 : .12);
      const shade = .76 + .25 * hash(entry.seed + 6.2);
      const warmth = hash(entry.seed + 78.19) - .5;
      for (let plane = 0; plane < (billboard ? 1 : 2); plane++) {
        const [u, v, U, V] = image.uv(entry.kind, variant + plane);
        const angle = yaw + plane * Math.PI * .5;
        const dx = Math.cos(angle) * width, dz = Math.sin(angle) * width;
        const index = quad * 4;
        for (let j = 0; j < 4; j++) {
          const side = j % 2 ? 1 : -1, height = j >= 2 ? entry.height : 0;
          const y = height + entry.y - .06;
          const n = index + j;
          positions[n * 3] = entry.x + side * dx;
          positions[n * 3 + 1] = y;
          positions[n * 3 + 2] = entry.z + side * dz;
          shapes[n * 4] = entry.x;
          shapes[n * 4 + 1] = entry.z;
          shapes[n * 4 + 2] = billboard ? side * width : 0;
          shapes[n * 4 + 3] = height;
          const light = shade * (j >= 2 ? 1.09 : .56) * (plane ? .94 : 1);
          colors[n * 3] = light * (1 + warmth * .16);
          colors[n * 3 + 1] = light * 1.018;
          colors[n * 3 + 2] = light * (1 - warmth * .10);
          uvs[n * 2] = side < 0 ? u : U;
          uvs[n * 2 + 1] = j >= 2 ? V : v;
        }
        const face = quad * 6;
        indices[face] = index;
        indices[face + 1] = index + 1;
        indices[face + 2] = index + 2;
        indices[face + 3] = index + 1;
        indices[face + 4] = index + 3;
        indices[face + 5] = index + 2;
        if (inspect) faces.push(picks.length, picks.length);
        quad++;
      }
      if (inspect) {
        picks.push(entry.source);
        spans.push({ start: first, count: quad * 4 - first });
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('vegetationShape', new THREE.BufferAttribute(shapes, 4));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.computeBoundingBox();
    geometry.boundingBox!.expandByScalar(margin);
    geometry.boundingSphere = geometry.boundingBox!.getBoundingSphere(new THREE.Sphere());
    const mesh = new THREE.Mesh(geometry, materials[group]!);
    // Crowns cut the beams of the haze (R416).
    if (!group && !inspect) { mesh.layers.enable(LEAF_LAYER); leafPicture.value = image.texture; }
    mesh.name = group ? 'Procedural undergrowth tile' : 'Procedural forest tile';
    mesh.userData.plants = entries.length;
    if (inspect && picks.some(Boolean)) Object.assign(mesh.userData, { mdkPlacements: picks, mdkPlantSpans: spans, mdkPlantFaces: faces });
    return mesh;
  }

  function unmount(cell: Tile): void {
    if (!cell.meshes) return;
    for (const mesh of cell.meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    cell.meshes = null;
    resident.delete(cell);
  }

  function mount(cell: Tile): void {
    if (cell.meshes) return;
    const forest = batch(cell.trees, 0);
    const cover = batch(fullDensity ? cell.cover : cell.cover.filter(entry => entry.source || entry.height > 1.3 || hash(entry.seed + 22) > .38), 1);
    cell.meshes = [];
    if (forest) {
      cell.meshes.push(forest);
    }
    if (cover) cell.meshes.push(cover);
    if (cell.meshes.length) cell.parent.add(...cell.meshes);
    resident.add(cell);
  }

  function update(x: number, z: number, time: number, reach: number, full: boolean, sync = false): void {
    clock.value = time;
    if (full !== fullDensity) {
      for (const cell of resident) unmount(cell);
      fullDensity = full;
      lastReach = NaN;
    }
    if (sync || Math.abs(x - lastX) + Math.abs(z - lastZ) > 22 || reach !== lastReach) {
      lastX = x;
      lastZ = z;
      lastReach = reach;
      const radius = reach + TILE;
      const distance = (cell: Tile) => Math.hypot(cell.x - x, cell.z - z);
      for (const cell of resident) {
        if (distance(cell) > radius + 48 || !visible(cell.parent)) unmount(cell);
      }
      queue = [];
      for (let ix = Math.floor((x - radius) / TILE); ix <= Math.floor((x + radius) / TILE); ix++) {
        for (let iz = Math.floor((z - radius) / TILE); iz <= Math.floor((z + radius) / TILE); iz++) {
          for (const cell of cells.get(`${ix},${iz}`) ?? []) {
            if (!cell.meshes && distance(cell) < radius && visible(cell.parent)) queue.push(cell);
          }
        }
      }
      queue.sort((a, b) => distance(b) - distance(a));
    }
    if (sync) while (queue.length) mount(queue.pop()!);
    else if (queue.length) mount(queue.pop()!);
  }

  return {
    update,
    uploadAtlases(renderer: THREE.WebGLRenderer): void {
      for (const image of atlases) if (image) renderer.initTexture(image.texture);
    },
    invalidate() { lastReach = NaN; },
    setAtmosphere(atmo: Atmosphere) {
      air.value.copy(atmo.fog);
      sunlight.value.copy(atmo.key).multiply(LEAF).multiplyScalar(.52 * atmo.keyIntensity * (.25 + .75 * atmo.sunDisk));
      const daylight = THREE.MathUtils.smoothstep(atmo.keyIntensity, 1.25, 2.5);
      for (const mat of materials) if (mat) {
        mat.color.setRGB(.29 + daylight * .72, .39 + daylight * .64, .55 + daylight * .44);
      }
    },
    stats() {
      let batches = 0, instances = 0;
      for (const cell of resident) {
        batches += cell.meshes?.length ?? 0;
        for (const mesh of cell.meshes ?? []) instances += mesh.userData.plants;
      }
      return { cells: resident.size, batches, plants: instances, atlases: atlases.filter(Boolean).length, queued: queue.length };
    },
    dispose() {
      for (const cell of resident) unmount(cell);
      for (const image of atlases) image?.texture.dispose();
      for (const material of materials) material?.dispose();
      cells.clear();
      queue.length = 0;
    },
  };
}
