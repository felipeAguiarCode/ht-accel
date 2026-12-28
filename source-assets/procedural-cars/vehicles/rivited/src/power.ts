import * as T from 'three'
import { hoodY } from './profile'
import type { Style } from './car'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { add, mat, patch, PI, tex, trace, V, type Finish, type XYZ } from './geometry'

type Axis = 'X' | 'Y' | 'Z'
type Metal = T.MeshStandardMaterial

function finish(name: string, tone: number, metal: number, rough: number) {
  const m = mat(tone, metal, rough)
  m.name = name
  return m
}

function kit(body: T.Group) {
  const box = (m: Metal, p: XYZ, size: XYZ, r = 0) =>
    add(
      body,
      m.name,
      r ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size),
      m,
      ...p,
    )
  function cyl(m: Metal, p: XYZ, r: number, h: number, axis: Axis = 'Y', n = 18, top = r) {
    const o = add(body, m.name, new T.CylinderGeometry(top, r, h, n), m, ...p)
    if (axis === 'X') o.rotation.z = -PI / 2
    if (axis === 'Z') o.rotation.x = PI / 2
    return o
  }
  function hose(m: Metal, r: number, ...pts: XYZ[]) {
    const steps = r > 0.032 ? 15 : r > 0.017 ? 9 : 6
    return trace(
      body,
      m.name,
      m,
      r,
      pts.map((p) => V(...p)),
      steps,
      false,
      pts.length === 2 ? 1 : pts.length * 3,
    )
  }
  function torus(m: Metal, p: XYZ, r: number, t: number, axis: Axis = 'Y') {
    const o = add(body, m.name, new T.TorusGeometry(r, t, 6, r > 0.039 ? 24 : 14), m, ...p)
    if (axis === 'Y') o.rotation.x = PI / 2
    if (axis === 'X') o.rotation.y = PI / 2
    return o
  }
  function sticker(m: Metal, p: XYZ, width: number, length: number) {
    return patch(body, m.name, m, 1, 1, (u, v) =>
      V(p[0] + (0.5 - v) * length, p[1], p[2] + (0.5 - u) * width),
    )
  }
  return { box, cyl, hose, torus, sticker }
}

type Tools = ReturnType<typeof kit>
type Materials = ReturnType<typeof palette>

function bolt(k: Tools, m: Materials, p: XYZ, r = 0.0058) {
  k.cyl(m.dark, p, r * 1.49, 0.003, 'Y', 12)
  k.cyl(m.bright, [p[0], p[1] + 0.003, p[2]], r, 0.005, 'Y', 6)
}
function link(body: T.Group, m: Metal, p: XYZ, q: XYZ, r: number, segments = 10) {
  const a = V(...p),
    b = V(...q),
    line = b.clone().sub(a),
    c = a.lerp(b, 0.5)
  const shaft = add(
    body,
    m.name,
    new T.CylinderGeometry(r, r, line.length(), segments),
    m,
    c.x,
    c.y,
    c.z,
  )
  shaft.quaternion.setFromUnitVectors(V(0, 1, 0), line.normalize())
  return shaft
}

