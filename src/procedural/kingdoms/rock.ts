import * as THREE from 'three';
import { hash } from '../../world/common';
import type { TrackField } from './field';

/** A point along the foot of a rock wall: where it stands, which way it faces (unit) and the heights of foot and top. */
export interface WallPoint { x: number; z: number; nx: number; nz: number; base: number; top: number; heat?: number }

export interface RockPalette {
  /** Dark and light of the stone, what grows or lies on the ledges, and what covers the top. */
  dark: THREE.Color;
  light: THREE.Color;
  ledge: THREE.Color;
  cap: THREE.Color;
}

/** Ledges of a wall: share of the height, setback (m) and whether the row under it is a ledge. */
const ROWS: readonly (readonly [share: number, back: number, ledge?: boolean])[] = [
  [0, -1.8], [.16, 0], [.17, 1.9, true], [.43, 2.7], [.445, 4.9, true], [.74, 5.6], [.752, 7.6, true], [1, 8.5],
];

/**
 * Columns of basalt side by side (R403): each stands at a depth and a height of its own, with ledges, a top that runs
 * back and a slope down behind it. The faces keep hard edges: every column has its own vertices.
 */
export function rockWall(points: readonly WallPoint[], palette: RockPalette, field: TrackField, options: { seed: number; closed?: boolean; back?: number; rough?: number }): THREE.BufferGeometry {
  const { seed, closed, back = 34, rough = 1 } = options;
  const positions: number[] = [], colors: number[] = [], heats: number[] = [];
  const color = new THREE.Color();
  type Corner = readonly [number, number, number];
  const face = (a: Corner, b: Corner, c: Corner, d: Corner, tone: THREE.Color, heat = 0) => {
    for (const p of [a, b, c, c, b, d]) { positions.push(...p); colors.push(tone.r, tone.g, tone.b); heats.push(heat * Math.max(0, 1 - (p[1] - a[1]) / 46)); }
  };
  const count = closed ? points.length : points.length - 1;
  let previous: { rows: Corner[]; behind: Corner[] } | undefined, first: typeof previous;
  for (let i = 0; i < count; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const key = seed + i * 13.7;
    const push = (hash(key) - .5) * 5.2 * rough, tilt = (hash(key + 1) - .5) * .06;
    const rise = (hash(key + 2) - .36) * .15 * rough;
    const column = (p: WallPoint): { rows: Corner[]; behind: Corner[] } => {
      const height = p.top - p.base;
      const top = Math.min(p.top + height * rise, field.headroom(p.x, p.z, 9));
      const span = Math.max(0, top - p.base);
      const at = (out: number, y: number): Corner => {
        const x = p.x - p.nx * out, z = p.z - p.nz * out;
        return [x, Math.min(y, field.headroom(x, z, 1)), z];
      };
      return {
        rows: ROWS.map(([share, setback], row) => at(setback - push + span * tilt * share, p.base + span * (share + (row && row < ROWS.length - 1 ? (hash(key + 3 + Math.floor((row + 1) / 2)) - .5) * .13 : 0)))),
        behind: [at(16, p.base + span * .97), at(back, p.base + span * .7), at(back * 1.7, p.base - 4)],
      };
    };
    const left = column(a), right = column(b);
    if (previous) for (let row = 0; row < ROWS.length - 1; row++) {
      // The side of a column that stands out from its neighbour.
      color.copy(palette.dark).multiplyScalar(.8);
      face(previous.rows[row], left.rows[row], previous.rows[row + 1], left.rows[row + 1], color, a.heat);
    }
    if (previous) for (let row = 0; row < 3; row++) {
      const rim = (at: { rows: Corner[]; behind: Corner[] }, i: number) => i ? at.behind[i - 1] : at.rows[ROWS.length - 1];
      face(rim(previous, row), rim(left, row), rim(previous, row + 1), rim(left, row + 1), color.copy(palette.dark));
    }
    first ??= left;
    previous = right;
    for (let row = 0; row < ROWS.length - 1; row++) {
      const ledge = ROWS[row + 1][2];
      color.copy(palette.dark).lerp(palette.light, Math.min(1, .12 + ROWS[row][0] * .4 + hash(key + row * 5) * .5));
      if (ledge) color.copy(palette.ledge).multiplyScalar(.84 + hash(key + row) * .3);
      face(left.rows[row], right.rows[row], left.rows[row + 1], right.rows[row + 1], color, a.heat);
    }
    const top = ROWS.length - 1;
    color.copy(palette.cap).multiplyScalar(.88 + hash(key + 9) * .22);
    face(left.rows[top], right.rows[top], left.behind[0], right.behind[0], color);
    face(left.behind[0], right.behind[0], left.behind[1], right.behind[1], color);
    color.copy(palette.dark).lerp(palette.light, .4);
    face(left.behind[1], right.behind[1], left.behind[2], right.behind[2], color);
  }
  if (closed && previous && first) for (let row = 0; row < ROWS.length - 1; row++) {
    color.copy(palette.dark).multiplyScalar(.8);
    face(previous.rows[row], first.rows[row], previous.rows[row + 1], first.rows[row + 1], color);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.name = 'Columnar rock wall';
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('heat', new THREE.Float32BufferAttribute(heats, 1));
  geometry.computeVertexNormals();
  // A column cut to nothing under a deck has faces without area; a zero normal would shade to NaN.
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i < normal.count; i++) if (!(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) > .5)) normal.setXYZ(i, 0, 1, 0);
  return geometry;
}

