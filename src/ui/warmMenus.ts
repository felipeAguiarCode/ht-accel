import type { MenuScreen } from './arcadeMenu';

/**
 * R411: the way to the cars, walked once by itself under the first loading screen. Building the cars was not enough: each
 * effect of a menu drawn for the first time (a blur, a gradient, a cut-out, the turntable at full size) may freeze the
 * picture while the graphics driver looks it up in its cache on disk, and 62 of them came between the title and the
 * cars. The menu is over the loading screen meanwhile (`body.booting`), too faint to change a pixel: what an opaque
 * layer covers is never drawn.
 */
export const MENU_WARM = {
  /** Screens with no 3D: walked while the cars are built. */
  flat: ['title', 'mode', 'arcade', 'track', 'setup'],
  /** The cars on the turntable, once they are ready, and back to the title. */
  showroom: ['car', 'variant', 'paint', 'title'],
  /** Seconds into a screen its selection moves, then is decided, and the least each stays. */
  move: .2, decide: .4, hold: .75,
  /** It goes on once this many frames in a row took less than `smooth` ms, or after `limit` seconds. */
  still: 5, smooth: 70, limit: 2.5,
} as const;

export type MenuRehearsal = 'enter' | 'move' | 'decide';

/** Show each screen, move and decide on it. `stopped` ends it at once: the caller then opens what the player will see. */
export async function rehearseMenus(show: (screen: MenuScreen, part: MenuRehearsal) => void, screens: readonly MenuScreen[], stopped: () => boolean,
  nextFrame = () => new Promise<number>(resolve => requestAnimationFrame(resolve))): Promise<void> {
  for (const [index, screen] of screens.entries()) {
    if (stopped()) return;
    show(screen, 'enter');
    const from = await nextFrame();
    let last = from, seen = 0, calm = 0, part = 0;
    while (!stopped() && last - from < MENU_WARM.limit * 1000 && (seen < MENU_WARM.hold || calm < MENU_WARM.still)) {
      const now = await nextFrame();
      const dt = now - last;
      last = now;
      // Frames actually drawn count, not the time a car took to build.
      seen += Math.min(50, dt) / 1000;
      calm = dt > MENU_WARM.smooth ? 0 : calm + 1;
      if (part === 0 && seen >= MENU_WARM.move) { part = 1; if (!stopped()) show(screen, 'move'); }
      // The title the walk ends on is the one the player gets: nothing flashes on it.
      else if (part === 1 && seen >= MENU_WARM.decide) { part = 2; if (!stopped() && !(index && screen === 'title')) show(screen, 'decide'); }
    }
  }
}