// Brushed aluminium inlays and the maker's plate are part of the GLB.
function camPlate() {
  const m = finish('Rivited • cam plate', 0xffffff, 0.46, 0.267)
  m.map = tex(1024, 160, (c) => {
    const fill = c.createLinearGradient(0, 0, 0, 160)
    fill.addColorStop(0, '#899398')
    fill.addColorStop(0.169, '#d3dde4')
    fill.addColorStop(0.43, '#fcfdff')
    fill.addColorStop(0.81, '#b7c3ca')
    fill.addColorStop(1, '#828b91')
    c.fillStyle = fill
    c.fillRect(0, 0, 1024, 160)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = 'rgba(24,29,38,' + (0.027 + 0.027 * Math.sin(i * 7.71)) + ')'
      c.fillRect(0, i, 1024, 1)
    }
    c.fillStyle = '#101923'
    c.textAlign = 'center'
    c.font = 'italic 900 134px Arial'
    c.fillText('R I V I T E D', 510, 130, 885)
    for (const x of [20, 967]) {
      c.beginPath()
      c.moveTo(x, 128)
      c.lineTo(x + 19, 128)
      c.lineTo(x + 50, 32)
      c.lineTo(x + 31, 32)
      c.fill()
    }
  })
  return m
}
function plaque() {
  const m = finish('Rivited • V8 plaque', 0xffffff, 0.27, 0.28)
  m.map = tex(800, 223, (c) => {
    c.fillStyle = '#121921'
    c.fillRect(0, 0, 800, 223)
    c.strokeStyle = '#cfdae7'
    c.lineWidth = 4
    c.strokeRect(6, 6, 788, 211)
    c.fillStyle = '#f6f8fa'
    c.textAlign = 'center'
    c.font = 'italic 900 159px Arial'
    c.fillText('V8', 157, 169, 215)
    c.fillStyle = '#ee4c2b'
    c.fillRect(307, 45, 7, 130)
    c.fillStyle = '#e1e7ec'
    c.font = 'bold 71px Arial'
    c.fillText('TWIN TURBO', 539, 104, 398)
    c.font = 'bold 40px Arial'
    c.fillText('4 2 7    •    C I D', 540, 166, 393)
  })
  return m
}
function oilGauge() {
  const m = finish('Fuel pressure gauge', 0xffffff, 0.11, 0.233)
  m.map = tex(256, 256, (c) => {
    c.fillStyle = '#0a121c'
    c.fillRect(0, 0, 256, 256)
    c.translate(128, 128)
    c.save()
    for (let i = 0; i <= 28; i++) {
      c.save()
      c.rotate((i - 14) * 0.172)
      c.fillStyle = i >= 24 ? '#fe7445' : '#eeeeff'
      c.fillRect(-2.25, -120, 4.5, i % 4 === 0 ? 27 : 13)
      c.restore()
    }
    c.font = 'bold 30px Arial'
    c.textAlign = 'center'
    c.fillStyle = 'white'
    c.fillText('FUEL', 0, -41)
    c.fillText('PSI', 0, 73)
    c.rotate(0.912)
    c.fillStyle = '#f45634'
    c.fillRect(-4, -100, 8, 121)
    c.restore()
    c.fillStyle = '#fefeff'
    c.beginPath()
    c.arc(0, 0, 13, 0, 2 * PI)
    c.fill()
  })
  return m
}
function palette(f: Finish) {
  return {
    carbon: f.carbon,
    black: f.seal,
    accent: f.orange,
    cover: finish('V8 • enamelled cover', 0x2257af, 0.49, 0.221),
    hose: finish('Intake duct and rubber hose', 0x15191d, 0.1, 0.43),
    red: finish('Pressure cap', 0xb7181b, 0.14, 0.275),
    dark: finish('Graphite', 0x33373d, 0.4, 0.36),
    case: finish('V8 • cast block', 0x74777d, 0.72, 0.37),
    steel: finish('Stainless steel', 0x999faa, 0.68, 0.301),
    bright: finish('Billet aluminium', 0xdee1e4, 0.77, 0.18),
    stack: finish('Stainless boost tubes', 0xe3ebee, 0.913, 0.139),
    heat: finish('Exhaust primaries', 0xd3ab78, 0.82, 0.222),
    burn: finish('Heat tint', 0x7f6460, 0.667, 0.282),
    gold: finish('Fittings', 0xd3a253, 0.821, 0.25),
    harness: finish('Anodised fuel rail', 0x1d4982, 0.67, 0.257),
    script: camPlate(),
    stamp: plaque(),
    dial: oilGauge(),
  }
}
const SIDES = [-1, 1]
const CENTER = -1.476
const BORES = [-1.725, -1.559, -1.393, -1.227]
const TURBO_X = -1.936
const TURBO_Y = 1.003

