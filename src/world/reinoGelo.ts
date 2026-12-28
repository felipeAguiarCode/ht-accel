import * as THREE from 'three';
import { puffMaterial, puffMesh, setAir, type Puff } from '../procedural/kingdoms/falls';
import { createTrackField, type TrackField } from '../procedural/kingdoms/field';
import { iceBridge, iceFall, iceMaterials } from '../procedural/kingdoms/ice';
import { fbm, noise2, ridged } from '../procedural/kingdoms/noise';
import { kingdomRock, rockWall, type RockPalette, type WallPoint } from '../procedural/kingdoms/rock';
import { addAirLight } from '../render/airLights';
import { createShowTracks, loopFrames, pathFrames, type Frame } from '../procedural/kingdoms/showTracks';
import { addMasts, mastMaterials } from '../procedural/kingdoms/steelwork';
import { buildTerrain, type Terrain } from '../procedural/kingdoms/terrain';
import { translucent } from '../render/subsurface';
import { TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../track';
import { ease, getTerrainStrip, hash, type Chunk, type Materials } from './common';
import { kingdomTheme } from './kingdom';
import { lavaRiver, setLavaAir } from '../procedural/kingdoms/lava';
import { addEmbers, emberMaterial } from './reinoVulcao';

const rock: RockPalette = { dark: new THREE.Color('#1d212d'), light: new THREE.Color('#4a5061'), ledge: new THREE.Color('#dfeaf8'), cap: new THREE.Color('#e9f2fd') };
const basalt = new THREE.Color('#23273a'), slate = new THREE.Color('#454b60'), snow = new THREE.Color('#e6effc'), frost = new THREE.Color('#9fbfe6');
const point = new THREE.Vector3(), color = new THREE.Color();

/** Where the ice ends and the gorge begins, as shares of the course. */
const gorge = (share: number) => ease(.17, .27, share);
/** The lava: its offset from the road (scenery left +) and its depth under it. It crosses under the course now and then. */
const lavaAt = (s: number) => 34 * Math.tanh(2.6 * Math.sin(s / 520 + .4)) + 7 * Math.sin(s / 83);
const LAVA = { depth: 24, half: 8.5, from: .245 };
/** Rock walls: share of the course from and to, offset and height over the road, on both sides. */
const WALLS = [
  [.062, .096, 1, 44, 30], [.125, .160, -1, 46, 34], [.205, .352, 1, 47, 92], [.212, .360, -1, 50, 104], [.366, .486, 1, 58, 78], [.374, .470, -1, 60, 84],
  [.484, .628, -1, 56, 92], [.500, .612, 1, 58, 70], [.626, .752, 1, 57, 88], [.642, .744, -1, 60, 96], [.758, .884, -1, 58, 80], [.766, .872, 1, 58, 92], [.886, .990, 1, 56, 84], [.898, .984, -1, 60, 74],
] as const;
const BRIDGES = [.243, .292, .338, .545] as const;

export const REINO_GELO_THEME = kingdomTheme(track => {
  let field: TrackField, terrain: Terrain, breath: THREE.ShaderMaterial, lava: THREE.ShaderMaterial;
  const ground = (x: number, z: number) => { const y = terrain.height(x, z); return Number.isNaN(y) ? 0 : y; };
  return {
    materials() {
      breath = puffMaterial('#cfe3ff', .30, 9);
      lava = lavaRiver();
      return {
        ...track.materials(), ...mastMaterials('#171b26', '#2d6f9c'), ...iceMaterials(), breath,
        // Snow lets light in; the dark rock beside it, by its own colour, hardly any.
        iceGround: translucent(kingdomRock(), 'snow'), iceRock: translucent(kingdomRock(), 'snow'),
        iceLava: lava, iceEmbers: emberMaterial(),
      };
    },
    background(root, materials) {
      const show = createShowTracks();
      field = createTrackField();
      terrain = buildTerrain(root, materials.iceGround, field, {
        name: 'Ice canyon', near: [17, 360], far: [84, 1500],
        shape(x, z, { along, lateral, distance, y }) {
          const deep = gorge(along / TOTAL_LENGTH), run = Math.max(0, distance - 40);
          const crown = y - 9 + fbm(x / 170, z / 170, 4, 3) * 26 + ease(60, 420, distance) * (50 + 170 * ridged(x / 620, z / 620, 7));
          const wall = y - LAVA.depth - 1 + noise2(x / 38, z / 38, 2) * 3.5 + ease(0, 150, run) * (128 + 90 * ridged(x / 300, z / 300, 5)) + ease(90, 900, run) * 150 * ridged(x / 900, z / 900, 15);
          const river = Math.abs(lateral - lavaAt(along));
          const cut = along / TOTAL_LENGTH > LAVA.from - .02 ? y - LAVA.depth - 5 + Math.max(0, river - LAVA.half + 1) * .95 : Infinity;
          return Math.min(crown + (wall - crown) * deep, cut);
        },
        paint(x, y, z, slope, { along, lateral, distance, y: deck }, out) {
          const deep = gorge(along / TOTAL_LENGTH), grain = noise2(x / 34, z / 34, 8) * .5 + .5;
          const shelf = noise2(x / 21, z / 21, 31) * .5 + .5;
          const cold = (1 - ease(.55, 1.15, slope + (grain - .5) * .5 - (shelf > .62 ? .5 : 0))) * (1 - deep * (1 - ease(-8, 34, y - deck)));
          out.copy(basalt).lerp(slate, grain * .8).lerp(frost, cold * .7).lerp(snow, cold * (.55 + .45 * grain));
          if (along / TOTAL_LENGTH < LAVA.from) return 0;
          const river = Math.abs(lateral - lavaAt(along));
          return distance > 260 ? 0 : deep * Math.exp(-Math.max(0, river - LAVA.half) / 17) * (1 - ease(deck - LAVA.depth + 4, deck + 26, y));
        },
      });
      const keep = ({ position }: Frame) => field.clearAt(position.x, position.y, position.z, 11);
      // Tracks in ribbons high over the gorge.
      for (const [share, side, level, colours] of [[.05, 1, 30, ['ember', 'cobalt']], [.14, -1, 34, ['glacier', 'cobalt']], [.30, 1, 74, ['ember', 'cobalt']], [.42, -1, 52, ['cobalt', 'ember']], [.55, 1, 60, ['ember']], [.67, -1, 50, ['cobalt', 'glacier']], [.80, 1, 58, ['ember', 'cobalt']], [.93, -1, 46, ['ember']]] as const) {
        const line = Array.from({ length: 9 }, (_, i) => {
          const sample = getRoadSample(TOTAL_LENGTH * share + (i - 4) * 120);
          return sceneryPoint(sample, side * 74 * Math.cos(i * .82 + share * 13)).setY(sample.position.y + level + 9 * Math.sin(i * 1.2));
        });
        show.add(pathFrames(line, { bank: 12 }), colours, { keep });
      }
      const top = getRoadSample(TOTAL_LENGTH * .085), base = sceneryPoint(top, -130).setY(top.position.y + 2);
      show.add(loopFrames(base, top.heading - .4, 34, 170), ['cobalt', 'ember'], { keep });
      show.finish(root);
      const embers = (materials.iceEmbers as THREE.ShaderMaterial).uniforms.elapsed;
      return {
        update(elapsed) { lava.uniforms.uTime.value = embers.value = breath.uniforms.uTime.value = elapsed; },
        setAtmosphere(air) { setAir(breath.uniforms, air); setLavaAir(lava, air); track.setAtmosphere(air); show.setGlow(1.35); },
        dispose() { track.dispose(); show.dispose(); },
      };
    },
    chunk(chunk, materials) {
      track.addDeck(chunk, materials, 2);
      addMasts(chunk, materials, ground, { pitch: 66, above: 5 });
      addWalls(chunk, materials);
      addLava(chunk, materials);
      if (chunk.end / TOTAL_LENGTH > LAVA.from + .02) addEmbers(chunk, materials.iceEmbers);
      for (const [i, share] of BRIDGES.entries()) {
        const s = share * TOTAL_LENGTH;
        if (s >= chunk.start && s < chunk.end) iceBridge(chunk.group, materials, s, i * 19 + 3);
      }
    },
  };

  function addWalls(chunk: Chunk, materials: Materials): void {
    const { start, end } = chunk, puffs: Puff[] = [];
    for (const [index, [from, to, side, offset, over]] of WALLS.entries()) {
      const a = from * TOTAL_LENGTH, b = to * TOTAL_LENGTH;
      if (b < start || a > end) continue;
      const points: WallPoint[] = [];
      for (let k = Math.ceil(Math.max(a, start) / 7); k <= Math.ceil(Math.min(b, end) / 7); k++) {
        const s = k * 7, sample = getRoadSample(s), share = s / TOTAL_LENGTH;
        const grow = ease(a, a + 80, s) * (1 - ease(b - 80, b, s));
        sceneryPoint(sample, side * (offset + 8 * noise2(s / 60, index, 13) + 58 * (1 - grow) ** 1.6), point);
        const base = Math.min(ground(point.x, point.z), sample.position.y - 10) - 7;
        const nx = sample.right.x * side, nz = sample.right.z * side;
        const top = Math.max(base + 6, sample.position.y + (over + 24 * noise2(s / 95, 5, index)) * grow - 24 * (1 - grow));
        points.push({ x: point.x, z: point.z, nx, nz, base, top, heat: share > LAVA.from ? .85 * ease(.25, .32, share) : 0 });
        // Frozen falls lit from inside, wider on the glacier.
        const every = share < .36 ? 15 : 21;
        if (s >= start && s < end && grow > .9 && (k + index * 5) % every === 0 && field.headroom(point.x + nx * 5, point.z + nz * 5, 6) === Infinity) {
          const bottom = Math.max(base + 7, sample.position.y - (share > LAVA.from ? 9 : 14)), width = 22 + hash(k * 3) * 17;
          addAirLight(chunk.group, { x: point.x + nx * 9, y: (top + bottom) / 2, z: point.z + nz * 9, color: '#2f8cff', power: .22, radius: 30, carry: 200 });
          iceFall(chunk.group, materials, { x: point.x + nx * 1.5, z: point.z + nz * 1.5, nx, nz, top: top - 4, bottom, width, seed: k });
          for (let i = 0; i < 4; i++) puffs.push({ x: point.x + nx * (8 + i * 2) - nz * (i - 1.5) * width * .3, y: bottom + 3, z: point.z + nz * (8 + i * 2) + nx * (i - 1.5) * width * .3, size: 18 + hash(k + i) * 10, seed: k + i * 1.7 });
        }
      }
      if (points.length < 2) continue;
      const wall = new THREE.Mesh(rockWall(points, rock, field, { seed: index * 97 + 11, back: 30 }), materials.iceRock);
      wall.name = 'Canyon wall';
      wall.receiveShadow = true;
      chunk.group.add(wall);
    }
    if (puffs.length) chunk.group.add(puffMesh(puffs, materials.breath));
  }

  function addLava(chunk: Chunk, materials: Materials): void {
    const start = Math.max(chunk.start, LAVA.from * TOTAL_LENGTH), { end } = chunk;
    if (start >= end - 4) return;
    const edges = [1, 0, -1].map(edge => (s: number) => lavaAt(s) + edge * (LAVA.half + 1.6 * Math.sin(s / 37)));
    const strip = getTerrainStrip(start, end, edges, (s, lateral, _index, y) => {
      sceneryPoint(getRoadSample(s), lateral, point);
      return { y: Math.min(y - LAVA.depth, field.headroom(point.x, point.z, 1) - 2), color };
    }, 4);
    const count = strip.getAttribute('position').count, uv = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) { uv[i * 2] = (i % 3 - 1) * LAVA.half; uv[i * 2 + 1] = start + (end - start) * Math.floor(i / 3) / (count / 3 - 1); }
    strip.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const river = new THREE.Mesh(strip, materials.iceLava);
    river.name = 'Lava river';
    chunk.group.add(river);
    for (let s = Math.ceil(start / 44) * 44; s < end; s += 44) {
      const sample = getRoadSample(s);
      sceneryPoint(sample, lavaAt(s), point);
      addAirLight(chunk.group, { x: point.x, y: sample.position.y - LAVA.depth + 3, z: point.z, color: '#ff3a05', power: .42, radius: 36, carry: 230 });
    }
  }
});
