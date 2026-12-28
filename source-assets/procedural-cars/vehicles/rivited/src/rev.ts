import type { Style } from './car'
import { clamp, mix, PI, smooth } from './geometry'

const IDLE = 700
const LIMIT = 7200
const LOAD_THRESHOLD = 3150
const CUT_DEPTH = 134
const CUT_HZ = 10.24
const MIN_BLIP = 376
let edition: Style = 'plain'
let retune: (() => void) | undefined

export function setRaceSound(style: Style) {
  if (style === edition) return
  edition = style
  retune?.()
}
const speed = (rpm: number) => clamp((rpm - IDLE) / (LIMIT - IDLE))
const intakeLevel = (x: number) =>
  smooth(LOAD_THRESHOLD - 1700, LOAD_THRESHOLD + 1650, mix(IDLE, LIMIT, x))
const decay = (t: number) => Math.exp(-t * (1.83 + 1.19 * t)) * (1 - smooth(1.21, 1.72, t))
const limiter = (t: number) => 0.5 - 0.5 * Math.cos(2 * PI * CUT_HZ * t)

type RPMCurve = (t: number) => number

// The camshaft clock makes one revolution per two crankshaft turns.
// A cross-plane V8 distributes eight combustion events between two
// unevenly pulsing manifolds. Their unequal path lengths add a low rumble.
function headerWave(ctx: AudioContext, bank: number) {
  const real = new Float32Array(129)
  const imag = new Float32Array(real.length)
  const firing = bank ? [1, 2, 4, 7] : [0, 3, 5, 6]
  const strength = bank ? [1.03, 0.967, 0.99, 1.025] : [1.06, 0.985, 0.93, 1.04]
  const delay = bank ? [0.0026, 0.0001, -0.0031, 0.0014] : [0.0006, 0.0042, -0.0014, -0.0032]
  for (let n = 1; n < real.length; n++) {
    const envelope = (1 - Math.exp(-0.274 * n)) / (1 + (n / 15.3) ** 1.96)
    for (let i = 0; i < 4; i++) {
      const phase = n * ((firing[i] * PI) / 4 + delay[i])
      const reflected = phase + n * (bank ? 0.068 : 0.094)
      const level = envelope * strength[i]
      real[n] += level * (Math.cos(phase) - 0.526 * Math.cos(reflected))
      imag[n] += level * (Math.sin(phase) - 0.526 * Math.sin(reflected))
    }
  }
  imag[2] += 0.64
  real[4] += 1.21
  imag[8] += 1.76
  real[16] += 0.673
  imag[24] -= 0.366
  return ctx.createPeriodicWave(real, imag)
}

// Induction noise and harmonics of the individual V8 trumpets.
function plenumWave(ctx: AudioContext) {
  const real = new Float32Array(65)
  const imag = new Float32Array(real.length)
  for (const [order, energy, phase] of [
    [4, 0.25, 0.95],
    [8, 1.02, 1.24],
    [12, 0.391, -0.62],
    [16, 0.853, -1.79],
    [20, 0.254, 2.29],
    [24, 0.676, -0.39],
    [28, 0.19, 0.28],
    [32, 0.33, -1.94],
    [36, 0.28, -2.67],
    [40, 0.175, 1.79],
    [44, 0.16, 0.61],
    [48, 0.115, -1.5],
    [56, 0.09, 2.5],
    [64, 0.062, -2.51],
  ]) {
    real[order] = Math.cos(phase) * energy
    imag[order] = Math.sin(phase) * energy
  }
  return ctx.createPeriodicWave(real, imag)
}

function createNoise(ctx: AudioContext) {
  const noise = ctx.createBuffer(1, 4 * ctx.sampleRate, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  let seed = 427
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    samples[i] = seed / 2147483648 - 1
  }
  const source = ctx.createBufferSource()
  source.buffer = noise
  source.loop = true
  source.start()
  return source
}

function scale(ctx: AudioContext, gain: number) {
  const node = ctx.createGain()
  node.gain.value = gain
  return node
}

function filter(ctx: AudioContext, type: BiquadFilterType, hz: number, q: number, db = 0) {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.frequency.value = hz
  node.Q.value = q
  node.gain.value = db
  return node
}

