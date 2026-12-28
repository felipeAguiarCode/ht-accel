import type { Style } from './car'
import { clamp, mix, PI, smooth } from './geometry'

const IDLE = 4800
const LIMIT = 36000
const CUT_DEPTH = 312
const GOVERNOR_HZ = 2.08
const MIN_BLIP = 425
const SETTINGS = {
  plain: { spool: 1.89, gears: 5.52, blades: 3.46, rush: 1, edge: 0.87, bleed: 0.64, chirp: 634 },
  ion: { spool: 1.59, gears: 4.78, blades: 4.14, rush: 0.81, edge: 1.09, bleed: 0.78, chirp: 774 },
  ember: { spool: 1.32, gears: 6.48, blades: 2.71, rush: 1.26, edge: 0.75, bleed: 1, chirp: 473 },
}
let edition: Style = 'plain'
let retune: (() => void) | undefined

export function setRaceSound(style: Style) {
  if (style === edition) return
  edition = style
  retune?.()
}
const speed = (rpm: number) => clamp((rpm - IDLE) / (LIMIT - IDLE))
const decay = (t: number) => Math.exp(-t * (1.17 + 0.67 * t)) * (1 - smooth(1.41, 2.08, t))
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

// Use a separate, repeatable turbulence field for each outlet.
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
    // A short rangefinder sweep, acknowledgement and descending reply.
    const voice = ctx.createPeriodicWave(
      new Float32Array(6),
      Float32Array.from([0, 1, 0.27, 0.16, 0.034, 0.042]),
    )
    for (const [offset, length, from, to, pan] of [
      [0, 0.075, 0.59, 1, -0.25],
      [0.093, 0.042, 1.52, 1.62, 0],
      [0.166, 0.143, 1.49, 0.84, 0.25],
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
      gain.gain.linearRampToValueAtTime(0.13, start + 0.006)
      gain.gain.linearRampToValueAtTime(0.103, stop - 0.009)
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

function createOutlet(ctx: AudioContext, bus: GainNode, side: number) {
  const mixBus = scale(ctx, 1)
  const pan = ctx.createStereoPanner()
  pan.pan.value = side * 0.57
  mixBus.connect(pan).connect(bus)

  // Low-frequency fluctuations modulate both the shaft and the exhaust plume.
  const stream = air(ctx, side === 1 ? 5667 : 381)
  const eddy = stream.connect(filter(ctx, 'lowpass', 38, -3))
  const drift = eddy.connect(scale(ctx, 139))
  const wake = scale(ctx, 1)
  eddy.connect(scale(ctx, 4.67)).connect(wake.gain)
  stream.connect(wake)
  const shaft = ctx.createConstantSource()
  shaft.offset.value = IDLE / 60
  shaft.start()

  // All partials track a common mechanical shaft. The reduction gearbox gives
  // the low note, with a thinner metallic tone from the intake above it.
  function rotor(partials: number[], ratio: number) {
    const sound = ctx.createOscillator()
    sound.setPeriodicWave(
      ctx.createPeriodicWave(
        new Float32Array(partials.length + 1),
        Float32Array.from([0, ...partials]),
      ),
    )
    sound.frequency.value = 0
    const gearing = scale(ctx, ratio)
    shaft.connect(gearing).connect(sound.frequency)
    sound.detune.value = side * 2.8
    drift.connect(sound.detune)
    const amp = scale(ctx, 0)
    sound.connect(amp).connect(mixBus)
    sound.start()
    return { gain: amp.gain, ratio: gearing.gain }
  }
  const drive = rotor(
    [1, 0.78, -0.29, 0.27, 0.23, -0.21, 0.11, 0.09, 0.05, -0.08, 0.04, 0.022],
    0.18,
  )
  const core = rotor([1, 0.33, 0.22, -0.13, 0.024, 0.038], 1)
  const impeller = rotor([1, -0.17, 0.09], 3.46)
  const whirr = rotor([1, -0.07], 2.01)

  // Independent resonators for the combustor, throat, intake and bypass.
  function jet(hz: number, q: number) {
    const spectrum = filter(ctx, 'bandpass', hz, q)
    const amp = scale(ctx, 0)
    wake.connect(spectrum).connect(amp).connect(mixBus)
    return { hz: spectrum.frequency, gain: amp.gain }
  }
  const rumble = jet(116, 0.78)
  const throat = jet(386, 0.85)
  const intake = jet(1540, 0.64)
  const purge = jet(4220, 0.97)
  // The governor continues running at audio rate during a long throttle hold.
  const regulator = ctx.createOscillator()
  regulator.frequency.value = GOVERNOR_HZ
  const limit = scale(ctx, 0)
  regulator.connect(limit).connect(shaft.offset)
  regulator.start()
  return {
    shaft: shaft.offset,
    drive,
    core,
    impeller,
    whirr,
    rumble,
    throat,
    intake,
    purge,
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
    [0.016, 0.14, -0.43],
    [0.032, 0.09, 0.47],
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
  const outlets = [-1, 1].map((s) => createOutlet(ctx, master, s))

  return (rise: boolean, rpmAt: RPMCurve, duration: number) => {
    const profile = SETTINGS[edition]
    revving = rise
    playFor(ctx, rise ? 0 : 2.54)
    const now = ctx.currentTime
    const onset = now + 0.018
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
    const bleed = (t: number) =>
      rise ? 0 : smooth(0, 0.07, t) * Math.exp(-4.58 * t) * smooth(0.12, 0.96, load)
    const force = rise ? 1 : 0.41
    const track = edition === 'ember'
    const ion = edition === 'ion'
    for (const nozzle of outlets) {
      automate(
        nozzle.shaft,
        (x) => (mix(IDLE, LIMIT, x) - CUT_DEPTH * 0.5 * smooth(0.98, 1, x)) / 60,
      )
      automate(nozzle.limit, (x) => (CUT_DEPTH / 120) * smooth(0.98, 1, x))
      automate(nozzle.drive.ratio, () => 1 / profile.gears)
      automate(nozzle.drive.gain, (x) => (0.116 + 0.182 * x) * profile.rush * force)
      automate(nozzle.core.gain, (x) => (0.037 + 0.05 * x) * (rise ? 1 : 0.66))
      automate(nozzle.impeller.ratio, () => profile.blades)
      automate(nozzle.impeller.gain, (x) => (0.017 + 0.014 * x) * profile.edge)
      automate(nozzle.whirr.ratio, () => (ion ? 2.504 : track ? 1.473 : 2.027))
      automate(nozzle.whirr.gain, (x, t) => (ion ? 0.028 : 0.012) * x + 0.043 * bleed(t))
      automate(nozzle.rumble.hz, (x) => 76 + x * (track ? 47 : 66))
      automate(nozzle.rumble.gain, (x) => (0.83 + 1.59 * x) * profile.rush * force)
      automate(nozzle.throat.hz, (x) => 230 + x * (ion ? 390 : track ? 185 : 251))
      automate(nozzle.throat.gain, (x, t) => (0.33 + 0.63 * x) * force + 0.69 * bleed(t))
      automate(nozzle.intake.hz, (x) => (780 + 1340 * x) * profile.edge)
      automate(nozzle.intake.gain, (x) => (0.067 + 0.179 * x) * profile.edge * force)
      automate(nozzle.purge.hz, (_, t) => (rise ? 3850 : 1370 + 3810 * Math.exp(-4.21 * t)))
      automate(nozzle.purge.gain, (x, t) =>
        rise
          ? 0.029 + 0.064 * x + 0.112 * Math.exp(-9 * t)
          : bleed(t) * profile.bleed * (1 + (track ? 0.56 : 0.26) * Math.sin(2 * PI * 11.5 * t)),
      )
    }
    automate(master.gain, (x, t) => (0.477 + 0.039 * x) * (rise ? 1 : 1 - smooth(0.61, 2.1, t)))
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
    const duration = Math.max(0.045, SETTINGS[edition].spool * (1 - speed(from)))
    rpmAt = rise
      ? (t) => {
          const h = clamp(t / duration)
          return (
            mix(from, LIMIT, h * (0.72 + h * (1.56 - 1.28 * h))) -
            (h === 1 ? CUT_DEPTH * governor(t - duration) : 0)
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
