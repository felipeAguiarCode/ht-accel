/**
 * Neon Highway (R192): a dead-straight six-lane expressway through Akari City at night, an acceleration run.
 * Five stages change the city around the straight: the toll gate and the downtown blocks (Akari Gate), a canyon
 * of glass towers with footbridges over the road (Glass Canyon), the cable-stayed bridge high over the harbour
 * (Harbor Span), the elevated through walls of neon signs (Neon Elevated) and the underpass and the last straight
 * to the goal (Final Mile). Every building uses the lit-window shader of the Miami towers; the signs, billboards
 * and guide signs are drawn here (generic words, no real brands).
 */
import * as THREE from 'three';
import { HIGHWAY_GROUND, getCircuit, tunnelAt } from '../circuits';
import { RAIL_OFFSET, SHOULDER_HALF_WIDTH, TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../track';
import { UP, addInstances, markGuardrails, canvasTexture, createWater, ease, getMatrix, getPoolTexture, getTerrainStrip, hash, setWaterAtmosphere, type Chunk, type Materials, type WorldTheme } from './common';
import { buildingMaterial, guideSign, neonSign } from './miami';

/** Water level of the harbour and the floor the terrain strips sink to under it (hidden by the water). */
const WATER = -3;
const WATER_FLOOR = -6;
/** The harbour channel: course distances where the ground under the road is water, and its half-width (m). */
export const HARBOR = { start: 4560, end: 6440, halfWidth: 640 };

type Zone = 'gate' | 'canyon' | 'harbor' | 'neon' | 'final';
export function highwayZone(s: number): Zone {
  return s < 2200 ? 'gate' : s < 4400 ? 'canyon' : s < 6600 ? 'harbor' : s < 8800 ? 'neon' : 'final';
}

const inHarbor = (s: number, lateral = 0) => s > HARBOR.start && s < HARBOR.end && Math.abs(lateral) < HARBOR.halfWidth;

const CITY = new THREE.Color(0x2a2d34), CONCRETE = new THREE.Color(0x777a80), KERB = new THREE.Color(0x5d6067), QUAY = new THREE.Color(0x3a3d42);
const NEON_HUES = ['#ff2d95', '#29e7ff', '#b45cff', '#ffe14d', '#3dff9a', '#ff8a1e'].map(c => new THREE.Color(c));
/** LED strips and roof lines: bright enough to bloom a little, not to blow out (R195). */
const NEON = NEON_HUES.map(c => c.clone().multiplyScalar(1.45));
/**
 * Night light of Akari City (R195/R198): the windows and signs glow without blowing out, and the city's light
 * fills the scene instead: hemisphere fill, lighter facades, coloured spill from the buildings on the asphalt.
 */
export const HIGHWAY_LIGHT = {
  windows: { towers: 0.4, blocks: 0.44, skyline: 0.85, vary: 0.5 },
  signs: 1.08, gate: 1.08, canopy: 1.8, rail: 1.55, under: 1.6, beacon: 1.5,
  /** Facade light at night (the shared shader dims it to 0.22..0.34 elsewhere). */
  facade: new THREE.Color(0.4, 0.37, 0.56),
  /** Coloured spill on the road from the buildings and signs beside it. */
  spill: { opacity: 0.34, spacing: 22, size: [11, 26] as const, haze: 0.55 },
  city: { hemi: 1.7, sky: new THREE.Color('#a48ae6'), ground: new THREE.Color('#5c3c62'), tint: 0.6, environment: 0.32, fog: new THREE.Color('#2a2150'), pool: 0.62 },
};
const POOL = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const SIGN_WORDS: [string, string][] = [
  ['HOTEL', '#ff2d95'], ['BAR', '#29e7ff'], ['ラーメン', '#ffe14d'], ['カラオケ', '#b45cff'],
  ['GARAGE', '#3dff9a'], ['24H', '#ff8a1e'], ['CAFE', '#29e7ff'], ['ネオン', '#ff2d95'],
];
/** Overhead guide signs: course distance, top line, bottom line. */
const GUIDES: [number, string, string][] = [
  [700, 'CENTRAL AKARI', 'EXIT 1 · 中央'], [2420, 'GLASS CANYON', 'EXIT 3 · ガラスの谷'], [4180, 'HARBOR SPAN', '港湾大橋 · 2 km'],
  [6780, 'NEON ELEVATED', 'ネオン高架 · EXIT 7'], [8900, 'FINAL MILE', 'GOAL 2 km'], [10300, 'GOAL', '700 m · ゴール'],
];
/** Footbridges over the road (course distances), clear of the two tunnels and their portals. */
const FOOTBRIDGES = [1250, 1900, 2650, 3240, 3520, 3960, 8960, 10560];
/** The two pylons of the harbour bridge. */
const PYLONS = [5150, 5950];

/** Ground height (world y) under a scenery lateral beyond the shoulder: the city, the harbour, the trench. */
function groundShape(s: number, offset: number, roadY: number): { y: number; color: THREE.Color } {
  const d = Math.abs(offset) - SHOULDER_HALF_WIDTH;
  const water = inHarbor(s, offset);
  const ground = water ? WATER_FLOOR : HIGHWAY_GROUND - 0.1;
  let y: number;
  let color: THREE.Color;
  if (roadY - 0.2 > ground + 1.5) {
    // Bridge or elevated: the deck edge, then straight down to the street or the water.
    y = THREE.MathUtils.lerp(roadY - 1.1, ground, ease(0.25, 2.4, d));
    color = d < 0.4 ? CONCRETE.clone() : water ? QUAY.clone() : CITY.clone();
  } else if (roadY < ground - 0.5) {
    // Underpass trench: retaining walls up to street level.
    y = THREE.MathUtils.lerp(roadY + 0.05, ground, ease(0.3, 1.4, d));
    color = d < 2 ? CONCRETE.clone().multiplyScalar(0.9) : CITY.clone();
  } else {
    y = THREE.MathUtils.lerp(roadY - 0.06, ground, ease(1, 8, d));
    color = d < 1.2 ? KERB.clone() : CITY.clone();
  }
  return { y, color: color.multiplyScalar(0.9 + hash(s * 0.31 + offset) * 0.16) };
}

/** Expressway route sign: a white shield on blue with the route name. */
function routeSign(): THREE.CanvasTexture {
  return canvasTexture(1024, 320, ctx => {
    ctx.fillStyle = '#103f8f';
    ctx.fillRect(0, 0, 1024, 320);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 292);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(90, 70); ctx.lineTo(250, 70); ctx.lineTo(250, 190); ctx.quadraticCurveTo(170, 270, 90, 190); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#103f8f';
    ctx.font = '900 92px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('K1', 170, 170);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.font = '700 92px Arial, sans-serif';
    ctx.fillText('AKARI EXPWY', 300, 150);
    ctx.font = '700 64px Arial, sans-serif';
    ctx.fillText('灯り高速 · THRU TRAFFIC', 300, 250);
  });
}

