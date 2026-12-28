import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, type XYZ, add, patch, tex, mat, V, clamp, PI, trace } from './geometry'
import { group } from './surfaces'
import type { Style } from './car'

type Canvas = CanvasRenderingContext2D
const THEME = { plain: '#ee3532', teku: '#008bff', metal: '#ff6300' }
const INK = '#f4f8ff',
  DIM = '#8fa5bc',
  RED = '#ff3b36'
const TAU = PI * 2
const LIMIT = 7000

function text(
  c: Canvas,
  x: number,
  y: number,
  t: string,
  size: number,
  ink: string,
  align: CanvasTextAlign = 'center',
) {
  c.save()
  c.translate(x, y)
  c.scale(1.12, 1)
  c.font = 'bold ' + size + 'px monospace'
  c.fillStyle = ink
  c.textAlign = align
  c.strokeStyle = '#061126'
  c.lineWidth = 3.1
  c.strokeText(t, 0, 0)
  c.fillText(t, 0, 0)
  c.restore()
}

function arc(c: Canvas, x: number, y: number, r: number, ink: string, w = 0, a = 0, b = TAU) {
  c.beginPath()
  c.arc(x, y, r, a, b)
  if (!w) {
    c.fillStyle = ink
    c.fill()
  } else {
    c.strokeStyle = ink
    c.lineWidth = w
    c.stroke()
  }
}

// Hand-lettered, TM monogram on a vitreous enamel button.
function crest(c: Canvas, x: number, y: number, r: number, base: string, ink: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  arc(c, 0, 0, 1, base)
  arc(c, 0, 0, 0.965, ink, 0.04)
  arc(c, 0, 0, 0.88, '#5c6572', 0.018)
  c.transform(1, 0, -0.21, 1, 0, 0)
  c.fillStyle = ink
  c.fill(
    new Path2D(
      'M-.775 -.409 H-.114 V-.201 H-.33 V.4 H-.557 V-.201 H-.775 Z M-.062 -.409 H.184 L.343 -.041 L.495 -.409 H.749 V.4 H.549 V-.099 L.395 .242 H.293 L.14 -.099 V.4 H-.062 Z',
    ),
  )
  c.restore()
}
function panel(parent: T.Object3D, m: T.Material, center: XYZ, size: XYZ, r = 0.005) {
  return add(
    parent,
    'Cockpit • trim',
    r ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size),
    m,
    ...center,
  )
}
function stud(parent: T.Object3D, m: T.Material, p: XYZ, r: number, h: number, n = 18) {
  const o = add(parent, 'Cockpit • switch', new T.CylinderGeometry(r, r, h, n), m, ...p)
  o.rotation.z = -PI / 2
  return o
}
function controls(f: Finish) {
  const suede = mat(0x1e2632, 0.04, 0.78)
  const leather = mat(0x101622, 0.14, 0.56)
  const alloy = mat(0x798299, 0.78, 0.32)
  const light = mat(0x8b99aa, 0.12, 0.23)
  const strap = mat(0xff7804, 0.14, 0.57)
  const red = mat(0x951519, 0.26, 0.31)
  red.emissive.setHex(0xcc171b)
  red.emissiveIntensity = 0.36
  const trim = mat(0xd9d7d2, 0.67, 0.27)
  const logo = mat(0xeeeeee, 0.35, 0.4)
  logo.map = tex(256, 256, (c) => crest(c, 128, 128, 122, '#14182a', INK))
  logo.alphaTest = 0.41
  const embroidery = mat(0xffffff, 0.01, 0.75)
  embroidery.alphaTest = 0.3
  embroidery.map = tex(512, 128, (c) => {
    c.transform(1, 0, -0.21, 1, 11, 0)
    c.font = 'italic 900 92px sans-serif'
    c.textAlign = 'center'
    c.fillStyle = INK
    c.fillText('TWIN MILL', 256, 98)
  })
  for (const [key, m] of Object.entries({
    suede,
    leather,
    alloy,
    light,
    strap,
    red,
    trim,
    logo,
    embroidery,
  }))
    m.name = 'Twin Mill • ' + key
  return { ...f, trim, suede, leather, alloy, light, strap, red, logo, embroidery }
}
type FinishSet = ReturnType<typeof controls>

