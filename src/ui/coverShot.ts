/**
 * Goal photo: when a race reaches the goal, the car is photographed in a random pose and set on the cover of a
 * drift magazine (a Japanese touge monthly or an American tuner mag, at random), with a headline drawn by the
 * result rank. Both mastheads are invented for this game. Confirm (or the timer) moves on to the results.
 */
import { carTitle } from '../game';

export type CoverRank = 'S' | 'A' | 'B' | 'C' | 'D';

export interface CoverData {
  photo: string;
  rank: CoverRank;
  score: number;
  driver: string;
  brand: string;
  car: string;
  circuit: string;
  /** Metres drifted in the race, the best single drift and the best multiplier. */
  drift: number;
  bestDrift: number;
  maxMultiplier: number;
  /** Best stylish rank label (D … SSS) or empty. */
  style: string;
  record: boolean;
  /** Glyph of the confirm button on the device in use (ENTER, A, ✕). */
  confirmKey?: string;
  /** A headline of its own per magazine (OUTRUN win: about the rival beaten), instead of the rank's pool. */
  headline?: { jp: readonly [string, string]; us: readonly [string, string] };
}

export interface CoverShot {
  readonly open: boolean;
  show(data: CoverData, done: () => void): void;
  /** Confirm / back skip to the results. */
  handle(edge: string): void;
  update(dt: number): void;
  hide(): void;
}

type Style = 'jp' | 'us';

/** Headlines by rank: Japanese (with an English strap) for the touge monthly, English for the tuner mag. */
export const COVER_LINES: Record<Style, Record<CoverRank, readonly (readonly [string, string])[]>> = {
  jp: {
    S: [['峠最速、誕生', 'THE NEW KING OF THE PASS'], ['伝説はここから始まる', 'A LEGEND STARTS HERE'], ['神の領域へ', 'INTO THE GOD ZONE']],
    A: [['限界を超えた走り', 'BEYOND THE LIMIT'], ['完璧なドリフトライン', 'THE PERFECT LINE'], ['次世代エース', 'THE NEXT ACE']],
    B: [['急成長の新星', 'A RISING STAR'], ['その才能、本物', 'THE REAL DEAL'], ['峠に新しい風', 'FRESH AIR ON THE PASS']],
    C: [['挑戦は続く', 'THE CHALLENGE GOES ON'], ['伸びしろは無限大', 'ROOM TO GROW'], ['まだ始まったばかり', 'JUST GETTING STARTED']],
    D: [['次こそ頂点へ', 'NEXT TIME, THE TOP'], ['悔しさを力に', 'TURN IT INTO FUEL'], ['再挑戦の夜', 'ONE MORE NIGHT']],
  },
  us: {
    S: [['KING OF THE PASS', 'Untouchable from start to goal'], ['SIDEWAYS LEGEND', 'The run everyone will talk about'], ['UNTOUCHABLE', 'Nobody drifts it like this']],
    A: [['PURE STYLE, ZERO FEAR', 'Big angle, bigger speed'], ['THE PERFECT LINE', 'Smoke, precision and nerve'], ['NEXT-GEN ACE', 'The new name on the pass']],
    B: [['ONE TO WATCH', 'Fast, loose and getting better'], ['RISING STAR', 'Raw talent behind the wheel'], ['FRESH SMOKE', 'A new face on the pass']],
    C: [['ROOKIE ON THE RISE', 'Every legend starts somewhere'], ['THE JOURNEY STARTS HERE', 'First laps, first smoke'], ['BUILT TO GET BETTER', 'Watch this space']],
    D: [['COMEBACK SEASON', 'Back to the garage, back for more'], ['UNFINISHED BUSINESS', 'The mountain is waiting'], ['TRY AGAIN TONIGHT', 'Lessons learned the hard way']],
  },
};

const AUTO_SECONDS = 8;
/** Size of the US masthead in cqh (the CSS default); see fitMastheads. */
export const US_MAST_SIZE = 11.2;
/** Share of its box a masthead may fill: room for the italic overhang and the offset shadow. */
export const MAST_FILL = 0.97;

/** The font size (cqh) that makes a one-line masthead `need` px wide at `base` cqh fit `room` px. */
export function fitSize(base: number, need: number, room: number): number {
  if (!(need > 0) || !(room > 0) || need <= room * MAST_FILL) return base;
  return Math.floor(base * (room * MAST_FILL) / need * 100) / 100;
}

/**
 * Keep every masthead marked data-fit whole on one line (R285): if the face loads late or falls back to a wider one,
 * shrink it to its header's width. Layout sizes (offsetWidth, clientWidth) ignore the stage's tilt and drop-in scale.
 */
function fitMastheads(root: HTMLElement): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-fit]')) {
    const base = Number(el.dataset.fit);
    el.style.fontSize = `${base}cqh`;
    const size = fitSize(base, el.offsetWidth, el.parentElement?.clientWidth ?? 0);
    if (size !== base) el.style.fontSize = `${size}cqh`;
  }
}
const escape = (value: string) => value.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
const group = (value: number) => Math.round(value).toLocaleString('en-US');

