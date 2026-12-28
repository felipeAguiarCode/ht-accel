/**
 * Car meters (R200), as on the Japanese highway arcade racers: every car drives with its own standard meter (the
 * Maximum Tune card setting "Normal: standard meter for the car you are using"), or the player picks the one
 * racing meter for every car. A meter is the speedometer (the big dial, ending at the car's top speed, R201) and
 * the small tachometer (the car's own scale and red zone), drawn in the style of the dashboards of that car's
 * family and era: face, numerals, needles, back light and type. All designs are original drawings, no badges.
 *
 * The speedometer reads the true speed, as in a real car: in each gear, once the tach reaches the limiter the speed
 * stops rising and its needle holds still until the shift; only at the top speed, in the last gear, does it reach
 * the far end of the dial, where it rests against the stop pin (like the JDM 180 km/h dials, "maxed").
 *
 * The needles are mechanical: each one is a damped spring (it lags, overshoots a touch and settles), the tach
 * falls on an upshift and flutters on the limiter's fuel cut, both stop on their pins, and at the start of a race
 * both sweep to full scale and back (the self-test of a real cluster).
 */
import type { CarConfig } from '../game';

export type MeterType = 'car' | 'race';
export const METER_TYPES: readonly MeterType[] = ['car', 'race'];
export const METER_TYPE_LABELS: Record<MeterType, string> = { car: 'CAR DASHBOARD', race: 'RACE GAUGES' };

/** A needle's spring: natural frequency (rad/s) and damping ratio. */
export interface Spring { omega: number; zeta: number }

export type MeterStyleId =
  | 'italia-classic' | 'italia-yellow' | 'toro-classic' | 'toro-digital' | 'mclaren-classic' | 'mclaren-modern'
  | 'jdm-90s' | 'jdm-white' | 'jdm-classic' | 'porsche-classic' | 'usa-police' | 'race';

export interface MeterStyle {
  id: MeterStyleId;
  /** Short name of the meter (the hint in the options, the docs). */
  name: string;
  /** Dial face: colour and opacity (the scene shows through a little). */
  face: string;
  faceAlpha: number;
  /** The tachometer's own face and ink when it differs (the yellow tach of the Italian V8s). */
  tachFace?: string;
  tachInk?: string;
  tachNeedle?: string;
  /** Numerals and major ticks, minor ticks. */
  ink: string;
  minor: string;
  needle: string;
  needleShape: 'blade' | 'line';
  /** Red zone, and the optional amber band before it. */
  red: string;
  warn?: string;
  /** The lit arc that follows the needle (null: none, as on the old mechanical clusters). */
  arc: string | null;
  /** Back light around the numerals at night. */
  glow: string;
  bezel: 'chrome' | 'black' | 'none';
  /** Numeral type: sporty italic, classic condensed, square digital. */
  font: 'sport' | 'classic' | 'square';
  /** Digital speed inside the dial. */
  readout: string;
  tach: Spring;
  speed: Spring;
}

const MECHANICAL = { tach: { omega: 17, zeta: 0.62 }, speed: { omega: 9, zeta: 0.86 } };
const NINETIES = { tach: { omega: 23, zeta: 0.55 }, speed: { omega: 11, zeta: 0.82 } };
const DIGITAL = { tach: { omega: 30, zeta: 0.52 }, speed: { omega: 13, zeta: 0.8 } };

