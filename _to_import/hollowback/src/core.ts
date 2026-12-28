import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, type XYZ, add, patch, tex, mat, V, clamp, PI, trace } from './geometry'
import { group } from './surfaces'
import type { Style } from './car'

type Canvas = CanvasRenderingContext2D
const THEME = { plain: '#ff442d', pulse: '#ff8c21', rally: '#ff2430' }
const INK = '#f4f8ff',
  DIM = '#8fa5bc',
  RED = '#ff3b36'
const TAU = PI * 2
const LIMIT = 8000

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

function crest(c: Canvas, x: number, y: number, r: number, base: string, ink: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  arc(c, 0, 0, 1, base)
  arc(c, 0, 0, 0.94, ink, 0.052, 0.21, TAU - 0.21)

  c.scale(0.0061, 0.0061)
  c.translate(-128, -92)
  c.fillStyle = ink
  c.fill(
    new Path2D(
      'M10 164L39 85L33 18L68 42H107L128 15L151 42H189L223 18L217 85L246 164H191L180 77H167L174 160H143L140 77H116L113 160H82L89 77H76L65 164Z',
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
function display(name: string, w: number, h: number) {
  const m = mat(0x101522, 0.05, 0.36)
  m.name = name
  const map = tex(w, h, () => {})
  m.emissiveMap = map
  m.emissive.setHex(0xffffff)
  m.emissiveIntensity = 1.02
  const c = (map.image as HTMLCanvasElement).getContext('2d')!
  return { m, c, map }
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
  const logo = mat(0xeeeeee, 0.35, 0.4)
  logo.map = tex(256, 256, (c) => crest(c, 128, 128, 122, '#14182a', INK))
  logo.alphaTest = 0.41
  const embroidery = mat(0xffffff, 0.01, 0.75)
  embroidery.alphaTest = 0.3

  embroidery.map = tex(512, 128, () => {})
  // Leather punch marks and a reflected lip across each edge.
  suede.map = tex(512, 128, (c) => {
    c.fillStyle = '#e0e0e0'
    c.fillRect(0, 0, 512, 128)
    for (let row = -1; row < 10; row++)
      for (let i = -1; i <= 32; i++) {
        const x = (i + (row % 2) * 0.5) * 16
        const y = 8 + row * 13
        arc(c, x, y + 1.5, 3.8, '#fafafa')
        arc(c, x, y, 3.5, '#2d2a2f')
      }
  })
  suede.bumpMap = suede.map
  suede.bumpScale = 0.00032
  const script = mat(0xffffff, 0.26, 0.36)
  script.alphaTest = 0.38
  script.map = tex(768, 156, (c) => {
    c.fillStyle = '#fff'
    c.font = 'italic 1000 122px Arial'
    c.textAlign = 'center'
    c.translate(382, 125)
    c.scale(714 / c.measureText('HOLLOWBACK').width, 1)
    c.fillText('HOLLOWBACK', 0, 0)
    c.fillRect(-c.measureText('HOLLOWBACK').width / 2, 11, c.measureText('HOLLOWBACK').width, 5)
  })
  for (const [key, m] of Object.entries({
    suede,
    leather,
    alloy,
    light,
    strap,
    red,
    logo,
    embroidery,
    script,
  }))
    m.name = 'Metal Maniacs • ' + key
  return { ...f, suede, leather, alloy, light, strap, red, logo, embroidery, script }
}
type FinishSet = ReturnType<typeof controls>

function seat(root: T.Group, f: FinishSet, z: number) {
  const frame = group(root, 'Metal Maniacs • bucket')
  frame.position.set(0.098, 0.047, z)
  frame.scale.set(1, 1.097, 1)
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
  rack.rotation.z = -0.32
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
    'Metal Maniacs • headrest',
    new T.PlaneGeometry(0.067, 0.067),
    f.logo,
    -0.091,
    0.664,
    0,
  ).rotation.y = -PI / 2

  add(
    rack,
    'Headrest • embroidery',
    new T.PlaneGeometry(0.149, 0.024),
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
      panel(rack, f.alloy, [-0.18, 0.436 + j * 0.013, 0.235 * s], [0.009, 0.007, 0.064], 0.002)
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

const DRIVER = 0.407
const WARN = 7050
const DIALS = [
  { x: 224, r: 165, mark: 'THROTTLE', divisions: 4 },
  { x: 660, r: 207, mark: 'RPM × 1000', divisions: 8 },
  { x: 1096, r: 165, mark: 'BOOST', divisions: 4 },
] as const
const clock = (value: number) => PI * (0.786 + 1.428 * value)

// Cache the silk-screened dial faces. Only needles and counters move at runtime.
function instrumentFaces() {
  const plate = document.createElement('canvas')
  plate.width = 1320
  plate.height = 448
  const c = plate.getContext('2d')!
  const satin = c.createLinearGradient(0, 0, 0, 448)
  satin.addColorStop(0, '#0d0e12')
  satin.addColorStop(0.48, '#232428')
  satin.addColorStop(1, '#09090b')
  c.fillStyle = satin
  c.fillRect(0, 0, 1320, 448)
  for (let y = 1; y < 448; y += 4) {
    c.fillStyle = '#0d0e1160'
    c.fillRect(0, y, 1320, 1)
  }
  DIALS.forEach(({ x, r, mark, divisions }, i) => {
    const tach = i === 1
    c.save()
    c.translate(x, 224)
    arc(c, 0, 0, r + 1, '#070708')
    arc(c, 0, 0, r - 7, DIM, 3)
    arc(c, 0, 0, r - 13, '#101015')
    arc(c, 0, 0, r - 20, INK, 2, clock(0), clock(1))
    if (tach) arc(c, 0, 0, r - 20, RED, 11, clock(WARN / LIMIT), clock(1))
    const count = divisions * 5
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        major = j % 5 === 0,
        a = clock(t)
      const ink = tach && t >= 0.875 ? RED : INK
      c.save()
      c.rotate(a)
      c.fillStyle = ink
      c.fillRect(r - 20, major ? -3 : -1.5, major ? -22 : -10, major ? 6 : 3)
      c.restore()
      if (major) {
        const p = r - (tach ? 66 : 67)
        text(
          c,
          p * Math.cos(a),
          p * Math.sin(a) + (tach ? 14 : 10),
          String(t * (tach ? 8 : 100)),
          tach ? 45 : 32,
          ink,
        )
      }
    }
    text(c, 0, -(tach ? 57 : 37), mark, tach ? 23 : 20, DIM)
    c.fillStyle = '#2b2c32'
    c.fillRect(-62, tach ? 65 : 79, 124, tach ? 58 : 45)
    c.fillStyle = '#030306'
    c.fillRect(-60, tach ? 67 : 81, 120, tach ? 54 : 41)
    if (tach) text(c, 0, 157, '431 CU IN', 24, INK)
    c.restore()
  })
  return plate
}
function instruments(
  c: Canvas,
  plate: HTMLCanvasElement,
  tint: string,
  rpm: number,
  load: number,
  boost: number,
) {
  c.drawImage(plate, 0, 0)
  const levels = [load, rpm / LIMIT, boost]
  DIALS.forEach(({ x, r }, i) => {
    const tach = i === 1,
      value = levels[i],
      warn = tach && rpm >= WARN
    c.save()
    c.translate(x, 224)
    const ink = warn ? RED : tint
    text(
      c,
      0,
      tach ? 108 : 112,
      tach ? String(rpm).padStart(4, '0') : Math.round(value * 100) + '%',
      tach ? 42 : 31,
      warn ? RED : INK,
    )
    c.rotate(clock(value))
    c.beginPath()
    c.moveTo(-33, -7)
    c.lineTo(r - 18, -2)
    c.lineTo(r - 18, 2)
    c.lineTo(-33, 7)
    c.closePath()
    c.strokeStyle = '#0000009c'
    c.lineWidth = 5
    c.stroke()
    c.fillStyle = ink
    c.fill()
    c.fillStyle = '#fff3c0'
    c.fillRect(15, -1.5, r - 36, 2.5)
    arc(c, 0, 0, 17, '#000')
    arc(c, 0, 0, 15, '#bcc9d3', 4)
    arc(c, 0, 0, 9, '#303138')
    c.restore()
  })
  crest(c, 421, 82, 34, '#000', INK)
  text(c, 899, 93, 'V8', 38, INK)
  for (const x of [421, 899]) {
    c.fillStyle = tint
    c.fillRect(x - 25, 127, 50, 5)
  }
  text(c, 415, 375, '6MT', 26, DIM)
  text(c, 904, 381, 'N', 40, INK)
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
  m.name = 'Metal Maniacs • manual'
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
function steering(root: T.Group, f: FinishSet) {
  const g = group(root, 'Metal Maniacs • tiller')
  g.position.set(-0.165, 0.608, DRIVER)
  g.rotation.z = 0.401
  stud(g, f.leather, [-0.216, 0, 0], 0.047, 0.43, 24)
  stud(g, f.alloy, [-0.108, 0, 0], 0.043, 0.124, 24)
  for (let i = 0; i < 6; i++) stud(g, f.dark, [-0.082 + 0.012 * i, 0, 0], 0.051, 0.009, 24)
  for (const direction of [-1, 1]) {
    const spoke = group(g, 'Drilled alloy spoke')
    spoke.rotation.x = -direction * 0.09
    panel(spoke, f.chrome, [0.001, 0, 0.102 * direction], [0.013, 0.048, 0.13], 0.006)
    panel(spoke, f.alloy, [0.009, 0, 0.102 * direction], [0.005, 0.042, 0.126], 0.004)
    for (let j = 0; j < 3; j++) {
      const z = direction * (0.08 + 0.024 * j)
      const r = 0.01 - 0.001 * j
      dial(spoke, f.chrome, [0.012, 0, z], r, 0.0015)
      stud(spoke, f.seal, [0.011, 0, z], r - 0.001, 0.003)
    }
    // Wiper and turn-signal stalks.
    panel(
      g,
      f.leather,
      [-0.111, 0.043, 0.094 * direction],
      [0.017, 0.018, 0.134],
      0.006,
    ).rotation.x = -direction * 0.18
    panel(g, f.dark, [-0.093, 0.055, 0.174 * direction], [0.035, 0.034, 0.055], 0.011)
    panel(g, f.alloy, [-0.093, 0.055, 0.174 * direction], [0.036, 0.035, 0.005], 0.003)
  }
  const point = (t: number) => V(0.012 * Math.sin(t) ** 2, 0.157 * Math.cos(t), 0.166 * Math.sin(t))
  const contour = Array.from({ length: 64 }, (_, i) => point((i * TAU) / 64))
  trace(g, 'Leather wheel rim', f.leather, 0.0165, contour, 12, true, 80)
  for (const sign of [-1, 1]) {
    const strip = Array.from({ length: 15 }, (_, i) => point(sign * (0.89 + i * 0.098)))
    trace(g, 'Hand rest', f.suede, 0.021, strip, 12, false, 24)
    trace(
      g,
      'Stitching',
      f.strap,
      0.0018,
      strip.map((p) => p.clone().add(V(0.02, 0, -sign * 0.006))),
      6,
      false,
      28,
    )
    trace(
      g,
      'Thumb rest',
      f.leather,
      0.015,
      [V(0.007, 0.079, 0.139 * sign), V(0.018, 0.05, 0.126 * sign), V(0.017, 0.015, 0.134 * sign)],
      10,
      false,
      12,
    )
  }
  add(
    g,
    'Direction index',
    new T.CylinderGeometry(0.0174, 0.0174, 0.021, 28),
    f.strap,
    0,
    0.157,
    0,
  ).rotation.x = PI / 2
  for (const s of [-1, 1]) {
    for (const d of [0.024, 0.033]) {
      add(
        g,
        'Rally reference',
        new T.CylinderGeometry(0.0171, 0.0171, 0.004, 16),
        f.light,
        0,
        0.157,
        s * d,
      ).rotation.x = PI / 2
    }
  }
  panel(g, f.chrome, [0, -0.099, 0], [0.014, 0.114, 0.052], 0.006)
  panel(g, f.alloy, [0.008, -0.099, 0], [0.006, 0.114, 0.047], 0.005)
  for (let j = 0; j < 3; j++) {
    const y = -0.078 - j * 0.026
    dial(g, f.chrome, [0.012, y, 0], 0.009, 0.0013)
    stud(g, f.dark, [0.011, y, 0], 0.008, 0.003)
  }
  stud(g, f.dark, [0.006, 0, 0], 0.067, 0.041, 36)
  stud(g, f.alloy, [0.025, 0, 0], 0.063, 0.012, 36)
  stud(g, f.carbon, [0.033, 0, 0], 0.06, 0.014, 36)
  dial(g, f.chrome, [0.038, 0, 0], 0.043, 0.003)
  dial(g, f.light, [0.039, 0, 0], 0.041, 0.0017)
  readout(g, f.logo, [0.042, 0, 0], 0.075, 0.075)
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6
    stud(g, f.alloy, [0.042, 0.052 * Math.cos(a), 0.052 * Math.sin(a)], 0.004, 0.005, 6)
  }
}
function vent(parent: T.Group, f: FinishSet, p: XYZ, r: number) {
  const g = group(parent, 'Vent')
  g.position.set(...p)
  stud(g, f.dark, [-0.014, 0, 0], r, 0.043, 32)
  dial(g, f.alloy, [0.008, 0, 0], r, 0.005)
  dial(g, f.strap, [0.012, 0, 0], r * 0.874, 0.002)
  stud(g, f.seal, [0.009, 0, 0], r * 0.817, 0.008, 32)
  for (let i = -3; i <= 3; i++) {
    const y = r * 0.205 * i
    panel(g, f.dark, [0.016, y, 0], [0.007, 0.004, 2 * Math.sqrt((0.78 * r) ** 2 - y * y)], 0.001)
  }
  panel(g, f.alloy, [0.02, 0, 0], [0.012, 0.009, r * 0.678], 0.002)
}
function dashboard(root: T.Group, f: FinishSet) {
  panel(root, f.dark, [-0.627, 0.659, 0], [0.272, 0.359, 1.567], 0.057)
  panel(root, f.leather, [-0.62, 0.812, 0], [0.281, 0.073, 1.566], 0.03)
  panel(root, f.leather, [-0.572, 0.591, -0.437], [0.185, 0.178, 0.676], 0.026)
  panel(root, f.carbon, [-0.482, 0.744, -0.409], [0.057, 0.135, 0.633], 0.023)
  panel(root, f.alloy, [-0.475, 0.684, -0.429], [0.012, 0.009, 0.532], 0.003)
  panel(root, f.light, [-0.455, 0.709, -0.4], [0.004, 0.004, 0.437], 0.001)
  readout(root, f.script, [-0.451, 0.755, -0.395], 0.211, 0.043)
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const a = panel(
        root,
        k === 0 ? f.light : f.alloy,
        [-0.45, 0.762, -0.395 + s * (0.138 + 0.017 * k)],
        [0.009, 0.044, 0.008],
        0.002,
      )
      a.rotation.x = 0.354
    }
  }
  for (const z of [-0.708, 0.708]) vent(root, f, [-0.466, 0.749, z], 0.055)
  for (const sign of [-1, 1]) {
    const vent = group(root, 'Air diffuser')
    vent.position.set(-0.679, 0.848, 0.402 * sign)
    panel(vent, f.leather, [0, 0, 0], [0.048, 0.01, 0.324], 0.005)
    for (let j = -14; j <= 14; j++) {
      panel(vent, f.seal, [0, 0.005, j * 0.011], [0.033, 0.002, 0.006], 0)
    }
    panel(vent, f.alloy, [0.017, 0.006, 0], [0.002, 0.002, 0.295], 0)
  }
  for (let j = 0; j < 5; j++) {
    const w = 0.192 - 0.019 * j
    panel(root, f.alloy, [-0.477, 0.559 - 0.018 * j, -0.468], [0.012, 0.008, w], 0.002)
  }
  const console = group(root, 'Driver instruments')
  console.position.set(-0.472, 0.755, DRIVER)
  console.rotation.z = 0.31
  panel(console, f.carbon, [-0.057, 0.003, 0], [0.11, 0.214, 0.522], 0.025)
  panel(console, f.alloy, [0.001, 0, 0], [0.021, 0.183, 0.491], 0.008)
  panel(console, f.seal, [0.01, 0, 0], [0.014, 0.175, 0.482], 0.005)
  const main = display('Metal Maniacs • telemetry', 1320, 448)
  readout(console, main.m, [0.018, 0, 0], 0.469, 0.1591)

  for (const { x, r } of DIALS) {
    const z = ((660 - x) * 0.469) / 1320,
      radius = (r * 0.469) / 1320
    dial(console, f.seal, [0.018, 0, z], radius + 0.003, 0.005)
    dial(console, f.chrome, [0.022, 0, z], radius + 0.001, 0.0037)
    dial(console, f.alloy, [0.021, 0, z], radius - 0.002, 0.0012)
    stud(console, f.chrome, [0.021, 0, z], 0.006, 0.008)
    stud(console, f.dark, [0.025, 0, z], 0.0047, 0.003)
  }
  panel(console, f.alloy, [0.016, -0.084, 0], [0.016, 0.006, 0.456], 0.002)
  panel(console, f.leather, [-0.023, 0.103, 0], [0.116, 0.022, 0.526], 0.011)
  panel(console, f.seal, [0.019, 0.094, 0], [0.017, 0.022, 0.284], 0.006)
  const leds = Array.from({ length: 15 }, (_, i) => {
    const m = mat(0x22212a, 0.064, 0.222)
    m.name = 'Shift ' + (i + 1)
    panel(console, m, [0.029, 0.094, (i - 7) * 0.0175], [0.005, 0.008, 0.013], 0.002)
    return m
  })
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) stud(console, f.chrome, [0.02, s * 0.082, t * 0.238], 0.003, 0.002, 6)
  }
  const lower = group(root, 'Stage navigation')
  lower.position.set(-0.436, 0.632, 0)
  lower.rotation.z = 0.246
  lower.rotation.y = -0.096
  panel(lower, f.carbon, [-0.036, 0, 0], [0.134, 0.403, 0.288], 0.025)
  panel(lower, f.alloy, [0.027, 0.011, 0], [0.013, 0.181, 0.256], 0.006)
  panel(lower, f.seal, [0.035, 0.011, 0], [0.012, 0.174, 0.248], 0.005)
  const nav = display('Metal Maniacs • track', 640, 424)
  readout(lower, nav.m, [0.042, 0.011, 0], 0.235, 0.156)
  for (const t of [-1, 1]) vent(lower, f, [0.03, 0.151, t * 0.075], 0.043)
  for (let k = 0; k < 3; k++) {
    const z = (k - 1) * 0.081
    stud(lower, f.alloy, [0.032, -0.121, z], 0.034, 0.027)
    stud(lower, k === 2 ? f.red : f.light, [0.047, -0.121, z], 0.029, 0.018)
    stud(lower, f.dark, [0.058, -0.121, z], 0.026, 0.014)
    panel(lower, k === 2 ? f.strap : f.light, [0.066, -0.105, z], [0.003, 0.012, 0.003], 0.001)
  }
  for (let k = 0; k < 3; k++) {
    const pedal = group(root, ['Clutch', 'Brake', 'Throttle'][k])
    pedal.position.set(k === 2 ? -0.659 : -0.641, 0.319, 0.407 + 0.115 * (1 - k))
    pedal.rotation.z = 0.218
    panel(pedal, f.dark, [-0.032, 0.133, 0], [0.033, 0.258, 0.031], 0.007)
    panel(pedal, f.alloy, [0, 0, 0], [0.037, 0.121, 0.074], 0.009)
    for (let j = -2; j <= 2; j++)
      panel(pedal, f.seal, [0.02, j * 0.021, 0], [0.007, 0.008, 0.068], 0.002)
  }
  return { main, nav, leds }
}

