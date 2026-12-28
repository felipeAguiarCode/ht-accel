import assert from 'node:assert/strict';
import { waitForRaceStart } from '../driver.mjs';

const fleet = [
  { brand: 'BMW', id: 'bmw-m3-gtr-e46', name: 'M3 GTR', door: 'Door_L', skins: ['Most Wanted', 'ALMS nº 42'], wheels: ['wanted', 'motorsport'] },
  { brand: 'Concepts', id: 'alpine-vision-gt', name: 'Alpine Vision', door: 'Cockpit', skins: ['Gulf nº 36', 'Noir nº 75'], materials: ['Riviera • Gulf', 'Noir • Graphite'] },
  { brand: 'Concepts', id: 'mercedes-amg-vision-gt', name: 'AMG Vision', door: 'Door_L', skins: ['Apex nº 63', 'Rubi'], materials: ['Apex', 'Rubin'] },
  { brand: 'Concepts', id: 'jaguar-vision-gt-coupe', name: 'Jaguar Vision', door: 'Canopy', skins: ['British', 'Heritage'], materials: ['British Racing Green', 'Heritage • royal purple'] },
];
const newConcepts = [
  { id: 'lambo-v12-vision-gt', name: 'Lamborghini Lambo V12', skins: ['Arancio', 'Corsa nº 63'], wheels: ['arancio', 'corsa'], materials: ['Arancio Atlas', 'Corsa'], glass: 'Windscreen', mouths: 6, rival: 'paty-swan' },
  { id: 'mazda-lm55-vision-gt', name: 'Mazda LM55', skins: ['Renown nº 55', 'Soul Red'], wheels: ['renown', 'soul'], materials: ['Renown', 'Soul Red'], glass: 'Glass', mouths: 1, rival: 'mike-777' },
  { id: 'mclaren-ultimate-vision-gt', name: 'McLaren Ultimate', skins: ['Gulf nº 4', 'Noir nº 91'], wheels: ['gulf', 'noir'], materials: ['Gulf', 'Noir'], glass: 'Wraparound glazing', mouths: 2, rival: 'gold-fang' },
  { id: 'peugeot-l750r-vision-gt', name: 'Peugeot L750R', skins: ['Héritage nº 3', 'Kryptonite nº 93'], wheels: ['heritage', 'krypto'], materials: ['Heritage', 'Krypto'], glass: 'Windscreen', mouths: 2, rival: 'akira-akimoto' },
].map(car => ({ brand: 'Concepts', door: 'Canopy', ...car }));

