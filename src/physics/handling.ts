import { CARS } from '../game';
import { vehicleDimensions } from '../content/proceduralGarage';

/**
 * Per-car handling for the physics model. Every tunable of the drift director lives here so it can be tweaked
 * in the browser with the `?debug` overlay. Angles in radians, SI units.
 */
import { content } from '../content/catalog';

const DEG = Math.PI / 180;

export interface PhaseGains { omega: number; zeta: number }

export interface HandlingConfig {
  mass: number;
  inertia: number;
  wheelbase: number;
  /** Lateral grip limit while gripping (m/s²); sets the maximum cornering speed without drifting. */
  gripAccel: number;
  /** Drift angle range mapped from steering into the slide, and the angle held with a neutral wheel. */
  betaMin: number;
  betaMax: number;
  betaNeutral: number;
  /** Yaw-rate kick on entry (rad/s) and how long a neutral wheel holds the drift (s). */
  kick: number;
  neutralTime: number;
  entry: PhaseGains;
  drift: PhaseGains;
  recoveryNeutralOmega: number;
  recoveryCounterOmega: number;
  /** Carve law: course correction gain (1/s) and lateral acceleration budget while drifting (m/s²). */
  carveGain: number;
  driftAccel: number;
}

/** The three reference characters: twitchy (F40), balanced (458 Italia) and heavy and fast (Aventador SVJ). */
const TWITCHY: HandlingConfig = {
  mass: 1250, inertia: 2300, wheelbase: 2.45, gripAccel: 19,
  betaMin: 26 * DEG, betaMax: 46 * DEG, betaNeutral: 20 * DEG, kick: 2.0, neutralTime: 0.12,
  entry: { omega: 6.6, zeta: 0.56 }, drift: { omega: 5.6, zeta: 0.75 },
  recoveryNeutralOmega: 10, recoveryCounterOmega: 12, carveGain: 2.6, driftAccel: 25,
};
const BALANCED: HandlingConfig = {
  mass: 1450, inertia: 2700, wheelbase: 2.65, gripAccel: 21,
  betaMin: 24 * DEG, betaMax: 42 * DEG, betaNeutral: 18 * DEG, kick: 1.7, neutralTime: 0.14,
  entry: { omega: 6.4, zeta: 0.62 }, drift: { omega: 5.6, zeta: 0.8 },
  recoveryNeutralOmega: 10, recoveryCounterOmega: 12, carveGain: 3.0, driftAccel: 26,
};
const HEAVY: HandlingConfig = {
  mass: 1600, inertia: 3300, wheelbase: 2.7, gripAccel: 20,
  betaMin: 22 * DEG, betaMax: 40 * DEG, betaNeutral: 17 * DEG, kick: 1.6, neutralTime: 0.16,
  entry: { omega: 6.2, zeta: 0.64 }, drift: { omega: 5.4, zeta: 0.85 },
  recoveryNeutralOmega: 8.8, recoveryCounterOmega: 11, carveGain: 2.8, driftAccel: 25,
};

