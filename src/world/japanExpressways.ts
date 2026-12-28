import * as THREE from 'three';
import { getRoadSample, sceneryPoint, RAIL_OFFSET } from '../track';
import { JAPAN_EXPRESSWAYS, type ExpresswayId } from '../tracks/japanExpressways';
import {
  addInstances,
  blocksRoad,
  getMatrix,
  getSignTexture,
  hash,
  markGuardrails,
  UP,
  type WorldTheme,
} from './common';
import { buildingMaterial } from './miami';
import { junctionSign } from '../procedural/roadSigns';
import { addTunnels, nearTunnel, sweep } from './tunnels';
import { setWaterAtmosphere, waterMaterial } from '../procedural/water';

const box = new THREE.BoxGeometry(1, 1, 1);
const drum = new THREE.CylinderGeometry(0.5, 0.5, 1, 16);
const panel = new THREE.PlaneGeometry(1, 1);
const steel = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.78 });
const ground = -3;
const nightLight = new THREE.Color(0.25, 0.26, 0.37);
const cladding = ['#d2c9b8', '#91a1a8', '#a9ada2', '#b9a193', '#83919c'].map((c) => new THREE.Color(c));
const unit = new THREE.Vector3();
const STAYS = [21625, 22135];

export function expresswayTheme(id: ExpresswayId): WorldTheme {
  const circuit = JAPAN_EXPRESSWAYS.find((c) => c.id === id)!;
  const bay = id === 'wangan-west',
    city = id === 'hanshin-run';
  const shield = bay ? 'B' : city ? '1' : 'K1';
  // Water under the actual crossings. The rest of the harbour and city floor sits under the deck.
  const waterways = bay
    ? [
        [17580, 18170],
        [21350, 22420],
      ]
    : city
      ? [
          [1470, 1570],
          [2050, 2130],
          [5430, 5480],
        ]
      : [
          [6100, 6470],
          [13780, 13890],
        ];
  const overWater = (s: number) => waterways.some(([a, b]) => s >= a && s < b);
  return {
    models: [],
    kerbs: false,
    guardrails: false,
    parapetReflector: { offset: -0.122, height: 0.80 },
    shoulderMaterial: 'pier',
    lamps: { spacing: bay ? 68 : 48, layout: 'alternate' },
    tunnels: (chunk, route, materials) => addTunnels(chunk, route, materials, -2 * RAIL_OFFSET - 0.45),
    cityLight: {
      hemi: 0.8,
      tint: 0.32,
      environment: 0.26,
      pool: 0.54,
      sky: new THREE.Color('#918aa8'),
      ground: new THREE.Color('#948477'),
      fog: new THREE.Color(city ? '#696079' : '#546376'),
    },
    materials() {
      const signs = Object.fromEntries(
        circuit.stages.map((stage, i) => [
          'exit' + i,
          new THREE.MeshBasicMaterial({
            map: junctionSign(
              stage.jp,
              stage.name,
              circuit.stages[Math.min(i + 1, circuit.stages.length - 1)].jp,
              circuit.stages[Math.min(i + 1, circuit.stages.length - 1)].name,
              shield,
            ),
          }),
        ]),
      );
      const advertising = city
        ? Object.fromEntries(
            [
              ['道頓堀', 'DOTONBORI', '#ffeaca', '#a23749'],
              ['演芸', 'COMEDY HALL', '#e8ffff', '#17718a'],
              ['なんば', 'NAMBA', '#fff5c4', '#9b532e'],
            ].map(([jp, en, ink, bg], i) => [
              'bill' + i,
              new THREE.MeshBasicMaterial({ map: getSignTexture(jp, en, ink, 512, bg) }),
            ]),
          )
        : {};
      const barrier = steel('#b5b4a9');
      barrier.side = THREE.DoubleSide;
      return {
        ...signs,
        ...advertising,
        barrier,
        office: buildingMaterial({
          width: 2.8,
          height: 3.5,
          lit: city ? 0.56 : 0.32,
          glass: 0.74,
          glow: 1.55,
          vary: 0.65,
        }),
        siding: steel('#8b9da2'),
        pier: steel('#a1a29b'),
        truss: steel(bay ? '#c75c42' : '#528983'),
        enamel: steel('#d3d4c4'),
        floor: steel(city ? '#75716c' : '#757975'),
        harbour: waterMaterial(city ? 'river' : bay ? 'sea' : 'harbour'),
        signal: new THREE.MeshBasicMaterial({ color: '#ffc074' }),
        tank: steel('#c2c1b3'),
        street: steel('#4d5259'),
        runwayLight: new THREE.MeshBasicMaterial({ color: '#6dcaff' }),
      };
    },
    background(root, m) {
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(65000, 65000).rotateX(-Math.PI / 2), m.floor);
      floor.position.y = ground;
      root.add(floor);
      for (const [a, b] of waterways) {
        const sample = getRoadSample((a + b) / 2);
        const water = new THREE.Mesh(
          new THREE.PlaneGeometry(city ? 950 : 3000, b - a).rotateX(-Math.PI / 2),
          m.harbour,
        );
        water.rotation.y = sample.heading;
        water.position.set(sample.position.x, ground + 0.16, sample.position.z);
        root.add(water);
      }
      const office = m.office as THREE.ShaderMaterial;
      const water = m.harbour as THREE.ShaderMaterial;
      return {
        update(elapsed) {
          water.uniforms.time.value = elapsed;
        },
        setAtmosphere(atmosphere, sun) {
          setWaterAtmosphere(water, atmosphere, sun);
          const night = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.1, 0.9);
          office.uniforms.uNight.value = night;
          office.uniforms.uLight.value.setRGB(1, 1, 1).lerp(nightLight, night);
        },
      };
    },
    chunk(chunk, m) {
      const batches = new Map<string, THREE.Matrix4[]>();
      function add(key: string, matrix: THREE.Matrix4) {
        const batch = batches.get(key);
        if (batch) batch.push(matrix);
        else batches.set(key, [matrix]);
      }
      function part(key: string, s: number, side: number, y: number, w: number, h: number, d: number) {
        add(key, getMatrix(s, side, y, unit.set(w, h, d)));
      }
      // A beam joins its actual world-space endpoints, even as the viaduct changes grade or direction.
      function beam(key: string, a: THREE.Vector3, b: THREE.Vector3, width: number) {
        const delta = b.clone().sub(a);
        const length = delta.length();
        const rotation = new THREE.Quaternion().setFromUnitVectors(UP, delta.normalize());
        add(
          key,
          new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), rotation, new THREE.Vector3(width, length, width)),
        );
      }
      function anchor(s: number, side: number, height: number) {
        const p = sceneryPoint(getRoadSample(s), side);
        p.y += height;
        return p;
      }
      function within(s: number) {
        return s >= chunk.start && s < chunk.end;
      }
      for (const side of [-1, 1]) {
        const edge = RAIL_OFFSET * side;
        const wall = new THREE.Mesh(
          sweep(
            chunk.start,
            chunk.end,
            [
              [edge - side * 0.24, -0.45],
              [edge - side * 0.24, 0.2],
              [edge - side * 0.06, 0.95],
              [edge + side * 0.23, 0.95],
              [edge + side * 0.3, -0.45],
            ],
            5,
          ),
          m.barrier,
        );
        chunk.group.add(wall);
        markGuardrails(chunk, wall);
      }
      for (let s = Math.ceil(chunk.start / 104) * 104; s < chunk.end; s += 104) {
        if (overWater(s) || overWater(s - 45) || overWater(s + 45)) continue;
        const base = ground - getRoadSample(s).position.y;
        part('street', s, 0, base + 0.04, 360, 0.06, 7);
        for (const side of [-1, 1]) {
          const n = hash(s * 0.15 + side),
            apron = bay && s > 4900 && s < 10000;
          const radius = 125 + 65 * n;
          if (!apron && !blocksRoad(s, side * radius, 39)) {
            const height = city ? 30 + 62 * n : bay ? 9 + 28 * n : 16 + 45 * n;
            part('office', s, side * radius, base + height / 2, 24 + 16 * n, height, 29 + 12 * n);
            if (n > 0.35) part('siding', s, side * radius, base + height + 1.8, 12, 3.6, 15);
          }
          if (bay && !apron && n > 0.3 && !blocksRoad(s, side * 97, 22)) {
            for (let i = 0; i < 4; i++) {
              const stacks = 1 + Math.floor(hash(s + i) * 3);
              part(i % 2 ? 'truss' : 'siding', s + i * 3.1, side * 97, base + stacks * 1.35, 12, stacks * 2.7, 2.55);
            }
          }
        }
      }
      if (bay)
        for (let s = Math.ceil(chunk.start / 32) * 32; s < chunk.end; s += 32) {
          if (s < 7000 || s > 8780) continue;
          const base = ground - getRoadSample(s).position.y;
          part('street', s, -132, base + 0.09, 41, 0.12, 32.2);
          part('white', s, -132, base + 0.18, 0.75, 0.03, 12);
          for (const ls of [-152, -112]) part('runwayLight', s, ls, base + 0.45, 0.55, 0.65, 0.55);
        }
      // The separate carriageway is visible across the median on the two Shuto routes.
      const divided = !city;
      if (divided) {
        const inner = -RAIL_OFFSET - 0.45,
          outer = inner - RAIL_OFFSET * 2;
        const deck = new THREE.Mesh(
          sweep(
            chunk.start,
            chunk.end,
            [
              [outer, -1.45],
              [outer, -0.24],
              [inner, -0.24],
              [inner, -1.45],
            ],
            5,
          ),
          m.barrier,
        );
        chunk.group.add(deck);
        const asphalt = new THREE.Mesh(
          sweep(
            chunk.start,
            chunk.end,
            [
              [outer + 0.28, -0.2],
              [inner - 0.28, -0.2],
            ],
            5,
          ),
          m.road,
        );
        chunk.group.add(asphalt);
        chunk.group.add(
          new THREE.Mesh(
            sweep(chunk.start, chunk.end, [
              [outer, -0.5],
              [outer, 0.7],
              [outer + 0.34, 0.7],
              [outer + 0.34, -0.2],
            ]),
            m.barrier,
          ),
        );
        for (let s = Math.ceil(chunk.start / 16) * 16; s < chunk.end; s += 16) {
          for (let i = 1; i < circuit.lanes.length; i++)
            part('white', s, outer + ((inner - outer) * i) / circuit.lanes.length, -0.16, 0.13, 0.035, 6);
        }
      }
      for (let s = Math.ceil(chunk.start / 48) * 48; s < chunk.end; s += 48) {
        const roadY = getRoadSample(s).position.y,
          base = ground - roadY;
        const pierHeight = -base - 1;
        part('pier', s, 0, base + pierHeight / 2, 2.3, pierHeight, 3.5);
        part('pier', s, 0, -1.1, RAIL_OFFSET * 1.65, 1.4, 3.7);
        if (divided) part('pier', s, -RAIL_OFFSET * 2.1, base + pierHeight / 2, 2.3, pierHeight, 3.5);
        if (overWater(s)) continue;
        for (const side of [-1, 1]) {
          const n = hash(s * 0.49 + side * 21),
            r = hash(s * 0.27 + side);
          const airport = bay && s > 4900 && s < 10000;
          const industrial = !city && (bay ? s > 14700 : s > 5500 && s < 14500);
          // Two rows of offices in Osaka. Waterfront sheds are long and low, with open yards in between.
          const centre = side * (city ? 25 + 12 * n : 47 + 28 * n),
            width = city ? 17 + 9 * r : 26 + 11 * r;
          const depth = city ? 22 + 14 * r : 28 + 13 * r;
          if (blocksRoad(s, centre, Math.hypot(width, depth) * 0.5)) continue;
          if (industrial && n < 0.37) {
            const h = 9 + 7 * r,
              diameter = 15 + 9 * r;
            part('tank', s, centre, base + h / 2, diameter, h, diameter);
            part('tank', s, centre, base + h - 0.3, diameter + 1, 0.8, diameter + 1);
            part('truss', s + 11, centre - side * 9, base + 5, 2.2, 1, 25);
            for (const ds of [5, 17]) part('pier', s + ds, centre - side * 9, base + 2.5, 0.55, 5, 0.55);
            if (r > 0.52) {
              part('siding', s - 8, centre + side * 12, base + 17, 2.5, 34, 2.5);
              part('truss', s - 8, centre + side * 12, base + 30, 2.6, 3, 2.6);
              part('signal', s - 8, centre + side * 12, base + 34, 1, 0.48, 1);
            }
          } else {
            const h = city ? 20 + n * n * 55 : airport ? 9 + 4 * n : industrial ? 8 + 6 * n : 13 + 13 * r;
            part(city || (!industrial && !airport) ? 'office' : 'siding', s, centre, base + h / 2, width, h, depth);
            part('pier', s, centre, base + h + 0.3, width + 1.4, 0.7, depth + 1.4);
            if (industrial || airport) {
              for (const offset of [-0.27, 0, 0.27]) {
                part('street', s + offset * depth, centre - side * (width * 0.5 + 0.1), base + 2.8, 0.24, 5.6, 4.45);
                part('enamel', s + offset * depth, centre - side * (width * 0.5 + 0.6), base + 5.8, 1.2, 0.3, 5.25);
              }
              part('siding', s + 4, centre, base + h + 1, width * 0.21, 1.8, depth * 0.36);
            }
            if (city && n > 0.27) part('siding', s, centre + side * 2, base + h + 2, width * 0.4, 3.8, depth * 0.35);
            if (city && s > 4950 && s < 7150 && r > 0.48) {
              const face = getMatrix(
                s - depth / 2 - 0.2,
                centre,
                base + h * 0.7,
                unit.set(width * 0.86, 5, 1),
                Math.PI,
              );
              add('bill' + Math.floor(n * 3), face);
            }
            if (city && r > 0.43) {
              const back = centre + side * 53,
                tower = h + 20 + 38 * r;
              if (!blocksRoad(s, back, 22)) part('office', s, back, base + tower / 2, 25, tower, 27);
            }
          }
        }
      }
      // Container cranes at Oi and Ogishima. Cantilevers project toward the docks.
      if (bay)
        for (let s = Math.ceil(chunk.start / 390) * 390; s < chunk.end; s += 390) {
          if ((s > 2400 && s < 16200) || overWater(s)) continue;
          const base = ground - getRoadSample(s).position.y;
          for (const ls of [67, 86]) for (const ds of [-7, 7]) part('truss', s + ds, ls, base + 17, 2.1, 34, 2.1);
          part('truss', s, 77, base + 34, 24, 3, 17);
          part('truss', s, 64, base + 38, 55, 2.3, 3);
          beam('enamel', anchor(s, 40, base + 38), anchor(s, 82, base + 48), 0.7);
          part('truss', s, 82, base + 41, 2.8, 15, 3);
          part('signal', s, 82, base + 48.7, 0.9, 0.45, 0.9);
        }
      if (bay && within(7660)) {
        const s = 7660,
          base = ground - getRoadSample(s).position.y;
        part('enamel', s, -85, base + 24, 6, 48, 6);
        part('office', s, -85, base + 49, 16, 5, 14);
        part('pier', s, -85, base + 52, 18, 1, 16);
        part('signal', s, -85, base + 54, 0.7, 3, 0.7);
      }
      if (bay)
        for (const s of STAYS)
          if (within(s)) {
            for (const side of [-1, 1]) {
              const median = -RAIL_OFFSET - 0.2;
              const foot = anchor(s, median + side * 17, -2),
                peak = anchor(s, median + side * 3, 65);
              beam('enamel', foot, peak, 3);
              for (let i = 1; i <= 7; i++)
                for (const direction of [-1, 1]) {
                  const at = s + direction * (18 + i * 27),
                    lateral = side > 0 ? RAIL_OFFSET : -3 * RAIL_OFFSET - 0.45;
                  beam('enamel', anchor(s, median + side * (7 - i * 0.55), 42 + 3 * i), anchor(at, lateral, 1.2), 0.28);
                  part('pier', at, lateral, 0.7, 1, 1.45, 2.4);
                }
            }
            beam('enamel', anchor(s, -RAIL_OFFSET - 11, 27), anchor(s, -RAIL_OFFSET + 11, 27), 2.6);
          }
      // Free-flow toll canopy at Daishi, with all posts beyond the shoulders.
      if (id === 'yokohane-down' && within(7160)) {
        for (const s of [7155, 7165]) for (const side of [-1, 1]) part('pier', s, side * 8, 4.5, 0.75, 9, 0.75);
        part('truss', 7160, 0, 9.1, 21, 1, 15);
        for (const lane of circuit.lanes) part('signal', 7152, lane, 8.45, 1.5, 0.4, 0.36);
      }
      for (let s = Math.ceil((chunk.start - 180) / 810) * 810 + 180; s < chunk.end; s += 810) {
        if (s < 0 || s > circuit.profile.length - 90 || nearTunnel(circuit, s, 45)) continue;
        const i = Math.max(
          0,
          circuit.stages.findIndex((stage) => s < stage.end),
        );
        part('siding', s, -RAIL_OFFSET - 1, 3.9, 0.46, 7.8, 0.46);
        part('siding', s, -RAIL_OFFSET * 0.5, 7.7, RAIL_OFFSET + 2, 0.4, 0.45);
        add('exit' + i, getMatrix(s - 0.3, -RAIL_OFFSET * 0.65, 7.6, unit.set(7.4, 2.25, 1), Math.PI));
      }
      for (const [key, matrices] of batches) {
        const geometry = key === 'tank' ? drum : key.startsWith('exit') || key.startsWith('bill') ? panel : box;
        const mesh = addInstances(chunk.group, geometry, m[key], matrices);
        if (mesh && key === 'office')
          matrices.forEach((_, i) => mesh.setColorAt(i, cladding[Math.floor(hash(chunk.start + i) * cladding.length)]));
      }
    },
  };
}