function seat(root: T.Group, f: FinishSet, z: number) {
  const frame = group(root, 'Twin Mill • bucket')
  frame.position.set(0.881, 0.101, z)
  frame.scale.set(0.975, 0.955, 0.87)
  for (const side of [-1, 1]) {
    panel(frame, f.dark, [0, 0.138, 0.184 * side], [0.515, 0.047, 0.062], 0.009)
    panel(frame, f.alloy, [0.015, 0.177, 0.184 * side], [0.453, 0.041, 0.041], 0.005)
    panel(frame, f.carbon, [0.09, 0.212, 0.184 * side], [0.362, 0.031, 0.061], 0.005)
    for (const x of [-0.206, 0.197])
      add(
        frame,
        'Rail fastener',
        new T.CylinderGeometry(0.012, 0.012, 0.016, 6),
        f.chrome,
        x,
        0.196,
        0.184 * side,
      )
  }
  panel(frame, f.carbon, [0.016, 0.286, 0], [0.548, 0.119, 0.522], 0.038)
  for (let j = 0; j < 6; j++) {
    panel(
      frame,
      f.suede,
      [-0.232 + 0.079 * j, 0.373 - 0.006 * j, 0],
      [0.077, 0.082, 0.378],
      0.016,
    ).rotation.z = -0.076
  }
  // Use a shared inclined local frame for the shoulders, belts and headrest.
  const rack = group(frame, 'Carbon shell')
  rack.position.set(0.205, 0.329, 0)
  rack.rotation.z = -0.25
  panel(rack, f.carbon, [0.044, 0.311, 0], [0.115, 0.651, 0.352], 0.047)
  panel(rack, f.carbon, [0.028, 0.47, 0], [0.092, 0.101, 0.496], 0.046)
  panel(rack, f.leather, [0.013, 0.228, 0], [0.093, 0.445, 0.44], 0.041)
  for (let j = 0; j < 6; j++)
    panel(rack, f.suede, [-0.042, 0.071 + j * 0.062, 0], [0.054, 0.061, 0.349], 0.016)
  panel(rack, f.carbon, [0.022, 0.545, 0], [0.084, 0.098, 0.295], 0.028)
  panel(rack, f.carbon, [0.004, 0.645, 0], [0.117, 0.174, 0.329], 0.039)
  panel(rack, f.suede, [-0.047, 0.649, 0], [0.086, 0.156, 0.282], 0.032)
  add(
    rack,
    'Twin Mill • headrest',
    new T.PlaneGeometry(0.067, 0.067),
    f.logo,
    -0.091,
    0.664,
    0,
  ).rotation.y = -PI / 2

  add(
    rack,
    'Headrest • embroidery',
    new T.PlaneGeometry(0.12, 0.024),
    f.embroidery,
    -0.091,
    0.617,
    0,
  ).rotation.y = -PI / 2
  for (const s of [-1, 1]) {
    trace(
      rack,
      'Padded bolster • seam',
      f.strap,
      0.0026,
      [
        V(-0.077, 0.586, 0.12 * s),
        V(-0.086, 0.611, 0.122 * s),
        V(-0.086, 0.685, 0.122 * s),
        V(-0.077, 0.712, 0.12 * s),
      ],
      7,
      false,
      8,
    )
    panel(frame, f.leather, [-0.012, 0.395, 0.223 * s], [0.491, 0.15, 0.098], 0.043).rotation.z =
      0.111
    trace(
      frame,
      'Seat • piping',
      f.strap,
      0.005,
      [V(-0.25, 0.39, 0.248 * s), V(-0.2, 0.447, 0.23 * s), V(0.156, 0.483, 0.226 * s)],
      6,
      false,
      10,
    )
    panel(rack, f.leather, [-0.073, 0.232, 0.217 * s], [0.172, 0.44, 0.1], 0.043).rotation.z = 0.071
    panel(rack, f.carbon, [-0.054, 0.425, 0.234 * s], [0.218, 0.144, 0.104], 0.04).rotation.z =
      -0.18
    panel(rack, f.suede, [-0.092, 0.43, 0.235 * s], [0.176, 0.121, 0.092], 0.033).rotation.z = -0.18
    panel(rack, f.alloy, [-0.028, 0.46, 0.1 * s], [0.042, 0.068, 0.111], 0.014)
    panel(rack, f.seal, [-0.046, 0.46, 0.1 * s], [0.024, 0.052, 0.093], 0.01)
    const harness = (u: number, v: number) =>
      V(
        -0.073 - 0.035 * Math.sin(PI * u) - 0.175 * u ** 7,
        0.463 - 0.456 * u,
        s * (0.1 - 0.046 * u + 0.062 * (v - 0.5)),
      )
    patch(rack, 'Four point harness', f.strap, 36, 5, harness)
    for (let j = 0; j < 2; j++)
      panel(rack, f.orange, [-0.18, 0.436 + j * 0.013, 0.235 * s], [0.009, 0.007, 0.064], 0.002)
    const pad = group(rack, 'Harness • shoulder pad')
    pad.position.set(-0.107, 0.222, 0.076 * s)
    pad.rotation.x = 0.101 * s
    panel(pad, f.leather, [0, 0, 0], [0.02, 0.098, 0.068], 0.008)
    const label = add(
      pad,
      'Harness • embroidery',
      new T.PlaneGeometry(0.092, 0.022),
      f.embroidery,
      -0.011,
      0,
      0,
    )
    label.rotation.y = -PI / 2
    label.rotateZ(PI / 2)
    for (const edge of [0.06, 0.94])
      trace(
        rack,
        'Harness • woven edge',
        f.leather,
        0.0017,
        Array.from({ length: 16 }, (_, i) => harness(i / 15, edge)),
        5,
        false,
        18,
      )
    panel(rack, f.alloy, [-0.117, 0.305, 0.083 * s], [0.022, 0.068, 0.081], 0.006)
    panel(rack, f.strap, [-0.131, 0.307, 0.083 * s], [0.014, 0.038, 0.063], 0.004)
    panel(rack, f.seal, [-0.14, 0.306, 0.083 * s], [0.007, 0.009, 0.061], 0.002)
    trace(
      rack,
      'Shoulder welt',
      f.strap,
      0.005,
      [
        V(-0.161, 0.346, 0.24 * s),
        V(-0.179, 0.363, 0.239 * s),
        V(-0.183, 0.431, 0.236 * s),
        V(-0.176, 0.461, 0.232 * s),
        V(-0.152, 0.482, 0.226 * s),
        V(-0.084, 0.491, 0.221 * s),
        V(-0.038, 0.478, 0.214 * s),
      ],
      6,
      false,
      14,
    )
    panel(frame, f.strap, [-0.04, 0.401, 0.101 * s], [0.063, 0.017, 0.191], 0.006).rotation.x =
      -s * 0.06
  }
  const lock = group(frame, 'Harness clasp')
  lock.position.set(-0.033, 0.414, 0)
  lock.rotation.z = 1.37
  stud(lock, f.alloy, [0, 0, 0], 0.056, 0.016)
  stud(lock, f.seal, [0.011, 0, 0], 0.048, 0.016)
  stud(lock, f.red, [0.024, 0, 0], 0.037, 0.018)
  panel(lock, f.chrome, [0.037, 0, 0], [0.009, 0.012, 0.052], 0.002)
}