/** Every other car starts from the closest reference character and changes only what makes it different. */
export const HANDLING: Record<string, HandlingConfig> = {
  'ford-gt': { ...BALANCED, mass: 1580, inertia: 2820, wheelbase: 2.71, gripAccel: 22, kick: 1.45 },
  'subaru-impreza-gdb': { ...BALANCED, mass: 1460, inertia: 2570, wheelbase: 2.54, gripAccel: 23 },
  'nissan-silvia-s15': { ...TWITCHY, mass: 1240, inertia: 2070, wheelbase: 2.525, betaMax: 46 * DEG },
  'honda-s2000': { ...TWITCHY, mass: 1240, inertia: 1870, wheelbase: 2.4, gripAccel: 21 },
  'honda-integra-sj': { ...BALANCED, mass: 1000, inertia: 1630, wheelbase: 2.62, kick: 1.2 },
  'toyota-trueno-zenki': { ...TWITCHY, mass: 940, inertia: 1460, wheelbase: 2.4, gripAccel: 18, betaMax: 46 * DEG, kick: 1.9, neutralTime: 0.4 },
  'chrysler-saratoga': { ...HEAVY, mass: 1840, inertia: 4650, wheelbase: 3.2 },
  'dodge-viper-gts': { ...HEAVY, mass: 1535, inertia: 2760, wheelbase: 2.444, kick: 1.65 },
  'dodge-viper-acr': { ...HEAVY, mass: 1510, inertia: 2690, wheelbase: 2.444, kick: 1.61, gripAccel: 22.8 },
  'honda-s800': { ...TWITCHY, mass: 755, inertia: 1080, wheelbase: 2.0, gripAccel: 19.2, neutralTime: .45 },
  'nissan-240sx': { ...BALANCED, mass: 1247, inertia: 2170, wheelbase: 2.475, gripAccel: 20.9, kick: 1.98, neutralTime: .42 },
  'ruf-ctr': { ...TWITCHY, mass: 1150, inertia: 2050, wheelbase: 2.272, gripAccel: 21.8, kick: 1.90, neutralTime: .43 },
  'ruf-btr': { ...TWITCHY, mass: 1240, inertia: 2170, wheelbase: 2.272, gripAccel: 20.5, kick: 1.86, neutralTime: .43 },
  'ruf-scr': { ...TWITCHY, mass: 1100, inertia: 1910, wheelbase: 2.272, gripAccel: 20.2, kick: 1.74, neutralTime: .47 },
  'mitsubishi-lancer-evo-vii': { ...BALANCED, mass: 1400, inertia: 2450, wheelbase: 2.625, gripAccel: 23, neutralTime: 0.48 },
  'mazda-rx7-veilside': { ...TWITCHY, mass: 1330, inertia: 2200, wheelbase: 2.425, kick: 1.72 },
  'fiat-uno': { ...BALANCED, mass: 810, inertia: 1051, wheelbase: 2.362 },
  'volkswagen-fusca': { ...TWITCHY, mass: 780, inertia: 1188, wheelbase: 2.4 },
  'pagani-zonda': { ...BALANCED, mass: 1250, inertia: 2169, wheelbase: 2.73 },
  'toyota-86-gt': { ...BALANCED, mass: 1230, inertia: 2008, wheelbase: 2.57 },
  'toyota-2000gt': { ...TWITCHY, mass: 1120, inertia: 1781, wheelbase: 2.33 },
  'toyota-celica-supra': { ...BALANCED, mass: 1270, inertia: 2438, wheelbase: 2.615 },
  'toyota-mr2': { ...TWITCHY, mass: 1270, inertia: 2015, wheelbase: 2.4 },
  'toyota-chaser': { ...BALANCED, mass: 1480, inertia: 2900, wheelbase: 2.73 },
  'toyota-mark-ii': { ...BALANCED, mass: 1480, inertia: 2948, wheelbase: 2.73 },
  'toyota-soarer': { ...HEAVY, mass: 1560, inertia: 3223, wheelbase: 2.69 },
  f40: TWITCHY,
  'ferrari-f50': { ...TWITCHY, mass: 1300, inertia: 2450, wheelbase: 2.58 },
  'ferrari-250gto': { ...TWITCHY, mass: 980, inertia: 1730, wheelbase: 2.4, gripAccel: 17.5, betaMax: 43 * DEG },
  'ferrari-enzo': { ...BALANCED, mass: 1365, inertia: 2480, wheelbase: 2.65, gripAccel: 22.5 },
  'ferrari-laferrari': { ...BALANCED, mass: 1430, inertia: 2680, wheelbase: 2.65, gripAccel: 24.5 },
  'mclaren-artura': { ...BALANCED, mass: 1500, inertia: 2730, wheelbase: 2.64 },
  'mclaren-gt': { ...BALANCED, mass: 1530, inertia: 2860, wheelbase: 2.68 },
  'bmw-m2': { ...BALANCED, mass: 1725, inertia: 3080, wheelbase: 2.75 },
  'bmw-m3-e46': { ...BALANCED, mass: 1495, inertia: 2650, wheelbase: 2.731, gripAccel: 21.7, neutralTime: .52 },
  'bmw-m3-e92': { ...BALANCED, mass: 1580, inertia: 2780, wheelbase: 2.761, gripAccel: 22.4, neutralTime: .53 },
  'mercedes-sls-amg': { ...BALANCED, mass: 1660, inertia: 2860, wheelbase: 2.680, gripAccel: 22.1, neutralTime: .56 },
  'mitsubishi-lancer-evo-ix': { ...BALANCED, mass: 1410, inertia: 2350, wheelbase: 2.625, gripAccel: 23.6, neutralTime: .46 },
  'mitsubishi-lancer-evo-x': { ...BALANCED, mass: 1510, inertia: 2470, wheelbase: 2.650, gripAccel: 24.0, neutralTime: .45 },
  'dodge-challenger-rt': { ...BALANCED, mass: 1730, inertia: 3440, wheelbase: 2.794, gripAccel: 18.4, neutralTime: .63 },
  'pagani-zonda-revolucion': { ...BALANCED, mass: 1070, inertia: 1880, wheelbase: 2.785, gripAccel: 26.2, neutralTime: .46 },
  'koenigsegg-agera-rs': { ...BALANCED, mass: 1395, inertia: 2210, wheelbase: 2.662, gripAccel: 24.4, neutralTime: .48 },
  'bmw-m4': { ...BALANCED, mass: 1700, inertia: 3140, wheelbase: 2.86 },
  'bmw-m5': { ...HEAVY, mass: 1890, inertia: 3650, wheelbase: 2.98 },
  '458': BALANCED,
  aventador: HEAVY,
  'ferrari-f430': { ...TWITCHY, mass: 1450, inertia: 2600, wheelbase: 2.6, gripAccel: 20, kick: 1.6, neutralTime: 0.45 },
  'ferrari-488': { ...BALANCED, mass: 1380, inertia: 2600, gripAccel: 21.5, betaMax: 42 * DEG, kick: 1.5 },
  'ferrari-812': { ...HEAVY, mass: 1630, inertia: 3300, wheelbase: 2.72, gripAccel: 19.5, betaMin: 24 * DEG, betaMax: 42 * DEG, kick: 1.5, carveGain: 2.4 },
  'ferrari-sf90': { ...BALANCED, mass: 1560, inertia: 2900, gripAccel: 22, betaMin: 22 * DEG, betaMax: 38 * DEG, kick: 1.3, driftAccel: 16.5 },
  'ferrari-12cilindri': { ...HEAVY, mass: 1560, inertia: 3200, gripAccel: 20, betaMin: 24 * DEG, betaMax: 41 * DEG, kick: 1.45 },
  'ferrari-roma': { ...BALANCED, mass: 1570, inertia: 3000, wheelbase: 2.67, gripAccel: 20, kick: 1.45, neutralTime: 0.6 },
  'lamborghini-huracan': { ...BALANCED, mass: 1420, inertia: 2650, wheelbase: 2.62, betaMax: 41 * DEG, kick: 1.5 },
  'lamborghini-revuelto': { ...HEAVY, mass: 1770, inertia: 3500, wheelbase: 2.78, gripAccel: 21, kick: 1.25, driftAccel: 15.5 },
  'lamborghini-temerario': { ...BALANCED, mass: 1690, inertia: 3100, wheelbase: 2.66, kick: 1.4 },
  'mclaren-f1lm': { ...TWITCHY, mass: 1060, inertia: 2000, wheelbase: 2.72, gripAccel: 19.5, betaMax: 45 * DEG, kick: 1.9 },
  'mclaren-570s': { ...BALANCED, mass: 1440, inertia: 2650, wheelbase: 2.67, gripAccel: 20.5, kick: 1.45 },
  // Light, rear-driven hachi-roku: the easiest car to throw sideways.
  'toyota-ae86': { ...TWITCHY, mass: 950, inertia: 1500, wheelbase: 2.4, gripAccel: 18, betaMax: 46 * DEG, kick: 1.9, neutralTime: 0.4 },
  'ferrari-166mm': { ...TWITCHY, mass: 820, inertia: 1350, wheelbase: 2.2, gripAccel: 17.5, betaMax: 46 * DEG, kick: 1.85, neutralTime: 0.4 },
  'mazda-rx7-fc': { ...TWITCHY, mass: 1220, inertia: 2100, wheelbase: 2.43, gripAccel: 18.5, betaMax: 45 * DEG, kick: 1.75 },
  'mazda-rx7-fd': { ...TWITCHY, mass: 1260, inertia: 2150, wheelbase: 2.425, gripAccel: 19.5, betaMax: 44 * DEG, kick: 1.75 },
  // R246: the lowered street FD grips a touch more on its wide wheels; the MX-5 is the lightest, most forgiving roadster.
  'mazda-rx7-street': { ...TWITCHY, mass: 1250, inertia: 2120, wheelbase: 2.425, gripAccel: 20, betaMax: 45 * DEG, kick: 1.8 },
  'mazda-mx5-na': { ...TWITCHY, mass: 960, inertia: 1450, wheelbase: 2.265, gripAccel: 18, betaMax: 46 * DEG, kick: 1.85, neutralTime: 0.4 },
  'nissan-fairlady-240z': { ...TWITCHY, mass: 1050, inertia: 1750, wheelbase: 2.305, gripAccel: 17.5, betaMax: 46 * DEG, kick: 1.8, neutralTime: 0.42 },
  'nissan-skyline-r32': { ...HEAVY, mass: 1430, inertia: 2650, wheelbase: 2.615, gripAccel: 21, betaMin: 20 * DEG, betaMax: 37 * DEG, kick: 1.3 },
  'nissan-silvia-s14': { ...TWITCHY, mass: 1240, inertia: 2150, wheelbase: 2.525, gripAccel: 19, betaMax: 45 * DEG, kick: 1.75 },
  'nissan-180sx': { ...TWITCHY, mass: 1200, inertia: 2080, wheelbase: 2.475, gripAccel: 18.5, betaMax: 46 * DEG, kick: 1.8 },
  'nissan-sileighty': { ...TWITCHY, mass: 1190, inertia: 2060, wheelbase: 2.475, gripAccel: 18.5, betaMax: 46 * DEG, kick: 1.82 },
  'nissan-300zx': { ...BALANCED, mass: 1510, inertia: 2700, wheelbase: 2.45, gripAccel: 20.5, kick: 1.45 },
  'nissan-350z': { ...BALANCED, mass: 1460, inertia: 2410, wheelbase: 2.650, gripAccel: 21.5, neutralTime: .50 },
  'nissan-370z': { ...BALANCED, mass: 1500, inertia: 2360, wheelbase: 2.550, gripAccel: 22.3, neutralTime: .47 },
  'honda-nsx': { ...BALANCED, mass: 1370, inertia: 2450, wheelbase: 2.53, gripAccel: 21, betaMax: 39 * DEG, kick: 1.45 },
  'honda-nsx-na2': { ...BALANCED, mass: 1390, inertia: 2480, wheelbase: 2.53, gripAccel: 21.4, betaMax: 39 * DEG, kick: 1.45 },
  'honda-civic-ek9': { ...TWITCHY, mass: 1070, inertia: 1710, wheelbase: 2.62, gripAccel: 19, betaMax: 37 * DEG, kick: 1.32 },
  'porsche-930': { ...TWITCHY, mass: 1195, inertia: 2000, wheelbase: 2.27, gripAccel: 19, betaMax: 46 * DEG, kick: 1.95, neutralTime: 0.38 },
  'toyota-supra': { ...BALANCED, mass: 1510, inertia: 2750, wheelbase: 2.55, gripAccel: 20, kick: 1.5 },
  // Four-wheel drive: grippy, narrower drift angles, harder to break loose.
  'nissan-skyline-r33': { ...HEAVY, mass: 1530, inertia: 2870, wheelbase: 2.72, gripAccel: 21.1, betaMin: 20 * DEG, betaMax: 37 * DEG, kick: 1.28 },
  'nissan-skyline-r34': { ...HEAVY, mass: 1560, inertia: 2900, wheelbase: 2.665, gripAccel: 21.5, betaMin: 20 * DEG, betaMax: 36 * DEG, kick: 1.25 },
  // The S13 coupé: light, rear-driven, the drift school car.
  'nissan-silvia-s13': { ...TWITCHY, mass: 1180, inertia: 2050, wheelbase: 2.475, gripAccel: 18.5, betaMax: 45 * DEG, kick: 1.8 },
  // 80s classics: the wide flat-12 Testarossa is planted, the light 288 GTO turbo is twitchy, the Countach heavy.
  'ferrari-testarossa': { ...BALANCED, mass: 1500, inertia: 2800, wheelbase: 2.55, gripAccel: 19.5, betaMax: 42 * DEG, kick: 1.5 },
  'ferrari-512tr': { ...BALANCED, mass: 1475, inertia: 2750, wheelbase: 2.55, gripAccel: 19.8, betaMax: 42 * DEG, kick: 1.55 },
  'ferrari-dino': { ...TWITCHY, mass: 1080, inertia: 1800, wheelbase: 2.34, gripAccel: 18.5, betaMax: 45 * DEG, kick: 1.8, neutralTime: 0.42 },
  // The targa spider: the same V6 chassis, a little heavier (stiffened body without the fixed roof).
  'ferrari-dino-gts': { ...TWITCHY, mass: 1100, inertia: 1830, wheelbase: 2.34, gripAccel: 18.3, betaMax: 45 * DEG, kick: 1.8, neutralTime: 0.42 },
  'lamborghini-countach-qv': { ...HEAVY, mass: 1450, inertia: 2650, wheelbase: 2.5, gripAccel: 19.5, betaMin: 24 * DEG, betaMax: 42 * DEG, kick: 1.5 },
  'lamborghini-diablo': { ...HEAVY, mass: 1530, inertia: 2900, wheelbase: 2.65, gripAccel: 20, betaMin: 23 * DEG, betaMax: 41 * DEG, kick: 1.45 },
  'ferrari-288gto': { ...TWITCHY, mass: 1160, inertia: 2100, wheelbase: 2.45, gripAccel: 19, betaMax: 45 * DEG, kick: 1.85 },
  'lamborghini-countach': { ...HEAVY, mass: 1490, inertia: 2700, wheelbase: 2.5, gripAccel: 19.5, betaMin: 24 * DEG, betaMax: 42 * DEG, kick: 1.5 },
  // Rear engine: the tail swings like a pendulum, quick to throw and to catch.
  'porsche-911': { ...TWITCHY, mass: 1075, inertia: 1850, wheelbase: 2.27, gripAccel: 19, betaMax: 46 * DEG, kick: 1.95, neutralTime: 0.38 },
  // Long, soft and heavy: wide, lazy slides that hold for ever.
  // Police: body-on-frame patrol sedans slide wide and lazy like the cab; the modern and V12 interceptors grip more.
  'police-fairheaven': { ...HEAVY, mass: 1700, inertia: 3300, wheelbase: 2.95, gripAccel: 18, betaMin: 25 * DEG, betaMax: 46 * DEG, kick: 1.6, neutralTime: 0.6 },
  'police-negotiator': { ...HEAVY, mass: 1650, inertia: 3200, wheelbase: 2.86, gripAccel: 18, betaMin: 25 * DEG, betaMax: 46 * DEG, kick: 1.6, neutralTime: 0.58 },
  'police-phoenix': { ...HEAVY, mass: 1620, inertia: 3000, wheelbase: 2.84, gripAccel: 18.5, betaMin: 24 * DEG, betaMax: 47 * DEG, kick: 1.75 },
  'police-crownvic': { ...HEAVY, mass: 1800, inertia: 3450, wheelbase: 2.91, gripAccel: 18, betaMin: 25 * DEG, betaMax: 46 * DEG, kick: 1.6, neutralTime: 0.6 },
  'police-thunderbolt': { ...HEAVY, mass: 1780, inertia: 3350, wheelbase: 2.93, gripAccel: 18.5, betaMin: 24 * DEG, betaMax: 44 * DEG, kick: 1.55 },
  'police-urban10': { ...BALANCED, mass: 1820, inertia: 3300, wheelbase: 2.95, gripAccel: 19.5, betaMax: 40 * DEG, kick: 1.4 },
  'police-saba': { ...BALANCED, mass: 1750, inertia: 3100, wheelbase: 2.68, gripAccel: 20, betaMin: 22 * DEG, betaMax: 40 * DEG, kick: 1.4 },
  'mclaren-elva': { ...TWITCHY, mass: 1270, inertia: 2350, wheelbase: 2.67, gripAccel: 21, kick: 1.6, drift: { omega: 6.2, zeta: 0.85 } },
};

