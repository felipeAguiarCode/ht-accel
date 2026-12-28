import * as T from 'three'
import {
  type Finish,
  type XYZ,
  V,
  PI,
  add,
  mat,
  patch,
  tex,
  mix,
  clamp,
  spline,
  sweep,
} from './geometry'
import { facets, group, type Field } from './surfaces'
import type { Style } from './car'

// The mark is shared with the flanks. Units are local, in a 512 by 512 square.
export function drawDroneBadge(c: CanvasRenderingContext2D, ink: string, ground: string) {
  c.save()
  c.translate(256, 0)
  c.lineJoin = 'miter'
  const shape = (data: string, fill: string) => {
    c.fillStyle = fill
    c.fill(new Path2D(data))
  }
  for (const k of [1, -1]) {
    c.save()
    c.scale(k, 1)
    shape('M-1 8H169L220 267L139 87H107Q256 266 149 433H166L255 226L208 505H-1Z', ground)
    shape('M54 33H157L185 161L146 65H87Z M216 360L200 478H85L118 446H184Z', ink)
    shape(
      'M10 32H36Q150 141 129 300H102Q110 230 84 129H29L35 201H65Q72 244 66 300H41V240H-1V201H18L16 129H-1V94H14Z',
      ink,
    )
    shape(
      'M80 128Q205 288 130 416H87L115 352H128Q161 265 80 128Z M85 318H111Q96 396 60 441Z M36 318H60Q42 425 15 486H10Z M51 461H83L62 477H40Z',
      ink,
    )
    shape('M-1 266H26Q18 373 -1 447Z', ink)
    c.restore()
  }
  c.restore()
}

const palettes = {
  plain: [0xbeff0a, 0xecffbc, 0x9aff1c],
  ion: [0x00e7ff, 0xe0faff, 0x00a2ff],
  ember: [0xff9019, 0xfff0c9, 0xff4300],
}

function crest() {
  const emblem = mat(0xffffff, 0.31, 0.26)
  emblem.name = 'RD-02 • nose badge'
  emblem.alphaTest = 0.5
  const versions = new Map<Style, T.Texture>()
  function setStyle(style: Style) {
    if (!versions.has(style))
      versions.set(
        style,
        tex(768, 768, (c) => {
          c.scale(1.5, 1.5)
          const ink = '#' + new T.Color(palettes[style][0]).getHexString()
          drawDroneBadge(c, ink, '#0b1017')
        }),
      )
    emblem.map = versions.get(style)!
    emblem.needsUpdate = true
  }
  setStyle('plain')
  return { emblem, setStyle }
}

function screenMaterial() {
  const m = mat(0xffffff, 0.65, 0.32)
  m.name = 'RD-02 • perforated titanium'
  m.map = tex(256, 256, (c) => {
    c.fillStyle = '#020307'
    c.fillRect(0, 0, 256, 256)
    c.lineWidth = 1.5
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 22; j++) {
        const x = 16 * i + (j % 2 ? 8 : 0),
          y = 12.8 * j
        c.beginPath()
        for (let r = 0; r <= 6; r++)
          c.lineTo(x + 8.2 * Math.sin((PI * r) / 3), y + 8.52 * Math.cos((PI * r) / 3))
        c.strokeStyle = '#4d565e'
        c.stroke()
        c.fillStyle = '#1a1d23'
        c.fillRect(x - 1, y - 1, 2, 2)
      }
  })
  m.map.wrapS = m.map.wrapT = T.RepeatWrapping
  m.map.repeat.set(1.75, 1.3)
  return m
}

