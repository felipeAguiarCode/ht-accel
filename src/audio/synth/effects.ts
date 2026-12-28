/**
 * The race and menu effects, made from code (R425): tyres, wind, scrapes, crashes, glass, backfires, the gearbox,
 * passing cars, the blow-off valve, the announcer's GO! and the interface clicks. Each function writes one mono sound
 * from oscillators, noise and resonators; nothing is recorded. The levels are those of the recordings they replaced,
 * so the mix in sfx.ts and arcade.ts stays as it was tuned.
 */
import { decayRate, Filter, levelled, looped, randomFrom, RATE, resonator, samples, TAU, wander, type Samples } from './dsp';

/** Struck object: partials [Hz, ring s, level] set off at `at` seconds. */
function strike(out: Samples, at: number, partials: readonly (readonly [number, number, number])[], level = 1): void {
  const start = Math.round(at * RATE);
  for (const [frequency, ring, gain] of partials) {
    const step = TAU * frequency / RATE, fall = decayRate(ring), end = Math.min(out.length, start + Math.ceil(ring * RATE));
    let envelope = gain * level;
    for (let i = start; i < end; i++) { out[i] += Math.sin((i - start) * step) * envelope; envelope *= fall; }
  }
}

/** A burst of coloured noise with a hard start. */
function burst(out: Samples, random: () => number, at: number, ring: number, level: number, cutoff: number, q = 0.8, type: 'low' | 'band' | 'high' = 'band'): void {
  const start = Math.round(at * RATE), end = Math.min(out.length, start + Math.ceil(ring * RATE));
  const filter = new Filter(cutoff, q), fall = decayRate(ring);
  let envelope = level;
  for (let i = start; i < end; i++) {
    const attack = Math.min(1, (i - start + 1) / 24);
    out[i] += filter.run(random() * 2 - 1)[type] * envelope * attack;
    envelope *= fall;
  }
}

/** A falling thump: the body of a hit. */
function thump(out: Samples, at: number, from: number, to: number, ring: number, level: number): void {
  const start = Math.round(at * RATE), end = Math.min(out.length, start + Math.ceil(ring * RATE)), fall = decayRate(ring);
  let phase = 0, envelope = level;
  for (let i = start; i < end; i++) {
    phase += TAU * (to + (from - to) * Math.exp(-(i - start) / (0.028 * RATE))) / RATE;
    out[i] += Math.sin(phase) * envelope;
    envelope *= fall;
  }
}

/**
 * Rubber sliding on tarmac: the tread sticks and slips about a thousand times a second. Each tyre is an unsteady tone
 * with a strong second harmonic, roughened by the grain of the road; `pitch` and `loud` shape it over time.
 */
function squeal(seconds: number, seed: number, tyres: readonly number[], pitch: (t: number) => number, loud: (t: number) => number): Samples {
  const out = samples(seconds), random = randomFrom(seed);
  for (const frequency of tyres) {
    const drift = wander(random, 7), shake = wander(random, 85), grain = wander(random, 260), breath = wander(random, 4);
    const band = new Filter(frequency, 9), upper = new Filter(frequency * 2, 14), dull = new Filter(2300, 0.6);
    let phase = random() * TAU;
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE, f = frequency * pitch(t) * (1 + 0.035 * drift() + 0.022 * shake());
      phase += TAU * f / RATE;
      const rough = 0.72 + 0.28 * grain(), noise = random() * 2 - 1;
      const tone = Math.sin(phase) + 0.92 * Math.sin(2 * phase + 0.6) + 0.10 * Math.sin(3 * phase) + 0.05 * Math.sin(4 * phase);
      const scrub = band.run(noise).band * 0.42 + upper.run(noise).band * 0.26;
      out[i] += dull.run(tone * rough * 0.5 + scrub).low * (0.8 + 0.2 * breath()) * loud(t);
    }
  }
  return out;
}

const tyreLoop = () => levelled(looped(squeal(3.3, 0x7143, [905, 985, 1062, 1390], () => 1, () => 1), 0.3), -19.2, -7, false);

/** Several slides one after another, each with its own rise and fall: the game takes a different slice every time. */
function tyreChirps(): Samples {
  const hump = (t: number) => { const u = (t * 1.9) % 1; return 0.55 + 0.45 * Math.sin(Math.PI * u) ** 0.6; };
  return levelled(squeal(5.6, 0x51de, [968, 1050, 1435], t => 1.06 - 0.12 * ((t * 1.9) % 1) + 0.03 * Math.sin(t * 5), hump), -18.7, -6);
}

