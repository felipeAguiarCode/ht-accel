// pause (R301, R331): the pause menu and the main menu's OPTIONS screen. OPTIONS: every page and submenu, walked with
// the keyboard (ENTER opens, ESC goes back one level): a screenshot, the rows with their icon and the text cut by the
// screen. The pause (R331): the buttons side by side over the frozen race with its data, then OPTIONS tab by tab
// (E/Q, a mouse click on a tab), every card with its icon, title, description and value, an open card (the value
// changed live with the arrows and put back), a key waiting to be rebound (cancelled with ESC), a mouse click on a
// button and ESC back to the race. Reports text cut by the screen or by its own card.
// options: --where=pause|options|debug|vehicle (default pause,options) --circuit=coast
import { clippedText, startRace, waitForRaceStart, withStorage } from '../driver.mjs';
import assert from 'node:assert/strict';

const ROWS = {
  options: { root: '#garage', rows: '.cab-options-body .cab-rows > li' },
};

/** The rows on screen: label, whether it opens a submenu, whether it has an icon, and which one is selected. */
const readRows = (game, where) => game.evaluate(`(() => [...document.querySelectorAll(${JSON.stringify(ROWS[where].rows)})].map((row, index) => ({
  index, label: (row.querySelector('.cab-row-label, span')?.firstChild?.textContent ?? row.textContent).trim(),
  sub: row.classList.contains('cab-page') || row.hasAttribute('data-group'),
  back: row.classList.contains('cab-row-back') || row.dataset.back === '1',
  icon: !!row.querySelector('.cab-row-icon svg'),
  selected: row.classList.contains('selected'),
})))()`);

const readTitle = (game, where) => game.evaluate(`document.querySelector(${JSON.stringify(ROWS[where].root)} + ' h2')?.textContent ?? ''`);

/** Wait (up to 6 s) for a page's title: on a busy GPU a page can take longer than any fixed pause to open. */
async function titleBecomes(game, where, matches) {
  for (let i = 0; i < 60 && !matches(await readTitle(game, where)); i++) await game.sleep(100);
}

async function visit(game, where, path, report, depth = 0) {
  await game.sleep(500);
  const name = `${where}-${path.join('-') || 'top'}`;
  await game.shot(name);
  const rows = await readRows(game, where);
  const cut = await clippedText(game, ROWS[where].root, { boxSelector: 'body', ignore: ['.cab-watermark', '.cab-ring > :not(.selected)', '.cab-tab:not(.selected)'] });
  const title = await readTitle(game, where);
  report.push({ page: name, title, rows: rows.map(row => `${row.icon ? '◆' : '·'} ${row.label}${row.sub ? ' ▶' : ''}`), withoutIcon: rows.filter(row => !row.icon).map(row => row.label), cut });
  console.log(name, JSON.stringify(report.at(-1)));
  if (path.at(-1) === 'display') assert.ok(rows.every(row => row.label !== 'CLIMA'));
  if (depth >= 3) return;
  for (const row of rows) {
    if (!row.sub || row.back) continue;
    // Walk the cursor to the row, open it, look, and come back one level.
    const current = (await readRows(game, where)).find(item => item.selected)?.index ?? 0;
    for (let i = current; i < row.index; i++) await game.press('ArrowDown', 120);
    for (let i = current; i > row.index; i--) await game.press('ArrowUp', 120);
    await game.press('Enter', 450);
    await titleBecomes(game, where, now => now && now !== title);
    await visit(game, where, [...path, row.label.split(' ')[0].toLowerCase()], report, depth + 1);
    await game.press('Escape', 450);
    await titleBecomes(game, where, now => now === title);
    const back = await readRows(game, where);
    if (back.length !== rows.length) throw new Error(`${name}: ESC from ${row.label} did not come back here (${back.length} rows, expected ${rows.length})`);
  }
}

/** A real mouse move and click at the centre of the first element matching the selector. */
async function click(game, selector) {
  const box = await game.evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
  if (!box) throw new Error(`nothing to click at ${selector}`);
  await game.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
  await game.sleep(80);
  await game.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: box.x, y: box.y, button: 'left', clickCount: 1 });
  await game.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: box.x, y: box.y, button: 'left', clickCount: 1 });
}

