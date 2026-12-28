/**
 * Chase-camera rig in the spirit of OutRun 2 and the PS2-era Auto Modellista.
 *
 * The spring acts on the camera's OFFSET from the car, not on its absolute position: a spring on the
 * absolute position would trail tens of metres behind at 350 km/h. The rig is anchored on the direction of
 * travel (blended with the road axis), so during a drift the car rotates inside the frame and shows its flank.
 *
 * Drift cinematic: once a drift is held, the chase cameras swing low and close to the OUTSIDE of the slide,
 * framing the rear three-quarter of the car off-centre with a slight zoom and a Dutch tilt, then glide back
 * when the drift ends. Transfers swing the camera across to the new outside.
 *
 * ALTA, the default, follows a drift another way (R409, and R417, measured frame by frame on the references the
 * player sent): the view stays on the car's path while the body turns inside the frame. It drops low and close, and
 * turns into the bend until the car sits in the lower outside corner, with the horizon almost level.
 */
import * as THREE from 'three';

export interface CameraPreset {
  id: string;
  label: string;
  /** Metres behind the car centre along the anchor direction. */
  distance: number;
  /** Metres above the road. */
  height: number;
  /** NFS Underground-style approach: metres the camera closes in at top speed (subtle). */
  approach: number;
  /** Share of the height lost at top speed (the camera sinks toward the road). */
  sink: number;
  /** Metres of lag per m/s² of longitudinal acceleration (hard throttle pulls back, braking closes in). */
  surge: number;
  /** How much high-speed suspension travel feeds into this camera. */
  rumble: number;
  lookAhead: number;
  lookHeight: number;
  fovMin: number;
  fovMax: number;
  /** Spring natural frequency (rad/s) and damping ratio for the offset. */
  frequency: number;
  damping: number;
  /** Share of the anchor taken from the travel direction (rest from the road axis). */
  travelBlend: number;
  /** Maximum camera roll in radians, applied into the corner/drift. */
  roll: number;
  /**
   * Camera roll in corners (radians at full lateral acceleration): a slight lean of the view into the bend from
   * the road curvature at speed (and a little from the steering), eased by a spring; scaled by the player's
   * setting (off / light / strong).
   */
  cornerRoll: number;
  /** FOV punch on shifts and drift entry, degrees. */
  punch: number;
  /** Mounted on the body (bumper/hood) instead of chasing. */
  mounted?: boolean;
  /** Strength of the drift cinematic (0 = off) for this preset. */
  cinematic: number;
  /** The drift is followed along the car's path, leaning into it (DRIFT_FOLLOW), instead of the cinematic's swing. */
  follow?: boolean;
  /** Share of the bend ahead the aim turns into (needs `roadAheadYaw`). */
  preview?: number;
  /** Share of the road's bank the view leans with, into the bend (BANK_SHARE unless given). */
  bankShare?: number;
}

/**
 * On a banked bend the view leans with the road, toward the inside. Until R409 it leaned the same amount the other
 * way, which made the road look half as steep again and the horizon fall away from the bend.
 */
export const BANK_SHARE = 0.42;

/**
 * The view over a jump (R418): how late it follows (1/s) and the share of the height the lens and its aim take. It looks
 * up as the car climbs and, as it falls, rises over it and looks down on the road coming up; back to normal within
 * 0.3 s of the landing. It never rolls with the car.
 */
export const JUMP_CAM = {
  rate: 9, fallRate: 17, rise: 0.9, look: 0.92,
  /** Vertical speed (m/s) of the full effect, and how fast it comes and goes (1/s). */
  full: 9, tiltRate: 5, backRate: 11,
  /** Climbing: the aim goes up. Falling: the lens goes up and the aim down (m). */
  up: 1.3, over: 1.7, down: 2.9,
} as const;

/**
 * Drift followed along the path (R417). Reference: in half a second the car goes from the middle to the lower outside
 * corner of the frame and stays there, 40 to 45% of the width, seen from low and close, and the horizon stays level.
 */
export const DRIFT_FOLLOW = {
  /** The aim turns into the bend, which sets the car this far to the outside (radians at full slide). */
  turn: 0.36,
  /** Share of the distance and of the height that is left at full slide, and how much lower the aim goes (m). */
  distance: 0.93,
  height: 0.68,
  aim: 0.72,
  /** Lean of the whole view into the slide (radians): at once, after `leanTime` seconds, and how fast it follows (1/s). */
  leanStart: 1 * Math.PI / 180,
  leanFull: 2.5 * Math.PI / 180,
  leanTime: 1.9,
  rate: 5.5,
  /** Share of a strong roll setting that reaches this lean: the reference is already a deep one. */
  strongest: 1.25,
};

