import * as THREE from 'three';
import { getRoadSample, RAIL_OFFSET, sceneryPoint } from '../track';
import { AONAMI_CROSSWAY, AONAMI_GUIDES } from '../tracks/aonamiCrossway';
import { addInstances, canvasTexture, getMatrix, getRoadClearance, getSignTexture, hash, markGuardrails, UP, type Chunk, type Materials, type ModelGlow, type WorldTheme } from './common';
import { buildingMaterial } from './miami';
import { nearTunnel, sweep } from './tunnels';
import { addAonamiGround, aonamiGround, aonamiOverWater } from './aonamiGround';
import { addRouteBeacons, routeBeaconMaterial } from './routeBeacons';
import { setWaterAtmosphere, waterMaterial } from '../procedural/water';

const OFFICE = ['business_glass', 'c1_skyscraper_d', 'kasumi_tower-e', 'business_stone'] as const;
const FREIGHT = ['kasumi_container-a', 'business_brick', 'business_freight', 'kasumi_water-tower'] as const;
const VESSELS = ['aonami_cargo', 'aonami_tug', 'aonami_buoy'] as const;
const VEGETATION = ['woodland_pine_2', 'woodland_broadleaf_2'];
const WINDOWS: ModelGlow = {
  cells: [[[1 / 16, 8 / 16, 2 / 16, 12 / 16]]], lit: 0.68, intensity: 0.36, color: 0xb6cfe9,
};
const BOX = new THREE.BoxGeometry(1, 1, 1);
const PANEL = new THREE.PlaneGeometry(1, 1);
const TANK = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
const SCALE = new THREE.Vector3();
const PIER_BLUE = new THREE.Color('#738ca4');
const NIGHT_CITY = new THREE.Color('#3d4a68');
const BUILDING_COLOURS = ['#9caeb2', '#8895a9', '#a3a29b', '#858d9d', '#c1b2ac'].map(c => new THREE.Color(c));
const SIDES = [-1, 1] as const;
const CRANES = [250, 386, 520, 655, 788, 1028];
const BRIDGE_TOWERS = [8160, 8520];
const SIGNS = [
  { at: 710, text: 'AONAMI QUAYS', kanji: '青波埠頭', exit: '01' },
  { at: 4690, text: 'NAKAHAMA TUBE', kanji: '中浜トンネル', exit: '02' },
  { at: 6965, text: 'UPPER DECK', kanji: '上層道路', exit: '03' },
  { at: 11145, text: 'SHINKAWA FLOODWAY', kanji: '新川放水路', exit: '04' },
  { at: 14480, text: 'SIGNAL RIDGE', kanji: '信号台', exit: '05' },
] as const;
const FACADES = [
  ['海上物流', 'BAY TERMINAL', '#bffdef', '#143d4b'],
  ['青波電機', 'AONAMI ELECTRIC', '#ffd8aa', '#562e49'],
  ['展望台', 'OBSERVATION DECK', '#d4e9ff', '#243f65'],
] as const;

function material(color: string, doubleSided = false) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.86, side: doubleSided ? THREE.DoubleSide : THREE.FrontSide });
}
const illuminated = (color: THREE.ColorRepresentation) => new THREE.MeshBasicMaterial({ color });
const within = (chunk: Chunk, s: number) => s >= chunk.start && s < chunk.end;

function alongside(s: number, lateral: number) {
  return sceneryPoint(getRoadSample(s), lateral);
}

function aboveGround(s: number, lateral: number) {
  const point = alongside(s, lateral);
  return aonamiGround(point.x, point.z) - point.y;
}

function roadSign(jp: string, en: string, exit: string) {
  return canvasTexture(1024, 280, c => {
    c.fillStyle = '#104e49';
    c.fillRect(0, 0, 1024, 280);
    c.fillStyle = '#f3fff6';
    c.strokeStyle = '#ecfff6';
    c.lineWidth = 5;
    c.strokeRect(10, 10, 1004, 260);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 68px Arial';
    c.strokeRect(44, 56, 145, 112);
    c.fillText('A8', 116, 113);
    c.font = '30px Arial';
    c.fillText('JCT ' + exit, 115, 220);
    c.font = 'bold 67px "Yu Gothic", sans-serif';
    c.fillText(jp, 578, 83, 660);
    c.font = 'bold 31px Arial';
    c.fillText(en, 578, 147, 660);
    c.font = 'bold 55px sans-serif';
    c.fillText('↑             ↑             ↑', 578, 219);
  });
}

