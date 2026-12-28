// wheel (R303, R304, R306): the ARCADE MODE screen, the cabinet's wheel select. Opens it from the title, then:
// at rest, a tap → (the kick and the spring back), ← held (the wheel follows the steering input), a mouse drag on the
// wheel, a click on an arrow, the mouse wheel over the card, the brake pedal (↓ goes back to MODE SELECT) and the
// accelerator (↑ decides). Reads the wheel's angle, the LEDs lit, the game on the front card (R306: no plates; R307: one card per game, the others dimmed behind it)
// and the screen after each step, the text cut by the screen's edges and the FPS on the screen. Screenshots of each step.
// R312: also the lean of the cards' row (its rotation in degrees), which follows the wheel and comes back with it.
// R318: the MODE SELECT before it has the same wheel and pedals: a tap → (next card), ← held (full lock), then the
// wheel leads on to ARCADE.
// R333 (R321): nothing shakes between the options on the wheel screens (MODE SELECT, ARCADE MODE and, at the end, the
// MAKER SELECT): after a tap, every frame for a second, the wheel's angle (one small swell toward the tap's side and
// straight back, never past the centre: no kick, no overshoot) and the rotation of what used to lean with the wheel
// (the cards' ring, the cards' row, the makers' carousel: 0° throughout); held, the wheel still turns to full lock.
// options: --gameType=challenge|grid|race (the game selected when the screen opens)
import { clippedText, withStorage } from '../driver.mjs';
import assert from 'node:assert/strict';

const read = game => game.evaluate(`(() => {
  const wheel = document.querySelector('#garage [data-r="wheel"]');
  const steer = wheel ? parseFloat(getComputedStyle(wheel).getPropertyValue('--steer')) || 0 : null;
  return {
    screen: document.getElementById('garage')?.dataset.screen ?? null,
    steer,
    lean: (() => { const row = document.querySelector('#garage .cab-selection-deck'); if (!row) return null; const m = new DOMMatrix(getComputedStyle(row).transform); return Math.round(Math.atan2(m.b, m.a) * 1800 / Math.PI) / 10; })(),
    leds: document.querySelectorAll('#garage .cw-led.on').length,
    turn: wheel?.dataset.turn ?? null,
    game: document.querySelector('#garage .cab-selection-card.selected')?.dataset.game ?? null,
    plates: document.querySelectorAll('#garage .cab-dial, #garage .cab-game-card').length,
    prompt: (() => { const band = document.querySelector('#garage .cab-prompt'); return band ? getComputedStyle(band).display !== 'none' : false; })(),
    mmd: !!document.querySelector('#garage .cab-wheel text'),
    accel: document.querySelector('#garage [data-r="accelPedal"]')?.classList.contains('pressed') ?? null,
    brake: document.querySelector('#garage [data-r="brakePedal"]')?.classList.contains('pressed') ?? null,
  };
})()`);

