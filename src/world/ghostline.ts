/**
 * Ghost Line (R357): an avenue of an American city at night (Brickport, made up) under an elevated steel train line,
 * in the spirit of New York's old Els. Brick tenements with fire escapes, shopfronts and water towers on the roofs;
 * the El on its steel bents beside the road, crossing over it twice, with trains running both ways on it; the
 * freight yard of stage 2 with its parked wagons, floodlights and grade crossings; the abandoned Vesper Street
 * station (a brick-walled train shed the road runs through: platforms, iron columns, a broken skylight roof and
 * flickering lamps); street tracks set in the asphalt, and the wagons standing on them that the cars must avoid
 * (src/obstacles.ts: the circuit's list, drawn here with the downloaded models).
 *
 * Models: three wagons from Sketchfab (CC BY 4.0, via Objaverse 1.0, optimised by development/models/optimize-props.mjs);
 * brick: ambientCG Bricks101 and Bricks097 (CC0). Every sign, ad and name is made up here.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GHOSTLINE_CROSSINGS, GHOSTLINE_STATION, GHOSTLINE_TRACKS, GHOSTLINE_WAGONS } from '../circuits';
import { COUPLER, WAGONS, type WagonKind } from '../obstacles';
import { RAIL_OFFSET, SHOULDER_HALF_WIDTH, TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../track';
import { UP, addInstances, canvasTexture, getMatrix, getPoolTexture, getTerrainStrip, hash, markGuardrails, type Chunk, type Materials, type TunnelAir, type WorldTheme } from './common';
import { buildingMaterial, neonSign } from './miami';
import { sweep } from './tunnels';
import { sceneryLoader } from './sceneryLoader';
import { sharpTexture } from '../render/sharpTextures';

// ------------------------------------------------------------------ layout

/** The elevated line: half the bent (columns at ±half from its middle), girders, tracks, deck height (m). */
export const EL = { half: 3.6, girder: 2.3, track: 1.9, gauge: 0.7175, deck: 8.45, columnTop: 7.2, bent: 15 } as const;
/**
 * R358: the road is railway, not asphalt. One track a lane, the whole way: ties on crushed-stone ballast in the road's
 * texture (`file`, made by development/assets/make-railbed.mjs from CC0 maps of ambientCG), the rails in 3D on it.
 * The texture is two lanes wide and one lane long (`width` × `length` m, a track in the middle of each half), so the
 * road's uv (lateral and distance over 7 m, `getRibbon`) is scaled by `repeat`: lanes 1 and 3 get its left half, 2
 * and 4 its right half (different ties side by side). The rail heads stand `railTop` m over the road the cars drive
 * on (the physics is the same flat road as before).
 */
export const RAILBED = {
  file: 'ghost_railbed.webp',
  width: 8.2,
  length: 4.1,
  repeat: [7 / 8.2, 7 / 4.1] as const,
  /** The texture's tracks: the middle of each half (u), and the rails ±gauge from it. */
  trackU: [0.25, 0.75] as const,
  /** The ballast and ties under the night lights: about as bright as the asphalt was, the stones still readable. */
  tint: 0xffffff,
  /** The web (to `web` m) and the polished head (to `railTop` m) of each rail. */
  web: 0.042,
  railTop: 0.055,
} as const;
/**
 * Where the El runs (scenery lateral, + = screen-left) at course distances: left of the avenue, over the road to the
 * right, out round the station shed and back, and over the road again to the left for the last stop.
 */
const EL_PATH: readonly (readonly [number, number])[] = [
  [-600, 14.5], [1000, 14.5], [1300, -14.5], [6850, -14.5], [7050, -32], [8350, -32], [8550, -14.5], [10500, -14.5], [10800, 14.5], [14400, 14.5],
];
/** The El's middle at a course distance (scenery lateral). */
export function elLateral(s: number): number {
  if (s <= EL_PATH[0][0]) return EL_PATH[0][1];
  for (let i = 1; i < EL_PATH.length; i++) {
    const [s1, l1] = EL_PATH[i];
    if (s > s1) continue;
    const [s0, l0] = EL_PATH[i - 1];
    return l0 + (l1 - l0) * THREE.MathUtils.smoothstep(s, s0, s1);
  }
  return EL_PATH[EL_PATH.length - 1][1];
}
const elSlope = (s: number) => (elLateral(s + 1) - elLateral(s - 1)) / 2;

export type GhostZone = 'avenue' | 'yard' | 'station';
export function ghostZone(s: number): GhostZone {
  return s >= 3300 && s < 6600 ? 'yard' : s >= 6600 && s < 8500 ? 'station' : 'avenue';
}
const SHED = GHOSTLINE_STATION;
const inShed = (s: number, margin = 0) => s > SHED.start - margin && s < SHED.end + margin;
/** The shed: wall lateral, wall height, crown of the roof, platforms from the rail to here, platform height (m). */
export const SHED_SHAPE = { wall: 20, wallTop: 9.5, crown: 17, platform: 18.4, platformTop: 1.1 } as const;
/** The freight yard (left of the road in stage 2): its tracks (scenery laterals) and where it runs. */
const YARD = { start: 3380, end: 6520, tracks: [16, 20.5, 25, 29.5, 34, 38.5, 43] } as const;
/** The El's last stop over the road near the goal (course distances). */
const LAST_STOP = { start: 12560, end: 12720 } as const;

/** Light levels at night: windows, shops, signs and lamps glow without blowing out the bloom (threshold 1.05). */
export const GHOST_LIGHT = {
  windows: 0.5, shops: 0.55, signs: 0.95, flicker: 0.96, bulb: 0.9, train: 0.82, flood: 0.95, crossing: 1.5,
  facade: new THREE.Color(0.46, 0.4, 0.38),
  spill: { opacity: 0.3, spacing: 24 },
  city: { hemi: 1.45, sky: new THREE.Color('#a08ad0'), ground: new THREE.Color('#5c4434'), tint: 0.55, environment: 0.28, fog: new THREE.Color('#2a2130'), pool: 0.6 },
};

/** Model heights (m) of the optimised wagons: the scenery loader scales a placement by its height. */
const MODEL = {
  subway: { hi: 'ghost_subway_car', lod: 'ghost_subway_car-lod', height: 3.544, lodHeight: 3.539 },
  boxcar: { hi: 'ghost_boxcar', lod: 'ghost_boxcar-lod', height: 3.975, lodHeight: 3.975 },
  tank: { hi: 'ghost_tank_car', lod: 'ghost_tank_car-lod', height: 3.757, lodHeight: 3.724 },
} as const satisfies Record<WagonKind, unknown>;

const SIGN_WORDS: [string, string][] = [
  ['DELI', '#ffe14d'], ['PIZZA', '#ff5a36'], ['DINER', '#29e7ff'], ['PAWN', '#ffb21e'],
  ['HOTEL', '#ff2d95'], ['BAR', '#3dff9a'], ['LAUNDRY', '#9fd8ff'], ['BODEGA', '#ff8a1e'],
];
// ------------------------------------------------------------------ textures and materials

/** Ties seen from below or above: dark wood across a 5 m box, eight ties with gaps of night between. */
function tieTexture(): THREE.CanvasTexture {
  return canvasTexture(64, 256, ctx => {
    ctx.fillStyle = '#0d0e10';
    ctx.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 3 ? '#3b2f25' : '#33281f';
      ctx.fillRect(2, i * 32 + 6, 60, 18);
    }
  });
}

/** Ballast and ties of a yard track (2.8 m wide), four ties a texture height. */
function ballastTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 128, ctx => {
    ctx.fillStyle = '#3a3633';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const g = 40 + ((i * 37) % 50);
      ctx.fillStyle = `rgb(${g},${g - 4},${g - 8})`;
      ctx.fillRect((i * 53) % 128, (i * 97) % 128, 2, 2);
    }
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#2e241c';
      ctx.fillRect(8, i * 32 + 8, 112, 14);
    }
  }, true);
}

/** The railing of a fire escape platform: top, middle and bottom rails and thin balusters, on a transparent ground. */
function escapeRailTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 64, ctx => {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = '#30373a';
    for (const y of [1, 30, 58]) ctx.fillRect(0, y, 256, 5);
    for (let x = 2; x < 256; x += 9) ctx.fillRect(x, 0, 2, 64);
    for (const x of [0, 252]) ctx.fillRect(x, 0, 4, 64);
  });
}

/** Station sign, enamel style: white letters on dark green with a white border. */
function stationSign(top: string, bottom: string): THREE.CanvasTexture {
  return canvasTexture(1024, 256, ctx => {
    ctx.fillStyle = '#0f2a1f';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = '#e8e4d6';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, 996, 228);
    ctx.fillStyle = '#efeadb';
    ctx.textAlign = 'center';
    ctx.font = '700 120px Arial, sans-serif';
    ctx.fillText(top, 512, 150, 960);
    ctx.font = '600 46px Arial, sans-serif';
    ctx.fillText(bottom, 512, 218, 960);
  });
}

/** Crossbuck (RAILROAD CROSSING) on a transparent ground. */
function crossbuckTexture(): THREE.CanvasTexture {
  return canvasTexture(256, 256, ctx => {
    ctx.clearRect(0, 0, 256, 256);
    for (const angle of [Math.PI / 4, -Math.PI / 4]) {
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(angle);
      ctx.fillStyle = '#f2efe6';
      ctx.fillRect(-124, -22, 248, 44);
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 3;
      ctx.strokeRect(-122, -20, 244, 40);
      ctx.fillStyle = '#141414';
      ctx.font = '700 28px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(angle > 0 ? 'RAILROAD' : 'CROSSING', 0, 1);
      ctx.restore();
    }
  });
}