export const METER_STYLES: Record<MeterStyleId, MeterStyle> = {
  // Italian V8 and V12 classics: black faces, cream numerals, orange needles in chrome rings.
  'italia-classic': {
    id: 'italia-classic', name: 'ITALIAN CLASSIC', face: '#0b0b0c', faceAlpha: 0.78, ink: '#f3ead2', minor: '#bfb59c',
    needle: '#ff7a1a', needleShape: 'blade', red: '#e8322a', arc: null, glow: 'rgba(255, 168, 90, .45)',
    bezel: 'chrome', font: 'classic', readout: '#ffe2b8', ...MECHANICAL,
  },
  // Modern Italian V8/V12: the yellow tachometer face, a dark speedometer, red needles.
  'italia-yellow': {
    id: 'italia-yellow', name: 'CONTA-GIROS AMARELO', face: '#101012', faceAlpha: 0.8, tachFace: '#f4c417', tachInk: '#141414', tachNeedle: '#e0141e',
    ink: '#f6f6f2', minor: '#9c9ca2', needle: '#e0141e', needleShape: 'blade', red: '#e0141e', arc: '#f4c417', glow: 'rgba(255, 216, 90, .4)',
    bezel: 'black', font: 'sport', readout: '#ffffff', ...DIGITAL,
  },
  // Wedge-era V12s: black faces, white numerals, green back light, orange needles.
  'toro-classic': {
    id: 'toro-classic', name: 'CUNHA DOS ANOS 80', face: '#070807', faceAlpha: 0.8, ink: '#f2f5ee', minor: '#9fb3a2',
    needle: '#ff5a1f', needleShape: 'line', red: '#ff3b30', arc: null, glow: 'rgba(120, 255, 160, .42)',
    bezel: 'chrome', font: 'square', readout: '#c8ffd6', ...MECHANICAL,
  },
  // Modern raging bulls: a dark TFT dial, the lit arc in the car's colour (set per car), white needle.
  'toro-digital': {
    id: 'toro-digital', name: 'PAINEL DIGITAL', face: '#05070a', faceAlpha: 0.84, ink: '#ffffff', minor: '#7d8a93',
    needle: '#ffffff', needleShape: 'line', red: '#ff3b30', warn: '#ffb020', arc: '#a3ed57', glow: 'rgba(255, 255, 255, .28)',
    bezel: 'none', font: 'square', readout: '#ffffff', ...DIGITAL,
  },
  // Nineties British supercar: silver faces, black numerals, orange needles.
  'mclaren-classic': {
    id: 'mclaren-classic', name: 'MOSTRADOR PRATA', face: '#e4e7ea', faceAlpha: 0.9, ink: '#141618', minor: '#5b6066',
    needle: '#ff7a12', needleShape: 'blade', red: '#d81e1e', arc: null, glow: 'rgba(255, 255, 255, .3)',
    bezel: 'chrome', font: 'classic', readout: '#16181a', ...NINETIES,
  },
  'mclaren-modern': {
    id: 'mclaren-modern', name: 'TFT LARANJA', face: '#0a0b0d', faceAlpha: 0.84, ink: '#f4f4f4', minor: '#80868e',
    needle: '#ff7a12', needleShape: 'line', red: '#ff3b30', warn: '#ff9a3c', arc: '#ff7a12', glow: 'rgba(255, 140, 60, .35)',
    bezel: 'none', font: 'square', readout: '#ffffff', ...DIGITAL,
  },
  // Nineties Japanese performance cars: black faces, white numerals, red-orange needles, orange back light.
  'jdm-90s': {
    id: 'jdm-90s', name: '1990S JAPANESE SPORTS', face: '#0a0a0c', faceAlpha: 0.8, ink: '#ffffff', minor: '#a0a4ab',
    needle: '#ff3b1f', needleShape: 'blade', red: '#ff2a2a', warn: '#ffae2a', arc: '#ff6a2a', glow: 'rgba(255, 110, 50, .42)',
    bezel: 'black', font: 'sport', readout: '#ffffff', ...NINETIES,
  },
  // The S-chassis tuner look: white-face gauges with blue night light.
  'jdm-white': {
    id: 'jdm-white', name: 'MOSTRADOR BRANCO', face: '#f3f4f1', faceAlpha: 0.9, ink: '#111214', minor: '#565a60',
    needle: '#e8231a', needleShape: 'blade', red: '#e8231a', warn: '#f29a12', arc: null, glow: 'rgba(150, 210, 255, .5)',
    bezel: 'black', font: 'sport', readout: '#121316', ...NINETIES,
  },
  // Seventies and eighties Japanese: black faces, thin white numerals, orange needles, chrome rings.
  'jdm-classic': {
    id: 'jdm-classic', name: 'JAPANESE CLASSIC', face: '#0c0c0d', faceAlpha: 0.8, ink: '#f4f4ef', minor: '#a9aaa6',
    needle: '#ff7a2a', needleShape: 'line', red: '#ff3a2a', arc: null, glow: 'rgba(255, 200, 140, .35)',
    bezel: 'chrome', font: 'classic', readout: '#fff1dc', ...MECHANICAL,
  },
  // Classic flat-six: black faces, green-white numerals, white needles, black rings.
  'porsche-classic': {
    id: 'porsche-classic', name: 'FIVE-DIAL CLUSTER', face: '#080908', faceAlpha: 0.82, ink: '#e4f2e2', minor: '#97a796',
    needle: '#f6f6f2', needleShape: 'line', red: '#ff4a3a', arc: null, glow: 'rgba(170, 255, 170, .35)',
    bezel: 'black', font: 'classic', readout: '#e8ffe6', ...MECHANICAL,
  },
  // American V8 sedans and patrol cars: black faces, white numerals, red needles, blue-green light.
  'usa-police': {
    id: 'usa-police', name: 'V8 AMERICANO', face: '#09090b', faceAlpha: 0.8, ink: '#f4f6f8', minor: '#9aa3ad',
    needle: '#ff3326', needleShape: 'blade', red: '#ff3326', arc: null, glow: 'rgba(110, 200, 255, .4)',
    bezel: 'chrome', font: 'square', readout: '#dff3ff', tach: { omega: 14, zeta: 0.72 }, speed: { omega: 8, zeta: 0.9 },
  },
  // The racing meter, the same for every car: white face, black numerals, amber and red bands, red needle.
  race: {
    id: 'race', name: 'MEDIDOR DE CORRIDA', face: '#f5f5f2', faceAlpha: 0.9, ink: '#111111', minor: '#5a5a5a',
    needle: '#e3101a', needleShape: 'blade', red: '#e3101a', warn: '#f2a20f', arc: '#e3101a', glow: 'rgba(255, 255, 255, .35)',
    bezel: 'black', font: 'sport', readout: '#111111', tach: { omega: 32, zeta: 0.48 }, speed: { omega: 14, zeta: 0.78 },
  },
};

