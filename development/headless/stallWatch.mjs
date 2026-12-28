// stallWatch (R411, R412): what holds the page. Both sources go in with Page.addScriptToEvaluateOnNewDocument, before
// the game is opened again.
//
// FRESH: every shader made unique. Chrome's profile is new on each run, but the graphics driver keeps its own cache for
// the whole machine: without this only the very first run behaves like a player's first visit.
export const FRESH = `(() => {
  const gl = WebGL2RenderingContext.prototype, source = gl.shaderSource, seed = (Math.random() * 1e6 + 1e4).toFixed(3);
  gl.shaderSource = function (shader, text) {
    if (/gl_FragColor|pc_fragColor|gl_FragDepth/.test(text)) text = text.replace(/void main\\(\\s*(void)?\\s*\\)\\s*\\{/, head => head + ' if (gl_FragCoord.x < -' + seed + ') discard; ');
    return source.call(this, shader, text);
  };
})()`;

// STALLS: every frame, with the script time inside it, the WebGL calls that blocked, the programs linked and the
// textures and buffers sent. `window.__stalls.long(ms, from)` lists the frames longer than `ms`.
export const STALLS = `(() => {
  const P = WebGL2RenderingContext.prototype, names = new WeakMap(), programs = new WeakMap();
  const fresh = () => ({ js: 0, linked: [], uploads: 0, uploadMs: 0, bytes: 0, slow: {}, decode: 0 });
  let now = fresh(), last = 0;
  const frames = [], events = [];
  const slow = (name, ms) => { now.slow[name] = (now.slow[name] ?? 0) + ms; };
  const wrap = (name, after) => { const real = P[name]; if (real) P[name] = function (...a) { const t = performance.now(); const r = real.apply(this, a); after(performance.now() - t, a, r); return r; }; };
  wrap('shaderSource', (ms, [shader, text]) => names.set(shader, (/#define SHADER_TYPE (.*)/.exec(text)?.[1] ?? '') + ' ' + (/#define SHADER_NAME (.*)/.exec(text)?.[1] ?? text.length)));
  wrap('attachShader', (ms, [program, shader]) => programs.set(program, names.get(shader)));
  wrap('linkProgram', (ms, [program]) => { now.linked.push(programs.get(program)); if (ms > 2) slow('link', ms); });
  for (const name of ['getProgramParameter', 'getProgramInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'useProgram'])
    wrap(name, (ms, [program]) => { if (ms > 2) slow(name + ' ' + (programs.get(program) ?? ''), ms); });
  for (const name of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'texStorage3D', 'texSubImage3D', 'compressedTexSubImage2D', 'generateMipmap', 'bufferData'])
    wrap(name, (ms, a) => { now.uploads++; now.uploadMs += ms; if (name === 'bufferData') now.bytes += a[1]?.byteLength ?? a[1] ?? 0; if (ms > 2) slow(name, ms); });
  for (const name of ['compileShader', 'getShaderInfoLog', 'getShaderParameter', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'readPixels', 'clientWaitSync', 'getParameter', 'checkFramebufferStatus', 'renderbufferStorageMultisample', 'finish', 'getBufferSubData', 'blitFramebuffer', 'clear', 'getExtension'])
    wrap(name, ms => { if (ms > 2) slow(name, ms); });
  // R412: the first draw of each program. The driver finishes a shader when it is first drawn, whatever was compiled before.
  const debuts = [], drawn = new WeakSet();
  let current = null;
  const use = P.useProgram;
  P.useProgram = function (program) { current = program; return use.call(this, program); };
  for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const real = P[name];
    P[name] = function (...a) { if (current && !drawn.has(current)) { drawn.add(current); debuts.push([performance.now(), programs.get(current) ?? '?']); } return real.apply(this, a); };
  }
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = callback => raf(at => { const t = performance.now(); try { callback(at); } finally { now.js += performance.now() - t; } });
  try { new PerformanceObserver(list => { for (const task of list.getEntries()) events.push([task.startTime, task.duration]); }).observe({ entryTypes: ['longtask'] }); } catch {}
  const step = at => {
    // The work noted since the last frame is what this gap was spent on.
    const state = at - last > 30 ? window.__rossoCoast?.getState?.() : null;
    frames.push({ at, dt: at - last, ...now, mode: state?.mode ?? null, loading: state?.loading ?? null, clock: state?.startTime ?? null });
    now = fresh(); last = at;
    if (frames.length > 20000) frames.splice(0, 5000);
    raf(step);
  };
  raf(step);
  const round = value => Math.round(value * 10) / 10;
  window.__stalls = {
    frames, tasks: events,
    /** Programs drawn for the first time after a moment. */
    debuts: (from = 0) => debuts.filter(([at]) => at > from).map(([at, name]) => [Math.round(at - from), name]),
    /** The frame still being waited for (ms): a freeze that has not ended yet. */
    pending: () => performance.now() - last,
    long(ms = 30, from = 0, to = Infinity) {
      return frames.filter(f => f.at > from && f.at <= to && f.dt > ms).map(f => ({ at: Math.round(f.at), dt: round(f.dt), js: round(f.js), mode: f.mode, loading: f.loading, clock: f.clock === null ? null : round(f.clock),
        linked: f.linked, uploads: f.uploads, uploadMs: round(f.uploadMs), slow: Object.entries(f.slow).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + ' ' + Math.round(v)),
        task: Math.round(Math.max(0, ...events.filter(([t, d]) => t < f.at && t + d > f.at - f.dt).map(([, d]) => d))) }));
    },
  };
})()`;