function createEngine(ctx: AudioContext, bus: GainNode, noise: AudioBufferSourceNode) {
  // The header and intake share a crank clock, including fine variations
  // in combustion timing. All pitch and level controls run at audio rate.
  const shaft = ctx.createConstantSource()
  shaft.offset.value = IDLE / 120
  const pulse = scale(ctx, 0.94)
  const turbulence = filter(ctx, 'lowpass', 44, 0)
  noise.connect(turbulence)
  const drift = turbulence.connect(scale(ctx, 178))
  turbulence.connect(scale(ctx, 2.54)).connect(pulse.gain)
  pulse.connect(bus)

  function voice(wave: PeriodicWave) {
    const source = ctx.createOscillator()
    source.setPeriodicWave(wave)
    source.frequency.value = 0
    shaft.connect(source.frequency)
    drift.connect(source.detune)
    return source
  }
  const left = voice(headerWave(ctx, 0))
  const right = voice(headerWave(ctx, 1))
  const combustion = scale(ctx, 0.67)
  for (const [index, source] of [left, right].entries()) {
    const panner = ctx.createStereoPanner()
    panner.pan.value = index ? 0.37 : -0.37
    const tube = ctx.createDelay(0.003)
    tube.delayTime.value = index ? 0.000451 : 0.000183
    source.connect(tube).connect(panner).connect(combustion)
  }
  const intakeTone = voice(plenumWave(ctx))
  const tail = ctx.createStereoPanner()
  const airbox = ctx.createStereoPanner()
  tail.pan.value = 0.062
  airbox.pan.value = -0.073
  tail.connect(pulse)
  airbox.connect(pulse)

  // Resonances stay fixed while the harmonics of the motor sweep through
  // them. Exhaust sound rolls off more rapidly with the throttle closed.
  const exhaust = filter(ctx, 'lowpass', 450, -0.7)
  combustion
    .connect(filter(ctx, 'peaking', 163, 1.32, 4.8))
    .connect(filter(ctx, 'peaking', 343, 1.48, 3.48))
    .connect(filter(ctx, 'peaking', 674, 2.04, 2.27))
    .connect(filter(ctx, 'peaking', 1290, 2.14, 2.1))
    .connect(exhaust)
    .connect(tail)

  // Pulsed induction noise and the resonant growl have independent
  // envelopes. Airbox roar dies quickly on lift-off while the rpm falls.
  const load = scale(ctx, 0)
  intakeTone
    .connect(filter(ctx, 'peaking', 1079, 2.16, 3.2))
    .connect(filter(ctx, 'peaking', 2331, 1.82, 2.7))
    .connect(load)
    .connect(airbox)
  const airflow = scale(ctx, 0.26)
  const induction = scale(ctx, 0)
  const intake = filter(ctx, 'bandpass', 900, 1.08)
  noise.connect(airflow)
  intakeTone.connect(scale(ctx, 0.166)).connect(airflow.gain)
  combustion.connect(scale(ctx, 0.147)).connect(airflow.gain)
  airflow.connect(intake).connect(induction)
  airflow
    .connect(filter(ctx, 'bandpass', 3940, 1.6))
    .connect(scale(ctx, 0.32))
    .connect(induction)
  induction.connect(airbox)

  const ignition = ctx.currentTime + 0.006
  shaft.start(ignition)
  intakeTone.start(ignition)
  left.start(ignition)
  right.start(ignition)

  // A looping audio-rate control signal continues the limiter beyond the
  // acceleration sweep, even if the WebGL frame rate drops.
  const cycle = ctx.createBuffer(1, 1024, ctx.sampleRate)
  const shape = cycle.getChannelData(0)
  for (let i = 0; i < shape.length; i++) shape[i] = limiter(i / (shape.length * CUT_HZ))
  const reducePitch = scale(ctx, -CUT_DEPTH / 120)
  reducePitch.connect(shaft.offset)
  const reduceGain = scale(ctx, -0.506)
  reduceGain.connect(pulse.gain)
  let clearCut: (() => void) | undefined
  function limitAt(time?: number) {
    clearCut?.()
    clearCut = undefined
    if (time === undefined) return
    const cut = ctx.createBufferSource()
    const fade = ctx.createGain()
    cut.buffer = cycle
    cut.loop = true
    cut.playbackRate.value = cycle.duration * CUT_HZ
    cut.connect(fade)
    fade.connect(reducePitch)
    fade.connect(reduceGain)
    cut.onended = () => {
      cut.disconnect()
      fade.disconnect()
    }
    cut.start(time)
    clearCut = () => {
      const now = ctx.currentTime
      fade.gain.setValueAtTime(1, now)
      fade.gain.linearRampToValueAtTime(0, now + 0.014)
      cut.stop(now + 0.014)
    }
  }
  return {
    hz: shaft.offset,
    cutoff: exhaust.frequency,
    level: induction.gain,
    plenum: load.gain,
    resonance: intake.frequency,
    limitAt,
  }
}

