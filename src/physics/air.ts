/**
 * Jumps (R410, R418) and the rolls in the air (R421), pure and fixed-step. The physics world is flat, so the flight
 * lives in the road's own frame: the height of the car over the asphalt. The car keeps the climb it had as the road
 * broke away under it, gravity bends that path down, and the road coming back up to it is the landing.
 *
 * Measured on the reference, frame by frame: 1.7 to 2.4 s in the air off a ramp, two or three rolls about the length of
 * the car at 0.65 to 0.84 s each, the last one easing out, and the car level 0.1 to 0.25 s before its wheels touch.
 */
export const JUMP = {
  minKmh: 110,
  /** What brings it down (m/s²): a third heavier than life, so the car drops back on its wheels instead of floating. */
  gravity: 13,
  /** The springs push the car off the lip (m/s). */
  pop: 0.9,
  /** Flights shorter than this stay on the road (s), and the longest one looked for. */
  shortest: 0.3,
  longest: 4,
  /** Cornering harder than this on grip (m/s²) keeps the car loaded on its outside wheels: no jump mid-bend. */
  leaning: 26,
  /** Half the length of road the crest is measured over (m). */
  reach: 2,
  /** In the air: the share of the grip law's authority and of the brakes that is left. The car can still be placed. */
  grip: 0.8,
  brake: 0.25,
  /** Speed into the road (m/s) felt as a full-strength landing. */
  hard: 15,
} as const;

/** The rolls: no flight is too short for one if there are `least` seconds between the start and the levelling out. */
export const FLIP = {
  /** Seconds after the lip, and before the landing, with the car level. */
  start: 0.05, level: 0.16,
  least: 0.52,
  /** Shortest roll when there are several (s), and the most in one flight. */
  each: 0.62, most: 3,
  /** Height of the axis over the wheels' contact, and half the width and height of the body around it (m). */
  axis: 0.62, halfWidth: 0.98, halfHeight: 0.62,
} as const;

export interface AirState {
  airborne: boolean;
  /** R428: under the deck, in the gap of a broken bridge: it falls until the physics puts it back. */
  falling: boolean;
  /** Metres over the road. */
  height: number;
  /** Speed along the vertical (m/s, up): the road's own while the wheels are on it. */
  climb: number;
  /** How fast the height over the road changes (m/s). */
  velocity: number;
  /** Seconds in the air, or since the last landing. */
  time: number;
  /** How long this flight should last (s), foreseen at the lip. */
  flight: number;
  /** Whole rolls this flight has room for, the side they turn to (+1 right) and the angle now (rad, right-positive). */
  flips: number;
  flipSide: number;
  roll: number;
  /** Strength 0..1 of the last landing. */
  impact: number;
  /** Course distance of the last landing. */
  landedAt: number;
  jumps: number;
}

export const createAir = (): AirState => ({ airborne: false, falling: false, height: 0, climb: 0, velocity: 0, time: 9, flight: 0, flips: 0, flipSide: 1, roll: 0, impact: 0, landedAt: -1e9, jumps: 0 });
export function resetAir(air: AirState): void { Object.assign(air, createAir()); }

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** Seconds until a car that leaves the road here, climbing at `climb` m/s, meets it again. */
export function flightTime(grade: (distance: number) => number, distance: number, speed: number, climb: number): number {
  const dt = 1 / 60;
  let height = 0;
  for (let time = 0; time < JUMP.longest; time += dt) {
    climb -= JUMP.gravity * dt;
    distance += speed * dt;
    height += (climb - grade(distance) * speed) * dt;
    if (height <= 0) return time + dt;
  }
  return JUMP.longest;
}

/** Whole rolls that fit in a flight of this length. */
export function flipsIn(flight: number): number {
  const room = flight - FLIP.start - FLIP.level;
  return room < FLIP.least ? 0 : Math.max(1, Math.min(FLIP.most, Math.floor(room / FLIP.each)));
}

/** Angle turned `time` seconds into a flight: off the lip at once, easing out over the last half roll. */
export function rollAt(time: number, flight: number, flips: number): number {
  if (!flips) return 0;
  const t = clamp01((time - FLIP.start) / (flight - FLIP.start - FLIP.level));
  // A steady turn with a short start and a longer finish: 12% and 30% of the way at a changing pace.
  const a = 0.12, b = 0.3, pace = 1 / (1 - a / 2 - b / 2);
  const share = t < a ? pace * t * t / (2 * a) : t > 1 - b ? 1 - pace * (1 - t) ** 2 / (2 * b) : pace * (t - a / 2);
  return Math.PI * 2 * flips * share;
}

/** Lowest point of a rolled car over the point where its wheels would be (m, negative under it). */
export const rollClearance = (roll: number) =>
  FLIP.axis - Math.abs(Math.sin(roll)) * FLIP.halfWidth - Math.abs(Math.cos(roll)) * FLIP.halfHeight;

export interface AirRoad {
  /** Slope of the road along the course (dy/ds). */
  grade(distance: number): number;
  /** Something keeps the car down: two wheels, or a hard bend on grip. */
  held?: boolean;
  /** The road is missing here (R428). */
  gap?(distance: number): boolean;
  /** No roll on this one: a car against the wall. */
  level?: boolean;
  /** Side the wheel is turned to: the roll goes that way (right-positive). */
  steer?: number;
}

/** One fixed step at `speed` m/s along the course. */
export function stepAir(air: AirState, dt: number, speed: number, distance: number, road: AirRoad): 'jump' | 'land' | null {
  const slope = road.grade(distance);
  air.time += dt;
  if (air.airborne) {
    air.climb -= JUMP.gravity * dt;
    air.velocity = air.climb - slope * speed;
    air.height += air.velocity * dt;
    if (air.height <= 0 && (air.falling || road.gap?.(distance))) {
      air.falling = true;
      air.roll = 0;
      return null;
    }
    if (air.height > 0) {
      air.roll = air.flipSide * rollAt(air.time, air.flight, air.flips);
      return null;
    }
    air.impact = clamp01(0.25 - air.velocity / JUMP.hard);
    air.airborne = false;
    air.height = air.velocity = air.time = air.roll = 0;
    air.climb = slope * speed;
    air.landedAt = distance;
    return 'land';
  }
  const open = road.gap?.(distance) ?? false, before = air.climb;
  air.climb = slope * speed;
  const crest = (road.grade(distance + JUMP.reach) - road.grade(distance - JUMP.reach)) / (2 * JUMP.reach);
  const fast = speed * 3.6 >= JUMP.minKmh;
  if (!open && (road.held || !fast || -crest * speed * speed < JUMP.gravity)) return null;
  // Off a broken lip every car goes, fast or slow, with the climb it had on the last of the deck.
  const climb = (open ? before : air.climb) + (fast ? JUMP.pop : 0), flight = flightTime(road.grade, distance, speed, climb);
  if (!open && flight < JUMP.shortest) return null;
  air.airborne = true;
  air.climb = climb;
  air.height = air.time = air.roll = 0;
  air.flight = flight;
  // No roll for a car that will not make it across.
  air.flips = road.level || road.gap?.(distance + speed * flight) ? 0 : flipsIn(flight);
  air.flipSide = Math.sign(road.steer ?? 0) || (air.jumps % 2 ? -1 : 1);
  air.jumps += 1;
  return 'jump';
}
