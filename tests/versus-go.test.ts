import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { VERSUS_ROLL, versusRoll } from '../src/battle/arrival.ts';
import { rivalById, rivalPaint, ALL_RIVALS } from '../src/battle/rivals.ts';
import { RIVAL_LINES } from '../src/battle/lines.ts';
import { VERSUS } from '../src/ui/versusScreen.ts';
import { GO_VOICE } from '../src/audio/arcade.ts';
import { START_LIGHTS } from '../src/ui/startLights.ts';

const root = resolve(import.meta.dirname, '..');

test('VS roll-in (R220): both cars come up together from behind and stop at their slots as the VS is drawn', () => {
  const start = versusRoll(0);
  assert.equal(start.behind, VERSUS_ROLL.back);
  assert.ok(start.speed > 35 && start.speed < 110, `${start.speed} km/h`);
  assert.ok(start.brake > 0.5);
  // Even braking: the speed falls in a straight line, the distance left shrinks to zero.
  let last = start;
  for (let t = 0.1; t <= VERSUS_ROLL.seconds + 1e-9; t += 0.1) {
    const pose = versusRoll(t);
    assert.ok(pose.behind <= last.behind && pose.speed <= last.speed + 1e-9);
    last = pose;
  }
  const end = versusRoll(VERSUS_ROLL.seconds);
  assert.ok(end.stopped && end.behind === 0 && end.speed === 0 && end.brake === 0);
  assert.ok(versusRoll(VERSUS_ROLL.seconds + 2).stopped);
  // Together: the rival a little further back but faster, level within a couple of metres all the way, both still at the same moment.
  for (let t = 0; t <= VERSUS_ROLL.seconds; t += 0.1) assert.ok(Math.abs(versusRoll(t).behind - versusRoll(t, VERSUS_ROLL.rivalBack).behind) <= 2);
  assert.ok(versusRoll(VERSUS_ROLL.seconds, VERSUS_ROLL.rivalBack).stopped);
  // They stop before the screen can be skipped is long over, and the drawn VS fills in while they roll.
  assert.ok(VERSUS_ROLL.seconds < VERSUS.seconds - 2);
  assert.ok(VERSUS.impactAt < VERSUS_ROLL.seconds && VERSUS.impactAt >= 0.9);
  const screen = readFileSync(resolve(root, 'src', 'ui', 'versusScreen.ts'), 'utf8');
  const css = readFileSync(resolve(root, 'src', 'styles', 'battle.css'), 'utf8');
  assert.ok(screen.includes('clip-path="url(#vs-${letter}-face)"'));
  assert.match(css, /\.vs-metal \{ fill: url\(#vs-metal\)/);
  assert.doesNotMatch(css, /\.vs-mark::(?:before|after)/);
});

test('GO! (R227): the big word at the green and the announcer\'s voice, CC0 and credited', () => {
  const lights = readFileSync(resolve(root, 'src', 'ui', 'startLights.ts'), 'utf8');
  const hud = readFileSync(resolve(root, 'src', 'styles', 'hud.css'), 'utf8');
  assert.match(lights, />GO!<\/text>/);
  assert.match(hud, /\.rh-go\.on \{ animation: rh-go/);
  assert.ok(START_LIGHTS.goTime >= 1 && START_LIGHTS.goTime <= 1.6);
  // The voice: a Kenney Voiceover Pack line (CC0), processed into dist, listed in the audio index and the credits.
  const manifest = JSON.parse(readFileSync(resolve(root, 'assets.manifest.json'), 'utf8')) as { id: string; license: string; output: string | null; from?: { archive: string; member: string } }[];
  const voice = manifest.find(entry => entry.id === GO_VOICE.id)!;
  assert.ok(voice);
  assert.equal(voice.license, 'CC0-1.0');
  assert.deepEqual(voice.from, { archive: 'kenney-voiceover-pack', member: 'Male/go.ogg' });
  assert.ok(existsSync(resolve(root, voice.output!)));
  assert.match(readFileSync(resolve(root, 'dist', 'assets', 'audio', 'audio-index.json'), 'utf8'), /"voice-go"/);
  assert.match(readFileSync(resolve(root, 'dist', 'assets', 'CREDITS.txt'), 'utf8'), /audio\/sfx\/voice-go\.mp3\s+"Voiceover Pack: Male\/go\.ogg" by Kenney/);
  // Played with the GO of the countdown, with its slap echo.
  const arcade = readFileSync(resolve(root, 'src', 'audio', 'arcade.ts'), 'utf8');
  assert.match(arcade, /layer\(GO_VOICE\.id, GO_VOICE\.volume, 0, jingles\)/);
  assert.ok(GO_VOICE.echoes.every(([delay, volume]) => delay > 0 && volume < GO_VOICE.volume));
});

test('R298: the VS band keeps each line on one line and inside the band; the plate keeps the whole car name at 1024 px', () => {
  const screen = readFileSync(resolve(root, 'src', 'ui', 'versusScreen.ts'), 'utf8');
  const css = readFileSync(resolve(root, 'src', 'styles', 'battle.css'), 'utf8');
  assert.match(css, /\.vs-band b \{ display: block; white-space: nowrap;/);
  assert.match(css, /\.vs-band small \{ display: block; white-space: nowrap;/);
  // Fitted when shown, and again once the fonts are in (their widths differ from the fallback's).
  // R340: the plates' nicks are fitted at the same moments (fitPlates).
  assert.match(screen, /root\.classList\.remove\('hidden'\);\s*fitBand\(band\);\s*fitPlates\(root\);\s*\/\/[^\n]*\n\s*void document\.fonts\?\.ready\.then\(\(\) => \{ if \(band\.isConnected\) \{ fitBand\(band\); fitPlates\(root\); \} \}\);/);
  assert.match(screen, /fitLines\(band\.querySelectorAll<HTMLElement>\('b, small'\), 0\.4\)/, 'never below 40% of the base size');
  assert.match(screen, /size > base \* floor/);
  // 10.3vw: 132 px from 1280 px wide (unchanged), 105 px at 1024, so the MACHINE line gains 27 px there.
  assert.match(css, /\.vs-plate \.face-lg \.face-portrait \{ width: clamp\(96px, 10\.3vw, 132px\);/);
  assert.ok(Math.abs(1280 * 0.103 - 132) < 0.5);
});
