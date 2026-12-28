import * as THREE from 'three';
import { RAIL_OFFSET, ROSSO_TRACK, getRoadSample, onTrack, sceneryPoint } from '../../track';
import { across, type LoopSpan } from '../../stunts';
import { loopKmh } from '../../physics/loop';
import { addInstances, type Chunk } from '../../world/common';
import { TUBE, arrowArt, beside, paintedStrip, speedGantry, tube } from './stuntSigns';

/**
 * What holds a loop up and shows it from far (R427): steel ribs and chords round the outside of the deck, a pair
 * of legs that lean on each side of it, a platform under it, a line of light along both walls and bulbs round the rim; before it, arrows of
 * light on the road and a gantry with the speed it asks for.
 */
export const LOOP_LOOK = {
  rib: 6, out: 1.15, under: 2.5,
  /** Arrows on the run-up and the gantry (m before the entry). */
  arrows: 66, gantry: 118,
  /** The platform under the loop (m under the road), and how far its columns go down. */
  platform: 5.2, column: 190,
} as const;

const BULB = new THREE.SphereGeometry(.24, 8, 6);
const COLUMN = new THREE.CylinderGeometry(1, 1.12, 1, 14);

type Clear = (x: number, z: number, radius: number, minY: number, maxY: number) => boolean;

