import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { EUROBEAT_TRACKS, LOOP_BAR, SECTIONS, chordSemitones, composeTrack, degreeSemitones, renderTrack } from '../development/audio-studio/eurobeat/eurobeat';

const STEP = (song: ReturnType<typeof composeTrack>) => song.barSeconds / 16;
const stepOf = (song: ReturnType<typeof composeTrack>, seconds: number) => Math.round(seconds / STEP(song));

test('four original eurobeat songs at 150–160 BPM, 48 bars, looping back to the riff after the intro', () => {
  assert.equal(EUROBEAT_TRACKS.length, 4);
  assert.equal(new Set(EUROBEAT_TRACKS.map(track => track.id)).size, 4);
  assert.equal(new Set(EUROBEAT_TRACKS.map(track => track.title)).size, 4);
  assert.equal(SECTIONS.reduce((sum, section) => sum + section.bars, 0), 48);
  for (const track of EUROBEAT_TRACKS) {
    assert.ok(track.bpm >= 150 && track.bpm <= 160, `${track.title}: ${track.bpm} BPM`);
    const song = composeTrack(track);
    assert.equal(song.bars, 48);
    assert.ok(Math.abs(song.duration - 48 * 4 * 60 / track.bpm) < 1e-9);
    assert.ok(Math.abs(song.loopStart - LOOP_BAR * song.barSeconds) < 1e-9);
    assert.equal(track.chorus.length, 8);
  }
});

test('the drums keep the eurobeat pulse: a kick on every beat (bar the two breaks), claps on 2 and 4, open hats on the off-beats', () => {
  for (const track of EUROBEAT_TRACKS) {
    const song = composeTrack(track);
    const kicks = song.events.filter(event => event.part === 'kick').map(event => stepOf(song, event.start));
    // Breaks: the last beat of the intro and the last two beats before the chorus.
    assert.equal(kicks.length, 48 * 4 - 3, track.title);
    assert.ok(kicks.every(step => step % 4 === 0));
    const claps = song.events.filter(event => event.part === 'clap').map(event => stepOf(song, event.start));
    assert.ok(claps.length > 80 && claps.every(step => step % 16 === 4 || step % 16 === 12), track.title);
    const openHats = song.events.filter(event => event.part === 'ohat').map(event => stepOf(song, event.start));
    assert.ok(openHats.length > 150 && openHats.every(step => step % 4 === 2), track.title);
    assert.ok(song.events.some(event => event.part === 'snare') && song.events.some(event => event.part === 'crash') && song.events.some(event => event.part === 'riser'));
  }
});

test('the bass jumps octaves in 8ths on the chord root', () => {
  for (const track of EUROBEAT_TRACKS) {
    const song = composeTrack(track);
    const riffBar = LOOP_BAR; // first riff bar
    const bass = song.events.filter(event => event.part === 'bass' && event.start >= riffBar * song.barSeconds - 1e-9 && event.start < (riffBar + 1) * song.barSeconds - 1e-9);
    assert.equal(bass.length, 8, track.title);
    const root = track.tonic + chordSemitones(song.chords[riffBar])[0];
    bass.forEach((event, index) => {
      assert.equal(stepOf(song, event.start) % 16, index * 2);
      assert.equal(event.note - (index % 2 ? 12 : 0), bass[0].note);
      assert.equal(((event.note - root) % 12 + 12) % 12, 0);
    });
  }
});

test('the riff, stabs and lead stay in the key (natural minor; the raised 7th only over the major V)', () => {
  for (const track of EUROBEAT_TRACKS) {
    const song = composeTrack(track);
    const natural = new Set([0, 2, 3, 5, 7, 8, 10]);
    for (const event of song.events) {
      if (!['riff', 'lead', 'soft', 'stab', 'pad', 'arp'].includes(event.part)) continue;
      const pc = ((event.note - track.tonic) % 12 + 12) % 12;
      const chord = song.chords[Math.min(song.bars - 1, Math.floor((event.start + 1e-6) / song.barSeconds))];
      assert.ok(natural.has(pc) || (pc === 11 && chord === 7), `${track.title} ${event.part} pc ${pc} over ${chord}`);
    }
    // The chorus melody is a real melody: many notes, several pitches, no leap over an octave and a half.
    const chorusStart = SECTIONS.slice(0, 4).reduce((sum, section) => sum + section.bars, 0) * song.barSeconds;
    const lead = song.events.filter(event => event.part === 'lead' && event.start >= chorusStart - 1e-9);
    assert.ok(lead.length >= 60, `${track.title}: ${lead.length} chorus notes`);
    assert.ok(new Set(lead.map(event => event.note)).size >= 5);
    for (let index = 1; index < lead.length; index++) assert.ok(Math.abs(lead[index].note - lead[index - 1].note) <= 18);
  }
  assert.equal(degreeSemitones(6, 7), 11);
  assert.equal(degreeSemitones(6, 0), 10);
});

test('rendering is deterministic, finite, stereo and normalized', () => {
  const a = renderTrack(1, 8000);
  const b = renderTrack(1, 8000);
  assert.equal(a.left.length, Math.ceil(a.song.duration * 8000));
  let peak = 0, energy = 0, side = 0, same = true;
  for (let k = 0; k < a.left.length; k++) {
    const l = a.left[k], r = a.right[k];
    assert.ok(Number.isFinite(l) && Number.isFinite(r));
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    energy += l * l;
    side += (l - r) ** 2;
    if (l !== b.left[k] || r !== b.right[k]) same = false;
  }
  assert.ok(same, 'same song, same samples');
  assert.ok(peak <= 0.9 + 1e-6 && peak > 0.85, `peak ${peak}`);
  assert.ok(Math.sqrt(energy / a.left.length) > 0.1, 'not silent');
  assert.ok(Math.sqrt(side / a.left.length) > 0.01, 'stereo');
});

test('the four songs of R169 left the game in R289: no file; the composer stays (npm run music -- --legacy)', () => {
  for (const track of EUROBEAT_TRACKS) {
    assert.ok(!existsSync(new URL(`../dist/assets/audio/music/${track.id}.mp3`, import.meta.url)), `${track.id}.mp3`);
    assert.ok(!existsSync(new URL(`../source-assets/audio/music/${track.id}.wav`, import.meta.url)), `${track.id}.wav`);
    const song = composeTrack(track);
    assert.ok(Math.abs(song.loopStart - LOOP_BAR * song.barSeconds) < 1e-9);
  }
});
