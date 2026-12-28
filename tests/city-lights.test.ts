// R057 ("os efeitos de iluminação estão muito estourados") and the HUD's readability: the lit windows of the city
// circuits stay below the night bloom threshold, so Brickell and Akari glow without white walls washing out the HUD.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createAtmosphere } from '../src/render/atmosphere';
import { MIAMI_LIGHT } from '../src/world/miami';
import { HIGHWAY_LIGHT } from '../src/world/highway';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');
const threshold = createAtmosphere().get().bloomThreshold;
// The brightest pane: window light at full strength over the dark glass (about 0.07 at night).
const brightest = (glow: number) => glow + 0.07;

test('Miami windows and signs no longer blow out (the same fix the Neon Highway got)', () => {
  for (const [name, glow] of Object.entries({ towers: MIAMI_LIGHT.windows.towers, deco: MIAMI_LIGHT.windows.deco })) {
    assert.ok(brightest(glow) < threshold, `Miami ${name}: ${brightest(glow).toFixed(2)} < bloom ${threshold}`);
    assert.ok(glow >= 0.4, `Miami ${name}: still a lit city at night`);
  }
  assert.ok(MIAMI_LIGHT.windows.vary >= 0.3, 'some windows brighter, some dimmer');
  assert.ok(MIAMI_LIGHT.signs <= 1.15, 'neon signs softer than before (1.35)');
  const miami = read('src', 'world', 'miami.ts');
  assert.match(miami, /towers: buildingMaterial\(\{[^}]*glow: MIAMI_LIGHT\.windows\.towers, vary: MIAMI_LIGHT\.windows\.vary \}\)/);
  assert.match(miami, /deco: buildingMaterial\(\{[^}]*glow: MIAMI_LIGHT\.windows\.deco, vary: MIAMI_LIGHT\.windows\.vary \}\)/);
  assert.doesNotMatch(miami, /new THREE\.Color\(1\.35, 1\.35, 1\.35\)/);
});

test('the Neon Highway windows stay below the bloom threshold too', () => {
  for (const [name, glow] of Object.entries({ towers: HIGHWAY_LIGHT.windows.towers, blocks: HIGHWAY_LIGHT.windows.blocks, skyline: HIGHWAY_LIGHT.windows.skyline })) {
    assert.ok(brightest(glow) < threshold, `Highway ${name}: ${brightest(glow).toFixed(2)} < bloom ${threshold}`);
  }
});
