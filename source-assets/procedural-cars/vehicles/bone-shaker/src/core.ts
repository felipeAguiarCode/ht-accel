import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, type XYZ, add, tex, mat, V, clamp, PI, trace, oval } from './geometry'
import { group, label } from './surfaces'
import type { Style } from './car'

const DRIVER = 0.314
const TAU = 2 * PI
const START = PI * 0.757
const ARC = PI * 1.486
type Canvas = CanvasRenderingContext2D
const PALETTES = {
  plain: {
    seat: 0x804125,
    roll: 0xb86e3d,
    welt: 0xffcf95,
    metal: 0xe7e4dc,
    rim: 0x682808,
    light: 0xff852a,
  },
  maniacs: {
    seat: 0x241d1b,
    roll: 0x463936,
    welt: 0xff6416,
    metal: 0xebae67,
    rim: 0x25120b,
    light: 0xff5113,
  },
  teku: {
    seat: 0x111d30,
    roll: 0x1756be,
    welt: 0xe8f2ff,
    metal: 0xcaddeb,
    rim: 0x132459,
    light: 0x20b8ff,
  },
}

function block(g: T.Object3D, m: T.Material, p: XYZ, whd: XYZ, r = 0.004, seg = 1) {
  return add(
    g,
    'Cabin trim',
    r ? new RoundedBoxGeometry(...whd, seg, r) : new T.BoxGeometry(...whd),
    m,
    ...p,
  )
}

function disc(g: T.Object3D, m: T.Material, p: XYZ, r: number, d: number, n = 24) {
  const o = add(g, 'Machined cap', new T.CylinderGeometry(r, r, d, n), m, ...p)
  o.rotation.z = -PI / 2
  return o
}
function ring(g: T.Object3D, m: T.Material, p: XYZ, r: number, d: number, n = 48, radial = 7) {
  const o = add(g, 'Turned bezel', new T.TorusGeometry(r, d, radial, n), m, ...p)
  o.rotation.y = PI / 2
  return o
}
function badge(g: T.Object3D, m: T.Material, p: XYZ, w: number, h: number) {
  const o = add(g, 'Enamel emblem', new T.PlaneGeometry(w, h), m, ...p)
  o.rotation.y = PI / 2
  return o
}
function dot(c: Canvas, r: number, ink: string, w = 0, a = 0, b = TAU) {
  c.beginPath()
  c.arc(0, 0, r, a, b)
  if (w) {
    c.lineWidth = w
    c.strokeStyle = ink
    c.stroke()
  } else {
    c.fillStyle = ink
    c.fill()
  }
}

