import assert from 'node:assert/strict';
import { waitForRaceStart } from '../driver.mjs';

const fleet = [
  { id: 'aventador', name: 'Aventador', skins: { 'Polícia': 'Polizia • Azzurro' }, rival: 'agent-wheel', mode: 'grid', mouths: 4 },
  { id: 'diablo', name: 'Diablo', skins: { Jota: 'Jota • body', Corsa: 'Corsa • body' }, rival: 'lady-knuckles', mode: 'race4', mouths: 4 },
  { id: 'gallardo', name: 'Gallardo', skins: { Gulf: 'Gulf • Azzurro', Trofeo: 'Trofeo • Carbonio' }, rival: 'miss-brah', mode: 'grid', mouths: 4 },
  { id: 'murcielago', name: 'Murciélago', skins: { SV: 'SV • Bianco', Midnight: 'Midnight • Viola' }, rival: 'gold-fang', mode: 'race4', mouths: 2 },
];

export default async function lamborghiniBatch(game, { cars, mode } = {}) {
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  await game.debug('studioSetup', 2014, 'manual', 0);
  const click = selector => game.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const panel = '[data-variant-panel]:not([hidden])';
  const stats = [];
  let firstMemory;
  async function until(expression, description) {
    const end = performance.now() + 25000;
    while (performance.now() < end) {
      const result = await game.evaluate(expression);
      if (result) return result;
      await game.sleep(90);
    }
    throw Error(`Timed out: ${description}`);
  }

  await game.evaluate(`(() => {
    let keys = [];
    window.setBatchPad = buttons => { keys = buttons; };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{
      index: 0, id: 'Xbox Test Controller', mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: keys.includes(i), value: Number(keys.includes(i)) })),
    }] });
  })()`);
  const pad = async buttons => {
    const { frames } = await game.getState();
    await game.evaluate(`window.setBatchPad(${JSON.stringify(buttons)})`);
    await game.waitFor(state => state.frames >= frames + 3);
  };
  const selected = typeof cars === 'string' ? fleet.filter(car => cars.split(',').includes(car.id)) : fleet;
  assert.ok(selected.length);

  for (const { id, name, skins, rival, mode: defaultMode, mouths } of selected) {
    const car = `lamborghini-${id}`;
    const raceMode = mode ?? defaultMode;
    const view = body => `(() => {
      let model;
      window.__rossoDebug.three().scene.traverseVisible(node => {
        if (!model && node.userData.originalVehicleSurface && node.name.includes(${JSON.stringify(name)})) model = node;
      });
      if (!model) return null;
      ${body}
    })()`;
    const part = name => `model.getObjectByName(${JSON.stringify(name)})`;
    const rotation = name => view(`return ${part(name)}?.quaternion.toArray();`);
    const move = async (name, action) => {
      const initial = await until(rotation(name), `${car} ${name}`);
      await action();
      await until(`(${rotation(name)})?.some((v, i) => Math.abs(v - ${JSON.stringify(initial)}[i]) > .12)`, `${car} moves ${name}`);
    };
    const showSkin = async (label, material) => {
      const choice = `Array.from(document.querySelectorAll('${panel} [data-variant-choice]'))
        .find(button => button.textContent.trim() === ${JSON.stringify(label)})`;
      await until(`Boolean(${choice})`, label);
      await game.evaluate(`${choice}.click()`);
      await until(view(`
        let found = false;
        model.traverseVisible(node => { if (node.material?.name === ${JSON.stringify(material)}) found = true; });
        return found;
      `), `${car} renders ${label}`);
      await game.shot(car + '-' + label.toLowerCase().replace(/[^a-z]+/g, '-'));
    };
    const start = performance.now();
    await game.debug('selectCar', car);
    await game.debug('menus', 'variant');
    await until(view("return ['FL', 'FR', 'RL', 'RR'].every(corner => model.getObjectByName('Hub_' + corner) && model.getObjectByName('Wheel_' + corner));"), `${car} four wheels`);
    const firstFrameMs = Math.round(performance.now() - start);
    await click('[data-variant-group="0"]');
    for (const [label, material] of Object.entries(skins)) {
      await showSkin(label, material);
      const raceWheels = label !== 'Jota';
      assert.equal(await game.evaluate(view("return model.getObjectByName('Race_RR').visible;")), raceWheels, label);
      if (label === 'SV') {
        await move('AirIntake_L', () => game.press('BracketLeft'));
        await move('AirIntake_L', () => game.press('BracketLeft'));
      }
    }
    if (id === 'aventador') {
      const lit = view(`let on = false;
        ${part('Polizia • roof equipment')}.traverse(node => { if (node.isSprite && node.visible) on = true; });
        return on;`);
      await until(lit, 'police beacons start on');
      await game.press('BracketRight');
      await until(`(${lit}) === false`, 'beacons switch off');
      await game.press('BracketRight');
      await until(lit, 'beacons switch on');
      await game.press('Semicolon');
    }
    await move('Door_L', () => game.press('KeyH'));
    const glass = view(`return ${part('Retractable glass')}?.position.y;`);
    const initialGlass = await game.evaluate(glass);
    await game.press('KeyL');
    await until(`Math.abs((${glass}) - ${initialGlass}) > .09`, `${car} window movement`);
    await move('Engine', () => game.press('KeyJ'));
    await move('Trunk', () => game.press('KeyK'));
    if (id === 'diablo') await move('Popup_L', () => game.press('KeyG'));
    await click(panel + ' .cab-variant-return');
    await click('[data-variant-next]');
    await until("document.querySelector('#garage[data-screen=paint]') !== null", 'paint menu');
    assert.equal(await game.evaluate("document.querySelectorAll('[data-swatch]').length"), 1);

    const load = performance.now();
    await game.debug('battle', { rule: raceMode, rival, car, course: 'free' });
    for (let i = 0; i < 120 && (await game.getState()).loading; i++) {
      await game.debug('skipLoading');
      await game.sleep(100);
    }
    await waitForRaceStart(game);
    const raceStartMs = Math.round(performance.now() - load);
    await game.debug('teleport', 560, 125, 3, 0);
    const wheel = view("return model.getObjectByName('Wheel_RR').rotation.z;");
    const angle = await game.evaluate(wheel);
    await until(`Math.abs((${wheel}) - ${angle}) > .15`, `${car} rolls the original wheels`);
    await move('Door_L', async () => {
      await pad([10]);
      await pad([10, 14]);
      await pad([]);
    });
    const beam = "window.__rossoDebug.three().scene.getObjectByName('player-headlight').intensity";
    if (!(await game.evaluate(beam))) await game.press('KeyF');
    await until(`(${beam}) > 0`, `${car} front beam in race`);

    const exhaust = "model.parent.parent.getObjectByName('exhaust-flames')";
    const outlets = await until(view(`return ${exhaust}?.children.filter(outlet => outlet.visible).map(outlet => outlet.position.toArray());`), `${car} exhaust points`);
    assert.equal(outlets.length, mouths, car);
    assert.ok(outlets.every(([, y, z]) => y > .15 && y < .4 && z < -1.75), car);
    await game.evaluate(view(`
      window.batchFlame = false;
      const exhaust = ${exhaust};
      const end = performance.now() + 6000;
      function watch() {
        window.batchFlame ||= exhaust.visible;
        if (!window.batchFlame && performance.now() < end) requestAnimationFrame(watch);
      }
      requestAnimationFrame(watch);
    `));
    await game.press('KeyE');
    await until('window.batchFlame', `${car} exhaust fire on shift`);
    const fps = await game.fps(2600);
    const state = await game.getState();
    assert.equal(state.renderer.wheels.player, 4);
    assert.equal(state.renderer.wheels.rival, 4);
    assert.equal(state.load.quality, 'ultra');
    await game.shot(car + '-race');
    await game.debug('railHit', .85);
    await game.waitFor(state => Math.abs(state.renderer.body.jolt.roll) + Math.abs(state.renderer.body.jolt.pitch) > .002, 6000);
    stats.push({ car, raceMode, firstFrameMs, raceStartMs, fps, memory: state.renderer.memory });
    console.log(JSON.stringify(stats.at(-1)));
    await game.debug('menus', 'car');
    await game.debug('selectCar', 'f40');
    const { hiResCars } = (await game.getState()).renderer.memory;
    firstMemory ??= hiResCars;
    assert.ok(hiResCars <= firstMemory + 1, 'showroom releases replaced car models');
  }
}