/** The wall around a free-standing tower of rock. */
export function towerPoints(x: number, z: number, radius: number, base: number, top: number, seed: number, step = 7.5): WallPoint[] {
  const count = Math.max(9, Math.round(radius * 2 * Math.PI / step));
  return Array.from({ length: count }, (_, i) => {
    const angle = i / count * Math.PI * 2;
    const r = radius * (1 + .13 * Math.sin(angle * 3 + seed) + .08 * Math.sin(angle * 7 - seed * 2));
    const nx = Math.cos(angle), nz = Math.sin(angle);
    return { x: x + nx * r, z: z + nz * r, nx, nz, base, top: top + 9 * Math.sin(angle * 2 + seed) };
  });
}

/** Rock and ground of the kingdoms: vertex colours, stone drawn by the shader, and the glow of the lava where the geometry
 * says so. `canopy`: from afar the flat ground is the roof of a forest, crown beside crown. */
export function kingdomRock(options: THREE.MeshStandardMaterialParameters = {}, canopy = false): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .95, ...options });
  material.userData.kingdomRock = { canopy };
  return material;
}

/** The same stone on a rock that brings its own colours and no lava light (R416): the islets, the volcano. */
export function stonework<T extends THREE.Material>(material: T): T {
  material.userData.kingdomRock = { canopy: false, cold: true };
  return material;
}

