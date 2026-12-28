import * as THREE from 'three';
import { RAIL_OFFSET, ROSSO_TRACK, getRoadSample, roadPoint } from '../../track';
import { hasDeck } from '../../stunts';
import { addInstances, getRoadClearance, hash, UP, type Chunk, type Materials } from '../../world/common';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 10);
const axis = new THREE.Vector3(), middle = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3();

/** A box or tube from one point to another. */
export function strut(a: THREE.Vector3, b: THREE.Vector3, width: number, depth = width): THREE.Matrix4 {
  axis.subVectors(b, a);
  const length = Math.max(.001, axis.length());
  return new THREE.Matrix4().compose(middle.copy(a).lerp(b, .5), turn.setFromUnitVectors(UP, axis.divideScalar(length)), size.set(width, length, depth));
}

export const mastMaterials = (pole: string, collar: string): Materials => ({
  kingdomPole: new THREE.MeshStandardMaterial({ color: pole, roughness: .5, metalness: .35 }),
  kingdomCollar: new THREE.MeshStandardMaterial({ color: collar, roughness: .45, metalness: .2 }),
});

/**
 * Thin posts that carry the course (R403): each stands beside the track, taller than it, and holds it by a clamp in a
 * cross, with collars around the post. `ground` gives the foot; a post that would cross another level is left out.
 */
export function addMasts(chunk: Chunk, materials: Materials, ground: (x: number, z: number) => number, options: { pitch: number; above?: number; radius?: number }): void {
  const { pitch, above = 7, radius = .52 } = options;
  const poles: THREE.Matrix4[] = [], collars: THREE.Matrix4[] = [], clamps: THREE.Matrix4[] = [];
  const clearance = getRoadClearance();
  for (let index = Math.ceil((chunk.start - pitch * .4) / pitch); index * pitch + pitch * .4 < chunk.end; index++) {
    const s = index * pitch + pitch * .4;
    if (s < chunk.start || !hasDeck(ROSSO_TRACK, s, 7)) continue;
    const sample = getRoadSample(s);
    for (const side of index % 3 === 0 ? [-1, 1] : [index % 2 ? 1 : -1]) {
      const at = roadPoint(sample, side * (RAIL_OFFSET + 2.5)), foot = ground(at.x, at.z);
      const deck = at.y, top = deck + above + hash(index * 3.1 + side) * 5;
      if (!Number.isFinite(foot) || foot > deck - 5) continue;
      // Its own deck is beside it; any other level within reach of the post leaves it out.
      const own = clearance?.blocksAtHeight(at.x, at.z, radius + .2, foot, top, RAIL_OFFSET + .9);
      if (own) continue;
      const base = at.clone().setY(foot - 3), tip = at.clone().setY(top);
      poles.push(strut(base, tip, radius));
      for (const height of [deck - 2.1, deck + 1.9, top - .8]) collars.push(new THREE.Matrix4().compose(at.clone().setY(height), new THREE.Quaternion(), new THREE.Vector3(radius * 1.7, .8, radius * 1.7)));
      for (let y = deck - 26; y > foot + 8; y -= 26) collars.push(new THREE.Matrix4().compose(at.clone().setY(y), new THREE.Quaternion(), new THREE.Vector3(radius * 1.45, .5, radius * 1.45)));
      // Under the deck to the middle of the hull, and a cross on the side of the wall.
      const lift = Math.tan(sample.bank ?? 0);
      const beneath = (lateral: number) => roadPoint(sample, lateral).add(new THREE.Vector3(0, -2.0 - Math.abs(lift) * .4, 0));
      clamps.push(strut(at.clone().setY(deck - 2.1), beneath(side * 2.4), .55, .9));
      const joint = roadPoint(sample, side * (RAIL_OFFSET + 1.05)).add(new THREE.Vector3(0, -.35, 0));
      const along = new THREE.Vector3(sample.forward.x, 0, sample.forward.z).normalize();
      for (const cross of [-1, 1]) clamps.push(strut(joint.clone().addScaledVector(along, -1.5).add(new THREE.Vector3(0, -1.25 * cross, 0)), joint.clone().addScaledVector(along, 1.5).add(new THREE.Vector3(0, 1.25 * cross, 0)), .34, .34));
      clamps.push(strut(joint, at.clone().setY(joint.y), .42));
    }
  }
  for (const [mesh, name] of [[addInstances(chunk.group, TUBE, materials.kingdomPole, poles), 'Track masts'],
    [addInstances(chunk.group, TUBE, materials.kingdomCollar, collars), 'Mast collars'], [addInstances(chunk.group, BOX, materials.kingdomCollar, clamps), 'Mast clamps']] as const) if (mesh) mesh.name = name;
}