/** Air over the body: deep noise with a thin upper layer, swelling slowly. */
function wind(): Samples {
  const out = samples(6.6), random = randomFrom(0x3177);
  const deep = new Filter(110, 0.6), body = new Filter(620, 0.5), slow = wander(random, 0.9), flutter = wander(random, 6);
  for (let i = 0; i < out.length; i++) {
    const noise = random() * 2 - 1, swell = 1 + 0.16 * slow() + 0.10 * flutter();
    out[i] = (deep.run(noise).low * 2.1 + body.run(noise).low * 0.42) * swell;
  }
  return levelled(looped(out, 0.6), -19.8, -8, false);
}

/** Bodywork dragged along steel: the panel's own notes, kept ringing by thousands of tiny snags. */
function scrape(): Samples {
  const out = samples(3.8), random = randomFrom(0x5c4a);
  const modes = ([[604, .07, 1], [662, .09, 1.35], [715, .07, 1], [1301, .05, .42], [1990, .035, .22], [3120, .02, .11], [4650, .012, .07], [212, .05, .3]] as const)
    .map(([frequency, ring, gain]) => ({ run: resonator(frequency, ring), gain }));
  const press = wander(random, 5), chatter = wander(random, 38);
  let snag = 0;
  for (let i = 0; i < out.length; i++) {
    if (random() < 420 / RATE) snag = 0.5 + random();
    snag *= 0.988;
    const input = (random() * 2 - 1) * (0.22 + snag) * (1 + 0.45 * press()) * (0.75 + 0.35 * chatter());
    let value = 0;
    for (const mode of modes) value += mode.run(input) * mode.gain;
    out[i] = value;
  }
  return levelled(looped(out, 0.4), -19.8, -7, false);
}

/** Sheet metal folding: overlapping crunches that get softer and rarer. */
function crumple(out: Samples, random: () => number, from: number, seconds: number, grains: number, level: number): void {
  for (let i = 0; i < grains; i++) {
    const at = from + seconds * (i / grains) ** 1.5 * (0.8 + 0.4 * random());
    const fade = (1 - i / grains) ** 1.2;
    burst(out, random, at, 0.05 + 0.20 * random(), level * fade * (0.4 + 0.6 * random()), 130 * 2 ** (random() * 5.2), 1.1);
  }
}

const PANEL: readonly (readonly [number, number, number])[] = [[143, .5, .5], [231, .42, .42], [377, .36, .36], [514, .4, .3], [823, .3, .24], [1187, .26, .2], [1733, .2, .16], [2561, .16, .12], [3890, .1, .09]];

function heavyCrash(): Samples {
  const out = samples(1.6), random = randomFrom(0xc4a5);
  thump(out, 0, 175, 58, 0.42, 0.8);
  burst(out, random, 0, 0.22, 1.5, 2600, 0.5, 'low');
  strike(out, 0.004, PANEL, 0.55);
  crumple(out, random, 0.02, 1.05, 60, 1.5);
  burst(out, random, 0.12, 0.7, 0.5, 900, 0.4);
  thump(out, 0.13, 130, 62, 0.3, 0.8);
  strike(out, 0.14, PANEL.map(([f, r, g]) => [f * 1.13, r * .8, g] as const), 0.4);
  // Bits that land afterwards.
  for (let i = 0; i < 16; i++) {
    const at = 0.4 + 1.1 * random() ** 1.3, tone = 1500 * 2 ** (random() * 2);
    strike(out, at, [[tone, .05, .1], [tone * 1.58, .035, .07]], 0.4 + 0.6 * random());
    burst(out, random, at, 0.02, 0.10, tone, 2);
  }
  return levelled(out, -22.4, -2);
}

function thud(): Samples {
  const out = samples(0.54), random = randomFrom(0x7d02);
  thump(out, 0, 150, 60, 0.5, 0.95);
  burst(out, random, 0, 0.24, 1.5, 2400, 0.5, 'low');
  strike(out, 0.002, PANEL, 0.5);
  crumple(out, random, 0.01, 0.34, 26, 1.5);
  return levelled(out, -14.6, -2.2);
}

/** A window going: one sharp crack, then dozens of splinters, each a tiny bell. */
function glass(): Samples {
  const out = samples(2.3), random = randomFrom(0x61a5);
  burst(out, random, 0, 0.13, 1.1, 3400, 0.4, 'high');
  burst(out, random, 0.03, 0.5, 0.40, 4600, 0.5);
  burst(out, random, 0, 0.55, 0.9, 520, 0.4);
  crumple(out, random, 0.05, 1.5, 36, 0.4);
  for (let i = 0; i < 120; i++) {
    const at = 2 * random() ** 2.1, tone = 1700 * 2 ** (random() * 2.4), ring = 0.03 + 0.14 * random();
    strike(out, at, [[tone, ring, 1], [tone * 1.47, ring * .7, .6], [tone * 2.09, ring * .5, .35]], 0.30 * (0.3 + 0.7 * random()) * (1 - at / 2.6));
    if (i % 3 === 0) burst(out, random, at, 0.03, 0.22 * (1 - at / 2.4), 1200 + 3000 * random(), 0.8);
  }
  thump(out, 0, 210, 90, 0.1, 0.5);
  return levelled(out, -19.2, -2);
}