/**
 * Drift cinematic framing, applied at full blend. Reference composition: camera low (tail-light height) and
 * close on the outside of the slide, aimed ahead into the corner, so the car fills the lower outside corner of
 * the frame, cut by the screen edge, while the view keeps creeping in for as long as the drift is held.
 */
export const DRIFT_CINEMATIC = {
  /** Seconds a drift must be held before the camera starts to move. */
  delay: 0.3,
  /** Blend rates (1/s): in is slower than out so the move reads as deliberate. */
  rateIn: 2.6,
  rateOut: 3.0,
  /** Small orbit to the outside of the slide (radians); the car's own yaw already shows the outer flank. */
  orbit: 0.06,
  /** Distance (from the car centre) and height multipliers: closer and lower. */
  distanceScale: 0.74,
  heightScale: 0.6,
  /** Extra distance per unit sin(slip), metres: the tail swings toward the camera at big angles. */
  slipClearance: 0.8,
  /** Aim: shorter, nearly level and turned into the corner (radians) so the car sits in the lower outside corner. */
  lookAheadScale: 0.6,
  lookHeight: 1.0,
  lookTurn: 0.34,
  /** FOV zoom-in at full blend, plus a slow creep while the drift lasts (degrees, seconds). */
  zoom: 6,
  creepZoom: 4,
  creepTime: 3.5,
  /** Dutch tilt into the slide (radians). */
  tilt: 0.06,
  /** Slip (radians) that counts as a full-strength drift for the framing. */
  fullSlip: 0.42,
};

/**
 * Speed feel shared by every preset: FOV and approach follow a curve over this speed range (km/h), so the
 * view keeps widening near top speed instead of flattening out; the shake starts at `rumbleStart`.
 */
export const SPEED_FEEL = {
  startKmh: 40,
  fullKmh: 330,
  curve: 1.25,
  rumbleStart: 150,
  rumbleFull: 320,
  /** Hard-acceleration lag clamp (metres). */
  surgeMax: 0.7,
};

/** Every race of every mode starts in the high chase (R399). */
export const DEFAULT_CAMERA = 'high';

/**
 * Corner roll: lateral acceleration (m/s²) that counts as a full lean, the share of steering mixed in, how fast
 * the lean follows (1/s) and the player's setting scales (off, light, strong).
 */
export const CORNER_ROLL = { fullAccel: 24, steering: 0.3, rate: 3.2, levels: [0, 1, 1.8] as const, labels: ['DESLIGADA', 'LEVE', 'FORTE'] as const };
/**
 * Two-wheel driving: the view follows the body's lean a little, never the whole way (radians): ~1° while it
 * tips up, 2° held, +1° at high speed (180→300 km/h), +1° when it struggles: 4° at most.
 */
export const TWO_WHEEL_CAMERA = { roll: 2 * Math.PI / 180, speedRoll: Math.PI / 180, unstableRoll: Math.PI / 180, speedFrom: 180, speedTo: 300 };

/** Two-wheel camera roll (rad, right-positive lean in, view roll out as the rig applies it). */
export function twoWheelRoll(tipped: number, unstable: number, speedKmh: number): number {
  const fast = THREE.MathUtils.smoothstep(speedKmh, TWO_WHEEL_CAMERA.speedFrom, TWO_WHEEL_CAMERA.speedTo);
  return tipped * (TWO_WHEEL_CAMERA.roll + TWO_WHEEL_CAMERA.speedRoll * fast + TWO_WHEEL_CAMERA.unstableRoll * THREE.MathUtils.clamp(unstable, 0, 1));
}

