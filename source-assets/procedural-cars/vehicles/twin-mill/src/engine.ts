import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Style } from './car'
import { V, PI, mat, patch, trace, add, clamp, type Finish, type XYZ } from './geometry'
import { group, label } from './surfaces'

const TAU = 2 * PI
const Y_AXIS = V(0, 1, 0)
const X_AXIS = V(1, 0, 0)
type Part = T.Material
type Parent = T.Group
const box = (
  g: Parent,
  name: string,
  m: Part,
  x: number,
  y: number,
  z: number,
  l: number,
  h: number,
  w: number,
  r = 0,
) =>
  add(g, name, r ? new RoundedBoxGeometry(l, h, w, 2, r) : new T.BoxGeometry(l, h, w), m, x, y, z)
function cylinder(
  g: Parent,
  m: Part,
  x: number,
  y: number,
  z: number,
  r: number,
  d: number,
  n = 16,
  axis = Y_AXIS,
) {
  const o = add(g, 'Turned billet', new T.CylinderGeometry(r, r, d, n), m, x, y, z)
  o.quaternion.setFromUnitVectors(Y_AXIS, axis)
  return o
}
function wire(g: Parent, m: Part, r: number, path: XYZ[], n = 12, count = 7) {
  return trace(
    g,
    'Bent line',
    m,
    r,
    path.map((p) => V(...p)),
    count,
    false,
    n,
  )
}
function journal(
  g: Parent,
  m: Part,
  x: number,
  y: number,
  z: number,
  sections: number[][],
  sides = 32,
) {
  const curve = sections.map(([u, r]) => new T.Vector2(r, u))
  const o = add(g, 'Machined flange', new T.LatheGeometry(curve, sides), m, x, y, z)
  o.rotation.z = -PI / 2
  return o
}
function swage(g: Parent, line: T.Mesh, r: number, metal: Part, shade: Part, ts: number[]) {
  const path = (line.geometry as T.TubeGeometry).parameters.path
  for (const t of ts) {
    const p = path.getPointAt(t),
      axis = path.getTangentAt(t)
    cylinder(g, metal, p.x, p.y, p.z, r * 1.35, r * 2.8, 12, axis)
    p.addScaledVector(axis, 1.5 * r)
    cylinder(g, shade, p.x, p.y, p.z, r * 1.59, r * 1.78, 6, axis)
  }
}

function joint(g: Parent, m: Part, x: number, y: number, z: number, size = 0.008) {
  cylinder(g, m, x, y, z, size, 0.012, 6)
}
const alloy = (name: string, color: number, metal: number, rough: number) => {
  const m = mat(color, metal, rough)
  m.name = name
  return m
}
function finishes(f: Finish) {
  return {
    chrome: f.chrome,
    dark: f.dark,
    seal: f.seal,
    alloy: alloy('Cast aluminum', 0xc0c6cd, 0.807, 0.26),
    steel: alloy('Blue steel', 0x535763, 0.78, 0.28),
    nickel: alloy('Polished blower ribs', 0xf2f6fa, 0.91, 0.161),
    fuel: alloy('Fuel metering', 0xdda256, 0.809, 0.251),
    plenum: alloy('Intake • polished', 0xe5e8eb, 0.932, 0.145),
    barrel: alloy('Rotor casing', 0x818388, 0.872, 0.21),
    rocker: alloy('Finned covers', 0xb1bac1, 0.85, 0.226),
    header: alloy('Primary pipes', 0xb0a49c, 0.883, 0.214),
    distributor: alloy('Ignition leads', 0xd22710, 0.25, 0.37),
    butterfly: alloy('Butterfly valves', 0xf42a12, 0.58, 0.214),
    accent: alloy('Anodized fittings', 0xab1308, 0.56, 0.252),
  }
}
type Palette = ReturnType<typeof finishes>

