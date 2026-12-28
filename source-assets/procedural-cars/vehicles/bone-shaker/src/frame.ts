import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { add, mat, oval, PI, smooth, trace, V, type Finish } from './geometry'
import { group } from './surfaces'

const FRONT = -1.57
const REAR = 1.38
const RAIL = 0.354
const SIDES = [-1, 1]
const X = V(1, 0, 0),
  Y = V(0, 1, 0),
  Z = V(0, 0, 1)
type Point = T.Vector3

// The axle and the frame use the same side profile extrusion, 90° apart.
function stamp(
  parent: T.Group,
  name: string,
  material: T.Material,
  shape: T.Shape,
  thickness: number,
  fillet: number,
  at: Point,
  angle = 0,
) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth: thickness - 2 * fillet,
    bevelSize: fillet,
    bevelThickness: fillet,
    bevelSegments: 1,
    curveSegments: 6,
  })
  geo.translate(0, 0, fillet - thickness / 2)
  const part = add(parent, name, geo, material)
  part.rotation.y = angle
  part.position.copy(at)
}

function hardware(root: T.Group, f: Finish) {
  const steel = mat(0x78808b, 0.85, 0.27)
  const iron = mat(0x30343a, 0.62, 0.371)
  const billet = mat(0xb9bfc6, 0.83, 0.196)
  const brass = mat(0xb77a37, 0.89, 0.24)
  steel.name = 'Chassis • burnished steel'
  iron.name = 'Chassis • powder coat'
  billet.name = 'Suspension • machined alloy'
  brass.name = 'Brakes • hose fittings'

  function spindle(name: string, m: T.Material, a: Point, b: Point, r1: number, r2 = r1, n = 12) {
    const d = b.clone().sub(a)
    const g = new T.CylinderGeometry(r2, r1, d.length(), n)
    const o = add(root, name, g, m)
    o.position.copy(a).lerp(b, 0.5)
    o.quaternion.setFromUnitVectors(Y, d.normalize())
  }
  function collar(
    name: string,
    m: T.Material,
    p: Point,
    axis: Point,
    r: number,
    t: number,
    n = 12,
  ) {
    spindle(
      name,
      m,
      p.clone().addScaledVector(axis, -t / 2),
      p.clone().addScaledVector(axis, t / 2),
      r,
      r,
      n,
    )
  }
  function block(
    name: string,
    m: T.Material,
    p: Point,
    x: number,
    y: number,
    z: number,
    b = 0.005,
  ) {
    const g = b ? new RoundedBoxGeometry(x, y, z, 1, b) : new T.BoxGeometry(x, y, z)
    add(root, name, g, m).position.copy(p)
  }
  function bolt(p: Point, normal: Point, r = 0.012) {
    collar('Shim washer', steel, p, normal, r * 1.37, 0.004)
    collar('Hex bolt', f.chrome, p.clone().addScaledVector(normal, 0.006), normal, r, 0.009, 6)
  }
  function eye(p: Point, axis: Point, r: number) {
    collar('Suspension eye', billet, p, axis, r, r * 1.86, 16)
    collar('Bushing', f.seal, p, axis, r * 0.735, r * 2)
    for (const s of SIDES)
      bolt(p.clone().addScaledVector(axis, s * r), axis.clone().multiplyScalar(s), r * 0.466)
  }

  function link(a: Point, b: Point, r: number) {
    const at = (t: number) => a.clone().lerp(b, t)
    spindle('Polished link', f.chrome, a, b, r)
    for (const s of [0, 1]) {
      const sign = 1 - 2 * s
      spindle('Rod end', steel, at(s), at(s + 0.071 * sign), r * 1.1, r)
      spindle(
        'Adjuster nut',
        billet,
        at(s + 0.068 * sign),
        at(s + 0.092 * sign),
        r * 1.26,
        r * 1.26,
        6,
      )
    }
  }
  function coilover(a: Point, b: Point, axis: Point, turns: number) {
    const up = b.clone().sub(a).normalize()
    const right = up.clone().cross(axis).normalize()
    const out = right.clone().cross(up).normalize()
    const at = (t: number) => a.clone().lerp(b, t)
    spindle('Damper shaft', f.chrome, a, b, 0.012)
    spindle('Damper cylinder', steel, at(0.07), at(0.56), 0.024)
    spindle('Bump stop', f.seal, at(0.653), at(0.842), 0.018, 0.027)
    for (const t of [0.118, 0.143, 0.55, 0.583, 0.846])
      collar('Shock collar', billet, at(t), up, 0.0265, 0.008, 18)
    for (const t of [0.191, 0.804]) {
      collar('Perch rim', f.chrome, at(t), up, 0.0465, 0.012, 22)
      collar('Preload adjuster', brass, at(t + 0.032 * Math.sign(t - 0.5)), up, 0.036, 0.011)
    }
    const path = Array.from({ length: turns * 16 + 1 }, (_, i) => {
      const u = i / (turns * 16),
        angle = 2 * PI * u * turns
      return at(0.198 + 0.599 * u)
        .addScaledVector(right, 0.037 * Math.cos(angle))
        .addScaledVector(out, 0.037 * Math.sin(angle))
    })
    trace(root, 'Coil spring', f.accent, 0.0068, path, 7, false, turns * 16)
    for (const p of [a, b]) eye(p, axis, 0.026)
  }
  return { root, f, iron, steel, brass, billet, spindle, collar, block, bolt, eye, link, coilover }
}
type Parts = ReturnType<typeof hardware>

