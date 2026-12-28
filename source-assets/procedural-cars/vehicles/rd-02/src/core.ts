import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, type XYZ, PI, V, add, mat, tex, patch, clamp, mix } from './geometry'
import { group } from './surfaces'
import type { Style } from './car'

type Context = CanvasRenderingContext2D
type Ink = string | CanvasGradient
type Material = T.Material
const THEME = { plain: '#c0ff13', ion: '#18ecff', ember: '#ff8415' }
const LIGHT = '#eefaff',
  COOL = '#6994ad'
const TAU = 2 * PI

function segment(c: Context, points: number[][], ink: Ink, width = 2, fill = false) {
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  if (fill) {
    c.fillStyle = ink
    c.fill()
  } else {
    c.strokeStyle = ink
    c.lineWidth = width
    c.stroke()
  }
}
function text(
  c: Context,
  value: string,
  x: number,
  y: number,
  size: number,
  ink: Ink,
  align: CanvasTextAlign = 'left',
) {
  c.font = 'bold ' + size + 'px monospace'
  c.textAlign = align
  c.fillStyle = ink
  c.fillText(value, x, y)
}
function circle(
  c: Context,
  x: number,
  y: number,
  r: number,
  ink: Ink,
  width = 2,
  from = 0,
  to = TAU,
) {
  c.beginPath()
  c.arc(x, y, r, from, to)
  if (width) {
    c.lineWidth = width
    c.strokeStyle = ink
    c.stroke()
  } else {
    c.fillStyle = ink
    c.fill()
  }
}
function oled(name: string, w: number, h: number) {
  const m = mat(0x131e2c, 0.16, 0.2)
  m.emissiveMap = tex(w, h, () => {})
  m.emissive.setHex(0xffffff)
  m.emissiveIntensity = 1.05
  m.name = 'RD-02 • ' + name
  const c = (m.emissiveMap.image as HTMLCanvasElement).getContext('2d')!
  return { m, c }
}

