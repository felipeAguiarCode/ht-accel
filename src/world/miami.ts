/**
 * Midnight Miami: Ocean Drive with pastel deco hotels and neon, the causeways over the bay, the towers of
 * Brickell around an elevated expressway, the high bridge and the palms of Key Biscayne. Buildings use one
 * shader with procedural windows (lit at night, so they bloom), instanced per chunk.
 */
import * as THREE from 'three';
import { RAIL_OFFSET, SHOULDER_HALF_WIDTH, TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../track';
import { PALMS, treeAt } from '../procedural/trees';
import { UP, addInstances, markGuardrails, canvasTexture, createWater, ease, getMatrix, getTerrainStrip, hash, raceCentre, setWaterAtmosphere, type Chunk, type Materials, type WorldTheme } from './common';

const WATER = -1.5;
const CITY_GROUND = 3;
type Zone = 'beach' | 'causeway' | 'city' | 'bridge' | 'island';
const ZONES: [Zone, number, number][] = [['beach', -400, 3000], ['causeway', 3000, 6000], ['city', 6000, 9000], ['bridge', 9000, 12000], ['island', 12000, 99999]];
const zoneAt = (s: number): Zone => ZONES.find(([, a, b]) => s >= a && s < b)?.[0] ?? 'island';
/** Blend weight of a zone at s (200 m transitions). */
const zoneWeight = (zone: Zone, s: number) => {
  const [, a, b] = ZONES.find(([z]) => z === zone)!;
  return ease(a - 200, a + 200, s) * (1 - ease(b - 200, b + 200, s));
};

const PASTELS = ['#f7b2c8', '#9fe3d0', '#c8b4f5', '#ffd3a8', '#a8d8ff', '#fff0b3', '#f5a3a3'].map(c => new THREE.Color(c));
const NEON = ['#ff2d95', '#29e7ff', '#b45cff', '#ffe14d', '#3dff9a'].map(c => new THREE.Color(c).multiplyScalar(2.2));
const SAND = new THREE.Color(0xd9c79a), PAVEMENT = new THREE.Color(0x7e828a), GRASS = new THREE.Color(0x4f7a46), ROCK = new THREE.Color(0x6d6a62), CITY = new THREE.Color(0x4a4d55);

/** Height of the ground under a scenery lateral (beyond the shoulder) for each zone. */
function groundShape(zone: Zone, s: number, offset: number, roadY: number): { y: number; color: THREE.Color } {
  const d = Math.abs(offset) - SHOULDER_HALF_WIDTH;
  const seaSide = offset < 0;
  const drop = (from: number, to: number) => THREE.MathUtils.lerp(roadY - 0.3, WATER - 4, ease(from, to, d));
  switch (zone) {
    case 'beach':
      if (!seaSide) return { y: roadY - 0.15, color: PAVEMENT.clone() };
      return { y: d < 4 ? roadY - 0.25 : THREE.MathUtils.lerp(roadY - 0.9, WATER - 3, ease(4, 70, d)), color: d < 3 ? PAVEMENT.clone() : SAND.clone() };
    case 'causeway': case 'bridge': {
      const bridge = roadY > WATER + 7.5;
      return { y: bridge ? THREE.MathUtils.lerp(roadY - 1.2, WATER - 6, ease(0, 3, d)) : drop(3, 14), color: d < 3 ? GRASS.clone() : ROCK.clone() };
    }
    case 'city': {
      const elevated = roadY > CITY_GROUND + 2.5;
      return { y: elevated ? CITY_GROUND : d < 5 ? roadY - 0.15 : CITY_GROUND + (roadY - 0.15 - CITY_GROUND) * (1 - ease(5, 20, d)), color: CITY.clone() };
    }
    case 'island':
      return { y: d < 50 ? roadY - 0.2 - d * 0.02 : THREE.MathUtils.lerp(roadY - 1.2, WATER - 3, ease(50, 110, d)), color: d < 35 ? GRASS.clone().lerp(SAND, ease(20, 35, d)) : SAND.clone() };
  }
}

function blendedGround(s: number, offset: number, roadY: number): { y: number; color: THREE.Color } {
  let y = 0, total = 0;
  const color = new THREE.Color(0, 0, 0);
  for (const [zone] of ZONES) {
    const w = zoneWeight(zone, s);
    if (w <= 1e-3) continue;
    const g = groundShape(zone, s, offset, roadY);
    y += g.y * w; total += w;
    color.r += g.color.r * w; color.g += g.color.g * w; color.b += g.color.b * w;
  }
  return { y: y / total, color: color.multiplyScalar((0.92 + hash(s * 0.3 + offset) * 0.12) / total) };
}

/** Ground level under the road at s (water on the causeways, the streets downtown). */
function groundUnder(s: number, roadY: number): number {
  const zone = zoneAt(s);
  return zone === 'city' ? CITY_GROUND : zone === 'beach' || zone === 'island' ? roadY - 0.2 : WATER;
}

/**
 * Buildings: lit cel colour from the instance colour, a window grid in world space on the walls (warm or cool,
 * lit at random at night) and plain roofs. Fogged like the rest of the scene.
 */
export function buildingMaterial(window: { width: number; height: number; lit: number; glass: number; glow?: number; vary?: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uNight: { value: 1 },
      uLight: { value: new THREE.Color(1, 1, 1) },
      uWindow: { value: new THREE.Vector4(window.width, window.height, window.lit, window.glass) },
      uGlow: { value: window.glow ?? 1.7 },
      uVary: { value: window.vary ?? 0 },
    }]),
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      varying vec3 vWorld; varying vec3 vNormalW; varying vec3 vTint; varying float vSeed;
      void main() {
        mat4 im = mat4(1.0);
        #ifdef USE_INSTANCING
          im = instanceMatrix;
        #endif
        vec4 world = modelMatrix * im * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormalW = normalize(mat3(modelMatrix * im) * normal);
        vTint = vec3(1.0);
        #ifdef USE_COLOR
          vTint = color.rgb;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
        #endif
        vSeed = fract(im[3].x * 0.0137 + im[3].z * 0.0071);
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      uniform float uNight; uniform vec3 uLight; uniform vec4 uWindow; uniform float uGlow; uniform float uVary;
      varying vec3 vWorld; varying vec3 vNormalW; varying vec3 vTint; varying float vSeed;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 n = normalize(vNormalW);
        float roof = step(0.6, n.y);
        float u = abs(n.x) > abs(n.z) ? vWorld.z : vWorld.x;
        vec2 cell = vec2(u / uWindow.x, (vWorld.y - 1.0) / uWindow.y);
        vec2 id = floor(cell);
        vec2 f = fract(cell);
        float pane = step(0.16, f.x) * step(f.x, 0.84) * step(0.2, f.y) * step(f.y, 0.8) * (1.0 - roof) * step(1.0, cell.y);
        float lit = step(1.0 - uWindow.z, h21(id + vSeed * 91.0));
        // Hard three-step light like the toon ramp: roofs and sun-facing walls lighter.
        float shade = roof > 0.5 ? 1.0 : (dot(n, normalize(vec3(-0.5, 0.0, -0.65))) > 0.0 ? 0.82 : 0.62);
        vec3 color = vTint * uLight * shade;
        vec3 glass = vec3(0.08, 0.12, 0.2) * uLight + 0.04;
        color = mix(color, glass, pane * uWindow.w);
        vec3 warm = h21(id.yx + 7.3) > 0.75 ? vec3(0.62, 0.92, 1.0) : vec3(1.0, 0.8, 0.48);
        // Lit windows: some brighter, some dimmer (uVary), so a facade is not a wall of identical squares.
        color += pane * lit * warm * uNight * uGlow * (1.0 - uVary * h21(id + 3.7));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** A neon sign board: glowing word on a dark panel (generic words, drawn here). */
export function neonSign(word: string, color: string): THREE.CanvasTexture {
  return canvasTexture(512, 160, ctx => {
    ctx.fillStyle = '#0b0718';
    ctx.fillRect(0, 0, 512, 160);
    ctx.font = 'italic 900 104px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = color;
    ctx.shadowBlur = 26;
    ctx.lineWidth = 7;
    ctx.strokeStyle = color;
    ctx.strokeText(word, 256, 84);
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(word, 256, 84);
  });
}

/** Green highway guide sign (US style, drawn here). */
export function guideSign(top: string, bottom: string): THREE.CanvasTexture {
  return canvasTexture(1024, 320, ctx => {
    ctx.fillStyle = '#0d6b3a';
    ctx.fillRect(0, 0, 1024, 320);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 292);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = '700 104px Arial, sans-serif';
    ctx.fillText(top, 512, 140);
    ctx.font = '700 64px Arial, sans-serif';
    ctx.fillText(bottom, 512, 250);
  });
}