function rails({ root, f, iron, steel, billet, block, bolt, spindle, collar }: Parts) {
  // Underslung rear rails leave space for the axle while keeping the flat bed low.
  const profile = new T.Shape()
  profile.moveTo(-1.872, 0.202)
  profile.quadraticCurveTo(-1.878, 0.183, -1.808, 0.18)
  profile.lineTo(-1.496, 0.174)
  profile.lineTo(-0.499, 0.172)
  profile.lineTo(-0.287, 0.15)
  profile.lineTo(0.807, 0.15)
  profile.bezierCurveTo(0.954, 0.15, 1.058, 0.283, 1.178, 0.283)
  profile.lineTo(1.543, 0.283)
  profile.bezierCurveTo(1.67, 0.283, 1.723, 0.433, 1.845, 0.433)
  profile.lineTo(1.941, 0.433)
  profile.lineTo(1.941, 0.523)
  profile.lineTo(1.819, 0.523)
  profile.bezierCurveTo(1.68, 0.523, 1.62, 0.377, 1.533, 0.377)
  profile.lineTo(1.176, 0.377)
  profile.bezierCurveTo(1.042, 0.377, 0.956, 0.245, 0.807, 0.245)
  profile.lineTo(-0.287, 0.245)
  profile.lineTo(-0.499, 0.275)
  profile.lineTo(-1.496, 0.275)
  profile.lineTo(-1.856, 0.25)
  profile.quadraticCurveTo(-1.872, 0.248, -1.872, 0.202)
  for (const s of SIDES) {
    const pos = (x: number, y: number, z: number) => V(x, y, z * s)
    const normal = V(0, 0, s)
    stamp(root, 'Boxed ladder rail', iron, profile, 0.079, 0.006, pos(0, 0, RAIL))
    block('Front frame insert', f.paint, pos(-1.055, 0.224, 0.395), 1.065, 0.064, 0.008, 0.003)
    for (const y of [0.194, 0.254])
      spindle('Trim strip', f.chrome, pos(-1.585, y, 0.398), pos(-0.525, y, 0.398), 0.0035)
    for (const x of [
      -1.765, -1.558, -1.389, -1.04, -0.824, -0.55, -0.202, 0.34, 0.688, 1.178, 1.475, 1.87,
    ]) {
      const y = x < -0.3 ? 0.224 : x < 1 ? 0.199 : x < 1.7 ? 0.332 : 0.48
      bolt(pos(x, y, x > -1.59 && x < -0.51 ? 0.399 : 0.394), normal, 0.013)
    }
    for (const x of [-1.28, -0.65]) {
      block('Cradle', steel, pos(x, 0.29, 0.314), 0.098, 0.05, 0.121)
      collar('Engine isolator', f.seal, pos(x, 0.321, 0.275), Y, 0.039, 0.042)
      collar('Engine mount', billet, pos(x, 0.351, 0.275), Y, 0.043, 0.023)
      block('Motor plate', iron, pos(x, 0.354, 0.237), 0.075, 0.041, 0.102)
      bolt(pos(x, 0.296, 0.377), normal)
    }
    spindle('K-member', iron, pos(-0.202, 0.214, 0.339), pos(0.347, 0.215, 0.116), 0.026)
    spindle('K-member', iron, pos(0.347, 0.215, 0.116), pos(0.785, 0.216, 0.339), 0.026)
    block('Crossmember foot', steel, pos(0.348, 0.221, 0.24), 0.102, 0.052, 0.251)
    bolt(pos(0.348, 0.193, 0.275), V(0, -1, 0))
  }
  for (const [x, y] of [
    [-1.792, 0.238],
    [-1.359, 0.229],
    [-0.624, 0.229],
    [0.756, 0.192],
    [1.857, 0.48],
  ]) {
    block('Crossmember', iron, V(x, y, 0), 0.077, 0.058, 0.676)
  }
}

