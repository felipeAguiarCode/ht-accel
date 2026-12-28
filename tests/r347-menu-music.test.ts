// R347: a new eurobeat for the menus, original, from the project's generator in a new style (select: a character-select
// feel — jazz-funk piano, brass, a sing-along hook — as eurobeat), streamed by a radio of its own from the title to
// the setup. The music fades to silence when loading starts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { composeSong, planSong } from '../development/audio-studio/eurobeat/compose.ts';
import { ALL_STYLE_IDS, STYLES, STYLE_IDS } from '../development/audio-studio/eurobeat/styles.ts';
import { GAME_PLAYLIST, MENU_SONG } from '../development/audio-studio/eurobeat/playlist.ts';
import { titleIsFree } from '../development/audio-studio/eurobeat/titles.ts';
import { MENU_CUT, MENU_MANIFEST_URL, createMenuMusic } from '../src/audio/menuMusic.ts';
import type { EurobeatRadio } from '../src/audio/music.ts';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const mod = (value: number, n: number) => ((value % n) + n) % n;

test('R347: the select style is only forced (never drawn in a batch); the radio keeps its four styles', () => {
  assert.ok(ALL_STYLE_IDS.includes('select'));
  assert.ok(!STYLE_IDS.includes('select'));
  assert.equal(STYLES.select.weight, 0);
  assert.deepEqual([...STYLE_IDS], ['classic', 'millennium', 'hyper', 'uplift']);
  for (let seed = 1; seed <= 60; seed++) assert.notEqual(planSong({ seed: seed * 7919 }).style, 'select');
  assert.ok(STYLES.select.sevenths && STYLES.select.comp);
  assert.equal(STYLES.select.home, 2, 'a major key');
});

test('R347: the menus\' song: original title, bright major key, seventh chords, piano all through, funk bass, everything in key', () => {
  const plan = planSong(MENU_SONG);
  assert.equal(plan.style, 'select');
  assert.equal(plan.title, MENU_SONG.title);
  assert.ok(titleIsFree(plan.title), 'not a known title');
  assert.ok(plan.bpm >= 150 && plan.bpm <= 156, `${plan.bpm} BPM`);
  assert.equal(plan.home, 2);
  assert.ok(plan.extras.piano);
  const song = composeSong(plan);
  const barOf = (time: number) => Math.min(song.bars - 1, Math.floor(time / song.barSeconds + 1e-6));
  // Seventh chords: the stabs of a chorus bar sound four pitch classes.
  const chorus = song.sections.find(section => section.name === 'chorus')!;
  const stabs = song.events.filter(event => event.part === 'stab' && barOf(event.start) === chorus.startBar);
  const firstHit = stabs.filter(event => Math.abs(event.start - stabs[0].start) < 1e-6);
  assert.equal(new Set(firstHit.map(event => mod(event.note, 12))).size, 4, 'maj7 / m7 / dominant 7th');
  // The piano comps in the chorus and the riff too, not only the verse.
  for (const name of ['chorus', 'riff', 'verse'] as const) {
    const section = song.sections.find(each => each.name === name)!;
    assert.ok(song.events.some(event => event.part === 'piano' && barOf(event.start) >= section.startBar && barOf(event.start) < section.startBar + section.bars), `piano in the ${name}`);
  }
  // The funk bass: seven notes a bar outside the turnarounds, off the beat too.
  if (plan.bass === 'funk') {
    const bar = song.sections.find(section => section.name === 'chorus')!.startBar + 1;
    const notes = song.events.filter(event => event.part === 'bass' && barOf(event.start) === bar);
    assert.ok(notes.length >= 5, `${notes.length} bass notes`);
    assert.ok(notes.some(event => mod(Math.round((event.start - bar * song.barSeconds) / (song.barSeconds / 16)), 4) === 3), 'a 16th off the beat');
  }
  // Every pitched note in the key of its bar (natural minor of the relative minor; the raised 7th only over chord 7).
  for (const event of song.events) {
    if (['kick', 'clap', 'snare', 'hat', 'ohat', 'crash', 'rcrash', 'riser', 'tamb', 'tom'].includes(event.part)) continue;
    const bar = barOf(event.start);
    const key = plan.tonic + song.transpose[bar];
    const degree = mod(event.note - key, 12);
    // The bar after the last one is the loop's (the riff, back in the home key): the bass approaches it.
    const following = bar + 1 < song.bars ? bar + 1 : song.loopBar;
    const next = song.transpose[following];
    const inKey = (shift: number) => MINOR.includes(mod(event.note - plan.tonic - shift, 12)) || (degree === 11 && (song.chords[bar] === 7 || song.chords[following] === 7));
    assert.ok(inKey(song.transpose[bar]) || (event.part === 'bass' && inKey(next)), `${event.part} ${event.note} over chord ${song.chords[bar]} at bar ${bar}`);
  }
  // Sung on vowels only (no lyrics), a hook repeated in the chorus.
  assert.ok(song.events.filter(event => event.part === 'vox').every(event => typeof event.vowel === 'number'));
});