export default async function visionGtImport(game, { batch } = {}) {
  async function waitFor(expression, label) {
    const limit = Date.now() + 50000;
    while (Date.now() < limit) {
      const result = await game.evaluate(expression);
      if (result) return result;
      await game.sleep(110);
    }
    throw Error(`Timed out: ${label}`);
  }
  const click = selector => game.evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const select = (selector, value) => game.evaluate(`(() => {
    const field = document.querySelector(${JSON.stringify(selector)});
    field.value = ${JSON.stringify(value)};
    if (!field.value) throw Error('Option unavailable');
    field.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const scene = (name, code) => `(() => {
    let car;
    const { scene, renderer } = window.__rossoDebug.three();
    scene.traverseVisible(node => { if (!car && node.userData.originalVehicleSurface && node.name.includes(${JSON.stringify(name)})) car = node; });
    if (car) { ${code} }
  })()`;

  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  await game.debug('menus', 'mode');
  await game.press('ArrowLeft');
  await click('[data-mode="garage"].selected');
  await waitFor('!document.querySelector("#garage-showroom").hidden', 'Garage');
  const info = [];
  let lastBrand = '';

  const garage = batch === 'latest' ? newConcepts : [...fleet, ...newConcepts];
  for (const { brand, id, name, door, skins, wheels, materials, glass } of garage) {
    const start = performance.now();
    if (brand !== lastBrand) await select('[data-showroom="brand"]', brand);
    if (brand === 'Concepts') assert.deepEqual(await game.evaluate(
      'Array.from(document.querySelector(\'[data-showroom="model"]\').options, option => option.value).sort()',
    ), [...fleet, ...newConcepts].filter(car => car.brand === 'Concepts').map(car => car.id).sort());
    lastBrand = brand;
    await select('[data-showroom="model"]', id);
    await waitFor(scene(name, `return ['FL','FR','RL','RR'].every(corner => car.getObjectByName('Hub_' + corner) && car.getObjectByName('Wheel_' + corner));`), `${id} wheels`);
    const firstFrameMs = Math.round(performance.now() - start);
    await click('[data-showroom-tab="setup"]');
    for (const [index, skin] of skins.entries()) {
      await select('[data-showroom-field="Skin"]', skin);
      const present = `let found = ${!materials};
        car.traverseVisible(node => { if ([node.material].flat().some(material => material?.name === ${JSON.stringify(materials?.[index])})) found = true; });
        return found ${wheels ? `&& !!car.getObjectByName('Axles_${wheels[index]}')` : ''};`;
      await waitFor(scene(name, present), `${id} ${skin}`);
    }
    await click('[data-showroom-tab="parts"]');
    const open = scene(name, `return car.getObjectByName(${JSON.stringify(door)})?.quaternion.toArray();`);
    const closed = await waitFor(open, `${id} closed door`);
    await game.press('KeyH');
    await waitFor(`(${open})?.some((value, index) => Math.abs(value - ${JSON.stringify(closed)}[index]) > .06)`, `${id} door movement`);
    if (glass) {
      const window = scene(name, `return car.getObjectByName(${JSON.stringify(glass)})?.visible;`);
      await waitFor(window, `${id} windows installed`);
      await game.press('KeyL');
      await waitFor(`(${window}) === false`, `${id} windows open`);
      await game.press('KeyL');
      await waitFor(window, `${id} windows closed`);
      for (const [part, key] of [['RearCover', 'KeyJ'], ['FrontCover', 'KeyK'], ['ActiveSpoiler', 'KeyM']]) {
        const transform = scene(name, `const p = car.getObjectByName('${part}'); return p && [...p.position.toArray(), ...p.quaternion.toArray()];`);
        const before = await waitFor(transform, `${id} ${part}`);
        await game.press(key);
        await waitFor(`(${transform})?.some((value, index) => Math.abs(value - ${JSON.stringify(before)}[index]) > .025)`, `${id} ${part} moves`);
      }
    }
    await game.shot(id);
    if (id === 'jaguar-vision-gt-coupe' || id === 'peugeot-l750r-vision-gt') {
      await game.evaluate(`(() => {
        window.closeCanopyOnPad = false;
        Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{
          id: 'Xbox Test Controller', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, (_, index) => ({
            get pressed() { return window.closeCanopyOnPad && [10, 14].includes(index); },
            get value() { return Number(this.pressed); },
          })),
        }] });
      })()`);
      await game.sleep(300);
      await game.evaluate('window.closeCanopyOnPad = true');
      await waitFor(`(${open})?.every((value, index) => Math.abs(value - ${JSON.stringify(closed)}[index]) < .015)`, 'canopy closes with L3 + D-pad');
      await game.evaluate('delete navigator.getGamepads');
    }
    info.push({ id, firstFrameMs, geometry: await game.evaluate(scene(name, 'return renderer.info.memory.geometries;')) });
  }

  console.log('Garage', JSON.stringify(info));
  await game.press('Escape');
  await game.debug('menus', 'maker');
  assert.equal(await game.evaluate(`document.querySelector('.cab-maker[data-slot="0"]')?.getAttribute('data-brand')`), 'concepts');
  await game.debug('studioSetup', 1920, 'manual', 0);
  for (const [index, { id, name, rival, mouths }] of newConcepts.entries()) {
    const rule = index % 2 ? 'race4' : 'grid';
    await game.debug('battle', { rival, rule, car: id, course: 'free' });
    await waitForRaceStart(game, { skipVersus: true });
    await game.debug('teleport', 560, 125, 3, 0);
    const wheel = scene(name, "return car.getObjectByName('Wheel_RR').rotation.z;");
    const angle = await waitFor(`Number.isFinite(${wheel}) ? [${wheel}] : null`, `${id} ready to roll`);
    await waitFor(`Math.abs((${wheel}) - ${angle[0]}) > .15`, `${id} rotates the original wheels`);
    const beam = "window.__rossoDebug.three().scene.getObjectByName('player-headlight').intensity";
    if (!(await game.evaluate(beam))) await game.press('KeyF');
    await waitFor(`(${beam}) > 0`, `${id} front beam`);
    const flame = "car.parent.parent.getObjectByName('exhaust-flames')";
    const outlets = await waitFor(scene(name, `return ${flame}?.children.filter(outlet => outlet.visible).map(outlet => outlet.position.toArray());`), `${id} outlets`);
    assert.equal(outlets.length, mouths, id);
    assert.ok(outlets.every(([, y, z]) => y > .15 && z < -1.9), id);
    await game.evaluate(scene(name, `
      const exhaust = ${flame};
      window.visionFlame = false;
      const end = performance.now() + 8000;
      function watch() {
        window.visionFlame ||= exhaust.visible;
        if (!window.visionFlame && performance.now() < end) requestAnimationFrame(watch);
      }
      requestAnimationFrame(watch);
    `));
    await game.press('KeyE');
    await waitFor('window.visionFlame', `${id} fires on shift`);
    await game.debug('railHit', .85);
    await game.waitFor(state => Math.abs(state.renderer.body.jolt.roll) + Math.abs(state.renderer.body.jolt.pitch) > .002, 6000);
    const state = await game.getState();
    assert.equal(state.renderer.wheels.player, 4);
    assert.equal(state.load.quality, 'ultra');
    console.log(rule, JSON.stringify({ id, fps: await game.fps(2600), memory: state.renderer.memory }));
    await game.shot(`${id}-race`);
  }
  if (batch === 'latest') return;
  for (const rule of ['grid', 'race4']) {
    await game.debug('battle', { rival: 'silver-eye', rule, car: 'bmw-m3-gtr-e46', course: 'free' });
    await waitForRaceStart(game, { skipVersus: true });
    const from = await game.getState();
    await game.waitFor(state => state.frames >= from.frames + 4);
    const performance = await game.evaluate(`(() => {
      const { renderer, scene } = window.__rossoDebug.three();
      const cars = new Set();
      scene.traverseVisible(node => { if (node.userData.originalVehicleSurface) cars.add(node.name); });
      return { cars: [...cars], geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures,
        resolution: [renderer.domElement.width, renderer.domElement.height] };
    })()`);
    assert.ok(performance.cars.some(name => name.includes('Jaguar')), rule);
    assert.ok(performance.cars.some(name => name.includes('BMW')), rule);
    console.log(rule, JSON.stringify({ ...performance, fps: await game.fps(6000) }));
    const outlets = await game.evaluate(scene('BMW', `return car.parent.parent.getObjectByName('exhaust-flames').children
      .filter(port => port.visible).map(port => port.rotation.y);`));
    assert.deepEqual(outlets, [Math.PI / 2, Math.PI / 2], 'The M3 racing skin uses the side pipes');
    const wheel = scene('BMW', "return car.getObjectByName('Wheel_FL').rotation.z;");
    const angle = await game.evaluate(wheel);
    await game.debug('teleport', 900, 150, 3);
    await waitFor(`Math.abs((${wheel}) - ${angle}) > .05`, 'BMW wheel spins in the race');
    await game.shot(`${rule}-vision-gt`);
  }
}
