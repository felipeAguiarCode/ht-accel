/**
 * The band of the game's soundtrack (R425): drums, distorted guitars, bass and synthesizers, each note written sample
 * by sample. A note is made once and reused, so a piece of a song costs little more than adding notes together.
 */
import { decayRate, Filter, midi, randomFrom, RATE, samples, TAU, type Samples } from './dsp';

/** One note: left channel, and the right one when it differs. */
export interface Note { left: Samples; right?: Samples }

const fadeTail = (data: Samples, seconds = 0.008): Samples => {
  for (let i = 0, n = Math.min(data.length, Math.round(seconds * RATE)); i < n; i++) data[data.length - 1 - i] *= i / n;
  return data;
};
function scaled(data: Samples, peak: number): Samples {
  let top = 0;
  for (const value of data) top = Math.max(top, Math.abs(value));
  for (let i = 0; i < data.length; i++) data[i] *= peak / (top || 1);
  return data;
}

function kick(): Note {
  const out = samples(0.34), random = randomFrom(11), click = new Filter(3600, 0.7);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += TAU * (47 + 150 * Math.exp(-t * 42) + 420 * Math.exp(-t * 260)) / RATE;
    const beater = click.run(random() * 2 - 1).band * Math.exp(-t * 210) * 0.9;
    out[i] = Math.tanh((Math.sin(phase) * Math.exp(-t * 13) + beater) * 1.7);
  }
  return { left: fadeTail(scaled(out, 0.95), 0.04) };
}

/** Skin, wires, and the room answering a moment later (different on each side). */
function snare(): Note {
  const side = (seed: number): Samples => {
    const out = samples(0.46), room = randomFrom(seed), wires = new Filter(2100, 0.45), air = new Filter(1300, 0.5);
    const shared = randomFrom(24);
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE;
      const skin = Math.sin(TAU * (188 * t + 1.6 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 24) + 0.55 * Math.sin(TAU * 331 * t) * Math.exp(-t * 32);
      const rattle = wires.run(shared() * 2 - 1);
      const tail = air.run(room() * 2 - 1).band * Math.exp(-t * 10) * Math.min(1, t * 90) * 0.42;
      out[i] = Math.tanh((skin * 1.05 + (rattle.band + rattle.high * 0.55) * Math.exp(-t * 19) * 1.25) * 1.5) + tail;
    }
    return fadeTail(scaled(out, 0.8), 0.05);
  };
  return { left: side(31), right: side(37) };
}

/** Struck brass: six clashing squares under filtered noise. */
function metal(seconds: number, ring: number, cutoff: number, seed: number, noise = 0.6): Note {
  const side = (shift: number): Samples => {
    const out = samples(seconds), random = randomFrom(seed + shift), filter = new Filter(cutoff, 0.7), tones = [263, 400, 421, 474, 587, 845];
    const fall = decayRate(ring);
    let envelope = 1;
    for (let i = 0; i < out.length; i++) {
      let clash = 0;
      for (const tone of tones) clash += (i * tone * 6.1 / RATE + shift * 0.13) % 1 < 0.5 ? 1 : -1;
      out[i] = filter.run(clash / 6 * (1 - noise) * 1.6 + (random() * 2 - 1) * noise).high * envelope;
      envelope *= fall;
    }
    return fadeTail(scaled(out, 0.6), 0.02);
  };
  return seconds > 0.5 ? { left: side(1), right: side(2) } : { left: side(1) };
}

function tom(frequency: number): Note {
  const out = samples(0.42), random = randomFrom(41), slap = new Filter(1500, 0.7);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += TAU * frequency * (1 + 0.7 * Math.exp(-t * 26)) / RATE;
    out[i] = Math.tanh((Math.sin(phase) * Math.exp(-t * 9) + slap.run(random() * 2 - 1).band * Math.exp(-t * 80) * 0.7) * 1.5);
  }
  return { left: fadeTail(scaled(out, 0.85), 0.05) };
}

/** A plucked steel string (Karplus-Strong): a burst of noise going round a loop that dulls it a little each time. */
function pluck(out: Float32Array, frequency: number, ring: number, bright: number, seed: number, level: number): void {
  const random = randomFrom(seed), period = RATE / frequency, size = Math.floor(period - 0.5);
  const tune = period - 0.5 - size, allpass = (1 - tune) / (1 + tune), line = new Float32Array(size);
  const fall = decayRate(ring) ** period, pick = Math.max(2, Math.round(size * 0.17));
  let soft = 0;
  for (let i = 0; i < size; i++) { soft += ((random() * 2 - 1) - soft) * bright; line[i] = soft; }
  // Plucked near the bridge: the comb that gives the string its bite.
  const struck = line.slice();
  for (let i = 0; i < size; i++) line[i] = struck[i] - 0.85 * struck[(i + pick) % size];
  let at = 0, last = 0, lastIn = 0, lastOut = 0;
  for (let i = 0; i < out.length; i++) {
    const value = line[at], mixed = (0.5 + bright * 0.42) * value + (0.5 - bright * 0.42) * last;
    last = value;
    const tuned = allpass * mixed + lastIn - allpass * lastOut;
    lastIn = mixed; lastOut = tuned;
    line[at] = tuned * fall;
    if (++at === size) at = 0;
    out[i] += value * level;
  }
}

