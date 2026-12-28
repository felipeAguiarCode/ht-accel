import { content } from './content/catalog';
import { CARS, type CarConfig } from './game';

/**
 * Headlights per car (R253): where each car's front lamps sit on its own model, so the glow, the beam and the
 * light on the road start at the lamp and not at one spot shared by every car (which floated in front of some
 * noses and sank into others).
 *
 * Measured on each model in the space the renderer puts it in (`normalizeModel`: the model faces +Z with its
 * left at +X, scaled to `car.length`, centred in x and z, wheels on y = 0): [x, y, z] of the left lamp's centre in
 * metres. The right lamp mirrors it (−x). z is on the lens, found by casting a ray back from in front of the car.
 *
 * On models with raised pods the headlight begins at the exposed lens. Models with closed lids use the
 * fixed lights in the nose or bumper.
 */

export type LampPoint = readonly [x: number, y: number, z: number];

const MODEL_HEADLAMPS: Record<string, LampPoint> = {
  'ford-gt': [0.66, 0.65, 1.94],
  'subaru-impreza-gdb': [0.69, 0.71, 1.98],
  'nissan-silvia-s15': [0.50, 0.49, 1.89],
  'honda-s2000': [0.61, 0.59, 1.76],
  'honda-integra-sj': [0.61, 0.65, 1.96],
  'toyota-trueno-zenki': [0.514, 0.701, 2.005],
  'chrysler-saratoga': [0.79, 0.69, 2.58],
  'dodge-viper-gts': [0.68, 0.55, 1.88],
  'mitsubishi-lancer-evo-vii': [0.66, 0.68, 1.905],
  'mazda-rx7-veilside': [0.62, 0.49, 1.93],
  'fiat-uno': [0.53, 0.62, 1.71],
  'volkswagen-fusca': [0.54, 0.70, 1.79],
  'pagani-zonda': [0.75, 0.49, 1.78],
  'toyota-86-gt': [0.65, 0.57, 1.76],
  'toyota-2000gt': [0.483, 0.761, 1.792],
  'toyota-celica-supra': [0.543, 0.796, 2.117],
  'toyota-mr2': [0.521, 0.620, 1.818],
  'toyota-chaser': [0.64, 0.66, 2.14],
  'toyota-mark-ii': [0.64, 0.69, 2.19],
  'toyota-soarer': [0.68, 0.61, 2.21],
  'nissan-skyline-r33': [0.516, 0.642, 2.037],
  'honda-civic-ek9': [0.57, 0.61, 1.90],
  'honda-nsx-na2': [0.614, 0.602, 1.919],
  'ferrari-250gto': [0.71, 0.60, 1.92],
  'ferrari-enzo': [0.74, 0.62, 1.66],
  'ferrari-laferrari': [0.747, 0.574, 1.820],
  'ferrari-f50': [0.64, 0.54, 1.99],
  'mclaren-artura': [0.75, 0.62, 1.97],
  'mclaren-gt': [0.73, 0.6, 2.09],
  'bmw-m2': [0.7, 0.73, 2.03],
  'bmw-m4': [0.7, 0.74, 2.12],
  'bmw-m5': [0.73, 0.78, 2.19],
  'bmw-m3-e46': [0.64, 0.58, 1.98],
  'mitsubishi-lancer-evo-ix': [0.65, 0.68, 1.932],
  'dodge-challenger-rt': [0.72, 0.60, 2.30],
  'pagani-zonda-revolucion': [0.61, 0.66, 1.94],
  'koenigsegg-agera-rs': [0.73, 0.57, 1.79],
  'honda-s800': [.59, .63, 1.54],
  'nissan-240sx': [0.521, 0.694, 2.058],
  'nissan-350z': [.56, .631, 1.852],
  'nissan-370z': [.63, .64, 1.73],
  'mitsubishi-lancer-evo-x': [.686, .60, 1.88],
  'bmw-m3-e92': [.62, .54, 1.96],
  'mercedes-sls-amg': [.75, .645, 1.95],
  'dodge-viper-acr': [.68, .55, 1.88],
  'ruf-ctr': [.615, .675, 1.86],
  'ruf-btr': [.645, .64, 1.91],
  'ruf-scr': [.645, .64, 1.91],
  f40: [0.674, 0.597, 1.749],
  'ferrari-testarossa': [0.531, 0.641, 2.039],
  'ferrari-512tr': [0.550, 0.715, 2.048],
  'ferrari-288gto': [0.578, 0.621, 1.897],
  'ferrari-dino': [0.655, 0.55, 1.535],
  'ferrari-dino-gts': [0.655, 0.55, 1.535],
  'ferrari-166mm': [0.525, 0.55, 1.74],
  '458': [0.69, 0.615, 1.938],
  'ferrari-f430': [0.686, 0.63, 1.836],
  'ferrari-488': [0.7, 0.62, 1.937],
  'ferrari-812': [0.72, 0.65, 2.005],
  'ferrari-sf90': [0.76, 0.585, 1.86],
  'ferrari-12cilindri': [0.78, 0.575, 1.986],
  'ferrari-roma': [0.76, 0.6, 1.969],
  aventador: [0.66, 0.53, 2.011],
  'lamborghini-countach': [0.621, 0.577, 1.836],
  'lamborghini-countach-qv': [0.659, 0.591, 1.701],
  'lamborghini-diablo': [0.641, 0.543, 1.965],
  'lamborghini-huracan': [0.62, 0.565, 1.856],
  'lamborghini-revuelto': [0.72, 0.55, 1.949],
  'lamborghini-temerario': [0.62, 0.595, 1.991],
  'mclaren-f1lm': [0.62, 0.565, 1.664],
  'mclaren-570s': [0.72, 0.6, 1.832],
  'mclaren-elva': [0.72, 0.625, 1.767],
  'toyota-ae86': [0.497, 0.627, 1.970],
  'toyota-supra': [0.53, 0.615, 2.076],
  'mazda-rx7-fc': [0.553, 0.674, 1.979],
  'mazda-rx7-fd': [0.610, 0.680, 1.873],
  'mazda-rx7-street': [0.622, 0.661, 1.886],
  'mazda-mx5-na': [0.506, 0.710, 1.744],
  'nissan-fairlady-240z': [0.655, 0.54, 1.642],
  'nissan-skyline-r32': [0.53, 0.612, 2.103],
  'nissan-skyline-r34': [0.55, 0.645, 2.103],
  'nissan-silvia-s13': [0.47, 0.57, 2.105],
  'nissan-silvia-s14': [0.55, 0.6, 2.071],
  'nissan-180sx': [0.496, 0.637, 2.077],
  'nissan-sileighty': [0.48, 0.58, 2.126],
  'nissan-300zx': [0.49, 0.59, 1.856],
  'honda-nsx': [0.611, 0.599, 1.907],
  'porsche-911': [0.58, 0.685, 1.862],
  'porsche-930': [0.615, 0.675, 1.82],
  'police-fairheaven': [0.62, 0.73, 2.404],
  'police-negotiator': [0.54, 0.685, 2.323],
  'police-phoenix': [0.68, 0.62, 2.36],
  'police-crownvic': [0.64, 0.65, 2.332],
  'police-thunderbolt': [0.53, 0.68, 2.361],
  'police-urban10': [0.56, 0.905, 2.16],
  'police-saba': [0.67, 0.72, 1.801],
};