/** Collects the beams of the white structures of the stadium and draws them in two meshes. */
export function createSteelwork() {
  const beams: THREE.Matrix4[] = [], tubes: THREE.Matrix4[] = [], lamps: THREE.Matrix4[] = [];
  const at = (p: THREE.Vector3, x: number, y: number, z: number) => p.clone().add(new THREE.Vector3(x, y, z));
  /** A square truss between two points: four chords, frames and a cross in every bay. */
  const truss = (a: THREE.Vector3, b: THREE.Vector3, width: number, bay = width * 1.25, chord = width * .09) => {
    const forward = new THREE.Vector3().subVectors(b, a), length = forward.length();
    forward.divideScalar(length);
    const side = Math.abs(forward.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-forward.z, 0, forward.x).normalize();
    const lift = new THREE.Vector3().crossVectors(side, forward).normalize();
    const corner = (t: number, i: number) => a.clone().addScaledVector(forward, t).addScaledVector(side, (i === 0 || i === 3 ? -.5 : .5) * width).addScaledVector(lift, (i < 2 ? -.5 : .5) * width);
    for (let i = 0; i < 4; i++) beams.push(strut(corner(0, i), corner(length, i), chord));
    const bays = Math.max(1, Math.round(length / bay));
    for (let k = 0; k <= bays; k++) {
      const t = length * k / bays;
      for (let i = 0; i < 4; i++) {
        beams.push(strut(corner(t, i), corner(t, (i + 1) % 4), chord * .8));
        if (k < bays) beams.push(strut(corner(t, i), corner(length * (k + 1) / bays, (i + 1) % 4), chord * .55), strut(corner(t, (i + 1) % 4), corner(length * (k + 1) / bays, i), chord * .55));
      }
    }
  };
  return {
    truss,
    /** A giant arch over the course, with rows of floodlights along its top that face both ways. */
    arch(centre: THREE.Vector3, right: THREE.Vector3, span: number, height: number, foot: number, depth = 9): void {
      const forward = new THREE.Vector3(-right.z, 0, right.x), sections = 26;
      const spine = (t: number) => { const angle = Math.PI * t; return centre.clone().addScaledVector(right, -Math.cos(angle) * span / 2).setY(centre.y + Math.sin(angle) ** .8 * height); };
      for (let i = 0; i < sections; i++) {
        const a = spine(i / sections), b = spine((i + 1) / sections);
        const thick = 5.2 + 3.4 * Math.sin(Math.PI * (i + .5) / sections);
        for (const face of [-1, 1]) beams.push(strut(a.clone().addScaledVector(forward, face * depth / 2), b.clone().addScaledVector(forward, face * depth / 2), thick * .55, thick * .55));
        beams.push(strut(a.clone().addScaledVector(forward, -depth / 2), b.clone().addScaledVector(forward, depth / 2), .9), strut(a.clone().addScaledVector(forward, depth / 2), b.clone().addScaledVector(forward, -depth / 2), .9),
          strut(a.clone().addScaledVector(forward, -depth / 2), a.clone().addScaledVector(forward, depth / 2), 1.3));
        if (i > 5 && i < sections - 6) for (const face of [-1, 1]) {
          const lamp = a.clone().addScaledVector(forward, face * (depth / 2 + 2.4)).setY(a.y - 3.5);
          tubes.push(strut(lamp.clone().addScaledVector(forward, -face * 2.2), lamp, 2.0));
          lamps.push(strut(lamp, lamp.clone().addScaledVector(forward, face * .5).add(new THREE.Vector3(0, -.12, 0)), 1.75));
        }
      }
      for (const side of [0, 1]) for (const face of [-1, 1]) {
        const p = spine(side).addScaledVector(forward, face * depth / 2);
        beams.push(strut(at(p, 0, 1, 0), p.clone().setY(foot), 4.6));
      }
    },
    /** A round tower with ring decks. */
    tower(x: number, z: number, radius: number, foot: number, top: number): void {
      tubes.push(strut(new THREE.Vector3(x, foot, z), new THREE.Vector3(x, top, z), radius));
      for (let y = foot + 30; y < top - 8; y += 46) tubes.push(strut(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 3.2, z), radius * 1.22));
      for (const [y, r] of [[top, 1.55], [top + 7, 1.2]] as const) tubes.push(strut(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y + 5.5, z), radius * r));
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2, p = new THREE.Vector3(x + Math.cos(a) * radius * 1.56, top + 2.8, z + Math.sin(a) * radius * 1.56);
        lamps.push(strut(p, p.clone().add(new THREE.Vector3(Math.cos(a) * .5, 0, Math.sin(a) * .5)), 1.6));
      }
      beams.push(strut(new THREE.Vector3(x, top + 10, z), new THREE.Vector3(x, top + 58, z), 1.1));
    },
    finish(root: THREE.Group, materials: Materials): void {
      for (const [mesh, name] of [[addInstances(root, BOX, materials.steelWhite, beams), 'White steelwork'], [addInstances(root, TUBE, materials.steelBlue, tubes), 'Tower and lamp bodies'],
        [addInstances(root, TUBE, materials.floodlight, lamps), 'Floodlights']] as const) if (mesh) mesh.name = name;
    },
  };
}

export const steelMaterials = (): Materials => ({
  steelWhite: new THREE.MeshStandardMaterial({ color: '#eef3f8', roughness: .5, metalness: .1 }),
  steelBlue: new THREE.MeshStandardMaterial({ color: '#6f8fb0', roughness: .55, metalness: .2 }),
  floodlight: new THREE.MeshBasicMaterial({ color: new THREE.Color('#6fc4ff').multiplyScalar(2.1) }),
});
