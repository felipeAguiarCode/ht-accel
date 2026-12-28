import assert from 'node:assert/strict';
import { waitForRaceStart, withStorage } from '../driver.mjs';

const fleet = [
  { id: 'anthracite', name: 'Anthracite', skins: ['Veil', 'Solar'], styles: ['veil', 'solar'], door: 'Canopy', ports: 2, rival: 'hush' },
  { id: 'bassline', name: 'Bassline', skins: ['Pulse', 'Apex'], styles: ['pulse', 'apex'], door: 'Door_L', ports: 2, rival: 'tin-star' },
  { id: 'bone-shaker', name: 'Bone Shaker', styles: ['maniacs', 'teku'], door: 'Door_L', moving: ['KeyK', 'Tailgate'], ports: 8, sideExhaust: true, rival: 'gold-fang' },
  { id: 'deora-ii', name: 'Deora II', skins: ['Teku', 'Sunset'], styles: ['teku', 'sunset'], door: 'Canopy', ports: 4, rival: 'lady-knuckles' },
  { id: 'rd-02', name: 'RD-02', skins: ['Ion', 'Ember'], styles: ['ion', 'ember'], door: 'Canopy_L', ports: 2, rival: 'requiem' },
  { id: 'rivited', name: 'Rivited', skins: ['Inferno', 'Glacier'], styles: ['inferno', 'glacier'], door: 'Door_L', ports: 2, rival: 'riff-raider' },
  { id: 'twin-mill', name: 'Twin Mill', styles: ['teku', 'metal'], door: 'Canopy', moving: ['KeyM', 'Spoiler'], ports: 8, sideExhaust: true, rival: 'bancho-blaze' },
  { id: 'celero-gt', name: 'Celero GT', styles: ['teku', 'apex'], door: 'Door L', moving: ['KeyM', 'Active wing', 'KeyJ', 'Engine hatch'], ports: 2, rival: 'hollowback' },
  { id: 'chicane', name: 'Chicane', styles: ['team', 'sakura'], door: 'Door_L', moving: ['KeyM', 'Wing', 'KeyJ', 'Bonnet'], ports: 2, rival: 'celero-gt' },
  // Eight level pipes through the sills.
  { id: 'hollowback', name: 'Hollowback', styles: ['pulse', 'rally'], door: 'Door_L', moving: ['KeyM', 'Wing', 'KeyJ', 'Bonnet'], ports: 8, sideExhaust: true, rise: -.05, rival: 'chicane' },
  { id: 'porsche-917-rsai', name: 'Porsche 917-RS AI', styles: ['gulf', 'hippie'], door: 'Canopy', moving: ['KeyM', 'Wing', 'KeyJ', 'Intake_L'], ports: 2, rival: 'power-rage' },
  { id: 'power-rage', name: 'Power Rage', styles: ['pulse', 'carbon'], door: 'Door_L', moving: ['KeyM', 'Wing', 'KeyJ', 'Bonnet'], ports: 2, rival: 'porsche-917-rsai' },
];