const MIAMI_PALMS = ['miami_palm', 'miami_palm_curved', ...PALMS] as const;
const SIGN_WORDS: [string, string][] = [['HOTEL', '#ff2d95'], ['CAFE', '#29e7ff'], ['DINER', '#ffe14d'], ['MOTEL', '#b45cff'], ['CLUB', '#3dff9a'], ['PALMS', '#ff7a2d']];
const GUIDES: [number, string, string][] = [
  [1400, 'OCEAN DR', 'SOUTH BEACH'], [3200, 'I-395 WEST', 'MACARTHUR CSWY'], [5800, 'DOWNTOWN', 'BRICKELL AVE'],
  [8800, 'RICKENBACKER', 'KEY BISCAYNE'], [12200, 'KEY BISCAYNE', 'CAPE FLORIDA'],
];

function addSkyline(root: THREE.Group, material: THREE.Material, tops: THREE.Material): void {
  // Downtown seen across the bay: towers around the Brickell stretch, beyond the roadside blocks.
  const transforms: THREE.Matrix4[] = [];
  const beacons: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];
  const quaternion = new THREE.Quaternion();
  for (let i = 0; i < 150; i++) {
    const s = 6000 + hash(i * 3.7) * 3200;
    const side = hash(i * 9.1) < 0.5 ? 1 : -1;
    const lateral = side * (140 + hash(i * 5.3) ** 1.4 * 520);
    const sample = getRoadSample(s);
    const p = sceneryPoint(sample, lateral);
    const height = 50 + hash(i * 2.1) ** 1.8 * 230;
    const width = 22 + hash(i * 6.6) * 26;
    quaternion.setFromAxisAngle(UP, sample.heading + hash(i) * 0.4);
    transforms.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, CITY_GROUND + height / 2, p.z), quaternion, new THREE.Vector3(width, height, width * (0.8 + hash(i * 4.4) * 0.6))));
    beacons.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, CITY_GROUND + height + 1.5, p.z), quaternion, new THREE.Vector3(1.6, 1.6, 1.6)));
    colors.push(new THREE.Color().setHSL(0.6 + hash(i * 8.8) * 0.08, 0.2, 0.32 + hash(i * 1.9) * 0.2));
  }
  const towers = addInstances(root, new THREE.BoxGeometry(1, 1, 1), material, transforms);
  colors.forEach((color, index) => towers?.setColorAt(index, color));
  addInstances(root, new THREE.BoxGeometry(1, 1, 1), tops, beacons);
  // Two cruise ships moored by the causeway.
  for (const [s, lateral] of [[3700, -230], [4500, -260]] as const) {
    const sample = getRoadSample(s);
    const p = sceneryPoint(sample, lateral);
    const ship = new THREE.Mesh(new THREE.BoxGeometry(46, 34, 290), material);
    ship.position.set(p.x, WATER + 15, p.z);
    ship.rotation.y = sample.heading + 0.1;
    root.add(ship);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(34, 14, 210), material);
    deck.position.set(p.x, WATER + 39, p.z);
    deck.rotation.y = ship.rotation.y;
    root.add(deck);
  }
}