function bay(g: T.Group, k: Tools, m: Materials) {
  const { box, cyl, hose } = k
  box(m.black, [-1.542, 0.209, 0], [1.536, 0.018, 1.222])
  box(m.dark, [-0.793, 0.561, 0], [0.035, 0.707, 1.212])
  box(m.carbon, [-0.813, 0.622, 0], [0.009, 0.575, 1.186])
  box(m.dark, [-2.281, 0.461, 0], [0.045, 0.5, 1.21])
  // Flush returns for the removable hood centre.
  for (const s of SIDES) {
    const z = 0.604 * s
    patch(g, 'Engine bay lining', m.dark, 22, 2, (u, v) => {
      const x = -2.31 + 1.53 * u
      return V(x, 0.208 + (hoodY(x, z) - 0.244) * v, z)
    })
    const rail = Array.from({ length: 8 }, (_, i) => {
      const x = -2.295 + 0.21 * i
      return [x, hoodY(x, z) - 0.057, z] as XYZ
    })
    hose(m.dark, 0.019, ...rail)
    box(m.dark, [-1.548, 0.331, 0.563 * s], [1.472, 0.11, 0.064], 0.011)
    cyl(m.steel, [-1.558, 0.609, 0.577 * s], 0.012, 1.407, 'X', 12)
    const wiring = rail.map(([x, y, z]) => [x, y - 0.035, z - 0.024 * s] as XYZ)
    hose(m.hose, 0.011, ...wiring)
    for (const [x, y, z] of wiring) {
      box(m.case, [x, y, z], [0.017, 0.026, 0.058], 0.004)
      bolt(k, m, [x, y + 0.016, z])
    }
    for (const x of [-2.147, -1.718, -1.298, -0.952]) {
      const h = hoodY(x, z) - 0.097
      link(g, m.case, [x, 0.337, z], [x, h, z], 0.014)
      box(m.dark, [x, h, z], [0.058, 0.044, 0.039], 0.005)
      bolt(k, m, [x, h + 0.023, z - 0.013 * s])
    }
    for (const x of [-1.734, -1.216]) {
      link(g, m.case, [x, 0.335, 0.536 * s], [x, 0.435, 0.157 * s], 0.034)
      cyl(m.black, [x, 0.354, 0.475 * s], 0.045, 0.048)
      bolt(k, m, [x, 0.379, 0.476 * s], 0.012)
    }
  }
}

function crankcase(k: Tools, m: Materials) {
  const { box, cyl } = k
  const x = CENTER
  box(m.dark, [x, 0.315, 0], [0.632, 0.135, 0.32], 0.023)
  box(m.steel, [x, 0.386, 0], [0.658, 0.025, 0.335], 0.009)
  cyl(m.case, [x, 0.481, 0], 0.178, 0.729, 'X', 20)
  box(m.case, [x, 0.583, 0], [0.689, 0.212, 0.347], 0.022)
  for (const d of BORES) cyl(m.steel, [d, 0.483, 0], 0.184, 0.019, 'X', 18)
  cyl(m.case, [-1.054, 0.48, 0], 0.19, 0.177, 'X', 24, 0.095)
  cyl(m.steel, [-0.911, 0.48, 0], 0.109, 0.241, 'X', 18)
  for (const s of SIDES) {
    box(m.case, [x, 0.663, 0.178 * s], [0.686, 0.404, 0.235], 0.011).rotation.x = s * 0.764
    box(m.steel, [x, 0.81, 0.293 * s], [0.692, 0.097, 0.241], 0.015).rotation.x = s * 0.59
    box(m.hose, [x, 0.85, 0.316 * s], [0.695, 0.015, 0.239]).rotation.x = s * 0.59
    box(m.case, [x, 0.898, 0.35 * s], [0.688, 0.125, 0.237], 0.018).rotation.x = s * 0.49
  }
  box(m.case, [x, 0.749, 0], [0.671, 0.129, 0.305], 0.009)
  box(m.cover, [x, 0.822, 0], [0.649, 0.042, 0.288], 0.013)
  for (let i = 0; i < 8; i++) box(m.steel, [-1.74 + i * 0.075, 0.846, 0], [0.008, 0.009, 0.26])
}

// Outboard covers under the eight radiused charge runners.
function camCover(g: T.Group, m: Materials, s: number) {
  const frame = new T.Group()
  frame.position.set(CENTER, 1.018, s * 0.406)
  frame.rotation.x = s * 0.162
  frame.name = 'Billet rocker cover'
  g.add(frame)
  const k = kit(frame)
  const { box, cyl } = k
  box(m.case, [0, -0.073, 0], [0.692, 0.121, 0.231], 0.02)
  box(m.black, [0, -0.012, 0], [0.701, 0.022, 0.243], 0.006)
  box(m.bright, [0, 0.001, 0], [0.704, 0.012, 0.246], 0.005)
  box(m.cover, [0, 0.045, 0], [0.693, 0.085, 0.236], 0.031)
  for (const end of SIDES) {
    cyl(m.steel, [0, 0.04, end * 0.108], 0.026, 0.623, 'X', 14)
    for (const x of [-0.293, -0.164, 0, 0.164, 0.293]) {
      box(m.dark, [x, 0.037, end * 0.112], [0.029, 0.057, 0.048], 0.009)
      bolt(k, m, [x, 0.067, end * 0.117], 0.008)
    }
  }
  for (const z of [-0.038, 0.047, 0.065, 0.083])
    box(m.bright, [0, 0.087, s * z], [0.625, 0.006, 0.007], 0.002)
  box(m.dark, [0, 0.089, s * 0.005], [0.539, 0.007, 0.071], 0.002)
  const plate = patch(frame, 'Cam plate', m.script, 1, 1, (u, v) =>
    V((u - 0.5) * 0.522, 0.093, 0.005 + (0.5 - v) * 0.064),
  )
  if (s < 0) plate.rotation.y = PI
  for (const t of SIDES) bolt(k, m, [t * 0.291, 0.088, 0.005 * s], 0.008)
}