import { content } from '../content/catalog';

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'outrun', label: 'OUTRUN', distance: 5.2, height: 2.0, approach: 0.45, sink: 0.12, surge: 0.05, rumble: 0.022,
    lookAhead: 10, lookHeight: 0.8, fovMin: 60, fovMax: 82, frequency: 9, damping: 1, travelBlend: 0.7, roll: 0, cornerRoll: 0.04, punch: 4, cinematic: 1,
  },
  {
    // Low arcade chase framing: a broad view of the rear centred above the lower edge, with the horizon near 40%.
    id: 'wangan', label: 'WANGAN', distance: 5.23, height: 1.77, approach: 0.06, sink: 0.012, surge: 0.018, rumble: 0.026,
    lookAhead: 18, lookHeight: -0.47, fovMin: 52, fovMax: 54, frequency: 19, damping: 1, travelBlend: 0.92, roll: 0, cornerRoll: 0.009, punch: 1.2, cinematic: 0.08, preview: 0.14,
  },
  {
    id: 'modellista', label: 'MODELLISTA', distance: 4.2, height: 1.4, approach: 0.3, sink: 0.1, surge: 0.045, rumble: 0.02,
    lookAhead: 9, lookHeight: 0.7, fovMin: 62, fovMax: 86, frequency: 7.5, damping: 0.72, travelBlend: 0.75, roll: 0.06, cornerRoll: 0.03, punch: 6, cinematic: 1,
  },
  {
    // R409: at 300 km/h the horizon sits at 46% of the height and the car from 57% to 95%, as measured on the reference.
    id: 'high', label: 'ALTA', distance: 6.2, height: 2.45, approach: 1.4, sink: 0.12, surge: 0.06, rumble: 0.028,
    lookAhead: 14, lookHeight: 0.9, fovMin: 64, fovMax: 80, frequency: 10, damping: 1, travelBlend: 0.75, roll: 0, cornerRoll: 0.05, punch: 1.2, cinematic: 0, follow: true, preview: 0.3, bankShare: 0.25,
  },
  {
    // The high view ALTA had until R409: further back and up, the car smaller and more road in sight.
    id: 'high-far', label: 'ALTA AFASTADA', distance: 8.5, height: 4.2, approach: 1.9, sink: 0.14, surge: 0.08, rumble: 0.032,
    lookAhead: 14, lookHeight: 0.6, fovMin: 56, fovMax: 70, frequency: 8, damping: 1, travelBlend: 0.6, roll: 0, cornerRoll: 0.035, punch: 3, cinematic: 0.55,
  },
  {
    // Retro synthwave chase (first reference): further back and a little higher, the car small at the bottom
    // centre and a wide view of the road and the skyline ahead.
    id: 'chase-w', label: 'CHASE W', distance: 9.6, height: 2.9, approach: 1.2, sink: 0.08, surge: 0.07, rumble: 0.026,
    lookAhead: 24, lookHeight: 1.3, fovMin: 58, fovMax: 70, frequency: 7, damping: 1, travelBlend: 0.55, roll: 0, cornerRoll: 0.035, punch: 3, cinematic: 0.45,
  },
  {
    // Low wide-angle chase (second reference): close and low behind the car with a tall vertical field of view,
    // so the car fills the lower third and the palms and hills stretch up the frame.
    id: 'chase-fov-y', label: 'CHASE FOV Y', distance: 5.6, height: 1.45, approach: 0.5, sink: 0.08, surge: 0.05, rumble: 0.022,
    lookAhead: 15, lookHeight: 1.15, fovMin: 74, fovMax: 96, frequency: 8.5, damping: 1, travelBlend: 0.65, roll: 0, cornerRoll: 0.045, punch: 5, cinematic: 0.8,
  },
  {
    id: 'bumper', label: 'CAPÔ', distance: -2.4, height: 1.03, approach: 0, sink: 0, surge: 0, rumble: 0.012,
    lookAhead: 35, lookHeight: 1.9, fovMin: 70, fovMax: 92, frequency: 30, damping: 1, travelBlend: 0.15, roll: 0, cornerRoll: 0.02, punch: 4, mounted: true, cinematic: 0,
  },
];

/** 0..1 speed-feel curve (see SPEED_FEEL). */
for (const preset of CAMERA_PRESETS) Object.assign(preset, content.cameras[preset.id]?.props);

export function speedFeel(speedKmh: number): number {
  const t = Math.min(1, Math.max(0, (speedKmh - SPEED_FEEL.startKmh) / (SPEED_FEEL.fullKmh - SPEED_FEEL.startKmh)));
  return t ** SPEED_FEEL.curve;
}

export interface ChaseInput {
  /** Interpolated car position on the road surface. */
  position: THREE.Vector3;
  /** Body yaw (Three.js rotation.y). */
  bodyYaw: number;
  /** Direction of travel as a yaw angle. */
  travelYaw: number;
  /** Road heading at the car. */
  roadYaw: number;
  /** Road heading a short distance ahead of the car. */
  roadAheadYaw?: number;
  /** Road grade (dy/ds), so the look-at point follows climbs. */
  grade: number;
  /** R417: where the car is across the road (m, right-positive), and how far out a lens may go before the wall. */
  lateral?: number;
  edge?: number;
  /** Bank of the road at the car (radians, positive in a left-hand bend). */
  bank?: number;
  /** Vertical displacement of the player's sprung body in metres. */
  roadHeave?: number;
  /** R410: the car's height over the road in a jump (m); the camera follows it late and only part of the way. */
  airHeight?: number;
  /** R418: how fast that height changes (m/s), 0 on the road. */
  airVelocity?: number;
  speedKmh: number;
  bodyLength?: number;
  /** Filtered longitudinal acceleration (m/s²), for the surge. */
  accel?: number;
  /** Right-positive drift angle in radians, for roll. */
  slip: number;
  /** Right-positive steering −1..1. */
  steering: number;
  /** Drift state, for the drift cinematic. */
  drifting?: boolean;
  driftTime?: number;
  /** Side of the drift, right-positive: a car turned right round (R419) keeps it. */
  slideSide?: number;
  /** Right-positive road curvature at the car (1/m), for the corner roll. */
  curvature?: number;
  /** Two-wheel driving lean, right-positive −1..1 (body tipped onto its right wheels > 0), and instability 0..1. */
  twoWheel?: number;
  twoWheelUnstable?: number;
  /** Revs held at the start lights 0..1 (idle → redline), for the launch zoom and tremble (R181). */
  launchRev?: number;
  /** The slipstream's charge 0..1, for its wider view and the air's buffet (R292). */
  draft?: number;
  /** Signed side of a sustained rail contact. */
  scrape?: number;
  bodyBuffet?: number;
}