function header(c: Context, name: string, tint: string) {
  c.fillStyle = '#040d18'
  c.fillRect(0, 0, 640, 512)
  for (let i = 0; i < 640; i += 32) {
    c.fillStyle = '#0a1929'
    c.fillRect(i, 58, 1, 400)
    c.fillRect(0, i + 64, 640, 1)
  }
  c.fillStyle = '#152638'
  c.fillRect(0, 0, 640, 60)
  c.fillRect(0, 453, 640, 59)
  c.fillStyle = tint
  c.fillRect(0, 56, 160, 4)
  text(c, 'RD-02', 22, 40, 30, tint)
  text(c, name, 158, 39, 26, LIGHT)
  for (let k = 0; k < 6; k++) {
    c.fillStyle = tint
    c.fillRect(528 + 14 * k, 46 - (8 + 4 * k), 9, 8 + 4 * k)
  }
}
function powerDisplay(c: Context, tint: string, rpm: number, load: number, boost: number) {
  const f = clamp(rpm / 36000)
  header(c, 'TURBINE', tint)
  const a = -PI * 0.97,
    b = -PI * 0.03
  for (let i = 0; i < 72; i++) {
    const phi = mix(a, b, i / 72)
    const ink = i < 72 * f ? (i > 65 ? '#ff4327' : tint) : '#1c3449'
    circle(c, 320, 313, 214, ink, 28, phi, phi + 0.031)
    const r = i % 6 === 0 ? 184 : 190
    segment(
      c,
      [
        [320 + r * Math.cos(phi), 313 + r * Math.sin(phi)],
        [320 + 196 * Math.cos(phi), 313 + 196 * Math.sin(phi)],
      ],
      COOL,
      2,
    )
  }
  text(c, '0', 42, 303, 23, COOL)
  text(c, '36', 599, 303, 23, COOL, 'right')
  text(c, 'RPM', 320, 212, 26, COOL, 'center')
  text(c, String(rpm).padStart(5, '0'), 320, 298, 81, LIGHT, 'center')
  const rows: [string, number][] = [
    ['LOAD', load],
    ['BOOST', boost],
  ]
  rows.forEach(([label, p], j) => {
    const y = 350 + j * 49
    text(c, label, 28, y + 22, 24, LIGHT)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i < Math.round(26 * p) ? tint : '#1e384c'
      c.fillRect(126 + 15 * i, y, 11, 24)
    }
    text(c, Math.round(p * 100) + '%', 610, y + 22, 26, tint, 'right')
  })
  text(c, boost > 0.1 ? 'OVERRIDE' : f > 0.2 ? 'SPOOLING' : 'IDLE', 28, 492, 24, tint)
  text(c, 'N1  /  36 000 MAX', 611, 492, 23, LIGHT, 'right')
}
function navigation(c: Context, tint: string) {
  header(c, 'VECTOR LOCK', tint)
  c.save()
  c.translate(320, 258)
  for (let k = 1; k <= 4; k++)
    circle(c, 0, 0, 44 * k, k === 4 ? COOL : '#224055', k === 4 ? 3 : 1.5)
  for (let k = 0; k < 72; k++) {
    c.rotate(TAU / 72)
    segment(
      c,
      [
        [k % 9 ? 167 : 145, 0],
        [175, 0],
      ],
      k % 9 ? COOL : LIGHT,
      k % 9 ? 2 : 3,
    )
  }
  for (let k = 0; k < 4; k++) {
    c.rotate(PI / 2)
    segment(
      c,
      [
        [15, 0],
        [169, 0],
      ],
      '#26485e',
    )
  }
  for (let k = 0; k < 40; k++) {
    const phi = -PI * 0.3 - k * 0.012
    c.globalAlpha = 0.38 * (1 - k / 40)
    segment(
      c,
      [
        [0, 0],
        [173 * Math.cos(phi), 173 * Math.sin(phi)],
      ],
      tint,
      3,
    )
  }
  c.globalAlpha = 1
  const route = [
    [0, 144],
    [-49, 112],
    [-69, 73],
    [-41, 26],
    [0, 0],
    [57, -38],
    [78, -89],
    [43, -118],
    [18, -159],
  ]
  segment(c, route, tint, 4)
  for (const [x, y] of route) circle(c, x, y, 4, LIGHT, 0)
  segment(
    c,
    [
      [0, -20],
      [17, 12],
      [0, 6],
      [-17, 12],
    ],
    LIGHT,
    0,
    true,
  )
  c.restore()
  text(c, 'RANGE', 22, 112, 22, COOL)
  text(c, '180 M', 22, 143, 28, tint)
  text(c, 'SYNC', 612, 112, 22, COOL, 'right')
  text(c, '100%', 612, 143, 28, tint, 'right')
  for (let x = 0; x < 5; x++) {
    c.fillStyle = tint
    c.fillRect(24 + x * 16, 422 - 11 * x, 11, 11 + 11 * x)
  }
  text(c, '02', 612, 426, 53, LIGHT, 'right')
  text(c, 'OPTICAL LINK', 29, 492, 25, tint)
  text(c, 'L  +  R', 610, 492, 25, LIGHT, 'right')
}
function iris(c: Context, tint: string) {
  c.save()
  c.translate(256, 256)
  const g = c.createRadialGradient(12, -20, 4, 0, 0, 255)
  ;[
    '#eafcff',
    tint,
    '#021016',
    '#030614',
    '#091527',
    '#20405a',
    '#0b1226',
    '#02071c',
    '#1a3a4a',
    '#020918',
  ].forEach((col, i) => g.addColorStop(i / 9, col))
  circle(c, 0, 0, 256, g, 0)
  for (let k = 0; k < 48; k++) {
    c.rotate(TAU / 48)
    segment(
      c,
      [
        [169, 14],
        [128, 66],
        [73, 44],
      ],
      '#43819450',
      1.8,
    )
  }
  for (let k = 0; k < 9; k++) {
    c.rotate(TAU / 9)
    segment(
      c,
      [
        [87, 0],
        [137, 83],
        [52, 121],
        [28, 87],
      ],
      '#0b0d22a0',
      2,
      true,
    )
    segment(
      c,
      [
        [27, 91],
        [83, 0],
        [137, 83],
      ],
      '#8bc3ee88',
      1.6,
    )
  }
  for (const r of [196, 209, 212, 220]) circle(c, 0, 0, r, '#6387ad', 1.1)
  for (let k = 0; k < 50; k++) {
    c.rotate(TAU / 50)
    segment(
      c,
      [
        [235, 0],
        [251, 0],
      ],
      COOL,
      2,
    )
  }
  circle(c, 0, 0, 54, tint, 4)
  circle(c, 0, 0, 119, '#4d8dff', 4, 0.2, 1.5)
  circle(c, 0, 0, 183, '#bfffff', 11, 3.61, 4.55)
  circle(c, -98, -96, 17, '#effdff', 0)
  circle(c, -65, -65, 8, '#d8efff', 0)
  c.restore()
}

