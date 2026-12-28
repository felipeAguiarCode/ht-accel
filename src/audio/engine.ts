import recordings from '../../dist/assets/audio/engine/recorded/index.json';
import { profiles as proceduralProfiles } from '../../dist/assets/audio/engine/procedural/index.json';
import { engineSoundOf, type GameState } from '../game';
import { content } from '../content/catalog';
import type { AudioLibrary } from './assets';
import { clamp, setSmooth } from './core';

interface RecordingLayer { id: string; rpm: number; coast?: string }
interface EngineProfile { layers: readonly RecordingLayer[]; rev: string }
export const ENGINE_PROFILES: Readonly<Record<string, EngineProfile>> = { ...recordings.profiles, ...proceduralProfiles };
const CAR_PROFILES: Readonly<Record<string, string>> = recordings.cars;

export function engineRecordingKey(carId: string, skin?: string): string {
  const edit = content.cars[carId];
  if (edit?.props?.engineSound === undefined && Object.hasOwn(proceduralProfiles, carId)) {
    const variant = `${carId}-${skin}`;
    return Object.hasOwn(proceduralProfiles, variant) ? variant : carId;
  }
  const exact = edit?.props?.engineSound === undefined ? CAR_PROFILES[carId] ?? CAR_PROFILES[edit?.base ?? ''] : undefined;
  const requested = exact ?? engineSoundOf(carId);
  return requested === 'electric' || Object.hasOwn(ENGINE_PROFILES, requested) ? requested : 'i4';
}

export function engineRevId(carId: string, skin?: string): string | undefined {
  return ENGINE_PROFILES[engineRecordingKey(carId, skin)]?.rev;
}

export interface EngineInput { throttle: number }
export interface EngineSound {
  setCar(carId: string, skin?: string): Promise<void>;
  update(state: GameState, input: EngineInput, dt: number): void;
  silence(): void;
  dispose(): void;
  debug(): { profile: string; recordings: string[]; playing: boolean };
}

/** Adjacent recordings crossfade over the interval between their native RPMs. */
export function engineMix(rpm: number, layers: readonly RecordingLayer[]) {
  const upper = layers.findIndex(layer => layer.rpm >= rpm);
  if (upper === 0) return { lower: 0, upper: 0, blend: 0 };
  if (upper < 0) return { lower: layers.length - 1, upper: layers.length - 1, blend: 0 };
  const lower = upper - 1;
  const lowRpm = layers[lower].rpm;
  const blend = Math.log(rpm / lowRpm) / Math.log(layers[upper].rpm / lowRpm);
  return { lower, upper, blend: blend * blend * (3 - 2 * blend) };
}

type DecodedLayer = RecordingLayer & { buffer: AudioBuffer; coastBuffer?: AudioBuffer };
interface Voice { source: AudioBufferSourceNode; gain: GainNode }

