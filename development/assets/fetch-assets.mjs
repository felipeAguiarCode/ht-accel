#!/usr/bin/env node
// Downloads third-party font sources listed in assets.manifest.json.
//
//   node development/assets/fetch-assets.mjs [--recheck-licenses] [--update] [--only=id,id]
//
// * Each entry with a `url` is downloaded to source-assets/fonts/<id>.<ext>.
//   A file that is already present and matches the manifest sha256 is skipped.
// * Entries with `archive: "zip"` are also unpacked (only whitelisted file types,
//   sanitized paths) into source-assets/<kind>/<id>/.
// * Entries with `from: {archive, member}` point at a file inside such an archive;
//   their sha256 is the hash of that extracted member.
// * The license on each entry's `page` is re-checked once (stored in
//   `licenseCheck`); pass --recheck-licenses to check again. Entries whose page
//   no longer offers CC0 / CC-BY / OFL are skipped and reported.
// * A sha256 mismatch against the manifest is an error unless --update is given.
//
// Downloaded files are treated as data only: nothing downloaded is executed.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync, crc32 } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MANIFEST = join(ROOT, 'assets.manifest.json');
const SOURCE_ROOT = join(ROOT, 'source-assets');
const UA = 'rosso-coast-asset-fetch/1.0';
const MAX_DOWNLOAD = 64 * 1024 * 1024;
const MAX_MEMBER = 64 * 1024 * 1024;
const ALLOWED_LICENSES = new Set(['CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0', 'OFL-1.1']);
const KIND_DIR = { font: 'fonts' };
const kindDir = (kind) => KIND_DIR[kind] || kind;
const EXTRACT_EXT = new Set(['.ogg', '.wav', '.mp3', '.flac', '.woff2', '.woff', '.ttf', '.otf', '.txt']);

const args = process.argv.slice(2);
const RECHECK = args.includes('--recheck-licenses');
const UPDATE = args.includes('--update');
const ONLY = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);

const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
if (!Array.isArray(manifest)) throw new Error('assets.manifest.json must be an array');
const byId = new Map(manifest.map((e) => [e.id, e]));

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const rel = (p) => relative(ROOT, p).split(sep).join('/');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const saveManifest = () => writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');

async function httpGet(url, { as = 'buffer', headers = {} } = {}) {
  if (!/^https:\/\//.test(url)) throw new Error(`refusing non-https url ${url}`);
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: '*/*', ...headers },
        redirect: 'follow',
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const len = Number(res.headers.get('content-length') || 0);
      if (len > MAX_DOWNLOAD) throw new Error(`${url} is too large (${len} bytes)`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > MAX_DOWNLOAD) throw new Error(`${url} is too large (${buf.length} bytes)`);
      return as === 'text' ? { body: buf.toString('utf8'), url: res.url } : { body: buf, url: res.url };
    } catch (err) {
      lastErr = err;
      if (/HTTP 4\d\d/.test(String(err.message))) break;
      await sleep(1000 * attempt);
    }
  }
  throw lastErr;
}

// ---------------------------------------------------------------- licenses
// Returns { found: [spdx...], evidence } describing what the page offers.
const CC_URL_MAP = [
  [/publicdomain\/zero\/1\.0/, 'CC0-1.0'],
  [/licenses\/by\/3\.0/, 'CC-BY-3.0'],
  [/licenses\/by\/4\.0/, 'CC-BY-4.0'],
  [/licenses\/by-nc/, 'CC-BY-NC'],
  [/licenses\/sampling\+/, 'CC-Sampling+'],
];
const OGA_NAME_MAP = {
  CC0: 'CC0-1.0', 'CC-BY 3.0': 'CC-BY-3.0', 'CC-BY 4.0': 'CC-BY-4.0', 'OGA-BY 3.0': 'OGA-BY-3.0',
  'OGA-BY 4.0': 'OGA-BY-4.0', 'CC-BY-SA 3.0': 'CC-BY-SA-3.0', 'CC-BY-SA 4.0': 'CC-BY-SA-4.0',
  'GPL 2.0': 'GPL-2.0', 'GPL 3.0': 'GPL-3.0', 'LGPL 2.1': 'LGPL-2.1', 'LGPL 3.0': 'LGPL-3.0',
};