export const CAR_HEADLAMPS: Readonly<Record<string, LampPoint>> = {
  ...MODEL_HEADLAMPS,
};

/** A car without a measured lamp (a future car): a typical spot, a little behind the nose. */
export function headLamp(carId: string, length: number): LampPoint {
  return content.cars[carId]?.front ?? CAR_HEADLAMPS[carId] ?? CAR_HEADLAMPS[content.cars[carId]?.base] ?? [0.6, 0.62, length / 2 - 0.2];
}

/** Rear lens centres (metres), horizontal glow width and optional single/paired exhaust outlets. */
type RearLayout = readonly [x: number, y: number, width: number, exhaust?: readonly number[], exhaustHeight?: number, exhaustZ?: number | readonly number[], outletHeights?: readonly number[]];
const REAR_LAYOUTS: Readonly<Record<string, RearLayout>> = {
  'subaru-impreza-gdb': [0.68, 0.89, 0.26, [0.54], 0.33],
  'nissan-silvia-s15': [0.50, 0.64, 0.34, [-0.075, 0.075], 0.19],
  'honda-s2000': [0.63, 0.75, 0.22, [-0.46, 0.46], 0.28],
  'honda-integra-sj': [0.63, 0.85, 0.29, [-0.48], 0.26],
  'toyota-trueno-zenki': [0.61, 0.65, 0.16, [-0.54], 0.22],
  'chrysler-saratoga': [0.86, 0.85, 0.23, [-0.69], 0.24],
  'dodge-viper-gts': [0.65, 0.63, 0.36, [-0.08, 0.08], 0.34],
  'mitsubishi-lancer-evo-vii': [0.68, 0.79, 0.30, [-0.54], 0.35, -2.18],
  'mazda-rx7-veilside': [0.64, 0.70, 0.22, [-0.60], 0.29],
  'fiat-uno': [0.6, 0.68, 0.22, [-0.47], 0.24],
  'volkswagen-fusca': [0.565, 0.64, 0.15, [-0.238, 0.238], 0.326, -1.67],
  'pagani-zonda': [0.64, 0.56, 0.17, [-0.066, 0.066, -0.066, 0.066], 0.63, -2.14, [0.57, 0.57, 0.69, 0.69]],
  'toyota-86-gt': [0.67, 0.82, 0.23, [-0.6, 0.6], 0.28],
  'ford-gt': [0.605, 0.72, 0.21, [-0.14, 0.14], 0.48],
  'toyota-2000gt': [0.53, 0.60, 0.16, [-0.072, 0.072], 0.30],
  'toyota-celica-supra': [0.60, 0.73, 0.29, [0.46], 0.30],
  'toyota-mr2': [0.63, 0.68, 0.25, [-0.47, 0.47], 0.32],
  'toyota-chaser': [0.55, 0.8, 0.28, [-0.6], 0.28],
  'toyota-mark-ii': [0.55, 0.83, 0.28, [-0.57], 0.26],
  'toyota-soarer': [0.56, 0.71, 0.25, [-0.56, 0.56], 0.28],
  'nissan-skyline-r33': [0.61, 0.86, 0.24, [-0.404, 0.404], 0.333, -2.292],
  'honda-civic-ek9': [0.69, 0.72, 0.22, [-0.40], 0.26],
  'honda-nsx-na2': [0.58, 0.76, 0.35, [-0.54, 0.54], 0.30],
  'ferrari-250gto': [0.6, 0.61, 0.21, [-0.66, -0.55, 0.55, 0.66], 0.30],
  'ferrari-enzo': [0.83, 0.81, 0.23, [-0.78, -0.66, 0.66, 0.78], 0.39],
  'ferrari-laferrari': [0.756, 0.714, 0.155, [-0.754, -0.645, 0.638, 0.746], 0.329, [-2.204, -2.227, -2.227, -2.204]],
  'ferrari-f50': [0.7, 0.68, 0.23, [-0.73, 0.73], 0.29],
  'mclaren-artura': [0.73, 0.8, 0.22, [-0.24, 0.24], 0.75],
  'mclaren-gt': [0.68, 0.8, 0.24, [-0.56, 0.56], 0.4],
  'bmw-m2': [0.61, 0.89, 0.3, [-0.55, -0.44, 0.44, 0.55], 0.30],
  'bmw-m4': [0.66, 0.87, 0.31, [-0.54, -0.43, 0.43, 0.54], 0.32],
  'bmw-m5': [0.63, 0.86, 0.33, [-0.70, -0.59, 0.59, 0.70], 0.33],
  'bmw-m3-e46': [0.63, 0.77, 0.28],
  'mitsubishi-lancer-evo-ix': [0.67, 0.77, 0.30, [-0.53], 0.35, -2.14],
  'dodge-challenger-rt': [0.51, 0.72, 0.55],
  'pagani-zonda-revolucion': [0.74, 0.66, 0.18, [-0.053, 0.053, -0.053, 0.053], 0.55, -2.20, [0.49, 0.49, 0.61, 0.61]],
  'koenigsegg-agera-rs': [0.66, 0.73, 0.31, [0], 0.22, -1.97],
  'honda-s800': [.47, .58, .15, [-.37, .37], .30, -1.62],
  'nissan-240sx': [.66, .75, .31, [.53], .31, -2.12],
  'nissan-350z': [.57, .745, .22, [-.58, .58], .25],
  'nissan-370z': [.61, .73, .23, [-.52, .52], .28],
  'mitsubishi-lancer-evo-x': [.54, .835, .22],
  'bmw-m3-e92': [.65, .70, .29, [-.58, -.48, .48, .58], .24],
  'mercedes-sls-amg': [.70, .72, .28, [-.55, .55], .33, -2.13],
  'dodge-viper-acr': [.65, .63, .36, [-.08, .08], .34],
  'ruf-ctr': [.44, .56, .28, [-.52], .24],
  'ruf-btr': [.51, .53, .27, [.58], .27, -1.963],
  'ruf-scr': [.51, .53, .27, [.58], .27, -1.963],
  f40: [0.54, 0.65, 0.25, [-0.13, 0, 0.13], 0.36],
  'ferrari-testarossa': [0.66, 0.65, 0.38, [-0.48, -0.40, 0.40, 0.48], 0.28],
  'ferrari-512tr': [0.68, 0.58, 0.37, [-0.64, -0.54, 0.54, 0.64], 0.26],
  'ferrari-288gto': [0.54, 0.69, 0.23, [-0.41, -0.32, 0.32, 0.41], 0.31],
  'ferrari-dino': [0.42, 0.54, 0.18, [-0.389, -0.332, 0.332, 0.389], 0.222, [-2.049, -2.069, -2.069, -2.049]],
  'ferrari-dino-gts': [0.42, 0.54, 0.18, [-0.389, -0.332, 0.332, 0.389], 0.222, [-2.037, -2.066, -2.066, -2.037]],
  'ferrari-166mm': [0.48, 0.55, 0.13, [-0.42, 0.42], 0.22, -1.68],
  '458': [0.737, 0.84, 0.22, [-0.14, 0, 0.14], 0.43],
  'ferrari-f430': [0.59, 0.87, 0.23, [-0.77, -0.65, 0.65, 0.77], 0.37],
  'ferrari-488': [0.75, 0.82, 0.24, [-0.35, 0.35], 0.38],
  'ferrari-812': [0.7, 0.83, 0.23, [-0.73, -0.60, 0.60, 0.73], 0.34],
  'ferrari-sf90': [0.72, 0.82, 0.24, [-0.24, 0.24], 0.61],
  'ferrari-12cilindri': [0.69, 0.85, 0.22, [-0.73, -0.59, 0.59, 0.73], 0.39],
  'ferrari-roma': [0.73, 0.80, 0.2, [-0.68, -0.55, 0.55, 0.68], 0.38],
  aventador: [0.64, 0.77, 0.34, [-0.29, 0.287], 0.612, -2.344],
  'lamborghini-countach': [0.71, 0.7, 0.18, [-0.40, -0.30, 0.30, 0.40], 0.40],
  'lamborghini-countach-qv': [0.56, 0.72, 0.31, [-0.45, -0.35, 0.35, 0.45], 0.38],
  'lamborghini-diablo': [0.65, 0.76, 0.23, [-0.42, -0.31, 0.31, 0.42], 0.28],
  'lamborghini-huracan': [0.66, 0.74, 0.29, [-0.32, 0.32], 0.54],
  'lamborghini-revuelto': [0.68, 0.83, 0.25, [-0.18, 0.18], 0.77],
  'lamborghini-temerario': [0.66, 0.85, 0.29, [-0.003], 0.842, -2.306],
  'mclaren-f1lm': [0.51, 0.73, 0.22, [-0.16, -0.055, 0.055, 0.16], 0.38],
  'mclaren-570s': [0.66, 0.8, 0.22, [-0.48, 0.48], 0.51],
  'mclaren-elva': [0.68, 0.75, 0.22, [-0.52, 0.52], 0.48],
  'toyota-ae86': [0.5, 0.74, 0.29, [-0.49]],
  'toyota-supra': [0.46, 0.82, 0.21, [0.52], 0.26],
  'mazda-rx7-fc': [0.58, 0.75, 0.32, [-0.52, 0.52]],
  'mazda-rx7-fd': [0.66, 0.79, 0.27, [-0.53]],
  'mazda-rx7-street': [0.66, 0.77, 0.27, [-0.52], 0.27],
  'mazda-mx5-na': [0.46, 0.68, 0.22, [-0.50]],
  'nissan-fairlady-240z': [0.52, 0.65, 0.34, [0.50], 0.24],
  'nissan-skyline-r32': [0.64, 0.73, 0.24, [0.54], 0.29],
  'nissan-skyline-r34': [0.63, 0.84, 0.26, [0.54], 0.26],
  'nissan-silvia-s13': [0.52, 0.69, 0.32, [0.51], 0.27],
  'nissan-silvia-s14': [0.52, 0.78, 0.27, [-0.54]],
  'nissan-180sx': [0.53, 0.77, 0.33, [0.50], 0.24],
  'nissan-sileighty': [0.53, 0.77, 0.33, [0.50], 0.24],
  'nissan-300zx': [0.56, 0.81, 0.33, [-0.58, -0.46, 0.46, 0.58], 0.27],
  'honda-nsx': [0.58, 0.76, 0.35, [-0.54, 0.54], 0.30],
  'porsche-911': [0.52, 0.54, 0.22, [-0.52, 0.52]],
  'porsche-930': [0.44, 0.56, 0.28, [-0.52]],
  'police-fairheaven': [0.68, 0.76, 0.31, [-0.60, 0.60], 0.29],
  'police-negotiator': [0.6, 0.64, 0.31, [-0.56], 0.29],
  'police-phoenix': [0.56, 0.73, 0.23, [-0.51, 0.51], 0.41],
  'police-crownvic': [0.73, 0.79, 0.29, [-0.63, 0.63], 0.31],
  'police-thunderbolt': [0.68, 0.87, 0.32, [-0.48, 0.48], 0.36],
  'police-urban10': [0.69, 1.08, 0.21, [-0.39, 0.39], 0.40],
  'police-saba': [0.64, 1.02, 0.18, [-0.32, -0.23, 0.23, 0.32], 0.42],
};