function addDeck(chunk: Chunk, m: Materials) {
  const w = RAIL_OFFSET;
  const deck = new THREE.Mesh(sweep(chunk.start, chunk.end, [
    [-w - 0.35, -0.34], [-w - 0.35, -1.4], [-w * 0.57, -2.6],
    [w * 0.57, -2.6], [w + 0.35, -1.4], [w + 0.35, -0.34],
  ], 4), m.girder);
  deck.name = 'Aonami deck soffit';
  chunk.group.add(deck);
  for (const side of SIDES) {
    const verge = side * w;
    const parapet = new THREE.Mesh(sweep(chunk.start, chunk.end, [
      [verge - side * 0.26, -0.42], [verge - side * 0.26, 0.34], [verge - side * 0.07, 0.82],
      [verge + side * 0.27, 0.82], [verge + side * 0.33, -0.42],
    ], 4), m.pier);
    parapet.name = 'Aonami safety parapet';
    chunk.group.add(parapet);
    markGuardrails(chunk, parapet);
  }
  addRouteBeacons(chunk, AONAMI_GUIDES, m.beacon);
}

function addTrenches(chunk: Chunk, m: Materials) {
  for (const tunnel of AONAMI_CROSSWAY.tunnels) {
    const shellStart = Math.max(chunk.start, tunnel.start), shellEnd = Math.min(chunk.end, tunnel.end);
    if (shellEnd > shellStart) {
      const tube = new THREE.Mesh(sweep(shellStart, shellEnd, [
        [-13, -2.7], [-13, 8.45], [13, 8.45], [13, -2.7],
      ], 4), m.pier);
      tube.name = tunnel.name + ' service shell';
      chunk.group.add(tube);
    }
    for (const [a, b] of [[tunnel.start - 420, tunnel.start], [tunnel.end, tunnel.end + 360]]) {
      const start = Math.max(chunk.start, a), end = Math.min(chunk.end, b);
      if (end <= start) continue;
      for (const side of SIDES) {
        const wall = new THREE.Mesh(sweep(start, end, [
          [side * 9.25, -2.5], [side * 9.25, 0.8], [side * 10.1, 3.8], [side * 16.7, 3.8],
        ], 4), m.retaining);
        wall.name = 'Aonami approach retaining wall';
        chunk.group.add(wall);
      }
    }
  }
}

