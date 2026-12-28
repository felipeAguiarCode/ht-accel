/**
 * Arcade cabinet sounds, composed for Midnight Miami Drift (original, synthesized in Web Audio): tuned menu blips,
 * FM bells and analog synth-brass stabs in the style of late-90s/2000s Japanese racing cabinets — cursor,
 * confirm, countdown, checkpoint fanfare, GOAL fanfare, TIME UP, rank-up and drift skill-chain stingers.
 * Small struck clicks, the result jingles and the announcer's GO! come from the game's own synthesizer (R425,
 * src/audio/synth/), layered with them; the GO! has a short slap echo over the synth stab.
 */
import type { AudioLibrary } from './assets';
import type { WarningTone } from '../curveWarnings';
import { frequencyForNote as hz, playBrass, playFm, playNoise, playTone, type SynthKit } from './core';

/** rev / rev-move: a short engine blip when something is chosen / the selection moves in the main menus (R168). */
export type UiCue = 'cursor' | 'change' | 'confirm' | 'cancel' | 'error' | 'start' | 'shutter' | 'wipe' | 'rev' | 'rev-move' | 'count' | 'count-last';
export type ResultCue = 'goal' | 'record' | 'timeup';
/**
 * Rival race cues (R204, R210, R212): the headlight relay clicking twice (the rival's flash at the line), the
 * tyre screech of its arrival, the license card's stinger, the VS screen's impact, YOU WIN / YOU LOSE, the
 * low-SP warning and the lead. All original.
 */
export type BattleCue = 'flash' | 'screech' | 'card' | 'versus' | 'vs-draw' | 'win' | 'lose' | 'lead' | 'overtaken' | 'phone' | 'message' | 'talk';

const WARNING_NOTES: Record<WarningTone, readonly number[]> = {
  blue: [85],
  yellow: [86, 90],
  red: [91, 91, 95],
  route: [78, 85],
  hazard: [91, 82, 91],
};

export interface ArcadeSounds {
  ui(cue: UiCue): void;
  curveWarning(tone: WarningTone): void;
  /** Fades out a menu engine blip still sounding (the car select's full rev takes over). */
  stopRev(): void;
  /** 3, 2, 1 → step 3..1; GO → 0. */
  countdown(step: number): void;
  checkpoint(): void;
  result(cue: ResultCue, rank?: string): void;
  challenge(): void;
  /** Drift skill chain: a skill joins the chain (level 0..n raises the pitch). */
  skill(level: number): void;
  /** Style rank reached (0 = D … 6 = SSS). */
  styleRank(rank: number): void;
  chainBanked(points: number): void;
  chainLost(): void;
  /**
   * The DRAFTING counter (R292, NFS Underground 2 style): `in` a run starts (the air sucks the car in), `bank` its
   * points are paid (a cash-in stab, fuller for big runs).
   */
  draft(kind: 'in' | 'bank', points?: number): void;
  battle(cue: BattleCue): void;
}

/** The announcer's GO! (R227): the voice, then two quieter repeats as the cabinet's slap echo. */
export const GO_VOICE = { id: 'voice-go', volume: 1.05, echoes: [[0.09, 0.3], [0.19, 0.12]] as const };

/**
 * Menu engine blips: the garage's own pulls (synthesized with each car's pack), from the moment the revs climb. `gain`
 * brings the five to the same loudness.
 */
export const REV_BLIPS = [
  { id: 'proc-celero-gt-rev', at: 0.55, gain: 1 },
  { id: 'proc-chicane-rev', at: 0.80, gain: 1.35 },
  { id: 'proc-twin-mill-rev', at: 0.75, gain: 1.7 },
  { id: 'proc-anthracite-rev', at: 0.50, gain: 1.75 },
  { id: 'proc-bone-shaker-rev', at: 0.80, gain: 1.4 },
] as const;
/** Light and short: moving the selection gives a quick, quiet blip; choosing something a slightly fuller one. */
const REV = {
  move: { volume: 0.24, length: 0.43, minGap: 0.14 },
  pick: { volume: 0.42, length: 0.76, minGap: 0 },
};

