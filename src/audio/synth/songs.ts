/**
 * The songs, written as patterns (R425). One character is a sixteenth note.
 *
 * Guitar: `x` a muted hit on the root, a hexadecimal digit a ringing power chord that many semitones above it,
 * `-` the chord goes on, `.` silence. Drums: `K` kick, `S` snare, `B` both, `T`/`t` toms, `.` nothing.
 * Melody: `degree` of the scale and length in sixteenths; `r` is a rest.
 */

export interface Part {
  bars: number;
  guitar?: readonly string[];
  drums?: readonly string[];
  /** Hi-hat: eighths, sixteenths, open off-beats, the ride, or none. */
  hat?: 'eight' | 'sixteen' | 'off' | 'ride';
  /** Bass: with the guitar, or steady eighths / sixteenths on the chord. */
  bass?: 'riff' | 'eight' | 'sixteen' | 'hold';
  /** Chord roots in semitones above the key, one a bar. */
  chords?: readonly number[];
  /** The sequencer: steps of the chord it plays in sixteenths, and how open it is. */
  sequence?: { steps: string; open: number; octave?: number };
  melody?: string;
  pad?: boolean;
  /** What announces the next part in the last bar. */
  fill?: 'snare' | 'toms' | 'riser' | 'stop';
  /** Level of the guitars (1 when absent). */
  drive?: number;
}

export interface Song {
  id: string;
  title: string;
  bpm: number;
  /** MIDI note of the guitar's lowest string. */
  key: number;
  scale: readonly number[];
  parts: Readonly<Record<string, Part>>;
  /** The order of the parts; a repeat starts again at `loop`. */
  order: readonly string[];
  loop: number;
  /** Level into the final limiter. */
  level: number;
}

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];

const ironBoost: Song = {
  id: 'iron-boost', title: 'Iron Boost', bpm: 148, key: 38, scale: PHRYGIAN, loop: 1, level: 0.52,
  parts: {
    intro: { bars: 4, guitar: ['x..x..x.x..x..x.', 'x..x..x.3---1---'], drums: ['K.......K.......', 'K.......K...K.K.'], hat: 'eight', bass: 'riff', drive: 0.7, fill: 'snare' },
    riff: { bars: 8, guitar: ['xx0--x3--x1--xx.', 'xx0--x5--3--1---', 'xx0--x3--x1--xx.', '6---5---3---1---'], drums: ['K..KS..K..K.S...', 'K..KS..KK.K.S..K'], hat: 'eight', bass: 'riff' },
    verse: { bars: 8, guitar: ['x..xx.x...x.x.x.', 'x..xx.x...x.1---'], drums: ['K.K.S.....K.S...', 'K.K.S..K..K.S.K.'], hat: 'sixteen', bass: 'riff', chords: [0, 0, 8, 1], sequence: { steps: '0.7.3.7.0.7.a.7.', open: 0.45, octave: 2 }, drive: 0.82, fill: 'toms' },
    climb: { bars: 4, guitar: ['0-------0---0---'], drums: ['K...S...K...S...', 'K.K.S.S.K.K.S.SS'], hat: 'off', bass: 'eight', chords: [5, 8, 10, 10], pad: true, fill: 'riser' },
    chorus: { bars: 8, guitar: ['0--0--0-0--0--0-'], drums: ['K..KS..K.K..S...', 'K..KS..K.K..S.K.'], hat: 'off', bass: 'eight', chords: [0, 8, 3, 10, 0, 8, 5, 1], pad: true,
      melody: '7:6 9:2 8:4 7:4 | 5:6 7:2 5:8 | 9:6 11:2 13:4 11:4 | 8:12 r:4 | 7:6 9:2 11:4 12:4 | 12:6 11:2 9:8 | 10:6 9:2 8:4 7:4 | 8:12 7:4', fill: 'snare' },
    drop: { bars: 8, guitar: ['0-------------x.', '1---------x.x.x.', '0-------------x.', '3-------1-------'], drums: ['K.......S.......', 'K.....K.S.....K.'], hat: 'ride', bass: 'hold', sequence: { steps: '0.0c0.3.0.0c0.1.', open: 0.8, octave: 2 }, fill: 'riser' },
    duel: { bars: 8, guitar: ['xxxxxxxxxxxxxxxx', 'xxxxxxxx3---1---'], drums: ['K.K.S.K.K.K.S.K.'], hat: 'eight', bass: 'sixteen', chords: [0, 0, 8, 10], pad: true, drive: 0.9,
      melody: '14:2 13:2 11:2 9:2 11:4 7:4 | 9:2 11:2 9:2 8:2 7:8 | 14:2 12:2 11:2 9:2 12:4 14:4 | 13:12 r:4 | 14:2 16:2 14:2 13:2 11:4 9:4 | 11:2 13:2 11:2 9:2 9:8 | 7:2 9:2 12:2 14:2 12:4 11:4 | 15:16', fill: 'stop' },
    end: { bars: 2, guitar: ['0-------3---1---', '0---------------'], drums: ['K...S...K...S...', 'K...............'], hat: 'eight', bass: 'riff' },
  },
  order: ['intro', 'riff', 'verse', 'climb', 'chorus', 'riff', 'verse', 'climb', 'chorus', 'drop', 'duel', 'chorus', 'chorus', 'end'],
};

