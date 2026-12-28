import * as THREE from 'three';
import { bendCentre, createTrackField, type TrackField } from '../procedural/kingdoms/field';
import { fallGeometry, fallMaterial, puffMaterial, puffMesh, setAir, type Fall, type Puff } from '../procedural/kingdoms/falls';
import { fbm, noise2, ridged } from '../procedural/kingdoms/noise';
import { kingdomRock, rockWall, towerPoints, type RockPalette, type WallPoint } from '../procedural/kingdoms/rock';
import { createShowTracks, loopFrames, pathFrames } from '../procedural/kingdoms/showTracks';
import { addMasts, mastMaterials } from '../procedural/kingdoms/steelwork';
import { buildTerrain, type Terrain } from '../procedural/kingdoms/terrain';
import { plant, plantSeed } from '../procedural/vegetation';
import { TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../track';
import { createWater, ease, hash, raceCentre, setWaterAtmosphere, type Chunk } from './common';
import { kingdomTheme } from './kingdom';

const rock: RockPalette = { dark: new THREE.Color('#41454b'), light: new THREE.Color('#7d7c78'), ledge: new THREE.Color('#40682f'), cap: new THREE.Color('#487a31') };
const moss = new THREE.Color('#2b4f25'), meadow = new THREE.Color('#567d38'), mud = new THREE.Color('#5a5138'), stone = new THREE.Color('#5c605d');
const point = new THREE.Vector3();

/** Rock walls beside the road: from and to (share of the course), side (scenery left +), offset and height over the deck. */
const GORGES = [
  [.105, .150, 1, 46, 34], [.265, .330, 1, 34, 52], [.300, .372, -1, 38, 60], [.392, .455, 1, 36, 44],
  [.442, .492, -1, 42, 70], [.700, .752, 1, 40, 58], [.770, .815, -1, 44, 48], [.930, .965, 1, 52, 40],
] as const;

/** The river: how far to the side of the road it runs. It passes under the track where the sign changes. */
const riverAt = (s: number) => Math.sin(s / 1130 + .7) * 118 + Math.sin(s / 410) * 26;

export const REINO_SELVA_THEME = kingdomTheme(track => {
  let water: THREE.ShaderMaterial, mist: THREE.ShaderMaterial;
  let field: TrackField, terrain: Terrain;
  const height = (x: number, z: number) => { const y = terrain.height(x, z); return Number.isNaN(y) ? 0 : y; };
  return {
    materials() {
      water = fallMaterial('#3f8fb4', '#f4fcff', 9.5);
      mist = puffMaterial('#ffffff', .5, 16);
      return { ...track.materials(), ...mastMaterials('#20242a', '#2d3a41'), jungleGround: kingdomRock({}, true), jungleRock: kingdomRock(), water, mist };
    },
    background(root, materials) {
      const show = createShowTracks();
      field = createTrackField();
      const spiral = bendCentre(TOTAL_LENGTH * .548, TOTAL_LENGTH * .598);
      terrain = buildTerrain(root, materials.jungleGround, field, {
        name: 'Jungle valley',
        shape(x, z, road) {
          const share = road.along / TOTAL_LENGTH, lagoon = ease(.80, .87, share) * (1 - ease(1.0, 1.04, share) * .4);
          const hills = 20 + fbm(x / 330, z / 330, 4, 5) * 58 + ridged(x / 760, z / 760, 9) * 30;
          const rim = ease(170, 900, road.distance) * (95 + 120 * ridged(x / 1300, z / 1300, 21));
          const river = Math.abs(road.lateral - riverAt(road.along)) / (1 + ease(150, 330, road.distance) * 4);
          let y = hills * (1 - .55 * lagoon) - 30 * lagoon * (1 - ease(210, 560, road.distance)) + rim;
          // The river cuts its bed, wider at the lagoon and around the great falls.
          y = Math.min(y, -7 + Math.max(0, river - 17 - 32 * lagoon) * (.62 + .2 * noise2(x / 90, z / 90, 2)));
          const pool = Math.hypot(x - spiral.x, z - spiral.z);
          return Math.min(y, -7 + Math.max(0, pool - spiral.radius - 78) * .7);
        },
        paint(x, y, z, slope, _road, out) {
          const patch = noise2(x / 46, z / 46, 3) * .5 + .5;
          out.copy(moss).lerp(meadow, patch * .8).lerp(stone, ease(.75, 1.5, slope)).lerp(mud, 1 - ease(-1, 5, y));
        },
      });
      const sea = createWater(root, raceCentre(TOTAL_LENGTH), 0);

      // The great falls: a tower of rock inside the spiral, with water on every side.
      const tower = towerPoints(spiral.x, spiral.z, spiral.radius - 74, -6, 172, 4.7);
      const inner = towerPoints(spiral.x, spiral.z, spiral.radius - 104, 120, 224, 9.1);
      for (const [points, seed] of [[tower, 41], [inner, 67]] as const) {
        const mesh = new THREE.Mesh(rockWall(points, rock, field, { seed, closed: true, back: 26 }), materials.jungleRock);
        mesh.name = 'Tower of the falls';
        root.add(mesh);
      }
      const drops: Fall[] = [];
      for (let i = 0; i < 9; i++) {
        const at = tower[Math.floor((i + .3 * hash(i * 5)) / 9 * tower.length)];
        drops.push({ ...at, top: at.top - 6, bottom: 0, width: 22 + hash(i * 3 + 1) * 22, seed: i * 7 + 3 });
      }
      for (let i = 0; i < 5; i++) { const at = inner[Math.floor(i / 5 * inner.length)]; drops.push({ ...at, top: at.top - 5, bottom: 166, width: 18 + hash(i + 4) * 12, seed: i * 11 + 90 }); }
      addFalls(root, drops, water, mist);

      // Tracks that nobody drives on: a clear blue one that winds down by the falls, orange ones on the far side.
      const wind = Array.from({ length: 15 }, (_, i) => {
        const angle = 2.1 + i * .52, r = spiral.radius + 118 + i * 9;
        return new THREE.Vector3(spiral.x + Math.cos(angle) * r, 232 - i * 13.4, spiral.z + Math.sin(angle) * r);
      });
      const keep = ({ position }: { position: THREE.Vector3 }) => field.clearAt(position.x, position.y, position.z, 11);
      show.add(pathFrames(wind, { bank: 10 }), ['aqua'], { keep, clear: true });
      for (const [share, side, level] of [[.075, -1, 62], [.24, 1, 58], [.40, -1, 66], [.66, 1, 70], [.87, -1, 46]] as const) {
        const line = Array.from({ length: 8 }, (_, i) => {
          const sample = getRoadSample(TOTAL_LENGTH * share + (i - 3.5) * 190), offset = side * (150 + 46 * Math.sin(i * 1.4 + share * 40));
          return sceneryPoint(sample, offset).setY(sample.position.y + level + 16 * Math.sin(i * 1.1 + share * 9) - 26);
        });
        show.add(pathFrames(line), ['orange', 'orange', 'cobalt'], { keep });
      }
      const far = getRoadSample(TOTAL_LENGTH * .90), base = sceneryPoint(far, 210).setY(far.position.y + 4);
      show.add(loopFrames(base, far.heading + .5, 31, 170), ['orange', 'aqua'], { keep });
      show.finish(root);
      return {
        update(elapsed) { sea.uniforms.time.value = elapsed; water.uniforms.uTime.value = mist.uniforms.uTime.value = elapsed; },
        setAtmosphere(air, glitter) {
          setWaterAtmosphere(sea, air, glitter);
          setAir(water.uniforms, air); setAir(mist.uniforms, air);
          track.setAtmosphere(air); show.setGlow(.9);
        },
        dispose() { track.dispose(); show.dispose(); },
      };
    },
    chunk(chunk, materials) {
      track.addDeck(chunk, materials, 2);
      addMasts(chunk, materials, height, { pitch: 58, above: 8 });
      addGorges(chunk, materials, field, height);
      addForest(chunk, field, height);
    },
  };

  function addGorges(chunk: Chunk, materials: Record<string, THREE.Material>, field: TrackField, ground: (x: number, z: number) => number): void {
    const { start, end } = chunk, sheets: Fall[] = [];
    for (const [index, [from, to, side, offset, over]] of GORGES.entries()) {
      const a = from * TOTAL_LENGTH, b = to * TOTAL_LENGTH;
      if (b < start || a > end) continue;
      const points: WallPoint[] = [];
      for (let k = Math.ceil(Math.max(a, start) / 7.5); k <= Math.ceil(Math.min(b, end) / 7.5); k++) {
        const s = k * 7.5, sample = getRoadSample(s);
        // The wall rises out of the ground at both ends, where it turns away from the road.
        const grow = ease(a, a + 90, s) * (1 - ease(b - 90, b, s));
        const lateral = side * (offset + 9 * noise2(s / 70, index, 13) + 62 * (1 - grow) ** 1.6);
        sceneryPoint(sample, lateral, point);
        const base = Math.min(ground(point.x, point.z), sample.position.y - 8) - 5;
        points.push({ x: point.x, z: point.z, nx: sample.right.x * side, nz: sample.right.z * side, base, top: Math.max(base + 6, sample.position.y + (over + 20 * noise2(s / 120, 3, index)) * grow - 20 * (1 - grow)) });
        const middle = Math.round((a + (b - a) * .5) / 7.5), spread = Math.floor((b - a) / 7.5 / 5);
        if (Math.abs(k - middle) % Math.max(9, spread) === 0 && grow > .95 && s >= start && s < end) sheets.push({
          x: point.x, z: point.z, nx: sample.right.x * side, nz: sample.right.z * side,
          top: points[points.length - 1].top - 5, bottom: Math.max(0, base + 5), width: 21 + hash(k) * 17, seed: k,
        });
      }
      if (points.length < 2) continue;
      const wall = new THREE.Mesh(rockWall(points, rock, field, { seed: index * 131 + 7 }), materials.jungleRock);
      wall.name = 'Gorge wall';
      wall.receiveShadow = true;
      chunk.group.add(wall);
    }
    addFalls(chunk.group, sheets.filter(({ x, z, nx, nz, width }) => field.headroom(x + nx * 9, z + nz * 9, width * .45) === Infinity), water, mist);
  }
});

function addFalls(group: THREE.Group, falls: readonly Fall[], water: THREE.Material, mist: THREE.Material): void {
  if (!falls.length) return;
  const sheets = new THREE.Mesh(fallGeometry(falls), water);
  sheets.name = 'Waterfalls';
  sheets.renderOrder = 2;
  group.add(sheets);
  const puffs: Puff[] = falls.flatMap(({ x, z, nx, nz, bottom, top, width, seed }) => Array.from({ length: 7 }, (_, i): Puff => {
    const side = (hash(seed + i) - .5) * width * 1.3, out = 7 + Math.sqrt(top - bottom) * .6 + hash(seed + i * 3) * 9;
    return { x: x + nx * out - nz * side, y: bottom + 2 + hash(seed + i * 7) * 8, z: z + nz * out + nx * side, size: 15 + width * .5 + hash(seed + i * 5) * 12, seed: seed + i * 1.7 };
  }));
  group.add(puffMesh(puffs, mist));
}

/** Rounded crowns that come up to the deck, giants over them, ferns and palms by the water. */
function addForest(chunk: Chunk, field: TrackField, ground: (x: number, z: number) => number): void {
  for (let s = Math.ceil(chunk.start / 11) * 11; s < chunk.end; s += 11) {
    const sample = getRoadSample(s);
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
      const seed = s * .71 + side * 311 + i * 53, near = i < 2;
      const lateral = side * (near ? 13 + hash(seed) * 42 : 46 + hash(seed) ** 1.35 * 250);
      sceneryPoint(sample, lateral, point);
      const y = ground(point.x + (hash(seed + 2) - .5) * 9, point.z);
      if (y < .8) continue;
      const pick = hash(seed + 5), giant = !near && pick > .84;
      const kind = y < 4 && pick < .55 ? (pick < .25 ? 'bentPalm' : 'palm') : giant ? 'kapok' : pick < .74 ? 'jungle' : pick < .80 ? 'fanPalm' : 'jungle';
      const tall = giant ? 36 + hash(seed + 7) * 17 : kind === 'jungle' ? 15 + hash(seed + 7) * 13 : 11 + hash(seed + 7) * 6;
      const room = field.headroom(point.x, point.z, tall * .5);
      if (y + tall > room) {
        // Under the deck only what fits there.
        if (room - y > 7) plant(chunk.group, { x: point.x, y: y - .4, z: point.z, height: Math.min(9, room - y - 1), kind: 'jungle', seed: plantSeed(point.x, point.z, 2) });
        continue;
      }
      plant(chunk.group, { x: point.x, y: y - .5, z: point.z, height: tall, kind, seed: plantSeed(point.x, point.z), distant: Math.abs(lateral) > 120 });
      if (near && y > 1.5) plant(chunk.group, { x: point.x + 4, y: y - .3, z: point.z - 3, height: 2.4 + hash(seed + 9) * 2, kind: pick < .5 ? 'fern' : 'shrub', seed });
    }
  }
}
