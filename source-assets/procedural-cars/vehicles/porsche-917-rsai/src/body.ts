import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, V, add, mat, spline, mix, smooth, PI, sweep, patch, tex } from './geometry'
import type { Style } from './car'
import type { Livery } from './livery'
import { facets, group, hinge } from './surfaces'
import { createOptics } from './optics'
const NOSE = -2.36
// Station, half-breadth, spine height, roll at shoulder.
// The sharp returns around the exposed wheels are intentionally short.
const stations = [
  [NOSE, 0.951, 0.173, 0.066],
  [-2.242, 0.987, 0.218, 0.077],
  [-2.095, 0.991, 0.268, 0.078],
  [-1.85, 0.975, 0.323, 0.066],
  [-1.645, 0.942, 0.361, 0.059],
  [-1.557, 0.869, 0.379, 0.056],
  [-1.519, 0.692, 0.384, 0.044],
  [-1.467, 0.596, 0.395, 0.026],
  [-1.385, 0.578, 0.41, 0.021],
  [-0.769, 0.582, 0.492, 0.024],
  [-0.693, 0.601, 0.496, 0.027],
  [-0.604, 0.697, 0.496, 0.036],
  [-0.57, 0.876, 0.496, 0.057],
  [-0.521, 0.927, 0.496, 0.067],
  [-0.374, 0.969, 0.496, 0.074],
  [0.058, 0.978, 0.496, 0.069],
  [0.447, 0.963, 0.496, 0.066],
  [0.769, 0.95, 0.496, 0.063],
  [0.88, 0.933, 0.497, 0.06],
  [1.085, 0.834, 0.503, 0.062],
  [1.243, 0.685, 0.504, 0.054],
  [1.342, 0.644, 0.499, 0.046],
  [1.63, 0.637, 0.481, 0.029],
  [2.024, 0.63, 0.451, 0.028],
  [2.26, 0.615, 0.421, 0.033],
  [2.339, 0.594, 0.391, 0.037],
]
const width = (x: number) => spline(stations, x)
const project = (x: number, z: number) =>
  x + (0.078 * z * z + 0.155 * z ** 8) * smooth(-1.615, NOSE, x)
function field(x: number, z: number) {
  const v = Math.abs(z) / width(x),
    roll = spline(stations, x, 3)
  const shoulder = smooth(0.22, 0.82, v)
  const hip = 0.008 * smooth(-1.05, -0.42, x) * smooth(1.45, 0.84, x)
  const around = 0.018 * smooth(-1.566, -2.19, x)
  const lamp = 0.099 * smooth(0.528, 0.63, v) * smooth(-1.81, -2.36, x)
  const y =
    lamp +
    spline(stations, x, 2) +
    hip * shoulder +
    around * v ** 2 -
    roll * (0.237 * v * v + 0.373 * v ** 6 + 0.39 * v ** 18)
  return V(project(x, z), y, z)
}

