import * as THREE from 'three';

export const SMOKE_ATLAS = { columns: 4, rows: 4, cell: 160 };
/**
 * R401, one cell each. `ball`: inked cel cloud (dust, wrecks). `puff`: soft round cloudlet (launch, sand). The others
 * are jets, rooted at the middle of the cell's lower edge: `fan` sharp rays off the tyre, `column` the tall curtain
 * of vertical streaks, `mist` flat dashes along the road, `whisker` a few thin lines.
 */
export const SMOKE_VARIANTS = {
  ball: [0, 1], puff: [2, 3, 4], fan: [5, 6, 7, 8, 9], column: [10, 11, 12], mist: [13, 14], whisker: [15],
} as const;

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type Lobe = { x: number; y: number; r: number };
/** Ink, shadow, body (how long the pixel resists as the jet breaks up) and coverage, 0..1. */
type Texel = [ink: number, shadow: number, body: number, cover: number];
/** A tapered stroke from (x, y) along (dx, dy): `w` its half width at the thickest, `peak` where along it that is. */
type Stroke = { x: number; y: number; dx: number; dy: number; length: number; w: number; peak: number; tone: number; weight: number };

/** The atlas is the same in every run: a small seeded generator per cell instead of Math.random. */
function dice(seed: number): (min: number, max: number) => number {
  let state = Math.imul(seed + 1, 0x9e3779b1) >>> 0;
  return (min, max) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return min + (max - min) * (((t ^ t >>> 14) >>> 0) / 4294967296);
  };
}

function cloud(x: number, y: number, lobes: readonly Lobe[]): number {
  let distance = -1;
  for (const lobe of lobes) distance = Math.max(distance, lobe.r - Math.hypot(x - lobe.x, y - lobe.y));
  return distance;
}

function ring(count: number, reach: number, radius: number, variant: number): Lobe[] {
  const lobes: Lobe[] = [{ x: -.06, y: -.025, r: .252 }];
  for (let i = 0; i < count; i++) {
    const angle = i * (2 * Math.PI / count) + variant * .51;
    const wobble = Math.cos(i * 7.1 + variant * 5.2);
    lobes.push({ x: Math.cos(angle) * (reach + .026 * wobble), y: Math.sin(angle) * (reach * .84 + .027 * wobble), r: radius + wobble * .023 });
  }
  return lobes;
}

/** Two cel tones, a hatched shadow and an ink rim. */
function ball(variant: number): (x: number, y: number) => Texel {
  const lobes = ring(5, .238, .137, variant + 4);
  return (px, py) => {
    const x = px - .5, y = py - .5;
    const edge = cloud(x, y, lobes);
    const shadow = clamp((.055 - cloud(x + .075, y - .103, lobes)) * 45);
    const curl = Math.hypot((x + .15) * 1.05, y - .052);
    const accent = (1 - clamp(Math.abs(curl - .19) * 92)) * clamp((.075 + x - y * .4) * 55);
    const hatch = clamp((Math.sin((x - y * .48) * 196) - .35) * 2.6);
    const cover = clamp((edge + .004) * 95);
    return [Math.max(1 - clamp((edge - .016) * 115), accent * .69, hatch * shadow * .38), shadow, 1, cover];
  };
}

/** A soft cloudlet, no ink: thick in the middle, gone at the rim. */
function puff(variant: number): (x: number, y: number) => Texel {
  const roll = dice(variant * 13 + 1);
  const lobes: Lobe[] = [{ x: roll(-.04, .04), y: roll(-.05, .01), r: .25 }];
  for (let i = 0; i < 9; i++) {
    const angle = roll(0, Math.PI * 2), reach = roll(.1, .24);
    lobes.push({ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * .85, r: roll(.12, .2) });
  }
  return (px, py) => {
    const x = px - .5, y = py - .5;
    const depth = clamp(cloud(x, y, lobes) / .19);
    const body = depth * depth * (3 - 2 * depth);
    return [0, .55 * clamp((.03 - y) * 3.2) * body, body, body * .92];
  };
}

function strokes(list: readonly Stroke[], core: (x: number, y: number) => number, tip = 2.6): (x: number, y: number) => Texel {
  return (px, py) => {
    let cover = clamp(core(px - .5, py)), body = cover, shadow = 0, tone = cover * .01;
    for (const s of list) {
      const rx = px - .5 - s.x, ry = py - s.y;
      const t = (rx * s.dx + ry * s.dy) / s.length;
      if (t <= 0 || t >= 1) continue;
      const width = s.w * (t < s.peak ? mix(.35, 1, t / s.peak) : ((1 - t) / (1 - s.peak)) ** .82);
      const across = 1 - Math.abs(rx * s.dy - ry * s.dx) / width;
      if (across <= 0) continue;
      // Crisp flanks, a tip that thins into the air.
      const ink = clamp(across * 2.4) * clamp((1 - t) * tip) * s.weight;
      if (ink > cover) cover = ink;
      body = Math.max(body, ink * (1 - .62 * t));
      if (ink * across > tone) { tone = ink * across; shadow = s.tone * clamp(1.25 - t * .5); }
    }
    return [0, shadow, body, cover];
  };
}