const redlineRiot: Song = {
  id: 'redline-riot', title: 'Redline Riot', bpm: 160, key: 40, scale: MINOR, loop: 1, level: 0.52,
  parts: {
    intro: { bars: 4, drums: ['K...K...K...K...'], hat: 'off', bass: 'sixteen', chords: [0], sequence: { steps: '0.0.c.0.3.0.a.0.', open: 0.3, octave: 1 }, fill: 'riser' },
    riff: { bars: 8, guitar: ['0-x.0-x.3-x.5-x.', '0-x.0-x.a-8-7-5-', '0-x.0-x.3-x.5-x.', '7---5---3---2---'], drums: ['K...B...K...B.K.', 'K...B..KK...B...'], hat: 'off', bass: 'sixteen', chords: [0], sequence: { steps: '0.c.7.c.0.c.7.a.', open: 0.6, octave: 2 } },
    verse: { bars: 8, guitar: ['x.x.....x.x.x...', '........x.x.3---'], drums: ['K...B...K...B...', 'K...B...K.K.B...'], hat: 'sixteen', bass: 'sixteen', chords: [0, 0, 8, 10], sequence: { steps: '0.3.7.c.7.3.7.3.', open: 0.5, octave: 2 }, drive: 0.8, fill: 'snare' },
    climb: { bars: 4, guitar: ['0-0-0-0-0-0-0-0-'], drums: ['K...K...K...K...', 'K.K.K.K.KKKKKKKK'], hat: 'sixteen', bass: 'sixteen', chords: [3, 5, 8, 10], pad: true, fill: 'riser' },
    chorus: { bars: 8, guitar: ['0---0-0---0-0-0-'], drums: ['K...B...K...B..K', 'K...B...K.K.B.S.'], hat: 'off', bass: 'eight', chords: [8, 10, 0, 0, 8, 10, 3, 7], pad: true, sequence: { steps: '0.7.c.7.0.7.c.7.', open: 0.7, octave: 2 },
      melody: '9:3 9:3 7:2 5:4 7:4 | 8:3 8:3 6:2 8:8 | 7:3 9:3 11:2 9:4 7:4 | 7:12 r:4 | 9:3 9:3 11:2 12:4 11:4 | 13:3 11:3 10:2 8:8 | 9:3 11:3 13:2 11:4 9:4 | 8:8 6:8', fill: 'toms' },
    drop: { bars: 8, guitar: ['0-----------0-0-', '5-------3-------', '0-----------0-0-', '8-------7-------'], drums: ['K.......S.......', 'K..K....S.....K.'], hat: 'ride', bass: 'hold', pad: true, chords: [0, 5, 0, 8], fill: 'riser' },
    duel: { bars: 8, guitar: ['x.xxx.xxx.xxx.xx'], drums: ['K...B...K...B...', 'K...B...K...B.K.'], hat: 'sixteen', bass: 'sixteen', chords: [0, 3, 10, 5], drive: 0.85,
      melody: '14:1 11:1 9:1 11:1 14:1 11:1 9:1 11:1 14:4 16:4 | 13:1 11:1 9:1 11:1 13:1 11:1 9:1 11:1 13:8 | 15:1 13:1 10:1 13:1 15:1 13:1 10:1 13:1 15:4 13:4 | 14:4 12:4 10:8 | 14:3 14:3 16:2 18:4 16:4 | 16:3 16:3 14:2 13:8 | 15:3 13:3 12:2 13:4 15:4 | 14:16', fill: 'stop' },
    end: { bars: 2, guitar: ['0---3---5---7---', '0---------------'], drums: ['K...B...K...B...', 'K...............'], hat: 'off', bass: 'riff' },
  },
  order: ['intro', 'riff', 'verse', 'climb', 'chorus', 'riff', 'verse', 'climb', 'chorus', 'drop', 'duel', 'riff', 'chorus', 'chorus', 'end'],
};

