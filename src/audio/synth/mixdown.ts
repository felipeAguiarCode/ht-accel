/**
 * From a song's patterns to sound (R425). A song becomes a list of notes; any stretch of it can be mixed on its own,
 * and two stretches that overlap hold exactly the same samples there, so the radio can join them without a seam.
 */
import { randomFrom, RATE, samples, type Samples } from './dsp';
import { createBand } from './instruments';
import { barsBefore, secondsPerBar, songSeconds, type Part, type Song } from './songs';

interface Hit { at: number; key: string; left: number; right: number; ducked: boolean }
export interface Score { hits: Hit[]; kicks: number[]; length: number; level: number }

const hex = (char: string) => '0123456789abcdef'.indexOf(char);
/** Longest note any instrument makes (s): how far back a stretch looks for notes still ringing. */
const LONGEST = 4.5;

export function compose(song: Song): Score {
  const hits: Hit[] = [], kicks: number[] = [], bar = secondsPerBar(song), step = bar / 16, random = randomFrom(song.bpm * 7919 + song.key);
  const degree = (value: number) => song.scale[((value % 7) + 7) % 7] + 12 * Math.floor(value / 7);
  const add = (time: number, key: string, gain: number, pan = 0, ducked = false) =>
    hits.push({ at: Math.round(time * RATE), key, left: gain * Math.min(1, 1 - pan), right: gain * Math.min(1, 1 + pan), ducked });
  const seconds = (steps: number) => (steps * step).toFixed(3);
  const human = () => (random() - 0.5) * 0.006;

  function playGuitar(part: Part, start: number, index: number, chord: number, quiet: boolean): void {
    const line = part.guitar?.[index % part.guitar.length];
    if (!line) return;
    for (let i = 0; i < 16; i++) {
      const char = line[i];
      if (char === '.' || char === '-' || quiet && i >= 8) continue;
      let length = 1;
      while (i + length < 16 && line[i + length] === '-') length++;
      const muted = char === 'x', note = song.key + chord + (muted ? 0 : hex(char)), gain = 0.66 * (part.drive ?? 1) * (muted ? 1.15 : 1);
      // Two performances, a few milliseconds apart, one on each side.
      for (const take of [0, 1]) add(start + i * step + take * 0.007, `gtr:${note}:${muted ? '0.260' : seconds(length)}:${muted ? 'x' : 'o'}:${take}`, gain * (i % 4 ? 0.92 : 1), take ? 0.92 : -0.92);
      if (part.bass === 'riff') add(start + i * step, `bass:${note - 12}:${seconds(muted ? 1.6 : length)}`, 0.44);
    }
  }

  function playBass(part: Part, start: number, chord: number): void {
    const note = song.key + chord - 12;
    if (part.bass === 'eight') for (let i = 0; i < 16; i += 2) add(start + i * step, `bass:${note}:${seconds(1.8)}`, 0.46, 0, true);
    if (part.bass === 'sixteen') for (let i = 0; i < 16; i++) if (i % 4) add(start + i * step, `bass:${note + (i % 8 === 6 ? 12 : 0)}:${seconds(0.9)}`, 0.44, 0, true);
    if (part.bass === 'hold') add(start, `bass:${note}:${seconds(16)}`, 0.42, 0, true);
  }

  function playDrums(part: Part, start: number, index: number, last: boolean, first: boolean): void {
    const line = part.drums?.[index % part.drums.length] ?? '';
    const filled = last && (part.fill === 'snare' || part.fill === 'toms' || part.fill === 'stop');
    const kick = (time: number, gain = 0.66) => { add(time, 'kick', gain); kicks.push(Math.round(time * RATE)); };
    for (let i = 0; i < 16; i++) {
      if (filled && i >= 8) break;
      const at = start + i * step, char = line[i];
      if (char === 'K' || char === 'B') kick(at);
      if (char === 'S' || char === 'B') add(at + human() * 0.5, 'snare', 1);
      const hat = part.hat;
      if (!part.drums && !hat) continue;
      if (hat === 'eight' && i % 2 === 0) add(at + human(), i % 8 === 6 ? 'open' : 'hat', i % 4 ? 0.38 : 0.52, 0.35);
      if (hat === 'sixteen') add(at + human(), 'hat', [0.5, 0.22, 0.38, 0.24][i % 4], 0.35);
      if (hat === 'off' && i % 4 === 2) add(at, 'open', 0.5, 0.3);
      if (hat === 'off' && i % 2 === 0 && i % 4 !== 2) add(at, 'hat', 0.3, 0.3);
      if (hat === 'ride' && i % 4 === 0) add(at, 'ride', 0.42, -0.35);
    }
    if (first && part.drums) add(start, 'crash', 0.6, -0.2);
    if (!last || !part.fill) return;
    if (part.fill === 'snare') for (let i = 8; i < 16; i++) { add(start + i * step, 'snare', 0.46 + 0.075 * (i - 8)); if (i % 4 === 0) kick(start + i * step, 0.6); }
    if (part.fill === 'toms') ['210', '210', '165', '165', '128', '128', '98', '98'].forEach((tone, i) => add(start + (8 + i) * step, `tom:${tone}`, 0.6, 0.6 - i * 0.17));
    if (part.fill === 'stop') { kick(start + 8 * step); add(start + 8 * step, 'snare', 1); }
    if (part.fill === 'riser') { const long = Math.min(2, part.bars) * bar; add(start + bar - long, `riser:${long.toFixed(3)}`, 0.30, 0, true); }
  }

  function playSequence(part: Part, start: number, chord: number, minorThird: boolean): void {
    if (!part.sequence) return;
    const { steps, open, octave = 1 } = part.sequence;
    for (let i = 0; i < 16; i++) {
      const offset = hex(steps[i]);
      if (steps[i] === '.' || offset < 0) continue;
      // Over a major chord the sequencer's third follows it.
      const note = song.key + chord + 12 * octave + (offset === 3 && !minorThird ? 4 : offset), at = start + i * step, pan = i % 4 === 0 ? -0.3 : 0.3;
      add(at, `blip:${note}:${open}`, 0.48, pan, true);
      // Echo: three sixteenths later, on the other side.
      add(at + 3 * step, `blip:${note}:${(open * 0.6).toFixed(2)}`, 0.20, -pan * 2.4, true);
    }
  }

  function playMelody(part: Part, start: number): void {
    if (!part.melody) return;
    part.melody.split('|').slice(0, part.bars).forEach((line, index) => {
      let at = 0;
      for (const token of line.trim().split(/\s+/)) {
        const [name, size] = token.split(':');
        if (name !== 'r') {
          const key = `lead:${song.key + 12 + degree(+name)}:${seconds(+size * 0.96)}`, time = start + index * bar + at * step;
          add(time, key, 0.58, 0, true);
          add(time + 3 * step, key, 0.15, -0.7, true);
          add(time + 6 * step, key, 0.09, 0.7, true);
        }
        at += +size;
      }
    });
  }

  song.order.forEach((name, position) => {
    const part = song.parts[name], from = barsBefore(song, position) * bar;
    if (part.drums) add(from, 'impact', 0.34);
    playMelody(part, from);
    for (let index = 0; index < part.bars; index++) {
      const start = from + index * bar, chord = part.chords ? part.chords[index % part.chords.length] : 0;
      const low = chord > 7 ? chord - 12 : chord, last = index === part.bars - 1;
      const minorThird = song.scale.includes((chord + 3) % 12);
      playGuitar(part, start, index, low, last && part.fill === 'stop');
      playBass(part, start, low);
      playDrums(part, start, index, last, index === 0);
      playSequence(part, start, low, minorThird);
      if (part.pad) add(start, `pad:${[24, 24 + (minorThird ? 3 : 4), 31].map(interval => song.key + low + interval).join('+')}:${bar.toFixed(3)}`, 0.56, 0, true);
    }
  });
  hits.sort((a, b) => a.at - b.at);
  kicks.sort((a, b) => a - b);
  return { hits, kicks, length: Math.round(songSeconds(song) * RATE), level: song.level };
}