function addStructures(chunk: Chunk, m: Materials) {
  const batches: Record<string, THREE.Matrix4[]> = {};
  const add = (key: string, matrix: THREE.Matrix4) => (batches[key] ??= []).push(matrix);
  const part = (key: string, s: number, l: number, y: number, w: number, h: number, d: number) =>
    add(key, getMatrix(s, l, y, SCALE.set(w, h, d)));
  const anchor = (s: number, l: number, y: number) => {
    const point = alongside(s, l);
    point.y += y;
    return point;
  };
  function beam(key: string, a: THREE.Vector3, b: THREE.Vector3, width: number) {
    const direction = b.clone().sub(a);
    const len = direction.length();
    const angle = new THREE.Quaternion().setFromUnitVectors(UP, direction.normalize());
    add(key, new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), angle, SCALE.set(width, len, width)));
  }

  const clearance = getRoadClearance();
  for (let s = Math.ceil(chunk.start / 44) * 44; s < chunk.end; s += 44) {
    if (nearTunnel(AONAMI_CROSSWAY, s, 26)) continue;
    const point = alongside(s, 0);
    const ground = aonamiGround(point.x, point.z);
    const height = point.y - ground - 1.85;
    const width = height > 20 ? 3.5 : 2.8;
    // At the real crossing the adjacent piers carry the deck across the lower racing line.
    if (height < 1.9 || clearance?.blocksAtHeight(point.x, point.z, 3, ground, point.y - 1.45, RAIL_OFFSET)) continue;
    part('pier', s, 0, ground - point.y + height / 2, width, height, 3.2);
    part('pier', s, 0, ground - point.y + 0.48, width + 2.5, 0.96, 5.4);
    part('girder', s, 0, -2.05, RAIL_OFFSET * 1.66, 1.15, 4.15);
  }

  for (const s of BRIDGE_TOWERS) {
    if (!within(chunk, s)) continue;
    for (const side of SIDES) {
      const l = side * 9.25;
      const bottom = aboveGround(s, l);
      part('pier', s, l, (bottom + 19.8) / 2, 2.65, 19.8 - bottom, 3.8);
      part('bridgeLight', s, l, 19.93, 1.1, 0.28, 1.28);
      for (const [i, distance] of [36, 72, 111, 154].entries()) {
        const direction = s === BRIDGE_TOWERS[0] ? 1 : -1;
        beam('cable', anchor(s, l, 11.7 + i * 1.92), anchor(s + direction * distance, side * 7.75, 0.84), 0.093);
        part('girder', s + direction * distance, side * 7.56, 0.3, 0.54, 1.1, 2.1);
      }
    }
    part('pier', s, 0, 13.7, 20.9, 1.15, 2.8);
    part('girder', s, 0, 16.75, 18.4, 0.28, 0.55);
  }

  for (const s of CRANES) {
    if (!within(chunk, s)) continue;
    for (const ds of [-8, 8]) for (const l of [-31, -21.6]) {
      const base = aboveGround(s + ds, l);
      part('crane', s + ds, l, base + 9.7, 1.4, 19.4, 1.45);
      part('craneStripe', s + ds, l, base + 15.2, 1.48, 2.2, 1.51);
      beam('crane', anchor(s + ds, l, base + 3), anchor(s - ds, l, base + 14), 0.43);
      part('girder', s + ds, l, base + 0.58, 2.5, 1.16, 2.8);
    }
    part('crane', s, -48, 13.5, 58, 1.1, 4.6);
    part('craneStripe', s, -68, 13.5, 4, 1.14, 4.8);
    part('crane', s, -31, 19.2, 1.5, 12, 1.4);
    beam('cable', anchor(s, -31, 24.8), anchor(s, -74, 13.8), 0.11);
    beam('cable', anchor(s, -31, 24.8), anchor(s, -21, 13.8), 0.11);
    beam('cable', anchor(s, -61, 13.1), anchor(s, -61, 4.5), 0.085);
    part('girder', s, -61, 4.32, 2.8, 0.33, 2.4);
    part('bridgeLight', s, -31, 25.26, 0.55, 0.25, 0.55);
  }

  for (const [i, { at }] of SIGNS.entries()) {
    if (!within(chunk, at)) continue;
    for (const side of SIDES) part('girder', at, side * 8.7, 3.42, 0.31, 7.6, 0.37);
    part('girder', at, 0, 6.38, 17.75, 0.3, 0.4);
    part('girder', at, 0, 6.8, 10.9, 2.79, 0.17);
    const plate = new THREE.Mesh(PANEL, m['sign-' + i]);
    plate.applyMatrix4(getMatrix(at - 0.105, 0, 6.8, SCALE.set(10.8, 2.75, 1), Math.PI));
    chunk.group.add(plate);
  }
  for (const [key, matrices] of Object.entries(batches)) addInstances(chunk.group, BOX, m[key], matrices);
}

function addHarbourTraffic(chunk: Chunk) {
  const boats: readonly (readonly [string, number, number, number, number, number])[] = [
    ['aonami_cargo', 345, -141, -1.4, 19, 0],
    ['aonami_tug', 523, -87, -0.9, 9, -0.15],
    ['aonami_cargo', 795, -170, -1.5, 24, Math.PI],
    ['aonami_tug', 1090, -161, -0.9, 8, -0.25],
    ['aonami_cargo', 8290, 118, -1.5, 22, 0],
    ['aonami_tug', 8430, 163, -0.9, 10, 0.2],
  ];
  for (const [file, s, lateral, y, scale, angle] of boats) {
    if (!within(chunk, s)) continue;
    const point = alongside(s, lateral);
    if (aonamiOverWater(point.x, point.z)) chunk.placements[file].push({ distance: s, lateral, height: y - point.y, scale, angle });
  }
  for (let s = 180; s <= 1050; s += 130) {
    if (!within(chunk, s)) continue;
    const lateral = -65, point = alongside(s, lateral);
    if (aonamiOverWater(point.x, point.z)) chunk.placements.aonami_buoy.push({ distance: s, lateral, height: -0.65 - point.y, scale: 4.4, angle: 0 });
  }
}