/**
 * Revving at the start lights (R181, NFS ProStreet): the more revs, the closer and lower the chase view creeps
 * (metres, share of the height) and the narrower the FOV (degrees), with a fine tremble of the view (radians).
 * It all eases back when the pedal comes off or the race starts.
 */
export const LAUNCH_CAM = { approach: 0.85, sink: 0.07, zoom: 7, shake: 0.0032 };

/**
 * In a slipstream (R292, NFS Underground 2 style): the view widens by up to `fov` degrees with the charge, as if
 * the car were being pulled in, and the air buffets it (a slower, rounder tremble than the speed shake, radians).
 * Eased in and out at `rate` per second.
 */
export const DRAFT_CAM = { fov: 4, buffet: 0.0017, rate: 4 };

/**
 * Gear shift kick (arcade NFS): every gear change gives the view a short pitch jolt — it nods back on an upshift
 * (the car squats and surges) and forward on a downshift — plus a small pull back. A stiff, underdamped spring
 * (about 2.6 Hz) settles it in a third of a second.
 */
export const SHIFT_KICK = { stiffness: 270, damping: 15, impulse: 0.34, perfect: 1.45, down: -0.6, maxAngle: 0.035, pullBack: 3.5 };

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const UP = new THREE.Vector3(0, 1, 0);