function engineBlock(g: Parent, p: Palette) {
  const { steel, seal, dark, alloy, rocker, nickel, chrome, accent, distributor, header } = p
  box(g, 'Sump', dark, 0.012, 0.529, 0, 0.777, 0.135, 0.364, 0.039)
  box(g, 'Crankcase', steel, 0.012, 0.624, 0, 0.814, 0.158, 0.382, 0.022)
  box(g, 'Timing case', alloy, -0.391, 0.649, 0, 0.072, 0.231, 0.368, 0.026)
  cylinder(g, steel, -0.446, 0.603, 0, 0.109, 0.08, 30, X_AXIS)
  cylinder(g, chrome, -0.493, 0.603, 0, 0.081, 0.045, 30, X_AXIS)
  cylinder(g, dark, 0.449, 0.734, 0, 0.067, 0.212, 24)
  cylinder(g, accent, 0.449, 0.816, 0, 0.0675, 0.074, 24)
  cylinder(g, seal, 0.449, 0.853, 0, 0.048, 0.013)
  for (const side of [-1, 1]) {
    const bank = group(g, 'Four-cylinder head')
    bank.position.set(0.009, 0.751, 0.221 * side)
    bank.rotation.x = side * 0.651
    box(bank, 'Cast head', steel, 0, -0.083, 0, 0.774, 0.192, 0.203, 0.014)
    box(bank, 'Machined surface', alloy, 0, -0.003, 0, 0.776, 0.034, 0.217, 0.009)
    box(bank, 'Neoprene gasket', seal, 0, 0.019, 0, 0.766, 0.013, 0.211, 0.005)
    box(bank, 'Valve flange', nickel, 0, 0.032, 0, 0.775, 0.016, 0.212, 0.007)
    box(bank, 'Valve cover', rocker, 0, 0.066, 0, 0.746, 0.072, 0.184, 0.029)
    box(bank, 'Inlay', dark, 0, 0.101, 0, 0.661, 0.004, 0.121, 0.002)
    for (let k = -3; k <= 3; k++) {
      const z = k * 0.0184
      box(bank, 'Raised fin', nickel, 0.013, 0.105, z, 0.609 - 0.004 * k * k, 0.008, 0.008, 0.0025)
    }
    for (const sign of [-1, 1])
      for (let i = -2; i <= 2; i++) {
        const x = 0.166 * i,
          z = sign * 0.0822
        cylinder(bank, steel, x, 0.085, z, 0.012, 0.017, 10)
        joint(bank, chrome, x, 0.095, z, 0.009)
      }
    cylinder(bank, seal, -0.245, 0.111, 0, 0.042, 0.015, 18)
    cylinder(bank, chrome, -0.245, 0.126, 0, 0.038, 0.019, 24)
    cylinder(bank, steel, -0.245, 0.137, 0, 0.026, 0.005, 14)
    joint(bank, accent, -0.245, 0.141, 0, 0.017)
    for (let i = 0; i < 4; i++) {
      const x = -0.278 + 0.178 * i
      const runner = wire(
        g,
        header,
        0.0305,
        [
          [x, 0.689, side * 0.254],
          [x - 0.004, 0.676, side * 0.316],
          [x + 0.018, 0.619, side * 0.324],
          [x + 0.103, 0.512, side * 0.309],
          [x + 0.17, 0.479, side * 0.234],
        ],
        14,
        14,
      )
      swage(g, runner, 0.024, steel, chrome, [0.087])
      const z = 0.34 + i * 0.003
      const line = wire(
        g,
        distributor,
        0.0065,
        [
          [0.444 + (i - 1.5) * 0.021, 0.866, side * 0.034],
          [0.442 + (i - 1.5) * 0.023, 0.949 - 0.019 * i, side * 0.116],
          [0.441 + 0.018 * i, 0.949 - 0.019 * i, side * 0.252],
          [0.434 + 0.007 * i, 0.898 - 0.019 * i, side * 0.326],
          [0.385, 0.863 - 0.019 * i, side * z],
          [0.348, 0.854 - 0.019 * i, side * z],
          [x + 0.048, 0.831 - 0.018 * i, side * (0.344 + 0.003 * i)],
          [x + 0.025, 0.731, side * 0.351],
          [x, 0.701, side * 0.308],
        ],
        29,
        9,
      )
      swage(g, line, 0.0068, dark, steel, [0.02, 0.95])
      cylinder(g, seal, 0.444 + (i - 1.5) * 0.021, 0.864, 0.034 * side, 0.009, 0.039, 10)
      const socket = V(0, 0.66, 0.75 * side)
      cylinder(g, seal, x, 0.704, 0.313 * side, 0.013, 0.051, 12, socket)
      cylinder(g, chrome, x, 0.714, 0.324 * side, 0.014, 0.007, 12, socket)
    }
    box(g, 'Wire separator', steel, 0.356, 0.828, side * 0.343, 0.021, 0.08, 0.019, 0.003)
    box(g, 'Harness clip', seal, 0.356, 0.829, side * 0.355, 0.018, 0.08, 0.006, 0.003)
    box(g, 'Exhaust collector', steel, 0.089, 0.484, side * 0.207, 0.682, 0.064, 0.119, 0.02)
    box(
      g,
      'Head clamp',
      steel,
      -0.394,
      0.756,
      0.202 * side,
      0.037,
      0.087,
      0.145,
      0.015,
    ).rotation.x = 0.651 * side
    for (const z of [0.19, 0.245]) {
      cylinder(g, chrome, -0.419, 0.748, side * z, 0.014, 0.022, 6, X_AXIS)
    }
    const hose = wire(
      g,
      dark,
      0.013,
      [
        [-0.415, 0.794, side * 0.226],
        [-0.48, 0.8, side * 0.24],
        [-0.526, 0.764, side * 0.228],
        [-0.537, 0.669, side * 0.199],
        [-0.597, 0.522, side * 0.21],
        [-0.637, 0.457, side * 0.206],
      ],
      13,
      9,
    )
    swage(g, hose, 0.013, nickel, accent, [0.085, 0.827])
  }
}

