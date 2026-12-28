/**
 * R293, R412: the race's interface rehearsed, unseen, while the loading screen is up.
 *
 * The first time the browser draws a kind of effect (a blur, a word filled with a gradient, a clip, a blend mode) it
 * builds a GPU program for it, on the same GPU thread that runs the game's WebGL. Building it is quick; the graphics
 * driver then looks it up in its cache on disk, and that has cost anything from 70 ms to 58 s with the picture still.
 *
 * The same element asks for different programs at rest, in motion and beside other elements, so neither a still HUD nor a
 * copy of one is enough: the needles' sweep, the song's tag and the GO! froze the start with their copies drawn. The race's
 * own HUD plays the start this race will have (the lamps with the revs climbing through every zone, or the rolling digits,
 * or the flying lap) and what the first seconds bring: the song, a checkpoint, a change of place, the draft, a drift with
 * its chain. Then it is put back as the race left it. A few samples cover the effects only a crash or a drift asks for.
 *
 * It all happens over the loading screen at an opacity below one step of colour (`.warm-ghost` and `body.warming #hud` in
 * src/styles/controls.css), so the player sees none of it. From R299 to R411 it sat under it, and the browser does not
 * draw what an opaque layer covers.
 *
 * A round played while the rest of the loading holds the page skips frames, and an effect with it: `rehearsed` waits for
 * a smooth one. Only once per visit for each kind of start; the browser keeps the programs until the page closes.
 */
import type { CurveWarning } from '../curveWarnings';
import { LAUNCH, STAGES, type GameState } from '../game';
import type { SkillChain } from '../skills';
import type { DraftMeter } from './draftMeter';
import { DRIFT_CALL_WORDS, type DriftCallView } from './driftCall';
import type { RaceHud } from './hud';
import { createOnomatopoeia, type SfxKind } from './onomatopoeia';
import type { LightPhase, StartLights } from './startLights';

/** The rehearsal's clock (s). The lamps come quicker than the real ones, each long enough for its animation. */
export const WARM = {
  red: 0.5, yellow: 0.9, green: 1.3, drift: 1.5, round: 2.9,
  /** When the rolling start's HUD comes in with the 3, and between two digits. */
  digits: 0.25, digit: 0.35,
  /** A round counts when no frame of it took longer than this (ms). */
  smooth: 70,
  /** Longest wait for that round once the rest is loaded (s). */
  limit: 8,
  /** Blur radii (px) of the interface's shadows, each a program of its own: from a caption's to the biggest glow. */
  blurs: [1, 2, 4, 6, 8, 12, 16, 22, 30, 44, 64],
  /** Pixels of a blurred shape that fills its texture, with the pixel of border the browser adds on each side. */
  fullShapes: [30, 62],
};
const GRADES = ['perfect', 'good', 'spin', 'bog'] as const;
const TONES = ['blue', 'yellow', 'red', 'hazard'] as const;
/** Every corner sign, one after the other through the round (each is drawn its own way). */
const WARNINGS: CurveWarning[] = (['gentle', 'bend', 'sharp', 'hairpin', 'chicane', 'fork', 'hazard', 'divider'] as const)
  .map((shape, index) => ({ at: 0, shape, tone: TONES[shape === 'hazard' ? 3 : index % 3], left: index % 2 === 1 }));
/** Side, and place on the screen, of the words rehearsed together: over the road and cut by the lower edge. */
const SFX_SPOTS = [[-1, .28, .97], [1, .72, .97], [-1, .36, .6], [1, .64, .6]] as const;
const SFX_KINDS: SfxKind[] = ['scrape', 'crash', 'entry', 'nearmiss', 'transfer', 'combo', 'shift'];
/** Seconds each sign stays. */
const SIGN = WARM.round / WARNINGS.length;
/** Seconds in each gear once under way: longer than a gear change on the dial takes. */
const GEAR = 0.26;

/** How the race opens: from the line with the lamps, rolling with the digits, or straight into a flying lap. */
export type StartKind = 'lights' | 'rolling' | 'lap';

/** The race's own interface. */
export interface WarmStage {
  kind: StartKind;
  root: HTMLElement;
  hud: RaceHud;
  lights: StartLights;
  draft: DraftMeter;
  driftCall: DriftCallView;
  duelCall: DriftCallView;
  /** The rivals' panel with the player in another place (`turn` counts up), `time` s into the race. */
  battle(turn: number, time: number): void;
  /** Everything back as the race's setup left it. */
  restore(): void;
}

export interface WarmOverlays {
  /** The HUD belongs to the rehearsal: the race does not write on it meanwhile. */
  readonly playing: boolean;
  /** Rounds played, and whether one of them was smooth. */
  readonly report: { rounds: number; smooth: boolean };
  /** Call it with the rest loaded: until one smooth round was drawn this visit (at once if it was), or `WARM.limit` s. */
  rehearsed(): Promise<void>;
  stop(): void;
}

const seen = new Set<StartKind>();