export function createCoverShot(root: HTMLElement, random: () => number = Math.random): CoverShot {
  let open = false;
  let timer = 0;
  let finish: (() => void) | null = null;

  function close(): void {
    if (!open) return;
    open = false;
    root.classList.remove('visible');
    root.classList.add('hidden');
    const next = finish;
    finish = null;
    next?.();
  }

  function render(data: CoverData, style: Style): string {
    const pool = COVER_LINES[style][data.rank];
    const [headline, strap] = data.headline?.[style] ?? pool[Math.floor(random() * pool.length)];
    const score = group(data.score);
    const now = new Date();
    const issue = style === 'jp' ? `${now.getFullYear()}年${now.getMonth() + 1}月号` : `${now.toLocaleString('en-US', { month: 'long' }).toUpperCase()} ${now.getFullYear()}`;
    const car = carTitle({ brand: data.brand, name: data.car }).toUpperCase();
    const drift = `${group(data.drift)} m`;
    const bars = Array.from({ length: 34 }, (_, index) => `<i style="width:${1 + ((index * 7 + data.score) % 3)}px"></i>`).join('');
    if (style === 'jp') {
      return `
        <div class="mc-photo" style="background-image:url('${data.photo}')"></div>
        <div class="mc-grade"></div>
        <header class="mc-jp-head">
          <span class="mc-jp-mast">峠王</span>
          <span class="mc-jp-romaji">TOUGE-OH<small>DRIFT &amp; TUNING MONTHLY</small></span>
          <span class="mc-jp-issue">${issue}<b>特価 ¥880</b></span>
        </header>
        <ul class="mc-jp-side">
          <li>総力特集<b>ドリフト最速伝説</b></li>
          <li>${escape(data.circuit)}<b>完全攻略</b></li>
          <li>${escape(data.brand.toUpperCase())}<b>徹底解剖</b></li>
        </ul>
        <div class="mc-jp-lead">
          <span class="mc-jp-tag">巻頭スクープ · RANK ${data.rank}</span>
          <h2 class="mc-jp-title${[...headline].length > 7 ? ' long' : ''}">${escape(headline)}</h2>
          <p class="mc-jp-strap">${escape(strap)}</p>
          <p class="mc-jp-driver">${escape(data.driver)}<small>${escape(car)}</small></p>
        </div>
        <footer class="mc-jp-foot">
          <span><b>${score}</b>PTS</span><span><b>${drift}</b>DRIFT</span><span><b>×${data.maxMultiplier}</b>COMBO</span>${data.style ? `<span><b>${escape(data.style)}</b>STYLE</span>` : ''}
          <span class="mc-dvd">特別付録<b>DVD 120分</b></span>
          <span class="mc-barcode">${bars}</span>
        </footer>`;
    }
    return `
      <div class="mc-photo" style="background-image:url('${data.photo}')"></div>
      <div class="mc-grade"></div>
      <header class="mc-us-head">
        <span class="mc-us-mast" data-fit="${US_MAST_SIZE}">STREET<b>ANGLE</b></span>
        <span class="mc-us-issue">THE DRIFT ISSUE · ${issue} · $7.99 US</span>
      </header>
      <ul class="mc-us-side">
        <li><b>${escape(car)}</b>TESTED ON THE ${escape(data.circuit)}</li>
        <li><b>${drift}</b>OF PURE TIRE SMOKE</li>
        <li><b>×${data.maxMultiplier} COMBO</b>${data.style ? `STYLE RANK ${escape(data.style)}` : 'HOW TO CHAIN IT'}</li>
      </ul>
      <span class="mc-us-burst"><small>RANK</small><b${data.rank.length > 1 ? ' class="wide-rank"' : ''}>${data.rank}</b>${data.record ? '<em>NEW RECORD</em>' : ''}</span>
      <div class="mc-us-lead">
        <h2 class="mc-us-title${headline.length > 16 ? ' long' : ''}">${escape(headline)}</h2>
        <p class="mc-us-strap">${escape(strap)} · <b>${escape(data.driver)}</b> · ${score} PTS</p>
      </div>
      <footer class="mc-us-foot"><span>DISPLAY UNTIL ${issue}</span><span class="mc-barcode">${bars}</span></footer>`;
  }

  return {
    get open() { return open; },
    show(data, done) {
      const style: Style = random() < 0.5 ? 'jp' : 'us';
      root.innerHTML = `
        <div class="mc-flash"></div>
        <div class="mc-stage">
          <article class="mc-cover mc-${style}">${render(data, style)}</article>
          <div class="mc-caption"><b>COVER SHOT</b><span>表紙撮影</span></div>
        </div>
        <p class="mc-hint"><kbd data-key="confirm">${escape(data.confirmKey ?? 'ENTER')}</kbd> RESULTS</p>`;
      root.classList.remove('hidden');
      void root.offsetWidth;
      fitMastheads(root);
      void document.fonts?.ready.then(() => { if (open) fitMastheads(root); });
      root.classList.add('visible');
      open = true;
      timer = AUTO_SECONDS;
      finish = done;
      root.querySelector('.mc-stage')?.addEventListener('click', close);
    },
    handle(edge) { if (edge === 'confirm' || edge === 'start' || edge === 'back') close(); },
    update(dt) {
      if (!open) return;
      timer -= dt;
      if (timer <= 0) close();
    },
    hide() {
      open = false;
      finish = null;
      root.classList.remove('visible');
      root.classList.add('hidden');
    },
  };
}