/** Install the watches and open the game again under them. */
export async function watchStalls(game, { fresh = false } = {}) {
  if (String(fresh) === 'true') await game.send('Page.addScriptToEvaluateOnNewDocument', { source: FRESH });
  await game.send('Page.addScriptToEvaluateOnNewDocument', { source: STALLS });
  await game.navigate();
}

/** One line per long frame. */
export function printStalls(list, origin = 0) {
  for (const f of list) {
    console.log(`  +${((f.at - origin) / 1000).toFixed(2)}s ${f.dt} ms (js ${f.js}, task ${f.task}) ${f.mode ?? ''}${f.loading ? ' loading' : ''}${f.clock === null ? '' : ` clock ${f.clock}`}`
      + (f.linked.length ? ` | programs ${f.linked.length}: ${f.linked.slice(0, 4).join(', ')}` : '')
      + (f.uploads ? ` | uploads ${f.uploads} (${f.uploadMs} ms)` : '') + (f.slow.length ? ` | ${f.slow.join('; ')}` : ''));
  }
}

const TRACE = ['gpu', 'gpu.angle', 'gpu.service', 'skia', 'skia.shaders', 'viz', 'cc', 'toplevel', 'blink', 'devtools.timeline', 'disabled-by-default-skia', 'disabled-by-default-skia.gpu', 'disabled-by-default-skia.shaders', 'disabled-by-default-gpu.service', 'disabled-by-default-gpu.angle', 'disabled-by-default-gpu.device', 'gpu.dawn', 'disabled-by-default-gpu.dawn', 'skia.gpu', 'dawn'];

/** Record Chrome's own trace; the function returned ends it and lists the events longer than `ms`, by process and thread. */
export async function traceLong(game, ms = 40) {
  const events = [];
  const stopData = game.listen(message => { if (message.method === 'Tracing.dataCollected') for (const event of message.params.value) events.push(event); });
  const complete = new Promise(resolve => { const stop = game.listen(message => { if (message.method === 'Tracing.tracingComplete') { stop(); resolve(); } }); });
  await game.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: TRACE } });
  return async () => {
    await game.send('Tracing.end');
    await complete;
    stopData();
    const names = new Map();
    for (const event of events) if (event.ph === 'M' && (event.name === 'thread_name' || event.name === 'process_name')) names.set(`${event.name[0]}${event.pid}:${event.name[0] === 't' ? event.tid : ''}`, event.args.name);
    const start = events.reduce((first, { ts }) => (ts > 0 && ts < first ? ts : first), Infinity);
    // The interface's own effects (blurs, blends, clips) are programs of Chrome's compositor: the ones built meanwhile.
    const built = events.filter(event => event.ph === 'X' && /Pipeline.*InitializeImpl|CreateRenderPipeline|CreateGraphicsPipeline/.test(event.name) && event.args?.label)
      .map(event => ({ at: +((event.ts - start) / 1e6).toFixed(2), ms: +(event.dur / 1000).toFixed(1), label: event.args.label }));
    const long = events.filter(event => event.ph === 'X' && event.dur > ms * 1000).sort((a, b) => a.ts - b.ts)
      .map(event => ({ at: +((event.ts - start) / 1e6).toFixed(2), ms: Math.round(event.dur / 1000), name: event.name, where: `${names.get(`p${event.pid}:`) ?? event.pid}/${names.get(`t${event.pid}:${event.tid}`) ?? event.tid}`, args: JSON.stringify(event.args ?? {}).slice(0, 420) }));
    return { long, built };
  };
}

/**
 * R412: the interface effects (blurs, gradients, clips) Chrome's compositor builds from now on, in order. Each one is a
 * shader the driver has never drawn: a freeze as long as its cache takes to answer. The count does not depend on how busy
 * the machine is, so this is the number to compare. `mark(name)` puts a line in the list.
 */
export async function traceEffects(game) {
  const events = [];
  const stopData = game.listen(message => { if (message.method === 'Tracing.dataCollected') for (const event of message.params.value) if (/Pipeline.*InitializeImpl|CreateRenderPipeline|CreateGraphicsPipeline/.test(event.name) || event.cat?.includes('blink.user_timing')) events.push(event); });
  const complete = new Promise(resolve => { const stop = game.listen(message => { if (message.method === 'Tracing.tracingComplete') { stop(); resolve(); } }); });
  await game.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: ['blink.user_timing', 'gpu.dawn'] } });
  return async () => {
    await game.send('Tracing.end');
    await complete;
    stopData();
    const seen = new Set();
    return events.sort((a, b) => a.ts - b.ts).flatMap(event => {
      if (event.cat?.includes('blink.user_timing')) return event.name.startsWith('stall:') ? [{ at: event.ts / 1000, mark: event.name.slice(6) }] : [];
      const label = event.args?.label;
      if (!label || seen.has(label)) return [];
      seen.add(label);
      return [{ at: event.ts / 1000, label, name: event.name, cat: event.cat }];
    });
  };
}
