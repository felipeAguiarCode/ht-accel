/**
 * Anime-style high-speed lines (concentration lines), drawn over the finished frame in WebGL (R293: they were a
 * full-screen 2D canvas redrawn every frame on top of the game's canvas, which cost ~4 FPS in rasterising and
 * compositing it; now they are a few hundred triangles in the game's own frame, the same look).
 *
 * Long, thin white streaks that come in from the edges of the screen and taper to a fine point toward the
 * vanishing point, leaving the middle clear. They are densest at the sides and in the sky, sparse low down
 * (the road and the car stay clean), often in bundles of two or three nearly parallel lines, and they flicker
 * — each one lives a fraction of a second, its point sliding back out toward the edge — so the frame "streams"
 * outward without any motion blur. Their number, length and brightness grow with the car's speed, in drifts,
 * on two wheels and on boosts.
 */
import * as THREE from 'three';

export interface SpeedLinesInput {
  speedKmh: number;
  drifting: boolean;
  /** Focus offset in screen fractions (e.g. the drift camera looking into the corner). */
  focusX?: number;
  /** Two-wheel driving lean (0..1): the lines grow a little stronger. */
  twoWheel?: number;
  /** Slipstream charge (0..1): a few more lines (R254). Since R292 the slipstream's look is the wind tunnel and its streaks, not these lines. */
  draft?: number;
  /** Deep in a tunnel built for speed (R305, circuits.tunnelRushAt): more lines, longer. */
  tunnel?: number;
  active: boolean;
}

export interface SpeedLines {
  /** Advance the streaks and build this frame's triangles (call before the frame is drawn). */
  render(dt: number, input: SpeedLinesInput): void;
  /**
   * What the renderer draws on top of its finished frame: an orthographic overlay in CSS pixels (y down), shown
   * only while there are streaks.
   */
  readonly overlay: { scene: THREE.Scene; camera: THREE.OrthographicCamera; readonly visible: boolean };
  /** Short burst (perfect shift, drift entry, transfer, skill chain tier). */
  pulse(amount: number): void;
  /** Fan of short air streaks on the side a neighbouring car passed. */
  rush(side: number, strength: number): void;
  setQuality(quality: 'high' | 'low'): void;
  resize(): void;
  dispose(): void;
}

import { content } from '../content/catalog';

interface Streak { active: boolean; angle: number; tip: number; speed: number; width: number; alpha: number; age: number; life: number; rush: boolean }

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

export const SPEED_LINES = {
  /** Speed range over which the lines ramp in. */
  startKmh: 108,
  fullKmh: 282,
  /** Streaks spawned per second at full level, and the pool size. */
  spawnRate: { high: 340, low: 150 },
  slots: { high: 240, low: 110 },
  /** Clear middle: the closest a point may come to the focus, as a fraction of the half-diagonal. */
  clearRadius: 0.36,
  /** Extra clearance straight below the focus, where the road and the car are. */
  carClearance: 0.4,
  /** How far in the points reach: at low level they stay near the edges, at full speed they get long. */
  tipNear: 0.4,
  tipFar: 0.82,
  /** R409: they stay as an accent at the edges; the speed itself is on the road (DECK_RUSH in surface.ts). */
  maxAlpha: 0.5 * (content.effects.lines ?? 1),
  /** Outer (thick) end width in px at 1280 wide. */
  width: [0.7, 3.8] as const,
  /** Chance a streak comes with a near-parallel sibling (anime bundles). */
  bundle: 0.76,
  driftBoost: 0.3,
  twoWheelBoost: 0.15,
  /** In a full slipstream: this much more (R254; toned down and no longer tinted in R292, the tunnel does the work). */
  draftBoost: 0.12,
  /** Deep in a tunnel built for speed (R305, circuits.tunnelRushAt). */
  tunnelBoost: 0.25,
  focusY: 0.42,
};

/**
 * How likely a streak is at this angle (canvas angle: 0 = right, π/2 = down): dense at the sides and in the sky,
 * sparse low down over the road and the car.
 */
export function streakWeight(angle: number): number {
  const side = Math.abs(Math.cos(angle));
  const up = Math.max(0, -Math.sin(angle));
  const down = Math.max(0, Math.sin(angle));
  const diagonal = Math.abs(Math.sin(angle * 2));
  return Math.min(1, Math.max(0.05, 0.24 + 0.74 * Math.max(side, up) + 0.16 * diagonal - 0.54 * down ** 2));
}

