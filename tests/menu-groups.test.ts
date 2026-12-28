// R301: the pause and the front-end's OPTIONS organised like the classic PS2 racers: a short pause (resume, restart,
// options, quit), OPTIONS split into groups (game, camera, controller, sound, display) with a Japanese caption, the
// CAMERA group with CAR CAMERA, CÂMERA DE DRIFT and INCLINAÇÃO NAS CURVAS, and a line icon on every row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GROUP_OPTIONS, MENU_ICONS, OPTION_GROUPS, OPTION_TEXT, PAUSE_TEXT, menuIconHtml, type OptionKey } from '../src/ui/menuOptions.ts';

const root = resolve(import.meta.dirname, '..', 'src');
const read = (...parts: string[]) => readFileSync(resolve(root, ...parts), 'utf8');

test('the pause exposes the photo mode together with the race controls', () => {
  const pause = read('ui', 'pauseMenu.ts');
  const main = pause.slice(pause.indexOf('    main: ['), pause.indexOf("    game: groupItems('game')"));
  const entries = [...main.matchAll(/id: '([\w-]+)', \.\.\.PAUSE_TEXT\.(\w+)/g)].map(match => [match[1], PAUSE_TEXT[match[2] as keyof typeof PAUSE_TEXT].label]);
  assert.deepEqual(entries, [['resume', 'RESUME RACE'], ['restart', 'RESTART RACE'], ['options', 'OPTIONS'], ['hud', 'HUD'], ['photo', 'MODO FOTO'], ['garage', 'QUIT RACE']]);
  // R331: OPTIONS opens straight on the tabs (the last tab seen, GAME SETTINGS the first time).
  assert.match(main, /kind: 'page', id: 'options', \.\.\.PAUSE_TEXT\.options, page: 'game'/);
});

test('Options groups have one label and appear as tabs in the pause menu', () => {
  assert.deepEqual(OPTION_GROUPS.map(group => [group.id, group.label]), [
    ['game', 'GAME SETTINGS'], ['camera', 'CAMERA'], ['controller', 'CONTROLLER'],
    ['sound', 'SOUND'], ['display', 'DISPLAY'], ['developer', 'DEVELOPER'],
  ]);
  const pause = read('ui', 'pauseMenu.ts');
  // R331: in the pause the groups are tabs along the top of OPTIONS (Q/E, LB/RB), and ESC on a tab is the way back.
  assert.match(pause, /const TABS: PauseTab\[\] = groups\.map\(group => group\.id\);/);
  assert.match(pause, /tabs\.innerHTML = groups\.map\(group => `<li><button type="button" class="pz-tab" data-tab="\$\{group\.id\}">\$\{menuIconHtml\(group\.icon\)\}<span>\$\{group\.label\}<\/span><\/button><\/li>`\)/);
  assert.match(pause, /const PARENT: Record<Page, Page \| null> = \{ main: null, game: 'main', camera: 'main', controller: 'main', vehicle: 'controller', sound: 'main', display: 'main', developer: 'main', hud: 'main' \};/);
});