async function detectLicense(entry) {
  const page = entry.page;
  if (/^https:\/\/freesound\.org\//.test(page)) {
    const { body } = await httpGet(page, { as: 'text' });
    const m = body.match(/title="Go to the full license text" href="([^"]+)"[^>]*>([^<]+)</);
    if (!m) return { found: [], evidence: 'no license link found on Freesound page' };
    const spdx = CC_URL_MAP.find(([re]) => re.test(m[1]))?.[1] || m[2].trim();
    return { found: [spdx], evidence: `${m[2].trim()} (${m[1]})` };
  }
  if (/^https:\/\/opengameart\.org\//.test(page)) {
    const { body } = await httpGet(page, { as: 'text' });
    const block = (body.split('field-name-field-art-licenses')[1] ?? '').split(/field-name-(?:collections|field-art-preview|field-art-files)/)[0];
    const names = [...block.matchAll(/license-name'>([^<]+)</g)].map((m) => m[1].trim());
    return { found: names.map((n) => OGA_NAME_MAP[n] || n), evidence: `OpenGameArt licenses: ${names.join(', ')}` };
  }
  if (/^https:\/\/kenney\.nl\/assets\//.test(page)) {
    const { body } = await httpGet(page, { as: 'text' });
    const cc0 = /creativecommons\.org\/publicdomain\/zero\/1\.0/.test(body) && /CC0/.test(body);
    return { found: cc0 ? ['CC0-1.0'] : [], evidence: cc0 ? 'Kenney page links CC0 1.0' : 'no CC0 marker found' };
  }
  let gm = page.match(/^https:\/\/github\.com\/google\/fonts\/tree\/main\/(ofl\/[a-z0-9]+)/);
  if (gm) {
    const { body } = await httpGet(`https://raw.githubusercontent.com/google/fonts/main/${gm[1]}/METADATA.pb`, { as: 'text' });
    const lic = (body.match(/^license:\s*"([^"]+)"/m) || [])[1];
    return { found: lic === 'OFL' ? ['OFL-1.1'] : [lic || 'unknown'], evidence: `google/fonts METADATA.pb license: "${lic}"` };
  }
  gm = page.match(/^https:\/\/github\.com\/([^/]+\/[^/]+)/);
  if (gm) {
    const { body } = await httpGet(`https://api.github.com/repos/${gm[1]}`, {
      as: 'text', headers: { Accept: 'application/vnd.github+json' },
    });
    const spdx = JSON.parse(body)?.license?.spdx_id || 'unknown';
    return { found: [spdx], evidence: `GitHub API license.spdx_id for ${gm[1]}: ${spdx}` };
  }
  return { found: [], evidence: `no license detector for ${page}` };
}

async function checkLicense(entry) {
  if (entry.from) return true; // inherits from its archive entry
  if (!ALLOWED_LICENSES.has(entry.license)) {
    entry.skipped = `declared license ${entry.license} is not allowed`;
    return false;
  }
  if (entry.licenseCheck && !RECHECK) return entry.licenseCheck.ok;
  if (!entry.page) return true;
  try {
    const { found, evidence } = await detectLicense(entry);
    const ok = found.includes(entry.license);
    entry.licenseCheck = { checked: new Date().toISOString().slice(0, 10), ok, found, evidence };
    if (!ok) entry.skipped = `page license (${found.join(', ') || 'none'}) does not include ${entry.license}`;
    else delete entry.skipped;
    await sleep(400);
    return ok;
  } catch (err) {
    console.warn(`  ! license check failed for ${entry.id}: ${err.message} (keeping declared ${entry.license})`);
    return true;
  }
}

// ---------------------------------------------------------------- resolvers
async function resolveUrl(entry) {
  if (entry.resolver === 'kenney') {
    // kenney.nl generates a signed, expiring zip link client-side from a
    // data-download-id on the asset page; this mirrors what the page's own
    // "Continue without donating" button does.
    const { body } = await httpGet(entry.url, { as: 'text' });
    const id = (body.match(/data-download-id='([0-9a-f]+)'/) || [])[1];
    if (!id) throw new Error('kenney: data-download-id not found');
    const { body: json } = await httpGet(`https://kenney.nl/download-link/${id}`, {
      as: 'text', headers: { Referer: entry.url, Accept: 'application/json' },
    });
    const url = JSON.parse(json).url;
    if (!/^https:\/\/kenney\.nl\/download\//.test(url || '')) throw new Error(`kenney: unexpected link ${url}`);
    return url;
  }
  if (entry.resolver === 'github-release') {
    // url: https://api.github.com/repos/<o>/<r>/releases/latest ; assetPattern: regex
    const { body } = await httpGet(entry.url, { as: 'text', headers: { Accept: 'application/vnd.github+json' } });
    const rel = JSON.parse(body);
    const re = new RegExp(entry.assetPattern);
    const asset = rel.assets.find((a) => re.test(a.name));
    if (!asset) throw new Error(`github-release: no asset matching ${entry.assetPattern}`);
    entry.resolvedRelease = { tag: rel.tag_name, asset: asset.name, url: asset.browser_download_url };
    return asset.browser_download_url;
  }
  return entry.url;
}

// ---------------------------------------------------------------- zip
function listZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('zip: end of central directory not found');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('zip: bad central directory entry');
    const method = buf.readUInt16LE(p + 10);
    const crc = buf.readUInt32LE(p + 16);
    const csize = buf.readUInt32LE(p + 20);
    const usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28);
    const xlen = buf.readUInt16LE(p + 30);
    const clen = buf.readUInt16LE(p + 32);
    const lho = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nlen).toString('utf8');
    out.push({ name, method, crc, csize, usize, lho });
    p += 46 + nlen + xlen + clen;
  }
  return out;
}

