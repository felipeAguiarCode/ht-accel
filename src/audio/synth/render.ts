/** What the synthesis thread can make: an effect, a result jingle, or one piece of a song. */
import { levelled, RATE, type Samples } from './dsp';
import { EFFECTS } from './effects';
import { compose, createDesk, type Score } from './mixdown';
import { JINGLES, JINGLE_LEVEL, PIECE, SONGS } from './songs';

export type Request = { kind: 'sound'; name: string } | { kind: 'piece'; name: string; piece: number };

export const SOUND_IDS: readonly string[] = [...Object.keys(EFFECTS), ...Object.keys(JINGLES)];
/** How long a jingle rings after its last bar (s). */
const TAIL = 0.5;

export function createRenderer(): (request: Request) => Samples[] {
  const scores = new Map<string, Score>();
  let desk: ReturnType<typeof createDesk> | undefined;
  return request => {
    if (request.kind === 'sound') {
      if (Object.hasOwn(EFFECTS, request.name)) return [EFFECTS[request.name]()];
      const jingle = JINGLES[request.name];
      if (!jingle) throw new Error(`no sound called ${request.name}`);
      const score = compose(jingle), end = score.length + Math.round(TAIL * RATE), channels = createDesk().mix(score, 0, end);
      for (const channel of channels) for (let i = 0, n = Math.round(1.1 * RATE); i < n; i++) channel[end - 1 - i] *= (i / n) ** 0.7;
      return channels.map(channel => levelled(channel, JINGLE_LEVEL[request.name], -2));
    }
    const song = SONGS[request.name];
    if (!song) throw new Error(`no song called ${request.name}`);
    let score = scores.get(song.id);
    if (!score) { score = compose(song); scores.set(song.id, score); }
    const from = Math.max(0, request.piece * PIECE.step - PIECE.pad);
    const to = Math.min(score.length, (request.piece + 1) * PIECE.step + PIECE.pad);
    return (desk ??= createDesk()).mix(score, from, to);
  };
}
