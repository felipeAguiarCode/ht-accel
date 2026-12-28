import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAIL_OFFSET, ROAD_HALF_WIDTH } from '../../track';
import { WALL_PROFILE } from '../orangeTrack/deck';
import type { FinishId } from '../orangeTrack/livery';
import { mouldGrain, mouldedMaterial, mouldedUniforms, UNDERSIDE, type MouldedUniforms } from '../orangeTrack/surface';

/** One section of a track that nobody drives on: a point, the way up and the way to the right. */
export interface Frame { position: THREE.Vector3; up: THREE.Vector3; right: THREE.Vector3 }

const PIECE = 76;
const point = new THREE.Vector3();

/** Tracks that cross the scenery (R403): the same moulded plastic as the course, in loops and spirals of their own. */
export function createShowTracks() {
  const finishes: FinishId[] = [], solid: THREE.BufferGeometry[] = [], clear: THREE.BufferGeometry[] = [];
  let made: MouldedUniforms | undefined;
  const wall = WALL_PROFILE.filter((_, index) => index % 3 === 0 || index === WALL_PROFILE.length - 1);
  let run = -.42;
  const walls = wall.map(([x, y], index) => { if (index) run += Math.hypot(x - wall[index - 1][0], y - wall[index - 1][1]); return [RAIL_OFFSET + x, y, RAIL_OFFSET + run] as const; });
  const under = RAIL_OFFSET + UNDERSIDE + 1;
  // Offset, height and where the surface shader reads it: left wall, deck, right wall, then the hull.
  const section: readonly (readonly [number, number, number])[] = [
    ...walls.map(([x, y, across]) => [-x, y, -across] as const).reverse(), [-ROAD_HALF_WIDTH, 0, -ROAD_HALF_WIDTH], [0, 0, 0], [ROAD_HALF_WIDTH, 0, ROAD_HALF_WIDTH], ...walls,
  ];
  const hull: readonly (readonly [number, number, number])[] = [[RAIL_OFFSET + .56, .2, under], [RAIL_OFFSET + .5, -1.1, under], [-RAIL_OFFSET - .5, -1.1, under], [-RAIL_OFFSET - .56, .2, under]];
  return {
    /** Lays a track through the frames; `colours` repeats piece by piece. Parts where `keep` says no are left out. */
    add(frames: readonly Frame[], colours: readonly FinishId[], options: { keep?(frame: Frame): boolean; clear?: boolean } = {}): void {
      let along = finishes.length * PIECE;
      const lengths = frames.map((frame, i) => i ? along += frame.position.distanceTo(frames[i - 1].position) : along);
      const pieces = Math.ceil((along - finishes.length * PIECE) / PIECE) + 1;
      for (let i = 0; i < pieces; i++) finishes.push(colours[Math.floor(i / 2) % colours.length]);
      const kept = frames.map(frame => options.keep?.(frame) ?? true);
      for (const profile of [section, hull]) {
        const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
        frames.forEach(({ position, right, up }, i) => profile.forEach(([x, y, across], column) => {
          point.copy(position).addScaledVector(right, x).addScaledVector(up, y);
          positions.push(point.x, point.y, point.z);
          uvs.push(across / 7, lengths[i] / 7);
          if (i < frames.length - 1 && column < profile.length - 1 && kept[i] && kept[i + 1]) {
            const a = i * profile.length + column, b = a + profile.length;
            indices.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }));
        if (!indices.length) continue;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geometry.setIndex(indices);
        geometry.computeVertexNormals();
        (options.clear ? clear : solid).push(geometry);
      }
    },
    /** Draws everything laid so far. */
    finish(root: THREE.Group): void {
      if (!finishes.length) return;
      made = mouldedUniforms({ piece: PIECE, first: 0, finishes, warning: finishes.map(() => false) }, ROAD_HALF_WIDTH, RAIL_OFFSET, { length: 5e5 });
      for (const [list, options] of [[solid, {}], [clear, { transparent: true, opacity: .74 }]] as const) {
        for (const geometry of list.length ? [mergeGeometries(list)] : []) {
          geometry.name = 'Show tracks';
          const mesh = new THREE.Mesh(geometry, mouldedMaterial(made, { map: mouldGrain(), side: THREE.DoubleSide, ...options }));
          mesh.name = list === clear ? 'Clear blue show track' : 'Show tracks';
          root.add(mesh);
        }
        list.forEach(geometry => geometry.dispose());
      }
    },
    setGlow(value: number) { if (made) made.deckGlow.value = value; },
    dispose() { made?.deckLivery.value.dispose(); },
  };
}

/** Frames of a flat-to-banked track through control points; the bank follows its bends. */
export function pathFrames(points: readonly THREE.Vector3[], options: { bank?: number; step?: number; closed?: boolean } = {}): Frame[] {
  const { bank = 9, step = 9, closed = false } = options;
  const curve = new THREE.CatmullRomCurve3([...points], closed, 'centripetal');
  const count = Math.max(8, Math.round(curve.getLength() / step));
  const places = curve.getSpacedPoints(count);
  const flat = (i: number) => { const a = places[Math.max(0, i - 1)], b = places[Math.min(count, i + 1)]; return new THREE.Vector2(b.x - a.x, b.z - a.z).normalize(); };
  return places.map((position, i) => {
    const forward = new THREE.Vector3().subVectors(places[Math.min(count, i + 1)], places[Math.max(0, i - 1)]).normalize();
    const a = flat(Math.max(1, i - 2)), b = flat(Math.min(count - 1, i + 2));
    const bend = Math.asin(THREE.MathUtils.clamp(a.x * b.y - a.y * b.x, -1, 1)) / (4 * step);
    const level = new THREE.Vector3(-forward.z, 0, forward.x).normalize();
    const lean = Math.atan(THREE.MathUtils.clamp(bend * bank * 6, -.62, .62));
    const right = level.applyAxisAngle(forward, -lean);
    return { position, right, up: new THREE.Vector3().crossVectors(right, forward).normalize() };
  });
}

/** A vertical loop: a run up to it, one turn that steps aside so that it does not cross itself, and the run out. */
export function loopFrames(base: THREE.Vector3, heading: number, radius: number, run: number, aside = 22): Frame[] {
  const forward = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)), right = new THREE.Vector3(-forward.z, 0, forward.x), up = new THREE.Vector3(0, 1, 0);
  const frames: Frame[] = [];
  const put = (along: number, side: number, y: number, angle: number) => frames.push({
    position: base.clone().addScaledVector(forward, along).addScaledVector(right, side).addScaledVector(up, y),
    right: right.clone(), up: up.clone().multiplyScalar(Math.cos(angle)).addScaledVector(forward, -Math.sin(angle)),
  });
  for (let i = 0; i < 12; i++) put(-run + run * i / 12, -aside / 2, 0, 0);
  const turns = 72;
  for (let i = 0; i <= turns; i++) {
    const angle = i / turns * Math.PI * 2;
    // A teardrop: tighter at the top than at the foot, as a real loop is.
    const r = radius * (1 + .16 * Math.cos(angle));
    put(Math.sin(angle) * r, (i / turns - .5) * aside, radius * 1.16 - Math.cos(angle) * r, angle);
  }
  for (let i = 1; i <= 12; i++) put(run * i / 12, aside / 2, 0, 0);
  return frames;
}
