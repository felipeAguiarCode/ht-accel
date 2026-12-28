import { runInNewContext } from 'node:vm'
import { fileURLToPath } from 'node:url'
import { buildSync } from 'esbuild'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const clips = ['normal', 'pulse', 'carbon'].map((name) => ({
  name,
  data: readFileSync(new URL('../audio/' + name + '.wav', import.meta.url)),
}))

for (const { name, data } of clips) {
  test(name + ' • estéreo, duração e níveis de aceleração e alívio', () => {
    const rate = 48000
    const count = rate * 5
    assert.equal(data.toString('ascii', 0, 4), 'RIFF')
    assert.equal(data.toString('ascii', 8, 12), 'WAVE')
    assert.equal(data.readUInt16LE(20), 1)
    assert.equal(data.readUInt16LE(22), 2)
    assert.equal(data.readUInt32LE(24), rate)
    assert.equal(data.readUInt16LE(34), 16)
    const start = data.indexOf('data', 36) + 8
    assert.ok(start >= 44)
    assert.equal(data.readUInt32LE(start - 4), count * 4)
    const envelope = new Float64Array(50)
    let peak = 0
    let stereoFrames = 0
    for (let k = 0; k < count; k++) {
      const l = data.readInt16LE(start + k * 4)
      const r = data.readInt16LE(start + k * 4 + 2)
      if (l !== r) stereoFrames++
      peak = Math.max(peak, Math.abs(l), Math.abs(r))
      envelope[Math.floor(k / (rate / 10))] += l * l + r * r
    }
    assert.ok(peak > 0.4 * 32768 && peak < 0.98 * 32768)
    assert.ok(stereoFrames > 0.5 * count)
    assert.ok(envelope[25] > 20 * envelope[47])
    for (const other of clips) {
      if (other.name !== name) assert.equal(data.equals(other.data), false)
    }
  })
}

// Run the actual throttle with a controlled clock and no audio device.
// This exercises the same fallback path used when Web Audio is unavailable.
const bundle = buildSync({
  entryPoints: [fileURLToPath(new URL('../src/rev.ts', import.meta.url))],
  write: false,
  bundle: true,
  globalName: 'engine',
  format: 'iife',
}).outputFiles[0].text

function getHarness(variant) {
  let ms = 0
  const label = { textContent: 'Acelerar' }
  const attrs = new Map()
  const events = new Map()
  const instrument = {
    querySelector: () => label,
    setPointerCapture() {},
    getAttribute: (name) => attrs.get(name),
    setAttribute: (name, value) => attrs.set(name, value),
    toggleAttribute: (name, active) => attrs.set(name, active),
  }
  const surface = { addEventListener: (name, fn) => events.set(name, fn) }
  const api = runInNewContext(bundle + '\nengine', {
    window: surface,
    document: surface,
    performance: { now: () => ms },
    clearTimeout,
  })
  api.setRaceSound(variant)
  let rpm, load
  const update = api.createThrottle(
    instrument,
    () => {},
    (n, pressure) => {
      rpm = n
      load = pressure
    },
  )
  return {
    instrument,
    api,
    key: (type) => events.get(type)({ key: 'a' }),
    readAt: (time) => {
      ms = time
      const active = update()
      return { active, rpm, load, label: label.textContent, cutoff: attrs.get('data-limit') }
    },
  }
}
for (const [variant, time] of [
  ['plain', 1730],
  ['pulse', 1510],
  ['carbon', 1290],
]) {
  test(variant + ' • curva de giro e corte sem dispositivo de som', () => {
    const { key, readAt } = getHarness(variant)
    key('keydown')
    assert.equal(readAt(0).rpm, 900)
    let last = 900
    for (let ms = 16; ms < time; ms += 16) {
      const { active, rpm, load } = readAt(ms)
      assert.ok(active && rpm >= last && rpm <= 9000)
      assert.ok(load >= 0 && load <= 1)
      last = rpm
    }
    assert.equal(readAt(time).rpm, 9000)
    assert.equal(readAt(time + 68).cutoff, true)
    assert.ok(readAt(time + 68).rpm < 8900)
    key('keyup')
    assert.ok(readAt(time + 300).rpm < 7500)
    const idle = readAt(time + 2400)
    assert.equal(idle.rpm, 900)
    assert.equal(idle.label, 'Acelerar')
    assert.ok(!idle.active && !idle.cutoff)
  })
}
test('A troca de versão preserva o giro, e o pedal espera a última entrada', () => {
  const { key, api, instrument, readAt } = getHarness('plain')
  key('keydown')
  const initial = readAt(500).rpm
  instrument.onpointerdown({ button: 0, pointerId: 12 })
  api.setRaceSound('carbon')
  assert.equal(readAt(500).rpm, initial)
  key('keyup')
  assert.ok(readAt(999).rpm > initial)
  instrument.onpointerup({ pointerId: 12 })
  assert.equal(readAt(3200).rpm, 900)
})