/** Plays recorded exhaust and engine loops. The throttle controls the balance, filter and level of those recordings. */
export function createEngineSound(context: AudioContext, library: AudioLibrary, output: AudioNode): EngineSound {
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 0.55;
  const presence = context.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 1160;
  presence.Q.value = .8;
  const master = context.createGain();
  master.gain.value = 0;
  filter.connect(presence).connect(master).connect(output);

  const owner = {};
  let claimed: string[] = [];
  let key = '';
  let serial = 0;
  let loading = Promise.resolve();
  let layers: DecodedLayer[] = [];
  let voices: { power: Voice; coast?: Voice }[] = [];
  let inverter: OscillatorNode | undefined;
  let rpm = 0;
  let load = 0;
  let playing = false;

  function retire() {
    const now = context.currentTime;
    if (inverter) { inverter.stop(now + .04); inverter = undefined; }
    for (const { power, coast } of voices) {
      for (const voice of [power, coast]) {
        if (!voice) continue;
        setSmooth(voice.gain.gain, 0, context, 0.009);
        voice.source.stop(now + 0.04);
      }
    }
    voices = [];
  }

  async function decode(profile: EngineProfile, token: number): Promise<void> {
    const ids = profile.layers.flatMap(layer => layer.coast ? [layer.id, layer.coast] : [layer.id]);
    library.claim(owner, ids);
    library.release(claimed);
    claimed = ids;
    const buffers = new Map(await Promise.all(ids.map(async id => [id, await library.load(id)] as const)));
    if (token !== serial) { library.release(ids); return; }
    layers = profile.layers.flatMap(layer => {
      const buffer = buffers.get(layer.id);
      return buffer ? [{ ...layer, buffer, coastBuffer: buffers.get(layer.coast ?? '') ?? undefined }] : [];
    });
  }

  function begin(buffer: AudioBuffer, nativeRpm: number): Voice {
    const source = context.createBufferSource();
    const gain = context.createGain();
    gain.gain.value = 0;
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = clamp(rpm / nativeRpm, 0.4, 2.2);
    source.connect(gain).connect(filter);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start();
    return { source, gain };
  }

  return {
    setCar(carId, skin) {
      const next = engineRecordingKey(carId, skin);
      if (next === key) return loading;
      key = next;
      playing = false;
      rpm = load = 0;
      layers = [];
      retire();
      const token = ++serial;
      if (key === 'electric') {
        library.claim(owner, []);
        library.release(claimed);
        claimed = [];
        loading = Promise.resolve();
      } else loading = decode(ENGINE_PROFILES[key], token);
      return loading;
    },
    update(state, input, dt) {
      if (key === 'electric') {
        if (!inverter) {
          inverter = context.createOscillator();
          inverter.type = 'triangle';
          inverter.connect(master);
          inverter.onended = event => (event.target as OscillatorNode).disconnect();
          inverter.start();
        }
        const speed = clamp(state.speed / 325, 0, 1);
        const throttle = clamp(input.throttle, 0, 1);
        setSmooth(inverter.frequency, 58 + 480 * speed + 28 * throttle, context, .07);
        setSmooth(master.gain, Math.min(1, speed * 4 + throttle * .3) * (.018 + .042 * throttle), context, .05);
        playing = true;
        return;
      }
      if (!layers.length) return;
      const step = clamp(dt, 0, 0.1);
      const tuning = content.audio.profiles?.[state.car.id];
      const shift = state.shiftCut > 0;
      const throttle = clamp(input.throttle, 0, 1);
      const targetRpm = clamp(state.rpm * (tuning?.pitch ?? 1), 650, 12000);
      rpm = rpm ? rpm + (targetRpm - rpm) * -Math.expm1(-step / (shift ? 0.024 : 0.044)) : targetRpm;
      load += (throttle - load) * -Math.expm1(-step / 0.055);
      if (!voices.length) voices = layers.map(layer => ({ power: begin(layer.buffer, layer.rpm),
        coast: layer.coastBuffer ? begin(layer.coastBuffer, layer.rpm) : undefined }));
      playing = true;
      const blend = engineMix(rpm, layers);
      voices.forEach(({ power, coast }, index) => {
        const weight = blend.lower === blend.upper ? Number(index === blend.lower)
          : index === blend.lower ? Math.cos(blend.blend * Math.PI / 2) : index === blend.upper ? Math.sin(blend.blend * Math.PI / 2) : 0;
        const rate = clamp(rpm / layers[index].rpm, 0.4, 2.2);
        setSmooth(power.source.playbackRate, rate, context, 0.039);
        setSmooth(power.gain.gain, weight * (coast ? Math.sqrt(load) : 1), context, 0.034);
        if (coast) {
          setSmooth(coast.source.playbackRate, rate, context, 0.039);
          setSmooth(coast.gain.gain, weight * Math.sqrt(1 - load), context, 0.034);
        }
      });
      const revs = clamp(rpm / state.car.redline, 0, 1);
      const limiter = targetRpm >= state.car.redline * 0.992 && throttle > 0.5;
      const limiterPulse = limiter ? .80 + .10 * Math.sin(context.currentTime * Math.PI * 36) : 1;
      const volume = (0.48 + 0.38 * load + 0.13 * revs) * (shift ? 0.42 : limiterPulse);
      setSmooth(master.gain, volume * (tuning?.gain ?? 1), context, shift ? 0.013 : 0.037);
      setSmooth(filter.frequency, 1100 + 2500 * revs + 4800 * load, context, .045);
      setSmooth(presence.frequency, 780 + 880 * revs, context, .065);
      setSmooth(presence.gain, .5 + 2.7 * load * revs, context, .055);
    },
    silence() {
      if (!playing) return;
      playing = false;
      rpm = load = 0;
      setSmooth(master.gain, 0, context, 0.026);
      retire();
    },
    dispose() {
      ++serial;
      retire();
      library.claim(owner, []);
      library.release(claimed);
      filter.disconnect();
      presence.disconnect();
      master.disconnect();
    },
    debug: () => ({ profile: key, recordings: layers.map(layer => layer.id), playing }),
  };
}
