import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  V,
  add,
  oval,
  mat,
  mix,
  patch,
  PI,
  spline,
  smooth,
  sweep,
  trace,
  type Finish,
  type XYZ,
} from './geometry'
import { group, facets, label } from './surfaces'
import { lettering, carbonTrim, perforated, telemetry } from './display'
import type { Style } from './car'

function interiors(f: Finish) {
  const dials = telemetry()
  const material = (key: string, color: number, metal: number, rough: number) => {
    const m = mat(color, metal, rough)
    m.name = 'Deora II • ' + key
    return m
  }
  const leather = material('seat', 0x242432, 0.039, 0.51)
  const pads = material('quilted nappa', 0x282f39, 0.031, 0.46)
  const grain = perforated()
  grain.name = 'Deora II • leather insert'
  const piping = material('piping', 0x2d70ae, 0.11, 0.48)
  const upholstery = material('upholstery', 0x242839, 0.027, 0.563)
  const carpet = material('moulded carpet', 0x302e32, 0.018, 0.799)
  const titanium = material('titanium trim', 0x676e75, 0.823, 0.292)
  const satin = material('brushed aluminium', 0xbfc6ce, 0.874, 0.258)
  const rubber = material('rubber', 0x14151a, 0.04, 0.539)
  const metal = material('shifter', 0x414853, 0.65, 0.183)
  const scarlet = material('release', 0xae0a0d, 0.19, 0.249)
  const led = material('indicator', 0x93c1ff, 0.06, 0.26)
  led.emissiveIntensity = 0.856
  const shell = carbonTrim()
  const badge = lettering('DEORA  II')
  badge.name = 'Deora II • yoke'
  const legend = label('Deora II • stitched mark', 768, 246, (c) => {
    c.fillStyle = '#fff'
    c.beginPath()
    c.moveTo(24, 101)
    c.bezierCurveTo(160, 229, 477, -54, 730, 79)
    c.bezierCurveTo(596, 38, 394, 139, 302, 145)
    c.bezierCurveTo(178, 183, 118, 183, 24, 101)
    c.fill()
    c.beginPath()
    c.moveTo(97, 59)
    c.quadraticCurveTo(161, 130, 355, 56)
    c.quadraticCurveTo(125, 174, 97, 59)
    c.fill()
    c.font = 'italic 900 85px Arial'
    c.fillText('DEORA II', 306, 208)
  })
  const cap = lettering('P   R   N   D')
  const setStyle = (mode: Style) => {
    const teku = mode === 'teku',
      retro = mode === 'sunset'
    leather.color.setHex(teku ? 0x142754 : retro ? 0x884529 : 0x232636)
    pads.color.setHex(teku ? 0x1e459a : retro ? 0xc67746 : 0x343b4a)
    grain.color.setHex(teku ? 0x3856a7 : retro ? 0xb7673c : 0x384350)
    piping.color.setHex(teku ? 0xff7c19 : retro ? 0xf4d194 : 0x6d9fdb)
    upholstery.color.setHex(teku ? 0xe1e8f2 : retro ? 0xf9d9a7 : 0xc9c8c0)
    carpet.color.setHex(teku ? 0x192747 : retro ? 0x532f20 : 0x242433)
    led.color.setHex(teku ? 0xff8f21 : retro ? 0x32ddba : 0x56c4ff)
    led.emissive.copy(led.color)
    dials.setStyle(mode)
  }
  setStyle('plain')
  return {
    ...f,
    leather,
    pads,
    piping,
    grain,
    carpet,
    upholstery,
    titanium,
    satin,
    rubber,
    metal,
    scarlet,
    led,
    shell,
    badge,
    legend,
    cap,
    dials,
    setStyle,
  }
}
type Trim = ReturnType<typeof interiors>
function tools(parent: T.Group) {
  function block(m: T.Material, xyz: XYZ, size: XYZ, r = 0.003, tilt = 0, n = 1) {
    const geo = r ? new RoundedBoxGeometry(...size, n, r) : new T.BoxGeometry(...size)
    const o = add(parent, 'Trim', geo, m, ...xyz)
    o.rotation.z = tilt
    return o
  }
  function disc(m: T.Material, c: XYZ, r: number, d: number, n = 24, r0 = r) {
    return add(parent, 'Switch', new T.CylinderGeometry(r, r0, d, n).rotateX(PI / 2), m, ...c)
  }
  function ring(m: T.Material, c: XYZ, r: number, d: number, n = 36) {
    return add(parent, 'Band', new T.TorusGeometry(r, d, 6, n), m, ...c)
  }
  function pipe(m: T.Material, r: number, points: XYZ[], n = 16) {
    return trace(
      parent,
      'Piping',
      m,
      r,
      points.map((p) => V(...p)),
      8,
      false,
      n,
    )
  }
  return { block, disc, ring, pipe, ...facets(parent, 1) }
}
// Instrument coordinates have +z pointing at the driver, +x to the right.
function facing(g: T.Group, name: string, xyz: XYZ, tilt: number) {
  const node = group(g, name)
  node.position.set(...xyz)
  node.rotation.set(0, PI / 2, tilt, 'ZXY')
  return node
}

