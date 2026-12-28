import * as THREE from 'three';
import type { CircuitConfig } from '../circuits';
import { DIVIDER_MODEL, expresswayDividers } from '../expresswayDividers';
import { getRoadSample } from '../track';
import { addInstances, canvasTexture, getMatrix, type Chunk, type Materials } from '../world/common';
import type { RoadClearance } from '../world/clearance';
import { directionSign, warningSign } from './roadSigns';

function separatorGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-.5, 0);
  shape.lineTo(.5, 0);
  shape.lineTo(.5, .21);
  shape.lineTo(.28, .46);
  shape.lineTo(.22, 1);
  shape.lineTo(-.22, 1);
  shape.lineTo(-.28, .46);
  shape.lineTo(-.5, .21);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  geometry.translate(0, 0, -.5);
  return geometry;
}

/** Add furniture in suitable stretches. Per-circuit geometry is shared by all sections. */
export function createRoadsideDetails(circuit: CircuitConfig, materials: Materials, clearance: RoadClearance | null,
  roofAt?: (distance: number) => number | null) {
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const plane = new THREE.PlaneGeometry(1, 1);
  const separator = separatorGeometry();
  const { shoulderHalfWidth, roadHalfWidth, railOffset } = circuit.profile;
  const urban = /highway|expressway|wangan|^c1-|yokohane|hanshin|aonami|miami|shiosai|monaco/.test(circuit.id);
  const open = (s: number) => !circuit.tunnels.some(t => s > t.start - 95 && s < t.end + 95);
  const withinRoad = (s: number, x: number, radius: number, height: number) => {
    const sample = getRoadSample(s, circuit.track());
    const point = sample.position.clone().addScaledVector(sample.right, x);
    return clearance?.blocksAtHeight(point.x, point.z, radius, point.y - 1.25, point.y + height, roadHalfWidth + .1);
  };
  const guides = urban && circuit.id !== 'c1-inner' ? circuit.stages.flatMap((stage, index) => {
    const start = Math.max(280, stage.start + 220);
    const at = [start + 310, start + 680, start + 1030].find(s => s < stage.end - 155 && open(s) &&
      Math.abs(circuit.track().curvature(s)) < .003);
    return at === undefined ? [] : [{ at, stage: circuit.stages[index + 1]?.name ?? stage.name }];
  }) : [];
  const dividers = expresswayDividers(circuit);
  const marker = dividers.length ? new THREE.MeshBasicMaterial({
    map: canvasTexture(128, 96, ctx => {
      ctx.fillStyle = '#202123';
      ctx.fillRect(0, 0, 128, 96);
      ctx.strokeStyle = '#ffc950';
      ctx.lineWidth = 14;
      for (let x = -90; x < 150; x += 30) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 95, 96); ctx.stroke();
      }
    }),
  }) : null;

  return {
    draw(chunk: Chunk) {
      const { start, end, group } = chunk;
      const here = (s: number) => s >= start && s < end;
      const box = (s: number, x: number, y: number, w: number, h: number, d: number, angle = 0) =>
        getMatrix(s, -x, y, new THREE.Vector3(w, h, d), angle, circuit.track());
      const structure: THREE.Matrix4[] = [];
      const footing: THREE.Matrix4[] = [];
      for (const guide of guides) {
        if (!here(guide.at)) continue;
        const post = Math.max(shoulderHalfWidth + .85, railOffset + .8);
        if ([-post, post].some(x => withinRoad(guide.at, x, .6, 7.3))) continue;
        for (const x of [-post, post]) {
          structure.push(box(guide.at, x, 2.9, .25, 8.8, .31));
          footing.push(box(guide.at, x, -.18, .62, 2.7, .65));
        }
        structure.push(box(guide.at, 0, 6.88, post * 2.04, .37, .55));
        const width = Math.min(11.2, post * 1.44);
        structure.push(box(guide.at, 0, 6.2, width + .14, 2.52, .15));
        const face = new THREE.MeshBasicMaterial({ map: directionSign(guide.stage.toUpperCase(), 'ROUTE CONTINUES') });
        addInstances(group, plane, face, [box(guide.at - .32, 0, 6.2, width, 2.42, 1, Math.PI)]);
      }
      const concrete: THREE.Matrix4[] = [], markers: THREE.Matrix4[] = [];
      for (const barrier of dividers) {
        for (let s = barrier.start; s < barrier.end; s += 6) {
          const size = Math.min(6, barrier.end - s);
          if (!here(s + size / 2)) continue;
          concrete.push(box(s + size / 2, barrier.lateral, -.085, barrier.halfWidth * 2, .92, size + .025));
        }
        if (here(barrier.start)) {
          markers.push(box(barrier.start - .034, barrier.lateral, .39, .4, .42, 1, Math.PI));
          const place = barrier.start - 105;
          const ceiling = roofAt?.(place) ?? 0;
          const face = () => new THREE.MeshBasicMaterial({ map: warningSign('DIVISÓRIA', 'MANTENHA A FAIXA') });
          if (ceiling >= 5.4) {
            const height = ceiling - .71;
            structure.push(box(place, 0, height, 4.3, 1.16, .24));
            addInstances(group, plane, face(), [box(place - .13, 0, height, 4.19, 1.06, 1, Math.PI)]);
          }
          if (open(place)) {
            const x = Math.max(railOffset + .7, shoulderHalfWidth + .8);
            if (!withinRoad(place, x, .5, 4.4)) {
              structure.push(box(place, x, .9, .14, 5, .18));
              addInstances(group, plane, face(), [box(place - .12, x, 3.4, 2.38, .82, 1, Math.PI)]);
            }
          }
        }
      }
      const barrier = addInstances(group, separator, materials.concrete, concrete);
      if (barrier) barrier.name = DIVIDER_MODEL;
      if (marker) addInstances(group, plane, marker, markers);
      const posts = addInstances(group, cube, materials.metalMeshes ?? materials.metal, structure);
      const bases = addInstances(group, cube, materials.concrete, footing);
    },
    dispose() {
      for (const geometry of [cube, plane, separator]) geometry.dispose();
    },
  };
}