function manifold(g: T.Group, k: Tools, m: Materials) {
  const { cyl, hose, torus } = k
  const h = 1.148
  cyl(m.case, [-1.492, h, 0], 0.073, 0.73, 'X', 28)
  cyl(m.stack, [-1.492, h, 0], 0.075, 0.716, 'X', 28)
  for (const x of [-1.821, -1.158]) {
    cyl(m.dark, [x, h, 0], 0.078, 0.038, 'X', 24)
    for (const d of SIDES) torus(m.bright, [x + d * 0.015, h, 0], 0.078, 0.004, 'X')
  }
  cyl(m.bright, [-1.129, h, 0], 0.069, 0.026, 'X', 24)
  cyl(m.dark, [-1.114, h, 0], 0.047, 0.01, 'X', 16)
  cyl(m.accent, [-1.105, h, 0], 0.021, 0.012, 'X', 8)
  for (const s of SIDES) {
    cyl(m.harness, [CENTER, 0.961, s * 0.228], 0.018, 0.708, 'X', 12)
    for (const x of [-1.81, -1.142]) {
      cyl(m.gold, [x, 0.961, s * 0.228], 0.022, 0.023, 'X', 8)
      cyl(m.bright, [x + 0.005, 0.961, s * 0.228], 0.023, 0.005, 'X', 12)
    }
    for (const x of BORES) {
      const dir = V(0, 0.61, -s * 0.79).normalize()
      const spigot = V(x, 1.104, s * 0.249)
      hose(
        m.stack,
        0.042,
        [x, 1.008, s * 0.354],
        [x, 1.051, s * 0.311],
        [x, 1.106, s * 0.249],
        [x, 1.141, s * 0.185],
        [x, 1.155, s * 0.113],
        [x, 1.154, s * 0.022],
      )
      const band = (offset: number, len: number, r: number, metal: Metal) => {
        const a = spigot.clone().addScaledVector(dir, offset)
        const b = a.clone().addScaledVector(dir, len)
        link(g, metal, a.toArray(), b.toArray(), r, 18)
      }
      band(-0.028, 0.04, 0.044, m.steel)
      band(-0.021, 0.008, 0.045, m.dark)
      band(0.003, 0.008, 0.045, m.bright)
      cyl(m.case, [x, 1.154, s * 0.064], 0.046, 0.026, 'Z', 18)
      cyl(m.bright, [x, 1.154, s * 0.078], 0.047, 0.008, 'Z', 18)
      cyl(m.gold, [x, 0.924, s * 0.228], 0.012, 0.078, 'Y', 8)
      cyl(m.dark, [x, 0.931, s * 0.228], 0.017, 0.031, 'Y', 10)
      hose(m.bright, 0.009, [x, 0.959, s * 0.229], [x, 0.966, s * 0.273], [x, 0.955, s * 0.313])
      hose(
        m.hose,
        0.006,
        [x, 0.912, s * 0.22],
        [x, 0.896, s * 0.179],
        [x + 0.043, 0.865, s * 0.153],
        [x + 0.064, 0.824, s * 0.134],
      )
    }
    hose(
      m.hose,
      0.013,
      [-1.146, 0.961, s * 0.228],
      [-1.084, 0.952, s * 0.228],
      [-1.053, 0.877, s * 0.228],
      [-1.03, 0.769, s * 0.285],
      [-0.85, 0.735, s * 0.378],
    )
  }
}