for (const [id,edit] of Object.entries(content.cars)) {
  HANDLING[id] = { ...(HANDLING[edit.base] ?? HANDLING['458']), ...edit.drift };
}

/** Shared constants of the control laws. */
export const COMMON = {
  maxSteerAngle: 0.52,
  /** Understeer assist: the car runs wide instead of spinning when asked for more than its grip. */
  understeerAssist: 0.95,
  /** R410: arcade downforce. Share of extra grip at full speed, and the speeds (m/s) it grows between. */
  aeroGrip: 0.22,
  aeroFrom: 44,
  aeroFull: 84,
  /** The least a slide corners harder than the grip, at any speed. */
  slideOverGrip: 1.06,
  /** Arcade grip: OutRun-style planted car that still answers the wheel instantly. */
  gripYawGain: 22,
  /** Course alignment with the body while gripping (1/s). */
  gripAlign: 14,
  /** Share of the yaw-rate error the path takes immediately (the car "steps" before the body has rotated). */
  gripCourseLead: 0.6,
  /** Wheel smoothing of the physics model (1/s); the keyboard ramp in input.ts already shapes digital input. */
  steerRateGrip: 18,
  steerRateDrift: 11,
  maxYawAccel: 14,
  /** Yaw acceleration limit while gripping (rad/s²); the drift laws keep maxYawAccel. */
  gripMaxYawAccel: 26,
  /**
   * Arcade side-step (grip only): a transient sideways velocity on wheel *changes* (high-passed steering), so
   * taps and left-right reversals dodge instantly while a held wheel still corners on grip alone.
   */
  sideStepMax: 4.2,
  sideStepGain: 1.6,
  /** How fast the held-wheel reference catches up (1/s): the side-step fades with this time constant. */
  sideStepRelax: 2.2,
  sideStepRate: 14,
  /**
   * Arcade straightening (grip, wheel released): the path relaxes back parallel to the road at this rate (1/s).
   * It does not add the road's own rotation, so a bend taken with a neutral wheel still runs wide.
   */
  straightenRate: 2.4,
  straightenSteerBand: 0.32,
  maxYawRate: 3.2,
  lambdaRise: 12,
  entryTime: 0.42,
  counterSteer: -0.2,
  neutralBand: 0.1,
  offThrottleTime: 0.35,
  brakeTime: 0.2,
  /** Up to this much pedal a slide goes on: past it, held for `brakeTime`, the driver is braking out of it. */
  brakeInSlide: 0.6,
  minDriftSpeed: 15,
  recaptureSteer: 0.3,
  recaptureAngle: 8 * DEG,
  /**
   * R410: the car leaves a slide in about 0.4 s and swings a few degrees past straight before it settles. The slide's
   * laws let go with what is left of the swing (angle and rate together), so passing through zero does not cut it.
   */
  recoveryLow: 1.2 * DEG,
  recoveryHigh: 4 * DEG,
  recoveryZeta: 0.54,
  /** R410: the nose opens further in a tight bend (radians, from this curvature to that one, 1/m) and at high speed (m/s). */
  tightAngle: 22 * DEG,
  tightFrom: 0.0055,
  tightFull: 0.022,
  fastAngle: 7 * DEG,
  fastFrom: 58,
  fastFull: 84,
  spinGuardAngle: 64 * DEG,
  spinGuardGain: 2.5,
  spinLimitAngle: 74 * DEG,
  /**
   * R419, the backwards slide: how far round it is held (rad), how fast the car turns at 137 and at 288 km/h (rad/s, a
   * turn in 1.1 to 0.8 s), how early it slows down for the end of the turn (1/s), and the limits of the yaw.
   */
  spinBack: 158 * DEG,
  spinRate: [6, 8.4],
  spinEase: 7,
  spinGain: 16,
  spinYawAccel: 55,
  spinYawRate: 10,
  /** R417: a bend sharper than this (1/m) toward the slide's side holds the slide with the wheel let go, as open as this share of the wheel. */
  holdBend: 1 / 420,
  holdSteer: 0.45,
  /** Carve: share of the road curvature followed when sliding against the bend, and the look-ahead (s). */
  againstCurveShare: 0.6,
  curvatureLookAhead: 0.35,
  /** R410: 0.11 (was 0.06): sideways, the wheel still carries the car across the road at about 4 m/s at 250 km/h. */
  carveSteerAngle: 0.11,
  carvePivot: 0.45,
  /** Deceleration per unit of excess turn demand × speed while sliding, and its ceiling (m/s²). */
  scrubGain: 0.8,
  scrubMax: 9,
  edgeStart: 5.8,
  edgeGain: 0.06,
  /**
   * R410: running wide in a slide, the tyres find this much more grip over the last metres before the edge (m) and pay
   * for it in speed (scrub): the car hangs on to the road instead of sailing into the rail.
   */
  edgeCatch: 0.75,
  edgeCatchWidth: 1.6,
  /** R410: metres short of the inside edge where holding the wheel down stops tightening the line. */
  insideRoom: 3,
  /** Physics-model longitudinal tweaks. */
  driftEngineScale: 1,
  /**
   * R410: speed lost to the slide itself (km/h per s): a bite while the tail steps out, next to nothing while it holds,
   * and a wall near the top speed, so a long slide keeps pulling like the straight but settles below the car's best.
   */
  driftBite: 26,
  /** The bite of an entry thrown with the gearbox or by swapping sides, which never costs a brake (km/h per s). */
  flickBite: 6,
  driftDrag: 1.5,
  driftWall: 12,
  driftWallFrom: 0.86,
  driftWallFull: 0.98,
  offRoadLateral: 7.6,
  offRoadLoss: 15,
};