const SEAT = [
  // Length along seat, X, Y, half-width, depth of lateral support.
  [0, -1.586, 0.372, 0.247, 0.026],
  [0.075, -1.589, 0.431, 0.269, 0.047],
  [0.128, -1.549, 0.47, 0.274, 0.057],
  [0.277, -1.392, 0.452, 0.274, 0.081],
  [0.452, -1.224, 0.425, 0.261, 0.091],
  [0.523, -1.16, 0.437, 0.262, 0.105],
  [0.583, -1.131, 0.487, 0.258, 0.124],
  [0.764, -1.084, 0.656, 0.259, 0.151],
  [0.944, -1.033, 0.84, 0.26, 0.124],
  [1.089, -0.998, 0.983, 0.259, 0.086],
  [1.21, -0.967, 1.099, 0.251, 0.051],
  [1.291, -0.946, 1.177, 0.226, 0.024],
  [1.319, -0.933, 1.192, 0.21, 0.014],
]
function bucket(cab: T.Group, m: Trim, z: number) {
  const seat = group(cab, z > 0 ? 'Driver' : 'Passenger')
  seat.position.z = z
  const { block, beam } = tools(seat)
  const end = 1.319
  const surface = (t: number, k: number, side = 0) => {
    const x = spline(SEAT, t),
      y = spline(SEAT, t, 2),
      w = spline(SEAT, t, 3)
    const dx = spline(SEAT, t + 0.002) - spline(SEAT, t - 0.002),
      dy = spline(SEAT, t + 0.002, 2) - spline(SEAT, t - 0.002, 2)
    const d = Math.max(1e-6, Math.hypot(dx, dy))
    const a = Math.abs(k)
    const depth =
      spline(SEAT, t, 4) * (smooth(0.54, 0.946, a) - 0.21 * smooth(0.946, 1, a)) +
      0.008 * (1 - a * a)
    const lift = side === 0 ? depth : -0.055 + 0.008 * a
    return V(x - (lift * dy) / d, y + (lift * dx) / d, k * w)
  }
  patch(seat, 'Seat body', m.leather, 32, 94, (u, v) => surface(end * v, 2 * u - 1))
  patch(seat, 'Moulded shell', m.shell, 12, 41, (u, v) => surface(end * v, 2 * u - 1, 1), true)
  for (const s of [-1, 1]) {
    const turn = (t: number, u: number) =>
      surface(t, s)
        .lerp(surface(t, s, 1), u)
        .add(V(0, 0, s * 0.012 * Math.sin(PI * u)))
    patch(seat, 'Side cheek', m.shell, 7, 66, (u, v) => turn(v * end, u), s < 0)
    sweep(seat, 'Shell bead', m.satin, 0.0037, (t) => turn(end * t, 0.17), 79)
    sweep(seat, 'Piping', m.piping, 0.0025, (t) => surface(end * t, s * 0.92), 79)
    const cap = s > 0 ? end : 0
    patch(seat, 'Seat cap', m.leather, 21, 5, (u, v) =>
      surface(cap, 2 * u - 1).lerp(surface(cap, 2 * u - 1, 1), v),
    )
    block(m.satin, [-1.32, 0.31, s * 0.193], [0.487, 0.052, 0.025], 0.012, -0.035)
    block(m.metal, [-1.309, 0.358, s * 0.193], [0.447, 0.053, 0.032], 0.011, -0.035)
    beam(m.chrome, [-0.94, 1.109, s * 0.179], [-0.898, 1.303, s * 0.179], 0.011)
    block(m.dark, [-0.917, 1.21, 0.179 * s], [0.033, 0.018, 0.034], 0.007, -0.191)
  }
  const inset = (x: number, y: number) =>
    surface(mix(0.107, 0.512, y), x * 0.762).add(V(0, 0.004, 0))
  patch(seat, 'Perforated leather', m.grain, 24, 24, (u, v) => inset(2 * u - 1, v))
  for (const s of [-1, 1]) {
    sweep(seat, 'Cushion piping', m.leather, 0.003, (u) => inset(2 * u - 1, s === 1 ? 1 : 0), 20)
    sweep(seat, 'Cushion seam', m.piping, 0.002, (v) => inset(s, v), 31)
  }
  // Full relief for the checkerboard pattern on each backrest.
  const quilt = (u: number, v: number) =>
    surface(0.546 + 0.633 * v, 0.813 * (u * 2 - 1)).add(V(-0.0034, 0, 0))
  patch(seat, 'Inset', m.grain, 32, 57, quilt)
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 5; i++) {
      if ((i + j) % 2) continue
      const relief = (u: number, v: number) => {
        const p = quilt((i + 0.021 + 0.958 * u) / 5, (j + 0.021 + 0.958 * v) / 7)
        const round = (Math.sin(PI * u) * Math.sin(PI * v)) ** 0.46
        return p.add(V(-0.022 * round - 0.001, 0.005 * round, 0))
      }
      patch(seat, 'Tufting', m.pads, 7, 7, relief)
    }
  for (const side of [0, 1]) {
    sweep(seat, 'Backrest seam', m.leather, 0.0025, (t) => quilt(side, t), 38)
    sweep(seat, 'Backrest seam', m.leather, 0.0025, (t) => quilt(t, side), 24)
  }
  patch(seat, 'Embroidery', m.legend, 14, 5, (u, v) =>
    surface(1.185 + 0.073 * v, 0.761 * (u - 0.5)).add(V(-0.003, 0, 0)),
  )
  headrest(seat, m)
  const sign = Math.sign(z)
  block(m.rubber, [-1.165, 0.478, -sign * 0.294], [0.065, 0.135, 0.04], 0.012, 0.2)
  block(m.scarlet, [-1.171, 0.543, -sign * 0.294], [0.047, 0.019, 0.029], 0.005, 0.2)
}

