// The main menu and Arcade share a selection deck of in-game photos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { GAME_LABEL, rivalsForGame } from '../src/ui/arcadeMenu';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');

test('R308: CHALLENGE is called TIME ATTACK wherever the player sees it; the id stays challenge', () => {
  assert.equal(GAME_LABEL.challenge, 'CHECKPOINT RUSH');
  const walk = (dir: string): string[] => readdirSync(resolve(project, dir), { withFileTypes: true })
    .flatMap(item => item.isDirectory() ? walk(`${dir}/${item.name}`) : /\.(ts|css|html)$/.test(item.name) ? [`${dir}/${item.name}`] : []);
  for (const file of walk('src')) {
    // The magazine's headline "THE CHALLENGE GOES ON" is an English phrase, not the mode's name.
    const text = read(file).replace(/THE CHALLENGE GOES ON/g, '');
    assert.doesNotMatch(text, /\bCHALLENGE\b|チャレンジ|'Challenge'/, file);
  }
});

test('R298: the race duel is called POINT-TO-POINT wherever the player sees it; its id stays race (saved choices keep working)', () => {
  assert.equal(GAME_LABEL.race, 'SPRINT DUEL');
  assert.match(read('src', 'main.ts'), /ruleJp: rule === 'grid' \? 'レース' : 'ポイント・トゥ・ポイント'/);
  // No old name left in the game's code, styles or page.
  const walk = (dir: string): string[] => readdirSync(resolve(project, dir), { withFileTypes: true })
    .flatMap(item => item.isDirectory() ? walk(`${dir}/${item.name}`) : /\.(ts|css|html)$/.test(item.name) ? [`${dir}/${item.name}`] : []);
  for (const file of walk('src')) {
    assert.doesNotMatch(read(file), /RACE BATTLE|Race Battle|race battle|レースバトル/, file);
  }
});

test('Arcade offers four modes with the correct field sizes and no rival or traffic selectors', () => {
  assert.deepEqual(GAME_LABEL, { challenge: 'CHECKPOINT RUSH', race: 'SPRINT DUEL', race4: 'SPRINT GRID', grid: 'CIRCUIT RACE' });
  assert.match(read('src', 'ui', 'arcadeMenu.ts'), /label: 'PLAY GAME'/);
  assert.deepEqual([rivalsForGame('challenge'), rivalsForGame('race'), rivalsForGame('race4'), rivalsForGame('grid')], [0, 1, 3, 3]);
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.doesNotMatch(menu, /RIVAL SELECT|buildCourse|DUEL DISTANCE|\{ id: 'sp',/);
});
