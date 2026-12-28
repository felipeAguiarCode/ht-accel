import * as THREE from 'three';

export const LIGHT_TRAILS = {
  start: 145,
  full: 278,
  accelStart: 1.2,
  accelFull: 5,
  accelShare: 0.8,
  accelSpeed: [55, 120] as const,
  length: 23,
  nitroLength: 8,
  exposure: 0.58,
  width: 0.083,
  glowWidth: 0.27,
  tailWidth: 0.24,
  coreDecay: 1.38,
  glowDecay: 1.72,
  driftShare: 0.85,
  driftSpeed: [58, 123] as const,
  history: 1.05,
  samples: 64,
  maxLamps: 8,
  core: new THREE.Color(2.45, 0.13, 0.046),
  glow: new THREE.Color(0.93, 0.018, 0.032),
  nearFade: [0.85, 3.5] as const,
  nitroGain: 0.27,
  rise: 5,
  fall: 3.4,
  nitroRise: 8,
  nitroFall: 1.8,
};

export type TrailLook = typeof LIGHT_TRAILS;

/** R417, the air torn off the four corners of a car in a jump: wide, white and short-lived. */
export const AIR_TRAILS: TrailLook = {
  ...LIGHT_TRAILS,
  length: 26, exposure: .34, width: .085, glowWidth: .22, tailWidth: .6, coreDecay: 1, glowDecay: 1.2,
  core: new THREE.Color(1.5, 1.65, 1.8), glow: new THREE.Color(.3, .35, .4),
  rise: 9, fall: 7,
};

export interface LightTrailFrame {
  /** World positions of the actual rear lenses, with one emitter per illuminated centre. */
  lamps: readonly THREE.Vector3[];
  camera: THREE.Camera;
  speedKmh: number;
  maxSpeedKmh?: number;
  throttle: number;
  pulling: boolean;
  accel?: number;
  nitro?: number;
  braking?: boolean;
  drifting?: boolean;
  cornering?: number;
  /** Strength 0..1 asked for outright, whatever the pace and the pedals say. */
  level?: number;
}

export interface LightTrails {
  readonly object: THREE.Mesh;
  readonly strength: number;
  readonly nitro: number;
  readonly length: number;
  update(dt: number, frame: LightTrailFrame | null): void;
  reset(): void;
  dispose(): void;
}

type TrailMotion = Pick<LightTrailFrame, 'speedKmh' | 'maxSpeedKmh' | 'throttle' | 'pulling' | 'accel' | 'drifting' | 'braking' | 'cornering'>;

/** Activation combines pace, pedal input, braking and lateral load. The speed band scales for slower cars. */
export function trailGoal(frame: TrailMotion): number {
  const { smoothstep } = THREE.MathUtils;
  const speed = frame.speedKmh;
  const full = Math.min(LIGHT_TRAILS.full, (frame.maxSpeedKmh ?? Infinity) * 0.97);
  const pedal = smoothstep(frame.throttle, 0.35, 0.92);
  const fast = smoothstep(speed, full * LIGHT_TRAILS.start / LIGHT_TRAILS.full, full);
  const pull = smoothstep(frame.accel ?? 0, LIGHT_TRAILS.accelStart, LIGHT_TRAILS.accelFull)
    * smoothstep(speed, ...LIGHT_TRAILS.accelSpeed) * LIGHT_TRAILS.accelShare;
  const drift = frame.drifting ? LIGHT_TRAILS.driftShare * smoothstep(speed, ...LIGHT_TRAILS.driftSpeed) : 0;
  const corner = 0.86 * smoothstep(frame.cornering ?? 0, 0.14, 0.8) * smoothstep(speed, 78, 160);
  const braking = frame.braking ? 0.8 * smoothstep(speed, 58, 145) : 0;
  const cruise = frame.pulling ? Math.max(fast * (0.70 + 0.30 * pedal), pull * pedal) : 0;
  return Math.max(cruise, drift, corner, braking);
}

const TRAIL_VERTEX = `
attribute vec3 tint;
attribute float across;
varying vec3 vTint;
varying float vAcross;
void main() {
  vTint = tint;
  vAcross = across;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const TRAIL_FRAGMENT = `