function readout(parent: T.Object3D, m: T.Material, at: XYZ, w: number, h: number) {
  const obj = add(parent, 'Instrument glass', new T.PlaneGeometry(w, h), m, ...at)
  obj.rotation.y = PI / 2
  return obj
}
function dial(g: T.Group, m: T.Material, p: XYZ, r: number, w: number) {
  const ring = add(g, 'Turned bezel', new T.TorusGeometry(r, w, 8, 36), m, ...p)
  ring.rotation.y = PI / 2
}
function pattern() {
  const m = mat(0xf7f6fa, 0.28, 0.28)
  m.name = 'Twin Mill • manual'
  m.map = tex(224, 224, (c) => {
    arc(c, 112, 112, 111, '#0e1522')
    arc(c, 112, 112, 108, INK, 5)
    c.fillStyle = INK
    c.fillRect(45, 108, 134, 7)
    for (let i = 0; i < 3; i++) {
      const x = 47 + 65 * i
      c.fillRect(x - 3, 69, 6, 84)
      text(c, x, 59, String(i * 2 + 1), 34, INK)
      text(c, x, 184, String(i * 2 + 2), 34, INK)
    }
  })
  m.alphaTest = 0.43
  return m
}
const DRIVER = 0.306

function circularInstrument(
  root: T.Group,
  f: FinishSet,
  title: string,
  unit: string,
  z: number,
  r: number,
  count: number,
  multiplier: number,
  redline: boolean,
) {
  const center = group(root, 'Gauge • ' + title)
  center.position.set(0, 0, z)
  center.scale.setScalar(r)
  const face = mat(0x07080a, 0.11, 0.61)
  face.name = 'Enamel • ' + title
  const start = 0.764 * PI,
    range = 1.472 * PI
  face.emissiveMap = tex(512, 512, (c) => {
    c.translate(256, 256)
    const bg = c.createRadialGradient(0, 0, 32, 0, 0, 240)
    bg.addColorStop(0, '#191922')
    bg.addColorStop(1, '#07080a')
    c.fillStyle = bg
    c.fillRect(-256, -256, 512, 512)
    const limit = redline ? 0.877 : 1.2
    if (redline) arc(c, 0, 0, 222, RED, 21, start + range * limit, start + range)
    arc(c, 0, 0, 234, DIM, 2, start, start + range)
    for (let i = 0; i <= 5 * count; i++) {
      const main = i % 5 === 0,
        t = i / (5 * count),
        a = start + range * t
      const ink = !main && t < limit ? DIM : INK
      c.save()
      c.rotate(a)
      c.fillStyle = ink
      c.fillRect(232, main ? -3.35 : -1.5, main ? -37 : -17, main ? 6.7 : 3)
      c.restore()
      if (main)
        text(
          c,
          160 * Math.cos(a),
          160 * Math.sin(a) + 13,
          String((i / 5) * multiplier),
          count < 6 ? 44 : 39,
          ink,
        )
    }
    text(c, 0, -62, title, redline ? 30 : 41, INK)
    text(c, 0, 111, unit, redline ? 22 : 33, DIM)
    if (redline) {
      c.fillStyle = '#f14631'
      for (let i = 0; i < 3; i++) c.fillRect(-47 + 34 * i, 147, 27, 8)
    }
  })
  face.emissive.set(0xffffff)
  face.emissiveIntensity = 1.25
  // Each gauge has its own physical needle and a raised metal bezel.
  stud(center, f.seal, [0, 0, 0], 1.06, 0.31, 48)
  const disc = add(center, title, new T.CircleGeometry(0.99, 48), face, 0.16, 0, 0)
  disc.rotation.y = PI / 2
  dial(center, f.chrome, [0.157, 0, 0], 1, 0.063)
  dial(center, f.alloy, [0.186, 0, 0], 0.943, 0.019)
  stud(center, f.chrome, [0.217, 0, 0], 0.114, 0.075)
  stud(center, f.seal, [0.265, 0, 0], 0.078, 0.041)
  const axis = group(center, 'Needle • ' + title, true)
  const needle = panel(axis, f.red, [0.203, 0, -0.28], [0.028, 0.041, 1.21], 0)
  needle.name = 'Pointer • ' + title
  return (ratio: number) => {
    axis.rotation.x = -(start + range * clamp(ratio))
  }
}