// One lazy context services both user gestures. Release the device after
// the engine has coasted down and the last horn note has decayed.
let shared: AudioContext | undefined
let suspendTimer = 0
let revving = false
let deadline = 0
function soundContext() {
  if (!shared || shared.state === 'closed') shared = new AudioContext()
  return shared
}
function playFor(ctx: AudioContext, seconds: number) {
  clearTimeout(suspendTimer)
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  deadline = Math.max(deadline, performance.now() + seconds * 1000)
  if (!revving)
    suspendTimer = window.setTimeout(
      () => {
        if (!revving) void ctx.suspend().catch(() => {})
      },
      Math.max(1, deadline - performance.now()),
    )
}

let lastHorn = -Infinity
function hornWave(ctx: AudioContext) {
  // Two short disc-horn notes with slightly different attack times.
  const real = Float32Array.from([
    0, 0.515, 0.311, -0.409, 0.066, -0.188, 0.095, 0.123, 0.071, -0.026, 0.029, -0.034,
  ])
  const imag = Float32Array.from([
    0, -0.118, -0.296, 0.352, 0.168, -0.13, 0.11, -0.056, 0.101, -0.042, -0.049, 0.024,
  ])
  return ctx.createPeriodicWave(real, imag)
}
export function beep() {
  if (typeof AudioContext === 'undefined' || performance.now() - lastHorn < 328) return
  try {
    const ctx = soundContext()
    playFor(ctx, 0.615)
    lastHorn = performance.now()
    const wave = hornWave(ctx)
    const base = ctx.currentTime + 0.006
    const reed = filter(ctx, 'bandpass', 735, 0.51)
    const bell = filter(ctx, 'peaking', 875, 1.29, 1.15)
    const amp = scale(ctx, 0.134)
    const wall = ctx.createDelay(0.049)
    wall.delayTime.value = 0.034
    reed.connect(bell).connect(amp).connect(ctx.destination)
    amp.connect(wall).connect(scale(ctx, 0.12)).connect(ctx.destination)
    for (const [offset, duration, freq] of [
      [0, 0.208, 394],
      [0.006, 0.22, 488],
    ]) {
      const start = base + offset
      const stop = start + duration
      const note = ctx.createOscillator()
      note.setPeriodicWave(wave)
      const f = note.frequency
      f.setValueAtTime(freq * 0.905, start)
      f.exponentialRampToValueAtTime(freq * 1.024, start + 0.014)
      f.exponentialRampToValueAtTime(freq, start + 0.047)
      f.linearRampToValueAtTime(freq * 0.997, stop - 0.016)
      f.exponentialRampToValueAtTime(freq * 0.93, stop + 0.023)
      const gate = scale(ctx, 0)
      gate.gain.setValueAtTime(0, start)
      gate.gain.linearRampToValueAtTime(1.07, start + 0.009)
      gate.gain.linearRampToValueAtTime(0.941, start + 0.037)
      gate.gain.linearRampToValueAtTime(1, stop - 0.008)
      gate.gain.exponentialRampToValueAtTime(0.0001, stop + 0.052)
      note.connect(gate).connect(reed)
      note.start(start)
      note.stop(stop + 0.057)
    }
  } catch {
    // A browser without audio support can continue rendering the model.
  }
}
function synth() {
  const ctx = soundContext()
  const bus = scale(ctx, 0)
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -13.5
  comp.knee.value = 9
  comp.ratio.value = 5.1
  comp.attack.value = 0.002
  comp.release.value = 0.11
  const tone = bus.connect(filter(ctx, 'highpass', 26, 0))
  tone.connect(comp).connect(scale(ctx, 0.75)).connect(ctx.destination)
  // Two quiet, spectrally damped reflections give the close-up mix depth.
  // No feedback or long reverb tail, even when the user blips the throttle.
  const reflected = tone.connect(filter(ctx, 'lowpass', 2900, 0))
  for (const [time, gain, direction] of [
    [0.017, 0.105, -0.54],
    [0.026, 0.072, 0.58],
  ]) {
    const delay = ctx.createDelay(0.03)
    delay.delayTime.value = time
    const pan = ctx.createStereoPanner()
    pan.pan.value = direction
    reflected.connect(delay).connect(scale(ctx, gain)).connect(pan).connect(comp)
  }
  const noise = createNoise(ctx)
  const engine = createEngine(ctx, bus, noise)
  // Two compressor wheels spool a fraction apart. Use narrow-band
  // turbulence for the whine and an independent gate for pressure release.
  const boost = scale(ctx, 0)
  const compressors = [-0.38, 0.38].map((pan, i) => {
    const whistle = filter(ctx, 'bandpass', 780, 32)
    const leftRight = ctx.createStereoPanner()
    leftRight.pan.value = pan
    const duct = ctx.createDelay(0.024)
    duct.delayTime.value = i * 0.018
    noise.connect(duct).connect(whistle).connect(leftRight).connect(boost)
    return whistle.frequency
  })
  const valve = filter(ctx, 'bandpass', 2980, 2.12)
  const release = scale(ctx, 0)
  noise.connect(valve).connect(release).connect(bus)
  boost.connect(bus)
  const overrun = scale(ctx, 0)
  for (const [hz, level] of [
    [146, 1.04],
    [349, 0.68],
    [1190, 0.38],
  ]) {
    noise
      .connect(filter(ctx, 'bandpass', hz, 1.14))
      .connect(scale(ctx, level))
      .connect(overrun)
  }
  overrun.connect(bus)

  return (rise: boolean, at: RPMCurve, duration: number) => {
    const track = edition !== 'plain'
    const drag = edition === 'inferno'
    revving = rise
    playFor(ctx, rise ? 0 : 2.45)
    const start = ctx.currentTime
    const load = speed(at(0))
    const onset = start + 0.014
    const frame = Array.from({ length: 235 }, (_, i) => {
      const t = i * 0.01
      return { t, x: rise && t >= duration ? 1 : speed(at(t)) }
    })
    const schedule = (param: AudioParam, get: (x: number, t: number) => number) => {
      let initial = param.value
      param.cancelScheduledValues(start)
      param.setValueAtTime(initial, start)
      for (let i = 0; i < frame.length; i++) {
        const { t, x } = frame[i]
        const value = get(x, t)
        const next = frame[i + 1]
        if (i > 0 && initial === value && (!next || get(next.x, next.t) === value)) continue
        param.linearRampToValueAtTime(value, onset + t)
        initial = value
      }
    }
    engine.limitAt(rise ? onset + duration : undefined)
    schedule(engine.hz, (x) => mix(IDLE, LIMIT, x) / 120)

    // The pressure curve lags the crank. On lift-off, stored boost
    // decays through the discharge valve and a short flutter follows.
    const spool = (x: number, t: number) =>
      rise ? mix(load, x, 1 - Math.exp(-5.2 * t)) : load * Math.exp(-2.65 * t)
    compressors.forEach((hz, i) =>
      schedule(hz, (x, t) => 708 + (drag ? 2150 : 1810) * spool(x, t) * (i ? 1.047 : 0.984)),
    )
    schedule(boost.gain, (x, t) => {
      const level = spool(x, t)
      return (drag ? 0.64 : 0.51) * level * smooth(0.24, 0.8, level)
    })
    schedule(valve.frequency, (x, t) => 1370 + 2410 * spool(x, t))
    schedule(release.gain, (_, t) => {
      if (rise) return 0
      const hiss = smooth(0, 0.045, t) * Math.exp(-4.97 * t)
      const flutter = 0.79 + 0.21 * Math.sin(PI * 2 * (14 - 6.1 * t) * t)
      return (drag ? 1.32 : 0.98) * smooth(0.35, 0.94, load) * hiss * flutter
    })
    // Airflow opens up the upper partials sharply above the torque plateau.
    schedule(
      engine.cutoff,
      (x) =>
        478 +
        (rise ? 336 + (drag ? 2540 : track ? 2030 : 1670) * x + 920 * intakeLevel(x) : 1020 * x),
    )
    schedule(engine.level, (x, t) =>
      rise
        ? (0.235 + 0.312 * x + 0.48 * intakeLevel(x) + 0.39 * Math.exp(-10 * t)) *
          (track ? 1.26 : 0.96)
        : 0.063 + 0.13 * x,
    )
    schedule(engine.plenum, (x) =>
      rise
        ? 0.078 + (track ? 0.316 : 0.24) * x + (track ? 0.806 : 0.621) * intakeLevel(x)
        : 0.029 + 0.064 * x,
    )
    schedule(engine.resonance, (x) => (track ? 799 : 660) + 916 * x + 394 * intakeLevel(x))
    schedule(
      bus.gain,
      (x, t) => (0.451 + 0.034 * x) * (rise ? 1 : 0.794 * (1 - smooth(0.76, 1.91, t))),
    )
    // The pop amplitude depends on the speed at release. Rolling off a
    // light throttle produces a quiet burble instead of loud bangs.
    schedule(overrun.gain, (_, t) => {
      if (rise || load < 0.22) return 0
      const pop = (time: number) =>
        smooth(time - 0.01, time, t) * Math.exp(-Math.max(0, t - time) * 35)
      const tail = track ? 1.39 * pop(0.16) + 1.12 * pop(0.39) + 0.66 * pop(0.53) : 0
      return (
        smooth(0.22, 0.97, load) *
        ((track ? 2.1 : 1.12) * pop(0.09) + 0.705 * pop(0.27) + 0.294 * pop(0.45) + tail)
      )
    })
  }
}

