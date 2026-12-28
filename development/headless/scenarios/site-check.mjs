// The published site, as a player finds it (R423, R424): the menus, the garage with every car and a start on every
// circuit, noting each file the page asked for that did not come. Works on any address, the public one included.
//
//   node development/headless/run.mjs site-check --mute --url=https://<user>.github.io/<repo>/?debug
//   options: --circuits=forja-solar,…  (default: the eight playable ones)  --cars=true (every car in the garage)
const CIRCUITS = 'forja-solar,reino-vulcao,reino-selva,reino-nuvens,reino-gelo,anel-ambar,pico-cobalto,volta-da-caldera';
const CLOSED = new Set(['anel-ambar', 'pico-cobalto', 'volta-da-caldera']);

export default async function siteCheck(game, { circuits = CIRCUITS, cars = true } = {}) {
  const missing = new Map(), urls = new Map();
  let bytes = 0;
  game.listen(message => {
    const { method, params } = message;
    if (method === 'Network.requestWillBeSent') urls.set(params.requestId, params.request.url);
    if (method === 'Network.responseReceived' && params.response.status >= 400) missing.set(params.response.url, params.response.status);
    // A cancelled request (the title video when the menu opens) is not a missing file.
    if (method === 'Network.loadingFailed' && !params.canceled && params.errorText !== 'net::ERR_ABORTED') missing.set(urls.get(params.requestId) ?? params.requestId, params.errorText);
    if (method === 'Network.loadingFinished') bytes += params.encodedDataLength;
  });
  await game.send('Network.enable');
  await game.navigate(game.url);
  const began = Date.now();
  await game.waitFor(state => state.assetsReady, 240000);
  console.log(`title ready in ${((Date.now() - began) / 1000).toFixed(1)} s, ${(bytes / 1e6).toFixed(1)} MB`);
  await game.debug('panel', false);
  await game.shot('title');
  for (const screen of ['mode', 'car', 'track', 'setup']) { await game.debug('menus', screen); await game.sleep(1200); await game.shot(`menu-${screen}`); }
  if (String(cars) !== 'false') {
    await game.debug('menus', 'car');
    for (let i = 0; i < 12; i++) { await game.press('ArrowRight'); await game.sleep(900); }
    await game.shot('garage');
  }
  for (const circuit of String(circuits).split(',')) {
    const start = Date.now();
    await game.debug('race', { game: CLOSED.has(circuit) ? 'grid' : 'race4', circuit, course: 'free' });
    await game.sleep(500);
    await game.waitFor(state => !state.loading && ['countdown', 'race'].includes(state.mode), 120000);
    // `left`: when the loading screen went away, in ms after the race was asked for.
    for (let i = 0; i < 100 && !(await game.debug('loadTimes'))?.left; i++) await game.sleep(200);
    const ready = (await game.debug('loadTimes'))?.left ?? Date.now() - start;
    await game.waitFor(state => state.mode === 'race', 60000);
    await game.down('KeyW');
    await game.sleep(4000);
    await game.up('KeyW');
    const state = await game.getState();
    await game.shot(`race-${circuit}`);
    console.log(`${circuit.padEnd(18)} starts after ${(ready / 1000).toFixed(1)} s, ${Math.round(state.speed)} km/h, ${state.renderer.calls} calls`);
    if (!(state.speed > 5)) throw new Error(`${circuit}: the car does not move`);
  }
  await game.debug('menus', 'mode');
  await game.sleep(1500);
  for (const [url, why] of missing) console.log('MISSING', why, url);
  console.log(`RESULT ${JSON.stringify({ requests: urls.size, megabytes: +(bytes / 1e6).toFixed(1), missing: missing.size })}`);
  if (missing.size) throw new Error(`${missing.size} files did not come`);
}