test('R347: the radio\'s songs keep their triads and their piano only in the verses and the breakdown', () => {
  for (const request of GAME_PLAYLIST) {
    const song = composeSong(planSong(request));
    const barOf = (time: number) => Math.min(song.bars - 1, Math.floor(time / song.barSeconds + 1e-6));
    const byHit = new Map<number, Set<number>>();
    for (const event of song.events.filter(each => each.part === 'stab')) {
      const at = Math.round(event.start * 1000);
      byHit.set(at, (byHit.get(at) ?? new Set()).add(mod(event.note, 12)));
    }
    assert.ok([...byHit.values()].every(classes => classes.size <= 3), `${request.title}: triads`);
    for (const event of song.events.filter(each => each.part === 'piano')) {
      const section = song.sections.find(each => barOf(event.start) >= each.startBar && barOf(event.start) < each.startBar + each.bars)!;
      assert.ok(section.name === 'verse' || section.name === 'bridge', `${request.title}: piano in the ${section.name}`);
    }
    assert.ok(!song.events.some(event => event.part === 'bass') || planSong(request).bass !== 'funk');
  }
});

test('the rock soundtrack ships chunks for the menu and race playlists', () => {
  assert.equal(MENU_MANIFEST_URL, 'assets/audio/music/rock-menu.json');
  const root = resolve(project, 'dist', 'assets', 'audio', 'music');
  for (const playlist of ['rock.json', 'rock-menu.json']) {
    const { tracks } = JSON.parse(readFileSync(resolve(root, playlist), 'utf8'));
    assert.ok(tracks.length >= 2);
    for (const { chunks } of tracks) {
      for (let index = 0; index < chunks.count; index++) {
        const file = resolve(root, chunks.pattern.replace('{n}', String(index).padStart(2, '0')));
        assert.equal(readFileSync(file).subarray(0, 4).toString('ascii'), 'OggS');
      }
    }
  }
});

// ---- the menu radio, on a fake audio graph ----

interface Ramp { kind: string; value: number; time: number }
function param(initial: number) {
  const calls: Ramp[] = [];
  return {
    value: initial, calls,
    setValueAtTime(value: number, time: number) { calls.push({ kind: 'set', value, time }); },
    linearRampToValueAtTime(value: number, time: number) { calls.push({ kind: 'linear', value, time }); },
    exponentialRampToValueAtTime(value: number, time: number) { calls.push({ kind: 'exp', value, time }); },
    cancelScheduledValues() { calls.push({ kind: 'cancel', value: 0, time: 0 }); },
  };
}
function fakeContext() {
  const node = () => ({ connect(next: unknown) { return next; }, disconnect() { /* */ } });
  const context = {
    currentTime: 0,
    createBiquadFilter: () => ({ ...node(), type: '', frequency: param(0), Q: param(1) }),
    createGain: () => ({ ...node(), gain: param(1) }),
  };
  return context;
}
function fakeRadio() {
  const log: boolean[] = [];
  let disposed = 0;
  const radio: EurobeatRadio = {
    update(playing) { log.push(playing); },
    newRace() { /* */ },
    onTrack() { /* */ },
    debug: () => ({ playing: log[log.length - 1] ?? false, track: 'RISING DREAM AGAIN', position: 1, ready: [0], pending: [], tracks: 1, pieces: 3, bytes: 1, streaming: true }),
    dispose() { disposed += 1; },
  };
  return { radio, log, disposed: () => disposed };
}

test('R347/R348: the menu radio plays while asked, is let go when the menus are left, and starting a race fades it to silence', () => {
  const context = fakeContext();
  const radios: ReturnType<typeof fakeRadio>[] = [];
  const music = createMenuMusic(context as unknown as AudioContext, {} as AudioNode, () => { const made = fakeRadio(); radios.push(made); return made.radio; });
  music.update(false);
  assert.equal(radios.length, 0, 'nothing built before the menus ask');
  music.update(true);
  music.update(true);
  assert.equal(radios.length, 1);
  assert.deepEqual(radios[0].log, [true, true]);
  assert.equal(music.debug().alive, true);
  // A screen that is not a menu: the radio's own fade, let go after MENU_CUT.idle.
  music.update(false);
  context.currentTime = MENU_CUT.idle + 0.01;
  music.update(false);
  assert.equal(radios[0].disposed(), 1);
  assert.equal(music.debug().alive, false);
  // Back in the menus: a new radio (the song from the top).
  music.update(true);
  assert.equal(radios.length, 2);
  // Race start: the gain falls to 0 and the lowpass dives; nothing restarts while the menus still ask.
  context.currentTime = 10;
  music.cut();
  const debug = music.debug();
  assert.equal(debug.cut, true);
  assert.equal(debug.cuts, 1);
  music.update(true);
  assert.equal(radios.length, 2, 'no restart under the shutter');
  context.currentTime = 10 + MENU_CUT.dive + MENU_CUT.release + 0.01;
  music.update(true);
  assert.equal(radios[1].disposed(), 1, 'let go after the dive');
  assert.equal(radios.length, 2, 'latched until the menus are left');
  music.update(false);
  music.update(true);
  assert.equal(radios.length, 3, 'the next visit to the menus plays it again');
  assert.equal(MENU_CUT.dive, 0.2, 'the menu music fades over 0.2 seconds');
});

test('The menu song fades when loading starts and only plays in the garage', () => {
  const main = read('src', 'main.ts');
  assert.match(main, /audio\.cutMenuMusic\(\);\s*audio\.playRev\(selectedCar\);/);
  assert.match(main, /audio\.updateMenuMusic\(mode === 'garage' && !raceLoading\);/);
  const audio = read('src', 'audio.ts');
  assert.match(audio, /updateMenuMusic\(playing\) \{ if \(running\(\)\) graph!\.menuMusic\.update\(playing && enabled && !soundstageSource\); \},/);
  assert.match(audio, /const menuMusic = createMenuMusic\(context, mixer\.buses\.music\);/);
});
