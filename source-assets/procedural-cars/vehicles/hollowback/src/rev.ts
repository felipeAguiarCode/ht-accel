import type { Style } from './car'
import { clamp, mix, PI, smooth } from './geometry'

// Hollowback • 431 cu in • supercharged cross-plane V8. RPM, spool-up and pressure values are
// simulation parameters for the showroom and its instrument cluster.
const IDLE = 850
const LIMIT = 8000
const CUT_DEPTH = 238
const GOVERNOR_HZ = 7.35
const MIN_BLIP = 375
const SETTINGS = {
  plain: {
    spool: 1.89,
    exhaust: 1.16,
    resonance: 118,
    intake: 0.83,
    glide: 0.28,
    order: 3.98,
    drive: 9.25,
    flutter: 8.25,
    chirp: 233.08,
    charge: 0.14,
    cam: 0.65,
  },
  pulse: {
    spool: 1.61,
    exhaust: 1.035,
    resonance: 154,
    intake: 1.02,
    glide: 0.92,
    order: 5.98,
    drive: 13.4,
    flutter: 9.5,
    chirp: 293.66,
    charge: 0.09,
    cam: 0.76,
  },
  rally: {
    spool: 1.37,
    exhaust: 1.315,
    resonance: 98,
    intake: 1.08,
    glide: 0.27,
    order: 2.995,
    drive: 8.78,
    flutter: 13.65,
    chirp: 207.65,
    charge: 0.065,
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
const decay = (t: number) => Math.exp(-t * (1.28 + 0.31 * t)) * (1 - smooth(1.6, 2.13, t))
const governor = (t: number) => 0.5 - 0.5 * Math.cos(2 * PI * GOVERNOR_HZ * t)
type RPMCurve = (t: number) => number

function scale(ctx: BaseAudioContext, gain: number) {
  const node = ctx.createGain()
  node.gain.value = gain
  return node
}
function filter(ctx: BaseAudioContext, type: BiquadFilterType, hz: number, q: number) {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.frequency.value = hz
  node.Q.value = q
  return node
}

// Use repeatable, independent turbulence at each exhaust outlet.
function air(ctx: BaseAudioContext, seed: number) {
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
    // Two pairs of short air-horn blasts in thirds.
    const voice = ctx.createPeriodicWave(
      new Float32Array(6),
      Float32Array.from([0, 1, 0.74, 0.49, 0.325, 0.142]),
    )
    for (const [offset, length, from, to, pan] of [
      [0, 0.142, 0.95, 1, -0.28],
      [0.005, 0.14, 1.2, 1.25, 0.31],
      [0.211, 0.234, 0.963, 1, -0.18],
      [0.218, 0.218, 1.19, 1.25, 0.34],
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

// A shared crank drives both banks. Fit eight pressure pulses into a 720°
// cycle, then mix the opposite bank through a quieter, longer crossover.
// The extra path lengths differ for each of the four header primaries.
function manifold(ctx: BaseAudioContext, side: number) {
  const real = new Float32Array(113)
  const imag = new Float32Array(113)
  const order = [1, 8, 4, 3, 6, 5, 7, 2]
  for (let k = 1; k < real.length; k++) {
    const pressure = (1 + 0.19 * Math.cos(k * 0.75)) / (1 + (k / 14) ** 1.76)
    order.forEach((cylinder, index) => {
      const local = (cylinder % 2 ? -1 : 1) === side
      const primary = Math.floor((cylinder - 1) / 2)
      const path = primary * 0.0031 + (local ? 0 : 0.024)
      const amplitude = pressure * (local ? 1 : 0.19) * (1 - primary * 0.052)
      const phase = 2 * PI * k * (index / 8 + path)
      real[k] += amplitude * Math.cos(phase)
      imag[k] += amplitude * Math.sin(phase)
    })
  }
  return ctx.createPeriodicWave(real, imag)
}

function createCollector(
  ctx: BaseAudioContext,
  bus: GainNode,
  side: number,
  crank: ConstantSourceNode,
) {
  const outlet = scale(ctx, 1)
  const pan = ctx.createStereoPanner()
  pan.pan.value = side * 0.72
  outlet.connect(pan).connect(bus)

  const stream = air(ctx, side === 1 ? 28079 : 593)
  const eddy = stream.connect(filter(ctx, 'lowpass', 29, -3))
  const drift = eddy.connect(scale(ctx, 114))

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
    if (cents) drift.connect(osc.detune)
    osc.start()
    return { osc, ratio: gearing.gain }
  }

  const motor = voice(0.5, manifold(ctx, side))
  const exhaust = filter(ctx, 'lowpass', 1800, 1.25)
  const chamber = filter(ctx, 'peaking', 185, 1.36)
  chamber.gain.value = 6.65
  const gate = scale(ctx, 1)
  const bark = scale(ctx, 0)
  // Gently saturate the exhaust before mixing in valve and induction noise.
  const rasp = ctx.createWaveShaper()
  rasp.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.63) / 1.42)
  rasp.oversample = '2x'
  motor.osc
    .connect(exhaust)
    .connect(chamber)
    .connect(rasp)
    .connect(gate)
    .connect(bark)
    .connect(outlet)
  // Acoustic pressure ripples in the air stream track the firing sequence.
  const wake = scale(ctx, 1)
  motor.osc.connect(scale(ctx, 1.28)).connect(wake.gain)
  stream.connect(wake)
  eddy.connect(scale(ctx, 4.24)).connect(gate.gain)

  // Two resonances of the crankcase, a softly detuned electronic harmonic
  // and an auxiliary voice which glides down after the pedal is released.
  // The short intervals of a cross-plane exhaust reinforce half-orders.
  // The strongest regular component fires four times per revolution.
  const growl = voice(0.5, [0.12, 0.38, 0.64, 0.62, -0.43, 0.14, 0.27, 1, -0.09, 0, 0.06, 0.12])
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
  const rumble = resonance(96, 0.97)
  const intake = resonance(490, 1.11)
  // The blower in the nose is belt-driven. Its whine stays geared to
  // the crank as the throttle closes and the bypass vents the intake.
  const blower = voice(9.25, [1, 0.26, 0.043, -0.051], 1.4)
  const whistle = scale(ctx, 0)
  blower.osc.connect(whistle).connect(outlet)
  const hiss = resonance(2400, 5.5)
  const purge = resonance(2830, 0.85)
  const crackle = resonance(341, 0.7)
  const limit = scale(ctx, 0)
  limit.connect(gate.gain)
  return {
    chamber: chamber.frequency,
    limiter: limit,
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
    rotor: blower.ratio,
    whistle: whistle.gain,
  }
}

function synth(offline?: OfflineAudioContext, preview?: Style) {
  const ctx = offline ?? soundContext()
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
  const crank = ctx.createConstantSource()
  crank.offset.value = IDLE / 60
  crank.start()
  // Vary the crank speed coherently, preserving bank phase in mono.
  const jitter = scale(ctx, 0)
  air(ctx, 881)
    .connect(filter(ctx, 'lowpass', 11, -3))
    .connect(jitter)
    .connect(crank.offset)
  const regulator = ctx.createOscillator()
  regulator.frequency.value = GOVERNOR_HZ
  const limit = scale(ctx, 0)
  regulator.connect(limit).connect(crank.offset)
  regulator.start()
  const collectors = [-1, 1].map((s) => createCollector(ctx, master, s, crank))
  for (const line of collectors) limit.connect(line.limiter)

  return (rise: boolean, rpmAt: RPMCurve, duration: number) => {
    const variant = preview ?? edition
    const profile = SETTINGS[variant]
    if (!offline) {
      revving = rise
      playFor(soundContext(), rise ? 0 : 2.54)
    }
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
    const track = variant === 'rally'
    const pulse = variant === 'pulse'
    const force = rise ? 1 : 0.41
    // Manifold pressure rises under load and drops as the bypass opens.
    const pressure = (x: number, t: number) =>
      rise
        ? smooth(profile.charge, 0.86, x) *
          mix(smooth(profile.charge, 0.86, load), 1, smooth(0, 0.315, t))
        : smooth(profile.charge, 0.86, load) * Math.exp(-6.79 * t)
    const bleed = (t: number) =>
      rise ? 0 : smooth(0, 0.036, t) * Math.exp(-6.21 * t) * smooth(profile.charge, 0.9, load)
    const flutter = (t: number) =>
      0.58 +
      (track ? 0.52 : 0.38) * Math.sin((2 * PI * profile.flutter * Math.log1p(1.3 * t)) / 1.3)
    const pop = (t: number) =>
      rise
        ? 0
        : smooth(0.58, 0.96, load) *
          [0.061, 0.122, 0.245, 0.42, 0.562].reduce(
            (v, at, i) => v + Math.exp(-(((t - at) / 0.017) ** 2)) / (i + 1),
            0,
          )
    automate(
      crank.offset,
      (x) => (mix(IDLE, LIMIT, x) - CUT_DEPTH * 0.5 * smooth(0.982, 1, x)) / 60,
    )
    automate(limit.gain, (x) => (CUT_DEPTH / 120) * smooth(0.982, 1, x))
    automate(jitter.gain, (x) => 14 + 7 * x)
    for (const line of collectors) {
      automate(line.chamber, () => profile.resonance)
      automate(line.limiter.gain, () => (track ? 0.24 : 0.18))
      automate(line.pulse, (x) => (0.374 + 0.236 * x) * profile.exhaust * force)
      automate(line.cutoff, (x) => (492 + 3190 * x) * profile.intake * (rise ? 1 : 0.67))
      automate(line.bass, (x) => 0.926 - 0.391 * x)
      automate(line.valve, (x) => profile.cam * force * (0.019 + 0.047 * smooth(0.32, 0.91, x)))
      automate(line.chain.hz, (x) => 660 + 1655 * x)
      automate(line.chain.gain, (x, t) => profile.cam * force * (0.013 + 0.058 * pressure(x, t)))
      automate(line.flux, () => profile.order)
      automate(line.shimmer, (x) => (0.014 + 0.05 * x) * profile.glide * (rise ? 1 : 0.59))
      automate(line.trail, (_, t) => profile.order * (0.5 + 0.43 * bleed(t)))
      automate(line.echo, (x, t) => (0.012 + x * 0.037 + 0.091 * bleed(t)) * profile.glide)
      automate(line.rumble.hz, (x) => 72 + x * (track ? 44 : 59))
      automate(line.rumble.gain, (x) => (0.525 + 0.93 * x) * profile.exhaust * force)
      automate(line.intake.hz, (x) => (293 + x * (pulse ? 1170 : 940)) * profile.intake)
      automate(
        line.intake.gain,
        (x, t) => (0.085 + 0.194 * x) * profile.intake * force + 0.183 * bleed(t),
      )
      automate(line.rotor, () => profile.drive)
      automate(line.whistle, (x, t) => pressure(x, t) * (pulse ? 0.042 : 0.027) * (rise ? 1 : 0.5))
      automate(
        line.hiss.hz,
        (x, t) => (profile.drive * mix(IDLE, LIMIT, x)) / 60 + 520 * pressure(x, t),
      )
      automate(line.hiss.gain, (x, t) => 0.078 * pressure(x, t))
      automate(line.purge.hz, (_, t) => (rise ? 3480 : 970 + 3630 * Math.exp(-3.52 * t)))
      automate(line.purge.gain, (x, t) =>
        rise
          ? 0.016 + 0.043 * x + 0.085 * pressure(x, t) + 0.063 * Math.exp(-11 * t)
          : bleed(t) * profile.intake * 0.853 * flutter(t),
      )
      automate(line.crackle.gain, (_, t) => (track ? 2.21 : pulse ? 0.368 : 0.72) * pop(t))
    }
    automate(master.gain, (x, t) => (0.57 + 0.048 * x) * (rise ? 1 : 1 - smooth(0.51, 2.03, t)))
  }
}

function response(style: Style, rise: boolean, from: number) {
  const profile = SETTINGS[style]
  const duration = Math.max(0.045, profile.spool * (1 - speed(from)))
  const curve: RPMCurve = rise
    ? (t) => {
        const h = clamp(t / duration)
        const acceleration =
          0.46 * h + 0.35 * smooth(0, 1, h) + 0.19 * smooth(profile.charge, 0.94, h)
        return mix(from, LIMIT, acceleration) - (h === 1 ? CUT_DEPTH * governor(t - duration) : 0)
      }
    : (t) => IDLE + (from - IDLE) * decay(t)
  return { curve, duration }
}

// Render the same audio graph without requiring a speaker or real-time clock.
export async function renderSample(style: Style) {
  const rate = 48000
  const context = new OfflineAudioContext(2, rate * 5, rate)
  const throttle = synth(context, style)
  const onset = response(style, true, IDLE)
  throttle(true, onset.curve, onset.duration)
  const release = context.suspend(2.56)
  const result = context.startRendering()
  await release
  const lift = response(style, false, onset.curve(context.currentTime))
  throttle(false, lift.curve, lift.duration)
  await context.resume()
  return result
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
    const { curve, duration } = response(edition, rise, from)
    rpmAt = curve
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
