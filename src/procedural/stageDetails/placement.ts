import * as THREE from 'three';
import type { CircuitConfig, CircuitId } from '../../circuits';
import { getRoadSample, sceneryPoint } from '../../track';
import type { RoadClearance } from '../../world/clearance';
import { hash, isCleared, type Chunk } from '../../world/common';
import { ROADBED_SURFACE } from '../../world/trackAudit';
import { sceneryRecipe } from '../sceneryRecipes';
import { acousticScreen } from './acousticScreen';
import { createDetailBatch } from './batch';
import { distancePost } from './distancePost';
import { drainageGrate } from './drainageGrate';
import { freightStack } from './freightStack';
import { marshalPost } from './marshalPost';
import { navigationBeacon } from './navigationBeacon';
import { railSignal } from './railSignal';
import { scenicLookout } from './scenicLookout';
import { serviceCabinet } from './serviceCabinet';
import { stoneRetainingWall } from './stoneRetainingWall';
import { tunnelSafetyPanel } from './tunnelSafetyPanel';

const generators = { acousticScreen, distancePost, drainageGrate, freightStack, marshalPost, navigationBeacon,
  railSignal, scenicLookout, serviceCabinet, stoneRetainingWall, tunnelSafetyPanel };
type Detail = keyof typeof generators;

const urban: readonly Detail[] = ['acousticScreen', 'serviceCabinet', 'drainageGrate'];
const mountain: readonly Detail[] = ['stoneRetainingWall', 'scenicLookout', 'drainageGrate'];
const coast: readonly Detail[] = ['scenicLookout', 'navigationBeacon', 'stoneRetainingWall'];
const raceway: readonly Detail[] = ['marshalPost', 'serviceCabinet', 'drainageGrate'];
const port: readonly Detail[] = ['freightStack', 'navigationBeacon', 'serviceCabinet'];

const byCircuit: Record<CircuitId, readonly Detail[]> = {
  coast, touge: mountain, sakura: mountain, kurotake: mountain, yukimine: mountain, valbrume: mountain, shiosai: coast,
  miami: ['navigationBeacon', 'scenicLookout', 'serviceCabinet', 'drainageGrate'],
  highway: urban, underground: urban, ghostline: ['railSignal', 'serviceCabinet', 'freightStack', 'drainageGrate'],
  'c1-inner': urban, 'kasumi-expressway': urban, 'aonami-crossway': port,
  'forja-solar': [],
  'reino-vulcao': [], 'reino-selva': [], 'reino-nuvens': [], 'reino-gelo': [],
  'anel-ambar': [], 'pico-cobalto': [], 'volta-da-caldera': [],
  'wangan-west': ['navigationBeacon', ...urban], 'yokohane-down': urban, 'hanshin-run': urban,
  'autumn-ring-mini': raceway, 'nurburgring-gp': raceway, suzuka: raceway,
  monaco: ['marshalPost', 'scenicLookout', 'drainageGrate'],
};

const onRoadbed = new Set<Detail>(['distancePost', 'drainageGrate', 'acousticScreen', 'navigationBeacon']);
const supportedBackgrounds = new Set(['venue terrain', 'Autumn Ring meadow', 'Aonami terrain and quays', 'Kasumi street level', 'highway city ground']);

interface GroundMesh { mesh: THREE.Mesh; box: THREE.Box3 }
interface AcceptedDetail { kind: Detail; distance: number; stage: number; column: number; lateral: number; height: number }