export function rearLayout(car: CarConfig): RearLayout {
  return REAR_LAYOUTS[car.id] ?? REAR_LAYOUTS[content.cars[car.id]?.base] ?? [0.65, 0.65, 0.46];
}

type RearLens = readonly [x: number, y: number, width: number];

/** Separate red lenses within a cluster, mirrored on the other side. */
const REAR_CLUSTERS: Readonly<Record<string, readonly RearLens[] | undefined>> = {
  'nissan-skyline-r32': [[.665, .72, .14], [.425, .72, .14]],
  'nissan-skyline-r33': [[.68, .81, .14], [.48, .84, .14]],
  'nissan-skyline-r34': [[.73, .84, .15], [.50, .84, .13]],
  'toyota-supra': [[.54, .82, .13], [.39, .82, .13]],
  f40: [[.69, .65, .14], [.48, .65, .14]],
  'ferrari-288gto': [[.61, .65, .14], [.47, .66, .14]],
  'ferrari-f50': [[.77, .68, .14], [.59, .65, .14]],
  'ferrari-f430': [[.69, .87, .14], [.48, .87, .13]],
  'ferrari-812': [[.80, .83, .13], [.60, .83, .13]],
  'ferrari-sf90': [[.82, .80, .13], [.60, .80, .13]],
  'pagani-zonda': [[.71, .54, .09], [.615, .54, .09]],
  'pagani-zonda-revolucion': [[.79, .66, .10], [.68, .66, .10]],
};

