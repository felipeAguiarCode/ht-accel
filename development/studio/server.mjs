import http from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, writeFile, rename, mkdir, stat, readdir, rm } from 'node:fs/promises';
import { basename, dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { build } from 'esbuild';
import { defaults } from './defaults.ts';
import { validate } from './validation.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
process.chdir(root);
const dist = resolve('dist'),
  work = resolve(process.env.MDK_WORK_DIR ?? 'development/output/midnight-studio');
const media = resolve(work, 'media'),
  bundle = resolve(work, 'studio.js');
const published = resolve(process.env.MDK_CATALOG ?? 'dist/assets/mdk/catalog.json');
const publishedMedia = resolve(dirname(published), 'media');
const draft = resolve(work, 'draft.json'),
  shots = new Map();
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const readJSON = async (path) => JSON.parse(await readFile(path, 'utf8'));
const atomic = async (path, data) => {
  await mkdir(dirname(path), { recursive: true });
  const temp = path + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temp, data);
    await rename(temp, path);
  } finally {
    await rm(temp, { force: true });
  }
};
await mkdir(media, { recursive: true });
await import('../../scripts/build.mjs');
await build({
  entryPoints: [resolve(here, 'studio.js'), resolve(here, 'camera-stage.js')],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  outdir: work,
  logLevel: 'warning',
});
const base = await defaults();
async function sourceStamp() {
  const sources = (await readdir(resolve('src'), { recursive: true }))
    .filter((f) => f.endsWith('.ts'))
    .sort()
    .map((f) => resolve('src', f));
  const hash = createHash('sha256');
  for (const data of await Promise.all(sources.map((f) => readFile(f)))) hash.update(data);
  return hash.digest('hex');
}
const baseline = await sourceStamp();
const fingerprint = digest(baseline + JSON.stringify(base));
const rev = (c) => digest(fingerprint + JSON.stringify(c));
const json = (res, data, status = 200) => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
};
const inside = (folder, rel) => {
  const path = resolve(folder, rel);
  if (!path.startsWith(folder + sep)) throw Error('Caminho inválido');
  return path;
};
async function body(req, max) {
  const parts = [];
  let size = 0;
  for await (const data of req) {
    size += data.length;
    if (size > max) throw Error('Arquivo muito grande');
    parts.push(data);
  }
  return Buffer.concat(parts);
}
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};
async function file(req, res, path) {
  const s = await stat(path);
  if (!s.isFile()) throw Error('Recurso inexistente');
  const headers = {
    'content-type': mime[extname(path)] ?? 'application/octet-stream',
    'accept-ranges': 'bytes',
    'cache-control': 'no-cache',
  };
  let first = 0,
    last = s.size - 1,
    status = 200;
  if (req.headers.range) {
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (!r || (!r[1] && !r[2])) {
      res.writeHead(416, { 'content-range': 'bytes */' + s.size });
      return res.end();
    }
    first = r[1] ? Number(r[1]) : Math.max(0, s.size - Number(r[2]));
    last = r[1] && r[2] ? Math.min(Number(r[2]), last) : last;
    if (first > last) {
      res.writeHead(416, { 'content-range': 'bytes */' + s.size });
      return res.end();
    }
    headers['content-range'] = 'bytes ' + first + '-' + last + '/' + s.size;
    status = 206;
  }
  res.writeHead(status, { ...headers, 'content-length': last - first + 1 });
  if (req.method === 'HEAD' || !s.size) return res.end();
  const stream = createReadStream(path, { start: first, end: last });
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}
async function existing(path) {
  try {
    await stat(path);
    return true;
  } catch (e) {
    if (e.code === 'ENOENT') return false;
    throw e;
  }
}
async function mediaFile(name) {
  const dest = inside(publishedMedia, name);
  return (await existing(dest)) ? dest : inside(media, name);
}
async function validateMedia(c) {
  for (const a of Object.values(c.assets))
    if (!(await existing(await mediaFile(basename(a.file))))) throw Error('Importe novamente ' + a.name);
}
let queue = Promise.resolve();
function serialize(fn) {
  const result = queue.then(fn);
  queue = result.catch(() => {});
  return result;
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost'),
      path = decodeURIComponent(url.pathname);
    const expected = '127.0.0.1:' + server.address().port;
    if (req.headers.host !== expected && req.headers.host !== 'localhost:' + server.address().port) {
      res.writeHead(403).end();
      return;
    }
    if (req.method === 'POST') {
      if (
        !path.startsWith('/api/') ||
        req.headers['x-midnight-studio'] !== '1' ||
        (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host)
      ) {
        res.writeHead(403).end();
        return;
      }
      if (path === '/api/import') {
        const ext = url.searchParams.get('ext');
        if (!['glb', 'mp3', 'ogg', 'wav'].includes(ext)) throw Error('Formato incompatível');
        let bytes = await body(req, 96 * 1024 * 1024);
        if (ext === 'glb') {
          if (
            bytes.length < 24 ||
            bytes.toString('ascii', 0, 4) !== 'glTF' ||
            bytes.readUInt32LE(4) !== 2 ||
            bytes.readUInt32LE(8) !== bytes.length
          )
            throw Error('GLB 2.0 inválido');
          const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
          if (
            !doc.meshes?.length ||
            [...(doc.buffers ?? []), ...(doc.images ?? [])].some((r) => r.uri && !r.uri.startsWith('data:'))
          )
            throw Error('Escolha um GLB autocontido com malhas');
          bytes = await optimizeModel(bytes);
        } else if (
          !(ext === 'ogg'
            ? bytes.toString('ascii', 0, 4) === 'OggS'
            : ext === 'wav'
              ? bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WAVE'
              : bytes.toString('ascii', 0, 3) === 'ID3' || (bytes[0] === 255 && (bytes[1] & 224) === 224))
        )
          throw Error('Áudio inválido');
        const name = digest(bytes) + '.' + ext;
        const target = inside(media, name);
        if (!(await existing(target))) await atomic(target, bytes);
        return json(res, { id: 'asset-' + name.slice(0, 14), file: 'assets/mdk/media/' + name });
      }
      const input = JSON.parse((await body(req, 16 * 1024 * 1024)).toString());
      return await serialize(async () => {
        const actual = await readJSON(published);
        if (['/api/discard', '/api/draft', '/api/apply'].includes(path)) {
          const currentDraft = (await existing(draft)) ? await readJSON(draft) : null;
          if ((input.draftVersion ?? null) !== (currentDraft?.draftVersion ?? null))
            return json(
              res,
              { error: 'Outra janela alterou o rascunho. Reabra o Studio antes de continuar.' },
              409,
            );
        }
        if (path === '/api/discard') {
          await rm(draft, { force: true });
          return json(res, { revision: rev(actual), catalog: actual });
        }
        if (!['/api/draft', '/api/preview', '/api/apply'].includes(path)) {
          res.writeHead(404).end();
          return;
        }
        if (path === '/api/draft') {
          if (typeof input.revision !== 'string' || !input.catalog || input.catalog.version !== 1)
            throw Error('Rascunho inválido');
          const draftVersion = randomUUID();
          await atomic(draft, JSON.stringify({ ...input, draftVersion }));
          return json(res, { draftVersion });
        }
        validate(input.catalog, base);
        await validateMedia(input.catalog);
        if (path === '/api/preview') {
          const key = randomUUID();
          shots.set(key, input.catalog);
          if (shots.size > 32) shots.delete(shots.keys().next().value);
          return json(res, { url: '/preview/' + key + '/index.html?debug' });
        }
        if ((await sourceStamp()) !== baseline)
          return json(
            res,
            { error: 'Os arquivos do jogo mudaram. Reinicie o Studio para carregar a nova base.' },
            409,
          );
        if (rev(actual) !== input.revision)
          return json(
            res,
            { error: 'O projeto mudou desde a abertura do rascunho. Reabra a revisão antes de aplicar.' },
            409,
          );
        await mkdir(publishedMedia, { recursive: true });
        for (const a of Object.values(input.catalog.assets)) {
          const name = basename(a.file),
            dest = inside(publishedMedia, name);
          if (!(await existing(dest))) {
            const bytes = await readFile(inside(media, name));
            if (!name.startsWith(digest(bytes))) throw Error('Arquivo importado alterado');
            await atomic(dest, bytes);
          }
        }
        await atomic(published, JSON.stringify(input.catalog, null, 2) + '\n');
        await rm(draft, { force: true });
        return json(res, { revision: rev(input.catalog) });
      });
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405).end();
      return;
    }
    if (path === '/api/state') {
      const catalog = await readJSON(published);
      return json(res, {
        catalog,
        revision: rev(catalog),
        draft: (await existing(draft)) ? await readJSON(draft) : null,
        base,
      });
    }
    if (path === '/') return await file(req, res, resolve(here, 'index.html'));
    if (path === '/camera-stage.js') return await file(req, res, resolve(work, 'camera-stage.js'));
    if (path === '/studio.js') return await file(req, res, bundle);
    if (path === '/studio.css') return await file(req, res, resolve(here, 'studio.css'));
    const preview = /^\/preview\/([a-f0-9-]+)\/(.*)$/.exec(path);
    if (preview && !shots.has(preview[1])) return json(res, { error: 'Prévia expirada' }, 410);
    const playing = path.startsWith('/play/');
    const rel = preview ? preview[2] : playing ? path.slice(6) || 'index.html' : path.slice(1);
    if (playing && rel === 'assets/mdk/catalog.json') return json(res, await readJSON(published));
    if (preview && rel === 'camera.html') return await file(req, res, resolve(here, 'camera-stage.html'));
    if (preview && rel === 'index.html') {
      const html = await readFile(inside(dist, rel), 'utf8');
      const seed = Number(url.searchParams.get('seed')) >>> 0 || 73451;
      // Isolate settings, progression and race seeds in each preview's browsing context.
      const bootstrap = '<script>(' + previewSession.toString() + ')(' + seed + ');</script>';
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      return res.end(html.replace(/<head[^>]*>/i, (tag) => tag + bootstrap));
    }
    if (preview && rel === 'assets/mdk/catalog.json') return json(res, shots.get(preview[1]));
    if (/^assets\/mdk\/media\/[a-f0-9]{64}\.(glb|ogg|wav|mp3)$/.test(rel))
      return await file(req, res, await mediaFile(basename(rel)));
    if (preview || playing || /^(assets|cars|chunks)\//.test(rel)) return await file(req, res, inside(dist, rel));
    res.writeHead(404).end();
  } catch (error) {
    if (!res.headersSent)
      json(
        res,
        { error: error.code === 'ENOENT' ? 'Arquivo não encontrado' : error.message },
        error.code === 'ENOENT' ? 404 : 400,
      );
    else res.destroy();
  }
});
function previewSession(seed) {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (index) => Array.from(values.keys())[index] ?? null,
    getItem: (key) => values.get(String(key)) ?? null,
    setItem: (key, value) => values.set(String(key), String(value)),
    removeItem: (key) => values.delete(String(key)),
    clear: () => values.clear(),
  };
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
  Math.random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

async function optimizeModel(bytes) {
  // Run the same glTF-Transform toolkit as the repository's prop and vehicle importers. Preserve rig names and animation channels.
  const { NodeIO } = await import('@gltf-transform/core'),
    { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
  const { dedup, prune } = await import('@gltf-transform/functions'),
    draco = (await import('draco3dgltf')).default;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'draco3d.decoder': await draco.createDecoderModule({}),
    'draco3d.encoder': await draco.createEncoderModule({}),
  });
  const doc = await io.readBinary(bytes);
  await doc.transform(dedup(), prune({ keepLeaves: true }));
  // The game reads plain geometry only (R425): a compressed model is stored uncompressed.
  for (const extension of doc.getRoot().listExtensionsUsed()) if (extension.extensionName === 'KHR_draco_mesh_compression') extension.dispose();
  return Buffer.from(await io.writeBinary(doc));
}
server.listen(Number(process.env.MDK_PORT ?? 4317), '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port;
  console.log('Editor local · ' + url);
  if (!process.argv.includes('--no-open') && process.platform === 'win32')
    spawn('rundll32', ['url.dll,FileProtocolHandler', url], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    }).unref();
});