function addDistricts(chunk: Chunk, m: Materials) {
  const lots: THREE.Matrix4[] = [], windows: THREE.Matrix4[] = [], decks: THREE.Matrix4[] = [];
  const tanks: THREE.Matrix4[] = [], tankCaps: THREE.Matrix4[] = [], lamps: THREE.Matrix4[] = [];
  const clearance = getRoadClearance();
  function place(file: string, s: number, lateral: number, scale: number, radius: number, angle: number) {
    const p = alongside(s, lateral);
    const level = aonamiGround(p.x, p.z);
    if (level < 0 || clearance?.blocksAtHeight(p.x, p.z, radius, level, level + scale, RAIL_OFFSET + 1)) return;
    chunk.placements[file].push({ distance: s, lateral, height: level - p.y + 0.05, angle, scale });
  }
  for (let s = Math.ceil(chunk.start / 64) * 64; s < chunk.end; s += 64) {
    const industry = s < 3400 || (s > 9990 && s < 12760);
    const high = s > 13330;
    for (const side of SIDES) {
      const r = hash(s * 0.37 + side * 91), t = hash(s * 0.63 + side * 9);
      const main = side * ((industry ? 42 : 33) + r * 16);
      const p = alongside(s, main), level = aonamiGround(p.x, p.z);
      if (level >= 0 && !clearance?.blocksAtHeight(p.x, p.z, 22, level, level + 0.7, RAIL_OFFSET + 0.8)) {
        lots.push(getMatrix(s, main, level - p.y + 0.12, SCALE.set(industry ? 36 : 30, 0.24, 54)));
        decks.push(getMatrix(s - 25, main, level - p.y + 0.46, SCALE.set(10, 0.18, 4)));
        lamps.push(getMatrix(s - 25, main, level - p.y + 0.53, SCALE.set(8, 0.12, 0.24)));
      }
      if (industry) {
        if (r < 0.26 && level >= 0 && !clearance?.blocksAtHeight(p.x, p.z, 13, level, level + 17, RAIL_OFFSET + 1.2)) {
          const h = 8 + 6 * t, diameter = 14 + 7 * t;
          tanks.push(getMatrix(s, main, level - p.y + h / 2, SCALE.set(diameter, h, diameter)));
          tankCaps.push(getMatrix(s, main, level - p.y + h - 0.35, SCALE.set(diameter + 0.9, 0.47, diameter + 0.9)));
        } else {
          place(r < 0.58 ? FREIGHT[1] : FREIGHT[2], s, main, r < 0.58 ? 13 : 9, 18, side * Math.PI / 2);
        }
        for (let i = 0; i < 3; i++) place(FREIGHT[0], s - 10 + i * 5, main + side * 25, 3.25, 4, side * Math.PI / 2);
        if (t > 0.81) place(FREIGHT[3], s + 19, main + side * 14, 24, 7, 0);
      } else {
        const index = Math.floor(OFFICE.length * r);
        const size = (index === 3 ? 19 : 45) + t * (index === 3 ? 11 : 29);
        place(OFFICE[index], s, main, size, 22, side * Math.PI / 2);
      }
      if (high && t > 0.43) place(VEGETATION[r < 0.5 ? 0 : 1], s + 21, side * (24 + r * 9), 11 + r * 8, 5.5, r * Math.PI);

      const far = side * (87 + r * 62), q = alongside(s + 12, far);
      const floor = aonamiGround(q.x, q.z), h = (industry ? 20 : 35) + 49 * t;
      if (floor >= 0 && !clearance?.blocksAtHeight(q.x, q.z, 27, floor, floor + h, RAIL_OFFSET + 1)) {
        windows.push(getMatrix(s + 12, far, floor - q.y + h / 2, SCALE.set(27 + 9 * r, h, 35 + 9 * t), 0.2 * r));
      }
    }
  }
  for (const [i, [s, side, y, width]] of [[1120, 25, 4, 8.6], [2720, -19, 3.4, 10.6], [15230, 25, 6, 12.0]].entries()) {
    if (!within(chunk, s)) continue;
    const base = aboveGround(s, side);
    const board = new THREE.Mesh(PANEL, m['facade-' + i]);
    board.applyMatrix4(getMatrix(s - 0.13, side, y, SCALE.set(width, 2.35, 1), Math.PI));
    chunk.group.add(board);
    decks.push(getMatrix(s, side, y, SCALE.set(width + 0.12, 2.47, 0.22)));
    if (base < y) for (const offset of [-2.3, 2.3]) {
      decks.push(getMatrix(s, side + offset, (base + y) / 2, SCALE.set(0.31, y - base, 0.35)));
    }
  }

  const skyline = addInstances(chunk.group, BOX, m.skyline, windows);
  for (let i = 0; skyline && i < skyline.count; i++) skyline.setColorAt(i, BUILDING_COLOURS[i % BUILDING_COLOURS.length]);
  addInstances(chunk.group, BOX, m.lot, lots);
  addInstances(chunk.group, BOX, m.girder, decks);
  addInstances(chunk.detail, BOX, m.yardLight, lamps);
  addInstances(chunk.group, TANK, m.tank, tanks);
  addInstances(chunk.group, TANK, m.tankCap, tankCaps);
}