/** Spray-paint tags and throw-ups on a transparent ground (abstract shapes and made-up words). */
function graffitiTexture(seed: number): THREE.CanvasTexture {
  return canvasTexture(1024, 256, ctx => {
    ctx.clearRect(0, 0, 1024, 256);
    const rnd = (k: number) => hash(seed * 13.7 + k * 7.31);
    const colors = ['#ff3d7f', '#3dd6ff', '#ffe14d', '#7dff6a', '#b45cff', '#ff8a1e', '#f4f4f4'];
    const words = ['GHOST', 'RIVET', 'VESPR', 'NITE', 'BRKPT', 'LAST'];
    for (let k = 0; k < 4; k++) {
      const x = 60 + k * 240 + rnd(k) * 60, y = 150 + rnd(k + 9) * 50;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rnd(k + 3) - 0.5) * 0.3);
      ctx.font = `italic 900 ${70 + Math.round(rnd(k + 5) * 40)}px Arial Black, Arial, sans-serif`;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#101010';
      const word = words[Math.floor(rnd(k + 7) * words.length)];
      ctx.strokeText(word, 0, 0);
      ctx.fillStyle = colors[Math.floor(rnd(k + 11) * colors.length)];
      ctx.fillText(word, 0, 0);
      ctx.lineWidth = 3;
      ctx.strokeStyle = colors[Math.floor(rnd(k + 13) * colors.length)];
      ctx.strokeText(word, 0, 0);
      ctx.restore();
    }
    // Drips and scribbles.
    for (let k = 0; k < 18; k++) {
      ctx.strokeStyle = colors[Math.floor(rnd(k + 20) * colors.length)];
      ctx.lineWidth = 3 + rnd(k + 30) * 4;
      ctx.beginPath();
      const x = rnd(k + 40) * 1024, y = 40 + rnd(k + 50) * 160;
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 40, y - 40 * rnd(k), x + 80, y + 40 * rnd(k + 1), x + 120 * rnd(k + 2), y + 10);
      ctx.stroke();
    }
  });
}

/** Arched shed window, panes broken (dark holes) on a transparent ground. */
function shedWindowTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 256, ctx => {
    ctx.clearRect(0, 0, 128, 256);
    ctx.fillStyle = '#5c5a52';
    ctx.beginPath();
    ctx.moveTo(8, 252); ctx.lineTo(8, 64); ctx.arc(64, 64, 56, Math.PI, 0); ctx.lineTo(120, 252); ctx.closePath();
    ctx.fill();
    for (let row = 0; row < 7; row++) for (let col = 0; col < 3; col++) {
      const n = hash(row * 7.1 + col * 3.3);
      ctx.fillStyle = n < 0.4 ? '#05070a' : n < 0.75 ? '#1d2a30' : '#2f3d3e';
      ctx.fillRect(16 + col * 34, 70 + row * 26, 28, 20);
    }
  });
}

/**
 * Brick buildings with windows (R357): the brick map (world metres, `tile` m a repeat) tinted per instance, a grid of
 * tall sash windows with stone lintels and sills over a ground floor of shopfronts (lit, or behind roll-down
 * shutters), a dark cornice under the roof line. Faces are measured in the box's own frame, so a building at any
 * heading keeps square windows. Lit windows follow `uNight`, the facade light `uLight`.
 */
function brickMaterial(map: THREE.Texture, opts: { tile: [number, number]; bay: number; storey: number; lit: number; ground: number; glow: number; shops: number; shopLight: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uMap: { value: null },
      uNight: { value: 1 },
      uLight: { value: new THREE.Color(1, 1, 1) },
      uWin: { value: new THREE.Vector4(opts.bay, opts.storey, opts.lit, opts.ground) },
      uTile: { value: new THREE.Vector2(...opts.tile) },
      uGlow: { value: opts.glow },
      uShops: { value: opts.shops },
      uShopLight: { value: opts.shopLight },
    }]),
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      varying vec3 vNormalW; varying vec3 vTint; varying float vSeed; varying vec2 vFace; varying float vTop;
      void main() {
        mat4 im = mat4(1.0);
        #ifdef USE_INSTANCING
          im = instanceMatrix;
        #endif
        mat4 m = modelMatrix * im;
        vec3 size = vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
        vNormalW = normalize(mat3(m) * normal);
        vTint = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
        #endif
        vSeed = fract(im[3].x * 0.0137 + im[3].z * 0.0071);
        // Along the face (from its corner) and up from the foot, in metres.
        float along = abs(normal.x) > 0.5 ? (position.z + 0.5) * size.z : (position.x + 0.5) * size.x;
        vFace = vec2(along, (position.y + 0.5) * size.y);
        vTop = size.y;
        vec4 mvPosition = viewMatrix * m * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      uniform sampler2D uMap; uniform float uNight; uniform vec3 uLight; uniform vec4 uWin; uniform vec2 uTile;
      uniform float uGlow; uniform float uShops; uniform float uShopLight;
      varying vec3 vNormalW; varying vec3 vTint; varying float vSeed; varying vec2 vFace; varying float vTop;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 n = normalize(vNormalW);
        float roof = step(0.6, n.y);
        float wall = 1.0 - roof;
        float u = vFace.x, h = vFace.y;
        vec3 brick = texture2D(uMap, vec2(u, h) / uTile).rgb * vTint;
        float shade = roof > 0.5 ? 0.55 : (dot(n, normalize(vec3(-0.5, 0.0, -0.65))) > 0.0 ? 0.95 : 0.74);
        vec3 color = mix(brick, vec3(0.14, 0.13, 0.13), roof) * uLight * shade;
        // Upper floors: sash windows with a stone lintel and sill.
        vec2 cell = vec2(u / uWin.x, (h - uWin.w) / uWin.y);
        vec2 id = floor(cell);
        vec2 f = fract(cell);
        float upper = step(uWin.w, h) * step(h, vTop - 1.3) * wall;
        float pane = step(0.32, f.x) * step(f.x, 0.68) * step(0.2, f.y) * step(f.y, 0.78) * upper;
        float stone = step(0.29, f.x) * step(f.x, 0.71) * (step(0.78, f.y) * step(f.y, 0.86) + step(0.14, f.y) * step(f.y, 0.2)) * upper;
        color = mix(color, vec3(0.6, 0.57, 0.52) * uLight * shade, stone);
        vec3 glass = vec3(0.04, 0.05, 0.07) * uLight + 0.015;
        color = mix(color, glass, pane);
        float lit = step(1.0 - uWin.z, h21(id + vSeed * 91.0));
        vec3 warm = h21(id.yx + 7.3) > 0.82 ? vec3(0.62, 0.8, 1.0) : vec3(1.0, 0.72, 0.4);
        color += pane * lit * warm * uNight * uGlow * (1.0 - 0.55 * h21(id + 3.7));
        // Ground floor: shopfronts 6 m wide, lit (the interior brighter under its ceiling lights, mullions, a dark sign
        // band on top; warm, cool or fluorescent by shop) or behind a roll-down shutter.
        float bay = floor(u / 6.0), fb = fract(u / 6.0);
        float top = uWin.w - 0.7;
        float front = step(0.4, h) * step(h, top) * step(0.07, fb) * step(fb, 0.93) * wall;
        float open = step(1.0 - uShops, h21(vec2(bay, 1.7) + vSeed * 37.0));
        float rib = 0.75 + 0.25 * step(0.5, fract(h * 5.0));
        vec3 shutter = vec3(0.2, 0.21, 0.22) * uLight * rib * (0.8 + 0.4 * h21(vec2(bay, 4.1) + vSeed));
        float hue = h21(vec2(bay, 9.3) + vSeed * 13.0);
        vec3 tint = hue < 0.55 ? vec3(1.0, 0.74, 0.45) : hue < 0.8 ? vec3(0.78, 0.95, 1.0) : vec3(0.75, 1.0, 0.8);
        float ceiling = 0.18 + 0.82 * smoothstep(0.4, top, h);
        float pane4 = fract(fb * 4.0);
        float mullion = step(0.06, pane4) * step(pane4, 0.94);
        float band = step(top - 0.55, h);
        vec3 shop = glass + tint * uShopLight * uNight * ceiling * (0.7 + 0.3 * h21(vec2(bay, 2.9) + vSeed));
        shop = mix(vec3(0.03, 0.03, 0.035) * uLight, shop, mullion * (1.0 - band));
        color = mix(color, mix(shutter, shop, open), front);
        // Cornice under the roof line.
        color = mix(color, vec3(0.2, 0.19, 0.18) * uLight * shade, step(vTop - 0.9, h) * wall);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** A brick map (CC0 ambientCG) as an sRGB repeating texture, loaded into the materials that sample it. */
function loadBrick(file: string, onLoad: (texture: THREE.Texture) => void): Promise<void> {
  return new THREE.TextureLoader().loadAsync(`./assets/environment/${file}`).then(texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    onLoad(texture);
  });
}

/**
 * R358: the track bed under the whole road. The texture object exists at once and the image arrives later (its promise
 * in `userData.ready`, waited for by the background's `ready`): the toon copy of the road material is made before the
 * image loads and keeps this same texture.
 */