/** The standard meter of each car (its dashboard's family and era); brands fill the gaps. */
const CAR_STYLE: Record<string, MeterStyleId> = {
  'countach-lp400': 'toro-classic', 'lamborghini-veneno': 'toro-digital',
  'trueno-ae86': 'jdm-classic', 'levin-ae85': 'jdm-classic', 'fairlady-z-s30': 'jdm-classic',
  'rx7-fc3s': 'jdm-classic', 'silvia-s13': 'jdm-white', 'integra-type-r-dc2': 'jdm-white',
  'toyota-mr2-aw11': 'jdm-classic', 'porsche-917k': 'porsche-classic',
  'ferrari-250gto': 'italia-classic', 'ferrari-enzo': 'italia-yellow', 'honda-civic-ek9': 'jdm-white',
  f40: 'italia-classic', 'ferrari-testarossa': 'italia-classic', 'ferrari-512tr': 'italia-classic', 'ferrari-288gto': 'italia-classic',
  'ferrari-dino': 'italia-classic', 'ferrari-dino-gts': 'italia-classic', 'ferrari-166mm': 'italia-classic',
  '458': 'italia-yellow', 'ferrari-f430': 'italia-yellow', 'ferrari-488': 'italia-yellow', 'ferrari-812': 'italia-yellow',
  'ferrari-sf90': 'italia-yellow', 'ferrari-12cilindri': 'italia-yellow', 'ferrari-roma': 'italia-yellow', 'ferrari-laferrari': 'italia-yellow',
  'lamborghini-countach': 'toro-classic', 'lamborghini-countach-qv': 'toro-classic', 'lamborghini-diablo': 'toro-classic',
  aventador: 'toro-digital', 'lamborghini-huracan': 'toro-digital', 'lamborghini-revuelto': 'toro-digital', 'lamborghini-temerario': 'toro-digital',
  'mclaren-f1lm': 'mclaren-classic', 'mclaren-570s': 'mclaren-modern', 'mclaren-elva': 'mclaren-modern',
  'toyota-supra': 'jdm-90s', 'mazda-rx7-fd': 'jdm-90s', 'mazda-rx7-street': 'jdm-90s', 'nissan-skyline-r32': 'jdm-90s', 'nissan-skyline-r34': 'jdm-90s',
  'nissan-300zx': 'jdm-90s', 'honda-nsx': 'jdm-90s',
  'nissan-silvia-s13': 'jdm-white', 'nissan-silvia-s14': 'jdm-white', 'nissan-180sx': 'jdm-white', 'nissan-sileighty': 'jdm-white',
  'toyota-ae86': 'jdm-classic', 'nissan-fairlady-240z': 'jdm-classic', 'mazda-rx7-fc': 'jdm-classic', 'mazda-mx5-na': 'jdm-white',
  'porsche-911': 'porsche-classic', 'porsche-930': 'porsche-classic',
  'bmw-m3-e46': 'porsche-classic', 'mitsubishi-lancer-evo-ix': 'jdm-white',
  'bmw-m3-e92': 'porsche-classic', 'mitsubishi-lancer-evo-x': 'jdm-white',
  'nissan-350z': 'jdm-white', 'nissan-370z': 'jdm-white', 'mercedes-sls-amg': 'porsche-classic',
  'dodge-challenger-rt': 'usa-police', 'pagani-zonda-revolucion': 'italia-yellow', 'koenigsegg-agera-rs': 'mclaren-modern',
  'honda-s800': 'jdm-white', 'nissan-240sx': 'jdm-white', 'dodge-viper-acr': 'usa-police', 'ruf-ctr': 'porsche-classic',
  'ruf-btr': 'porsche-classic', 'ruf-scr': 'porsche-classic',
};
const BRAND_STYLE: Record<CarConfig['brand'], MeterStyleId> = {
  Plymouth: 'usa-police',
  Chrysler: 'usa-police',
  Ford: 'usa-police',
  Dodge: 'usa-police',
  Mitsubishi: 'jdm-90s',
  Subaru: 'jdm-90s',
  Fiat: 'jdm-90s', Volkswagen: 'porsche-classic', Pagani: 'italia-yellow',
  BMW: 'toro-digital',
  'Hot Wheels': 'toro-digital',
  Alpine: 'mclaren-modern', Jaguar: 'mclaren-modern', Peugeot: 'mclaren-modern',
  'Mercedes-Benz': 'porsche-classic',
  Koenigsegg: 'mclaren-modern',
  RUF: 'porsche-classic',
  Ferrari: 'italia-yellow', Lamborghini: 'toro-digital', McLaren: 'mclaren-modern', Toyota: 'jdm-90s', Mazda: 'jdm-90s',
  Nissan: 'jdm-90s', Honda: 'jdm-90s', Porsche: 'porsche-classic', Police: 'usa-police',
};
/** Tachometer scales that differ from the rule (the car's real cluster). */
const TACH_MAX: Record<string, number> = {
  'porsche-930': 7000,
  f40: 10000, 'mazda-rx7-fd': 10000, 'mazda-rx7-street': 10000, 'ferrari-12cilindri': 10000, 'lamborghini-revuelto': 10000,
};

