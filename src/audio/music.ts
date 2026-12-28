/**
 * The radio of the races and the menus. Its songs are written as patterns (src/audio/synth/songs.ts) and turned into
 * sound while the game runs, a piece at a time, on a thread of their own (R425): there are no music files. A track of a
 * custom playlist made in the studio may still name a file.
 *
 * A song plays from its intro, loops from the riff (loopStart in the manifest) until it has played `passes` times
 * (2 by default; the generated three-minute songs of R289 play once), then hands over to the next
 * song at the bar line. A new race starts the next song from its intro; a pause resumes where it stopped.
 *
 * Streaming (R294): a decoded three-minute song is about 70 MB (32-bit float, stereo, at the device's rate), and
 * the radio used to hold the playing song whole, plus the next one over its last 45 s. Like the PS2-era racers that
 * streamed their soundtrack from the disc through a small buffer (Burnout 3's Crash FM, Need for Speed's EA Trax), a
 * song with `chunks` in the manifest (development/audio-studio/eurobeat/chunk-music.mjs) is played from pieces of
 * about 12 s that overlap their neighbours by 0.5 s on each side: the piece playing and the next two are decoded,
 * each scheduled to the sample just before its turn, and two pieces are crossfaded over 0.1 s in the middle of
 * their overlap, where both hold the same music. Near the end of a pass, the pieces the music goes to next (the
 * riff for the loop, or the next song's intro) are fetched too. A song without `chunks` is one piece: the whole
 * file, kept while it plays, the next song fetched in the last PREFETCH seconds (as before R294).
 */

export interface MusicTrackInfo { index: number; title: string; jp: string; bpm: number }

export interface EurobeatRadio {
  /** Call every frame: true while the race music should play. */
  update(playing: boolean): void;
  /** The next time the music plays, it starts the next song from its intro. */
  newRace(): void;
  /** Called when a song starts from its beginning. */
  onTrack(listener: (track: MusicTrackInfo) => void): void;
  /**
   * `ready`: songs with decoded audio; `pieces`: decoded pieces (R294, a whole song counts as one); `bytes`: the
   * decoded audio the radio holds; `streaming`: the playing song comes in pieces.
   */
  debug(): { playing: boolean; track: string | null; position: number; ready: number[]; pending: number[]; tracks: number; pieces: number; bytes: number; streaming: boolean };
  dispose(): void;
}

/**
 * The pieces of a song (R294, chunk-music.mjs): piece k holds the song's samples from k·step − pad to
 * (k+1)·step + pad (clipped to the song), in `pattern` with {n} the two-digit index; `fade`: the crossfade (s).
 */
export interface MusicChunks { length: number; overlap: number; fade: number; step: number; pad: number; count: number; pattern: string; bytes?: number }

/** One entry of a playlist. `passes`: plays before the next song (the generated full-length
 *  songs of R288 play once; without it, PASSES). */
export interface MusicManifestTrack {
  id: string; file: string; title: string; jp: string; bpm: number; duration: number; loopStart: number; passes?: number;
  sampleRate?: number; samples?: number; chunks?: MusicChunks;
  /** The song of src/audio/synth/songs.ts this track is made from; without it, `file` is fetched. */
  synth?: string;
}

import { content } from '../content/catalog';
import { synthesizeBuffer } from './synth/client';
import { RACE_TRACKS } from './synth/songs';

const BASE_URL = 'assets/audio/music/';
/** Plays of each song (the intro pass, then loops from the riff) before the next song. */
const PASSES = 2;
const LEVEL = 0.72;
/** A whole-file song: the next song is fetched and decoded when this many seconds of the current one are left (R289:
 *  the songs are three minutes long, so only the playing song stays decoded most of the time). */
const PREFETCH = 45;
/** A song in pieces: pieces decoded ahead of the one playing. */
const AHEAD = 2;
/** A piece is handed to the audio clock this long before its turn. */
const LOOKAHEAD = 2;

/** Where a song's pieces lie, in seconds of the song. */
interface Layout { count: number; step: number; pad: number; fade: number; duration: number }
interface Voice { source: AudioBufferSourceNode; gain: GainNode | null }
interface Segment { index: number; startAt: number; offset: number; endAt: number; announce: boolean; next: number; voices: Voice[] }