/** The mixing desk: keeps the notes it has made, mixes any stretch of a score. */
export function createDesk(band = createBand()) {
  return {
    band,
    /** Samples `from`…`to` of the score, left and right. */
    mix(score: Score, from: number, to: number): [Samples, Samples] {
      const length = to - from;
      const dry = [samples(length / RATE), samples(length / RATE)], ducked = [samples(length / RATE), samples(length / RATE)];
      const reach = from - LONGEST * RATE;
      for (const hit of score.hits) {
        if (hit.at >= to) break;
        if (hit.at < reach) continue;
        const note = band.note(hit.key), bus = hit.ducked ? ducked : dry;
        for (const side of [0, 1]) {
          const gain = side ? hit.right : hit.left, source = side && note.right ? note.right : note.left, target = bus[side];
          const start = Math.max(hit.at, from), end = Math.min(hit.at + source.length, to);
          for (let i = start, s = start - hit.at, o = start - from; i < end; i++) target[o++] += source[s++] * gain;
        }
      }
      // The kick makes room for itself: the synthesizers dip under it and come back within an eighth note.
      let next = 0, lastKick = -1e9;
      const { kicks } = score, recover = 0.11 * RATE;
      while (next < kicks.length && kicks[next] <= from) lastKick = kicks[next++];
      const drive = 1.25 * score.level;
      for (let i = 0; i < length; i++) {
        if (next < kicks.length && kicks[next] <= from + i) lastKick = kicks[next++];
        const room = 1 - 0.45 * Math.exp(-(from + i - lastKick) / recover);
        for (const side of [0, 1]) dry[side][i] = 0.96 * Math.tanh((dry[side][i] + ducked[side][i] * room) * drive);
      }
      return [dry[0], dry[1]];
    },
  };
}
