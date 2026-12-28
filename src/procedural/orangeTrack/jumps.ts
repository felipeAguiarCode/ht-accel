import * as THREE from 'three';
import { RAIL_OFFSET, ROAD_HALF_WIDTH } from '../../track';
import { JUMP_SHAPES, jumpGap, jumpHeight, type Jump } from '../../trackPieces';
import { addInstances, canvasTexture, getRibbon, type Chunk } from '../../world/common';
import { TUBE, beside, tube } from './stuntSigns';

/**
 * What a jump of the toy track looks like (R418). Every lip has a painted red ramp with arrows, a line of light on the
 * edge and two wings that rise along the walls, so it is seen from far. A bridge also has its steel: a truss that fills
 * the gap between the old level of the road and the deck, and two pairs of towers with cables. Nothing crosses over the
 * road: the cars fly there.
 */
export const JUMP_LOOK = {
  ramp: 34, wing: 1.7,
  /** Truss: metres between its posts, how far under the old level of the road its lower beam runs. */
  bay: 8, under: 2.7,
  /** Towers: distances from the lip, height over the deck, offset from the rail line, and the cables on each side. */
  towers: [-28, 46], tower: 13.5, out: 2, cables: [8, 17, 26, 35],
} as const;

const LAMP = new THREE.SphereGeometry(.42, 12, 8);

function rampArt(glow: boolean): THREE.CanvasTexture {
  return canvasTexture(512, 1024, ctx => {
    if (glow) ctx.fillStyle = '#000000';
    else {
      const paint = ctx.createLinearGradient(0, 1024, 0, 0);
      paint.addColorStop(0, '#a3121a');
      paint.addColorStop(1, '#ee2418');
      ctx.fillStyle = paint;
    }
    ctx.fillRect(0, 0, 512, 1024);
    // Arrows that grow and close up toward the lip (the top of the picture).
    let y = 1010;
    for (let i = 0; i < 6; i++) {
      const height = 104 - i * 7, thick = 58 - i * 3;
      ctx.fillStyle = glow ? '#ffb347' : i % 2 ? '#ffffff' : '#ffc21c';
      ctx.beginPath();
      ctx.moveTo(52, y); ctx.lineTo(256, y - height); ctx.lineTo(460, y);
      ctx.lineTo(460, y - thick); ctx.lineTo(256, y - height - thick); ctx.lineTo(52, y - thick);
      ctx.closePath();
      ctx.fill();
      y -= height + thick + 14 - i * 3;
    }
    if (glow) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 14, 1024);
    ctx.fillRect(498, 0, 14, 1024);
  });
}

/** The strip of road from `from` to `to`, its texture laid from the foot of the ramp to the lip. */
function rampStrip(from: number, to: number, foot: number, lip: number, height: number): THREE.BufferGeometry {
  const half = ROAD_HALF_WIDTH - .12;
  const strip = getRibbon(from, to, -half, half, height, 1);
  const uv = strip.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 7 + half) / (2 * half), (uv.getY(i) * 7 - foot) / (lip - foot));
  return strip;
}

