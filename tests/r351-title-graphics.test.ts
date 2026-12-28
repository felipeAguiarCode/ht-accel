import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('the game has no graphics controls on the title, options, pause or test drive', () => {
  assert.doesNotMatch(read('src/index.html'), /quality-button/);
  const menu = read('src/ui/arcadeMenu.ts');
  assert.doesNotMatch(menu, /data-gfx|stepGraphics/);
  assert.doesNotMatch(read('src/ui/pauseMenu.ts'), /quality: choice/);
  assert.doesNotMatch(read('development/studio/studio.js'), /field\(n, 'Qualidade'/);
  assert.match(read('src/main.ts'), /renderer\.setQuality\(quality\)/);
});
