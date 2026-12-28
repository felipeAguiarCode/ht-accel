// paint-shots (R420): the paint of every car in the garage's light, on one or two builds, and what each body is painted
// with. Files: <car>.jpg in the output folder (<car>-other.jpg for the second build), and paint.json.
//
// options: --cars=anthracite,rivited (default: all) --list (materials only, no pictures)
//          --angle=48 (between the lens and the nose, degrees: the turntable is stepped by hand until it gets there)
//          --against=http://localhost:<port>/?debug (another build, served on a port of its own)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export default async function paintShots(game, { cars = '', list = false, angle = '48', against } = {}) {
  const report = {};
  for (const url of against ? [game.url, against] : [game.url]) {
    const other = url === against ? '-other' : '';
    if (other) await game.navigate(url);
    await game.waitFor(state => state.assetsReady, 240000);
    await game.debug('panel', false);
    for (let i = 0; i < 80 && (await game.debug('garageCars')).loaded.length < 12; i++) await game.sleep(400);
    const ids = String(cars) ? String(cars).split(',') : (await game.debug('garageCars')).loaded;
    for (const id of ids) {
      await game.debug('selectCar', id);
      await game.debug('menus', 'car');
      for (let i = 0; i < 80 && (await game.debug('garageCars')).shown !== id; i++) await game.sleep(150);
      report[id + other] = await game.evaluate(`(() => {
        const { scene } = window.__rossoDebug.three(), rows = new Map();
        scene.traverseVisible(node => {
          for (const m of [node.material].flat()) if (m?.isMeshPhysicalMaterial && m.clearcoat > 0) {
            const row = rows.get(m) ?? { name: m.name, color: '#' + m.color.getHexString(), metalness: +m.metalness.toFixed(3), roughness: +m.roughness.toFixed(3),
              clearcoat: +m.clearcoat.toFixed(3), coatRoughness: +m.clearcoatRoughness.toFixed(3), clear: m.transparent || m.transmission > 0, parts: 0 };
            row.parts++; rows.set(m, row);
          }
        });
        return [...rows.values()];
      })()`);
      if (list) continue;
      await game.sleep(500);
      const picture = await game.evaluate(`(async () => {
        const { scene, camera, renderer } = window.__rossoDebug.three(), real = window.requestAnimationFrame.bind(window);
        let car = null, next = null;
        scene.traverseVisible(node => { if (node.isGroup && node.userData.size) car ??= node; });
        window.requestAnimationFrame = callback => { next = callback; return 1; };
        while (!next) await new Promise(done => setTimeout(done, 20));
        let now = performance.now(), last = NaN;
        const turned = () => {
          const m = car.matrixWorld.elements, x = camera.position.x - m[12], z = camera.position.z - m[14];
          return Math.atan2(x * m[10] - z * m[8], x * m[8] + z * m[10]) * 180 / Math.PI;
        };
        for (let i = 0; i < 1400; i++) {
          const call = next; next = null; now += 1000 / 60; call?.(now);
          const at = turned() - ${Number(angle)};
          if (i > 3 && Math.abs(at) < 20 && Math.sign(at) !== Math.sign(last)) break;
          last = at;
          if (i % 30 === 29) await new Promise(done => setTimeout(done, 0));
        }
        const { width, height } = renderer.domElement, canvas = Object.assign(document.createElement('canvas'), { width, height });
        canvas.getContext('2d', { alpha: false }).drawImage(renderer.domElement, 0, 0);
        window.requestAnimationFrame = real;
        if (next) real(next);
        return { angle: turned(), data: canvas.toDataURL('image/jpeg', .92).split(',')[1] };
      })()`);
      if (Math.abs(picture.angle - Number(angle)) > 3) console.log(id + other, 'was photographed at', picture.angle.toFixed(1) + '°');
      writeFileSync(join(game.outDir, id + other + '.jpg'), Buffer.from(picture.data, 'base64'));
    }
  }
  writeFileSync(join(game.outDir, 'paint.json'), JSON.stringify(report, null, 1));
  for (const [id, rows] of Object.entries(report)) console.log(id.padEnd(20), rows.filter(row => !row.clear).map(row => `${row.name || '?'} ${row.color} m${row.metalness} r${row.roughness} c${row.clearcoat}/${row.coatRoughness} ×${row.parts}`).join(' | '));
}
