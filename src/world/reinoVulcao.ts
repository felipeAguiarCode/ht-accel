import * as THREE from 'three';
import { addAirLight } from '../render/airLights';
import { CHASM, buildMassif, massifHeight } from '../procedural/massif';
import { createOrangeTrack } from '../procedural/orangeTrack/track';
import { createTrackGates } from '../procedural/orangeTrack/trackGates';
import { stonework } from '../procedural/kingdoms/rock';
import { RAIL_OFFSET, ROSSO_TRACK, TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../track';
import { addInstances, ease, getRoadClearance, getTerrainStrip, hash, type Chunk, type Materials, type WorldTheme } from './common';
import { massifMesh } from './massifMesh';

const basalt = new THREE.Color('#282632');
const scoria = new THREE.Color('#6d4545');
const ash = new THREE.Color('#726270');
const color = new THREE.Color();
const point = new THREE.Vector3();
const rocks = new THREE.DodecahedronGeometry(1, 0);
const matrix = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const size = new THREE.Vector3();
const up = new THREE.Vector3(0, 1, 0);
const material = (options: THREE.MeshStandardMaterialParameters) => stonework(new THREE.MeshStandardMaterial({ roughness: .94, ...options }));

function lavaTexture(): THREE.DataTexture {
  const side = 64;
  const pixels = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const k = (y * side + x) * 4;
    const grain = hash(x + y * 71);
    const seam = Math.abs(Math.sin(x * Math.PI / 16 + Math.sin(y * Math.PI / 16) * 1.5));
    const crust = ease(.07, .26, seam);
    const heat = Math.round((1 - crust) * 117 + grain * 16);
    pixels.set([255 - 43 * crust, 39 + heat, 6 + 12 * (1 - crust), 255], k);
  }
  const texture = new THREE.DataTexture(pixels, side, side);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function emberMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { elapsed: { value: 0 } },
    vertexShader: `
      attribute float heat;
      uniform float elapsed;
      varying float glow;
      void main() {
        float life = fract(heat + elapsed * (.17 + heat * .13));
        vec3 p = position + vec3(sin(life * 5.5 + heat * 31.0) * 2.8, 14.0 * life, life * 12.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((90.0 + heat * 110.0) / max(6.0, -mv.z), 1.4, 8.0);
        glow = sin(life * 3.14159) * (1.0 - smoothstep(140.0, 385.0, -mv.z));
      }`,
    fragmentShader: `
      varying float glow;
      void main() {
        float r = distance(gl_PointCoord, vec2(.5));
        vec3 fire = mix(vec3(1.0, .19, .015), vec3(1.0, .76, .32), 1.0 - smoothstep(.02, .28, r));
        gl_FragColor = vec4(fire, glow * (1.0 - smoothstep(.12, .5, r)));
      }`,
  });
}