const STONE = /* glsl */`
  varying float vHeat; varying vec3 vRock, vRockUp;
  // What the PBR light reads of the stone at this pixel (R416): the slope of its height (m/m, in the world) and how
  // much of the roughness of the material it keeps.
  vec3 stoneSlope = vec3(0.);
  float stoneRough = 1.;
  float rockHash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  // Noise and its gradient.
  vec4 rockField(vec3 p) {
    vec3 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f), du = 6. * f * (1. - f);
    float a = rockHash(i), b = rockHash(i + vec3(1., 0., 0.)), c = rockHash(i + vec3(0., 1., 0.)), d = rockHash(i + vec3(1., 1., 0.));
    float e = rockHash(i + vec3(0., 0., 1.)), g = rockHash(i + vec3(1., 0., 1.)), h = rockHash(i + vec3(0., 1., 1.)), k = rockHash(i + 1.);
    float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
    return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
      du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y));
  }
  float rockNoise(vec3 p) { return rockField(p).x; }
  // Streaks down the faces, layers across them and cracks; on flat ground, soft patches.
  vec3 stone(vec3 color) {
    float away = length(vRock - cameraPosition), pixel = max(length(dFdx(vRock)), length(dFdy(vRock)));
    float steep = 1. - smoothstep(.45, .85, abs(vRockUp.y)), far = clamp(away / 420., 0., 1.);
    // One scale everywhere: a scale that follows the slope would pack the noise into fine stripes far from the origin.
    const vec3 grainy = vec3(.62, .075, .62);
    vec4 broad = rockField(vRock * vec3(.085, .050, .085)), streak = rockField(vRock * grainy);
    float tone = .66 + .34 * broad.x + .30 * streak.x;
    stoneSlope = broad.yzw * vec3(.085, .050, .085) * mix(1.6, 4.2, steep) + streak.yzw * grainy * mix(.22, .85, steep) * (1. - smoothstep(.5, 1.4, pixel));
    if (far < 1. && steep > 0.) {
      const vec3 crackScale = vec3(.55, .045, .55), gritScale = vec3(1.7, .9, 1.7), fineScale = vec3(5.3, 3.1, 5.3);
      vec4 split = rockField(vRock * crackScale + 7.), grit = rockField(vRock * gritScale);
      float crack = abs(split.x - .5) * 2., x = min(crack / .07, 1.), deep = CRACKED * smoothstep(.42, .62, broad.x) * (1. - far);
      tone += (.16 * grit.x - .04) * (1. - far);
      tone *= 1. - .30 * steep * deep * (1. - x * x * (3. - 2. * x));
      stoneSlope += steep * split.yzw * crackScale * sign(split.x - .5) * 1.1 * x * (1. - x) * 6. * deep * (1. - smoothstep(.12, .4, pixel));
      stoneSlope += steep * grit.yzw * gritScale * .24 * (1. - smoothstep(.18, .55, pixel));
      if (pixel < .2) stoneSlope += steep * rockField(vRock * fineScale).yzw * fineScale * .055 * (1. - smoothstep(.06, .2, pixel));
      stoneRough = 1. - .34 * steep * (1. - far) * grit.x * smoothstep(.3, .8, streak.x);
    }
    return color * mix(mix(.86 + .28 * broad.x, 1., .3), tone, steep);
  }
  vec3 treetops(vec3 color) {
    float away = smoothstep(150., 330., length(vRock - cameraPosition)) * smoothstep(.55, .85, vRockUp.y) * step(2.2, vRock.y);
    if (away <= 0.) return color;
    vec2 p = vRock.xz / 13. + (vec2(rockNoise(vRock * .11), rockNoise(vRock * .11 + 31.)) - .5) * 1.7, cell = floor(p); float near = 9., tint = 0.; vec2 lean = vec2(0.);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 c = cell + vec2(x, y); float a = rockHash(vec3(c, 3.)), b = rockHash(vec3(c, 8.));
      vec2 to = p - c - .2 - .6 * vec2(a, b); float d = dot(to, to) * (.75 + .6 * b);
      if (d < near) { near = d; tint = a; lean = to; }
    }
    float dome = 1. - smoothstep(.02, .62, near), lit = clamp(.5 + dot(lean, vec2(-.55, .45)), 0., 1.);
    vec3 crown = mix(vec3(.022, .085, .030), vec3(.135, .30, .055), clamp(dome * (.30 + .75 * lit) + (tint - .5) * .40 + (rockNoise(vRock * vec3(.55, .1, .55)) - .5) * .55, 0., 1.));
    return mix(color, crown, away * .92);
  }
`;

/** Lava light (R403): the rock near it glows by itself, orange at the foot and red higher up. */
export function applyKingdomRock(source: THREE.Material, material: THREE.Material): void {
  const drawn = source.userData.kingdomRock as { canopy: boolean; cold?: boolean } | undefined;
  if (!drawn) return;
  const compile = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '-kingdom-rock' + (drawn.canopy ? '-canopy' : drawn.cold ? '-cold' : '');
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.vertexShader = (drawn.cold ? 'const float heat = 0.;' : 'attribute float heat;') + ' varying float vHeat; varying vec3 vRock, vRockUp;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 rockAt = vec4(position, 1.); vec3 rockUp = normal;
        #ifdef USE_INSTANCING
          rockAt = instanceMatrix * rockAt; rockUp = normalize(mat3(instanceMatrix) * rockUp);
        #endif
        vHeat = heat; vRock = (modelMatrix * rockAt).xyz; vRockUp = rockUp;`);
    // Cracks belong to the columns: on the round islets they read as lines drawn on the rock.
    shader.fragmentShader = `const float CRACKED = ${drawn.cold ? '0.' : '1.'};\n` + STONE + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = ${drawn.canopy ? 'treetops(stone(diffuseColor.rgb))' : 'stone(diffuseColor.rgb)'};`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= stoneRough;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = leanNormal(normal, stoneSlope);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float heat = clamp(vHeat, 0., 1.);
      totalEmissiveRadiance += (diffuseColor.rgb * 1.5 + .05) * mix(vec3(.72, .07, .012), vec3(1.25, .42, .08), heat) * heat * heat;`);
  };
}