/**
 * Layers as the HUD moves them: whole, faded, with a shadow and brightened; square to the pixels, between two of them,
 * scaled and skewed; plain and inside a rounded box. The compositor has a program for each way of putting one on the screen.
 */
function layerSamples(): string {
  const sizes = ['', ' wide'];
  const moves = ['none', 'translate(.5px,.5px)', 'scale(1.1)', 'skewX(-10deg)'];
  const looks = ['opacity:1', 'opacity:.5', 'filter:drop-shadow(0 3px 5px #000)', 'filter:brightness(1.6)'];
  return sizes.flatMap(size => moves.flatMap(move => looks.map(look =>
    `<span class="${size}"><i style="${look};transform:${move}">8</i></span><i class="${size}" style="${look};transform:${move}">8</i>`))).join('');
}

/**
 * One layer with a soft shadow among plain, slanted, cut and outlined shapes. A shadow splits the painting of its layer in
 * two, and what is painted after it needs a program of its own.
 */
function paintSamples(): string {
  const shapes = ['#fff', '#fff8', 'linear-gradient(90deg,#fff,#345)', 'radial-gradient(#fff,#345)'].flatMap(paint => ['', ' skew', ' cut', ' round', ' edge'].map(kind => `<i class="${kind}" style="background:${paint}"></i>`)).join('');
  const word = '<b style="text-shadow:0 0 14px #000,0 0 40px #fff">8</b>';
  const path = '<svg viewBox="0 0 40 20"><path d="M2 18L18 2h20L22 18z" fill="#fff" stroke="#000"/><circle cx="30" cy="9" r="6" fill="none" stroke="#fff8" stroke-width="3"/></svg>';
  // Small letters after a drawn shape: a clock beside a dial.
  return (word + shapes + path + '<em>8</em><s>8</s>' + path + '<s>0:18</s>').repeat(2);
}

/**
 * A word, a disc and a cut-out per blur: whole in one row, across the edge of the screen in the other. The last row is
 * ovals that fill their texture to the pixel: the browser samples a full one another way. It keeps a pixel of border
 * around the shape, in textures of 32, 64…, so they are 30 and 62 pixels of the screen wide, whatever the blur.
 */
function blurSamples(): string {
  const sample = (blur: number) => `<b style="text-shadow:0 0 ${blur}px #000">8</b><i style="box-shadow:0 0 ${blur}px #fff, inset 0 0 ${blur}px #000"></i><u style="filter:drop-shadow(0 0 ${blur}px #000)">8</u>`;
  const row = WARM.blurs.map(sample).join('');
  const density = window.devicePixelRatio || 1;
  const oval = (blur: number) => WARM.fullShapes.map(size => `<i style="width:${size / density}px;height:${size / density}px;box-shadow:0 0 ${blur / density}px #000"></i>`).join('');
  return `<p>${row}</p><p>${row}</p><p class="ovals">${WARM.blurs.filter(blur => blur < 40).map(oval).join('')}</p>`;
}

