import * as THREE from 'three';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, getRoadSample, overRoad, sceneryPoint } from '../../track';
import { canvasTexture, getRibbon } from '../../world/common';

/** Shared pieces of the loops (R427) and the broken bridges (R428): tubes, points over the road, the signs before them. */
export const TUBE = new THREE.CylinderGeometry(1, 1, 1, 8);
const UP = new THREE.Vector3(0, 1, 0);

export function tube(a: THREE.Vector3, b: THREE.Vector3, radius: number): THREE.Matrix4 {
  const axis = b.clone().sub(a), length = Math.max(1e-3, axis.length());
  return new THREE.Matrix4().compose(a.clone().lerp(b, .5), new THREE.Quaternion().setFromUnitVectors(UP, axis.divideScalar(length)),
    new THREE.Vector3(radius, length, radius));
}

/** Point `offset` beside the centre line (positive: screen-left) and `height` over the road there. */
export function beside(distance: number, offset: number, height: number): THREE.Vector3 {
  const sample = getRoadSample(distance);
  return overRoad(sample, sceneryPoint(sample, offset), height);
}

/** Arrows that run to the end of the strip, painted (`glow` false) or as light. */
export function arrowArt(ground: string, colours: readonly [string, string], glow: boolean): THREE.CanvasTexture {
  return canvasTexture(256, 1024, ctx => {
    ctx.fillStyle = glow ? '#000000' : ground;
    ctx.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 8; i++) {
      const y = 1024 - i * 128;
      ctx.fillStyle = colours[i % 2];
      ctx.beginPath();
      ctx.moveTo(18, y - 6); ctx.lineTo(128, y - 74); ctx.lineTo(238, y - 6);
      ctx.lineTo(238, y - 52); ctx.lineTo(128, y - 120); ctx.lineTo(18, y - 52);
      ctx.closePath();
      ctx.fill();
    }
  });
}

/** A painted strip of road, its picture laid once from `from` to `to`, `half` metres to each side. */
export function paintedStrip(from: number, to: number, height: number, half = ROAD_HALF_WIDTH - .12, step = 1): THREE.BufferGeometry {
  const strip = getRibbon(from, to, -half, half, height, step), uv = strip.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 7 + half) / (2 * half), (uv.getY(i) * 7 - from) / (to - from));
  return strip;
}

/** A gantry over the road with what is coming and the speed it asks for. */
export function speedGantry(distance: number, word: string, kmh: number, accent: string, steel: THREE.Material): THREE.Group {
  const gantry = new THREE.Group();
  gantry.name = 'Stunt speed gantry';
  const sample = getRoadSample(distance), half = RAIL_OFFSET + 1.9, top = 9.4;
  const legs: THREE.Matrix4[] = [];
  const at = (offset: number, height: number) => beside(distance, offset, height);
  for (const side of [-1, 1]) legs.push(tube(at(side * half, -2.6), at(side * half, top + 1.6), .26), tube(at(side * half, -1.1), at(side * (RAIL_OFFSET + .4), -1.1), .2));
  for (const height of [top - 1.7, top + 1.6]) legs.push(tube(at(-half, height), at(half, height), .17));
  const frame = new THREE.InstancedMesh(TUBE, steel, legs.length);
  legs.forEach((matrix, i) => frame.setMatrixAt(i, matrix));
  frame.computeBoundingSphere();
  frame.name = 'Stunt gantry frame';
  const art = canvasTexture(1024, 192, ctx => {
    ctx.fillStyle = '#0b1020';
    ctx.fillRect(0, 0, 1024, 192);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 1024, 12);
    ctx.fillRect(0, 180, 1024, 12);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 118px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(word, 330, 100, 400);
    ctx.fillStyle = '#ffd84a';
    ctx.fillText(`${kmh}`, 660, 100, 260);
    ctx.font = 'italic 900 52px "Arial Black", Arial, sans-serif';
    ctx.fillText('KM/H', 868, 118, 170);
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 3.225), new THREE.MeshBasicMaterial({ map: art, color: '#e8e8e8' }));
  board.position.copy(at(0, top));
  board.rotation.set(0, sample.heading + Math.PI, 0);
  board.name = 'Stunt gantry board';
  const back = new THREE.Mesh(new THREE.BoxGeometry(17.5, 3.5, .3), steel);
  back.position.copy(board.position).addScaledVector(new THREE.Vector3(Math.sin(sample.heading), 0, Math.cos(sample.heading)), .2);
  back.rotation.set(0, sample.heading, 0);
  back.name = 'Stunt gantry back';
  gantry.add(frame, board, back);
  return gantry;
}