/** How far past the last mark the speedometer's stop pin sits (share of full scale). */
export const SPEED_PIN = 1.025;

export interface SpeedScale {
  /** Last mark of the dial: the car's top speed rounded down to 20 km/h, so the needle gets there (R201). */
  max: number;
  /** Numbers every `label` km/h counted down from the last mark (it is always numbered), ticks every `tick`. */
  label: number;
  labelFrom: number;
  tick: number;
  /** The stop pin: the needle never goes past it. */
  stop: number;
}

/**
 * Speedometer scale (R201): the dial ends at the car's top speed, rounded down to the 20 km/h mark, so at top speed
 * the needle reaches the far end of the dial and stops on the pin just past it. Numbers every 20 km/h up to 240,
 * every 40 above, counted from the end (20, 60, 100… when the end is not a multiple of 40, as on many real dials).
 */
export function meterSpeedScale(maxSpeed: number): SpeedScale {
  const max = Math.max(100, Math.floor(maxSpeed / 20) * 20);
  const label = max <= 240 ? 20 : 40;
  return { max, label, labelFrom: max % label, tick: 10, stop: max * SPEED_PIN };
}

/** Tachometer scale: about 1000 rpm past the redline (or the car's real scale), red zone and amber band. */
export function meterTachScale(car: Pick<CarConfig, 'id' | 'redline'>): { max: number; redFrom: number; warnFrom: number } {
  const max = TACH_MAX[car.id] ?? Math.ceil((car.redline + 800) / 1000) * 1000;
  // The red starts a little under the redline, so the needle on the limiter sits in it, as in the arcade.
  const redFrom = car.redline - 400;
  return { max, redFrom, warnFrom: redFrom - 1000 };
}

