import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { openGame } from '../../headless/driver.mjs';

// Render the delivered Web Audio patches offline, through the game's usual RPM loop mixer.
const cars = {
  anthracite: { styles: ['plain', 'veil', 'solar'], idle: 950, limit: 8600, hasRev: true },
  bassline: { styles: ['plain', 'pulse', 'apex'], idle: 700, limit: 7600 },
  'bone-shaker': { styles: ['plain', 'maniacs', 'teku'], idle: 850, limit: 7200, hasRev: true },
  'celero-gt': { styles: ['plain', 'teku', 'apex'], idle: 1200, limit: 8400, hasRev: true, hasOffline: true },
  chicane: { styles: ['plain', 'team', 'sakura'], idle: 850, limit: 8000, hasRev: true, hasOffline: true },
  'deora-ii': { styles: ['plain', 'teku', 'sunset'], idle: 700, limit: 7200 },
  hollowback: { styles: ['plain', 'pulse', 'rally'], idle: 850, limit: 8000, hasRev: true, hasOffline: true },
  'porsche-917-rsai': { styles: ['plain', 'gulf', 'hippie'], idle: 1200, limit: 8400, hasRev: true, hasOffline: true },
  'power-rage': { styles: ['plain', 'pulse', 'carbon'], idle: 900, limit: 9000, hasRev: true },
  'rd-02': { styles: ['plain', 'ion', 'ember'], idle: 4800, limit: 36000, ratio: 4, hasRev: true },
  rivited: { styles: ['plain', 'inferno', 'glacier'], idle: 700, limit: 7200 },
  'twin-mill': { styles: ['plain', 'teku', 'metal'], idle: 850, limit: 6500, hasRev: true, hasOffline: true },
};
const source = resolve('source-assets/procedural-cars/vehicles');
const relative = 'engine/procedural';
const output = resolve('dist/assets/audio', relative);
const rate = 32000;
const indexPath = join(output, 'index.json');
const only = process.argv.find(arg => arg.startsWith('--only='))?.slice(7).split(',');
if (only?.some(id => !Object.hasOwn(cars, id))) throw Error('Unknown engine in --only');
const index = only ? JSON.parse(await readFile(indexPath, 'utf8')) : { baseUrl: 'assets/audio/', profiles: {}, files: [] };
if (only) index.files = index.files.filter(file => !only.some(id => file.id.startsWith(`proc-${id}-`)));
const tmp = await mkdtemp(join(tmpdir(), 'rosso-engine-audio-'));
await mkdir(output, { recursive: true });
const page = await openGame({ url: 'about:blank', outDir: tmp, mute: true });

function encode(id, duration, role, loop, input, filters = []) {
  const file = id + '.ogg';
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...input,
    ...(filters.length ? ['-af', filters.join(',')] : []),
    '-map_metadata', '-1', '-c:a', 'libvorbis', '-q:a', '4', join(output, file)], {
    input: input.includes('pipe:0') ? pcm : undefined,
  });
  if (result.error || result.status !== 0) throw Error(String(result.error ?? result.stderr));
  index.files.push({ id, file: `${relative}/${file}`, role, loop, duration, gainDb: 0,
    license: 'Fonte fornecida pelo mantenedor do Rosso Coast', credit: 'Pacotes autorais da garagem' });
}

