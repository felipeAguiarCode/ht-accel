/** Arrival messages and the result screen's dialogue. */
import { TALK, introTimeline, type PhoneTimeline } from '../battle/talk';
import { emojiOnly } from '../battle/emoji';

export interface TalkSpeaker { id: string; nick: string; nickJp: string; color: string }

const escape = (value: string) => value.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]!));
/** A line as HTML, with the speaker tags of a duo ("KAI:", "JIN:") in bold, each name in its own colour. */
export function markSpeakers(text: string): string {
  return escape(text).replace(/\b([A-Z]{2,5}):/g, (_, who: string) => `<b class="story-who who-${who.charCodeAt(0) % 2 ? 'a' : 'b'}">${who}:</b>`);
}

export interface StoryBox {
  readonly root: HTMLElement;
  say(speaker: TalkSpeaker, line: string): void;
  update(dt: number): void;
  /** The whole line at once. */
  finish(): void;
  readonly done: boolean;
  readonly line: string;
  clear(): void;
}

/** The story box. `onType` runs every couple of letters (the typing blips). */
export function createStoryBox(className: string, onType?: () => void): StoryBox {
  const root = document.createElement('div');
  root.className = `story-box ${className}`;
  root.innerHTML = '<header class="story-name"><b></b></header><p class="story-text"><span class="story-shown"></span><span class="story-rest"></span></p><i class="story-next" aria-hidden="true"></i>';
  const name = root.querySelector('b')!;
  const shown = root.querySelector<HTMLElement>('.story-shown')!;
  const rest = root.querySelector<HTMLElement>('.story-rest')!;
  let text = '';
  let chars: string[] = [];
  let count = 0;
  let drawn = -1;
  let ticks = 0;
  const draw = () => {
    const whole = Math.min(chars.length, Math.floor(count));
    if (whole === drawn) return;
    drawn = whole;
    // The rest of the line is laid out but invisible, so the box never reflows while it types.
    shown.innerHTML = markSpeakers(chars.slice(0, whole).join(''));
    rest.innerHTML = markSpeakers(chars.slice(whole).join(''));
    root.classList.toggle('done', whole >= chars.length);
  };
  return {
    root,
    say(speaker, line) {
      text = line;
      chars = Array.from(line);
      count = 0;
      drawn = -1;
      ticks = 0;
      name.textContent = speaker.nick;
      root.style.setProperty('--rival', speaker.color);
      draw();
    },
    update(dt) {
      if (count >= chars.length) return;
      count = Math.min(chars.length, count + dt * TALK.typeRate);
      const blips = Math.floor(count / 2);
      if (blips > ticks) { ticks = blips; if (chars[Math.floor(count) - 1]?.trim()) onType?.(); }
      draw();
    },
    finish() { count = chars.length; draw(); },
    get done() { return count >= chars.length; },
    get line() { return text; },
    clear() { text = ''; chars = []; count = 0; drawn = -1; shown.textContent = rest.textContent = ''; root.classList.remove('done'); },
  };
}

export type PhoneSound = 'ring' | 'message';

/** The minimalist phone (R239), an original line icon: the handset's outline, its speaker slit, and the ring waves either side. */
export const PHONE_GLYPH = '<svg class="phone-glyph" viewBox="0 0 40 40" aria-hidden="true"><rect class="pg-body" x="13" y="6" width="14" height="28" rx="3.5"/><path class="pg-slit" d="M18 10.5h4"/><path class="pg-wave" d="M8.5 15.5q-2.5 4.5 0 9M4.5 12.5q-4.5 7.5 0 15M31.5 15.5q2.5 4.5 0 9M35.5 12.5q4.5 7.5 0 15"/></svg>';

const clockText = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

export interface IntroSms {
  readonly root: HTMLElement;
  /** The phone rings, then the bubbles land one after the other (R243). */
  say(speaker: TalkSpeaker, lines: readonly string[]): void;
  update(dt: number): void;
  /** The bubbles being said, joined (debug and tests). */
  readonly line: string;
  /** The first message is out (the ring is over). */
  readonly landed: boolean;
  /** How many bubbles have landed. */
  readonly count: number;
  clear(): void;
}