/** The pause's state: view, title, buttons (with their boxes), data rows, tabs, cards and the open card. */
const readPause = game => game.evaluate(`(() => {
  const root = document.querySelector('.pz-root');
  const box = node => { const r = node.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
  // Cut: a block that overflows itself, or any text that runs out of its own button, cell or card.
  const over = node => {
    if (!node) return false;
    // Sideways only: the display fonts' tall glyphs always poke out of a tight line box (scrollHeight), which is not a cut.
    if (node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 1) return true;
    const own = node.closest('.pz-button, .pz-data > div, .pz-card');
    if (!own) return false;
    const a = node.getBoundingClientRect(), b = own.getBoundingClientRect();
    return a.left < b.left - 1 || a.right > b.right + 1 || a.bottom > b.bottom + 1;
  };
  /** A clamped description that hides more than it shows of a line (the -webkit-line-clamp cut). */
  const clamped = node => !!node && node.scrollHeight > node.clientHeight + parseFloat(getComputedStyle(node).lineHeight) * .5;
  const layout = node => [node.offsetLeft, node.offsetTop, node.offsetWidth, node.offsetHeight];
  const detail = root.querySelector('[data-detail]');
  return {
    view: root.dataset.view,
    title: root.querySelector('#pz-title')?.textContent ?? '',
    sub: root.querySelector('.pz-sub')?.textContent ?? '',
    buttons: [...root.querySelectorAll('.pz-button')].map(node => ({ label: node.querySelector('b').textContent, jp: node.querySelector('small').textContent, icon: !!node.querySelector('.cab-row-icon svg'), selected: node.classList.contains('selected'), box: box(node), layout: layout(node.parentElement), cut: over(node.querySelector('b')) })),
    hint: root.querySelector('[data-hint]')?.textContent ?? '',
    data: [...root.querySelectorAll('.pz-data > div')].map(node => node.querySelector('dt').textContent + ' = ' + node.querySelector('dd').textContent),
    dataCut: [...root.querySelectorAll('.pz-data dd, .pz-data dt')].filter(over).map(node => node.textContent),
    tab: root.querySelector('.pz-tab.now')?.dataset.tab ?? '',
    tabJp: root.querySelector('[data-tab-jp]')?.textContent ?? '',
    cards: [...root.querySelectorAll('.pz-card')].map(node => ({
      title: node.querySelector('.pz-card-title b').textContent, value: node.querySelector('[data-value]').textContent,
      icon: !!node.querySelector('.cab-row-icon svg'), selected: node.classList.contains('selected'), box: box(node),
      titleCut: over(node.querySelector('.pz-card-title b')), textCut: clamped(node.querySelector('.pz-card-text')), valueCut: over(node.querySelector('[data-value]')),
    })),
    detail: detail && !detail.hidden ? { title: detail.querySelector('[data-detail-title]').textContent, choices: [...detail.querySelectorAll('.pz-choices > li')].map(li => (li.querySelector('.now') ? '>' : ' ') + li.textContent.trim()) } : null,
    keys: [...document.querySelectorAll('.pz-foot .cab-hint-key em')].map(node => node.textContent),
  };
})()`);