function droppedAxle({
  root,
  f,
  spindle,
  collar,
  billet,
  steel,
  bolt,
  link,
  eye,
  iron,
  brass,
  coilover,
  block,
}: Parts) {
  const height = (z: number) => 0.136 + 0.213 * smooth(0.386, 0.652, Math.abs(z))
  // The drilled web, including the relieved holes, is a continuous solid.
  function section(lo: number, hi: number) {
    const shape = new T.Shape()
    shape.moveTo(-0.6558, height(0.6558) + lo)
    for (const [s, y] of [
      [1, lo],
      [-1, hi],
    ]) {
      for (let i = s === 1 ? -15 : -16; i <= 16; i++) {
        const z = i === 0 ? 0 : Math.sign(i) * (0.371 + Math.abs(i) * 0.0178)
        shape.lineTo(z * s, height(z) + y)
      }
    }
    shape.closePath()
    return shape
  }
  const center = V(FRONT, 0, 0)
  const web = section(-0.027, 0.027)
  for (let i = -6; i <= 6; i++) {
    const z = i * 0.073
    const hole = new T.Path()
    hole.absarc(z, height(z), 0.0172, 0, 2 * PI, true)
    web.holes.push(hole)
  }
  stamp(root, 'Drilled drop axle', billet, web, 0.026, 0.002, center, -PI / 2)
  for (const s of SIDES) {
    stamp(
      root,
      'Drop axle flange',
      f.chrome,
      section(0.028 * s - 0.004, 0.028 * s + 0.004),
      0.058,
      0.0023,
      center,
      -PI / 2,
    )
    const pos = (x: number, y: number, z: number) => V(x, y, s * z)
    const axle = V(0, 0, s)
    const knuckle = pos(FRONT, 0.349, 0.653)
    spindle('Spindle journal', steel, knuckle, pos(FRONT, 0.349, 0.726), 0.058, 0.048, 18)
    for (const z of [0.682, 0.696, 0.707])
      collar('Hub seal', z === 0.696 ? f.seal : f.chrome, pos(FRONT, 0.349, z), Z, 0.061, 0.012, 18)
    const kingpin = V(0.09, 0.992, -s * 0.083).normalize()
    collar('Kingpin', billet, knuckle, kingpin, 0.041, 0.185, 18)
    for (const k of SIDES) {
      collar(
        'Knuckle cap',
        f.chrome,
        knuckle.clone().addScaledVector(kingpin, k * 0.076),
        kingpin,
        0.046,
        0.035,
        18,
      )
      const dir = kingpin.clone().multiplyScalar(k)
      bolt(knuckle.clone().addScaledVector(dir, 0.094), dir, 0.02)
    }
    const foot = pos(FRONT, height(0.521), 0.521),
      head = pos(FRONT, 0.507, 0.426)
    for (const k of SIDES)
      spindle('Shock tower', steel, pos(FRONT + k * 0.123, 0.257, 0.365), head, 0.022, 0.015)
    spindle('Gusset', billet, pos(FRONT, 0.258, 0.365), head, 0.023, 0.018)
    coilover(foot, head, X, 6)

    const arm = pos(-1.438, 0.309, 0.606)
    spindle('Steering arm', steel, pos(FRONT, 0.326, 0.656), arm, 0.022, 0.015)
    eye(arm, Y, 0.024)
    const pivot = pos(-0.704, 0.217, 0.427)
    spindle('Radius rod bracket', steel, pos(-0.704, 0.217, 0.38), pivot, 0.033)
    eye(pivot, axle, 0.03)
    spindle('Four bar batwing', iron, pos(FRONT, 0.183, 0.557), pos(FRONT, 0.38, 0.557), 0.023)
    for (const y of [0.191, 0.366]) {
      const end = pos(FRONT, y, 0.557)
      link(end, pivot, 0.014)
      eye(end, Z, 0.024)
    }

    const a = pos(-1.307, 0.261, 0.4)
    const b = pos(-1.535, 0.362, 0.707)
    trace(
      root,
      'Flexible brake line',
      f.seal,
      0.006,
      [a, pos(-1.31, 0.369, 0.473), pos(-1.361, 0.417, 0.579), pos(-1.436, 0.401, 0.651), b],
      7,
      false,
      17,
    )
    collar('Bulkhead fitting', brass, a, Z, 0.012, 0.042, 6)
    collar('Banjo fitting', brass, b, Z, 0.013, 0.028, 6)

    // Clip the rigid brake line to the rail, leaving the end hose free to flex.
    trace(
      root,
      'Brake tube',
      steel,
      0.0036,
      [
        a,
        pos(-0.75, 0.258, 0.404),
        pos(-0.542, 0.257, 0.404),
        pos(-0.468, 0.229, 0.402),
        pos(-0.204, 0.218, 0.4),
        pos(0.719, 0.218, 0.4),
        pos(0.828, 0.231, 0.4),
        pos(0.972, 0.304, 0.4),
      ],
      6,
      false,
      37,
    )
    for (const x of [-1.17, -0.732, -0.202, 0.346, 0.776]) {
      block('P-clip', billet, pos(x, x < -0.5 ? 0.258 : 0.219, 0.398), 0.014, 0.016, 0.024, 0.003)
    }
    for (const z of [0.508, 0.574])
      collar('Toe adjuster', steel, pos(-1.438, 0.309, z), Z, 0.015, 0.023, 6)
  }

  // Drop the transverse tie rod beneath the crank pulley between the rails.
  trace(
    root,
    'Tie rod',
    f.chrome,
    0.012,
    [-0.606, -0.428, -0.356, -0.245, -0.172, 0.172, 0.245, 0.356, 0.428, 0.606].map((z) =>
      V(-1.438, Math.abs(z) < 0.3 ? 0.238 : 0.309, z),
    ),
    10,
    false,
    34,
  )

  block('Steering box', iron, V(-0.859, 0.279, 0.415), 0.136, 0.098, 0.061)
  collar('Sector shaft', billet, V(-0.86, 0.284, 0.454), Z, 0.024, 0.045)
  spindle('Pitman arm', steel, V(-0.86, 0.284, 0.469), V(-0.993, 0.182, 0.469), 0.024, 0.017)
  link(V(-0.993, 0.182, 0.469), V(-1.438, 0.29, 0.605), 0.012)
  eye(V(-0.993, 0.182, 0.469), Z, 0.02)
  spindle('Steering shaft', steel, V(-0.797, 0.29, 0.406), V(-0.383, 0.54, 0.34), 0.014)
  collar(
    'Steering coupler',
    billet,
    V(-0.732, 0.33, 0.396),
    V(0.856, 0.506, -0.123).normalize(),
    0.021,
    0.039,
  )
  link(V(-1.63, 0.24, -0.365), V(-1.608, 0.23, 0.514), 0.012)
  eye(V(-1.608, 0.23, 0.514), X, 0.022)
  eye(V(-1.63, 0.24, -0.365), X, 0.022)
}