varying vec3 vTint;
varying float vAcross;
void main() {
  float profile = max((exp(-3.2 * vAcross * vAcross) - exp(-3.2)) / (1.0 - exp(-3.2)), 0.0);
  gl_FragColor = vec4(vTint * profile, 1.0);
}`;

const { samples } = LIGHT_TRAILS;
const stripVertices = samples * 2;

function stripGeometry(lamps: number): THREE.BufferGeometry {
  const count = lamps * 2 * stripVertices;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('across', new THREE.BufferAttribute(Float32Array.from({ length: count }, (_, i) => i % 2 ? -1 : 1), 1));
  const indices: number[] = [];
  for (let layer = 1; layer >= 0; layer--) {
    for (let lamp = 0; lamp < lamps; lamp++) {
      const base = (layer * lamps + lamp) * stripVertices;
      for (let i = 0; i < samples - 1; i++) {
        const a = base + i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }
  geometry.setIndex(indices);
  return geometry;
}

export function createLightTrails(look: TrailLook = LIGHT_TRAILS): LightTrails {
  const material = new THREE.ShaderMaterial({
    vertexShader: TRAIL_VERTEX, fragmentShader: TRAIL_FRAGMENT,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    toneMapped: false, forceSinglePass: true,
  });
  let lamps = 2;
  const mesh = new THREE.Mesh(stripGeometry(lamps), material);
  mesh.name = 'rear-light-trails';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 3;

  const history = Array.from({ length: samples }, () => ({
    time: -Infinity,
    lights: Array.from({ length: look.maxLamps }, () => new THREE.Vector3()),
  }));
  let head = 0, clock = 0, sampleTimer = 0;
  let strength = 0, nitro = 0, length = 0;
  const path = Array.from({ length: samples }, () => new THREE.Vector3());
  const along = new Float32Array(samples);
  const tangent = new THREE.Vector3();
  const toCamera = new THREE.Vector3();
  const side = new THREE.Vector3();
  const previousSide = new THREE.Vector3();
  const cameraPosition = new THREE.Vector3();
  const cameraDirection = new THREE.Vector3();
  const cameraRight = new THREE.Vector3();

  function reset(): void {
    for (const entry of history) entry.time = -Infinity;
    strength = nitro = length = sampleTimer = 0;
    mesh.visible = false;
  }

  function buildPath(lamp: number, live: THREE.Vector3): number {
    path[0].copy(live);
    along[0] = 0;
    let count = 1;
    for (let k = 0; k < samples - 1; k++) {
      const entry = history[(head - k + samples) % samples];
      if (clock - entry.time > look.history) break;
      const step = entry.lights[lamp].distanceTo(path[count - 1]);
      if (step > 18) break;
      if (step < 0.001) continue;
      const total = along[count - 1] + step;
      if (total >= length) {
        path[count].copy(path[count - 1]).lerp(entry.lights[lamp], (length - along[count - 1]) / step);
        along[count++] = length;
        break;
      }
      path[count].copy(entry.lights[lamp]);
      along[count++] = total;
    }
    return count;
  }

  return {
    object: mesh,
    get strength() { return strength; },
    get nitro() { return nitro; },
    get length() { return length; },
    reset,
    update(dt, frame) {
      if (!frame?.lamps.length) { reset(); return; }
      const count = Math.min(frame.lamps.length, look.maxLamps);
      if (count !== lamps) {
        mesh.geometry.dispose();
        mesh.geometry = stripGeometry(lamps = count);
        reset();
      }
      clock += dt;
      if (clock - history[head].time < look.history && history[head].lights[0].distanceToSquared(frame.lamps[0]) > 18 ** 2) reset();
      const goal = frame.level ?? trailGoal(frame);
      strength = THREE.MathUtils.damp(strength, goal, goal > strength ? look.rise : look.fall, dt);
      const boost = frame.pulling ? (frame.nitro ?? 0) * THREE.MathUtils.smoothstep(frame.speedKmh, 15, 60) : 0;
      nitro = THREE.MathUtils.damp(nitro, boost, boost > nitro ? look.nitroRise : look.nitroFall, dt);
      const level = Math.max(strength, nitro);
      length = Math.min(look.length * level, frame.speedKmh / 3.6 * look.exposure) + look.nitroLength * nitro;
      const interval = look.history / samples;
      sampleTimer += dt;
      if (dt > 0 && (sampleTimer >= interval || history[head].time === -Infinity)) {
        sampleTimer %= interval;
        head = (head + 1) % samples;
        for (let lamp = 0; lamp < lamps; lamp++) history[head].lights[lamp].copy(frame.lamps[lamp]);
        history[head].time = clock;
      }
      mesh.visible = level > 0.01 && length > 0.05;
      if (!mesh.visible) return;

      const camera = frame.camera;
      camera.getWorldPosition(cameraPosition);
      camera.getWorldDirection(cameraDirection);
      cameraRight.setFromMatrixColumn(camera.matrixWorld, 0);
      const position = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
      const tint = mesh.geometry.getAttribute('tint') as THREE.BufferAttribute;
      const gain = level * (1 + nitro * look.nitroGain) * (frame.braking ? 1.16 : 1) * (lamps > 2 ? 0.78 : 1);
      for (let lamp = 0; lamp < lamps; lamp++) {
        const points = buildPath(lamp, frame.lamps[lamp]);
        const total = Math.max(0.001, along[points - 1]);
        previousSide.copy(cameraRight);
        for (let i = 0; i < samples; i++) {
          const at = Math.min(i, points - 1);
          const point = path[at];
          tangent.copy(path[Math.min(at + 1, points - 1)]).sub(path[Math.max(0, at - 1)]);
          toCamera.copy(cameraPosition).sub(point);
          side.crossVectors(tangent, toCamera);
          if (side.lengthSq() < 1e-6) side.copy(previousSide);
          else side.normalize();
          if (side.dot(previousSide) < 0) side.negate();
          previousSide.copy(side);
          const near = THREE.MathUtils.smoothstep(-toCamera.dot(cameraDirection), ...look.nearFade);
          const t = along[at] / total;
          const fade = i >= points ? 0 : gain * near * (1 - THREE.MathUtils.smoothstep(t, 0.71, 1));
          const taper = 1 - (1 - look.tailWidth) * t;
          for (let layer = 0; layer < 2; layer++) {
            const width = layer === 0 ? look.width * taper : look.glowWidth * (0.55 + 0.45 * taper);
            const color = layer === 0 ? look.core : look.glow;
            const alpha = fade * Math.exp(-(layer === 0 ? look.coreDecay : look.glowDecay) * t);
            const base = (layer * lamps + lamp) * stripVertices + i * 2;
            for (let v = 0; v < 2; v++) {
              const w = (v === 0 ? width : -width) * (1 + 0.26 * nitro);
              position.setXYZ(base + v, point.x + side.x * w, point.y + side.y * w, point.z + side.z * w);
              tint.setXYZ(base + v, color.r * alpha, color.g * alpha, color.b * alpha);
            }
          }
        }
      }
      position.needsUpdate = tint.needsUpdate = true;
    },
    dispose() { mesh.geometry.dispose(); material.dispose(); },
  };
}
