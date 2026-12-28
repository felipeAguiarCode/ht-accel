/**
 * Mixer: engine / sfx / music / ui buses into a master compressor. Music ducks under big events.
 * Volumes are 0..1 user settings (Options / pause menu); the bus trims below keep the default mix balanced.
 * Tunnel reverb: the engine and effects buses also feed a convolver (a generated concrete-tube impulse response:
 * early slaps off the walls, then a dense ~2 s tail) whose return rises with `setTunnel`.
 */
import { clamp, setSmooth } from './core';

export interface Volumes { master: number; engine: number; sfx: number; music: number; ui: number }
/**
 * Default volumes (R266): the music a little louder than the cars. Measured in a duel at speed (headless), the old
 * mix had the music about 8 dB under the engine and the tyres; the trims below put it about 1.5 dB over them, with
 * the whole mix as loud as before.
 */
export const DEFAULT_VOLUMES: Volumes = { master: 0.8, engine: 0.8, sfx: 0.8, music: 0.9, ui: 0.8 };
/** The defaults before R266, for moving a saved mix over (see `migrateVolumes`). */
export const LEGACY_VOLUMES: Volumes = { master: 0.8, engine: 0.85, sfx: 0.85, music: 0.6, ui: 0.8 };
/** Version of the saved volumes (`rosso-volumes`): 2 since the R266 mix. */
export const VOLUMES_VERSION = 2;

import { content } from '../content/catalog';
const BUS_TRIM = { engine: 0.45, sfx: 0.58, music: 0.59, ui: 0.55 } as const;
const mixTrim = (name: BusName) => BUS_TRIM[name] * (name === 'ui' ? 1 : content.audio[name] ?? 1);
/**
 * The on-screen effects (fanfares, the GO! voice, calls and stings) go into the effects channel with the ui sounds
 * (R265), lifted to the level they had on the car effects bus before.
 */
export const JINGLE_TRIM = 1.55;

/**
 * The channels of the SONS menu (R265): music, the cars (engine, tyres, wind, crashes, the rival's engine) and the
 * effects (what shows on screen: drift and duel calls, the rival's phone, fanfares, voices, menus).
 */
export const SOUND_GROUPS = { music: ['music'], cars: ['engine', 'sfx'], effects: ['ui'] } as const satisfies Record<string, readonly (keyof Volumes)[]>;
export type SoundGroup = keyof typeof SOUND_GROUPS;
/** A channel's level as the menu shows it (the mean of its buses). */
export function groupLevel(volumes: Volumes, group: SoundGroup): number {
  const keys = SOUND_GROUPS[group];
  return keys.reduce((sum, key) => sum + volumes[key], 0) / keys.length;
}
/** The volumes that set a channel to `value` (all of its buses). */
export function groupVolumes(group: SoundGroup, value: number): Partial<Volumes> {
  return Object.fromEntries(SOUND_GROUPS[group].map(key => [key, clamp(value, 0, 1)])) as Partial<Volumes>;
}
/**
 * A saved mix (`rosso-volumes`) as volumes now: one saved before R266 keeps its choices relative to the old
 * defaults (its music at the old default becomes the new default, half of it half of the new one, and so on).
 */