/** The toll gate canopy sign. */
function gateSign(): THREE.CanvasTexture {
  return canvasTexture(1024, 192, ctx => {
    ctx.fillStyle = '#0a0b12';
    ctx.fillRect(0, 0, 1024, 192);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ff8a1e';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#ffd9a8';
    ctx.font = 'italic 900 96px Arial, sans-serif';
    ctx.fillText('AKARI GATE · 灯りゲート', 512, 100, 980);
  });
}

/**
 * The city beyond the roadside blocks: towers on both sides along the whole straight (on the far shores across
 * the harbour), red beacons on the tall ones, and the lights of the streets as points.
 */
function addCity(root: THREE.Group, material: THREE.Material, beaconMaterial: THREE.Material, ground: THREE.Material): THREE.PointsMaterial {
  const transforms: THREE.Matrix4[] = [];
  const beacons: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];
  const quaternion = new THREE.Quaternion();
  for (let i = 0; i < 420; i++) {
    const s = -500 + hash(i * 3.7) * (TOTAL_LENGTH + 1300);
    const side = hash(i * 9.1) < 0.5 ? 1 : -1;
    let lateral = side * (120 + hash(i * 5.3) ** 1.3 * 900);
    if (inHarbor(s, lateral)) lateral = side * (HARBOR.halfWidth + 40 + hash(i * 2.9) * 500);
    const sample = getRoadSample(s);
    const p = sceneryPoint(sample, lateral);
    const tall = hash(i * 7.7) < 0.25;
    const height = tall ? 140 + hash(i * 2.1) * 200 : 40 + hash(i * 2.1) ** 1.6 * 120;
    const width = 20 + hash(i * 6.6) * 30;
    quaternion.setFromAxisAngle(UP, sample.heading + (hash(i) < 0.7 ? 0 : hash(i * 1.3) * 0.6));
    transforms.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, HIGHWAY_GROUND + height / 2, p.z), quaternion, new THREE.Vector3(width, height, width * (0.7 + hash(i * 4.4) * 0.7))));
    if (tall) beacons.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, HIGHWAY_GROUND + height + 1.5, p.z), quaternion, new THREE.Vector3(1.8, 1.8, 1.8)));
    colors.push(new THREE.Color().setHSL(0.6 + hash(i * 8.8) * 0.1, 0.22, 0.2 + hash(i * 1.9) * 0.16));
  }
  const towers = addInstances(root, new THREE.BoxGeometry(1, 1, 1), material, transforms);
  colors.forEach((color, index) => towers?.setColorAt(index, color));
  addInstances(root, new THREE.BoxGeometry(1, 1, 1), beaconMaterial, beacons);
  // Street level stops at the road corridor. The terrain strips bridge the gap to the shoulder.
  const startPoint = getRoadSample(0).position;
  const along = getRoadSample(100).position.sub(startPoint).normalize();
  const across = new THREE.Vector3(along.z, 0, -along.x);
  const plane = (from: number, to: number, lateralFrom: number, lateralTo: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ground);
    mesh.name = 'highway city ground';
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.atan2(along.x, along.z);
    mesh.scale.set(Math.abs(lateralTo - lateralFrom), to - from, 1);
    const centre = startPoint.clone().addScaledVector(along, (from + to) / 2).addScaledVector(across, (lateralFrom + lateralTo) / 2);
    mesh.position.set(centre.x, HIGHWAY_GROUND - 0.25, centre.z);
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  const streetEdge = SHOULDER_HALF_WIDTH + 2;
  for (const [from, to] of [[-4000, HARBOR.start + 20], [HARBOR.end - 20, TOTAL_LENGTH + 5000]]) {
    plane(from, to, -6000, -streetEdge);
    plane(from, to, streetEdge, 6000);
  }
  plane(HARBOR.start, HARBOR.end, HARBOR.halfWidth, 6000);
  plane(HARBOR.start, HARBOR.end, -6000, -HARBOR.halfWidth);
  // Street lights of the city, a grid of warm and cool points (only at night, not fogged).
  const positions: number[] = [];
  const pointColors: number[] = [];
  const warm = new THREE.Color('#ffc477'), cool = new THREE.Color('#d8ecff'), sodium = new THREE.Color('#ff9a3c');
  for (let i = 0; i < 5200; i++) {
    const s = -1500 + hash(i * 1.37) * (TOTAL_LENGTH + 4000);
    const side = hash(i * 7.1) < 0.5 ? 1 : -1;
    const lateral = side * (60 + hash(i * 3.3) ** 1.2 * 2600);
    if (inHarbor(s, lateral)) continue;
    const p = sceneryPoint(getRoadSample(s), lateral);
    positions.push(p.x, HIGHWAY_GROUND + 0.6 + hash(i * 9.9) * 3, p.z);
    const n = hash(i * 5.5);
    const c = n < 0.25 ? cool : n < 0.7 ? warm : sodium;
    pointColors.push(c.r, c.g, c.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(pointColors, 3));
  const lights = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
  const points = new THREE.Points(geometry, lights);
  points.frustumCulled = false;
  points.name = 'akari-street-lights';
  root.add(points);
  return lights;
}