function skullMark(c: Canvas) {
  c.translate(192, 192)
  dot(c, 192, '#190e0d')
  dot(c, 172, '#ebc793', 7)
  dot(c, 159, '#9c2317')
  dot(c, 150, '#72100b')
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    c.rotate(0.57)
    c.lineWidth = 15
    c.strokeStyle = '#fbe8c7'
    c.beginPath()
    c.moveTo(-113, 0)
    c.lineTo(113, 0)
    c.stroke()
    for (const d of [-1, 1]) {
      c.fillStyle = '#fbe8c7'
      c.beginPath()
      c.arc(114, d * 8, 10, 0, TAU)
      c.fill()
    }
    c.restore()
  }
  c.fillStyle = '#fff5d4'
  c.lineWidth = 9
  c.strokeStyle = '#160f0e'
  const bone = new Path2D(
    'M -51 49 C -90 41 -84 32 -83 11 C -110 -80 -67 -104 0 -107 C 67 -104 110 -80 83 11 C 84 32 90 41 51 49 L 46 89 Q 0 98 -46 89 Z',
  )
  c.stroke(bone)
  c.fill(bone)
  c.fillStyle = '#110909'
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    c.fill(
      new Path2D(
        'M 9 -13 Q 21 -13 66 -31 C 87 23 19 46 9 -13 M 0 24 L 12 52 L 0 45 Z M 19 95 L 24 61 L 28 94 Z M -3 95 L 0 62 L 3 95 Z',
      ),
    )
    c.restore()
  }
}
function wingedBadge(c: Canvas) {
  c.translate(384, 96)
  c.fillStyle = '#ffebbe'
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    for (let j = 0; j < 3; j++) {
      c.save()
      c.translate(110, j * 32 - 50)
      c.scale(1 - 0.25 * j, 1)
      c.fill(new Path2D('M0 0 L265 -18 L220 8 L0 22 Z'))
      c.restore()
    }
    c.restore()
  }
  c.transform(1, 0, -0.18, 1, 0, 0)
  c.font = 'bold 146px serif'
  c.textAlign = 'center'
  c.fillText('V8', 0, 53)
}
function dashScript(c: Canvas) {
  c.translate(512, 90)
  c.scale(0.91, 1)
  c.transform(1, 0, -0.19, 1, 0, 0)
  c.font = 'bold italic 129px serif'
  c.textAlign = 'center'
  c.fillStyle = '#fff7de'
  c.fillText('Bone Shaker', 12, 28)
  c.fill(new Path2D('M -484 50 L 458 41 L 449 49 L -496 62 Z'))
}
function cabinFinish(f: Finish) {
  const seat = mat(0x804125, 0.04, 0.49),
    roll = mat(0xb86e3d, 0.035, 0.48),
    welt = mat(0xffce8c, 0.18, 0.42)
  const metal = mat(0xe7e4dc, 0.88, 0.23),
    satin = mat(0x858689, 0.65, 0.37)
  const rim = mat(0x51210a, 0.13, 0.185)
  const bone = mat(0xffedbe, 0.24, 0.28)
  const red = mat(0xb31309, 0.39, 0.25)
  const button = mat(0x9e1003, 0.32, 0.197)
  const jewel = mat(0x571913, 0.38, 0.21)
  const shiftLight = mat(0x44110c, 0.11, 0.21)
  shiftLight.emissive.setHex(0xff2510)
  const logo = label('Skull • cloisonné', 384, 384, skullMark)
  const wings = label('V8 • machine embroidery', 768, 192, wingedBadge)
  const script = label('Glovebox • lettering', 1024, 180, dashScript)
  for (const [name, m] of Object.entries({
    seat,
    roll,
    welt,
    metal,
    satin,
    rim,
    bone,
    red,
    button,
    jewel,
    shiftLight,
  })) {
    m.name = 'Hot rod • ' + name
  }
  return {
    ...f,
    seat,
    roll,
    welt,
    metal,
    satin,
    rim,
    bone,
    red,
    button,
    jewel,
    shiftLight,
    logo,
    wings,
    script,
  }
}
type Parts = ReturnType<typeof cabinFinish>

