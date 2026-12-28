/**
 * Phone warning (R279): the game is made for a computer, with a keyboard or a controller and a big screen. Opened on
 * a screen the size of a phone, a notice in the cabinet style covers everything and says so, with a button to go on
 * anyway. It follows the window: rotating a tablet or widening a small window takes it away, narrowing brings it
 * back, until the player chooses to go on (remembered for the browser session).
 */

export const MOBILE_WARNING = {
  /** A viewport this small on both sides reads as a phone (CSS px): the short side, the long side. */
  shortSide: 540,
  longSide: 1024,
  /** A touch-first screen this small on its short side (CSS px) is a phone even in a big browser viewport. */
  touchShortSide: 600,
  /** Session key: the player chose to go on anyway. */
  storageKey: 'rosso-mobile-ok',
} as const;

export interface ScreenShape {
  /** The browser viewport (CSS px). */
  width: number;
  height: number;
  /** The device screen (CSS px). */
  screenWidth: number;
  screenHeight: number;
  /** Touch is the main pointer (no mouse). */
  coarse: boolean;
}

/** The screen has the dimensions of a phone: a small viewport, or a small touch-first screen. */
export function phoneLike(shape: ScreenShape): boolean {
  const short = Math.min(shape.width, shape.height), long = Math.max(shape.width, shape.height);
  if (short > 0 && short <= MOBILE_WARNING.shortSide && long <= MOBILE_WARNING.longSide) return true;
  const screenShort = Math.min(shape.screenWidth, shape.screenHeight);
  return shape.coarse && screenShort > 0 && screenShort <= MOBILE_WARNING.touchShortSide;
}

function currentShape(): ScreenShape {
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  return { width: window.innerWidth, height: window.innerHeight, screenWidth: screen.width, screenHeight: screen.height, coarse };
}

/** Line art: a phone crossed out, an arrow, a monitor with a keyboard and a controller (drawn here). */
const ART = `<svg class="mw-art" viewBox="0 0 220 96" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <g class="mw-phone"><rect x="10" y="14" width="40" height="70" rx="7"/><path d="M24 22h12M27 76h6"/><path class="mw-cross" d="M4 20 56 78M56 20 4 78"/></g>
  <path class="mw-arrow" d="M70 49h28m-9-9 9 9-9 9"/>
  <g class="mw-pc"><rect x="112" y="12" width="96" height="58" rx="5"/><path d="M146 70v10m-16 0h48"/><path d="M122 24h20m-20 8h34" opacity=".55"/>
    <path class="mw-pad" d="M150 44c-6 0-9 6-9 12 0 4 3 6 6 4l5-4h14l5 4c3 2 6 0 6-4 0-6-3-12-9-12z"/><path d="M151 49v6m-3-3h6" stroke-width="2.2"/><circle cx="169" cy="50" r="1.6"/><circle cx="173" cy="54" r="1.6"/></g>
</svg>`;

export interface MobileWarning {
  readonly element: HTMLElement;
  /** Check the screen again (also runs on resize and rotation). */
  refresh(): void;
  readonly visible: boolean;
}

export function createMobileWarning(parent: HTMLElement = document.body): MobileWarning {
  const element = document.createElement('div');
  element.className = 'mw-root';
  element.setAttribute('role', 'alertdialog');
  element.setAttribute('aria-modal', 'true');
  element.setAttribute('aria-labelledby', 'mw-title');
  element.setAttribute('aria-describedby', 'mw-text');
  element.hidden = true;
  element.innerHTML = `<section class="mw-card">
      <p class="mw-over">COMPATIBILITY</p>
      <h2 id="mw-title">BUILT FOR DESKTOP</h2>
      ${ART}
      <p id="mw-text" class="mw-text">This game is designed for a larger screen with a <b>keyboard</b> or <b>controller</b>. The menus, HUD, and controls may be hard to use on a phone.</p>
      <p class="mw-hint">Open it on a desktop or laptop for the best experience.</p>
      <button type="button" class="mw-go">CONTINUE ANYWAY</button>
    </section>`;
  parent.appendChild(element);
  const button = element.querySelector<HTMLButtonElement>('.mw-go')!;
  let accepted = false;
  try { accepted = sessionStorage.getItem(MOBILE_WARNING.storageKey) === '1'; } catch { /* storage off */ }
  let visible = false;

  const refresh = () => {
    const show = !accepted && phoneLike(currentShape());
    if (show === visible) return;
    visible = show;
    element.hidden = !show;
    document.body.classList.toggle('mw-open', show);
    if (show) button.focus({ preventScroll: true });
  };
  button.addEventListener('click', () => {
    accepted = true;
    try { sessionStorage.setItem(MOBILE_WARNING.storageKey, '1'); } catch { /* storage off */ }
    refresh();
  });
  // While it is up, the keys belong to the notice (the menus behind it do not move); Enter / Space press the button.
  window.addEventListener('keydown', event => {
    if (!visible) return;
    if (event.code === 'Enter' || event.code === 'Space' || event.code === 'NumpadEnter') { event.preventDefault(); button.click(); }
    event.stopImmediatePropagation();
  }, true);
  window.addEventListener('resize', refresh);
  window.addEventListener('orientationchange', refresh);
  refresh();
  return { element, refresh, get visible() { return visible; } };
}
