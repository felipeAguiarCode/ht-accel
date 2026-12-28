import assert from 'node:assert/strict';
import { withStorage } from '../driver.mjs';

// Exercise an atlas car and a car with separate brake lenses from the driver's chase camera.
export default async function rearLamps(game, { cars = 'fiat-uno,volkswagen-fusca' }) {
  await withStorage(game, { 'rosso-quality': 'low', 'rosso-load-low': '3' });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  const snapshot = () => game.evaluate(`(() => {
    const scene = window.__rossoDebug.three().scene;
    const lamps = [], brakes = new Map();
    scene.traverseVisible(obj => {
      if (obj.name === 'rear-lamp-right' || obj.name === 'rear-lamp-left') {
        lamps.push({ name: obj.name, parent: obj.parent.name, x: obj.position.x, z: obj.position.z, opacity: obj.material.opacity });
        obj.parent.traverse(part => {
          for (const mat of [].concat(part.material ?? [])) {
            if (mat.userData.brakeLens) brakes.set(mat.uuid, mat.emissiveIntensity);
          }
        });
      }
    });
    return { lamps, brakes: [...brakes.values()] };
  })()`);
  for (const car of cars.split(',')) {
    await game.debug('menus', 'mode');
    await game.debug('race', { car, circuit: 'coast', course: 'free' });
    const deadline = Date.now() + 90000;
    while ((await game.getState()).mode !== 'race') {
      assert.ok(Date.now() < deadline, car + ' loading');
      await game.debug('skipLoading'); await game.debug('auditStart'); await game.sleep(120);
    }
    for (const time of ['day']) {
      await game.debug('teleport', 560, 90, 3, 0);
      const lightDeadline = Date.now() + 15000;
      let running;
      do {
        await game.sleep(120);
        running = await snapshot();
      } while (Date.now() < lightDeadline && !running.lamps.every(s => time === 'day' ? s.opacity < .35 : s.opacity > .6));
      assert.equal(running.lamps.length, 2, car);
      if (['fiat-uno', 'volkswagen-fusca', 'toyota-mr2', 'pagani-zonda', 'ferrari-166mm', 'ferrari-laferrari', 'toyota-trueno-zenki', 'chrysler-saratoga',
        'dodge-viper-gts', 'mitsubishi-lancer-evo-vii', 'mazda-rx7-veilside', 'honda-integra-sj', 'honda-s2000',
        'nissan-silvia-s15', 'subaru-impreza-gdb', 'ford-gt', 'toyota-2000gt', 'toyota-celica-supra',
        'nissan-350z', 'nissan-370z', 'mitsubishi-lancer-evo-x', 'bmw-m3-e92', 'mercedes-sls-amg'].includes(car)) assert.ok(running.brakes.length, car + ' emissive lenses');
      assert.ok(running.lamps.every(s => s.parent === 'sprung-body' && s.z < -1 && s.opacity > 0.12), JSON.stringify(running));
      assert.ok(running.lamps.every(s => time === 'day' ? s.opacity < .35 : s.opacity > .6), car + ' ambient ' + time);
      assert.ok(running.lamps[0].x * running.lamps[1].x < 0);
      await game.shot(car + '-' + time + '-posicao');
      await game.down('KeyS');
      try {
        const limit = Date.now() + 5000;
        let braking;
        do {
          await game.sleep(60);
          braking = await snapshot();
        } while (Date.now() < limit && braking.lamps[0]?.opacity < running.lamps[0].opacity + .14);
        assert.ok(braking.lamps.every((s, i) => s.opacity > running.lamps[i].opacity + .14), car + ' ' + time);
        assert.ok(braking.brakes.every((n, i) => n > running.brakes[i]), car + ' brake emission');
        console.log(car, time, 'rear opacity', running.lamps[0].opacity.toFixed(2), braking.lamps[0].opacity.toFixed(2), 'emissive materials', braking.brakes.length);
        await game.shot(car + '-' + time + '-freio');
      } finally { await game.up('KeyS'); }
    }
  }
}