/**
 * Night light of the Miami buildings: windows below the bloom threshold, each a little brighter or dimmer, so Brickell
 * and Ocean Drive glow without turning into white walls that wash out the HUD (R057 "iluminação muito estourada"; the
 * same fix the Neon Highway got). Neon signs a touch softer too.
 */
export const MIAMI_LIGHT = { windows: { towers: 0.55, deco: 0.62, vary: 0.5 }, signs: 1.1 };

export const MIAMI_THEME: WorldTheme = {
  models: [...MIAMI_PALMS, 'miami_deco_a', 'miami_deco_b', 'miami_tower_a', 'miami_tower_b', 'miami_lifeguard', 'business_glass'],
  lamps: { spacing: 40, layout: 'both' },
  kerbs: false,
  materials: () => ({
    towers: buildingMaterial({ width: 3.4, height: 3.7, lit: 0.42, glass: 0.75, glow: MIAMI_LIGHT.windows.towers, vary: MIAMI_LIGHT.windows.vary }),
    deco: buildingMaterial({ width: 4.2, height: 3.9, lit: 0.55, glass: 0.55, glow: MIAMI_LIGHT.windows.deco, vary: MIAMI_LIGHT.windows.vary }),
    beacon: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3030').multiplyScalar(2), toneMapped: false }),
    neon: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    neonCyan: new THREE.MeshBasicMaterial({ color: new THREE.Color('#29e7ff').multiplyScalar(2.2), toneMapped: false }),
    pier: new THREE.MeshStandardMaterial({ color: 0x9a9890, roughness: 0.9 }),
    gantry: new THREE.MeshStandardMaterial({ color: 0x8c949a, roughness: 0.5, metalness: 0.4 }),
    lighthouse: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7 }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2c4').multiplyScalar(2.5), toneMapped: false }),
    ...Object.fromEntries(SIGN_WORDS.map(([word, color]) => [`sign-${word}`, new THREE.MeshBasicMaterial({ map: neonSign(word, color), toneMapped: false, color: new THREE.Color(MIAMI_LIGHT.signs, MIAMI_LIGHT.signs, MIAMI_LIGHT.signs) })])),
    ...Object.fromEntries(GUIDES.map(([s, top, bottom]) => [`guide-${s}`, new THREE.MeshBasicMaterial({ map: guideSign(top, bottom) })])),
  }),
  background(root, materials) {
    const bay = createWater(root, raceCentre(TOTAL_LENGTH), WATER, undefined, 'harbour');
    addSkyline(root, materials.towers, materials.beacon);
    // Cape Florida lighthouse beyond the finish.
    const sample = getRoadSample(TOTAL_LENGTH + 140);
    const p = sceneryPoint(sample, 34);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 30, 12), materials.lighthouse);
    tower.position.set(p.x, sample.position.y + 15, p.z);
    root.add(tower);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), materials.lamp);
    lamp.position.set(p.x, sample.position.y + 31.5, p.z);
    root.add(lamp);
    const buildings = [materials.towers, materials.deco] as THREE.ShaderMaterial[];
    const strip = materials.neonCyan as THREE.MeshBasicMaterial;
    const stripDay = new THREE.Color('#669a9b');
    const stripNight = strip.color.clone().multiplyScalar(0.65);
    return {
      update(elapsed) { bay.uniforms.time.value = elapsed; },
      setAtmosphere(atmosphere, glitter) {
        setWaterAtmosphere(bay, atmosphere, glitter);
        const night = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.1, 0.9);
        strip.color.copy(stripDay).lerp(stripNight, night);
        for (const material of buildings) {
          material.uniforms.uNight.value = night;
          (material.uniforms.uLight.value as THREE.Color).setRGB(1, 1, 1).lerp(new THREE.Color(0.24, 0.22, 0.36), night);
        }
      },
    };
  },
  chunk(chunk: Chunk, materials: Materials) {
    const offsets = [9.1, 10, 12, 14, 18, 24, 34, 50, 80, 140];
    for (const side of [1, -1] as const) {
      const laterals = offsets.map(o => side * (o - 9.1 + SHOULDER_HALF_WIDTH));
      if (side < 0) laterals.reverse();
      const strip = getTerrainStrip(chunk.start, chunk.end, laterals, (s, offset, _j, roadY) => blendedGround(s, offset, roadY), 8);
      const mesh = new THREE.Mesh(strip, materials.terrain);
      mesh.receiveShadow = true;
      chunk.group.add(mesh);
    }
    const cubes = new THREE.BoxGeometry(1, 1, 1);
    const deco: THREE.Matrix4[] = [], decoColors: THREE.Color[] = [];
    const towers: THREE.Matrix4[] = [], towerColors: THREE.Color[] = [];
    const neon: THREE.Matrix4[] = [], neonColors: THREE.Color[] = [];
    const rails: THREE.Matrix4[] = [];
    const piers: THREE.Matrix4[] = [];
    const signs: Record<string, THREE.Matrix4[]> = {};
    // Deco hotels along Ocean Drive (inland side) and low houses on the key.
    for (let s = Math.ceil(chunk.start / 28) * 28; s < chunk.end; s += 28) {
      const zone = zoneAt(s);
      if (zone !== 'beach' && zone !== 'island') continue;
      const n = hash(s * 0.77);
      if (zone === 'island' && n < 0.55) continue;
      const width = zone === 'beach' ? 17 + n * 8 : 11 + n * 5;
      const height = zone === 'beach' ? 9 + hash(s * 1.3) * 12 : 5 + n * 3;
      const depth = 14 + n * 6;
      const lateral = (zone === 'beach' ? 17 : 26 + n * 10) + depth / 2;
      const sample = getRoadSample(s);
      const ground = sample.position.y - 0.15;
      deco.push(getMatrix(s, lateral, ground - sample.position.y + height / 2, new THREE.Vector3(depth, height, width), 0));
      decoColors.push(PASTELS[Math.floor(hash(s * 2.9) * PASTELS.length)]);
      // Neon roofline on the street face, and a sign on most hotels.
      neon.push(getMatrix(s, lateral - depth / 2 - 0.15, height - 0.3 + ground - sample.position.y, new THREE.Vector3(0.18, 0.18, width)));
      neonColors.push(NEON[Math.floor(hash(s * 4.1) * NEON.length)]);
      if (zone === 'beach' && n > 0.2) {
        const [word] = SIGN_WORDS[Math.floor(hash(s * 5.7) * SIGN_WORDS.length)];
        (signs[`sign-${word}`] ??= []).push(getMatrix(s, lateral - depth / 2 - 0.25, Math.min(height - 2.2, 6.5) + ground - sample.position.y, new THREE.Vector3(width * 0.5, width * 0.16, 1), -Math.PI / 2));
      }
    }
    // Brickell towers both sides of the expressway, some with neon corner strips.
    for (let s = Math.ceil(chunk.start / 36) * 36; s < chunk.end; s += 36) {
      if (zoneAt(s) !== 'city') continue;
      for (const side of [1, -1] as const) {
        const n = hash(s * 1.9 + side * 3.3);
        if (n < 0.22) continue;
        const height = 34 + hash(s * 2.7 + side) ** 1.6 * 170;
        const width = 18 + n * 14;
        const lateral = side * (30 + hash(s * 0.6 + side) * 40 + width / 2);
        const sample = getRoadSample(s);
        const y = CITY_GROUND - sample.position.y;
        towers.push(getMatrix(s, lateral, y + height / 2, new THREE.Vector3(width, height, width * (0.8 + n * 0.5)), n));
        towerColors.push(new THREE.Color().setHSL(0.58 + n * 0.1, 0.18, 0.34 + hash(s + side) * 0.18));
        if (n > 0.62) {
          neon.push(getMatrix(s, lateral, y + height + 0.3, new THREE.Vector3(width + 0.4, 0.4, 0.4), n));
          neonColors.push(NEON[Math.floor(n * 10) % NEON.length]);
        }
      }
    }
    // Palms: both sides of Ocean Drive and the key, on the causeway where it is not a bridge.
    for (let s = Math.ceil(chunk.start / 18) * 18; s < chunk.end; s += 18) {
      const zone = zoneAt(s);
      const n = hash(s * 3.3);
      const sample = getRoadSample(s);
      const bridge = sample.position.y > WATER + 7.5;
      if (zone === 'city' || zone === 'bridge' || (zone === 'causeway' && (bridge || Math.floor(s / 18) % 2))) continue;
      chunk.placements[treeAt(MIAMI_PALMS, s + 5)].push({ distance: s, lateral: 12.4 + n * 0.8, height: -0.1, angle: n * 6, scale: 10 + n * 5 });
      if (zone !== 'beach' || Math.floor(s / 18) % 2 === 0) chunk.placements[treeAt(MIAMI_PALMS, s + 37)].push({ distance: s + 9, lateral: -(12.6 + n), height: zone === 'beach' ? -0.3 : -0.2, angle: n * 4, scale: 9 + n * 6 });
    }
    // Lifeguard huts on the beach.
    for (let s = Math.ceil(chunk.start / 260) * 260; s < chunk.end; s += 260) {
      if (zoneAt(s) !== 'beach') continue;
      const sample = getRoadSample(s);
      const d = 32;
      const y = THREE.MathUtils.lerp(sample.position.y - 0.9, WATER - 3, ease(4, 70, d - SHOULDER_HALF_WIDTH)) - sample.position.y;
      chunk.placements.miami_lifeguard.push({ distance: s, lateral: -d, height: y, angle: Math.PI / 2 + hash(s) * 0.5, scale: 4.2 });
    }
    // Second row on Ocean Drive and the houses of the key: pastel blocks; Brickell gets mid-rise towers behind.
    for (let s = Math.ceil(chunk.start / 47) * 47; s < chunk.end; s += 47) {
      const zone = zoneAt(s);
      const n = hash(s * 6.1);
      if (zone === 'beach') chunk.placements[n < 0.5 ? 'miami_deco_a' : 'miami_deco_b'].push({ distance: s, lateral: 52 + n * 16, height: -0.15, angle: Math.PI / 2, scale: 12 + n * 8 });
      else if (zone === 'island' && n > 0.35) chunk.placements[n < 0.65 ? 'miami_deco_a' : 'miami_deco_b'].push({ distance: s, lateral: (n > 0.5 ? 1 : -1) * (24 + n * 12), height: -0.2, angle: n > 0.5 ? Math.PI / 2 : -Math.PI / 2, scale: 7 + n * 4 });
      else if (zone === 'city') {
        const model = n < .32 ? 'miami_tower_a' : n < .65 ? 'miami_tower_b' : 'business_glass';
        chunk.placements[model].push({ distance: s + 18, lateral: (n > 0.5 ? 1 : -1) * (88 + n * 30), height: CITY_GROUND - getRoadSample(s + 18).position.y, angle: n * 3, scale: model === 'business_glass' ? 58 + n * 40 : 70 + n * 70 });
      }
    }
    // Cyan light strips on the rails of the causeways and bridges; piers under raised road.
    for (let s = Math.ceil(chunk.start / 5) * 5; s < chunk.end; s += 5) {
      const zone = zoneAt(s);
      if (zone === 'causeway' || zone === 'bridge' || zone === 'city') for (const side of [-1, 1]) rails.push(getMatrix(s + 2.5, side * RAIL_OFFSET, 1.06, new THREE.Vector3(0.07, 0.07, 5.05)));
    }
    for (let s = Math.ceil(chunk.start / 30) * 30; s < chunk.end; s += 30) {
      const sample = getRoadSample(s);
      const ground = groundUnder(s, sample.position.y);
      const gap = sample.position.y - 0.6 - ground;
      if (gap < 2.5) continue;
      for (const lateral of [-5, 5]) piers.push(getMatrix(s, lateral, -0.6 - gap / 2, new THREE.Vector3(1.6, gap, 2.2)));
    }
    // Overhead guide signs.
    const gantries: THREE.Matrix4[] = [];
    for (const [s] of GUIDES) {
      if (s < chunk.start || s >= chunk.end) continue;
      for (const side of [-1, 1]) gantries.push(getMatrix(s, side * (RAIL_OFFSET + 0.6), 3.9, new THREE.Vector3(0.45, 7.8, 0.45)));
      gantries.push(getMatrix(s, 0, 7.6, new THREE.Vector3((RAIL_OFFSET + 0.6) * 2, 0.4, 0.4), Math.PI / 2));
      (signs[`guide-${s}`] ??= []).push(getMatrix(s, -3.5, 6.2, new THREE.Vector3(8, 2.5, 1), Math.PI));
    }
    const decoMesh = addInstances(chunk.group, cubes, materials.deco, deco, true);
    decoColors.forEach((color, index) => decoMesh?.setColorAt(index, color));
    const towerMesh = addInstances(chunk.group, cubes, materials.towers, towers, true);
    towerColors.forEach((color, index) => towerMesh?.setColorAt(index, color));
    const neonMesh = addInstances(chunk.group, cubes, materials.neon, neon);
    neonColors.forEach((color, index) => neonMesh?.setColorAt(index, color));
    markGuardrails(chunk, addInstances(chunk.group, cubes, materials.neonCyan, rails));
    addInstances(chunk.group, cubes, materials.pier, piers);
    addInstances(chunk.group, cubes, materials.gantry, gantries);
    const plane = new THREE.PlaneGeometry(1, 1);
    for (const [name, transforms] of Object.entries(signs)) addInstances(chunk.group, plane, materials[name], transforms);
  },
};
