// body-reuse (R413): a rival drives the body the garage built, and the garage takes it back after the race. For every
// car and skin: a body that went through another skin, night, braking, steering and turned wheels is given back,
// borrowed again and compared, part by part and both at idle, with one built that moment: places, what is shown, materials, textures and
// vertices. Also: every texture whose canvas went back to the browser is drawn again and is the same picture.
// options: --cars=anthracite,rivited (default: all twelve)
import assert from 'node:assert/strict';

export default async function bodyReuse(game, { cars = '' } = {}) {
  await game.waitFor(state => state.assetsReady, 110000);
  // The whole garage built.
  for (let i = 0; i < 80 && (await game.debug('garageCars')).built < 12; i++) await game.sleep(500);
  const ids = String(cars) ? String(cars).split(',') : (await game.debug('garageCars')).loaded;
  let bodies = 0, redrawn = 0;
  const wrong = [];
  for (const id of ids) {
    // The player's car is never lent: somebody else's turn.
    await game.debug('selectCar', id === 'rivited' ? 'anthracite' : 'rivited');
    await game.debug('menus', 'car');
    await game.sleep(600);
    const report = await game.evaluate(`(async () => {
      const id = ${JSON.stringify(id)}, debug = window.__rossoDebug, skins = debug.carSkins(id), out = { skins: skins.length, borrowed: 0, redrawn: 0, rows: 0, wrong: [] };
      const round = value => typeof value === 'number' ? Math.round(value * 1e5) / 1e5 + 0 : value;
      const list = array => Array.from(array, round).join(',');
      const materials = part => [part.material].flat().filter(Boolean).map(m => [m.type, m.name, m.color?.getHexString(), m.emissive?.getHexString(), round(m.emissiveIntensity), round(m.metalness), round(m.roughness), round(m.opacity), m.visible, m.transparent, round(m.clearcoat), round(m.iridescence), round(m.envMapIntensity),
        ...['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'bumpMap'].map(k => m[k] ? k + m[k].source.uuid.length + list(m[k].offset.toArray()) + list(m[k].repeat.toArray()) : '')].join('|')).join(' + ');
      // R422: a batch's material keeps the name and colours of the livery it was made for, and its buffers may hold parts
      // that are hidden now. Neither is drawn: every part's colours come from the batch's table (compared in drawn).
      const pictures = part => part.material.type + ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'bumpMap'].map(k => part.material[k] ? k + list(part.material[k].offset.toArray()) + list(part.material[k].repeat.toArray()) : '').join('|') + part.material.side + part.material.alphaTest;
      // What the table says of the parts in sight: colour, metalness, glow, roughness and varnish. Sorted, hidden rows left out.
      const drawn = model => {
        const tables = new Set(), rows = [];
        model.traverse(part => { if (part.userData.carBatch) tables.add(part.material.partTable); });
        for (const { image: { data, width, height } } of tables) for (let r = 0; r < height; r++) {
          const row = data.subarray(r * width * 4, (r + 1) * width * 4);
          if (row.subarray(0, 12).some(Boolean)) rows.push(Array.from(row.subarray(12), value => value.toFixed(3)).join(','));
        }
        return rows.sort();
      };
      const describe = model => { const rows = []; model.updateMatrixWorld(true); model.traverse(part => rows.push([part.type, part.name, part.visible, list(part.position.toArray()), list(part.quaternion.toArray()), list(part.scale.toArray()), list(part.matrixWorld.elements), part.castShadow, part.userData.carBatch ? pictures(part) : materials(part), part.geometry ? (part.userData.carBatch ? '' : part.geometry.getAttribute('position')?.count + '/' + part.geometry.index?.count + '/') + Object.keys(part.geometry.attributes).sort() : ''])); return rows; };
      for (const [k, skin] of skins.entries()) {
        const other = skins[(k + 1) % skins.length];
        const used = debug.rivalBody(id, other);
        if (used?.borrowed) out.borrowed++;
        const car = used.source;
        for (let i = 0; i < 40; i++) car.update(1 / 60, true, i > 10, 220, Math.sin(i / 7), 3000 + i * 90, 1);
        car.shell.position.y = -.03; car.shell.rotation.set(.02, 0, .04);
        used.model.traverse(part => { if (/^Wheel_/.test(part.name)) part.rotation.z = 2.2; });
        used.giveBack();
        const again = debug.rivalBody(id, skin), fresh = debug.rivalBody(id, skin, true);
        if (again?.borrowed) out.borrowed++;
        used.model.traverse(part => { if (/^Wheel_/.test(part.name)) part.rotation.z = 0; });
        // Both at idle, as the garage shows them: the gauges, the glow and the lamps follow the engine. What still moves
        // at idle (pulleys, fans, throttles and what hangs from them) is compared in everything but its place.
        const still = describe(fresh.model);
        for (const one of [again, fresh]) for (let i = 0; i < 240; i++) one.source.update(1 / 60, undefined, false, 0, 0, 900, 0);
        const a = describe(again.model), b = describe(fresh.model);
        const moving = b.map((row, i) => row[4] !== still[i][4] || row[3] !== still[i][3] || row[6] !== still[i][6]);
        if (a.length !== b.length) out.wrong.push(skin + ': ' + a.length + ' parts, ' + b.length + ' when new');
        const fields = ['type', 'name', 'visible', 'position', 'turn', 'scale', 'world', 'shadow', 'material', 'vertices'];
        for (let i = 0; i < Math.min(a.length, b.length); i++) a[i].forEach((value, f) => { if (value !== b[i][f] && !(moving[i] && [3, 4, 6].includes(f)) ) out.wrong.push(skin + ' ' + (b[i][1] || b[i][0]) + ' ' + fields[f] + ': ' + String(value).slice(0, 160) + ' / ' + String(b[i][f]).slice(0, 160)); });
        const c = drawn(again.model), d = drawn(fresh.model);
        out.rows += c.length;
        if (c.length !== d.length) out.wrong.push(skin + ' table: ' + c.length + ' parts in sight, ' + d.length + ' when new');
        else c.forEach((row, i) => { if (row !== d[i]) out.wrong.push(skin + ' table: ' + row + ' / ' + d[i]); });
        // The textures: the reused body's against the new one's, in the same order.
        const textures = model => { const set = new Set(); model.traverse(part => { for (const m of [part.material].flat().filter(Boolean)) for (const v of Object.values(m)) if (v?.isTexture && v.image instanceof HTMLCanvasElement) set.add(v); }); return [...set]; };
        const x = textures(again.model), y = textures(fresh.model);
        if (x.length !== y.length) out.wrong.push(skin + ': ' + x.length + ' textures, ' + y.length + ' when new');
        for (let i = 0; i < Math.min(x.length, y.length); i++) {
          const one = x[i].image, two = y[i].image;
          if (one.width !== two.width || one.height !== two.height) { out.wrong.push(skin + ' texture ' + i + ' size'); continue; }
          const p = document.createElement('canvas'); p.width = Math.min(256, one.width); p.height = Math.min(256, one.height);
          const c = p.getContext('2d', { willReadFrequently: true });
          const read = image => { c.clearRect(0, 0, p.width, p.height); c.drawImage(image, 0, 0, p.width, p.height); return c.getImageData(0, 0, p.width, p.height).data; };
          const d = read(one), e = read(two); let far = 0;
          for (let j = 0; j < d.length; j++) if (Math.abs(d[j] - e[j]) > 12) far++;
          out.redrawn++;
          if (far > d.length * .002) out.wrong.push(skin + ' texture ' + i + ' ' + one.width + 'x' + one.height + ': ' + (100 * far / d.length).toFixed(2) + '% of it differs');
        }
        again.giveBack(); fresh.giveBack();
        await new Promise(done => setTimeout(done, 0));
      }
      return out;
    })()`);
    bodies += report.skins;
    redrawn += report.redrawn;
    if (report.borrowed !== report.skins * 2) report.wrong.push(`borrowed ${report.borrowed} of ${report.skins * 2}`);
    console.log(id.padEnd(18), `${report.skins} skins, ${report.borrowed} borrowed, ${report.redrawn} textures, ${report.rows} batched parts`, report.wrong.length ? 'WRONG' : 'same');
    for (const line of report.wrong.slice(0, 12)) console.log('   ', line);
    wrong.push(...report.wrong.map(line => `${id} ${line}`));
  }
  const garage = await game.debug('garageCars');
  console.log('RESULT', JSON.stringify({ cars: ids.length, bodies, textures: redrawn, wrong: wrong.length, built: garage.built }));
  assert.equal(wrong.length, 0, wrong[0]);
}