function readZipMember(buf, m) {
  if (m.usize > MAX_MEMBER) throw new Error(`zip: member ${m.name} too large`);
  if (buf.readUInt32LE(m.lho) !== 0x04034b50) throw new Error('zip: bad local header');
  const start = m.lho + 30 + buf.readUInt16LE(m.lho + 26) + buf.readUInt16LE(m.lho + 28);
  const raw = buf.subarray(start, start + m.csize);
  let data;
  if (m.method === 0) data = Buffer.from(raw);
  else if (m.method === 8) data = inflateRawSync(raw, { maxOutputLength: MAX_MEMBER });
  else throw new Error(`zip: unsupported compression ${m.method} for ${m.name}`);
  if (data.length !== m.usize || crc32(data) >>> 0 !== m.crc >>> 0) throw new Error(`zip: CRC/size mismatch in ${m.name}`);
  return data;
}

// Keep only safe relative paths; drop macOS metadata.
function safeMemberPath(name) {
  const clean = name.replace(/\\/g, '/');
  if (clean.endsWith('/') || clean.startsWith('/') || /^[a-zA-Z]:/.test(clean)) return null;
  const parts = clean.split('/');
  if (parts.some((s) => s === '..' || s === '.' || s === '' || s.startsWith('._')) || parts[0] === '__MACOSX') return null;
  if (!EXTRACT_EXT.has(extname(clean).toLowerCase())) return null;
  return parts.join('/');
}

function extractArchive(entry, zipPath) {
  const buf = readFileSync(zipPath);
  const destRoot = join(SOURCE_ROOT, kindDir(entry.kind), entry.id);
  const patterns = (entry.extract || ['**']).map(globToRe);
  rmSync(destRoot, { recursive: true, force: true });
  mkdirSync(destRoot, { recursive: true });
  const files = [];
  for (const m of listZip(buf)) {
    const p = safeMemberPath(m.name);
    if (!p || !patterns.some((re) => re.test(p))) continue;
    const dest = normalize(join(destRoot, ...p.split('/')));
    if (!dest.startsWith(destRoot + sep)) continue;
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, readZipMember(buf, m));
    files.push(p);
  }
  console.log(`  unpacked ${files.length} files -> ${rel(destRoot)}/`);
  return files;
}

