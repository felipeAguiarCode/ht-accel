// drift-king (R354): real drifts of more than 10 s, driven by a script in the page (__rossoDebug.drive, R342), on the
// underground expressway's long straight. When the drift reaches ×5, two things should show:
// - the side call LET'S GO! in the king's chrome (R353, first king's line of the race since R354);
// - under the skill chain box, the hype line YOU ARE THE DRIFT KING! (R354).
// Both are recorded as they show: text, drift time and box. The call must be on screen, inside its half. The hype line
// must be on screen, under the chain box and clear of the call. Captures are taken once the hype line has landed.
// With --drifts=2, a second 10 s drift is made: the box must not be given the drift king again at 10 s, and the side
// call should be another king's line.
// The controller is the title video's, for the player only: lane keeping, then the arcade entry (wheel in, a brake
// tap), then the hold. The hold is the 0.45 line with a 2.5 s weave and a speed integral, run every frame by
// requestAnimationFrame.
// Options: --circuit=underground --at=3540 --entry=3660 --speed=144 --lane=-3.3 --hold=11.5 --rest=2.5 --drifts=1
import { startRace } from '../driver.mjs';

const SETUP = cfg => `(() => {
  const dbg = window.__rossoDebug, cfg = ${JSON.stringify(cfg)};
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rect = el => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const dk = window.__dk = { phase: 'approach', t: 0, entry: 0, lastLat: null, i: 0, prev: performance.now(), drifts: 0, maxDrift: 0, hype: [], calls: [], stop: false };
  function tick(now) {
    if (dk.stop) { dbg.drive(null); return; }
    const dt = Math.min(0.05, Math.max(1e-3, (now - dk.prev) / 1000));
    dk.prev = now;
    const s = window.__rossoCoast.getState();
    if (s.mode !== 'race') { requestAnimationFrame(tick); return; }
    const vel = dk.lastLat == null ? 0 : (s.lateral - dk.lastLat) / dt;
    dk.lastLat = s.lateral;
    const keep = clamp(0.22 * (cfg.lane - s.lateral) - 0.28 * vel, -0.6, 0.6);
    if (dk.phase !== 'entry') dk.i = clamp(dk.i + (cfg.speed - s.speed) * dt, -40, 40);
    const throttle = clamp(0.55 + 0.06 * (cfg.speed - s.speed) + 0.05 * dk.i, 0.12, 1);
    let p = { throttle, brake: 0, steer: keep, handbrake: false };
    if (dk.phase === 'approach' && s.distance >= cfg.entry) { dk.phase = 'entry'; dk.entry = 0; }
    if (dk.phase === 'entry') {
      dk.entry += dt;
      p = { throttle: 1, brake: dk.entry < 0.2 ? 1 : 0, steer: -0.9, handbrake: false };
      if (dk.entry > 0.45) { dk.phase = 'hold'; dk.t = 0; }
    } else if (dk.phase === 'hold') {
      dk.t += dt;
      const into = clamp(0.45 + 0.13 * Math.sin(2 * Math.PI * dk.t / 2.5) + 0.2 * (s.lateral - cfg.lane) + 0.35 * vel, 0.2, 1);
      p = { throttle, brake: 0, steer: -into, handbrake: false };
      if (dk.t >= cfg.hold) { dk.phase = 'rest'; dk.t = 0; }
    } else if (dk.phase === 'rest') {
      dk.t += dt;
      if (dk.t >= cfg.rest && !s.drift) {
        dk.drifts += 1;
        if (dk.drifts >= cfg.drifts) dk.phase = 'done'; else { dk.phase = 'entry'; dk.entry = 0; }
      }
    }
    dbg.drive(p);
    if (s.drift) dk.maxDrift = Math.max(dk.maxDrift, s.driftTime);
    // The HUD: every hype line and every side call, once each, when it shows.
    const item = document.querySelector('#hud .rh-feed-item.hype');
    const text = item ? item.querySelector('b')?.textContent.trim() ?? item.textContent.trim() : '';
    if (item && (!dk.hype.length || dk.hype[dk.hype.length - 1].text !== text || dk.hype[dk.hype.length - 1].el !== item)) {
      dk.hype.push({ text, el: item, drift: dk.drifts + 1, driftTime: s.drift ? +s.driftTime.toFixed(2) : 0, cls: item.className });
    }
    const call = document.querySelector('#hud .rh-call.on:not(.duel)');
    const said = call ? call.querySelector('b').textContent.replace(/\\s+/g, ' ').trim() : '';
    if (call && (!dk.calls.length || dk.calls[dk.calls.length - 1].text !== said || dk.calls[dk.calls.length - 1].gone)) {
      dk.calls.push({ text: said, jp: call.querySelector('small').textContent, king: call.classList.contains('king'), tone: call.dataset.tone, drift: dk.drifts + 1, driftTime: s.drift ? +s.driftTime.toFixed(2) : 0, seenAt: now, box: null, side: 0 });
    }
    // Its box once it has landed (the punch-in is over by about 22% of the motion: 0.29 s, 0.44 s for a king's line).
    const current = dk.calls[dk.calls.length - 1];
    if (call && current && !current.gone && !current.box && now - current.seenAt >= 500) {
      current.box = rect(call.querySelector('b'));
      current.side = (current.box[0] + current.box[2]) / 2 < innerWidth / 2 ? -1 : 1;
    }
    if (!call && dk.calls.length) dk.calls[dk.calls.length - 1].gone = true;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return 'driving';
})()`;