function headrest(parent: T.Group, m: Trim) {
  const g = group(parent, 'Headrest')
  g.position.set(-0.901, 1.317, 0)
  g.rotation.z = -0.157
  const shape = (u: number, v: number, rear = false) => {
    const a = 2 * PI * u
    const round = (k: number, n: number) => Math.sign(k) * Math.pow(Math.abs(k), n)
    const y = Math.sin(a),
      z = Math.cos(a)
    const outside = [0.088 * round(y, 0.414), 0.228 * round(z, 0.414)]
    const inside = [0.057 * round(y, 0.58), 0.016 * round(z, 0.58)]
    const x = rear ? 0.058 : -0.059 - 0.021 * Math.sin(v * PI)
    return V(x, mix(inside[0], outside[0], v), mix(inside[1], outside[1], v))
  }
  for (const back of [false, true]) {
    patch(g, 'Headrest', m.leather, 60, 7, (u, v) => shape(u, v, back), back)
    sweep(g, 'Headrest seam', m.piping, 0.002, (u) => shape(u, 0.926, back), 63)
  }
  for (const t of [0, 1]) {
    patch(g, 'Headrest return', t ? m.leather : m.satin, 60, 5, (u, v) =>
      shape(u, t).lerp(shape(u, t, true), v),
    )
  }
}

