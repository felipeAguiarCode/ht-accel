/**
 * Race audio façade (the interface main.ts uses). Built from src/audio/*:
 * - mixer: engine / sfx / music / ui buses into a compressor;
 * - engine: recorded samples matched to each car and crossfaded by engine speed;
 * - sfx: tire squeal, wind rush, guardrail hits and scrape, crashes, backfires, Doppler pass-bys, bass rumble,
 *   nitro whoosh (CC0/CC-BY samples, synth layers and fallbacks);
 * - tunnel reverb on the engine and effects while the car is in a tunnel (mixer.setTunnel, circuits.tunnelAt);
 * - arcade: original synthesized cabinet blips, countdown, checkpoint / GOAL / TIME UP fanfares, skill stingers, and
 *   the short recorded engine blips of the main menus;
 * - music: the eurobeat radio, original songs composed in the project (development/audio-studio/eurobeat/eurobeat.ts) and pre-rendered to
 *   MP3 by `npm run music` (dist/assets/audio/music/); nothing is synthesized while the game runs;
 * - menu music (R347): the menus' own song (the generator's select style), streamed by a radio of its own on the music
 *   bus from the title to the setup, cut when a race loads and let go during races (src/audio/menuMusic.ts).
 * The AudioContext is created only by start() (a user gesture).
 */
import type { GameEvent, GameState } from './game';
import { createAmbientZones } from './audio/zones';
import { CIRCUIT, tunnelAt } from './circuits';
import { createAudioLibrary, PROCEDURAL_ENGINE_INDEX, RECORDED_ENGINE_INDEX, type AudioLibrary } from './audio/assets';
import { createArcadeSounds, ARCADE_SAMPLE_IDS, GO_VOICE, type ArcadeSounds, type BattleCue, type ResultCue, type UiCue } from './audio/arcade';
import { createNoise, setSmooth, VoicePool, type SynthKit } from './audio/core';
import { createEngineSound, engineRevId, type EngineSound } from './audio/engine';
import { createMenuMusic, type MenuMusic, type MenuMusicDebug } from './audio/menuMusic';
import { createMixer, DEFAULT_VOLUMES, type Mixer, type Volumes } from './audio/mixer';
import { createEurobeatRadio, type EurobeatRadio, type MusicTrackInfo } from './audio/music';
import { createSfx, SFX_IDS, type PassingCar, type SfxInput, type SfxPlayer } from './audio/sfx';
import type { WarningTone } from './curveWarnings';

export type { UiCue, ResultCue, BattleCue } from './audio/arcade';
export type { Volumes } from './audio/mixer';
export type { MusicTrackInfo } from './audio/music';

export interface AudioInput { throttle: number; brake: number }

/**
 * The rival as heard (R207): its own engine, placed by where it is. `distance` is along the road
 * (positive ahead), `across` sideways in the view (positive to the right, m), `closing` the speed it comes at the
 * player (m/s, negative when pulling away).
 */
export interface RivalSound { state: GameState; throttle: number; distance: number; across: number; closing: number }

/** Rival engine mix: level by distance, pan, the air's lowpass, and a small Doppler on the revs. */
export const RIVAL_MIX = { gain: 0.9, near: 10, power: 1.3, aheadBoost: 1.15, silentBeyond: 350, panWidth: 4, maxPan: 0.8, lowpassMin: 900, lowpassNear: 16000, lowpassFalloff: 25, sound: 343, dopplerMin: 0.94, dopplerMax: 1.06 } as const;

/** Level, pan, lowpass and Doppler rate for the rival's engine (pure, for tests). */
export function rivalMix(distance: number, across: number, closing: number): { gain: number; pan: number; lowpass: number; doppler: number } {
  const d = Math.hypot(distance, across);
  const gain = d > RIVAL_MIX.silentBeyond ? 0 : RIVAL_MIX.gain / (1 + (d / RIVAL_MIX.near) ** RIVAL_MIX.power) * (distance > 0 ? RIVAL_MIX.aheadBoost : 1);
  const pan = Math.max(-RIVAL_MIX.maxPan, Math.min(RIVAL_MIX.maxPan, across / (Math.abs(across) + RIVAL_MIX.panWidth)));
  const lowpass = Math.max(RIVAL_MIX.lowpassMin, RIVAL_MIX.lowpassNear / (1 + d / RIVAL_MIX.lowpassFalloff));
  const doppler = Math.max(RIVAL_MIX.dopplerMin, Math.min(RIVAL_MIX.dopplerMax, RIVAL_MIX.sound / (RIVAL_MIX.sound - closing)));
  return { gain, pan, lowpass, doppler };
}

