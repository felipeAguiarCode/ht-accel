import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  V,
  PI,
  add,
  bell,
  clamp,
  mat,
  mix,
  patch,
  smooth,
  spline,
  sweep,
  tex,
  trace,
  type XYZ,
  type Finish,
} from './geometry'
import { facets, group, label, wordmark } from './surfaces'
import { IDLE, LIMIT } from './rev'
import type { Style } from './car'
import { canopy, baseWidth, deckY, SCREEN_A, DOOR_B } from './shape'

type Material = T.Material
type Triad = [number, number, number]
const DRIVER = 0.296
const WHEEL: XYZ = [-0.258, 0.589, DRIVER]
const TRIM: Record<Style, Triad> = {
  plain: [0xf42728, 0x7c1116, 0xff4426],
  teku: [0xff7d11, 0x1550b5, 0x28caff],
  apex: [0xe9edf4, 0x591090, 0xf14cc1],
}
function upholstery(f: Finish) {
  const trim = (name: string, color: number, metalness = 0.07, roughness = 0.5) => {
    const m = mat(color, metalness, roughness)
    m.name = 'Celero • ' + name
    return m
  }
  const leather = trim('Nappa', 0x191b1f, 0.06, 0.46)
  const suede = trim('Microfibre', 0x31353c, 0.05, 0.83)
  const piping = trim('Piping', 0xf42728, 0.1, 0.44)
  const web = trim('Harness', 0x801418, 0.014, 0.68)
  const metal = trim('Anodized', 0x555d68, 0.81, 0.28)
  const alloy = trim('Satin aluminium', 0xb7babe, 0.78, 0.268)
  const base = trim('Infotainment frame', 0x090b0f, 0.25, 0.32)
  const carbon = trim('Twill', 0xb3b8bf, 0.41, 0.357)
  carbon.map = tex(128, 128, (c) => {
    c.fillStyle = '#121419'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const row = (j + i) % 4 < 2
        c.save()
        c.translate(16 * i + 8, 16 * j + 8)
        if (row) c.rotate(PI / 2)
        const g = c.createLinearGradient(-8, 0, 8, 0)
        g.addColorStop(0, '#272934')
        g.addColorStop(0.55, row ? '#535960' : '#393c42')
        g.addColorStop(1, '#1d2228')
        c.fillStyle = g
        c.fillRect(-8, -8, 16, 16)
        c.fillStyle = '#12151c66'
        for (let k = -7; k <= 7; k += 3) c.fillRect(k, -8, 0.8, 16)
        c.restore()
      }
  })
  carbon.map.wrapS = carbon.map.wrapT = T.RepeatWrapping
  carbon.map.repeat.set(22, 12)
  const pad = trim('Perforated suede', 0x3c4046, 0.08, 0.69)
  pad.map = tex(96, 96, (c) => {
    c.fillStyle = '#e7e7e7'
    c.fillRect(0, 0, 96, 96)
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        c.beginPath()
        c.fillStyle = '#585858'
        c.arc(12 * i + 3 + (j % 2) * 6, 12 * j + 6, 2.2, 0, PI * 2)
        c.fill()
      }
  })
  pad.map.wrapS = pad.map.wrapT = T.RepeatWrapping
  pad.map.repeat.set(8, 24)
  const guide = trim('Ambient light', 0xff4426, 0.05, 0.32)
  guide.emissiveIntensity = 0.88
  const start = trim('Starter', 0xcb0816, 0.14, 0.25)
  start.emissive.setHex(0x7f0410)
  const high = trim('High beam', 0x167299, 0.13, 0.33)
  const mode = trim('Rotary', 0xffa61a, 0.26, 0.341)
  const { dark, seal } = f
  function setStyle(style: Style) {
    const [accent, belt, led] = TRIM[style]
    piping.color.setHex(accent)
    web.color.setHex(belt)
    guide.color.setHex(led)
    guide.emissive.setHex(led)
  }
  return {
    leather,
    suede,
    piping,
    web,
    metal,
    alloy,
    base,
    carbon,
    pad,
    guide,
    start,
    high,
    mode,
    dark,
    seal,
    setStyle,
  }
}
type Trim = ReturnType<typeof upholstery>
function details(parent: T.Group) {
  function block(m: Material, at: XYZ, dims: XYZ, r = 0, angle = 0) {
    const g = r ? new RoundedBoxGeometry(...dims, 1, r) : new T.BoxGeometry(...dims)
    const o = add(parent, 'Trim', g, m, ...at)
    o.rotation.z = angle
    return o
  }
  function face(m: Material, at: XYZ, w: number, h: number, rot = 0) {
    const o = add(parent, 'Inscription', new T.PlaneGeometry(w, h), m, ...at)
    o.rotation.z = rot
    return o
  }
  function disc(m: Material, at: XYZ, r: number, d: number, n = 18) {
    return add(parent, 'Dial', new T.CylinderGeometry(r, r, d, n).rotateX(PI / 2), m, ...at)
  }
  function ring(m: Material, at: XYZ, r: number, w: number, n = 23) {
    return add(parent, 'Bezel', new T.TorusGeometry(r, w, 5, n), m, ...at)
  }
  function plate(m: Material, pts: number[][], z: number, d: number, bevel = 0.002) {
    const shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)))
    const geo = new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
    })
    return add(parent, 'Plate', geo, m, 0, 0, z - d * 0.5)
  }
  return { block, face, disc, ring, plate }
}
// Local X points to the right on the face of the instrument, +Z toward the driver.
function forward(parent: T.Group, name: string, at: XYZ, tilt = 0) {
  const g = group(parent, name)
  g.position.set(...at)
  g.rotation.set(0, PI / 2, tilt, 'ZXY')
  return g
}
function digitalCluster() {
  const screen = tex(768, 352, () => {})
  const ctx = screen.image.getContext('2d')!
  const lcd = mat(0x0, 0, 0.72)
  lcd.name = 'Celero • Live telemetry'
  lcd.emissive.setHex(0xffffff)
  lcd.emissiveMap = screen
  lcd.emissiveIntensity = 1.03
  screen.generateMipmaps = false
  screen.minFilter = T.LinearFilter
  let current = 0,
    load = 0,
    mode: Style = 'plain'
  function paint() {
    const c = ctx,
      hi = '#' + TRIM[mode][2].toString(16).padStart(6, '0'),
      muted = '#a2b6cc',
      white = '#fafafa'
    const text = (
      value: string,
      x: number,
      y: number,
      n: number,
      col = white,
      align: CanvasTextAlign = 'center',
    ) => {
      c.textAlign = align
      c.fillStyle = col
      c.font = 'italic 900 ' + n + 'px Arial, sans-serif'
      c.fillText(value, x, y)
    }
    const rect = (x: number, y: number, w: number, h: number, col: string) => {
      c.fillStyle = col
      c.fillRect(x, y, w, h)
    }
    rect(0, 0, 768, 352, '#03080f')
    const frac = current / LIMIT
    text('CELERO', 21, 35, 29, white, 'left')
    text('GT', 151, 35, 29, hi, 'left')
    text({ plain: 'SPORT', teku: 'TEKU', apex: 'APEX  09' }[mode], 747, 35, 28, hi, 'right')
    text('V12', 384, 35, 28, muted)
    c.save()
    c.transform(1, 0, -0.223, 1, 25, 0)
    for (let i = 0; i < 48; i++) {
      const hot = i >= 42
      const col =
        i / 48 < frac ? (hot ? '#ff2836' : i > 38 ? '#ffb30f' : hi) : hot ? '#6c2030' : '#1c293c'
      rect(18 + 15 * i, 54, 12, 41, col)
    }
    c.restore()
    for (let i = 0; i <= 8; i++)
      text(String(i), 27 + (710 * i * 1000) / LIMIT, 126, 24, i === 8 ? '#ff4355' : muted)
    rect(257, 146, 2, 123, '#45506b')
    rect(510, 146, 2, 123, '#45506b')
    text(String(current), 132, 225, 72)
    text('RPM', 135, 267, 28, muted)
    text('N', 379, 265, 161, white)
    text('0', 634, 230, 96)
    text('KM/H', 633, 267, 28, muted)
    rect(22, 289, 724, 2, '#45506b')
    text('H₂O  86°', 22, 332, 26, muted, 'left')
    text('OIL  94°', 745, 332, 26, muted, 'right')
    text('THR', 220, 332, 25, muted)
    rect(267, 312, 233, 19, '#21304a')
    rect(267, 312, 233 * load, 19, hi)
    text(Math.round(load * 100) + '%', 558, 332, 25)
    screen.needsUpdate = true
  }
  function setDisplay(rpm: number, level: number) {
    if (current === Math.round(rpm) && load === level) return
    current = Math.round(rpm)
    load = clamp(level)
    paint()
  }
  function setStyle(style: Style) {
    mode = style
    paint()
  }
  setDisplay(IDLE, 0)
  return { lcd, setDisplay, setStyle }
}
function yoke(g: T.Group, m: Trim, lcd: Material) {
  const boss = forward(g, 'Column', WHEEL, 0.321)
  const b = details(boss)
  b.disc(m.leather, [0, 0, -0.191], 0.057, 0.245)
  b.disc(m.carbon, [0, 0, -0.081], 0.061, 0.046)
  b.disc(m.metal, [0, 0, -0.054], 0.049, 0.021)
  b.ring(m.piping, [0, 0, -0.046], 0.047, 0.003)
  b.disc(m.seal, [0, 0, -0.034], 0.045, 0.027)
  const wheel = group(boss, 'Steering wheel', true)
  const { plate, block, disc, ring, face } = details(wheel)
  const lobe = [
    [-0.136, 0.029],
    [-0.111, 0.053],
    [-0.07, 0.049],
    [0.07, 0.049],
    [0.111, 0.053],
    [0.136, 0.029],
    [0.128, -0.044],
    [0.081, -0.053],
    [0.048, -0.09],
    [-0.048, -0.09],
    [-0.081, -0.053],
    [-0.128, -0.044],
  ]
  plate(m.seal, lobe, -0.004, 0.027, 0.005)
  plate(m.carbon, lobe, 0.012, 0.005)
  block(m.metal, [0, 0.005, 0.015], [0.166, 0.089, 0.018], 0.009)
  block(m.base, [0, 0.005, 0.021], [0.161, 0.084, 0.016], 0.007)
  face(lcd, [0, 0.005, 0.0292], 0.152, 0.06967)
  const names = label('Celero • Controls', 512, 96, (c) => {
    c.fillStyle = '#dddde0'
    c.font = '900 32px Arial'
    c.textAlign = 'center'
    c.fillText('BIAS', 86, 74)
    c.fillText('MAP', 425, 74)
    c.font = 'italic 900 38px Arial'
    c.fillText('GT', 256, 48)
  })
  face(names, [0, -0.07, 0.018], 0.097, 0.018)
  const dash = wordmark('Celero • Shift up', '+', '#f2f2f2')
  const down = wordmark('Celero • Shift down', '−', '#f2f2f2')
  for (const s of [-1, 1]) {
    const hand = (x: number, y: number, z: number) => V(x * s, y, z)
    const grip = [
      hand(0.031, -0.089, 0.001),
      hand(0.093, -0.096, -0.003),
      hand(0.137, -0.075, -0.002),
      hand(0.148, -0.029, 0.006),
      hand(0.145, 0.036, 0.006),
      hand(0.136, 0.075, 0),
      hand(0.112, 0.093, -0.004),
      hand(0.067, 0.096, -0.004),
    ]
    trace(wheel, 'Yoke arm', m.carbon, 0.0135, grip, 10, false, 28)
    trace(wheel, 'Grip', m.suede, 0.0188, grip.slice(2, 7), 13, false, 22)
    for (const i of [2, 6]) {
      const tangent = grip[i === 2 ? 3 : 6]
        .clone()
        .sub(grip[i === 2 ? 2 : 5])
        .normalize()
      const stop = disc(m.piping, grip[i].toArray(), 0.01942, 0.0055)
      stop.quaternion.setFromUnitVectors(V(0, 0, 1), tangent)
    }
    trace(
      wheel,
      'Stitch',
      m.piping,
      0.00155,
      grip.slice(2, 7).map((p) => p.clone().add(V(0, 0, 0.0184))),
      5,
      false,
      18,
    )
    plate(
      m.metal,
      [
        [0.067, 0.075],
        [0.095, 0.093],
        [0.117, 0.075],
        [0.111, -0.041],
        [0.084, -0.059],
        [0.075, -0.03],
      ].map(([x, y]) => [s * x, y]),
      -0.036,
      0.007,
      0.003,
    )
    face(s > 0 ? dash : down, [s * 0.093, 0.067, -0.028], 0.013, 0.021)
    disc(m.seal, [s * 0.106, 0.021, 0.021], 0.015, 0.008)
    ring(m.alloy, [s * 0.106, 0.021, 0.025], 0.013, 0.0013)
    disc(s > 0 ? m.start : m.high, [s * 0.106, 0.021, 0.028], 0.011, 0.008)
    block(m.alloy, [s * 0.106, 0.021, 0.0325], [0.01, 0.0018, 0.001])
    if (s > 0) block(m.alloy, [s * 0.106, 0.021, 0.0326], [0.0018, 0.01, 0.001])
    disc(m.metal, [s * 0.105, -0.019, 0.022], 0.014, 0.011)
    ring(m.guide, [s * 0.105, -0.019, 0.027], 0.011, 0.0012)
    disc(m.dark, [s * 0.105, -0.019, 0.029], 0.009, 0.007)
    block(m.alloy, [s * 0.105, -0.014, 0.033], [0.0019, 0.006, 0.001])
    for (const x of [0.032, 0.061]) {
      const r = x < 0.04 ? 0.0116 : 0.0032
      const y = x < 0.04 ? -0.052 : -0.045
      disc(m.metal, [s * x, y, 0.019], r, 0.007, 12)
      if (x < 0.04) {
        disc(m.dark, [s * x, y, 0.027], r * 0.86, 0.012, 14)
        block(s < 0 ? m.mode : m.piping, [s * x, y, 0.034], [0.013, 0.004, 0.003], 0, s * 0.6)
      }
    }
  }
  block(m.carbon, [0, -0.091, 0], [0.094, 0.023, 0.027], 0.008)
  block(m.leather, [0, 0.096, -0.004], [0.154, 0.023, 0.025], 0.009)
  block(m.piping, [0, 0.096, -0.004], [0.011, 0.024, 0.026], 0.003)
  for (const s of [-1, 1]) {
    block(m.guide, [0.041 * s, 0.096, 0.009], [0.042, 0.002, 0.001])
  }
  return wheel
}
function seats(g: T.Group, m: Trim) {
  // Centreline, half-width and raised bolster depth along the shell.
  const profile = [
    [0, -0.224, 0.225, 0.178, 0.025],
    [0.046, -0.187, 0.249, 0.198, 0.047],
    [0.189, -0.045, 0.207, 0.196, 0.088],
    [0.294, 0.055, 0.198, 0.187, 0.091],
    [0.39, 0.135, 0.24, 0.182, 0.076],
    [0.54, 0.171, 0.381, 0.181, 0.115],
    [0.71, 0.22, 0.544, 0.198, 0.101],
    [0.82, 0.241, 0.649, 0.21, 0.089],
    [0.891, 0.259, 0.718, 0.18, 0.057],
    [0.941, 0.263, 0.768, 0.118, 0.023],
    [1.045, 0.27, 0.871, 0.1, 0.015],
    [1.082, 0.277, 0.907, 0.089, 0.016],
    [1.101, 0.292, 0.921, 0.066, 0.018],
  ]
  const name = wordmark('Celero • Embroidery', 'CELERO GT', '#eeeeef')
  const mark = wordmark('Celero • Webbing label', 'CELERO', '#f7f6f4')
  const mount = wordmark('Celero • Lock', 'GT', '#f9fcff')
  const { block } = details(g)
  for (const centre of [-DRIVER, DRIVER]) {
    function skin(t: number, w: number, offset = 0) {
      const x = spline(profile, t),
        y = spline(profile, t, 2),
        width = spline(profile, t, 3),
        depth = spline(profile, t, 4)
      const dx = spline(profile, t + 0.004) - spline(profile, t - 0.004)
      const dy = spline(profile, t + 0.004, 2) - spline(profile, t - 0.004, 2)
      const mag = Math.hypot(dx, dy)
      const edge = bell(Math.abs(w), 0.915, 0.231)
      const fold = depth * edge + offset
      return V(
        x - (dy / mag) * fold,
        y + (dx / mag) * fold - 0.012 * smooth(1.04, 1.101, t) * w * w,
        centre + width * w,
      )
    }
    for (const sign of [-1, 1])
      block(m.metal, [0.021, 0.149, centre + sign * 0.114], [0.383, 0.04, 0.021], 0.004)
    patch(g, 'Bucket • shell', m.carbon, 22, 42, (u, v) => skin(1.101 * v, 2 * u - 1, -0.042))
    const top = (u: number, v: number) => skin(1.101 * v, 2 * u - 1)
    patch(g, 'Bucket • leather', m.leather, 26, 60, top)
    for (const s of [-1, 1]) {
      patch(g, 'Bolster • suede', m.suede, 4, 46, (u, v) =>
        skin(1.101 * v, s * (1 + 0.027 * Math.sin(PI * u)), -0.042 * u),
      )
      sweep(
        g,
        'Bolster • outer seam',
        m.piping,
        0.0021,
        (t) => skin(t * 1.101, s * 0.926, 0.001),
        54,
      )
      sweep(
        g,
        'Bolster • inner seam',
        m.piping,
        0.0012,
        (t) => skin(0.019 + t * 0.929, s * 0.618, 0.002),
        48,
      )
    }
    for (const t of [0, 1.101])
      patch(g, 'Edge', m.leather, 21, 2, (u, v) => skin(t, 2 * u - 1, -0.042 * v))
    patch(g, 'Bucket • inserts', m.pad, 14, 67, (u, v) => {
      const offset = 0.004 + 0.009 * Math.sin(v * PI * 9) ** 2 + 0.003 * Math.sin(PI * u)
      return skin(0.026 + 0.869 * v, (u - 0.5) * 1.173, offset)
    })
    patch(g, 'Seat • headrest', m.suede, 14, 10, (u, v) =>
      skin(0.94 + 0.135 * v, (u - 0.5) * 1.55, 0.005 + 0.01 * Math.sin(PI * v) * Math.sin(PI * u)),
    )
    patch(g, 'Seat • monogram', name, 11, 4, (u, v) =>
      skin(1.009 + 0.026 * v, (2 * u - 1) * 0.69, 0.019),
    )
    for (const s of [-1, 1]) {
      // Pair of shoulder straps draped over the contoured cushion.
      const route = [
        [0, 0.014, 0.239, 0.023],
        [0.087, 0.095, 0.267, 0.061],
        [0.196, 0.119, 0.35, 0.083],
        [0.342, 0.156, 0.488, 0.08],
        [0.503, 0.202, 0.645, 0.072],
        [0.55, 0.204, 0.694, 0.073],
        [0.588, 0.258, 0.715, 0.073],
        [0.657, 0.323, 0.713, 0.073],
        [0.72, 0.424, 0.692, 0.07],
      ]
      const strap = (u: number, t: number, lift = 0) =>
        V(
          spline(route, t) - lift,
          spline(route, t, 2),
          centre + s * spline(route, t, 3) + (0.5 - u) * 0.046,
        )
      const hole = forward(g, 'Belt guide', [0.212, 0.697, centre + s * 0.073], 0.143)
      hole.rotation.set(0, -PI / 2, -0.143, 'ZXY')
      const guide = details(hole)
      guide.block(m.metal, [0, 0, -0.012], [0.079, 0.056, 0.024], 0.014)
      guide.block(m.seal, [0, 0, -0.002], [0.069, 0.046, 0.01], 0.006)
      patch(g, 'Seat • harness', m.web, 5, 24, (u, v) => strap(u, v * 0.72))
      for (const side of [0.08, 0.92])
        sweep(g, 'Belt • edge', m.piping, 0.00081, (t) => strap(side, t * 0.576, 0.0003), 18)
      const hardware = forward(g, 'Harness slider', [0.172, 0.566, centre + s * 0.075], 0.226)
      hardware.rotation.set(0, -PI / 2, -0.226, 'ZXY')
      const buckle = details(hardware)
      buckle.block(m.metal, [0, 0, 0], [0.058, 0.043, 0.008], 0.003)
      buckle.block(m.seal, [0, 0, 0.004], [0.045, 0.024, 0.004])
      buckle.block(m.alloy, [0, 0, 0.008], [0.051, 0.008, 0.006], 0.001)
      patch(g, 'Belt • tab', m.base, 3, 5, (u, v) =>
        strap(0.12 + 0.76 * u, 0.278 + 0.086 * v, 0.0018),
      )
      patch(g, 'Belt • emblem', mark, 3, 5, (u, v) =>
        strap(0.255 + 0.49 * v, 0.283 + 0.075 * u, 0.0022),
      )
      const anchor = V(0.008, 0.244, centre)
      patch(g, 'Seat • lap belt', m.web, 3, 10, (u, v) => {
        const p = anchor.clone().lerp(V(-0.022, 0.265, centre + s * 0.171), v)
        return p.add(V(0.042 * (u - 0.5), 0.027 * Math.sin(PI * v), 0))
      })
    }
    const release = forward(g, 'Cam lock', [0.012, 0.252, centre], 1.03)
    release.rotation.set(0, -PI / 2, -1.15, 'ZXY')
    const d = details(release)
    d.disc(m.metal, [0, 0, -0.007], 0.039, 0.016)
    d.disc(m.base, [0, 0, 0.003], 0.033, 0.008)
    d.disc(m.start, [0, 0, 0.009], 0.022, 0.005)
    d.face(mount, [0, 0, 0.012], 0.028, 0.011)
  }
}
function chassis(g: T.Group, m: Trim) {
  const { block } = details(g)
  block(m.seal, [-0.242, 0.122, 0], [1.45, 0.037, 1.172])
  block(m.suede, [-0.924, 0.351, 0], [0.083, 0.456, 1.137], 0.018)
  block(m.leather, [0.433, 0.417, 0], [0.072, 0.569, 1.162], 0.019)
  block(m.base, [0.434, 0.775, 0], [0.042, 0.235, 0.924], 0.018)
  for (const s of [-1, 1]) {
    block(m.carbon, [-0.226, 0.229, s * 0.565], [1.378, 0.191, 0.048], 0.011)
    block(m.leather, [-0.425, 0.331, s * 0.564], [0.941, 0.042, 0.049], 0.014)
    block(m.metal, [-0.791, 0.464, s * 0.562], [0.185, 0.303, 0.033], 0.012)
    block(m.suede, [0.393, 0.481, s * 0.548], [0.089, 0.36, 0.07], 0.019)
    block(m.guide, [-0.427, 0.332, s * 0.539], [0.675, 0.0029, 0.003])
    block(m.carbon, [-0.208, 0.316, s * 0.59], [1.207, 0.042, 0.059], 0.007)
    const rail = (v: number) => canopy(DOOR_B, v, s).add(V(-0.009, -0.023, -s * 0.012))
    patch(g, 'Cockpit • firewall', m.leather, 27, 3, (u, v) =>
      rail(u).lerp(V(0.424, 0.67, s * u * 0.561), v),
    )
    sweep(g, 'Cockpit • roof lining', m.leather, 0.019, rail, 24)
    sweep(
      g,
      'Cockpit • roof accent',
      m.guide,
      0.0013,
      (t) => rail(t * 0.84).add(V(-0.018, -0.004, 0)),
      24,
    )
    const beam = facets(g, s).beam
    beam(m.carbon, [0.408, 0.613, 0.455], [0.414, 0.92, 0.312], 0.028)
    beam(m.metal, [0.408, 0.892, 0.318], [0.414, 0.891, 0], 0.019)
    block(m.seal, [-0.522, 0.156, 0.286 * s], [0.658, 0.016, 0.383], 0.005)
    block(m.dark, [-0.56, 0.164, 0.299 * s], [0.273, 0.008, 0.25], 0.004)
    for (let i = 0; i < 9; i++) {
      block(m.seal, [-0.662 + i * 0.026, 0.169, s * 0.299], [0.011, 0.004, 0.204])
    }
    for (const offset of [-1, 1])
      block(m.suede, [-0.534, 0.163, s * 0.286 + offset * 0.185], [0.622, 0.003, 0.003])
  }
  const foot = forward(g, 'Pedal box', [-0.765, 0.249, DRIVER], 0.343)
  const b = details(foot)
  for (const [x, width, height] of [
    [-0.127, 0.071, 0.152],
    [-0.001, 0.077, 0.081],
    [0.112, 0.043, 0.131],
  ]) {
    b.block(m.metal, [x, 0.051, -0.048], [0.018, 0.181, 0.025], 0.004)
    b.block(m.seal, [x, 0, -0.009], [width + 0.004, height + 0.004, 0.014], 0.005)
    b.block(m.alloy, [x, 0, 0.003], [width, height, 0.011], 0.004)
    for (let i = 1; i < 6; i++)
      b.block(m.dark, [x, ((i - 3) * height) / 6, 0.009], [width * 0.74, 0.004, 0.002])
  }
}
function dashboard(g: T.Group, m: Trim) {
  // A single wrapped instrument shelf with a continuous seam from vent to vent.
  const shelf = [
    [0, -0.975, 0.538],
    [0.115, -0.847, 0.631],
    [0.229, -0.679, 0.64],
    [0.324, -0.531, 0.62],
    [0.399, -0.481, 0.589],
    [0.467, -0.469, 0.555],
    [0.544, -0.486, 0.48],
    [0.572, -0.512, 0.449],
    [0.634, -0.576, 0.406],
    [1, -0.896, 0.421],
  ]
  const section = (u: number, t: number) => {
    const z = mix(-0.563, 0.563, u)
    const arch = bell(z, DRIVER, 0.164)
    const x = spline(shelf, t) + 0.043 * bell(z, 0, 0.137) * bell(t, 0.59, 0.211) + 0.026 * arch
    const y =
      spline(shelf, t, 2) +
      0.043 * arch * smooth(0.025, 0.32, t) * smooth(0.63, 0.368, t) -
      0.027 * (z / 0.568) ** 4 -
      0.017 * bell(z, 0, 0.153)
    return V(x, y, z)
  }
  for (const s of [-1, 1]) {
    patch(
      g,
      'Scuttle',
      m.base,
      21,
      12,
      (u, v) => {
        const x = mix(SCREEN_A, -0.826, u),
          w = baseWidth(x)
        return V(
          x,
          deckY(x, w * v) - 0.015 - 0.024 * Math.sin(PI * v) * Math.sin(PI * u),
          s * w * v,
        )
      },
      s > 0,
    )
    patch(
      g,
      'Instrument cowl',
      m.leather,
      28,
      5,
      (u, v) => {
        const p = section(s === 1 ? 1 : 0, u)
        return p.add(V(0, -0.007 * v, s * 0.067 * v))
      },
      s > 0,
    )
    sweep(
      g,
      'Windscreen vent',
      m.dark,
      0.007,
      (t) => section(0.5 + s * (0.052 + 0.29 * t), 0.153 + 0.023 * t * t),
      14,
    )
  }
  for (const [a, b, mat] of [
    [0, 0.398, m.leather],
    [0.398, 0.463, m.suede],
    [0.463, 0.605, m.carbon],
    [0.605, 1, m.seal],
  ] as const) {
    patch(g, 'Dashboard', mat, 44, 12, (u, v) => section(u, mix(a, b, v)))
  }
  for (const [h, r, mat] of [
    [0.351, 0.0016, m.piping],
    [0.458, 0.003, m.alloy],
    [0.468, 0.002, m.guide],
    [0.605, 0.0022, m.metal],
  ] as const) {
    sweep(g, 'Stitched seam', mat, r, (t) => section(t, h).add(V(0.001, 0.0012, 0)), 39)
  }
  const air = (z: number, width: number, x: number, y: number) => {
    const pivot = forward(g, 'Diffuser', [x, y, z], 0.206)
    const { block, plate } = details(pivot)
    const w = width / 2
    const outline = [
      [-w, 0.023],
      [w, 0.023],
      [w - 0.014, -0.02],
      [-w + 0.014, -0.02],
    ]
    plate(m.metal, outline, 0, 0.042, 0.003)
    plate(m.seal, outline, 0.022, 0.002, 0.001)
    for (let i = 0; i < 3; i++)
      block(m.leather, [0, i * 0.011 - 0.008, 0.026], [width - 0.028, 0.004, 0.009])
    block(m.alloy, [0, 0.003, 0.032], [0.025, 0.005, 0.005], 0.001)
  }
  for (const s of [-1, 1]) {
    air(s * 0.48, 0.128, -0.47, 0.498)
    air(s * 0.068, 0.116, -0.444, 0.565)
  }
  const name = wordmark('Celero • Fascia', 'CELERO GT', '#ccd4dd')
  patch(g, 'Passenger emblem', name, 9, 4, (u, v) =>
    section(0.139 + 0.174 * (1 - u), 0.537 - 0.038 * v).add(V(0.002, 0, 0)),
  )
  const passenger = forward(g, 'Identification', [-0.482, 0.453, -0.301], 0.161)
  const plaque = details(passenger)
  plaque.block(m.metal, [0, 0, -0.018], [0.144, 0.031, 0.041], 0.004)
  plaque.face(
    wordmark('Celero • Plate', 'V12   •   001 / 064', '#f2f3f4'),
    [0, 0, 0.003],
    0.118,
    0.014,
  )
  const binnacle = forward(g, 'Cluster bridge', [-0.497, 0.681, DRIVER], 0.303)
  const hood = details(binnacle)
  hood.block(m.carbon, [0, -0.02, -0.028], [0.279, 0.107, 0.148], 0.026)
  hood.block(m.base, [0, 0, 0.042], [0.268, 0.058, 0.032], 0.012)
  const inset = label('Celero • Status', 1024, 168, (c) => {
    c.fillStyle = '#03060e'
    c.fillRect(0, 0, 1024, 168)
    c.textAlign = 'center'
    for (const [i, title, value] of [
      [0, 'ABS', '3'],
      [1, 'TC', '2'],
      [2, 'GEAR', 'N'],
      [3, 'LAP', '00'],
      [4, 'FUEL', '85%'],
    ] as const) {
      c.fillStyle = '#99a5b2'
      c.font = 'bold 39px Arial'
      c.fillText(title, 104 + i * 204, 50)
      c.fillStyle = i === 2 ? '#65e8ae' : '#ffffff'
      c.font = 'italic 900 78px Arial'
      c.fillText(value, 104 + i * 204, 137)
      if (i) {
        c.fillStyle = '#242c39'
        c.fillRect(i * 204, 22, 3, 122)
      }
    }
  })
  inset.color.setHex(0x000000)
  inset.emissiveMap = inset.map
  inset.map = null
  inset.emissive.setHex(0xe1ecfb)
  hood.face(inset, [0, 0.002, 0.0581], 0.245, 0.0402)
}
function tunnel(g: T.Group, m: Trim) {
  const { block } = details(g)
  block(m.leather, [-0.038, 0.218, 0], [1.009, 0.171, 0.166], 0.024)
  block(m.carbon, [-0.061, 0.284, 0], [0.869, 0.067, 0.151], 0.021)
  block(m.suede, [0.17, 0.314, 0], [0.382, 0.073, 0.132], 0.019)
  const incline = forward(g, 'Central tunnel', [-0.296, 0.412, 0], 0.91)
  const c = details(incline)
  c.block(m.leather, [0, 0, -0.043], [0.185, 0.399, 0.099], 0.017)
  c.block(m.carbon, [0, 0, 0.002], [0.16, 0.383, 0.019], 0.01)
  for (const s of [-1, 1]) c.block(m.alloy, [s * 0.079, 0, 0.007], [0.004, 0.344, 0.006], 0.002)
  const face = label('Celero • Console', 512, 768, (c) => {
    c.fillStyle = '#07080d'
    c.fillRect(0, 0, 512, 768)
    c.textAlign = 'center'
    c.font = 'italic 900 42px Arial'
    c.fillStyle = '#e5eaff'
    c.fillText('CELERO GT', 256, 65)
    const info = ['AERO', 'SUSPENSION', 'EXHAUST']
    c.font = 'bold 25px Arial'
    c.fillStyle = '#a4abb3'
    c.fillText('V12    /    DYNAMICS', 256, 117)
    for (let i = 0; i < 3; i++) {
      const y = 195 + 130 * i
      c.fillStyle = '#151b24'
      c.fillRect(28, y - 37, 456, 116)
      c.fillStyle = '#e5eaff'
      c.fillText(info[i], 256, y)
      for (let n = 0; n < 5; n++) {
        c.fillStyle = n < [3, 4, 2][i] ? '#ff4727' : '#354557'
        c.fillRect(56 + n * 82, y + 20, 73, 33)
      }
    }
    c.fillStyle = '#edf3ff'
    c.font = 'bold 54px Arial'
    c.fillText('21.0°', 123, 676)
    c.fillText('21.0°', 391, 676)
    c.font = 'bold 28px Arial'
    c.fillStyle = '#9cb3c1'
    c.fillText('AUTO', 256, 667)
    c.fillStyle = '#5478be'
    c.fillRect(32, 721, 224, 6)
    c.fillStyle = '#cd4021'
    c.fillRect(256, 721, 224, 6)
  })
  face.color.setHex(0x000000)
  face.emissiveMap = face.map
  face.map = null
  face.emissive.setHex(0xf1f2fa)
  c.block(m.base, [0, 0.04, 0.014], [0.141, 0.216, 0.009], 0.004)
  c.face(face, [0, 0.04, 0.019], 0.126, 0.189)
  for (const s of [-1, 1]) {
    c.disc(m.metal, [s * 0.041, -0.099, 0.019], 0.021, 0.018)
    c.disc(m.dark, [s * 0.041, -0.099, 0.031], 0.016, 0.007)
    c.ring(m.alloy, [s * 0.041, -0.099, 0.032], 0.017, 0.0018)
    c.block(m.guide, [s * 0.044, -0.089, 0.035], [0.002, 0.008, 0.001], 0, -0.34 * s)
  }
  c.disc(m.metal, [0, -0.151, 0.021], 0.022, 0.019)
  c.disc(m.start, [0, -0.151, 0.033], 0.018, 0.011)
  c.face(wordmark('Celero • Starter button', 'START', '#fff'), [0, -0.151, 0.039], 0.028, 0.012)
  const bridge = forward(g, 'Transmission', [-0.074, 0.318, 0], PI * 0.5)
  const d = details(bridge)
  for (const [i, label] of ['R', 'N', 'D'].entries()) {
    const x = (i - 1) * 0.039
    d.block(i === 1 ? m.piping : m.metal, [x, 0, 0.006], [0.034, 0.063, 0.012], 0.006)
    d.block(m.dark, [x, 0, 0.011], [0.031, 0.059, 0.013], 0.004)
    d.face(wordmark('Celero • ' + label, label, '#fff'), [x, 0, 0.018], 0.011, 0.017)
  }
}
export function createCabin(body: T.Group, f: Finish) {
  const cabin = group(body, 'Cockpit')
  const m = upholstery(f)
  const display = digitalCluster()
  chassis(cabin, m)
  seats(cabin, m)
  dashboard(cabin, m)
  tunnel(cabin, m)
  const wheel = yoke(cabin, m, display.lcd)
  return {
    wheel,
    setDisplay: display.setDisplay,
    setStyle(style: Style) {
      m.setStyle(style)
      display.setStyle(style)
    },
  }
}
