import type { Style } from './car'

const PI2 = 2 * Math.PI
const scores = {
  plain: {
    bpm: 126,
    key: 41,
    kick: [0, 4, 8, 12],
    snare: [4, 12],
    line: [0, 3, 6, 8, 11, 14],
    roots: [0, -2, -5, -7],
    lead: [12, 19, 24, 26, 19, 22, 15, 17],
  },
  pulse: {
    bpm: 114,
    key: 40,
    kick: [0, 6, 9, 11, 15],
    snare: [4, 12],
    line: [0, 2, 6, 9, 11, 14],
    roots: [0, -5, 3, -2],
    lead: [24, 27, 31, 34, 27, 24, 22, 19],
  },
  apex: {
    bpm: 156,
    key: 42,
    kick: [0, 7, 10],
    snare: [4, 12],
    line: [0, 3, 7, 9, 10, 12, 15],
    roots: [0, -3, 0, 2],
    lead: [19, 12, 24, 15, 22, 12, 19, 27],
  },
}
const pitch = (key: number) => 440 * 2 ** ((key - 69) / 12)
const rate = 32000

// Render an original eight-bar phrase into a loop. Tail samples wrap onto the
// first beat so cymbals, echoes and the bass release survive the splice.
export function mixLoop(style: Style) {
  const score = scores[style],
    step = 15 / score.bpm,
    length = Math.round(128 * step * rate)
  const l = new Float32Array(length),
    r = new Float32Array(length),
    meter = new Float32Array(128)
  let seed = 912351
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2147483648
  function play(tick: number, duration: number, signal: (t: number) => number, pan = 0, delay = 0) {
    const start = Math.round(tick * step * rate),
      a = Math.sqrt(0.5 - pan * 0.5),
      b = Math.sqrt(0.5 + pan * 0.5)
    const end = duration * rate,
      echo = Math.round(step * rate * 3)
    for (let i = 0; i < end; i++) {
      const u = (start + i) % length
      const samp = signal(i / rate) * Math.min(1, (end - i) / 225, i / 22)
      l[u] += samp * a
      r[u] += samp * b
      if (delay) {
        const e = (u + echo) % length,
          e2 = (e + echo) % length
        l[e] += samp * delay * b
        r[e] += samp * delay * a
        l[e2] += samp * delay * delay * a
        r[e2] += samp * delay * delay * b
      }
    }
  }
  for (let n = 0; n < 128; n++) {
    const j = n % 16,
      bar = n >> 4,
      root = score.key + score.roots[(bar >> 1) % 4]
    if (score.kick.includes(j) || (bar % 4 === 3 && j === 14)) {
      meter[n] = 1
      play(
        n,
        0.36,
        (t) =>
          0.72 * Math.sin(PI2 * (47 * t + 2.92 * (1 - Math.exp(-55 * t)))) * Math.exp(-12 * t) +
          0.15 * noise() * Math.exp(-300 * t),
      )
    }
    if (score.snare.includes(j) || (bar === 7 && [13, 14, 15].includes(j))) {
      let prev = 0
      const gain = j === 4 || j === 12 ? 0.4 : 0.184
      play(
        n,
        0.26,
        (t) => {
          const x = noise(),
            high = x - prev
          prev = x
          return (
            gain *
            (0.65 * Math.sin(PI2 * (180 * t + 0.7 * (1 - Math.exp(-63 * t)))) * Math.exp(-24 * t) +
              (0.31 * high + 0.55 * x) * Math.exp(-17 * t))
          )
        },
        -0.08,
        0.087,
      )
      meter[n] = Math.max(meter[n], 0.341)
    }
    if (!(j % 2) || style === 'apex' || (bar % 2 && j === 13)) {
      let prev = 0
      const open = j % 4 === 2
      play(
        n + 0.026 * (j % 2),
        open ? 0.219 : 0.066,
        (t) => {
          const x = noise(),
            signal = (x - prev) * (open ? 0.104 : 0.061) * Math.exp(-(open ? 20 : 76) * t)
          prev = x
          return signal
        },
        open ? 0.32 : -0.41,
        0.092,
      )
    }
    if (score.line.includes(j)) {
      const freq = pitch(root + (j === 14 || j === 15 ? 7 : j === 3 ? 12 : 0)),
        hit = score.kick.includes(j)
      const d = step * (j === 0 ? 2.8 : 1.71)
      meter[n] = Math.max(meter[n], 0.68)
      play(n, d, (t) => {
        const angle = PI2 * freq * t,
          env = Math.exp(-3.1 * t) * (1 - Math.exp(-t * (hit ? 16 : 245)))
        const sub = Math.sin(angle + 0.14 * Math.sin(2 * angle))
        const growl = Math.sin(
          2 * angle + (style === 'pulse' ? 1.32 : 0.52) * Math.sin(angle) * Math.exp(-7 * t),
        )
        return 0.44 * Math.tanh(1.2 * sub + 0.6 * growl + 0.16 * Math.sin(3 * angle)) * env
      })
    }
    if ([2, 6, 10, 14].includes(j) && !(bar === 7 && j === 14)) {
      for (const [i, k] of [12, 19, 27, 34].entries()) {
        const freq = pitch(root + k)
        play(
          n,
          style === 'pulse' ? 0.37 : 0.205,
          (t) =>
            0.061 *
            (Math.sin(PI2 * t * freq) + 0.31 * Math.sin(PI2 * t * freq * 2.003)) *
            (1 - Math.exp(-165 * t)) *
            Math.exp(-(style === 'pulse' ? 6.8 : 17) * t),
          0.22 * (i - 1.5),
          0.242,
        )
      }
    }
    if ((bar % 2 === 1 || bar > 3) && [1, 5, 8, 11, 14].includes(j)) {
      const freq = pitch(score.key + 12 + score.lead[(5 * bar + j) % 8])
      play(
        n,
        step * 2.25,
        (t) => {
          const phase = PI2 * freq * t
          return (
            0.107 *
            (Math.sin(phase + 1.5 * Math.exp(-13 * t) * Math.sin(phase * 2)) +
              0.61 * Math.sin(phase * 1.007)) *
            Math.exp(-9.3 * t) *
            (1 - Math.exp(-350 * t))
          )
        },
        bar % 2 ? 0.27 : -0.29,
        0.347,
      )
    }
  }
  for (const channel of [l, r])
    for (let i = 0; i < length; i++) channel[i] = 0.87 * Math.tanh(1.387 * channel[i])
  return { l, r, rate, meter, step: length / (128 * rate) }
}