export interface RaceAudio {
  readonly enabled: boolean;
  readonly musicEnabled: boolean;
  readonly volumes: Volumes;
  start(): Promise<void>;
  setEnabled(enabled: boolean): void;
  setMusicEnabled(enabled: boolean): void;
  /** A race starts: the music moves on to the next song (from its intro). */
  newRace(): void;
  /** R347: every frame, true while the menus' song should play. */
  updateMenuMusic(playing: boolean): void;
  /** Fade the menu music as the race loads. */
  cutMenuMusic(): void;
  /** Called when a song starts from its beginning ("now playing"). */
  onMusicTrack(listener: (track: MusicTrackInfo) => void): void;
  setVolumes(volumes: Partial<Volumes>): void;
  setCameraMode(mode: string): void;
  /** Crash slow motion (R199) 0..1: the mix goes muffled. */
  /** `traffic`: the cars around the player, for the Doppler pass-bys; `rival`: the duel rival's engine (R207). */
  update(state: GameState, active: boolean, dt: number, input?: AudioInput, traffic?: readonly PassingCar[], rival?: RivalSound | null): void;
  /** Build the rival's engine and decode its car's recordings (null: drop it). */
  prepareRival(carId: string | null, skin?: string): Promise<void>;
  /** Rival race cues (relay click, arrival screech, license card, VS impact, win/lose, lead). */
  playBattle(cue: BattleCue): void;
  playEvent(event: GameEvent): void;
  playUi(cue: UiCue): void;
  playCurveWarning(tone: WarningTone): void;
  /** Car select: a short throttle blip of the chosen car (real CC0 recording: idle, rev up, fall, rev again). */
  playRev(carId: string): void;
  /** Loading screen: decode this car's engine recordings now (resolves at once without audio). */
  prepareCar(carId: string): Promise<void>;
  updateSoundstage(skin: string | null): number;
  /** GOAL / NEW RECORD / TIME UP fanfare (and a quiet CC0 jingle after it). */
  playResult(cue: ResultCue, rank?: string): void;
  /**
   * CONTINUE? (R337): `count` starts the second of tension music of a number (9…1, 0 the last beat); `hit` the loss
   * banner, `gameover` the end sting, `resume` the CONTINUE stab, `stop` silence.
   */
  /** Drift skill chain cues (see src/ui/driftHud.ts). */
  playSkill(level: number): void;
  playStyleRank(rank: number): void;
  playChainBanked(points: number): void;
  playChainLost(): void;
  /** The DRAFTING counter (R292): a run starts (`in`) or banks its points (`bank`). */
  playDraft(kind: 'in' | 'bank', points?: number): void;
  /** Diagnostics: context state, output RMS, active voices and decoded samples. */
  debug(): { state: string; level: number; voices: number; loaded: number; failed: number; bytes: number; tunnel: number; music: ReturnType<EurobeatRadio['debug']>; menu: MenuMusicDebug } | null;
  dispose(): void;
}

/** The rival's engine and its chain: engine → lowpass → level → pan → the engine bus. */
interface RivalVoice { engine: EngineSound; filter: BiquadFilterNode; gain: GainNode; panner: StereoPannerNode; carId: string }

interface Graph {
  context: AudioContext;
  kit: SynthKit;
  library: AudioLibrary;
  raceSamples: Promise<void>;
  mixer: Mixer;
  zones: ReturnType<typeof createAmbientZones>;
  engine: EngineSound;
  sfx: SfxPlayer;
  arcade: ArcadeSounds;
  music: EurobeatRadio;
  menuMusic: MenuMusic;
}

const NO_INPUT: AudioInput = { throttle: 0, brake: 0 };

