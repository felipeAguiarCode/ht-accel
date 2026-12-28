/**
 * Road tunnels: a vaulted tube over the road with tiled walls under a sooty vault, two rows of sodium light
 * strips under the crown every few metres (the strobe that streams over the car at speed), warm light pools on
 * the road and the walls, a painted band in the circuit's colour, amber cat-eyes on the walls, a concrete headwall
 * at each portal with the tunnel's name and, on mountain roads, a hill over the top whose silhouette closes the
 * portal faces. The ranges come from the circuit (`CircuitConfig.tunnels`); the theme's props are kept out of
 * them through the clear zones (world/common.ts).
 */
import * as THREE from 'three';
import { content } from '../content/catalog';
import type { CircuitConfig, Tunnel } from '../circuits';
import { RAIL_OFFSET, getRoadSample, sceneryPoint } from '../track';
import { addInstances, canvasTexture, ease, getMatrix, getPoolTexture, getTerrainStrip, hash, type Chunk, type ClearZone, type Materials } from './common';
import { tunnelSign } from '../procedural/roadSigns';
import { dressTunnelPortal, portalFinishes, portalSignKey } from './tunnelPortals';

export const TUNNEL = {
  /** Wall distance outside the guardrail (m). */
  wallGap: 0.9,
  /** Light strips: spacing and length along the road (m), and their HDR colour (blooms). */
  lightSpacing: 4,
  lightLength: 1.8,
  light: new THREE.Color(3.1, 1.5, 0.42),
  /** Warm light cast on the road and the walls. */
  pool: new THREE.Color('#ff9440'),
  poolOpacity: 0.34,
  washOpacity: 0.3,
  /** Hill over the tunnel (mountain roads): height over the road and reach beyond the walls (m). */
  hillHeight: 16,
  hillReach: 44,
  /** Concrete headwall around the bore: margin beyond the walls and over the crown, and its thickness (m). */
  headwallMargin: 3,
  portalDepth: 1.4,
  /** City portal (no hill): side reach beyond the walls, height over the crown and depth below the road (m). */
  cityReach: 7,
  cityRise: 4.5,
  cityDrop: 16,
};

/** Cross-section of the tube, from the road width (a mountain pass gets a narrower, lower bore). */
function bore(): { w: number; wall: number; crown: number; arch: [number, number][] } {
  const w = RAIL_OFFSET + TUNNEL.wallGap;
  const wall = 3 + 0.21 * w;
  const crown = 4.4 + 0.37 * w;
  const rise = crown - wall;
  const half: [number, number][] = [[-w, wall], [-0.8 * w, wall + 0.55 * rise], [-0.45 * w, wall + 0.9 * rise]];
  const arch: [number, number][] = [...half, [0, crown], ...half.slice().reverse().map(([x, y]): [number, number] => [-x, y])];
  return { w, wall, crown, arch };
}

/** Where props must not go: each tunnel plus its portals, and the hill's footprint on mountain roads. */
export function tunnelClearZones(circuit: CircuitConfig): ClearZone[] {
  const { w } = bore();
  const halfWidth = circuit.tunnelHill ? w + TUNNEL.hillReach + 4 : w + TUNNEL.cityReach + 1;
  return circuit.tunnels.map(tunnel => ({ start: tunnel.start - 8, end: tunnel.end + 8, inner: w - 0.1, halfWidth }));
}

/** Whether `distance` is inside a tunnel of `circuit` or within `margin` m of a portal (no street lamps there). */
export function nearTunnel(circuit: CircuitConfig, distance: number, margin = 0): boolean {
  return circuit.tunnels.some(tunnel => distance > tunnel.start - margin && distance < tunnel.end + margin);
}