function hardware(f: Finish) {
  const alloy = mat(0x727e8d, 0.86, 0.26),
    sleeve = mat(0x233141, 0.69, 0.255),
    gold = mat(0xe69d4a, 0.78, 0.31)
  const guide = mat(0x111617, 0.26, 0.18),
    status = mat(0x11222e, 0.22, 0.27),
    braid = mat(0xb4becc, 0.35, 0.49)
  guide.name = 'RD-02 • optical illuminator'
  status.name = 'RD-02 • processor status'
  sleeve.name = 'RD-02 • black anodized alloy'
  alloy.name = 'RD-02 • titanium carriers'
  gold.name = 'RD-02 • brass terminals'
  braid.name = 'RD-02 • cable sleeving'
  braid.map = tex(128, 128, (c) => {
    c.fillStyle = '#17212a'
    c.fillRect(0, 0, 128, 128)
    for (let i = -128; i <= 256; i += 16) {
      segment(
        c,
        [
          [i, 0],
          [i + 128, 128],
        ],
        '#46515f',
        7,
      )
      segment(
        c,
        [
          [i, 0],
          [i - 128, 128],
        ],
        '#86909d',
        4,
      )
    }
  })
  braid.map.wrapS = braid.map.wrapT = T.RepeatWrapping
  braid.map.repeat.set(8, 1)
  return { ...f, alloy, sleeve, gold, guide, status, braid }
}
type Hardware = ReturnType<typeof hardware>

function box(g: T.Group, m: Material, pos: XYZ, dim: XYZ, edge = 0, name = 'Module') {
  const geo = edge ? new RoundedBoxGeometry(...dim, 1, edge) : new T.BoxGeometry(...dim)
  return add(g, name, geo, m, ...pos)
}
function barrel(g: T.Group, m: Material, pos: XYZ, r: number, d: number, n = 36) {
  const o = add(g, 'Optic housing', new T.CylinderGeometry(r, r, d, n), m, ...pos)
  o.rotation.z = PI / 2
  return o
}
function socket(g: T.Group, m: Hardware, x: number, y: number, z: number, r = 0.009) {
  add(g, 'Flush fastener', new T.CylinderGeometry(r, r, 0.004, 10), m.alloy, x, y, z)
  add(
    g,
    'Hex drive',
    new T.CylinderGeometry(r * 0.51, r * 0.51, 0.002, 6),
    m.dark,
    x,
    y + 0.0018,
    z,
  )
}
function harness(g: T.Group, m: Material, pts: XYZ[], r: number) {
  const route = new T.CatmullRomCurve3(pts.map((p) => V(...p)))
  add(g, 'Shielded line', new T.TubeGeometry(route, 20, r, 8), m)
}