const box = (game, selector) => game.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; })()`);
const mouse = (game, type, x, y, buttons = 0) => game.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });

async function checkPhotoDeck(game, count) {
  const deck = await game.evaluate(`(async () => {
    const cards = Array.from(document.querySelectorAll('#garage .cab-selection-card'));
    await Promise.all(cards.map(card => card.querySelector('img').decode()));
    const selected = cards.find(card => card.classList.contains('selected'));
    const rect = selected.getBoundingClientRect();
    const neighbors = cards.filter(card => Math.abs(Number(card.dataset.slot)) === 1);
    return {
      count: cards.length,
      shots: new Set(cards.map(card => card.querySelector('img').currentSrc)).size,
      emblems: new Set(cards.map(card => {
        const style = getComputedStyle(card.querySelector('.cab-mode-emblem'), '::before');
        return [style.backgroundImage, style.clipPath, style.borderRadius].join('|');
      })).size,
      neighborsArranged: neighbors.length === 2 && neighbors.every(card => {
        const side = card.getBoundingClientRect();
        return Number(card.dataset.slot) < 0 ? side.right < rect.left : side.left > rect.right;
      }),
      titlesFit: cards.every(card => {
        const photo = card.querySelector('.cab-selection-photo').getBoundingClientRect();
        const name = card.querySelector('.cab-selection-name').getBoundingClientRect();
        return name.top >= photo.top && name.bottom < photo.bottom && name.right <= photo.right && !!card.querySelector('.cab-mode-emblem');
      }),
      framesFit: neighbors.every(card => {
        const side = card.getBoundingClientRect();
        return side.left >= 0 && side.right <= innerWidth;
      }),
      captionsFit: cards.every(card => {
        const caption = card.querySelector('.cab-selection-caption');
        return caption.scrollWidth <= caption.clientWidth && caption.scrollHeight <= caption.clientHeight &&
          caption.getBoundingClientRect().top >= card.querySelector('.cab-selection-photo').getBoundingClientRect().bottom - 1;
      }),
      parked: cards.filter(card => card.getAttribute('aria-hidden') === 'true').length
    };
  })()`);
  assert.deepEqual(deck, {
    count, shots: count, emblems: count, neighborsArranged: true, titlesFit: true, framesFit: true, captionsFit: true, parked: count - 3,
  });
}

const readMode = game => game.evaluate(`(() => {
  const wheel = document.querySelector('#garage [data-r="wheel"]');
  const ring = document.querySelector('#garage .cab-selection-deck');
  const rotate = ring ? getComputedStyle(ring).rotate : 'none';
  return {
    screen: document.getElementById('garage')?.dataset.screen ?? null,
    steer: wheel ? parseFloat(getComputedStyle(wheel).getPropertyValue('--steer')) || 0 : null,
    lean: rotate === 'none' ? 0 : Math.round(parseFloat(rotate) * 10) / 10,
    leds: document.querySelectorAll('#garage .cw-led.on').length,
    pedals: document.querySelectorAll('#garage [data-r="accelPedal"], #garage [data-r="brakePedal"]').length,
    mode: document.querySelector('#garage .cab-mode.selected')?.dataset.mode ?? null,
  };
})()`);

/**
 * R333: a tap of `code`, then a second of frames: the wheel's angle and the rotation (rotate + transform) of `rows`.
 */
async function sampleTap(game, code, rows) {
  await game.evaluate(`(() => {
    window.__tap = [];
    window.__tapDone = false;
    const rows = ${JSON.stringify(rows)};
    const t0 = performance.now();
    const angle = el => {
      if (!el) return 0;
      const cs = getComputedStyle(el);
      let deg = cs.rotate && cs.rotate !== 'none' ? parseFloat(cs.rotate) : 0;
      if (cs.transform !== 'none') { const m = new DOMMatrix(cs.transform); deg += Math.atan2(m.b, m.a) * 180 / Math.PI; }
      return Math.round(deg * 100) / 100;
    };
    const step = () => {
      const wheel = document.querySelector('#garage [data-r="wheel"]');
      const steer = wheel ? parseFloat(getComputedStyle(wheel).getPropertyValue('--steer')) || 0 : 0;
      const elapsed = performance.now() - t0;
      window.__tap.push({ t: Math.round(elapsed), steer, rows: rows.map(s => angle(document.querySelector(s))) });
      if (elapsed < 1100 || (elapsed < 4500 && (window.__tap.length < 24 || Math.abs(steer) > 1))) requestAnimationFrame(step);
      else window.__tapDone = true;
    };
    requestAnimationFrame(step);
    return true;
  })()`);
  await game.tap(code, 60);
  while (!await game.evaluate('window.__tapDone')) await game.sleep(100);
  return game.evaluate('window.__tap');
}

/** R333: one swell toward `side` and straight back, never past the centre; nothing else rotates. */
function judgeTap(samples, side, label, failures) {
  const steer = samples.map(sample => sample.steer * side);
  const peak = Math.max(...steer);
  const top = steer.indexOf(peak);
  const past = Math.min(...steer);
  const outAgain = steer.slice(top).some((value, index, rest) => index > 0 && value > rest[index - 1] + 0.05);
  const sway = Math.max(0, ...samples.flatMap(sample => sample.rows.map(Math.abs)));
  const result = { frames: samples.length, peak: +peak.toFixed(1), past: +past.toFixed(2), outAgain, sway, last: samples.at(-1)?.steer };
  console.log(`${label} tap (R333)`, JSON.stringify(result));
  if (past < -0.5) failures.push(`${label}: the wheel swung past the centre (${past.toFixed(1)}°)`);
  if (outAgain) failures.push(`${label}: the wheel swung back out on its way to the centre`);
  if (sway > 0.05) failures.push(`${label}: something leaned with the wheel (${sway}°)`);
  if (Math.abs(result.last ?? 0) > 1) failures.push(`${label}: the wheel did not settle (${result.last}°)`);
  return result;
}

/** R318: the wheel of the MODE SELECT. */
async function modeWheel(game) {
  const failures = [];
  const rest = await readMode(game);
  console.log('mode rest', JSON.stringify(rest));
  await checkPhotoDeck(game, 7);
  await game.shot('wheel-0-mode-rest');
  if (rest.steer === null) failures.push('no wheel on the MODE SELECT');
  if (rest.pedals !== 2) failures.push(`${rest.pedals} pedals on the MODE SELECT`);
  judgeTap(await sampleTap(game, 'ArrowRight', ['#garage .cab-selection-deck']), 1, 'MODE SELECT', failures);
  const kick = await readMode(game);
  console.log('mode tap-right +1.25s', JSON.stringify(kick));
  await game.shot('wheel-0b-mode-tap');
  if (kick.mode === rest.mode) failures.push('MODE SELECT: the tap did not change the card');
  await game.down('ArrowLeft');
  await game.sleep(700);
  const held = await readMode(game);
  console.log('mode hold-left 0.7s', JSON.stringify(held));
  await game.shot('wheel-0c-mode-hold');
  await game.up('ArrowLeft');
  await game.sleep(1100);
  if (!(held.steer < -60)) failures.push(`MODE SELECT: holding ← did not hold the wheel (${held.steer}°)`);
  if (Math.abs(held.lean) > 0.05) failures.push(`MODE SELECT: the cards leaned with the wheel held (${held.lean}°)`);
  if (held.screen !== 'mode') failures.push(`MODE SELECT: holding ← left the screen (${held.screen})`);
  if (failures.length) throw new Error(failures.join(' | '));
}

async function openWheel(game) {
  await game.press('Enter', 900); // coin
  await game.press('Enter', 300); // START
  for (let i = 0; i < 30 && await game.screen() !== 'mode'; i++) await game.sleep(150);
  await game.sleep(600);
  // The same 3D scene behind MODE SELECT: the FPS to compare the wheel screen with.
  console.log('fps mode', JSON.stringify(await game.fps(3000)));
  await modeWheel(game);
  const selectedMode = () => game.evaluate(`document.querySelector('#garage .cab-mode.selected')?.dataset.mode ?? ''`);
  for (let i = 0; i < 6 && await selectedMode() !== 'arcade'; i++) await game.press('ArrowLeft', 450);
  await game.press('Enter', 300);
  for (let i = 0; i < 30 && await game.screen() !== 'arcade'; i++) await game.sleep(150);
  if (await game.screen() !== 'arcade') throw new Error(`did not reach ARCADE MODE (at ${await game.screen()})`);
}

export default async function wheel(game, { gameType = 'challenge' } = {}) {
  const log = (label, value) => console.log(label, JSON.stringify(value));
  const failures = [];
  await game.sleep(1000);
  await withStorage(game, { 'rosso-driver-name': 'TESTE', 'rosso-game-type': gameType });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.sleep(2500);
  await openWheel(game);
  await game.sleep(1400);
  const rest = await read(game);
  log('rest', rest);
  await checkPhotoDeck(game, 5);
  await game.shot('wheel-1-rest');
  if (rest.plates) failures.push(`${rest.plates} plates still on the screen`);
  if (rest.prompt) failures.push('the prompt band still shows');
  if (rest.mmd) failures.push('text still drawn on the wheel');
  const cut = await clippedText(game, '#garage', { boxSelector: 'body', ignore: ['.cab-watermark', '.cab-selection-card:not(.selected)'] });
  log('cut', cut);
  if (cut.length) failures.push(`clipped text: ${cut.join(' | ')}`);
  log('fps', await game.fps(3000));

  // A tap →: the next game is chosen; the wheel swells a little to the right and comes straight back (R333).
  judgeTap(await sampleTap(game, 'ArrowRight', ['#garage .cab-selection-deck', '#garage .cab-selection-card.selected']), 1, 'ARCADE MODE', failures);
  const kick = await read(game);
  log('tap-right +1.25s', kick);
  await game.shot('wheel-2-tap-right');
  if (kick.game === rest.game) failures.push('the tap did not change the game');

  // ← held: the steering input keeps the wheel turned left at full lock.
  await game.down('ArrowLeft');
  await game.sleep(700);
  const held = await read(game);
  log('hold-left 0.7s', held);
  await game.shot('wheel-3-hold-left');
  await game.up('ArrowLeft');
  await game.sleep(1100);
  log('released', await read(game));
  if (!(held.steer < -60)) failures.push(`holding ← did not hold the wheel left (${held.steer}°)`);
  if (held.leds < 4) failures.push(`only ${held.leds} LEDs at full lock`);
  if (Math.abs(held.lean) > 0.05) failures.push(`the cards leaned with the wheel held (${held.lean}°)`);

  // A mouse drag to the right, past a third of the lock: the wheel follows the mouse, the selection moves on release.
  const turn = await box(game, '#garage .cab-wheel-turn');
  const before = (await read(game)).game;
  const cx = turn.x + turn.w / 2, cy = turn.y + turn.h * 0.2;
  await mouse(game, 'mouseMoved', cx, cy);
  await mouse(game, 'mousePressed', cx, cy, 1);
  for (let i = 1; i <= 8; i++) { await mouse(game, 'mouseMoved', cx + i * turn.w * 0.03, cy, 1); await game.sleep(40); }
  await game.sleep(250);
  const drag = await read(game);
  log('drag', drag);
  await game.shot('wheel-4-drag');
  await mouse(game, 'mouseReleased', cx + 8 * turn.w * 0.03, cy);
  await game.sleep(900);
  const dropped = await read(game);
  log('drag released', dropped);
  if (!(drag.steer > 20)) failures.push(`the drag did not turn the wheel (${drag.steer}°)`);
  if (dropped.game === before) failures.push('the drag did not change the game');

  // A click on the left arrow.
  const arrow = await box(game, '#garage .cws-arrow.l .cws-arrow-head');
  const beforeArrow = (await read(game)).game;
  await mouse(game, 'mouseMoved', arrow.x + arrow.w / 2, arrow.y + arrow.h / 2);
  await mouse(game, 'mousePressed', arrow.x + arrow.w / 2, arrow.y + arrow.h / 2, 1);
  await mouse(game, 'mouseReleased', arrow.x + arrow.w / 2, arrow.y + arrow.h / 2);
  await game.sleep(120);
  const clicked = await read(game);
  log('arrow click', clicked);
  if (clicked.game === beforeArrow) failures.push('the arrow click did not change the game');
  await game.sleep(900);

  // The mouse wheel over the card moves the selection (R306).
  const card = await box(game, '#garage .cab-selection-card.selected');
  const beforeScroll = (await read(game)).game;
  await mouse(game, 'mouseMoved', card.x + card.w / 2, card.y + card.h / 2);
  await game.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: card.x + card.w / 2, y: card.y + card.h / 2, deltaX: 0, deltaY: 120 });
  await game.sleep(500);
  const scrolled = await read(game);
  log('card wheel', scrolled);
  await game.shot('wheel-4b-card-wheel');
  if (scrolled.game === beforeScroll) failures.push('the mouse wheel over the card did not change the game');
  const side = await box(game, '#garage .cab-selection-card[data-slot="1"]');
  const sideGame = await game.evaluate(`document.querySelector('#garage .cab-selection-card[data-slot="1"]').dataset.game`);
  const sx = side.x + side.w * .94, sy = side.y + side.h * .3;
  await mouse(game, 'mousePressed', sx, sy, 1);
  await mouse(game, 'mouseReleased', sx, sy);
  await game.sleep(500);
  const selectedByClick = await read(game);
  if (selectedByClick.screen !== 'arcade' || selectedByClick.game !== sideGame) failures.push('the side photo did not move to the front on click');
  await mouse(game, 'mouseMoved', 5, 5);
  await game.sleep(700);

  // The brake goes back to MODE SELECT; ENTER comes back; the accelerator confirms the game.
  await game.down('ArrowDown');
  await game.sleep(80);
  log('brake down', await read(game));
  await game.shot('wheel-5-brake');
  await game.up('ArrowDown');
  await game.sleep(900);
  const afterBrake = await game.screen();
  log('after brake', afterBrake);
  if (afterBrake !== 'mode') failures.push(`the brake did not go back (at ${afterBrake})`);
  await game.press('Enter', 300);
  for (let i = 0; i < 30 && await game.screen() !== 'arcade'; i++) await game.sleep(150);
  await game.sleep(900);
  const chosen = (await read(game)).game;
  await game.down('ArrowUp');
  await game.sleep(80);
  const pressing = await read(game);
  log('accel down', pressing);
  await game.shot('wheel-6-accel');
  await game.up('ArrowUp');
  await game.sleep(1200);
  const afterAccel = await game.screen();
  const saved = await game.evaluate(`localStorage.getItem('rosso-game-type')`);
  log('after accel', { screen: afterAccel, chosen, saved });
  if (afterAccel !== (chosen === 'heart' ? 'car' : 'maker') || saved !== chosen) {
    failures.push(`the accelerator did not confirm ${chosen} (at ${afterAccel}, saved ${saved})`);
  }
  if (!pressing.accel) failures.push('the accelerator pedal did not show the press');

  // R333: a tap on MAKER SELECT moves the makers without shaking anything.
  if (await game.screen() === 'maker') {
    await game.sleep(900);
    const maker = () => game.evaluate(`document.querySelector('#garage .cab-maker.selected')?.dataset.brand ?? null`);
    const beforeMaker = await maker();
    judgeTap(await sampleTap(game, 'ArrowRight', ['#garage .cab-maker-carousel', '#garage .cab-maker-ring', '#garage .cab-maker.selected']), 1, 'MAKER SELECT', failures);
    const afterMaker = await maker();
    log('maker tap', { before: beforeMaker, after: afterMaker });
    if (afterMaker === beforeMaker) failures.push('MAKER SELECT: the tap did not change the maker');
    await game.down('ArrowLeft');
    await game.sleep(700);
    const heldMaker = await read(game);
    log('maker hold-left 0.7s', heldMaker);
    await game.shot('wheel-7-maker-hold');
    await game.up('ArrowLeft');
    if (!(heldMaker.steer < -60)) failures.push(`MAKER SELECT: holding ← did not turn the wheel (${heldMaker.steer}°)`);
  }
  console.log('summary', JSON.stringify({ failures }));
  if (failures.length) throw new Error(failures.join('\n'));
}