export function rearLensLayout(car: CarConfig): readonly RearLens[] {
  const [x, y, width] = rearLayout(car);
  return REAR_CLUSTERS[content.cars[car.id]?.base ?? car.id] ?? [[x, y, width]];
}

const COOL_HEADLAMPS = new Set([
  'anthracite', 'bassline', 'deora-ii', 'rd-02',
  'celero-gt', 'chicane', 'hollowback', 'porsche-917-rsai', 'power-rage',
  'bmw-m3-gtr-e46', 'alpine-vision-gt', 'mercedes-amg-vision-gt', 'jaguar-vision-gt-coupe',
  'lambo-v12-vision-gt', 'mazda-lm55-vision-gt', 'mclaren-ultimate-vision-gt', 'peugeot-l750r-vision-gt',
  'bmw-m2', 'bmw-m4', 'bmw-m5', 'bmw-m3-e46', 'bmw-m3-e92', 'mercedes-sls-amg', 'nissan-370z',
  'mclaren-artura', 'mclaren-gt', 'koenigsegg-agera-rs', 'pagani-zonda-revolucion',
  '458', 'ferrari-488', 'ferrari-812', 'ferrari-sf90', 'ferrari-roma', 'ferrari-12cilindri', 'ferrari-laferrari',
  'aventador', 'lamborghini-huracan', 'lamborghini-revuelto', 'lamborghini-temerario',
  'mclaren-570s', 'mclaren-elva', 'police-thunderbolt', 'police-urban10', 'police-saba',
]);

