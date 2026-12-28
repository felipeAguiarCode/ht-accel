import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { batchSeed, chordDegrees, composeSong, generateSong, planSong, PITCHED, type GeneratedSong } from '../development/audio-studio/eurobeat/compose';
import { STYLES, STYLE_IDS } from '../development/audio-studio/eurobeat/styles';
import { KNOWN_TITLES, normalizeTitle, songTitle, titleIsFree } from '../development/audio-studio/eurobeat/titles';
import { TARGET_LUFS, loudness, renderGeneratedSong } from '../development/audio-studio/eurobeat/synth';
import { GAME_PLAYLIST } from '../development/audio-studio/eurobeat/playlist';
import { mulberry32 } from '../development/audio-studio/eurobeat/eurobeat';

// R288: the song generator (development/audio-studio/eurobeat/compose.ts, styles.ts, titles.ts, synth.ts) and its batch tool.

const SEEDS = Array.from({ length: 40 }, (_, index) => batchSeed(2026, index));
const step = (song: GeneratedSong) => song.barSeconds / 16;
const stepOf = (song: GeneratedSong, seconds: number) => Math.round(seconds / step(song));
const barOf = (song: GeneratedSong, seconds: number) => Math.min(song.bars - 1, Math.floor((seconds + 1e-6) / song.barSeconds));
const sectionAt = (song: GeneratedSong, bar: number) => song.sections.find(section => bar >= section.startBar && bar < section.startBar + section.bars)!;
const songs = new Map<number, GeneratedSong>();
const song = (seed: number) => { if (!songs.has(seed)) songs.set(seed, generateSong({ seed })); return songs.get(seed)!; };