export function createThrottle(
  button: HTMLElement,
  redraw: () => void,
  update?: (rpm: number, load: number) => void,
) {
  let audio: ReturnType<typeof synth> | undefined
  let start = 0,
    changing = false,
    timer = 0,
    cycle = 0
  let rpmAt = (_t: number) => IDLE
  const label = button.querySelector('span')!
  const current = () => rpmAt(Math.max(0, performance.now() - start) / 1000)
  function transition(rise: boolean) {
    const from = current()
    const duration = Math.max(
      0.045,
      (edition === 'inferno' ? 1.19 : edition === 'glacier' ? 1.42 : 1.69) * (1 - speed(from)),
    )
    rpmAt = rise
      ? (t) => {
          const h = clamp(t / duration)
          return (
            mix(from, LIMIT, h * (0.77 + h * (0.656 - 0.426 * h))) -
            (h === 1 ? CUT_DEPTH * limiter(t - duration) : 0)
          )
        }
      : (t) => IDLE + (from - IDLE) * decay(t)
    start = performance.now()
    changing = true
    cycle++
    button.setAttribute('aria-pressed', String(rise))
    try {
      if (!audio && rise && typeof AudioContext !== 'undefined') audio = synth()
      audio?.(rise, rpmAt, duration)
    } catch {
      /* The gauge also works in browsers with audio disabled. */
    }
    redraw()
  }
  // Mouse, keyboard and touch can overlap. Stop only when the last
  // input is released. Ignore the synthetic click after a pointer tap.
  const inputs = new Set<string | number>()
  let pressedAt = 0
  retune = () => {
    if (inputs.size) transition(true)
  }
  function press(input: string | number) {
    if (inputs.has(input)) return
    inputs.add(input)
    if (inputs.size !== 1) return
    pressedAt = performance.now()
    clearTimeout(timer)
    transition(true)
  }
  function release(input?: string | number, immediate = false) {
    if (input === undefined) inputs.clear()
    else if (!inputs.delete(input)) return
    if (inputs.size) return
    clearTimeout(timer)
    if (!changing || button.getAttribute('aria-pressed') !== 'true') return
    const token = cycle
    const end = () => {
      if (token === cycle && !inputs.size) transition(false)
    }
    const wait = immediate ? 0 : MIN_BLIP - (performance.now() - pressedAt)
    if (wait <= 0) end()
    else timer = window.setTimeout(end, wait)
  }
  button.onpointerdown = (e) => {
    if (e.button !== 0) return
    button.setPointerCapture(e.pointerId)
    press(e.pointerId)
  }
  button.onpointerup = (e) => release(e.pointerId)
  button.onpointercancel = (e) => release(e.pointerId, true)
  button.onlostpointercapture = (e) => release(e.pointerId)
  button.oncontextmenu = (e) => e.preventDefault()
  button.onclick = (e) => {
    if (e.detail === 0) {
      press('click')
      release('click')
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
    if (e.key.toLowerCase() === 'a') press('key')
  })
  window.addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() === 'a') release('key')
  })
  window.addEventListener('blur', () => release(undefined, true))
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) release(undefined, true)
  })
  return () => {
    if (!changing) return false
    const rpm = current()
    if (!inputs.size && rpm <= IDLE && button.getAttribute('aria-pressed') === 'false')
      changing = false
    button.toggleAttribute(
      'data-limit',
      rpm >= LIMIT - CUT_DEPTH && button.getAttribute('aria-pressed') === 'true',
    )
    label.textContent = changing ? Math.round(rpm).toLocaleString('pt-BR') + ' rpm' : 'Acelerar'
    update?.(Math.round(rpm), speed(rpm))
    return changing
  }
}