function primaryPipes(k: Tools, m: Materials, s: number) {
  const { cyl, hose } = k
  for (const [i, x] of BORES.entries()) {
    const reach = 0.424 + 0.044 * i,
      level = 0.696 + 0.046 * i
    cyl(m.dark, [x, 0.779, s * 0.374], 0.043, 0.054, 'Z', 12)
    cyl(m.burn, [x, 0.779, s * 0.401], 0.031, 0.015, 'Z', 12)
    hose(
      m.heat,
      0.026,
      [x, 0.777, s * 0.389],
      [x - 0.008, level + 0.011, s * (reach - 0.008)],
      [x - 0.078, level, s * reach],
      [x - 0.091 - 0.45 * (x + 1.749), level, s * reach],
      [-1.836, level, s * reach],
      [-1.905, level - 0.026, s * (0.358 + 0.051 * (i % 2))],
      [-1.933, 0.645 + 0.054 * Math.floor(i / 2), s * (0.294 + 0.05 * (i % 2))],
    )
    cyl(m.burn, [-1.813, level, s * reach], 0.027, 0.019, 'X', 12)
    cyl(m.bright, [-1.822, level, s * reach], 0.028, 0.006, 'X', 12)
  }
  cyl(m.burn, [-1.935, 0.679, s * 0.306], 0.071, 0.142, 'Z', 18)
  hose(
    m.heat,
    0.051,
    [-1.939, 0.682, s * 0.298],
    [-1.956, 0.731, s * 0.223],
    [-1.978, 0.808, s * 0.112],
    [-1.95, 0.962, s * 0.105],
  )
  hose(
    m.steel,
    0.053,
    [-1.932, 0.977, s * 0.122],
    [-1.997, 0.916, s * 0.152],
    [-2.01, 0.76, s * 0.199],
    [-2.023, 0.46, s * 0.349],
    [-1.905, 0.276, s * 0.384],
    [-1.534, 0.275, s * 0.41],
    [-0.828, 0.272, s * 0.341],
  )
}

// Each bell, bearing housing and impeller share a canted shaft. A section
// through both sides of the rolled inlet leaves the turbine blades visible.
function compressor(g: T.Group, m: Materials, s: number) {
  const axis = new T.Group()
  axis.name = 'Turbocharger'
  axis.position.set(TURBO_X, TURBO_Y, s * 0.134)
  axis.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.234, 0.084, s).normalize())
  g.add(axis)
  const { cyl, torus } = kit(axis)
  torus(m.burn, [0, -0.006, 0], 0.07, 0.037)
  cyl(m.heat, [0, -0.004, 0], 0.084, 0.08, 'Y', 26)
  cyl(m.bright, [0, 0.039, 0], 0.088, 0.011, 'Y', 24)
  cyl(m.case, [0, 0.062, 0], 0.065, 0.056, 'Y', 24)
  cyl(m.dark, [0, 0.065, 0], 0.069, 0.022, 'Y', 16)
  cyl(m.case, [0, 0.111, 0], 0.1, 0.061, 'Y', 28)
  for (let i = 0; i < 10; i++) {
    const angle = (2 * PI * i) / 10
    const a = 0.069 * Math.cos(angle),
      b = 0.069 * Math.sin(angle)
    cyl(m.steel, [a, 0.052, b], 0.009, 0.022, 'Y', 6)
  }
  torus(m.bright, [0, 0.088, 0], 0.098, 0.006)
  torus(m.steel, [0, 0.125, 0], 0.082, 0.043)
  cyl(m.case, [0, 0.153, 0], 0.079, 0.032, 'Y', 28, 0.067)
  cyl(m.dark, [0, 0.172, 0], 0.066, 0.023, 'Y', 28)
  const profile = [
    [0.062, 0.174],
    [0.069, 0.192],
    [0.069, 0.236],
    [0.076, 0.26],
    [0.086, 0.278],
    [0.104, 0.294],
    [0.112, 0.296],
    [0.112, 0.301],
    [0.107, 0.304],
    [0.099, 0.301],
    [0.084, 0.289],
    [0.069, 0.268],
    [0.061, 0.244],
    [0.059, 0.216],
    [0.059, 0.175],
  ].map(([r, h]) => new T.Vector2(r, h))
  add(axis, 'Polished intake bell', new T.LatheGeometry(profile, 36), m.stack)
  // Hollow sleeve so the rotor remains visible from the intake side.
  add(
    axis,
    'V-band collar',
    new T.CylinderGeometry(0.071, 0.071, 0.025, 28, 1, true),
    m.accent,
    0,
    0.207,
    0,
  )
  torus(m.bright, [0, 0.194, 0], 0.069, 0.004)
  torus(m.bright, [0, 0.221, 0], 0.069, 0.004)
  const rotor = new T.Group()
  rotor.name = 'Impeller ' + (s > 0 ? 'L' : 'R')
  rotor.userData.dynamic = true
  axis.add(rotor)
  const fan = kit(rotor)
  fan.cyl(m.bright, [0, 0.203, 0], 0.027, 0.057, 'Y', 16, 0.012)
  fan.cyl(m.dark, [0, 0.239, 0], 0.012, 0.016, 'Y', 6)
  const positions: number[] = [],
    indices: number[] = []
  for (let i = 0; i < 11; i++)
    for (let j = 0; j <= 6; j++)
      for (let l = 0; l <= 3; l++) {
        const t = j / 6,
          u = l / 3,
          r = 0.015 + t * 0.042,
          a = (2 * PI * i) / 11 + s * (0.55 * t - 0.52 * u)
        positions.push(
          r * Math.cos(a),
          0.185 + 0.006 * t + 0.039 * (1 - 0.51 * t) * u,
          r * Math.sin(a),
        )
        const d = positions.length / 3 - 1
        if (j && l) indices.push(d - 5, d - 1, d, d, d - 4, d - 5)
      }
  const blades = new T.BufferGeometry()
  blades.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  blades.setAttribute(
    'uv',
    new T.Float32BufferAttribute(new Float32Array((positions.length / 3) * 2), 2),
  )
  blades.setIndex(indices)
  blades.computeVertexNormals()
  add(rotor, 'Curved compressor blades', blades, m.steel)
  return rotor
}