/** Where each node sits now (its top on screen): before a list changes. */
const tops = (nodes: readonly HTMLElement[]) => new Map(nodes.map(node => [node, node.getBoundingClientRect().top]));
/**
 * Slide the nodes from where they were to where they are now (FLIP): when a bubble joins a conversation, the
 * earlier ones glide up (or the list scrolls) instead of jumping. Uses the `translate` property, so the nodes'
 * own transforms (the pop-in) still play.
 */
function glide(before: Map<HTMLElement, number>): void {
  for (const [node, was] of before) {
    if (!node.isConnected) continue;
    const dy = was - node.getBoundingClientRect().top;
    if (Math.abs(dy) < 0.5) continue;
    node.animate?.([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.2, .9, .3, 1)' });
  }
}

const TYPING_DOTS = '<i></i><i></i><i></i>';

/**
 * The intro messages (R238, R239, R243): the handset badge pops in and rings for `INTRO_SMS.ring`, then shrinks
 * away as the first message flies in and floats: the sender (nickname, katakana), the time and the line. When the
 * rival sends more, a "typing…" bubble joins under it, the earlier messages gliding up (and stepping back a
 * little), and the new message takes its place. `sound` plays the ring and each arrival.
 */
export function createIntroSms(sound?: (cue: PhoneSound) => void): IntroSms {
  const root = document.createElement('div');
  root.className = 'sms';
  root.innerHTML = `<div class="sms-ring phone-badge">${PHONE_GLYPH}</div><div class="sms-stack"></div>`;
  const stack = root.querySelector<HTMLElement>('.sms-stack')!;
  let speaker: TalkSpeaker | null = null;
  let timeline: PhoneTimeline | null = null;
  let clock = 0;
  let step = 0;
  let typing: HTMLElement | null = null;
  let count = 0;
  /** Add (or swap in) a node at the bottom, the others gliding up. */
  const join = (node: HTMLElement, replace: HTMLElement | null) => {
    const before = tops([...stack.children] as HTMLElement[]);
    if (replace?.isConnected) replace.replaceWith(node); else stack.append(node);
    for (const old of stack.querySelectorAll<HTMLElement>('.sms-card:not(.sms-typing)')) if (old !== node) old.classList.add('sms-old');
    glide(before);
  };
  const card = (text: string, first: boolean) => {
    const node = document.createElement('div');
    node.className = (first ? 'sms-card' : 'sms-card sms-more') + (emojiOnly(text) ? ' sms-emoji' : '');
    node.innerHTML = first
      ? `<header class="sms-head"><b></b><small></small><time>${clockText()}</time></header><p class="sms-text">${markSpeakers(text)}</p>`
      : `<p class="sms-text">${markSpeakers(text)}</p><time>${clockText()}</time>`;
    if (first && speaker) {
      node.querySelector('b')!.textContent = speaker.nick;
      node.querySelector('small')!.textContent = speaker.nickJp;
    }
    return node;
  };
  return {
    root,
    say(next, lines) {
      speaker = next;
      timeline = introTimeline(lines);
      clock = 0;
      step = 0;
      count = 0;
      typing = null;
      stack.replaceChildren();
      root.style.setProperty('--rival', next.color);
      root.classList.remove('in', 'ringing', 'landed');
      void root.offsetWidth;
      root.classList.add('in', 'ringing');
      sound?.('ring');
    },
    update(dt) {
      if (!timeline) return;
      clock += dt;
      // Each bubble: "typing…" from its time (none for the first: the ring), the message when it lands.
      while (step < timeline.bubbles.length * 2) {
        const index = step >> 1;
        const bubble = timeline.bubbles[index];
        if ((step & 1) === 0) {
          if (clock < bubble.typing) break;
          if (index > 0) {
            typing = document.createElement('div');
            typing.className = 'sms-card sms-typing';
            typing.innerHTML = TYPING_DOTS;
            join(typing, null);
          }
        } else {
          if (clock < bubble.lands) break;
          join(card(bubble.text, index === 0), typing);
          typing = null;
          count++;
          if (index === 0) { root.classList.remove('ringing'); root.classList.add('landed'); }
          sound?.('message');
        }
        step++;
      }
    },
    get line() { return timeline ? timeline.bubbles.map(bubble => bubble.text).join('\n') : ''; },
    get landed() { return count > 0; },
    get count() { return count; },
    clear() {
      timeline = null;
      speaker = null;
      typing = null;
      count = 0;
      stack.replaceChildren();
      root.classList.remove('in', 'ringing', 'landed');
    },
  };
}