function screen(g: T.Group, m: Hardware, display: T.MeshStandardMaterial, s: number) {
  const tray = group(g, 'Service console')
  tray.position.set(-1.059, 0.768, s * 0.216)
  tray.rotation.z = 0.19
  box(tray, m.sleeve, [0, -0.056, 0], [0.355, 0.107, 0.405], 0.022)
  box(tray, m.alloy, [0, -0.012, 0], [0.338, 0.024, 0.392], 0.009)
  box(tray, m.dark, [0, 0, 0], [0.324, 0.021, 0.378], 0.008)
  box(tray, m.seal, [0, 0.009, 0], [0.292, 0.009, 0.348], 0.004)
  patch(tray, 'OLED', display, 2, 2, (u, v) => V(0.258 * (v - 0.5), 0.0145, 0.332 * (u - 0.5)))
  for (const i of [-1, 1]) {
    for (const k of [-1, 1]) socket(tray, m, 0.147 * i, 0.011, 0.171 * k, 0.0075)
    box(tray, m.status, [0.146 * i, 0.011, 0], [0.004, 0.002, 0.211])
    for (let k = -4; k <= 4; k++)
      box(tray, m.sleeve, [0.03 * k, -0.034, i * 0.197], [0.017, 0.02, 0.012])
  }
}
function inspectionPlate(g: T.Group, s: number) {
  const tag = mat(0xc2cee5, 0.31, 0.48)
  const port = s > 0 ? 'L' : 'R'
  tag.name = 'RD-02 • camera serial ' + port
  tag.map = tex(768, 128, (c) => {
    c.fillStyle = '#111820'
    c.fillRect(0, 0, 768, 128)
    c.strokeStyle = '#718094'
    c.lineWidth = 5
    c.strokeRect(4, 4, 760, 120)
    c.fillStyle = '#fac045'
    c.fillRect(17, 16, 38, 96)
    text(c, 'OPTICAL ARRAY', 78, 59, 44, LIGHT)
    text(c, 'RD 02 / ' + port + ' / 1:2.4', 80, 106, 33, '#a4b5c8')
    for (let i = 0, x = 467; x < 742; i++) {
      const w = ((i * 37) % 13) + 2
      c.fillStyle = LIGHT
      c.fillRect(x, 23, w, 82)
      x += w + 5
    }
  })
  patch(g, 'Optical unit', tag, 1, 1, (u, v) =>
    V(-0.584, 0.7 + 0.03 * (v - 0.5), s * 0.236 + 0.173 * (u - 0.5)),
  )
}
function optics(g: T.Group, m: Hardware, lens: T.Material, s: number) {
  inspectionPlate(g, s)
  const head = group(g, s > 0 ? 'Optic L' : 'Optic R')
  head.position.set(-0.542, 0.858, 0.236 * s)
  head.rotation.z = -0.202
  barrel(head, m.dark, [0.146, 0, 0], 0.117, 0.314, 24)
  for (const [x, r, d, coat] of [
    [0.274, 0.13, 0.054, m.sleeve],
    [0.218, 0.123, 0.036, m.alloy],
    [0.207, 0.125, 0.011, m.accent],
    [0.194, 0.122, 0.009, m.seal],
    [0.165, 0.122, 0.046, m.sleeve],
    [0.064, 0.118, 0.018, m.accent],
    [0.04, 0.12, 0.044, m.sleeve],
    [0.015, 0.123, 0.009, m.alloy],
    [0.005, 0.12, 0.011, m.seal],
    [-0.006, 0.117, 0.017, m.sleeve],
    [-0.015, 0.106, 0.006, m.guide],
    [-0.021, 0.097, 0.014, m.dark],
    [-0.029, 0.088, 0.008, m.alloy],
    [-0.034, 0.084, 0.009, m.seal],
  ] as const)
    barrel(head, coat, [x, 0, 0], r, d, 44)
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    const lug = box(
      head,
      m.sleeve,
      [0.106, 0.117 * Math.cos(a), 0.117 * Math.sin(a)],
      [0.06, 0.012, 0.011],
    )
    lug.rotation.x = a
    const tick = box(
      head,
      i === 0 ? m.guide : m.alloy,
      [0.04, 0.1201 * Math.cos(a), 0.1201 * Math.sin(a)],
      [i % 4 === 0 ? 0.022 : 0.008, 0.0019, 0.003],
    )
    tick.rotation.x = a
    if (i % 4 === 0) {
      const y = 0.111 * Math.cos(a),
        z = 0.111 * Math.sin(a)
      barrel(head, m.alloy, [-0.015, y, z], 0.0045, 0.003, 8)
      barrel(head, m.dark, [-0.017, y, z], 0.002, 0.002, 6)
    }
  }
  const r = 0.0805
  const iris = add(head, 'Aspheric lens', new T.CircleGeometry(r, 56), lens, -0.039, 0, 0)
  iris.rotation.y = -PI / 2
  const p = iris.geometry.attributes.position
  p.setZ(0, 0.008)
  iris.geometry.computeVertexNormals()
  for (const side of [-1, 1]) {
    const z = 0.14 * side
    box(g, m.sleeve, [-0.292, 0.735, s * 0.236 + z], [0.117, 0.274, 0.04], 0.015)
    box(g, m.accent, [-0.292, 0.866, s * 0.236 + z], [0.093, 0.021, 0.039], 0.007)
    const pivot = add(
      g,
      'Gimbal spindle',
      new T.CylinderGeometry(0.049, 0.049, 0.058, 24),
      m.alloy,
      -0.305,
      0.82,
      s * 0.236 + z,
    )
    pivot.rotation.x = PI / 2
    const cap = add(
      g,
      'Bearing',
      new T.CylinderGeometry(0.03, 0.03, 0.061, 16),
      m.dark,
      -0.305,
      0.82,
      s * 0.236 + z,
    )
    cap.rotation.x = PI / 2
  }
  box(g, m.alloy, [-0.415, 0.698, 0.236 * s], [0.336, 0.067, 0.285], 0.018)
  box(g, m.dark, [-0.407, 0.613, 0.236 * s], [0.478, 0.134, 0.376], 0.011)
  box(g, m.sleeve, [-0.095, 0.733, 0.236 * s], [0.308, 0.289, 0.346], 0.027)
  box(g, m.dark, [-0.095, 0.88, 0.236 * s], [0.276, 0.039, 0.3], 0.01)
  for (let j = -6; j <= 6; j++) {
    const z = s * 0.236 + j * 0.018
    const h = 0.068 - 0.021 * (Math.abs(j) / 6) ** 2
    box(g, m.alloy, [-0.084, 0.898 + h * 0.5, z], [0.216, h, 0.009], 0.004)
  }
  box(g, m.sleeve, [-0.081, 0.968, s * 0.236], [0.226, 0.023, 0.088], 0.009)
  box(g, m.status, [-0.081, 0.981, s * 0.236], [0.163, 0.004, 0.019])
  for (const i of [-1, 1]) socket(g, m, -0.081 + i * 0.095, 0.981, s * 0.236, 0.006)
}

