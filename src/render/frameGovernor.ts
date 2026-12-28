/**
 * R293: at least 30 FPS, always. The frame-rate governor watches the real time between frames and, when the
 * machine cannot keep up, lowers the load step by step: first the render scale (fewer pixels: the biggest win on
 * a fill-bound GPU), then the effects: the scene's multisampling, the HUD's frosted glass (its blur re-reads the 3D
 * view behind each panel every frame), how far the scenery and traffic are drawn. It climbs back
 * when there is room for a while, never above the quality the player chose (that is step 0).
 *
 * Strict on the way down, patient on the way up: a few frames under 30 FPS in two seconds already cost a step (a
 * second of plainly slow frames, sooner; under 20 FPS, two steps), and
 * a step is won back only after eight seconds with clear room (nearly 60 FPS, no slow frame). Each race scene starts
 * with a short hold (the first frames after the loading screen, the VS screen or a restart are not the game's pace).
 *
 * No oscillation: a step that had to be left soon after climbing to it is blocked for a while, longer each time
 * (12 s, 24 s, 48 s… up to two minutes). The step found is kept (localStorage, by the game) so the next race starts
 * where this one settled instead of stuttering while it finds it again.
 *
 * Pure (no DOM, no three): `stepGovernor` takes each frame's interval in ms and says when the load changes.
 */
import { ULTRA, type Quality } from './quality';

/** What the renderer draws on top of the chosen quality (see RaceRenderer.setLoad). */
export interface RenderLoad {
  /** Share of the quality's pixel ratio (1 = the drawing buffer of the quality; 0.5 = half each way). */
  scale: number;
  /** Multisampling of the scene's render target (high quality only: the light mode has no post). */
  msaa: number;
  /** Share of the quality's scenery and traffic draw distance. */
  reach: number;
  /** The HUD panels' frosted glass (backdrop blur); off, they get a touch more tint instead (applied by the game). */
  hudBlur: boolean;
  /** Drift smoke density (fewer, slightly more opaque billows: the same corridor with fewer layers to blend). */
  smoke: number;
}

/** Step 0 is the chosen quality as it is; each next step is lighter. */
export const LOAD_STEPS: readonly RenderLoad[] = [
  { scale: 1, msaa: 4, reach: 1, hudBlur: true, smoke: 1 },
  { scale: 0.88, msaa: 4, reach: 1, hudBlur: true, smoke: 1 },
  { scale: 0.78, msaa: 4, reach: 1, hudBlur: true, smoke: 1 },
  { scale: 0.7, msaa: 2, reach: 1, hudBlur: true, smoke: 1 },
  { scale: 0.62, msaa: 2, reach: 0.85, hudBlur: false, smoke: 1 },
  { scale: 0.55, msaa: 0, reach: 0.8, hudBlur: false, smoke: 0.85 },
  { scale: 0.5, msaa: 0, reach: 0.72, hudBlur: false, smoke: 0.72 },
  // The floor, for the heaviest moments on a modest GPU (a long drift's smoke on the coast at 1080p).
  { scale: 0.45, msaa: 0, reach: 0.62, hudBlur: false, smoke: 0.6 },
];

/**
 * R330/R334: the high quality's steps. Halving the resolution each way (down to 45%) made the high quality look
 * compressed: the road, the scenery and the traffic smeared by the upscale. The high quality now draws above the
 * screen's resolution (1.25× on a plain monitor, RENDER_RATIO in renderer.ts); the governor gives that extra back
 * first, then sheds the effects (the HUD's frosted glass, some smoke, draw distance, the multisampling) and only then a
 * little resolution, never under 80% of the screen's (scale 0.64 of 1.25×). This costs frames, which the user accepted
 * ("mesmo que custe um pouco pra máquina"). Measured on the bench's 1080p with an integrated GPU (R334, interleaved A/B,
 * governor off): 1536×864 ran at 27–35 FPS in coast, highway and duel against 38–48 at the old 45% floor; in the
 * governed bench every scene ended on the last step at 25–41 FPS. A machine that cannot hold 30 FPS there has the
 * light quality, which keeps the old steps. Same number of steps as LOAD_STEPS, so a saved step and the bounce blocks
 * keep their places.
 */
export const HIGH_LOAD_STEPS: readonly RenderLoad[] = [
  { scale: 1, msaa: 4, reach: 1, hudBlur: true, smoke: 1 },
  { scale: 0.9, msaa: 4, reach: 1, hudBlur: true, smoke: 1 },
  { scale: 0.8, msaa: 4, reach: 1, hudBlur: false, smoke: 0.85 },
  { scale: 0.8, msaa: 4, reach: 0.9, hudBlur: false, smoke: 0.75 },
  { scale: 0.72, msaa: 2, reach: 0.85, hudBlur: false, smoke: 0.7 },
  { scale: 0.68, msaa: 2, reach: 0.78, hudBlur: false, smoke: 0.62 },
  { scale: 0.64, msaa: 0, reach: 0.7, hudBlur: false, smoke: 0.55 },
  { scale: 0.64, msaa: 0, reach: 0.6, hudBlur: false, smoke: 0.5 },
];

