import type { Style } from './car'
import { clamp, mix, PI, smooth } from './geometry'

// Power Rage • 2.8-litre inline-four. RPM, spool-up and pressure values are
// simulation parameters for the showroom and its instrument cluster.
const IDLE = 900
const LIMIT = 9000
const CUT_DEPTH = 226
const GOVERNOR_HZ = 9.6
const MIN_BLIP = 375
const SETTINGS = {
  plain: {
    spool: 1.73,
    exhaust: 1.07,
    intake: 0.98,
    glide: 0.52,
    order: 3.98,
    whistle: 2050,
    flutter: 12.6,
    chirp: 392,
    charge: 0.34,
    cam: 0.51,
  },
  pulse: {
    spool: 1.51,
    exhaust: 0.74,
    intake: 1.21,
    glide: 1.49,
    order: 5.27,
    whistle: 2590,
    flutter: 9.5,
    chirp: 493.88,
    charge: 0.23,
    cam: 0.76,
  },
  carbon: {
    spool: 1.29,
    exhaust: 1.34,
    intake: 1.18,
    glide: 0.27,
    order: 2.995,
    whistle: 1630,
    flutter: 16.4,
    chirp: 329.63,
    charge: 0.18,
    cam: 0.93,
  },
}
let edition: Style = 'plain'
let retune: (() => void) | undefined

export function setRaceSound(style: Style) {
  if (style === edition) return
  edition = style
  retune?.()
}
const speed = (rpm: number) => clamp((rpm - IDLE) / (LIMIT - IDLE))
const decay = (t: number) => Math.exp(-t * (1.47 + 0.33 * t)) * (1 - smooth(1.6, 2.13, t))
const governor = (t: number) => 0.5 - 0.5 * Math.cos(2 * PI * GOVERNOR_HZ * t)
type RPMCurve = (t: number) => number

function scale(ctx: AudioContext, gain: number) {
  const node = ctx.createGain()
  node.gain.value = gain
  return node
}
function filter(ctx: AudioContext, type: BiquadFilterType, hz: number, q: number) {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.frequency.value = hz
  node.Q.value = q
  return node
}

// Use repeatable, independent turbulence at each exhaust outlet.
function air(ctx: AudioContext, seed: number) {
  const buffer = ctx.createBuffer(1, 4 * ctx.sampleRate, ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    samples[i] = seed / 2147483648 - 1
  }
  const stream = ctx.createBufferSource()
  stream.buffer = buffer
  stream.loop = true
  stream.start()
  return stream
}

// A single device is opened lazily on a press and suspended when the sound decays.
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
export function beep() {
  if (typeof AudioContext === 'undefined' || performance.now() - lastHorn < 343) return
  try {
    const ctx = soundContext()
    playFor(ctx, 0.7)
    lastHorn = performance.now()
    const base = ctx.currentTime + 0.008
    const call = SETTINGS[edition].chirp
    // A short two-note harmonized Teku call with a wide stereo delay.
    const voice = ctx.createPeriodicWave(
      new Float32Array(6),
      Float32Array.from([0, 1, 0.46, 0.19, 0.138, 0.052]),
    )
    for (const [offset, length, from, to, pan] of [
      [0, 0.084, 0.93, 1, -0.28],
      [0.005, 0.083, 1.17, 1.25, 0.31],
      [0.135, 0.181, 1.23, 1.334, -0.18],
      [0.143, 0.169, 1.49, 1.587, 0.34],
    ]) {
      const start = base + offset,
        stop = start + length
      const tone = ctx.createOscillator()
      tone.setPeriodicWave(voice)
      tone.frequency.setValueAtTime(call * from, start)
      tone.frequency.exponentialRampToValueAtTime(call * to, start + 0.55 * length)
      tone.frequency.exponentialRampToValueAtTime(call * to * 0.965, stop)
      const gain = scale(ctx, 0)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.077 / to, start + 0.006)
      gain.gain.linearRampToValueAtTime(0.048 / to, stop - 0.009)
      gain.gain.exponentialRampToValueAtTime(0.0001, stop + 0.044)
      const position = ctx.createStereoPanner()
      position.pan.value = pan
      tone.connect(gain).connect(position).connect(ctx.destination)
      const echo = ctx.createDelay(0.1)
      echo.delayTime.value = 0.073
      position.connect(echo).connect(scale(ctx, 0.13)).connect(ctx.destination)
      tone.start(start)
      tone.stop(stop + 0.055)
    }
  } catch {
    // Browsers without sound still support the visual inspection tools.
  }
}