export const ARCADE_SAMPLE_IDS = ['ui-cursor', 'ui-confirm', 'ui-cancel', 'ui-tick', 'ui-start', 'ui-error', 'jingle-finish-best', 'jingle-finish-good', 'jingle-finish-bad', GO_VOICE.id, ...REV_BLIPS.map(blip => blip.id)];

/** A-major arcade palette (MIDI notes). */
const A4 = 69;
const chord = (root: number, minor = false) => [root, root + (minor ? 3 : 4), root + 7];

export function createArcadeSounds(kit: SynthKit, library: AudioLibrary, ui: AudioNode, jingles: AudioNode, duck: (amount: number, seconds: number) => void): ArcadeSounds {
  const { context } = kit;
  const t = () => context.currentTime + 0.005;

  function layer(id: string, volume: number, delay = 0, target: AudioNode = ui): void {
    const buffer = library.peek(id);
    if (!buffer || kit.pool.full) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain).connect(target);
    const start = context.currentTime + delay;
    source.start(start);
    kit.pool.track(source, [gain], start + buffer.duration + 0.05);
  }

  const bell = (note: number, start: number, duration: number, volume: number, target = ui) =>
    playFm(kit, target, { frequency: hz(note), start, duration, volume, ratio: 2.75, index: 3.1, indexEnd: 0.2, attack: .002 });
  const ep = (note: number, start: number, duration: number, volume: number, target = jingles) =>
    playFm(kit, target, { frequency: hz(note), start, duration, volume, ratio: 1, index: 1.6, indexEnd: 0.3, attack: 0.004 });
  const brass = (notes: number[], start: number, duration: number, volume: number, brightness = 3200) =>
    notes.forEach(note => playBrass(kit, jingles, { frequency: hz(note), start, duration, volume: volume / Math.sqrt(notes.length), brightness }));
  const blip = (note: number, start: number, duration: number, volume: number, target = ui) => {
    const frequency = hz(note);
    playFm(kit, target, { frequency, start, duration, volume, ratio: 2, index: 1.65, indexEnd: .22, attack: .002, scoop: -.45 });
    playTone(kit, target, frequency * 2, start, Math.min(.027, duration), volume * .22, 'triangle');
  };
  /** Struck metal: FM with an inharmonic ratio, a fast decay. */
  const clink = (frequency: number, start: number, duration: number, volume: number) =>
    playFm(kit, ui, { frequency, start, duration, volume, ratio: 2.76, index: 3.2, indexEnd: 0.2, attack: 0.001 });
  const cymbal = (start: number, duration: number, volume: number) => playNoise(kit, jingles, start, duration, volume, 7000, 'highpass');
  const sweep = (start: number, duration: number, volume: number) => playNoise(kit, jingles, start, duration, volume, 600, 'bandpass', 9000, 1.2);
  const kick = (start: number, volume: number) => playTone(kit, jingles, 140, start, 0.16, volume, 'sine', 42);
  const arp = (notes: readonly number[], start: number, interval: number, volume: number, target = jingles) =>
    notes.forEach((note, index) => blip(note, start + index * interval, interval * 1.3, volume * (1 - index * .07), target));

  /** The story box's typing blips (R228): soft, a few notes apart, never closer than this (s). */
  const TALK_NOTES = [A4 + 12, A4 + 14, A4 + 16, A4 + 19, A4 + 21];
  let talkAt = -1;
  // One menu blip at a time: a new one fades the previous out, and fast scrolling skips blips closer than minGap.
  let revVoice: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  let revClip = -1;
  let revAt = -10;
  function stopRev(fade = 0.04): void {
    if (!revVoice) return;
    const now = context.currentTime;
    revVoice.gain.gain.cancelScheduledValues(now);
    revVoice.gain.gain.setTargetAtTime(0, now, fade / 3);
    try { revVoice.source.stop(now + fade + 0.02); } catch { /* Already stopped. */ }
    revVoice = null;
  }
  function rev(kind: keyof typeof REV): void {
    const style = REV[kind];
    const now = context.currentTime;
    if (now - revAt < style.minGap || kit.pool.full) return;
    // A different engine from the last one, so repeated selections don't sound like a loop.
    let pick = Math.floor(Math.random() * REV_BLIPS.length);
    if (pick === revClip) pick = (pick + 1) % REV_BLIPS.length;
    const { id, at, gain: level } = REV_BLIPS[pick];
    const buffer = library.peek(id);
    if (!buffer) return;
    stopRev();
    revClip = pick;
    revAt = now;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    const length = Math.min(style.length, buffer.duration - at);
    const start = now + 0.005;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(style.volume * level, start + 0.012);
    gain.gain.setValueAtTime(style.volume * level, start + length * 0.55);
    gain.gain.linearRampToValueAtTime(0, start + length);
    source.connect(gain).connect(ui);
    source.start(start, at);
    source.stop(start + length + 0.02);
    kit.pool.track(source, [gain], start + length + 0.05);
    const voice = { source, gain };
    revVoice = voice;
    source.onended = () => { if (revVoice === voice) revVoice = null; };
  }



  return {
    stopRev() { stopRev(0.06); },
    curveWarning(tone) {
      const now = t();
      const urgent = tone === 'red' || tone === 'hazard';
      if (urgent) duck(.18, .33);
      arp(WARNING_NOTES[tone], now, urgent ? .081 : .105, urgent ? .107 : .065);
    },
    ui(cue) {
      const now = t();
      switch (cue) {
        case 'rev': rev('pick'); break;
        case 'rev-move': rev('move'); break;
        case 'cursor':
          blip(87, now, 0.045, 0.072);
          layer('ui-cursor', 0.18);
          break;
        case 'count':
          // R317: the SELECT TIME's beep in its last ten seconds, a short square pip like the cabinets'.
          blip(84, now, 0.06, 0.06);
          break;
        case 'count-last':
          // The last three seconds: higher and doubled, with a little bell.
          blip(91, now, 0.05, 0.075); blip(91, now + 0.075, 0.05, 0.06);
          bell(103, now, 0.18, 0.03);
          break;
        case 'change':
          blip(88, now, 0.03, 0.06); blip(93, now + 0.035, 0.04, 0.06);
          layer('ui-tick', 0.35);
          break;
        case 'confirm':
          arp([76, 83, 88, 92], now, .036, .075, ui);
          bell(95, now + .11, .30, .065);
          layer('ui-confirm', .21);
          break;
        case 'cancel':
          blip(88, now, 0.06, 0.06); blip(81, now + 0.065, 0.09, 0.06);
          layer('ui-cancel', 0.3);
          break;
        case 'error':
          playTone(kit, ui, 110, now, 0.18, 0.09, 'square'); playTone(kit, ui, 104, now + 0.09, 0.2, 0.08, 'square');
          layer('ui-error', 0.3);
          break;
        case 'start':
          brass(chord(A4 + 12), now, 0.32, 0.22, 4200);
          bell(A4 + 24, now + 0.02, 0.6, 0.08);
          sweep(now, 0.4, 0.06);
          layer('ui-start', 0.28);
          break;
      }
    },

    countdown(step) {
      const now = t();
      if (step > 0) {
        const note = step >= 3 ? 73 : step === 2 ? 78 : 81;
        blip(note, now, .13, .115, jingles);
        bell(note + 12, now + .012, .2, .046, jingles);
      } else {
        // GO! (R227): the announcer over a bigger stab, a rising sweep and the kick.
        duck(0.55, 1.2);
        arp([81, 88, 93, 97], now, .048, .095);
        brass([...chord(A4), A4 + 12, A4 + 19], now, 0.7, 0.32, 5600);
        sweep(now, 0.55, 0.08);
        cymbal(now + 0.02, 1, 0.05);
        kick(now, 0.34);
        layer(GO_VOICE.id, GO_VOICE.volume, 0, jingles);
        for (const [delay, volume] of GO_VOICE.echoes) layer(GO_VOICE.id, volume, delay, jingles);
      }
    },

    checkpoint() {
      const now = t();
      duck(0.6, 1.4);
      arp([81, 86, 90, 93, 95], now, .055, .09);
      brass([57, 64, 69, 73, 83], now + .19, .52, .27, 4900);
      bell(97, now + .26, .54, .07, jingles);
      cymbal(now + .19, .64, .05);
      kick(now + .19, .24);
    },

    result(cue, rank = 'C') {
      const now = t();
      duck(0.85, 4.5);
      if (cue === 'timeup') {
        // Descending line that slows down, closing on a minor chord with a falling filter.
        const line = [76, 74, 72, 71, 69];
        line.forEach((note, index) => brass([note, note - 12], now + index * (0.16 + index * 0.03), 0.15 + index * 0.02, 0.22, 2400 - index * 300));
        brass(chord(57, true), now + 1.2, 1.2, 0.28, 1400);
        ep(45, now + 1.2, 1.6, 0.12);
        playTone(kit, jingles, hz(57), now + 1.25, 1.1, 0.06, 'sawtooth', hz(50));
        cymbal(now + 1.2, 1.4, 0.03);
        layer('jingle-finish-bad', 0.3, 2.9, jingles);
        return;
      }
      // GOAL: brass rhythm I · IV · V → I with a rising bell melody and a cymbal swell.
      const hits = [0, 0.15, 0.3];
      hits.forEach(time => brass(chord(A4), now + time, 0.12, 0.26));
      brass(chord(A4 + 5), now + 0.45, 0.3, 0.27);
      brass(chord(A4 + 7), now + 0.8, 0.28, 0.28);
      brass([...chord(A4), A4 + 12, A4 + 16], now + 1.1, 1.6, 0.34, 5200);
      [A4 + 16, A4 + 19, A4 + 21, A4 + 24, A4 + 28].forEach((note, index) => bell(note, now + index * 0.15, 0.5, 0.07, jingles));
      [A4 + 24, A4 + 28, A4 + 31, A4 + 36].forEach((note, index) => bell(note, now + 1.1 + index * 0.08, 1.2, 0.07, jingles));
      [0, 0.45, 0.8, 1.1].forEach(time => kick(now + time, 0.3));
      sweep(now + 0.7, 0.4, 0.06);
      cymbal(now + 1.1, 1.8, 0.07);
      if (cue === 'record') [A4 + 31, A4 + 36, A4 + 40, A4 + 43].forEach((note, index) => bell(note, now + 2 + index * 0.06, 0.8, 0.05, jingles));
      const follow = cue === 'record' || rank === 'S' || rank === 'A' ? 'jingle-finish-best' : 'jingle-finish-good';
      layer(follow, 0.32, 3.1, jingles);
    },

    challenge() {
      const now = t();
      [A4 + 12, A4 + 16, A4 + 19, A4 + 24].forEach((note, index) => bell(note, now + index * 0.06, 0.45, 0.08, jingles));
      brass(chord(A4 + 12), now + 0.24, 0.3, 0.18, 4000);
    },

    skill(level) {
      const now = t();
      const base = A4 + 12 + Math.min(12, level * 2);
      arp([base, base + 7], now, .048, .066);
      bell(base + 12, now + .056, .22, .035, jingles);
    },

    styleRank(rank) {
      const now = t();
      const root = A4 - 12 + [0, 2, 4, 5, 7, 9, 12][Math.max(0, Math.min(6, rank))];
      // Power-chord stinger, brighter and longer as the rank climbs.
      brass([root, root + 7, root + 12], now, 0.18 + rank * 0.03, 0.22 + rank * 0.02, 2600 + rank * 500);
      bell(root + 24, now + 0.02, 0.35, 0.05 + rank * 0.006, jingles);
      if (rank >= 4) sweep(now, 0.3, 0.05);
      if (rank >= 6) cymbal(now + 0.05, 0.9, 0.05);
    },

    chainBanked(points) {
      const now = t();
      const big = points >= 20000;
      blip(83, now, 0.06, 0.07, jingles); blip(88, now + 0.06, 0.25, 0.07, jingles);
      [A4 + 12, A4 + 19, A4 + 24].forEach((note, index) => bell(note + (big ? 5 : 0), now + 0.05 + index * 0.05, 0.5, 0.06, jingles));
      if (big) brass(chord(A4 + 5), now + 0.18, 0.4, 0.2, 4500);
    },

    draft(kind, points = 0) {
      const now = t();
      if (kind === 'in') {
        // Sucked in: a rising rush of air and a soft low thump.
        playNoise(kit, jingles, now, 0.42, 0.13, 320, 'bandpass', 2600, 1.1);
        playTone(kit, jingles, 92, now + 0.02, 0.2, 0.05, 'sine', 54);
        blip(A4 + 19, now + 0.16, 0.05, 0.022, jingles);
        return;
      }
      // Cash-in: the air lets go (a falling whoosh), then a bright stab and two bells, fuller for a big run.
      const big = points >= 1500;
      playNoise(kit, jingles, now, 0.26, 0.12, 3400, 'bandpass', 700, 1.2);
      brass(chord(A4 + 7), now + 0.06, 0.2 + (big ? 0.14 : 0), 0.16, 3800);
      bell(A4 + 19, now + 0.08, 0.32, 0.055, jingles);
      bell(A4 + 26, now + 0.13, 0.4, 0.05, jingles);
      if (big) { cymbal(now + 0.08, 0.6, 0.035); bell(A4 + 31, now + 0.2, 0.5, 0.04, jingles); }
    },

    chainLost() {
      const now = t();
      playTone(kit, jingles, hz(64), now, 0.22, 0.07, 'square', hz(52));
      playTone(kit, jingles, hz(57), now + 0.12, 0.3, 0.06, 'square', hz(45));
    },

    battle(cue) {
      const now = t();
      switch (cue) {
        case 'flash':
          // Headlight relay (the rival flashing at the line): two dry clicks, each a short tick of filtered noise
          // with a tiny body thump.
          for (const at of [0, 0.31]) {
            playNoise(kit, ui, now + at, 0.025, 0.16, 3200, 'bandpass', undefined, 2.2);
            playTone(kit, ui, 180, now + at, 0.03, 0.05, 'square', 90);
          }
          break;
        case 'screech':
          // The rival's tyres in its braking slide (R212): a narrow band of noise squealing down in pitch with two
          // wavering tones over it, and the rumble of the slide under them, about two seconds.
          playNoise(kit, jingles, now, 2.1, 0.16, 2900, 'bandpass', 1900, 7);
          playNoise(kit, jingles, now + 0.05, 1.9, 0.09, 1500, 'bandpass', 1100, 4);
          playNoise(kit, jingles, now, 1.8, 0.07, 380, 'lowpass', 160, 0.8);
          playTone(kit, jingles, 1420, now + 0.04, 1.7, 0.035, 'triangle', 1180);
          playTone(kit, jingles, 1755, now + 0.12, 1.45, 0.022, 'triangle', 1460);
          break;
        case 'card':
          // The license card (R212): a rising sweep into a minor power stab with a bright bell on top.
          duck(0.6, 1.4);
          sweep(now, 0.35, 0.08);
          brass([A4 - 12, A4 - 5, A4], now + 0.28, 0.42, 0.34, 4200);
          brass([A4 - 9, A4 - 2, A4 + 3], now + 0.72, 0.6, 0.3, 5200);
          bell(A4 + 27, now + 0.72, 0.8, 0.07, jingles);
          kick(now + 0.28, 0.32);
          kick(now + 0.72, 0.3);
          cymbal(now + 0.72, 1, 0.05);
          // Then the rival's little theme while it talks (R228): a minor riff on an electric piano over a pulsing
          // bass and light hats, closing on a brass chord. Original, about two and a half seconds.
          {
            const riff: [number, number, number][] = [[12, 0, 0.16], [15, 0.18, 0.16], [19, 0.36, 0.3], [17, 0.72, 0.16], [15, 0.9, 0.16], [12, 1.08, 0.5]];
            const at = now + 1.25;
            riff.forEach(([note, start, length]) => ep(A4 + note, at + start, length, 0.05));
            [0, 0.36, 0.72, 1.08].forEach(start => playTone(kit, jingles, hz(A4 - 24), at + start, 0.16, 0.05, 'sawtooth'));
            for (let i = 0; i < 8; i++) cymbal(at + i * 0.18, 0.04, 0.018);
            brass(chord(A4 - 12, true), at + 1.08, 0.75, 0.2, 3000);
          }
          break;
        case 'talk': {
          // A typing blip of the story box.
          if (now - talkAt < 0.045) break;
          talkAt = now;
          const note = TALK_NOTES[Math.floor(Math.random() * TALK_NOTES.length)];
          playTone(kit, ui, hz(note), now, 0.028, 0.016, 'square');
          break;
        }
        case 'phone':
          // The arrival phone: two buzzes of the vibration motor, then a short two-note chime.
          for (const at of [0, 0.45]) {
            playTone(kit, ui, 150, now + at, 0.3, 0.045, 'square');
            playTone(kit, ui, 157, now + at, 0.3, 0.03, 'square');
          }
          bell(A4 + 19, now + 0.85, 0.35, 0.04);
          bell(A4 + 24, now + 0.97, 0.45, 0.04);
          break;
        case 'message':
          // A bubble lands (R241): a messenger-style "pop-pop", two quick bright notes, each dropping fast in pitch
          // like a water drop, with a tiny click on the first and a glint on the second. Original and synthesised.
          playNoise(kit, ui, now, 0.012, 0.05, 5200, 'bandpass', undefined, 1.5);
          playTone(kit, ui, 1320, now, 0.06, 0.13, 'sine', 760);
          playTone(kit, ui, 1760, now + 0.085, 0.075, 0.12, 'sine', 1040);
          playTone(kit, ui, 3520, now + 0.085, 0.035, 0.025, 'triangle', 2600);
          break;
        case 'versus':
          // VS impact: sub thump, a noise crack and a falling low brass hit.
          duck(0.7, 1.2);
          kick(now, 0.42);
          playTone(kit, jingles, 82, now, 0.6, 0.22, 'sine', 38);
          playNoise(kit, jingles, now, 0.32, 0.14, 1800, 'lowpass', 300, 0.9);
          brass([A4 - 24, A4 - 17, A4 - 12], now + 0.02, 0.7, 0.3, 2400);
          arp([72, 75, 82, 87], now + .078, .048, .07);
          cymbal(now + 0.04, 1.2, 0.05);
          break;
        case 'win':
          duck(0.85, 3);
          [0, 0.14, 0.28].forEach(time => brass(chord(A4 + 2), now + time, 0.1, 0.26));
          brass([...chord(A4 + 7), A4 + 19], now + 0.44, 0.3, 0.28);
          brass([...chord(A4 + 2), A4 + 14, A4 + 18], now + 0.76, 1.4, 0.34, 5200);
          [A4 + 14, A4 + 18, A4 + 21, A4 + 26].forEach((note, index) => bell(note, now + 0.76 + index * 0.08, 1, 0.07, jingles));
          [0, 0.44, 0.76].forEach(time => kick(now + time, 0.3));
          cymbal(now + 0.76, 1.6, 0.06);
          break;
        case 'lose': {
          duck(0.85, 3);
          const line = [74, 72, 70, 69];
          line.forEach((note, index) => brass([note, note - 12], now + index * 0.2, 0.18, 0.22, 2200 - index * 300));
          brass(chord(50, true), now + 0.85, 1.3, 0.28, 1300);
          playTone(kit, jingles, hz(50), now + 0.9, 1.1, 0.06, 'sawtooth', hz(43));
          break;
        }
        case 'lead':
          arp([81, 88, 93], now, .052, .072);
          break;
        case 'overtaken':
          playNoise(kit, jingles, now, .21, .065, 3900, 'bandpass', 650, 1.7);
          arp([85, 78, 76], now + .026, .057, .085);
          break;
        case 'vs-draw':
          // The VS being drawn (R220): a pen-stroke hiss rising under a shimmer.
          playNoise(kit, jingles, now, 0.95, 0.05, 1800, 'bandpass', 7200, 2.2);
          playNoise(kit, jingles, now + 0.25, 0.8, 0.035, 3200, 'bandpass', 9000, 3);
          [A4 + 12, A4 + 19, A4 + 24].forEach((note, index) => bell(note, now + 0.2 + index * 0.24, 0.5, 0.025, jingles));
          break;
      }
    },

  };
}
