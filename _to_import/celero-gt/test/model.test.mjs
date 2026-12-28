import { existsSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { test } from 'node:test'

const artifact = (name) => new URL('../dist/celero-gt' + name, import.meta.url)
const html = readFileSync(artifact('.html'), 'utf8')

test('Visualizador offline com dezoito prévias WebP incorporadas', () => {
  assert.doesNotMatch(
    html,
    /<script\b[^>]+\bsrc\s*=|<link\b[^>]+\bhref\s*=|@(front|rear|profile|top|doors|engine|(?:teku|apex)[\w-]*)@/i,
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

const markup = html.slice(0, html.indexOf('<script'))
const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
const buttons = new Map(
  [...markup.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)].map(([, attrs, label]) => [
    attrs.match(/\bid="([^"]+)"/)?.[1],
    { attrs, label: label.trim() },
  ]),
)

test('Celero GT • versões, identificação e acessibilidade dos controles', () => {
  assert.match(markup, /<html\b[^>]*\blang="pt-BR"/i)
  assert.match(markup, /<title>[^<]*Celero GT/i)
  assert.match(markup, /<h1\b[^>]*aria-label="[^"]*Celero GT/i)
  assert.match(markup, /id="editionName"[^>]*>\s*HW EXOTICS\s*</i)
  assert.match(markup, /id="editionYear"[^>]*>\s*2023\s*</)
  assert.match(markup, /12\s+cilindros|V12/i)
  assert.match(markup, /exposição/i)
  for (const [id, edition] of Object.entries({ street: 'Normal', sport: 'Teku', silk: 'Apex' })) {
    const { attrs, label } = buttons.get(id)
    assert.match(label, new RegExp(edition, 'i'))
    assert.ok(attrs.includes('aria-pressed="' + (id === 'street') + '"'), edition)
  }
  assert.equal(ids.length, new Set(ids).size, 'IDs de controle duplicados')
  for (const id of ['view', 'still', 'studio', 'night', 'swatches', 'color-name'])
    assert.ok(ids.includes(id), id)
  const environments = ['night', 'studio'].map((id) => buttons.get(id).attrs)
  assert.equal(environments.filter((attrs) => attrs.includes('aria-pressed="true"')).length, 1)
})

test('Atalhos do volante, exposição, iluminação e exportação', () => {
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
    const button = buttons.get(id)?.attrs
    assert.ok(button?.includes('aria-keyshortcuts="' + key + '"'), id + ' • ' + key)
  }
})

test('Seis câmeras principais e vistas de detalhe do Celero GT', () => {
  const cameras = [...markup.matchAll(/<button\b[^>]*data-shot="(\d+)"[^>]*>/g)]
  assert.deepEqual(
    cameras.map((m) => Number(m[1])),
    [0, 1, 2, 3, 4, 5],
  )
  for (const [index, [button]] of cameras.entries())
    assert.ok(button.includes('aria-keyshortcuts="' + (index + 1) + '"'), button)
  assert.match(cameras[4][0], /cabine|interior|cockpit|habitáculo|painel/i)
  assert.match(cameras[5][0], /motor|V12/i)
  for (const [id, action] of Object.entries({
    doors: /porta/i,
    hood: /motor|tampa|capô/i,
    windows: /vidro|janela/i,
    seats: /banco|assento/i,
    dial: /instrument|painel|telemetria|volante|conta-giros/i,
    boardsCam: /escap|exaust|ponteira|coletor/i,
    camera: /PNG/i,
    download: /GLB/i,
  })) {
    const control = buttons.get(id)?.attrs
    assert.match(control, action, id)
  }
})

// The source package can be built and tested without the optional GLB bundle.
const files = ['', '-teku', '-apex'].flatMap((suffix) => [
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
      skip: 'Para testar os seis GLBs, extraia celero-gt-modelos.zip na raiz do projeto.',
    },
    () => {},
  )
