// loading (R299): the NOW LOADING screen from transmission confirmation until it leaves, without skipping it. Takes a
// screenshot every --every ms and, at each one, lists what is drawn over the loading screen and the screen's own
// opacity. While the start's interface is rehearsed (R293, R412: .warm-ghost and body.warming #hud, over the screen at
// 0.2%), it also takes the same frame with it hidden and counts the pixels that differ between the two (header and
// progress bar left out: they animate), so a warm-up showing through the loading screen is measured, not guessed. One
// level of 255 is the rounding of a blend; more than that fails.
// options: --circuit=forja-solar --course=free --game=challenge|grid|race --every=500 --count=12
//          --ghost=top   puts the overlays back at the 1% opacity they had before R299, same build
import sharp from 'sharp';
import { withStorage } from '../driver.mjs';

/** Confirm the transmission to open NOW LOADING (used by the warm scenario too). */
export async function pressStart(game, { circuit = 'forja-solar', course = 'free', gameType = 'challenge', before } = {}) {
  await game.sleep(1000);
  await withStorage(game, { 'rosso-circuit': circuit, 'rosso-course': course, 'rosso-driver-name': 'TESTE', 'rosso-game-type': gameType });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.sleep(2500);
  await game.press('Enter', 900);
  await game.press('Enter', 1800);
  for (let i = 0; i < 20; i++) {
    const screen = await game.screen();
    if (screen === 'setup') break;
    // PERSONALIZAR goes on by its own button: ENTER there opens the variants.
    if (screen === 'variant') { await game.evaluate(`document.querySelector('[data-variant-next]')?.click()`); await game.sleep(1500); }
    else await game.press('Enter', 2200);
  }
  if (await game.screen() !== 'setup') throw new Error(`did not reach the setup screen (at ${await game.screen()})`);
  if (before) await before();
  await game.press('Enter', 0);
}

/** The pre-R299 placement of the warm-up overlays, for an A/B on one build. */
export const GHOST_ON_TOP = `.warm-ghost { z-index: 2147483000 !important; opacity: .01 !important; }`;

/** Pixels that differ between two screenshots, rows `from`..`to` (fractions of the height). */
async function pixelDiff(a, b, from = 0.14, to = 0.88) {
  const [ra, rb] = await Promise.all([a, b].map(file => sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
  const { width, height, channels } = ra.info;
  let differ = 0;
  let max = 0;
  for (let y = Math.floor(height * from); y < Math.floor(height * to); y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      const d = Math.max(Math.abs(ra.data[i] - rb.data[i]), Math.abs(ra.data[i + 1] - rb.data[i + 1]), Math.abs(ra.data[i + 2] - rb.data[i + 2]));
      if (d > 0) differ++;
      if (d > max) max = d;
    }
  }
  return { differ, max };
}

export default async function loading(game, { circuit = 'forja-solar', course = 'free', game: gameType = 'challenge', every = 500, count = 12, ghost } = {}) {
  await pressStart(game, {
    circuit, course, gameType,
    before: ghost === 'top' ? () => game.evaluate(`document.head.insertAdjacentHTML('beforeend', '<style>${GHOST_ON_TOP}</style>')`) : undefined,
  });
  const started = Date.now();
  let seen = 0;
  let overlayShots = 0;
  let ghostShots = 0;
  let showing = 0;
  let worst = 0;
  for (let i = 0; i < Number(count); i++) {
    await game.sleep(Math.max(0, started + (i + 1) * Number(every) - Date.now()));
    const probe = await game.evaluate(`(() => {
      const root = document.querySelector('.ld-root');
      const visible = root && !root.hidden && getComputedStyle(root).display !== 'none';
      const style = root ? getComputedStyle(root) : null;
      const z = style ? Number(style.zIndex) || 0 : 0;
      // Every element drawn above the loading screen: a fixed or absolute box with a higher z-index on the body.
      const above = [];
      for (const el of document.body.children) {
        if (el === root) continue;
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden' || el.hidden || Number(s.opacity) === 0) continue;
        const zi = Number(s.zIndex);
        if (!Number.isFinite(zi) || zi <= z) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        above.push({ cls: el.className || el.tagName, z: zi, opacity: s.opacity, kids: el.querySelectorAll('*').length });
      }
      const ghost = document.querySelector('.warm-ghost');
      const g = ghost ? getComputedStyle(ghost) : null;
      return { loading: !!visible, opacity: style ? style.opacity : null, background: style ? style.backgroundImage.slice(0, 60) : null,
        leaving: root ? root.classList.contains('leaving') : null, above,
        ghost: ghost ? { z: Number(g.zIndex), opacity: g.opacity, kids: ghost.querySelectorAll('*').length } : null };
    })()`);
    const t = ((Date.now() - started) / 1000).toFixed(1);
    if (probe.loading) seen++;
    if (probe.loading && probe.above.length) overlayShots++;
    const name = `loading-${String(i).padStart(2, '0')}-${t}s`;
    const file = await game.shot(name, { png: true });
    let diff = null;
    if (probe.loading && probe.ghost) {
      // The same frame without the overlays: the loading screen's own animations held still for the two shots.
      await game.evaluate(`(() => {
        document.head.insertAdjacentHTML('beforeend', '<style id="ld-hold">.ld-root, .ld-root * { animation-play-state: paused !important; transition: none !important; }</style>');
        return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      })()`);
      const a = await game.shot(`${name}-ghost`, { png: true });
      await game.evaluate(`(() => {
        for (const g of document.querySelectorAll('.warm-ghost, body.warming #hud')) g.style.display = 'none';
        return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      })()`);
      const b = await game.shot(`${name}-noghost`, { png: true });
      await game.evaluate(`(() => { for (const g of document.querySelectorAll('.warm-ghost, #hud')) g.style.display = ''; document.getElementById('ld-hold')?.remove(); })()`);
      // The screen may leave between the two: then they show different things and say nothing about the warm-up.
      const stayed = await game.evaluate(`(() => { const root = document.querySelector('.ld-root'); return !!root && !root.hidden && !root.classList.contains('leaving') && getComputedStyle(root).display !== 'none'; })()`);
      if (stayed) {
        diff = await pixelDiff(a, b);
        ghostShots++;
        if (diff.differ) showing++;
        worst = Math.max(worst, diff.max);
      }
    }
    console.log(`t=${t}s`, JSON.stringify({ ...probe, diff }));
    void file;
  }
  const state = await game.getState();
  console.log('summary', JSON.stringify({ gameType, ghost: ghost ?? 'as built', shotsOnLoading: seen, shotsWithSomethingAbove: overlayShots, shotsWithWarmUp: ghostShots, shotsWhereWarmUpShows: showing, worstPixelDiff: worst, mode: state.mode }));
  if (!seen) throw new Error('the loading screen never showed');
  if (!ghostShots) throw new Error('no frame of the warm-up was compared');
  if (ghost !== 'top' && worst > 1) throw new Error(`the warm-up shows through the loading screen: ${worst} levels`);
}