/** Fuel going off in the exhaust: a bang that the pipe turns into a few low notes. */
function backfire(seed: number, seconds: number, pipe: readonly number[], pops: readonly (readonly [number, number])[], level: number): Samples {
  const out = samples(seconds), random = randomFrom(seed);
  const tubes = pipe.map((frequency, i) => ({ run: resonator(frequency, 0.11 / (1 + i * 0.25)), gain: 1 / (1 + i * 0.22) }));
  const raw = samples(seconds);
  for (const [at, strength] of pops) {
    burst(raw, random, at, 0.30, strength, 1700, 0.6, 'low');
    thump(raw, at, pipe[0] * 1.7, pipe[0] * 0.8, 0.12, strength * 0.2);
  }
  for (let i = 0; i < out.length; i++) {
    let value = raw[i] * 0.5;
    for (const tube of tubes) value += tube.run(raw[i]) * tube.gain * 3.2;
    out[i] = Math.tanh(value * 1.6);
  }
  return levelled(out, level, -2);
}

/** The gear going home: the fork, then the dog ring. */
function gearShift(): Samples {
  const out = samples(0.3), random = randomFrom(0x6ea4);
  const cog = [[78, .09, 1], [164, .06, .5], [436, .035, .3], [1130, .02, .22], [2270, .012, .14]] as const;
  strike(out, 0, cog, 0.8); burst(out, random, 0, 0.018, 0.5, 1800);
  strike(out, 0.085, cog.map(([f, r, g]) => [f * 1.12, r, g] as const), 1.15); burst(out, random, 0.085, 0.022, 0.7, 2400);
  thump(out, 0.085, 120, 62, 0.12, 0.8);
  return levelled(out, -15.4, -2);
}

/** A car going the other way: firing pulses and tyre roar, closest half a second in, falling in pitch as it leaves. */
function carPass(): Samples {
  const out = samples(1.4), random = randomFrom(0xca44), air = new Filter(700, 0.6), rumble = new Filter(240, 0.7);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE - 0.5, near = 1 / (1 + (t * 7.5) ** 2);
    phase += (1 - 0.10 * Math.tanh(t * 9)) * 78 / RATE;
    const u = phase % 1, fire = Math.exp(-u * 9) - 0.11, half = Math.exp(-((phase / 2) % 1) * 12) - 0.08;
    air.set(420 + 1500 * near, 0.6);
    const noise = random() * 2 - 1;
    out[i] = (rumble.run(fire + 0.6 * half).low * 1.5 + air.run(noise).band * (0.25 + 0.5 * near)) * (0.10 + near) * Math.min(1, i / 2200);
  }
  return levelled(out, -10.4, -1.2);
}

/** Lifting off with the turbo spinning: the valve lets go in a fluttering hiss over a falling whistle. */
function blowOff(): Samples {
  const out = samples(0.94), random = randomFrom(0xb0f), hiss = new Filter(1500, 0.8), body = new Filter(620, 1.2);
  let whistle = 0, gate = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    gate += (30 - 15 * t) / RATE; whistle += TAU * (2100 - 1250 * Math.min(1, t * 1.6)) / RATE;
    const flap = 0.38 + 0.62 * Math.max(0, Math.cos(TAU * gate)) ** 1.5, noise = random() * 2 - 1;
    hiss.set(1700 - 1000 * Math.min(1, t * 1.4), 0.8);
    out[i] = (hiss.run(noise).band * 0.9 + body.run(noise).band * 0.7 + Math.sin(whistle) * 0.07) * flap * Math.exp(-t * 3) * Math.min(1, t * 160);
  }
  return levelled(out, -25.6, -8);
}

/**
 * The announcer's GO!: a synthetic voice. A buzz (the vocal folds) goes through five resonances (the mouth) that glide
 * from "o" to "u"; the G is the burst of the tongue letting go. Three voices together make it a cabinet's announcer.
 */