export function getHandling(carId: string): HandlingConfig {
  const vehicle = vehicleDimensions.get(carId);
  if (vehicle) {
    const car = CARS.find(entry => entry.id === carId);
    const character = carId === 'f40' ? TWITCHY : BALANCED;
    const wheelRatio = vehicle.wheelbase / character.wheelbase;
    return {
      ...character, wheelbase: vehicle.wheelbase,
      mass: character.mass * wheelRatio, inertia: character.inertia * wheelRatio * wheelRatio,
      gripAccel: carId === 'f40' ? character.gripAccel : character.gripAccel * (car?.handling ?? 1),
      driftAccel: character.driftAccel * (car?.driftControl ?? 1),
    };
  }
  return HANDLING[carId] ?? HANDLING[content.cars[carId]?.base] ?? HANDLING['458'];
}

/** Lateral grip (m/s²) at a speed (m/s): the faster it goes, the harder the air holds the car on its line (R410). */
export function gripAt(handling: HandlingConfig, speed: number): number {
  const t = Math.min(1, Math.max(0, (speed - COMMON.aeroFrom) / (COMMON.aeroFull - COMMON.aeroFrom)));
  return handling.gripAccel * (1 + COMMON.aeroGrip * t * t * (3 - 2 * t));
}

/** Lateral budget (m/s²) of a slide at a speed: always a little over the grip's, so sideways is the way round a bend. */
export function slideAt(handling: HandlingConfig, speed: number): number {
  return Math.max(handling.driftAccel, COMMON.slideOverGrip * gripAt(handling, speed));
}