/** The menus: the same band, half as hurried. */
const nightGarage: Song = {
  id: 'night-garage', title: 'Night Garage', bpm: 112, key: 40, scale: MINOR, loop: 1, level: 0.66,
  parts: {
    intro: { bars: 4, bass: 'hold', chords: [0, 8, 3, 10], pad: true, sequence: { steps: '0.7.c.7.3.7.c.7.', open: 0.2, octave: 2 }, fill: 'riser' },
    groove: { bars: 8, guitar: ['x.....x...x.....', 'x.....x...3---2-'], drums: ['K.......S..K....', 'K..K....S.....K.'], hat: 'eight', bass: 'eight', chords: [0, 0, 8, 10], sequence: { steps: '0.7.c.7.3.7.c.7.', open: 0.4, octave: 2 }, drive: 0.7 },
    lift: { bars: 8, guitar: ['0-------0-------'], drums: ['K.......S..K....', 'K..K....S..K..K.'], hat: 'off', bass: 'eight', chords: [8, 10, 0, 3, 8, 10, 0, 0], pad: true, sequence: { steps: '0.7.c.7.0.7.c.7.', open: 0.6, octave: 2 }, drive: 0.75,
      melody: '9:6 7:2 5:8 | 8:6 6:2 8:8 | 7:6 9:2 11:8 | 9:12 r:4 | 12:6 11:2 9:8 | 10:6 8:2 10:8 | 11:6 9:2 7:8 | 7:12 r:4', fill: 'toms' },
    rest: { bars: 8, guitar: ['................'], drums: ['K...............', 'K.......S.......'], hat: 'ride', bass: 'hold', chords: [5, 0, 8, 10], pad: true, sequence: { steps: '0...7...c...7...', open: 0.35, octave: 3 }, fill: 'riser' },
  },
  order: ['intro', 'groove', 'lift', 'groove', 'rest', 'lift', 'groove'],
};

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
/** The tail of the result screens: the band's last bars, in the key of the fanfare they follow (A). */
const jingle = (id: string, bpm: number, scale: readonly number[], end: Part): Song =>
  ({ id, title: '', bpm, key: 45, scale, loop: 0, level: 0.5, parts: { end }, order: ['end'] });
export const JINGLES: Readonly<Record<string, Song>> = {
  'jingle-finish-best': jingle('jingle-finish-best', 150, MAJOR, { bars: 3, guitar: ['0---0-5-----7-7-', '0---0-5---7-----', '0---------------'], drums: ['K..KS..KK.K.S...', 'K..KS..KS.S.SSSS', 'K...............'], hat: 'eight', bass: 'riff',
    melody: '7:2 8:2 9:4 11:4 9:4 | 10:2 11:2 12:4 11:4 8:4 | 14:16' }),
  'jingle-finish-good': jingle('jingle-finish-good', 150, MAJOR, { bars: 2, guitar: ['0---5---7---5---', '0---------------'], drums: ['K..KS..KK.K.S.SS', 'K...............'], hat: 'eight', bass: 'riff', melody: '9:4 10:4 11:6 9:2 | 7:16' }),
  'jingle-finish-bad': jingle('jingle-finish-bad', 100, MINOR, { bars: 2, guitar: ['8-------7-------', '0---------------'], drums: ['K.....K.S.......', 'K...............'], hat: 'ride', bass: 'riff', melody: '9:4 7:4 8:8 | 7:16' }),
};
/** Levels (dB RMS) of the result jingles in the mix. */
export const JINGLE_LEVEL: Readonly<Record<string, number>> = { 'jingle-finish-best': -17.5, 'jingle-finish-good': -16.6, 'jingle-finish-bad': -15 };

export const SONGS: Readonly<Record<string, Song>> = Object.fromEntries([ironBoost, redlineRiot, nightGarage].map(song => [song.id, song]));
export const RACE_SONGS: readonly string[] = ['iron-boost', 'redline-riot'];
export const MENU_SONGS: readonly string[] = ['night-garage'];

export const secondsPerBar = (song: Song) => 240 / song.bpm;
export const barsBefore = (song: Song, index: number) => song.order.slice(0, index).reduce((sum, name) => sum + song.parts[name].bars, 0);
export const songSeconds = (song: Song) => barsBefore(song, song.order.length) * secondsPerBar(song);
export const loopSeconds = (song: Song) => barsBefore(song, song.loop) * secondsPerBar(song);

/** How a song is cut for the radio: pieces of `step` samples that reach `pad` samples into their neighbours. */
export const PIECE = { rate: 44100, step: 441000, pad: 7938, fade: 0.18 } as const;

/** The radio's list. The race songs play once each; the menus' song goes round from its groove. */
export function playlist(ids: readonly string[], passes: number) {
  return ids.map(id => {
    const song = SONGS[id], samples = Math.round(songSeconds(song) * PIECE.rate);
    return {
      id, synth: id, file: '', title: song.title, jp: '', bpm: song.bpm, duration: samples / PIECE.rate, loopStart: loopSeconds(song), passes, sampleRate: PIECE.rate, samples,
      chunks: { count: Math.ceil(samples / PIECE.step), step: PIECE.step, pad: PIECE.pad, fade: PIECE.fade, length: PIECE.step, overlap: 2 * PIECE.pad, pattern: '' },
    };
  });
}
export const RACE_TRACKS = playlist(RACE_SONGS, 1);
export const MENU_TRACKS = playlist(MENU_SONGS, 8);