/** One straight box between two world points (a cable). */
function beam(from: THREE.Vector3, to: THREE.Vector3, thickness: number): THREE.Matrix4 {
  const direction = to.clone().sub(from);
  const length = direction.length();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize());
  return new THREE.Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), quaternion, new THREE.Vector3(thickness, length, thickness));
}

/** The harbour bridge: two H pylons rising from the water and the lit stay cables fanning down to the deck. */
function addBridge(root: THREE.Group, materials: Materials): void {
  const legs: THREE.Matrix4[] = [];
  const cables: THREE.Matrix4[] = [];
  const beacons: THREE.Matrix4[] = [];
  const lateral = RAIL_OFFSET + 2.4;
  for (const s of PYLONS) {
    const sample = getRoadSample(s);
    const deck = sample.position.y;
    const top = deck + 64;
    for (const side of [1, -1]) {
      const base = sceneryPoint(sample, side * lateral);
      legs.push(getMatrix(s, side * lateral, (WATER - 2 + top) / 2 - deck, new THREE.Vector3(3.4, top - WATER + 2, 5)));
      beacons.push(new THREE.Matrix4().compose(new THREE.Vector3(base.x, top + 1.4, base.z), new THREE.Quaternion(), new THREE.Vector3(1.6, 1.6, 1.6)));
      // Stay cables: from the top of the leg down to the deck edge, fanning both ways.
      for (const direction of [1, -1]) for (let k = 1; k <= 9; k++) {
        const along = s + direction * k * 26;
        const anchor = sceneryPoint(getRoadSample(along), side * (RAIL_OFFSET + 1.2));
        anchor.y += 1.2;
        const head = base.clone();
        head.y = top - 4 - k * 2.6;
        cables.push(beam(head, anchor, 0.09));
      }
    }
    // Cross beams over the road.
    for (const height of [22, 44, 61]) legs.push(getMatrix(s, 0, height, new THREE.Vector3(lateral * 2 + 3.4, 2.4, 3.4)));
  }
  addInstances(root, new THREE.BoxGeometry(1, 1, 1), materials.pylon, legs, true);
  addInstances(root, new THREE.BoxGeometry(1, 1, 1), materials.cable, cables);
  addInstances(root, new THREE.BoxGeometry(1, 1, 1), materials.beacon, beacons);
}