function steering(root: T.Group, f: FinishSet) {
  const g = group(root, 'Twin Mill • steering')
  g.position.set(0.51, 0.671, DRIVER)
  g.rotation.z = 0.47
  stud(g, f.seal, [-0.157, 0, 0], 0.036, 0.313, 32)
  stud(g, f.trim, [-0.082, 0, 0], 0.041, 0.048, 32)
  for (let i = 0; i < 5; i++) stud(g, f.dark, [-0.061 + 0.008 * i, 0, 0], 0.046, 0.006, 24)
  // Classic leather rim, off-white inlay and a single painted index.
  const rim = (r: number, w: number, m: T.Material, x: number = 0) =>
    add(g, 'Steering • rim', new T.TorusGeometry(r, w, 12, 80), m, x, 0, 0).rotateY(PI / 2)
  rim(0.162, 0.0145, f.leather)
  rim(0.158, 0.0016, f.strap, 0.0135)
  rim(0.176, 0.0011, f.trim, 0.001)
  const band = add(g, 'Twelve o’clock', new T.TorusGeometry(0.162, 0.01525, 12, 6, 0.099), f.strap)
  band.rotateY(PI / 2).rotateZ(PI / 2 - 0.0495)
  for (const angle of [-0.109, -PI + 0.109, PI / 2]) {
    const spoke = group(g, 'Dished steering spoke')
    spoke.rotation.x = angle
    const p = group(spoke, 'Brushed insert')
    p.rotation.y = 0.125
    p.position.x = -0.017
    panel(p, f.trim, [0, 0, 0.091], [0.011, 0.029, 0.138], 0.004)
    panel(p, f.leather, [0.001, 0, 0.145], [0.018, 0.039, 0.024], 0.008)
    for (let i = 0; i < 3; i++) {
      const z = 0.059 + 0.027 * i,
        r = 0.009 - 0.00145 * i
      stud(p, f.seal, [0.0058, 0, z], r, 0.0017, 16)
      dial(p, f.chrome, [0.006, 0, z], r, 0.0008)
    }
  }
  stud(g, f.trim, [-0.01, 0, 0], 0.049, 0.023, 40)
  stud(g, f.seal, [0.007, 0, 0], 0.037, 0.021, 40)
  dial(g, f.chrome, [0.014, 0, 0], 0.034, 0.002)
  readout(g, f.logo, [0.018, 0, 0], 0.065, 0.065)
  for (let i = 0; i < 6; i++)
    stud(
      g,
      f.alloy,
      [0.0035, 0.042 * Math.cos((i * PI) / 3), 0.042 * Math.sin((i * PI) / 3)],
      0.0045,
      0.006,
      6,
    )
}
function dashboard(root: T.Group, f: FinishSet) {
  const dash = group(root, 'Twin Mill • dashboard')
  dash.position.set(0.274, 0.657, DRIVER)
  dash.rotation.z = 0.384
  panel(dash, f.leather, [-0.11, -0.01, -DRIVER], [0.188, 0.212, 1.236], 0.067)
  panel(dash, f.alloy, [-0.013, -0.009, -DRIVER], [0.017, 0.148, 1.211], 0.008)
  panel(dash, f.leather, [-0.004, -0.008, -DRIVER], [0.008, 0.132, 1.2], 0.003)
  panel(dash, f.leather, [-0.049, 0, 0], [0.102, 0.182, 0.48], 0.045)
  panel(dash, f.trim, [-0.014, 0, 0], [0.02, 0.162, 0.469], 0.01)
  panel(dash, f.dark, [-0.008, 0, 0], [0.016, 0.15, 0.454], 0.008)
  const gauges = [1, -1].map((s) => ({
    rev: circularInstrument(
      dash,
      f,
      'V8 ' + (s > 0 ? 'L' : 'R'),
      'RPM x1000',
      s * 0.073,
      0.065,
      7,
      1,
      true,
    ),
    load: circularInstrument(
      dash,
      f,
      s > 0 ? 'OIL' : 'BOOST',
      'PSI',
      s * 0.178,
      0.038,
      5,
      s > 0 ? 20 : 5,
      false,
    ),
  }))
  for (const sign of [1, -1]) {
    const z = sign * 0.561 - DRIVER
    stud(dash, f.seal, [0, 0, z], 0.033, 0.018, 36)
    dial(dash, f.chrome, [0.01, 0, z], 0.033, 0.003)
    for (let k = -2; k <= 2; k++)
      panel(
        dash,
        f.alloy,
        [0.014, 0.01 * k, z],
        [0.012, 0.004, 2 * Math.sqrt(0.031 ** 2 - (0.01 * k) ** 2)],
        0.001,
      ).rotation.z = 0.31
  }
  for (const z of [-0.207, -0.048, 0.048, 0.207]) {
    for (const y of [-0.058, 0.058]) stud(dash, f.trim, [0.001, y, z], 0.0035, 0.004, 6)
  }
  for (const sign of [-1, 1]) {
    const z = sign * 0.134
    stud(dash, f.alloy, [0, 0.054, z], 0.009, 0.01)
    stud(dash, f.light, [0.005, 0.054, z], 0.006, 0.006)
  }
  const badge = mat(0xffffff, 0.44, 0.29)
  badge.name = 'Twin Mill • 1969'
  badge.map = tex(1024, 256, (c) => {
    c.fillStyle = INK
    c.font = 'italic 1000 154px sans-serif'
    c.textAlign = 'center'
    c.fillText('TWIN MILL', 512, 148)
    c.fillStyle = '#e64b35'
    c.fillRect(115, 193, 233, 11)
    c.fillRect(676, 193, 233, 11)
    c.font = 'bold 48px monospace'
    c.fillStyle = INK
    c.fillText('1 9 6 9', 512, 215)
  })
  badge.alphaTest = 0.46
  readout(dash, badge, [0.002, 0, -0.619], 0.219, 0.055)
  // Dual-bank ignition panel with knurled control switches.
  const ignition = group(dash, 'Twin Mill • ignition panel')
  ignition.position.set(0.008, 0, -DRIVER)
  panel(ignition, f.trim, [0, 0, 0], [0.019, 0.151, 0.149], 0.009)
  panel(ignition, f.dark, [0.009, 0, 0], [0.013, 0.14, 0.137], 0.006)
  const ignitionButton = mat(0x880e11, 0.2, 0.32)
  ignitionButton.name = 'Twin Mill • starter'
  ignitionButton.emissiveMap = tex(256, 256, (c) => {
    arc(c, 128, 128, 126, '#b41b19')
    text(c, 128, 143, 'START', 49, INK)
  })
  ignitionButton.emissive.set(0xffffff)
  for (const sign of [-1, 1]) {
    const z = 0.031 * sign
    stud(ignition, f.alloy, [0.019, 0.026, z], 0.022, 0.013)
    stud(ignition, f.red, [0.029, 0.026, z], 0.016, 0.012)
    add(
      ignition,
      'Ignition button',
      new T.CircleGeometry(0.0155, 28),
      ignitionButton,
      0.0351,
      0.026,
      z,
    ).rotation.y = PI / 2
  }
  for (let i = -1; i <= 1; i++) {
    const z = i * 0.038
    stud(ignition, f.chrome, [0.021, -0.03, z], 0.013, 0.009, 6)
    stud(ignition, f.trim, [0.033, -0.024, z], 0.0046, 0.034, 12).rotateZ(0.504)
  }
  for (const y of [-0.057, 0.057])
    for (const z of [-0.056, 0.056]) stud(ignition, f.chrome, [0.016, y, z], 0.004, 0.003, 6)
  return gauges
}

