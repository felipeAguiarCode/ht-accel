import assert from 'node:assert/strict';
import { waitForRaceStart } from '../driver.mjs';

const cars = [
  { id: 'honda-s2000-ap1', name: 'S2000', skins: { Gulf: '8accef', 'Spoon Sports': 'ffbf05' }, ports: 2, rival: 'straight-a', mode: 'grid' },
  { id: 'mazda-mx5-na', name: 'Miata', skins: { Gulf: '8accef', 'PAC-MAN': '091035' }, ports: 1, rival: 'champagne', mode: 'race4' },
  { id: 'ruf-ctr-1987', name: 'Yellowbird', skins: { REXY: '05c963' }, ports: 2, rival: 'silver-eye', mode: 'grid' },
  { id: 'lamborghini-huracan', name: 'Huracán', skins: { Gold: 'ffb523' }, ports: 4, rival: 'angel-revenge', mode: 'race4' },
];

export default async function roadsters(game, { cars: filter, mode: raceMode } = {}) {
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  await game.debug('studioSetup', 2014, 'manual', 0);
  const click = selector => game.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const panel = '[data-variant-panel]:not([hidden])';
  async function until(expression) {
    const end = performance.now() + 35000;
    while (performance.now() < end) {
      const result = await game.evaluate(expression);
      if (result) return result;
      await game.sleep(85);
    }
    throw Error(`Timed out: ${expression}`);
  }

  const numbers = [];
  const selection = typeof filter === 'string' ? cars.filter(car => filter.split(',').includes(car.id)) : cars;
  assert.ok(selection.length, 'at least one car to verify');
  for (const car of selection) {
    const { id, name, skins, ports, rival } = car;
    const mode = raceMode ?? car.mode;
    const huracan = id === 'lamborghini-huracan';
    const view = body => `(() => {
      let model;
      window.__rossoDebug.three().scene.traverseVisible(node => {
        if (!model && node.userData.originalVehicleSurface && node.name.includes(${JSON.stringify(name)})) model = node;
      });
      if (!model) return null;
      ${body}
    })()`;
    const pose = part => view(`return model.getObjectByName(${JSON.stringify(part)})?.quaternion.toArray();`);
    const load = performance.now();
    await game.debug('selectCar', id);
    await game.debug('menus', 'car');
    await until(view("return Boolean(model.getObjectByName('Wheel_RR'));"));
    const firstFrameMs = Math.round(performance.now() - load);
    await click('[data-customize-car]');
    await until("document.querySelector('#garage[data-screen=variant]') !== null");
    await click('[data-variant-group="0"]');
    for (const [skin, paint] of Object.entries(skins)) {
      const option = `Array.from(document.querySelectorAll('${panel} [data-variant-choice]')).find(button => button.textContent.trim() === ${JSON.stringify(skin)})`;
      await until(`Boolean(${option})`);
      await game.evaluate(`${option}.click()`);
      await until(view(`
        let match = false;
        model.traverseVisible(node => {
          if (node.material?.name === '${huracan ? 'Gold • Oro' : 'paint'}' && node.material.color.getHexString() === '${paint}') match = true;
        });
        return match;
      `));
      await game.shot(id + '-' + paint);
    }
    await click(panel + ' .cab-variant-return');
    if (id === 'honda-s2000-ap1') {
      const canvas = 'model.getObjectByName("Hood canvas").geometry.attributes.position';
      await until(view(`return ${canvas}.getY(0) > 1;`));
      await game.press('KeyT');
      await until(view(`return ${canvas}.getY(0) < 1;`));
    } else if (id === 'mazda-mx5-na') {
      const before = await until(pose('Popup_L'));
      await game.press('KeyG');
      await until(view(`return Math.abs(model.getObjectByName('Popup_L').quaternion.z - ${before[2]}) > .16;`));
    } else if (huracan) {
      assert.ok(await until(view("return model.getObjectByName('Race_RR')?.visible;")));
      for (const [part, key] of [['Engine', 'KeyJ'], ['Trunk', 'KeyK']]) {
        const before = await until(pose(part));
        await game.press(key);
        await until(view(`return Math.abs(model.getObjectByName('${part}').quaternion.z - ${before[2]}) > .12;`));
      }
      const window = view("return model.getObjectByName('Retractable glass')?.position.y;");
      const initialGlass = await game.evaluate(window);
      await game.press('KeyL');
      await until(view(`return Math.abs(model.getObjectByName('Retractable glass').position.y - ${initialGlass}) > .09;`));
    }
    const initialDoor = await until(pose('Door_L'));
    await game.press('KeyH');
    await until(view(`return Math.abs(model.getObjectByName('Door_L').quaternion.y - ${initialDoor[1]}) > .14;`));
    await click('[data-variant-next]');
    await until("document.querySelector('#garage[data-screen=paint]') !== null");
    assert.equal(await game.evaluate("document.querySelectorAll('[data-swatch]').length"), 1);
    await game.debug('menus', 'variant');
    await click('[data-variant-group="0"]');
    await click(panel + ' [data-variant-choice="0"]');
    await click(panel + ' .cab-variant-return');
    await click('[data-variant-next]');
    await until("document.querySelector('#garage[data-screen=paint]') !== null");
    assert.equal(await game.evaluate("document.querySelectorAll('[data-swatch]').length"), 7);
    if (huracan) {
      await game.debug('menus', 'variant');
      await click('[data-variant-group="0"]');
      await click(panel + ' [data-variant-choice="1"]');
      await click(panel + ' .cab-variant-return');
    }

    const start = performance.now();
    await game.debug('battle', { rule: mode, rival, car: id, course: 'free' });
    for (let i = 0; i < 120 && (await game.getState()).loading; i++) {
      await game.debug('skipLoading');
      await game.sleep(100);
    }
    await waitForRaceStart(game);
    const raceStartMs = Math.round(performance.now() - start);
    const state = await game.getState();
    assert.equal(state.renderer.wheels.player, 4);
    assert.equal(state.renderer.wheels.rival, 4);
    assert.equal(state.load.quality, 'ultra');
    if (huracan) {
      await until(view("return model.getObjectByName('Race_RR')?.visible;"));
      const lampPosition = "window.__rossoDebug.three().scene.getObjectByName('player-headlight').position.y";
      const low = await game.evaluate(lampPosition);
      await game.press('KeyB');
      await until(`Math.abs(${lampPosition} - ${low}) > .04`);
    }
    const wheel = view("return model.getObjectByName('Wheel_RR').rotation.z;");
    const before = await game.evaluate(wheel);
    await game.debug('teleport', 560, 125, 3, 0);
    await until(view(`return Math.abs(model.getObjectByName('Wheel_RR').rotation.z - ${before}) > .15;`));

    const exhaust = "model.parent.parent.getObjectByName('exhaust-flames')";
    const positions = await until(view(`return ${exhaust}?.children.filter(outlet => outlet.visible).map(outlet => outlet.position.toArray());`));
    assert.equal(positions.length, ports, id);
    assert.ok(positions.every(([x, y, z]) => Math.abs(x) > .45 && y > .1 && z < -1.7));
    await game.evaluate(view(`
      window.flameSeen = false;
      const effect = ${exhaust};
      const end = performance.now() + 7000;
      function watch() {
        window.flameSeen ||= effect.visible;
        if (!window.flameSeen && performance.now() < end) requestAnimationFrame(watch);
      }
      requestAnimationFrame(watch);
    `));
    await game.press('KeyE');
    await until('window.flameSeen === true');
    numbers.push({ id, mode, firstFrameMs, raceStartMs, fps: await game.fps(3000), memory: (await game.getState()).renderer.memory });
    await game.shot(id + '-race');
    await game.debug('railHit', .85);
    await game.waitFor(frame => Math.abs(frame.renderer.body.jolt.roll) + Math.abs(frame.renderer.body.jolt.pitch) > .002, 5000);
    await game.debug('menus', 'car');
  }
  console.log(JSON.stringify(numbers));
}