export interface CarMeter {
  style: MeterStyle;
  speed: SpeedScale;
  tach: { max: number; redFrom: number; warnFrom: number };
}

/** The meter this car drives with: its own standard meter, or the racing meter. */
export function carMeter(car: CarConfig, type: MeterType = 'car'): CarMeter {
  const base = METER_STYLES[type === 'race' ? 'race' : CAR_STYLE[car.id] ?? BRAND_STYLE[car.brand]];
  // Modern digital clusters light their arc in the car's own colour.
  const style = type === 'car' && base.id === 'toro-digital' ? { ...base, arc: car.color } : base;
  return { style, speed: meterSpeedScale(car.maxSpeed), tach: meterTachScale(car) };
}

export interface Needle { value: number; velocity: number }

/**
 * One step of a needle on its spring (semi-implicit, sub-stepped). It stops on its pins: at zero it bounces back
 * a little, at `stop` (by default a little past full scale) it rests on the end pin.
 */
export function stepNeedle(needle: Needle, target: number, dt: number, spring: Spring, max: number, stop = max * 1.035): void {
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  const k = spring.omega * spring.omega;
  const c = 2 * spring.zeta * spring.omega;
  for (let i = 0; i < steps; i++) {
    needle.velocity += (k * (target - needle.value) - c * needle.velocity) * h;
    needle.value += needle.velocity * h;
    if (needle.value < 0) { needle.value = 0; needle.velocity = Math.abs(needle.velocity) * 0.25; }
    if (needle.value > stop) { needle.value = stop; needle.velocity = Math.min(0, needle.velocity); }
  }
}

/** Fuel cut on the limiter: the revs dip and climb back, about 11 times a second. */
export const LIMITER = { depth: 320, rate: 11 } as const;
export function limiterRpm(redline: number, time: number): number {
  const phase = (time * LIMITER.rate) % 1;
  return redline - LIMITER.depth * (1 - phase) * (1 - phase);
}

/** Opening sweep at the start of a race: both needles to full scale, a beat there, and back (seconds). */
export const SWEEP = { up: 0.5, hold: 0.15, down: 0.55 } as const;
/** The sweep's target as a share of full scale at `t` seconds, or null once it is over. */
export function sweepShare(t: number): number | null {
  if (t < 0 || t > SWEEP.up + SWEEP.hold + SWEEP.down) return null;
  return t < SWEEP.up + SWEEP.hold ? 1 : 0;
}
