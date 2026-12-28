import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolve } from 'node:path';
import { createBattle, stepBattle, type BattleCar } from '../src/battle/rules.ts';
import { raceTime } from '../src/ui/battleHud.ts';
import { routeCheckpoints } from '../src/ui/routeProgress.ts';

const root = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => fs.readFileSync(resolve(root, ...parts), 'utf8');
const rule = (css: string, selector: string) => {
  const at = css.indexOf(`
${selector} {`); // the rule at the start of a line, not a compound selector ending in it
  assert.ok(at >= 0, `${selector} exists`);
  return css.slice(at, css.indexOf('}', at));
};

test('race HUD displays position and advantage without SP panels', () => {
  const css = read('src', 'styles', 'battle.css');
  assert.match(rule(css, '.bh-pos'), /display: grid;/);
  assert.match(rule(css, '.bh-adv'), /display: flex;/);
  assert.doesNotMatch(css, /\.bh-top|\.bh-remain|\.bh-tug/);
  const hud = read('src', 'ui', 'battleHud.ts');
  assert.doesNotMatch(hud, /bh-top|bh-remain|bh-tug|spHit/);
});

test('the top-right position block shows rank, kilometres and total time', () => {
  const hud = read('src', 'ui', 'battleHud.ts');
  const block = /<div class="bh-pos" data-k="pos">([\s\S]*?)\n    <\/div>/.exec(hud)?.[1] ?? '';
  assert.match(block, /<div class="bh-pos-rank" data-k="posRank"><b data-k="posValue">-<\/b><sup data-k="posOrdinal"><\/sup><span>\/2<\/span><\/div>/);
  assert.match(block, /<div class="bh-pos-km"><div class="bh-seg">.*<span data-k="posKm">.*<em>km<\/em><\/div>/);
  assert.match(block, /<small>TOTAL TIME<\/small><b data-k="posTime">/);
  assert.match(hud, /<div class="bh-adv" data-k="adv"><small>ADVANTAGE<\/small><b data-k="advArrow"><\/b>.*<span data-k="advValue">.*<em>m<\/em><\/div>/);
  const css = read('src', 'styles', 'battle.css');
  assert.match(rule(css, '.bh-pos'), /position: absolute; right: var\(--rh-edge\)/);
  assert.match(rule(css, '.bh-pos-rank'), /font: 900 italic clamp\(28px, 7vh, 54px\)/);
  assert.doesNotMatch(hud, /posBar|bh-route|checkpoint|duelRoute|routePlayer|rivalPins/i);
  assert.doesNotMatch(hud, /<b>R<\/b>/);
  assert.match(rule(css, '.bh-adv'), /top: 18px; left: var\(--rh-edge\)/);
  assert.match(css, /\.bh-adv\[data-lead='1'\] \{ --adv: #6fe3ff; \}/);
  assert.match(css, /\.bh-adv\[data-lead='0'\] \{ --adv: #ff6b5a; \}/);
});

test('the route divides the scored distance into its actual stages', () => {
  const stages = [0, 300, 1000, 1500, 2300, 3000].map(start => ({ start }));
  assert.equal(routeCheckpoints(stages, 300, 2300), '<i style="left:35.000%"></i><i style="left:60.000%"></i>');
  assert.equal(routeCheckpoints(stages, 1500, 1800), '');
  assert.equal(routeCheckpoints(stages, 1500, 1500), '');
});

test('R300: the position follows the rules\' leader, which changes only past 0.5 m (no flicker side by side)', () => {
  const hud = read('src', 'ui', 'battleHud.ts');
  assert.match(hud, /const position = battle && duel \? \(battle\.leader === 0 \? '1' : '2'\)/);
  assert.match(hud, /view\.approachLeft !== undefined \? \(view\.gap > \.5 \? '2' : '1'\) : '-'/);
  // The distance left is the player's own: the rival ahead adds its gap.
  assert.match(hud, /const left = battle \? Math\.max\(0, battle\.remain \+ Math\.max\(0, battle\.gap\)\) : view\.approachLeft \?\? null;/);
  assert.match(hud, /text\('posTime', raceTime\(battle\?\.elapsed \?\? 0\)\);/);
  assert.match(hud, /pointToPoint\(view\);/);
  const battle = createBattle({ rule: 'race', length: 5000, start: 0 });
  const car = (distance: number): BattleCar => ({ distance });
  const step = (player: number, rival: number) => { stepBattle(battle, [car(player), car(rival)], [[], []], 1 / 60); return battle.leader === 0 ? 1 : 2; };
  assert.equal(step(100, 99), 1);
  assert.equal(step(100, 100.3), 1, 'the rival 0.3 m ahead: still 1/2');
  assert.equal(step(100, 100.8), 2, 'the rival 0.8 m ahead: 2/2');
  assert.equal(step(100.2, 100), 2, 'the player 0.2 m ahead: still 2/2');
  assert.equal(step(101, 100), 1);
  // The player 2/2, 30 m behind: 30 m more to go than the leader.
  step(1000, 1030);
  assert.equal(battle.remain + Math.max(0, battle.gap), 5000 - 1000);
});

test('R300: TOTAL TIME reads like the arcade boards (minutes\'seconds"hundredths)', () => {
  assert.equal(raceTime(0), '0\'00"00');
  assert.equal(raceTime(31.35), '0\'31"35');
  assert.equal(raceTime(75.5), '1\'15"50');
  assert.equal(raceTime(600.004), '10\'00"00');
  assert.equal(raceTime(-1), '0\'00"00');
});

test('each rival plate shows the car model and position from the race order', () => {
  const hud = read('src', 'ui', 'battleHud.ts');
  assert.match(hud, /plate.className = 'bh-nameplate'/);
  assert.match(hud, /model.textContent = car/);
  assert.match(hud, /order.indexOf\(index \+ 1\) \+ 1/);
  assert.match(hud, /view.pack\?\.order \?\? \(battle \? \[battle.leader, 1 - battle.leader\]/);
  assert.match(read('src', 'main.ts'), /rivals\.map\(entry => \(\{ name: entry.nick, car: rivalCar\(entry\).name \}\)\)/);
  const css = read('src', 'styles', 'battle.css');
  assert.match(css, /\.bh-nameplate\[hidden\] \{ display: none; \}/);
  assert.doesNotMatch(css, /\.bh-marker|\.bh-rbox|\.bh-pack-card/);
});
