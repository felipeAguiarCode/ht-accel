import * as THREE from 'three';
import { hash } from '../../world/common';

/** Length of one moulded piece of track (m). A lap is divided into whole pieces close to it. */
const PIECE = 76;
/** The deck of a point-to-point course is drawn from the run-up before the start to past the goal. */
const RUN_UP = -380, RUN_OFF = 760;

/** One finish of the plastic: the deck, an optional stripe down the middle, the side walls and lights in the floor. */
export interface TrackFinish {
  deck: string;
  wall: string;
  stripe?: string;
  /** Half width of the stripe, as a share of the half width of the deck. */
  band?: number;
  /** Hexagons lit from inside, moulded in the deck (R403). */
  hex?: boolean;
  /** Lit dashes along the foot of both walls. */
  floorLights?: boolean;
}

const FINISHES = {
  orange: { deck: '#ff6a1c', wall: '#fb5f14' },
  cobalt: { deck: '#1d58d8', wall: '#1748bd' },
  lemon: { deck: '#e6e630', wall: '#d9d822', stripe: '#ff6a1c' },
  crimson: { deck: '#dc2230', wall: '#c61726' },
  graphite: { deck: '#767d88', wall: '#272c36', floorLights: true },
  racer: { deck: '#7f8792', wall: '#39404c', stripe: '#ff6a1c' },
  // The kingdoms (R403): clear blue with hexagons, two tones of ember, and ice.
  aqua: { deck: '#1b9fe0', wall: '#1173c9', hex: true },
  ember: { deck: '#d8481a', wall: '#ab2f10', stripe: '#ff9a4d', band: .56 },
  glacier: { deck: '#6fb9e2', wall: '#2f7fc0', stripe: '#c9ecfb', band: .5 },
} satisfies Record<string, TrackFinish>;
/** Half width of a stripe that does not give its own. */
const STRIPE = .235;
export type FinishId = keyof typeof FINISHES;

/** The first colour is the one of the circuit: it opens and closes the course and comes back between the others. */
const PALETTES: Record<string, readonly FinishId[]> = {
  'forja-solar': ['orange', 'cobalt', 'racer', 'lemon', 'graphite', 'crimson'],
  'reino-vulcao': ['orange', 'graphite', 'crimson', 'racer'],
  'anel-ambar': ['orange', 'lemon', 'graphite', 'cobalt'],
  'pico-cobalto': ['cobalt', 'graphite', 'orange', 'lemon'],
  'volta-da-caldera': ['crimson', 'graphite', 'orange', 'racer'],
  'reino-selva': ['orange', 'aqua', 'cobalt', 'racer'],
  'reino-nuvens': ['orange', 'cobalt', 'lemon', 'aqua'],
  'reino-gelo': ['ember', 'glacier', 'cobalt', 'graphite'],
};

export interface TrackLivery {
  /** Length of a piece (m), the index of the first one and the finish of each. */
  piece: number;
  first: number;
  finishes: FinishId[];
  /** Pieces in a tight bend: yellow and black warning stripes along the top of the walls. */
  warning: boolean[];
}

/** Lays the coloured pieces of a course: runs of two to four pieces, the same every time for the same circuit. */
export function trackLivery(circuit: string, course: { length: number; lapLength?: number }, curvature: (distance: number) => number): TrackLivery {
  const { lapLength } = course;
  const piece = lapLength ? lapLength / Math.round(lapLength / PIECE) : PIECE;
  const first = lapLength ? 0 : Math.floor(RUN_UP / PIECE);
  const count = lapLength ? Math.round(lapLength / piece) : Math.ceil((course.length + RUN_OFF) / PIECE) - first;
  const [home, ...others] = PALETTES[circuit] ?? PALETTES['forja-solar'];
  const seed = [...circuit].reduce((sum, letter) => sum * 31 % 9973 + letter.charCodeAt(0), 7);
  const opening = 3 - first, closing = lapLength ? count - 2 : Math.floor(course.length / PIECE) - first - 2;
  const finishes: FinishId[] = Array(count).fill(home);
  let turn = Math.floor(hash(seed) * others.length);
  for (let at = opening, run = 0; at < closing; run++) {
    const size = 2 + Math.floor(hash(seed + run * 17) * 3);
    // Every other run is another colour; now and then two of them meet without the home colour in between.
    if (run % 2 === 0 || hash(seed + run * 29) < .3) {
      finishes.fill(others[turn % others.length], at, Math.min(closing, at + size));
      turn++;
    }
    at += size;
  }
  const bend = finishes.map((_, index) => Math.max(...Array.from({ length: 8 }, (_, part) =>
    Math.abs(curvature((first + index + (part + .5) / 8) * piece)))));
  // The long spirals of the cloud kingdom are steady: its warnings are for the bends that close more than they do.
  const tight = Math.max(.0044, (circuit === 'reino-nuvens' ? .94 : .62) * Math.max(...bend));
  const warning = bend.map(value => value > tight);
  return { piece, first, finishes, warning };
}

export const finishOf = (id: FinishId): TrackFinish => FINISHES[id];

/** The livery as a texture: one column per piece; rows: deck (alpha: 1 floor lights, 2 hexagons), stripe (alpha: its half width), wall (alpha: warning). */
export function liveryTexture({ finishes, warning }: TrackLivery): THREE.DataTexture {
  const count = finishes.length;
  const data = new Float32Array(count * 3 * 4);
  const color = new THREE.Color();
  finishes.forEach((id, index) => {
    const finish = finishOf(id);
    const put = (row: number, tone: string, alpha: number) => { color.set(tone); data.set([color.r, color.g, color.b, alpha], (row * count + index) * 4); };
    put(0, finish.deck, finish.hex ? 2 : finish.floorLights ? 1 : 0);
    put(1, finish.stripe ?? finish.deck, finish.stripe ? finish.band ?? STRIPE : 0);
    put(2, finish.wall, warning[index] ? 1 : 0);
  });
  const texture = new THREE.DataTexture(data, count, 3, THREE.RGBAFormat, THREE.FloatType);
  texture.name = 'Track pieces';
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