// The drift king's line once it has landed: its box, the chain box above it and the side call beside it.
const MEASURE = `(() => {
  const rect = el => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const item = [...document.querySelectorAll('#hud .rh-feed-item.hype')].find(el => /DRIFT KING/.test(el.textContent));
  const chain = document.querySelector('#hud .rh-chain');
  const call = document.querySelector('#hud .rh-call.on:not(.duel) b');
  if (!item) return null;
  const b = item.querySelector('b') ?? item;
  return { text: b.textContent.trim(), box: rect(b), size: getComputedStyle(item).fontSize, chain: rect(chain), call: call ? rect(call) : null,
    opacity: +getComputedStyle(item).opacity };
})()`;

const STATE = `(() => { const dk = window.__dk, s = window.__rossoCoast.getState();
  return { phase: dk.phase, drifts: dk.drifts, maxDrift: +dk.maxDrift.toFixed(2), drift: s.drift, driftTime: +s.driftTime.toFixed(2), d: Math.round(s.distance), v: Math.round(s.speed), lat: +s.lateral.toFixed(2), collisions: s.collisions, mode: s.mode,
    hype: dk.hype.map(({ el, ...rest }) => rest), calls: dk.calls }; })()`;

const overlap = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export default async function driftKing(game, { circuit = 'underground', at = '3540', entry = '3660', speed = '144', lane = '-3.3', hold = '11.5', rest = '2.5', drifts = '1' } = {}) {
  const problems = [];
  const tag = `${game.width}x${game.height}`;
  const cfg = { entry: Number(entry), speed: Number(speed), lane: Number(lane), hold: Number(hold), rest: Number(rest), drifts: Number(drifts) };
  await startRace(game, { circuit, course: 'free', extra: { 'rosso-hud-assist': 'drift' } });
  console.log('traffic', JSON.stringify(await game.debug('traffic')).slice(0, 200));
  await game.debug('teleport', Number(at), cfg.speed + 3, 4, cfg.lane);
  await game.sleep(300);
  console.log(await game.evaluate(SETUP(cfg)));
  const started = Date.now();
  let measured = null;
  let last = null;
  let lastLog = 0;
  while (Date.now() - started < 20000 + cfg.drifts * (cfg.hold + cfg.rest + 4) * 1000) {
    last = await game.evaluate(STATE);
    if (Date.now() - lastLog > 1000) {
      lastLog = Date.now();
      console.log(`${last.phase.padEnd(8)} d ${last.d} v ${last.v} lat ${last.lat} drift ${last.drift ? last.driftTime : '-'} max ${last.maxDrift} hits ${last.collisions}`);
    }
    if (!measured && last.hype.some(line => /DRIFT KING/.test(line.text))) {
      // Let the hype line land (its entry is 0.42 s), then measure it and take the captures.
      await game.sleep(450);
      measured = await game.evaluate(MEASURE);
      await game.shot(`${tag}-drift-king`);
      await game.sleep(600);
      await game.shot(`${tag}-drift-king-later`);
    }
    if (last.phase === 'done' || last.mode !== 'race') break;
    await game.sleep(100);
  }
  await game.evaluate('window.__dk.stop = true');
  last = await game.evaluate(STATE);
  console.log('hype lines', JSON.stringify(last.hype));
  console.log('side calls', JSON.stringify(last.calls));
  console.log('drift king', JSON.stringify(measured));

  if (last.maxDrift < 10) problems.push(`no drift reached 10 s (longest ${last.maxDrift} s, ${last.collisions} collisions)`);
  const kings = last.hype.filter(line => /DRIFT KING/.test(line.text));
  if (!kings.length) problems.push('YOU ARE THE DRIFT KING! never showed in the skill chain box');
  else {
    if (kings[0].text !== 'YOU ARE THE DRIFT KING!') problems.push(`the box said ${kings[0].text}`);
    if (kings[0].drift !== 1 || kings[0].driftTime < 10) problems.push(`the drift king came at drift ${kings[0].drift}, ${kings[0].driftTime} s`);
    if (!/hype-2/.test(kings[0].cls)) problems.push(`not in the biggest hype style (${kings[0].cls})`);
    if (kings.some(line => line.drift > 1 && line.driftTime >= 10 && line.driftTime < 11)) problems.push('the drift king forced again on a later drift');
  }
  const crowned = last.calls.filter(call => call.king);
  if (!crowned.length) problems.push('no king\'s side call at ×5');
  else {
    if (crowned[0].text !== "LET'S GO!") problems.push(`the first king's side call was ${crowned[0].text}`);
    if (crowned[0].tone !== 'king') problems.push(`LET'S GO! not in the king's chrome (${crowned[0].tone})`);
    if (crowned[0].driftTime < 10) problems.push(`LET'S GO! at ${crowned[0].driftTime} s`);
    const [left, top, right, bottom] = crowned[0].box ?? [NaN, NaN, NaN, NaN];
    if (!crowned[0].box) problems.push("LET'S GO! gone before it was measured");
    else if (left < -1 || right > game.width + 1 || top < 0 || bottom > game.height) problems.push(`LET'S GO! off screen ${crowned[0].box}`);
    if (crowned[0].box && (crowned[0].side < 0 ? right > game.width * 0.56 : left < game.width * 0.44)) problems.push(`LET'S GO! past the middle ${crowned[0].box}`);
    if (crowned.slice(1).some(call => call.text === "LET'S GO!")) problems.push('LET\'S GO! twice in a race');
  }
  if (last.calls.some(call => /DRIFT KING/.test(call.text))) problems.push('YOU ARE THE DRIFT KING! still among the side calls');
  if (measured) {
    const [left, top, right, bottom] = measured.box;
    if (left < 0 || right > game.width || top < 0 || bottom > game.height) problems.push(`the drift king line off screen ${measured.box}`);
    if (top < measured.chain[3] - 4) problems.push(`the drift king line over the chain box ${measured.box} / ${measured.chain}`);
    if (overlap(measured.box, measured.call)) problems.push(`the drift king line under the side call ${measured.box} / ${measured.call}`);
    if (measured.opacity < 0.9) problems.push(`the drift king line faded (${measured.opacity})`);
  } else if (kings.length) problems.push('the drift king line was gone before it was measured');
  console.log('problems', problems.length ? `\n  ${problems.join('\n  ')}` : 'none');
  if (problems.length) throw new Error(`${problems.length} problem(s)`);
}