export function migrateVolumes(saved: Partial<Volumes> & { v?: number }): Volumes {
  const result = { ...DEFAULT_VOLUMES };
  const legacy = saved.v !== VOLUMES_VERSION;
  for (const key of Object.keys(result) as (keyof Volumes)[]) {
    const value = saved[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    result[key] = clamp(legacy ? Math.round(value * DEFAULT_VOLUMES[key] / LEGACY_VOLUMES[key] * 1000) / 1000 : value, 0, 1);
  }
  return result;
}
/** Tunnel reverb: tail length (s), early reflections (s), send levels per bus and the return at full depth. */
export const TUNNEL_REVERB = { seconds: 2.3, decay: 2.1, early: [0.011, 0.019, 0.027, 0.041, 0.058], engineSend: 0.75, sfxSend: 0.6, wet: 0.62, tone: 5200 };
export type BusName = keyof typeof BUS_TRIM;

export interface Mixer {
  readonly context: AudioContext;
  readonly master: GainNode;
  readonly buses: Record<BusName, GainNode>;
  /** Into the ui bus: the arcade's fanfares, voices and calls (R265). */
  readonly jingles: GainNode;
  /** Engine-only tone stage: camera EQ (bumper view is muffled with more intake). */
  readonly engineEq: { low: BiquadFilterNode; high: BiquadFilterNode };
  setOn(on: boolean): void;
  setVolumes(volumes: Partial<Volumes>): void;
  readonly volumes: Volumes;
  /** Temporarily lowers music (and optionally engine) for a jingle or crash. */
  duck(amount: number, seconds: number, includeEngine?: boolean): void;
  setCameraMode(mode: string): void;
  /** 0..1 depth inside a tunnel: reverb on the engine and effects. */
  setTunnel(amount: number): void;
  /** Crash slow motion (R199) 0..1: the whole mix muffled (lowpass on the master) and the music lowered. */
  readonly tunnel: number;
  /** RMS level of the final mix (0..1), for diagnostics. */
  level(): number;
  /** RMS level of each bus after its gain (0..1), for diagnostics and the balance checks (R266). */
  busLevels(): Record<BusName, number>;
  dispose(): void;
}

/** Stereo impulse response of a road tunnel: a few hard early slaps, then decaying noise, darker as it fades. */
export function tunnelImpulse(context: BaseAudioContext): AudioBuffer {
  const rate = context.sampleRate;
  const length = Math.round(TUNNEL_REVERB.seconds * rate);
  const buffer = context.createBuffer(2, length, rate);
  let seed = 0x51f15e;
  const random = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) / 4294967296) * 2 - 1; };
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      const t = i / rate;
      const envelope = Math.exp(-6.9 * t / TUNNEL_REVERB.decay) * Math.min(1, t / 0.008);
      // One-pole lowpass that closes as the tail ages (air and concrete eat the highs).
      const k = 0.85 - 0.6 * Math.min(1, t / TUNNEL_REVERB.decay);
      smooth += (random() - smooth) * k;
      data[i] = smooth * envelope * 0.5;
    }
    TUNNEL_REVERB.early.forEach((at, index) => {
      const i = Math.round((at + channel * 0.0023 * (index % 2 ? 1 : -1)) * rate);
      if (i > 0 && i < length) data[i] += (index % 2 ? -1 : 1) * (0.7 - index * 0.1);
    });
  }
  return buffer;
}