export function createRaceAudio(initialVolumes: Volumes = DEFAULT_VOLUMES, playerSkin: (id: string) => string | undefined = () => undefined): RaceAudio {
  let graph: Graph | undefined;
  let enabled = false;
  let musicEnabled = false;
  let musicListener: ((track: MusicTrackInfo) => void) | undefined;
  let disposed = false;
  let lastActive = false;
  let lastEventTime = -10;
  let lastEventType = '';
  let volumes = { ...initialVolumes };
  let cameraMode = 'outrun';
  let currentGear = 1;
  const sfxInput: SfxInput = { throttle: 0, brake: 0, traffic: undefined };
  let revVoice: AudioBufferSourceNode | null = null;
  let revToken = 0;
  let lastRev: string | null = null;
  let soundstageTrack = '';
  let soundstageSource: AudioBufferSourceNode | undefined;
  let soundstageMeter: AnalyserNode | undefined;
  const soundstageOwner = {};
  const bassFrequencies = new Uint8Array(16);

  function stopSoundstage(): void {
    const track = soundstageTrack;
    soundstageTrack = '';
    soundstageSource?.stop();
    soundstageSource?.disconnect();
    soundstageMeter?.disconnect();
    soundstageSource = soundstageMeter = undefined;
    if (track && graph) {
      graph.library.claim(soundstageOwner, []);
      graph.library.release([track]);
    }
  }

  async function startSoundstage(g: Graph, track: string): Promise<void> {
    g.library.claim(soundstageOwner, [track]);
    const buffer = await g.library.load(track);
    if (g !== graph || soundstageTrack !== track || soundstageSource) {
      g.library.release([track]);
      return;
    }
    if (!buffer) return;
    const source = g.context.createBufferSource();
    const meter = g.context.createAnalyser();
    meter.fftSize = 2048;
    meter.smoothingTimeConstant = .45;
    meter.minDecibels = -55;
    meter.maxDecibels = -12;
    source.buffer = buffer;
    source.loop = true;
    source.connect(meter).connect(g.mixer.buses.music);
    soundstageSource = source;
    soundstageMeter = meter;
    source.start();
  }
  function stopCarRev(): void {
    revToken++;
    revVoice?.stop();
    revVoice = null;
  }

  async function playCarRev(g: Graph, carId: string, token: number): Promise<void> {
    const current = () => token === revToken && enabled && running();
    await g.library.ready;
    if (!current()) return;
    const id = engineRevId(carId, playerSkin(carId));
    if (!id) return;
    const claim = {};
    const release = () => {
      g.library.claim(claim, []);
      g.library.release([id]);
    };
    g.library.claim(claim, [id]);
    const buffer = await g.library.load(id);
    if (!buffer || !current()) { release(); return; }

    const { context } = g;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(g.mixer.buses.sfx);
    source.onended = () => {
      if (revVoice === source) revVoice = null;
      source.disconnect();
      release();
    };
    lastRev = id;
    revVoice = source;
    source.start();
  }

  let rivalVoice: RivalVoice | null = null;
  let rivalWanted: string | null = null;
  let rivalSkin: string | undefined;

  function ensureRivalVoice(g: Graph, carId: string): Promise<void> {
    if (!rivalVoice) {
      const { context } = g;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = RIVAL_MIX.lowpassMin;
      const gain = context.createGain();
      gain.gain.value = 0;
      const panner = context.createStereoPanner();
      filter.connect(gain).connect(panner).connect(g.mixer.engineEq.low);
      rivalVoice = { engine: createEngineSound(g.context, g.library, filter), filter, gain, panner, carId: '' };
    }
    rivalVoice.carId = carId;
    return rivalVoice.engine.setCar(carId, rivalSkin);
  }

  function dropRivalVoice(): void {
    if (!rivalVoice) return;
    rivalVoice.engine.silence();
    rivalVoice.engine.dispose();
    rivalVoice.filter.disconnect();
    rivalVoice.gain.disconnect();
    rivalVoice.panner.disconnect();
    rivalVoice = null;
  }

  function silenceRival(): void {
    if (!rivalVoice || !graph) return;
    rivalVoice.engine.silence();
    setSmooth(rivalVoice.gain.gain, 0, graph.context, 0.05);
  }

  function build(context: AudioContext): Graph {
    const kit: SynthKit = { context, pool: new VoicePool(56), noise: createNoise(context) };
    const library = createAudioLibrary(context, undefined, [RECORDED_ENGINE_INDEX, PROCEDURAL_ENGINE_INDEX]);
    const mixer = createMixer(context, volumes);
    mixer.setCameraMode(cameraMode);
    const engine = createEngineSound(context, library, mixer.engineEq.low);
    const sfx = createSfx(kit, library, mixer.buses.sfx);
    const arcade = createArcadeSounds(kit, library, mixer.buses.ui, mixer.jingles, (amount, seconds) => mixer.duck(amount, seconds));
    const music = createEurobeatRadio(context, mixer.buses.music, 'assets/audio/music/rock.json');
    if (musicListener) music.onTrack(musicListener);
    const menuMusic = createMenuMusic(context, mixer.buses.music);
    library.pin(ARCADE_SAMPLE_IDS);
    void library.preload(ARCADE_SAMPLE_IDS);
    const raceSamples = library.preload([...SFX_IDS, GO_VOICE.id]);
    return { context, kit, library, raceSamples, zones: createAmbientZones(context, mixer.buses.sfx), mixer, engine, sfx, arcade, music, menuMusic };
  }

  const running = () => !!graph && !disposed && graph.context.state === 'running';

  async function start(): Promise<void> {
    if (disposed || typeof window === 'undefined') return;
    if (!graph) {
      const AudioContextConstructor = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextConstructor) return;
      graph = build(new AudioContextConstructor({ latencyHint: 'interactive' }));
    }
    if (graph.context.state === 'suspended') await graph.context.resume();
    // Preserve an opt-in set before initialization without implicitly enabling it.
    graph.mixer.setOn(enabled);
  }

  function silenceDriving(): void {
    if (!graph) return;
    graph.zones.stop();
    graph.engine.silence();
    graph.sfx.silence();
    silenceRival();
    graph.mixer.setTunnel(0);
    graph.music.update(false);
  }

  return {
    get enabled() { return enabled; },
    get musicEnabled() { return musicEnabled; },
    get volumes() { return { ...volumes }; },
    start,
    setEnabled(value) {
      enabled = value;
      if (!graph) return;
      graph.mixer.setOn(value);
      if (!value) { stopCarRev(); stopSoundstage(); silenceDriving(); }
    },
    setMusicEnabled(value) { musicEnabled = value; },
    newRace() { graph?.music.newRace(); },
    updateMenuMusic(playing) { if (running()) graph!.menuMusic.update(playing && enabled && !soundstageSource); },
    cutMenuMusic() { graph?.menuMusic.cut(); },
    onMusicTrack(listener) { musicListener = listener; graph?.music.onTrack(listener); },
    setVolumes(next) { volumes = { ...volumes, ...next }; graph?.mixer.setVolumes(next); },
    setCameraMode(mode) { cameraMode = mode; graph?.mixer.setCameraMode(mode); },

    update(state, active, dt, input = NO_INPUT, traffic, rival) {
      currentGear = state.gear;
      if (!running()) return;
      const g = graph!;
      const racing = active && enabled;
      if (!racing) {
        if (lastActive) silenceDriving();
        lastActive = false;
        return;
      }
      lastActive = true;
      g.zones.update(CIRCUIT.id, state.distance);
      g.engine.setCar(state.car.id, playerSkin(state.car.id));
      g.engine.update(state, input, dt);
      sfxInput.throttle = input.throttle;
      sfxInput.brake = input.brake;
      sfxInput.traffic = traffic;
      g.sfx.update(state, sfxInput, dt);
      g.mixer.setTunnel(tunnelAt(state.distance));
      g.music.update(musicEnabled && !soundstageSource);
      if (rival && rivalWanted) {
        if (!rivalVoice || rivalVoice.carId !== rival.state.car.id) void ensureRivalVoice(g, rival.state.car.id);
        const mix = rivalMix(rival.distance, rival.across, rival.closing);
        const voice = rivalVoice!;
        if (mix.gain <= 0.001) silenceRival();
        else {
          // The revs are heard Doppler-shifted (a copy of the state with the rpm scaled).
          voice.engine.update({ ...rival.state, rpm: rival.state.rpm * mix.doppler }, { throttle: rival.throttle }, dt);
          setSmooth(voice.gain.gain, mix.gain, g.context, 0.06);
          setSmooth(voice.panner.pan, mix.pan, g.context, 0.06);
          setSmooth(voice.filter.frequency, mix.lowpass, g.context, 0.08);
        }
      } else if (rivalVoice) silenceRival();
    },
    prepareRival(carId, skin) {
      rivalWanted = carId;
      rivalSkin = skin;
      if (!carId) { dropRivalVoice(); return Promise.resolve(); }
      if (!graph || disposed) return Promise.resolve();
      return ensureRivalVoice(graph, carId);
    },
    playBattle(cue) { if (enabled && running()) graph!.arcade.battle(cue); },

    playEvent(event) {
      if (!enabled || !running()) return;
      const g = graph!;
      const now = g.context.currentTime;
      if (lastEventType === event.type && now - lastEventTime < 0.08) return;
      lastEventType = event.type;
      lastEventTime = now;
      switch (event.type) {
        case 'shift': {
          const message = event.message ?? '';
          if (message === 'VAI!') g.arcade.countdown(0);
          else if (/^[123]$/.test(message)) g.arcade.countdown(Number(message));
          else g.sfx.event(event, currentGear);
          break;
        }
        case 'checkpoint': g.arcade.checkpoint(); break;
        case 'challenge-complete': g.arcade.challenge(); break;
        case 'drift-bank': g.arcade.chainBanked(event.value ?? 0); break;
        case 'finish':
        case 'timeout':
          break; // main.ts calls playResult with the rank.
        default:
          g.sfx.event(event, currentGear);
      }
    },
    playUi(cue) { if (enabled && running()) graph!.arcade.ui(cue); },
    playCurveWarning(tone) { if (enabled && running()) graph!.arcade.curveWarning(tone); },
    prepareCar(carId) {
      if (!graph || disposed) return Promise.resolve();
      return Promise.all([graph.engine.setCar(carId, playerSkin(carId)), graph.raceSamples]).then(() => undefined);
    },
    updateSoundstage(skin) {
      const track = skin === null || !enabled || !running() ? ''
        : `bassline-radio-${skin === 'pulse' || skin === 'apex' ? skin : 'teku'}`;
      if (track !== soundstageTrack) {
        stopSoundstage();
        if (track) {
          soundstageTrack = track;
          void startSoundstage(graph!, track);
        }
      }
      if (!soundstageMeter) return 0;
      soundstageMeter.getByteFrequencyData(bassFrequencies);
      return Math.round(Math.max(bassFrequencies[2], bassFrequencies[3], bassFrequencies[4]) / 12.75) / 20;
    },
    playRev(carId) {
      if (!enabled || !running()) return;
      const g = graph!;
      g.arcade.stopRev();
      stopCarRev();
      void playCarRev(g, carId, revToken);
    },
    playResult(cue, rank) { if (enabled && running()) graph!.arcade.result(cue, rank); },
    playSkill(level) { if (enabled && running()) graph!.arcade.skill(level); },
    playStyleRank(rank) { if (enabled && running()) graph!.arcade.styleRank(rank); },
    playChainBanked(points) { if (enabled && running()) graph!.arcade.chainBanked(points); },
    playChainLost() { if (enabled && running()) graph!.arcade.chainLost(); },
    playDraft(kind, points) { if (enabled && running()) graph!.arcade.draft(kind, points); },
    debug() {
      if (!graph) return null;
      return { state: graph.context.state, level: graph.mixer.level(), buses: graph.mixer.busLevels(), voices: graph.kit.pool.voices.size, ...graph.library.stats(),
        engines: { player: graph.engine.debug(), rival: rivalVoice?.engine.debug() ?? null, lastRev },
        soundstage: soundstageSource ? soundstageTrack : null,
        tunnel: graph.mixer.tunnel, music: graph.music.debug(), menu: graph.menuMusic.debug() };
    },

    dispose() {
      stopSoundstage();
      stopCarRev();
      disposed = true;
      if (!graph) return;
      graph.kit.pool.stopAll();
      graph.engine.dispose();
      dropRivalVoice();
      graph.music.dispose();
      graph.menuMusic.dispose();
      graph.sfx.dispose();
      graph.zones.dispose();
      graph.mixer.dispose();
      void graph.context.close().catch(() => undefined);
      graph = undefined;
    },
  };
}
