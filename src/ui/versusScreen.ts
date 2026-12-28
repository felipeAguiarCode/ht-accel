/**
 * The VS screen before a duel (R210, R214): an intimate face-off on the road itself. After the rival's arrival and
 * license card, the camera sits low just behind the start line (renderer view mode 'versus'), and the two cars roll
 * in together from behind it, braking side by side to a stop at their slots (R220; main.ts moves them); over it, a
 * header with the course and rule, a solid chrome VS, and the two driver plates below the cars.
 * Confirm skips the introduction after a second and a half.
 */
import { faceBox } from '../battle/faces';

export interface VersusDriver { id: string; name: string; nick: string; nickJp?: string; level?: string; car: string; power: string; color?: string }

export interface VersusData {
  player: VersusDriver;
  rival: VersusDriver;
  circuit: string;
  circuitJp: string;
  course: string;
  courseJp: string;
  rule: string;
  ruleJp: string;
  distance: string;
  confirmKey: string;
  /** Which side of the frame the rival's car is on, seen from behind (its plate goes under it). */
  rivalSide: 'left' | 'right';
}

/** Duration, earliest skip, rival expressions and the impact as the letters meet, in seconds. */
export const VERSUS = { seconds: 5.2, skipAfter: 1.5, signatureAt: 2.5, grinAt: 4, impactAt: 1.2 } as const;

// The highlight shares the outline of each solid letter, including during its entrance.
const versusMark = `<svg viewBox="0 0 332 160" role="img" aria-label="Versus">
  <defs>
    <linearGradient id="vs-metal" x2="0" y2="1"><stop stop-color="#fffdf3"/><stop offset=".38" stop-color="#c9d9e3"/>
      <stop offset=".49" stop-color="#fff"/><stop offset=".51" stop-color="#697b90"/><stop offset="1" stop-color="#e6f1fa"/></linearGradient>
    <path id="vs-v" d="M13 13H54L64 96 119 13H165L77 138H35Z"/>
    <path id="vs-s" d="M197 13H317L302 43H210L202 60H267Q301 60 289 89L277 117Q269 138 244 138H132L147 108H238L248 88H188Q155 88 167 58L180 29Q186 13 197 13Z"/>
    <clipPath id="vs-v-face"><use href="#vs-v"/></clipPath><clipPath id="vs-s-face"><use href="#vs-s"/></clipPath>
  </defs>
  ${['v', 's'].map(letter => `<g class="vs-glyph vs-${letter}">
    <use class="vs-depth" href="#vs-${letter}" transform="translate(0 7)"/>
    <use class="vs-metal" href="#vs-${letter}"/>
    <g clip-path="url(#vs-${letter}-face)"><path class="vs-glint" d="M-80 0h22l-59 150h-22z"/></g>
  </g>`).join('')}
</svg>`;

export interface VersusScreen {
  readonly active: boolean;
  /** Seconds since the screen came up. */
  readonly time: number;
  show(data: VersusData, done: () => void): void;
  /** Confirm pressed: skips once the minimum time has passed. */
  confirm(): void;
  update(dt: number): void;
  hide(): void;
}

const escape = (value: string) => value.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]!));

/**
 * R298: each line of the top band stays one line inside the band. The Japanese line (circuit / course / rule / night)
 * runs long with the longest names and POINT-TO-POINT's ポイント・トゥ・ポイント; its font shrinks until it fits, never
 * below 40% of the base size.
 */
export function fitBand(band: HTMLElement): void {
  fitLines(band.querySelectorAll<HTMLElement>('b, small'), 0.4);
}

/** One-line texts shrunk step by step until they fit their box, down to `floor` of their CSS size. */
export function fitLines(lines: Iterable<HTMLElement>, floor: number): void {
  for (const line of lines) {
    line.style.fontSize = '';
    const base = parseFloat(getComputedStyle(line).fontSize);
    let size = base;
    for (let i = 0; i < 24 && line.scrollWidth > line.clientWidth + 1 && size > base * floor; i++) {
      size = Math.max(base * floor, Math.floor(size * Math.min(0.97, line.clientWidth / line.scrollWidth)));
      line.style.fontSize = `${size}px`;
    }
  }
}

