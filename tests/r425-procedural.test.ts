import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import test from 'node:test';
import { EFFECTS } from '../src/audio/synth/effects';
import { createRenderer, SOUND_IDS } from '../src/audio/synth/render';
import { JINGLES, loopSeconds, MENU_TRACKS, PIECE, RACE_TRACKS, SONGS, songSeconds } from '../src/audio/synth/songs';

// R425: what a race shows and plays is made by the game's own code.
const root = resolve(import.meta.dirname, '..');
const under = (folder: string): string[] => readdirSync(folder, { withFileTypes: true })
  .flatMap(entry => entry.isDirectory() ? under(join(folder, entry.name)) : [join(folder, entry.name)]);
const peak = (samples: Float32Array) => samples.reduce((top, value) => Math.max(top, Math.abs(value)), 0);
const rms = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);

test('R425: the site carries no model, texture or recording: only fonts, our pictures and our engines', () => {
  const site = join(root, 'dist/assets');
  const files = under(site).map(file => file.slice(site.length + 1).replaceAll('\\', '/'));
  const allowed = /^(fonts|licenses|ui|mdk)\/|^audio\/engine\/procedural\/|^[\w-]*credits\.(txt|json)$/i;
  assert.deepEqual(files.filter(file => !allowed.test(file)), []);
  assert.deepEqual(files.filter(file => ['.glb', '.gltf', '.hdr', '.ktx2', '.mp3', '.wav'].includes(extname(file))), []);
  const manifest = JSON.parse(readFileSync(join(root, 'assets.manifest.json'), 'utf8')) as { id: string; kind: string }[];
  assert.deepEqual(manifest.filter(entry => entry.kind !== 'font'), [], 'the only downloads are typefaces');
});

test('R425: every sound the game asks for has a synthesizer', () => {
  const asked = new Set<string>();
  for (const file of under(join(root, 'src')).filter(each => each.endsWith('.ts') && !each.includes('synth')))
    for (const [, id] of readFileSync(file, 'utf8').matchAll(/['"`]((?:loop|sfx|voice|jingle)-[a-z0-9-]+|ui-(?:cursor|tick|cancel|confirm|start|error))['"`]/g)) asked.add(id);
  assert.ok(asked.size >= 15, `${asked.size} ids found`);
  // Two names that are not sounds: a screen layer and the prefix of the crashes.
  assert.deepEqual([...asked].filter(id => !SOUND_IDS.includes(id) && !['sfx-layer', 'sfx-crash'].includes(id)), []);
});

test('R425: the effects are the same every time, finite, audible and never clip; the loops close without a step', () => {
  for (const [id, make] of Object.entries(EFFECTS)) {
    const sound = make(), again = make();
    assert.ok(sound.length > 1000 && sound.every(Number.isFinite), id);
    assert.ok(sound.every((value, i) => value === again[i]), `${id}: same samples`);
    assert.ok(peak(sound) <= 1 && rms(sound) > 0.004, `${id}: peak ${peak(sound).toFixed(2)}, rms ${rms(sound).toFixed(4)}`);
    if (id.startsWith('loop-')) {
      // The step over the seam is an ordinary step of this sound.
      let largest = 0;
      for (let i = 1; i < sound.length; i++) largest = Math.max(largest, Math.abs(sound[i] - sound[i - 1]));
      assert.ok(Math.abs(sound[0] - sound[sound.length - 1]) <= largest, `${id}: seam`);
    } else assert.ok(Math.abs(sound[sound.length - 1]) < 0.02, `${id}: ends in silence`);
  }
});

test('R425: the result jingles are stereo, finite and end in silence', () => {
  const render = createRenderer();
  for (const name of Object.keys(JINGLES)) {
    const channels = render({ kind: 'sound', name });
    assert.equal(channels.length, 2, name);
    for (const channel of channels) {
      assert.ok(channel.every(Number.isFinite) && peak(channel) <= 1 && rms(channel) > 0.02, name);
      assert.ok(Math.abs(channel[channel.length - 1]) < 0.01, `${name}: ends in silence`);
    }
  }
});

test('R425: the songs: our own, loop points inside, one that plays through and pieces that hold the same music where they overlap', () => {
  assert.equal(new Set([...RACE_TRACKS, ...MENU_TRACKS].map(track => track.id)).size, Object.keys(SONGS).length, 'every song is played');
  for (const track of [...RACE_TRACKS, ...MENU_TRACKS]) {
    assert.ok(track.synth && !track.file, track.id);
    const song = SONGS[track.synth];
    assert.ok(songSeconds(song) > 90 && songSeconds(song) < 200, `${track.id}: ${songSeconds(song)} s`);
    assert.ok(loopSeconds(song) >= 0 && loopSeconds(song) < songSeconds(song) - 30, track.id);
    assert.equal(track.chunks.count, Math.ceil(track.samples / PIECE.step));
    const render = createRenderer(), middle = Math.floor(track.chunks.count / 2);
    // Rendered apart, in the other order: the crossfade between two pieces is between equal samples.
    const later = createRenderer()({ kind: 'piece', name: track.synth, piece: middle + 1 });
    const sooner = render({ kind: 'piece', name: track.synth, piece: middle });
    const overlap = 2 * PIECE.pad;
    for (const channel of [0, 1]) {
      const end = sooner[channel].subarray(-overlap), start = later[channel].subarray(0, overlap);
      assert.ok(end.every((value, i) => value === start[i]), `${track.id}: piece ${middle} meets ${middle + 1}`);
      assert.ok(sooner[channel].every(Number.isFinite) && peak(sooner[channel]) <= 1 && rms(sooner[channel]) > 0.05, track.id);
    }
  }
});

test('R425: the track studio still finds everything it takes from the game', async () => {
  const { build } = await import('esbuild');
  const result = await build({
    entryPoints: ['development/studio/studio.js', 'development/studio/camera-stage.js'], bundle: true, format: 'esm', splitting: true,
    outdir: 'development/output/studio-check', write: false, logLevel: 'silent', logLimit: 0, external: ['*.woff2'],
  }).catch((error: { errors: unknown[] }) => error);
  assert.deepEqual(result.errors, []);
});