/** Ultra starts with the full image. It can lower blend and sample costs during sustained frame pressure. */
export const ULTRA_LOAD: RenderLoad = { scale: 1, msaa: ULTRA.msaa, reach: 1, hudBlur: true, smoke: 1 };
export const ULTRA_LOAD_STEPS: readonly RenderLoad[] = [
  ULTRA_LOAD,
  { ...ULTRA_LOAD, reach: .94, hudBlur: false, smoke: .86 },
  { scale: 1, msaa: 4, reach: .90, hudBlur: false, smoke: .8 },
  { scale: .94, msaa: 4, reach: .86, hudBlur: false, smoke: .76 },
  { scale: .90, msaa: 2, reach: .82, hudBlur: false, smoke: .70 },
  { scale: .85, msaa: 2, reach: .76, hudBlur: false, smoke: .64 },
  { scale: .80, msaa: 0, reach: .72, hudBlur: false, smoke: .60 },
  { scale: .74, msaa: 0, reach: .66, hudBlur: false, smoke: .55 },
];

/** The steps the governor walks on each quality. */
export function loadSteps(quality: Quality): readonly RenderLoad[] {
  return quality === 'ultra' ? ULTRA_LOAD_STEPS : quality === 'high' ? HIGH_LOAD_STEPS : LOAD_STEPS;
}

export const GOVERNOR = {
  /** A frame longer than this (ms) is under 30 FPS (33.3 ms plus timer jitter). */
  slowFrame: 36,
  /** Window (s) the step down looks at. */
  downWindow: 2,
  /** Step down when the window's mean frame is longer than this (ms; under ~29.4 FPS)… */
  downMean: 34,
  /** …or when more than this share of its frames is slow (at 40 FPS, three frames in two seconds). */
  downSlowShare: 0.025,
  /**
   * Near the edge: the window's mean is over `nearMean` ms (under ~37 FPS) while some frames still make 60 FPS
   * (shorter than `fastFrame`, at least `nearFastShare` of them). The frames are then hovering between one and two
   * display frames, and a little more load (a drift's smoke thickening, the fire catching) tips them over two:
   * straight to 20 FPS on a 60 Hz display. Stepping down here keeps a margin above 30 FPS instead of waiting for the
   * slow frames. A steady 30 FPS (every frame two display frames, a 30 Hz display) is not near the edge.
   */
  nearMean: 24,
  fastFrame: 20,
  nearFastShare: 0.05,
  /**
   * Heavy moments the game announces (a drift: its smoke thickening and the fire catching for seconds; the rival
   * alongside): near the edge is judged over the shorter window, and no step is won back until this long (s) after
   * the last one, so the next drift starts on the step the last one needed instead of finding it again.
   */
  heavyHold: 20,
  /** Plainly slow: over this shorter window (s) the mean is over `downMean` or this share of frames is slow. */
  fastWindow: 1,
  fastSlowShare: 0.1,
  /** Two steps at once when the window's mean is this long (ms; under 20 FPS). */
  jumpMean: 50,
  /** After a change, frames are not judged for this long (s): the new buffers settle. */
  settle: 0.6,
  /**
   * Step up after this long (s) with clear room: mean frame under `upMean` ms (about 57 FPS: nearly every frame at
   * 60) and almost no slow frame. A step costs some 15–25% more than the one below it, so after climbing there is
   * still room for the heavier moments of a race (a long drift's smoke, the rival alongside) before 30 FPS.
   */
  upWindow: 8,
  upMean: 17.5,
  upSlowShare: 0.005,
  /** Hold (s) at the start of each race scene (after the loading screen, the VS screen, a restart, the pause). */
  startHold: 1.5,
  /** A step left within this long (s) of climbing to it gets blocked… */
  bounce: 6,
  /** …for this long (s), doubled at each new bounce, up to `blockMax`. */
  blockBase: 12,
  blockMax: 120,
  /** Frames longer than this (ms) are a pause (tab hidden, debugger, a load), not the game being slow. */
  ignore: 250,
  /** Frames kept for the windows (at 144 Hz, 6 s is 864). */
  history: 1000,
};

export interface FrameGovernor {
  /** Current step (index into LOAD_STEPS). */
  step: number;
  /** Seconds since the last change (frames are judged after GOVERNOR.settle). */
  since: number;
  /** Recent frame intervals (ms), newest last, since the last change. */
  frames: number[];
  /** Per step: blocked until this time (s of governor time) and how many bounces it had. */
  blockedUntil: number[];
  bounces: number[];
  /** When the current step was reached by climbing (s of governor time), or -1. */
  climbedAt: number;
  /** Governor time (s): the sum of the judged frames. */
  time: number;
  /** Lowest step allowed to climb back to (0 = the chosen quality). */
  floor: number;
  /** Off: the load stays as it is (benchmarks of the raw cost, the debug panel). */
  enabled: boolean;
  /** Changes so far (debug, benchmark). */
  changes: number;
  /** A heavy moment now (set by the game each frame), and when the last one was (s of governor time, -1 never). */
  heavy: boolean;
  heavyAt: number;
}

