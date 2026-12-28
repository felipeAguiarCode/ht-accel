import * as THREE from 'three';
import type { CircuitConfig } from '../circuits';
import type { TrackEdit } from '../content/catalog';
import type { InspectablePlacement } from '../content/scene';
import { getRoadSample, sceneryPoint } from '../track';
import type { RoadClearance } from '../world/clearance';
import { hash, isCleared, type Chunk, type Placement } from '../world/common';
import { plant, plantSeed, plantWidth, vegetationSpecies, type Plant } from './vegetation';
import type { Species } from './vegetationAtlas';
import { sceneryRecipe } from './sceneryRecipes';

const COVER_BY_BIOME: Partial<Record<string, readonly Species[]>> = {
  coast: ['agave', 'flowers', 'juniper', 'wildflowers'],
  'lunar-coast': ['agave', 'flowers', 'juniper'],
  miami: ['agave', 'flowers', 'shrub'],
  monaco: ['agave', 'juniper', 'wildflowers'],
  touge: ['fern', 'pampas', 'heather'],
  sakura: ['fern', 'pampas', 'wildflowers'],
  kurotake: ['fern', 'heather', 'juniper'],
  shiosai: ['fern', 'pampas', 'juniper'],
  'night-observatory': ['fern', 'pampas', 'heather'],
  'autumn-ring-mini': ['fern', 'heather', 'juniper'],
  'nurburgring-gp': ['fern', 'heather', 'wildflowers'],
  suzuka: ['fern', 'pampas', 'wildflowers'],
  'aonami-crossway': ['reed', 'pampas', 'juniper'],
};

function localTree(species: Species, theme: string, seed: number, patch: number): Species {
  const pick = hash(seed + 48.2) * .56 + patch * .44;
  const mediterranean = theme === 'coast' || theme === 'lunar-coast' || theme === 'monaco';
  if (species === 'pine' || species === 'cedar') {
    if (mediterranean) return pick < .45 ? 'umbrellaPine' : species;
    return pick < .29 ? 'spruce' : pick < .44 ? 'larch' : species;
  }
  if (species === 'oak') {
    if (mediterranean) return pick < .48 ? 'olive' : species;
    return pick < .27 ? 'poplar' : pick < .39 ? 'willow' : species;
  }
  if (species === 'palm' && pick < .38) return 'fanPalm';
  if (species === 'birch' && pick < .35) return 'aspen';
  return species;
}

