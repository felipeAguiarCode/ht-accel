/**
 * Rapier vehicle model. The world is planar (gravity 0): each driven car is a dynamic body that only translates in
 * x/z and only yaws, traffic are kinematic bodies and the guard rails a chain of fixed cuboids. Each fixed step the
 * drift director's commands are applied at velocity level before `world.step`; the solver resolves the contacts.
 * The game state (distance, lateral, speed, slip) is derived from the body afterwards.
 *
 * One world can hold several driven cars (`CarRig`): the TIME ATTACK drives one (`createRapierModel`), the OUTRUN
 * two (`createDuelModel`, R204), which touch each other, share the traffic and the rails, and tow each other in
 * the slipstream (R208).
 *
 * The traffic's bodies come from a pool, and only the cars inside the bubble around the driven cars have one
 * (R295, src/physics/trafficPool.ts); `TRAFFIC_POOL.enabled = false` gives every logical car a body, as before.
 *
 * R357: the wagons standing on the road of the selected circuit (src/obstacles.ts) are fixed boxes too: a car hits
 * their end head-on or scrapes their side.
 */
import type { Collider, EventQueue, RigidBody, World } from '@dimforge/rapier3d-compat';
import {
  BACK_SPIN, backTapping, bankDrift, beginStep, clearBackSpin, collide, endBackSpin, endStep, getRpm, hasRaceClock, integrateSpeed, smoothSteering, topSpeed,
  type GameEvent, type GameInput, type GameState, type StepStart,
} from '../game';
import { gapNear, loopNear, type LoopSpan } from '../stunts';
import { RIDE, holdSpeed, loopKmh, rollBack, type LoopRide } from './loop';
import { GRADE_SHARE, RAIL_OFFSET, ROSSO_TRACK, createFlatSample, type Track } from '../track';
import { LANES, stepAirScrapes, stepTraffic, type TrafficCar, type TrafficState } from '../traffic';
import { bestWake, stepDraft, wakeOf, type WakeSource } from '../slipstream';
import { createDirector, resetDirector, stepDirector, type DirectorState } from './director';
import { JUMP, resetAir, rollClearance, stepAir } from './air';
import { resetTwoWheel, twoWheelImpact, widthScale, type TwoWheelEvent, type TwoWheelState } from '../twoWheel';
import { COMMON, getHandling, type HandlingConfig } from './handling';
import { contactBlame } from './contact';
import type { Rapier } from './rapier';
import { TRAFFIC_POOL, createTrafficPool, type TrafficEntity, type TrafficPool, type TrafficPoolStats, type TrafficZone } from './trafficPool';
import { contactsOn, kickFromImpact, trafficHalfWidth, trafficLateralVelocity, trafficVelocity } from '../wreck';
import { ROAD_OBSTACLES, obstacleBetween, type RoadObstacle } from '../obstacles';

export const PHYSICS_STEP = 1 / 120;
const BODY_Y = 0.6;
const GROUP_PLAYER = 0x0001;
const GROUP_RAIL = 0x0002;
const GROUP_TRAFFIC = 0x0004;
/** Driven cars of a duel: they collide with each other (R204). */
const GROUP_CAR = 0x0008;
/** R357: wagons standing on the road. */
const GROUP_OBSTACLE = 0x0010;
const groups = (membership: number, filter: number) => ((membership & 0xffff) << 16) | (filter & 0xffff);
/** Inner face of the rails of the selected circuit (RAIL_OFFSET is a live binding). */
export const railFace = () => RAIL_OFFSET - 0.05;
/** Rail face of the coast road (tests). */
export const RAIL_FACE = railFace();
/** 10 m chords: 5 cm sagitta on the tightest (243 m) bend. */
const RAIL_SEGMENT = 10;
/** Only rail segments near a car take part in the simulation (metres behind / ahead). */
const RAIL_WINDOW_BEHIND = 60;
const RAIL_WINDOW_AHEAD = 140;
const RAIL_HALF_THICKNESS = 0.5;
/** Minimum approach for a sharp obstacle contact (m/s and share of speed). */
const SCRAPE_SPEED = 3.5;
const SCRAPE_ANGLE = Math.sin(2.5 * Math.PI / 180);
const GHOST_TIME = 1.5;
/** R428: how deep a car falls into a gap before it is put back (m), for how long at most (s), and where and how fast. */
const FALL = { depth: 16, longest: 2.6, beyond: 12, kmh: 95 } as const;
const RIVAL_ESCAPE_STEP = 12;
const RIVAL_ESCAPE_RANGE = 120;
/** Player collider: half-width of the core box plus its rounded edge (m), and that edge's radius. */
const PLAYER_HALF_WIDTH = 0.98;
const PLAYER_ROUND = 0.18;
/** Two duel cars: the same pair counts one hit per this long (s). */
const CAR_CONTACT_COOLDOWN = 0.5;
/**
 * R338: the driven car's own reaction to a traffic hit (Burnout 3 style), on top of the rules' speed loss: an
 * off-centre hit spins it (yaw rate per m/s of approach × lever, cap in rad/s, decay in s) and a hit on a side
 * shoves it away sideways (m/s per m/s of approach, cap, decay). Both fade quickly: control comes back at once.
 */
export const HIT_REACTION = { spin: { gain: 0.5, max: 1.8, decay: 0.28 }, shove: { gain: 0.3, max: 4, decay: 0.25 } } as const;

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const smoothstep = (edge0: number, edge1: number, value: number) => { const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0))); return t * t * (3 - 2 * t); };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const yawQuaternion = (yaw: number) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });

export interface PhysicsDebug {
  phase: string;
  beta: number;
  targetBeta: number;
  lambda: number;
  yawRate: number;
  courseOffset: number;
  ghost: number;
  respawns: number;
  /** Player collider half-width now (m): narrower on two wheels. */
  width: number;
}

export interface PhysicsModel {
  readonly world: World;
  /**
   * Place the car (and traffic) from the game state: start of a race or a car change. `courseOffset` aims the
   * initial velocity relative to the road (right-positive), for scripted scenarios.
   */
  reset(state: GameState, traffic: TrafficState, options?: { courseOffset?: number }): void;
  step(state: GameState, traffic: TrafficState, input: GameInput, dt?: number): GameEvent[];
  debug(): PhysicsDebug;
  /** R295: the traffic pool's counters and each car's zone (null with the pool off). */
  trafficPool(logical: number): TrafficPoolReport | null;
  dispose(): void;
}

/** R295: the pool's counters, the zone of each logical car (by index) and the world's bodies and colliders. */
export interface TrafficPoolReport extends TrafficPoolStats { zoneOf: readonly TrafficZone[]; bodies: number; colliders: number }

/** Two duel cars touching (R204): where, how hard, and each car's share of the blame. */
export interface CarContact {
  a: number;
  b: number;
  /** World point of the contact (sparks). */
  x: number;
  z: number;
  closing: number;
  severity: number;
  blame: [number, number];
}

export interface DuelStep {
  /** Events per car, in the order of the states (traffic events go to car 0, the player). */
  events: GameEvent[][];
  contacts: CarContact[];
}

export interface RivalRecovery {
  limit: number;
  oncoming: readonly number[];
}

/** Several driven cars in one world: the OUTRUN's player (index 0) and rival (index 1). */
export interface DuelModel {
  readonly world: World;
  reset(states: GameState[], traffic: TrafficState, options?: { courseOffset?: number }[]): void;
  step(states: GameState[], traffic: TrafficState, inputs: GameInput[], dt?: number, rivalRecovery?: RivalRecovery): DuelStep;
  /** Move one car to its state's pose (the rival out of view ahead), leaving the others as they are. */
  place(index: number, state: GameState): void;
  retire?(index: number): void;
  debug(index: number): PhysicsDebug;
  trafficPool(logical: number): TrafficPoolReport | null;
  dispose(): void;
}

/** `filter`: the collision filter set on its collider now (R338: none while a wreck flies or right after a hit). */
interface TrafficBody { body: RigidBody; collider: Collider; car: TrafficCar; filter?: number }
/** R295: a pooled traffic body: its collider's half length now, where it parks when free, and its entity. */
interface PoolBody { body: RigidBody; collider: Collider; model: TrafficCar | null; park: { x: number; y: number; z: number }; entity: TrafficEntity<PoolBody> | null; filter?: number }

/** Everything one driven car carries between steps. */
interface CarRig {
  index: number;
  body: RigidBody | null;
  collider: Collider | null;
  handling: HandlingConfig;
  director: DirectorState;
  touchingRails: Set<number>;
  /** R428: it was falling into a gap a step ago. */
  falling: boolean;
  ghost: number;
  stuckTime: number;
  stalledTime: number;
  stallDistance: number;
  recoveryRetry: number;
  reversedTime: number;
  respawns: number;
  lastCourseOffset: number;
  lastBeta: number;
  /** Arcade side-step state (see COMMON.sideStepMax). */
  sideVelocity: number;
  heldSteer: number;
  /** Two-wheel driving: collider width share applied now, the car's half length, and a reusable scaled input. */
  appliedWidth: number;
  halfLength: number;
  leanInput: GameInput;
  /** This step: the rules' start, the velocity set before the solver, contacts found. */
  start: StepStart | null;
  before: { x: number; z: number };
  /** Touching a rail going into this step's solve (an impact is the empty → touching transition). */
  wasTouching: boolean;
  /** R357: wagons on the road touched now, the one this step's contact started with, and touching going into the solve. */
  touchingObstacles: Set<number>;
  obstacleHit: RoadObstacle | null;
  wasTouchingObstacle: boolean;
  trafficHit: TrafficBody | null;
  carHit: { severity: number; blame: number; contact?: { right: number; forward: number } } | null;
  /** R338: hit reaction: extra yaw rate (right-positive, rad/s), the share applied last step, and the shove (m/s, world). */
  spin: number;
  spinApplied: number;
  shoveX: number;
  shoveZ: number;
  /** R427: the loop it is in (or rolling back out of), and the one whose booster is lit for it. */
  ride: LoopRide | null;
  boost: LoopSpan | null;
}