export function createBeats(onBass: (value: number) => void) {
  type Track = ReturnType<typeof mixLoop>
  const cache = new Map<Style, Track>()
  let style: Style = 'plain',
    ctx: AudioContext | undefined,
    source: AudioBufferSourceNode | undefined
  let gain: GainNode | undefined,
    frame = 0
  function stop() {
    cancelAnimationFrame(frame)
    if (source && gain && ctx) {
      const now = ctx.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setTargetAtTime(0, now, 0.012)
      source.stop(now + 0.07)
    }
    source = undefined
    onBass(0)
  }
  function start() {
    stop()
    const audio = (ctx ??= new AudioContext())
    void audio.resume()
    const data = cache.get(style) ?? mixLoop(style)
    cache.set(style, data)
    const b = audio.createBuffer(2, data.l.length, data.rate)
    b.getChannelData(0).set(data.l)
    b.getChannelData(1).set(data.r)
    source = audio.createBufferSource()
    source.buffer = b
    source.loop = true
    gain = audio.createGain()
    source.connect(gain)
    gain.connect(audio.destination)
    const startAt = audio.currentTime + 0.017
    gain.gain.setValueAtTime(0, startAt)
    gain.gain.linearRampToValueAtTime(0.52, startAt + 0.036)
    source.start(startAt)
    function tick() {
      const now = Math.max(0, audio.currentTime - startAt),
        exact = now / data.step,
        n = Math.floor(exact)
      let level = 0
      for (let i = 0; i < 4; i++) {
        const e = (exact - n + i) * data.step
        level = Math.max(level, data.meter[(n - i + 128) % 128] * Math.exp(-9 * e))
      }
      onBass(Math.min(1, level + 0.045))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  return {
    setPlaying(enabled: boolean) {
      if (enabled) start()
      else stop()
    },
    setStyle(next: Style) {
      if (style === next) return
      style = next
      if (source) start()
    },
  }
}