/** Keeps the furniture deterministic per stage and anchors it to triangles already rendered by the theme. */
export function createStageDetails(circuit: CircuitConfig, themeId: CircuitId, root: THREE.Group, clearance: RoadClearance | null) {
  const batch = createDetailBatch();
  const coastStages = [coast, mountain, coast, ['navigationBeacon', 'stoneRetainingWall'], coast] as const;
  const { roadHalfWidth, railOffset, shoulderHalfWidth } = circuit.profile;
  const track = circuit.track();
  const waterLevel = circuit.seaLevel ?? (['coast', 'miami', 'monaco', 'aonami-crossway'].includes(themeId) ? 0 : undefined);
  const backgrounds: GroundMesh[] = [];
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const origin = new THREE.Vector3();
  const salt = Array.from(circuit.id).reduce((seed, char) => (seed * 31 + char.charCodeAt(0)) >>> 0, 0) % 7919;

  function groundMesh(mesh: THREE.Mesh): GroundMesh {
    mesh.updateWorldMatrix(true, false);
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    return { mesh, box: mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld) };
  }
  root.traverse(node => {
    if (node instanceof THREE.Mesh && supportedBackgrounds.has(node.name)) backgrounds.push(groundMesh(node));
  });

  function supportAt(grounds: readonly GroundMesh[], x: number, z: number, reference: number, below: number, above: number): number | undefined {
    ray.set(origin.set(x, reference + above, z), down);
    ray.far = above + below;
    let best: number | undefined;
    for (const { mesh, box } of grounds) {
      if (x < box.min.x || x > box.max.x || z < box.min.z || z > box.max.z || box.min.y > origin.y || box.max.y < origin.y - ray.far) continue;
      const hit = ray.intersectObject(mesh, false)[0];
      if (hit && (best === undefined || hit.point.y > best)) best = hit.point.y;
    }
    return best;
  }

  return {
    draw(chunk: Chunk) {
      // Branch connectors already have signs and dividers. Decorate their main sections on each reachable branch.
      if (!byCircuit[themeId].length) return;
      const follow = track;
      const grounds: GroundMesh[] = [...backgrounds];
      const roadbed: GroundMesh[] = [];
      const accepted: AcceptedDetail[] = [];
      chunk.group.traverse(node => {
        if (!(node instanceof THREE.Mesh)) return;
        if (node.name === ROADBED_SURFACE) roadbed.push(groundMesh(node));
        else if (node.geometry.userData.vegetationGround) grounds.push(groundMesh(node));
      });
      const buildings = Object.entries(chunk.placements).flatMap(([model, placements]) => {
        const recipe = sceneryRecipe(model);
        return recipe && recipe.form !== 'rock' ? placements.map(placement => ({ placement, recipe })) : [];
      });
      const maxDistance = circuit.lapLength ?? circuit.profile.length;

      function mount(kind: Detail, distance: number, lateral: number, stage: number): boolean {
        const generator = generators[kind];
        const [w, d, height] = generator.size;
        if (distance - d < chunk.start || distance + d >= chunk.end) return false;
        if (accepted.some(item => Math.abs(item.distance - distance) < d + generators[item.kind].size[1] + 2 &&
          Math.abs(item.lateral - lateral) < w + generators[item.kind].size[0] + .5)) return false;
        const pose = getRoadSample(distance, follow);
        const point = sceneryPoint(pose, lateral);
        const localX = Math.cos(pose.heading), localZ = Math.sin(pose.heading);
        const site = { distance, side: Math.sign(lateral), stage: stage + 1, variation: Math.floor(hash(distance * 2.71 + salt + lateral) * 4),
          accent: circuit.accent, snow: !!circuit.snowfall, foundation: .15 };
        if (kind === 'tunnelSafetyPanel') {
          point.y += themeId === 'underground' ? .91 : .02;
        } else {
          if (circuit.tunnels.some(tunnel => distance >= tunnel.start - d - 24 && distance <= tunnel.end + d + 24) || isCleared(distance, lateral, 0)) return false;
          const outer = !onRoadbed.has(kind);
          if (outer && buildings.some(({ placement: p, recipe }) => {
            const reach = p.scale * (kind === 'marshalPost' ? Math.hypot(recipe.width, recipe.depth) / 2 : .64);
            return Math.abs(p.distance - distance) < d + reach && Math.abs(p.lateral - lateral) < w + reach;
          })) return false;
          const surfaces = outer ? grounds : roadbed;
          const below = outer ? (kind === 'freightStack' ? 15 : 3.6) : 1.05;
          const above = outer ? 3.8 : .45;
          const centre = supportAt(surfaces, point.x, point.z, point.y, below, above);
          if (centre === undefined || outer && waterLevel !== undefined && centre < waterLevel + .35) return false;
          if (kind === 'stoneRetainingWall') {
            const outward = site.side * 2.1;
            const uphill = supportAt(surfaces, point.x + localX * outward, point.z - localZ * outward, point.y, below, above + 1.3);
            if (uphill === undefined || uphill < centre + .23) return false;
          }
          let min = centre, max = centre;
          for (const x of [-w * .8, w * .8]) for (const z of [-d * .81, d * .81]) {
            const y = supportAt(surfaces, point.x + localX * x + localZ * z, point.z - localZ * x + localX * z, point.y, below, above);
            if (y === undefined || outer && waterLevel !== undefined && y < waterLevel + .35) return false;
            min = Math.min(min, y);
            max = Math.max(max, y);
          }
          if (max - min > (kind === 'acousticScreen' ? 1.1 : kind === 'stoneRetainingWall' ? .77 : outer ? .65 : .43)) return false;
          point.y = max;
          site.foundation += max - min;
        }
        const checkWidth = roadHalfWidth + .22;
        // Sample along the length as well as at the centre. Long, narrow objects then fit beside a curved deck.
        for (const z of [-d, -d * .5, 0, d * .5, d]) {
          const x = point.x + localZ * z, along = point.z + localX * z;
          if (clearance?.blocksAtHeight(x, along, w + .13, point.y - site.foundation, point.y + height, checkWidth)) return false;
        }
        batch.draw(generator, point, pose.heading, site);
        accepted.push({ kind, distance, stage: site.stage, column: 0, lateral, height: point.y });
        return true;
      }

      function place(kind: Detail, distance: number, stage: number, side: number): boolean {
        const ghostFreight = themeId === 'ghostline' && kind === 'freightStack';
        if (ghostFreight && circuit.stages[stage]?.id !== 'yard') return false;
        const anchors = kind === 'tunnelSafetyPanel' ? [themeId === 'underground' ? 8.34 : railOffset + .69]
          : kind === 'drainageGrate' ? [Math.max(roadHalfWidth + .59, railOffset - .49)]
          : onRoadbed.has(kind) ? [railOffset + .275, railOffset + .18]
          : ghostFreight ? [50, 54, 47.5]
          : kind === 'freightStack' ? [railOffset + 16, railOffset + 10, railOffset + 27]
          : [Math.max(railOffset, shoulderHalfWidth) + 3.4, railOffset + 6.6, railOffset + 12.5];
        const sides = ghostFreight ? [1] : themeId === 'miami' && kind === 'scenicLookout' ? [-1] : [side, -side];
        return sides.some(sign => anchors.some(anchor => mount(kind, distance, sign * anchor, stage)));
      }

      for (const [stageIndex, stage] of circuit.stages.entries()) {
        const from = Math.max(stage.start + 86, chunk.start + 8);
        const to = Math.min(stage.end - 42, chunk.end - 8, maxDistance - 37);
        if (to <= from) continue;
        const layout = themeId === 'coast' ? coastStages[stageIndex % coastStages.length]
          : themeId === 'aonami-crossway' && stageIndex !== 0 && stageIndex !== 3 ? urban : byCircuit[themeId];
        const section = 210;
        for (let stripe = Math.floor((from - stage.start) / section); stage.start + stripe * section < to; stripe++) {
          const seed = salt + stageIndex * 61.8 + stripe * 25.7;
          const side = hash(seed + 4) < .5 ? -1 : 1;
          const at = stage.start + stripe * section + 96 + Math.floor(hash(seed + 1) * 39);
          if (at >= from && at < to) {
            const tunnel = circuit.tunnels.find(tube => at > tube.start + 30 && at < tube.end - 30);
            if (tunnel) {
              if (!['wangan-west', 'yokohane-down', 'hanshin-run'].includes(themeId)) place('tunnelSafetyPanel', at, stageIndex, side);
            } else {
              const index = (stripe + stageIndex) % layout.length;
              if (!place(layout[index], at, stageIndex, side)) {
                const next = layout[(index + 1) % layout.length];
                if (!place(next, at, stageIndex, -side)) place('navigationBeacon', at, stageIndex, side);
              }
            }
          }
          const marker = at + 35;
          if (marker >= from && marker < to) place('distancePost', marker, stageIndex, -side);
          const drain = at - 39;
          if (drain >= from && drain < to && hash(seed + 17) < .46) place('drainageGrate', drain, stageIndex, side);
        }
      }
      if (accepted.length) {
        chunk.detail.userData.stageDetails = accepted;
        batch.flush(chunk.detail);
      }
    },
    light: batch.light,
    finish: batch.finish,
  };
}