function createRig(index: number): CarRig {
  return {
    index, body: null, collider: null, handling: getHandling('458'), director: createDirector(), touchingRails: new Set(),
    falling: false, ghost: 0, stuckTime: 0, stalledTime: 0, stallDistance: 0, recoveryRetry: 0, reversedTime: 0, respawns: 0, lastCourseOffset: 0, lastBeta: 0, sideVelocity: 0, heldSteer: 0,
    appliedWidth: 1, halfLength: 2.2, leanInput: { throttle: 0, brake: 0, steer: 0, handbrake: false },
    start: null, before: { x: 0, z: 0 }, wasTouching: false, trafficHit: null, carHit: null,
    touchingObstacles: new Set(), obstacleHit: null, wasTouchingObstacle: false,
    spin: 0, spinApplied: 0, shoveX: 0, shoveZ: 0, ride: null, boost: null,
  };
}

/** The shared world: rails, traffic and any number of driven cars. */
function createCarWorld(R: Rapier, course: Track) {
  // R427: a course with loops is driven on its unrolled road. Everything the game reads is a distance and a lateral.
  const track = course.flat ?? course;
  const level = (distance: number) => (track.level ?? track.elevation)(distance);
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const RAIL_FACE = railFace();
  world.timestep = PHYSICS_STEP;
  const queue: EventQueue = new R.EventQueue(true);
  const flat = createFlatSample();
  const railHandles = new Set<number>();
  /**
   * Rail segments per side, ordered by distance. Rapier pays per step even for disabled colliders, so only the
   * segments inside a window around each car exist as colliders; they are created and removed as the cars move.
   */
  interface RailSegment { x: number; y: number; z: number; yaw: number; halfLength: number; enabled: boolean; collider: Collider | null }
  const railSegments: RailSegment[][] = [[], []];
  /** Active segment indices (ascending) and the windows they were built for. */
  let activeRails: number[] = [];
  let lastWindows = '';
  let railRevision = track.revision;
  const lap = track.lapLength;
  const railStep = lap ? lap / Math.ceil(lap / 5) : track.railEnabled || track.raceLap ? 5 : RAIL_SEGMENT;
  let railBase = 0;
  const trafficByHandle = new Map<number, TrafficBody>();
  const playerTrafficContacts = new Set<number>();
  let trafficBodies: TrafficBody[] = [];
  /** R295: the traffic pool (null while TRAFFIC_POOL.enabled is off) and its bodies by collider handle. */
  let pool: TrafficPool<PoolBody> | null = null;
  const poolBodies = new Map<number, PoolBody>();
  let poolSerial = 0;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const rigs: CarRig[] = [];
  const rigByCollider = new Map<number, CarRig>();
  const carPairs = new Map<string, { pair: [CarRig, CarRig]; touching: boolean; started: boolean; cooldown: number }>();
  const retired = new Set<number>();
  /** R338: the driven cars this step (a wreck's contacts come back only once it is clear of them). */
  let driven: readonly GameState[] = [];

  buildRails();
  /** R357: the wagons on the road, by collider handle (a few dozen fixed boxes: all of them live in the world). */
  const obstacleByHandle = new Map<number, RoadObstacle>();
  buildObstacles();

  /**
   * R295: the world's side of the traffic pool. A free entity is a kinematic body parked out of the way (below the
   * road, far behind the start), disabled (Rapier leaves a disabled body out of the broad phase and the solver) and
   * with contacts off.
   *
   * Made at the race's set-up (the first reset, under the loading screen), after the driven cars, as the bodies of
   * the old one-per-car traffic were: Rapier orders a contact pair by collider handle, and a pair taken the other
   * way round gives the same contact a different rounding (a few µm/s that grow, the physics being chaotic).
   */
  function ensurePool(initial: number): TrafficPool<PoolBody> {
    if (pool) return pool;
    pool = createTrafficPool<PoolBody>({
      create() {
        const park = { x: 0, y: -40, z: -8000 - poolSerial++ * 12 };
        const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(park.x, park.y, park.z).setEnabled(false));
        const collider = world.createCollider(R.ColliderDesc.cuboid(0.98, BODY_Y, 2.2)
          .setFriction(0.08).setFrictionCombineRule(R.CoefficientCombineRule.Min)
          .setRestitution(0.1)
          .setCollisionGroups(groups(GROUP_TRAFFIC, 0)), body);
        const handle: PoolBody = { body, collider, model: null, park, entity: null };
        poolBodies.set(collider.handle, handle);
        return handle;
      },
      bind(handle, car) {
        // Match the new vehicle's footprint in the planar contact simulation.
        if (handle.model !== car) {
          handle.collider.setHalfExtents({ x: trafficHalfWidth(car), y: BODY_Y, z: car.length / 2 });
          handle.model = car;
        }
        handle.body.setEnabled(true);
        poseTraffic(handle.body, car, true);
      },
      activate(handle) { handle.collider.setCollisionGroups(groups(GROUP_TRAFFIC, GROUP_PLAYER)); handle.filter = GROUP_PLAYER; },
      follow(handle, car) { syncFilter(handle, car); poseTraffic(handle.body, car, !!car.respawned); },
      release(handle) {
        handle.collider.setCollisionGroups(groups(GROUP_TRAFFIC, 0));
        handle.filter = 0;
        handle.body.setTranslation(handle.park, false);
        handle.body.setNextKinematicTranslation(handle.park);
        handle.body.setEnabled(false);
      },
      touching(handle) {
        let touching = false;
        world.contactPairsWith(handle.collider, () => { touching = true; });
        return touching;
      },
      destroy(handle) {
        poolBodies.delete(handle.collider.handle);
        world.removeRigidBody(handle.body);
      },
    }, TRAFFIC_POOL, initial);
    linkPool();
    return pool;
  }

  /** Each pool body knows its entity (the pool grows during a race only when it runs dry). */
  function linkPool(): void {
    if (!pool) return;
    for (const entity of pool.entities) entity.handle.entity ??= entity;
  }

  /**
   * Switch between the pool and one body per car (TRAFFIC_POOL.enabled), whichever is asked now. The pool is made
   * with the first traffic it meets (none on a road without traffic), sized for it.
   */
  function syncTrafficMode(traffic: TrafficState): void {
    if (TRAFFIC_POOL.enabled) {
      if (trafficBodies.length) {
        for (const entry of trafficBodies) world.removeRigidBody(entry.body);
        trafficBodies = [];
        trafficByHandle.clear();
      }
      if (traffic.cars.length) ensurePool(Math.min(TRAFFIC_POOL.initialCapacity, traffic.cars.length));
    } else if (pool) {
      pool.dispose();
      pool = null;
      poolBodies.clear();
    }
  }

  /**
   * R338: a traffic body touches the driven cars unless its car is a wreck in the air or just hit (wreck.ts), and
   * gets its contacts back only once clear of every driven car (no pop out of an overlap).
   */
  function syncFilter(entry: { collider: Collider; filter?: number }, car: TrafficCar): void {
    let filter = contactsOn(car) ? GROUP_PLAYER : 0;
    if (filter && entry.filter === 0) {
      for (const state of driven) {
        if (Math.abs(state.distance - car.distance) < (state.car.length + car.length) / 2 + 0.4 && Math.abs(state.lateral - car.lateral) < 1.32 + trafficHalfWidth(car)) { filter = 0; break; }
      }
    }
    if (filter === entry.filter) return;
    entry.filter = filter;
    entry.collider.setCollisionGroups(groups(GROUP_TRAFFIC, filter));
  }

  /** Put a traffic body on its car: on the lane, facing its way; `teleport` jumps there instead of moving there. */
  function poseTraffic(body: RigidBody, car: TrafficCar, teleport: boolean): void {
    const point = pointAt(car.distance, car.lateral);
    const translation = { x: point.x, y: BODY_Y + (track.multilevel ? level(car.distance) : 0), z: point.z };
    // Oncoming cars face back down the course; a hit car turns with its wreck (R338).
    const rotation = yawQuaternion((car.direction < 0 ? point.heading + Math.PI : point.heading) + (car.wreck?.yaw ?? car.steerYaw ?? 0));
    if (teleport) {
      body.setTranslation(translation, true);
      body.setRotation(rotation, true);
    }
    body.setNextKinematicTranslation(translation);
    body.setNextKinematicRotation(rotation);
  }

  function railShape(s: number, side: number) {
    if (track.railEnabled && !track.railEnabled(s + 0.001, side)) return { x: 0, y: BODY_Y, z: 0, yaw: 0, halfLength: 0, enabled: false };
    // Heart junctions are aligned to the segment grid. Sample the end from inside this segment at the split.
    const end = s + railStep - (track.railEnabled ? 0.0001 : 0);
    const offset = (distance: number) => side * (RAIL_FACE + RAIL_HALF_THICKNESS + (track.roadWiden?.(distance) ?? 0));
    const a = pointAt(s, offset(s));
    const b = pointAt(end, offset(end));
    return {
      x: (a.x + b.x) / 2, y: BODY_Y + (track.multilevel ? level((s + end) / 2) : 0), z: (a.z + b.z) / 2, yaw: Math.atan2(b.x - a.x, b.z - a.z),
      halfLength: Math.hypot(b.x - a.x, b.z - a.z) / 2 + 0.15, enabled: true,
    };
  }

  function buildRails(): void {
    railBase = lap ? 0 : track.start + (track.railEnabled ? 0 : 4);
    for (const [sideIndex, side] of [-1, 1].entries()) {
      const count = lap ? Math.round(lap / railStep) : Math.ceil((track.end - railStep - 4 - railBase) / railStep);
      for (let index = 0; index < count; index++) {
        const s = railBase + index * railStep;
        railSegments[sideIndex].push({ ...railShape(s, side), collider: null });
      }
    }
  }

  function addRail(segment: RailSegment): void {
    segment.collider = world.createCollider(R.ColliderDesc.cuboid(RAIL_HALF_THICKNESS, BODY_Y, segment.halfLength)
      .setTranslation(segment.x, segment.y, segment.z)
      .setRotation(yawQuaternion(segment.yaw))
      .setFriction(0.08).setFrictionCombineRule(R.CoefficientCombineRule.Min)
      .setRestitution(0.1)
      .setCollisionGroups(groups(GROUP_RAIL, GROUP_PLAYER)));
    railHandles.add(segment.collider.handle);
  }

  function removeRail(segment: RailSegment): void {
    if (!segment.collider) return;
    railHandles.delete(segment.collider.handle);
    for (const rig of rigs) rig.touchingRails.delete(segment.collider.handle);
    world.removeCollider(segment.collider, false);
    segment.collider = null;
  }

  /** Keep the rail segments inside the window of every car (their union); drop the rest. */
  function updateRailWindow(distances: number[]): void {
    if (railRevision !== track.revision) {
      railRevision = track.revision;
      activeRails = activeRails.filter(index => {
        const s = railBase + index * railStep;
        const unchanged = railSegments.every((segments, side) => {
          const next = railShape(s, side * 2 - 1);
          const current = segments[index];
          return next.enabled === current.enabled && next.x === current.x && next.z === current.z && next.yaw === current.yaw && next.halfLength === current.halfLength;
        });
        if (!unchanged) for (const side of railSegments) removeRail(side[index]);
        return unchanged;
      });
      lastWindows = '';
    }
    const count = railSegments[0].length;
    // One physical ring even when the cars meet from different laps.
    const centres = lap ? distances.flatMap(distance => {
      const local = ((distance % lap) + lap) % lap;
      return [local - lap, local, local + lap];
    }) : distances;
    // Expand to small groups of segments. Cars that briefly cross a boundary don't churn
    // their Rapier colliders, and overlapping windows are traversed just once.
    const batch = 6;
    const windows = centres.map(distance => [
      Math.max(0, Math.floor((distance - RAIL_WINDOW_BEHIND - railBase) / (railStep * batch)) * batch),
      Math.min(count - 1, Math.ceil((distance + RAIL_WINDOW_AHEAD - railBase) / (railStep * batch)) * batch),
    ]).filter(([first, last]) => first <= last).sort((a, b) => a[0] - b[0]);
    const merged: number[][] = [];
    for (const window of windows) {
      const previous = merged.at(-1);
      if (previous && window[0] <= previous[1] + 1) previous[1] = Math.max(previous[1], window[1]);
      else merged.push(window);
    }
    const key = merged.map(([first, last]) => `${first}:${last}`).join(',');
    if (key === lastWindows) return;
    lastWindows = key;
    const inside = (index: number) => merged.some(([first, last]) => index >= first && index <= last);
    const kept: number[] = [];
    for (const index of activeRails) {
      if (inside(index)) kept.push(index);
      else for (const side of railSegments) removeRail(side[index]);
    }
    const wanted: number[] = [];
    for (const [first, last] of merged) for (let index = first; index <= last; index++) wanted.push(index);
    const active = new Set(kept);
    for (const index of wanted) {
      if (active.has(index)) continue;
      active.add(index);
      for (let side = 0; side < railSegments.length; side++) {
        const segment = railSegments[side][index];
        if (railRevision !== undefined && railRevision > 0) Object.assign(segment, railShape(railBase + index * railStep, side * 2 - 1));
        if (segment.enabled) addRail(segment);
      }
    }
    activeRails = [...active].sort((a, b) => a - b);
  }

  /** R357: one fixed box per wagon (or cut of coupled wagons) on the road, along the chord between its ends. */
  function buildObstacles(): void {
    for (const wagon of ROAD_OBSTACLES) {
      if (wagon.end < track.start || wagon.start > track.end) continue;
      const a = pointAt(wagon.start, wagon.lateral);
      const b = pointAt(wagon.end, wagon.lateral);
      const collider = world.createCollider(R.ColliderDesc.cuboid(wagon.box ? wagon.box.width / 2 : wagon.halfWidth, BODY_Y, wagon.box ? wagon.box.length / 2 : Math.hypot(b.x - a.x, b.z - a.z) / 2)
        .setTranslation((a.x + b.x) / 2, BODY_Y, (a.z + b.z) / 2)
        .setRotation(yawQuaternion(Math.atan2(b.x - a.x, b.z - a.z) + (wagon.box?.angle ?? 0)))
        .setFriction(0.08).setFrictionCombineRule(R.CoefficientCombineRule.Min)
        .setRestitution(0.1)
        .setCollisionGroups(groups(GROUP_OBSTACLE, GROUP_PLAYER)));
      obstacleByHandle.set(collider.handle, wagon);
    }
  }

  /** World point at distance s and right-positive lateral offset. */
  function pointAt(s: number, lateral: number): { x: number; z: number; heading: number } {
    track.sampleInto(s, flat);
    return { x: flat.x - Math.cos(flat.heading) * lateral, z: flat.z + Math.sin(flat.heading) * lateral, heading: flat.heading };
  }

  function carGroups(rig: CarRig): number {
    // A respawn ghost, or a car rolling back out of a loop (R427), passes through traffic and the other cars.
    return groups(GROUP_PLAYER | GROUP_CAR, rig.ghost > 0 ? GROUP_RAIL : GROUP_RAIL | GROUP_TRAFFIC | GROUP_CAR | GROUP_OBSTACLE);
  }

  function rigAt(index: number): CarRig {
    while (rigs.length <= index) rigs.push(createRig(rigs.length));
    return rigs[index];
  }

  function createCar(rig: CarRig, state: GameState): void {
    if (rig.body) {
      if (rig.collider) rigByCollider.delete(rig.collider.handle);
      world.removeRigidBody(rig.body);
    }
    rig.handling = getHandling(state.car.id);
    const half = state.car.length / 2;
    rig.body = world.createRigidBody(R.RigidBodyDesc.dynamic()
      .setTranslation(0, BODY_Y, 0)
      .enabledTranslations(true, false, true)
      .enabledRotations(false, true, false)
      .setCcdEnabled(true)
      .setCanSleep(false));
    rig.halfLength = half;
    rig.appliedWidth = 1;
    rig.collider = world.createCollider(R.ColliderDesc.roundCuboid(PLAYER_HALF_WIDTH - PLAYER_ROUND, 0.45, half - PLAYER_ROUND, PLAYER_ROUND)
      .setMass(rig.handling.mass)
      .setFriction(0.08).setFrictionCombineRule(R.CoefficientCombineRule.Min)
      .setRestitution(0.1)
      .setCollisionGroups(carGroups(rig))
      .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS), rig.body);
    rigByCollider.set(rig.collider.handle, rig);
  }

  /** Remove the cars past `count` (a duel model reused for fewer cars). */
  function dropRigs(count: number): void {
    while (rigs.length > count) {
      const rig = rigs.pop()!;
      if (rig.collider) rigByCollider.delete(rig.collider.handle);
      if (rig.body) world.removeRigidBody(rig.body);
    }
  }

  /** One body per logical car (the pool off): rebuilt when the car list changes; true when it was. */
  function syncTrafficBodies(traffic: TrafficState): boolean {
    if (trafficBodies.length === traffic.cars.length && trafficBodies.every((entry, index) => entry.car === traffic.cars[index])) return false;
    for (const entry of trafficBodies) world.removeRigidBody(entry.body);
    trafficByHandle.clear();
    trafficBodies = traffic.cars.map(car => {
      const trafficBody = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, BODY_Y, -1000 - car.index * 10));
      const trafficCollider = world.createCollider(R.ColliderDesc.cuboid(trafficHalfWidth(car), BODY_Y, car.length / 2)
        .setFriction(0.08).setFrictionCombineRule(R.CoefficientCombineRule.Min)
        .setRestitution(0.1)
        .setCollisionGroups(groups(GROUP_TRAFFIC, GROUP_PLAYER)), trafficBody);
      const entry: TrafficBody = { body: trafficBody, collider: trafficCollider, car, filter: GROUP_PLAYER };
      trafficByHandle.set(trafficCollider.handle, entry);
      return entry;
    });
    return true;
  }

  function placeTraffic(teleportAll: boolean): void {
    for (const entry of trafficBodies) {
      syncFilter(entry, entry.car);
      poseTraffic(entry.body, entry.car, teleportAll || !!entry.car.respawned);
    }
  }

  /** The traffic's bodies for this step: the pool's bubble, or one body per car (TRAFFIC_POOL.enabled off). */
  function updateTrafficBodies(traffic: TrafficState, states: GameState[], dt: number, reset: boolean): void {
    syncTrafficMode(traffic);
    if (pool) {
      const start = now();
      if (reset) pool.releaseAll();
      pool.step(traffic, states, reset ? 0 : dt, reset);
      linkPool();
      pool.noteManagement(now() - start);
    } else if (!TRAFFIC_POOL.enabled) {
      const rebuilt = syncTrafficBodies(traffic);
      placeTraffic(reset || rebuilt);
    }
  }

  function placeCar(rig: CarRig, distance: number, lateral: number, yawOffset: number, speed: number, courseOffset = 0): void {
    rig.sideVelocity = 0;
    rig.heldSteer = 0;
    if (!rig.body) return;
    const point = pointAt(distance, lateral);
    const yaw = point.heading - yawOffset;
    const course = point.heading - courseOffset;
    rig.body.setTranslation({ x: point.x, y: BODY_Y + (track.multilevel ? level(distance) : 0), z: point.z }, true);
    rig.body.setRotation(yawQuaternion(yaw), true);
    rig.body.setLinvel({ x: Math.sin(course) * speed, y: 0, z: Math.cos(course) * speed }, true);
    rig.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }

  function recoveryPose(state: GameState, lanes: number[], traffic: TrafficState, others: GameState[], recovery: RivalRecovery) {
    const minimumSpeed = 90;
    const horizon = GHOST_TIME + 0.2;
    const travel = Math.max(state.speed, minimumSpeed) / 3.6 * horizon + 6;
    const forwardLanes = lanes.filter(lane => !recovery.oncoming.some(oncoming => Math.abs(oncoming - lane) < 0.01));
    const candidates = forwardLanes.length ? forwardLanes : lanes;
    const crosses = (from: number, to: number, clearance: number) => Math.min(from, to) <= clearance && Math.max(from, to) >= -clearance;
    const limit = Math.min(recovery.limit, state.distance + RIVAL_ESCAPE_RANGE);
    for (let distance = state.distance; distance <= limit; distance += RIVAL_ESCAPE_STEP) {
      for (const lateral of candidates) {
        if (obstacleBetween(distance - 8, distance + travel, lateral, PLAYER_HALF_WIDTH, 0.45)) continue;
        const blocked = traffic.cars.some(car => {
          const across = car.lateral - lateral;
          const target = car.change ? LANES[car.lane] - lateral : across + trafficLateralVelocity(car) * horizon;
          const sideClearance = PLAYER_HALF_WIDTH + trafficHalfWidth(car) + 0.55
            + (car.wreck ? car.length * 0.5 * Math.abs(Math.sin(car.wreck.yaw)) : 0);
          if (!crosses(across, target, sideClearance)) return false;
          const gap = car.distance - distance;
          return crosses(gap, gap + trafficVelocity(car) * horizon - travel, (state.car.length + car.length) / 2 + 10);
        }) || others.some(other => {
          if (Math.abs(other.lateral - lateral) >= 2.7) return false;
          const gap = other.distance - distance;
          const along = other.speed / 3.6 * Math.cos(other.slip - other.yawOffset);
          return crosses(gap, gap + along * horizon - travel, (state.car.length + other.car.length) / 2 + 10);
        });
        if (!blocked) return { distance, lateral, minimumSpeed };
      }
    }
    return null;
  }

  function respawn(rig: CarRig, state: GameState, traffic: TrafficState, events: GameEvent[], others: GameState[], recovery?: RivalRecovery): void {
    // Nearest lane with no traffic (and no other duel car) within ±30 m, and no wagon within 12 m behind … 40 m ahead
    // (R357: never back on the road inside or just short of one).
    const lanes = [...LANES].sort((a, b) => Math.abs(a - state.lateral) - Math.abs(b - state.lateral));
    const blocked = (lane: number) => traffic.cars.some(car => Math.abs(car.distance - state.distance) < 30 && Math.abs(car.lateral - lane) < 2.5)
      || others.some(other => Math.abs(other.distance - state.distance) < 30 && Math.abs(other.lateral - lane) < 2.5)
      || obstacleBetween(state.distance - 12, state.distance + 40, lane, PLAYER_HALF_WIDTH, 0.25) !== null;
    const pose = recovery ? recoveryPose(state, lanes, traffic, others, recovery)
      : { distance: state.distance, lateral: lanes.find(lane => !blocked(lane)) ?? lanes[0], minimumSpeed: 60 };
    if (!pose) {
      rig.recoveryRetry = 0.25;
      return;
    }
    const speed = Math.max(state.speed, pose.minimumSpeed);
    placeCar(rig, pose.distance, pose.lateral, 0, speed / 3.6);
    resetAir(state.air);
    state.airHeight = state.airRoll = 0;
    clearBackSpin(state);
    leaveLoop(rig, state);
    resetDirector(rig.director);
    haunt(rig);
    rig.spin = rig.spinApplied = rig.shoveX = rig.shoveZ = 0;
    rig.touchingRails.clear();
    rig.touchingObstacles.clear();
    rig.stuckTime = rig.stalledTime = rig.reversedTime = rig.recoveryRetry = 0;
    rig.respawns++;
    // Back on four wheels (and full width) after a respawn.
    resetTwoWheel(state.twoWheel);
    applyWidth(rig, 1);
    state.speed = speed;
    state.distance = pose.distance;
    state.lateral = pose.lateral;
    state.slip = 0;
    state.yawOffset = 0;
    state.steering = 0;
    state.railContact = false;
    if (recovery) {
      state.gear = 1;
      while (state.gear < state.car.gears && speed >= state.car.shiftSpeeds[state.gear - 1]) state.gear++;
      state.rpm = getRpm(state);
      state.scraping = false;
      state.carScrape = undefined;
    }
    events.push({ type: 'respawn', message: 'DE VOLTA À PISTA' });
  }

  /**
   * Two-wheel driving narrows the collider progressively with the lean (length unchanged). Widening back between
   * cars is resolved by the solver like any contact: no teleport, and a touch counts by the usual rules.
   */
  function applyWidth(rig: CarRig, share: number): void {
    if (!rig.collider || Math.abs(share - rig.appliedWidth) < 0.002) return;
    rig.appliedWidth = share;
    rig.collider.setHalfExtents({ x: PLAYER_HALF_WIDTH * share - PLAYER_ROUND, y: 0.45, z: rig.halfLength - PLAYER_ROUND });
  }

  /** Planar velocity without the arcade side-step and a hit's shove, so the course (and β) stay the vehicle's own. */
  function travelVelocity(rig: CarRig, yaw: number): { x: number; z: number } {
    const velocity = rig.body!.linvel();
    return { x: velocity.x + rig.sideVelocity * Math.cos(yaw) - rig.shoveX, z: velocity.z - rig.sideVelocity * Math.sin(yaw) - rig.shoveZ };
  }

  function readTelemetry(rig: CarRig, state: GameState, ceiling = topSpeed(state) + 5): number {
    const translation = rig.body!.translation();
    const rotation = rig.body!.rotation();
    const yaw = 2 * Math.atan2(rotation.y, rotation.w);
    const velocity = travelVelocity(rig, yaw);
    const speed = Math.hypot(velocity.x, velocity.z);
    const course = speed > 0.5 ? Math.atan2(velocity.x, velocity.z) : yaw;
    const previous = state.distance;
    const projection = track.project(translation.x, translation.z, state.distance);
    track.sampleInto(projection.distance, flat);
    state.distance = projection.distance;
    state.lateral = projection.lateral;
    state.speed = Math.min(speed * 3.6, ceiling);
    state.slip = wrap(course - yaw);
    rig.lastBeta = state.slip;
    state.yawOffset = wrap(flat.heading - yaw);
    rig.lastCourseOffset = wrap(flat.heading - course);
    state.offRoad = Math.abs(state.lateral) > COMMON.offRoadLateral + (track.roadWiden?.(state.distance) ?? 0);
    state.driftPhase = rig.director.phase;
    return Math.max(0, state.distance - previous);
  }

  function pushLeanEvents(events: GameEvent[], lean: TwoWheelEvent[], twoWheel: TwoWheelState): void {
    const side = twoWheel.side || twoWheel.lastSide;
    // `severity` of a landing is its strength (renderer kick, vibration); a fall lands at full strength.
    for (const type of lean) events.push({ type, value: side, message: type === 'two-wheel-start' ? 'TWO-WHEEL DRIVING' : undefined, severity: type === 'two-wheel-land' ? twoWheel.landing : undefined });
  }

  function resetCar(rig: CarRig, state: GameState, courseOffset = 0): void {
    createCar(rig, state);
    resetDirector(rig.director);
    rig.touchingRails.clear();
    state.railContact = false;
    // R357: a new body touches no wagon (a contact left from before the reset would keep the car "scraping").
    rig.touchingObstacles.clear();
    rig.obstacleHit = null;
    rig.wasTouchingObstacle = false;
    rig.ghost = 0;
    rig.stuckTime = rig.stalledTime = rig.reversedTime = rig.recoveryRetry = 0;
    rig.collider!.setCollisionGroups(carGroups(rig));
    rig.start = null;
    rig.trafficHit = null;
    rig.carHit = null;
    rig.spin = rig.spinApplied = rig.shoveX = rig.shoveZ = 0;
    leaveLoop(rig, state);
    rig.boost = null;
    // A new race or car starts flat on four wheels.
    resetTwoWheel(state.twoWheel, false);
    resetAir(state.air);
    state.airHeight = state.airRoll = 0;
    clearBackSpin(state);
    placeCar(rig, state.distance, state.lateral, state.yawOffset, state.speed / 3.6, courseOffset);
  }

  /** Nobody hits this car for a moment. */
  function haunt(rig: CarRig): void {
    const solid = rig.ghost <= 0;
    rig.ghost = GHOST_TIME;
    if (solid) rig.collider?.setCollisionGroups(carGroups(rig));
  }

  function leaveLoop(rig: CarRig, state: GameState): void {
    rig.ride = null;
    state.rollingBack = false;
  }

  function enterLoop(rig: CarRig, state: GameState, loop: LoopSpan): void {
    rig.ride = { loop, speed: Math.max(0, state.speed / 3.6 * Math.cos(rig.lastCourseOffset)), back: false, across: 0 };
    rig.boost = null;
    resetDirector(rig.director);
    resetTwoWheel(state.twoWheel, false);
    applyWidth(rig, 1);
    resetAir(state.air);
    state.airHeight = state.airRoll = 0;
    rig.spin = rig.spinApplied = rig.shoveX = rig.shoveZ = rig.sideVelocity = 0;
  }

  /** R427: one step on the way round: gravity along the road, the engine, and the wheel moving the car across it. */
  function rideLoop(rig: CarRig, ride: LoopRide, state: GameState, start: StepStart, brake: number): void {
    const { input, dt, events } = start, body = rig.body!, { loop } = ride;
    const lap = track.raceLap, along = (lap ? state.distance - Math.floor(state.distance / lap) * lap : state.distance) - loop.start;
    if (state.drifting) {
      const banked = bankDrift(state);
      if (banked) events.push(banked);
    }
    smoothSteering(state, input, dt, COMMON.steerRateGrip, COMMON.steerRateDrift);
    stepDraft(state, 0, dt);
    if (!ride.back) {
      const { angle } = loop.profile(along);
      state.speed = Math.max(0, ride.speed) * 3.6;
      integrateSpeed(state, input, dt, {
        accelScale: RIDE.engine, shoulderLoss: rig.touchingRails.size ? 11 : 0,
        gradeAccel: -(RIDE.gravity * Math.sin(angle) + RIDE.brake * clamp(brake, 0, 1)) * 3.6,
      });
      ride.speed = state.speed / 3.6;
      if (angle < Math.PI && ride.speed < Math.max(1, holdSpeed(loop, angle))) {
        ride.back = state.rollingBack = true;
        ride.speed = -0.01;
        events.push({ type: 'rolled-back', message: 'FALTOU VELOCIDADE', value: loopKmh(loop) });
      } else if (along >= loop.end - loop.start - ride.speed * dt) {
        leaveLoop(rig, state);
        events.push({ type: 'looped' });
      }
    } else if (rollBack(ride, along, dt)) {
      // Back on the run-up: the booster in the road lights up and the car goes again.
      leaveLoop(rig, state);
      rig.boost = loop;
      ride.speed = 0;
    }
    if (ride.back) {
      // It comes down against the race: the others go through it, or both would lose the loop again.
      haunt(rig);
      state.speed = Math.abs(ride.speed) * 3.6;
      state.gear = 1;
      state.rpm = getRpm(state);
    }
    const heading = track.heading(state.distance), rotation = body.rotation(), yaw = 2 * Math.atan2(rotation.y, rotation.w);
    const across = state.steering * RIDE.across * Math.min(1, Math.abs(ride.speed) / 22);
    ride.across += (across - ride.across) * (1 - Math.exp(-RIDE.acrossRate * dt));
    const x = Math.sin(heading), z = Math.cos(heading);
    rig.before = { x: x * ride.speed - z * ride.across, z: z * ride.speed + x * ride.across };
    rig.sideVelocity = rig.spinApplied = 0;
    rig.heldSteer = state.steering;
    body.setLinvel({ x: rig.before.x, y: 0, z: rig.before.z }, true);
    body.setAngvel({ x: 0, y: wrap(heading - 0.09 * state.steering - yaw) * RIDE.align, z: 0 }, true);
  }

  /** The booster on the run-up of a loop the car has just failed (m/s²), with the gear that goes with the speed. */
  function boostOf(rig: CarRig, state: GameState, input: GameInput): number {
    const loop = rig.boost;
    if (!loop || input.throttle < 0.3) return 0;
    const near = loopNear(track, state.distance, RIDE.backOff + 30);
    if (near?.loop !== loop || state.speed >= loopKmh(loop) * RIDE.boostTo) { if (near?.loop !== loop) rig.boost = null; return 0; }
    while (state.gear < state.car.gears && state.speed >= state.car.shiftSpeeds[state.gear - 1]) state.gear++;
    state.shiftCut = 0;
    haunt(rig);
    return RIDE.boost;
  }

  /** R428: a car in the gap goes back on the road where it starts again. */
  function climbOut(rig: CarRig, state: GameState, traffic: TrafficState, events: GameEvent[], others: GameState[], recovery?: RivalRecovery): void {
    const hole = gapNear(track, state.distance, 4)?.gap;
    const lap = track.lapLength ?? track.raceLap;
    if (hole) state.distance = (lap ? Math.floor(state.distance / lap) * lap : 0) + hole.end + FALL.beyond;
    state.speed = FALL.kmh;
    respawn(rig, state, traffic, events, others, recovery);
  }

  /** Before the solver: rules, steering, engine, slipstream and the director's commands as velocities. */
  function preStep(rig: CarRig, state: GameState, rawInput: GameInput, dt: number, traffic: TrafficState, wakes: WakeSource[]): boolean {
    rig.trafficHit = null;
    rig.carHit = null;
    rig.obstacleHit = null;
    const near = rig.ride ? null : loopNear(track, state.distance), entering = !!near;
    if (entering) enterLoop(rig, state, near.loop);
    // On a road that stands up the brake only brakes: no pedal and no gear throws the car sideways.
    if (rig.ride) state.driftEntryWindow = state.flickEntryWindow = 0;
    const start = beginStep(state, rig.ride ? { ...rawInput, brake: 0, handbrake: false } : rawInput, dt);
    rig.start = start;
    if (!start) return false;
    if (entering) start.events.push({ type: 'loop' });
    if (rig.ride) { rideLoop(rig, rig.ride, state, start, rawInput.brake); return true; }
    const { input, events } = start;
    const body = rig.body!;
    smoothSteering(state, input, start.dt, COMMON.steerRateGrip, COMMON.steerRateDrift);

    // Slipstream (R208): tucked in behind traffic or the other duel car.
    stepDraft(state, bestWake(state, traffic.cars, wakes), start.dt);

    // R418: past the lip of a jump the car leaves the ground: less grip and hardly any brake until it lands. R421: and it
    // rolls on its own, unless a wall is in the way.
    const flight = stepAir(state.air, start.dt, state.speed / 3.6 * Math.cos(rig.lastCourseOffset), state.distance, {
      grade: track.grade, gap: track.gaps?.length ? distance => gapNear(track, distance) !== null : undefined, level: rig.touchingRails.size > 0, steer: Math.abs(state.steering) > 0.12 ? state.steering : 0,
      held: loopNear(track, state.distance, 70) !== null || widthScale(state.twoWheel) < 1 || !state.drifting && Math.abs(track.curvature(state.distance)) * (state.speed / 3.6) ** 2 > JUMP.leaning,
    });
    if (state.air.falling && !rig.falling) events.push({ type: 'gap-fall', message: 'FALTOU VELOCIDADE' });
    rig.falling = state.air.falling;
    if (flight) events.push({ type: flight, severity: flight === 'land' ? state.air.impact : undefined, value: flight === 'land' ? state.air.flips : undefined });
    // A low flight is lifted a little while the car lies on its side, so the body never cuts into the road.
    state.airHeight = state.air.roll ? Math.max(state.air.height, -rollClearance(state.air.roll)) : state.air.height;
    state.airRoll = state.air.roll;
    const flying = state.air.airborne;

    // Longitudinal: engine, gearbox, drag and brakes from the rules, on the measured planar speed.
    integrateSpeed(state, input, start.dt, {
      ...(flying ? { brakeScale: JUMP.brake } : backTapping(state) ? { brakeScale: BACK_SPIN.brake } : {}),
      shoulderLoss: (state.offRoad ? COMMON.offRoadLoss : 0) + (rig.touchingRails.size ? 11 * smoothstep(6, 55, state.speed / 3.6) : 0),
      driftEngineScale: COMMON.driftEngineScale,
      driftLoss: COMMON.driftDrag + (rig.director.phase !== 'entry' ? 0 : state.driftEntryKind === 'brake' || state.driftEntryKind === 'button' ? COMMON.driftBite : COMMON.flickBite)
        + COMMON.driftWall * smoothstep(COMMON.driftWallFrom, COMMON.driftWallFull, state.speed / Math.max(1, topSpeed(state))),
      gradeAccel: (GRADE_SHARE ? -9.81 * 3.6 * GRADE_SHARE * track.grade(state.distance) : 0) + boostOf(rig, state, input) * 3.6,
    });
    // R428: a car that fell short meets the broken edge of the far deck, and goes no farther.
    if (state.air.falling && gapNear(track, state.distance + rig.halfLength + 0.4) === null) {
      if (state.speed > 20) events.push(...collide(state, 'wall', 1));
      state.speed = 0;
    }
    const speed = state.speed / 3.6;

    // Body and travel direction.
    const rotation = body.rotation();
    const yaw = 2 * Math.atan2(rotation.y, rotation.w);
    const velocity = travelVelocity(rig, yaw);
    const measured = Math.hypot(velocity.x, velocity.z);
    let course = measured > 0.5 ? Math.atan2(velocity.x, velocity.z) : yaw;
    // The director sees its own yaw rate, without the spin a hit added last step (R338).
    let yawRate = -body.angvel().y - rig.spinApplied;
    const command = stepDirector(rig.director, rig.handling, {
      dt: start.dt, speed, beta: wrap(course - yaw), yawRate, courseOffset: rig.lastCourseOffset,
      curvatureAhead: track.curvature(state.distance + COMMON.curvatureLookAhead * speed),
      lateral: state.lateral, edgeExtra: track.roadWiden?.(state.distance), steering: state.steering, wheel: input.steer, throttle: input.throttle, brake: input.brake,
      drifting: state.drifting, driftDirection: state.driftDirection, entryKind: state.driftEntryKind,
      gripScale: (state.perf?.grip ?? 1) * (flying ? JUMP.grip : 1),
      spin: state.backSpin, spinHeld: state.backSpinHeld > 0, holdsBend: state.rules !== 'ai', backing: backTapping(state),
    });
    if (state.backSpin && command.spun) endBackSpin(state, events);
    const scrubbed = Math.max(0, speed - command.scrub * start.dt);
    if (scrubbed !== speed) state.speed = scrubbed * 3.6;
    const fastest = rig.director.phase === 'spin' ? COMMON.spinYawRate : Math.max(COMMON.maxYawRate, Math.abs(yawRate) - COMMON.spinYawAccel * start.dt);
    yawRate = clamp(yawRate + command.yawImpulse + command.yawAccel * start.dt, -fastest, fastest);
    // Right-positive rates turn the (left-positive) Three.js yaw the other way.
    course -= command.courseRate * start.dt;
    if (scrubbed < 0.5) course = yaw - yawRate * start.dt;
    // Arcade side-step: high-passed wheel → sideways velocity along the body's right (grip only).
    rig.heldSteer += (state.steering - rig.heldSteer) * (1 - Math.exp(-COMMON.sideStepRelax * start.dt));
    const sideAuthority = (1 - rig.director.lambda) * smoothstep(8, 28, speed) * (state.collisionCooldown > 0 ? 0 : 1);
    const sideTarget = clamp((state.steering - rig.heldSteer) * COMMON.sideStepGain, -1, 1) * COMMON.sideStepMax * sideAuthority;
    rig.sideVelocity += (sideTarget - rig.sideVelocity) * (1 - Math.exp(-COMMON.sideStepRate * start.dt));
    const sideX = -Math.cos(yaw) * rig.sideVelocity;
    const sideZ = Math.sin(yaw) * rig.sideVelocity;
    // R338: a hit's spin and shove on top, fading fast.
    const spin = rig.spin;
    rig.spinApplied = spin;
    rig.spin = Math.abs(spin) < 1e-4 ? 0 : spin * Math.exp(-start.dt / HIT_REACTION.spin.decay);
    const shove = Math.exp(-start.dt / HIT_REACTION.shove.decay);
    rig.shoveX = Math.abs(rig.shoveX) < 1e-4 ? 0 : rig.shoveX * shove;
    rig.shoveZ = Math.abs(rig.shoveZ) < 1e-4 ? 0 : rig.shoveZ * shove;
    rig.before = { x: Math.sin(course) * scrubbed + sideX + rig.shoveX, z: Math.cos(course) * scrubbed + sideZ + rig.shoveZ };
    body.setLinvel({ x: rig.before.x, y: 0, z: rig.before.z }, true);
    body.setAngvel({ x: 0, y: -(yawRate + spin), z: 0 }, true);
    return true;
  }

  /** The solver's contacts, sorted to the cars: rails touched, traffic hit, the other car hit. */
  function drainContacts(dt: number): void {
    for (const [key, contact] of carPairs) {
      contact.cooldown = Math.max(0, contact.cooldown - dt);
      contact.started = false;
      if (!contact.touching && contact.cooldown === 0) carPairs.delete(key);
    }
    queue.drainCollisionEvents((first, second, started) => {
      const one = rigByCollider.get(first);
      const two = rigByCollider.get(second);
      if (one && two) {
        if (retired.has(one.index) || retired.has(two.index)) return;
        const pair: [CarRig, CarRig] = one.index < two.index ? [one, two] : [two, one];
        const key = `${pair[0].index}:${pair[1].index}`;
        const contact = carPairs.get(key);
        if (contact) {
          contact.touching = started;
          contact.started = started;
        } else if (started) carPairs.set(key, { pair, touching: true, started: true, cooldown: 0 });
        return;
      }
      const rig = one ?? two;
      if (!rig) return;
      const other = one ? second : first;
      if (railHandles.has(other)) {
        if (started) rig.touchingRails.add(other); else rig.touchingRails.delete(other);
      } else if (obstacleByHandle.has(other)) {
        if (started) { rig.touchingObstacles.add(other); rig.obstacleHit = obstacleByHandle.get(other)!; } else rig.touchingObstacles.delete(other);
      } else if (started && poolBodies.has(other)) {
        const entity = poolBodies.get(other)!.entity;
        if (entity?.car && pool) {
          pool.hit(entity);
          rig.trafficHit = { body: entity.handle.body, collider: entity.handle.collider, car: entity.car };
          if (rig.index === 0) playerTrafficContacts.add(entity.car.index);
        }
      } else if (started && trafficByHandle.has(other)) {
        rig.trafficHit = trafficByHandle.get(other)!;
        if (rig.index === 0) playerTrafficContacts.add(rig.trafficHit.car.index);
      }
    });
  }

  /** Resolve the tangential speed once, using the pre-contact approach and the solver's outgoing speed. */
  function railReaction(rig: CarRig, state: GameState, side: number, outgoing: number, entering: boolean, events: GameEvent[]): number {
    if (rig.ghost > 0) return outgoing;
    track.sampleInto(state.distance, flat);
    const { before } = rig;
    const speed = Math.hypot(before.x, before.z);
    if (speed < 2.5) return outgoing;
    const approach = Math.max(0, (before.x * -Math.cos(flat.heading) + before.z * Math.sin(flat.heading)) * side);
    const glancing = approach < Math.max(1.8, 0.025 * speed);
    const dt = rig.start!.dt;
    if (!entering) return Math.min(outgoing, Math.max(0, speed - (2 + Math.min(6.5, speed * 0.062) + Math.min(2.5, approach * 0.35)) * dt));
    if (glancing) return Math.min(outgoing, speed * 0.97);
    const severity = clamp(0.30 + approach / 14 + approach / speed * 0.72, 0.35, 1.6);
    const tangent = Math.sqrt(Math.max(0, speed * speed - approach * approach));
    const resolved = Math.min(outgoing, tangent * (1 - Math.min(0.5, 0.085 + severity * 0.235)));
    const contact = { right: side, forward: clamp(side * state.yawOffset * 2.5, -0.8, 0.8) };
    state.speed = speed * 3.6;
    for (const event of collide(state, 'wall', severity, undefined, resolved * 3.6)) events.push({ ...event, contact });
    return resolved;
  }

  function localContact(body: RigidBody, x: number, z: number): { right: number; forward: number } {
    const position = body.translation();
    const rotation = body.rotation();
    const yaw = 2 * Math.atan2(rotation.y, rotation.w);
    const dx = x - position.x, dz = z - position.z;
    const length = Math.hypot(dx, dz) || 1;
    return { right: (-dx * Math.cos(yaw) + dz * Math.sin(yaw)) / length, forward: (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / length };
  }

  /** After the solver: impacts, collision rules, telemetry, the safety net and the rules after motion. */
  function postStep(rig: CarRig, state: GameState, traffic: TrafficState, others: GameState[], recovery?: RivalRecovery): GameEvent[] {
    const start = rig.start;
    if (!start) return [];
    const { input, events } = start;
    const body = rig.body!;
    const before = rig.before;
    const wasTouching = rig.wasTouching;
    const position = body.translation();
    const after = body.linvel();
    const speedAfter = Math.hypot(after.x, after.z);
    state.speed = speedAfter * 3.6;
    if (rig.touchingRails.size) state.speed = 3.6 * railReaction(rig, state, Math.sign(state.lateral) || 1, speedAfter, !wasTouching, events);
    const wagon = rig.obstacleHit;
    if (wagon && !rig.wasTouchingObstacle) {
      // R357: a wagon on the road. Its end, head-on (the car's centre still short of it or past it), or its side.
      track.sampleInto(state.distance, flat);
      const forwardX = Math.sin(flat.heading), forwardZ = Math.cos(flat.heading);
      const rightX = -Math.cos(flat.heading), rightZ = Math.sin(flat.heading);
      const along = before.x * forwardX + before.z * forwardZ;
      const across = before.x * rightX + before.z * rightZ;
      const short = state.distance < wagon.start - rig.halfLength * 0.4, past = state.distance > wagon.end + rig.halfLength * 0.4;
      const offset = state.lateral - wagon.lateral;
      const side = Math.sign(offset) || 1;
      const approach = short ? Math.max(0, along) : past ? Math.max(0, -along) : Math.max(0, -across * side);
      const beforeSpeed = Math.hypot(before.x, before.z);
      if (approach >= SCRAPE_SPEED && approach >= SCRAPE_ANGLE * beforeSpeed) {
        const end = short || past;
        const contact = end ? { right: clamp(-offset / 1.2, -1, 1), forward: short ? 1 : -1 } : { right: -side, forward: 0 };
        const clock = hasRaceClock(state.rules);
        const label = wagon.kind === 'divider' ? 'DIVISÓRIA' : 'VAGÃO';
        for (const event of collide(state, 'wall', clamp(approach / 7, 0.35, 1.6))) {
          events.push({ ...event, message: clock ? `${label} · −1s` : label, obstacle: true, contact });
        }
        // A corner of the wagon's end glances the car off to its side and turns it (R338 reaction, right-positive).
        if (end) {
          const { spin: spinLaw, shove: shoveLaw } = HIT_REACTION;
          const lever = clamp(Math.abs(offset) / (wagon.halfWidth + PLAYER_HALF_WIDTH), 0, 1);
          rig.spin = clamp(rig.spin - side * lever * approach * spinLaw.gain * 0.3, -spinLaw.max, spinLaw.max);
          const shove = side * Math.min(shoveLaw.max, approach * shoveLaw.gain * lever);
          rig.shoveX += rightX * shove;
          rig.shoveZ += rightZ * shove;
        }
      }
    }
    state.railContact = rig.touchingRails.size > 0;
    state.scraping = state.railContact || rig.touchingObstacles.size > 0;
    const obstacle = rig.touchingObstacles.size ? obstacleByHandle.get(rig.touchingObstacles.values().next().value!) : undefined;
    state.scrapeSide = obstacle ? Math.sign(obstacle.lateral - state.lateral) || 1
      : state.railContact ? Math.sign(state.lateral) || 1 : undefined;
    if (state.scraping) { rig.sideVelocity = 0; rig.heldSteer = state.steering; }
    const hit = rig.trafficHit;
    if (rig.collider && (rig.index === 0 || !hit && !state.carScrape) && (poolBodies.size || trafficByHandle.size)) {
      const collider = rig.collider;
      world.contactPairsWith(collider, other => {
        const car = poolBodies.get(other.handle)?.entity?.car ?? trafficByHandle.get(other.handle)?.car;
        if (!car) return;
        world.contactPair(collider, other, manifold => {
          if (!manifold.numSolverContacts()) return;
          if (rig.index === 0) playerTrafficContacts.add(car.index);
          if (hit || state.carScrape) return;
          const point = manifold.solverContactPoint(0);
          if (point) state.carScrape = localContact(body, point.x, point.z);
        });
      });
    }
    if (hit) {
      const target = hit.body.translation();
      const offsetX = target.x - position.x;
      const offsetZ = target.z - position.z;
      const length = Math.hypot(offsetX, offsetZ) || 1;
      const normalX = offsetX / length;
      const normalZ = offsetZ / length;
      // The car hit moves at its own pace (a wreck at its wreck's, R338): along the course and across it.
      const point = pointAt(hit.car.distance, hit.car.lateral);
      const forwardX = Math.sin(point.heading), forwardZ = Math.cos(point.heading);
      const rightX = -Math.cos(point.heading), rightZ = Math.sin(point.heading);
      const along = trafficVelocity(hit.car), across = trafficLateralVelocity(hit.car);
      const relativeX = before.x - forwardX * along - rightX * across;
      const relativeZ = before.z - forwardZ * along - rightZ * across;
      const approach = Math.max(0, relativeX * normalX + relativeZ * normalZ);
      // The crash camera (R199) wants the speed going into the hit, before the solver took it away this step.
      const impactSpeed = Math.hypot(before.x, before.z) * 3.6;
      // R338: the player's car in its own frame (right, forward): where the hit is and the lever it has.
      const rotation = body.rotation();
      const yaw = 2 * Math.atan2(rotation.y, rotation.w);
      const carRightX = -Math.cos(yaw), carRightZ = Math.sin(yaw);
      const carForwardX = Math.sin(yaw), carForwardZ = Math.cos(yaw);
      const towardRight = normalX * carRightX + normalZ * carRightZ;
      const towardForward = normalX * carForwardX + normalZ * carForwardZ;
      const contact = { right: towardRight, forward: towardForward };
      state.carScrape = contact;
      const severity = 0.35 + approach / 15;
      const targetSpeed = Math.min(state.speed, impactSpeed * (1 - clamp(0.08 + approach / 105, 0.08, 0.68)));
      for (const event of collide(state, 'traffic', severity, undefined, targetSpeed)) events.push({ ...event, other: hit.car.index, speed: impactSpeed, contact });
      state.speed = targetSpeed;
      // R338: the car hit takes the blow (knocked aside, or thrown, spun and rolled: wreck.ts), at the contact point
      // on its side of the pair (from its centre, in road space).
      const backX = -offsetX, backZ = -offsetZ;
      kickFromImpact(hit.car, {
        relAlong: relativeX * forwardX + relativeZ * forwardZ, relAcross: relativeX * rightX + relativeZ * rightZ,
        nAlong: normalX * forwardX + normalZ * forwardZ, nAcross: normalX * rightX + normalZ * rightZ,
        atAlong: clamp(backX * forwardX + backZ * forwardZ, -hit.car.length / 2, hit.car.length / 2),
        atAcross: clamp(backX * rightX + backZ * rightZ, -trafficHalfWidth(hit.car), trafficHalfWidth(hit.car)),
      });
      // And the player's car its own: an off-centre hit spins it (the force −n at the contact r: torque r × F, a
      // left turn positive), a hit on a side shoves it away sideways.
      const leverRight = clamp(offsetX * carRightX + offsetZ * carRightZ, -PLAYER_HALF_WIDTH, PLAYER_HALF_WIDTH);
      const leverForward = clamp(offsetX * carForwardX + offsetZ * carForwardZ, -rig.halfLength, rig.halfLength);
      const torque = -(leverRight * towardForward - leverForward * towardRight) / Math.max(1, rig.halfLength);
      const { spin: spinLaw, shove: shoveLaw } = HIT_REACTION;
      // Right-positive like the director's rates (a left turn is negative).
      rig.spin = clamp(rig.spin - torque * approach * spinLaw.gain, -spinLaw.max, spinLaw.max);
      const shove = -towardRight * Math.min(shoveLaw.max, approach * shoveLaw.gain);
      rig.shoveX += carRightX * shove;
      rig.shoveZ += carRightZ * shove;
    }
    if (rig.carHit) {
      const { severity, blame, contact } = rig.carHit;
      const beforeKmh = Math.hypot(before.x, before.z) * 3.6;
      const targetSpeed = Math.min(state.speed, beforeKmh * (1 - clamp(severity * (0.045 + 0.155 * blame), 0, 0.32)));
      for (const event of collide(state, 'car', severity, blame, targetSpeed)) events.push({ ...event, speed: beforeKmh, contact });
      state.speed = targetSpeed;
    }
    // Hits while on two wheels: a light one wobbles, a hard one unsettles, a severe one knocks the car down.
    const twoWheel = state.twoWheel;
    for (let i = 0; i < events.length; i++) {
      const event = events[i];
      if (event.type === 'collision') pushLeanEvents(events, twoWheelImpact(twoWheel, event.severity ?? 1), twoWheel);
    }
    // Collisions scale the speed: carry that into the body.
    if (speedAfter > 1e-3 && Math.abs(state.speed / 3.6 - speedAfter) > 1e-6) {
      const scale = state.speed / 3.6 / speedAfter;
      body.setLinvel({ x: after.x * scale, y: 0, z: after.z * scale }, true);
    }

    const ceiling = Math.max(topSpeed(state) + 5, Math.hypot(before.x, before.z) * 3.6);
    const distanceStep = readTelemetry(rig, state, ceiling);
    if (rig.ride) {
      // Rolling back is a speed of its own, not a car turned round.
      const { x, z } = body.linvel();
      rig.ride.speed = x * Math.sin(flat.heading) + z * Math.cos(flat.heading);
      state.speed = Math.abs(rig.ride.speed) * 3.6;
      state.slip = rig.lastBeta = rig.lastCourseOffset = 0;
    }
    const railLimit = RAIL_FACE + (track.roadWiden?.(state.distance) ?? 0);
    const railSide = Math.sign(state.lateral);
    const hasRail = track.railEnabled?.(state.distance, railSide);
    if (hasRail && Math.abs(state.lateral) > railLimit + 0.12) {
      // A rounded body can be driven outside at a seam. Put its whole width back behind the visible rail.
      const lateral = railSide * (railLimit - PLAYER_HALF_WIDTH * rig.appliedWidth - PLAYER_ROUND);
      const point = pointAt(state.distance, lateral);
      const velocity = body.linvel();
      const rightX = -Math.cos(point.heading), rightZ = Math.sin(point.heading);
      const across = Math.max(0, railSide * (velocity.x * rightX + velocity.z * rightZ));
      body.setTranslation({ x: point.x, y: BODY_Y, z: point.z }, true);
      const vx = velocity.x - across * railSide * rightX, vz = velocity.z - across * railSide * rightZ;
      const outgoing = Math.hypot(vx, vz);
      const speed = rig.touchingRails.size ? outgoing : railReaction(rig, state, railSide, outgoing, !wasTouching, events);
      const keep = outgoing > 0 ? speed / outgoing : 0;
      body.setLinvel({ x: vx * keep, y: 0, z: vz * keep }, true);
      state.lateral = lateral;
      state.speed = Math.min(speed * 3.6, ceiling);
      state.railContact = true;
      state.scraping = true;
      state.scrapeSide = railSide;
    }

    // Safety net: stuck, facing backwards or outside the rails puts the car back on a free lane.
    if (rig.ghost > 0) {
      rig.ghost = Math.max(0, rig.ghost - start.dt);
      if (rig.ghost === 0) rig.collider!.setCollisionGroups(carGroups(rig));
    }
    if (rig.ride || rig.boost || state.air.falling) rig.stuckTime = rig.stalledTime = rig.reversedTime = 0;
    rig.stuckTime = !rig.ride && !rig.boost && input.throttle > 0.5 && state.speed < 11 ? rig.stuckTime + start.dt : 0;
    // Oscillating in place can give the body speed and even make it advance on individual ticks.
    // Count the time since it last made a few metres of net progress along the road.
    const watchStall = !rig.ride && !rig.boost && !state.air.falling && input.recoverIfStalled && rig.ghost <= 0 && (recovery !== undefined || state.speed < 9);
    const requiredProgress = recovery ? 3 : 3.5;
    if (!watchStall || rig.stalledTime === 0 || state.distance - rig.stallDistance >= requiredProgress) {
      rig.stallDistance = state.distance;
      rig.stalledTime = 0;
    }
    if (watchStall) rig.stalledTime += start.dt;
    const stallLimit = recovery ? 1.4 : state.scraping ? 3.2 : 5;
    rig.recoveryRetry = Math.max(0, rig.recoveryRetry - start.dt);
    rig.reversedTime = Math.abs(rig.lastCourseOffset) > 110 * Math.PI / 180 && state.speed > 5 || !state.backSpin && Math.abs(state.yawOffset) > 110 * Math.PI / 180 ? rig.reversedTime + start.dt : 0;
    const trapped = !rig.ride && !state.air.falling && (rig.stuckTime > 2 || rig.stalledTime > stallLimit || rig.reversedTime > 1.2 || (hasRail !== false && Math.abs(state.lateral) > railLimit + 1.5));
    if (state.air.falling && (state.air.height < -FALL.depth || state.air.time > FALL.longest)) climbOut(rig, state, traffic, events, others, recovery);
    else if (trapped && rig.recoveryRetry === 0) respawn(rig, state, traffic, events, others, recovery);

    return endStep(state, input, start.dt, distanceStep, events);
  }

  /** Who hit whom: blame and severity from the velocities going into the contact (R204). */
  function resolveCarContact(pair: [CarRig, CarRig], states: GameState[], started: boolean): CarContact | null {
    const [one, two] = pair;
    const a = states[one.index];
    const b = states[two.index];
    if (!a || !b || !one.body || !two.body || !one.start || !two.start) return null;
    const pa = one.body.translation();
    const pb = two.body.translation();
    let x = (pa.x + pb.x) / 2;
    let z = (pa.z + pb.z) / 2;
    if (one.collider && two.collider) {
      world.contactPair(one.collider, two.collider, manifold => {
        const point = manifold.numSolverContacts() > 0 ? manifold.solverContactPoint(0) : null;
        if (point) { x = point.x; z = point.z; }
      });
    }
    // Where each car was touched, in its own frame (R338: the body jolt).
    a.carScrape = localContact(one.body, x, z);
    b.carScrape = localContact(two.body, x, z);
    if (!started) return null;
    track.sampleInto((a.distance + b.distance) / 2, flat);
    const result = contactBlame(
      { vx: one.before.x, vz: one.before.z, distance: a.distance, steer: a.steering },
      { vx: two.before.x, vz: two.before.z, distance: b.distance, steer: b.steering },
      pb.x - pa.x, pb.z - pa.z, flat.heading,
    );
    if (!one.carHit || one.carHit.severity < result.severity) one.carHit = { severity: result.severity, blame: result.blame[0], contact: a.carScrape };
    if (!two.carHit || two.carHit.severity < result.severity) two.carHit = { severity: result.severity, blame: result.blame[1], contact: b.carScrape };
    return { a: one.index, b: two.index, x, z, closing: result.closing, severity: result.severity, blame: result.blame };
  }

  /** One fixed step of every car, the traffic and the solver. */
  function stepAll(states: GameState[], traffic: TrafficState, inputs: GameInput[], dt: number, rivalRecovery?: RivalRecovery): DuelStep {
    const count = states.length;
    const active = retired.size ? states.filter((_, i) => !retired.has(i)) : states;
    const events: GameEvent[][] = states.map(() => []);
    const playerBefore = { distance: states[0].distance, lateral: states[0].lateral };
    for (let i = 0; i < count; i++) if (!rigAt(i).body) resetCar(rigs[i], states[i]);
    let anyRunning = false;
    for (let i = 0; i < count; i++) {
      if (retired.has(i)) continue;
      states[i].carScrape = undefined;
      const wakes = count > 1 ? active.filter(other => other !== states[i]).map(wakeOf) : [];
      if (preStep(rigs[i], states[i], inputs[i], dt, traffic, wakes)) anyRunning = true;
    }
    if (!anyRunning) return { events, contacts: [] };

    // Traffic (kinematic) and near-misses; the solver handles their contacts. In a duel it lives around both cars.
    const span = count > 1 ? { behind: Math.min(...active.map(s => s.distance)), ahead: Math.max(...active.map(s => s.distance)) } : undefined;
    const updateStart = now();
    driven = active;
    const trafficEvents = stepTraffic(traffic, states[0], rigs[0].start?.dt ?? dt, false, span, active);
    pool?.noteUpdate(now() - updateStart);
    updateTrafficBodies(traffic, active, rigs[0].start?.dt ?? dt, false);
    updateRailWindow(active.map(s => s.distance));
    for (let i = 0; i < count; i++) {
      if (retired.has(i)) continue;
      if (track.multilevel) {
        const body = rigs[i].body!, p = body.translation();
        const y = BODY_Y + level(states[i].distance);
        if (Math.abs(p.y - y) > 0.025) body.setTranslation({ x: p.x, y, z: p.z }, true);
      }
      rigs[i].wasTouching = rigs[i].touchingRails.size > 0 || states[i].railContact;
      rigs[i].wasTouchingObstacle = rigs[i].touchingObstacles.size > 0;
    }

    world.step(queue);

    playerTrafficContacts.clear();
    drainContacts(rigs[0].start?.dt ?? dt);
    const contacts: CarContact[] = [];
    for (const pair of carPairs.values()) if (pair.touching) {
      const contact = resolveCarContact(pair.pair, states, pair.started && pair.cooldown === 0);
      if (contact) {
        pair.cooldown = CAR_CONTACT_COOLDOWN;
        contacts.push(contact);
      }
    }
    if (rigs[0].start) rigs[0].start.events.push(...trafficEvents);
    for (let i = 0; i < count; i++) {
      if (retired.has(i)) continue;
      const others = active.filter(other => other !== states[i]);
      events[i] = postStep(rigs[i], states[i], traffic, others, i === 1 ? rivalRecovery : undefined);
    }
    stepAirScrapes(traffic, states[0], playerBefore, PLAYER_HALF_WIDTH * rigs[0].appliedWidth,
      playerTrafficContacts, events[0], rigs[0].ghost <= 0);
    return { events, contacts };
  }

  function resetAll(states: GameState[], traffic: TrafficState, options: { courseOffset?: number }[] = []): void {
    dropRigs(states.length);
    states.forEach((state, index) => resetCar(rigAt(index), state, options[index]?.courseOffset ?? 0));
    driven = states;
    updateTrafficBodies(traffic, states, 0, true);
    carPairs.clear();
    for (const index of retired) rigs[index]?.body?.setEnabled(true);
    retired.clear();
    updateRailWindow(states.map(state => state.distance));
    states.forEach((state, index) => readTelemetry(rigs[index], state));
  }

  /** Put one car back at its state's pose (a teleport), the others untouched. */
  function placeOne(index: number, state: GameState): void {
    clearPairs(index);
    resetCar(rigAt(index), state, 0);
    readTelemetry(rigs[index], state);
  }
  function clearPairs(index: number): void {
    for (const [key, contact] of carPairs) if (contact.pair.some(rig => rig.index === index)) carPairs.delete(key);
  }

  function retire(index: number): void {
    retired.add(index);
    clearPairs(index);
    rigs[index]?.body?.setEnabled(false);
  }

  function debugOf(index: number): PhysicsDebug {
    const rig = rigs[index];
    if (!rig) return { phase: 'grip', beta: 0, targetBeta: 0, lambda: 0, yawRate: 0, courseOffset: 0, ghost: 0, respawns: 0, width: PLAYER_HALF_WIDTH };
    return {
      phase: rig.director.phase, beta: rig.lastBeta, targetBeta: rig.director.targetBeta, lambda: rig.director.lambda,
      yawRate: rig.body ? -rig.body.angvel().y : 0, courseOffset: rig.lastCourseOffset, ghost: rig.ghost, respawns: rig.respawns,
      width: PLAYER_HALF_WIDTH * rig.appliedWidth,
    };
  }

  function trafficPoolReport(logical: number): TrafficPoolReport | null {
    if (!pool) return null;
    return { ...pool.stats(logical), zoneOf: pool.zones(), bodies: world.bodies.len(), colliders: world.colliders.len() };
  }

  return {
    world, stepAll, resetAll, placeOne, retire, debugOf, trafficPoolReport,
    dispose() { pool = null; poolBodies.clear(); queue.free(); world.free(); },
  };
}