async function visitPause(game, report) {
  const IGNORE = ['.pz-grid-wrap'];
  const look = async (name, extra = {}) => {
    await game.shot(`pause-${name}`);
    const state = await readPause(game);
    const cut = await clippedText(game, '.pz-root', { boxSelector: 'body', ignore: IGNORE });
    const own = [
      ...state.buttons.filter(button => button.cut).map(button => `button ${button.label}`),
      ...state.dataCut.map(text => `data ${text}`),
      ...state.cards.filter(card => card.titleCut || card.valueCut).map(card => `card ${card.title}${card.valueCut ? ' (value ' + card.value + ')' : ''}`),
    ];
    const entry = { page: `pause-${name}`, ...extra, view: state.view, tab: state.tab, cut: [...cut, ...own], clampedText: state.cards.filter(card => card.textCut).map(card => card.title), withoutIcon: [...state.buttons, ...state.cards].filter(item => !item.icon).map(item => item.label ?? item.title), rows: [] };
    report.push(entry);
    console.log(entry.page, JSON.stringify({ ...state, cards: state.cards.map(card => `${card.icon ? '◆' : '·'} ${card.title} = ${card.value}${card.selected ? ' ◀' : ''}`), buttons: state.buttons.map(button => `${button.icon ? '◆' : '·'} ${button.label} ${button.jp} [${button.box.join(',')}]${button.selected ? ' ◀' : ''}`) }));
    console.log('  cut', JSON.stringify(entry.cut), 'clamped descriptions', JSON.stringify(entry.clampedText));
    return state;
  };
  await game.sleep(700);
  const main = await look('main');
  // The six buttons stand side by side on one row.
  const boxes = main.buttons.map(button => button.layout);
  const row = boxes.length === 6 && boxes.every(b => Math.abs(b[1] - boxes[0][1]) <= 1) && boxes.every((b, i) => i === 0 || b[0] >= boxes[i - 1][0] + boxes[i - 1][2]);
  console.log('buttons side by side', row, JSON.stringify(boxes));
  if (!row) throw new Error('the pause buttons are not side by side');
  // Arrow right twice: OPTIONS, ENTER opens the tabs.
  await game.press('ArrowRight', 200);
  await game.press('ArrowRight', 200);
  await game.press('Enter', 700);
  const seen = [];
  for (let i = 0; i < 5; i++) {
    const state = await look(`tab-${i + 1}`);
    seen.push(state.tab);
    if (i < 4) await game.press('KeyE', 650);
  }
  console.log('tabs seen with E', JSON.stringify(seen));
  const surface = (await readPause(game)).cards.findIndex(card => card.title === 'CLIMA');
  assert.ok(surface >= 0, 'The pause menu exposes the race weather preference');
  await click(game, `.pz-card[data-index="${surface}"]`);
  await click(game, '.pz-choice[data-choice="1"]');
  await game.waitFor(state => state.renderer.roadSurface.wet && state.renderer.weather.drops > 0);
  await click(game, '.pz-choice[data-choice="0"]');
  await game.waitFor(state => !state.renderer.roadSurface.wet && state.renderer.weather.drops === 0);
  await game.press('Escape', 250);
  // Q goes back one tab, a click on a tab jumps to it.
  await game.press('KeyQ', 600);
  const afterQ = (await readPause(game)).tab;
  await click(game, '.pz-tab[data-tab="sound"]');
  await game.sleep(650);
  const afterClick = (await readPause(game)).tab;
  console.log('Q ->', afterQ, '· click SOUND ->', afterClick);
  // Open the first card (SOM): the choices; one step down changes it live, one step up puts it back, ENTER closes.
  await game.press('Enter', 600);
  const open = await look('detail-open');
  await game.press('ArrowDown', 350);
  const changed = (await readPause(game)).detail;
  await game.shot('pause-detail-changed');
  await game.press('ArrowUp', 350);
  const restored = (await readPause(game)).detail;
  await game.press('Enter', 500);
  console.log('detail', JSON.stringify({ open: open.detail, changed, restored, closed: (await readPause(game)).detail }));
  // A volume card: open it, look at the bar, close with ESC.
  await game.press('ArrowRight', 250);
  await game.press('ArrowRight', 250);
  await game.press('Enter', 600);
  await look('detail-volume');
  await game.press('Escape', 500);
  // CONTROLLER: a key card waits for the new key, ESC cancels.
  await click(game, '.pz-tab[data-tab="controller"]');
  await game.sleep(650);
  await click(game, '[data-item="bind-throttle"]');
  await game.sleep(500);
  const waiting = await look('rebind-wait');
  await game.press('Escape', 600);
  const after = await readPause(game);
  console.log('rebind', JSON.stringify({ waiting: waiting.cards.find(card => card.selected), after: after.cards.find(card => card.selected) }));
  // ESC: back to the five buttons on OPTIONS; a mouse click on RESUME RACE goes back to the race.
  await game.press('Escape', 600);
  const back = await readPause(game);
  console.log('ESC from the tabs ->', back.view, 'selected', back.buttons.find(button => button.selected)?.label);
  await click(game, '.pz-button[data-index="0"]');
  await game.sleep(900);
  const mode = (await game.getState()).mode;
  console.log('click RESUME ->', mode);
  if (back.view !== 'main' || mode === 'paused') throw new Error('the pause did not go back to the buttons and the race');
}