function seat(root: T.Group, f: Parts, z: number) {
  const g = group(root, 'Tuck & roll • bucket seat')
  g.position.set(0.423, 0.312, z)
  for (const d of [-1, 1]) {
    block(g, f.dark, [0, 0.022, 0.167 * d], [0.511, 0.043, 0.051], 0.008)
    block(g, f.satin, [0.008, 0.062, 0.167 * d], [0.472, 0.043, 0.041], 0.005)
    for (const x of [-0.234, 0.234]) {
      add(
        g,
        'Rail anchor',
        new T.CylinderGeometry(0.011, 0.011, 0.017, 6),
        f.metal,
        x,
        0.043,
        0.166 * d,
      )
    }
  }
  block(g, f.seat, [0, 0.116, 0], [0.51, 0.115, 0.472], 0.041, 2)
  for (let k = -4; k <= 4; k++) {
    block(g, f.roll, [0, 0.181, 0.036 * k], [0.489, 0.071, 0.0364], 0.017).rotation.z = -0.047
  }
  for (const d of [-1, 1]) {
    block(g, f.seat, [0.005, 0.188, 0.197 * d], [0.496, 0.133, 0.09], 0.043, 2).rotation.z =
      0.013
    const points: XYZ[] = [
      [-0.243, 0.158, 0.186],
      [-0.239, 0.222, 0.186],
      [-0.208, 0.253, 0.186],
      [0.06, 0.254, 0.186],
      [0.184, 0.248, 0.186],
    ]
    trace(
      g,
      'Cushion piping',
      f.welt,
      0.0028,
      points.map(([x, y, w]) => V(x, y, w * d)),
      6,
      false,
      18,
    )
    const pivot = group(g, 'Tilt release')
    pivot.position.set(0.209, 0.166, 0.237 * d)
    pivot.rotation.y = -d * PI * 0.5
    disc(pivot, f.dark, [0, 0, 0], 0.056, 0.024)
    disc(pivot, f.metal, [0.014, 0, 0], 0.049, 0.016)
    disc(pivot, f.seal, [0.023, 0, 0], 0.028, 0.007)
    disc(pivot, f.metal, [0.029, 0, 0], 0.016, 0.008, 6)
    block(pivot, f.satin, [0, 0.058, 0], [0.021, 0.115, 0.077], 0.009)
  }
  const back = group(g, 'Leather backrest')
  back.position.set(0.201, 0.178, 0)
  back.rotation.z = -0.176
  block(back, f.seat, [0.023, 0.253, 0], [0.115, 0.569, 0.438], 0.053, 2)
  for (let k = -4; k <= 4; k++) {
    block(back, f.roll, [-0.045, 0.243, k * 0.036], [0.067, 0.416, 0.0361], 0.018)
  }
  for (const s of [-1, 1]) {
    block(back, f.seat, [-0.048, 0.246, 0.189 * s], [0.15, 0.498, 0.095], 0.046, 2).rotation.z =
      -0.052
    const side: XYZ[] = [
      [-0.091, 0.027, 0.176],
      [-0.124, 0.078, 0.176],
      [-0.12, 0.366, 0.176],
      [-0.112, 0.445, 0.176],
      [-0.101, 0.48, 0.176],
      [-0.069, 0.5, 0.176],
    ]
    trace(
      back,
      'Backrest piping',
      f.welt,
      0.0028,
      side.map(([x, y, w]) => V(x, y, w * s)),
      6,
      false,
      19,
    )
    block(back, f.seat, [-0.021, 0.477, 0.16 * s], [0.106, 0.113, 0.123], 0.046, 2)
    add(
      back,
      'Headrest post',
      new T.CylinderGeometry(0.011, 0.011, 0.122, 12),
      f.chrome,
      0,
      0.557,
      s * 0.076,
    )
    add(
      back,
      'Escutcheon',
      new T.CylinderGeometry(0.018, 0.022, 0.013, 16),
      f.seal,
      0,
      0.537,
      s * 0.076,
    )
  }
  block(back, f.seat, [-0.03, 0.493, 0], [0.093, 0.106, 0.382], 0.042, 2)
  badge(back, f.wings, [-0.077, 0.49, 0], 0.17, 0.043).rotation.y = -PI / 2
  block(back, f.seat, [0, 0.66, 0], [0.133, 0.182, 0.32], 0.05, 2)
  block(back, f.roll, [-0.039, 0.661, 0], [0.077, 0.151, 0.282], 0.037, 2)
  const outline: XYZ[] = []
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++) {
      const angle = ((i + j * 0.25) * PI) / 2
      outline.push([
        -0.075,
        0.661 + (0.038 * (i < 2 ? 1 : -1) + 0.028 * Math.sin(angle)),
        0.104 * (i === 0 || i === 3 ? 1 : -1) + 0.028 * Math.cos(angle),
      ])
    }
  trace(
    back,
    'Headrest seam',
    f.welt,
    0.0022,
    outline.map((p) => V(...p)),
    6,
    true,
    36,
  )
  badge(back, f.logo, [-0.078, 0.663, 0], 0.093, 0.093).rotation.y = -PI / 2
  const clasp = group(g, 'Belt buckle')
  clasp.position.set(0.12, 0.215, -0.23 * Math.sign(z))
  clasp.rotation.z = 0.26
  block(clasp, f.dark, [0, 0, 0], [0.061, 0.103, 0.026], 0.008)
  block(clasp, f.red, [0, 0.052, 0], [0.048, 0.014, 0.017], 0.005)
}
type Scale = {
  title: string
  unit: string
  count: number
  step: number
  redline?: number
}
function face(c: Canvas, scale: Scale) {
  c.translate(256, 256)
  const ink = '#fff4ce',
    red = '#ff4b26'
  const fg = c.createRadialGradient(0, 0, 17, 0, 0, 252)
  fg.addColorStop(0, '#302d2a')
  fg.addColorStop(0.54, '#161619')
  fg.addColorStop(1, '#090a0c')
  c.fillStyle = fg
  c.fillRect(-256, -256, 512, 512)
  dot(c, 221, '#b8ad8c', 3, START, START + ARC)
  dot(c, 235, '#6b664b', 1)
  if (scale.redline) dot(c, 222, red, 9, START + ARC * scale.redline, START + ARC)
  c.textAlign = 'center'
  for (let i = 0; i <= scale.count * 5; i++) {
    const p = i / (scale.count * 5),
      angle = START + p * ARC
    const major = i % 5 === 0
    c.fillStyle = p >= (scale.redline ?? 1.1) ? red : ink
    c.save()
    c.rotate(angle)
    c.fillRect(219, major ? -3.8 : -1.6, major ? -32 : -14, major ? 7.6 : 3.2)
    c.restore()
    if (major) {
      const txt = String((i / 5) * scale.step)
      c.font = 'bold ' + (scale.step === 1 ? 44 : 36) + 'px sans-serif'
      c.fillText(txt, 150 * Math.cos(angle), 150 * Math.sin(angle) + 11)
    }
  }
  c.fillStyle = ink
  c.font = 'italic bold 27px serif'
  c.fillText('V8', 0, -60)
  c.font = 'bold 31px sans-serif'
  c.fillText(scale.title, 0, 86)
  c.fillStyle = '#efb067'
  c.font = 'bold 23px monospace'
  c.fillText(scale.unit, 0, 119)
  for (const d of [-1, 1]) {
    c.save()
    c.translate(d * 48, 167)
    dot(c, 9, '#635e54')
    c.rotate(d * 0.51)
    c.fillStyle = '#0c0b0c'
    c.fillRect(-7, -1.8, 14, 3.6)
    c.restore()
  }
}