/**
 * A power chord through a loud amplifier: root, fifth and octave, clipped hard, then the speaker cabinet, which keeps
 * 90 Hz to 5 kHz. `muted` is the palm resting on the strings. `take` 0 and 1 are the two performances, one per side.
 */
function guitar(note: number, seconds: number, muted: boolean, take: number): Note {
  const dry = samples(seconds), ring = muted ? 0.30 : 5.5, bright = muted ? 0.42 : 0.78;
  const detune = take ? 1.0012 : 0.9991, base = note * 97 + take * 13 + (muted ? 5 : 0);
  pluck(dry, midi(note) * detune, ring, bright, base + 1, 1);
  pluck(dry, midi(note + 7) * detune * 1.0006, ring, bright, base + 2, 0.8);
  if (!muted) pluck(dry, midi(note + 12) * detune * 0.9995, ring, bright, base + 3, 0.6);
  const tight = new Filter(muted ? 105 : 135, 0.7), low = new Filter(92, 0.8), hollow = new Filter(480, 0.9), presence = new Filter(2700, 1.1);
  const speaker = new Filter(4700, 0.75), speaker2 = new Filter(5600, 0.6);
  let bias = 0;
  for (let i = 0; i < dry.length; i++) {
    const t = i / RATE, pushed = tight.run(dry[i]).high * (muted ? 11 : 9);
    let value = Math.tanh(pushed + 0.22) * 0.72 + Math.tanh(pushed * 4.5) * 0.28;
    bias += (value - bias) * 0.0006;
    value -= bias;
    value = low.run(value).high;
    value += presence.run(value).band * 0.75 - hollow.run(value).band * 0.42;
    value = speaker2.run(speaker.run(value).low).low;
    dry[i] = value * Math.min(1, t * 700) * (muted ? Math.exp(-t * 7.5) : 1);
  }
  return { left: fadeTail(scaled(dry, muted ? 0.74 : 0.62), 0.018) };
}

/** Bass: a saw and a square an octave down, driven, with the pick's click. */
function bass(note: number, seconds: number): Note {
  const out = samples(seconds), filter = new Filter(900, 0.9), step = midi(note) / RATE;
  let phase = 0.2;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += step;
    const u = phase % 1, saw = 2 * u - 1, sub = Math.sin(TAU * phase), upper = ((phase * 2) % 1) * 2 - 1;
    filter.set(380 + 1500 * Math.exp(-t * 14));
    const value = filter.run(saw * 0.7 + upper * 0.3).low * 0.9 + sub * 0.75;
    out[i] = Math.tanh(value * 1.7) * Math.min(1, t * 500) * (0.72 + 0.28 * Math.exp(-t * 8));
  }
  return { left: fadeTail(scaled(out, 0.7), 0.014) };
}

/** A saw without the harsh corner (polyBLEP). */
function saw(phase: number, step: number): number {
  let value = 2 * phase - 1;
  if (phase < step) { const x = phase / step; value -= x + x - x * x - 1; }
  else if (phase > 1 - step) { const x = (phase - 1) / step; value -= x * x + x + x + 1; }
  return value;
}

/** The singing synthesizer: three saws, a filter that opens on the attack and vibrato once the note is held. */
function lead(note: number, seconds: number): Note {
  const side = (spread: number): Samples => {
    const out = samples(seconds), filter = new Filter(2000, 1.3), phases = [0.1, 0.43, 0.77], tunes = [1, 1 + 0.0045 * spread, 1 - 0.0038 * spread];
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE, sway = 1 + 0.006 * Math.sin(TAU * 5.6 * t) * Math.min(1, Math.max(0, t - 0.16) * 6) - 0.028 * Math.exp(-t * 70);
      let value = 0;
      for (let v = 0; v < 3; v++) {
        const step = midi(note) * sway * tunes[v] / RATE;
        phases[v] = (phases[v] + step) % 1;
        value += saw(phases[v], step);
      }
      if (i % 16 === 0) filter.set(1700 + 3600 * Math.exp(-t * 7), 1.3);
      out[i] = Math.tanh(filter.run(value * 0.42).low * 1.5) * Math.min(1, t * 160) * (0.75 + 0.25 * Math.exp(-t * 5));
    }
    return fadeTail(scaled(out, 0.6), 0.035);
  };
  return { left: side(1), right: side(-1.25) };
}