/** Rays thrown up and out of the contact patch, uneven like a brush pressed and flicked. */
function fan(variant: number): (x: number, y: number) => Texel {
  const roll = dice(variant * 17 + 3);
  const rays: Stroke[] = [];
  const count = 21 + variant % 3 * 2;
  for (let i = 0; i < count; i++) {
    const angle = mix(-1.22, 1.22, (i + roll(.12, .88)) / count);
    // The middle rays reach the furthest; one or two break away.
    const length = (roll(.44, .8) + (i % 5 === variant % 5 ? .16 : 0)) * (1 - .26 * Math.abs(angle));
    rays.push({ x: roll(-.03, .03), y: .03, dx: Math.sin(angle), dy: Math.cos(angle), length, w: roll(.026, .062), peak: roll(.24, .46), tone: roll(-.45, .7), weight: roll(.66, 1) });
  }
  return strokes(rays, (x, y) => (1 - Math.hypot(x / .33, (y - .03) / .3)) * 1.9);
}

/** A curtain of vertical streaks: solid in the middle, single lines at the sides. */
function column(variant: number): (x: number, y: number) => Texel {
  const roll = dice(variant * 29 + 11);
  const streaks: Stroke[] = [];
  const count = 27;
  for (let i = 0; i < count; i++) {
    const x = mix(-.45, .45, (i + roll(.1, .9)) / count), middle = 1 - Math.abs(x) / .47;
    const height = roll(.42, .74) + .22 * middle;
    streaks.push({ x, y: roll(.02, .05 + .1 * (1 - middle)), dx: x * roll(.02, .1), dy: 1, length: Math.min(.95, height), w: roll(.008, .017) + .021 * middle * roll(.3, 1), peak: roll(.08, .3), tone: roll(-.35, .75), weight: mix(.42, 1, middle ** .6) * roll(.8, 1) });
  }
  // The body of the curtain: broad overlapping strokes that hold the middle white.
  for (let i = 0; i < 12; i++) {
    streaks.push({ x: mix(-.25, .25, (i + roll(.2, .8)) / 12), y: roll(.02, .05), dx: roll(-.02, .02), dy: 1, length: roll(.66, .95), w: roll(.04, .068), peak: roll(.2, .5), tone: roll(-.7, .28), weight: roll(.94, 1) });
  }
  return strokes(streaks, (x, y) => (1 - Math.hypot(x / .33, (y - .04) / .36)) * 1.6, 4.5);
}

/** Flat dashes hugging the road. */
function mist(variant: number): (x: number, y: number) => Texel {
  const roll = dice(variant * 41 + 7);
  const dashes: Stroke[] = [];
  for (let i = 0; i < 15; i++) {
    const y = .06 + i / 15 * .74, length = roll(.4, .82) * (1 - y * .45), shift = roll(-.1, .1) * (1 - length);
    dashes.push({ x: shift - length / 2, y, dx: 1, dy: 0, length, w: roll(.022, .05), peak: .5, tone: roll(-.2, .6), weight: (1 - y * .6) * roll(.6, .95) });
  }
  return strokes(dashes, (x, y) => (1 - Math.hypot(x / .4, (y - .05) / .36)) * .8);
}

function whisker(variant: number): (x: number, y: number) => Texel {
  const roll = dice(variant * 53 + 5);
  const lines: Stroke[] = [];
  for (let i = 0; i < 4; i++) {
    const angle = (i - 1.5) * .13 + roll(-.03, .03);
    lines.push({ x: 0, y: .03, dx: Math.sin(angle), dy: Math.cos(angle), length: roll(.6, .92), w: roll(.012, .034), peak: .3, tone: 0, weight: roll(.6, .95) });
  }
  return strokes(lines, () => 0);
}

let baked: Uint8Array | null = null;

/** Bake every cell once; the player's and the rival's effects upload the same pixels. */
function bake(): Uint8Array {
  const { columns, rows, cell } = SMOKE_ATLAS;
  const width = columns * cell;
  const data = new Uint8Array(width * rows * cell * 4);
  const cells: ((x: number, y: number) => Texel)[] = [];
  const paint = { ball, puff, fan, column, mist, whisker };
  for (const kind of Object.keys(SMOKE_VARIANTS) as (keyof typeof SMOKE_VARIANTS)[]) {
    SMOKE_VARIANTS[kind].forEach((slot, index) => { cells[slot] = paint[kind](index); });
  }
  cells.forEach((texel, slot) => {
    const x0 = slot % columns * cell, y0 = Math.floor(slot / columns) * cell;
    for (let row = 0; row < cell; row++) for (let col = 0; col < cell; col++) {
      const n = ((y0 + row) * width + x0 + col) * 4;
      const values = texel((col + .5) / cell, (row + .5) / cell);
      for (let channel = 0; channel < 4; channel++) data[n + channel] = Math.round(255 * clamp(values[channel]));
    }
  });
  return data;
}

export function createSmokeAtlas(): THREE.DataTexture {
  baked ??= bake();
  const texture = new THREE.DataTexture(baked, SMOKE_ATLAS.columns * SMOKE_ATLAS.cell, SMOKE_ATLAS.rows * SMOKE_ATLAS.cell, THREE.RGBAFormat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
