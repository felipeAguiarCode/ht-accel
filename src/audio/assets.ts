/**
 * Audio indexes from development/assets and development/audio-studio/engines.
 * Buffers decode lazily; missing files resolve to null.
 */
export interface AudioAsset {
  id: string;
  file: string;
  role: string;
  loop: boolean;
  duration: number;
  gainDb: number;
  license: string;
  credit?: string;
  cues?: number[];
}

export interface AudioIndex { baseUrl: string; files: AudioAsset[] }

export const RECORDED_ENGINE_INDEX = 'assets/audio/engine/recorded/index.json';
export const PROCEDURAL_ENGINE_INDEX = 'assets/audio/engine/procedural/index.json';

export interface AudioLibrary {
  readonly ready: Promise<void>;
  asset(id: string): AudioAsset | undefined;
  /** Already decoded buffer, or null (starts decoding in the background). */
  peek(id: string): AudioBuffer | null;
  load(id: string): Promise<AudioBuffer | null>;
  preload(ids: string[]): Promise<void>;
  /** Forget decoded buffers (their memory is freed once nothing plays them); pinned and claimed ids are kept. */
  release(ids: string[]): void;
  /** Never release these (small clips that must play instantly). */
  pin(ids: string[]): void;
  /**
   * The ids a user (an engine voice) plays from, replacing its earlier claim; an empty list drops it. R294: in a duel
   * the rival's engine released every recording but its own, the player's too, while the player's grain bank still
   * played from them; the library then forgot buffers that were still in memory (its byte count fell short) and a
   * later load of one decoded a second copy. A claimed id is never released.
   */
  claim(owner: object, ids: string[]): void;
  /** Decoded buffer count / failed count and the decoded bytes (R294), for diagnostics. */
  stats(): { loaded: number; failed: number; bytes: number };
}

export function createAudioLibrary(
  context: BaseAudioContext, indexUrl = 'assets/audio/audio-index.json', engineIndexUrls: string | readonly string[] = [],
): AudioLibrary {
  const assets = new Map<string, { asset: AudioAsset; url: string }>();
  const buffers = new Map<string, AudioBuffer | null>();
  const pending = new Map<string, Promise<AudioBuffer | null>>();
  const pinned = new Set<string>();
  const claims = new Map<object, Set<string>>();
  const claimed = (id: string) => { for (const ids of claims.values()) if (ids.has(id)) return true; return false; };

  async function readIndex(url: string): Promise<void> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`audio index ${response.status}`);
    const index = await response.json() as AudioIndex;
    const baseUrl = index.baseUrl ?? 'assets/audio/';
    for (const asset of index.files) assets.set(asset.id, { asset, url: baseUrl + asset.file });
  }

  const effectsReady = readIndex(indexUrl).catch(error => { console.warn('Audio samples unavailable', error); });
  const engineReady = Promise.all([engineIndexUrls].flat().map(url => readIndex(url).catch(() => undefined)));
  const ready = Promise.all([effectsReady, engineReady]).then(() => undefined);

  function load(id: string): Promise<AudioBuffer | null> {
    if (buffers.has(id)) return Promise.resolve(buffers.get(id)!);
    const existing = pending.get(id);
    if (existing) return existing;
    const promise = effectsReady.then(async () => {
      if (!assets.has(id)) await engineReady;
      const entry = assets.get(id);
      if (!entry) return null;
      const response = await fetch(entry.url);
      if (!response.ok) throw new Error(`${entry.asset.file} ${response.status}`);
      return context.decodeAudioData(await response.arrayBuffer());
    }).catch(error => { console.warn(`Audio asset ${id} failed`, error); return null; })
      .then(buffer => { buffers.set(id, buffer); pending.delete(id); return buffer; });
    pending.set(id, promise);
    return promise;
  }

  return {
    ready,
    asset: id => assets.get(id)?.asset,
    peek(id) {
      if (buffers.has(id)) return buffers.get(id)!;
      void load(id);
      return null;
    },
    load,
    preload: ids => Promise.all(ids.map(load)).then(() => undefined),
    release(ids) { for (const id of ids) if (!pinned.has(id) && !claimed(id) && buffers.get(id)) buffers.delete(id); },
    pin(ids) { for (const id of ids) pinned.add(id); },
    claim(owner, ids) { if (ids.length) claims.set(owner, new Set(ids)); else claims.delete(owner); },
    stats() {
      let loaded = 0;
      let failed = 0;
      let bytes = 0;
      for (const buffer of buffers.values()) {
        if (buffer) { loaded += 1; bytes += buffer.length * buffer.numberOfChannels * 4; } else failed += 1;
      }
      return { loaded, failed, bytes };
    },
  };
}
