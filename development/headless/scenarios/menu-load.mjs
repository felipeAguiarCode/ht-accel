// Inspect the actual requests while opening the title, garage and track selector in a cold profile.
// R411: the first loading screen already brings the menus' pictures, so opening a screen downloads none of them.
import assert from 'node:assert/strict';

export default async function menuLoad(game) {
  await game.waitFor(state => state.assetsReady, 90000);
  const assets = () => game.evaluate(`(() => {
    const resources = performance.getEntriesByType('resource');
    const paths = resources.map(entry => new URL(entry.name).pathname);
    return { elapsedMs: Math.round(performance.now()),
      bytes: resources.reduce((n,entry) => n+entry.encodedBodySize,0),
      vehicles: paths.filter(p=>/\\.glb$/.test(p)),
      photos: paths.filter(p=>p.includes('/assets/ui/circuits/')),
      portraits: paths.filter(p=>p.includes('/assets/ui/vehicles/')) };
  })()`);
  const frames = () => game.evaluate("window.__rossoDebug.three().renderer.info.render.frame");
  // The cars go on being prepared behind the title, each drawn once: the frames count from when they are done.
  let startFrame = await frames();
  for (let still = 0, waited = 0; still < 5000 && waited < 180000; waited += 500) {
    await game.sleep(500);
    const now = await frames();
    still = now === startFrame ? still + 500 : 0;
    startFrame = now;
  }
  console.log('cars prepared behind the title:', (await game.debug('garageCars')).built);
  const title = await assets();
  console.log('title', title);
  assert.equal(title.vehicles.length,0);
  // The skins' own pictures follow in the background, whatever the screen.
  const pictures = list => new Set([...list.photos, ...list.portraits].filter(path => !path.includes('/time/') && !path.includes('/skins/')));
  const ready = pictures(title);
  assert.ok(ready.size > 0, 'the pictures of the menus come with the first loading screen');
  await game.debug('panel', false);
  await game.debug('menus','track');
  await game.sleep(1300);
  assert.deepEqual([...pictures(await assets())].filter(path => !ready.has(path)), [], 'the track screen downloads nothing');
  for (const screen of ['mode', 'arcade', 'setup', 'options', 'controls']) {
    await game.debug('menus', screen);
    await game.sleep(180);
    assert.equal((await game.debug('titleCover')).covered, true, screen);
    if (screen === 'mode') {
      await game.evaluate("document.querySelector('.cab-selection-feature img').decode()");
      await game.shot(screen);
    }
  }
  assert.equal(await frames(), startFrame);
  assert.deepEqual((await assets()).vehicles, []);
  console.log('WebGL frames during menu navigation:', (await frames()) - startFrame);
  const showroom = () => game.evaluate(`(() => {
    const {scene} = window.__rossoDebug.three();
    const models = [];
    scene.traverseVisible(obj => {
      if (!obj.isGroup || !obj.userData.size) return;
      models.push({ name: obj.name.toUpperCase() });
    });
    return {models, turntable: scene.getObjectByName('turntable-studio').visible,
      parking: scene.getObjectByName('parking-studio').visible,
      angle: scene.getObjectByName('turntable-plate').rotation.z};
  })()`);
  async function waitModel(expected) {
    const until = Date.now() + 45000;
    let state;
    do {
      state = await showroom();
      if (state.models.length === 1 && state.models[0].name === expected) return state;
      await game.sleep(100);
    } while (Date.now() < until);
    assert.fail('Expected ' + expected + ' on stage, found ' + JSON.stringify(state));
  }
  const player = () => game.evaluate("document.querySelector('.cab-strip-card.selected').getAttribute('aria-label').split(' \u00b7 ')[0].toUpperCase()");
  await game.debug('menus','car');
  const firstCar = await player();
  const car = await waitModel(firstCar);
  assert.ok(car.turntable && !car.parking);
  assert.equal((await assets()).vehicles.length, 0, 'procedural showroom cars require no GLB download');
  await game.shot('garagem');
  assert.notEqual((await showroom()).angle, car.angle);
  await game.evaluate("document.querySelector('.cab-arrow.next[data-strip]').click()");
  const nextCar = await player();
  assert.notEqual(nextCar, firstCar);
  await waitModel(nextCar);
  await game.debug('menus', 'arcade');
  const after = await frames();
  await game.sleep(350);
  assert.equal(await frames(), after, 'leaving the showroom stops the 3D render loop');
  const loaded = (await assets()).vehicles;
  assert.deepEqual(loaded, []);
  console.log('Showrooms:', firstCar, nextCar, 'GLBs:', loaded);
}