/** The two wings on top of the walls: they rise with the ramp and end square at the lip. */
function wings(from: number, to: number, foot: number, lip: number): THREE.BufferGeometry {
  const positions: number[] = [], indices: number[] = [];
  const steps = Math.max(1, Math.ceil((to - from) / 2));
  for (const side of [-1, 1]) {
    const base = positions.length / 3;
    for (let i = 0; i <= steps; i++) {
      const at = from + (to - from) * i / steps, share = THREE.MathUtils.clamp((at - foot) / (lip - foot), 0, 1);
      const top = 1.1 + JUMP_LOOK.wing * share ** 2;
      for (const [offset, height] of [[.2, .9], [.3, top], [.52, top], [.62, .8]]) {
        const point = beside(at, side * (RAIL_OFFSET + offset), height);
        positions.push(point.x, point.y, point.z);
      }
      if (i < steps) for (let k = 0; k < 3; k++) {
        const a = base + i * 4 + k;
        indices.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
      }
    }
    const end = base + steps * 4;
    if (to >= lip) indices.push(end, end + 1, end + 2, end, end + 2, end + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(positions.length / 3 * 2), 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createJumpScenery(jumps: readonly Jump[]) {
  // Cast from the back like every one-sided part: a two-sided shadow is a shader of its own, and the ramps come into
  // the scene during the race (two seconds frozen before the first jump, on a graphics card that never made it).
  const red = new THREE.MeshStandardMaterial({ color: '#e3241a', roughness: .34, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  const steel = new THREE.MeshStandardMaterial({ color: '#39485a', roughness: .5, metalness: .35 });
  const cable = new THREE.MeshStandardMaterial({ color: '#cfd8e0', roughness: .45, metalness: .3 });
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb03a').multiplyScalar(1.5), toneMapped: false });
  let ramp: THREE.MeshStandardMaterial | undefined;
  const named = (mesh: THREE.Object3D | null, name: string) => { if (mesh) mesh.name = name; };

  return (chunk: Chunk, clear: (x: number, z: number, radius: number, minY: number, maxY: number) => boolean): void => {
    const { start, end, group } = chunk;
    const inside = (distance: number) => distance >= start && distance < end;
    const frame: THREE.Matrix4[] = [], towers: THREE.Matrix4[] = [], cables: THREE.Matrix4[] = [], lamps: THREE.Matrix4[] = [];
    for (const { at: lip, kind } of jumps) {
      const foot = lip - JUMP_LOOK.ramp, from = Math.max(start, foot), to = Math.min(end, lip);
      if (from < to) {
        ramp ??= new THREE.MeshStandardMaterial({
          map: rampArt(false), emissiveMap: rampArt(true), emissive: '#ffffff', emissiveIntensity: .55, roughness: .4,
          polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        });
        const paint = new THREE.Mesh(rampStrip(from, to, foot, lip, .024), ramp);
        paint.receiveShadow = true;
        named(paint, 'Jump ramp paint');
        const sides = new THREE.Mesh(wings(from, to, foot, lip), red);
        sides.castShadow = true;
        named(sides, 'Jump ramp wings');
        group.add(paint, sides);
      }
      if (inside(lip - .9)) {
        const edge = new THREE.Mesh(rampStrip(lip - .9, lip - .2, foot, lip, .04), light);
        named(edge, 'Jump lip light');
        group.add(edge);
      }
      if (kind === 'relief') continue;

      // R428: a broken bridge has the same steel on both sides of what is missing.
      const gap = jumpGap(kind), missing = (distance: number) => gap > 0 && distance > lip - 1 && distance < lip + gap + 1;
      const { up, down } = JUMP_SHAPES[kind], { bay, under } = JUMP_LOOK, edge = RAIL_OFFSET + .35;
      const low = (distance: number, side: number) => beside(distance, side * edge, -jumpHeight(kind, distance - lip) - under);
      for (let distance = lip - up; distance < lip + down - bay / 2; distance += bay) {
        if (!inside(distance) || missing(distance) || missing(distance + bay)) continue;
        const next = distance + bay, turn = Math.round((distance - lip + up) / bay) % 2 === 0;
        for (const side of [-1, 1]) {
          const a = low(distance, side), b = low(next, side);
          const c = beside(distance, side * edge, -1), d = beside(next, side * edge, -1);
          frame.push(tube(a, b, .2), tube(a, c, .13), turn ? tube(a, d, .1) : tube(c, b, .1));
        }
        frame.push(tube(low(distance, -1), low(distance, 1), .14), tube(low(distance, turn ? -1 : 1), low(next, turn ? 1 : -1), .09));
      }
      for (const place of gap ? [JUMP_LOOK.towers[0], gap + 30] : JUMP_LOOK.towers) {
        const distance = lip + place, drop = jumpHeight(kind, place) + under + .6;
        if (!inside(distance)) continue;
        for (const side of [-1, 1]) {
          const base = beside(distance, side * (RAIL_OFFSET + JUMP_LOOK.out), -drop);
          const top = beside(distance, side * (RAIL_OFFSET + JUMP_LOOK.out + 1.1), JUMP_LOOK.tower);
          if (!clear(base.x, base.z, .9, base.y, top.y)) continue;
          towers.push(tube(base, top, .4), tube(low(distance, side), base.clone().setY(low(distance, side).y), .22));
          lamps.push(new THREE.Matrix4().setPosition(top.x, top.y + .35, top.z));
          for (const reach of JUMP_LOOK.cables) for (const way of [-1, 1]) {
            if (missing(distance + way * reach)) {
              // Cut loose: it hangs from the tower.
              const from = top.clone().lerp(base, .02 + .012 * reach / 8), knee = beside(distance + way * (3 + reach * .16), side * (RAIL_OFFSET + 2.4), 6 - reach * .1);
              cables.push(tube(from, knee, .05), tube(knee, knee.clone().setY(knee.y - 7 - reach * .2), .05));
              continue;
            }
            cables.push(tube(top.clone().lerp(base, .02 + .012 * reach / 8), beside(distance + way * reach, side * (RAIL_OFFSET + .6), .8), .05));
          }
        }
      }
    }
    named(addInstances(group, TUBE, steel, frame, true), 'Jump bridge truss');
    named(addInstances(group, TUBE, red, towers, true), 'Jump bridge towers');
    named(addInstances(group, TUBE, cable, cables), 'Jump bridge cables');
    named(addInstances(group, LAMP, light, lamps), 'Jump bridge lamps');
  };
}