/** `source`: the tracks, or the address of a manifest that lists them. */
export function createEurobeatRadio(context: AudioContext, bus: AudioNode, source: string | readonly MusicManifestTrack[] = RACE_TRACKS): EurobeatRadio {
  const level = context.createGain();
  level.gain.value = 0;
  level.connect(bus);
  let tracks: MusicManifestTrack[] = [];
  /** Decoded pieces by key (song · 1000 + piece). */
  const pieces = new Map<number, AudioBuffer>();
  const pending = new Set<number>();
  const failed = new Set<number>();
  /** Pieces fetched for what comes after this pass (the loop's riff or the next song's intro). */
  const lead = new Set<number>();
  let listener: ((track: MusicTrackInfo) => void) | undefined;
  let segments: Segment[] = [];
  let index = 0;
  let position = 0;
  let passes = 0;
  let played = false;
  let wasPlaying = false;
  let disposed = false;

  const count = () => tracks.length;
  const passesOf = (song: number) => Math.max(1, tracks[song]?.passes ?? PASSES);
  const wrap = (value: number) => (count() ? ((value % count()) + count()) % count() : 0);
  const key = (song: number, piece: number) => song * 1000 + piece;
  const songOf = (pieceKey: number) => Math.floor(pieceKey / 1000);
  const info = (song: number): MusicTrackInfo => {
    const track = tracks[wrap(song)];
    return { index: wrap(song), title: track?.title ?? '', jp: track?.jp ?? '', bpm: track?.bpm ?? 0 };
  };
  const streamed = (song: number) => (tracks[song]?.chunks?.count ?? 1) > 1;
  function layout(song: number): Layout {
    const track = tracks[song];
    const chunks = track.chunks;
    if (chunks && chunks.count > 1) {
      const rate = track.sampleRate ?? 44100;
      return { count: chunks.count, step: chunks.step / rate, pad: chunks.pad / rate, fade: chunks.fade, duration: (track.samples ?? track.duration * rate) / rate };
    }
    // One piece: the whole file, as long as its decoded buffer (the manifest's length until it is decoded).
    const duration = pieces.get(key(song, 0))?.duration ?? track.duration;
    return { count: 1, step: duration, pad: 0, fade: 0, duration };
  }
  const loopStartOf = (song: number) => Math.min(tracks[song].loopStart, layout(song).duration - 1);
  /** The piece that plays song time `time`: past the start of the next piece's fade, the next piece. */
  function pieceAt(song: number, time: number): number {
    const shape = layout(song);
    if (shape.count === 1) return 0;
    const piece = Math.min(shape.count - 1, Math.max(0, Math.floor(time / shape.step)));
    return piece < shape.count - 1 && time > (piece + 1) * shape.step - shape.fade ? piece + 1 : piece;
  }
  const pieceStart = (shape: Layout, piece: number) => Math.max(0, piece * shape.step - shape.pad);
  const fileOf = (song: number, piece: number) => {
    const chunks = tracks[song].chunks;
    return chunks && chunks.count > 1 ? chunks.pattern.replace('{n}', String(piece).padStart(2, '0')) : tracks[song].file;
  };

  const manifest = (typeof source !== 'string'
    ? Promise.resolve({ tracks: source === RACE_TRACKS ? content.audio.playlist ?? source : source })
    : fetch(source).then(response => { if (!response.ok) throw new Error(`${source}: ${response.status}`); return response.json() as Promise<{ tracks: MusicManifestTrack[] }>; }))
    .then(data => { tracks = [...data.tracks ?? []]; })
    .catch(error => { console.warn('Radio: no playlist', error); });

  function request(song: number, piece = 0): void {
    if (disposed || !count()) return;
    song = wrap(song);
    if (failed.has(song) || piece >= layout(song).count) return;
    const id = key(song, piece);
    if (pieces.has(id) || pending.has(id)) return;
    pending.add(id);
    const { synth } = tracks[song], file = synth ?? fileOf(song, piece);
    (synth ? synthesizeBuffer(context, { kind: 'piece', name: synth, piece })
      : fetch(file.startsWith('assets/mdk/') ? file : BASE_URL + file)
        .then(response => { if (!response.ok) throw new Error(`${file}: ${response.status}`); return response.arrayBuffer(); })
        .then(bytes => context.decodeAudioData(bytes)))
      .then(buffer => {
        pending.delete(id);
        if (disposed) return;
        pieces.set(id, buffer);
        prune();
      })
      .catch(error => {
        // A missing or broken file skips that song; the radio carries on with the others.
        pending.delete(id);
        failed.add(song);
        console.warn('Radio: could not load', file, error);
      });
  }
  /** A song from song time `time`: its piece there and, in pieces, the next AHEAD. */
  function requestFrom(song: number, time: number): void {
    song = wrap(song);
    if (!count() || failed.has(song)) return;
    const first = pieceAt(song, time);
    const last = streamed(song) ? first + AHEAD : first;
    for (let piece = first; piece <= last; piece++) request(song, piece);
  }

  /**
   * Keep what plays and what comes: a whole-file song is kept while it or the next song plays (as before R294);
   * of a song in pieces, the piece under the play head, the next AHEAD and the pieces fetched for what follows.
   */
  function prune(): void {
    const keep = new Set<number>(lead);
    const keepSong = (song: number) => { if (!streamed(song)) keep.add(key(song, 0)); };
    keepSong(wrap(index));
    keepSong(wrap(index + 1));
    const now = context.currentTime;
    const keepWindow = (song: number, time: number, through: number) => {
      if (!streamed(song)) { keep.add(key(song, 0)); return; }
      for (let piece = pieceAt(song, time); piece <= through; piece++) keep.add(key(song, piece));
    };
    for (const segment of segments) {
      const time = Math.max(segment.offset, segment.offset + now - segment.startAt);
      // The piece playing, the one handed to the clock next and the one after it are decoded (feed asks for them).
      keepWindow(segment.index, time, Math.max(segment.next, pieceAt(segment.index, time) + 1) + AHEAD - 1);
    }
    if (!segments.length && count()) keepWindow(wrap(index), position, pieceAt(wrap(index), position) + AHEAD);
    for (const id of pieces.keys()) if (!keep.has(id)) pieces.delete(id);
  }

  /** The next song that has not failed to load (the same one when only it is left). */
  function nextPlayable(from: number): number {
    for (let step = 1; step <= count(); step++) if (!failed.has(wrap(from + step))) return wrap(from + step);
    return wrap(from);
  }

  function schedule(song: number, startAt: number, offset: number, announce: boolean): void {
    const shape = layout(song);
    const segment: Segment = { index: song, startAt, offset, endAt: startAt + shape.duration - offset, announce, next: pieceAt(song, offset), voices: [] };
    segments.push(segment);
    feed(segment, context.currentTime);
  }

  /** Hand the segment's pieces to the audio clock, each up to LOOKAHEAD s before its turn, crossfaded in pieces. */
  function feed(segment: Segment, now: number): void {
    const song = segment.index;
    const shape = layout(song);
    while (segment.next < shape.count) {
      const piece = segment.next;
      const first = segment.voices.length === 0;
      const start = pieceStart(shape, piece);
      // The first piece from the segment's offset; the others from just before their fade in.
      const songTime = first ? segment.offset : piece * shape.step - shape.fade / 2;
      let when = segment.startAt + (songTime - segment.offset);
      if (!first && when - now > LOOKAHEAD) return;
      const buffer = pieces.get(key(song, piece));
      if (!buffer) { requestFrom(song, songTime); return; }
      let bufferOffset = songTime - start;
      // Late (the piece was not decoded in time): start where the music is now.
      if (when < now) { bufferOffset += now - when; when = now; }
      const source = context.createBufferSource();
      source.buffer = buffer;
      let gain: GainNode | null = null;
      let stopAt: number | null = null;
      if (shape.count > 1) {
        gain = context.createGain();
        source.connect(gain);
        gain.connect(level);
        const fadeInAt = segment.startAt + (piece * shape.step - shape.fade / 2 - segment.offset);
        if (first || fadeInAt < now) gain.gain.value = 1;
        else {
          gain.gain.value = 0;
          gain.gain.setValueAtTime(0, fadeInAt);
          gain.gain.linearRampToValueAtTime(1, fadeInAt + shape.fade);
        }
        if (piece < shape.count - 1) {
          const fadeOutAt = segment.startAt + ((piece + 1) * shape.step - shape.fade / 2 - segment.offset);
          gain.gain.setValueAtTime(1, fadeOutAt);
          gain.gain.linearRampToValueAtTime(0, fadeOutAt + shape.fade);
          stopAt = fadeOutAt + shape.fade + 0.02;
        }
      } else source.connect(level);
      source.start(when, Math.max(0, bufferOffset));
      // A piece that hands over to the next one stops once its fade out is over (stop() only after start()).
      if (stopAt !== null) source.stop(stopAt);
      const voice: Voice = { source, gain };
      source.onended = () => { source.disconnect(); gain?.disconnect(); };
      segment.voices.push(voice);
      segment.next++;
      if (streamed(song)) for (let ahead = 1; ahead <= AHEAD; ahead++) request(song, piece + ahead);
    }
  }

  function stopAll(at: number): void {
    for (const segment of segments) {
      for (const voice of segment.voices) {
        try { voice.source.stop(at); } catch { /* Already stopped. */ }
      }
    }
    segments = [];
  }

  /** Where the music is now: the segment under the play head. */
  function capturePosition(now: number): void {
    const current = segments.find(segment => now >= segment.startAt && now < segment.endAt) ?? segments[0];
    if (!current) return;
    if (current.index !== index) { index = current.index; passes = passesOf(index); }
    position = Math.max(0, current.offset + Math.max(0, now - current.startAt));
  }

  /**
   * Fetch what follows this pass in time: a whole-file next song in the last PREFETCH s of the current one (its
   * passes still to come included); in pieces, the loop's riff or the next song's intro two pieces ahead.
   */
  function prefetch(now: number): void {
    const last = segments[segments.length - 1];
    if (!last) return;
    const shape = layout(index);
    const loopStart = loopStartOf(index);
    const left = last.endAt - now + Math.max(0, passesOf(index) - passes) * (shape.duration - loopStart);
    const next = nextPlayable(index);
    if (!streamed(next)) {
      if (left < PREFETCH) request(next);
    } else if (left < 2 * layout(next).step + 4) {
      for (let piece = 0; piece <= 1; piece++) { lead.add(key(next, piece)); request(next, piece); }
    }
    if (streamed(index) && passes < passesOf(index) && last.endAt - now < 2 * shape.step + 4) {
      const riff = pieceAt(index, loopStart);
      for (let piece = riff; piece <= riff + 1; piece++) { lead.add(key(index, piece)); request(index, piece); }
    }
  }

  void manifest.then(() => { requestFrom(index, 0); });

  return {
    update(playing) {
      if (disposed) return;
      const now = context.currentTime;
      if (!playing) {
        if (wasPlaying) {
          capturePosition(now);
          level.gain.cancelScheduledValues(now);
          level.gain.setTargetAtTime(0, now, 0.04);
          stopAll(now + 0.16);
        }
        wasPlaying = false;
        return;
      }
      if (!wasPlaying) {
        level.gain.cancelScheduledValues(now);
        level.gain.setTargetAtTime(LEVEL, now, 0.12);
        wasPlaying = true;
      }
      if (!count()) return;
      if (!segments.length) {
        if (failed.has(index)) { index = nextPlayable(index); position = 0; }
        if (!pieces.has(key(index, pieceAt(index, position)))) { requestFrom(index, position); return; }
        const fromStart = position === 0;
        if (fromStart) passes = 1;
        schedule(index, now + 0.05, position, fromStart);
        played = true;
      }
      for (const segment of segments) {
        if (segment.announce && now >= segment.startAt) {
          segment.announce = false;
          listener?.(info(segment.index));
        }
        feed(segment, now);
      }
      segments = segments.filter(segment => segment.endAt > now);
      const last = segments[segments.length - 1];
      if (last && last.endAt - now < 1.2) {
        // Chain the next segment at the end of this one: the loop from the riff, or the next song from its intro.
        const next = nextPlayable(index);
        if (passes < passesOf(index) || !pieces.has(key(next, 0))) {
          schedule(index, last.endAt, loopStartOf(index), false);
          passes += 1;
        } else {
          index = next;
          passes = 1;
          schedule(index, last.endAt, 0, true);
        }
        lead.clear();
        prune();
      }
      prefetch(now);
    },
    newRace() {
      if (played) {
        if (wasPlaying) capturePosition(context.currentTime);
        index = count() ? nextPlayable(index) : index + 1;
      }
      position = 0;
      passes = 0;
      if (wasPlaying) { stopAll(context.currentTime + 0.05); wasPlaying = false; level.gain.setTargetAtTime(0, context.currentTime, 0.02); }
      lead.clear();
      requestFrom(index, 0);
      prune();
    },
    onTrack(next) { listener = next; },
    debug() {
      const now = context.currentTime;
      const current = segments.find(segment => now >= segment.startAt && now < segment.endAt);
      let bytes = 0;
      for (const buffer of pieces.values()) bytes += (buffer.length ?? 0) * (buffer.numberOfChannels ?? 0) * 4;
      return {
        playing: wasPlaying && !!current,
        track: current ? tracks[current.index]?.title ?? null : null,
        position: current ? +(current.offset + now - current.startAt).toFixed(2) : position,
        ready: [...new Set([...pieces.keys()].map(songOf))],
        pending: [...new Set([...pending].map(songOf))],
        tracks: count(),
        pieces: pieces.size,
        bytes,
        streaming: count() > 0 && streamed(wrap(current?.index ?? index)),
      };
    },
    dispose() {
      disposed = true;
      stopAll(context.currentTime);
      pieces.clear();
      level.disconnect();
    },
  };
}