function railBedTexture(): THREE.Texture {
  let texture!: THREE.Texture;
  const ready = new Promise<void>((resolve, reject) => {
    // The road runs away from the camera at a grazing angle: the anisotropy of the quality (16× on ALTA, R330),
    // registered once the image is there (a texture marked for update with no image yet makes three.js warn).
    texture = new THREE.TextureLoader().load(`./assets/environment/${RAILBED.file}`, loaded => { sharpTexture(loaded); resolve(); }, undefined, reject);
  });
  texture.name = 'ghost-railbed';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(RAILBED.repeat[0], RAILBED.repeat[1]);
  texture.userData.ready = ready;
  return texture;
}

// ------------------------------------------------------------------ helpers

const ONE = new THREE.Vector3(1, 1, 1);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 12, 1);
const unitCone = new THREE.ConeGeometry(1, 1, 12, 1);
const POOL = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** A box at a course distance turned about the road's lateral axis (`pitch`) or its forward axis (`roll`). */
function tilted(s: number, lateral: number, height: number, scale: THREE.Vector3, yaw: number, axis: THREE.Vector3, angle: number): THREE.Matrix4 {
  return getMatrix(s, lateral, height, ONE, yaw).multiply(new THREE.Matrix4().makeRotationAxis(axis, angle)).scale(scale);
}

/** Faces the road from a side (scenery sign): a plane's front toward the road. */
const facing = (side: number) => side > 0 ? -Math.PI / 2 : Math.PI / 2;

/** Where the face of the buildings stands on a side (scenery sign) at `s`: set back on the El's side. */
function buildingFace(s: number, side: number): number {
  const zone = ghostZone(s);
  const el = elLateral(s);
  if (zone === 'station') return side > 0 ? 24 : (el < -20 ? 40 : 24);
  if (zone === 'yard' && side > 0) return 58;
  return Math.sign(el) === side && Math.abs(el) > 8 ? 21.5 : 14;
}

const CONCRETE = new THREE.Color(0x6c6862), STREET = new THREE.Color(0x26262a), BALLAST = new THREE.Color(0x3a3430), GUTTER = new THREE.Color(0x4b4a48);

/** Ground beyond the shoulder: the sidewalk a kerb up, then streets and lots (ballast in the yard). */
function groundShape(s: number, offset: number, _index: number, roadY: number): { y: number; color: THREE.Color } {
  const d = Math.abs(offset) - SHOULDER_HALF_WIDTH;
  const side = Math.sign(offset);
  const face = buildingFace(s, side);
  const yard = ghostZone(s) === 'yard' && side > 0 && Math.abs(offset) > 13;
  let color: THREE.Color;
  if (d < 0.5) color = GUTTER.clone();
  else if (Math.abs(offset) < face + 1) color = CONCRETE.clone();
  else color = yard ? BALLAST.clone() : STREET.clone();
  if (yard && Math.abs(offset) < face) color = BALLAST.clone();
  const y = roadY + (d < 0.5 ? -0.02 : 0.12);
  return { y, color: color.multiplyScalar(0.88 + hash(s * 0.31 + offset) * 0.18) };
}

// ------------------------------------------------------------------ the city beyond

/** Towers far off (a downtown skyline down the avenue), red beacons on the tallest, the street lights as points. */
function addSkyline(root: THREE.Group, materials: Materials): THREE.PointsMaterial {
  const transforms: THREE.Matrix4[] = [];
  const beacons: THREE.Matrix4[] = [];
  const colors: THREE.Color[] = [];
  const quaternion = new THREE.Quaternion();
  const place = (s: number, lateral: number, height: number, width: number, i: number) => {
    const sample = getRoadSample(Math.max(-300, Math.min(TOTAL_LENGTH + 790, s)));
    const p = sceneryPoint(sample, lateral);
    if (s > TOTAL_LENGTH + 790) p.addScaledVector(sample.forward.clone().setY(0).normalize(), s - TOTAL_LENGTH - 790);
    quaternion.setFromAxisAngle(UP, sample.heading + (hash(i) < 0.7 ? 0 : hash(i * 1.3) * 0.5));
    transforms.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, sample.position.y + height / 2, p.z), quaternion, new THREE.Vector3(width, height, width * (0.7 + hash(i * 4.4) * 0.6))));
    if (height > 120) beacons.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, sample.position.y + height + 1.5, p.z), quaternion, new THREE.Vector3(1.8, 1.8, 1.8)));
    colors.push(new THREE.Color().setHSL(0.06 + hash(i * 8.8) * 0.06, 0.18, 0.2 + hash(i * 1.9) * 0.14));
  };
  for (let i = 0; i < 360; i++) {
    const s = -500 + hash(i * 3.7) * (TOTAL_LENGTH + 1300);
    const side = hash(i * 9.1) < 0.5 ? 1 : -1;
    place(s, side * (130 + hash(i * 5.3) ** 1.3 * 900), 30 + hash(i * 2.1) ** 1.8 * 110, 20 + hash(i * 6.6) * 26, i);
  }
  // Downtown past the last stop: the tall towers the avenue points at.
  for (let i = 0; i < 70; i++) {
    const s = TOTAL_LENGTH + 1300 + hash(i * 7.3) * 2600;
    place(s, (hash(i * 5.9) - 0.5) * 1400, 90 + hash(i * 3.1) ** 1.4 * 230, 28 + hash(i * 4.7) * 30, 1000 + i);
  }
  const towers = addInstances(root, new THREE.BoxGeometry(1, 1, 1), materials.skyline, transforms);
  colors.forEach((color, index) => towers?.setColorAt(index, color));
  addInstances(root, new THREE.BoxGeometry(1, 1, 1), materials.beacon, beacons);
  // Street level: one big plane under the whole avenue.
  const mid = getRoadSample(TOTAL_LENGTH / 2).position;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), materials.city);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(mid.x, 3.4, mid.z);
  ground.receiveShadow = true;
  root.add(ground);
  // The city's street lights: warm sodium, some cool white, as points (night only, not fogged).
  const positions: number[] = [];
  const pointColors: number[] = [];
  const warm = new THREE.Color('#ffb062'), cool = new THREE.Color('#dcecff'), sodium = new THREE.Color('#ff9a3c');
  for (let i = 0; i < 4200; i++) {
    const s = -1500 + hash(i * 1.37) * (TOTAL_LENGTH + 4000);
    const side = hash(i * 7.1) < 0.5 ? 1 : -1;
    const sample = getRoadSample(Math.max(-300, Math.min(TOTAL_LENGTH + 790, s)));
    const p = sceneryPoint(sample, side * (70 + hash(i * 3.3) ** 1.2 * 2600));
    positions.push(p.x, sample.position.y + 0.6 + hash(i * 9.9) * 3, p.z);
    const n = hash(i * 5.5);
    const c = n < 0.2 ? cool : n < 0.65 ? sodium : warm;
    pointColors.push(c.r, c.g, c.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(pointColors, 3));
  const lights = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false });
  const points = new THREE.Points(geometry, lights);
  points.frustumCulled = false;
  points.name = 'brickport-street-lights';
  root.add(points);
  return lights;
}

// ------------------------------------------------------------------ trains on the El

/** The trains on the El: count, cars each, speeds (m/s), car pitch (m). */
export const TRAINS = { count: 9, cars: [5, 6, 4, 6, 5, 6, 5, 4, 6], speed: [15, 21], pitch: WAGONS.subway.length + COUPLER, maxCars: 36, ahead: 1300, behind: 260 } as const;

/** Where train `index` runs: its direction (+1 the player's way, on the right track) and phase (m). */
export function trainOf(index: number): { direction: 1 | -1; speed: number; phase: number; cars: number } {
  const direction: 1 | -1 = index % 2 ? -1 : 1;
  const [min, max] = TRAINS.speed;
  return { direction, speed: min + hash(index * 3.17) * (max - min), phase: hash(index * 7.77) * (TOTAL_LENGTH + 950), cars: TRAINS.cars[index % TRAINS.cars.length] };
}

/** Course distance of the middle of car `car` of train `index` at time `elapsed` (s), or null off the course. */
export function trainCarAt(index: number, car: number, elapsed: number): number | null {
  const train = trainOf(index);
  const lo = -250, span = TOTAL_LENGTH + 950;
  const head = lo + (((train.phase + train.direction * train.speed * elapsed) % span) + span) % span;
  const s = head - train.direction * (car * TRAINS.pitch + WAGONS.subway.length / 2);
  return s < lo || s > lo + span ? null : s;
}