function tunnel(root: T.Group, f: FinishSet) {
  panel(root, f.leather, [0.58, 0.285, 0], [1.386, 0.154, 0.137], 0.034)
  panel(root, f.trim, [0.514, 0.37, 0], [0.569, 0.026, 0.126], 0.012)
  panel(root, f.dark, [0.514, 0.379, 0], [0.551, 0.018, 0.111], 0.009)
  for (const z of [-0.031, 0, 0.031]) {
    panel(root, f.seal, [0.562, 0.389, z], [0.14, 0.003, 0.014], 0)
    panel(root, f.light, [0.367, 0.393, z], [0.019, 0.007, 0.014], 0.002)
    panel(root, f.alloy, [0.406, 0.393, z], [0.035, 0.012, 0.021], 0.005)
  }
  panel(root, f.seal, [0.562, 0.389, 0], [0.019, 0.004, 0.067], 0)
  const lever = group(root, 'Gear selector')
  lever.position.set(0.562, 0.391, 0)
  lever.rotation.z = -0.19
  add(lever, 'Gear lever', new T.CylinderGeometry(0.009, 0.009, 0.124, 16), f.chrome, 0, 0.062, 0)
  add(lever, 'Shift knob', new T.SphereGeometry(0.033, 20, 14), f.trim, 0, 0.143, 0)
  const crown = group(lever, 'Manual • shift pattern')
  crown.position.y = 0.143
  crown.rotation.z = 1.138
  stud(crown, f.dark, [0.028, 0, 0], 0.023, 0.01, 24)
  readout(crown, pattern(), [0.0338, 0, 0], 0.042, 0.042)
  panel(root, f.leather, [0.957, 0.397, 0], [0.361, 0.092, 0.119], 0.03)
  for (const sign of [-1, 1]) {
    const z = 0.631 * sign
    panel(root, f.leather, [0.636, 0.432, z], [1.542, 0.415, 0.038], 0.017)
    panel(root, f.suede, [0.639, 0.574, z], [1.472, 0.11, 0.051], 0.022)
    panel(root, f.trim, [0.643, 0.508, z], [1.411, 0.01, 0.054], 0.004)
    panel(root, f.strap, [0.636, 0.644, z], [1.423, 0.006, 0.045], 0.003)
    panel(root, f.leather, [0.631, 0.689, z], [1.485, 0.078, 0.048], 0.018)
    panel(root, f.carbon, [0.26, 0.227, 0.346 * sign], [0.674, 0.015, 0.502], 0.006)
    for (let i = 0; i < 10; i++)
      panel(root, f.dark, [0.067 + 0.045 * i, 0.237, 0.346 * sign], [0.018, 0.009, 0.442], 0)
  }
  for (let i = -1; i <= 1; i++) {
    const pedal = group(root, 'Pedal • drilled alloy')
    pedal.position.set(0.097, 0.309, DRIVER + i * 0.114)
    pedal.rotation.z = 0.54
    panel(pedal, f.alloy, [0, 0, 0], [0.022, 0.116, 0.059], 0.008)
    for (let j = -2; j <= 2; j++)
      panel(pedal, f.dark, [0.012, 0.021 * j, 0], [0.003, 0.007, 0.046], 0)
  }
}
export function createCore(body: T.Group, finish: Finish) {
  const root = group(body, 'Twin Mill • cockpit')
  const f = controls(finish)
  panel(root, f.dark, [0.661, 0.209, 0], [1.589, 0.023, 1.307], 0.008)
  panel(root, f.dark, [1.411, 0.472, 0], [0.081, 0.534, 1.111], 0.03)
  panel(root, f.dark, [-0.111, 0.438, 0], [0.047, 0.449, 1.252], 0.022)
  for (const s of [-1, 1]) seat(root, f, s * DRIVER)
  const gauges = dashboard(root, f)
  steering(root, f)
  tunnel(root, f)
  let speed = 850,
    load = 0,
    boost = 0
  const update = () => {
    gauges[0].rev(speed / LIMIT)
    gauges[1].rev(speed / LIMIT)
    gauges[0].load(0.27 + (0.4 * speed) / LIMIT + 0.03 * load)
    gauges[1].load(0.9 * boost)
    f.light.emissiveIntensity = 0.24 + boost * 1.36 + Math.max(0, (speed - 5800) / 900)
  }
  function setRPM(rpm: number, pedal: number) {
    speed = clamp(rpm, 0, LIMIT)
    load = clamp(pedal)
    update()
  }
  function setBoost(value: number) {
    boost = clamp(value)
    update()
  }
  function setStyle(style: Style) {
    f.light.emissive.set(THEME[style])
    f.strap.color.set(THEME[style])
    f.trim.color.setHex({ plain: 0xc8c6bf, teku: 0xe7f5ff, metal: 0xbb8451 }[style])
    f.suede.color.setHex({ plain: 0x26252a, teku: 0x213957, metal: 0x3d3029 }[style])
    f.leather.color.setHex({ plain: 0x151317, teku: 0x101e35, metal: 0x191715 }[style])
    update()
  }
  setStyle('plain')
  return { setStyle, setRPM, setBoost }
}