export interface GovernorChange { from: number; to: number; reason: 'slow' | 'room' }

export function createFrameGovernor(start = 0): FrameGovernor {
  const step = clampStep(start);
  return {
    step, since: 0, frames: [], blockedUntil: LOAD_STEPS.map(() => 0), bounces: LOAD_STEPS.map(() => 0),
    climbedAt: -1, time: 0, floor: 0, enabled: true, changes: 0, heavy: false, heavyAt: -1,
  };
}

/**
 * The frames that follow are not judged for `seconds` (plus the usual settling time), and the window starts over:
 * the start of a race scene, where the first frames carry the scene's set-up and say nothing about its pace.
 */
export function holdGovernor(governor: FrameGovernor, seconds = GOVERNOR.startHold): void {
  governor.since = Math.min(governor.since, -seconds);
  governor.frames.length = 0;
}

export function clampStep(step: number): number {
  return Number.isFinite(step) ? Math.max(0, Math.min(LOAD_STEPS.length - 1, Math.round(step))) : 0;
}

/**
 * Over the last `seconds`: the mean frame (ms), the share of frames slower than GOVERNOR.slowFrame and the share
 * shorter than GOVERNOR.fastFrame.
 */
export function frameWindow(frames: readonly number[], seconds: number): { mean: number; slowShare: number; fastShare: number; span: number; count: number } {
  let span = 0;
  let slow = 0;
  let quick = 0;
  let count = 0;
  for (let i = frames.length - 1; i >= 0 && span < seconds * 1000; i--) {
    span += frames[i];
    if (frames[i] > GOVERNOR.slowFrame) slow++;
    if (frames[i] < GOVERNOR.fastFrame) quick++;
    count++;
  }
  return { mean: count ? span / count : 0, slowShare: count ? slow / count : 0, fastShare: count ? quick / count : 0, span: span / 1000, count };
}

/**
 * One rendered frame `ms` long. Returns the change of step when there is one (the caller applies
 * LOAD_STEPS[change.to]). Frames over GOVERNOR.ignore are dropped.
 */
export function stepGovernor(governor: FrameGovernor, ms: number): GovernorChange | null {
  if (!Number.isFinite(ms) || ms <= 0 || ms > GOVERNOR.ignore) return null;
  const seconds = ms / 1000;
  governor.time += seconds;
  governor.since += seconds;
  if (governor.heavy) governor.heavyAt = governor.time;
  if (!governor.enabled || governor.since < GOVERNOR.settle) return null;
  governor.frames.push(ms);
  if (governor.frames.length > GOVERNOR.history) governor.frames.splice(0, governor.frames.length - GOVERNOR.history);

  const last = LOAD_STEPS.length - 1;
  const fast = frameWindow(governor.frames, GOVERNOR.fastWindow);
  const down = frameWindow(governor.frames, GOVERNOR.downWindow);
  const plainlySlow = fast.span >= GOVERNOR.fastWindow && (fast.mean > GOVERNOR.downMean || fast.slowShare > GOVERNOR.fastSlowShare);
  const slow = down.span >= GOVERNOR.downWindow && (down.mean > GOVERNOR.downMean || down.slowShare > GOVERNOR.downSlowShare);
  const edge = governor.heavy ? fast : down;
  const nearEdge = edge.span >= (governor.heavy ? GOVERNOR.fastWindow : GOVERNOR.downWindow) && edge.mean > GOVERNOR.nearMean && edge.fastShare >= GOVERNOR.nearFastShare;
  if (governor.step < last && (plainlySlow || slow || nearEdge)) {
    const from = governor.step;
    const to = Math.min(last, from + (Math.max(fast.mean, down.mean) > GOVERNOR.jumpMean ? 2 : 1));
    // Left soon after climbing to it: that step is too much for this machine for a while.
    if (governor.climbedAt >= 0 && governor.time - governor.climbedAt < GOVERNOR.bounce) {
      const hold = Math.min(GOVERNOR.blockMax, GOVERNOR.blockBase * 2 ** governor.bounces[from]);
      governor.bounces[from]++;
      governor.blockedUntil[from] = governor.time + hold;
    }
    return change(governor, from, to, 'slow');
  }
  const up = frameWindow(governor.frames, GOVERNOR.upWindow);
  const target = governor.step - 1;
  const afterHeavy = governor.heavyAt < 0 || governor.time - governor.heavyAt >= GOVERNOR.heavyHold;
  if (target >= governor.floor && up.span >= GOVERNOR.upWindow && up.mean < GOVERNOR.upMean && up.slowShare < GOVERNOR.upSlowShare
    && governor.time >= governor.blockedUntil[target] && afterHeavy) {
    const result = change(governor, governor.step, target, 'room');
    governor.climbedAt = governor.time;
    return result;
  }
  return null;
}

function change(governor: FrameGovernor, from: number, to: number, reason: GovernorChange['reason']): GovernorChange {
  governor.step = to;
  governor.since = 0;
  governor.frames.length = 0;
  governor.climbedAt = -1;
  governor.changes++;
  return { from, to, reason };
}