function materials(f: Finish) {
  const head = mat(0x718ea1, 0.41, 0.125)
  const bar = mat(0x86acbe, 0.39, 0.2)
  const drl = mat(0xb7eb21, 0.23, 0.21)
  const fin = mat(0x313b41, 0.7, 0.28)
  const vane = mat(0x73828e, 0.88, 0.238)
  const air = mat(0x233341, 0.82, 0.3)
  const half = mat(0xf0f3ff, 0.63, 0.265)
  for (const [name, m] of Object.entries({ head, bar, drl, fin, vane, air, half }))
    m.name = 'RD-02 • nose ' + name
  const mesh = screenMaterial()
  const badge = crest()
  return { ...f, head, bar, drl, fin, vane, air, half, mesh, ...badge }
}
type Palette = ReturnType<typeof materials>

// Loft includes a separate rolling bevel along the swept leading edge.
const stations = [
  [-2.46, 0.485, 0.586],
  [-2.21, 0.543, 0.574],
  [-2, 0.594, 0.56],
  [-1.68, 0.674, 0.526],
  [-1.43, 0.744, 0.515],
]
const edge = (x: number) => spline(stations, x, 2)
const crown = (x: number, z: number) => spline(stations, x) - 0.024 * (z / edge(x)) ** 4
const lead = (z: number) => -2.46 + 0.287 * z
const shoulder = (z: number) => 0.577 + 0.003 * z
const surface = (x: number, z: number, gap = 0) => V(x, crown(x, z) + gap, z)

function noseShell(body: T.Group, p: Palette, s: number) {
  const outer = (v: number) => v * shoulder(v)
  const skin = (u: number, v: number) => {
    const x = mix(lead(outer(v)), -1.43, u)
    return surface(x, s * edge(x) * v)
  }
  patch(body, 'Monocoque • cover', p.paint, 33, 12, skin, s > 0)
  const tip = (v: number) => skin(0, v)
  const bevel = (u: number, v: number) => {
    const x = tip(u),
      a = (PI / 2) * v
    return x.add(V(-0.013 * Math.sin(a), 0.013 * (Math.cos(a) - 1), 0))
  }
  patch(body, 'Rolled lip', p.paint, 14, 4, bevel, s > 0)
  const waist = (u: number, v: number) => {
    const a = bevel(u, 1)
    return a.add(V(0.013 * v, -0.101 * v, -s * 0.003 * u * v))
  }
  patch(body, 'Impact beam', p.paint, 14, 4, waist, s > 0)
  const bottom = (u: number, v: number) => {
    const a = waist(u, 1)
    const b = V(-1.43, 0.17, 0.4399 * u * s)
    return a.lerp(b, v)
  }
  const chin = (u: number, v: number) => {
    const front = waist(u, 1)
    return front.lerp(V(-2.272 + 0.207 * u, 0.221, 0.458 * s * u), v)
  }
  patch(body, 'Nose bridge', p.dark, 16, 4, chin, s > 0)
  const keel = (u: number, v: number) => chin(u, 1).lerp(bottom(u, 1), v)
  patch(body, 'Nose floor', p.carbon, 14, 6, keel, s < 0)
  patch(
    body,
    'Cheek',
    p.paint,
    30,
    4,
    (u, v) => skin(u, 1).lerp(waist(1, 1).lerp(V(-1.43, 0.597, 0.52 * s), u), v),
    s < 0,
  )
  patch(
    body,
    'Binnacle wall',
    p.fin,
    14,
    4,
    (u, v) =>
      waist(1, 1)
        .lerp(V(-1.43, 0.597, 0.52 * s), u)
        .lerp(keel(1, u), v),
    s < 0,
  )
  patch(
    body,
    'Vent surround',
    p.dark,
    3,
    4,
    (u, v) => chin(0.85 + 0.15 * u, v).add(V(-0.001, 0, 0)),
    s < 0,
  )
  const inlet = (u: number, v: number) =>
    chin(0.037 + u * 0.753, 0.102 + v * 0.756).add(V(-0.005, 0, 0))
  patch(body, 'Ram air grille', p.mesh, 14, 4, inlet, s < 0)
  for (const y of [0, 1]) sweep(body, 'Intake hem', p.fin, 0.006, (t) => inlet(t, y), 12)
  for (let i = 0; i < 4; i++)
    sweep(
      body,
      'Inlet fence',
      p.air,
      0.005,
      (t) => inlet(0.063 + i * 0.304, t).add(V(-0.002, 0, 0)),
      3,
    )
  patch(
    body,
    'Intake line',
    p.drl,
    12,
    1,
    (u, v) => chin(0.055 + 0.702 * u, 0.873 + v * 0.047).add(V(-0.005, 0, 0)),
    s < 0,
  )
  patch(
    body,
    'Front lip',
    p.carbon,
    14,
    3,
    (u, v) => chin(u, 1).add(V(-0.035 * v, -0.026 * (1 - v), 0)),
    s > 0,
  )
  patch(
    body,
    'Front lip return',
    p.fin,
    14,
    1,
    (u, v) => chin(u, 1).add(V(-0.035, -0.021 * v, 0)),
    s > 0,
  )
}