export function createChaseRig() {
  const offset = new THREE.Vector3();
  const offsetVelocity = new THREE.Vector3();
  const lookOffset = new THREE.Vector3();
  const lookVelocity = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const target = new THREE.Vector3();
  const shakeOffset = new THREE.Vector3();
  let anchorYaw = 0;
  let roll = 0;
  let cornerRoll = 0;
  let cornerRollScale: number = CORNER_ROLL.levels[1];
  let punch = 0;
  let kick = 0;
  let kickVelocity = 0;
  let shake = 0;
  let shakeTime = 0;
  let contactAge = Infinity;
  let contactSide = 0;
  let contactNose = 0;
  let scrape = 0;
  let surge = 0;
  /** The slipstream's charge as the view feels it (eased). */
  let draftFelt = 0;
  let initialized = false;
  let presetIndex = 0;
  let cinematicEnabled = true;
  /** 0..1 blend of the drift cinematic and its signed side (−1 = slide to the left). */
  let cine = 0;
  let cineSide = 0;
  /** DRIFT_FOLLOW: 0..1 share of the slide, signed to the side it turns, and its lean. */
  let slide = 0;
  let airFollow = 0;
  let airTilt = 0;
  let driftLean = 0;

  function springStep(value: THREE.Vector3, velocity: THREE.Vector3, goal: THREE.Vector3, frequency: number, damping: number, dt: number): void {
    // Semi-implicit Euler in small substeps: stable for any frame time we accept (≤ 55 ms).
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      velocity.x += (frequency * frequency * (goal.x - value.x) - 2 * damping * frequency * velocity.x) * h;
      velocity.y += (frequency * frequency * (goal.y - value.y) - 2 * damping * frequency * velocity.y) * h;
      velocity.z += (frequency * frequency * (goal.z - value.z) - 2 * damping * frequency * velocity.z) * h;
      value.addScaledVector(velocity, h);
    }
  }

  return {
    get preset(): CameraPreset { return CAMERA_PRESETS[presetIndex]; },
    get presetIndex() { return presetIndex; },
    setPreset(index: number) {
      presetIndex = ((index % CAMERA_PRESETS.length) + CAMERA_PRESETS.length) % CAMERA_PRESETS.length;
      initialized = false;
    },
    reset() { initialized = false; shake = 0; punch = 0; kick = 0; kickVelocity = 0; cine = 0; cineSide = 0; slide = 0; driftLean = 0; airTilt = 0; surge = 0; cornerRoll = 0; draftFelt = 0; contactAge = Infinity; scrape = 0; },
    /** Corner roll setting: index into CORNER_ROLL.levels (0 off, 1 light, 2 strong). */
    setCornerRoll(level: number) { cornerRollScale = CORNER_ROLL.levels[Math.max(0, Math.min(CORNER_ROLL.levels.length - 1, level))]; },
    get cornerRoll() { return cornerRoll; },
    get cinematic() { return cine; },
    get driftLean() { return driftLean; },
    setCinematic(enabled: boolean) { cinematicEnabled = enabled; },
    addShake(amount: number) { shake = Math.min(1.2, shake + amount); },
    addContact(contact: { right: number; forward: number } | undefined, severity: number) {
      const level = THREE.MathUtils.clamp(severity, 0, 1.5);
      contactAge = 0;
      contactSide = THREE.MathUtils.clamp(contact?.right ?? 0, -1, 1) * level;
      contactNose = THREE.MathUtils.clamp(contact?.forward ?? 1, -1, 1) * level;
    },
    addPunch(amount = 1) { punch = Math.min(1.5, punch + amount); },
    /** Gear change jolt: `up` for an upshift (stronger on a perfect shift), otherwise a softer forward nod. */
    addShiftKick(up: boolean, perfect = false) {
      kickVelocity += SHIFT_KICK.impulse * (up ? (perfect ? SHIFT_KICK.perfect : 1) : SHIFT_KICK.down);
    },
    get shiftKick() { return kick; },
    update(camera: THREE.PerspectiveCamera, input: ChaseInput, dt: number, vehicle?: string): void {
      const global = CAMERA_PRESETS[presetIndex];
      const overrides = vehicle && content.cameras[global.id + '/' + vehicle]?.props;
      const preset = overrides ? { ...global, ...overrides } : global;
      const speedRatio = THREE.MathUtils.clamp(input.speedKmh / 350, 0, 1.1);
      const feel = speedFeel(input.speedKmh);
      const rev = THREE.MathUtils.clamp(input.launchRev ?? 0, 0, 1);
      const surgeGoal = THREE.MathUtils.clamp((input.accel ?? 0) * preset.surge, -SPEED_FEEL.surgeMax * 0.6, SPEED_FEEL.surgeMax);
      surge += (surgeGoal - surge) * (1 - Math.exp(-3 * dt));
      // Drift cinematic blend: wait for a held drift, ease in, ease out when it ends.
      const held = !!input.drifting && (input.driftTime ?? 0) >= DRIFT_CINEMATIC.delay && input.speedKmh > 70;
      const strength = THREE.MathUtils.clamp(Math.abs(input.slip) / DRIFT_CINEMATIC.fullSlip, 0.55, 1);
      const cineGoal = cinematicEnabled && held ? strength * preset.cinematic : 0;
      cine += (cineGoal - cine) * (1 - Math.exp(-(cineGoal > cine ? DRIFT_CINEMATIC.rateIn : DRIFT_CINEMATIC.rateOut) * dt));
      if (!initialized) cine = cineGoal;
      const slideSide = input.slideSide || Math.sign(input.slip);
      if (held && Math.abs(input.slip) > 0.05) cineSide += (slideSide - cineSide) * (1 - Math.exp(-5 * dt));
      const blend = cine * cine * (3 - 2 * cine);
      const slideGoal = preset.follow && input.drifting && input.speedKmh > 70 ? slideSide * Math.min(1, Math.abs(input.slip) / DRIFT_CINEMATIC.fullSlip) : 0;
      slide = initialized ? slide + (slideGoal - slide) * (1 - Math.exp(-DRIFT_FOLLOW.rate * dt)) : slideGoal;
      // Anchor yaw: mostly the travel direction, partly the road axis, eased so it never snaps.
      const goalYaw = input.roadYaw + wrap(input.travelYaw - input.roadYaw) * preset.travelBlend;
      if (!initialized) anchorYaw = goalYaw;
      else anchorYaw += wrap(goalYaw - anchorYaw) * (1 - Math.exp(-10 * dt));

      if (preset.mounted) {
        const forwardX = Math.sin(input.bodyYaw);
        const forwardZ = Math.cos(input.bodyYaw);
        camera.position.set(input.position.x + forwardX * -preset.distance, input.position.y + preset.height, input.position.z + forwardZ * -preset.distance);
        const lookYaw = input.bodyYaw + wrap(input.travelYaw - input.bodyYaw) * 0.35;
        target.set(input.position.x + Math.sin(lookYaw) * preset.lookAhead, input.position.y + preset.lookHeight + input.grade * preset.lookAhead, input.position.z + Math.cos(lookYaw) * preset.lookAhead);
      } else {
        // NFS Underground-style: a subtle approach and sink at speed while the FOV widens (the car stays big,
        // the world stretches), plus a surge that lags on hard acceleration.
        const rearClearance = global.id === 'wangan' || global.follow ? (input.bodyLength ?? 4.45) * 0.40 - 1.78 : 0;
        const near = Math.abs(slide);
        const back = THREE.MathUtils.lerp(1, DRIFT_FOLLOW.distance, near) * (preset.distance + rearClearance - preset.approach * feel + surge - LAUNCH_CAM.approach * rev) * THREE.MathUtils.lerp(1, DRIFT_CINEMATIC.distanceScale, blend)
          + DRIFT_CINEMATIC.slipClearance * Math.abs(Math.sin(input.slip)) * blend;
        const height = THREE.MathUtils.lerp(1, DRIFT_FOLLOW.height, near) * preset.height * (1 - preset.sink * feel - LAUNCH_CAM.sink * rev) * THREE.MathUtils.lerp(1, DRIFT_CINEMATIC.heightScale, blend);
        // Positive orbit swings the camera to the driver's right; a slide to the left (slip < 0) puts it there.
        const orbitYaw = anchorYaw - cineSide * DRIFT_CINEMATIC.orbit * blend;
        desired.set(-Math.sin(orbitYaw) * back, height, -Math.cos(orbitYaw) * back);
        const lookAhead = preset.lookAhead * THREE.MathUtils.lerp(1, DRIFT_CINEMATIC.lookAheadScale, blend);
        const lookHeight = THREE.MathUtils.lerp(preset.lookHeight, DRIFT_CINEMATIC.lookHeight, blend) - DRIFT_FOLLOW.aim * near;
        // Aim into the corner: yaw grows to the left, so a slide to the right (side +1) turns the aim right.
        const preview = preset.preview && input.roadAheadYaw !== undefined
          ? THREE.MathUtils.clamp(wrap(input.roadAheadYaw - input.roadYaw), -0.36, 0.36) * preset.preview * (1 - blend) * (1 - Math.abs(slide)) : 0;
        const lookYaw = anchorYaw + preview - cineSide * DRIFT_CINEMATIC.lookTurn * blend - slide * DRIFT_FOLLOW.turn;
        desiredLook.set(Math.sin(lookYaw) * lookAhead, lookHeight + input.grade * lookAhead, Math.cos(lookYaw) * lookAhead);
        if (!initialized) {
          offset.copy(desired); offsetVelocity.set(0, 0, 0);
          lookOffset.copy(desiredLook); lookVelocity.set(0, 0, 0);
        } else {
          springStep(offset, offsetVelocity, desired, preset.frequency, preset.damping, dt);
          springStep(lookOffset, lookVelocity, desiredLook, preset.frequency * 1.3, 1, dt);
        }
        camera.position.copy(input.position).add(offset);
        target.copy(input.position).add(lookOffset);
        // R417: a car coming off the wall has the lens behind it, on the other side of the wall and lower than its top.
        // The lens slides along the inside instead (the bend moves the road sideways behind the car, too).
        if (preset.follow && input.edge !== undefined && input.lateral !== undefined) {
          const sin = Math.sin(input.roadYaw), cos = Math.cos(input.roadYaw), along = offset.x * sin + offset.z * cos;
          const across = input.lateral - offset.x * cos + offset.z * sin - (input.curvature ?? 0) * along * along / 2;
          const limit = Math.max(input.edge, Math.abs(input.lateral)), over = across - THREE.MathUtils.clamp(across, -limit, limit);
          camera.position.x += over * cos;
          camera.position.z -= over * sin;
        }
      }

      // The lens picks up a fraction of the suspension travel. A smooth straight has no camera shake.
      shakeTime += dt;
      const rumble = THREE.MathUtils.smoothstep(input.speedKmh, SPEED_FEEL.rumbleStart, SPEED_FEEL.rumbleFull) * preset.rumble;
      const roadLift = (input.roadHeave ?? 0) * rumble;
      camera.position.y += roadLift * 12;
      target.y += roadLift * 4;
      // Over a crest the car rises in the frame before the camera does; it sinks back first too.
      const air = input.airHeight ?? 0;
      airFollow = initialized ? airFollow + (air - airFollow) * (1 - Math.exp(-(air < airFollow ? JUMP_CAM.fallRate : JUMP_CAM.rate) * dt)) : air;
      if (airFollow > 1e-3) {
        camera.position.y += airFollow * JUMP_CAM.rise * (preset.mounted ? 1 / JUMP_CAM.rise : 1);
        target.y += airFollow * JUMP_CAM.look;
      }
      const tilt = THREE.MathUtils.clamp((input.airVelocity ?? 0) / JUMP_CAM.full, -1, 1);
      airTilt = initialized ? airTilt + (tilt - airTilt) * (1 - Math.exp(-(air > 0 ? JUMP_CAM.tiltRate : JUMP_CAM.backRate) * dt)) : tilt;
      if (Math.abs(airTilt) > 1e-3 && !preset.mounted) {
        camera.position.y += Math.max(0, -airTilt) * JUMP_CAM.over;
        target.y += airTilt * (airTilt > 0 ? JUMP_CAM.up : JUMP_CAM.down);
      }
      const impact = shake * 0.35;
      if (impact > 1e-4) {
        const t = shakeTime;
        shakeOffset.set(
          Math.sin(t * 47.3) * 0.6 + Math.sin(t * 89.1) * 0.4,
          Math.sin(t * 61.7) * 0.5 + Math.sin(t * 113.9) * 0.3,
          0,
        ).multiplyScalar(impact);
        camera.position.add(shakeOffset);
      }
      shake *= Math.exp(-5.5 * dt);

      // Roll into the corner / drift (MODELLISTA), eased.
      const rollGoal = -preset.roll * THREE.MathUtils.clamp(input.slip * 1.6 + input.steering * 0.5 * speedRatio, -1, 1)
        - cineSide * DRIFT_CINEMATIC.tilt * blend;
      roll += (rollGoal - roll) * (1 - Math.exp(-6 * dt));
      // Corner roll: lean into the bend with the lateral acceleration the road asks for (v²κ), plus a little
      // steering, slowly so it reads as weight and never as a wobble. Two-wheel driving adds a small lean toward
      // the side the car is tipped onto (more while it struggles to balance).
      const speed = input.speedKmh / 3.6;
      const lateral = THREE.MathUtils.clamp((speed * speed * (input.curvature ?? 0)) / CORNER_ROLL.fullAccel + input.steering * CORNER_ROLL.steering * speedRatio, -1, 1);
      const tipped = input.twoWheel ?? 0;
      // The roll setting covers it too: a player who turned camera roll off gets none here either.
      const cornerGoal = -preset.cornerRoll * cornerRollScale * lateral
        - Math.min(1, cornerRollScale) * twoWheelRoll(tipped, input.twoWheelUnstable ?? 0, input.speedKmh);
      cornerRoll = initialized ? cornerRoll + (cornerGoal - cornerRoll) * (1 - Math.exp(-CORNER_ROLL.rate * dt)) : cornerGoal;
      // The drift's lean grows with its seconds; the bend's own lean and the banked road already count toward it.
      const lean = THREE.MathUtils.lerp(DRIFT_FOLLOW.leanStart, DRIFT_FOLLOW.leanFull, THREE.MathUtils.clamp((input.driftTime ?? 0) / DRIFT_FOLLOW.leanTime, 0, 1))
        * Math.min(DRIFT_FOLLOW.strongest, cornerRollScale);
      const bankRoll = (input.bank ?? 0) * (preset.bankShare ?? BANK_SHARE) * Math.min(1, cornerRollScale);
      const leaning = Math.max(0, -(cornerRoll + bankRoll) * Math.sign(slide));
      const leanGoal = -Math.sign(slide) * Math.max(0, lean * Math.abs(slide) - leaning);
      driftLean = initialized ? driftLean + (leanGoal - driftLean) * (1 - Math.exp(-DRIFT_FOLLOW.rate * dt)) : leanGoal;
      const viewRoll = roll + cornerRoll + bankRoll + driftLean;
      camera.up.copy(UP);
      camera.lookAt(target);
      if (Math.abs(viewRoll) > 1e-4) camera.rotateZ(viewRoll);
      if (roadLift) camera.rotateX(roadLift * 3);

      contactAge += dt;
      const recoil = (1 - Math.exp(-65 * contactAge)) * Math.exp(-13 * contactAge);
      if (recoil > 1e-4) {
        const mountScale = preset.mounted ? 0.55 : 1;
        camera.translateX(-contactSide * recoil * 0.21 * mountScale);
        camera.rotateY(-contactSide * recoil * 0.021 * mountScale);
        camera.rotateX(-contactNose * recoil * 0.033 * mountScale);
        camera.rotateZ(contactSide * recoil * 0.027 * Math.min(1, cornerRollScale) * mountScale);
      }
      scrape += ((input.scrape ?? 0) - scrape) * (1 - Math.exp(-14 * dt));
      if (Math.abs(scrape) > 1e-3) {
        camera.rotateY(scrape * (0.003 + 0.004 * Math.sin(shakeTime * 82)));
        camera.rotateZ(scrape * (0.004 + 0.003 * Math.sin(shakeTime * 64)) * Math.min(1, cornerRollScale));
      }
      if (global.id === 'wangan' && input.bodyBuffet) camera.rotateX(input.bodyBuffet * 0.26);

      // Revving at the lights: the engine's tremble through the view, finer and faster than the speed shake.
      if (rev > 1e-3) {
        const t = shakeTime;
        camera.rotateX((Math.sin(t * 67.1) * 0.6 + Math.sin(t * 109.3 + 0.5) * 0.4) * LAUNCH_CAM.shake * rev);
        camera.rotateY((Math.sin(t * 79.7 + 1.3) * 0.6 + Math.sin(t * 127.1) * 0.4) * LAUNCH_CAM.shake * 0.7 * rev);
      }

      // Slipstream (R292): the air buffets the view, rounder and slower than the speed shake.
      draftFelt += (Math.min(1, Math.max(0, input.draft ?? 0)) - draftFelt) * (1 - Math.exp(-DRAFT_CAM.rate * dt));
      if (draftFelt > 1e-3) {
        const t = shakeTime;
        camera.rotateX((Math.sin(t * 17.3) * 0.55 + Math.sin(t * 29.1 + 1.2) * 0.3 + Math.sin(t * 7.9 + 0.3) * 0.15) * DRAFT_CAM.buffet * draftFelt);
        camera.rotateY((Math.sin(t * 13.7 + 0.8) * 0.6 + Math.sin(t * 23.3) * 0.4) * DRAFT_CAM.buffet * 0.7 * draftFelt);
      }

      // Gear shift kick: integrate the spring in small steps, then nod the view and pull it back a little.
      const kickSteps = Math.max(1, Math.ceil(dt / (1 / 240)));
      for (let i = 0; i < kickSteps; i++) {
        const h = dt / kickSteps;
        kickVelocity += (-SHIFT_KICK.stiffness * kick - SHIFT_KICK.damping * kickVelocity) * h;
        kick = THREE.MathUtils.clamp(kick + kickVelocity * h, -SHIFT_KICK.maxAngle, SHIFT_KICK.maxAngle);
      }
      if (Math.abs(kick) > 1e-5 && !preset.mounted) {
        camera.rotateX(kick);
        camera.translateZ(Math.max(0, kick) * SHIFT_KICK.pullBack);
      } else if (Math.abs(kick) > 1e-5) camera.rotateX(kick * 0.6);

      punch *= Math.exp(-4 * dt);
      const creep = THREE.MathUtils.clamp(((input.driftTime ?? 0) - DRIFT_CINEMATIC.delay) / DRIFT_CINEMATIC.creepTime, 0, 1);
      const zoom = (DRIFT_CINEMATIC.zoom + DRIFT_CINEMATIC.creepZoom * creep) * blend;
      const fov = THREE.MathUtils.lerp(preset.fovMin, preset.fovMax, feel) + punch * preset.punch - zoom - LAUNCH_CAM.zoom * rev + DRAFT_CAM.fov * draftFelt;
      camera.fov = initialized ? THREE.MathUtils.lerp(camera.fov, fov, 1 - Math.exp(-6 * dt)) : fov;
      camera.updateProjectionMatrix();
      initialized = true;
    },
  };
}

