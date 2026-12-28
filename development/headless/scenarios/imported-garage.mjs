import assert from 'node:assert/strict';
import { waitForRaceStart } from '../driver.mjs';

const lot = [
  ['celica-st205', 'Celica', 'Rali'],
  ['ford-gt-2005', 'Ford GT', 'Gulf'],
  ['nsx-na2-s-zero', 'S-Zero', 'Circuito'],
  ['ruf-scr-2025', 'RUF SCR', 'Castrol'],
  ['starion-gsr-vr', 'Starion', 'Corrida'],
];

export default async function importedGarage(game) {
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  const click = selector => game.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const wait = async expression => {
    for (let i = 0; i < 200; i++) {
      const value = await game.evaluate(expression);
      if (value) return value;
      await game.sleep(80);
    }
    throw Error(`Timed out: ${expression}`);
  };
  const view = expression => `(() => {
    const {scene} = window.__rossoDebug.three();
    const models = [];
    scene.traverseVisible(node => { if (node.userData.originalVehicleSurface) models.push(node); });
    ${expression}
  })()`;
  const loading = [];
  for (const [id, title, skin] of lot) {
    const spec = JSON.stringify(title);
    const start = performance.now();
    await game.debug('selectCar', id);
    await game.debug('menus', 'car');
    await wait(view(`return models.some(model => model.name.includes(${spec}) && model.getObjectByName('Wheel_RR'));`));
    loading.push({ id, firstFrameMs: Math.round(performance.now() - start) });
    assert.equal(await game.evaluate("getComputedStyle(document.querySelector('#garage .cab-timer')).borderRadius"), '50%');
    assert.ok(await game.evaluate("document.querySelector('[data-customize-car] svg')"));
    if (id === 'ford-gt-2005') await game.shot('selecao');
    await click('[data-customize-car]');
    await wait("document.querySelector('#garage[data-screen=variant]') !== null");
    const tile = await game.evaluate("Array.from(document.querySelectorAll('[data-variant-group]')).find(button => button.textContent.includes('Skin'))?.dataset.variantGroup");
    assert.ok(tile !== undefined, id);
    await click(`[data-variant-group="${tile}"]`);
    assert.ok(await game.evaluate("Array.from(document.querySelectorAll('[data-variant-panel]:not([hidden]) button')).some(button => button.textContent.trim() === " + JSON.stringify(skin) + ")"));
    await game.evaluate(`Array.from(document.querySelectorAll('[data-variant-panel]:not([hidden]) button')).find(button => button.textContent.trim() === ${JSON.stringify(skin)}).click()`);
    assert.ok(await game.evaluate("document.querySelector('[data-variant-panel]:not([hidden]) [aria-pressed=true] svg')"));
    await game.shot(id);
    await click('[data-variant-panel]:not([hidden]) .cab-variant-return');
    await click('[data-variant-next]');
    await wait("document.querySelector('#garage[data-screen=paint]') !== null");
    assert.equal(await game.evaluate("document.querySelectorAll('[data-swatch]').length"), ['ford-gt-2005', 'ruf-scr-2025', 'starion-gsr-vr'].includes(id) ? 1 : 7);
    await click('[data-confirm-paint]');
    await wait("document.querySelector('#garage[data-screen=track]') !== null");
  }

  await game.evaluate(`(() => {
    let keys = [];
    window.setTestPad = buttons => { keys = buttons; };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{
      index: 0, id: 'Xbox Test Controller', mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: keys.includes(i), value: Number(keys.includes(i)) })),
    }] });
  })()`);
  const pad = async buttons => {
    const before = await game.getState();
    await game.evaluate(`window.setTestPad(${JSON.stringify(buttons)})`);
    await game.waitFor(state => state.frames >= before.frames + 3);
  };
  await game.debug('menus', 'controls');
  await click('[data-button=vehicle]');
  await click('[data-action=doors] button');
  await game.press('KeyM');
  await wait("document.querySelector('[data-action=doors] button').textContent === 'M'");
  await click('.cab-ctl-tab[data-device=gamepad]');
  await click('[data-action=modifier] button');
  await pad([1]);
  await wait("document.querySelector('[data-action=modifier] button').textContent === 'B'");
  await pad([]);
  await click('[data-action=hood] button');
  await pad([2]);
  await wait("document.querySelector('[data-action=hood] button').textContent === 'B + X'");
  await pad([]);
  await click('[data-button=save]');
  await pad([1]);
  await pad([1, 2]);
  await wait("document.querySelector('[data-r=ctlNote]').textContent.includes('Capô')");
  await game.shot('controles');
  await pad([]);

  await game.navigate();
  await game.waitFor(state => state.assetsReady, 90000);
  assert.equal(await game.evaluate("JSON.parse(localStorage.getItem('rosso-vehicle-controls')).pad.modifier"), 1);
  await game.evaluate(`(() => {
    let keys = [];
    window.setTestPad = buttons => { keys = buttons; };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{
      index: 0, id: 'Xbox Test Controller', mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: keys.includes(i), value: Number(keys.includes(i)) })),
    }] });
  })()`);
  const rotation = name => view(`return models.find(car => car.name.includes('Ford GT'))?.getObjectByName(${JSON.stringify(name)})?.quaternion.toArray();`);
  await game.debug('selectCar', 'ford-gt-2005');
  await game.debug('menus', 'variant');
  const closed = await wait(rotation('Door_L'));
  await game.press('KeyM', 1000);
  assert.notDeepEqual(await game.evaluate(rotation('Door_L')), closed, 'remapped keyboard opens the door in the garage');
  const shut = await wait(rotation('Clamshell'));
  await pad([1]);
  await pad([1, 2]);
  await game.sleep(1200);
  const open = await game.evaluate(rotation('Clamshell'));
  assert.notDeepEqual(open, shut, 'remapped controller opens the hood');
  await pad([1, 2]);
  const held = await game.evaluate(rotation('Clamshell'));
  assert.ok(Math.max(...held.map((value, index) => Math.abs(value - open[index]))) < .015, 'a held chord does not close the hood again');
  await pad([]);
  await game.shot('capo-garagem');

  const measurements = [];
  for (const mode of ['grid', 'race4']) {
    const start = performance.now();
    await game.debug('battle', { rule: mode, rival: 'mike-777', car: 'ford-gt-2005', course: 'free' });
    for (let i = 0; i < 150 && (await game.getState()).loading; i++) {
      await game.debug('skipLoading');
      await game.sleep(100);
    }
    await waitForRaceStart(game);
    const raceStartMs = Math.round(performance.now() - start);
    if (mode === 'race4') {
      const hood = await wait(rotation('Clamshell'));
      await game.debug('teleport', 560, 95, 3, 0);
      await pad([2]);
      await pad([2, 1]);
      await pad([]);
      await game.sleep(950);
      assert.notDeepEqual(await game.evaluate(rotation('Clamshell')), hood, 'the reverse-order chord works while moving');
    }
    const fps = await game.fps(3000);
    const state = await game.getState();
    assert.equal(state.renderer.wheels.player, 4);
    assert.equal(state.renderer.wheels.rival, 4);
    assert.equal(state.load.quality, 'ultra');
    assert.ok(await game.evaluate("document.querySelector('#vehicle-actions') === null"));
    measurements.push({ mode, raceStartMs, fps, memory: state.renderer.memory });
  }
  console.log(JSON.stringify({ loading, measurements }));
}