function rootsBlower(g: Parent, p: Palette) {
  const { nickel, steel, alloy, seal, chrome, accent, barrel, fuel } = p
  box(g, 'Intake casting', alloy, 0.01, 0.726, 0, 0.717, 0.095, 0.328, 0.026)
  box(g, 'Base gasket', seal, 0.01, 0.778, 0, 0.736, 0.019, 0.357, 0.007)
  box(g, 'Roots base flange', chrome, 0.01, 0.791, 0, 0.74, 0.017, 0.369, 0.008)
  for (const side of [-1, 1]) {
    const z = 0.066 * side
    cylinder(g, barrel, 0, 0.868, z, 0.091, 0.689, 28, X_AXIS)
    for (let i = -2; i <= 2; i++) {
      box(
        g,
        'Longitudinal flute',
        nickel,
        0,
        0.869 + i * 0.026,
        side * (0.159 - 0.005 * i * i),
        0.643,
        0.012,
        0.009,
        0.003,
      )
    }
    box(g, 'End support', alloy, side * 0.342, 0.863, 0, 0.051, 0.18, 0.335, 0.025)
    box(g, 'End seal', seal, side * 0.313, 0.863, 0, 0.01, 0.166, 0.315, 0.008)
    for (let n = -2; n <= 2; n++) {
      const x = n * 0.142
      if (n !== 0) box(g, 'Cast web', alloy, x, 0.865, side * 0.146, 0.016, 0.143, 0.038, 0.003)
      joint(g, steel, x + 0.061, 0.802, side * 0.175, 0.0085)
      joint(g, chrome, x, 0.961, side * 0.148)
    }
    for (const x of [-0.36, 0.36]) {
      for (const dy of [-1, 1]) {
        cylinder(g, steel, x * 1.038, 0.863 + dy * 0.059, side * 0.137, 0.013, 0.024, 6, X_AXIS)
      }
    }
    cylinder(g, steel, -0.373, 0.876, z, 0.072, 0.032, 20, X_AXIS)
    cylinder(g, chrome, -0.397, 0.876, z, 0.055, 0.019, 20, X_AXIS)
    cylinder(g, steel, -0.408, 0.876, z, 0.035, 0.012, 12, X_AXIS)
  }
  box(g, 'Top flange', chrome, 0, 0.945, 0, 0.736, 0.02, 0.357, 0.009)
  box(g, 'Intake gasket', seal, 0, 0.959, 0, 0.621, 0.009, 0.27)
  for (const x of [-0.161, 0.161]) {
    box(g, 'Carburetor base', alloy, x, 0.969, 0, 0.267, 0.015, 0.276, 0.006)
    box(g, 'Carburetor', fuel, x, 0.999, 0, 0.217, 0.068, 0.193, 0.016)
    for (const z of [-0.064, 0.064])
      for (const dx of [-0.113, 0.113]) {
        cylinder(g, alloy, x + dx, 0.998, z, 0.033, 0.057, 20)
        cylinder(g, steel, x + dx, 1.011, z, 0.036, 0.007, 20)
        cylinder(g, fuel, x + dx, 0.985, z, 0.034, 0.009, 20)
      }
    for (const side of [-1, 1]) {
      cylinder(g, nickel, x, 0.994, side * 0.133, 0.011, 0.041, 12, V(0, 0, 1))
      cylinder(g, fuel, x, 0.994, side * 0.123, 0.017, 0.015, 6, V(0, 0, 1))
      box(g, 'Float bowl', steel, x, 1, side * 0.103, 0.137, 0.052, 0.04, 0.01)
      for (const dx of [-0.082, 0.082]) {
        cylinder(g, fuel, x + dx, 0.995, side * 0.091, 0.022, 0.064, 8)
        joint(g, nickel, x + dx, 1.031, side * 0.091)
      }
    }
    box(g, 'Venturi', alloy, x, 1.029, 0, 0.248, 0.02, 0.237, 0.009)
  }
  for (const side of [-1, 1]) {
    cylinder(g, nickel, 0, 0.994, side * 0.147, 0.009, 0.61, 14, X_AXIS)
    for (const x of [-0.29, -0.156, 0.156, 0.29]) {
      cylinder(g, fuel, x, 0.994, side * 0.147, 0.014, 0.023, 6, X_AXIS)
      cylinder(g, accent, x + 0.015, 0.994, side * 0.147, 0.013, 0.008, 8, X_AXIS)
    }
    const hose = wire(
      g,
      steel,
      0.009,
      [
        [0.309, 0.994, side * 0.147],
        [0.392, 0.994, side * 0.152],
        [0.427, 0.957, side * 0.166],
        [0.528, 0.867, side * 0.208],
        [0.559, 0.724, side * 0.187],
        [0.59, 0.481, side * 0.166],
      ],
      15,
    )
    swage(g, hose, 0.009, nickel, accent, [0.075, 0.78])
    const line = wire(
      g,
      fuel,
      0.008,
      [
        [-0.305, 0.994, side * 0.147],
        [-0.356, 0.996, side * 0.166],
        [-0.395, 0.97, side * 0.194],
        [-0.409, 0.895, side * 0.196],
        [-0.401, 0.851, side * 0.142],
        [-0.366, 0.848, side * 0.134],
      ],
      14,
    )
    swage(g, line, 0.008, nickel, accent, [0.11, 0.847])
  }
}