// One 720-degree cycle of a turbocharged inline-four. The 1-3-4-2 pulses arrive
// at the two collectors with unequal strengths and small path differences.
// Project a short pressure pulse at each firing angle into a periodic table.
function manifold(ctx: AudioContext, side: number) {
  const real = new Float32Array(73)
  const imag = new Float32Array(73)
  const order = [1, 3, 4, 2]
  for (let k = 1; k < real.length; k++) {
    const band = (1 + 0.334 * Math.cos(k * 0.784)) / (1 + (k / 12) ** 2)
    order.forEach((cylinder, index) => {
      const distance = (cylinder - 2.5) * side
      const amplitude = band * (distance > 0 ? 1 : 0.74) * (1 + 0.027 * distance)
      const phase = 2 * PI * k * (index / 4 + distance * 0.0027)
      real[k] += amplitude * Math.cos(phase)
      imag[k] += amplitude * Math.sin(phase)
    })
  }
  return ctx.createPeriodicWave(real, imag)
}

function createCollector(ctx: AudioContext, bus: GainNode, side: number) {
  const outlet = scale(ctx, 1)
  const pan = ctx.createStereoPanner()
  pan.pan.value = side * 0.57
  outlet.connect(pan).connect(bus)

  const stream = air(ctx, side === 1 ? 28079 : 593)
  const eddy = stream.connect(filter(ctx, 'lowpass', 29, -3))
  const drift = eddy.connect(scale(ctx, 134))
  const crank = ctx.createConstantSource()
  crank.offset.value = IDLE / 60
  crank.start()

  function voice(ratio: number, timbre: PeriodicWave | number[], cents = 0) {
    const osc = ctx.createOscillator()
    const wave = Array.isArray(timbre)
      ? ctx.createPeriodicWave(
          new Float32Array(timbre.length + 1),
          Float32Array.from([0, ...timbre]),
        )
      : timbre
    osc.setPeriodicWave(wave)
    osc.frequency.value = 0
    const gearing = scale(ctx, ratio)
    crank.connect(gearing).connect(osc.frequency)
    osc.detune.value = side * cents
    drift.connect(osc.detune)
    osc.start()
    return { osc, ratio: gearing.gain }
  }

  const motor = voice(0.5, manifold(ctx, side))
  const exhaust = filter(ctx, 'lowpass', 1800, 1.25)
  const chamber = filter(ctx, 'peaking', 185, 1.36)
  chamber.gain.value = 4.6
  const gate = scale(ctx, 1)
  const bark = scale(ctx, 0)
  motor.osc.connect(exhaust).connect(chamber).connect(gate).connect(bark).connect(outlet)
  // Acoustic pressure ripples in the air stream track the firing sequence.
  const wake = scale(ctx, 1)
  motor.osc.connect(scale(ctx, 1.28)).connect(wake.gain)
  stream.connect(wake)
  eddy.connect(scale(ctx, 4.24)).connect(gate.gain)

  // Two resonances of the crankcase, a softly detuned electronic harmonic
  // and an auxiliary voice which glides down after the pedal is released.
  const growl = voice(1, [0.53, 1, 0.09, 0.43, -0.15, -0.07, 0.05], 1.41)
  const bass = scale(ctx, 0)
  growl.osc.connect(bass).connect(gate)
  const flux = voice(3.98, [1, -0.13, 0.064, -0.019], 5.1)
  const shimmer = scale(ctx, 0)
  flux.osc.connect(shimmer).connect(outlet)
  const trail = voice(1.99, [1, 0.26, 0.21, -0.06], 9.4)
  const echo = scale(ctx, 0)
  trail.osc.connect(echo).connect(outlet)

  function resonance(hz: number, q: number) {
    const spectrum = filter(ctx, 'bandpass', hz, q)
    const amp = scale(ctx, 0)
    wake.connect(spectrum).connect(amp).connect(outlet)
    return { hz: spectrum.frequency, gain: amp.gain }
  }
  // Cam-chain noise follows the cylinder head under load, with a sharper
  // overtone where the long intake runners peak in the high rev range.
  const chain = resonance(860, 2.4)
  const lobes = voice(1.5, [0.47, 0.06, 0.12, 1, -0.24, 0.21], 2.14)
  const valve = scale(ctx, 0)
  lobes.osc.connect(valve).connect(outlet)
  const rumble = resonance(105, 0.79)
  const intake = resonance(490, 1.11)
  // Spin of the compressor is independent of crank RPM. High-Q filtered
  // turbulence around its pitch gives the whistle a slightly airy onset.
  const turbine = ctx.createOscillator()
  turbine.type = 'sine'
  turbine.detune.value = 4 * side
  drift.connect(turbine.detune)
  const whistle = scale(ctx, 0)
  turbine.connect(whistle).connect(outlet)
  turbine.start()
  const hiss = resonance(2400, 5.5)
  const purge = resonance(2830, 0.85)
  const crackle = resonance(341, 0.7)
  const regulator = ctx.createOscillator()
  regulator.frequency.value = GOVERNOR_HZ
  const limit = scale(ctx, 0)
  regulator.connect(limit).connect(crank.offset)
  limit.connect(scale(ctx, 0.19)).connect(gate.gain)
  regulator.start()
  return {
    shaft: crank.offset,
    pulse: bark.gain,
    cutoff: exhaust.frequency,
    bass: bass.gain,
    flux: flux.ratio,
    shimmer: shimmer.gain,
    trail: trail.ratio,
    echo: echo.gain,
    rumble,
    chain,
    valve: valve.gain,
    intake,
    purge,
    hiss,
    crackle,
    rotor: turbine.frequency,
    whistle: whistle.gain,
    limit: limit.gain,
  }
}

