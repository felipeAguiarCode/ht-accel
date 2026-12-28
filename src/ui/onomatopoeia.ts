export type SfxKind = 'entry' | 'transfer' | 'combo' | 'crash' | 'nearmiss' | 'shift' | 'scrape';

/** Short rally and engine sounds, shown at the rear tyre. */
export const SFX_WORDS: Record<SfxKind, readonly string[]> = {
  entry: ['SKRRR', 'SCREE', 'SKRRT', 'SSKRR'],
  transfer: ['SKRRT', 'WHUUSH', 'SWISH', 'ZZZIP'],
  combo: ['VRUMM', 'VROOOM', 'BRRROM', 'VRAAM'],
  crash: ['KLANG', 'CLUNK', 'KRASH', 'THUNK'],
  nearmiss: ['ZOOOM', 'ZIPPP', 'WHOOSH', 'ZIPP'],
  shift: ['VRUMM', 'BRAAP', 'VROOM', 'BAP'],
  scrape: ['GRRR', 'SCRAA', 'KRRRK', 'RZZZT'],
};

/** Chance that a moment shows a word, and the quiet time after one (s). */
const CHANCE: Record<SfxKind, number> = { entry: 0.4, transfer: 0.5, combo: 0.6, crash: 0.55, nearmiss: 0.3, shift: 0.25, scrape: 0.45 };
const COOLDOWN = 3.6;
const LIFE_MS = 1500;

export interface SfxLetter { char: string; x: number; y: number; size: number; turn: number }

/** Keep the word in reading order, with the first or last glyph nearest the tyre. */
export function layoutSfxWord(word: string, side: number, random: () => number = Math.random): SfxLetter[] {
  const chars = [...word];
  const dir = side >= 0 ? 1 : -1;
  return chars.map((char, index) => {
    const offset = dir > 0 ? index : chars.length - 1 - index;
    const share = offset / Math.max(1, chars.length - 1);
    return { char, x: dir * (.3 + offset * .58), y: .28 + share * (1.15 + share * .52),
      size: .81 + share * .3, turn: dir * -9 + (random() - .5) * 10 };
  });
}

/** Screen point above a rear tyre (fractions of the view, 0..1), or null when it is off screen / out of sight. */
export type TyreAnchor = (side: number) => { x: number; y: number } | null;

export interface Onomatopoeia {
  /** Maybe show a word (chance and cooldown apply unless `force`); `side` is where the car's tail swings (+1 right). */
  trigger(kind: SfxKind, side?: number, force?: boolean): void;
  /** Keep the word on its tyre (call once per frame). */
  update(): void;
  clear(): void;
}

export function createOnomatopoeia(layer: HTMLElement, anchor: TyreAnchor, random = Math.random, gauge: HTMLElement | null = null): Onomatopoeia {
  let quietUntil = 0;
  let current: { node: HTMLElement; side: number } | null = null;

  /** On the tyre; from the bumper and bonnet cameras (car out of sight) a low corner on the same side. */
  function place(node: HTMLElement, side: number): void {
    const point = anchor(side) ?? { x: side >= 0 ? 0.64 : 0.36, y: 0.88 };
    node.style.left = `${(Math.min(0.94, Math.max(0.06, point.x)) * 100).toFixed(2)}%`;
    node.style.top = `${(Math.min(0.97, Math.max(0.2, point.y)) * 100).toFixed(2)}%`;
  }

  function spawn(kind: SfxKind, side: number): void {
    const words = SFX_WORDS[kind];
    const word = words[Math.floor(random() * words.length)];
    if (side >= 0 && gauge) {
      const bounds = gauge.getBoundingClientRect();
      const tyre = anchor(side) ?? { x: .64, y: .88 };
      const em = Math.min(86, Math.max(34, innerWidth * (kind === 'combo' ? .05 : .042)));
      if (bounds.width && tyre.y * innerHeight > bounds.top && tyre.x * innerWidth + word.length * em * .62 > bounds.left) side = -1;
    }
    const right = side >= 0;
    const node = document.createElement('div');
    node.className = `mm-sfx mm-sfx-${kind} ${right ? 'mm-sfx-right' : 'mm-sfx-left'}`;
    node.setAttribute('aria-hidden', 'true');
    const layout = layoutSfxWord(word, side, random);
    const count = layout.length;
    const letters = layout.map((letter, index) => {
      const dx = (random() - 0.5) * 2, dy = (random() - 0.5) * 2;
      return `<i data-glyph="${letter.char}" style="--x:${letter.x.toFixed(3)};--y:${letter.y.toFixed(3)};--s:${letter.size.toFixed(3)};--r:${letter.turn.toFixed(1)}deg;--dx:${dx.toFixed(2)};--dy:${dy.toFixed(2)};--d:${(right ? index : count - 1 - index) * 28}ms">${letter.char}</i>`;
    }).join('');
    node.innerHTML = `<div class="mm-sfx-rise"><div class="mm-sfx-word">${letters}</div></div>`;
    place(node, side);
    current?.node.remove();
    layer.append(node);
    current = { node, side };
    window.setTimeout(() => { node.remove(); if (current?.node === node) current = null; }, LIFE_MS);
  }

  return {
    trigger(kind, side = random() < 0.5 ? -1 : 1, force = false) {
      const now = performance.now() / 1000;
      if (!force && (now < quietUntil || random() > CHANCE[kind])) return;
      quietUntil = now + COOLDOWN;
      spawn(kind, side);
    },
    update() {
      if (current) place(current.node, current.side);
    },
    clear() {
      current?.node.remove();
      current = null;
      quietUntil = 0;
    },
  };
}