function gauge(root: T.Group, f: Parts, z: number, r: number, scale: Scale) {
  const pod = group(root, scale.title + ' • instrument')
  pod.position.set(0.015, 0, z)
  const faceMat = mat(0x090909, 0.1, 0.39)
  faceMat.name = 'Dial • ' + scale.title
  faceMat.emissive.setHex(0xffffff)
  faceMat.emissiveIntensity = 1.04
  faceMat.emissiveMap = tex(512, 512, (c) => face(c, scale))
  disc(pod, f.metal, [-0.008, 0, 0], r * 1.119, 0.019, 48)
  disc(pod, f.seal, [0.004, 0, 0], r * 1.035, 0.009, 48)
  ring(pod, f.metal, [0.009, 0, 0], r * 1.067, 0.076 * r)
  ring(pod, f.chrome, [0.01, 0, 0], r * 1.012, 0.026 * r)
  add(pod, 'Printed dial', new T.CircleGeometry(r, 64), faceMat, 0.009, 0, 0).rotation.y =
    PI / 2
  const needle = group(pod, scale.title + ' • pointer', true)
  needle.position.x = 0.011
  const blade = new T.Shape()
  blade.moveTo(-0.043 * r, -0.22 * r)
  blade.lineTo(0.043 * r, -0.22 * r)
  blade.lineTo(0.016 * r, 0.848 * r)
  blade.lineTo(-0.016 * r, 0.848 * r)
  blade.closePath()
  add(needle, 'Needle', new T.ShapeGeometry(blade), f.red).rotation.y = PI / 2
  disc(pod, f.metal, [0.012, 0, 0], 0.107 * r, 0.003)
  disc(pod, f.dark, [0.014, 0, 0], 0.082 * r, 0.003)
  disc(pod, f.chrome, [0.0154, 0, 0], 0.04 * r, 0.0015)
  return (position: number) => {
    needle.rotation.x = -PI / 2 - START - ARC * clamp(position)
  }
}