/** One driven car (the TIME ATTACK), with the API the game has always used. */
export function createRapierModel(R: Rapier, track: Track = ROSSO_TRACK): PhysicsModel {
  const core = createCarWorld(R, track);
  const one: GameState[] = [];
  const oneInput: GameInput[] = [];
  return {
    world: core.world,
    reset(state, traffic, options = {}) { core.resetAll([state], traffic, [options]); },
    step(state, traffic, input, dt = PHYSICS_STEP) {
      one[0] = state;
      oneInput[0] = input;
      return core.stepAll(one, traffic, oneInput, dt).events[0];
    },
    debug: () => core.debugOf(0),
    trafficPool: logical => core.trafficPoolReport(logical),
    dispose: () => core.dispose(),
  };
}

/** Two driven cars in one world (OUTRUN, R204): car-to-car contact, shared traffic and rails, mutual slipstream. */
export function createDuelModel(R: Rapier, track: Track = ROSSO_TRACK): DuelModel {
  const core = createCarWorld(R, track);
  return {
    world: core.world,
    reset: (states, traffic, options) => core.resetAll(states, traffic, options),
    step: (states, traffic, inputs, dt = PHYSICS_STEP, recovery) => core.stepAll(states, traffic, inputs, dt, recovery),
    place: (index, state) => core.placeOne(index, state),
    retire: index => core.retire(index),
    debug: index => core.debugOf(index),
    trafficPool: logical => core.trafficPoolReport(logical),
    dispose: () => core.dispose(),
  };
}