/** The plates' nicks whole (R340: TROUBLE & DOUBLE ran past its plate at 1024×768): a long one shrinks, never "…". */
const fitPlates = (root: HTMLElement) => fitLines(root.querySelectorAll<HTMLElement>('.vs-info b'), 0.5);

export function createVersusScreen(root: HTMLElement): VersusScreen {
  let clock = 0;
  let onDone: (() => void) | null = null;
  let skip: HTMLElement | null = null;
  let rivalFace: HTMLElement | null = null;
  const beats = new Set<string>();
  const finish = () => {
    const done = onDone;
    onDone = null;
    root.classList.add('hidden');
    done?.();
  };
  const plate = (driver: VersusDriver, side: 'player' | 'rival', at: 'left' | 'right') => {
    const element = document.createElement('div');
    element.className = `vs-plate ${side} at-${at}`;
    if (driver.color) element.style.setProperty('--plate', driver.color);
    const face = faceBox(driver.id, driver.name, { size: 'lg', side, label: false, expression: 'smirk' });
    const frame = document.createElement('div');
    frame.className = 'vs-face';
    frame.append(face);
    const info = document.createElement('div');
    info.className = 'vs-info';
    const head = side === 'player' ? 'DRIVER <i>ドライバー</i>' : 'RIVAL <i>ライバル</i>';
    const driverInfo = side === 'player' && driver.level ? `${driver.level} · ${driver.power}` : driver.name;
    info.innerHTML = `<small>${head}</small><b>${escape(driver.nick)}</b>`
      + `<span><i>MACHINE</i>${escape(driver.car)}</span>`
      + `<span><i>${side === 'player' ? 'CLASS' : 'NAME'}</i>${escape(driverInfo)}</span>`
      + (driver.nickJp ? `<span class="vs-jp">${escape(driver.nickJp)}</span>` : '');
    element.append(frame, info);
    if (side === 'rival') rivalFace = face;
    return element;
  };
  return {
    get active() { return !!onDone; },
    get time() { return clock; },
    show(data, done) {
      clock = 0;
      beats.clear();
      onDone = done;
      root.replaceChildren();
      root.style.setProperty('--rival', data.rival.color ?? '#3ddc6a');
      root.classList.toggle('flip', data.rivalSide === 'left');
      const band = document.createElement('div');
      band.className = 'vs-band';
      band.innerHTML = `<b>${[data.circuitJp, data.courseJp, data.ruleJp].map(escape).join('<s>／</s>')}</b>`
        + `<small>${[data.circuit, data.course, data.rule, data.distance].map(escape).join(' · ')}</small>`;
      const mark = document.createElement('div');
      mark.className = 'vs-mark';
      mark.innerHTML = versusMark;
      skip = document.createElement('div');
      skip.className = 'vs-skip';
      skip.textContent = `${data.confirmKey} · PULAR`;
      const playerSide = data.rivalSide === 'left' ? 'right' : 'left';
      root.append(band, mark, plate(data.player, 'player', playerSide), plate(data.rival, 'rival', data.rivalSide), skip);
      root.classList.remove('hidden');
      fitBand(band);
      fitPlates(root);
      // The display fonts can land after this first layout, and their widths differ from the fallback's.
      void document.fonts?.ready.then(() => { if (band.isConnected) { fitBand(band); fitPlates(root); } });
    },
    confirm() { if (onDone && clock >= VERSUS.skipAfter) finish(); },
    update(dt) {
      if (!onDone) return;
      clock += dt;
      skip?.classList.toggle('on', clock >= VERSUS.skipAfter);
      // Swap the portrait on the beat, with a single opaque face in each frame.
      if (clock >= VERSUS.seconds) finish();
    },
    hide() { onDone = null; root.classList.add('hidden'); root.replaceChildren(); },
  };
}