/** A surface swept along the road through the cross-section `points` (scenery lateral, height over the road). */
export function sweep(start: number, end: number, points: readonly (readonly [number, number])[], step = 4, uvScale = 0.5): THREE.BufferGeometry {
  const steps = Math.max(1, Math.ceil((end - start) / step));
  const arc = [0];
  for (let j = 1; j < points.length; j++) arc.push(arc[j - 1] + Math.hypot(points[j][0] - points[j - 1][0], points[j][1] - points[j - 1][1]));
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const point = new THREE.Vector3();
  const n = points.length;
  for (let i = 0; i <= steps; i++) {
    const s = THREE.MathUtils.lerp(start, end, i / steps);
    const sample = getRoadSample(s);
    for (let j = 0; j < n; j++) {
      sceneryPoint(sample, points[j][0], point);
      positions.push(point.x, point.y + points[j][1], point.z);
      uvs.push(arc[j] * uvScale, s * uvScale);
      if (i < steps && j < n - 1) {
        const a = i * n + j;
        indices.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Cream wall tiles with grout lines and a little grime (repeats every 2 m on the walls). */
function tileTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, context => {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const n = hash(row * 13.7 + col * 5.3);
        const shade = 206 + Math.round(n * 22);
        context.fillStyle = `rgb(${shade},${shade - 6},${shade - 20})`;
        context.fillRect(col * 32, row * 32, 32, 32);
      }
    }
    context.fillStyle = 'rgba(70,64,56,.85)';
    for (let k = 0; k <= 8; k++) {
      context.fillRect(k * 32 - 1, 0, 2, 256);
      context.fillRect(0, k * 32 - 1, 256, 2);
    }
  }, true);
}

/** The tunnel materials (merged into the world's materials, so the world disposes them). */
export function tunnelMaterials(circuit: CircuitConfig): Materials {
  if (circuit.tunnels.length === 0) return {};
  const base = content.tracks[circuit.id]?.base ?? circuit.id;
  const mountainLamps = ['touge', 'sakura', 'kurotake'].includes(base);
  return {
    ...portalFinishes(),
    ...Object.fromEntries(circuit.tunnels.map(tunnel => [portalSignKey(tunnel.start), tunnelSign(tunnel, base === 'c1-inner')])),
    tunnelTile: new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.55, side: THREE.DoubleSide, emissive: new THREE.Color('#ff8a2a'), emissiveIntensity: 0.07 }),
    tunnelVault: new THREE.MeshStandardMaterial({ color: 0x4a4846, roughness: 0.95, side: THREE.DoubleSide }),
    tunnelBand: new THREE.MeshStandardMaterial({ color: circuit.accent, roughness: 0.6, side: THREE.DoubleSide, emissive: new THREE.Color(circuit.accent), emissiveIntensity: 0.18 }),
    tunnelLight: new THREE.MeshBasicMaterial({ color: TUNNEL.light.clone().multiplyScalar(mountainLamps ? 0.65 : 1), toneMapped: false }),
    tunnelHousing: new THREE.MeshStandardMaterial({ color: 0x24272a, roughness: 0.7, metalness: 0.3 }),
    tunnelPool: new THREE.MeshBasicMaterial({ map: getPoolTexture(), color: TUNNEL.pool, transparent: true, opacity: TUNNEL.poolOpacity * (mountainLamps ? 0.76 : 1), blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    tunnelWash: new THREE.MeshBasicMaterial({ map: getPoolTexture(), color: TUNNEL.pool, transparent: true, opacity: TUNNEL.washOpacity * (mountainLamps ? 0.7 : 1), blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }),
    tunnelCatEye: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffa41e').multiplyScalar(1.8), toneMapped: false }),
    portal: new THREE.MeshStandardMaterial({ color: 0x9b958a, roughness: 0.92 }),
    portalRock: new THREE.MeshStandardMaterial({ color: circuit.snowfall ? 0x8d9da7 : (content.tracks[circuit.id]?.base ?? circuit.id) === 'touge' ? 0x34402c : 0x5a5a48, roughness: 1, flatShading: true }),
  };
}

/** Scenery laterals of the hill's cross-section (left to right); the outermost two drop it far below the road. */
function hillOffsets(w: number): number[] {
  const reach = w + TUNNEL.hillReach;
  return [-(reach + 6), -reach, -(w + 26), -(w + 12), -(w + 2), -w * 0.4, 0, w * 0.4, w + 2, w + 12, w + 26, reach, reach + 6];
}

/**
 * Height of the hill over the road at `s` for the `index`-th offset: a rounded top over the bore that falls away
 * on both sides, lower toward the portals, never lower than the headwall over the bore (no gap at the portals).
 */
function hillHeight(tunnel: Tunnel, s: number, offsets: readonly number[], index: number, w: number, crown: number): number {
  if (index === 0 || index === offsets.length - 1) return -60;
  const side = Math.abs(offsets[index]);
  const reach = w + TUNNEL.hillReach;
  const taper = 0.82 + 0.18 * ease(tunnel.start, tunnel.start + 60, s) * (1 - ease(tunnel.end - 60, tunnel.end, s));
  const fall = side <= w + 2 ? 1 : 1 - ease(w + 2, reach, side);
  const bump = 0.85 + 0.3 * hash(Math.round(s / 10) * 3.1 + index);
  const height = (TUNNEL.hillHeight * taper * bump + 2) * fall - 6 * (1 - fall);
  return side <= w + TUNNEL.headwallMargin + 1 ? Math.max(height, crown + TUNNEL.headwallMargin + 1.5) : height;
}

