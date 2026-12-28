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

const STONE = /* glsl */`
  varying float vHeat; varying vec3 vRock, vRockUp;
  float rockHash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float rockNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    vec4 low = vec4(rockHash(i), rockHash(i + vec3(1., 0., 0.)), rockHash(i + vec3(0., 0., 1.)), rockHash(i + vec3(1., 0., 1.)));
    vec4 high = vec4(rockHash(i + vec3(0., 1., 0.)), rockHash(i + vec3(1., 1., 0.)), rockHash(i + vec3(0., 1., 1.)), rockHash(i + 1.));
    vec4 n = mix(low, high, f.y);
    return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.z);
  }
  // Streaks down the faces, layers across them and cracks; on flat ground, soft patches.
  vec3 stone(vec3 color) {
    float steep = 1. - smoothstep(.45, .85, abs(vRockUp.y)), far = clamp(length(vRock - cameraPosition) / 420., 0., 1.);
    float broad = rockNoise(vRock * vec3(.085, .050, .085)), streak = rockNoise(vRock * mix(vec3(.35), vec3(.62, .075, .62), steep));
    float tone = .66 + .34 * broad + .30 * streak;
    if (far < 1. && steep > 0.) {
      float crack = abs(rockNoise(vRock * vec3(.55, .045, .55) + 7.) - .5) * 2., grit = rockNoise(vRock * vec3(1.7, .9, 1.7));
      tone += (.16 * grit - .04) * (1. - far);
      tone *= 1. - .30 * steep * (1. - far) * (1. - smoothstep(.0, .07, crack)) * smoothstep(.42, .62, broad);
    }
    return color * mix(mix(.86 + .28 * broad, 1., .3), tone, steep);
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
export function applyKingdomRock(source: THREE.Material, toon: THREE.MeshToonMaterial): void {
  const drawn = source.userData.kingdomRock as { canopy: boolean } | undefined;
  if (!drawn) return;
  const compile = toon.onBeforeCompile.bind(toon), key = toon.customProgramCacheKey();
  toon.customProgramCacheKey = () => key + '-kingdom-rock' + (drawn.canopy ? '-canopy' : '');
  toon.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.vertexShader = 'attribute float heat; varying float vHeat; varying vec3 vRock, vRockUp;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vHeat = heat; vRock = (modelMatrix * vec4(position, 1.)).xyz; vRockUp = normal;');
    shader.fragmentShader = STONE + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = ${drawn.canopy ? 'treetops(stone(diffuseColor.rgb))' : 'stone(diffuseColor.rgb)'};`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float heat = clamp(vHeat, 0., 1.);
      totalEmissiveRadiance += (diffuseColor.rgb * 1.5 + .05) * mix(vec3(.72, .07, .012), vec3(1.25, .42, .08), heat) * heat * heat;`);
  };
}