function globToRe(glob) {
  const re = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*\//g, '\u0001') // "**/" = zero or more directories
    .replace(/\*\*/g, '\u0000')
    .replace(/\*/g, '[^/]*')
    .replace(/\u0001/g, '(?:.*/)?')
    .replace(/\u0000/g, '.*');
  return new RegExp(`^${re}$`, 'i');
}

// ---------------------------------------------------------------- main
function sourcePath(entry) {
  const ext = entry.ext || (entry.archive ? 'zip' : extname(new URL(entry.url).pathname).slice(1).toLowerCase());
  return join(SOURCE_ROOT, kindDir(entry.kind), `${entry.id}.${ext}`);
}

let failures = 0;
const skipped = [];
for (const entry of manifest) {
  if (ONLY.length && !ONLY.includes(entry.id) && !ONLY.includes(entry.from?.archive)) continue;
  if (entry.from) continue; // handled after archives
  process.stdout.write(`${entry.id}\n`);
  if (!(await checkLicense(entry))) {
    skipped.push(entry);
    console.warn(`  ! skipped: ${entry.skipped}`);
    saveManifest();
    continue;
  }
  const dest = sourcePath(entry);
  mkdirSync(dirname(dest), { recursive: true });
  let buf = existsSync(dest) ? readFileSync(dest) : null;
  if (buf && entry.sha256 && sha256(buf) === entry.sha256) {
    console.log(`  ok (cached) ${rel(dest)}`);
  } else {
    if (buf && !entry.sha256) {
      console.log(`  present, recording sha256 ${rel(dest)}`);
    } else {
      try {
        const url = await resolveUrl(entry);
        const { body } = await httpGet(url);
        const digest = sha256(body);
        if (entry.sha256 && entry.sha256 !== digest && !UPDATE) {
          throw new Error(`sha256 mismatch (manifest ${entry.sha256.slice(0, 12)}…, got ${digest.slice(0, 12)}…); rerun with --update to accept`);
        }
        writeFileSync(dest + '.part', body);
        renameSync(dest + '.part', dest);
        buf = body;
        console.log(`  downloaded ${body.length} bytes -> ${rel(dest)}`);
        await sleep(300);
      } catch (err) {
        failures++;
        console.error(`  ! ${err.message}`);
        continue;
      }
    }
    entry.sha256 = sha256(buf);
    entry.bytes = buf.length;
  }
  if (entry.archive === 'zip') {
    const destRoot = join(SOURCE_ROOT, kindDir(entry.kind), entry.id);
    const missing = (entry.files || []).some((f) => !existsSync(join(destRoot, ...f.split('/'))));
    const patternsChanged = entry.extractedWith !== JSON.stringify(entry.extract || ['**']);
    if (!entry.files || missing || patternsChanged || !existsSync(destRoot)) {
      entry.files = extractArchive(entry, dest);
      entry.extractedWith = JSON.stringify(entry.extract || ['**']);
    }
  }
  saveManifest();
}

// Members of archives: hash the extracted file.
for (const entry of manifest) {
  if (!entry.from) continue;
  if (ONLY.length && !ONLY.includes(entry.id) && !ONLY.includes(entry.from.archive)) continue;
  const parent = byId.get(entry.from.archive);
  if (!parent) { failures++; console.error(`${entry.id}: unknown archive ${entry.from.archive}`); continue; }
  if (parent.skipped) { entry.skipped = `archive ${parent.id} skipped`; skipped.push(entry); continue; }
  const p = join(SOURCE_ROOT, kindDir(parent.kind), parent.id, ...entry.from.member.split('/'));
  if (!existsSync(p)) { failures++; console.error(`${entry.id}: member not found ${rel(p)}`); continue; }
  const digest = sha256(readFileSync(p));
  if (entry.sha256 && entry.sha256 !== digest && !UPDATE) {
    failures++; console.error(`${entry.id}: sha256 mismatch for ${rel(p)} (use --update)`); continue;
  }
  entry.sha256 = digest;
  delete entry.skipped;
}
saveManifest();

console.log(`\nentries: ${manifest.length}, skipped: ${skipped.length}, failures: ${failures}`);
for (const s of skipped) console.log(`  skipped ${s.id}: ${s.skipped}`);
process.exitCode = failures ? 1 : 0;