function grille(body: T.Group, p: Palette) {
  const point = (u: number, v: number) => {
    const q = u * 2 - 1,
      a = Math.abs(q)
    return surface(mix(-2.349 + 0.114 * a, -1.989 - 0.032 * a, v), q * mix(0.328, 0.358, v), 0.0024)
  }
  patch(body, 'Top intake • cells', p.mesh, 22, 7, point, true)
  for (const v of [0, 1]) sweep(body, 'Plenum surround', p.air, 0.009, (t) => point(t, v), 18)
  for (const u of [0, 1]) sweep(body, 'Plenum surround', p.air, 0.009, (t) => point(u, t), 8)
  // Machined cooling vanes float over a dark perforated backing.
  for (let i = -6; i <= 6; i++) {
    const u = 0.5 + i * 0.073
    const cap = (t: number, q: number, e: number) => point(u + q, t).add(V(0.001, e, 0.003 * t))
    patch(
      body,
      'Heat exchanger • vane',
      p.vane,
      9,
      2,
      (t, v) => cap(t, mix(-0.009, 0.009, v), mix(0.009, 0.016, v)),
      true,
    )
    patch(body, 'Heat exchanger • wall', p.fin, 9, 2, (t, v) => cap(t, 0.009, 0.016 * v), true)
    patch(body, 'Heat exchanger • wall', p.air, 9, 2, (t, v) => cap(t, -0.009, 0.009 * v))
  }
  patch(
    body,
    'Racing Drones',
    p.emblem,
    18,
    16,
    (u, v) => surface(mix(-1.967, -1.667, v), (0.5 - u) * 0.321, 0.0032),
    true,
  )
}

function stripes(body: T.Group, p: Palette, s: number) {
  function band(m: T.Material, a: number[], b: number[], ea: number[], eb: number[], h = 0.003) {
    const t = (u: number, v: number) => {
      const x = mix(mix(a[0], b[0], u), mix(ea[0], eb[0], u), v)
      const z = mix(mix(a[1], b[1], u), mix(ea[1], eb[1], u), v)
      return surface(x, s * z, h)
    }
    patch(body, 'Precision vinyl', m, 19, 3, t, s > 0)
  }
  band(p.accent, [-2.429, 0], [-2.297, 0.419], [-2.382, 0], [-2.254, 0.351])
  band(p.accent, [-2.297, 0.419], [-1.899, 0.484], [-2.254, 0.351], [-1.899, 0.451])
  band(p.accent, [-1.899, 0.484], [-1.67, 0.489], [-1.899, 0.451], [-1.675, 0.486])
  band(p.orange, [-2.331, 0.409], [-2.083, 0.482], [-2.317, 0.42], [-2.083, 0.49], 0.004)
  band(p.half, [-1.974, 0.141], [-2.001, 0.358], [-1.94, 0.177], [-1.968, 0.321])
  band(p.half, [-1.974, 0.141], [-1.818, 0.112], [-1.94, 0.177], [-1.812, 0.116])
  band(p.half, [-2.001, 0.358], [-1.844, 0.363], [-1.968, 0.321], [-1.84, 0.351])
  band(p.accent, [-1.795, 0.043], [-1.578, 0.071], [-1.805, 0.079], [-1.573, 0.074])
}