test('a batch: Initial D tempos by style (most songs 150–165 BPM), original titles with katakana, reproducible', () => {
  const used = new Set<string>();
  const plans = SEEDS.map(seed => planSong({ seed }, used));
  for (const plan of plans) {
    const [low, high] = STYLES[plan.style].bpm;
    assert.ok(plan.bpm >= low && plan.bpm <= high && plan.bpm >= 145 && plan.bpm <= 170, `${plan.title}: ${plan.bpm} BPM (${plan.style})`);
    assert.ok(titleIsFree(plan.title), plan.title);
    assert.match(plan.jp, /^[゠-ヿ]+(・[゠-ヿ]+)*$/, `${plan.title}: ${plan.jp}`);
    assert.match(plan.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  }
  assert.equal(new Set(plans.map(plan => normalizeTitle(plan.title))).size, plans.length, 'no title twice in a batch');
  assert.ok(plans.filter(plan => plan.bpm >= 150 && plan.bpm <= 165).length / plans.length >= 0.7);
  assert.ok(new Set(plans.map(plan => plan.style)).size === STYLE_IDS.length, 'every style turns up in 40 songs');
  assert.ok(new Set(plans.map(plan => plan.key)).size >= 6, 'many keys');
  // The same seed gives the same song.
  assert.deepEqual(generateSong({ seed: SEEDS[3] }).events, song(SEEDS[3]).events);
});

test('forcing what a seed would pick, or pinning its title, changes nothing else; a forced style changes the song', () => {
  const plan = planSong({ seed: SEEDS[5] });
  const base = song(SEEDS[5]).events;
  assert.deepEqual(generateSong({ seed: SEEDS[5], style: plan.style }).events, base);
  assert.deepEqual(generateSong({ seed: SEEDS[5], title: 'SOME OTHER NAME' }).events, base);
  assert.equal(planSong({ seed: SEEDS[5], title: 'SOME OTHER NAME' }).title, 'SOME OTHER NAME');
  // A title taken by an earlier song in the batch is drawn again, the music stays.
  const taken = new Set([normalizeTitle(plan.title)]);
  const redrawn = planSong({ seed: SEEDS[5] }, taken);
  assert.notEqual(redrawn.title, plan.title);
  assert.deepEqual(generateSong({ seed: SEEDS[5], title: redrawn.title }).events, base);
  const other = STYLE_IDS.find(id => id !== plan.style)!;
  const forced = planSong({ seed: SEEDS[5], style: other });
  assert.equal(forced.style, other);
  assert.ok(forced.bpm >= STYLES[other].bpm[0] && forced.bpm <= STYLES[other].bpm[1]);
});

test('the full eurobeat form: intro, riff, A-melo, B-melo, chorus, second round, bridge, last chorus up a key, outro; the loop goes back to the riff', () => {
  for (const seed of SEEDS.slice(0, 8)) {
    const s = song(seed);
    assert.deepEqual(s.sections.map(section => section.name), ['intro', 'riff', 'verse', 'pre', 'chorus', 'riff', 'verse', 'pre', 'chorus', 'bridge', 'chorus', 'outro']);
    assert.equal(s.bars, 124);
    assert.equal(s.loopBar, 4);
    assert.ok(Math.abs(s.loopStart - 4 * s.barSeconds) < 1e-9);
    assert.ok(s.duration > 170 && s.duration < 210, `${s.plan.title}: ${s.duration.toFixed(0)} s`);
    const last = s.sections[10];
    assert.ok(s.plan.modulation === 1 || s.plan.modulation === 2);
    s.transpose.forEach((value, bar) => assert.equal(value, bar >= last.startBar ? s.plan.modulation : 0, `bar ${bar}`));
  }
  const radio = generateSong({ seed: SEEDS[0], form: 'radio' });
  assert.ok(radio.bars < 100 && radio.duration < 140, `radio cut ${radio.duration.toFixed(0)} s`);
  assert.equal(radio.sections.filter(section => section.name === 'chorus').length, 2);
});

test('genre drums: four on the floor with the breaks, claps on 2 and 4, snare rolls and toms, crash and reverse cymbal at the chorus', () => {
  for (const seed of SEEDS.slice(0, 8)) {
    const s = song(seed);
    const kicks = s.events.filter(event => event.part === 'kick').map(event => stepOf(s, event.start));
    assert.ok(kicks.every(at => at % 4 === 0));
    const breakBars = s.plan.bridge === 'break' ? 4 : 0;
    // Every beat but the intro's first two bars and last beat, the breakdown and the two beats before each chorus.
    const pres = s.sections.filter(section => section.name === 'pre').length;
    assert.equal(kicks.length, s.bars * 4 - 8 - 1 - breakBars * 4 - pres * 2, s.plan.title);
    const claps = s.events.filter(event => event.part === 'clap').map(event => stepOf(s, event.start));
    assert.ok(claps.length > 150 && claps.every(at => at % 16 === 4 || at % 16 === 12));
    for (const chorus of s.sections.filter(section => section.name === 'chorus')) {
      const at = chorus.startBar * s.barSeconds;
      assert.ok(s.events.some(event => event.part === 'crash' && Math.abs(event.start - at) < 1e-6), `crash at chorus bar ${chorus.startBar}`);
      assert.ok(s.events.some(event => event.part === 'rcrash' && event.start < at && event.start + event.dur > at - 1e-6), 'reverse cymbal into the chorus');
      // The B-melo ends in a 32nd-note snare roll.
      const roll = s.events.filter(event => event.part === 'snare' && event.start >= at - s.barSeconds && event.start < at);
      assert.ok(roll.length >= 8 && roll.some(event => event.dur < step(s) * 0.6), 'snare roll into the chorus');
      if (s.plan.extras.orch) assert.ok(s.events.some(event => event.part === 'orch' && Math.abs(event.start - at) < 1e-6), 'orchestra hit');
      if (s.plan.extras.tamb) assert.ok(s.events.some(event => event.part === 'tamb' && event.start >= at && event.start < at + s.barSeconds), 'tambourine');
    }
    assert.ok(s.events.some(event => event.part === 'tom') || s.events.filter(event => event.part === 'snare').length > 100);
    assert.ok(s.events.some(event => event.part === 'riser'));
  }
  assert.ok(SEEDS.slice(0, 8).some(seed => song(seed).events.some(event => event.part === 'tom')), 'tom fills');
});

test('the octave bass on the chord root, with turnarounds; the gallop variant in its style', () => {
  for (const seed of SEEDS.slice(0, 8)) {
    const s = song(seed);
    const bar = s.loopBar;
    const notes = s.events.filter(event => event.part === 'bass' && barOf(s, event.start) === bar);
    const root = s.plan.tonic + [0, 2, 3, 5, 7, 8, 10][s.chords[bar] === 7 ? 4 : s.chords[bar]];
    assert.ok(notes.length >= 6, `${s.plan.title}: ${notes.length} bass notes`);
    assert.equal(((notes[0].note - root) % 12 + 12) % 12, 0, 'downbeat on the root');
    assert.ok(notes.some(event => event.note === notes[0].note + 12), 'octave jumps');
    if (s.plan.bass === 'gallop') assert.equal(notes.length, 12);
  }
  assert.ok(SEEDS.some(seed => planSong({ seed }).bass === 'gallop'));
});

test('everything pitched stays in the key of its bar (natural minor; the raised 7th only over the major V); strong-beat melody notes are chord tones', () => {
  const natural = new Set([0, 2, 3, 5, 7, 8, 10]);
  for (const seed of SEEDS.slice(0, 8)) {
    const s = song(seed);
    for (const event of s.events) {
      if (!PITCHED.includes(event.part)) continue;
      const bar = barOf(s, event.start);
      const inKey = (key: number) => { const pc = ((event.note - s.plan.tonic - key) % 12 + 12) % 12; return natural.has(pc) || (pc === 11 && s.chords[bar] === 7); };
      // The bar before the key change may already lead into the new key (the bass's step into the next root).
      const next = s.transpose[bar + 1 < s.bars ? bar + 1 : s.loopBar];
      assert.ok(inKey(s.transpose[bar]) || (next !== s.transpose[bar] && event.part === 'bass' && inKey(next)), `${s.plan.title} ${event.part} note ${event.note} over ${s.chords[bar]} at bar ${bar}`);
    }
    const vox = s.events.filter(event => event.part === 'vox');
    for (const event of vox) {
      const at = stepOf(s, event.start);
      if (at % 4 !== 0) continue;
      const bar = barOf(s, event.start);
      const chord = s.chords[bar];
      const pc = ((event.note - s.plan.tonic - s.transpose[bar]) % 12 + 12) % 12;
      const tones = chordDegrees(chord).map(degree => [0, 2, 3, 5, 7, 8, 10][degree] + (chord === 7 && degree === 6 ? 1 : 0));
      assert.ok(tones.includes(pc), `${s.plan.title}: vox pc ${pc} on a beat over chord ${chord}`);
    }
  }
});

test('the singer: synthesized vowels in the verses, B-melo and choruses only, a singer\'s range, a repeated hook, the last chorus up a key', () => {
  for (const seed of SEEDS.slice(0, 8)) {
    const s = song(seed);
    const vox = s.events.filter(event => event.part === 'vox');
    assert.ok(vox.length > 300, `${s.plan.title}: ${vox.length} sung notes`);
    for (const event of vox) {
      const name = sectionAt(s, barOf(s, event.start)).name;
      assert.ok(name === 'verse' || name === 'pre' || name === 'chorus', `vox in ${name}`);
      assert.ok(event.vowel! >= 0 && event.vowel! <= 4);
      assert.ok(event.note >= 48 && event.note <= 86, `vox note ${event.note}`);
    }
    // Singable: no leap over an octave inside a two-bar phrase, nor over a tenth from one phrase to the next.
    for (let k = 1; k < vox.length; k++) {
      if (vox[k].start - vox[k - 1].start > s.barSeconds) continue;
      const samePhrase = Math.floor(barOf(s, vox[k].start) / 2) === Math.floor(barOf(s, vox[k - 1].start) / 2);
      assert.ok(Math.abs(vox[k].note - vox[k - 1].note) <= (samePhrase ? 12 : 16), `${s.plan.title}: leap ${vox[k - 1].note} → ${vox[k].note} at bar ${barOf(s, vox[k].start)}`);
    }
    const choruses = s.sections.filter(section => section.name === 'chorus');
    // A phrase's notes from its third 16th on (a phrase that ends on a push ties into the next one's downbeat).
    const phrase = (start: number) => vox.filter(event => event.start >= (start * 16 + 2) * step(s) - 1e-6 && event.start < (start + 2) * s.barSeconds - 1e-6)
      .map(event => [stepOf(s, event.start - start * s.barSeconds), event.note] as const);
    // The hook comes back: the first and third phrases of a chorus are the same.
    const first = phrase(choruses[0].startBar), third = phrase(choruses[0].startBar + 4);
    assert.deepEqual(third.map(([at]) => at), first.map(([at]) => at));
    // The last chorus sings the first one's melody a key higher.
    const last = phrase(choruses[2].startBar + 4).map(([at, note]) => [at, note - s.plan.modulation]);
    assert.deepEqual(last, third);
    // The B-melo ends on a long held note into the chorus.
    const pre = s.sections.find(section => section.name === 'pre')!;
    assert.ok(vox.some(event => barOf(s, event.start) === pre.startBar + 6 && event.dur >= step(s) * 20), 'held note before the chorus');
  }
});

test('the arrangement: riff in the intro, riff and outro sections; strings, stabs, arpeggios; the optional colours turn up across a batch', () => {
  for (const seed of SEEDS.slice(0, 8)) {
    const s = song(seed);
    const riffBars = new Set(s.events.filter(event => event.part === 'riff').map(event => sectionAt(s, barOf(s, event.start)).name));
    assert.ok(riffBars.has('riff') && riffBars.has('intro') && riffBars.has('outro'));
    assert.ok(!riffBars.has('verse') && !riffBars.has('chorus'), 'the riff leaves room for the singer');
    for (const part of ['stab', 'strings', 'arp', 'bass', 'hat', 'ohat'] as const) assert.ok(s.events.some(event => event.part === part), part);
    // The intro opens the riff's filter bar by bar.
    const tones = s.events.filter(event => event.part === 'riff' && barOf(s, event.start) < 4).map(event => event.tone!);
    assert.ok(tones.length && tones[0] < tones[tones.length - 1] && tones[tones.length - 1] < 1);
    if (s.plan.bridge === 'solo') assert.ok(s.events.some(event => event.part === 'solo'));
  }
  const parts = new Set(SEEDS.flatMap(seed => song(seed).events.map(event => event.part)));
  for (const part of ['piano', 'harp', 'bell', 'orch', 'tamb', 'brass', 'solo', 'pad', 'lead'] as const) assert.ok(parts.has(part), `${part} in some song`);
});

test('titles: never a known Initial D / Super Eurobeat title, nor one that contains a known multi-word title', () => {
  for (const known of KNOWN_TITLES) assert.equal(titleIsFree(known), false, known);
  assert.equal(titleIsFree('Night of Fire'), false);
  assert.equal(titleIsFree('RUNNING IN THE 90S AGAIN'), false);
  assert.equal(titleIsFree('SKYLINE DREAM'), false, 'no car names');
  assert.equal(titleIsFree('NEON APEX'), false, 'nor the game\'s own songs');
  const rng = mulberry32(99);
  const used = new Set<string>();
  for (let k = 0; k < 500; k++) {
    const { title, jp } = songTitle(rng, used);
    assert.ok(titleIsFree(title) && jp.length > 0 && !jp.includes('・・'), title);
  }
  assert.equal(used.size, 500);
});

test('loudness meter (ITU-R BS.1770): a 1 kHz sine at -20 dBFS on both channels reads -20 LUFS', () => {
  const sampleRate = 48000;
  const left = new Float32Array(sampleRate * 3);
  for (let k = 0; k < left.length; k++) left[k] = 0.1 * Math.sin(2 * Math.PI * 1000 * k / sampleRate);
  assert.ok(Math.abs(loudness(left, left, sampleRate) + 20) < 0.3, `${loudness(left, left, sampleRate)}`);
  assert.ok(Math.abs(loudness(left, new Float32Array(left.length), sampleRate) + 23) < 0.3, 'one channel: 3 dB less');
});

test('render: deterministic, finite, stereo, at the loudness of the game\'s songs under a -1 dBFS ceiling', () => {
  const s = generateSong({ seed: SEEDS[1], form: 'radio' });
  const a = renderGeneratedSong(s, 8000);
  const b = renderGeneratedSong(s, 8000);
  assert.equal(a.left.length, Math.ceil(s.duration * 8000));
  let peak = 0, side = 0, same = true;
  for (let k = 0; k < a.left.length; k++) {
    const l = a.left[k], r = a.right[k];
    assert.ok(Number.isFinite(l) && Number.isFinite(r));
    peak = Math.max(peak, Math.abs(l), Math.abs(r));
    side += (l - r) ** 2;
    if (l !== b.left[k] || r !== b.right[k]) same = false;
  }
  assert.ok(same, 'same song, same samples');
  assert.ok(peak <= 0.891 && peak > 0.7, `peak ${peak}`);
  assert.ok(Math.sqrt(side / a.left.length) > 0.01, 'stereo');
  const lufs = loudness(a.left, a.right, 8000);
  assert.ok(Math.abs(lufs - TARGET_LUFS) < 0.6, `${lufs} LUFS`);
  // A part alone renders only that part (the balance check of the skill).
  const kick = renderGeneratedSong(s, 8000, { master: false, parts: ['kick'], seconds: 8 });
  assert.equal(kick.left.length, 64000);
  assert.ok(kick.left.some(value => value !== 0));
});

test('the generator keeps the list of 30 original full-length tracks in all four styles (R423: none ships with the game)', () => {
  assert.equal(GAME_PLAYLIST.length, 30);
  const used = new Set<string>();
  const plans = GAME_PLAYLIST.map(request => planSong(request, used));
  assert.deepEqual([...new Set(plans.map(plan => plan.style))].sort(), [...STYLE_IDS].sort());
  for (const key of ['id', 'title', 'seed'] as const) assert.equal(new Set(plans.map(plan => plan[key])).size, plans.length, `unique ${key}s`);
  assert.ok(new Set(plans.map(plan => plan.bpm)).size >= 12, 'varied tempos');
  assert.ok(new Set(plans.map(plan => plan.key)).size >= 12, 'varied keys');
  plans.forEach((plan, index) => {
    assert.equal(plan.title, GAME_PLAYLIST[index].title, 'the pinned title');
    assert.ok(titleIsFree(plan.title));
    assert.match(plan.jp, /[\u30A1-\u30FA]/u);
    assert.equal(plan.form, 'full');
  });
  for (const plan of plans) {
    const composed = composeSong(plan);
    assert.ok(composed.duration > 170 && composed.duration < 210, `${plan.id}: ${composed.duration} s`);
    assert.ok(composed.loopStart > 0 && composed.loopStart < composed.duration, plan.id);
  }
});

test('batch tool: --generate with --dry writes a catalogue (json and md) with titles, styles, BPM, keys and the playlist lines', () => {
  const folder = mkdtempSync(join(tmpdir(), 'rosso-music-'));
  try {
    const script = fileURLToPath(new URL('../development/audio-studio/eurobeat/render-music.mjs', import.meta.url));
    execFileSync(process.execPath, ['--import', 'tsx', script, '--generate=5', '--seed=77', '--dry', `--out=${folder}`], { stdio: 'pipe' });
    const catalog = JSON.parse(readFileSync(join(folder, 'catalog.json'), 'utf8'));
    assert.equal(catalog.songs.length, 5);
    assert.equal(catalog.batchSeed, 77);
    catalog.songs.forEach((entry: { seed: number; title: string; bpm: number; style: string; key: string; request: { seed: number; title: string } }, index: number) => {
      const plan = planSong({ seed: batchSeed(77, index) });
      assert.equal(entry.seed, plan.seed);
      assert.equal(entry.bpm, plan.bpm);
      assert.equal(entry.style, plan.style);
      assert.equal(entry.request.title, entry.title);
    });
    const markdown = readFileSync(join(folder, 'catalog.md'), 'utf8');
    for (const entry of catalog.songs) assert.ok(markdown.includes(entry.title));
    assert.ok(markdown.includes('GAME_PLAYLIST'));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