export function createLoopScenery(loops: readonly LoopSpan[], accent: string) {
  const steel = new THREE.MeshStandardMaterial({ color: '#2f6fd0', roughness: .42, metalness: .35 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b3444', roughness: .6, metalness: .3 });
  const neon = new THREE.MeshBasicMaterial({ color: new THREE.Color(accent).lerp(new THREE.Color('#ffffff'), .25).multiplyScalar(1.45), toneMapped: false });
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc65a').multiplyScalar(1.5), toneMapped: false });
  let arrows: THREE.MeshStandardMaterial | undefined;

  /** Every loop stands whole in the chunk it begins in. */
  return ({ start, end, group }: Chunk, clear: Clear): void => {
    for (const loop of loops) {
      if (loop.start - LOOP_LOOK.gantry >= start && loop.start - LOOP_LOOK.gantry < end) group.add(speedGantry(loop.start - LOOP_LOOK.gantry, 'LOOP', loopKmh(loop), accent, dark));
      const from = Math.max(start, loop.start - LOOP_LOOK.arrows), to = Math.min(end, loop.start - 1);
      if (from < to) {
        arrows ??= new THREE.MeshStandardMaterial({ map: arrowArt('#10214a', ['#ffffff', '#4fdcff'], false), emissiveMap: arrowArt('', ['#bfefff', '#25b7ff'], true), emissive: '#ffffff', emissiveIntensity: .7,
          roughness: .45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        const paint = new THREE.Mesh(paintedStrip(from, to, .024, 5.2), arrows);
        // The picture runs over the whole strip even when two chunks share it.
        const uv = paint.geometry.getAttribute('uv'), whole = LOOP_LOOK.arrows - 1;
        for (let i = 0; i < uv.count; i++) uv.setY(i, (from + uv.getY(i) * (to - from) - (loop.start - LOOP_LOOK.arrows)) / whole);
        paint.receiveShadow = true;
        paint.name = 'Loop run-up arrows';
        group.add(paint);
      }
      if (loop.start >= start && loop.start < end) stand(group, loop, clear);
    }
  };

  function stand(group: THREE.Group, loop: LoopSpan, clear: Clear): void {
    const length = loop.end - loop.start, { rib, out, under } = LOOP_LOOK, edge = RAIL_OFFSET + out;
    const frame: THREE.Matrix4[] = [], bulbs: THREE.Matrix4[] = [], legs: THREE.Matrix4[] = [], columns: THREE.Matrix4[] = [];
    const count = Math.round(length * .86 / rib), first = length * .07;
    const at = (index: number, offset: number, height: number) => beside(loop.start + first + (length - 2 * first) * index / count, offset, height);
    for (let i = 0; i <= count; i++) {
      frame.push(tube(at(i, -edge, .8), at(i, -edge, -under), .17), tube(at(i, edge, .8), at(i, edge, -under), .17), tube(at(i, -edge, -under), at(i, edge, -under), .21));
      if (i === count) continue;
      for (const side of [-1, 1]) frame.push(tube(at(i, side * edge, -under), at(i + 1, side * edge, -under), .3));
      frame.push(tube(at(i, i % 2 ? -edge : edge, -under), at(i + 1, i % 2 ? edge : -edge, -under), .11));
    }
    const lamps = Math.round(length / 3);
    for (let i = 0; i <= lamps; i++) for (const side of [-1, 1]) bulbs.push(new THREE.Matrix4().setPosition(beside(loop.start + length * i / lamps, side * (RAIL_OFFSET + .74), .35)));
    // The line of light along the top of both walls.
    for (const side of [-1, 1]) {
      const points = Array.from({ length: Math.ceil(length / 1.6) + 1 }, (_, i, { length: n } = { length: Math.ceil(length / 1.6) + 1 }) => beside(loop.start + length * i / (n - 1), side * (RAIL_OFFSET + .4), 1.27));
      const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 2, .1, 6), neon);
      line.name = 'Loop light line';
      group.add(line);
    }

    // The ground plan: metres ahead of the entry and beside its line (the ground itself steps aside with the road).
    const plan = (ahead: number, offset: number, height: number) => onTrack(ROSSO_TRACK.ground, () => {
      const share = Math.max(0, Math.min(1, ahead / loop.step)), sample = getRoadSample(loop.start + share * length);
      const point = sceneryPoint(sample, offset + across(loop, share * length).aside).addScaledVector(sample.forward, ahead - share * loop.step);
      point.y += height;
      return point;
    });
    // Scenery laterals grow to the left, the side of a loop to the right.
    const away = loop.side, wide = -loop.side * loop.shift;
    const mid = loop.step / 2, floor = -LOOP_LOOK.platform;
    // Two buttresses lean on the outside of the loop, past its widest points: nothing stands in the middle of the view.
    const outside = (share: number, offset: number) => beside(loop.start + length * share, offset, -under);
    for (const [foot, offset, low, high] of [[mid + 37, 0, .33, .425], [mid - 37, wide, .67, .575]] as const) {
      const pair = [-1, 1].map(side => {
        const base = plan(foot, offset + side * 7.4, floor), tip = outside(high, side * edge * .8), knee = outside(low, side * edge * .8);
        legs.push(tube(base, tip, .5), tube(base.clone().lerp(tip, .5), knee, .3), tube(base.clone().lerp(tip, .22), outside(low * (low < .5 ? .82 : 1) + (low < .5 ? 0 : .06), side * edge * .8), .26));
        return { base, tip };
      });
      for (let k = 0; k < 4; k++) {
        const [a, b] = pair, at = (leg: typeof a, share: number) => leg.base.clone().lerp(leg.tip, share), from = k / 4, to = (k + 1) / 4;
        legs.push(tube(at(a, to), at(b, to), .2), tube(at(k % 2 ? a : b, from), at(k % 2 ? b : a, to), .15));
      }
    }
    // The platform: beams under both roads, on columns.
    const sides = [away * 18.5, away * 11.5, wide - away * 11.5, wide - away * 18.5];
    for (const offset of sides) legs.push(tube(plan(-16, offset, floor), plan(loop.step + 16, offset, floor), .55));
    for (let ahead = -14; ahead <= loop.step + 14.1; ahead += (loop.step + 28) / 6) legs.push(tube(plan(ahead, sides[0], floor - .5), plan(ahead, sides[3], floor - .5), .4));
    for (const ahead of [-8, loop.step + 8]) for (const offset of [away * 15, wide - away * 15]) {
      const head = plan(ahead, offset, floor);
      if (!clear(head.x, head.z, 1.7, head.y - LOOP_LOOK.column, head.y - 1)) continue;
      columns.push(new THREE.Matrix4().makeScale(1.5, LOOP_LOOK.column, 1.5).setPosition(head.x, head.y - LOOP_LOOK.column / 2, head.z));
    }
    for (const [mesh, name] of [[addInstances(group, TUBE, steel, frame, true), 'Loop frame'], [addInstances(group, TUBE, dark, legs, true), 'Loop legs'],
      [addInstances(group, COLUMN, dark, columns), 'Loop columns'], [addInstances(group, BULB, bulb, bulbs), 'Loop bulbs']] as const) if (mesh) mesh.name = name;
  }
}