function lightPod(body: T.Group, p: Palette, s: number, wall: Field, top: Field) {
  const face = (u: number, v: number) =>
    wall(0.125 + u * 0.804, 0.12 + v * 0.81).add(V(-0.002, 0, 0))
  patch(body, 'Headlight • bezel', p.seal, 16, 5, face, s > 0)
  for (const t of [0, 1]) sweep(body, 'Nacelle trim', p.vane, 0.003, (q) => face(q, t), 10)
  const cell = (u: number, v: number) =>
    face(0.043 + u * 0.93, 0.045 + 0.136 * v).add(V(-0.003, 0, 0))
  patch(body, 'Locator • light guide', p.drl, 21, 1, cell, s > 0)
  for (let j = 0; j < 7; j++) {
    const center = face(0.105 + j * 0.135, 0.584).add(V(-0.003, 0, 0))
    const direction = V(-1, 0.103, 0.201 * s).normalize()
    const lens = (m: T.Material, r: number, taper: number, z: number, d: number) => {
      const pos = center.clone().addScaledVector(direction, z)
      const part = add(
        body,
        'Diode collimator',
        new T.CylinderGeometry(r, taper, d, 12),
        m,
        ...pos.toArray(),
      )
      part.quaternion.setFromUnitVectors(V(0, 1, 0), direction)
    }
    lens(p.fin, 0.024, 0.028, 0.001, 0.009)
    lens(p.chrome, 0.0225, 0.018, 0.006, 0.003)
    lens(j % 2 === 0 ? p.head : p.bar, 0.016, 0.019, 0.009, 0.006)
    lens(j % 2 === 0 ? p.bar : p.head, 0.009, 0.013, 0.013, 0.0025)
  }
  const slash = (u: number, v: number) =>
    top(mix(0.2, 0.87, u), 0.14 + 0.056 * v).add(V(0, 0.0018, 0))
  patch(body, 'Parking light • inset', p.drl, 10, 2, slash, s < 0)
}