export const AONAMI_THEME: WorldTheme = {
  models: [...OFFICE, ...FREIGHT, ...VESSELS, ...VEGETATION],
  modelGlow: Object.fromEntries(OFFICE.map(file => [file, WINDOWS])),
  kerbs: false,
  guardrails: false,
  parapetReflector: { offset: -0.145, height: 0.70 },
  reflectors: false,
  shoulderMaterial: 'pier',
  lamps: { spacing: 53, layout: 'alternate' },
  cityLight: {
    hemi: 0.72, tint: 0.36, environment: 0.43, pool: 0.63,
    sky: new THREE.Color('#7793bf'), ground: new THREE.Color('#9e8680'), fog: new THREE.Color('#414d62'),
  },
  materials() {
    const signs: Materials = {};
    for (const [i, s] of SIGNS.entries()) signs['sign-' + i] = new THREE.MeshBasicMaterial({ map: roadSign(s.kanji, s.text, s.exit) });
    for (const [i, [jp, en, ink, bg]] of FACADES.entries()) signs['facade-' + i] = new THREE.MeshBasicMaterial({ map: getSignTexture(jp, en, ink, 512, bg) });
    return {
      ...signs,
      pier: material('#a29c8e', true), girder: material('#535f67', true),
      terrain: material('#5d6765'), retaining: material('#677875', true), lot: material('#4b5158'),
      crane: material('#994b3d'), craneStripe: material('#d5d2c3'), cable: material('#939da7'),
      tank: material('#8e9b9e'), tankCap: material('#a8896f'),
      bridgeLight: illuminated(new THREE.Color(2.85, 0.14, 0.065)), yardLight: illuminated('#fed5a0'),
      water: waterMaterial('harbour'), beacon: routeBeaconMaterial(),
      skyline: buildingMaterial({ width: 2.95, height: 3.7, lit: 0.43, glass: 0.84, glow: 1.28, vary: 0.79 }),
    };
  },
  background(root, m) {
    const water = m.water as ReturnType<typeof waterMaterial>;
    const beacon = m.beacon as THREE.ShaderMaterial, skyline = m.skyline as THREE.ShaderMaterial;
    addAonamiGround(root, m.terrain, m.retaining, water);
    return {
      update(elapsed) {
        water.uniforms.time.value = elapsed;
        beacon.uniforms.clock.value = elapsed;
      },
      setAtmosphere(atmosphere, glitter) {
        const night = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.07, 0.8);
        skyline.uniforms.uNight.value = night;
        skyline.uniforms.uLight.value.copy(PIER_BLUE).lerp(NIGHT_CITY, night);
        beacon.uniforms.night.value = night;
        setWaterAtmosphere(water, atmosphere, glitter);
      },
    };
  },
  chunk(chunk, m) {
    addDeck(chunk, m);
    addTrenches(chunk, m);
    addStructures(chunk, m);
    addHarbourTraffic(chunk);
    addDistricts(chunk, m);
  },
};
