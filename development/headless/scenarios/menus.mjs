// menus: every screen from the title to the setup, one screenshot each, with any text clipped by the screen's edges.
// options: --circuit=forja-solar|reino-vulcao --gameType=challenge|race|race4|grid
import { clippedText, withStorage } from '../driver.mjs';

export default async function menus(game, { circuit = 'forja-solar', gameType = 'challenge' } = {}) {
  await game.sleep(1000);
  await withStorage(game, { 'rosso-circuit': circuit, 'rosso-driver-name': 'TESTE', 'rosso-game-type': gameType });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.sleep(3000);
  await game.shot(`${circuit}-00-title`);
  await game.press('Enter', 1800);
  let screen = '';
  const until = Date.now() + 100000;
  for (let i = 1; Date.now() < until; i++) {
    // The car screen ignores ENTER until its model is loaded: wait there instead of taking the same picture again.
    const next = await game.screen();
    if (next === screen) { i--; await game.press('Enter', 1500); continue; }
    screen = next;
    if (screen === 'mode' || screen === 'arcade' || screen === 'track') await game.sleep(1500);
    await game.shot(`${circuit}-${String(i).padStart(2, '0')}-${screen}`);
    // By design: the big outline watermark behind each screen bleeds off the right edge, and the carousels' side cards
    // peek in at the screen edges (only the chosen card must be whole).
    // R307: the ARCADE game cards behind the front one are dimmed on purpose and may run off the edges.
    const clipped = await clippedText(game, '#garage', { boxSelector: 'body', ignore: ['.cab-watermark', '.cab-ring > :not(.selected)', '.cab-strip-card:not(.selected)', '.cab-tab:not(.selected)', '.cab-timer-ghost'] });
    // Text cut inside its own card (R309–R311: the front game card, the circuit board, the car's stats card).
    const card = { arcade: '.cab-selection-card.selected', track: '.cab-track-board', car: '.cab-custom-spec' }[screen];
    if (card) clipped.push(...(await clippedText(game, card)).map(line => `[${card}] ${line}`));
    console.log(screen, clipped.length ? `\n  ${clipped.join('\n  ')}` : 'ok');
    if (screen === 'setup') break;
    // ENTER opens the first group of the customisation; its own button moves on.
    if (screen === 'variant') { await game.evaluate(`document.querySelector('[data-variant-next]')?.click()`); await game.sleep(2200); }
    else await game.press('Enter', 2200);
  }
  if (screen !== 'setup') throw new Error(`did not reach the setup screen (at ${screen})`);
}