function tunnel(root: T.Group, f: FinishSet) {
  panel(root, f.leather, [0.143, 0.301, 0], [1.183, 0.249, 0.218], 0.039)
  panel(root, f.carbon, [0.042, 0.424, 0], [0.836, 0.044, 0.217], 0.016)
  for (const s of [-1, 1]) {
    panel(root, f.alloy, [0.023, 0.426, 0.107 * s], [0.762, 0.023, 0.008], 0.004)
    panel(root, f.light, [0.033, 0.412, 0.109 * s], [0.693, 0.004, 0.005], 0.002)
  }
  panel(root, f.suede, [0.391, 0.452, 0], [0.341, 0.089, 0.21], 0.039)
  const selector = group(root, 'Transmission mode')
  selector.position.set(0.131, 0.448, -0.04)
  add(selector, 'Knurl ring', new T.CylinderGeometry(0.04, 0.044, 0.017, 32), f.alloy)
  add(selector, 'Mode lamp', new T.CylinderGeometry(0.038, 0.038, 0.005, 32), f.light, 0, 0.011, 0)
  add(
    selector,
    'Drive selector',
    new T.CylinderGeometry(0.036, 0.036, 0.022, 32),
    f.dark,
    0,
    0.02,
    0,
  )
  panel(selector, f.strap, [-0.021, 0.032, 0], [0.018, 0.002, 0.004], 0.001)
  for (const p of [-1, 1]) panel(selector, f.dark, [p * 0.066, 0, 0], [0.031, 0.018, 0.066], 0.004)
  const shift = group(root, '6MT • shifter')
  shift.position.set(-0.088, 0.449, 0.01)
  const boot = add(
    shift,
    'Shift gaiter',
    new T.CylinderGeometry(0.024, 0.067, 0.084, 18),
    f.leather,
    0,
    0.035,
    0,
  )
  boot.scale.x = 1.17
  for (let k = 0; k < 4; k++) {
    const r = 0.069 - 0.012 * k
    add(
      shift,
      'Gaiter fold',
      new T.CylinderGeometry(r, r + 0.004, 0.009, 24),
      k === 0 ? f.chrome : f.suede,
      0,
      0.006 + k * 0.019,
      0,
    ).scale.x = 1.17
  }
  add(shift, 'Shift lever', new T.CylinderGeometry(0.012, 0.016, 0.086, 24), f.alloy, 0, 0.104, 0)
  add(
    shift,
    'Reverse collar',
    new T.CylinderGeometry(0.021, 0.019, 0.025, 24),
    f.strap,
    0,
    0.106,
    0,
  )
  add(shift, 'Shift knob', new T.SphereGeometry(0.038, 24, 16), f.chrome, 0, 0.145, 0)
  const crown = group(shift, '6MT • shift pattern')
  crown.position.y = 0.145
  crown.rotation.z = 1.18
  stud(crown, f.alloy, [0.033, 0, 0], 0.028, 0.012, 28)
  readout(crown, pattern(), [0.0393, 0, 0], 0.052, 0.052)
  const brake = group(root, 'Handbrake')
  brake.position.set(0.196, 0.436, 0.08)
  brake.rotation.z = -0.316
  panel(brake, f.alloy, [-0.066, 0, 0], [0.155, 0.024, 0.024], 0.009)
  panel(brake, f.leather, [-0.165, 0, 0], [0.153, 0.034, 0.038], 0.014)
  panel(brake, f.chrome, [-0.246, 0, 0], [0.01, 0.018, 0.021], 0.004)
  for (let i = 0; i < 5; i++) {
    const z = 0.075 - i * 0.0375
    panel(root, f.alloy, [-0.276, 0.451, z], [0.059, 0.016, 0.035], 0.004)
    panel(root, f.seal, [-0.276, 0.458, z], [0.055, 0.016, 0.031], 0.004)
    panel(
      root,
      i === 0 ? f.red : i === 2 ? f.strap : f.light,
      [-0.293, 0.467, z],
      [0.01, 0.002, 0.021],
      0.001,
    )
  }
}
function bulkhead(root: T.Group, f: FinishSet) {
  const wall = group(root, 'Rear bulkhead')
  panel(wall, f.carbon, [0.778, 0.554, 0], [0.074, 0.782, 1.604], 0.022)
  panel(wall, f.leather, [0.766, 0.937, 0], [0.082, 0.076, 1.582], 0.022)
  panel(wall, f.alloy, [0.732, 0.919, 0], [0.022, 0.023, 1.532])
  // Cross brace and gusset plates below the rear glass.
  for (const s of [-1, 1]) {
    const point = (q: number) => V(0.716, 0.897 - q * 0.488, s * (0.75 - q * 1.5))
    const bar = point(1).sub(point(0))
    const o = add(
      wall,
      'Stay',
      new T.CylinderGeometry(0.019, 0.019, bar.length(), 16),
      f.alloy,
      0.715 + s * 0.02,
      0.653,
      0,
    )
    o.quaternion.setFromUnitVectors(V(0, 1, 0), bar.normalize())
    panel(wall, f.carbon, [0.73, 0.894, s * 0.715], [0.061, 0.104, 0.154], 0.012)
    for (const t of [-1, 1])
      stud(wall, f.chrome, [0.694, 0.896 + t * 0.031, 0.742 * s], 0.009, 0.012, 6)
    panel(wall, f.light, [0.731, 0.893, s * 0.296], [0.012, 0.006, 0.476], 0.002)
  }
  panel(wall, f.seal, [0.694, 0.651, 0], [0.093, 0.145, 0.215], 0.02)
  panel(wall, f.alloy, [0.644, 0.651, 0], [0.016, 0.118, 0.194], 0.013)
  panel(wall, f.dark, [0.636, 0.651, 0], [0.008, 0.103, 0.181], 0.009)
  const sign = add(
    wall,
    'Hollowback • central plaque',
    new T.PlaneGeometry(0.156, 0.031),
    f.script,
    0.631,
    0.651,
    0,
  )
  sign.rotation.y = -PI / 2
  for (const z of [-0.079, 0.079])
    for (const y of [0.611, 0.691]) stud(wall, f.chrome, [0.631, y, z], 0.005, 0.008, 6)
}
function setRoute(c: Canvas, tint: string) {
  c.fillStyle = '#110e13'
  c.fillRect(0, 0, 640, 424)
  c.fillStyle = '#2d262d'
  for (let x = 0; x < 640; x += 32) c.fillRect(x, 0, 2, 424)
  for (let y = 0; y < 424; y += 32) c.fillRect(0, y, 640, 2)
  c.fillStyle = '#28272c'
  c.fillRect(0, 0, 640, 67)
  c.fillRect(0, 362, 640, 62)
  crest(c, 37, 34, 23, '#091524', tint)
  text(c, 84, 47, 'METAL MANIACS', 30, INK, 'left')
  text(c, 607, 46, 'STAGE MAP', 29, tint, 'right')
  // A stylised rally stage, split into a paced and timed section.
  const path = new Path2D(
    'M48 295L138 205Q156 188 178 208L197 227Q208 238 220 227L333 114Q345 102 360 114L381 135Q394 147 374 167L295 246Q279 261 293 275L329 311Q347 329 367 309L421 255Q431 245 449 245H478Q495 245 509 231L601 139',
  )
  c.lineJoin = 'round'
  c.strokeStyle = '#06101b'
  c.lineWidth = 21
  c.stroke(path)
  c.strokeStyle = tint
  c.lineWidth = 10
  c.stroke(path)
  for (const [x, y] of [
    [48, 295],
    [378, 153],
    [482, 245],
    [601, 139],
  ]) {
    arc(c, x, y, 12, '#091327')
    arc(c, x, y, 9, INK, 4)
  }
  const arrow = new Path2D('M149 194L117 253L115 225L86 224Z')
  c.strokeStyle = '#08111e'
  c.lineWidth = 12
  c.stroke(arrow)
  c.fillStyle = INK
  c.fill(arrow)
  text(c, 30, 404, 'SS 01', 31, INK, 'left')
  text(c, 611, 404, '4.62 KM', 31, tint, 'right')
}
export function createCore(body: T.Group, finish: Finish) {
  const root = group(body, 'Hollowback • cabin')
  const f = controls(finish)
  for (const s of [-1, 1]) {
    seat(root, f, s * DRIVER)
    panel(root, f.dark, [-0.449, 0.178, s * 0.426], [0.593, 0.012, 0.534], 0.005)
    for (let j = 0; j < 14; j++)
      panel(root, f.leather, [-0.703 + j * 0.037, 0.188, s * 0.426], [0.014, 0.01, 0.5], 0.004)
  }
  const { main, nav, leds } = dashboard(root, f)
  steering(root, f)
  bulkhead(root, f)
  tunnel(root, f)
  let tint = THEME.plain,
    rpm = 850,
    load = 0,
    boost = 0
  const plate = instrumentFaces()
  function update() {
    instruments(main.c, plate, tint, rpm, load, boost)
    main.map.needsUpdate = true
    leds.forEach((led, i) => {
      const n = 7 - Math.abs(i - 7)
      led.emissive.set(n >= 6 ? RED : n >= 4 ? '#ffb632' : tint)
      led.emissiveIntensity = rpm / LIMIT > (n + 1) / 8.66 ? 2.2 : 0.022
    })
  }
  function setStyle(style: Style) {
    tint = THEME[style]
    f.light.emissiveIntensity = 0.72 + boost
    const pulse = style === 'pulse',
      rally = style === 'rally'

    f.strap.color.setHex(pulse ? 0xff6608 : rally ? 0xeb1115 : 0xbf1115)
    f.suede.color.setHex(pulse ? 0x583586 : rally ? 0x22222b : 0x3e4045)
    f.leather.color.setHex(pulse ? 0x291437 : rally ? 0x101114 : 0x161518)
    f.alloy.color.setHex(pulse ? 0xd9cff3 : rally ? 0x797981 : 0xd5d7d9)
    f.alloy.metalness = pulse ? 0.79 : 0.73
    f.light.emissive.set(rally ? '#ff182a' : pulse ? '#fc7911' : '#ef2a12')
    f.script.color.setHex(rally ? 0xf6ffff : pulse ? 0xffb560 : 0xf6ffff)
    const stitch = f.embroidery.map!
    const ink = (stitch.image as HTMLCanvasElement).getContext('2d')!
    ink.clearRect(0, 0, 512, 128)
    ink.save()
    ink.fillStyle = INK
    ink.font = 'italic 900 108px sans-serif'
    ink.textAlign = 'center'
    const name = rally ? '7 7 6' : pulse ? 'ACCELERON' : 'METAL MANIACS'
    ink.translate(250, 103)
    ink.scale((rally ? 290 : 485) / ink.measureText(name).width, 1)
    ink.fillText(name, 0, 0)
    ink.restore()
    stitch.needsUpdate = true
    setRoute(nav.c, tint)
    nav.map.needsUpdate = true
    update()
  }
  function setRPM(current: number, pedal: number) {
    const n = Math.round(clamp(current, 0, LIMIT))
    if (n === rpm && pedal === load) return
    rpm = n
    load = clamp(pedal)
    update()
  }
  function setBoost(level: number) {
    if (level === boost) return
    boost = clamp(level)
    f.light.emissiveIntensity = 0.72 + boost
    update()
  }
  setStyle('plain')
  return { setStyle, setRPM, setBoost }
}
