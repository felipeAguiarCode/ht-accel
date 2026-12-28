// Headless Chrome driven over the DevTools protocol: the game as a player meets it, in the background, without a window
// (R215). Since R350 (the user's choice) it plays its sound on the PC's output; `mute: true` (run.mjs --mute) silences
// it as before. No dependencies: Node 22+ has fetch and WebSocket built in.
//
//   import { openGame, startRace } from './driver.mjs';
//   const game = await openGame({ outDir, url: 'http://localhost:8093/?debug' });
//   await startRace(game, { circuit: 'miami' });
//   await game.debug('teleport', 7900, 160, 3, 0);
//   await game.shot('brickell');
//   await game.close();
//
// `?debug` in the URL exposes window.__rossoDebug (teleport, view, finish, skipLoading, sky, battle…); window.__rossoCoast
// always exposes getState() (mode, distance, speed, frames, renderer stats, assetsReady…).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const DEFAULT_URL = 'http://localhost:8093/?debug';
const CHROMES = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
/** Shader-compiler chatter of ANGLE's D3D backend: not errors of the game. */
export const CONSOLE_NOISE = /X4122|X4008|X3595|Program Info Log/;

const KEYS = {
  Enter: ['Enter', 13], Escape: ['Escape', 27], Space: [' ', 32], Backspace: ['Backspace', 8], Delete: ['Delete', 46], Tab: ['Tab', 9],
  ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39],
  ShiftLeft: ['Shift', 16], ShiftRight: ['Shift', 16],
  BracketLeft: ['[', 219], BracketRight: [']', 221], Semicolon: [';', 186],
};
for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') KEYS[`Key${letter}`] = [letter.toLowerCase(), letter.charCodeAt(0)];
for (const digit of '0123456789') KEYS[`Digit${digit}`] = [digit, digit.charCodeAt(0)];
// R346: the numpad digits (the coin key is 1 on the top row or the numpad).
for (const digit of '0123456789') KEYS[`Numpad${digit}`] = [digit, 96 + Number(digit)];

export const sleep = ms => new Promise(done => setTimeout(done, ms));