function gauges(root: T.Group, f: Parts) {
  const g = group(root, 'Brushed aluminium panel')
  g.position.set(-0.129, 0.868, 0.314)
  g.rotation.z = 0.243
  block(g, f.metal, [-0.023, 0, 0], [0.056, 0.176, 0.432], 0.027, 2)
  block(g, f.seal, [0.0025, 0, 0], [0.014, 0.164, 0.419], 0.007)
  for (const d of [-1, 1])
    for (const e of [-1, 1]) {
      disc(g, f.metal, [0.011, 0.065 * d, 0.191 * e], 0.005, 0.004, 6)
      disc(g, f.seal, [0.013, 0.065 * d, 0.191 * e], 0.0026, 0.0015, 6)
    }
  const speed = gauge(g, f, 0.124, 0.047, { title: 'SPEED', unit: 'km/h', step: 40, count: 6 })
  const tach = gauge(g, f, 0, 0.065, {
    title: 'RPM',
    unit: '× 1000',
    count: 8,
    step: 1,
    redline: 7 / 8,
  })
  const boost = gauge(g, f, -0.124, 0.047, {
    title: 'BOOST',
    unit: 'psi',
    step: 5,
    count: 5,
    redline: 0.92,
  })
  speed(0)
  for (const d of [-1, 1]) {
    disc(g, f.metal, [0.015, 0.053, 0.079 * d], 0.011, 0.01)
    disc(g, d > 0 ? f.shiftLight : f.jewel, [0.021, 0.053, 0.079 * d], 0.0075, 0.006)
  }
  const pods = group(root, 'Auxiliary gauges')
  pods.position.set(-0.138, 0.873, -0.057)
  pods.rotation.z = 0.214
  block(pods, f.dark, [-0.018, 0, 0], [0.054, 0.113, 0.291], 0.021)
  const oil = gauge(pods, f, 0.091, 0.035, { title: 'OIL', unit: 'psi', step: 20, count: 5 })
  const temp = gauge(pods, f, 0, 0.035, {
    title: 'H₂O',
    unit: '°C',
    step: 30,
    count: 4,
    redline: 0.86,
  })
  const fuel = gauge(pods, f, -0.091, 0.035, { title: 'FUEL', unit: '%', step: 20, count: 5 })
  fuel(0.74)
  return { tach, boost, oil, temp }
}

function steering(root: T.Group, f: Parts) {
  const wheel = group(root, 'Three-spoke steering')
  wheel.position.set(0.075, 0.873, DRIVER)
  wheel.rotation.z = 0.529
  disc(wheel, f.dark, [-0.16, 0, 0], 0.024, 0.31)
  disc(wheel, f.satin, [-0.083, 0, 0], 0.031, 0.148)
  for (const x of [-0.136, -0.1, -0.066, -0.039]) disc(wheel, f.chrome, [x, 0, 0], 0.032, 0.006)
  ring(wheel, f.rim, [0, 0, 0], 0.169, 0.0158, 96, 12)
  ring(wheel, f.metal, [0.006, 0, 0], 0.1546, 0.0022, 88)
  ring(wheel, f.metal, [0, 0, 0], 0.18455, 0.0015, 88)
  for (let j = 0; j < 22; j++) {
    const a = ((j + 0.5) * TAU) / 22
    disc(wheel, f.metal, [0.015, 0.169 * Math.cos(a), 0.169 * Math.sin(a)], 0.00225, 0.0028, 9)
  }
  for (const a of [PI, 0.574 * PI, -0.574 * PI]) {
    const spoke = group(wheel, 'Drilled spoke')
    spoke.rotation.x = a
    const part = group(spoke, 'Polished rib')
    part.rotation.set(0.15, PI / 2, 0, 'YXZ')
    part.position.x = -0.025
    const shape = new T.Shape()
    shape.moveTo(-0.024, 0.02)
    shape.quadraticCurveTo(-0.008, 0.101, -0.014, 0.139)
    shape.lineTo(-0.025, 0.168)
    shape.lineTo(0.025, 0.168)
    shape.lineTo(0.014, 0.139)
    shape.quadraticCurveTo(0.008, 0.101, 0.024, 0.02)
    shape.closePath()
    for (let k = 0; k < 4; k++) {
      const hole = new T.Path()
      hole.absarc(0, 0.058 + k * 0.026, 0.0095 - k * 0.001, 0, TAU, true)
      shape.holes.push(hole)
    }
    add(
      part,
      'Through-drilled alloy',
      new T.ExtrudeGeometry(shape, {
        depth: 0.004,
        bevelEnabled: true,
        bevelSize: 0.0006,
        bevelThickness: 0.0007,
        bevelSegments: 1,
        curveSegments: 7,
      }),
      f.metal,
    )
  }
  disc(wheel, f.metal, [-0.017, 0, 0], 0.042, 0.021, 42)
  disc(wheel, f.seal, [-0.003, 0, 0], 0.04, 0.01, 42)
  ring(wheel, f.metal, [0.003, 0, 0], 0.031, 0.0027)
  badge(wheel, f.logo, [0.005, 0, 0], 0.057, 0.057)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    disc(wheel, f.metal, [0.002, 0.036 * Math.cos(a), 0.036 * Math.sin(a)], 0.0028, 0.004, 6)
  }
  trace(
    wheel,
    'Indicator stalk',
    f.metal,
    0.004,
    [V(-0.073, 0.013, 0.02), V(-0.088, 0.033, 0.113), V(-0.067, 0.036, 0.184)],
    8,
    false,
    14,
  )
  oval(wheel, 'Bakelite tip', f.rim, V(-0.067, 0.036, 0.18), 0.012, 0.012, 0.031, 14)
}