/** Resolve plant ids before the GLB loader. Terrain and composition guides still come from each circuit theme. */
export function placeVegetation(circuit: CircuitConfig, themeId: string, chunks: Chunk[], clearance: RoadClearance | null,
  blossoms: Readonly<Record<string, number>> | undefined, edit: TrackEdit | undefined, inspect: boolean): void {
  const down = new THREE.Vector3(0, -1, 0);
  const origin = new THREE.Vector3();
  const ray = new THREE.Raycaster(origin, down, 0, 4);
  const track = circuit.track();
  const cover = COVER_BY_BIOME[themeId];
  const salt = [...circuit.id].reduce((acc, letter) => acc * 1.16 + letter.charCodeAt(0), 1);
  const grown = new Set<string>();
  const authored = new Set(edit?.props?.map(prop => prop.id));
  const outsideRoad = (entry: Plant) => {
    const radius = (entry.width ?? plantWidth(entry.kind, entry.height, entry.seed)) * .5 + .13;
    return !clearance?.blocksAtHeight(entry.x, entry.z, radius, entry.y, entry.y + entry.height, circuit.profile.roadHalfWidth + .35);
  };
  for (const chunk of chunks) {
    const surfaces: THREE.Mesh[] = [];
    chunk.group.updateWorldMatrix(true, true);
    chunk.group.traverse(node => {
      if (node instanceof THREE.Mesh && node.geometry.userData.vegetationGround) surfaces.push(node);
    });
    const groundAt = (x: number, y: number, z: number) => {
      origin.set(x, y + 2, z);
      ray.set(origin, down);
      return ray.intersectObjects(surfaces, false)[0]?.point.y;
    };
    const landmarks = Object.entries(chunk.placements).flatMap(([model, list]) => {
      const recipe = sceneryRecipe(model);
      return recipe?.form !== undefined && recipe.form !== 'rock' || model === 'touge_vending' ? list : [];
    });
    for (const [model, guides] of Object.entries(chunk.placements)) {
      const species = vegetationSpecies(model);
      if (!species) continue;
      const baseKind = species === 'birch' && themeId === 'autumn-ring-mini' ? 'goldenBirch' : species;
      delete chunk.placements[model];
      for (const guide of guides) {
        if (isCleared(guide.distance, guide.lateral, guide.height)) continue;
        const road = getRoadSample(guide.distance, track);
        const p = sceneryPoint(road, guide.lateral);
        const seed = plantSeed(p.x, p.z, salt);
        const habitat = Math.floor((guide.distance + Math.sin(guide.lateral * .08) * 13) / 80);
        const patch = hash(habitat * 9.71 + Math.sign(guide.lateral) * 91 + salt);
        const source = inspect && guide.id
          ? { ...(guide as Placement & { id: string }), model } : undefined;
        const landmark = inspect || !!edit?.groups?.[model] || (!!guide.id && authored.has(guide.id)) || species === 'weeping' || landmarks.some(prop =>
          Math.abs(prop.distance - guide.distance) < 18 && Math.abs(prop.lateral - guide.lateral) < 11);
        const kind = landmark ? baseKind : localTree(baseKind, themeId, seed, patch);
        const entry: Plant = { x: p.x, y: p.y + guide.height, z: p.z, kind, seed, height: guide.scale,
          yaw: guide.angle, source, distant: model.endsWith('-lod') };
        if (!landmark) {
          // A seeded clearing pattern opens gaps in otherwise even rows. The denser bands grow an understory
          // sampled from the same bank mesh, so the foliage stays planted on steep or split road profiles.
          if (patch < .22 && hash(seed + 19.4) < .29) continue;
          entry.height *= .86 + .25 * hash(seed + 12.71) + patch * .08;
          entry.yaw = (entry.yaw ?? 0) + (hash(seed + 3) - .5) * .7;
          const shift = (hash(seed + 18) - .5) * 2.3;
          const nx = entry.x + road.right.x * shift;
          const nz = entry.z + road.right.z * shift;
          const support = groundAt(nx, entry.y, nz);
          if (support !== undefined && Math.abs(support - entry.y) < .75) {
            entry.x = nx;
            entry.y = support;
            entry.z = nz;
          }
          if (cover?.length && entry.height >= 5 && patch > .41 && hash(seed + 9.2) < .34) {
            const scatter = 1.4 + hash(seed + 61) * 2.8;
            const along = (hash(seed + 1.7) - .5) * 2.4;
            const x = entry.x - Math.sign(guide.lateral) * road.right.x * scatter + road.forward.x * along;
            const z = entry.z - Math.sign(guide.lateral) * road.right.z * scatter + road.forward.z * along;
            const base = groundAt(x, entry.y, z);
            const key = `${Math.floor(x / 2.8)},${Math.floor(z / 2.8)}`;
            if (base !== undefined && Math.abs(base - entry.y) < 1.4 && !grown.has(key)) {
              const cluster = { x, y: base, z, kind: cover[Math.floor((.54 * patch + .46 * hash(seed + 42)) * cover.length)],
                height: .53 + .99 * hash(seed + 9), seed: seed + 572 };
              if (outsideRoad(cluster)) {
                plant(chunk.detail, cluster);
                grown.add(key);
              }
            }
          }
        }
        if (!outsideRoad(entry)) continue;
        plant(entry.distant ? chunk.group : chunk.detail, entry);
        const crown = blossoms?.[model];
        if (crown !== undefined) {
          (chunk.canopies ??= []).push(entry.x, entry.y + entry.height * crown, entry.z,
            plantWidth(kind, entry.height, entry.seed) * .42, entry.y, guide.distance);
        }
      }
    }
  }
}