function announcerGo(): Samples {
  const out = samples(0.64), random = randomFrom(0x60);
  for (const [tune, gain, late] of [[1, 1, 0], [0.994, 0.6, 0.009], [0.5, 0.42, 0.003]] as const) {
    const formants = [560, 1040, 2450, 3350, 4200].map((frequency, i) => new Filter(frequency, [6, 9, 13, 13, 12][i]));
    const levels = [1, 0.62, 0.24, 0.15, 0.07];
    const jitter = wander(random, 28);
    let phase = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE - late;
      if (t < 0) continue;
      const v = Math.max(0, t - 0.045), glide = Math.min(1, Math.max(0, (v - 0.10) / 0.28)), smooth = glide * glide * (3 - 2 * glide);
      phase += tune * (138 + 52 * Math.exp(-(((v - 0.09) / 0.1) ** 2)) - 34 * smooth) * (1 + 0.006 * jitter()) / RATE;
      const u = phase % 1;
      // Glottal pulse: opens slowly, closes sharply.
      const glottis = (u < 0.62 ? Math.sin(Math.PI * u / 0.62) ** 2 : 0) - 0.31 + (u > 0.58 && u < 0.62 ? -0.9 : 0);
      const loud = t < 0.045 ? 0.10 : Math.min(1, v / 0.022) * (v > 0.36 ? Math.max(0, 1 - (v - 0.36) / 0.22) ** 1.5 : 1);
      const puff = t > 0.038 && t < 0.066 ? (random() * 2 - 1) * 1.5 * (1 - (t - 0.038) / 0.028) : 0;
      const breath = (random() * 2 - 1) * 0.035;
      if (i % 32 === 0) {
        const onset = Math.max(0, 1 - v / 0.05);
        formants[0].set(330 + 250 * Math.min(1, v / 0.05) - 170 * smooth);
        formants[1].set(1040 + 620 * onset - 260 * smooth);
        formants[2].set(2450 - 260 * onset - 100 * smooth);
      }
      const source = (glottis + breath) * loud + puff * 0.6;
      let value = 0;
      for (let f = 0; f < formants.length; f++) value += formants[f].run(source).band * levels[f] * (f % 2 ? -1 : 1);
      out[i] += value * gain;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.5);
  return levelled(out, -16.3, -2.6);
}

/** Interface sounds: small struck and switched things. */
function click(seconds: number, seed: number, partials: readonly (readonly [number, number, number])[], snap: number, tone: number, level: number, peak = -6.5): Samples {
  const out = samples(seconds), random = randomFrom(seed);
  if (snap) burst(out, random, 0, 0.012, snap, tone, 1.2);
  strike(out, 0, partials);
  return levelled(out, level, peak);
}

function confirmTone(): Samples {
  const out = samples(0.29);
  strike(out, 0, [[587, .2, 1], [1174, .1, .22]]);
  strike(out, 0.06, [[784, .3, 1.1], [1568, .13, .2], [392, .2, .4]]);
  return levelled(out, -16.8, -6.5);
}

function errorBuzz(): Samples {
  const out = samples(0.27), body = new Filter(420, 0.9);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, on = t < 0.09 || t > 0.115 && t < 0.225 ? 1 : 0;
    const buzz = Math.sign(Math.sin(TAU * 114 * t)) + 0.6 * Math.sign(Math.sin(TAU * 121 * t));
    out[i] = body.run(buzz * on).low;
  }
  return levelled(out, -20, -6.5);
}

/** Every effect by the id the game plays it with. */
export const EFFECTS: Readonly<Record<string, () => Samples>> = {
  'loop-tire-squeal': tyreLoop,
  'loop-wind': wind,
  'loop-metal-scrape': scrape,
  'sfx-tire-squeal-short': tyreChirps,
  'sfx-crash-1': heavyCrash,
  'sfx-crash-2': thud,
  'sfx-crash-glass': glass,
  'sfx-backfire-1': () => backfire(0xbf1, 0.54, [131, 158, 204, 415, 760], [[0, 1.4], [0.075, 0.8], [0.19, 0.55]], -12.4),
  'sfx-backfire-2': () => backfire(0xbf2, 0.4, [441, 604, 912, 236], [[0, 1.3], [0.05, 0.5]], -17.2),
  'sfx-gear-shift': gearShift,
  'sfx-car-passby': carPass,
  'sfx-turbo-spool-bov': blowOff,
  'voice-go': announcerGo,
  'ui-cursor': () => click(0.05, 1, [[1395, .035, 1], [2203, .02, .4], [275, .04, .4]], 1.4, 1900, -27),
  'ui-tick': () => click(0.06, 2, [[3605, .03, 1], [5400, .012, .3]], 1.2, 3400, -23),
  'ui-cancel': () => click(0.1, 3, [[332, .07, 1], [199, .09, 1], [588, .04, .5], [1020, .03, .35]], 1.6, 1100, -22.4),
  'ui-confirm': confirmTone,
  'ui-start': () => click(0.54, 5, [[1175, .4, .25], [1762, .42, .6], [2349, .46, .9], [3520, .5, 1], [4699, .3, .35]], 0.2, 4000, -22.1, -8),
  'ui-error': errorBuzz,
};