function wing(body: T.Group, p: Palette, s: number) {
  const tip = (u: number) =>
    V(-2.302 + 0.123 * u, 0.517 + 0.017 * u + 0.009 * u ** 3, s * (0.532 + 0.594 * u))
  const rear = (u: number) =>
    V(-2.005 - 0.084 * u ** 0.55, 0.564 - 0.011 * u + 0.025 * u ** 3, s * (0.532 + 0.568 * u))
  const top = (u: number, v: number) =>
    tip(u)
      .lerp(rear(u), v)
      .add(V(-0.009, 0.014 * Math.sin(PI * v), 0))
  const wall = (u: number, v: number) =>
    top(u, 0).add(V(-0.007 * Math.sin(PI * v) + 0.004 * v, -0.102 * v, -s * 0.015 * v))
  const base = (u: number, v: number) =>
    wall(u, 1).lerp(rear(u).add(V(-0.009, -0.057, -s * 0.008)), v)
  patch(body, 'Forward blade', p.paint, 28, 9, top, s < 0)
  patch(body, 'Front wing • face', p.paint, 26, 6, wall, s > 0)
  patch(body, 'Front wing • floor', p.carbon, 20, 6, base, s > 0)
  patch(body, 'Blade • return', p.fin, 20, 4, (u, v) => top(u, 1).lerp(base(u, 1), v), s > 0)
  patch(body, 'Blade • tip', p.paint, 9, 4, (u, v) => top(1, u).lerp(base(1, u), v), s > 0)
  sweep(body, 'Front rail', p.paint, 0.008, (t) => top(t, 0), 26)
  sweep(body, 'Front rail', p.dark, 0.009, (t) => wall(t, 1), 26)
  sweep(body, 'Front rail', p.paint, 0.006, (t) => top(t, 1), 26)
  const fence = (u: number, v: number) => {
    const a = base(0.961, u)
    return a.lerp(V(-2.17 + 0.08 * u, 0.222 + 0.02 * u, s * (1.126 - 0.021 * u)), v)
  }
  patch(body, 'Blade • fence', p.paint, 5, 4, fence, s < 0)
  const inner = (u: number, v: number) => fence(u, v).add(V(0, 0, -0.031 * s))
  patch(body, 'Blade • inboard', p.carbon, 5, 4, inner, s > 0)
  for (const k of [0, 1]) {
    patch(body, 'Blade • edge', p.fin, 4, 2, (u, v) => fence(k, u).lerp(inner(k, u), v))
    sweep(body, 'Outer radius', p.paint, 0.009, (t) => fence(k, t), 8)
  }
  patch(body, 'Blade • edge', p.fin, 4, 2, (u, v) => fence(u, 1).lerp(inner(u, 1), v))
  patch(
    body,
    'Marker foil',
    p.accent,
    7,
    1,
    (u, v) => fence(0.17 + 0.65 * u, 0.729 - 0.133 * u + 0.066 * v).add(V(0, 0, s * 0.002)),
    s < 0,
  )
  const { beam } = facets(body, s)
  beam(p.fin, [-2.064, 0.311, 0.375], [-2.165, 0.414, 0.791], 0.037, 0.022)
  beam(p.chrome, [-2.042, 0.359, 0.39], [-2.148, 0.48, 0.727], 0.016, 0.012)
  const root = (u: number, v: number) => {
    const a = top(0.043, u),
      b = top(0.325, 0.66 * u)
    return a.lerp(b, v).add(V(0, 0.054 * (1 - v) * u - 0.0015, 0))
  }
  patch(body, 'Foreplane gusset', p.paint, 10, 3, root, s > 0)
  patch(
    body,
    'Foreplane gusset return',
    p.fin,
    10,
    3,
    (u, v) => root(1, u).lerp(top(mix(0.043, 0.325, u), 1 - 0.34 * u), v),
    s < 0,
  )
  patch(body, 'Foreplane socket', p.paint, 10, 2, (u, v) => root(u, 0).lerp(top(0.043, u), v))
  lightPod(body, p, s, wall, top)
}

type Piece = [number, number, number]

