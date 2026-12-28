import type { Style } from './car'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { add, mat, clamp, patch, PI, trace, tex, V, type Finish, type XYZ } from './geometry'

const SHAFT_X = 1.72
const FAN_TOP = 0.543
const CENTERS = [1.43, 1.54, 1.65, 1.76, 1.87, 1.98]

function finish(name: string, color: number, metalness = 0.7, roughness = 0.29) {
  const m = mat(color, metalness, roughness)
  m.name = name
  return m
}

// An exposed hybrid V12 for the concept. The two six-runner banks feed
// separate headers. The axial impeller spins independently from its duct.
export function createEngine(body: T.Group, f: Finish) {
  const { seal, dark, chrome } = f
  const iron = finish('V12 • crankcase', 0x393f48, 0.64, 0.41)
  const alloy = finish('Machined aluminium', 0xcaced1, 0.68, 0.28)
  const lips = finish('V12 • inlet lips', 0xecdfc0, 0.82, 0.2)
  const brass = finish('Brass couplings', 0xe8ae48, 0.66, 0.26)
  const horn = finish('Intake trumpets', 0xc99d5d, 0.71, 0.25)
  const blade = finish('Cooling fan • titanium', 0xd8dbe2, 0.59, 0.28)
  const enamel = finish('Black ceramic', 0x161925, 0.39, 0.29)
  const cable = finish('Ignition leads', 0x333842, 0.16, 0.44)
  const accent = finish('Hybrid • insulated bus', 0xc5ff07, 0.17, 0.27)
  const titanium = finish('Titanium exhaust', 0xbab6b2, 0.81, 0.29)
  const violet = finish('Titanium • oxide', 0x706589, 0.73, 0.26)
  const cyan = finish('Titanium • temper', 0x416f99, 0.74, 0.23)
  const manifold = finish('V12 • headers', 0x99764e, 0.69, 0.42)
  const core = finish('917 • exhaust temperature', 0x050406, 0.07, 0.68)
  const liner = finish('Refractory liner', 0x131216, 0.29, 0.53)
  // Radiant heat is strongest against the tube wall. Keep a dark lumen
  // in the centre so the collector still reads as hollow at maximum load.
  core.emissive.setHex(0xffb540)
  core.emissiveMap = tex(192, 192, (c) => {
    const radiant = c.createRadialGradient(96, 96, 0, 96, 96, 96)
    for (const [stop, color] of [
      [0, '#210500'],
      [0.34, '#410800'],
      [0.51, '#891700'],
      [0.62, '#b53508'],
      [0.83, '#ffd987'],
      [0.96, '#ee6b2c'],
      [1, '#b62e18'],
    ] as const) {
      radiant.addColorStop(stop, color)
    }
    c.fillStyle = radiant
    c.fillRect(0, 0, 192, 192)
  })
  core.emissiveMap.name = 'V12 • radial exhaust heat'
  liner.emissive.setHex(0xff3604)
  const fan = new T.Group()
  fan.name = 'Cooling_fan'
  fan.position.set(SHAFT_X, FAN_TOP, 0)
  body.add(fan)
  type Surface = T.Material
  const box = (m: Surface, p: XYZ, d: XYZ, r = 0, parent = body) =>
    add(parent, m.name, r ? new RoundedBoxGeometry(...d, 1, r) : new T.BoxGeometry(...d), m, ...p)
  const cyl = (
    m: Surface,
    p: XYZ,
    r: number,
    h: number,
    axis: 'x' | 'y' | 'z' = 'y',
    n = 16,
    top = r,
    parent = body,
  ) => {
    const mesh = add(parent, m.name, new T.CylinderGeometry(top, r, h, n), m, ...p)
    if (axis === 'x') mesh.rotation.z = -PI / 2
    if (axis === 'z') mesh.rotation.x = PI / 2
    return mesh
  }
  function hose(m: Surface, r: number, ...controls: XYZ[]) {
    const path = controls.map((p) => V(...p))
    return trace(
      body,
      m.name,
      m,
      r,
      path,
      r > 0.01 ? 8 : 5,
      false,
      Math.max(7, path.length * 2 - 1),
    )
  }
  function turned(parent: T.Group, m: Surface, origin: XYZ, profile: number[][], steps = 28) {
    const points = profile.map(([r, y]) => new T.Vector2(r, y))
    return add(parent, m.name, new T.LatheGeometry(points, steps), m, ...origin)
  }
  function nut(p: XYZ, size = 0.005, parent = body) {
    cyl(alloy, p, size * 1.24, 0.0018, 'y', 10, size * 1.24, parent)
    cyl(brass, [p[0], p[1] + 0.0028, p[2]], size, 0.0045, 'y', 6, size, parent)
  }
  const tags = [-1, 1].map((side) => {
    const m = mat(0xffffff, 0.23, 0.31)
    m.name = 'V12 • cylinder tags'
    m.map = tex(1536, 160, (c) => {
      c.fillStyle = '#101214'
      c.fillRect(0, 0, 1536, 160)
      c.fillStyle = '#f9f6e3'
      c.textAlign = 'center'
      c.font = '900 78px Arial'
      c.fillText('P O R S C H E', 768, 84, 640)
      c.font = '700 39px Arial'
      c.fillText('R S   •   H Y B R I D   V 1 2', 768, 133)
      for (let i = 0; i < 6; i++) {
        const n = side === 1 ? i + 1 : 12 - i
        const x = (i < 3 ? 88 : 1162) + (i % 3) * 143
        c.beginPath()
        c.arc(x, 80, 55, 0, 2 * PI)
        c.lineWidth = 4
        c.strokeStyle = '#cbc7b9'
        c.stroke()
        c.font = 'bold 61px Arial'
        c.fillText(String(n), x, 100)
      }
    })
    return m
  })
  function rail(side: number) {
    const railZ = side * 0.383
    const y = 0.486
    const mount = box(enamel, [SHAFT_X, y, railZ], [0.646, 0.021, 0.064], 0.006)
    mount.rotation.x = side * 0.25
    const point = (u: number, v: number, h: number) => {
      const q = (0.5 - v) * 0.057
      return V(
        SHAFT_X + (u - 0.5) * 0.562 * side,
        y + h * Math.cos(0.25) - q * Math.sin(0.25),
        railZ + side * (q * Math.cos(0.25) + h * Math.sin(0.25)),
      )
    }
    patch(body, 'Cylinder sequence', tags[side === 1 ? 1 : 0], 2, 2, (u, v) => point(u, v, 0.0115))
    for (const edge of [0, 1]) {
      trace(
        body,
        'Enamel surround',
        lips,
        0.0016,
        [point(-0.03, edge, 0.011), point(1.03, edge, 0.011)],
        6,
        false,
        2,
      )
      const x = SHAFT_X + (edge - 0.5) * 0.611
      box(iron, [x, 0.445, railZ], [0.014, 0.1, 0.036])
      nut([x, 0.497, railZ], 0.0065)
    }
  }

  function block() {
    box(iron, [1.696, 0.239, 0], [0.76, 0.189, 0.228], 0.034)
    box(enamel, [1.696, 0.143, 0], [0.675, 0.049, 0.207], 0.014)
    box(alloy, [1.7, 0.34, 0], [0.707, 0.04, 0.24], 0.01)
    for (let i = 0; i < 7; i++) box(iron, [1.7, 0.12, (i - 3) * 0.023], [0.631, 0.006, 0.01])
    for (const side of [-1, 1]) {
      const rear = side === 1
      const x = rear ? 2.048 : 1.353
      // Motor-generator bell and forward accessory drive.
      cyl(iron, [x, 0.269, 0], 0.132, 0.116, 'x', 32)
      cyl(alloy, [x + side * 0.046, 0.269, 0], 0.116, 0.027, 'x', 32)
      cyl(dark, [x + side * 0.057, 0.269, 0], 0.099, 0.009, 'x', 32)
      for (let j = 0; j < 12; j++) {
        const a = (PI * j) / 6
        cyl(
          brass,
          [x + side * 0.06, 0.269 + 0.107 * Math.sin(a), 0.107 * Math.cos(a)],
          0.005,
          0.004,
          'x',
          6,
        )
      }
      cyl(iron, [x + side * 0.06, 0.269, 0], 0.048, 0.004, 'x', 12)
      cyl(alloy, [x + side * 0.061, 0.269, 0], 0.036, 0.0025, 'x', 12)
      cyl(enamel, [x + side * 0.0612, 0.269, 0], 0.028, 0.0025, 'x', 12)
      for (let j = 0; j < 20; j++) {
        const a = (PI * j) / 10
        box(
          iron,
          [x + side * 0.061, 0.269 + 0.074 * Math.cos(a), 0.074 * Math.sin(a)],
          [0.002, 0.034, 0.007],
        ).rotation.x = a + 0.26
      }
    }
    // The inverter and coolant manifolds straddle the axial fan.
    for (const end of [-1, 1]) {
      const x = SHAFT_X + end * 0.286
      box(iron, [x, 0.389, 0], [0.19, 0.134, 0.305], 0.02)
      box(alloy, [x, 0.451, 0], [0.175, 0.036, 0.294], 0.012)
      box(enamel, [x, 0.47, 0], [0.161, 0.029, 0.286], 0.011)
      for (let i = -5; i <= 5; i++) {
        box(i === 0 ? accent : alloy, [x + i * 0.0124, 0.484, 0], [0.006, 0.017, 0.156], 0.002)
      }
      for (const side of [-1, 1]) {
        const z = side * 0.113
        box(accent, [x, 0.485, z], [0.15, 0.024, 0.051], 0.008)
        for (const d of [-1, 1]) {
          nut([x + d * 0.062, 0.497, z], 0.005)
          const tx = x + 0.029 * d
          cyl(iron, [tx, 0.499, z], 0.015, 0.012, 'y', 8)
          cyl(brass, [tx, 0.506, z], 0.011, 0.007, 'y', 6)
          hose(
            d === 1 ? accent : cable,
            0.007,
            [tx, 0.507, z],
            [tx + 0.01 * end, 0.526, z * 1.16],
            [tx + 0.016 * end, 0.524, 0.168 * side],
            [tx + 0.013 * end, 0.492, 0.191 * side],
            [tx, 0.45, 0.202 * side],
          )
        }
      }
    }
  }

  function head(side: number) {
    const z = 0.266 * side
    box(iron, [1.705, 0.318, z], [0.687, 0.154, 0.245], 0.029).rotation.x = -side * 0.11
    box(enamel, [1.705, 0.383, z], [0.69, 0.072, 0.235], 0.018)
    box(alloy, [1.705, 0.412, z], [0.695, 0.016, 0.242], 0.007)
    box(enamel, [1.705, 0.428, z], [0.704, 0.021, 0.149], 0.012)
    box(accent, [1.705, 0.443, z], [0.688, 0.014, 0.132], 0.006)
    box(iron, [1.705, 0.453, z], [0.684, 0.01, 0.12], 0.004)
    box(enamel, [1.705, 0.457, z], [0.673, 0.008, 0.108], 0.003)
    rail(side)
    for (const [i, x] of CENTERS.entries()) {
      cyl(iron, [x, 0.285, 0.135 * side], 0.049, 0.193, 'z', 16).rotation.x -= side * 0.48
      cyl(alloy, [x, 0.461, z], 0.049, 0.009, 'y', 24)
      cyl(seal, [x, 0.469, z], 0.044, 0.014, 'y', 28)
      turned(
        body,
        horn,
        [x, 0, z],
        [
          [0.035, 0.473],
          [0.037, 0.478],
          [0.032, 0.485],
          [0.033, 0.5],
          [0.041, 0.514],
          [0.042, 0.517],
          [0.036, 0.516],
          [0.029, 0.504],
          [0.026, 0.491],
          [0.026, 0.474],
        ],
        32,
      )
      turned(
        body,
        lips,
        [x, 0, z],
        [
          [0.04, 0.513],
          [0.045, 0.516],
          [0.045, 0.519],
          [0.042, 0.521],
          [0.038, 0.521],
          [0.035, 0.516],
        ],
        32,
      )
      cyl(seal, [x, 0.476, z], 0.026, 0.003, 'y', 24)
      // Throttle spindle glimpsed through the dark bore.
      cyl(iron, [x, 0.482, z], 0.003, 0.055, 'z', 8)
      for (const j of [-1, 1]) {
        nut([x + j * 0.041, 0.462, z + side * 0.04], 0.0048)
        cyl(brass, [x + j * 0.041, 0.464, z - side * 0.038], 0.006, 0.01, 'y', 6)
      }
      const wireX = x - 0.05
      cyl(iron, [wireX, 0.468, z], 0.008, 0.018, 'y', 10)
      cyl(brass, [wireX, 0.481, z], 0.007, 0.012, 'y', 6)
      hose(
        alloy,
        0.0037,
        [wireX, 0.485, z],
        [wireX, 0.508, z + side * 0.029],
        [wireX + 0.025, 0.499, 0.322 * side],
        [wireX + 0.025, 0.461, 0.34 * side],
      )
      cyl(brass, [wireX + 0.025, 0.463, 0.34 * side], 0.009, 0.016, 'y', 6)
      cyl(iron, [x, 0.351, 0.395 * side], 0.03, 0.039, 'z', 16)
      cyl(brass, [x, 0.351, 0.415 * side], 0.016, 0.01, 'z', 6)
      hose(
        i % 3 === 0 ? accent : cable,
        0.006,
        [x, 0.351, 0.418 * side],
        [x, 0.36, 0.445 * side],
        [x - 0.012, 0.414, 0.442 * side],
        [x - 0.031, 0.45, 0.411 * side],
        [x - 0.031, 0.429, 0.368 * side],
      )
    }
    cyl(alloy, [1.705, 0.45, 0.34 * side], 0.008, 0.678, 'x', 16)
    for (let i = 0; i < 3; i++) {
      const z2 = (0.421 + i * 0.013) * side
      cyl(i === 1 ? accent : alloy, [1.708, 0.448, z2], 0.005, 0.642, 'x', 10)
    }
    for (const x of [1.395, 1.572, 1.844, 2.015]) {
      box(iron, [x, 0.429, 0.421 * side], [0.024, 0.061, 0.072], 0.006)
      nut([x, 0.459, 0.432 * side], 0.006)
    }
  }

  function cooling() {
    const shaft: XYZ = [SHAFT_X, 0, 0]
    cyl(iron, [SHAFT_X, 0.388, 0], 0.145, 0.079, 'y', 48, 0.179)
    cyl(seal, [SHAFT_X, 0.427, 0], 0.174, 0.011, 'y', 48)
    cyl(alloy, [SHAFT_X, 0.46, 0], 0.052, 0.099, 'y', 28)
    turned(
      body,
      enamel,
      shaft,
      [
        [0.163, 0.406],
        [0.184, 0.42],
        [0.187, 0.469],
        [0.187, 0.526],
        [0.192, 0.536],
        [0.188, 0.542],
        [0.175, 0.542],
        [0.173, 0.534],
        [0.173, 0.424],
      ],
      80,
    )
    for (const y of [0.44, 0.46, 0.48, 0.5]) {
      turned(
        body,
        iron,
        shaft,
        [
          [0.185, y],
          [0.192, y + 0.002],
          [0.192, y + 0.007],
          [0.185, y + 0.009],
        ],
        60,
      )
    }
    turned(
      body,
      accent,
      shaft,
      [
        [0.186, 0.512],
        [0.193, 0.515],
        [0.193, 0.529],
        [0.187, 0.531],
      ],
      80,
    )
    turned(
      body,
      alloy,
      shaft,
      [
        [0.189, 0.531],
        [0.195, 0.534],
        [0.195, 0.539],
        [0.192, 0.544],
        [0.177, 0.544],
        [0.173, 0.539],
        [0.173, 0.529],
      ],
      80,
    )
    for (let i = 0; i < 12; i++) {
      const a = (2 * PI * i) / 12
      cyl(
        enamel,
        [SHAFT_X + 0.184 * Math.cos(a), 0.544, 0.184 * Math.sin(a)],
        0.0045,
        0.003,
        'y',
        6,
      )
    }
    // A swept, twisted airfoil described by closed sections at each radius.
    for (let i = 0; i < 11; i++) {
      patch(fan, 'Impeller blade', blade, 18, 8, (u, v) => {
        const s = Math.sin(2 * PI * u),
          c = Math.cos(2 * PI * u)
        const a = (2 * PI * i) / 11 + 0.37 * v * v + (0.232 - 0.105 * v) * c + 0.025 * s
        const r = 0.065 + 0.105 * v
        return V(r * Math.cos(a), -0.056 + 0.027 * c + 0.018 * v + 0.0035 * s, r * Math.sin(a))
      })
    }
    turned(
      fan,
      iron,
      [0, 0, 0],
      [
        [0.049, -0.103],
        [0.068, -0.085],
        [0.071, -0.028],
        [0.066, -0.012],
        [0.053, -0.01],
        [0.033, -0.024],
      ],
      56,
    )
    turned(
      fan,
      accent,
      [0, 0, 0],
      [
        [0.069, -0.028],
        [0.072, -0.023],
        [0.07, -0.013],
        [0.064, -0.007],
        [0.055, -0.007],
        [0.053, -0.011],
      ],
      56,
    )
    cyl(alloy, [0, -0.016, 0], 0.055, 0.021, 'y', 40, 0.049, fan)
    cyl(dark, [0, -0.006, 0], 0.037, 0.006, 'y', 36, 0.037, fan)
    cyl(brass, [0, -0.003, 0], 0.027, 0.011, 'y', 6, 0.027, fan)
    cyl(chrome, [0, 0.002, 0], 0.014, 0.005, 'y', 20, 0.01, fan)
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      nut([0.043 * Math.cos(a), -0.005, 0.043 * Math.sin(a)], 0.004, fan)
    }
  }

  function exhaust(side: number) {
    const z = side * 0.22
    for (const [i, x] of CENTERS.entries()) {
      const rear = i >= 3
      const route = rear ? 0.319 : 0.195
      const row = (i % 3) - 1
      const end = rear ? 2.051 : 1.784
      const channel = side * (route + 0.039 * row)
      cyl(iron, [x, 0.236, 0.307 * side], 0.033, 0.033, 'y', 12)
      cyl(alloy, [x, 0.22, 0.307 * side], 0.026, 0.012, 'y', 12)
      hose(
        manifold,
        0.018,
        [x, 0.218, 0.307 * side],
        [x, 0.184, 0.307 * side],
        [x + 0.012, 0.158, channel],
        [end - 0.045, 0.156, channel],
        [end, 0.175, side * route],
      )
      if (!row) {
        hose(
          manifold,
          0.031,
          [end - 0.022, 0.171, side * route],
          [end, 0.174, side * route],
          [rear ? 2.07 : 1.931, 0.18, side * route],
          [2.09, 0.194, z],
        )
        cyl(iron, [end + 0.004, 0.174, side * route], 0.035, 0.013, 'x', 18)
      }
    }
    // The profile folds back at the rolled edge, leaving a real recess.
    const pipe = (m: Surface, profile: number[][]) => {
      const mesh = turned(body, m, [0, 0.221, z], profile, 48)
      mesh.rotation.z = -PI / 2
    }
    pipe(titanium, [
      [0.032, 2.035],
      [0.057, 2.07],
      [0.061, 2.155],
      [0.062, 2.191],
      [0.072, 2.215],
      [0.074, 2.37],
      [0.078, 2.373],
      [0.078, 2.378],
      [0.075, 2.38],
      [0.069, 2.38],
      [0.066, 2.372],
      [0.066, 2.337],
    ])
    pipe(violet, [
      [0.073, 2.296],
      [0.075, 2.317],
      [0.075, 2.359],
      [0.074, 2.37],
    ])
    pipe(cyan, [
      [0.074, 2.338],
      [0.0758, 2.347],
      [0.076, 2.361],
      [0.074, 2.37],
    ])
    pipe(manifold, [
      [0.073, 2.268],
      [0.0749, 2.279],
      [0.0749, 2.307],
      [0.073, 2.319],
    ])
    for (const x of [2.086, 2.182, 2.227]) {
      const r = x > 2.2 ? 0.073 : 0.062
      pipe(alloy, [
        [r - 0.006, x],
        [r + 0.004, x + 0.002],
        [r + 0.004, x + 0.011],
        [r - 0.006, x + 0.014],
      ])
    }
    pipe(liner, [
      [0.067, 2.371],
      [0.063, 2.353],
      [0.062, 2.303],
      [0.052, 2.265],
    ])
    for (let j = 0; j < 5; j++) {
      const x = 2.301 + j * 0.01
      pipe(dark, [
        [0.065, x + 0.006],
        [0.06, x + 0.003],
        [0.065, x],
      ])
    }
    cyl(core, [2.29, 0.221, z], 0.062, 0.004, 'x', 48)
  }
  block()
  cooling()
  for (const side of [-1, 1]) {
    head(side)
    exhaust(side)
  }
  function setStyle(mode: Style) {
    const tint = { plain: 0xc5ff07, gulf: 0xff660b, hippie: 0x9efd11 }[mode]
    accent.color.setHex(tint)
    accent.emissive.setHex(tint)
    accent.emissiveIntensity = 0.11
    horn.color.setHex({ plain: 0xc99d5d, gulf: 0xb6c6d6, hippie: 0xeab658 }[mode])
    cable.color.setHex({ plain: 0x333842, gulf: 0x005187, hippie: 0x8956be }[mode])
  }
  function setHeat(t: number) {
    const hot = clamp(t)
    core.emissiveIntensity = 2.55 * hot
    liner.emissiveIntensity = 0.69 * hot * hot
  }
  setStyle('plain')
  setHeat(0)
  return { fan, setStyle, setHeat }
}
