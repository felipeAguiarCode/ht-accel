import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';

// R423: the site ships what the game plays and draws, and nothing it lists is missing.
const root = resolve(import.meta.dirname, '..');
const site = join(root, 'dist');
const json = <T>(...path: string[]) => JSON.parse(readFileSync(join(root, ...path), 'utf8')) as T;
const under = (folder: string): string[] => readdirSync(folder, { withFileTypes: true })
  .flatMap(entry => entry.isDirectory() ? under(join(folder, entry.name)) : [join(folder, entry.name)]);

test('R423: the engine index and the asset manifest only name files that exist, and nothing else ships', () => {
  const { files } = json<{ files: { id: string; file: string }[] }>('dist/assets/audio/engine/procedural/index.json');
  for (const { id, file } of files) assert.ok(existsSync(join(site, 'assets/audio', file)), id);
  const named = new Set(files.map(({ file }) => join(site, 'assets/audio', file)));
  assert.deepEqual(under(join(site, 'assets/audio')).filter(file => !named.has(file) && !file.endsWith('index.json')), [], 'sounds nobody plays');
  for (const entry of json<{ id: string; output: string | null; disabled?: string }[]>('assets.manifest.json')) {
    if (entry.output) assert.equal(existsSync(join(root, entry.output)), !entry.disabled, entry.id);
  }
});