const nose = (z: number) => field(NOSE, z)
const edge = (x: number, s: number) => field(x, width(x) * s)
const section = (x: number, s: number, v: number) => {
  const p = edge(x, s),
    t = smooth(-0.71, -0.3, x) * smooth(1.42, 1.017, x)
  const keel = 0.081 + 0.071 * smooth(-1.63, -2.26, x) - 0.018 * t + 0.068 * smooth(1.17, 2.21, x)
  const inset = t * (0.139 * Math.sin(Math.PI * v) ** 2 + 0.083 * (1 - v)) + 0.018 * (1 - v) ** 2
  p.x += 0.018 * (1 - v)
  p.z += s * (0.008 * Math.sin(v * PI) - inset)
  p.y = mix(keel, p.y, v)
  return p
}
export function createBody(body: T.Group, car: T.Group, f: Finish, kit: Livery) {
  const { paint, dark, chrome, seal } = f
  const carbon = mat(0x14191e, 0.42, 0.356)
  carbon.name = 'RS • woven carbon'
  carbon.map = tex(256, 256, (c) => {
    c.fillStyle = '#b8bdc4'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 32; j++) {
        c.fillStyle = (i - j + 32) % 4 < 2 ? '#c6ccd5' : '#f2f2ff'
        c.fillRect(i * 8, j * 8, 8, 8)
      }
  })
  carbon.map.wrapS = carbon.map.wrapT = T.RepeatWrapping
  carbon.map.repeat.set(7, 4)
  const metal = mat(0x595e68, 0.86, 0.245)
  metal.name = 'RS • satin steel'
  const accent = mat(0xc5ff07, 0.16, 0.235)
  accent.name = 'RS • high visibility'
  const marker = mat(0xc5ff07, 0.22, 0.229)
  marker.name = 'RS • marker'
  const block = (
    g: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.003,
    n = 'Bracket',
  ) => add(g, n, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  const pin = (g: T.Group, m: T.Material, p: T.Vector3, r: number, h = 0.005) =>
    add(g, 'Captive pin', new T.CylinderGeometry(r, r, h, 24), m, p.x, p.y, p.z)
  const marks = group(body, 'Service markings', true)
  const kitWings = group(body, 'Turning vanes', true)
  const variants = {
    plain: group(kitWings, 'Test aero'),
    gulf: group(kitWings, 'Endurance aero'),
    hippie: group(kitWings, 'Sprint aero'),
  }
  const iris = group(body, 'Sensor array', true)
  const covers: T.Group[] = []
  const deck = (a: number, b: number, zs: number, ze: number, tag: string, s: number) => {
    kit.panel(
      body,
      tag,
      0,
      52,
      Math.max(12, Math.ceil((b - a) * 78)),
      (u, v) => {
        const x = mix(a, b, v)
        return field(x, s * mix(zs, ze || width(x), u))
      },
      s < 0,
    )
  }
  const foil = hinge(car, 'Wing', 2.154, 0.423)
  const wingKit = group(foil.skin, 'Wing kit', true)
  const aeros = {
    plain: group(wingKit, 'Low drag'),
    gulf: group(wingKit, 'Long plane'),
    hippie: group(wingKit, 'End plates'),
  }
  for (const s of [1, -1]) {
    const { beam, panel, quad } = facets(body, s)
    deck(NOSE, 1.264, 0, 0, 'Monocoque', s)
    deck(1.264, 2.134, 0.464, 0, 'Side rails', s)
    deck(2.134, 2.339, 0, 0, 'Bridge', s)
    // Wheel apertures and the undercut side between axles.
    for (const [a, b] of [
      [NOSE, -1.47],
      [-1.47, -0.667],
      [-0.667, 1.265],
      [1.265, 2.339],
    ]) {
      const flank = (u: number, v: number) => section(mix(a, b, u), s, v)
      kit.panel(
        body,
        'Undercut',
        s,
        Math.ceil((b - a) * 88),
        30,
        (u, v) => flank(u, mix(0.236, 1, v)),
        s < 0,
      )
      patch(
        body,
        'Carbon tub',
        carbon,
        Math.ceil((b - a) * 74),
        9,
        (u, v) => flank(u, v * 0.236),
        s < 0,
      )
      patch(
        body,
        'Venturi floor',
        dark,
        Math.ceil((b - a) * 64),
        12,
        (u, v) => {
          const p = flank(u, 0)
          p.y += 0.012 * (1 - v)
          p.z *= v
          return p
        },
        s < 0,
      )
      sweep(body, 'Paint break', seal, 0.0022, (t) => flank(t, 0.241), 68)
    }
    for (const x of [-0.653, 0.875, 1.264]) {
      sweep(body, 'Panel line', seal, 0.0021, (t) =>
        field(x, s * mix(x === 0.875 ? 0 : 0.321, width(x), t)).add(V(0, 0.0009, 0)),
      )
      sweep(body, 'Return', seal, 0.002, (t) => section(x, s, t))
    }
    // Sandwich floor with replaceable skid strips.
    const sill = (u: number, v: number, dy = 0) => {
      const x = mix(-0.61, 1.387, u)
      const z = 0.611 + (0.352 + 0.053 * u) * Math.sin(PI * u) ** 0.28
      return V(
        x,
        0.064 + 0.048 * u ** 8 + 0.014 * (1 - v) ** 3 + 0.008 * Math.sin(PI * u) + dy,
        s * mix(0.556, z, v),
      )
    }
    for (const d of [0, -0.025])
      patch(body, 'Side splitter', carbon, 82, 9, (u, v) => sill(u, v, d))
    patch(body, 'Wear strip', metal, 82, 3, (u, v) => sill(u, 1, -0.025 * v))
    sweep(body, 'Accent rail', accent, 0.006, (u) => sill(u, 1, -0.004), 84)
    // Broad side radiator intake, vertical bar and gurneys.
    const port = (u: number, v: number) => {
      const p = section(mix(-0.322, 1.017, u), s, 0.1 + 0.396 * v)
      p.z += s * 0.006
      return p
    }
    patch(body, 'Cooling tunnel', seal, 71, 14, port)
    for (const v of [0, 1]) sweep(body, 'Side duct lip', carbon, 0.009, (u) => port(u, v))
    for (let i = 0; i < 37; i++)
      sweep(
        body,
        'Core',
        metal,
        0.002,
        (u) => port(0.62 + i * 0.009 + 0.017 * u, 0.063 + 0.865 * u),
        5,
      )
    for (const d of [0.003, 0.4, 0.976])
      sweep(body, 'Splitter spar', carbon, 0.013, (u) => port(d + 0.017 * u, u), 12)
    // Inboard wishbones and pushrods are exposed through all four wheel cutouts.
    for (const front of [true, false]) {
      const x = front ? -1.08 : 1.87,
        y = front ? 0.345 : 0.409
      for (const layer of [-1, 1]) {
        const cy = y + layer * 0.079
        for (const k of [-1, 1]) {
          beam(carbon, [x + 0.244 * k, cy - 0.065, 0.431], [x + 0.025 * k, cy, 0.843], 0.024, 0.017)
          beam(metal, [x + 0.276 * k, cy - 0.074, 0.403], [x + 0.19 * k, cy - 0.055, 0.538], 0.028)
          beam(chrome, [x + 0.112 * k, cy - 0.019, 0.698], [x + 0.025 * k, cy, 0.813], 0.011)
        }
      }
      beam(metal, [x, y, 0.5], [x, y, 0.942], 0.038)
      beam(chrome, [x, y, 0.673], [x, y, 0.739], 0.041)
      beam(accent, [x + 0.122, y - 0.061, 0.533], [x - 0.023, y + 0.073, 0.8], 0.012)
      for (let i = 0; i < 4; i++)
        beam(dark, [x, y, 0.621 + i * 0.018], [x, y, 0.634 + i * 0.018], 0.048)
      for (const k of [-1, 1]) {
        const p = field(x + k * 0.228, s * (front ? 0.527 : 0.582))
        pin(body, seal, p, 0.013)
        pin(body, metal, p, 0.009, 0.008)
      }
    }
    // Flush service hatches and two captive latches.
    const cap = field(0.556, 0.806 * s)
    for (const [h, r, m] of [
      [0.002, 0.077, dark],
      [0.004, 0.069, metal],
      [0.006, 0.064, carbon],
      [0.007, 0.049, dark],
    ] as const)
      pin(marks, m, cap.clone().add(V(0, h, 0)), r).rotation.x = 0.09 * s
    const latch = field(0.757, 0.776 * s)
    pin(marks, metal, latch, 0.042, 0.011)
    pin(marks, seal, latch, 0.037, 0.013)
    block(marks, chrome, latch.x, latch.y + 0.007, latch.z, 0.049, 0.004, 0.007)
    for (let i = 0; i < 6; i++)
      pin(
        marks,
        chrome,
        cap.clone().add(V(0.06 * Math.cos((i * PI) / 3), 0.011, s * 0.06 * Math.sin((i * PI) / 3))),
        0.003,
        0.003,
      )
    for (const z of [0.558, 0.886]) {
      const p = field(-0.482, s * z)
      pin(body, seal, p, 0.012)
      pin(body, chrome, p, 0.008, 0.009)
    }
    // Midship vanes vary by trim.
    for (const [name, g] of Object.entries(variants)) {
      const { panel: fin, beam: rail } = facets(g, s)
      const n = name === 'gulf' ? 2 : name === 'hippie' ? 3 : 1
      for (let i = 0; i < n; i++) {
        const x = 0.82 - i * 0.206
        const h = name === 'plain' ? 0.089 : name === 'gulf' ? 0.142 : 0.172
        fin(
          carbon,
          [
            [x - 0.191, 0.078, 0.952],
            [x + 0.049, 0.079, 0.953],
            [x + 0.046, h + 0.038, 0.943],
            [x - 0.046, h + 0.015, 0.95],
          ],
          0.004,
        )
        rail(accent, [x - 0.046, h + 0.016, 0.95], [x + 0.046, h + 0.039, 0.943], 0.004)
      }
      if (name !== 'plain') {
        fin(
          carbon,
          [
            [-2.088, 0.091, 0.981],
            [-1.69, 0.147, 0.967],
            [-1.688, 0.16, 1.036],
            [-1.934, 0.104, 1.061],
          ],
          0.003,
        )
        rail(accent, [-1.688, 0.163, 1.036], [-1.934, 0.107, 1.061], 0.005)
      }
    }
    // Heat-exchanger doors swing out from the sides of the exposed motor.
    const cover = group(car, s > 0 ? 'Intake_L' : 'Intake_R')
    cover.position.set(1.275, 0.501, 0.478 * s)
    const shell = group(cover, 'Intercooler hood')
    shell.position.copy(cover.position).negate()
    covers.push(cover)
    const intake = (u: number, v: number) => {
      const x = mix(1.06, 1.751, u)
      const z = s * (0.473 + (0.136 + 0.013 * Math.sin(PI * u)) * v)
      const p = field(x, z)
      p.y +=
        0.016 +
        0.078 * Math.sin(PI * (0.156 + 0.844 * u)) ** 0.78 +
        0.037 * (1 - u) ** 7 -
        0.016 * v ** 5
      return p
    }
    patch(shell, 'Cooling scoop', carbon, 54, 14, intake)
    for (const j of [0, 1]) {
      patch(shell, 'Duct return', carbon, 38, 3, (u, v) => {
        const p = intake(u, j)
        return p.lerp(field(p.x, p.z), v)
      })
      sweep(shell, 'Aluminium runner', metal, 0.004, (t) => intake(t, j))
    }
    patch(shell, 'Induction', seal, 24, 5, (u, v) => {
      const p = intake(0, u)
      return p.lerp(field(p.x, p.z), v)
    })
    sweep(shell, 'Airbox accent', accent, 0.006, (u) => intake(0, u))
    for (let i = 1; i <= 6; i++) {
      const p = intake(0, i / 7)
      const q = field(p.x, p.z)
      sweep(
        shell,
        'Mouth grille',
        metal,
        0.002,
        (t) =>
          p
            .clone()
            .lerp(q, t)
            .add(V(-0.002, 0, 0)),
        6,
      )
    }
    for (let i = 0; i < 16; i++) {
      const x = 1.173 + i * 0.034
      const p = field(x, s * 0.539)
      block(body, metal, x, p.y + 0.006, p.z, 0.012, 0.01, 0.115)
    }
    // Rear shoulders share a central cooling aperture, the tail drops into a diffuser.
    patch(body, 'Heat shield', dark, 64, 4, (u, v) => {
      const p = field(mix(1.264, 2.134, u), s * 0.464)
      p.y = mix(0.142, p.y, v)
      return p
    })
    for (const x of [1.264, 2.134])
      patch(body, 'Heat shield', dark, 22, 4, (u, v) => {
        const p = field(x, s * 0.464 * u)
        p.y = mix(0.345, p.y, v)
        return p
      })
    patch(body, 'Tail return', paint, 35, 6, (u, v) => {
      const p = field(2.339, u * s * 0.594)
      return p.lerp(V(2.343, 0.32, p.z), v)
    })
    block(body, seal, 2.345, 0.352, s * 0.29, 0.026, 0.036, 0.574, 0.012)
    block(body, dark, 2.322, 0.229, s * 0.477, 0.059, 0.202, 0.224, 0.017)
    for (let i = 0; i < 6; i++) {
      block(body, metal, 2.354, 0.16 + 0.025 * i, s * 0.477, 0.009, 0.004, 0.192)
    }
    block(body, carbon, 2.217, 0.129, s * 0.308, 0.278, 0.022, 0.625)
    for (let i = 0; i <= 2; i++) {
      const z = 0.075 + i * 0.234
      panel(
        carbon,
        [
          [1.788, 0.083, z],
          [2.235, 0.063, z],
          [2.403, 0.08, z],
          [2.365, 0.142, z],
          [1.788, 0.142, z],
        ],
        0.005,
      )
      beam(accent, [2.403, 0.08, z], [2.365, 0.142, z], 0.005)
    }
    quad(seal, [2.16, 0.132, 0.36], [2.35, 0.132, 0.36], [2.35, 0.331, 0.36], [2.16, 0.331, 0.36])
    for (const [name, g] of Object.entries(aeros)) {
      const long = name === 'gulf',
        high = name === 'hippie'
      const span = high ? 1.071 : long ? 0.719 : 0.598
      const level = high ? 0.843 : long ? 0.646 : 0.456
      const { panel: blade, beam: rib } = facets(g, s)
      const airfoil = (u: number, v: number, k: number) => {
        const chord = (high ? 0.253 : long ? 0.218 : 0.166) * (1 - 0.104 * u * u)
        return V(
          2.143 + 0.054 * u * u + chord * v,
          level +
            0.01 * u * u +
            (high ? 0.066 : 0.029) * v ** 2 +
            k * 0.018 * Math.sin(PI * (0.039 + 0.91 * v)) ** 0.68,
          s * span * u,
        )
      }
      for (const d of [-1, 1])
        patch(g, 'Rear airfoil', d === 1 ? carbon : dark, 46, 20, (u, v) => airfoil(u, v, d))
      sweep(g, 'Gurney', accent, 0.006, (u) => airfoil(u, 1, 1))
      const base = high ? 0.315 : 0.411
      blade(
        carbon,
        [
          [2.168, 0.244, base],
          [2.21, 0.249, base],
          [2.281, level + 0.011, base],
          [2.187, level, base],
        ],
        0.005,
      )
      if (high || long) {
        blade(
          high ? accent : carbon,
          [
            [2.13, level - 0.107, span],
            [2.43, level - 0.1, span],
            [2.459, level + 0.083, span],
            [2.167, level + 0.062, span],
          ],
          0.007,
        )
        rib(
          high ? carbon : accent,
          [2.167, level + 0.062, span],
          [2.459, level + 0.083, span],
          0.009,
        )
      }
    }
  }
  block(body, seal, 2.119, 0.242, 0, 0.033, 0.19, 0.707)
  for (let j = -14; j <= 14; j++) block(body, metal, 2.146, 0.239, j * 0.023, 0.011, 0.16, 0.004)
  const optics = createOptics(body, f, nose, accent, marker, carbon, metal, iris)
  const setStyle = (mode: Style) => {
    for (const key of ['plain', 'hippie', 'gulf'] as const) {
      variants[key].visible = aeros[key].visible = key === mode
    }
    const c = mode === 'plain' ? 0xc5ff07 : mode === 'gulf' ? 0xff5800 : 0xa8ed17
    accent.color.setHex(c)
    marker.color.setHex(c)
    marker.emissive.setHex(c)
  }
  const setKit = (on: boolean) => {
    marks.visible = kitWings.visible = on
  }
  const setHood = (shut: boolean) => {
    covers.forEach((q, i) => (q.rotation.x = shut ? 0 : (i ? 1 : -1) * 1.149))
  }
  const raiseSpoiler = (a: number) => {
    foil.axis.position.y = 0.423 + 0.131 * a
    foil.axis.rotation.z = 0.188 * a
  }
  return {
    setStyle,
    setKit,
    lights: optics,
    setHood,
    raiseSpoiler,
    setScreen: (on: boolean) => (iris.visible = on),
  }
}