/** Irregular cones with raised crater rims and lava running down the radial gullies. */
function addCrater(root: THREE.Group, x: number, y: number, z: number, radius: number, height: number, seed: number, materials: Materials) {
  const rings = [[1, -.12], [.82, .08], [.62, .29], [.46, .52], [.33, .77], [.22, .96], [.16, 1], [.125, .86], [.065, .79]] as const;
  const sides = 34;
  const vertices: number[] = [], indices: number[] = [], colors: number[] = [], uv: number[] = [];
  const rock = (ring: number, angle: number, lift = 0) => {
    const [r, elevation] = rings[ring];
    const rib = .79 + .17 * Math.sin(angle * 7 + seed) + .14 * Math.sin(angle * 13 - seed * .6);
    return [x + Math.cos(angle) * radius * r * rib, y + height * (elevation + .023 * Math.sin(angle * 7 + ring)) + lift, z + Math.sin(angle) * radius * r * rib];
  };
  for (let row = 0; row < rings.length; row++) for (let i = 0; i <= sides; i++) {
    vertices.push(...rock(row, i / sides * Math.PI * 2));
    color.copy(basalt).lerp(scoria, .2 + hash(i % sides + row * 47 + seed) * .54);
    colors.push(color.r, color.g, color.b);
    if (row && i) {
      const corner = row * (sides + 1) + i;
      indices.push(corner - sides - 2, corner - sides - 1, corner, corner - sides - 2, corner, corner - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const cone = new THREE.Mesh(geometry, materials.volcanoRock);
  cone.name = 'Procedural basalt volcano';
  root.add(cone);

  const molten = new THREE.Mesh(new THREE.CircleGeometry(radius * .105, 28), materials.volcanoLava);
  molten.rotation.x = -Math.PI / 2;
  molten.position.set(x, y + height * .815, z);
  root.add(molten);
  // The glow that stands over the crater.
  addAirLight(root, { x, y: y + height * .97, z, color: '#ff4a10', power: 3, radius: radius * .62, carry: 1500 });
  for (const direction of [1.23, 2.98, 4.79]) {
    vertices.length = indices.length = uv.length = 0;
    for (let row = 0; row <= 6; row++) {
      const angle = direction + seed * .4 + .08 * Math.sin(row * 1.38 + seed);
      const width = .067 - row * .007;
      vertices.push(...rock(row, angle - width, 9), ...rock(row, angle + width, 9));
      uv.push(0, row * .44, 1, row * .44);
      if (row) indices.push(row * 2 - 2, row * 2, row * 2 - 1, row * 2 - 1, row * 2, row * 2 + 1);
    }
    const flow = new THREE.BufferGeometry();
    flow.setIndex(indices);
    flow.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    flow.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const lava = new THREE.Mesh(flow, materials.volcanoLava);
    lava.name = 'Molten lava flow';
    root.add(lava);
  }
}

export function addEmbers(chunk: Chunk, mat: THREE.Material) {
  const vertices: number[] = [], heats: number[] = [];
  for (let s = Math.ceil(chunk.start / 7) * 7; s < chunk.end; s += 7) {
    const road = getRoadSample(s);
    for (let i = 0; i < 5; i++) {
      const seed = s * 11.61 + i * 19.7;
      const side = i % 2 ? 1 : -1;
      sceneryPoint(road, side * (10 + hash(seed) * 28), point);
      vertices.push(point.x, road.position.y + hash(seed + 3) * 12 - 6, point.z);
      heats.push(hash(seed + 4));
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('heat', new THREE.Float32BufferAttribute(heats, 1));
  const embers = new THREE.Points(geometry, mat);
  embers.name = 'Windborne embers';
  embers.raycast = () => {};
  chunk.detail.add(embers);
}

export function volcanoTheme(closed = false): WorldTheme {
  let massif: ReturnType<typeof buildMassif>;
  let lapLength = 0;
  const track = createOrangeTrack();
  const vergeWidth = 35;
  const wave = (s: number, frequency: number) => lapLength
    ? s * Math.round(frequency * lapLength / (2 * Math.PI)) * 2 * Math.PI / lapLength
    : s * frequency;
  /** 0 on solid ground, 1 over the chasm of a broken bridge. */
  const chasm = (s: number) => {
    let open = 0;
    for (const gap of ROSSO_TRACK.gaps ?? []) open = Math.max(open, ease(gap.start + 1, gap.start + 11, s) * (1 - ease(gap.end - 11, gap.end - 1, s)));
    return open;
  };
  const ground = (s: number, lateral: number) => {
    const edge = Math.abs(lateral) - RAIL_OFFSET;
    sceneryPoint(getRoadSample(s), lateral, point);
    const rubble = (Math.sin(wave(s, .11) + lateral * .37) + Math.sin(wave(s, .043) - lateral * .81) * .6) * ease(0, 9, edge);
    // R428: the ground is gone with the bridge.
    const roadside = point.y - .65 - Math.max(0, edge) * .32 + rubble - CHASM * chasm(s);
    return THREE.MathUtils.lerp(roadside, massifHeight(massif, point.x, point.z), ease(8, vergeWidth, edge));
  };
  return {
    generated: true, models: [], kerbs: false, lamps: { spacing: 0, layout: 'none' },
    roadPaint: false, guardrails: false, reflectors: false, shoulderMaterial: 'orangeShoulder',
    toyTrack: true, raceGates: createTrackGates,
    materials() {
      const terrain = material({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
      return {
        ...track.materials(), terrain,
        volcanoRock: material({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }),
        volcanoBlocks: material({ color: '#514047', flatShading: true }),
        volcanoLava: new THREE.MeshBasicMaterial({ color: '#fff8a6', map: lavaTexture(), side: THREE.DoubleSide, toneMapped: false }),
        volcanoEmbers: emberMaterial(),
      };
    },
    background(root, materials) {
      lapLength = closed ? ROSSO_TRACK.lapLength ?? 0 : 0;
      massif = buildMassif({ floor: 3, ridges: 27, alpine: true, roadDepth: 5 });
      const mountains = massifMesh(massif, materials.terrain, (tone, index) => {
        const noise = hash(index * .71);
        tone.copy(basalt).lerp(scoria, .18 + noise * .53).lerp(ash, hash(index * .11) * .19);
      });
      mountains.name = 'Volcanic massif';
      root.add(mountains);
      if (lapLength) {
        const samples = Array.from({ length: Math.ceil(lapLength / 4) }, (_, i) => getRoadSample(i * 4).position);
        const centre = samples.reduce((sum, position) => sum.add(position), new THREE.Vector3()).divideScalar(samples.length);
        const clearance = Math.min(...samples.map(position => Math.hypot(position.x - centre.x, position.z - centre.z)));
        const radius = Math.min(146, clearance - 42);
        if (radius > 25) addCrater(root, centre.x, massifHeight(massif, centre.x, centre.z) - 42, centre.z, radius, 212, .23, materials);
      } else {
        const samples = Array.from({ length: Math.ceil(TOTAL_LENGTH / 35) + 20 }, (_, i) => getRoadSample(i * 35 - 320).position);
        for (const [i, fraction] of [.095, .22, .39, .61, .77, .94].entries()) {
          const s = TOTAL_LENGTH * fraction;
          const radius = 282 + hash(i + 123) * 143;
          for (const lateral of [560, 725, 875]) {
            const position = sceneryPoint(getRoadSample(s), lateral * (i % 2 ? -1 : 1));
            if (samples.some(road => Math.hypot(road.x - position.x, road.z - position.z) < radius + 52)) continue;
            addCrater(root, position.x, massifHeight(massif, position.x, position.z) - 34, position.z, radius, 325 + hash(i + 81) * 185, i + .23, materials);
            break;
          }
        }
      }
      const lava = (materials.volcanoLava as THREE.MeshBasicMaterial).map!;
      const embers = (materials.volcanoEmbers as THREE.ShaderMaterial).uniforms.elapsed;
      return {
        update(elapsed) { lava.offset.y = -elapsed * .11; embers.value = elapsed; },
        setAtmosphere: track.setAtmosphere,
        dispose: track.dispose,
      };
    },
    chunk(chunk, materials) {
      track.addDeck(chunk, materials, 2);
      const clearance = getRoadClearance();
      const transforms: THREE.Matrix4[] = [];
      for (const side of [-1, 1]) {
        const offsets = [0, .9, 2.8, 4.9, 8, 12, 18, 24, vergeWidth].map(offset => side * (RAIL_OFFSET + offset));
        if (side < 0) offsets.reverse();
        const strip = getTerrainStrip(chunk.start, chunk.end, offsets, (s, lateral) => ({
          y: ground(s, lateral), color: color.copy(basalt).lerp(scoria, .22 + hash(s * .13 + lateral) * .53),
        }), 4);
        const verge = new THREE.Mesh(strip, materials.terrain);
        verge.name = 'Basalt road cut';
        verge.receiveShadow = true;
        chunk.group.add(verge);
        const innerSide = lapLength > 0 || Math.floor(chunk.start / 1240) % 2 === 1 ? -1 : 1;
        if (side === innerSide && (lapLength > 0 || chunk.end > 400)) {
          const riverCenter = (s: number) => RAIL_OFFSET + 20 + 4.8 * Math.sin(wave(s, 1 / 61)) + 2.5 * Math.sin(wave(s, 1 / 29));
          const river = getTerrainStrip(chunk.start, chunk.end, [2, 0, -2].map(edge => (s: number) => side * (riverCenter(s) + edge * (1.4 + .4 * Math.sin(wave(s, 1 / 42))))),
            (s, lateral) => ({ y: ground(s, lateral) + .65, color }), 4);
          const count = river.getAttribute('position').count;
          const uv = new Float32Array(count * 2);
          for (let i = 0; i < count; i++) {
            uv[i * 2] = (i % 3) * .5;
            uv[i * 2 + 1] = (chunk.start + (chunk.end - chunk.start) * Math.floor(i / 3) / (count / 3 - 1)) / 17;
          }
          river.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
          const stream = new THREE.Mesh(river, materials.volcanoLava);
          stream.name = 'Lava channel outside the guardrail';
          chunk.group.add(stream);
          for (let s = Math.ceil(chunk.start / 40) * 40; s < chunk.end; s += 40) {
            const y = ground(s, side * riverCenter(s)) + 2;
            addAirLight(chunk.group, { x: point.x, y, z: point.z, color: '#ff4408', power: .32, radius: 26, carry: 220 });
          }
        }
        for (let s = Math.ceil(chunk.start / 13) * 13; s < chunk.end; s += 13) {
          const seed = s * .36 + side * 48;
          const lateral = side * (RAIL_OFFSET + 4 + hash(seed) * 25);
          const height = ground(s, lateral);
          const radius = 1.2 + hash(seed + 14) * 4.5;
          if (clearance?.blocks(point.x, point.z, radius)) continue;
          size.set(radius, radius * (1 + hash(seed + 8) * 1.6), radius * .78);
          point.y = height + size.y * .36;
          rotation.setFromAxisAngle(up, hash(seed + 9) * Math.PI * 2);
          transforms.push(matrix.compose(point, rotation, size).clone());
        }
      }
      for (const gap of ROSSO_TRACK.gaps ?? []) {
        // Two cliffs and the floor between them, with lava at the bottom.
        const from = Math.max(chunk.start, gap.start - 3), to = Math.min(chunk.end, gap.end + 3);
        if (from >= to) continue;
        const half = RAIL_OFFSET + .4, cliff = new THREE.Mesh(getTerrainStrip(from, to, [-1, -.5, 0, .5, 1].map(share => share * half), (s, lateral) => ({
          y: ground(s, lateral) - 1.6, color: color.copy(basalt).lerp(scoria, .2 + hash(s * .31 + lateral) * .5),
        }), 2.5), materials.terrain);
        cliff.name = 'Broken bridge chasm';
        cliff.receiveShadow = true;
        const a = Math.max(from, gap.start + 7), b = Math.min(to, gap.end - 7);
        chunk.group.add(cliff);
        if (a >= b) continue;
        const pool = getTerrainStrip(a, b, [-30, -10, 10, 30], (_s, _lateral, _index, roadY) => ({ y: roadY - CHASM + 2.6, color }), 6);
        const place = pool.getAttribute('position'), uv = new Float32Array(place.count * 2);
        for (let i = 0; i < place.count; i++) uv.set([(i % 4) * 1.3, (a + (b - a) * Math.floor(i / 4) / (place.count / 4 - 1)) / 17], i * 2);
        pool.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        const lake = new THREE.Mesh(pool, materials.volcanoLava);
        lake.name = 'Lava in the chasm';
        chunk.group.add(lake);
        const middle = getRoadSample((gap.start + gap.end) / 2).position;
        if ((gap.start + gap.end) / 2 >= chunk.start && (gap.start + gap.end) / 2 < chunk.end) addAirLight(chunk.group, { x: middle.x, y: middle.y - CHASM + 8, z: middle.z, color: '#ff4408', power: 1.6, radius: 58, carry: 420 });
      }
      addInstances(chunk.detail, rocks, materials.volcanoBlocks, transforms);
      addEmbers(chunk, materials.volcanoEmbers);
    },
  };
}
