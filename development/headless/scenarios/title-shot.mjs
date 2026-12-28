// title-shot (R341): the title screen's background, captured from the game itself: two cars drifting through a bend at
// night, seen from ahead. A Race duel against a drifter; before the bend the rival is put a few metres ahead of the
// player (setGap), the player drives into the bend with the arcade drift entry (wheel turned, brake tap) while the AI
// rival slides through it its own way; the lens is held ahead of the cars on the road's heading (view `road`), low,
// looking back between them, every page overlay hidden, and a burst of frames is captured. The frame where both cars
// are most sideways (the smaller of the two slips, both drifting, both near) is written to
// dist/assets/ui/title-drift.webp (1920 × 1080) with sharp. ULTRA quality, the frame governor held at its full step.
// options: --circuit=underground --rival=agent-nitro --car=ferrari-f40 --bend=6432 (where the bend starts, m; list them
//          with development/tracks/bends.ts) --side=left
//          --lateral=-1.5 (the player's lateral, m: inside, off the rival's line) --gap=-14,-10,-18,-6 (rival m ahead
//          when placed, one per run: it starts behind and, quicker, slides into the bend beside the player) --tries=4
//          --ahead=7 --up=1.0 (lens m ahead of the leading car and high) --look=1.2 (aim over the cars: they sit low,
//          under the logo) --kmh=170 --lead=150 (m before the bend the run starts) --frames=10
//          --every=0 (ms between frames)
//          --write=false (only the burst in the output folder, for a look first) --use=<png> (write that frame instead)
// needs: npm run build first; npm install --prefix development (sharp)
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { withStorage } from '../driver.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const target = join(project, 'dist', 'assets', 'ui', 'title-drift.webp');
// Opacity as well as visibility: a call word (in #hud) sets its own `visibility: visible`, which beats an inherited hidden.
const HIDE_OVERLAYS = `(() => { const style = document.createElement('style'); style.id = 'title-shot-hide'; style.textContent = 'body > *:not(#viewport) { visibility: hidden !important; opacity: 0 !important; }'; document.head.append(style); })()`;

async function save(file) {
  mkdirSync(dirname(target), { recursive: true });
  await sharp(file).resize(1920, 1080, { fit: 'cover' }).webp({ quality: 84 }).toFile(target);
  console.log('  ->', target);
}

export default async function titleShot(game, {
  circuit = 'underground', rival = 'agent-nitro', car = 'f40', bend = '6432', side = 'left', lead = '150', kmh = '170',
  lateral = '-1.5', gap = '-14,-10,-18,-6', tries = '4', ahead = '7', up = '1.0', look = '1.2', frames = '10', every = '0', write = 'true', use,
} = {}) {
  if (use) { await save(String(use)); return; }
  await withStorage(game, { 'rosso-circuit': circuit, 'rosso-point-to-point-circuit': circuit, 'rosso-course': 'free' });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('battle', { rival, car, rule: 'grid', course: 'free' });
  for (let i = 0; i < 400; i++) {
    const state = await game.getState();
    if (state.loading) await game.debug('skipLoading');
    if (state.mode === 'arrival') await game.debug('battleSkipArrival');
    if (state.mode === 'versus') await game.debug('battleSkipVersus');
    if (state.mode === 'race' && (await game.debug('battleState'))?.phase === 'duel') break;
    await game.sleep(250);
  }
  const duel = await game.debug('battleState');
  if (duel?.phase !== 'duel') throw new Error(`no duel (phase ${duel?.phase})`);
  console.log('duel', duel.rival.car, 'vs', (await game.getState()).car);
  await game.debug('load', 0, false);
  await game.evaluate(HIDE_OVERLAYS);

  const start = Number(bend) - Number(lead);
  const steer = side === 'left' ? 'KeyA' : 'KeyD';
  const gaps = String(gap).split(',').map(Number);
  const shots = [];
  // The AI rival decides its own slides (its line, the player in its way, its show-off acts): a few runs at the bend,
  // each with another gap, and the best frame of them all.
  for (let run = 0; run < Number(tries); run++) {
    await game.down('KeyW');
    await game.debug('view', null);
    await game.debug('teleport', start, Number(kmh), 4, Number(lateral));
    await game.debug('setGap', gaps[run % gaps.length]);
    // Into the bend: the drift entry a few metres before it.
    const entered = await game.evaluate(`(async () => {
      const t0 = performance.now();
      while (performance.now() - t0 < 12000) {
        const s = window.__rossoCoast.getState();
        if (s.distance >= ${Number(bend) - 6}) return { distance: Math.round(s.distance), speed: Math.round(s.speed) };
        await new Promise(r => requestAnimationFrame(r));
      }
      return null;
    })()`);
    if (!entered) throw new Error('the car never reached the bend');
    await game.down(steer);
    await game.tap('KeyS', 200);
    await game.sleep(300);
    for (let i = 0; i < Number(frames); i++) {
      const s = await game.getState();
      const b = await game.debug('battleState');
      if (!b || Math.abs(b.gap) > 30) { console.log(`run ${run}: stop at frame ${i}`, b ? `gap ${b.gap.toFixed(1)} m, outcome ${JSON.stringify(b.battle?.outcome ?? null)}` : 'no duel'); break; }
      // The lens ahead of the player on the road's heading, half-way across to the rival, looking back between them.
      const across = (b.rival.lateral - s.lateral) / 2;
      await game.debug('view', { ahead: Number(ahead) + Math.max(0, b.gap), up: Number(up), left: -across, lookAhead: b.gap / 2, lookLeft: -across, lookUp: Number(look), road: true });
      await game.sleep(40);
      // JPEG at 95: a burst that keeps up with the slide (a 1080p PNG takes twice as long), sharp enough under the tint.
      const file = await game.shot(`title-shot-${run}-${String(i).padStart(2, '0')}`, { quality: 95 });
      const info = { file, run, i, gap: +b.gap.toFixed(1), player: { drift: s.drift, slip: +Math.abs(s.slip).toFixed(2), speed: Math.round(s.speed), lateral: +s.lateral.toFixed(1) }, rival: { drift: b.rival.drifting, slip: +Math.abs(b.rival.slip ?? 0).toFixed(2), speed: Math.round(b.rival.speed), lateral: +b.rival.lateral.toFixed(1), plan: b.ai?.debug?.drift } };
      // Both sliding first, then the more sideways of the two, then side by side (the nearer the gap to 0, the better).
      info.score = (info.player.drift && info.rival.drift ? 10 : 0) + Math.min(info.player.slip, info.rival.slip) - Math.abs(info.gap) * 0.05 - Math.max(0, Math.abs(info.gap) - 9) * 0.3;
      shots.push(info);
      console.log(`run ${run} frame ${i}`, JSON.stringify({ gap: info.gap, player: info.player, rival: info.rival, score: +info.score.toFixed(2) }));
      await game.sleep(Number(every));
    }
    await game.up(steer);
  }
  await game.up('KeyW');
  await game.debug('view', null);
  const best = shots.reduce((a, b) => (b.score > a.score ? b : a));
  console.log('best frame', `run ${best.run} frame ${best.i}`, 'score', best.score.toFixed(2), best.file);
  if (write !== 'false') await save(best.file);
}