function drive(g: Parent, p: Palette) {
  const { seal, chrome, steel, nickel, accent, fuel, alloy } = p
  const upper = 0.873,
    lower = 0.59
  for (const [y, r] of [
    [upper, 0.096],
    [lower, 0.096],
  ]) {
    journal(
      g,
      nickel,
      -0.49,
      y,
      0,
      [
        [-0.061, 0.052],
        [-0.04, 0.061],
        [-0.023, 0.049],
        [0.041, 0.049],
        [0.046, 0.061],
        [0.068, 0.061],
        [0.081, 0.078],
        [0.092, 0.078],
      ],
      32,
    )
    cylinder(g, steel, -0.458, y, 0, 0.052, 0.037, 24, X_AXIS)
    cylinder(g, seal, -0.559, y, 0, r, 0.085, 40, X_AXIS)
    cylinder(g, steel, -0.61, y, 0, r, 0.021, 40, X_AXIS)
    journal(
      g,
      chrome,
      -0.615,
      y,
      0,
      [
        [0.011, r + 0.001],
        [-0.004, r + 0.002],
        [-0.009, r],
        [-0.009, r - 0.009],
        [-0.004, r - 0.014],
        [0.011, r - 0.014],
      ],
      40,
    )
    for (let i = 0; i < 12; i++) {
      const angle = (TAU * i) / 12
      cylinder(
        g,
        alloy,
        -0.6215,
        y + 0.076 * Math.cos(angle),
        0.076 * Math.sin(angle),
        0.004,
        0.005,
        6,
        X_AXIS,
      )
    }
    cylinder(g, nickel, -0.622, y, 0, 0.066, 0.008, 32, X_AXIS)
    for (let i = 0; i < 8; i++) {
      const t = (i * TAU) / 8
      cylinder(
        g,
        seal,
        -0.626,
        y + Math.cos(t) * 0.048,
        Math.sin(t) * 0.048,
        0.012,
        0.004,
        10,
        X_AXIS,
      )
    }
    cylinder(g, steel, -0.628, y, 0, 0.033, 0.018, 24, X_AXIS)
    cylinder(g, accent, -0.639, y, 0, 0.026, 0.009, 20, X_AXIS)
    cylinder(g, chrome, -0.647, y, 0, 0.017, 0.012, 6, X_AXIS)
    cylinder(g, fuel, -0.654, y, 0, 0.007, 0.004, 6, X_AXIS)
    journal(
      g,
      alloy,
      -0.508,
      y,
      0,
      [
        [-0.009, r - 0.044],
        [-0.009, r],
        [-0.004, r + 0.001],
        [0.006, r],
        [0.006, r - 0.046],
      ],
      36,
    )
  }
  for (const side of [-1, 1]) {
    box(
      g,
      'Drive belt',
      seal,
      -0.559,
      (upper + lower) / 2,
      0.092 * side,
      0.085,
      upper - lower,
      0.008,
    )
    for (let i = -2; i <= 2; i++) {
      box(
        g,
        'Belt channel',
        p.dark,
        -0.559 + 0.014 * i,
        (upper + lower) / 2,
        0.096 * side,
        0.004,
        upper - lower,
        0.001,
      )
    }
    const z = side * 0.148
    cylinder(g, steel, -0.524, 0.756, z, 0.05, 0.106, 24, X_AXIS)
    cylinder(g, seal, -0.558, 0.756, z, 0.051, 0.079, 24, X_AXIS)
    cylinder(g, nickel, -0.603, 0.756, z, 0.051, 0.012, 24, X_AXIS)
    cylinder(g, steel, -0.611, 0.756, z, 0.037, 0.009, 20, X_AXIS)
    cylinder(g, alloy, -0.619, 0.756, z, 0.018, 0.016, 6, X_AXIS)
    box(g, 'Idler arm', alloy, -0.46, 0.752, z, 0.077, 0.095, 0.046, 0.01).rotation.x = 0.2 * side
  }
}
type Section = [number, number, number, number]
const power = (v: number) => Math.sign(v) * Math.abs(v) ** 0.567
function point(t: number, [x, y, h, w]: Section) {
  return V(x, y + h * power(Math.cos(t)), w * power(Math.sin(t)))
}
function loft(g: Parent, name: string, m: Part, section: Section[]) {
  const n = section.length - 1
  const mesh = patch(g, name, m, 48, n, (u, v) => point(u * TAU, section[Math.round(v * n)]))
  const normals = mesh.geometry.attributes.normal
  for (let j = 0; j <= n; j++) {
    const i = j * 49
    const v = V(0, 0, 0)
      .fromBufferAttribute(normals, i)
      .add(V(0, 0, 0).fromBufferAttribute(normals, i + 48))
      .normalize()
    for (const k of [i, i + 48]) normals.setXYZ(k, v.x, v.y, v.z)
  }
}
const cowl: Section[] = [
  [-0.395, 1.117, 0.083, 0.239],
  [-0.338, 1.115, 0.083, 0.236],
  [-0.23, 1.111, 0.082, 0.227],
  [-0.082, 1.107, 0.081, 0.211],
  [0.045, 1.103, 0.078, 0.198],
  [0.166, 1.096, 0.072, 0.188],
  [0.251, 1.088, 0.067, 0.179],
  [0.323, 1.08, 0.058, 0.16],
  [0.361, 1.073, 0.045, 0.141],
  [0.384, 1.069, 0.033, 0.116],
  [0.4, 1.066, 0.018, 0.084],
  [0.406, 1.065, 0.005, 0.042],
  [0.407, 1.065, 0.0005, 0.0005],
]
function injector(g: Parent, p: Palette, badge: Part, side: number) {
  const { seal, plenum, nickel, chrome, steel, accent, butterfly } = p
  const y = 1.118
  box(g, 'Airbox foot', steel, 0, 1.035, 0, 0.61, 0.017, 0.263, 0.008)
  box(g, 'Plenum weld', nickel, 0, 1.047, 0, 0.658, 0.023, 0.288, 0.011)
  loft(g, 'Air hat', plenum, cowl)
  loft(g, 'Rolled lip', nickel, [
    [-0.426, y, 0.068, 0.217],
    [-0.453, y, 0.069, 0.221],
    [-0.462, y, 0.074, 0.226],
    [-0.463, y, 0.084, 0.236],
    [-0.456, y, 0.088, 0.24],
    [-0.447, y, 0.089, 0.241],
    [-0.432, y, 0.088, 0.241],
    [-0.413, y, 0.084, 0.24],
    cowl[0],
  ])
  loft(g, 'Recess', seal, [
    [-0.433, y, 0.0001, 0.0001],
    [-0.433, y, 0.069, 0.221],
  ])
  loft(g, 'Anodized rim', accent, [
    [-0.401, 1.117, 0.0845, 0.24],
    [-0.39, 1.117, 0.084, 0.2405],
  ])
  for (let k = -2; k <= 2; k++) {
    const t = k * 0.047
    const line = cowl.slice(1, 8).map((section) => point(t, section))
    trace(g, 'Scoop bead', nickel, k === 0 ? 0.0055 : 0.003, line, 7, false, 16)
  }
  const blades = group(g, side > 0 ? 'Throttle_L' : 'Throttle_R', true)
  blades.position.set(-0.445, y, 0)
  for (const z of [-0.147, 0, 0.147]) {
    journal(
      g,
      chrome,
      -0.443,
      y,
      z,
      [
        [0.018, 0.061],
        [-0.003, 0.061],
        [-0.01, 0.064],
        [-0.011, 0.068],
        [-0.007, 0.071],
        [0.02, 0.071],
      ],
      36,
    )
    cylinder(g, seal, -0.435, y, z, 0.0615, 0.002, 32, X_AXIS)
    cylinder(blades, butterfly, 0, 0, z, 0.058, 0.004, 36, X_AXIS)
    for (const dz of [-0.029, 0.029]) {
      cylinder(g, chrome, -0.455, y, z + dz, 0.005, 0.006, 6, X_AXIS)
    }
  }
  cylinder(g, steel, -0.45, y, 0, 0.005, 0.477, 12, V(0, 0, 1))
  for (const z of [-0.239, 0.239]) {
    cylinder(g, p.nickel, -0.444, y, z, 0.014, 0.017, 24, V(0, 0, 1))
    cylinder(g, p.steel, -0.444, y, z * 1.034, 0.009, 0.006, 6, V(0, 0, 1))
  }
  for (const s of [-1, 1]) {
    patch(
      g,
      'Side plate',
      badge,
      15,
      4,
      (u, v) => {
        const x = -0.304 + 0.261 * (s > 0 ? u : 1 - u)
        let k = 1
        while (cowl[k + 1][0] < x) k++
        const a = cowl[k],
          b = cowl[k + 1]
        const t = (x - a[0]) / (b[0] - a[0])
        const angle = s * (0.5 - (v - 0.5) * 0.084) * PI
        return point(angle, a)
          .lerp(point(angle, b), t)
          .add(V(0, 0, 0.0026 * s))
      },
      false,
    )
    for (let i = 0; i < 3; i++) {
      const a = cowl[4],
        b = cowl[6]
      patch(
        g,
        'Intake slash',
        i === 0 ? accent : steel,
        4,
        8,
        (u, v) => {
          const angle = s * (0.5 + (v - 0.5) * 0.084) * PI
          const t = 0.071 + i * 0.216 + 0.12 * u + 0.138 * v
          return point(angle, a)
            .lerp(point(angle, b), t)
            .add(V(0, 0, 0.004 * s))
        },
        s > 0,
      )
    }
  }
  return blades
}
function instrumentation(g: Parent, p: Palette, side: number) {
  const { steel, nickel, fuel, accent, seal, chrome, alloy } = p
  const dial = group(g, 'Fuel pressure')
  dial.position.set(-0.434, 0.936, side * 0.239)
  dial.rotation.y = side * 0.567
  dial.rotation.z = -0.229
  cylinder(dial, steel, 0.003, 0, 0, 0.046, 0.026, 32, X_AXIS)
  cylinder(dial, seal, -0.013, 0, 0, 0.044, 0.008, 32, X_AXIS)
  journal(
    dial,
    chrome,
    -0.015,
    0,
    0,
    [
      [0.007, 0.041],
      [-0.005, 0.041],
      [-0.006, 0.045],
      [-0.003, 0.047],
      [0.014, 0.047],
    ],
    32,
  )
  for (let i = 0; i < 21; i++) {
    const angle = (i / 20 - 0.5) * 1.5 * PI
    const tick = box(
      dial,
      'Dial mark',
      i > 16 ? accent : nickel,
      -0.018,
      0.033 * Math.cos(angle),
      0.033 * Math.sin(angle),
      0.0015,
      i % 5 === 0 ? 0.011 : 0.005,
      0.0019,
    )
    tick.rotation.x = angle
  }
  cylinder(dial, fuel, -0.021, 0, 0, 0.006, 0.007, 10, X_AXIS)
  box(dial, 'Pressure needle', accent, -0.019, 0.013, -0.006, 0.002, 0.03, 0.003).rotation.x =
    -0.432
  cylinder(g, fuel, -0.421, 0.881, 0.229 * side, 0.012, 0.054, 8)
  wire(g, nickel, 0.009, [
    [-0.414, 0.881, 0.227 * side],
    [-0.413, 0.848, 0.219 * side],
    [-0.384, 0.84, 0.188 * side],
    [-0.347, 0.858, 0.144 * side],
  ])
  // Dedicated breathers route excess crankcase pressure to the catch can.
  const breather = wire(
    g,
    steel,
    0.014,
    [
      [0.269, 0.812, 0.28 * side],
      [0.278, 0.911, 0.29 * side],
      [0.31, 0.972, 0.288 * side],
      [0.417, 0.978, 0.249 * side],
      [0.554, 0.965, 0.205 * side],
      [0.578, 0.897, 0.194 * side],
      [0.577, 0.815, 0.194 * side],
    ],
    24,
    12,
  )
  swage(g, breather, 0.014, chrome, accent, [0.079, 0.823])
  box(g, 'Catch tank support', steel, 0.486, 0.669, 0.183 * side, 0.21, 0.031, 0.081, 0.008)
  cylinder(g, alloy, 0.577, 0.736, 0.194 * side, 0.043, 0.179, 28)
  cylinder(g, seal, 0.577, 0.792, 0.194 * side, 0.044, 0.014, 24)
  cylinder(g, nickel, 0.577, 0.823, 0.194 * side, 0.045, 0.012, 24)
  cylinder(g, steel, 0.577, 0.832, 0.194 * side, 0.024, 0.021, 12)
  cylinder(g, fuel, 0.577, 0.841, 0.194 * side, 0.018, 0.021, 6)
  for (const t of [0.21, 0.23, 0.25, 0.27, 0.29, 0.66, 0.68, 0.7, 0.72, 0.74]) {
    const path = (breather.geometry as T.TubeGeometry).parameters.path
    const v = path.getPointAt(t)
    cylinder(g, alloy, v.x, v.y, v.z, 0.0148, 0.003, 12, path.getTangentAt(t))
  }
}
function serial() {
  return label('Twin Mill • compressor plate', 1024, 180, (c) => {
    c.fillStyle = '#111418'
    c.fillRect(0, 0, 1024, 180)
    c.strokeStyle = '#dfe0e6'
    c.lineWidth = 7
    c.strokeRect(8, 8, 1008, 164)
    c.fillStyle = '#fff'
    c.font = 'italic 900 113px Arial'
    c.fillText('TWIN MILL', 44, 129, 609)
    c.fillStyle = '#f8a336'
    c.font = 'italic 900 114px Arial'
    c.fillText('502', 737, 129)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#ee5c21'
      c.beginPath()
      const x = 655 + i * 20
      c.moveTo(x - 8, 123)
      c.lineTo(x + 12, 49)
      c.lineTo(x + 24, 49)
      c.lineTo(x + 4, 123)
      c.fill()
    }
  })
}
export function createEngine(body: Parent, f: Finish) {
  const p = finishes(f)
  const badge = serial()
  const throttles: T.Group[] = []
  for (const side of [-1, 1]) {
    const g = group(body, side === 1 ? 'V8_L' : 'V8_R')
    g.position.set(-1.05, 0, side * 0.423)
    engineBlock(g, p)
    rootsBlower(g, p)
    drive(g, p)
    instrumentation(g, p, side)
    throttles.push(injector(g, p, badge, side))
  }
  function setStyle(style: Style) {
    const race = style === 'teku',
      heavy = style === 'metal'
    p.plenum.color.setHex(heavy ? 0x615e5e : race ? 0xf1f6ff : 0xe5e8eb)
    p.rocker.color.setHex(heavy ? 0x744428 : race ? 0x0b4aa6 : 0xb1bac1)
    p.barrel.color.setHex(heavy ? 0x282320 : race ? 0x273859 : 0x818388)
    p.butterfly.color.setHex(heavy ? 0xff6910 : race ? 0x09c4ff : 0xf42a12)
    p.distributor.color.setHex(heavy ? 0xe65808 : race ? 0x006bde : 0xd22710)
    p.accent.color.setHex(heavy ? 0xf28018 : race ? 0xf98904 : 0xab1308)
    p.nickel.color.setHex(heavy ? 0xeba35a : race ? 0xc8ebff : 0xf2f6fa)
    p.header.color.setHex(heavy ? 0xc98659 : race ? 0x8db4dc : 0xb0a49c)
    p.header.emissive.setHex(heavy ? 0xff5a07 : race ? 0x0088ff : 0xff4107)
    p.butterfly.emissive.copy(p.butterfly.color)
  }
  function setBoost(level: number) {
    p.header.emissiveIntensity = 0.012 + level * 0.69
    p.butterfly.emissiveIntensity = 0.098 + level * 0.65
  }
  function setRPM(rpm: number, load: number) {
    const angle = clamp(0.8 * load + (0.2 * (rpm - 850)) / 5650) * 1.46
    for (const pivot of throttles) pivot.rotation.z = angle
  }
  setStyle('plain')
  setBoost(0)
  return { setStyle, setBoost, setRPM }
}