async function visitVehicle(game, circuit) {
  const choose = selector => game.evaluate(`document.querySelector(${JSON.stringify(selector)}).click(); true`);
  const waitUi = async condition => {
    for (let attempt = 0; attempt < 80; attempt++) {
      if (await game.evaluate(condition)) return;
      await game.sleep(100);
    }
    throw new Error(`Controls did not reach ${condition}`);
  };
  const onPage = page => `document.querySelector('.pz-root').dataset.page === '${page}'`;
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('race', { circuit, course: 'free', car: 'ford-gt-2005' });
  await game.debug('skipLoading');
  await waitForRaceStart(game);
  await game.press('Escape', 450);
  await game.waitFor(state => state.mode === 'paused');
  await choose('.pz-button[data-index="2"]');
  await choose('.pz-tab[data-tab="controller"]');
  await game.press('Enter', 650);
  await waitUi(onPage('vehicle'));

  const value = action => game.evaluate(`document.querySelector('[data-item="vehicle-${action}"] [data-value]')?.textContent`);
  assert.deepEqual(await Promise.all(['doors', 'hood', 'windows'].map(value)), ['H', 'J', 'L']);
  await choose('[data-item="vehicle-hood"]');
  await game.press('KeyW', 350);
  await waitUi(`document.querySelector('[data-item="vehicle-hood"] .pz-card-text')?.textContent.includes('em uso na condução')`);
  assert.equal(await value('hood'), 'J', 'a driving key cannot replace the shortcut');
  await game.sleep(160);
  await choose('[data-item="vehicle-hood"]');
  await game.press('KeyM', 400);
  await waitUi(`document.querySelector('[data-item="vehicle-hood"] [data-value]')?.textContent === 'M'`);
  assert.equal(await value('hood'), 'M');
  const loadKey = () => game.evaluate(`JSON.parse(localStorage.getItem('rosso-vehicle-controls')).keys.hood`);
  assert.equal(await loadKey(), 'KeyM');
  await game.shot('pause-acoes-do-carro');

  await game.press('Escape', 300);
  await waitUi(onPage('controller'));
  await game.press('Escape', 300);
  await waitUi(onPage('main'));
  await game.press('Escape', 400);
  await game.waitFor(state => state.mode === 'race');
  const rotation = () => game.evaluate(`(() => {
    const {scene} = window.__rossoDebug.three();
    let hood;
    scene.traverseVisible(node => {
      if (node.userData.originalVehicleSurface && node.name.includes('Ford GT')) hood = node.getObjectByName('Clamshell');
    });
    return hood?.quaternion.toArray();
  })()`);
  const closed = await rotation();
  assert.ok(closed, 'the Ford hood is visible in the race');
  await game.press('KeyJ', 750);
  assert.deepEqual(await rotation(), closed, 'the old shortcut is no longer assigned to the hood');
  await game.press('KeyM', 900);
  assert.notDeepEqual(await rotation(), closed, 'the new shortcut opens the hood in a race');

  await game.navigate();
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('menus', 'controls');
  const controls = `.cab-ctl[data-device="keyboard"]`;
  await waitUi(`document.querySelector('${controls} .cab-ctl-head [data-button="vehicle"]') !== null`);
  await game.sleep(500);
  await game.press('Tab', 450);
  await waitUi(`document.querySelector('${controls}[data-section="vehicle"]') !== null`);
  assert.equal(await game.evaluate(`document.querySelector('${controls}[data-section="vehicle"] [data-action="hood"] .cab-ctl-chip').textContent`), 'M');
  await game.shot('controles-teclado-acoes-do-carro');
}