export const HIGHWAY_THEME: WorldTheme = {
  models: [],
  lamps: { spacing: 45, layout: 'both' },
  kerbs: false,
  cityLight: HIGHWAY_LIGHT.city,
  materials: () => ({
    // Roadside buildings fill the view at a few tens of metres: soft windows of varied brightness, so they glow
    // without blowing out the bloom (R195); the far skyline a little brighter.
    towers: buildingMaterial({ width: 3.2, height: 3.6, lit: 0.34, glass: 0.82, glow: HIGHWAY_LIGHT.windows.towers, vary: HIGHWAY_LIGHT.windows.vary }),
    blocks: buildingMaterial({ width: 4, height: 3.8, lit: 0.4, glass: 0.6, glow: HIGHWAY_LIGHT.windows.blocks, vary: HIGHWAY_LIGHT.windows.vary }),
    skyline: buildingMaterial({ width: 3.4, height: 3.7, lit: 0.42, glass: 0.75, glow: HIGHWAY_LIGHT.windows.skyline, vary: HIGHWAY_LIGHT.windows.vary }),
    city: new THREE.MeshStandardMaterial({ color: 0x23262c, roughness: 1 }),
    beacon: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3030').multiplyScalar(HIGHWAY_LIGHT.beacon), toneMapped: false }),
    neon: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    railGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a1e').multiplyScalar(HIGHWAY_LIGHT.rail), toneMapped: false }),
    underGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color('#b45cff').multiplyScalar(HIGHWAY_LIGHT.under), toneMapped: false }),
    canopyLight: new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4dc').multiplyScalar(HIGHWAY_LIGHT.canopy), toneMapped: false }),
    spill: new THREE.MeshBasicMaterial({ map: getPoolTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
    cable: new THREE.MeshBasicMaterial({ color: new THREE.Color('#d8f4ff').multiplyScalar(0.95), toneMapped: false }),
    pylon: new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.6, metalness: 0.3 }),
    pier: new THREE.MeshStandardMaterial({ color: 0x7c7f84, roughness: 0.9 }),
    deck: new THREE.MeshStandardMaterial({ color: 0x55585e, roughness: 0.85 }),
    gantry: new THREE.MeshStandardMaterial({ color: 0x8c949a, roughness: 0.5, metalness: 0.4 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: 0.25, metalness: 0.5 }),
    gate: new THREE.MeshBasicMaterial({ map: gateSign(), toneMapped: false, color: new THREE.Color(1, 1, 1).multiplyScalar(HIGHWAY_LIGHT.gate) }),
    route: new THREE.MeshBasicMaterial({ map: routeSign() }),
    ...Object.fromEntries(SIGN_WORDS.map(([word, color]) => [`sign-${word}`, new THREE.MeshBasicMaterial({ map: neonSign(word, color), toneMapped: false, color: new THREE.Color(1, 1, 1).multiplyScalar(HIGHWAY_LIGHT.signs) })])),
    ...Object.fromEntries(GUIDES.map(([s, top, bottom]) => [`guide-${s}`, new THREE.MeshBasicMaterial({ map: guideSign(top, bottom) })])),
  }),
  background(root, materials) {
    const centre = getRoadSample((HARBOR.start + HARBOR.end) / 2).position;
    const harbor = createWater(root, new THREE.Vector3(centre.x, 0, centre.z), WATER, 9000, 'harbour');
    const lights = addCity(root, materials.skyline, materials.beacon, materials.city);
    addBridge(root, materials);
    const buildings = [materials.towers, materials.blocks, materials.skyline] as THREE.ShaderMaterial[];
    const spill = materials.spill as THREE.MeshBasicMaterial;
    return {
      update(elapsed) { harbor.uniforms.time.value = elapsed; },
      setAtmosphere(atmosphere, glitter) {
        setWaterAtmosphere(harbor, atmosphere, glitter);
        const night = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.1, 0.9);
        lights.opacity = night;
        lights.visible = night > 0.01;
        for (const material of buildings) {
          material.uniforms.uNight.value = night;
          (material.uniforms.uLight.value as THREE.Color).setRGB(1, 1, 1).lerp(HIGHWAY_LIGHT.facade, night);
        }
        spill.opacity = HIGHWAY_LIGHT.spill.opacity * night;
        spill.visible = spill.opacity > 0.005;
      },
    };
  },
  chunk(chunk: Chunk, materials: Materials) {
    const S = SHOULDER_HALF_WIDTH;
    const offsets = [0, 0.3, 1, 2.5, 5, 12, 30, 70, 150, 300];
    for (const side of [1, -1] as const) {
      const laterals = offsets.map(o => side * (S + o));
      if (side < 0) laterals.reverse();
      const strip = getTerrainStrip(chunk.start, chunk.end, laterals, groundShape, 8);
      const mesh = new THREE.Mesh(strip, materials.terrain);
      mesh.receiveShadow = true;
      chunk.group.add(mesh);
    }
    const cubes = new THREE.BoxGeometry(1, 1, 1);
    const plane = new THREE.PlaneGeometry(1, 1);
    const towers: THREE.Matrix4[] = [], towerColors: THREE.Color[] = [];
    const blocks: THREE.Matrix4[] = [], blockColors: THREE.Color[] = [];
    const neon: THREE.Matrix4[] = [], neonColors: THREE.Color[] = [];
    const signs: Record<string, THREE.Matrix4[]> = {};
    const rails: THREE.Matrix4[] = [];
    const under: THREE.Matrix4[] = [];
    const piers: THREE.Matrix4[] = [];
    const decks: THREE.Matrix4[] = [];
    const gantries: THREE.Matrix4[] = [];
    const glass: THREE.Matrix4[] = [];
    const canopy: THREE.Matrix4[] = [];
    const canopyLights: THREE.Matrix4[] = [];
    const spills: THREE.Matrix4[] = [], spillColors: THREE.Color[] = [];
    const facing = (side: number) => side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const groundY = (s: number) => HIGHWAY_GROUND - getRoadSample(s).position.y;

    // Roadside buildings: blocks downtown and at the finish, glass towers in the canyon, neon walls on the elevated.
    for (let s = Math.ceil(chunk.start / 32) * 32; s < chunk.end; s += 32) {
      const zone = highwayZone(s);
      if (zone === 'harbor' || s < 300 || s > TOTAL_LENGTH + 400) continue;
      for (const side of [1, -1] as const) {
        const n = hash(s * 1.37 + side * 5.1);
        const y = groundY(s);
        if (zone === 'canyon') {
          if (n < 0.12) continue;
          const width = 20 + n * 16, height = 70 + hash(s * 2.3 + side) ** 1.4 * 190;
          const lateral = side * (RAIL_OFFSET + 9 + hash(s * 0.7 + side) * 10 + width / 2);
          towers.push(getMatrix(s, lateral, y + height / 2, new THREE.Vector3(width, height, 24 + n * 6)));
          towerColors.push(new THREE.Color().setHSL(0.57 + n * 0.08, 0.25, 0.26 + hash(s + side) * 0.14));
          // LED corner strips.
          if (n > 0.6) {
            neon.push(getMatrix(s, lateral - side * width / 2, y + height / 2, new THREE.Vector3(0.35, height, 0.35)));
            neonColors.push(NEON[Math.floor(n * 13) % NEON.length]);
          }
        } else {
          const neonZone = zone === 'neon';
          if (n < (neonZone ? 0.08 : 0.2)) continue;
          const width = 16 + n * 14, depth = 18 + n * 10;
          const height = neonZone ? 24 + hash(s * 2.3 + side) * 70 : 14 + hash(s * 2.3 + side) * 40;
          const lateral = side * (RAIL_OFFSET + (neonZone ? 6 : 10) + hash(s * 0.7 + side) * 12 + depth / 2);
          blocks.push(getMatrix(s, lateral, y + height / 2, new THREE.Vector3(depth, height, width)));
          blockColors.push(new THREE.Color().setHSL(0.62 + n * 0.12, 0.18, 0.24 + hash(s + side) * 0.16));
          // Neon roof line on the street face.
          neon.push(getMatrix(s, lateral - side * (depth / 2 + 0.15), y + height - 0.3, new THREE.Vector3(0.2, 0.2, width)));
          neonColors.push(NEON[Math.floor(hash(s * 4.1 + side) * NEON.length)]);
          // Signs on the face: one at road height or above on the elevated (several stacked), one lower downtown.
          const face = lateral - side * (depth / 2 + 0.25);
          const roadLevel = Math.max(0, -y);
          const count = neonZone ? 1 + Math.floor(n * 3) : n > 0.45 ? 1 : 0;
          for (let k = 0; k < count; k++) {
            const [word] = SIGN_WORDS[Math.floor(hash(s * 5.7 + side + k) * SIGN_WORDS.length)];
            const h = y + roadLevel + 3 + k * 5.5;
            if (h - y > height - 2) break;
            (signs[`sign-${word}`] ??= []).push(getMatrix(s + (k % 2 ? 4 : -4), face, h, new THREE.Vector3(width * 0.62, width * 0.2, 1), facing(side)));
          }
        }
      }
    }
    // Light from the buildings on the road (R198): soft coloured pools along both edges, the hue of the signs and
    // windows beside them; denser on the neon elevated. None over the harbour, none in the tunnels' dark.
    for (let s = Math.ceil(chunk.start / HIGHWAY_LIGHT.spill.spacing) * HIGHWAY_LIGHT.spill.spacing; s < chunk.end; s += HIGHWAY_LIGHT.spill.spacing) {
      const zone = highwayZone(s);
      if (zone === 'harbor' || s < 120 || s > TOTAL_LENGTH + 300 || tunnelAt(s, getCircuit('highway')) > 0) continue;
      for (const side of [1, -1] as const) {
        const n = hash(s * 2.71 + side * 3.3);
        if (n < (zone === 'neon' ? 0.05 : 0.3)) continue;
        const [width, length] = HIGHWAY_LIGHT.spill.size;
        const lateral = side * (RAIL_OFFSET - 2.2 - n * 2.5);
        spills.push(getMatrix(s + (n - 0.5) * 8, lateral, 0.05, new THREE.Vector3(width * (0.8 + 0.4 * n), 1, length * (0.75 + 0.5 * n))));
        // Canyon: mostly the cool white and amber of the office windows; elsewhere the neon hues.
        const color = zone === 'canyon' && n < 0.75 ? new THREE.Color(n < 0.5 ? '#9fc8ff' : '#ffc27a') : NEON_HUES[Math.floor(n * 97) % NEON_HUES.length].clone();
        spillColors.push(color);
      }
      // The haze glow over the inner lanes: wide, fainter pools, so the whole road reads, not only its edges.
      const m = hash(s * 1.93 + 11.7);
      const [width, length] = HIGHWAY_LIGHT.spill.size;
      spills.push(getMatrix(s + HIGHWAY_LIGHT.spill.spacing / 2, (m - 0.5) * 9, 0.05, new THREE.Vector3(width * 1.5, 1, length * 1.3)));
      spillColors.push((zone === 'canyon' ? new THREE.Color('#8fa8ff') : NEON_HUES[Math.floor(m * 89) % NEON_HUES.length].clone().lerp(new THREE.Color('#a48ae6'), 0.5)).multiplyScalar(HIGHWAY_LIGHT.spill.haze));
    }
    // Light strips on the rails: amber along the whole straight.
    for (let s = Math.ceil(chunk.start / 5) * 5; s < chunk.end; s += 5) {
      for (const side of [-1, 1]) rails.push(getMatrix(s + 2.5, side * RAIL_OFFSET, 1.06, new THREE.Vector3(0.07, 0.07, 5.05)));
    }
    // Raised road (bridge approaches, the bridge, the elevated): piers, the deck fascia and the purple under-glow.
    for (let s = Math.ceil(chunk.start / 10) * 10; s < chunk.end; s += 10) {
      const sample = getRoadSample(s);
      const floor = inHarbor(s) ? WATER : HIGHWAY_GROUND;
      const gap = sample.position.y - 0.9 - floor;
      if (gap < 2) continue;
      for (const side of [-1, 1]) {
        decks.push(getMatrix(s + 5, side * (S + 0.25), -0.85, new THREE.Vector3(0.5, 1.7, 10.05)));
        if (highwayZone(s) === 'neon') under.push(getMatrix(s + 5, side * (S + 0.55), -1.6, new THREE.Vector3(0.12, 0.12, 10.05)));
      }
      if (Math.round(s) % 40 === 0) for (const lateral of [-7.5, 7.5]) piers.push(getMatrix(s, lateral, -0.9 - gap / 2, new THREE.Vector3(2.6, gap, 3.2)));
    }
    // Footbridges over the road: lit deck, glass sides and stair towers.
    for (const s of FOOTBRIDGES) {
      if (s < chunk.start || s >= chunk.end) continue;
      const span = (RAIL_OFFSET + 6) * 2;
      gantries.push(getMatrix(s, 0, 7.6, new THREE.Vector3(span, 0.9, 3.4)));
      glass.push(getMatrix(s, 0, 8.9, new THREE.Vector3(span, 1.8, 3.1)));
      for (const offset of [-1.75, 1.75]) {
        neon.push(getMatrix(s + offset, 0, 7.1, new THREE.Vector3(span, 0.14, 0.14)));
        neonColors.push(NEON[1]);
      }
      const y = groundY(s);
      for (const side of [-1, 1]) {
        blocks.push(getMatrix(s, side * (RAIL_OFFSET + 6), (y + 10.5) / 2, new THREE.Vector3(4.5, 10.5 - y, 4.5)));
        blockColors.push(new THREE.Color(0x30343c));
      }
    }
    // Overhead guide signs: a gantry over all six lanes with the guide sign and the route sign.
    for (const [s] of GUIDES) {
      if (s < chunk.start || s >= chunk.end) continue;
      for (const side of [-1, 1]) gantries.push(getMatrix(s, side * (RAIL_OFFSET + 0.6), 4.3, new THREE.Vector3(0.5, 8.6, 0.5)));
      gantries.push(getMatrix(s, 0, 8.4, new THREE.Vector3((RAIL_OFFSET + 0.6) * 2, 0.45, 0.45), 0));
      (signs[`guide-${s}`] ??= []).push(getMatrix(s, 5.9, 7, new THREE.Vector3(9.5, 3, 1), Math.PI));
      (signs.route ??= []).push(getMatrix(s, -5.9, 7, new THREE.Vector3(9.5, 3, 1), Math.PI));
    }
    // Akari Gate: the toll canopy over the whole road after the start line, lit from below.
    if (chunk.start <= 230 && chunk.end > 230) {
      const span = (RAIL_OFFSET + 5) * 2;
      canopy.push(getMatrix(230, 0, 8.2, new THREE.Vector3(span, 1.3, 16)));
      for (let x = -RAIL_OFFSET; x <= RAIL_OFFSET; x += 3.2) canopyLights.push(getMatrix(230, x, 7.5, new THREE.Vector3(0.5, 0.1, 14)));
      for (const side of [-1, 1]) for (const ds of [-6, 6]) {
        canopy.push(getMatrix(230 + ds, side * (RAIL_OFFSET + 3.2), 4, new THREE.Vector3(1.2, 8, 1.2)));
        blocks.push(getMatrix(230 + ds * 0.4, side * (RAIL_OFFSET + 3.2), 1.4, new THREE.Vector3(2.4, 2.8, 4)));
        blockColors.push(new THREE.Color(0xd8dade));
      }
      (signs.gate ??= []).push(getMatrix(221.8, 0, 9.4, new THREE.Vector3(18, 3.4, 1), Math.PI));
    }
    // Final Mile: tall light masts by the road toward the goal.
    for (let s = Math.ceil(chunk.start / 160) * 160; s < chunk.end; s += 160) {
      if (s < TOTAL_LENGTH - 1400 || s > TOTAL_LENGTH + 200 || (s > 9200 && s < 9850)) continue;
      const y = groundY(s);
      for (const side of [-1, 1]) {
        gantries.push(getMatrix(s, side * (RAIL_OFFSET + 4), (y + 26) / 2, new THREE.Vector3(0.7, 26 - y, 0.7)));
        canopyLights.push(getMatrix(s, side * (RAIL_OFFSET + 3.4), 26, new THREE.Vector3(2.2, 1.2, 3)));
      }
    }
    const towerMesh = addInstances(chunk.group, cubes, materials.towers, towers, true);
    towerColors.forEach((color, index) => towerMesh?.setColorAt(index, color));
    const blockMesh = addInstances(chunk.group, cubes, materials.blocks, blocks, true);
    blockColors.forEach((color, index) => blockMesh?.setColorAt(index, color));
    const neonMesh = addInstances(chunk.group, cubes, materials.neon, neon);
    neonColors.forEach((color, index) => neonMesh?.setColorAt(index, color));
    markGuardrails(chunk, addInstances(chunk.group, cubes, materials.railGlow, rails));
    addInstances(chunk.group, cubes, materials.underGlow, under);
    addInstances(chunk.group, cubes, materials.pier, piers);
    addInstances(chunk.group, cubes, materials.deck, decks);
    addInstances(chunk.group, cubes, materials.gantry, gantries);
    addInstances(chunk.group, cubes, materials.glass, glass);
    addInstances(chunk.group, cubes, materials.deck, canopy, true);
    addInstances(chunk.group, cubes, materials.canopyLight, canopyLights);
    const spillMesh = addInstances(chunk.group, POOL, materials.spill, spills);
    spillColors.forEach((color, index) => spillMesh?.setColorAt(index, color));
    if (spillMesh) { spillMesh.renderOrder = 2; spillMesh.name = 'city-spill'; }
    for (const [name, transforms] of Object.entries(signs)) addInstances(chunk.group, plane, materials[name], transforms);
  },
};
