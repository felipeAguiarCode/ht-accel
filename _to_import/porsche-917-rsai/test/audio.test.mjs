import { runInNewContext } from 'node:vm'
import { fileURLToPath } from 'node:url'
import { buildSync } from 'esbuild'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const clips = ['normal', 'gulf', 'hippie'].map((name) => ({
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

// A four-stroke V12 fires six times per revolution. Measure a short window
// of the rendered audio in mono, including potential cancellation between banks.
function dominantFrequency(data, at, low = 385, high = 910) {
  const rate = 48000
  const length = rate / 5
  const offset = data.indexOf('data', 36) + 8 + 4 * (Math.round(at * rate) - length / 2)
  const mono = Float64Array.from({ length }, (_, n) => {
    const k = offset + 4 * n
    const hann = 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / length)
    return hann * (data.readInt16LE(k) + data.readInt16LE(k + 2))
  })
  // Goertzel recurrence at 5 Hz steps through the firing-frequency range.
  let peak = 0,
    frequency = 0
  for (let hz = low; hz <= high; hz += 5) {
    const c = 2 * Math.cos((2 * Math.PI * hz) / rate)
    let a = 0,
      b = 0
    for (const x of mono) {
      const next = x + c * a - b
      b = a
      a = next
    }
    const power = a * a + b * b - c * a * b
    if (power > peak) {
      peak = power
      frequency = hz
    }
  }
  return frequency
}

test('Os três motores de doze cilindros chegam ao corte de 8.400 rpm em tempos distintos', () => {
  const [stock, gulf, hippie] = clips.map(({ data }) => dominantFrequency(data, 0.8))
  assert.ok(stock < gulf && gulf < hippie)
  for (const { data } of clips) {
    const firing = dominantFrequency(data, 2.2)
    assert.ok(firing >= 810 && firing <= 850)
  }
})

test('A frequência de cada bancada de seis cilindros acompanha a queda de rotação', () => {
  for (const { data } of clips) {
    const bass = dominantFrequency(data, 2.2, 40, 475)
    const overrun = dominantFrequency(data, 3.45, 40, 475)
    assert.ok(bass >= 400 && bass <= 430)
    assert.ok(overrun < bass / 2)
  }
})

test('Os impulsos das duas bancadas mantêm as seis ignições por volta na desaceleração', () => {
  for (const { data } of clips) {
    const atLimit = dominantFrequency(data, 2.2)
    const afterLift = dominantFrequency(data, 3.0, 385, 910)
    const afterCoast = dominantFrequency(data, 3.45, 210, 470)
    assert.ok(atLimit > afterLift && afterLift > afterCoast)
    assert.ok(afterLift >= 415 && afterLift <= 490)
    assert.ok(afterCoast >= 220 && afterCoast <= 285)
  }
})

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
  ['plain', 1520],
  ['gulf', 1310],
  ['hippie', 1160],
]) {
  test(variant + ' • curva de giro e corte sem dispositivo de som', () => {
    const { key, readAt } = getHarness(variant)
    key('keydown')
    assert.equal(readAt(0).rpm, 1200)
    let last = 1200
    for (let ms = 16; ms < time; ms += 16) {
      const { active, rpm, load } = readAt(ms)
      assert.ok(active && rpm >= last && rpm <= 8400)
      assert.ok(load >= 0 && load <= 1)
      last = rpm
    }
    assert.equal(readAt(time).rpm, 8400)
    assert.equal(readAt(time + 68).cutoff, true)
    assert.ok(readAt(time + 68).rpm < 8250)
    key('keyup')
    assert.ok(readAt(time + 300).rpm < 7000)
    const idle = readAt(time + 2400)
    assert.equal(idle.rpm, 1200)
    assert.equal(idle.label, 'Acelerar')
    assert.ok(!idle.active && !idle.cutoff)
  })
}
test('A troca de versão preserva o giro, e o pedal espera a última entrada', () => {
  const { key, api, instrument, readAt } = getHarness('plain')
  key('keydown')
  const initial = readAt(500).rpm
  instrument.onpointerdown({ button: 0, pointerId: 12 })
  api.setRaceSound('hippie')
  assert.equal(readAt(500).rpm, initial)
  key('keyup')
  assert.ok(readAt(999).rpm > initial)
  instrument.onpointerup({ pointerId: 12 })
  assert.equal(readAt(3200).rpm, 1200)
})
