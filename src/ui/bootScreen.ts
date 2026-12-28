/**
 * R411: the first screen of the game. Its markup and the logo are in index.html, so it is up before this script is even
 * read; here it follows the real work (physics, menu pictures, garage cars) and leaves by itself.
 */
export const BOOT = {
  /** Cars always built and compiled before the title: the player's own and its neighbours on the strip. */
  cars: 5,
  /** The rest of the strip too, one car at a time, while this script has been running for less than this (s). Each blocks the page for about half a second, which would show in the menus. */
  whole: 28,
  /** Longest wait (s): past it the title opens and what is missing goes on behind the menus. */
  limit: 40,
  /** Fade out (s), as in boot.css. */
  fade: .4,
};

/** The bar's shares: how long each part takes on a clean browser. */
const PARTS = { physics: .06, pictures: .1, cars: .7, menus: .14 } as const;
export type BootPart = keyof typeof PARTS;

export interface BootScreen {
  readonly active: boolean;
  /** Share done of one part, 0..1; the bar never goes back. */
  progress(part: BootPart, share: number, label?: string): void;
  leave(): void;
}

export function createBootScreen(element: HTMLElement): BootScreen {
  const bar = element.querySelector<HTMLElement>('.boot-bar i');
  const percent = element.querySelector<HTMLElement>('.boot-percent');
  const status = element.querySelector<HTMLElement>('.boot-status');
  const done: Record<BootPart, number> = { physics: 0, pictures: 0, cars: 0, menus: 0 };
  let shown = 0;
  let active = true;

  function draw(share: number): void {
    if (share <= shown && share < 1) return;
    shown = share;
    const value = Math.round(share * 100);
    // A transform on its own layer: it keeps moving while the page is busy building a car.
    if (bar) bar.style.transform = `scaleX(${share.toFixed(3)})`;
    if (percent) percent.textContent = `${value}%`;
    element.setAttribute('aria-valuenow', String(value));
  }

  return {
    get active() { return active; },
    progress(part, share, label) {
      if (!active) return;
      done[part] = Math.max(done[part], Math.min(1, share));
      if (label && status) status.textContent = label;
      draw(Math.min(.99, (Object.keys(PARTS) as BootPart[]).reduce((sum, key) => sum + PARTS[key] * done[key], 0)));
    },
    leave() {
      if (!active) return;
      active = false;
      draw(1);
      if (status) status.textContent = 'Pronto';
      element.classList.add('leaving');
      setTimeout(() => element.remove(), BOOT.fade * 1000 + 60);
    },
  };
}

/** Held for the whole session: a picture still referred to is shown again at once, without asking the server. */
const held: HTMLImageElement[] = [];

/** Download and decode these pictures; one that fails is left to the screen that shows it. */
export async function holdPictures(paths: Iterable<string>, onProgress?: (share: number) => void): Promise<void> {
  const list = [...new Set(paths)];
  let done = 0;
  await Promise.all(list.map(async path => {
    const image = new Image();
    image.src = path;
    held.push(image);
    try { await image.decode(); } catch { /* the screen shows its own fallback */ }
    onProgress?.(++done / list.length);
  }));
}

/** The strip's order from the chosen car outwards: itself, one to each side, two to each side… */
export function carsFrom<T>(strip: readonly T[], chosen: number): T[] {
  const count = strip.length;
  const order: T[] = [];
  for (let step = 0; order.length < count; step++) {
    for (const offset of step ? [step, -step] : [0]) {
      const car = strip[((chosen + offset) % count + count) % count];
      if (!order.includes(car)) order.push(car);
    }
  }
  return order;
}