export function createMixer(context: AudioContext, initial: Volumes = DEFAULT_VOLUMES): Mixer {
  const volumes = { ...initial };
  let on = false;
  const master = context.createGain();
  master.gain.value = 0;
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 18;
  compressor.ratio.value = 3.2;
  compressor.attack.value = 0.012;
  compressor.release.value = 0.22;
  // Crash slow motion (R199): a lowpass on the whole mix, open (no effect) the rest of the time.
  master.connect(compressor).connect(context.destination);
  const analyser = context.createAnalyser();
  analyser.fftSize = 2048;
  compressor.connect(analyser);
  const samples = new Float32Array(analyser.fftSize);

  const bus = (name: BusName) => {
    const node = context.createGain();
    node.gain.value = mixTrim(name) * volumes[name];
    return node;
  };
  const buses = { engine: bus('engine'), sfx: bus('sfx'), music: bus('music'), ui: bus('ui') };
  const low = context.createBiquadFilter();
  low.type = 'lowshelf'; low.frequency.value = 220; low.gain.value = 0;
  const high = context.createBiquadFilter();
  high.type = 'lowpass'; high.frequency.value = 16000; high.Q.value = 0.5;
  low.connect(high).connect(buses.engine);
  buses.engine.connect(master);
  buses.sfx.connect(master);
  buses.music.connect(master);
  buses.ui.connect(master);
  const jingles = context.createGain();
  jingles.gain.value = JINGLE_TRIM;
  jingles.connect(buses.ui);
  // Tunnel reverb (sends from the engine and effects, return into the master).
  const convolver = context.createConvolver();
  convolver.buffer = tunnelImpulse(context);
  const reverbTone = context.createBiquadFilter();
  reverbTone.type = 'lowpass'; reverbTone.frequency.value = TUNNEL_REVERB.tone; reverbTone.Q.value = 0.4;
  const reverbReturn = context.createGain();
  reverbReturn.gain.value = 0;
  convolver.connect(reverbTone).connect(reverbReturn).connect(master);
  const engineSend = context.createGain();
  engineSend.gain.value = TUNNEL_REVERB.engineSend;
  const sfxSend = context.createGain();
  sfxSend.gain.value = TUNNEL_REVERB.sfxSend;
  buses.engine.connect(engineSend).connect(convolver);
  buses.sfx.connect(sfxSend).connect(convolver);
  let tunnel = 0;

  const busLevel = (name: BusName) => mixTrim(name) * clamp(volumes[name], 0, 1);
  const applyMaster = () => setSmooth(master.gain, on ? clamp(volumes.master, 0, 1) : 0, context, 0.04);
  let duckUntil = 0;
  let busAnalysers: Record<BusName, AnalyserNode> | null = null;

  return {
    context, master, buses, jingles, engineEq: { low, high },
    get volumes() { return { ...volumes }; },
    get tunnel() { return tunnel; },
    setOn(value) { on = value; applyMaster(); },
    setVolumes(next) {
      Object.assign(volumes, next);
      applyMaster();
      (Object.keys(buses) as BusName[]).forEach(name => setSmooth(buses[name].gain, busLevel(name), context, 0.05));
    },
    duck(amount, seconds, includeEngine = false) {
      const now = context.currentTime;
      duckUntil = Math.max(duckUntil, now + seconds);
      const targets: BusName[] = includeEngine ? ['music', 'engine'] : ['music'];
      for (const name of targets) {
        const param = buses[name].gain;
        param.cancelScheduledValues(now);
        param.setTargetAtTime(busLevel(name) * (1 - amount), now, 0.05);
        param.setTargetAtTime(busLevel(name), duckUntil, 0.35);
      }
    },
    setCameraMode(mode) {
      const bumper = mode === 'bumper';
      setSmooth(low.gain, bumper ? 5 : 0, context, 0.1);
      setSmooth(high.frequency, bumper ? 2600 : 16000, context, 0.1);
    },
    setTunnel(amount) {
      const value = clamp(amount, 0, 1);
      if (Math.abs(value - tunnel) < 0.002) return;
      tunnel = value;
      setSmooth(reverbReturn.gain, TUNNEL_REVERB.wet * value, context, 0.12);
    },
    level() {
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const value of samples) sum += value * value;
      return Math.sqrt(sum / samples.length);
    },
    busLevels() {
      // Made on the first call only (diagnostics): one analyser listening to each bus.
      if (!busAnalysers) {
        busAnalysers = {} as Record<BusName, AnalyserNode>;
        for (const name of Object.keys(buses) as BusName[]) {
          const node = context.createAnalyser();
          node.fftSize = 2048;
          buses[name].connect(node);
          busAnalysers[name] = node;
        }
      }
      const out = {} as Record<BusName, number>;
      for (const name of Object.keys(buses) as BusName[]) {
        busAnalysers[name].getFloatTimeDomainData(samples);
        let sum = 0;
        for (const value of samples) sum += value * value;
        out[name] = Math.sqrt(sum / samples.length);
      }
      return out;
    },
    dispose() {
      [master, compressor, analyser, low, high, convolver, reverbTone, reverbReturn, engineSend, sfxSend, jingles, ...Object.values(buses), ...Object.values(busAnalysers ?? {})].forEach(node => node.disconnect());
    },
  };
}