/** Minimum radius of a streak's point at this angle: the middle and the car stay clear. */
export function clearAt(angle: number): number {
  return SPEED_LINES.clearRadius + SPEED_LINES.carClearance * Math.max(0, Math.sin(angle)) ** 4;
}

/** Two triangles a streak (the faint halo, then the crisp needle), three vertices each. */
const VERTICES_PER_STREAK = 6;

export function createSpeedLines(container: HTMLElement): SpeedLines {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1);
  const capacity = Math.max(SPEED_LINES.slots.high, SPEED_LINES.slots.low) * VERTICES_PER_STREAK;
  const positions = new Float32Array(capacity * 3);
  const alphas = new Float32Array(capacity);
  const geometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  const alphaAttribute = new THREE.BufferAttribute(alphas, 1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positionAttribute);
  geometry.setAttribute('alpha', alphaAttribute);
  geometry.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    vertexShader: /* glsl */`
      attribute float alpha;
      varying float vAlpha;
      void main() { vAlpha = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      varying float vAlpha;
      void main() { gl_FragColor = vec4(1.0, 1.0, 1.0, vAlpha); }`,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let vertexCount = 0;
  let quality: 'high' | 'low' = 'high';
  let streaks: Streak[] = [];
  let free: Streak[] = [];
  let intensity = 0;
  let boost = 0;
  let focusX = 0.5;
  let width = 0;
  let height = 0;
  let spawnCarry = 0;
  let seed = 0x6d2b79f5;
  const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };

  const allocate = () => {
    streaks = Array.from({ length: SPEED_LINES.slots[quality] }, () => ({ active: false, angle: 0, tip: 0, speed: 0, width: 0, alpha: 0, age: 0, life: 1, rush: false }));
    free = streaks.slice();
  };
  /** Angle drawn by rejection against the weight: sides and sky dense, the bottom sparse. */
  const pickAngle = () => {
    for (let tries = 0; tries < 8; tries++) {
      const angle = random() * Math.PI * 2;
      if (random() < streakWeight(angle)) return angle;
    }
    return random() < 0.5 ? Math.PI : 0;
  };
  const spawnAt = (angle: number, level: number, sibling: boolean) => {
    const streak = free.pop();
    if (!streak) return;
    streak.active = true;
    streak.rush = false;
    streak.angle = angle;
    // The point reaches further in at speed: long lines at full level, short edge flicks at the start.
    const reach = SPEED_LINES.tipNear + (SPEED_LINES.tipFar - SPEED_LINES.tipNear) * level;
    streak.tip = Math.max(clearAt(angle), 1.02 - reach * (0.45 + random() * 0.55) * (sibling ? 0.8 : 1));
    streak.speed = 0.25 + random() * 0.5 + level * 0.5;
    streak.width = (SPEED_LINES.width[0] + random() * (SPEED_LINES.width[1] - SPEED_LINES.width[0])) * (sibling ? 0.7 : 1);
    streak.alpha = 0.5 + random() * 0.5;
    streak.age = 0;
    streak.life = 0.1 + random() * 0.24;
    return streak;
  };
  const spawn = (level: number) => {
    const angle = pickAngle();
    spawnAt(angle, level, false);
    if (random() < SPEED_LINES.bundle) {
      const gap = (0.008 + random() * 0.016) * (random() < 0.5 ? -1 : 1);
      spawnAt(angle + gap, level, true);
      if (random() < 0.61) spawnAt(angle - gap * 1.6, level, true);
    }
  };
  function resize(): void {
    // CSS pixels of the view: the overlay's camera spans them (the drawing buffer's resolution does not matter).
    width = Math.max(1, container.clientWidth || window.innerWidth);
    height = Math.max(1, container.clientHeight || window.innerHeight);
    camera.left = 0;
    camera.right = width;
    camera.top = 0;
    camera.bottom = height;
    camera.updateProjectionMatrix();
  }
  allocate();
  resize();

  /** A needle from the screen edge (radius `outer`, half-width `w`) to a fine point at radius `tip`: one triangle. */
  function needle(cx: number, cy: number, reach: number, angle: number, tip: number, outer: number, w: number, alpha: number): void {
    if (vertexCount + 3 > capacity) return;
    const c = Math.cos(angle);
    const s = Math.sin(angle) * 0.86;
    const length = Math.hypot(c, s) || 1;
    const px = -s / length;
    const py = c / length;
    const x1 = cx + c * outer * reach, y1 = cy + s * outer * reach;
    const at = vertexCount * 3;
    positions[at] = cx + c * tip * reach; positions[at + 1] = cy + s * tip * reach; positions[at + 2] = 0;
    positions[at + 3] = x1 + px * w; positions[at + 4] = y1 + py * w; positions[at + 5] = 0;
    positions[at + 6] = x1 - px * w; positions[at + 7] = y1 - py * w; positions[at + 8] = 0;
    alphas[vertexCount] = alphas[vertexCount + 1] = alphas[vertexCount + 2] = alpha;
    vertexCount += 3;
  }
  function finish(): void {
    geometry.setDrawRange(0, vertexCount);
    if (!vertexCount) return;
    positionAttribute.clearUpdateRanges();
    positionAttribute.addUpdateRange(0, vertexCount * 3);
    positionAttribute.needsUpdate = true;
    alphaAttribute.clearUpdateRanges();
    alphaAttribute.addUpdateRange(0, vertexCount);
    alphaAttribute.needsUpdate = true;
  }

  return {
    overlay: { scene, camera, get visible() { return vertexCount > 0; } },
    render(dt, input) {
      const step = Math.min(Math.max(dt, 0), 0.05);
      const target = input.active
        ? smoothstep(SPEED_LINES.startKmh, SPEED_LINES.fullKmh, input.speedKmh)
          * (1 + (input.drifting ? SPEED_LINES.driftBoost : 0) + SPEED_LINES.twoWheelBoost * Math.min(1, Math.abs(input.twoWheel ?? 0))
            + SPEED_LINES.draftBoost * Math.min(1, Math.max(0, input.draft ?? 0))
            + SPEED_LINES.tunnelBoost * Math.min(1, Math.max(0, input.tunnel ?? 0)))
        : 0;
      intensity += (target - intensity) * (1 - Math.exp(-5 * step));
      boost = Math.max(0, boost - step * 1.6);
      focusX += ((0.5 + (input.focusX ?? 0)) - focusX) * (1 - Math.exp(-3 * step));
      const level = Math.min(1.5, intensity + boost);
      vertexCount = 0;
      if (level < 0.02 && free.length === streaks.length) { finish(); return; }
      const cx = focusX * width;
      const cy = SPEED_LINES.focusY * height;
      const reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
      const scale = width / 1280;

      // More lines the faster you go (rate grows faster than the level).
      if (step > 0) {
        const density = 1 + 0.42 * smoothstep(292, 352, input.speedKmh);
        spawnCarry += SPEED_LINES.spawnRate[quality] * Math.min(1, level) ** 1.5 * step * (1 + boost) * density;
        while (spawnCarry >= 1) { spawn(Math.min(1, level)); spawnCarry -= 1; }
      }
      const alphaScale = SPEED_LINES.maxAlpha * Math.min(1, 0.3 + level);
      for (const streak of streaks) {
        if (!streak.active) continue;
        streak.age += step;
        const t = streak.age / streak.life;
        if (t >= 1 || streak.tip >= 1) {
          streak.active = false;
          free.push(streak);
          continue;
        }
        // The point slides back out toward the edge: the lines stream outward.
        streak.tip += streak.speed * step * (0.4 + streak.tip);
        const envelope = Math.min(1, t * 7) * Math.min(1, (1 - t) * 5);
        const alpha = (streak.rush ? SPEED_LINES.maxAlpha : alphaScale) * streak.alpha * envelope;
        if (alpha < 0.03) continue;
        needle(cx, cy, reach, streak.angle, streak.tip + 0.025, 1.05, streak.width * 1.16 * scale, alpha * 0.22);
        needle(cx, cy, reach, streak.angle, streak.tip, 1.05, streak.width * 0.63 * scale, alpha);
      }
      finish();
    },
    pulse(amount) { boost = Math.min(0.9, boost + amount); },
    rush(side, strength) {
      const center = side < 0 ? Math.PI : 0;
      const count = Math.round(8 + 12 * strength);
      for (let i = 0; i < count; i++) {
        const angle = center + (random() - 0.5) * 0.66;
        const streak = spawnAt(angle, 0.57 + 0.43 * strength, i % 3 === 0);
        if (!streak) break;
        streak.rush = true;
        streak.speed += 0.6;
        streak.life = 0.14 + random() * 0.095;
        streak.alpha *= 0.62 + 0.38 * strength;
      }
    },
    setQuality(next) {
      if (next === quality) return;
      quality = next;
      allocate();
    },
    resize,
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