/** A closed outline (scenery lateral, height) traced into a Shape or a hole Path. */
function trace<T extends THREE.Path>(into: T, points: readonly (readonly [number, number])[]): T {
  into.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) into.lineTo(x, y);
  into.closePath();
  return into;
}

/** A slab across the road (`outline` minus `hole`), `portalDepth` thick, extruded forward along the road. */
function slab(outline: readonly (readonly [number, number])[], ...holes: (readonly (readonly [number, number])[])[]): THREE.ExtrudeGeometry {
  const shape = trace(new THREE.Shape(), outline);
  for (const hole of holes) shape.holes.push(trace(new THREE.Path(), hole));
  return new THREE.ExtrudeGeometry(shape, { depth: TUNNEL.portalDepth, bevelEnabled: false });
}

/** The parts of the circuit's tunnels that fall in `chunk`. */
export function addTunnels(chunk: Chunk, circuit: CircuitConfig, materials: Materials, parallelCentre?: number): void {
  if (circuit.tunnels.length === 0) return;
  const { w, wall, crown, arch } = bore();
  const cubes = new THREE.BoxGeometry(1, 1, 1);
  const plane = new THREE.PlaneGeometry(1, 1);
  const floorPlane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const lights: THREE.Matrix4[] = [];
  const housings: THREE.Matrix4[] = [];
  const pools: THREE.Matrix4[] = [];
  const washes: THREE.Matrix4[] = [];
  const catEyes: THREE.Matrix4[] = [];
  const lightLateral = 0.25 * w;
  const tileTop = Math.min(3, wall - 0.4);
  for (const tunnel of circuit.tunnels) {
    const start = Math.max(chunk.start, tunnel.start);
    const end = Math.min(chunk.end, tunnel.end);
    if (end <= start) continue;
    if (parallelCentre !== undefined) {
      const scale = (RAIL_OFFSET - .92) / w;
      const lining: [number,number][] = [[-w,-.4], ...arch, [w,-.4]];
      chunk.group.add(new THREE.Mesh(sweep(start,end,lining.map(([x,y]) => [parallelCentre+x*scale,y-.24])),materials.tunnelVault));
      const left = parallelCentre-w*scale-3, right = w+3;
      chunk.group.add(new THREE.Mesh(sweep(start,end,[[left,-.65],[left,crown+3],[right,crown+3],[right,-.65]]),materials.portal));
    }
    // Tube: tiled walls up to the band, the vault over the top, the painted band between them.
    for (const side of [-1, 1]) {
      chunk.group.add(new THREE.Mesh(sweep(start, end, [[side * w, -0.3], [side * w, tileTop]]), materials.tunnelTile));
      chunk.group.add(new THREE.Mesh(sweep(start, end, [[side * (w - 0.01), 1.05], [side * (w - 0.01), 1.32]], 4, 1), materials.tunnelBand));
    }
    const vault = new THREE.Mesh(sweep(start, end, [[-w, tileTop], ...arch, [w, tileTop]]), materials.tunnelVault);
    vault.receiveShadow = true;
    chunk.group.add(vault);
    // Light strips, pools on the road and washes on the walls, every few metres (the strobe at speed).
    for (let s = Math.ceil(start / TUNNEL.lightSpacing) * TUNNEL.lightSpacing; s < end; s += TUNNEL.lightSpacing) {
      for (const side of [-1, 1]) {
        lights.push(getMatrix(s, side * lightLateral, crown - 0.3, new THREE.Vector3(0.3, 0.08, TUNNEL.lightLength)));
        housings.push(getMatrix(s, side * lightLateral, crown - 0.22, new THREE.Vector3(0.46, 0.1, TUNNEL.lightLength + 0.2)));
        washes.push(getMatrix(s, side * (w - 0.03), wall * 0.62, new THREE.Vector3(TUNNEL.lightSpacing * 1.25, wall * 1.15, 1), Math.PI / 2));
      }
      pools.push(getMatrix(s, 0, 0.05, new THREE.Vector3(w * 1.55, 1, TUNNEL.lightSpacing * 1.7)));
    }
    for (let s = Math.ceil(start / 10) * 10; s < end; s += 10) {
      for (const side of [-1, 1]) catEyes.push(getMatrix(s, side * (w - 0.04), 0.85, new THREE.Vector3(0.05, 0.1, 0.22)));
    }
    // Hill over the top (mountain roads): rock and scrub over the bore, falling away on both sides.
    if (circuit.tunnelHill) {
      const offsets = hillOffsets(w);
      const rock = new THREE.Color(circuit.snowfall ? '#8c9ca5' : '#5d5850');
      const scrub = new THREE.Color(circuit.snowfall ? '#d2e1e8' : (content.tracks[circuit.id]?.base ?? circuit.id) === 'touge' ? '#22361f' : '#4a5a2c');
      const strip = getTerrainStrip(start, end, offsets, (s, _offset, index, roadY) => {
        const edge = index === 0 || index === offsets.length - 1;
        return { y: roadY + hillHeight(tunnel, s, offsets, index, w, crown), color: edge ? rock.clone() : rock.clone().lerp(scrub, 0.35 + 0.5 * hash(s * 0.13 + index * 1.7)) };
      }, 10);
      const hill = new THREE.Mesh(strip, materials.terrain);
      hill.receiveShadow = true;
      chunk.group.add(hill);
    }
    if (tunnel.start >= chunk.start && tunnel.start < chunk.end) addPortal(chunk, tunnel, true, circuit, materials, parallelCentre);
    if (tunnel.end >= chunk.start && tunnel.end < chunk.end) addPortal(chunk, tunnel, false, circuit, materials, parallelCentre);
  }
  addInstances(chunk.group, cubes, materials.tunnelHousing, housings);
  addInstances(chunk.group, cubes, materials.tunnelLight, lights);
  addInstances(chunk.group, cubes, materials.tunnelCatEye, catEyes);
  const pool = addInstances(chunk.group, floorPlane, materials.tunnelPool, pools);
  if (pool) pool.renderOrder = 2;
  const wash = addInstances(chunk.group, plane, materials.tunnelWash, washes);
  if (wash) wash.renderOrder = 2;
}

