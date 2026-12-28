/** Building blocks of the game's own sounds and music (R425): seeded noise, resonators, filters, levels. Pure code. */

export const RATE = 44100;
export const TAU = Math.PI * 2;
export type Samples = Float32Array<ArrayBuffer>;

/** Seeded random numbers in 0..1 (mulberry32): the same sound comes out on every machine. */
export function randomFrom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const samples = (seconds: number): Samples => new Float32Array(Math.round(seconds * RATE));
export const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);
/** A decay that has fallen by 60 dB after `seconds`, per sample. */
export const decayRate = (seconds: number) => Math.exp(-6.91 / (seconds * RATE));

/** Two-pole resonator with unit gain at its peak: a ringing part when struck, a narrow band when fed with noise. */
export function resonator(frequency: number, ring: number): (input: number) => number {
  const r = decayRate(ring);
  const a1 = 2 * r * Math.cos(TAU * frequency / RATE);
  const a2 = -r * r;
  const gain = (1 - r * r) * Math.sin(TAU * frequency / RATE);
  let y1 = 0, y2 = 0;
  return input => {
    const y = input * gain + a1 * y1 + a2 * y2;
    y2 = y1; y1 = y;
    return y;
  };
}

/** State-variable filter; `set` moves the cutoff while it runs. */
export class Filter {
  private a = 0; private b = 0; private g = 0; private k = 1; private d = 1;
  low = 0; band = 0; high = 0;
  constructor(cutoff: number, q = 0.707) { this.set(cutoff, q); }
  set(cutoff: number, q = 1 / this.k): void {
    this.g = Math.tan(Math.PI * Math.min(cutoff, RATE * 0.45) / RATE);
    this.k = 1 / q;
    this.d = 1 / (1 + this.g * (this.g + this.k));
  }
  run(input: number): this {
    this.high = (input - (this.g + this.k) * this.a - this.b) * this.d;
    this.band = this.g * this.high + this.a;
    this.a = this.g * this.high + this.band;
    this.low = this.g * this.band + this.b;
    this.b = this.g * this.band + this.low;
    return this;
  }
}

/** Slowly wandering value around 0, about ±1, changing `rate` times a second. */
export function wander(random: () => number, rate: number): () => number {
  let from = random() * 2 - 1, to = random() * 2 - 1, phase = random();
  const step = rate / RATE;
  return () => {
    phase += step;
    if (phase >= 1) { phase -= 1; from = to; to = random() * 2 - 1; }
    const s = phase * phase * (3 - 2 * phase);
    return from + (to - from) * s;
  };
}

/** Turn a take that is `seam` seconds too long into a loop: its end is blended into its beginning. */
export function looped(take: Samples, seam: number): Samples {
  const fade = Math.round(seam * RATE), length = take.length - fade;
  const out = take.slice(0, length);
  for (let i = 0; i < fade; i++) {
    const angle = (i / fade) * Math.PI / 2;
    out[i] = take[i] * Math.sin(angle) + take[length + i] * Math.cos(angle);
  }
  return out;
}

export function rms(data: Samples): number {
  let sum = 0;
  for (const value of data) sum += value * value;
  return Math.sqrt(sum / data.length);
}

/** Bring a sound to `rmsDb`; peaks above `peakDb` are rounded off instead of clipped. Fades its last 6 ms. */
export function levelled(data: Samples, rmsDb: number, peakDb = -2, fadeOut = true): Samples {
  const gain = 10 ** (rmsDb / 20) / (rms(data) || 1), ceiling = 10 ** (peakDb / 20), knee = ceiling * 0.6;
  for (let i = 0; i < data.length; i++) {
    const value = data[i] * gain, size = Math.abs(value);
    data[i] = size <= knee ? value : Math.sign(value) * (knee + (ceiling - knee) * Math.tanh((size - knee) / (ceiling - knee)));
  }
  if (fadeOut) for (let i = 0, n = Math.min(265, data.length); i < n; i++) data[data.length - 1 - i] *= i / n;
  return data;
}
