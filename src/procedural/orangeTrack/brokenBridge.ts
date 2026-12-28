import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAIL_OFFSET, ROAD_HALF_WIDTH } from '../../track';
import type { GapSpan } from '../../stunts';
import { BROKEN_KMH } from '../../trackPieces';
import { addInstances, canvasTexture, hash, type Chunk } from '../../world/common';
import { TUBE, beside, paintedStrip, speedGantry, tube } from './stuntSigns';

/**
 * What is left of the deck on both sides of a broken bridge (R428): slabs torn at different lengths, bent rods, walls
 * that hang over the drop, cables cut loose from their towers, and the stump of the pier that fell. The far edge has a
 * striped band and a line of light: where to land, seen from the lip.
 */
const SLAB = { thick: .62, longest: 4.6 } as const;
const STUMP = new THREE.CylinderGeometry(1, 1.15, 1, 9);

function hazardArt(): THREE.CanvasTexture {
  return canvasTexture(1024, 128, ctx => {
    ctx.fillStyle = '#ffcf1f';
    ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = '#17181c';
    for (let x = -128; x < 1024; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 128); ctx.lineTo(x + 128, 0); ctx.lineTo(x + 192, 0); ctx.lineTo(x + 64, 128);
      ctx.closePath();
      ctx.fill();
    }
  });
}

