import { existsSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { test } from 'node:test'

const artifact = (name) => new URL('../dist/hollowback' + name, import.meta.url)
const html = readFileSync(artifact('.html'), 'utf8')

test('Visualizador offline com dezoito prévias WebP incorporadas', () => {
  assert.doesNotMatch(
    html,
    /<script\b[^>]+\bsrc\s*=|<link\b[^>]+\bhref\s*=|@(front|rear|profile|top|doors|engine|(?:pulse|rally)[\w-]*)@/i,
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
  }
})

test('O Hollowback de 2005 oferece Normal, Acceleron, Rally e o modo exposição', () => {
  const markup = html.slice(0, html.indexOf('<script'))
  assert.match(markup, /<title>[^<]*Hollowback/i)
  assert.match(markup, /<h1\b[^>]*aria-label="[^"]*Hollowback/i)
  assert.match(markup, /Metal\s+Maniacs/i)
  assert.match(markup, /2005/)
  assert.match(markup, /V8/i)
  assert.match(markup, /portas?/i)
  assert.match(markup, /motor/i)
  assert.match(markup, /boost/i)
  assert.match(markup, /cabine/i)
  assert.match(markup, /exposição/i)
  assert.match(markup, /asa traseira|aerofólio/i)
  for (const [id, label] of Object.entries({
    street: 'Normal',
    sport: 'Acceleron',
    silk: 'Rally',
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
  assert.match(cameras[5][0], /motor|V8/i)
  const pipes = markup.match(/<button[^>]*id="boardsCam"[^>]*>/)?.[0]
  assert.match(pipes, /escap|exaust|ponteira/i)
})

// The source package can be built and tested without the optional GLB bundle.
const files = ['', '-pulse', '-rally'].flatMap((suffix) => [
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
      skip: 'Para testar os seis GLBs, extraia hollowback-modelos.zip na raiz do projeto.',
    },
    () => {},
  )
