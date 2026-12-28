import type { Style } from './car'
import { clamp, mix, PI, smooth } from './geometry'

// Bone Shaker • Cross-plane V8, short open headers and a belt-driven blower.
// These are showroom tuning choices, not measurements of an actual engine.
const IDLE = 850
const LIMIT = 7200
const CUT_DEPTH = 288
const GOVERNOR_HZ = 7.2
const MIN_BLIP = 420
const SETTINGS = {
  plain: {
    sweep: 1.88,
    exhaust: 1,
    intake: 1,
    bark: 0.98,
    cam: 0.76,
    drive: 1.53,
    whine: 0.79,
    horn: 305,
    snap: 0.84,
  },
  maniacs: {
    sweep: 1.61,
    exhaust: 1.22,
    intake: 0.83,
    bark: 1.29,
    cam: 1.38,
    drive: 1.37,
    whine: 0.54,
    horn: 238,
    snap: 1.63,
  },
  teku: {
    sweep: 1.31,
    exhaust: 0.78,
    intake: 1.32,
    bark: 0.86,
    cam: 0.43,
    drive: 1.92,
    whine: 1.45,
    horn: 406,
    snap: 0.41,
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
const decay = (t: number) => Math.exp(-t * (1.22 + 0.48 * t)) * (1 - smooth(1.76, 2.19, t))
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
    const call = SETTINGS[edition].horn
    // Two offset diaphragm horns with a brief initial pitch droop.
    const voice = ctx.createPeriodicWave(
      new Float32Array(6),
      Float32Array.from([0, 1, 0.65, 0.52, 0.21, 0.095]),
    )
    for (const [offset, length, from, to, pan] of [
      [0, 0.3, 0.87, 1, -0.38],
      [0.013, 0.278, 1.094, 1.214, 0.39],
    ]) {
      const start = base + offset,
        stop = start + length
      const tone = ctx.createOscillator()
      tone.setPeriodicWave(voice)
      tone.frequency.setValueAtTime(call * from, start)
      tone.frequency.exponentialRampToValueAtTime(call * to, start + 0.11 * length)
      tone.frequency.exponentialRampToValueAtTime(call * to * 0.965, stop)
      const gain = scale(ctx, 0)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.129 / to, start + 0.006)
      gain.gain.linearRampToValueAtTime(0.101 / to, stop - 0.009)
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

// Eight firings every 720°. Odd and even cylinders feed opposite sides.
// Each bank has 90°, 180° and 270° gaps. Project individual pressure pulses
// into a band-limited waveform including the reflection at each pipe lip.
function headerWave(ctx: AudioContext, side: number) {
  const firing = [1, 8, 4, 3, 6, 5, 7, 2]
  const strength = [1.03, 0.95, 0.91, 1.1, 1.05, 0.89, 1.07, 0.99]
  const length = [0.59, 0.63, 0.51, 0.55, 0.49, 0.53, 0.44, 0.45]
  const real = new Float32Array(148)
  const imag = new Float32Array(real.length)
  for (let k = 1; k < real.length; k++) {
    const envelope = 1 / (1 + (k / 16.8) ** 1.74)
    firing.forEach((cylinder, i) => {
      if ((cylinder % 2 ? -1 : 1) !== side) return
      const pipe = length[cylinder - 1]
      const weight = strength[cylinder - 1] * envelope
      const phase = k * ((i * PI) / 4 + (pipe - 0.5) * 0.154)
      const reflection = phase + k * pipe * 0.312
      real[k] += weight * (Math.cos(phase) - 0.37 * Math.cos(reflection))
      imag[k] += weight * (Math.sin(phase) - 0.37 * Math.sin(reflection))
    })
  }
  // Block vibrations and fuel imbalance still carry in a mono mix.
  real[3] += 1.35
  imag[4] -= 2.42
  real[5] += 1.2
  real[8] += 3.28
  imag[8] -= 2.41
  real[16] += 0.97
  return ctx.createPeriodicWave(real, imag)
}

function voice(
  ctx: AudioContext,
  crank: ConstantSourceNode,
  ratio: number,
  wave: PeriodicWave | number[],
) {
  const osc = ctx.createOscillator()
  osc.setPeriodicWave(
    Array.isArray(wave)
      ? ctx.createPeriodicWave(new Float32Array(wave.length + 1), Float32Array.from([0, ...wave]))
      : wave,
  )
  osc.frequency.value = 0
  const gearing = scale(ctx, ratio)
  crank.connect(gearing).connect(osc.frequency)
  osc.start()
  return { osc, ratio: gearing.gain }
}

// A shared shaft keeps the banks in phase during shifts in speed and at the limiter.
function createShaft(ctx: AudioContext, gate: GainNode) {
  const crank = ctx.createConstantSource()
  crank.offset.value = IDLE / 60
  crank.start()
  const drift = scale(ctx, 0)
  air(ctx, 211)
    .connect(filter(ctx, 'lowpass', 12, -1))
    .connect(drift)
    .connect(crank.offset)
  const lope = voice(ctx, crank, 0.5, [1, 0.33, -0.28, 0.13])
  const roughness = scale(ctx, 0)
  lope.osc.connect(roughness).connect(gate.gain)
  let old: AudioBufferSourceNode | undefined
  const cycle = ctx.createBuffer(2, 2048, ctx.sampleRate)
  for (let i = 0; i < cycle.length; i++) {
    const t = i / (cycle.length * GOVERNOR_HZ)
    cycle.getChannelData(0)[i] = -(CUT_DEPTH / 60) * governor(t)
    cycle.getChannelData(1)[i] = -0.78 * governor(t + 0.009) ** 2
  }
  // Audio-rate modulation continues even if rendering slows during orbit.
  function cutAt(time?: number) {
    old?.stop()
    old = undefined
    if (time === undefined) return
    const source = ctx.createBufferSource()
    source.buffer = cycle
    source.loop = true
    source.playbackRate.value = cycle.duration * GOVERNOR_HZ
    const split = ctx.createChannelSplitter(2)
    source.connect(split)
    split.connect(crank.offset, 0)
    split.connect(gate.gain, 1)
    source.onended = () => split.disconnect()
    source.start(time)
    old = source
  }
  return { crank, roughness: roughness.gain, drift: drift.gain, cutAt }
}

function createCollector(
  ctx: AudioContext,
  crank: ConstantSourceNode,
  bus: GainNode,
  side: number,
) {
  const pan = ctx.createStereoPanner()
  pan.pan.value = side * 0.62
  pan.connect(bus)
  const pipe = scale(ctx, 1)
  const motor = voice(ctx, crank, 0.5, headerWave(ctx, side))
  const delay = ctx.createDelay(0.02)
  delay.delayTime.value = 0.00143 + side * 0.00013
  motor.osc.connect(delay).connect(pipe)
  const bass = filter(ctx, 'peaking', 107 + 9 * side, 1.02)
  bass.gain.value = 5.16
  const chamber = filter(ctx, 'peaking', 260 + side * 19, 1.48)
  chamber.gain.value = 3.14
  const throat = filter(ctx, 'peaking', 665 + side * 61, 2)
  throat.gain.value = 2.25
  const cutoff = filter(ctx, 'lowpass', 900, 0.28)
  const pressure = scale(ctx, 0)
  pipe.connect(bass).connect(chamber).connect(throat).connect(cutoff).connect(pressure).connect(pan)
  const slap = ctx.createDelay(0.012)
  slap.delayTime.value = 0.00413 + 0.00023 * side
  pressure
    .connect(slap)
    .connect(filter(ctx, 'lowpass', 1070, 0.28))
    .connect(scale(ctx, -0.21))
    .connect(pan)
  const wake = scale(ctx, 0.48)
  motor.osc.connect(scale(ctx, 1.89)).connect(wake.gain)
  const airFlow = air(ctx, side === 1 ? 31273 : 831)
  airFlow.connect(wake)
  airFlow
    .connect(filter(ctx, 'lowpass', 26, -3))
    .connect(scale(ctx, 4.72))
    .connect(pipe.gain)
  function resonance(hz: number, q: number) {
    const spectrum = filter(ctx, 'bandpass', hz, q)
    const amp = scale(ctx, 0)
    wake.connect(spectrum).connect(amp).connect(pan)
    return { hz: spectrum.frequency, gain: amp.gain }
  }
  return {
    cutoff: cutoff.frequency,
    pulse: pressure.gain,
    rumble: resonance(111, 0.85),
    rasp: resonance(1180, 0.79),
    crackle: resonance(432, 0.63),
  }
}

// Rotor lobes and belt pitch stay locked to shaft speed. Lifting the pedal
// opens the bypass, attenuating the whine while the mechanical drive slows.
function createInduction(ctx: AudioContext, crank: ConstantSourceNode, bus: GainNode) {
  const intake = scale(ctx, 0)
  const blower = scale(ctx, 0)
  const rotor = voice(
    ctx,
    crank,
    1.53,
    [0.04, -0.09, 0.27, 0.16, -0.04, 1, 0, 0.02, 0.41, 0, 0, 0.29],
  )
  rotor.osc.connect(blower).connect(bus)
  const chest = voice(
    ctx,
    crank,
    0.5,
    [0, 0.53, 0.44, 0.82, 0.28, -0.18, 0, 1, 0, 0.1, 0, 0.19, 0, 0, 0, -0.34],
  )
  const intakeFilter = filter(ctx, 'peaking', 469, 1.31)
  intakeFilter.gain.value = 3.4
  chest.osc.connect(intakeFilter).connect(intake).connect(bus)
  const turbulence = scale(ctx, 0.61)
  chest.osc.connect(scale(ctx, 0.97)).connect(turbulence.gain)
  air(ctx, 1881).connect(turbulence)
  const hiss = scale(ctx, 0)
  const whine = filter(ctx, 'bandpass', 1110, 4.8)
  turbulence.connect(whine).connect(hiss).connect(bus)
  const snort = scale(ctx, 0)
  const tunnel = filter(ctx, 'bandpass', 540, 1.22)
  turbulence.connect(tunnel).connect(snort).connect(bus)
  return {
    intake: intake.gain,
    rotor: rotor.ratio,
    blower: blower.gain,
    hiss: hiss.gain,
    snort: snort.gain,
    tunnel: tunnel.frequency,
    whine: whine.frequency,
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
  tone.connect(compressor).connect(scale(ctx, 0.93)).connect(ctx.destination)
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
  const gate = scale(ctx, 1)
  gate.connect(master)
  const shaft = createShaft(ctx, gate)
  const collectors = [-1, 1].map((s) => createCollector(ctx, shaft.crank, gate, s))
  const induction = createInduction(ctx, shaft.crank, master)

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
    shaft.cutAt(rise ? onset + duration : undefined)
    automate(shaft.crank.offset, (x) => mix(IDLE, LIMIT, x) / 60)
    automate(shaft.drift, (x) => profile.cam * (24 - x * 6))
    automate(shaft.roughness, (x) => profile.cam * (0.064 + 0.27 * (1 - smooth(0, 0.29, x))))
    const force = rise ? 1 : 0.43
    const lift = (t: number) => (rise ? 0 : load * smooth(0, 0.04, t) * Math.exp(-8.19 * t))
    const pop = (t: number) =>
      rise
        ? 0
        : smooth(0.47, 0.93, load) *
          [0.079, 0.196, 0.28, 0.438, 0.54].reduce(
            (v, at, i) => v + Math.exp(-(((t - at) / 0.018) ** 2)) / (1 + i * 0.44),
            0,
          )
    for (const line of collectors) {
      automate(line.pulse, (x) => (0.64 + 0.39 * x) * profile.exhaust * force)
      automate(line.cutoff, (x) => (880 + 3010 * x) * profile.bark * (rise ? 1 : 0.71))
      automate(line.rumble.hz, (x) => 84 + x * 61)
      automate(line.rumble.gain, (x) => (0.68 + 0.9 * x) * profile.exhaust * force)
      automate(line.rasp.hz, (x) => 647 + 1210 * x)
      automate(line.rasp.gain, (x) => (0.17 + x * 0.24) * profile.bark * force)
      automate(line.crackle.gain, (_, t) => profile.snap * 2.29 * pop(t))
    }
    automate(induction.intake, (x) => (0.23 - 0.073 * x) * profile.intake * force)
    automate(induction.rotor, () => profile.drive)
    automate(induction.blower, (x) => (0.004 + 0.058 * x) * profile.whine * (rise ? 1 : 0.31))
    automate(induction.whine, (x) => (6 * profile.drive * mix(IDLE, LIMIT, x)) / 60)
    automate(induction.hiss, (x) => profile.whine * (0.025 + 0.16 * x) * force)
    automate(induction.tunnel, (x) => 370 + 1060 * x)
    automate(induction.snort, (x, t) => (0.12 + x * 0.21 + lift(t) * 0.36) * profile.intake * force)
    automate(master.gain, (x, t) => (0.363 + 0.39 * x) * (rise ? 1 : 1 - smooth(0.91, 2.23, t)))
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
    const duration = Math.max(0.045, profile.sweep * (1 - speed(from)))
    rpmAt = rise
      ? (t) => {
          const h = clamp(t / duration)
          const response = 0.42 * h + 0.58 * smooth(0, 1, h)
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