export default async function acceleracersImport(game, { phase, cars } = {}) {
  const checkedCars = cars ? fleet.filter(entry => cars.split(',').includes(entry.id)) : phase === 'controls' ? fleet.slice(0, 1) : fleet;
  assert.ok(checkedCars.length, 'Select at least one car');
  const wait = async (expression, label) => {
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
      const result = await game.evaluate(expression);
      if (result) return result;
      await game.sleep(100);
    }
    throw Error(label);
  };
  const carScene = (name, code) => `(() => {
    const { scene, renderer } = window.__rossoDebug.three();
    let car;
    scene.traverseVisible(node => {
      if (!car && node.userData.originalVehicleSurface && node.name.includes(${JSON.stringify(name)})) car = node;
    });
    if (car) { ${code} }
  })()`;
  const click = selector => game.evaluate(`document.querySelector(${JSON.stringify(selector)})?.click()`);
  const select = (selector, value) => game.evaluate(`(() => {
    const select = document.querySelector(${JSON.stringify(selector)});
    select.value = ${JSON.stringify(value)};
    if (!select.value) throw Error('Option unavailable');
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  const model = '[data-showroom="model"]';
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);

  if (phase !== 'race') {
    await game.debug('menus', 'mode');
    const garage = '[data-mode="garage"]';
    for (let step = 0; step < 7 && !(await game.evaluate(`document.querySelector('${garage}')?.classList.contains('selected')`)); step++) {
      await click(garage);
      await game.sleep(150);
    }
    await wait(`document.querySelector('${garage}')?.classList.contains('selected')`, 'Select Garage');
    await click(garage);
    await wait('!document.querySelector("#garage-showroom").hidden', 'Garage');
    for (const entry of checkedCars) {
      const start = performance.now();
      await select(model, entry.id);
      await wait(carScene(entry.name, `return ['FL','FR','RL','RR'].every(corner =>
        car.getObjectByName('Hub_' + corner) && car.getObjectByName('Wheel_' + corner));`), entry.id + ' wheel mounts');
      const firstFrameMs = Math.round(performance.now() - start);
      await click('[data-showroom-tab="setup"]');
      assert.equal(await game.evaluate(`document.querySelectorAll('[data-showroom-skin]').length`), 3);
      for (let i = 0; i < entry.styles.length; i++) {
        await click(`[data-showroom-skin="${entry.styles[i]}"]`);
        await wait(carScene(entry.name, `return !!car.getObjectByName('Axles_${entry.styles[i]}');`), entry.id + ' skin wheels');
      }
      await click('[data-showroom-tab="parts"]');
      const door = carScene(entry.name, `return car.getObjectByName('${entry.door}')?.quaternion.toArray();`);
      const before = await wait(door, entry.id + ' door');
      await game.press('KeyH');
      await wait(`(${door})?.some((n, i) => Math.abs(n - ${JSON.stringify(before)}[i]) > .055)`, entry.id + ' articulation');
      for (let i = 0; i < (entry.moving?.length ?? 0); i += 2) {
        const [key, node] = entry.moving.slice(i, i + 2);
        const part = carScene(entry.name, `const moving = car.getObjectByName('${node}');
          return moving && [...moving.quaternion.toArray(), ...moving.position.toArray()];`);
        const original = await wait(part, entry.id + ' moving part');
        await game.press(key);
        await wait(`(${part})?.some((n, i) => Math.abs(n - ${JSON.stringify(original)}[i]) > .025)`, entry.id + ' moving part control');
        await game.press(key);
      }
      if (entry.id === 'anthracite' || entry.id === 'bone-shaker') {
        await game.evaluate(`Object.defineProperty(navigator, 'getGamepads', {
          configurable: true,
          value: () => [{ index: 0, id: 'Test Controller', mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
            buttons: Array.from({ length: 17 }, (_, index) => ({
              pressed: !!window.closeImportCanopy && [10, 14].includes(index),
              value: Number(!!window.closeImportCanopy && [10, 14].includes(index)),
            })) }],
        })`);
        await game.sleep(250);
        await game.evaluate('window.closeImportCanopy = true');
        await wait(`(${door})?.every((n, i) => Math.abs(n - ${JSON.stringify(before)}[i]) < .015)`, 'L3 + right closes the canopy');
        await game.evaluate('delete navigator.getGamepads');
      }
      if (entry.id === 'bassline') {
        await game.press('Digit0');
        await wait("window.__rossoCoast.audio()?.soundstage === 'bassline-radio-apex'", 'Bassline Apex music');
        await game.press('Digit0');
        await wait('window.__rossoCoast.audio()?.soundstage === null', 'Bassline music stops');
      }
      const geometry = await game.evaluate(carScene(entry.name, `let meshes = 0, triangles = 0;
        car.traverseVisible(node => { if (!node.isMesh) return; meshes++; const { geometry } = node;
          triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3; });
        return { uploaded: renderer.info.memory.geometries, meshes, triangles };`));
      await game.shot(entry.id + '-garage');
      console.log(JSON.stringify({ garage: entry.id, firstFrameMs, geometry }));
    }
    await game.press('Escape');
    if (phase === 'garage') return;
  }

  // The heaviest case: Ultra, whatever the game's default quality is.
  await withStorage(game, { 'rosso-quality': 'ultra' });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  for (const [index, entry] of checkedCars.entries()) {
    const rule = index % 2 ? 'race4' : 'grid';
    await game.debug('studioSetup', 1920, 'manual', 0);
    await game.debug('battle', { rival: entry.rival, rule, car: entry.id, course: 'free' });
    await waitForRaceStart(game, { skipVersus: true });
    await game.debug('teleport', 560, 125, 3, 0);
    const wheel = carScene(entry.name, "return [car.getObjectByName('Wheel_RR').rotation.z];");
    const angle = await wait(wheel, entry.id + ' race wheels');
    await wait(`Math.abs((${wheel})?.[0] - ${angle[0]}) > .15`, entry.id + ' wheel rotation');
    const beam = "window.__rossoDebug.three().scene.getObjectByName('player-headlight').intensity";
    if (!(await game.evaluate(beam))) await game.press('KeyF');
    await wait(`(${beam}) > 0`, entry.id + ' headlight');
    const flame = "car.parent.parent.getObjectByName('exhaust-flames')";
    const outlets = await wait(carScene(entry.name, `return ${flame}?.children.filter(port => port.visible)
      .map(port => ({ point: port.position.toArray(), axis: port.position.clone().set(0,0,-1).applyQuaternion(port.quaternion).toArray() }));`), entry.id + ' ports');
    assert.equal(outlets.length, entry.ports);
    if (entry.sideExhaust) {
      assert.ok(outlets.every(({ point: [x, y], axis: [dx, dy] }) => Math.abs(x) > .8 && y > .18 && x * dx > 0 && dy > (entry.rise ?? .15)), entry.id);
    } else assert.ok(outlets.every(({ point: [, y, z] }) => y > .15 && z < -1.9), entry.id);
    await game.evaluate(carScene(entry.name, `
      const flame = ${flame};
      const end = performance.now() + 8000;
      window.importFlame = false;
      function observe() {
        window.importFlame ||= flame.visible;
        if (!window.importFlame && performance.now() < end) requestAnimationFrame(observe);
      }
      requestAnimationFrame(observe);
    `));
    await game.press('KeyE');
    await wait('window.importFlame', entry.id + ' shift flame');
    await game.debug('railHit', .85);
    await game.waitFor(state => Math.abs(state.renderer.body.jolt.roll) + Math.abs(state.renderer.body.jolt.pitch) > .002, 6000);
    const state = await game.getState();
    assert.equal(state.renderer.wheels.player, 4);
    assert.equal(state.load.quality, 'ultra');
    const audio = await game.evaluate('window.__rossoCoast.audio()');
    assert.ok(audio.engines.player.recordings.every(id => id.startsWith('proc-' + entry.id)));
    assert.equal(audio.engines.player.recordings.length, 3);
    await game.shot(entry.id + '-race');
    console.log(JSON.stringify({ race: entry.id, rule, fps: await game.fps(1800), memory: state.renderer.memory }));
    if (phase === 'controls' || entry.sideExhaust) {
      const currentModel = carScene(entry.name, 'return car.uuid;');
      const uuid = await game.evaluate(currentModel);
      await game.press('Escape');
      await game.waitFor(state => state.mode === 'paused');
      await game.press('KeyR');
      await waitForRaceStart(game, { skipVersus: true });
      assert.equal(await game.evaluate(currentModel), uuid, 'Restart reuses the mounted car');
    }
  }
}