function intakeDucts(g: T.Group, k: Tools, m: Materials) {
  const { cyl, hose } = k
  // Centre ram extends down to a charge cooler under the bronze nose.
  const start = V(-2.19, 0.857, 0),
    end = V(-2.085, 0.947, 0)
  const dir = end.clone().sub(start).normalize()
  const sleeve = (t: number, r: number, w: number, metal: Metal) => {
    const p = start.clone().lerp(end, t)
    link(g, metal, p.toArray(), p.clone().addScaledVector(dir, w).toArray(), r, 22)
  }
  const y0 = hoodY(-2.429, 0)
  hose(
    m.steel,
    0.062,
    [-2.187, 0.613, 0],
    [-2.264, 0.614, 0],
    [-2.381, y0 - 0.048, 0],
    [-2.356, y0 + 0.033, 0],
    [-2.19, 0.857, 0],
    end.toArray(),
    [-2.008, 1.106, 0],
    [-1.953, 1.143, 0],
    [-1.847, 1.149, 0],
  )
  for (const [t, r, w, metal] of [
    [0.018, 0.069, 0.047, m.dark],
    [0.042, 0.07, 0.008, m.bright],
    [0.251, 0.07, 0.009, m.bright],
  ] as const)
    sleeve(t, r, w, metal)
  cyl(m.bright, [-1.88, 1.149, 0], 0.065, 0.012, 'X', 24)
  for (const x of [-1.812, -1.153]) {
    k.box(m.dark, [x, 1.221, 0], [0.026, 0.016, 0.04], 0.005)
    bolt(k, m, [x, 1.23, 0], 0.007)
  }
  for (const s of SIDES) {
    hose(
      m.case,
      0.048,
      [-1.945, 1.095, s * 0.255],
      [-2.026, 1.071, s * 0.236],
      [-2.07, 1.013, s * 0.148],
      [-2.079, 0.976, s * 0.058],
      [-2.071, 0.975, 0],
    )
    const elbow = V(-2.079, 0.985, s * 0.083)
    const tilt = V(0.05, 0.465, s).normalize()
    const collar = (t: number, w: number, r: number, metal: Metal) => {
      const a = elbow.clone().addScaledVector(tilt, t)
      const b = a.clone().addScaledVector(tilt, w)
      link(g, metal, a.toArray(), b.toArray(), r, 22)
    }
    collar(-0.025, 0.055, 0.052, m.dark)
    collar(-0.021, 0.008, 0.053, m.bright)
    collar(0.018, 0.008, 0.053, m.bright)
    hose(
      m.heat,
      0.022,
      [-1.945, 0.925, s * 0.306],
      [-1.971, 0.833, s * 0.318],
      [-2.087, 0.737, s * 0.363],
      [-2.17, 0.704, s * 0.375],
    )
    cyl(m.dark, [-2.168, 0.649, s * 0.375], 0.048, 0.133, 'Y', 18)
    k.torus(m.bright, [-2.168, 0.704, s * 0.375], 0.047, 0.005)
    cyl(m.gold, [-2.168, 0.715, s * 0.375], 0.029, 0.016, 'Y', 8)
    hose(
      m.hose,
      0.008,
      [-2.152, 0.712, s * 0.369],
      [-2.105, 0.745, s * 0.348],
      [-2.096, 0.785, s * 0.207],
      [-1.965, 0.933, s * 0.117],
    )
    link(g, m.steel, [-1.984, 0.829, s * 0.286], [-1.954, 0.977, s * 0.32], 0.018)
    link(g, m.steel, [-1.984, 0.829, s * 0.286], [-1.823, 0.772, s * 0.387], 0.018)
  }
}

