import type { CircuitId } from '../circuits';

type Rgb = readonly [number, number, number];

/** How a scene is developed: the colour correction of a place and its hour (R408), then the grade of the film (R406). */
export interface Look {
  /** Correction, on the light: exposure and white balance. */
  exposure: number;
  balance: Rgb;
  /** Weight of the S curve, and the level it turns around (square root of the light). */
  contrast: number;
  pivot: number;
  /** Extra saturation of the dull colours; those already vivid take almost none. */
  vibrance: number;
  /** Colour of the shadows and of the lights, multiplied in by brightness. */
  shadows: Rgb;
  lights: Rgb;
  /** Darkest level left in the blacks. */
  lift: Rgb;
}

/** Garage, menus and portraits: the paint is seen as it is. */
export const STUDIO_LOOK: Look = {
  exposure: 1, balance: [1, 1, 1], contrast: .12, pivot: .46, vibrance: .16,
  shadows: [.98, 1, 1.03], lights: [1.01, 1, .99], lift: [.004, .005, .008],
};

/** Open sea at midday: clean whites, blue in the shadows, a little gold in the lights. */
const SEA: Look = {
  exposure: 1.02, balance: [1.01, 1.0, 1.015], contrast: .36, pivot: .47, vibrance: .44,
  shadows: [.88, .97, 1.15], lights: [1.045, 1, .955], lift: [.008, .012, .026],
};
const AMBER: Look = { ...SEA, exposure: 1, balance: [1.05, .985, .93], shadows: [.90, .93, 1.14], lights: [1.075, 1, .90], lift: [.014, .010, .024] };
const ASH: Look = {
  exposure: .98, balance: [1.045, .97, .96], contrast: .44, pivot: .47, vibrance: .40,
  shadows: [.95, .92, 1.12], lights: [1.075, .995, .90], lift: [.016, .008, .018],
};
const COBALT: Look = { ...SEA, balance: [.985, .99, 1.055], contrast: .38, shadows: [.82, .95, 1.20], lights: [1.03, 1.005, .975], lift: [.006, .012, .034] };
const CANOPY: Look = {
  exposure: 1.03, balance: [1.015, 1, .985], contrast: .40, pivot: .46, vibrance: .36,
  shadows: [.86, .99, 1.10], lights: [1.06, 1.005, .92], lift: [.006, .014, .018],
};
const LAGOON: Look = { ...CANOPY, balance: [1.05, .99, .91], shadows: [.86, .97, 1.10], lights: [1.085, 1.005, .87] };
const ZENITH: Look = {
  exposure: .97, balance: [1.005, .99, 1.02], contrast: .34, pivot: .52, vibrance: .42,
  shadows: [.86, .96, 1.16], lights: [1.03, 1, .97], lift: [.008, .014, .030],
};
const SUNWAY: Look = { ...ZENITH, balance: [1.04, .975, .97], shadows: [.90, .91, 1.18], lights: [1.075, .99, .91], lift: [.014, .010, .030] };
const GLACIER: Look = {
  exposure: 1.10, balance: [.96, 1, 1.05], contrast: .30, pivot: .36, vibrance: .36,
  shadows: [.84, .96, 1.20], lights: [1.05, 1, .95], lift: [.006, .012, .032],
};
const EMBERS: Look = { ...GLACIER, exposure: 1.06, balance: [1.03, .985, .99], contrast: .36, shadows: [.86, .92, 1.24], lights: [1.10, 1, .86], lift: [.012, .008, .032] };

/** The look at shares of the course. */
const LOOKS: Partial<Record<CircuitId, readonly (readonly [share: number, look: Look])[]>> = {
  'forja-solar': [[0, SEA], [.55, SEA], [.95, AMBER]],
  'reino-vulcao': [[0, ASH]],
  'anel-ambar': [[0, SEA], [.35, AMBER]],
  'pico-cobalto': [[0, COBALT], [.6, COBALT], [1, SEA]],
  'volta-da-caldera': [[0, ASH], [.7, AMBER]],
  'reino-selva': [[0, CANOPY], [.62, CANOPY], [.86, LAGOON]],
  'reino-nuvens': [[0, ZENITH], [.58, ZENITH], [.90, SUNWAY]],
  'reino-gelo': [[0, GLACIER], [.26, GLACIER], [.46, EMBERS]],
};

const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mixed(a[0], b[0], t), mixed(a[1], b[1], t), mixed(a[2], b[2], t)];

export function lookAt(circuit: CircuitId, share: number): Look {
  const keys = LOOKS[circuit] ?? [[0, SEA]];
  const next = keys.findIndex(([at]) => at > share);
  if (next <= 0) return keys[next < 0 ? keys.length - 1 : 0][1];
  const [from, a] = keys[next - 1], [to, b] = keys[next];
  const x = (share - from) / (to - from), t = x * x * (3 - 2 * x);
  if (a === b || t === 0) return a;
  return {
    exposure: mixed(a.exposure, b.exposure, t), balance: blend(a.balance, b.balance, t), contrast: mixed(a.contrast, b.contrast, t),
    pivot: mixed(a.pivot, b.pivot, t), vibrance: mixed(a.vibrance, b.vibrance, t),
    shadows: blend(a.shadows, b.shadows, t), lights: blend(a.lights, b.lights, t), lift: blend(a.lift, b.lift, t),
  };
}
export const GRADED_CIRCUITS = Object.keys(LOOKS) as CircuitId[];