test('R301: CAMERA groups CAR CAMERA (the old CÂMERA, renamed), CÂMERA DE DRIFT and INCLINAÇÃO NAS CURVAS', () => {
  assert.deepEqual(GROUP_OPTIONS.camera.map(key => OPTION_TEXT[key].label), ['CAR CAMERA', 'DRIFT CAMERA', 'CAMERA ROLL']);
  // The same settings as before: the camera presets, the drift camera switch and the corner roll.
  const pause = read('ui', 'pauseMenu.ts');
  assert.match(pause, /carCamera: choice\('camera', 'carCamera', \(\) => host\.camera\.labels/);
  assert.match(pause, /cinematic: choice\('cinematic', 'cinematic', \(\) => \['OFF', 'CINEMATIC'\]/);
  assert.match(pause, /cameraRoll: choice\('camera-roll', 'cameraRoll', \(\) => host\.cameraRoll\.labels/);
  const options = read('ui', 'arcadeMenu.ts');
  assert.match(options, /carCamera: \{ key: 'carCamera', options: \(\) => host\.camera\.labels/);
  assert.match(options, /cinematic: \{ key: 'cinematic', options: \(\) => \['OFF', 'CINEMATIC'\], index: \(\) => host\.cinematic\.get\(\)/);
  // One drift-camera setting for both menus, saved under the same key as before.
  const main = read('main.ts');
  assert.match(main, /const cinematicSetting = \{ get: \(\) => cinematicEnabled, set: \(value: boolean\) => \{ cinematicEnabled = value; renderer\.setCinematic\(value\); setSaved\('rosso-cinematic', String\(value\)\); \} \};/);
  assert.equal(main.match(/cinematic: cinematicSetting,/g)?.length, 2, 'the pause and the main menu');
  assert.doesNotMatch(read('ui', 'arcadeMenu.ts') + read('ui', 'pauseMenu.ts'), /label: 'CÂMERA'/, 'no plain CÂMERA row is left');
});

test('R301: no option disappears: every setting lives in exactly one group, in both menus', () => {
  const grouped = Object.values(GROUP_OPTIONS).flat();
  assert.equal(new Set(grouped).size, grouped.length, 'no setting twice');
  assert.deepEqual([...grouped].sort(), (Object.keys(OPTION_TEXT) as OptionKey[]).sort());
  // The settings each menu had before R301 are all still there.
  const before = ['styleRank', 'meter', 'carCamera', 'cinematic', 'cameraRoll', 'rumble', 'padShiftUp', 'padShiftDown', 'sound', 'radio', 'music', 'cars', 'effects', 'fullscreen'];
  for (const key of before) assert.ok(grouped.includes(key as OptionKey), key);
  // The pause's CONTROLLER keeps the keyboard preset, the nine key binds and RESTAURAR PADRÃO.
  const pause = read('ui', 'pauseMenu.ts');
  assert.match(pause, /controller: \[\s*\{ kind: 'page', id: 'vehicle-actions', page: 'vehicle',[\s\S]*?\.\.\.keyboard, \.\.\.groupItems\('controller'\), defaults,/);
  assert.match(pause, /\['throttle', 'brake', 'steerLeft', 'steerRight', 'shiftDown', 'shiftUp', 'camera', 'rearView', 'driftTap', 'twoWheel'\] as Action\[\]/);
  // The main OPTIONS has every setting of the shared table (a missing key would not compile either).
  const options = read('ui', 'arcadeMenu.ts');
  for (const key of Object.keys(OPTION_TEXT)) assert.match(options, new RegExp(`\\n    ${key}: (\\{ key: '${key}'|volumeRow\\('${key}')`), key);
});

test('R301: every row draws its own line icon on the left', () => {
  const icons = [...OPTION_GROUPS.map(group => group.icon), ...Object.values(OPTION_TEXT).map(text => text.icon),
    PAUSE_TEXT.resume.icon, PAUSE_TEXT.restart.icon, PAUSE_TEXT.options.icon, PAUSE_TEXT.quit.icon, PAUSE_TEXT.back.icon];
  for (const icon of icons) assert.ok(MENU_ICONS[icon], icon);
  assert.equal(new Set(icons).size, icons.length, 'each item has its own icon');
  const pause = read('ui', 'pauseMenu.ts');
  const actionIcons = [...pause.matchAll(/: \['[^']+', '(\w+)'\]/g)].map(match => match[1]).filter((_, index) => index !== 7); // PAUSA is not a menu row
  for (const icon of actionIcons) assert.ok(icon in MENU_ICONS && !icons.includes(icon as never), `key bind icon ${icon}`);
  assert.equal(new Set(actionIcons).size, actionIcons.length);
  for (const path of Object.values(MENU_ICONS)) assert.match(path, /^M[\d.\s,a-zA-Z-]+$/);
  assert.equal(menuIconHtml('carCamera'), `<i class="cab-row-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="${MENU_ICONS.carCamera}"/></svg></i>`);
  // The main menu puts it first on every plate, VOLTAR included; the pause (R331) on every button, tab, card and open card.
  assert.match(pause, /class="pz-button" data-index="\$\{index\}" style="--i:\$\{index\}">\$\{menuIconHtml\(item\.icon\)\}<b>/);
  assert.match(pause, /<li><button type="button" class="pz-card pz-card-\$\{item\.kind\}"[^`]*\n\s*\$\{menuIconHtml\(item\.icon\)\}/);
  assert.match(pause, /\[data-detail-icon\]'\)!\.innerHTML = menuIconHtml\(item\.icon\);/);
  const options = read('ui', 'arcadeMenu.ts');
  assert.equal(options.match(/\$\{menuIconHtml\(/g)?.length, 4, 'selection entries, option groups, settings and back');
  const css = read('styles', 'cabinet.css');
  assert.match(css, /\.cab-row-icon svg \{[^}]*fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;/);
  assert.match(css, /\.cab-row-icon \+ span, \.cab-row-icon \+ \.cab-row-label \{ margin-right: auto; \}/);
});

test('R301: ENTER opens a level and ESC goes back one, in the pause and in OPTIONS', () => {
  const pause = read('ui', 'pauseMenu.ts');
  // R331: ESC closes an open card, then leaves the tabs for the pause buttons (back on OPTIONS), then resumes.
  assert.match(pause, /if \(edge === 'confirm' \|\| edge === 'back'\) \{ if \(edge === 'confirm'\) sound\('confirm'\); detail = -1; if \(edge === 'back'\) sound\('cancel'\); render\(\); \}/);
  assert.match(pause, /const parent = PARENT\[page\];\n      if \(parent\) \{ remembered\[page\] = cursor; page = parent; cursor = remembered\[parent\];[^\n]*render\(\); \}\n      else host\.resume\(\);/);
  assert.match(pause, /remembered\[page\] = cursor;\n      page = item\.page === 'game' \? lastTab : item\.page;\n      cursor = remembered\[page\];/, 'each tab remembers its card');
  const options = read('ui', 'arcadeMenu.ts');
  assert.match(options, /if \(screen === 'options' && optionsGroup >= 0\) \{ host\.playUi\('cancel'\); openOptionsGroup\(-1\); return; \}/);
  assert.match(options, /if \(optionsGroup < 0\) \{ host\.playUi\('confirm'\); decide\('\.cab-row\.selected', \(\) => openOptionsGroup\(row\)\); return; \}/);
  assert.match(options, /row = up \? optionsGroupRow : 0;/);
  // The title follows the level and the breadcrumb says where it is.
  assert.match(options, /const heading = group\?\.label \?\? HEADINGS\[screen\]/);
  assert.doesNotMatch(pause, /data-tab-jp|data-detail-jp/);
});