function createTrains(root: THREE.Group, materials: Materials): { update(elapsed: number, distance: number): void; ready: Promise<void> } {
  const bodies: THREE.InstancedMesh[] = [];
  const windows = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), materials.trainWindow, TRAINS.maxCars * 2);
  const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), materials.trainLamp, 8 * TRAINS.count);
  for (const mesh of [windows, lamps]) { mesh.frustumCulled = false; mesh.count = 0; root.add(mesh); }
  windows.name = 'el-train-windows';
  lamps.name = 'el-train-lamps';
  const white = new THREE.Color(0.95, 0.93, 0.85), red = new THREE.Color(1.25, 0.08, 0.05);
  const local = new THREE.Matrix4();
  const strip = (x: number) => local.compose(new THREE.Vector3(x, 1.95, 0), new THREE.Quaternion(), new THREE.Vector3(0.05, 0.85, 13.4));
  const ready = sceneryLoader().loadAsync('./assets/environment/ghost_subway_car-lod.glb').then(gltf => {
    gltf.scene.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(gltf.scene);
    const shift = new THREE.Matrix4().makeTranslation(-(bounds.min.x + bounds.max.x) / 2, -bounds.min.y, -(bounds.min.z + bounds.max.z) / 2);
    gltf.scene.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return;
      const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld).applyMatrix4(shift);
      geometry.name = `el-train-${object.name}`;
      const mesh = new THREE.InstancedMesh(geometry, object.material as THREE.Material, TRAINS.maxCars);
      mesh.frustumCulled = false;
      mesh.count = 0;
      bodies.push(mesh);
      root.add(mesh);
    });
  }).catch(error => console.warn('Ghost Line: trens do elevado não carregaram', error));
  return {
    ready,
    update(elapsed, distance) {
      let n = 0, l = 0;
      for (let index = 0; index < TRAINS.count; index++) {
        const train = trainOf(index);
        for (let car = 0; car < train.cars && n < TRAINS.maxCars; car++) {
          const s = trainCarAt(index, car, elapsed);
          if (s === null || s < distance - TRAINS.behind || s > distance + TRAINS.ahead || s < -290 || s > TOTAL_LENGTH + 780) continue;
          const lateral = elLateral(s) + (train.direction > 0 ? -EL.track : EL.track);
          const matrix = getMatrix(s, lateral, EL.deck + 0.12, ONE, Math.atan(elSlope(s)) + (train.direction > 0 ? 0 : Math.PI));
          for (const body of bodies) body.setMatrixAt(n, matrix);
          windows.setMatrixAt(n * 2, matrix.clone().multiply(strip(1.37)));
          windows.setMatrixAt(n * 2 + 1, matrix.clone().multiply(strip(-1.37)));
          // Headlights on the leading car, tail lights on the last one.
          const end = car === 0 ? 1 : car === train.cars - 1 ? -1 : 0;
          if (end) for (const x of [-0.85, 0.85]) {
            lamps.setMatrixAt(l, matrix.clone().multiply(local.compose(new THREE.Vector3(x, 1.0, end * 7.78), new THREE.Quaternion(), new THREE.Vector3(0.3, 0.22, 0.06))));
            lamps.setColorAt(l++, end > 0 ? white : red);
          }
          n++;
        }
      }
      for (const body of bodies) { body.count = n; body.instanceMatrix.needsUpdate = true; }
      windows.count = n * 2;
      windows.instanceMatrix.needsUpdate = true;
      lamps.count = l;
      lamps.instanceMatrix.needsUpdate = true;
      if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ the station shed (tunnel hook)

const FLICKER = 3;

/** How bright flicker group `k` is at `t` (s): mostly steady, with stutters and short blackouts, out of step. */
export function flickerAt(k: number, t: number): number {
  const slot = Math.floor(t * 9 + k * 17.3);
  const n = hash(slot * 0.613 + k * 5.1);
  const dead = hash(Math.floor(t * 0.7 + k * 3.1) * 1.37 + k) < 0.18;
  if (dead) return n < 0.12 ? 0.85 : 0.04;
  return n < 0.1 ? 0.15 : n < 0.16 ? 0.55 : 1;
}

function addShed(chunk: Chunk, materials: Materials): void {
  const start = Math.max(chunk.start, SHED.start), end = Math.min(chunk.end, SHED.end);
  if (start >= end) return;
  const S = SHED_SHAPE;
  const parts: Record<string, THREE.BufferGeometry[]> = { platform: [], edge: [], face: [], wall: [], roof: [], skylight: [] };
  for (const side of [1, -1]) {
    const x = (v: number) => side * v;
    parts.platform.push(sweep(start, end, side > 0 ? [[x(RAIL_OFFSET + 0.55), S.platformTop], [x(S.platform), S.platformTop]] : [[x(S.platform), S.platformTop], [x(RAIL_OFFSET + 0.55), S.platformTop]], 6, 0.5));
    parts.edge.push(sweep(start, end, side > 0 ? [[x(RAIL_OFFSET + 0.05), S.platformTop + 0.01], [x(RAIL_OFFSET + 0.55), S.platformTop + 0.01]] : [[x(RAIL_OFFSET + 0.55), S.platformTop + 0.01], [x(RAIL_OFFSET + 0.05), S.platformTop + 0.01]], 6, 0.5));
    parts.face.push(sweep(start, end, side > 0 ? [[x(RAIL_OFFSET + 0.05), -0.05], [x(RAIL_OFFSET + 0.05), S.platformTop]] : [[x(RAIL_OFFSET + 0.05), S.platformTop], [x(RAIL_OFFSET + 0.05), -0.05]], 6, 0.5));
    parts.wall.push(sweep(start, end, side > 0 ? [[x(S.wall), 0], [x(S.wall), S.wallTop]] : [[x(S.wall), S.wallTop], [x(S.wall), 0]], 6, 1 / 2.4));
  }
  // The roof: an arch from wall to wall (scenery left to right), the skylight strip at the crown.
  const arch: [number, number][] = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (i / 12);
    arch.push([S.wall * Math.cos(a), S.wallTop + (S.crown - S.wallTop) * Math.sin(a)]);
  }
  parts.roof.push(sweep(start, end, arch.slice(0, 5), 6, 0.2), sweep(start, end, arch.slice(8), 6, 0.2));
  parts.skylight.push(sweep(start, end, arch.slice(4, 9), 6, 0.2));
  const meshes: [string, string][] = [['platform', 'concrete'], ['edge', 'platformEdge'], ['face', 'concreteDark'], ['wall', 'shedWall'], ['roof', 'shedRoof'], ['skylight', 'skylight']];
  for (const [key, material] of meshes) {
    const merged = mergeGeometries(parts[key]);
    if (!merged) continue;
    merged.name = `vesper-${key}`;
    const mesh = new THREE.Mesh(merged, materials[material]);
    mesh.name = merged.name;
    mesh.receiveShadow = key !== 'skylight';
    chunk.group.add(mesh);
    // The platform faces are the wall the cars scrape in the shed (hidden in the car select like a guardrail).
    if (key === 'face') markGuardrails(chunk, mesh);
  }
  const cubes = new THREE.BoxGeometry(1, 1, 1);
  const plane = new THREE.PlaneGeometry(1, 1);
  const iron: THREE.Matrix4[] = [], columns: THREE.Matrix4[] = [], benches: THREE.Matrix4[] = [], debris: THREE.Matrix4[] = [];
  const flicker: THREE.Matrix4[][] = Array.from({ length: FLICKER }, () => []);
  const pools: THREE.Matrix4[][] = Array.from({ length: FLICKER }, () => []);
  const signs: THREE.Matrix4[] = [], windows: THREE.Matrix4[] = [];
  const graffiti: THREE.Matrix4[][] = [[], [], []];
  // Arched trusses every 12 m, on iron columns on the platforms.
  for (let s = Math.ceil(start / 12) * 12; s < end; s += 12) {
    for (let i = 0; i < 12; i++) {
      const [x0, y0] = arch[i], [x1, y1] = arch[i + 1];
      const length = Math.hypot(x1 - x0, y1 - y0);
      iron.push(tilted(s, (x0 + x1) / 2, (y0 + y1) / 2 - 0.5, new THREE.Vector3(length + 0.1, 0.45, 0.35), 0, Z_AXIS, Math.atan2(y1 - y0, x1 - x0)));
    }
    iron.push(getMatrix(s, 0, S.wallTop - 0.3, new THREE.Vector3(S.wall * 2, 0.3, 0.3)));
    for (const side of [1, -1]) {
      columns.push(getMatrix(s, side * 14, S.platformTop + (S.wallTop - S.platformTop) / 2, new THREE.Vector3(0.42, S.wallTop - S.platformTop, 0.42)));
      // A tie rod from the column head to the truss.
      iron.push(getMatrix(s, side * 17, S.wallTop - 0.6, new THREE.Vector3(6, 0.18, 0.18)));
    }
  }
  // Flickering lamp rows over the lanes and the platforms, their light on the road.
  for (let s = Math.ceil(start / 10) * 10 + 5; s < end; s += 10) {
    for (const lateral of [-14, -6, 0, 6, 14]) {
      const k = Math.floor(hash(s * 0.37 + lateral * 1.7) * FLICKER);
      const dead = hash(s * 1.11 + lateral) < 0.14;
      if (dead) continue;
      flicker[k].push(getMatrix(s, lateral, 8.6, new THREE.Vector3(0.32, 0.1, 2.2)));
      iron.push(getMatrix(s, lateral, 9.3, new THREE.Vector3(0.05, 1.3, 0.05)));
      pools[k].push(getMatrix(s, lateral, Math.abs(lateral) > 10 ? S.platformTop + 0.03 : 0.04, new THREE.Vector3(9, 1, 12)));
    }
  }
  for (let s = Math.ceil(start / 36) * 36 + 18; s < end; s += 36) {
    for (const side of [1, -1]) {
      // Station name signs on the back walls and hung over the platforms, facing the road.
      signs.push(getMatrix(s, side * (S.wall - 0.06), 4.2, new THREE.Vector3(5.6, 1.4, 1), facing(side)));
      signs.push(getMatrix(s + 12, side * 14, 4.6, new THREE.Vector3(3.6, 0.9, 1), Math.PI));
      benches.push(getMatrix(s + 6, side * 16.5, S.platformTop + 0.25, new THREE.Vector3(0.6, 0.5, 3.2)));
      // Graffiti on the walls and on the platform faces.
      const g = Math.floor(hash(s * 0.71 + side) * 3);
      graffiti[g].push(getMatrix(s - 9, side * (S.wall - 0.07), 2.0, new THREE.Vector3(9, 2.2, 1), facing(side)));
      if (hash(s * 1.9 + side) < 0.6) graffiti[(g + 1) % 3].push(getMatrix(s + 4, side * (RAIL_OFFSET + 0.03), 0.55, new THREE.Vector3(5.5, 1.0, 1), facing(side)));
    }
  }
  // Arched windows high on the walls, broken panes.
  for (let s = Math.ceil(start / 6) * 6 + 3; s < end; s += 6) {
    for (const side of [1, -1]) windows.push(getMatrix(s, side * (S.wall - 0.05), 6.6, new THREE.Vector3(2.2, 4.2, 1), facing(side)));
  }
  // Debris on the platforms.
  for (let s = Math.ceil(start / 9) * 9; s < end; s += 9) {
    const n = hash(s * 3.3);
    if (n < 0.5) continue;
    const side = n > 0.75 ? 1 : -1;
    debris.push(getMatrix(s, side * (11.5 + n * 6), S.platformTop + 0.2, new THREE.Vector3(0.6 + n, 0.4, 0.8), n * 3));
  }
  addInstances(chunk.group, cubes, materials.iron, iron);
  addInstances(chunk.group, unitCylinder, materials.iron, columns);
  addInstances(chunk.group, cubes, materials.fireEscape, benches);
  addInstances(chunk.group, cubes, materials.concreteDark, debris);
  for (let k = 0; k < FLICKER; k++) {
    addInstances(chunk.group, cubes, materials[`flicker${k}`], flicker[k]);
    const pool = addInstances(chunk.group, POOL, materials[`flickerPool${k}`], pools[k]);
    if (pool) pool.renderOrder = 2;
  }
  addInstances(chunk.group, plane, materials.stationSign, signs);
  addInstances(chunk.group, plane, materials.shedWindow, windows);
  graffiti.forEach((list, index) => addInstances(chunk.group, plane, materials[`graffiti${index}`], list));
  // The two gable ends: a brick screen over the road opening with the fan window, facing out.
  for (const [at, rotation] of [[SHED.start, Math.PI], [SHED.end, 0]] as const) {
    if (at < chunk.start || at >= chunk.end) continue;
    const gable: THREE.Matrix4[] = [];
    gable.push(getMatrix(at, 0, (S.crown + 7.6) / 2, new THREE.Vector3(S.wall * 2 + 1, S.crown - 7.6 + 0.4, 0.8), rotation));
    for (const side of [1, -1]) gable.push(getMatrix(at, side * (RAIL_OFFSET + 0.6 + (S.wall - RAIL_OFFSET) / 2), 3.8, new THREE.Vector3(S.wall - RAIL_OFFSET + 0.4, 7.6, 0.8), rotation));
    addInstances(chunk.group, cubes, materials.gable, gable);
    addInstances(chunk.group, plane, materials.fanWindow, [getMatrix(at + (rotation ? -0.45 : 0.45), 0, 11.2, new THREE.Vector3(15, 6.4, 1), rotation)]);
    addInstances(chunk.group, plane, materials.stationSign, [getMatrix(at + (rotation ? -0.45 : 0.45), 0, 8.4, new THREE.Vector3(9, 2.2, 1), rotation)]);
  }
}

// ------------------------------------------------------------------ the theme

/** Wagons in the yard: strings of three to eight on its tracks (all but the one next to the road). */
const YARD_CARS: { s: number; lateral: number; kind: WagonKind; angle: number }[] = (() => {
  const cars: { s: number; lateral: number; kind: WagonKind; angle: number }[] = [];
  YARD.tracks.forEach((lateral, track) => {
    // Cars on four of the tracks (the one by the road and two between stay empty): a yard, not a wall of wagons.
    if (track === 0 || track === 3 || track === 6) return;
    let s = YARD.start + hash(track * 3.1) * 220;
    while (s < YARD.end - 60) {
      const count = 3 + Math.floor(hash(s * 0.37 + track) * 6);
      for (let k = 0; k < count && s < YARD.end - 20; k++) {
        const n = hash(s * 1.7 + track * 9.3);
        const kind: WagonKind = n < 0.7 ? 'boxcar' : n < 0.95 ? 'tank' : 'subway';
        const length = WAGONS[kind].length;
        const centre = s + length / 2;
        if (!GHOSTLINE_CROSSINGS.some(crossing => Math.abs(crossing.at - centre) < 45)) cars.push({ s: centre, lateral, kind, angle: hash(centre) < 0.5 ? 0 : Math.PI });
        s += length + COUPLER;
      }
      s += 120 + hash(s * 0.91 + track) * 240;
    }
  });
  return cars;
})();

export const GHOSTLINE_THEME: WorldTheme = {
  models: ['ghost_subway_car', 'ghost_boxcar', 'ghost_tank_car', 'ghost_subway_car-lod', 'ghost_boxcar-lod', 'ghost_tank_car-lod'],
  onRoad: ['ghost_subway_car', 'ghost_boxcar', 'ghost_tank_car'],
  lamps: { spacing: 45, layout: 'both' },
  kerbs: false,
  guardrails: false,
  reflectors: false,
  roadPaint: false,
  shoulderMaterial: 'gutter',
  cityLight: GHOST_LIGHT.city,
  tunnelAir: {
    fog(_distance, out) { return out.set('#1d2621'); },
    near: 24,
    far: 640,
    hemi: new THREE.Color('#a8d0a4'),
    tint: 0.4,
    intensity: 0.22,
  } satisfies TunnelAir,
  materials: () => {
    const shedBrick = new THREE.MeshStandardMaterial({ color: 0x8a7468, roughness: 0.95, side: THREE.DoubleSide });
    const gable = new THREE.MeshStandardMaterial({ color: 0x6e5a50, roughness: 0.95 });
    const out: Materials = {
      brick: brickMaterial(new THREE.Texture(), { tile: [1.8, 1.8], bay: 2.7, storey: 3.3, lit: 0.36, ground: 4.2, glow: GHOST_LIGHT.windows, shops: 0.55, shopLight: GHOST_LIGHT.shops }),
      warehouse: brickMaterial(new THREE.Texture(), { tile: [2.4, 1.2], bay: 4.2, storey: 4.6, lit: 0.18, ground: 4.6, glow: GHOST_LIGHT.windows * 0.9, shops: 0.15, shopLight: GHOST_LIGHT.shops * 0.8 }),
      skyline: buildingMaterial({ width: 3.2, height: 3.6, lit: 0.4, glass: 0.72, glow: 0.8, vary: 0.5 }),
      city: new THREE.MeshStandardMaterial({ color: 0x1f1f22, roughness: 1 }),
      gutter: new THREE.MeshStandardMaterial({ color: 0x4a4946, roughness: 0.95 }),
      beacon: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff3030').multiplyScalar(1.4), toneMapped: false }),
      iron: new THREE.MeshStandardMaterial({ color: 0x27342d, roughness: 0.72, metalness: 0.35 }),
      elDeck: new THREE.MeshStandardMaterial({ map: tieTexture(), roughness: 0.9 }),
      railSteel: new THREE.MeshStandardMaterial({ color: 0xa4a7aa, roughness: 0.3, metalness: 0.75 }),
      // R358: the road is the track bed (it replaces the asphalt of world.ts), the rails rusty with polished heads.
      road: new THREE.MeshStandardMaterial({ color: RAILBED.tint, map: railBedTexture(), roughness: 0.95, metalness: 0 }),
      railWeb: new THREE.MeshStandardMaterial({ color: 0x4a3c33, roughness: 0.7, metalness: 0.45 }),
      railHead: new THREE.MeshStandardMaterial({ color: 0x80858a, roughness: 0.25, metalness: 0.85 }),
      railing: new THREE.MeshStandardMaterial({ color: 0x2b3b31, roughness: 0.6, metalness: 0.4 }),
      fireEscape: new THREE.MeshStandardMaterial({ color: 0x2a2e30, roughness: 0.55, metalness: 0.5 }),
      escapeRail: new THREE.MeshStandardMaterial({ map: escapeRailTexture(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.5 }),
      wood: new THREE.MeshStandardMaterial({ color: 0x5c4231, roughness: 0.95 }),
      towerRoof: new THREE.MeshStandardMaterial({ color: 0x2c2a29, roughness: 0.8, metalness: 0.2 }),
      concrete: new THREE.MeshStandardMaterial({ color: 0x7a766e, roughness: 0.95, side: THREE.DoubleSide }),
      concreteDark: new THREE.MeshStandardMaterial({ color: 0x55524c, roughness: 0.95, side: THREE.DoubleSide }),
      platformEdge: new THREE.MeshStandardMaterial({ color: 0xc8a43a, roughness: 0.8, side: THREE.DoubleSide }),
      shedWall: shedBrick,
      gable,
      shedRoof: new THREE.MeshStandardMaterial({ color: 0x24282a, roughness: 0.85, metalness: 0.25, side: THREE.DoubleSide }),
      skylight: new THREE.MeshStandardMaterial({ color: 0x1b2a33, roughness: 0.3, metalness: 0.2, side: THREE.DoubleSide, emissive: new THREE.Color('#304a5a'), emissiveIntensity: 0.25 }),
      ballast: new THREE.MeshStandardMaterial({ map: ballastTexture(), roughness: 1 }),
      bulb: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd49a').multiplyScalar(GHOST_LIGHT.bulb), toneMapped: false }),
      pool: new THREE.MeshBasicMaterial({ map: getPoolTexture(), color: new THREE.Color('#ffb46a'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
      flood: new THREE.MeshBasicMaterial({ color: new THREE.Color('#eef4ff').multiplyScalar(GHOST_LIGHT.flood), toneMapped: false }),
      floodPool: new THREE.MeshBasicMaterial({ map: getPoolTexture(), color: new THREE.Color('#cfe0ff'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
      crossRedA: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.05, 0.03), toneMapped: false }),
      crossRedB: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.05, 0.03), toneMapped: false }),
      signalRed: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.06, 0.04), toneMapped: false }),
      crossbuck: new THREE.MeshBasicMaterial({ map: crossbuckTexture(), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }),
      stationSign: new THREE.MeshBasicMaterial({ map: stationSign('VESPER ST.', 'BRICKPORT TRANSIT · 1909 · ヴェスパー駅'), color: new THREE.Color(0.62, 0.66, 0.6) }),
      lastStop: new THREE.MeshBasicMaterial({ map: stationSign('LAST STOP', 'END OF THE LINE · 終点'), toneMapped: false, color: new THREE.Color(0.95, 0.95, 0.9) }),
      shedWindow: new THREE.MeshStandardMaterial({ map: shedWindowTexture(), transparent: true, alphaTest: 0.5, roughness: 0.9 }),
      fanWindow: new THREE.MeshStandardMaterial({ map: shedWindowTexture(), transparent: true, alphaTest: 0.5, roughness: 0.9 }),
      trainWindow: new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.9, 0.7).multiplyScalar(GHOST_LIGHT.train), toneMapped: false }),
      trainLamp: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
      neon: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
      spill: new THREE.MeshBasicMaterial({ map: getPoolTexture(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
      ...Object.fromEntries(SIGN_WORDS.map(([word, color]) => [`sign-${word}`, new THREE.MeshBasicMaterial({ map: neonSign(word, color), toneMapped: false, color: new THREE.Color(1, 1, 1).multiplyScalar(GHOST_LIGHT.signs) })])),
      ...Object.fromEntries([0, 1, 2].map(index => [`graffiti${index}`, new THREE.MeshStandardMaterial({ map: graffitiTexture(index + 1), transparent: true, alphaTest: 0.4, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })])),
    };
    for (let k = 0; k < FLICKER; k++) {
      out[`flicker${k}`] = new THREE.MeshBasicMaterial({ color: new THREE.Color('#e6ffe8').multiplyScalar(GHOST_LIGHT.flicker), toneMapped: false });
      out[`flickerPool${k}`] = new THREE.MeshBasicMaterial({ map: getPoolTexture(), color: new THREE.Color('#b9e8c4'), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    }
    return out;
  },
  background(root, materials) {
    const lights = addSkyline(root, materials);
    const trains = createTrains(root, materials);
    const bricks = [materials.brick, materials.warehouse] as THREE.ShaderMaterial[];
    const skyline = materials.skyline as THREE.ShaderMaterial;
    const shedWall = materials.shedWall as THREE.MeshStandardMaterial;
    const gable = materials.gable as THREE.MeshStandardMaterial;
    let disposed = false;
    function loadFacade(file: string, material: THREE.ShaderMaterial, loaded?: (texture: THREE.Texture) => void) {
      return loadBrick(file, texture => {
        if (disposed) {
          texture.dispose();
          return;
        }
        material.uniforms.uMap.value = texture;
        loaded?.(texture);
      });
    }
    // The brick maps (CC0) into the building shaders and the shed walls (turned so the courses run along the road).
    const ready = Promise.all([
      loadFacade('ghost_bricks_a.webp', bricks[0]),
      loadFacade('ghost_bricks_b.webp', bricks[1], texture => {
        const wall = texture.clone();
        wall.center.set(0.5, 0.5);
        wall.rotation = Math.PI / 2;
        wall.repeat.set(1, 0.5);
        wall.needsUpdate = true;
        for (const material of [shedWall, gable]) { material.map = wall; material.color.setHex(0xb0a094); material.needsUpdate = true; }
      }),
      trains.ready,
      (materials.road as THREE.MeshStandardMaterial).map?.userData.ready as Promise<void> | undefined,
    ]).catch(error => console.warn('Ghost Line: texturas não carregaram', error));
    const pools = [materials.pool, materials.floodPool, materials.spill] as THREE.MeshBasicMaterial[];
    const poolLevel = [0.42, 0.5, GHOST_LIGHT.spill.opacity];
    let night = 1;
    const red = new THREE.Color(1, 0.05, 0.03).multiplyScalar(GHOST_LIGHT.crossing), off = new THREE.Color(0.12, 0.01, 0.01);
    const lamp = new THREE.Color('#e6ffe8').multiplyScalar(GHOST_LIGHT.flicker);
    return {
      ready,
      dispose() {
        disposed = true;
        for (const material of bricks) {
          const map = material.uniforms.uMap;
          map.value?.dispose();
          map.value = null;
        }
      },
      update(elapsed, distance) {
        trains.update(elapsed, distance);
        // Grade crossings: the two red lamps take turns, once a second.
        const tick = Math.floor(elapsed * 2) % 2 === 0;
        (materials.crossRedA as THREE.MeshBasicMaterial).color.copy(tick ? red : off);
        (materials.crossRedB as THREE.MeshBasicMaterial).color.copy(tick ? off : red);
        // The station's dying lamps.
        for (let k = 0; k < FLICKER; k++) {
          const level = flickerAt(k, elapsed);
          (materials[`flicker${k}`] as THREE.MeshBasicMaterial).color.copy(lamp).multiplyScalar(level);
          (materials[`flickerPool${k}`] as THREE.MeshBasicMaterial).opacity = 0.42 * level * night;
        }
      },
      setAtmosphere(atmosphere) {
        night = THREE.MathUtils.smoothstep(atmosphere.lamps, 0.1, 0.9);
        lights.opacity = night;
        lights.visible = night > 0.01;
        for (const material of bricks) {
          material.uniforms.uNight.value = night;
          (material.uniforms.uLight.value as THREE.Color).setRGB(1, 1, 1).lerp(GHOST_LIGHT.facade, night);
        }
        skyline.uniforms.uNight.value = night;
        (skyline.uniforms.uLight.value as THREE.Color).setRGB(1, 1, 1).lerp(new THREE.Color(0.4, 0.36, 0.44), night);
        pools.forEach((pool, index) => { pool.opacity = poolLevel[index] * night; pool.visible = pool.opacity > 0.005; });
      },
    };
  },
  tunnels(chunk, _circuit, materials) {
    addShed(chunk, materials);
  },
  chunk(chunk: Chunk, materials: Materials) {
    const S = SHOULDER_HALF_WIDTH;
    const offsets = [0, 0.4, 0.5, 4.4, 4.9, 12.4, 13, 30, 60, 120, 260];
    for (const side of [1, -1] as const) {
      const laterals = offsets.map(o => side * (S + o));
      if (side < 0) laterals.reverse();
      const strip = getTerrainStrip(chunk.start, chunk.end, laterals, groundShape, 6);
      const mesh = new THREE.Mesh(strip, materials.terrain);
      mesh.receiveShadow = true;
      chunk.group.add(mesh);
    }
    const cubes = new THREE.BoxGeometry(1, 1, 1);
    const plane = new THREE.PlaneGeometry(1, 1);
    const brick: THREE.Matrix4[] = [], brickTint: THREE.Color[] = [];
    const warehouse: THREE.Matrix4[] = [], warehouseTint: THREE.Color[] = [];
    const iron: THREE.Matrix4[] = [], deck: THREE.Matrix4[] = [], rails: THREE.Matrix4[] = [], railWebs: THREE.Matrix4[] = [], railHeads: THREE.Matrix4[] = [];
    const escapes: THREE.Matrix4[] = [], escapeRails: THREE.Matrix4[] = [], railing: THREE.Matrix4[] = [], cornice: THREE.Matrix4[] = [];
    const tanks: THREE.Matrix4[] = [], legs: THREE.Matrix4[] = [], roofs: THREE.Matrix4[] = [];
    const bulbs: THREE.Matrix4[] = [], pools: THREE.Matrix4[] = [], flood: THREE.Matrix4[] = [], floodPools: THREE.Matrix4[] = [];
    const ties: THREE.Matrix4[] = [], posts: THREE.Matrix4[] = [], crossA: THREE.Matrix4[] = [], crossB: THREE.Matrix4[] = [], bucks: THREE.Matrix4[] = [];
    const signals: THREE.Matrix4[] = [], signalRed: THREE.Matrix4[] = [], canopy: THREE.Matrix4[] = [], lastStop: THREE.Matrix4[] = [];
    const signs: Record<string, THREE.Matrix4[]> = {};
    const spills: THREE.Matrix4[] = [], spillColors: THREE.Color[] = [];
    const ballast: THREE.BufferGeometry[] = [];
    const placeModel = (file: string, s: number, lateral: number, height: number, scale: number, angle: number) => {
      chunk.placements[file]?.push({ distance: s, lateral, height, angle, scale });
    };

    // Buildings: 18 m lots on both sides, tenements on the avenue, warehouses by the yard and the station.
    for (let lot = Math.ceil(chunk.start / 18); lot * 18 < chunk.end; lot++) {
      const s = lot * 18 + 9;
      if (s < -200 || s > TOTAL_LENGTH + 500) continue;
      for (const side of [1, -1] as const) {
        const n = hash(s * 1.37 + side * 5.1);
        const zone = ghostZone(s);
        const face = buildingFace(s, side);
        const big = zone === 'station' || (zone === 'yard' && side > 0);
        if (n < (big ? 0.18 : 0.1)) continue;
        // An open lot where the yard's tracks cross the avenue.
        if (GHOSTLINE_CROSSINGS.some(crossing => Math.abs(crossing.at - s) < 40)) continue;
        const width = 16.6 + hash(s * 0.77 + side) * 1.2;
        if (big) {
          const height = 9 + hash(s * 2.3 + side) * 8, depth = 34;
          warehouse.push(getMatrix(s, side * (face + depth / 2), height / 2, new THREE.Vector3(depth, height, width)));
          warehouseTint.push(new THREE.Color().setHSL(0.03 + n * 0.04, 0.25, 0.55 + hash(s + side) * 0.25));
          continue;
        }
        const storeys = 3 + Math.floor(hash(s * 2.3 + side) * 5);
        const height = 4.2 + storeys * 3.3 + 1.1, depth = 20;
        const lateral = side * (face + depth / 2);
        brick.push(getMatrix(s, lateral, height / 2, new THREE.Vector3(depth, height, width)));
        brickTint.push(new THREE.Color().setHSL(0.02 + n * 0.05, 0.3 + hash(s * 4.1) * 0.25, 0.55 + hash(s + side * 3) * 0.3));
        cornice.push(getMatrix(s, side * (face - 0.3), height - 0.45, new THREE.Vector3(0.7, 0.6, width)));
        // A fire escape stack on most: a platform and railing at each upper floor and the stairs between.
        if (storeys >= 3 && n > 0.25) {
          const at = s + (hash(s * 6.1 + side) - 0.5) * (width - 6);
          for (let k = 0; k < storeys; k++) {
            const y = 4.2 + k * 3.3;
            escapes.push(getMatrix(at, side * (face - 0.65), y, new THREE.Vector3(1.3, 0.07, 4.6)));
            escapeRails.push(getMatrix(at, side * (face - 1.28), y + 0.5, new THREE.Vector3(4.6, 1.0, 1), facing(side)));
            // The stair up to the next platform, inside the cage: a thin frame, not a slab.
            if (k < storeys - 1) escapes.push(tilted(at, side * (face - 0.55), y + 1.65, new THREE.Vector3(0.5, 0.035, 4.4), 0, X_AXIS, -0.72 * (k % 2 ? 1 : -1)));
          }
        }
        // Water towers on the taller roofs.
        if (storeys >= 5 && hash(s * 8.3 + side) < 0.5) {
          const at = s + (hash(s * 2.9) - 0.5) * 8, x = side * (face + 6 + hash(s * 3.7) * 6);
          const radius = 1.9 + hash(s * 5.3 + side) * 0.7;
          for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) legs.push(getMatrix(at + dz * radius * 0.7, x + dx * radius * 0.7, height + 1.6, new THREE.Vector3(0.22, 3.2, 0.22)));
          legs.push(getMatrix(at, x, height + 3.1, new THREE.Vector3(radius * 1.6, 0.18, radius * 1.6)));
          tanks.push(getMatrix(at, x, height + 3.2 + 1.9, new THREE.Vector3(radius, 3.8, radius)));
          roofs.push(getMatrix(at, x, height + 3.2 + 3.8 + 0.7, new THREE.Vector3(radius * 1.08, 1.4, radius * 1.08)));
        }
        // A shop sign over the storefront.
        if (n > 0.45) {
          const [word] = SIGN_WORDS[Math.floor(hash(s * 5.7 + side) * SIGN_WORDS.length)];
          (signs[`sign-${word}`] ??= []).push(getMatrix(s + (hash(s * 9.1) - 0.5) * 6, side * (face - 0.2), 4.75, new THREE.Vector3(5.2, 1.4, 1), facing(side)));
        }
      }
    }

    // The El: bents every 15 m (portal frames where it crosses over the road), the plate girders, the open deck and
    // its rails, and lamps hung under it.
    const edge = RAIL_OFFSET + 1;
    for (let s = Math.ceil((chunk.start - 7.5) / EL.bent) * EL.bent + 7.5; s < chunk.end; s += EL.bent) {
      if (s < -280 || s > TOTAL_LENGTH + 760) continue;
      const L = elLateral(s);
      let a = L - EL.half, b = L + EL.half;
      if (Math.abs(a) < edge) a = edge <= b ? edge : -edge;
      if (Math.abs(b) < edge) b = -edge >= L - EL.half ? -edge : edge;
      for (const x of [a, b]) {
        iron.push(getMatrix(s, x, EL.columnTop / 2, new THREE.Vector3(0.6, EL.columnTop, 0.6)));
        iron.push(getMatrix(s, x, 0.3, new THREE.Vector3(1.1, 0.6, 1.1)));
      }
      iron.push(getMatrix(s, (a + b) / 2, EL.columnTop + 0.35, new THREE.Vector3(Math.abs(b - a) + 0.8, 0.7, 0.7)));
      // Cross bracing between a pair of columns standing off the road.
      if (Math.abs(b - a) < 9) for (const sign of [1, -1]) iron.push(tilted(s, (a + b) / 2, 4.4, new THREE.Vector3(Math.hypot(b - a, 4.4), 0.12, 0.12), 0, Z_AXIS, sign * Math.atan2(4.4, b - a)));
      bulbs.push(getMatrix(s, L, EL.columnTop - 0.25, new THREE.Vector3(0.5, 0.22, 0.5)));
      pools.push(getMatrix(s, L, 0.14, new THREE.Vector3(10, 1, 12)));
    }
    for (let s = Math.ceil(chunk.start / 5) * 5; s < chunk.end; s += 5) {
      if (s < -280 || s > TOTAL_LENGTH + 760) continue;
      const mid = s + 2.5, L = elLateral(mid), slope = elSlope(mid), yaw = Math.atan(slope), length = 5.04 * Math.hypot(1, slope);
      for (const g of [-EL.girder, EL.girder]) iron.push(getMatrix(mid, L + g, EL.deck - 0.75, new THREE.Vector3(0.36, 1.2, length), yaw));
      deck.push(getMatrix(mid, L, EL.deck, new THREE.Vector3(EL.half * 2 + 0.4, 0.22, length), yaw));
      for (const t of [-EL.track, EL.track]) for (const g of [-EL.gauge, EL.gauge]) rails.push(getMatrix(mid, L + t + g, EL.deck + 0.2, new THREE.Vector3(0.08, 0.16, length), yaw));
    }

    // Sidewalk railing along both edges (the guard rail of a city avenue), not in the station shed.
    for (let s = Math.ceil(chunk.start / 2.5) * 2.5; s < chunk.end; s += 2.5) {
      if (inShed(s, 1)) continue;
      for (const side of [1, -1]) {
        railing.push(getMatrix(s, side * (RAIL_OFFSET + 0.05), 0.5, new THREE.Vector3(0.07, 1.0, 0.07)));
        for (const y of [0.45, 0.95]) railing.push(getMatrix(s + 1.25, side * (RAIL_OFFSET + 0.05), y, new THREE.Vector3(0.05, 0.06, 2.52)));
      }
    }

    // R358: the track of every lane, the whole way (the ties and the rail feet are in the road's texture, RAILBED).
    for (const track of GHOSTLINE_TRACKS) {
      const a = Math.max(track.start, chunk.start), b = Math.min(track.end, chunk.end);
      for (let s = Math.ceil(a / 10) * 10; s < b; s += 10) {
        const length = Math.min(10, b - s);
        for (const g of [-EL.gauge, EL.gauge]) {
          railWebs.push(getMatrix(s + length / 2, -track.lateral + g, RAILBED.web / 2, new THREE.Vector3(0.036, RAILBED.web, length + 0.02)));
          railHeads.push(getMatrix(s + length / 2, -track.lateral + g, (RAILBED.web + RAILBED.railTop) / 2, new THREE.Vector3(0.068, RAILBED.railTop - RAILBED.web, length + 0.02)));
        }
      }
    }
    // Grade crossings: tracks across the road at a skew (ties only off the road), crossbucks with flashing lamps.
    for (const crossing of GHOSTLINE_CROSSINGS) {
      if (crossing.at < chunk.start - 60 || crossing.at >= chunk.end + 60) continue;
      const skew = crossing.skew * Math.PI / 180;
      const along = Math.sin(skew), across = Math.cos(skew);
      for (let j = 0; j < crossing.tracks; j++) {
        const centre = crossing.at + (j - (crossing.tracks - 1) / 2) * 4.6 / across;
        for (const g of [-EL.gauge, EL.gauge]) {
          const s = centre + g / across;
          if (s < chunk.start || s >= chunk.end) continue;
          railWebs.push(getMatrix(s, 0, RAILBED.web / 2, new THREE.Vector3(100 / across, RAILBED.web, 0.036), -skew));
          railHeads.push(getMatrix(s, 0, (RAILBED.web + RAILBED.railTop) / 2, new THREE.Vector3(100 / across, RAILBED.railTop - RAILBED.web, 0.068), -skew));
        }
        for (let u = -50; u <= 50; u += 0.7) {
          if (Math.abs(u * across) < RAIL_OFFSET + 0.4) continue;
          const s = centre + u * along;
          if (s >= chunk.start && s < chunk.end) ties.push(getMatrix(s, u * across, 0.1, new THREE.Vector3(0.24, 0.14, 2.6), -skew));
        }
      }
      if (crossing.at < chunk.start || crossing.at >= chunk.end) continue;
      for (const side of [1, -1]) for (const ds of [-14, 14]) {
        const s = crossing.at + ds * (side > 0 ? 1 : -1), x = side * (RAIL_OFFSET + 1.4);
        posts.push(getMatrix(s, x, 1.7, new THREE.Vector3(0.12, 3.4, 0.12)));
        const rotation = ds < 0 ? Math.PI : 0;
        bucks.push(getMatrix(s, x, 3.1, new THREE.Vector3(1.7, 1.7, 1), rotation));
        posts.push(getMatrix(s, x, 2.25, new THREE.Vector3(1.0, 0.12, 0.12)));
        crossA.push(getMatrix(s + (rotation ? -0.08 : 0.08), x - 0.42, 2.25, new THREE.Vector3(0.3, 0.3, 0.12)));
        crossB.push(getMatrix(s + (rotation ? -0.08 : 0.08), x + 0.42, 2.25, new THREE.Vector3(0.3, 0.3, 0.12)));
      }
    }

    // The freight yard (left of the road in stage 2): tracks on ballast, its wagons, floodlight masts.
    const ya = Math.max(YARD.start, chunk.start), yb = Math.min(YARD.end, chunk.end);
    if (ya < yb) {
      for (const lateral of YARD.tracks) {
        ballast.push(sweep(ya, yb, [[lateral + 1.4, 0.16], [lateral - 1.4, 0.16]], 6, 1 / 2.8));
        for (let s = Math.ceil(ya / 10) * 10; s < yb; s += 10) {
          const length = Math.min(10, yb - s);
          for (const g of [-EL.gauge, EL.gauge]) rails.push(getMatrix(s + length / 2, lateral + g, 0.28, new THREE.Vector3(0.08, 0.16, length + 0.02)));
        }
      }
      for (let s = Math.ceil(ya / 240) * 240 + 60; s < yb; s += 240) {
        iron.push(getMatrix(s, 48, 11, new THREE.Vector3(0.7, 22, 0.7)));
        flood.push(getMatrix(s, 47.6, 22.2, new THREE.Vector3(1.2, 1.1, 4.2), 0));
        floodPools.push(getMatrix(s, 30, 0.3, new THREE.Vector3(56, 1, 70)));
      }
    }
    for (const car of YARD_CARS) {
      if (car.s < chunk.start || car.s >= chunk.end) continue;
      const model = MODEL[car.kind];
      placeModel(model.lod, car.s, car.lateral, 0.28, model.lodHeight, car.angle);
    }
    // The wagons standing on the road (src/obstacles.ts: the same list the physics, the rivals and the traffic use).
    for (const wagon of GHOSTLINE_WAGONS) {
      const { length } = WAGONS[wagon.kind];
      for (let k = 0; k < wagon.cars; k++) {
        const centre = wagon.start + k * (length + COUPLER) + length / 2;
        if (centre < chunk.start || centre >= chunk.end) continue;
        const model = MODEL[wagon.kind];
        chunk.placements[model.hi]?.push({
          id: 'wagon:' + wagon.start + ':' + k, distance: centre, lateral: -wagon.lateral, height: RAILBED.railTop,
          scale: model.height, angle: hash(centre * 0.71) < 0.5 ? 0 : Math.PI, solid: true, width: 2 * wagon.halfWidth, length
        });
      }
    }

    // Dead signal gantries over the station throat, one red lamp still lit.
    for (const s of [6810, 8330]) {
      if (s < chunk.start || s >= chunk.end) continue;
      for (const side of [1, -1]) signals.push(getMatrix(s, side * (RAIL_OFFSET + 0.9), 3.9, new THREE.Vector3(0.45, 7.8, 0.45)));
      signals.push(getMatrix(s, 0, 7.7, new THREE.Vector3((RAIL_OFFSET + 0.9) * 2, 0.5, 0.5)));
      for (const lateral of [-6.15, -2.05, 2.05, 6.15]) {
        signals.push(getMatrix(s - 0.3, lateral, 6.8, new THREE.Vector3(0.6, 1.4, 0.4)));
        if (hash(s + lateral) < 0.5) signalRed.push(getMatrix(s - 0.52, lateral, 7.15, new THREE.Vector3(0.24, 0.24, 0.05)));
      }
    }
    // The El's last stop: platforms and canopies up on the El, its sign facing the arriving trains and the road.
    const la = Math.max(LAST_STOP.start, chunk.start), lb = Math.min(LAST_STOP.end, chunk.end);
    for (let s = Math.ceil(la / 10) * 10; s < lb; s += 10) {
      const L = elLateral(s);
      for (const side of [1, -1]) {
        const x = L + side * (EL.half + 1.4);
        canopy.push(getMatrix(s + 5, x, EL.deck + 0.9, new THREE.Vector3(2.6, 0.5, 10.05)));
        canopy.push(getMatrix(s + 5, x, EL.deck + 4.4, new THREE.Vector3(3.2, 0.2, 10.05)));
        iron.push(getMatrix(s, x + side * 1.1, EL.deck + 2.7, new THREE.Vector3(0.18, 3.4, 0.18)));
        bulbs.push(getMatrix(s + 5, x, EL.deck + 4.22, new THREE.Vector3(0.2, 0.08, 6)));
      }
    }
    if (LAST_STOP.start >= chunk.start && LAST_STOP.start < chunk.end) {
      const L = elLateral(LAST_STOP.start);
      lastStop.push(getMatrix(LAST_STOP.start - 0.4, L, EL.deck + 6.2, new THREE.Vector3(9, 2.25, 1), Math.PI));
      iron.push(getMatrix(LAST_STOP.start, L, EL.deck + 5, new THREE.Vector3(9.4, 0.3, 0.3)));
    }

    // Light on the road: sodium from the street and the colours of the shops (none in the shed: its own lamps).
    for (let s = Math.ceil(chunk.start / GHOST_LIGHT.spill.spacing) * GHOST_LIGHT.spill.spacing; s < chunk.end; s += GHOST_LIGHT.spill.spacing) {
      if (s < 80 || s > TOTAL_LENGTH + 300 || inShed(s, 20)) continue;
      for (const side of [1, -1] as const) {
        const n = hash(s * 2.71 + side * 3.3);
        if (n < 0.3) continue;
        spills.push(getMatrix(s + (n - 0.5) * 8, side * (RAIL_OFFSET - 2.4 - n * 2), 0.05, new THREE.Vector3(12 * (0.8 + 0.4 * n), 1, 22 * (0.75 + 0.5 * n))));
        spillColors.push(n < 0.62 ? new THREE.Color('#ff9a48') : new THREE.Color(SIGN_WORDS[Math.floor(n * 97) % SIGN_WORDS.length][1]).multiplyScalar(0.7));
      }
    }

    const brickMesh = addInstances(chunk.group, cubes, materials.brick, brick, true);
    brickTint.forEach((color, index) => brickMesh?.setColorAt(index, color));
    const warehouseMesh = addInstances(chunk.group, cubes, materials.warehouse, warehouse, true);
    warehouseTint.forEach((color, index) => warehouseMesh?.setColorAt(index, color));
    addInstances(chunk.group, cubes, materials.iron, iron, true);
    addInstances(chunk.group, cubes, materials.elDeck, deck, true);
    addInstances(chunk.group, cubes, materials.railSteel, rails);
    addInstances(chunk.group, cubes, materials.railWeb, railWebs);
    addInstances(chunk.group, cubes, materials.railHead, railHeads);
    addInstances(chunk.group, cubes, materials.fireEscape, escapes);
    addInstances(chunk.group, plane, materials.escapeRail, escapeRails);
    addInstances(chunk.group, cubes, materials.towerRoof, cornice);
    markGuardrails(chunk, addInstances(chunk.group, cubes, materials.railing, railing));
    addInstances(chunk.group, unitCylinder, materials.wood, tanks, true);
    addInstances(chunk.group, cubes, materials.fireEscape, legs);
    addInstances(chunk.group, unitCone, materials.towerRoof, roofs);
    addInstances(chunk.group, cubes, materials.bulb, bulbs);
    addInstances(chunk.group, cubes, materials.flood, flood);
    addInstances(chunk.group, cubes, materials.wood, ties);
    addInstances(chunk.group, cubes, materials.railing, posts);
    addInstances(chunk.group, cubes, materials.crossRedA, crossA);
    addInstances(chunk.group, cubes, materials.crossRedB, crossB);
    addInstances(chunk.group, plane, materials.crossbuck, bucks);
    addInstances(chunk.group, cubes, materials.iron, signals);
    addInstances(chunk.group, cubes, materials.signalRed, signalRed);
    addInstances(chunk.group, cubes, materials.concrete, canopy);
    addInstances(chunk.group, plane, materials.lastStop, lastStop);
    for (const [list, material] of [[pools, materials.pool], [floodPools, materials.floodPool]] as const) {
      const mesh = addInstances(chunk.group, POOL, material, list);
      if (mesh) mesh.renderOrder = 2;
    }
    const spillMesh = addInstances(chunk.group, POOL, materials.spill, spills);
    spillColors.forEach((color, index) => spillMesh?.setColorAt(index, color));
    if (spillMesh) { spillMesh.renderOrder = 2; spillMesh.name = 'brickport-spill'; }
    for (const [name, transforms] of Object.entries(signs)) addInstances(chunk.group, plane, materials[name], transforms);
    const merged = ballast.length ? mergeGeometries(ballast) : null;
    if (merged) {
      merged.name = 'ghost-yard-ballast';
      const mesh = new THREE.Mesh(merged, materials.ballast);
      mesh.receiveShadow = true;
      chunk.group.add(mesh);
    }
  },
};