/** Open the game in a new headless Chrome (its own profile under outDir; with sound since R350, `mute` silences it). */
export async function openGame({ url = DEFAULT_URL, outDir, width = 1280, height = 720, port = 9300 + Math.floor(Math.random() * 600), chrome, mute = false } = {}) {
  if (!outDir) throw new Error('openGame needs an outDir (screenshots and the Chrome profile go there)');
  mkdirSync(outDir, { recursive: true });
  const executable = chrome ?? CHROMES.find(path => existsSync(path));
  if (!executable) throw new Error('Chrome not found: set CHROME to its executable');
  const browser = spawn(executable, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${resolve(outDir, 'profile')}`,
    `--window-size=${width},${height}`, ...(mute ? ['--mute-audio'] : []), '--autoplay-policy=no-user-gesture-required',
    '--no-first-run', '--no-default-browser-check', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', 'about:blank',
  ], { stdio: 'ignore' });
  let version;
  for (let i = 0; i < 200 && !version; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
  }
  if (!version) { browser.kill(); throw new Error('Chrome did not start'); }

  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise(done => ws.addEventListener('open', done, { once: true }));
  let nextId = 1;
  let sessionId;
  const pending = new Map();
  const logs = [];
  /** Other protocol events (Tracing.dataCollected…), for scenarios that listen (game.listen). */
  const listeners = new Set();
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve: ok, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error))); else ok(message.result);
    } else if (message.method === 'Runtime.consoleAPICalled') {
      logs.push({ level: message.params.type, text: message.params.args.map(arg => arg.value ?? arg.description ?? '').join(' ') });
    } else if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      logs.push({ level: 'exception', text: details.exception?.description ?? details.text });
    } else if (message.method === 'Log.entryAdded') {
      // The address of a resource that failed to load (R357: a bare "404" says nothing about which file).
      const { entry } = message.params;
      logs.push({ level: entry.level, text: entry.url ? `${entry.text} (${entry.url})` : entry.text });
    }
    if (message.method) for (const listener of listeners) listener(message);
  });
  const call = (method, params, session) => new Promise((ok, reject) => {
    const id = nextId++;
    pending.set(id, { resolve: ok, reject });
    ws.send(JSON.stringify({ id, method, params, ...(session ? { sessionId: session } : {}) }));
  });
  const send = (method, params = {}) => call(method, params, sessionId);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
  for (const domain of ['Runtime', 'Log', 'Page']) await send(`${domain}.enable`);
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const evaluate = async expression => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const key = (type, code) => {
    const [name, keyCode] = KEYS[code] ?? (() => { throw new Error(`unknown key ${code}`); })();
    return send('Input.dispatchKeyEvent', { type, code, key: name, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  };
  const game = {
    url, outDir, width, height, logs, send, evaluate, sleep,
    /** The headless Chrome's process id (the bench tells its GPU use apart from other programs', R293). */
    pid: browser.pid,
    /** A protocol call to the browser itself, not the page (Tracing, R293). */
    sendBrowser: (method, params = {}) => call(method, params, null),
    /** Listen to protocol events; returns a function that stops listening. */
    listen(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    /** Load a URL (default: the game's) and wait for the page. */
    async navigate(target = url) { await send('Page.navigate', { url: target }); await sleep(800); },
    getState: () => evaluate('window.__rossoCoast && window.__rossoCoast.getState()'),
    /** Poll getState() until `predicate(state)` holds. */
    async waitFor(predicate, timeout = 30000) {
      const start = Date.now();
      while (Date.now() - start < timeout) { const state = await game.getState(); if (state && predicate(state)) return state; await sleep(100); }
      throw new Error(`timeout waiting for the game state (${timeout} ms)`);
    },
    /** Call window.__rossoDebug.<method>(...args) (needs ?debug). */
    debug: (method, ...args) => evaluate(`window.__rossoDebug.${method}(${args.map(arg => JSON.stringify(arg) ?? 'undefined').join(', ')})`),
    /** The menu screen shown (title, mode, track, course, car, setup…). */
    screen: () => evaluate(`document.getElementById('garage')?.dataset.screen ?? null`),
    down: code => key('keyDown', code),
    up: code => key('keyUp', code),
    async tap(code, ms = 70) { await key('keyDown', code); await sleep(ms); await key('keyUp', code); },
    async press(code, wait = 260) { await game.tap(code); await sleep(wait); },
    /** Screenshot to outDir/<name>.jpg (or .png with { png: true }). */
    async shot(name, { png = false, quality = 84 } = {}) {
      const { data } = await send('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality });
      const file = join(outDir, `${name}.${png ? 'png' : 'jpg'}`);
      writeFileSync(file, Buffer.from(data, 'base64'));
      return file;
    },
    /** Frames per second over `ms`, from the game's own frame counter. */
    async fps(ms = 2500) {
      const a = await game.getState();
      const t0 = Date.now();
      await sleep(ms);
      const b = await game.getState();
      return +((b.frames - a.frames) / ((Date.now() - t0) / 1000)).toFixed(1);
    },
    /** Every console line ({ level, text }), the shader compiler's included (R292). */
    logs: () => logs,
    /** Console errors and exceptions, without the known driver noise. */
    errors: () => logs.filter(entry => /^(error|exception)$/.test(entry.level) && !CONSOLE_NOISE.test(entry.text)),
    /**
     * Closes Chrome and, unless `keepProfile`, deletes its profile folder (30–50 MB a run: 319 runs filled the disk
     * in R292). Chrome holds its files for a moment after it is killed, so the delete waits for it and retries.
     */
    async close({ keepProfile = false } = {}) {
      try { ws.close(); } catch { /* already closed */ }
      const exited = new Promise(done => { if (browser.exitCode !== null) done(); else browser.once('exit', done); });
      browser.kill();
      if (keepProfile) return;
      await Promise.race([exited, sleep(3000)]);
      for (let attempt = 0; attempt < 10; attempt++) {
        try { rmSync(resolve(outDir, 'profile'), { recursive: true, force: true }); return; } catch { await sleep(300); }
      }
    },
  };
  await game.navigate(url);
  return game;
}

/** Set localStorage keys (strings) and reload, so the game starts with them. */
export async function withStorage(game, entries) {
  const lines = Object.entries(entries).map(([key, value]) => `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(String(value))});`).join(' ');
  await game.evaluate(`${lines} true`);
  await game.navigate();
}

/** Skip any duel presentation that this mode still has before the countdown. */
export async function waitForRaceStart(game) {
  let state = await game.waitFor(s => !s.loading && ['arrival', 'versus', 'countdown', 'race'].includes(s.mode), 90000);
  if (state.mode === 'arrival') {
    await game.debug('battleSkipArrival');
    state = await game.waitFor(s => ['versus', 'countdown', 'race'].includes(s.mode), 90000);
  }
  if (state.mode === 'versus') {
    await game.debug('battleSkipVersus');
    state = await game.waitFor(s => ['countdown', 'race'].includes(s.mode), 90000);
  }
  if (state.mode === 'countdown') {
    await game.debug('auditStart');
    state = await game.waitFor(s => s.mode === 'race', 90000);
  }
  return state;
}

/**
 * From the title to a race on `circuit` (free run by default): insert a coin, confirm through the menus to the setup,
 * confirm the transmission, skip the loading screen (tests only) and wait for the green light.
 */
export async function startRace(game, { circuit = 'forja-solar', course = 'free', gameType = 'challenge', driver = 'TESTE', extra = {} } = {}) {
  await game.sleep(1000);
  await withStorage(game, { 'rosso-circuit': circuit, 'rosso-course': course, 'rosso-driver-name': driver, 'rosso-game-type': gameType, ...extra });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.sleep(2500);
  await game.press('Enter', 900);
  await game.press('Enter', 1800);
  // By the clock, not by key count: the car screen ignores ENTER until its model is loaded, slow on a busy machine.
  for (const until = Date.now() + 75000; Date.now() < until;) {
    const screen = await game.screen();
    if (screen === 'setup') break;
    if (screen === 'variant') {
      await game.evaluate("document.querySelector('[data-variant-next]')?.click()");
      await game.sleep(1200);
      continue;
    }
    await game.press('Enter', 2200);
  }
  if (await game.screen() !== 'setup') throw new Error(`did not reach the setup screen (at ${await game.screen()})`);
  await game.press('Enter', 100);
  for (let i = 0; i < 300; i++) {
    const state = await game.getState();
    if (state.mode === 'countdown' || state.mode === 'race') break;
    if (state.loading) await game.debug('skipLoading');
    await game.sleep(200);
  }
  // Counts from the countdown mode, which already runs under the loading screen: long enough for a busy machine.
  return game.waitFor(state => state.mode === 'race', 75000);
}

/** Move both cars in the same animation frame so a photographic stop cannot end a point-to-point duel. */
export async function placeForPhoto(game, distance, speed = 0, gear = 1, lateral = 0) {
  const args = [distance, speed, gear, lateral].map(Number);
  await game.evaluate(`window.__rossoDebug.teleport(...${JSON.stringify(args)}); window.__rossoDebug.setGap(-35)`);
}

/**
 * Text clipped by its box: every element with its own text under `rootSelector` whose text runs past `boxSelector`
 * (default: the root) or overflows its own scroll box. Use it on any screen that shows names (R285: the magazine name
 * cut on the cover). Measured untransformed: pass `untilt` selectors to drop their transforms first. Text wholly
 * outside the box (a carousel's far cards), hidden or transparent text, and anything under the `ignore` selectors
 * (decorative text that bleeds off the edge on purpose) is skipped.
 */
export async function clippedText(game, rootSelector, { boxSelector, untilt = [], ignore = [] } = {}) {
  return game.evaluate(`(async () => {
    for (const sel of ${JSON.stringify(untilt)}) for (const el of document.querySelectorAll(sel)) { el.style.animation = 'none'; el.style.transform = 'none'; }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const root = document.querySelector(${JSON.stringify(rootSelector)});
    if (!root) return ['missing ' + ${JSON.stringify(rootSelector)}];
    const box = (document.querySelector(${JSON.stringify(boxSelector ?? rootSelector)}) ?? root).getBoundingClientRect();
    const out = [];
    const ignore = ${JSON.stringify(ignore)};
    for (const el of root.querySelectorAll('*')) {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      // Decorative text that bleeds off the edge on purpose, and text nobody sees (hidden, transparent).
      if (ignore.some(sel => el.closest(sel))) continue;
      if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      // Wholly outside the box: off screen (a carousel's far cards), not cut.
      if (r.right <= box.left || r.left >= box.right || r.width === 0) continue;
      const cut = [];
      // Left/right only: line boxes stick out above and below the letters by the font's metrics.
      if (r.left < box.left - 0.5) cut.push('left ' + (box.left - r.left).toFixed(1) + 'px');
      if (r.right > box.right + 0.5) cut.push('right ' + (r.right - box.right).toFixed(1) + 'px');
      const style = getComputedStyle(el);
      if (style.overflow !== 'visible' && el.scrollWidth > el.clientWidth + 1) cut.push('scroll ' + el.scrollWidth + '>' + el.clientWidth);
      if (cut.length) out.push((el.className || el.tagName) + ' "' + el.textContent.trim().slice(0, 40) + '" ' + cut.join(' '));
    }
    return out;
  })()`);
}