// A narrow console in front of the driver leaves the passenger side open when
// the entire front of the vehicle is lifted.
function blockMount(cab: T.Group, m: Trim) {
  const { block, beam } = tools(cab)
  block(m.rubber, [-2.089, 0.25, 0.35], [0.222, 0.094, 0.349], 0.037)
  for (const s of [-1, 1]) {
    const z = 0.35 + s * 0.142
    beam(m.satin, [-2.065, 0.227, z], [-2.054, 0.275, z], 0.014)
    block(m.titanium, [-2.101, 0.363, z], [0.149, 0.119, 0.035], 0.017, 0.965)
    beam(m.satin, [-2.096, 0.401, z - 0.013], [-2.096, 0.401, z + 0.013], 0.019)
  }
}
function column(cab: T.Group, m: Trim) {
  const stations = [
    [0, -2.145, 0.256, 0.151, 0.141],
    [0.09, -2.128, 0.361, 0.145, 0.135],
    [0.57, -1.975, 0.589, 0.114, 0.117],
    [0.838, -1.881, 0.714, 0.125, 0.127],
    [1, -1.825, 0.773, 0.087, 0.1],
  ]
  const post = (t: number, a: number) => {
    const s = Math.sin(a),
      c = Math.cos(a)
    const round = (k: number) => Math.sign(k) * Math.abs(k) ** 0.746
    const w = spline(stations, t, 3) * round(s)
    return V(
      spline(stations, t) - w * 0.783,
      spline(stations, t, 2) + w * 0.621,
      0.35 + spline(stations, t, 4) * round(c),
    )
  }
  patch(cab, 'Steering column', m.shell, 38, 23, (u, v) => post(v, u * 2 * PI), true)
  blockMount(cab, m)
  for (const t of [0.081, 0.701, 0.903])
    sweep(cab, 'Column band', m.titanium, 0.006, (u) => post(t, u * 2 * PI), 38)
  for (const a of [0.617, PI - 0.617])
    sweep(cab, 'Column pinstripe', m.piping, 0.002, (t) => post(0.086 + 0.61 * t, a), 22)
  const housing = facing(cab, 'Gauge pod', [-1.885, 0.902, 0.35], 0.409)
  const { ring, disc, block, beam } = tools(housing)
  block(m.leather, [0, -0.043, -0.063], [0.336, 0.109, 0.138], 0.048, 0, 3)
  block(m.satin, [0, -0.022, -0.063], [0.296, 0.109, 0.14], 0.046, 0, 3)
  block(m.leather, [0, -0.015, -0.121], [0.267, 0.104, 0.067], 0.033, 0, 2)
  block(m.shell, [0, -0.006, -0.14], [0.19, 0.071, 0.037], 0.017)
  block(m.piping, [0, -0.006, -0.159], [0.124, 0.002, 0.003], 0.0004)
  for (const [x, y, r, face] of [
    [-0.122, -0.016, 0.045, m.dials.speed],
    [0, 0, 0.069, m.dials.rpm],
    [0.122, -0.016, 0.045, m.dials.power],
  ] as const) {
    disc(m.metal, [x, y, -0.059], r + 0.011, 0.136, 48, r * 0.88)
    disc(m.satin, [x, y, 0.005], r + 0.008, 0.022, 60)
    disc(m.rubber, [x, y, 0.015], r + 0.001, 0.009, 60)
    ring(m.chrome, [x, y, 0.02], r + 0.004, 0.0029, 62)
    ring(m.piping, [x, y, 0.021], r + 0.0002, 0.0009, 60)
    add(housing, 'Instrument', new T.CircleGeometry(r, 64), face, x, y, 0.0201)
    for (const a of [-1, 1]) disc(m.metal, [x + a * (r + 0.0041), y, 0.023], 0.0018, 0.0016, 8)
  }
  // A sloped metal cowl around the three gauges.
  for (const s of [-1, 1]) {
    const a = V(s * 0.114, -0.066, -0.001)
    beam(m.titanium, [0, -0.132, -0.062], [a.x, a.y, a.z], 0.016)
    block(m.metal, [s * 0.102, 0.035, -0.011], [0.053, 0.036, 0.035], 0.012)
    for (let i = 0; i < 3; i++) {
      const x = s * (0.087 + i * 0.015)
      disc(m.titanium, [x, 0.041, 0.005], 0.0062, 0.013, 12)
      disc(i === 1 ? m.led : m.rubber, [x, 0.041, 0.012], 0.0047, 0.006, 12)
    }
  }
  const base = facing(cab, 'Upper column', [-1.766, 0.761, 0.35], 0.456)
  const b = tools(base)
  b.disc(m.rubber, [0, 0, -0.09], 0.071, 0.139, 40, 0.076)
  for (let i = 0; i < 5; i++)
    b.ring(i === 4 ? m.satin : m.rubber, [0, 0, -0.08 + i * 0.012], 0.072, 0.0042, 38)
  const shifter = (side: number) => {
    b.beam(m.titanium, [0.041 * side, -0.014, -0.085], [0.149 * side, -0.054, -0.072], 0.012, 0.009)
    b.beam(m.rubber, [0.121 * side, -0.044, -0.075], [0.184 * side, -0.068, -0.067], 0.014, 0.015)
    b.beam(m.satin, [0.166 * side, -0.061, -0.069], [0.171 * side, -0.063, -0.069], 0.0145, 0.015)
  }
  shifter(1)
  shifter(-1)
  const wheel = group(base, 'Deora II • steering', true)
  const q = tools(wheel)
  q.disc(m.metal, [0, 0, -0.007], 0.067, 0.045, 42, 0.062)
  q.disc(m.satin, [0, 0, 0.016], 0.066, 0.011, 42)
  q.ring(m.chrome, [0, 0, 0.025], 0.052, 0.0035, 45)
  q.disc(m.leather, [0, 0, 0.028], 0.05, 0.017, 42, 0.052)
  q.ring(m.piping, [0, 0, 0.036], 0.043, 0.001, 38)
  add(wheel, 'Logo', new T.PlaneGeometry(0.074, 0.016), m.badge, 0, 0, 0.0374)
  for (let i = 0; i < 6; i++) {
    const a = (PI * i) / 3
    const x = Math.cos(a) * 0.058,
      y = Math.sin(a) * 0.058
    q.disc(m.titanium, [x, y, 0.024], 0.0038, 0.005, 11)
    q.disc(m.dark, [x, y, 0.0266], 0.0018, 0.0009, 6)
  }
  for (const s of [-1, 1]) {
    // Twin upward grips, with a short return at each thumb button.
    const points: XYZ[] = [
      [s * 0.045, -0.033, -0.009],
      [s * 0.098, -0.055, -0.002],
      [s * 0.15, -0.043, 0.013],
      [s * 0.183, 0.005, 0.025],
      [s * 0.18, 0.052, 0.036],
      [s * 0.152, 0.096, 0.049],
      [s * 0.137, 0.107, 0.053],
    ]
    q.pipe(m.titanium, 0.022, points, 38)
    const curve = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    const path = (t: number) => curve.getPointAt(t)
    const cap = (t: number, mat: T.Material, r: number, d: number) => {
      const button = q.disc(mat, path(t).toArray() as XYZ, r, d, 21)
      button.quaternion.setFromUnitVectors(V(0, 0, 1), curve.getTangentAt(t))
    }
    const grip = new T.CatmullRomCurve3(
      Array.from({ length: 18 }, (_, i) => path(0.394 + (0.533 * i) / 17)),
    )
    add(wheel, 'Grip', new T.TubeGeometry(grip, 29, 0.0252, 12, false), m.rubber)
    const seam = (t: number) => path(0.389 + 0.539 * t).add(V(-s * 0.004, 0, 0.024))
    sweep(wheel, 'Stitch', m.piping, 0.0013, seam, 27)
    for (const t of [0.385, 0.941]) cap(t, m.satin, 0.026, 0.009)
    cap(0.967, m.chrome, 0.024, 0.017)
    cap(0.997, s < 0 ? m.scarlet : m.led, 0.015, 0.007)
    q.pipe(m.satin, 0.009, [
      [0.04 * s, 0.016, 0],
      [0.095 * s, -0.009, 0.017],
      [0.153 * s, -0.021, 0.023],
    ])
    const b = q.block(m.metal, [s * 0.101, -0.031, 0.002], [0.11, 0.052, 0.021], 0.009, 0.03 * s)
    b.rotation.y = -0.138 * s
    for (let i = 0; i < 3; i++) {
      q.disc(m.rubber, [s * (0.081 + i * 0.018), -0.032, 0.017 + i * 0.0025], 0.008, 0.008, 16)
      q.disc(
        i === 1 ? m.led : m.satin,
        [s * (0.081 + i * 0.018), -0.032, 0.022 + i * 0.0025],
        0.003,
        0.002,
        10,
      )
    }
  }
  return (angle: number) => {
    wheel.rotation.z = angle
  }
}