/** A slab from the edge out over the drop: `out` +1 toward higher distances. Narrower, thinner and lower at its end. */
function slab(edge: number, out: 1 | -1, left: number, right: number, reach: number, seed: number): THREE.BufferGeometry {
  const sag = .06 + .16 * hash(seed + 3), dropLeft = .4 * hash(seed + 5), dropRight = .4 * hash(seed + 6), tip = SLAB.thick * (.35 + .4 * hash(seed + 7));
  const pinch = (right - left) * .28 * hash(seed + 11), slant = (hash(seed + 13) - .5) * reach * .7;
  const corner = (offset: number, along: number, height: number) => beside(edge, offset, height).add(ahead(edge, out * along));
  const p = [
    corner(left, 0, -.02), corner(right, 0, -.02), corner(right - pinch, reach + slant, -.02 - sag * reach - dropRight), corner(left + pinch * .6, reach - slant, -.02 - sag * reach - dropLeft),
    corner(left, 0, -SLAB.thick), corner(right, 0, -SLAB.thick), corner(right - pinch, reach * .8 + slant, -sag * reach - dropRight - tip), corner(left + pinch * .6, reach * .8 - slant, -sag * reach - dropLeft - tip),
  ];
  const faces = [[0, 1, 2, 3], [7, 6, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [2, 1, 5, 6], [1, 0, 4, 5]];
  const positions = faces.flatMap(([a, b, c, d]) => [a, b, c, a, c, d]).flatMap(index => p[index].toArray());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** A step along the road at the edge of the gap, level with it. */
function ahead(distance: number, metres: number): THREE.Vector3 {
  return beside(distance + .5, 0, 0).sub(beside(distance - .5, 0, 0)).normalize().multiplyScalar(metres);
}

export function createBrokenBridges(gaps: readonly GapSpan[], accent: string) {
  // Torn faces are seen from every side; the shadow comes from the back like every other part.
  const torn = new THREE.MeshStandardMaterial({ color: '#77706a', roughness: .95, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  const rust = new THREE.MeshStandardMaterial({ color: '#8a4526', roughness: .8, metalness: .3 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b3444', roughness: .6, metalness: .3 });
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3b22').multiplyScalar(1.5), toneMapped: false });
  let hazard: THREE.MeshStandardMaterial | undefined;

  return ({ start, end, group }: Chunk): void => {
    const inside = (distance: number) => distance >= start && distance < end;
    for (const gap of gaps) {
      const sign = gap.start - 190;
      if (inside(sign)) group.add(speedGantry(sign, 'JUMP', BROKEN_KMH, accent, dark));
      const slabs: THREE.BufferGeometry[] = [], rods: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [];
      for (const [edge, out] of [[gap.start, 1], [gap.end, -1]] as const) {
        if (!inside(edge - (out > 0 ? .01 : 0))) continue;
        const width = RAIL_OFFSET + .5;
        let left = -width;
        for (let i = 0; left < width - .2; i++) {
          const seed = edge * .37 + i * 17 + out, right = Math.min(width, left + 1.1 + 1.5 * hash(seed));
          slabs.push(slab(edge, out, left, right, .7 + (SLAB.longest - .7) * hash(seed + 1) ** 1.5, seed));
          for (let k = 0; k < 2; k++) {
            // Rods: out of the slab, then bent down by what fell.
            const offset = left + (right - left) * hash(seed + 19 + k), reach = 2.4 + 3.4 * hash(seed + 23 + k), drop = 1 + 2.6 * hash(seed + 29 + k);
            const a = beside(edge, offset, -.36), b = a.clone().add(ahead(edge, out * reach)), c = b.clone().add(ahead(edge, out * reach * .3));
            b.y -= .3 * drop; c.y -= 1.4 * drop;
            rods.push(tube(a, b, .055), tube(b, c, .055));
          }
          left = right;
        }
        // The two walls, torn off lower down and leaning out.
        for (const side of [-1, 1]) {
          const seed = edge + side * 31, reach = 3.4 + 3 * hash(seed);
          slabs.push(slab(edge, out, side * RAIL_OFFSET + .18 * side - .3, side * RAIL_OFFSET + .18 * side + .3, reach, seed));
          const foot = beside(edge, side * (RAIL_OFFSET + .35), 1), tip = beside(edge, side * (RAIL_OFFSET + 1.9), -.9).add(ahead(edge, out * reach));
          rods.push(tube(foot, tip, .17), tube(beside(edge, side * (RAIL_OFFSET + .3), .45), tip.clone().setY(tip.y - 1.1), .12));
        }
      }
      if (inside(gap.end)) {
        hazard ??= new THREE.MeshStandardMaterial({ map: hazardArt(), emissive: '#ffcf1f', emissiveIntensity: .12, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        const band = new THREE.Mesh(paintedStrip(gap.end + .5, Math.min(end, gap.end + 4), .024), hazard);
        band.receiveShadow = true;
        band.name = 'Landing edge stripes';
        const line = new THREE.Mesh(paintedStrip(gap.end + .05, gap.end + .45, .03, ROAD_HALF_WIDTH), light);
        line.name = 'Landing edge light';
        group.add(band, line);
      }
      const middle = (gap.start + gap.end) / 2;
      if (inside(middle)) for (const [along, offset] of [[-9, -4.5], [7, 4.2]]) {
        // What is left of the pier, far under the flight.
        const top = beside(middle + along, offset, -24 - 7 * hash(middle + along));
        stumps.push(new THREE.Matrix4().makeRotationZ((hash(along + 2) - .5) * .05).scale(new THREE.Vector3(1.9, 150, 1.9)).setPosition(top.x, top.y - 75, top.z));
        for (let k = 0; k < 7; k++) {
          const turn = k / 7 * Math.PI * 2, a = top.clone().add(new THREE.Vector3(Math.cos(turn) * 1.4, -.5, Math.sin(turn) * 1.4));
          rods.push(tube(a, a.clone().add(new THREE.Vector3(Math.cos(turn) * (.4 + hash(k + along)), 2 + 2.4 * hash(k * 3 + along), Math.sin(turn) * .8)), .07));
        }
      }
      if (slabs.length) {
        const mesh = new THREE.Mesh(mergeGeometries(slabs), torn);
        slabs.forEach(part => part.dispose());
        mesh.name = 'Broken deck edge';
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
      for (const [mesh, name] of [[addInstances(group, TUBE, rust, rods), 'Bent rods'], [addInstances(group, STUMP, torn, stumps), 'Fallen pier']] as const) if (mesh) mesh.name = name;
    }
  };
}