export function hasCoolHeadlamps(car: Pick<CarConfig, 'id'>): boolean {
  return COOL_HEADLAMPS.has(content.cars[car.id]?.base ?? car.id);
}

const FLAME_HUES = [0.015, 0.57, 0.36, 0.755];
const CUSTOM_FLAMES: Readonly<Record<string, readonly [number, number, number]>> = {
  anthracite: [.76, .88, .58],
  'rd-02': [.22, .96, .55],
  'celero-gt': [.965, .92, .58],
  chicane: [.565, .95, .57],
  hollowback: [.03, .97, .56],
  'porsche-917-rsai': [.25, .92, .55],
  'power-rage': [.085, .97, .56],
  'ferrari-laferrari': [.036, .96, .57],
  'ferrari-f50': [.046, .98, .57],
  'mclaren-artura': [.488, .94, .56],
  'mclaren-gt': [.672, .91, .58],
  'bmw-m2': [.323, .90, .55],
  'bmw-m4': [.855, .90, .58],
  'bmw-m5': [.592, .97, .59],
};
const FLAME_COLOR_BY_CAR = new Map(CARS.filter(car => !CUSTOM_FLAMES[car.id]).map((car, index) => {
  const family = index % FLAME_HUES.length;
  const variant = Math.floor(index / FLAME_HUES.length);
  return [car.id, [FLAME_HUES[family] + variant * 0.005, 0.80 + variant * 0.01, 0.57] as const];
}));
export function flameHsl(carId: string): readonly [number, number, number] {
  return CUSTOM_FLAMES[carId] ?? FLAME_COLOR_BY_CAR.get(carId) ?? [0.015, 0.8, 0.57];
}