function dashboard(root: T.Group, f: Parts) {
  block(root, f.paint, [-0.242, 0.828, 0], [0.214, 0.242, 1.22], 0.046, 2)
  block(root, f.seat, [-0.243, 0.955, 0], [0.204, 0.044, 1.207], 0.019, 2)
  block(root, f.welt, [-0.141, 0.952, 0], [0.005, 0.004, 1.171], 0.002)
  block(root, f.metal, [-0.14, 0.752, 0], [0.015, 0.011, 1.168], 0.005)
  for (const s of [-1, 1]) {
    block(root, f.seal, [-0.251, 0.977, s * 0.283], [0.056, 0.004, 0.371], 0.002)
    for (let j = -2; j <= 2; j++)
      block(root, f.satin, [-0.251 + 0.01 * j, 0.98, s * 0.283], [0.003, 0.004, 0.363], 0.001)
  }
  block(root, f.dark, [-0.14, 0.859, -0.403], [0.024, 0.164, 0.355], 0.012)
  block(root, f.paint, [-0.133, 0.859, -0.403], [0.014, 0.156, 0.348], 0.007)
  badge(root, f.script, [-0.124, 0.883, -0.402], 0.273, 0.048)
  for (let i = 0; i < 3; i++) {
    block(
      root,
      f.metal,
      [-0.125, 0.806 + 0.011 * i, -0.406],
      [0.005, 0.005, 0.308 - i * 0.014],
      0.002,
    )
  }
  for (const z of [0.57, -0.072]) {
    disc(root, f.metal, [-0.132, 0.783, z], 0.032, 0.023)
    disc(root, f.dark, [-0.118, 0.783, z], 0.028, 0.012)
    disc(root, f.button, [-0.11, 0.783, z], 0.021, 0.009)
    ring(root, f.metal, [-0.105, 0.783, z], 0.018, 0.0011, 24)
    if (z < 0) badge(root, f.logo, [-0.105, 0.783, z], 0.033, 0.033)
  }
  for (let j = 0; j < 4; j++) {
    const z = 0.049 - 0.059 * j
    if (j === 2) continue
    disc(root, f.dark, [-0.128, 0.779, z], 0.018, 0.02)
    disc(root, f.metal, [-0.117, 0.779, z], 0.014, 0.009, 6)
    disc(root, f.chrome, [-0.098, 0.779, z], 0.005, 0.039)
    disc(root, f.bone, [-0.081, 0.779, z], 0.012, 0.015)
  }
  for (let k = 0; k < 3; k++) {
    const pedal = group(root, ['Clutch', 'Brake', 'Accelerator'][k])
    pedal.position.set(k === 2 ? -0.24 : -0.228, 0.465, 0.323 + 0.117 * (1 - k))
    pedal.rotation.z = 0.242
    block(pedal, f.satin, [-0.028, 0.125, 0], [0.023, 0.298, 0.024], 0.006)
    block(pedal, f.metal, [0, 0, 0], [0.036, 0.12, 0.071], 0.009)
    for (let j = -2; j <= 2; j++)
      block(pedal, f.seal, [0.019, 0.02 * j, 0], [0.006, 0.009, 0.063], 0.002)
  }
  return gauges(root, f)
}
function shifter(root: T.Group, f: Parts) {
  block(root, f.dark, [0.213, 0.367, 0], [1.116, 0.11, 0.124], 0.038)
  block(root, f.metal, [0.017, 0.418, 0], [0.26, 0.014, 0.128], 0.007)
  block(root, f.seal, [0.017, 0.425, 0], [0.25, 0.006, 0.118], 0.003)
  for (const s of [-1, 1])
    for (const d of [-1, 1]) {
      add(
        root,
        'Fastener',
        new T.CylinderGeometry(0.005, 0.005, 0.007, 6),
        f.chrome,
        0.017 + 0.106 * s,
        0.429,
        0.047 * d,
      )
    }
  for (let i = 0; i < 5; i++) {
    const r = 0.057 - 0.008 * i
    add(
      root,
      'Bellows',
      new T.CylinderGeometry(r - 0.009, r, 0.017, 24),
      f.seal,
      0.051,
      0.434 + i * 0.015,
      0,
    ).scale.x = 1.173
    add(
      root,
      'Gaiter bead',
      new T.CylinderGeometry(r, r, 0.004, 24),
      i ? f.dark : f.metal,
      0.051,
      0.428 + i * 0.015,
      0,
    ).scale.x = 1.173
  }
  trace(
    root,
    'Gear lever',
    f.metal,
    0.011,
    [V(0.051, 0.48, 0), V(0.049, 0.58, 0), V(0.098, 0.674, 0), V(0.139, 0.76, 0)],
    13,
    false,
    16,
  )
  const skull = group(root, 'Skull • shift knob')
  skull.position.set(0.134, 0.757, 0)
  skull.rotation.z = 0.255
  oval(skull, 'Cranium', f.bone, V(-0.008, 0.01, 0), 0.044, 0.045, 0.045, 24)
  block(skull, f.bone, [0.019, -0.003, 0], [0.037, 0.049, 0.069], 0.015, 2)
  block(skull, f.dark, [0.022, -0.029, 0], [0.025, 0.021, 0.046], 0.009)
  block(skull, f.bone, [0.024, -0.041, 0], [0.021, 0.017, 0.048], 0.008)
  for (const d of [-1, 1]) {
    oval(skull, 'Cheekbone', f.bone, V(0.025, -0.011, 0.028 * d), 0.013, 0.012, 0.012, 14)
    oval(
      skull,
      'Eye socket',
      f.seal,
      V(0.036, 0.007, 0.018 * d),
      0.006,
      0.01,
      0.013,
      20,
    ).rotation.x = -0.287 * d
    oval(skull, 'Eye', f.jewel, V(0.041, 0.006, 0.017 * d), 0.003, 0.004, 0.004, 12)
    oval(
      skull,
      'Nose',
      f.seal,
      V(0.038, -0.01, 0.003 * d),
      0.003,
      0.006,
      0.0028,
      12,
    ).rotation.x = 0.33 * d
    for (let i = 0; i < 3; i++) {
      block(
        skull,
        f.bone,
        [0.035 - 0.001 * i, -0.026, d * (0.0036 + 0.0076 * i)],
        [0.01, 0.015, 0.00695],
        0.002,
      )
    }
  }
  block(root, f.seat, [0.439, 0.45, 0], [0.37, 0.104, 0.121], 0.036, 2)
}