/**
 * A portal: the concrete headwall round the bore and, on mountain roads, a rock face with the hill's silhouette
 * (the same cross-section as the hill strip, so there is no gap); the name plate goes over the entrance.
 */
function addPortal(chunk: Chunk, tunnel: Tunnel, entrance: boolean, circuit: CircuitConfig, materials: Materials, parallelCentre?: number): void {
  const { w, crown, arch } = bore();
  const portal = entrance ? tunnel.start : tunnel.end;
  const placement = getMatrix(entrance ? portal - TUNNEL.portalDepth : portal, 0, 0, new THREE.Vector3(1, 1, 1));
  const boreHole: [number, number][] = [[-w, -0.4], ...arch, [w, -0.4]];
  const frameW = w + TUNNEL.headwallMargin;
  const frameTop = crown + TUNNEL.headwallMargin;
  const frame: [number, number][] = [[-frameW, -0.6], [frameW, -0.6], [frameW, frameTop], [-frameW, frameTop]];
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.applyMatrix4(placement);
    mesh.receiveShadow = true;
    chunk.group.add(mesh);
  };
  if (parallelCentre !== undefined) {
    const scale = (RAIL_OFFSET - .92) / w;
    const left = parallelCentre - w*scale - 3;
    add(slab([[left,-1],[frameW,-1],[frameW,frameTop],[left,frameTop]], boreHole,
      boreHole.map(([x,y]) => [parallelCentre+x*scale,y-.24])),materials.portal);
  } else if (circuit.tunnelHill) {
    add(slab(frame, boreHole), materials.portal);
    const offsets = hillOffsets(w);
    add(slab(offsets.map((offset, index): [number, number] => [offset, hillHeight(tunnel, portal, offsets, index, w, crown)]), frame), materials.portalRock);
  } else {
    add(slab(frame, boreHole), materials.portal);
    const reach = w + TUNNEL.cityReach;
    const top = crown + TUNNEL.cityRise;
    add(slab([[-reach, -TUNNEL.cityDrop], [reach, -TUNNEL.cityDrop], [reach, top], [-reach, top]], frame), materials.portal);
  }
  const face = entrance ? placement : placement.clone()
    .multiply(new THREE.Matrix4().makeTranslation(0, 0, TUNNEL.portalDepth))
    .multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  const board = entrance ? { width: 8.9, height: 2.25, centre: crown + 1.69, face: materials[portalSignKey(tunnel.start)] } : undefined;
  dressTunnelPortal(chunk.group, face, boreHole, w, materials, board);
}