function floor(cab: T.Group, m: Trim) {
  const { block, beam, pipe } = tools(cab)
  block(m.upholstery, [-1.49, 0.179, 0], [1.33, 0.061, 1.422], 0.027)
  block(m.upholstery, [-1.256, 0.282, 0], [0.851, 0.217, 1.418], 0.084, 0.015, 3)
  block(m.upholstery, [-0.889, 0.636, 0], [0.097, 0.933, 1.431], 0.044, -0.102, 2)
  for (const s of [-1, 1]) {
    const z = 0.35 * s
    block(m.carpet, [-1.931, 0.215, z], [0.49, 0.026, 0.589], 0.012)
    for (const k of [-1, 1]) {
      block(m.piping, [-1.932, 0.229, z + k * 0.269], [0.426, 0.002, 0.005], 0.001)
    }
    for (let i = 0; i < 6; i++)
      block(m.rubber, [-1.796 - 0.034 * i, 0.232, z], [0.012, 0.008, 0.39], 0.002)
    // Wheel-housing liners with a compound radius at the shoulder.
    const side = (u: number, v: number) => {
      const a = mix(0.114, PI - 0.157, u)
      const x = -1.395 - 0.573 * Math.cos(a)
      const y = 0.405 + 0.512 * Math.sin(a)
      const w = smooth(0.69, 1, v)
      return V(
        x - 0.038 * w * Math.cos(a),
        y * mix(0.391, 1, Math.sin(v * PI * 0.5)),
        s * (0.675 + 0.218 * w),
      )
    }
    patch(cab, 'Wheel housing', m.upholstery, 36, 18, side)
    patch(cab, 'Footwell liner', m.upholstery, 34, 6, (u, v) =>
      side(u, 0).lerp(V(side(u, 0).x, 0.177, 0.675 * s), v),
    )
    sweep(cab, 'Bead', m.leather, 0.009, (t) => side(t, 0.956), 47)
    const arm = (t: number) => side(mix(0.271, 0.836, t), 0.953)
    sweep(cab, 'Cockpit surround', m.leather, 0.022, arm, 42)
    sweep(cab, 'Leather seam', m.piping, 0.002, (u) => arm(u).add(V(0, 0.009, -0.02 * s)), 35)
    const a = arm(0.218),
      b = arm(0.814)
    pipe(
      m.satin,
      0.014,
      [
        [a.x, a.y, a.z],
        [a.x + 0.089, a.y + 0.069, a.z - 0.066 * s],
        [b.x - 0.078, b.y + 0.102, b.z - 0.066 * s],
        [b.x, b.y, b.z],
      ],
      26,
    )
    block(m.upholstery, [-2.154, 0.349, z], [0.083, 0.358, 0.71], 0.045, -0.018)
  }
  // Curve the upper plinth into the nose of the truck, with a recessed inset
  // behind the foot controls and a matching pad on the passenger side.
  const bolster = (u: number, v: number) => {
    const z = 2 * u - 1
    return V(
      -2.147 + 0.024 * z * z - 0.055 * v,
      0.474 + 0.058 * Math.sin(v * PI * 0.704),
      z * 0.706,
    )
  }
  patch(cab, 'Lower dash', m.leather, 32, 14, bolster)
  sweep(cab, 'Dash cap', m.satin, 0.0034, (t) => bolster(t, 0.43), 46)
  block(m.rubber, [-2.106, 0.36, -0.32], [0.028, 0.178, 0.473], 0.018)
  for (let i = 0; i < 6; i++)
    block(m.titanium, [-2.092, 0.311 + i * 0.019, -0.32], [0.007, 0.007, 0.386], 0.002)
  for (const [offset, width, height] of [
    [-0.148, 0.049, 0.121],
    [0.058, 0.097, 0.062],
    [0.177, 0.065, 0.116],
  ]) {
    const z = 0.35 + offset
    beam(m.titanium, [-2.162, 0.456, z], [-2.093, 0.332, z], 0.012)
    block(m.satin, [-2.093, 0.317, z], [0.021, height, width], 0.007, 0.315)
    for (let j = 0; j < 5; j++) {
      const y = (j - 2) * height * 0.157
      block(
        m.rubber,
        [-2.082 - y * 0.307, 0.317 + y, z],
        [0.005, 0.005, width - 0.012],
        0.002,
        0.315,
      )
    }
  }
  // Compact extinguisher on the passenger side.
  const bottle = group(cab, 'Extinguisher')
  bottle.position.set(-1.746, 0.409, -0.604)
  bottle.rotation.z = -0.201
  const tube = (m: T.Material, y: number, r: number, h: number, r0 = r) =>
    add(bottle, 'Bottle', new T.CylinderGeometry(r, r0, h, 20), m, 0, y, 0)
  block(m.rubber, [-1.75, 0.403, -0.659], [0.058, 0.257, 0.075], 0.017, -0.201)
  for (const y of [-0.099, 0.078])
    tools(bottle).beam(m.satin, [0, y, -0.041], [0, y, -0.086], 0.019)
  tube(m.metal, 0, 0.042, 0.261)
  tube(m.satin, 0.141, 0.015, 0.029, 0.042)
  for (const y of [-0.099, 0.078]) tube(m.rubber, y, 0.046, 0.027)
  tube(m.scarlet, 0.178, 0.017, 0.045)
  tools(bottle).block(m.satin, [0, 0.196, 0.026], [0.021, 0.009, 0.085], 0.004)
  tools(bottle).pipe(m.rubber, 0.005, [
    [0, 0.178, -0.011],
    [0, 0.179, -0.054],
    [0, 0.126, -0.066],
    [0, 0.004, -0.061],
  ])
  // Polished gated selector and narrow padded divide.
  block(m.leather, [-1.336, 0.428, 0], [0.551, 0.116, 0.102], 0.038)
  block(m.satin, [-1.669, 0.366, 0], [0.237, 0.132, 0.114], 0.048, -0.143, 2)
  block(m.rubber, [-1.679, 0.429, 0], [0.142, 0.008, 0.062], 0.004, -0.143)
  beam(m.chrome, [-1.652, 0.424, 0], [-1.627, 0.532, 0], 0.008)
  oval(cab, 'Shift knob', m.titanium, V(-1.626, 0.536, 0), 0.029, 0.032, 0.026, 20)
  const decal = add(cab, 'Gears', new T.PlaneGeometry(0.101, 0.014), m.cap, -1.677, 0.436, 0.022)
  decal.rotation.set(-PI / 2, 0, -0.143, 'ZXY')
}
export function createCabin(body: T.Group, f: Finish) {
  const cab = group(body, 'Cabin')
  const m = interiors(f)
  floor(cab, m)
  for (const s of [-1, 1]) bucket(cab, m, s * 0.35)
  const steer = column(cab, m)
  return { steer, setStyle: m.setStyle, setRPM: m.dials.setRPM }
}