/**
 * Police lights per car (R258): the lamps of each patrol car's own light bar, measured on its model in the same
 * space as the headlamps (roof views, 10 cm grid). Red on the car's left (+x), blue on its right, as the bars are
 * painted; the late bars' two inner domes are the white strobes.
 *
 * - The 80s bars (Fairheaven, Negotiator, Crown Victoria) have rotating beacons in each half: `rotor`.
 * - The 90s and later bars (Thunderbolt, Urban '10, Saba) have seven domes set in a shallow V (the centre one
 *   furthest forward), flashed in a pattern: `strobe`.
 * - The Phoenix has no bar: its two round lamps on the windscreen pillars flash instead.
 */
export type SirenTone = 'red' | 'blue' | 'white';
export interface SirenLamp {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly tone: SirenTone;
  /** Where in the beacon's turn this lamp starts (share of a turn), so the beacons of a bar sweep one after another. */
  readonly phase: number;
}
export interface SirenBar {
  readonly style: 'rotor' | 'strobe';
  readonly lamps: readonly SirenLamp[];
}

/** Rotating beacons at ±x along one bar: red on the left half, blue on the right, each a quarter turn apart. */
function rotorBar(y: number, z: number, xs: readonly number[]): SirenBar {
  return {
    style: 'rotor',
    lamps: xs.flatMap((x, index) => [
      { x, y, z, tone: 'red' as const, phase: index * 0.25 },
      { x: -x, y, z, tone: 'blue' as const, phase: 0.5 + index * 0.25 },
    ]),
  };
}
/** Seven domes in a V: the centre one, then pairs outward [x, z]; the first pair is the white strobes. */
function domeBar(y: number, centre: number, pairs: readonly (readonly [number, number])[]): SirenBar {
  return {
    style: 'strobe',
    lamps: [
      { x: 0, y, z: centre, tone: 'red', phase: 0 },
      ...pairs.flatMap(([x, z], index) => [
        { x, y, z, tone: index ? 'red' as const : 'white' as const, phase: index },
        { x: -x, y, z, tone: index ? 'blue' as const : 'white' as const, phase: index },
      ]),
    ],
  };
}

export const CAR_SIRENS: Readonly<Record<string, SirenBar>> = {
  'police-fairheaven': rotorBar(1.515, -0.26, [0.25, 0.45]),
  'police-negotiator': rotorBar(1.53, -0.26, [0.25, 0.45]),
  'police-crownvic': rotorBar(1.515, -0.17, [0.22, 0.43]),
  'police-phoenix': rotorBar(1.1, 0.31, [0.86]),
  'police-thunderbolt': domeBar(1.73, -0.267, [[0.135, -0.33], [0.27, -0.402], [0.405, -0.476]]),
  'police-urban10': domeBar(1.82, -0.292, [[0.135, -0.351], [0.27, -0.419], [0.405, -0.499]]),
  'police-saba': domeBar(1.465, -0.195, [[0.122, -0.245], [0.245, -0.309], [0.363, -0.372]]),
};