function powertrain({ root, f, spindle, collar, bolt, steel, billet, iron, block }: Parts) {
  const drop = V(0, -1, 0)
  spindle('Bellhousing', steel, V(-0.586, 0.341, 0), V(-0.429, 0.316, 0), 0.16, 0.18, 28)
  collar('Starter ring', iron, V(-0.451, 0.319, 0), X, 0.184, 0.018, 28)
  spindle('Transmission case', iron, V(-0.441, 0.316, 0), V(-0.235, 0.231, 0), 0.177, 0.103, 24)
  spindle('Transmission tail', steel, V(-0.232, 0.232, 0), V(0.218, 0.206, 0), 0.103, 0.073, 22)
  for (let i = 0; i < 8; i++)
    collar(
      'Gearbox fin',
      billet,
      V(-0.218 + i * 0.049, 0.231 - i * 0.0029, 0),
      X,
      0.109 - i * 0.0032,
      0.01,
      18,
    )
  block('Sump pan', steel, V(-0.061, 0.153, 0), 0.361, 0.05, 0.211, 0.011)
  for (const s of SIDES)
    for (const x of [-0.212, -0.061, 0.089]) bolt(V(x, 0.127, 0.084 * s), drop, 0.008)
  bolt(V(0.022, 0.127, 0), drop, 0.014)
  for (const s of SIDES) {
    spindle(
      'Transmission brace',
      iron,
      V(-0.421, 0.245, 0.324 * s),
      V(-0.195, 0.158, 0.069 * s),
      0.024,
      0.021,
    )
    block('Insulator', f.seal, V(-0.191, 0.159, 0.091 * s), 0.091, 0.061, 0.05)
  }
  const front = V(0.223, 0.205, 0),
    mid = V(0.79, 0.23, 0),
    rear = V(1.15, 0.358, 0)
  spindle('Propeller shaft', billet, front, mid, 0.039, 0.039, 18)
  spindle('Propeller shaft', billet, mid, rear, 0.039, 0.039, 18)
  for (const p of [front, mid, rear]) {
    collar('Joint yoke', iron, p, X, 0.054, 0.085, 16)
    collar('U-joint cross', steel, p, Y, 0.024, 0.112)
    collar('U-joint cross', steel, p, Z, 0.024, 0.112)
    for (const s of SIDES)
      collar('Bearing cup', billet, p.clone().addScaledVector(Z, s * 0.054), Z, 0.026, 0.012)
  }
  collar('Carrier bearing', f.seal, V(0.724, 0.228, 0), X, 0.054, 0.041, 18)
  spindle('Pinion cone', iron, rear, V(REAR, 0.426, 0), 0.064, 0.136, 20)
  oval(root, 'Final drive', iron, V(REAR, 0.422, 0), 0.169, 0.135, 0.157, 24)
  collar('Rear cover flange', steel, V(1.471, 0.41, 0), X, 0.136, 0.022, 24)
  oval(root, 'Differential cover', billet, V(1.473, 0.41, 0), 0.107, 0.119, 0.117, 24)
  for (let i = 0; i < 10; i++) {
    const t = (2 * PI * i) / 10
    bolt(V(1.483, 0.41 + 0.124 * Math.cos(t), 0.124 * Math.sin(t)), X, 0.008)
  }
  bolt(V(1.579, 0.412, 0), X, 0.015)
}
function rearSuspension({
  f,
  root,
  iron,
  steel,
  brass,
  billet,
  link,
  spindle,
  collar,
  coilover,
  block,
  bolt,
  eye,
}: Parts) {
  for (const s of SIDES) {
    const pos = (x: number, y: number, z: number) => V(x, y, s * z)
    const axis = V(0, 0, s)
    const hub = pos(REAR, 0.47, 0.666)
    spindle('Rear axle tube', iron, pos(REAR, 0.47, 0.074), hub, 0.056, 0.044, 18)
    for (const z of [0.148, 0.462, 0.601, 0.629])
      collar('Axle collar', z > 0.6 ? billet : steel, pos(REAR, 0.47, z), Z, 0.061, 0.019, 18)
    block('Lower link bracket', steel, pos(REAR, 0.389, 0.511), 0.092, 0.197, 0.063)
    collar('Rear shackle', iron, pos(REAR, 0.47, 0.511), Z, 0.067, 0.068, 18)
    const mount = pos(1.403, 0.297, 0.517)
    const upper = pos(1.777, 0.466, 0.415)
    spindle('Crossmember lug', iron, pos(1.793, 0.467, 0.334), upper, 0.036)
    coilover(mount, upper, Z, 7)
    const start = pos(0.702, 0.189, 0.42),
      end = pos(1.364, 0.319, 0.5)
    spindle('Trailing arm anchor', iron, pos(0.702, 0.189, 0.361), start, 0.039)
    eye(start, Z, 0.034)
    eye(end, Z, 0.031)
    link(start, end, 0.022)
    link(pos(0.908, 0.249, 0.322), pos(REAR, 0.471, 0.172), 0.017)
    collar('Locating link bush', steel, pos(REAR, 0.471, 0.172), Z, 0.064, 0.041)
    const junction = pos(1.347, 0.495, 0.235)
    trace(
      root,
      'Rear brake hardline',
      billet,
      0.004,
      [
        junction,
        pos(1.325, 0.496, 0.31),
        pos(1.319, 0.493, 0.477),
        pos(1.326, 0.486, 0.574),
        pos(1.358, 0.482, 0.651),
      ],
      6,
      false,
      12,
    )
    collar('Brake union', brass, junction, Z, 0.011, 0.029, 6)
    trace(
      root,
      'Rear flex hose',
      f.seal,
      0.006,
      [junction, pos(1.197, 0.46, 0.249), pos(1.15, 0.397, 0.338), pos(1.177, 0.364, 0.397)],
      7,
      false,
      17,
    )
    spindle('Brake tube', steel, pos(0.967, 0.306, 0.399), pos(1.181, 0.366, 0.399), 0.004)
    collar('Brake union', brass, pos(1.177, 0.364, 0.397), Z, 0.011, 0.029, 6)
    block('Chassis standoff', iron, pos(1.049, 0.423, 0.35), 0.065, 0.208, 0.079)
    bolt(pos(1.049, 0.466, 0.39), axis, 0.016)
  }
}

export function createFrame(body: T.Group, f: Finish): void {
  const parts = hardware(group(body, 'Underslung ladder frame'), f)
  rails(parts)
  droppedAxle(parts)
  powertrain(parts)
  rearSuspension(parts)
}
