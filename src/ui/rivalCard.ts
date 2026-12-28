/** Introduces the opponent in Point-to-Point with their car and pre-race messages. */
import { faceBox } from '../battle/faces';
import { createIntroSms, type PhoneSound, type TalkSpeaker } from './rivalTalk';

export interface RivalCardData {
  id: string;
  name: string;
  nick: string;
  nickJp: string;
  /** Brand and model, as the car select names it. */
  car: string;
  power: string;
  color?: string;
  circuit: string;
  quote: string;
  beaten: boolean;
  /** "PRESS ENTER" glyph for skipping the scene. */
  confirmKey: string;
}

export interface RivalCard {
  show(data: RivalCardData): void;
  /** Bring in the letterbox, with the skip hint once the scene can be skipped. */
  skippable(on: boolean, confirmKey: string): void;
  /** The rival's pre-race line (R228): the phone rings over the card, then the messages land (R238, R239, R243). */
  say(speaker: TalkSpeaker, lines: readonly string[]): void;
  /** Runs the ring and the message on the scene's clock. */
  update(dt: number): void;
  /** The line being said (debug and tests). */
  readonly line: string;
  hide(): void;
}

const escape = (value: string) => value.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]!));

export function createRivalCard(parent: HTMLElement, sound?: (cue: PhoneSound) => void): RivalCard {
  const root = document.createElement('div');
  root.className = 'rc-root hidden';
  root.innerHTML = '<div class="rc-skip"></div><div class="rc-slot"></div>';
  parent.append(root);
  const slot = root.querySelector<HTMLElement>('.rc-slot')!;
  const skip = root.querySelector<HTMLElement>('.rc-skip')!;
  const sms = createIntroSms(sound);
  return {
    show(data) {
      root.classList.remove('hidden');
      root.style.setProperty('--rival', data.color ?? '#3ddc6a');
      slot.innerHTML = `
        <article class="rc-card">
          <header class="rc-head"><b>ADVERSÁRIO</b></header>
          <div class="rc-body">
            <div class="rc-face"></div>
            <dl class="rc-info">
              <dt>NAME · 氏名</dt><dd class="rc-name">${escape(data.name)}</dd>
              <dt>CALL SIGN · 通り名</dt><dd class="rc-nick">${escape(data.nick)}<small>${escape(data.nickJp)}</small></dd>
              <dt>MACHINE · 愛車</dt><dd class="rc-car">${escape(data.car)}<small>${escape(data.power)}</small></dd>
            </dl>
          </div>
          <footer class="rc-foot"><q>${escape(data.quote)}</q><span>${escape(data.circuit)} · ${data.beaten ? 'WIN ✓' : 'INVICTO'}</span></footer>
          <i class="rc-holo" aria-hidden="true"></i>
        </article>`;
      slot.querySelector('.rc-face')!.append(faceBox(data.id, data.nick, { size: 'lg', side: 'rival', label: false, expression: 'signature' }));
      // The message floats over the card, centred on it (R238).
      slot.append(sms.root);
      const card = slot.querySelector<HTMLElement>('.rc-card')!;
      card.classList.remove('in');
      void card.offsetWidth;
      card.classList.add('in');
    },
    skippable(on, confirmKey) {
      skip.textContent = on ? `${confirmKey} · PULAR` : '';
      root.classList.toggle('can-skip', on);
      // The letterbox comes in with the scene; the card itself waits for show().
      root.classList.remove('hidden');
    },
    say(speaker, lines) {
      if (!sms.root.isConnected) slot.append(sms.root);
      sms.say(speaker, lines);
    },
    update(dt) { sms.update(dt); },
    get line() { return sms.line; },
    hide() {
      root.classList.add('hidden');
      root.classList.remove('can-skip');
      sms.clear();
      slot.replaceChildren();
      skip.textContent = '';
    },
  };
}
