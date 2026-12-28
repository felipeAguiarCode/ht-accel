// garage-wait (R411): how long a player waits for a car. Opens the game in a cold profile, goes to the car select as
// soon as the title takes ENTER, then steps through every car, and prints for each one the time from the key to the
// car on the turntable and the worst frame of the change.
// options: --cars=12 (how many changes) --race=true (then a race and back to the menus, and the same again)
//          --pause=700 (ms on each car) --shots=true (a picture of the first moments, every 250 ms) --rounds=2
//          --fresh=true (every shader made unique: the driver has never seen it, as on a first visit; repeatable)
const WATCH = `(() => {
  const seen = window.__wait = { frames: [], last: performance.now() };
  const step = now => {
    const garage = window.__rossoDebug?.garageCars?.();
    seen.frames.push([now, now - seen.last, garage?.shown ?? null]);
    seen.last = now;
    if (seen.frames.length > 4000) seen.frames.splice(0, 2000);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
})()`;

// Chrome's profile is new on each run, but the graphics driver keeps its own cache for the whole machine.
const FRESH = `(() => {
  const gl = WebGL2RenderingContext.prototype, source = gl.shaderSource, seed = (Math.random() * 1e6 + 1e4).toFixed(3);
  gl.shaderSource = function (shader, text) {
    if (/gl_FragColor|pc_fragColor/.test(text)) text = text.replace(/void main\\(\\)\\s*\\{/, head => head + ' if (gl_FragCoord.x < -' + seed + ') discard; ');
    return source.call(this, shader, text);
  };
})()`;

export default async function garageWait(game, { cars = 12, race = false, pause = 700, shots = false, rounds = 2, fresh = false } = {}) {
  if (fresh) await game.send('Page.addScriptToEvaluateOnNewDocument', { source: FRESH });
  await game.navigate();
  if (shots) for (let i = 0; i < 14; i++) { await game.shot(`boot-${String(i).padStart(2, '0')}`); await game.sleep(250); }
  await game.waitFor(state => state.assetsReady, 120000);
  const title = await game.evaluate('Math.round(performance.now())');
  await game.evaluate(WATCH);
  await game.debug('panel', false);

  const memory = async label => {
    const state = await game.getState();
    const heap = await game.evaluate('Math.round(performance.memory.usedJSHeapSize / 1048576)');
    const held = await game.debug('garageCars');
    console.log(label, JSON.stringify({ geometries: state.renderer.memory.geometries, textures: state.renderer.memory.textures, programs: state.renderer.programs, heapMB: heap, held: held.loaded.length }));
  };
  // From the action to the first frame with that car on the turntable, in the page's own clock.
  const wait = async (action, limit = 30000) => game.evaluate(`(async () => {
    const seen = window.__wait, from = performance.now();
    ${action};
    let id;
    while (performance.now() - from < ${limit}) {
      await new Promise(done => requestAnimationFrame(done));
      id = JSON.parse(JSON.stringify(localStorage.getItem('rosso-procedural-car')));
      const last = seen.frames.at(-1);
      if (last && last[0] > from && last[2] && (!id || last[2] === id)) break;
    }
    const shown = performance.now();
    await new Promise(done => setTimeout(done, 350));
    const after = seen.frames.filter(([at]) => at > from);
    return { car: seen.frames.at(-1)[2], ms: Math.round(shown - from), worstFrame: Math.round(Math.max(...after.map(([, dt]) => dt))) };
  })()`);

  const round = async label => {
    const first = await wait(`window.__rossoDebug.menus('car')`);
    console.log(label, 'first car', JSON.stringify(first));
    await game.shot(`${label}-first`);
    const list = [];
    for (let i = 0; i < Number(cars); i++) {
      await game.sleep(Number(pause));
      list.push(await wait(`document.querySelector('[data-strip="1"]').click()`));
      console.log(label, JSON.stringify(list.at(-1)));
    }
    const ms = list.map(item => item.ms).sort((a, b) => a - b);
    console.log('RESULT', label, JSON.stringify({ first: first.ms, median: ms[ms.length >> 1], worst: ms.at(-1), worstFrame: Math.max(first.worstFrame, ...list.map(item => item.worstFrame)) }));
    await memory(label);
  };

  console.log('RESULT title', JSON.stringify({ readyMs: title }));
  await memory('title');
  await round('cold');
  if (Number(rounds) > 1) await round('again');
  if (race) {
    await game.debug('race', { circuit: 'forja-solar', game: 'race', course: 'free' });
    for (let i = 0; i < 300 && !(await game.debug('skipLoading')); i++) await game.sleep(200);
    await game.sleep(3000);
    await memory('race');
    await game.debug('menus', 'mode');
    await game.sleep(1500);
    await round('after-race');
  }
}
