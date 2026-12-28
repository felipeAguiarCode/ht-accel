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

test('R423: every music file belongs to a song the game plays, or is a result jingle', () => {
  const played = new Set<string>();
  for (const list of ['rock.json', 'rock-menu.json']) {
    played.add(list);
    for (const track of json<{ tracks: { file: string; chunks: { count: number; pattern: string } }[] }>('dist/assets/audio/music', list).tracks) {
      played.add(track.file);
      for (let i = 0; i < track.chunks.count; i++) played.add(track.chunks.pattern.replace('{n}', String(i).padStart(2, '0')));
    }
  }
  for (const result of ['best', 'good', 'bad']) played.add(`finish-${result}.mp3`);
  const folder = join(site, 'assets/audio/music');
  const shipped = under(folder).map(file => file.slice(folder.length + 1).replaceAll('\\', '/'));
  assert.deepEqual(shipped.filter(file => !played.has(file)), [], 'files nobody plays');
  assert.deepEqual([...played].filter(file => !shipped.includes(file)), [], 'files that are missing');
});

test('R423: the sound indexes and the asset manifest only name files that exist', () => {
  for (const index of ['audio-index.json', 'engine/recorded/index.json', 'engine/procedural/index.json']) {
    const { baseUrl = 'assets/audio/', files } = json<{ baseUrl?: string; files: { id: string; file: string }[] }>('dist/assets/audio', index);
    for (const { id, file } of files) assert.ok(existsSync(join(site, baseUrl, file)), `${index}: ${id}`);
  }
  for (const entry of json<{ id: string; output: string | null; disabled?: string }[]>('assets.manifest.json')) {
    if (entry.output) assert.equal(existsSync(join(root, entry.output)), !entry.disabled, entry.id);
  }
});

test('R423: every scenery model and texture of the site is named by the game', () => {
  const source = under(join(root, 'src')).filter(file => file.endsWith('.ts')).map(file => readFileSync(file, 'utf8')).join('\n');
  for (const file of readdirSync(join(site, 'assets/environment'))) {
    assert.ok(source.includes(file.replace(/(_normal)?\.\w+$/, '')), file);
  }
});