export function createCore(body: T.Group, finish: Finish) {
  const root = group(body, 'Bone Shaker • cockpit')
  const f = cabinFinish(finish)
  for (const s of [-1, 1]) {
    seat(root, f, s * DRIVER)
    block(root, f.seal, [-0.068, 0.32, s * 0.327], [0.55, 0.014, 0.491], 0.006)
    for (let j = 0; j < 12; j++)
      block(root, f.dark, [-0.312 + j * 0.039, 0.33, s * 0.327], [0.019, 0.01, 0.462], 0.004)
  }
  steering(root, f)
  shifter(root, f)
  const dials = dashboard(root, f)
  let boost = 0
  function setStyle(style: Style) {
    const p = PALETTES[style]
    for (const key of ['seat', 'roll', 'welt', 'rim', 'metal'] as const)
      f[key].color.setHex(p[key])
    f.script.color.setHex(style === 'teku' ? 0x0847ac : 0xfff5e8)
    f.jewel.emissive.setHex(p.light)
    f.red.emissive.setHex(0xf22809)
    f.red.emissiveIntensity = 0.68
    setBoost(boost)
  }
  function setRPM(current: number, pedal: number) {
    const speed = clamp(current / 7200)
    dials.tach(current / 8000)
    dials.oil(0.24 + 0.33 * speed + 0.12 * clamp(pedal))
    dials.temp(0.724 + speed * 0.025)
    f.shiftLight.emissiveIntensity = current >= 6700 ? 3 : 0.024
  }
  function setBoost(level: number) {
    boost = clamp(level)
    dials.boost(0.92 * boost)
    f.jewel.emissiveIntensity = 0.48 + boost * 1.78
  }
  setStyle('plain')
  setRPM(850, 0)
  return { setStyle, setBoost, setRPM }
}