let pcm;
try {
  for (const [id, car] of Object.entries(cars)) {
    if (only && !only.includes(id)) continue;
    const dir = join(source, id);
    const rev = await readFile(join(dir, 'src/rev.ts'), 'utf8');
    const patch = car.hasOffline ? rev : rev
      .replace(/function synth\(\) \{\s+const ctx = soundContext\(\)/, 'function synth(ctx: OfflineAudioContext) {')
      .replace(/^    playFor\(ctx, rise .*\r?\n/m, '');
    if (!car.hasOffline && (patch === rev || !patch.includes('function synth(ctx: OfflineAudioContext)') || /playFor\(ctx, rise /.test(patch))) {
      throw Error(`A fonte de som mudou em ${id}`);
    }
    const bundle = await build({
      stdin: {
        contents: `${patch}
          globalThis.renderEngine = async (style, rpm, seconds) => {
            ${id === 'deora-ii' ? "setRaceSound(style === 'teku')" : 'setRaceSound(style)'};
            const rate = ${rate};
            const ctx = new OfflineAudioContext(1, Math.round(seconds * rate), rate);
            const rev = t => IDLE + (LIMIT - IDLE) * (t < 1.45 ? .96 * smooth(0, 1.45, t) : .96 * (1 - smooth(1.54, 2.3, t)));
            ${car.hasOffline ? 'synth(ctx, style)' : 'synth(ctx)'}(true, rpm ? () => rpm : rev, 4);
            const data = (await ctx.startRendering()).getChannelData(0);
            const overlap = rpm ? Math.round(rate * .055) : 0;
            const start = rpm ? Math.round(rate * .33) : 0;
            const samples = data.slice(start + overlap, rpm ? start + rate + overlap : undefined);
            for (let i = 0; i < overlap; i++) {
              const w = (1 - Math.cos(Math.PI * i / overlap)) / 2;
              const tail = samples.length - overlap + i;
              samples[tail] = samples[tail] * (1 - w) + data[start + i] * w;
            }
            let power = 0, peak = 0;
            for (const sample of samples) { power += sample * sample; peak = Math.max(peak, Math.abs(sample)); }
            if (!peak || !Number.isFinite(power)) throw Error('Empty engine sample');
            const gain = Math.min(.10 / Math.sqrt(power / samples.length), .85 / peak);
            for (let i = 0; i < samples.length; i++) samples[i] *= gain;
            const bytes = new Uint8Array(samples.buffer);
            let binary = '';
            for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
            return btoa(binary);
          }; `,
        resolveDir: join(dir, 'src'), loader: 'ts',
      },
      bundle: true, format: 'iife', write: false, minify: true,
    });
    await page.evaluate(bundle.outputFiles[0].text);
    for (const style of car.styles) {
      const key = style === 'plain' ? id : `${id}-${style}`;
      const alias = id === 'deora-ii' && style === 'sunset' ? id : null;
      if (alias) { index.profiles[key] = index.profiles[alias]; continue; }
      const raw = ['-f', 'f32le', '-ar', String(rate), '-ac', '1', '-i', 'pipe:0'];
      const layers = [];
      for (const rpm of [car.ratio ? 4800 : 1100, Math.round(car.limit * .57), Math.round(car.limit * .9)]) {
        const clip = `proc-${key}-${rpm}`;
        pcm = Buffer.from(await page.evaluate(`renderEngine(${JSON.stringify(style)}, ${rpm}, 1.5)`), 'base64');
        encode(clip, 1, 'engine', true, raw);
        layers.push({ id: clip, rpm: rpm / (car.ratio ?? 1) });
      }
      const revId = `proc-${key}-rev`;
      if (car.hasRev) {
        const wav = join(dir, 'audio', `${style === 'plain' ? 'normal' : style}.wav`);
        encode(revId, 5, 'ui-rev', false, ['-i', wav], ['volume=-3dB']);
      } else {
        pcm = Buffer.from(await page.evaluate(`renderEngine(${JSON.stringify(style)}, 0, 2.38)`), 'base64');
        encode(revId, 2.38, 'ui-rev', false, raw, ['afade=t=out:st=2.05:d=0.33']);
      }
      index.profiles[key] = { rev: revId, layers };
      console.log(key);
    }
  }
  if (!only || only.includes('bassline')) for (const [style, bpm] of [['teku', 126], ['pulse', 114], ['apex', 156]]) {
    index.files = index.files.filter(file => file.id !== `bassline-radio-${style}`);
    encode(`bassline-radio-${style}`, 32 * 60 / bpm, 'music', true,
      ['-i', join(source, 'bassline', 'audio', `${style}.wav`)], ['volume=-8dB']);
  }
  await writeFile(indexPath, JSON.stringify(index, null, 2) + '\n');
} finally {
  await page.close();
}