function synth() {
  const ctx = soundContext()
  const master = scale(ctx, 0)
  const tone = master.connect(filter(ctx, 'highpass', 30, -0.55))
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -14
  compressor.knee.value = 9
  compressor.ratio.value = 5.1
  compressor.attack.value = 0.002
  compressor.release.value = 0.14
  tone.connect(compressor).connect(scale(ctx, 0.8)).connect(ctx.destination)
  for (const [time, gain, pan] of [
    [0.0114, 0.13, -0.43],
    [0.033, 0.095, 0.47],
  ]) {
    const echo = ctx.createDelay(0.05)
    echo.delayTime.value = time
    const pos = ctx.createStereoPanner()
    pos.pan.value = pan
    tone
      .connect(echo)
      .connect(filter(ctx, 'lowpass', 2700, -1))
      .connect(scale(ctx, gain))
      .connect(pos)
      .connect(compressor)
  }
  const collectors = [-1, 1].map((s) => createCollector(ctx, master, s))

  return (rise: boolean, rpmAt: RPMCurve, duration: number) => {
    const profile = SETTINGS[edition]
    revving = rise
    playFor(ctx, rise ? 0 : 2.54)
    const now = ctx.currentTime
    const onset = now + 0.009
    const load = speed(rpmAt(0))
    const frames = Array.from({ length: 114 }, (_, i) => {
      const t = i * 0.02
      return { t, x: rise && t >= duration ? 1 : speed(rpmAt(t)) }
    })
    // Use short ramps so pressure and pitch can be interrupted at any time.
    // This also decouples the audio from frame drops while the car is orbiting.
    function automate(param: AudioParam, target: (x: number, t: number) => number) {
      const value = param.value
      param.cancelScheduledValues(now)
      param.setValueAtTime(value, now)
      let last = value
      for (let i = 0; i < frames.length; i++) {
        const { t, x } = frames[i]
        const desired = target(x, t)
        const next = frames[i + 1]
        if (i > 0 && last === desired && (!next || desired === target(next.x, next.t))) continue
        param.linearRampToValueAtTime(desired, onset + t)
        last = desired
      }
    }
    const track = edition === 'carbon'
    const neon = edition === 'pulse'
    const force = rise ? 1 : 0.41
    // Delayed onset and a slower spool-down on overrun.
    const pressure = (x: number, t: number) =>
      rise
        ? smooth(profile.charge, 0.86, x) *
          mix(smooth(profile.charge, 0.86, load), 1, smooth(0, 0.63, t))
        : smooth(profile.charge, 0.86, load) * Math.exp(-2.21 * t)
    const bleed = (t: number) =>
      rise ? 0 : smooth(0, 0.036, t) * Math.exp(-4.53 * t) * smooth(profile.charge, 0.9, load)
    const flutter = (t: number) =>
      0.58 +
      (track ? 0.52 : 0.38) * Math.sin((2 * PI * profile.flutter * Math.log1p(1.3 * t)) / 1.3)
    const pop = (t: number) =>
      rise
        ? 0
        : smooth(0.58, 0.96, load) *
          [0.063, 0.161, 0.298, 0.34, 0.46].reduce(
            (v, at, i) => v + Math.exp(-(((t - at) / 0.017) ** 2)) / (i + 1),
            0,
          )
    for (const line of collectors) {
      automate(
        line.shaft,
        (x) => (mix(IDLE, LIMIT, x) - CUT_DEPTH * 0.5 * smooth(0.982, 1, x)) / 60,
      )
      automate(line.limit, (x) => (CUT_DEPTH / 120) * smooth(0.982, 1, x))
      automate(line.pulse, (x) => (0.337 + 0.28 * x) * profile.exhaust * force)
      automate(line.cutoff, (x) => (635 + 3210 * x) * profile.intake * (rise ? 1 : 0.67))
      automate(line.bass, (x) => 0.94 - 0.55 * x)
      automate(line.valve, (x) => profile.cam * force * (0.019 + 0.047 * smooth(0.32, 0.91, x)))
      automate(line.chain.hz, (x) => 800 + 1960 * x)
      automate(line.chain.gain, (x, t) => profile.cam * force * (0.013 + 0.058 * pressure(x, t)))
      automate(line.flux, () => profile.order)
      automate(line.shimmer, (x) => (0.014 + 0.05 * x) * profile.glide * (rise ? 1 : 0.59))
      automate(line.trail, (_, t) => profile.order * (0.5 + 0.43 * bleed(t)))
      automate(line.echo, (x, t) => (0.012 + x * 0.037 + 0.091 * bleed(t)) * profile.glide)
      automate(line.rumble.hz, (x) => 85 + x * (track ? 55 : 74))
      automate(line.rumble.gain, (x) => (0.46 + 0.89 * x) * profile.exhaust * force)
      automate(line.intake.hz, (x) => (368 + x * (neon ? 1260 : 1310)) * profile.intake)
      automate(
        line.intake.gain,
        (x, t) => (0.085 + 0.194 * x) * profile.intake * force + 0.183 * bleed(t),
      )
      automate(line.rotor, (x, t) => 358 + 328 * x + profile.whistle * pressure(x, t))
      automate(line.whistle, (x, t) => pressure(x, t) * (neon ? 0.034 : 0.024) * (rise ? 1 : 0.5))
      automate(line.hiss.hz, (x, t) => 790 + profile.whistle * pressure(x, t))
      automate(line.hiss.gain, (x, t) => 0.114 * pressure(x, t))
      automate(line.purge.hz, (_, t) => (rise ? 3480 : 970 + 3630 * Math.exp(-3.52 * t)))
      automate(line.purge.gain, (x, t) =>
        rise
          ? 0.016 + 0.043 * x + 0.085 * pressure(x, t) + 0.063 * Math.exp(-11 * t)
          : bleed(t) * profile.intake * 1.41 * flutter(t),
      )
      automate(line.crackle.gain, (_, t) => (track ? 2.08 : neon ? 0.11 : 0.46) * pop(t))
    }
    automate(master.gain, (x, t) => (0.57 + 0.048 * x) * (rise ? 1 : 1 - smooth(0.51, 2.03, t)))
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
    const profile = SETTINGS[edition]
    const duration = Math.max(0.045, profile.spool * (1 - speed(from)))
    rpmAt = rise
      ? (t) => {
          const h = clamp(t / duration)
          const response =
            0.38 * h + 0.4 * smooth(0, 1, h) + 0.22 * smooth(profile.charge, 0.94, h)
          return mix(from, LIMIT, response) - (h === 1 ? CUT_DEPTH * governor(t - duration) : 0)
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