function wiring(g: T.Group, m: Hardware, s: number) {
  const cable = (mat: Material, pts: XYZ[], r: number) =>
    harness(
      g,
      mat,
      pts.map(([x, y, z]) => [x, y, z * s]),
      r,
    )
  const dock = group(g, 'Relay tray')
  dock.position.set(-0.747, 0.652, 0.219 * s)
  box(dock, m.dark, [0, -0.037, 0], [0.231, 0.154, 0.403], 0.015)
  box(dock, m.sleeve, [0, 0.047, 0], [0.213, 0.02, 0.389], 0.007)
  const plug = (x: number, z: number) => {
    box(dock, m.seal, [x, 0.071, z * s], [0.062, 0.029, 0.087], 0.008)
    box(dock, m.alloy, [x, 0.085, z * s], [0.055, 0.018, 0.075], 0.005)
    box(dock, m.gold, [x, 0.094, z * s], [0.025, 0.012, 0.048], 0.004)
  }
  for (const z of [-0.138, 0.131]) {
    plug(-0.018, z)
    cable(
      m.braid,
      [
        [-0.907, 0.678, 0.215 + z],
        [-0.828, 0.717, 0.215 + z],
        [-0.774, 0.757, 0.215 + z],
        [-0.687, 0.791, 0.215 + z],
        [-0.556, 0.795, z < 0 ? 0.067 : 0.39],
        [-0.45, 0.761, z < 0 ? 0.095 : 0.37],
        [-0.323, 0.71, 0.225 + z],
      ],
      0.014,
    )
  }
  for (let j = 0; j < 4; j++) {
    box(
      dock,
      j === 0 ? m.accent : m.sleeve,
      [-0.006, 0.068, (j - 1.5) * 0.035],
      [0.126, 0.029, 0.025],
    )
    box(dock, m.gold, [0.047, 0.084, (j - 1.5) * 0.035], [0.01, 0.006, 0.018])
    box(dock, m.status, [-0.056, 0.084, (j - 1.5) * 0.035], [0.008, 0.006, 0.018])
  }
  cable(
    m.accent,
    [
      [-1.228, 0.666, 0.411],
      [-1.022, 0.681, 0.426],
      [-0.795, 0.686, 0.427],
      [-0.617, 0.727, 0.423],
      [-0.341, 0.714, 0.425],
      [-0.229, 0.764, 0.412],
      [-0.129, 0.819, 0.382],
    ],
    0.008,
  )
  cable(
    m.braid,
    [
      [-0.285, 0.679, 0.063],
      [-0.11, 0.78, 0.037],
      [-0.069, 0.86, 0.048],
      [0.007, 0.883, 0.095],
      [0.056, 0.845, 0.201],
      [0.067, 0.696, 0.212],
    ],
    0.012,
  )
  for (const x of [-1.21, -0.866, -0.643, -0.343, -0.035]) {
    box(g, m.alloy, [x, 0.628, 0.431 * s], [0.037, 0.079, 0.036], 0.005)
  }
}

