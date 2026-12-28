import * as T from 'three'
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
    const steps = r > 0.02 ? 10 : r > 0.006 ? 7 : 6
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
  const m = finish('Deora II • cam plate', 0xffffff, 0.46, 0.267)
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
    c.fillText('D E O R A   II', 510, 130, 885)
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
  const m = finish('Deora II • V8 plaque', 0xffffff, 0.27, 0.28)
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
    c.fillText('32 VALVE', 539, 104, 398)
    c.font = 'bold 40px Arial'
    c.fillText('D O H C    •    4 . 6 L', 540, 166, 393)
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
    chrome: f.chrome,
    accent: f.orange,
    cover: finish('V8 • enamelled cover', 0x2257af, 0.49, 0.221),
    hose: finish('Intake duct and rubber hose', 0x15191d, 0.1, 0.43),
    red: finish('Pressure cap', 0xb7181b, 0.14, 0.275),
    dark: finish('Graphite', 0x33373d, 0.4, 0.36),
    case: finish('Transverse V8 block', 0x74777d, 0.72, 0.37),
    steel: finish('Stainless steel', 0x999faa, 0.68, 0.301),
    bright: finish('Billet aluminium', 0xdee1e4, 0.77, 0.18),
    stack: finish('Velocity stacks', 0xe3ebee, 0.913, 0.139),
    heat: finish('Exhaust primaries', 0xd3ab78, 0.82, 0.222),
    burn: finish('Heat tint', 0x715b87, 0.667, 0.282),
    spring: finish('Inboard coilovers', 0x2984cd, 0.422, 0.245),
    gold: finish('Fittings', 0xd3a253, 0.821, 0.25),
    harness: finish('Anodised fuel rail', 0x1d4982, 0.67, 0.257),
    script: camPlate(),
    stamp: plaque(),
    dial: oilGauge(),
  }
}
const SIDES = [-1, 1]
const X = 1.306
const Z = 0.036
const PORTS = [-0.207, -0.069, 0.069, 0.207].map((z) => z + Z)
function cradle(g: T.Group, k: Tools, m: Materials) {
  const { box, cyl, torus } = k
  box(m.black, [1.3535, 0.198, 0], [1.577, 0.016, 1.354])
  for (const side of SIDES) {
    const z = side * 0.664,
      px = 1.3535 + 0.776 * side
    box(m.dark, [1.3535, 0.559, z], [1.577, 0.726, 0.025])
    box(m.dark, [px, 0.559, 0], [0.025, 0.726, 1.316])
    box(m.black, [1.3535, 0.922, side * 0.66], [1.576, 0.02, 0.034], 0.005)
    box(m.black, [px, 0.922, 0], [0.024, 0.02, 1.292], 0.004)
    box(m.bright, [1.3535, 0.922, side * 0.649], [1.576, 0.005, 0.005])
    box(m.bright, [px - side * 0.011, 0.922, 0], [0.005, 0.005, 1.292])
    box(m.carbon, [1.3535, 0.527, side * 0.649], [1.54, 0.599, 0.006])
    box(m.carbon, [px - side * 0.016, 0.527, 0], [0.006, 0.599, 1.284])
    for (const p of [0.649, 1.341, 2.053]) {
      link(g, m.steel, [p, 0.224, side * 0.635], [p, 0.849, side * 0.635], 0.011)
      box(m.dark, [p, 0.855, side * 0.636], [0.059, 0.038, 0.034], 0.009)
      bolt(k, m, [p, 0.875, side * 0.636], 0.007)
    }
    link(g, m.steel, [0.604, 0.278, 0.555 * side], [2.095, 0.278, 0.555 * side], 0.023)
    link(g, m.dark, [0.604, 0.724, 0.616 * side], [2.099, 0.724, 0.616 * side], 0.019)
    for (const x of [0.883, 1.663]) {
      link(g, m.steel, [x, 0.256, 0.546 * side], [x, 0.474, 0.368 * side], 0.026)
      cyl(m.hose, [x, 0.449, 0.365 * side], 0.038, 0.034)
      torus(m.bright, [x, 0.461, 0.365 * side], 0.034, 0.004)
      link(g, m.case, [x, 0.47, 0.365 * side], [X, 0.475, 0.317 * side], 0.022)
    }
  }
}
function block(k: Tools, m: Materials) {
  const { cyl, box } = k
  box(m.dark, [X, 0.289, Z], [0.34, 0.112, 0.548], 0.019)
  box(m.steel, [X, 0.342, Z], [0.36, 0.032, 0.57], 0.009)
  cyl(m.case, [X, 0.424, Z], 0.143, 0.58, 'Z', 24)
  for (const z of PORTS) {
    cyl(m.steel, [X, 0.423, z], 0.151, 0.013, 'Z', 20)
  }
  box(m.case, [X, 0.531, Z], [0.273, 0.217, 0.59], 0.018)
  box(m.steel, [X, 0.612, Z], [0.308, 0.078, 0.61], 0.017)
  box(m.dark, [X, 0.654, Z], [0.316, 0.031, 0.604], 0.012)
  for (const s of SIDES) {
    box(m.case, [X + s * 0.149, 0.563, Z], [0.247, 0.35, 0.598], 0.012).rotation.z = -0.653 * s
    box(m.steel, [X + s * 0.221, 0.633, Z], [0.262, 0.092, 0.61], 0.011).rotation.z = -0.442 * s
    cyl(m.dark, [X, 0.427, Z + s * 0.328], 0.13, 0.089, 'Z', 24)
  }
}
// Cam covers lean outwards. Fasteners and cast ribs use the same local frame.
function bank(g: T.Group, m: Materials, s: number) {
  const frame = new T.Group()
  frame.name = 'V8 • bank'
  frame.position.set(X + 0.268 * s, 0.702, Z)
  frame.rotation.z = -0.359 * s
  g.add(frame)
  const k = kit(frame)
  const { box, cyl, sticker } = k
  box(m.case, [0, -0.036, 0], [0.225, 0.084, 0.599], 0.017)
  box(m.black, [0, 0.01, 0], [0.22, 0.012, 0.596], 0.005)
  box(m.bright, [0, 0.019, 0], [0.219, 0.013, 0.595], 0.005)
  box(m.cover, [0, 0.054, 0], [0.212, 0.06, 0.59], 0.023)
  for (const sign of SIDES) {
    for (let i = 0; i < 3; i++) {
      const x = (0.056 + i * 0.012) * sign
      box(m.bright, [x, 0.084, 0], [0.005, 0.009, 0.551], 0.002)
    }
    for (const z of [-0.258, -0.116, 0.116, 0.258]) bolt(k, m, [sign * 0.09, 0.081, z], 0.005)
    cyl(m.bright, [sign * 0.091, 0.053, 0], 0.022, 0.555, 'Z', 14)
  }
  box(m.dark, [0, 0.085, 0], [0.092, 0.012, 0.536], 0.005)
  sticker(m.script, [0, 0.092, 0], 0.455, 0.073)
  for (const z of [-0.247, 0.247]) bolt(k, m, [0, 0.092, z], 0.008)
}
function induction(g: T.Group, k: Tools, m: Materials, s: number) {
  const { cyl, torus, hose } = k
  const x = X + s * 0.072
  const rail = X + s * 0.144
  cyl(m.harness, [rail, 0.814, Z], 0.013, 0.59, 'Z', 16)
  for (const end of SIDES) {
    cyl(m.bright, [rail, 0.814, Z + 0.289 * end], 0.016, 0.017, 'Z', 8)
    cyl(m.gold, [rail, 0.814, Z + 0.299 * end], 0.011, 0.011, 'Z', 8)
    hose(
      m.hose,
      0.008,
      [rail, 0.814, Z + 0.301 * end],
      [rail, 0.807, Z + 0.321 * end],
      [rail, 0.733, Z + 0.335 * end],
      [X, 0.681, Z + 0.343 * end],
    )
  }
  for (const z of PORTS) {
    cyl(m.steel, [x, 0.706, z], 0.053, 0.117, 'Y', 18)
    cyl(m.hose, [x, 0.763, z], 0.049, 0.045, 'Y', 22)
    for (const y of [0.749, 0.777]) cyl(m.bright, [x, y, z], 0.051, 0.008, 'Y', 24)
    cyl(m.accent, [x, 0.792, z], 0.046, 0.029, 'Y', 20)
    cyl(m.dark, [x, 0.817, z], 0.041, 0.033, 'Y', 20)
    cyl(m.gold, [rail, 0.776, z], 0.011, 0.064, 'Y', 8)
    cyl(m.harness, [rail, 0.775, z], 0.014, 0.029, 'Y', 10)
    hose(m.steel, 0.009, [x, 0.725, z], [rail, 0.749, z], [rail, 0.769, z])
    hose(
      m.hose,
      0.004,
      [rail, 0.764, z],
      [rail + s * 0.02, 0.758, z],
      [rail + s * 0.016, 0.726, z + 0.033],
      [rail, 0.675, z + 0.045],
    )
    // A hollow, rolled bell mouth. The outer wall, lip and bore are distinct.
    const horn = (u: number, v: number, inner: boolean) => {
      const a = PI * 2 * u
      const r = 0.039 + 0.018 * v ** 4 - (inner ? 0.004 : 0)
      return V(x + r * Math.cos(a), 0.812 + 0.097 * v, z + r * Math.sin(a))
    }
    patch(g, 'Intake bell', m.stack, 28, 7, (u, v) => horn(u, v, false), true)
    patch(g, 'Intake bore', m.steel, 28, 7, (u, v) => horn(u, v, true))
    torus(m.stack, [x, 0.909, z], 0.055, 0.0048)
    cyl(m.black, [x, 0.856, z], 0.0365, 0.003, 'Y', 24)
    cyl(m.gold, [x, 0.869, z], 0.002, 0.072, 'Z', 8)
    for (const d of [-0.011, 0.011]) cyl(m.steel, [x, 0.869, z + d], 0.003, 0.005, 'Y', 6)
  }
}
function exhaust(k: Tools, m: Materials, s: number) {
  const { cyl, hose } = k
  const near = X + s * 0.295
  for (const [i, z] of PORTS.entries()) {
    const reach = 0.427 + 0.047 * (3 - i)
    const h = 0.61 + i * 0.014
    const collectorX = X + s * (0.489 + (i % 2) * 0.043)
    const y = 0.444 + 0.048 * Math.floor(i / 2)
    cyl(m.steel, [near, 0.574, z], 0.039, 0.072, 'X', 12)
    cyl(m.burn, [X + s * 0.335, 0.574, z], 0.03, 0.02, 'X', 14)
    hose(
      m.heat,
      0.024,
      [X + s * 0.334, 0.574, z],
      [X + s * 0.372, 0.577, z],
      [X + s * (reach - 0.033), h, z],
      [X + s * reach, h, z + 0.057],
      [X + s * reach, h, z + 0.07 + (0.313 - z - 0.07) * 0.54],
      [X + s * reach, h, 0.319],
      [collectorX, y + 0.035, 0.385],
      [collectorX, y, 0.426],
    )
    cyl(m.bright, [X + s * reach, h, 0.306], 0.025, 0.005, 'Z', 14)
    cyl(m.burn, [X + s * reach, h, 0.296], 0.025, 0.012, 'Z', 14)
  }
  const x = X + s * 0.51
  cyl(m.steel, [x, 0.468, 0.435], 0.067, 0.076, 'Z', 20, 0.045)
  cyl(m.gold, [x, 0.468, 0.472], 0.05, 0.009, 'Z', 18)
  hose(
    m.steel,
    0.041,
    [x, 0.468, 0.468],
    [x, 0.468, 0.524],
    [x + 0.049, 0.463, 0.563],
    [x + 0.127, s < 0 ? 0.319 : 0.457, 0.565],
    [2.072, s < 0 ? 0.278 : 0.379, 0.543],
  )
}
function transmission(k: Tools, m: Materials) {
  const { box, cyl, torus } = k
  const x = 1.715
  cyl(m.steel, [x, 0.434, 0], 0.086, 1.114, 'Z', 16)
  cyl(m.bright, [x, 0.434, 0], 0.026, 1.338, 'Z', 14)
  box(m.case, [1.566, 0.436, -0.235], [0.456, 0.22, 0.205], 0.05)
  cyl(m.case, [X, 0.425, -0.395], 0.181, 0.181, 'Z', 24, 0.129)
  for (let i = 0; i < 5; i++) {
    cyl(m.steel, [X, 0.425, -0.474 + 0.025 * i], 0.174 - 0.008 * i, 0.008, 'Z', 22)
  }
  box(m.case, [1.545, 0.443, -0.422], [0.404, 0.185, 0.155], 0.04)
  for (let i = 0; i < 6; i++) {
    box(m.steel, [1.409 + i * 0.053, 0.489, -0.422], [0.016, 0.133, 0.166], 0.007)
  }
  for (const s of SIDES) {
    cyl(m.dark, [x, 0.434, s * 0.533], 0.072, 0.128, 'Z')
    for (let i = 0; i < 5; i++)
      torus(m.hose, [x, 0.434, s * (0.484 + 0.024 * i)], 0.071 - i * 0.008, 0.009, 'Z')
  }
  const pulleys = [
    [X, 0.425, 0.082],
    [X - 0.123, 0.611, 0.053],
    [X + 0.123, 0.611, 0.053],
    [X, 0.71, 0.033],
  ]
  for (const [px, py, r] of pulleys) {
    cyl(m.dark, [px, py, 0.376], r, 0.057, 'Z', 18)
    for (let i = 0; i < 5; i++) cyl(m.steel, [px, py, 0.355 + 0.009 * i], r + 0.002, 0.003, 'Z', 24)
    cyl(m.chrome, [px, py, 0.405], r * 0.85, 0.009, 'Z')
    cyl(m.dark, [px, py, 0.412], r * 0.62, 0.005, 'Z')
    cyl(m.bright, [px, py, 0.419], 0.014, 0.017, 'Z', 6)
  }
  for (const s of SIDES) {
    k.hose(
      m.hose,
      0.009,
      [X + 0.066 * s, 0.373, 0.374],
      [X + 0.176 * s, 0.579, 0.374],
      [X + 0.178 * s, 0.631, 0.374],
      [X + 0.143 * s, 0.66, 0.374],
      [X + 0.021 * s, 0.739, 0.374],
      [X, 0.742, 0.374],
    )
  }
}
function cooling(g: T.Group, k: Tools, m: Materials) {
  const { box, cyl, torus, hose } = k
  // Low oil cooler with two shrouded fans, parallel to the front bulkhead.
  box(m.dark, [0.725, 0.72, 0], [0.257, 0.096, 0.71], 0.012)
  for (let i = 0; i < 36; i++) {
    const z = -0.34 + 0.0194 * i
    box(m.steel, [0.725, 0.754, z], [0.241, 0.03, 0.006])
  }
  for (const s of SIDES) {
    const x = 0.727,
      z = 0.172 * s
    box(m.bright, [0.724, 0.751, s * 0.351], [0.258, 0.075, 0.033], 0.008)
    box(m.dark, [0.724, 0.776, s * 0.362], [0.263, 0.041, 0.035], 0.008)
    cyl(m.hose, [x, 0.776, z], 0.126, 0.015, 'Y', 32)
    torus(m.bright, [x, 0.793, z], 0.124, 0.006)
    torus(m.dark, [x, 0.801, z], 0.114, 0.0045)
    cyl(m.dark, [x, 0.795, z], 0.041, 0.037, 'Y', 26)
    cyl(m.bright, [x, 0.815, z], 0.03, 0.006, 'Y', 24)
    cyl(m.cover, [x, 0.818, z], 0.025, 0.004, 'Y', 18)
    bolt(k, m, [x, 0.822, z], 0.008)
    for (let i = 0; i < 9; i++) {
      patch(g, 'Fan blade', m.steel, 6, 3, (u, v) => {
        const r = 0.038 + 0.08 * u
        const a = (2 * PI * i) / 9 + 0.413 * u + 0.432 * v
        return V(x + r * Math.cos(a), 0.79 + 0.019 * (v - 0.5), z + r * Math.sin(a))
      })
    }
    for (let i = 0; i < 3; i++) {
      const a = (i * PI * 2) / 3
      const ax = x + Math.sin(a) * 0.123,
        az = z + Math.cos(a) * 0.123
      link(g, m.dark, [ax, 0.795, az], [x, 0.815, z], 0.005)
      bolt(k, m, [ax, 0.801, az], 0.0046)
    }
    const z1 = 0.482 * s
    cyl(m.steel, [0.738, 0.575, z1], 0.082, 0.407, 'Y', 20)
    for (const y of [0.46, 0.719, 0.772]) torus(m.bright, [0.738, y, z1], 0.081, 0.007)
    cyl(m.dark, [0.738, 0.782, z1], 0.081, 0.022, 'Y', 20, 0.062)
    cyl(m.bright, [0.738, 0.801, z1], 0.059, 0.019, 'Y', 20)
    cyl(m.hose, [0.738, 0.818, z1], 0.054, 0.03, 'Y', 14)
    torus(s > 0 ? m.red : m.gold, [0.738, 0.833, z1], 0.042, 0.005)
    box(m.bright, [0.738, 0.836, z1], [0.015, 0.016, 0.073], 0.004)
    hose(m.hose, 0.018, [0.733, 0.739, z1], [0.733, 0.75, s * 0.392], [0.732, 0.753, s * 0.376])
    cyl(m.gold, [0.732, 0.75, s * 0.397], 0.023, 0.018, 'Z', 8)
    hose(
      m.hose,
      0.019,
      [0.811, 0.729, z1],
      [0.887, 0.734, z1],
      [0.969, 0.706, s * 0.415],
      [1.01, 0.648, s * 0.319],
      [1.072, 0.62, s * 0.285],
    )
    for (const x1 of [0.835, 0.871]) {
      cyl(m.harness, [x1, 0.731, z1], 0.026, 0.024, 'X', 10)
      cyl(m.bright, [x1 + 0.008, 0.731, z1], 0.027, 0.006, 'X', 12)
    }
    const z2 = 0.568 * s
    hose(
      m.bright,
      0.014,
      [0.735, 0.629, z1],
      [0.738, 0.632, z2],
      [0.801, 0.635, z2],
      [1.28, 0.617, z2],
      [1.524, 0.563, z2],
      [1.589, 0.48, s * 0.503],
    )
    for (const x2 of [0.876, 0.991, 1.205]) {
      cyl(m.dark, [x2, 0.639 - 0.038 * (x2 - 0.8), z2], 0.018, 0.018, 'X', 10)
    }
  }
}
function struts(body: T.Group, k: Tools, m: Materials) {
  const { box, cyl, torus } = k
  for (const s of SIDES) {
    const a = V(2.03, 0.767, s * 0.229)
    const b = V(1.682, 0.728, s * 0.539)
    const along = b.clone().sub(a).normalize()
    const u = V(-along.z, 0, along.x).normalize()
    const v = along.clone().cross(u)
    const pt = (t: number) => a.clone().lerp(b, t)
    const section = (mat: Metal, start: number, end: number, r: number) =>
      link(body, mat, pt(start).toArray() as XYZ, pt(end).toArray() as XYZ, r, 16)
    section(m.bright, 0, 1, 0.017)
    section(m.gold, 0.09, 0.688, 0.027)
    for (const [start, end] of [
      [0.053, 0.097],
      [0.197, 0.231],
      [0.695, 0.74],
      [0.86, 0.915],
    ]) {
      section(m.dark, start, end, 0.047)
      section(m.bright, start, end - 0.027, 0.048)
    }
    const wire = Array.from({ length: 109 }, (_, i) => {
      const t = i / 108,
        angle = 2 * PI * t * 8
      return pt(0.228 + 0.471 * t)
        .addScaledVector(u, 0.04 * Math.cos(angle))
        .addScaledVector(v, 0.04 * Math.sin(angle))
    })
    trace(body, m.spring.name, m.spring, 0.007, wire, 7, false, 108)
    for (const p of [a, b]) {
      box(m.steel, [p.x, p.y - 0.025, p.z], [0.079, 0.125, 0.069], 0.011)
      bolt(k, m, [p.x, p.y + 0.038, p.z], 0.012)
      link(body, m.steel, [p.x, p.y - 0.058, p.z], [p.x, 0.277, p.z], 0.026)
    }
    const z = 0.524 * s
    cyl(m.dark, [1.916, 0.544, z], 0.078, 0.26, 'Y', 18)
    cyl(m.steel, [1.916, 0.682, z], 0.083, 0.036, 'Y', 20)
    torus(m.bright, [1.916, 0.703, z], 0.07, 0.006)
    cyl(m.dark, [1.916, 0.703, z], 0.049, 0.021, 'Y', 12)
    torus(m.accent, [1.916, 0.716, z], 0.042, 0.0034)
    bolt(k, m, [1.916, 0.722, z], 0.014)
    link(body, m.steel, [1.916, 0.617, z], [2.126, 0.636, z], 0.019)
    link(body, m.case, [1.916, 0.551, z], [1.835, 0.437, 0.623 * s], 0.013)
  }
  box(m.dark, [2.054, 0.653, 0], [0.126, 0.206, 0.427], 0.016)
  box(m.cover, [2.048, 0.756, 0], [0.138, 0.028, 0.416], 0.009)
  box(m.bright, [2.048, 0.772, 0], [0.113, 0.015, 0.39], 0.006)
  k.sticker(m.stamp, [2.048, 0.781, 0], 0.322, 0.092)
  for (const s of SIDES) bolt(k, m, [2.048, 0.78, s * 0.18], 0.006)
  box(m.steel, [1.959, 0.585, 0], [0.064, 0.053, 0.948], 0.01)
  for (let i = 0; i < 12; i++) {
    box(m.case, [1.956, 0.639, 0.042 * i - 0.231], [0.063, 0.078, 0.011], 0.004)
  }
}
function service(body: T.Group, k: Tools, m: Materials) {
  const { box, cyl, hose, torus } = k
  // Braided throttle harness and a small fuel pressure gauge, visible from above.
  for (const s of SIDES) {
    for (let i = 0; i < 3; i++) {
      const z = s * (0.426 + i * 0.022)
      const x = 1.005 + i * 0.021
      hose(
        m.hose,
        0.008,
        [x, 0.588, s * 0.229],
        [x, 0.635, s * 0.36],
        [x + 0.039, 0.701, z],
        [1.17, 0.718, z],
        [1.254, 0.726, z],
        [1.447, 0.726, z],
        [1.531, 0.688, z],
        [1.583, 0.626, s * 0.351],
        [1.591, 0.58, 0.292 * s],
      )
      for (const clip of [1.126, 1.273, 1.407]) {
        cyl(m.steel, [clip, clip > 1.17 ? 0.726 : 0.716, z], 0.0096, 0.006, 'X', 10)
      }
    }
    for (const x of [1.163, 1.445]) {
      box(m.dark, [x, 0.725, s * 0.447], [0.022, 0.027, 0.073], 0.005)
      box(m.bright, [x, 0.739, s * 0.447], [0.014, 0.004, 0.071], 0.001)
      bolt(k, m, [x, 0.741, s * 0.447], 0.0044)
    }
    for (const x of [X - 0.265, X + 0.265]) {
      const z = Z + 0.278 * s
      hose(
        m.harness,
        0.011,
        [x, 0.71, z],
        [x, 0.738, z + s * 0.043],
        [x, 0.711, z + s * 0.083],
        [x + 0.03, 0.578, z + s * 0.093],
      )
      cyl(m.bright, [x, 0.743, z + s * 0.033], 0.015, 0.009, 'Z', 10)
    }
    // Separate lift-off rails above the wheel wells.
    cyl(m.steel, [1.346, 0.827, s * 0.618], 0.013, 1.419, 'X', 12)
    for (const x of [0.685, 1.004, 1.684, 1.997]) {
      box(m.dark, [x, 0.823, s * 0.626], [0.04, 0.058, 0.044], 0.009)
      bolt(k, m, [x, 0.854, s * 0.62], 0.0071)
    }
  }
  const x = 1.286,
    z = -0.355
  cyl(m.gold, [x, 0.731, z], 0.012, 0.126, 'Y', 8)
  cyl(m.dark, [x, 0.8, z], 0.052, 0.05, 'Y', 26)
  cyl(m.steel, [x, 0.827, z], 0.053, 0.011, 'Y', 26)
  torus(m.bright, [x, 0.832, z], 0.048, 0.006)
  const dial = new T.CircleGeometry(0.044, 32)
  dial.rotateX(-PI / 2)
  dial.rotateY(PI / 2)
  add(body, m.dial.name, dial, m.dial, x, 0.834, z)
  for (const side of SIDES) {
    hose(
      m.bright,
      0.005,
      [x, 0.747, z],
      [x + 0.068 * side, 0.763, z],
      [X + 0.141 * side, 0.778, z],
      [X + 0.144 * side, 0.812, Z - 0.312],
    )
  }
  const cap = 1.48
  cyl(m.steel, [cap, 0.633, -0.363], 0.033, 0.15)
  cyl(m.black, [cap, 0.717, -0.363], 0.044, 0.035, 'Y', 12)
  torus(m.gold, [cap, 0.734, -0.363], 0.036, 0.004)
  box(m.bright, [cap, 0.74, -0.363], [0.016, 0.012, 0.05], 0.003)
}
export function createPower(body: T.Group, f: Finish) {
  const m = palette(f)
  const k = kit(body)
  cradle(body, k, m)
  block(k, m)
  for (const side of SIDES) {
    bank(body, m, side)
    induction(body, k, m, side)
    exhaust(k, m, side)
  }
  transmission(k, m)
  cooling(body, k, m)
  struts(body, k, m)
  service(body, k, m)
  function setStyle(style: Style) {
    const teku = style === 'teku',
      sunset = style === 'sunset'
    m.cover.color.setHex(teku ? 0xe5edf4 : sunset ? 0xd84a0b : 0x1944a7)
    m.spring.color.setHex(teku ? 0xf7500a : sunset ? 0x0f9c99 : 0x0789e4)
    m.harness.color.setHex(teku ? 0xea6021 : sunset ? 0x077d80 : 0x174778)
  }
  setStyle('plain')
  return { setStyle }
}
