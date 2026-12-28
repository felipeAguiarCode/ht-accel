import { existsSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { test } from 'node:test'

const artifact = (name) => new URL('../dist/porsche-917-rsai' + name, import.meta.url)
const html = readFileSync(artifact('.html'), 'utf8')

test('Visualizador offline com dezoito prévias WebP incorporadas', () => {
  assert.doesNotMatch(
    html,
    /<script\b[^>]+\bsrc\s*=|<link\b[^>]+\bhref\s*=|@(front|rear|profile|top|doors|engine|(?:gulf|hippie)[\w-]*)@/i,
  )
  const posters = Array.from(
    html.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/]+=*)/g),
    (m) => m[1],
  )
  assert.equal(posters.length, 18)
  assert.equal(new Set(posters).size, 18, 'Há prévias repetidas')
  for (const base64 of posters) {
    const bytes = Buffer.from(base64, 'base64')
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
    // Read the intrinsic resolution of the lossy WebP, without browser decoding.
    if (bytes.toString('ascii', 12, 16) === 'VP8 ') {
      assert.equal(bytes.readUInt16LE(26) & 0x3fff, 1376)
      assert.equal(bytes.readUInt16LE(28) & 0x3fff, 774)
    }
  }
})

test('O Porsche 917-RS AI oferece Normal, Gulf, Hippie e o modo exposição', () => {
  const markup = html.slice(0, html.indexOf('<script'))
  assert.match(markup, /<title>[^<]*Porsche 917-RS AI/i)
  assert.match(markup, /<h1\b[^>]*aria-label="[^"]*Porsche 917-RS AI/i)
  assert.match(markup, /id="editionName"[^>]*>\s*TEST\s*</)
  assert.match(markup, /id="editionYear"[^>]*>\s*RS AI\s*</)
  assert.match(markup, /12\s+cilindros/i)
  assert.doesNotMatch(markup, /abrir ou fechar as portas|vidros laterais|ver os bancos/i)
  assert.match(markup, /motor/i)
  assert.match(markup, /central IA/i)
  assert.match(markup, /exposição/i)
  assert.match(markup, /asa|aerofólio|aba[s]? traseira[s]?|flap/i)
  for (const [id, label] of Object.entries({
    street: 'Normal',
    sport: 'Gulf',
    silk: 'Hippie',
  })) {
    const button = markup.match(
      new RegExp('<button[^>]*id="' + id + '"[^>]*>([^<]*)</button>', 'i'),
    )
    assert.equal(button?.[1].trim(), label)
    const pressed = id === 'street' ? 'true' : 'false'
    assert.ok(button[0].includes('aria-pressed="' + pressed + '"'), label)
  }
  const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1])
  assert.equal(ids.length, new Set(ids).size, 'IDs de controle duplicados')
  for (const id of [
    'view',
    'street',
    'dial',
    'sport',
    'silk',
    'noWing',
    'brakes',
    'wingCam',
    'boardsCam',
    'bulbs',
    'display',
    'seats',
    'throttle',
    'fog',
    'high',
    'windows',
    'doors',
    'hood',
    'trunk',
    'rims',
    'download',
    'camera',
    'horn',
    'mfd',
    'studio',
    'night',
    'full',
    'auto',
  ]) {
    assert.ok(ids.includes(id), id)
  }
  const shortcuts = {
    street: 'C',
    sport: 'S',
    silk: 'Y',
    brakes: 'Z',
    wingCam: 'J',
    boardsCam: '7',
    noWing: 'I',
    dial: '0',
    seats: '8',
    throttle: 'A',
    high: 'H',
    bulbs: 'L',
    fog: 'U',
    display: 'X',
    doors: 'D',
    hood: 'O',
    trunk: 'K',
    rims: 'W',
    camera: 'P',
    download: 'G',
    full: 'F',
    windows: 'V',
    horn: 'N',
    mfd: 'T',
    auto: 'Space',
  }
  for (const [id, key] of Object.entries(shortcuts)) {
    const button = markup.match(new RegExp('<button[^>]*id="' + id + '"[^>]*>'))?.[0]
    assert.ok(button?.includes('aria-keyshortcuts="' + key + '"'), id + ' • ' + key)
  }
  const cameras = [...markup.matchAll(/<button\b[^>]*data-shot="(\d+)"[^>]*>/g)]
  assert.deepEqual(
    cameras.map((m) => Number(m[1])),
    [0, 1, 2, 3, 4, 5],
  )
  for (const [index, [button]] of cameras.entries())
    assert.ok(button.includes('aria-keyshortcuts="' + (index + 1) + '"'), button)
  assert.match(cameras[5][0], /motor|V12/i)
  for (const [id, action] of Object.entries({
    doors: /cápsula/i,
    hood: /dutos/i,
    windows: /sensores/i,
    seats: /roda dianteira/i,
    dial: /farol/i,
    boardsCam: /escap|exaust|ponteira|coletor/i,
    camera: /PNG/i,
    download: /GLB/i,
  })) {
    const control = markup.match(new RegExp('<button[^>]*id="' + id + '"[^>]*>'))?.[0]
    assert.match(control, action, id)
  }
})

// The source package can be built and tested without the optional GLB bundle.
const files = ['', '-gulf', '-hippie'].flatMap((suffix) => [
  artifact(suffix + '.glb'),
  artifact(suffix + '-exposicao.glb'),
])
if (files.some((p) => existsSync(p))) {
  const missing = files.filter((p) => !existsSync(p)).map((p) => p.pathname.split('/').at(-1))
  assert.deepEqual(missing, [], 'O conjunto de modelos GLB está incompleto')
  await import('./models.mjs')
} else
  test(
    'Modelos 3D',
    {
      skip: 'Para testar os seis GLBs, extraia porsche-917-rsai-modelos.zip na raiz do projeto.',
    },
    () => {},
  )