export type ChaseRig = ReturnType<typeof createChaseRig>;

/** Goal photo camera, around the car's own body: ahead (+) / behind, right (+) / left, height, aim height, lens. */
export interface CoverShot { along: number; side: number; height: number; look: number; fov: number }
/**
 * A random photographer for the goal photo (same seed, same shot). Anywhere around the car except straight
 * behind it, where the drift smoke trail would fill the lens; mostly low, now and then from up high.
 */
export function coverShotFor(seed: number): CoverShot {
  const pick = (index: number): number => { const x = Math.sin(seed * 12.9898 + index * 78.233) * 43758.5453; return x - Math.floor(x); };
  const angle = THREE.MathUtils.degToRad(-130 + pick(1) * 260);
  const fov = 30 + pick(2) * 12;
  const high = pick(4) < 0.2;
  // Far enough to keep the whole car in the portrait crop (longer lenses stand further back, so do high shots).
  const range = 6.2 + pick(3) * 2 + (42 - fov) * 0.14 + (high ? 1.2 : 0);
  return {
    along: Math.cos(angle) * range,
    side: Math.sin(angle) * range,
    height: high ? 2.8 + pick(5) * 1.2 : 0.45 + pick(5) * 1.5,
    look: 0.45 + pick(6) * 0.2,
    fov,
  };
}