function belt(k: Tools, m: Materials) {
  const { cyl, hose } = k
  const pulleys = [
    [0.47, 0, 0.105],
    [0.664, 0.184, 0.077],
    [0.664, -0.184, 0.077],
    [0.746, 0, 0.053],
  ]
  for (const [y, z, r] of pulleys) {
    cyl(m.case, [-1.866, y, z], r * 0.77, 0.105, 'X', 18)
    cyl(m.dark, [-1.926, y, z], r, 0.05, 'X', 22)
    for (const x of [-1.902, -1.918, -1.937, -1.949])
      cyl(m.bright, [x, y, z], r + 0.002, 0.004, 'X', 22)
    cyl(m.steel, [-1.958, y, z], r * 0.79, 0.018, 'X', 18)
    cyl(m.hose, [-1.969, y, z], r * 0.55, 0.008, 'X', 18)
    cyl(m.bright, [-1.98, y, z], 0.019, 0.021, 'X', 6)
  }
  for (const s of SIDES) {
    hose(
      m.hose,
      0.009,
      [-1.927, 0.368, 0],
      [-1.927, 0.387, s * 0.071],
      [-1.927, 0.58, s * 0.232],
      [-1.927, 0.658, s * 0.259],
      [-1.927, 0.721, s * 0.232],
      [-1.927, 0.763, s * 0.137],
      [-1.927, 0.794, s * 0.027],
      [-1.927, 0.794, 0],
    )
  }
}

function cooling(g: T.Group, k: Tools, m: Materials) {
  const { box, cyl, torus, hose } = k
  box(m.dark, [-2.194, 0.524, 0], [0.104, 0.38, 0.968], 0.012)
  box(m.case, [-2.197, 0.689, 0], [0.111, 0.049, 0.99], 0.011)
  for (let i = 0; i < 33; i++)
    box(m.bright, [-2.197, 0.711, -0.432 + 0.027 * i], [0.102, 0.01, 0.007])
  for (const s of SIDES) {
    const z = 0.231 * s
    cyl(m.black, [-2.116, 0.524, z], 0.175, 0.024, 'X', 28)
    torus(m.bright, [-2.098, 0.524, z], 0.17, 0.006, 'X')
    for (let i = 0; i < 8; i++) {
      patch(g, 'Cooling vanes', m.steel, 5, 2, (u, v) => {
        const r = 0.034 + 0.129 * u,
          a = 2 * PI * (i / 8) + 0.398 * u + 0.436 * v
        return V(-2.092 + 0.023 * (v - 0.5), 0.524 + r * Math.cos(a), z + r * Math.sin(a))
      })
    }
    cyl(m.dark, [-2.097, 0.524, z], 0.048, 0.071, 'X', 18)
    cyl(m.bright, [-2.056, 0.524, z], 0.031, 0.015, 'X', 18)
    cyl(m.hose, [-2.115, 0.545, s * 0.504], 0.062, 0.347, 'Y', 16)
    cyl(m.steel, [-2.115, 0.7, s * 0.504], 0.067, 0.075, 'Y', 18, 0.059)
    torus(m.bright, [-2.115, 0.721, s * 0.504], 0.062, 0.006)
    cyl(m.dark, [-2.115, 0.742, s * 0.504], 0.049, 0.028, 'Y', 12)
    torus(s === 1 ? m.red : m.accent, [-2.115, 0.758, s * 0.504], 0.034, 0.004)
    box(m.bright, [-2.115, 0.761, s * 0.504], [0.016, 0.009, 0.063], 0.003)
    hose(
      m.hose,
      0.023,
      [-2.115, 0.69, s * 0.504],
      [-2.051, 0.687, s * 0.507],
      [-1.973, 0.622, s * 0.502],
      [-1.876, 0.609, s * 0.351],
      [-1.795, 0.612, s * 0.272],
    )
    cyl(m.harness, [-2.047, 0.683, s * 0.507], 0.027, 0.036, 'X', 10)
    cyl(m.bright, [-2.064, 0.683, s * 0.507], 0.028, 0.006, 'X', 10)
    hose(
      m.steel,
      0.012,
      [-2.117, 0.571, s * 0.504],
      [-2.11, 0.546, s * 0.574],
      [-1.91, 0.545, s * 0.574],
      [-1.513, 0.493, s * 0.571],
      [-1.12, 0.543, s * 0.575],
      [-0.933, 0.598, s * 0.533],
    )
  }
}