/** Short sequencer note. `open` 0..1: how far the filter opens. */
function blip(note: number, open: number): Note {
  const out = samples(0.24), filter = new Filter(800, 3.2), step = midi(note) / RATE;
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase = (phase + step) % 1;
    if (i % 8 === 0) filter.set(260 + (900 + 4200 * open) * Math.exp(-t * 17), 3.2);
    out[i] = Math.tanh(filter.run(saw(phase, step) * 0.8 + (phase < 0.5 ? 0.35 : -0.35)).low * 1.3) * Math.exp(-t * 9);
  }
  return { left: fadeTail(scaled(out, 0.6), 0.02) };
}

/** A wide, slow chord behind everything. */
function pad(notes: readonly number[], seconds: number): Note {
  const side = (seed: number): Samples => {
    const out = samples(seconds), random = randomFrom(seed), filter = new Filter(1300, 0.7);
    const voices = notes.flatMap(note => [-0.09, 0.02, 0.11].map(cents => ({ phase: random(), step: midi(note + cents * (0.8 + random() * 0.5)) / RATE })));
    for (let i = 0; i < out.length; i++) {
      let value = 0;
      for (const voice of voices) { voice.phase = (voice.phase + voice.step) % 1; value += saw(voice.phase, voice.step); }
      const t = i / RATE;
      out[i] = filter.run(value / voices.length).low * Math.min(1, t * 5) * Math.min(1, (seconds - t) * 6);
    }
    return scaled(out, 0.5);
  };
  return { left: side(61), right: side(67) };
}

/** Noise climbing into the next part. */
function riser(seconds: number): Note {
  const side = (seed: number): Samples => {
    const out = samples(seconds), random = randomFrom(seed), filter = new Filter(400, 1.6);
    for (let i = 0; i < out.length; i++) {
      const u = i / out.length;
      if (i % 32 === 0) filter.set(300 * 26 ** u, 1.6);
      out[i] = filter.run(random() * 2 - 1).band * u * u;
    }
    return fadeTail(scaled(out, 0.5), 0.02);
  };
  return { left: side(71), right: side(73) };
}

/** The hit a part starts with: a deep fall and a cloud of dust. */
function impact(): Note {
  const out = samples(1.6), random = randomFrom(83), dust = new Filter(900, 0.5);
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    phase += TAU * (31 + 60 * Math.exp(-t * 7)) / RATE;
    out[i] = Math.sin(phase) * Math.exp(-t * 3.4) + dust.run(random() * 2 - 1).low * Math.exp(-t * 6) * 0.7;
  }
  return { left: fadeTail(scaled(out, 0.8), 0.1) };
}

/**
 * The notes already made. A key names the instrument and its settings: `kick`, `snare`, `hat`, `open`, `crash`,
 * `ride`, `impact`, `tom:<Hz>`, `gtr:<note>:<seconds>:<x|o>:<take>`, `bass:<note>:<seconds>`, `lead:<note>:<seconds>`,
 * `blip:<note>:<open>`, `pad:<note+note+note>:<seconds>`, `riser:<seconds>`.
 */
export function createBand(): { note(key: string): Note; readonly size: number } {
  const made = new Map<string, Note>();
  function make(key: string): Note {
    const [name, a, b, c, d] = key.split(':');
    switch (name) {
      case 'kick': return kick();
      case 'snare': return snare();
      case 'hat': return metal(0.07, 0.07, 7200, 51);
      case 'open': return metal(0.30, 0.42, 6600, 52);
      case 'crash': return metal(1.9, 2.4, 3900, 53, 0.8);
      case 'ride': return metal(0.45, 0.8, 5200, 54, 0.3);
      case 'impact': return impact();
      case 'tom': return tom(+a);
      case 'gtr': return guitar(+a, +b, c === 'x', +d);
      case 'bass': return bass(+a, +b);
      case 'lead': return lead(+a, +b);
      case 'blip': return blip(+a, +b);
      case 'pad': return pad(a.split('+').map(Number), +b);
      case 'riser': return riser(+a);
      default: throw new Error(`no instrument plays ${key}`);
    }
  }
  return {
    note(key) {
      let note = made.get(key);
      if (!note) { note = make(key); made.set(key, note); }
      return note;
    },
    get size() { return made.size; },
  };
}