async function visitDebug(game, circuit) {
  await withStorage(game, { 'rosso-driver-name': 'DEBUG', 'rosso-battle-boost': 'true', 'rosso-handicap': '' });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('race', { circuit, course: 'free', game: 'grid' });
  await game.debug('skipLoading');
  await waitForRaceStart(game);
  assert.equal((await game.debug('battleState')).band.policy, 'battle');
  await game.press('Escape', 600);
  await click(game, '.pz-button[data-index="2"]');
  await click(game, '.pz-tab[data-tab="developer"]');
  const initial = await readPause(game);
  assert.equal(initial.cards[1].value, '100%');
  await game.shot('pause-debug-mode');
  await click(game, '.pz-card[data-index="0"]');
  await click(game, '.pz-choice[data-choice="0"]');
  assert.equal((await game.debug('battleState')).band.policy, 'off');
  await click(game, '.pz-choice[data-choice="1"]');
  assert.equal((await game.debug('battleState')).band.policy, 'battle');
  await game.press('Escape', 350);
  await click(game, '.pz-card[data-index="1"]');
  const range = '#pz-handicap-range';
  assert.equal(await game.evaluate(`document.querySelector('${range}').valueAsNumber`), 100);
  await game.press('ArrowRight', 200);
  assert.equal(await game.evaluate(`document.querySelector('${range}').valueAsNumber`), 105);
  assert.equal(await game.evaluate(`JSON.parse(localStorage.getItem('rosso-handicap')).playerScale`), 1.05);
  await click(game, range);
  const pointerValue = await game.evaluate(`document.querySelector('${range}').valueAsNumber`);
  assert.ok(pointerValue > 105, 'Clicking the native slider updates the current value');
  assert.equal(await game.evaluate(`JSON.parse(localStorage.getItem('rosso-handicap')).playerScale`), pointerValue / 100);
  await game.shot('pause-handicap-slider');
  await game.press('Escape', 350);
  await game.press('Escape', 350);
  await game.press('Escape', 350);
  await game.waitFor(state => state.mode === 'race');
}

export default async function pause(game, { where = 'pause,options', circuit = 'coast' } = {}) {
  const report = [];
  const wanted = String(where).split(',');
  if (wanted.includes('vehicle')) await visitVehicle(game, circuit);
  if (wanted.includes('options')) {
    await game.sleep(1000);
    // With a driver name the title's START goes straight to MODE (without one it opens the license first).
    await withStorage(game, { 'rosso-driver-name': 'TESTE' });
    await game.waitFor(state => state.assetsReady, 90000);
    await game.sleep(2500);
    await game.press('Enter', 300); // START (no coin any more: a second ENTER would already choose a mode)
    for (let i = 0; i < 30 && await game.screen() !== 'mode'; i++) await game.sleep(150);
    await game.sleep(600);
    // MODE: ARCADE, LICENSE, OPTIONS…
    const selectedMode = () => game.evaluate(`document.querySelector('#garage .cab-selection-card.selected')?.dataset.mode ?? ''`);
    for (let i = 0; i < 6 && await selectedMode() !== 'options'; i++) await game.press('ArrowDown', 500);
    await game.press('Enter', 300);
    for (let i = 0; i < 30 && await game.screen() !== 'options'; i++) await game.sleep(150);
    if (await game.screen() !== 'options') throw new Error(`did not reach OPTIONS (at ${await game.screen()}, mode ${await selectedMode()})`);
    await visit(game, 'options', [], report);
    await game.press('Escape', 1200);
  }
  if (wanted.includes('pause')) {
    if (wanted.includes('options')) await game.navigate();
    await startRace(game, { circuit, course: 'free' });
    await game.sleep(1500);
    await game.press('Escape', 900);
    const state = await game.getState();
    if (state.mode !== 'paused') throw new Error(`the pause menu did not open (mode ${state.mode})`);
    await visitPause(game, report);
  }
  if (wanted.includes('debug')) await visitDebug(game, circuit);
  const missing = report.flatMap(page => page.withoutIcon.map(label => `${page.page}: ${label}`));
  const cut = report.flatMap(page => page.cut.map(line => `${page.page}: ${line}`));
  console.log('summary', JSON.stringify({ pages: report.length, rows: report.reduce((n, page) => n + page.rows.length, 0), withoutIcon: missing.length, cut: cut.length }));
  if (cut.length) throw new Error(`clipped text:\n${cut.join('\n')}`);
}