/** Play the start on the race's own HUD, over and over, until stopped. */
export function warmOverlays(stage: WarmStage, state: GameState, chain: SkillChain): WarmOverlays {
  const { kind, root, hud, lights, draft, driftCall, duelCall } = stage;
  const ghost = document.createElement('div');
  ghost.className = 'warm-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  const layer = (name: string, html = '') => {
    const node = document.createElement('div');
    node.className = `warm-ghost-${name}`;
    node.innerHTML = html;
    ghost.append(node);
    return node;
  };
  const words = SFX_SPOTS.map(([, x, y]) => createOnomatopoeia(layer('sfx'), () => ({ x, y })));
  layer('blurs', blurSamples());
  layer('layers', layerSamples());
  layer('paints', paintSamples());
  document.body.append(ghost);
  document.body.classList.add('warming');
  // Nothing of this is read out loud.
  root.setAttribute('aria-hidden', 'true');
  // Copies: the rehearsal drives them, the race's own state is never touched.
  const actor: GameState = { ...state, challenge: { ...state.challenge } };
  const { idle } = LAUNCH;
  const { redline } = state.car;

  let done: () => void = () => undefined;
  let limit = 0;
  let playing = true;
  let round = 0;
  let time = Infinity;
  let shown = -1;
  let digit = 0;
  let said = 0;
  let worst = 0;
  let last = performance.now();
  let frame = 0;

  function begin(): void {
    time = 0; shown = -1; digit = 4; worst = 0;
    stage.restore();
    // The rolling start hides the HUD for its opening shots.
    root.classList.toggle('hidden', kind === 'rolling');
    if (kind === 'lights') { lights.show(state.car); hud.sweep(); }
    // A rolling start is under way before the HUD is on: the song's tag is gone by then, and comes back with the next song.
    if (kind !== 'rolling' || round % 2) hud.nowPlaying('NOW PLAYING', '再生中', 1.6);
    said = 0;
  }

  /** The lamps, or the rolling digits, up to the green. */
  function open(phase: LightPhase): void {
    if (kind === 'lights') lights.update(phase, actor.rpm);
    if (kind === 'rolling') {
      const cue = 3 - Math.floor((time - WARM.digits) / WARM.digit);
      if (cue !== digit && cue > 0 && cue < 4) {
        digit = cue;
        root.classList.remove('hidden');
        lights.rollingCue(String(cue));
        lights.boostChoice(cue === 3 ? 'available' : 'off');
      }
    }
    if (phase === shown) return;
    shown = phase;
    if (phase !== 3) return;
    if (kind === 'lights') lights.result(GRADES[round % GRADES.length]);
    if (kind === 'rolling') { lights.boostChoice(null); lights.rollingCue('GO!'); }
    hud.checkpoint(20, STAGES[0]?.name ?? '', 1);
    hud.flashChallenge();
  }

  function step(dt: number): void {
    time += dt;
    const phase: LightPhase = time >= WARM.green ? 3 : time >= WARM.yellow ? 2 : time >= WARM.red ? 1 : 0;
    // Up to the limiter at the line; then through the gears, up and back down, into the red before each change.
    const driving = kind === 'lap' ? time : time - WARM.green;
    const pull = driving > 0 ? .55 + .5 * (driving % GEAR) / GEAR : 1.1 * time / WARM.green;
    actor.rpm = idle + (redline - idle) * Math.min(1, pull);
    open(phase);
    // Every tyre and crash word, two sets a round: each lives half of it.
    if (said < 2 && time >= said * WARM.round / 2) {
      SFX_SPOTS.forEach(([side], index) => words[index].trigger(SFX_KINDS[(index + said * SFX_SPOTS.length) % SFX_KINDS.length], side, true));
      said++;
    }
    const drifting = time >= WARM.drift && time < WARM.round - .4;
    if (drifting && !actor.drifting) {
      hud.note('NOTE', 'good');
      hud.onSkillEvent({ type: 'hype', text: 'HYPE!', level: 1 + round % 3 });
      driftCall.show({ ...DRIFT_CALL_WORDS.strong[0], strong: true }, round % 2 ? 1 : -1);
      duelCall.show({ ...DRIFT_CALL_WORDS.strong[1], strong: true, tone: 'red' }, 0);
    }
    if (!drifting && actor.drifting) {
      hud.onSkillEvent({ type: 'chain-banked', total: 5000, credit: 5000, skills: 3 });
      draft.bank(1500);
    }
    draft.update({ run: { active: (phase === 3 || kind === 'lap') && time < WARM.round - .4, time, out: 0, points: time * 500 }, charge: Math.min(1, time / WARM.drift), active: true, blur: true }, dt);
    if (phase === 3 || kind === 'lap') stage.battle(Math.floor(time / .35), time);
    actor.drifting = drifting;
    actor.slip = drifting ? .6 : 0;
    const { gears } = state.car;
    const change = Math.floor(Math.max(0, driving) / GEAR) % (2 * gears - 2);
    actor.gear = 1 + (change < gears ? change : 2 * gears - 2 - change);
    actor.speed = 40 + time * 80;
    actor.shiftFeedback = change % 2 ? 'TROCA PERFEITA' : '';
    actor.shiftFeedbackTime = change % 2 ? .3 : 0;
    actor.score = time * 1000;
    actor.challenge.progress = actor.challenge.target * Math.min(1, time / WARM.round);
    hud.update(actor, { ...chain, active: drifting, multiplier: 1 + (round % 5) * 2 }, dt, WARNINGS[Math.min(WARNINGS.length - 1, Math.floor(time / SIGN))]);
    if (time < WARM.round) return;
    if (worst <= WARM.smooth) { seen.add(kind); done(); }
    round++;
    begin();
  }

  function stop(): void {
    if (!playing) return;
    playing = false;
    cancelAnimationFrame(frame);
    window.clearTimeout(limit);
    for (const word of words) word.clear();
    ghost.remove();
    // At once: no panel fades or slides back to its place in sight of the player.
    root.classList.add('rh-still');
    stage.restore();
    root.classList.remove('hidden');
    root.removeAttribute('aria-hidden');
    void root.offsetWidth;
    root.classList.remove('rh-still');
    document.body.classList.remove('warming');
    done();
  }

  // Frames actually drawn move the clock: a page held by the loading does not skip half of the start.
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    worst = Math.max(worst, now - last);
    last = now;
    if (time === Infinity) begin();
    step(dt);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return {
    get playing() { return playing; },
    get report() { return { rounds: round, smooth: seen.has(kind) }; },
    rehearsed() {
      if (seen.has(kind) || !playing) return Promise.resolve();
      // R413: the round under way lost frames to the loading and will not count: a new one now, not after it.
      if (worst > WARM.smooth && time !== Infinity) { round++; begin(); }
      return new Promise<void>(resolve => { done = resolve; limit = window.setTimeout(resolve, WARM.limit * 1000); });
    },
    stop,
  };
}
