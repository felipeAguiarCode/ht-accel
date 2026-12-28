/**
 * Jumps (R410), pure and fixed-step. The physics world is flat, so the flight lives in the road's own frame: the height
 * of the car over the asphalt. A crest takes weight off the wheels in proportion to speed² × how sharply the road falls
 * away; past `lift.from` of the car's weight the car leaves the ground with a pop, the road keeps falling away under it
 * and gravity brings it back. Measured on the reference: about half a second in the air, then the body squats on landing.
 */
export const JUMP = {
  minKmh: 130,
  /** Share of the weight the crest takes away: where the jump starts and where it is at its fullest. */
  lift: { from: 0.3, full: 1.3 },
  /** Upward speed as the wheels leave the road (m/s). */
  pop: [1.6, 2.5],
  /** What brings it down (m/s²): a third heavier than life, so the car drops back on its wheels instead of floating. */
  gravity: 13,
  /** Longest flight (s): past it the car comes down hard, whatever the road does. */
  longest: 0.7,
  /** Cornering harder than this on grip (m/s²) keeps the car loaded on its outside wheels: no jump mid-bend. */
  leaning: 11,
  /** Metres after a landing before the next one. */
  rest: 160,
  /** Half the length of road the crest is measured over (m). */
  reach: 6,
  /** In the air: the share of the grip law's authority and of the brakes that is left. The car can still be placed. */
  grip: 0.55,
  brake: 0.25,
  /** Landing speed (m/s) felt as a full-strength landing. */
  hard: 3.4,
} as const;

export interface AirState {
  airborne: boolean;
  /** Metres over the road, and how fast that changes (m/s). */
  height: number;
  velocity: number;
  /** Seconds in the air, or since the last landing. */
  time: number;
  /** Strength 0..1 of the last landing. */
  impact: number;
  /** Weight share the crest was taking away last step (the car goes at the top of the crest, not at its foot). */
  load: number;
  /** Course distance of the last landing. */
  landedAt: number;
  jumps: number;
}

export const createAir = (): AirState => ({ airborne: false, height: 0, velocity: 0, time: 9, impact: 0, load: 0, landedAt: -1e9, jumps: 0 });
export function resetAir(air: AirState): void { Object.assign(air, createAir()); }

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** One fixed step. `crest`: d(grade)/ds in 1/m, negative where the road falls away; `held`: something keeps the car down. */
export function stepAir(air: AirState, dt: number, speed: number, crest: number, distance: number, held = false): 'jump' | 'land' | null {
  const load = Math.max(0, -crest * speed * speed / 9.81);
  air.time += dt;
  if (air.airborne) {
    const pull = JUMP.gravity * (air.time > JUMP.longest ? 3 : Math.max(0.5, 1 - 0.6 * load));
    air.velocity -= pull * dt;
    air.height += air.velocity * dt;
    air.load = load;
    if (air.height > 0) return null;
    air.impact = clamp01(-air.velocity / JUMP.hard);
    air.airborne = false;
    air.height = air.velocity = air.time = 0;
    air.landedAt = distance;
    return 'land';
  }
  const over = load > JUMP.lift.from && load < air.load;
  air.load = load;
  if (!over || held || speed * 3.6 < JUMP.minKmh || Math.abs(distance - air.landedAt) < JUMP.rest) return null;
  const strength = clamp01((load - JUMP.lift.from) / (JUMP.lift.full - JUMP.lift.from));
  air.velocity = JUMP.pop[0] + (JUMP.pop[1] - JUMP.pop[0]) * strength;
  air.airborne = true;
  air.height = air.time = 0;
  air.jumps += 1;
  return 'jump';
}
