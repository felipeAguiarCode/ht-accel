/**
 * Driving round a loop (R427), pure and fixed-step. The physics world is flat, so a loop is a straight for the solver
 * and this is what the turn adds: gravity along the road, the speed that keeps the car on the plastic, and what happens
 * without it. A car that is too slow runs out of push on the way up, stops and rolls back down out of the entry, as in
 * the toy; then a booster in the road gives it the speed for the next try.
 */
import type { LoopSpan } from '../stunts';

export const RIDE = {
  /** Pull down along the road (m/s²). Heavier than life: a loop this tall must ask for real speed. */
  gravity: 34,
  /** Share of the centripetal force the car needs to stay on past the vertical. */
  hold: 0.5,
  /** Share of the engine and of the brakes left while the road stands up. */
  engine: 0.45, brake: 26,
  /** A car that lost it starts back at least this hard (m/s²), and stops this far before the entry (m). */
  slip: 20, backOff: 62, stopping: 26,
  /** The booster of the next try (m/s²), and the speed it takes the car to, over what the loop asks for. */
  boost: 38, boostTo: 1.12,
  /** Across the road: m/s at full lock, how quickly it comes (1/s), and how quickly the nose lines up (1/s). */
  across: 8.5, acrossRate: 7, align: 9,
} as const;

export interface LoopRide {
  loop: LoopSpan;
  /** Signed speed along the road (m/s): negative rolling back. */
  speed: number;
  back: boolean;
  /** Speed across the road (m/s, right-positive). */
  across: number;
}

/** Slowest speed that holds the car to the road at this angle (m/s). */
export function holdSpeed(loop: Pick<LoopSpan, 'radius'>, angle: number): number {
  const over = -Math.cos(angle);
  return angle > Math.PI / 2 && angle < Math.PI && over > 0 ? Math.sqrt(RIDE.hold * RIDE.gravity * loop.radius * over) : 0;
}

/** Entry speed that always makes it round with the throttle down (km/h, a round number): what the signs say. */
export function loopKmh(loop: Pick<LoopSpan, 'radius' | 'height' | 'end' | 'start' | 'profile'>): number {
  const length = loop.end - loop.start;
  for (let kmh = 100; kmh < 400; kmh += 10) {
    let v = kmh / 3.6, along = 0, held = true;
    while (held && along < length) {
      const { angle } = loop.profile(along);
      // Without the engine: what it adds is the margin.
      v += (-RIDE.gravity * Math.sin(angle) - 1) / 240;
      along += v / 240;
      if (angle < Math.PI && v < Math.max(1, holdSpeed(loop, angle))) held = false;
    }
    if (held) return kmh;
  }
  return 400;
}

/** One step of a car rolling back: from where it lost the road, out of the entry and on to the run-up. */
export function rollBack(ride: LoopRide, along: number, dt: number): boolean {
  if (along > 0) {
    const { angle } = ride.loop.profile(along);
    ride.speed -= Math.max(RIDE.gravity * Math.sin(Math.min(angle, Math.PI)), angle > 1 ? RIDE.slip : 0) * dt;
    if (ride.speed > -2 && angle <= 1) ride.speed -= RIDE.slip * dt;
    return false;
  }
  const left = along + RIDE.backOff;
  ride.speed = Math.max(ride.speed, -Math.sqrt(Math.max(0, 2 * RIDE.stopping * left)));
  if (ride.speed > -4) ride.speed = Math.min(ride.speed, -Math.min(4, left * 3));
  return left < 0.4;
}