export function createCore(body: T.Group, f: Finish) {
  const g = group(body, 'RD-02 • optical guidance')
  const m = hardware(f)
  const lhs = oled('navigation', 640, 512)
  const rhs = oled('turbine telemetry', 640, 512)
  const eye = oled('optics', 512, 512)
  eye.m.roughness = 0.151
  eye.m.metalness = 0.54
  eye.m.emissiveIntensity = 0.814
  box(g, f.dark, [-0.614, 0.531, 0], [1.424, 0.036, 0.907], 0.008)
  box(g, f.carbon, [-0.612, 0.579, 0], [1.402, 0.082, 0.889], 0.011)
  box(g, m.sleeve, [-0.604, 0.655, 0], [1.366, 0.102, 0.042], 0.015)
  // A shielded pass-through couples each sensor processor to the aft harness.
  box(g, m.dark, [0.088, 0.692, 0], [0.046, 0.29, 0.907], 0.014)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++)
      box(g, m.sleeve, [0.082, 0.833, s * (0.096 + i * 0.041)], [0.048, 0.036, 0.019], 0.004)
    box(g, m.alloy, [0.071, 0.806, s * 0.236], [0.031, 0.063, 0.13], 0.009)
    barrel(g, m.gold, [0.042, 0.81, s * 0.236], 0.035, 0.043, 12)
    barrel(g, m.dark, [0.03, 0.81, s * 0.236], 0.029, 0.038, 12)
  }
  box(g, m.status, [-0.493, 0.707, 0], [0.63, 0.004, 0.007])
  for (const s of [-1, 1]) {
    screen(g, m, s > 0 ? rhs.m : lhs.m, s)
    optics(g, m, eye.m, s)
    wiring(g, m, s)
  }

  let color = THEME.plain,
    rpm = 4800,
    load = 0,
    boost = 0
  function updateReadout() {
    powerDisplay(rhs.c, color, rpm, load, boost)
    rhs.m.emissiveMap!.needsUpdate = true
    m.guide.emissiveIntensity = 0.63 + 1.07 * load + 0.72 * boost
    m.status.emissiveIntensity = 0.34 + 0.68 * load + 2.1 * boost
  }
  function setRPM(speed: number, demand: number) {
    const value = Math.round(speed)
    if (value === rpm && load === demand) return
    rpm = value
    load = clamp(demand)
    updateReadout()
  }
  function setBoost(level: number) {
    if (boost === level) return
    boost = clamp(level)
    updateReadout()
  }
  function setStyle(style: Style) {
    color = THEME[style]
    for (const lamp of [m.guide, m.status]) lamp.emissive.set(color)
    navigation(lhs.c, color)
    lhs.m.emissiveMap!.needsUpdate = true
    iris(eye.c, color)
    eye.m.emissiveMap!.needsUpdate = true
    updateReadout()
  }
  setStyle('plain')
  return { setStyle, setRPM, setBoost }
}