function firewall(g: T.Group, k: Tools, m: Materials) {
  const { box, cyl, torus, hose, sticker } = k
  box(m.case, [-0.897, 0.683, 0], [0.12, 0.16, 1.115], 0.014)
  box(m.dark, [-0.921, 0.782, 0], [0.175, 0.161, 0.473], 0.012)
  box(m.cover, [-0.922, 0.862, 0], [0.166, 0.021, 0.432], 0.008)
  box(m.bright, [-0.924, 0.875, 0], [0.129, 0.012, 0.407], 0.004)
  sticker(m.stamp, [-0.924, 0.882, 0], 0.334, 0.096)
  for (const s of SIDES) {
    bolt(k, m, [-0.924, 0.882, s * 0.185], 0.006)
    const x = -0.944,
      z = 0.465 * s
    cyl(m.case, [x, 0.639, z], 0.091, 0.428, 'Y', 20)
    cyl(m.steel, [x, 0.825, z], 0.096, 0.068, 'Y', 20)
    cyl(m.dark, [x, 0.862, z], 0.09, 0.022, 'Y', 24)
    torus(m.bright, [x, 0.875, z], 0.074, 0.007)
    cyl(m.harness, [x, 0.873, z], 0.049, 0.035, 'Y', 14)
    torus(m.accent, [x, 0.89, z], 0.037, 0.004)
    bolt(k, m, [x, 0.894, z], 0.012)
    for (let i = 0; i < 3; i++) {
      const z1 = s * (0.32 + i * 0.027)
      hose(
        i === 1 ? m.harness : m.hose,
        0.01,
        [-0.824, 0.727, z1],
        [-0.867, 0.81, z1],
        [-0.938, 0.817, z1],
        [-1.061, 0.802, z1],
        [-1.089, 0.729, z1],
        [-1.126, 0.684, s * 0.248],
      )
      cyl(m.bright, [-0.95, 0.817, z1], 0.0115, 0.009, 'X', 10)
    }
    link(g, m.bright, [-0.858, 0.792, s * 0.121], [x, 0.745, z], 0.011)
    hose(
      m.hose,
      0.018,
      [-0.931, 0.779, z],
      [-1.041, 0.788, z],
      [-1.046, 0.762, s * 0.552],
      [-1.137, 0.734, s * 0.565],
      [-1.479, 0.612, s * 0.574],
    )
  }
  const x = -1.031,
    z = 0.291
  cyl(m.gold, [x, 0.811, z], 0.018, 0.123, 'Y', 8)
  cyl(m.dark, [x, 0.882, z], 0.059, 0.047, 'Y', 26)
  torus(m.bright, [x, 0.906, z], 0.051, 0.007)
  const dial = new T.CircleGeometry(0.048, 32)
  dial.rotateX(-PI / 2)
  dial.rotateY(PI / 2)
  add(g, m.dial.name, dial, m.dial, x, 0.908, z)
}

export function createPower(body: T.Group, f: Finish) {
  const g = new T.Group()
  g.name = '427 CID • twin-turbo V8'
  body.add(g)
  const k = kit(g),
    m = palette(f)
  bay(g, k, m)
  crankcase(k, m)
  belt(k, m)
  manifold(g, k, m)
  intakeDucts(g, k, m)
  cooling(g, k, m)
  firewall(g, k, m)
  const rotors = SIDES.map((s) => {
    camCover(g, m, s)
    primaryPipes(k, m, s)
    return compressor(g, m, s)
  })
  function setStyle(style: Style) {
    const drag = style === 'inferno',
      ice = style === 'glacier'
    m.cover.color.setHex(drag ? 0xb81912 : ice ? 0x1a4165 : 0x3e4145)
    m.harness.color.setHex(drag ? 0xcb3623 : ice ? 0x00acd2 : 0x8c3521)
    m.stack.color.setHex(drag ? 0xe8c190 : ice ? 0xc0e4fa : 0xe1e3e6)
  }
  let mark = 0
  function setRPM(rpm: number) {
    const t = performance.now() * 0.001
    const dt = Math.max(0, Math.min(t - mark, 0.061))
    mark = t
    for (let i = 0; i < 2; i++) {
      const shaft = rotors[i]
      shaft.rotation.y = (shaft.rotation.y + SIDES[i] * dt * (0.48 + 0.0006 * rpm)) % (2 * PI)
    }
  }
  setStyle('plain')
  return { setStyle, setRPM }
}