function plate(
  root: T.Group,
  s: number,
  corners: Piece[],
  p: Palette,
  m: T.Material,
  depth: number,
) {
  const { panel, beam } = facets(root, s)
  const bottom = corners.map(([x, y, z]): XYZ => [x, y - depth, z])
  panel(m, corners)
  panel(p.carbon, [...bottom].reverse())
  for (let i = 0; i < corners.length; i++) {
    const j = (i + 1) % corners.length
    panel(i === 0 ? p.accent : p.fin, [corners[i], corners[j], bottom[j], bottom[i]])
    beam(m, corners[i], corners[j], Math.min(0.005, depth * 0.24))
  }
}
function activeAero(kit: T.Group, p: Palette, s: number) {
  const pivot = group(kit, 'Ion • aileron ' + (s === 1 ? 'L' : 'R'), true)
  pivot.position.set(-2.188, 0.581, 0.888 * s)
  const panel = group(pivot, 'Aileron assembly')
  panel.position.copy(pivot.position).negate()
  const { beam } = facets(kit, s)
  for (const z of [0.733, 1.02]) {
    beam(p.air, [-2.166, 0.508, z], [-2.188, 0.608, z], 0.013)
    beam(p.chrome, [-2.188, 0.6, z - 0.017], [-2.188, 0.6, z + 0.017], 0.012)
  }
  plate(
    panel,
    s,
    [
      [-2.281, 0.598, 0.598],
      [-2.209, 0.6, 1.075],
      [-2.178, 0.622, 1.158],
      [-2.099, 0.634, 1.146],
      [-2.166, 0.636, 0.79],
    ],
    p,
    p.orange,
    0.019,
  )
  plate(
    panel,
    s,
    [
      [-2.204, 0.594, 1.077],
      [-2.179, 0.622, 1.16],
      [-2.095, 0.713, 1.187],
      [-2.127, 0.709, 1.135],
    ],
    p,
    p.paint,
    0.013,
  )
  return pivot
}
function racePack(kit: T.Group, p: Palette, s: number) {
  plate(
    kit,
    s,
    [
      [-2.458, 0.181, 0],
      [-2.393, 0.181, 0.33],
      [-2.265, 0.188, 0.71],
      [-2.238, 0.211, 1.17],
      [-2.108, 0.231, 1.171],
      [-2.092, 0.192, 0.839],
      [-2.03, 0.179, 0.49],
      [-1.941, 0.176, 0],
    ],
    p,
    p.carbon,
    0.031,
  )
  const { beam } = facets(kit, s)
  for (const z of [0.53, 0.95]) {
    const anchor = (v: number): XYZ => [
      mix(-2.202, z < 0.6 ? -2.288 : -2.224, v),
      mix(0.464, z < 0.6 ? 0.176 : 0.198, v),
      mix(z * 0.928, z, v),
    ]
    beam(p.vane, anchor(0), anchor(1), 0.009)
    beam(p.chrome, anchor(0.365), anchor(0.662), 0.013)
    beam(p.fin, anchor(0.909), anchor(1), 0.017, 0.023)
    beam(p.fin, anchor(0), anchor(0.161), 0.023, 0.014)
  }
  plate(
    kit,
    s,
    [
      [-2.279, 0.293, 0.883],
      [-2.228, 0.34, 1.187],
      [-2.124, 0.365, 1.2],
      [-2.154, 0.312, 0.95],
    ],
    p,
    p.carbon,
    0.014,
  )
  plate(
    kit,
    s,
    [
      [-2.239, 0.211, 1.157],
      [-2.188, 0.221, 1.194],
      [-2.082, 0.363, 1.19],
      [-2.136, 0.362, 1.166],
    ],
    p,
    p.paint,
    0.015,
  )
}

export function createNose(body: T.Group, f: Finish) {
  const root = group(body, 'RD-02 • forward fairing')
  const p = materials(f)
  const ion = group(root, 'Ion • active aero', true)
  const ember = group(root, 'Ember • front splitter', true)
  const vanes: T.Group[] = []
  for (const s of [1, -1]) {
    noseShell(root, p, s)
    stripes(root, p, s)
    wing(root, p, s)
    vanes.push(activeAero(ion, p, s))
    racePack(ember, p, s)
  }
  grille(root, p)
  let style: Style = 'plain',
    kit = true,
    lo = false,
    hi = false,
    parking = false,
    boost = 0
  function update() {
    ion.visible = kit && style === 'ion'
    ember.visible = kit && style === 'ember'
    const [tone, white, light] = palettes[style]
    p.drl.color.setHex(tone)
    p.drl.emissive.setHex(light)
    p.drl.emissiveIntensity = 0.19 + boost * 1.2 + (parking || lo || hi ? 1.2 : 0)
    p.head.emissive.setHex(white)
    p.head.emissiveIntensity = hi ? 7 : lo ? 3 : parking ? 0.25 : 0.05
    p.bar.emissive.setHex(white)
    p.bar.emissiveIntensity = hi ? 5 : lo ? 1.4 : parking ? 0.19 : 0.03
    for (const pivot of vanes) pivot.rotation.z = boost * 0.242
  }
  update()
  return {
    setStyle(next: Style) {
      style = next
      p.setStyle(style)
      update()
    },
    setKit(enabled: boolean) {
      kit = enabled
      update()
    },
    lights(low: boolean, _brake = false, high = false, park = false) {
      lo = low
      hi = high
      parking = park
      update()
    },
    setBoost(level: number) {
      boost = clamp(level)
      update()
    },
  }
}
