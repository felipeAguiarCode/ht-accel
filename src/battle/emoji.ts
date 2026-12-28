/** Emoji styles for the rivals’ arrival messages. */
export interface EmojiStyle {
  /** Share of its messages written without an emoji that get one. */
  add: number;
  /** Share of those where it comes doubled (two of it; three when sent alone). */
  double?: number;
  /** Influences where the emoji lands in a message with multiple bubbles. */
  alone?: number;
  moods: { any: readonly string[]; hello?: readonly string[] };
}

export const EMOJI_STYLES: Readonly<Record<string, EmojiStyle>> = {};

const PICTOGRAPH = /\p{Extended_Pictographic}/u;

/** The text has an emoji in it. */
export function hasEmoji(text: string): boolean {
  return PICTOGRAPH.test(text);
}

/** The text is only emojis (and spaces): sent like that, it shows bigger. */
export function emojiOnly(text: string): boolean {
  if (!hasEmoji(text)) return false;
  return text.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}‍️\s]/gu, '') === '';
}

/** A steady value in [0, 1) read off a text (FNV-1a): the same message always decides the same way. */
function unit(text: string, salt: number): number {
  let h = (2166136261 ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}

/**
 * The message's bubbles with this rival's emoji added, if this message gets one (the raw text, before the tokens
 * are filled in, decides: the player's name never changes it). A message that already has one is left
 * as written.
 */
export function addEmoji(id: string, texts: readonly string[]): string[] {
  const out = [...texts];
  const style = EMOJI_STYLES[id];
  if (!style || !style.add || !out.length || out.some(hasEmoji)) return out;
  const key = `${id}|intro|${out.join('\n')}`;
  if (unit(key, 1) >= style.add) return out;

  const list = style.moods.hello?.length ? style.moods.hello : style.moods.any;
  if (!list.length) return out;
  const emoji = list[Math.floor(unit(key, 2) * list.length)];
  const doubled = unit(key, 3) < (style.double ?? 0);
  const place = unit(key, 4);
  const alone = style.alone ?? 0.06;
  const at = out.length > 1 && place < alone + 0.22 ? 0 : out.length - 1;
  out[at] = `${out[at].trimEnd()} ${emoji.repeat(doubled ? 2 : 1)}`;
  return out;
}
