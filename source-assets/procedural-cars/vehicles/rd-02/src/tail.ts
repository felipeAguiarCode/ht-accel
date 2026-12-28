import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { type Finish, type XYZ, PI, V, add, clamp, mat, mix, patch, trace } from './geometry'
import { facets, group, hinge, label } from './surfaces'
import type { Style } from './car'

type Group = T.Group
type M = T.Material
const TAU = 2 * PI
const sides = [-1, 1]
const angle = (k: number, n: number) => (TAU * k) / n

function finish(name: string, color: number, metal: number, roughness: number) {
  const m = mat(color, metal, roughness)
  m.name = 'RD-02 • ' + name
  return m
}
function materials() {
  return {
    titanium: finish('Compressor titanium', 0xa7adb6, 0.89, 0.27),
    tin: finish('Bearing steel', 0x626973, 0.81, 0.28),
    graphite: finish('Ceramic stator', 0x282e36, 0.63, 0.32),
    ceramic: finish('Exhaust petals', 0x434853, 0.74, 0.258),
    heat: finish('Heat stain', 0x685955, 0.74, 0.284),
    nickel: finish('Inconel lines', 0xc49758, 0.82, 0.227),
    shaft: finish('Turbine shaft', 0x0b0d10, 0.51, 0.32),
    guide: finish('Guide light', 0xa3fa00, 0.25, 0.224),
    core: finish('Afterburner', 0x172e0b, 0.355, 0.321),
    ring: finish('Nozzle ring', 0xadff16, 0.565, 0.225),
    tail: finish('Rear light array', 0xba0907, 0.317, 0.167),
    id: label('RD-02 • serial plate', 1024, 128, (c) => {
      c.fillStyle = '#0d121a'
      c.fillRect(0, 0, 1024, 128)
      c.font = 'italic 900 104px sans-serif'
      c.textAlign = 'center'
      c.fillStyle = '#dce5eb'
      c.fillText('R D - 0 2', 512, 104)
      c.fillStyle = '#b2bac7'
      for (const x of [36, 792])
        for (let k = 0; k < 8; k++) c.fillRect(x + k * 26, 28, k % 3 === 1 ? 15 : 6, 72)
    }),
  }
}
type Palette = ReturnType<typeof materials>

function block(g: Group, m: M, xyz: XYZ, dims: XYZ, r = 0) {
  const geo = r ? new RoundedBoxGeometry(...dims, 1, r) : new T.BoxGeometry(...dims)
  return add(g, 'Machining', geo, m, ...xyz)
}

// Local Y is the shaft axis. Radius and axial distance follow a turned profile.
function turn(g: Group, m: M, profile: number[][], n = 40) {
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    n,
  )
  return add(g, 'Turned profile', geo, m)
}
function gasket(g: Group, m: M, r: number, h: number, w: number, d: number) {
  return turn(g, m, [
    [r - w, h],
    [r, h],
    [r, h + d],
    [r - w, h + d],
    [r - w, h],
  ])
}
function screw(g: Group, m: M, x: number, y: number, z: number, r = 0.008) {
  add(g, 'Hex socket', new T.CylinderGeometry(r * 0.91, r, 0.007, 6), m, x, y, z)
}
function sector(g: Group, m: M, a: number, b: number, profile: number[][]) {
  return patch(g, 'Nozzle shingle', m, 3, profile.length - 1, (u, v) => {
    const [r, h, w = 1] = profile[Math.round(v * (profile.length - 1))]
    const t = mix(a, b, (u - 0.5) * w + 0.5)
    return V(r * Math.sin(t), h, r * Math.cos(t))
  })
}

// One mesh per sweep of blades. The two upper fans counter-rotate as do
// the two exhaust stages, independently of the brake and running lights.
function impeller(
  g: Group,
  p: Palette,
  r: number,
  h: number,
  count: number,
  sign: number,
  name: string,
) {
  const blades: T.BufferGeometry[] = []
  for (let i = 0; i < count; i++) {
    const blade = patch(g, 'Blade', p.titanium, 6, 4, (u, v) => {
      const radius = r * mix(0.242, 0.975, u)
      const t = sign * (angle(i, count) + 0.49 * u * u + angle(v * mix(1.44, 0.88, u), count))
      const y =
        (0.037 + 0.006 * Math.sin(PI * u)) * (0.42 - v) - 0.005 * u + 0.006 * Math.sin(PI * v)
      return V(Math.sin(t) * radius, y, Math.cos(t) * radius)
    })
    blades.push(blade.geometry)
    blade.removeFromParent()
  }
  const rotor = group(g, name, true)
  rotor.position.y = h
  add(rotor, 'Swept blades', mergeGeometries(blades), p.titanium)
  blades.forEach((b) => b.dispose())
  return rotor
}

function inlet(body: Group, f: Finish, p: Palette, s: number) {
  const g = group(body, 'Axial intake')
  g.position.set(0.775, 0.86, 0.273 * s)
  turn(g, p.graphite, [
    [0.207, -0.135],
    [0.207, -0.048],
    [0.203, -0.016],
    [0.203, 0.004],
    [0.193, 0.018],
    [0.163, 0.018],
    [0.156, 0.006],
    [0.156, -0.063],
    [0.0001, -0.063],
  ])
  turn(g, p.titanium, [
    [0.188, 0.018],
    [0.187, 0.022],
    [0.171, 0.022],
    [0.161, 0.019],
    [0.154, 0.009],
    [0.153, 0.001],
    [0.153, -0.013],
  ])
  gasket(g, p.ring, 0.196, 0.016, 0.005, 0.004)
  gasket(g, p.shaft, 0.154, -0.044, 0.009, 0.031)
  gasket(g, p.guide, 0.147, -0.05, 0.008, 0.009)
  turn(
    g,
    p.tin,
    [
      [0.042, -0.056],
      [0.045, -0.012],
      [0.04, 0.006],
      [0.036, 0.013],
      [0.001, 0.013],
    ],
    28,
  )
  turn(
    g,
    p.nickel,
    [
      [0.038, 0.011],
      [0.025, 0.021],
      [0.016, 0.024],
      [0.0001, 0.024],
    ],
    28,
  )
  for (let i = 0; i < 18; i++) {
    const a = angle(i, 18)
    screw(g, p.shaft, 0.179 * Math.sin(a), 0.022, 0.179 * Math.cos(a), 0.006)
  }
  for (let j = 0; j < 5; j++) {
    const a = angle(j, 5)
    const arm = block(
      g,
      p.graphite,
      [0.101 * Math.sin(a), 0.017, 0.101 * Math.cos(a)],
      [0.006, 0.005, 0.126],
    )
    arm.rotation.y = a
  }
  screw(g, f.chrome, 0, 0.024, 0, 0.013)
  return impeller(g, p, 0.153, -0.015, 24, s, s > 0 ? 'Compressor_L' : 'Compressor_R')
}
function exhaust(body: Group, f: Finish, p: Palette, s: number) {
  const g = group(body, 'Vectored nozzle')
  g.position.set(1.877, 0.531, s * 0.28)
  g.rotation.z = -PI / 2
  turn(g, p.graphite, [
    [0.216, -0.514],
    [0.236, -0.375],
    [0.234, -0.19],
    [0.251, -0.09],
    [0.243, 0.038],
    [0.205, 0.206],
    [0.183, 0.201],
    [0.175, 0.176],
    [0.176, 0.036],
    [0.0001, 0.023],
  ])
  for (const t of [-0.287, -0.243, -0.199, -0.085, -0.044]) {
    gasket(g, p.tin, t < -0.145 ? 0.242 : 0.255, t, 0.021, 0.019)
  }
  turn(g, p.heat, [
    [0.244, -0.011],
    [0.251, 0.003],
    [0.248, 0.052],
    [0.237, 0.057],
  ])
  gasket(g, p.ring, 0.251, 0.013, 0.009, 0.013)
  gasket(g, p.nickel, 0.245, 0.048, 0.015, 0.007)
  // Two layers of overlapping petals, with visible fasteners at their roots.
  for (let j = 0; j < 18; j++) {
    const a = angle(j, 18)
    sector(g, p.ceramic, a - 0.166, a + 0.166, [
      [0.244, 0.041],
      [0.253, 0.065],
      [0.227, 0.149],
      [0.211, 0.222, 0.95],
      [0.197, 0.223, 0.95],
      [0.194, 0.219, 0.95],
      [0.196, 0.193, 0.95],
    ])
    sector(g, p.tin, a - 0.052, a + 0.052, [
      [0.251, 0.052],
      [0.257, 0.071],
      [0.227, 0.157, 0.36],
    ])
    screw(g, p.titanium, 0.238 * Math.sin(a), 0.102, 0.238 * Math.cos(a), 0.007)
    sector(g, p.heat, a - 0.145, a + 0.145, [
      [0.197, 0.219],
      [0.187, 0.189],
      [0.178, 0.137],
    ])
  }
  turn(g, p.titanium, [
    [0.197, 0.213],
    [0.198, 0.222],
    [0.196, 0.225],
    [0.191, 0.225],
    [0.189, 0.221],
    [0.189, 0.202],
  ])
  turn(g, p.shaft, [
    [0.191, 0.217],
    [0.183, 0.185],
    [0.176, 0.157],
    [0.167, 0.069],
    [0.002, 0.051],
  ])
  gasket(g, p.ring, 0.184, 0.169, 0.009, 0.014)
  gasket(g, p.core, 0.17, 0.079, 0.131, 0.013)
  gasket(g, p.core, 0.175, 0.156, 0.009, 0.013)
  gasket(g, p.heat, 0.165, 0.116, 0.011, 0.022)
  turn(g, p.ceramic, [
    [0.044, 0.078],
    [0.048, 0.111],
    [0.042, 0.126],
    [0.036, 0.143],
    [0.02, 0.166],
    [0.006, 0.175],
    [0.0001, 0.175],
  ])
  gasket(g, p.ring, 0.042, 0.129, 0.006, 0.005)
  for (let i = 0; i < 8; i++) {
    const a = angle(i, 8)
    const channel = block(
      g,
      f.dark,
      [0.172 * Math.sin(a), 0.145, 0.172 * Math.cos(a)],
      [0.012, 0.06, 0.008],
    )
    channel.rotation.y = a
  }
  return impeller(g, p, 0.156, 0.116, 19, -s, s > 0 ? 'Exhaust_L' : 'Exhaust_R')
}

function plumbing(body: Group, f: Finish, p: Palette, s: number) {
  const { beam, point } = facets(body, s)
  // Gearbox, bearing carrier, cross bracing and service lines.
  beam(p.tin, [1.54, 0.544, 0.415], [1.54, 0.544, 0.622], 0.118, 0.075)
  beam(p.nickel, [1.54, 0.544, 0.573], [1.54, 0.544, 0.604], 0.104)
  beam(p.shaft, [1.54, 0.544, 0.618], [1.54, 0.544, 0.653], 0.076)
  beam(p.titanium, [1.189, 0.385, 0.487], [1.54, 0.503, 0.623], 0.027)
  beam(p.tin, [1.87, 0.348, 0.504], [1.54, 0.503, 0.623], 0.029)
  beam(p.tin, [1.267, 0.705, 0.437], [1.54, 0.573, 0.623], 0.024)
  const pipe = (m: M, r: number, path: XYZ[]) =>
    trace(body, 'Pressure line', m, r, path.map(point), 8, false, 23)
  pipe(p.titanium, 0.041, [
    [0.475, 0.554, 0.501],
    [0.62, 0.598, 0.562],
    [0.837, 0.606, 0.566],
    [1.151, 0.639, 0.559],
    [1.41, 0.578, 0.415],
  ])
  pipe(p.nickel, 0.017, [
    [0.536, 0.646, 0.415],
    [0.632, 0.76, 0.531],
    [0.813, 0.729, 0.56],
    [1.047, 0.762, 0.56],
    [1.224, 0.8, 0.479],
    [1.53, 0.789, 0.388],
    [1.746, 0.661, 0.418],
  ])
  pipe(p.tin, 0.024, [
    [0.667, 0.658, 0.408],
    [0.786, 0.686, 0.561],
    [1.13, 0.701, 0.568],
    [1.367, 0.713, 0.476],
    [1.772, 0.681, 0.47],
  ])
  for (const x of [0.669, 0.713, 0.978, 1.021]) {
    const y = 0.606 + (x - 0.837) * 0.088
    beam(p.graphite, [x - 0.013, y, 0.565], [x + 0.013, y + 0.002, 0.565], 0.051)
    beam(f.chrome, [x - 0.007, y, 0.565], [x + 0.007, y + 0.002, 0.565], 0.052)
  }
  for (let k = 0; k < 2; k++) {
    const z = 0.207 + 0.142 * k
    pipe(k ? p.tin : p.titanium, 0.048, [
      [0.926, 0.626, z],
      [1.096, 0.751, z],
      [1.264, 0.82, z],
      [1.433, 0.786, z],
      [1.606, 0.666, z],
    ])
    beam(p.graphite, [1.24, 0.812, z], [1.29, 0.813, z], 0.055)
  }
  for (const flip of [-1, 1]) {
    const z0 = 0.272 + 0.155 * flip,
      z1 = 0.272 + 0.215 * flip
    pipe(f.dark, 0.014, [
      [0.477, 0.835, z0],
      [0.564, 0.89, z1],
      [0.767, 0.896, z1],
      [0.996, 0.885, z1],
      [1.122, 0.828, z0],
    ])
    for (const x of [0.621, 0.917]) beam(p.nickel, [x, 0.89, z1], [x + 0.023, 0.89, z1], 0.021)
  }
  for (const q of [-1, 1]) {
    const z0 = 0.273 + q * 0.19
    for (let k = 0; k < 4; k++) {
      const x = 0.59 + 0.123 * k
      const piece = block(body, p.tin, [x, 0.799, s * z0], [0.096, 0.059, 0.042], 0.008)
      piece.rotation.z = 0.12
      screw(body, f.chrome, x, 0.829, s * z0)
    }
  }
  const turbo = group(body, 'Reheat chamber')
  turbo.position.set(1.159, 0.53, s * 0.276)
  turbo.rotation.z = -PI / 2
  turn(turbo, p.graphite, [
    [0.205, -0.625],
    [0.227, -0.472],
    [0.207, -0.245],
    [0.227, 0.037],
    [0.248, 0.179],
    [0.211, 0.336],
  ])
  for (let i = 0; i < 5; i++) gasket(turbo, p.tin, 0.246, i * 0.033 + 0.055, 0.023, 0.01)
}

// Parts fixed to a moving parent can share a draw call in that parent's
// own space. Preserve the four rotating stages as separate transforms.
function batchLocal(g: Group) {
  const groups = new Map<M, T.BufferGeometry[]>()
  for (const child of [...g.children]) {
    if (!(child instanceof T.Mesh)) continue
    child.updateMatrix()
    const geo = child.geometry as T.BufferGeometry
    geo.applyMatrix4(child.matrix)
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
    const parts = groups.get(child.material) ?? []
    parts.push(geo)
    groups.set(child.material, parts)
    child.removeFromParent()
  }
  for (const [m, parts] of groups) {
    add(g, m.name || 'Mount', mergeGeometries(parts), m)
    parts.forEach((geo) => geo.dispose())
  }
}

function enclosure(body: Group, car: Group, f: Finish, p: Palette) {
  const { axis, skin } = hinge(car, 'Bonnet', 0.493, 0.937)
  axis.userData.dynamic = true
  block(body, p.graphite, [0.496, 0.906, 0], [0.049, 0.062, 1.008], 0.011)
  block(body, p.tin, [1.077, 0.881, 0], [0.149, 0.097, 0.986], 0.023)
  block(body, f.carbon, [0.813, 0.812, 0], [0.66, 0.134, 0.082], 0.018)
  block(body, p.graphite, [0.789, 0.765, 0], [0.581, 0.073, 0.999], 0.018)
  block(skin, p.graphite, [0.759, 0.934, 0], [0.522, 0.044, 0.096], 0.012)
  block(skin, f.paint, [0.759, 0.962, 0], [0.521, 0.035, 0.075], 0.009)
  block(skin, p.guide, [0.759, 0.982, 0], [0.467, 0.005, 0.01])
  for (const s of sides) {
    const { beam } = facets(skin, s)
    beam(p.tin, [0.493, 0.937, 0.018], [0.493, 0.937, 0.515], 0.022)
    for (const z of [0.06, 0.386, 0.472]) {
      beam(p.graphite, [0.493, 0.937, z - 0.028], [0.493, 0.937, z + 0.028], 0.03)
      beam(p.nickel, [0.493, 0.937, z - 0.01], [0.493, 0.937, z + 0.01], 0.031)
    }
    const edge = (x: number, t: number, depth = 0) => {
      const v = clamp((x - 0.492) / 0.658)
      const ht = 0.944 + 0.045 * Math.sin(PI * t) + 0.015 * Math.sin(PI * v) - 0.017 * v * v
      const z = mix(0.054, 0.503, t) - 0.01 * v * t
      return V(x, ht - depth, s * z)
    }
    function cover(g: Group, x0: number, x1: number, n: number) {
      const profile = (u: number, v: number, d = 0) => edge(mix(x0, x1, u), v, d)
      patch(g, 'Heat shield', f.accent, n, 18, profile, s > 0)
      patch(g, 'Insulated backing', p.graphite, n, 10, (u, v) => profile(u, v, 0.029), s < 0)
      for (const end of [0, 1]) {
        patch(
          g,
          'Lip',
          p.tin,
          12,
          1,
          (u, v) => profile(end, u, 0.029 * v),
          s > 0 ? end === 0 : end === 1,
        )
        patch(g, 'Hood rail', p.graphite, n, 1, (u, v) => profile(u, end, 0.029 * v))
      }
      for (let j = 0; j < 7; j++) {
        const center = (j + 0.5) / 7
        patch(
          g,
          'Cooling flute',
          p.guide,
          n,
          6,
          (u, v) => {
            const p = profile(u, center + 0.097 * (v - 0.5))
            return p.add(V(0, 0.0006 + 0.015 * Math.pow(Math.sin(PI * v), 0.7), 0))
          },
          s > 0,
        )
        if (j > 0)
          patch(
            g,
            'Air gap',
            p.shaft,
            n,
            1,
            (u, v) => profile(u, j / 7 + 0.027 * (v - 0.5), -0.0008),
            s > 0,
          )
      }
      for (const v of [0, 1])
        for (const u of [0.06, 0.94]) {
          const q = profile(u, v === 0 ? 0.013 : 0.987, -0.002)
          screw(g, p.titanium, q.x, q.y, q.z, 0.007)
        }
    }
    // Inset access screws and a pair of ceramic break strips on the lining.
    for (const t of [0.21, 0.52, 0.79]) {
      const h = edge(0.733, t, 0.029)
      beam(p.tin, [0.551, h.y - 0.016, Math.abs(h.z)], [0.981, h.y - 0.02, Math.abs(h.z)], 0.006)
    }
    cover(skin, 0.503, 1.016, 12)
    cover(body, 1.023, 1.148, 4)
    block(skin, p.shaft, [0.762, 0.912, 0.501 * s], [0.506, 0.042, 0.041], 0.009)
    beam(p.titanium, [0.539, 0.916, 0.463], [0.816, 0.909, 0.082], 0.009)
    beam(p.titanium, [0.811, 0.909, 0.082], [0.986, 0.908, 0.467], 0.009)
    for (const x of [0.52, 0.999])
      block(skin, p.graphite, [x, 0.916, 0.275 * s], [0.032, 0.039, 0.477], 0.006)
  }
  batchLocal(skin)
  return (closed: boolean) => {
    axis.rotation.z = closed ? 0 : 1.31
  }
}

function tailStructure(body: Group, f: Finish, p: Palette) {
  block(body, f.dark, [1.184, 0.268, 0], [1.48, 0.115, 1.065], 0.041)
  block(body, p.shaft, [1.602, 0.522, 0], [0.6, 0.502, 0.786], 0.049)
  block(body, p.graphite, [1.859, 0.516, 0], [0.134, 0.552, 1.151], 0.042)
  block(body, p.graphite, [1.95, 0.299, 0], [0.154, 0.099, 0.468], 0.019)
  block(body, p.shaft, [2.028, 0.297, 0], [0.014, 0.062, 0.43], 0.006)
  for (let i = 0; i < 23; i++)
    block(body, p.tin, [2.036, 0.298, (i - 11) * 0.018], [0.007, 0.053, 0.004]).rotation.x = -0.21
  block(body, p.shaft, [1.973, 0.508, 0], [0.095, 0.431, 0.055], 0.011)
  for (const y of [0.417, 0.481, 0.545, 0.609])
    block(body, p.guide, [2.024, y, 0], [0.013, 0.033, 0.018], 0.002)
  block(body, f.paint, [1.893, 0.804, 0], [0.242, 0.094, 1.215], 0.036)
  block(body, p.shaft, [2.014, 0.792, 0], [0.041, 0.081, 1.116], 0.013)
  block(body, p.titanium, [2.04, 0.79, 0], [0.01, 0.056, 0.396], 0.003)
  patch(body, 'Identification', p.id, 1, 1, (u, v) =>
    V(2.046, 0.766 + v * 0.049, (0.5 - u) * 0.389),
  )
  block(body, p.tail, [2.039, 0.739, 0], [0.025, 0.012, 0.255], 0.005)
  block(body, p.graphite, [1.52, 0.837, 0], [0.573, 0.106, 0.234], 0.026)
  block(body, f.paint, [1.464, 0.9, 0], [0.581, 0.043, 0.166], 0.016)
  for (let i = 0; i < 7; i++) {
    const x = 1.275 + i * 0.055
    block(body, p.shaft, [x, 0.923, 0], [0.025, 0.006, 0.127])
    block(body, p.tin, [x - 0.015, 0.928, 0], [0.014, 0.012, 0.132]).rotation.z = -0.308
  }
  for (const s of sides) {
    const { panel, beam } = facets(body, s)
    panel(
      f.paint,
      [
        [1.087, 0.903, 0.44],
        [1.105, 0.89, 0.569],
        [1.683, 0.849, 0.588],
        [1.999, 0.85, 0.554],
        [1.98, 0.844, 0.397],
        [1.28, 0.901, 0.327],
      ],
      0.006,
    )
    panel(p.graphite, [
      [1.105, 0.89, 0.569],
      [1.31, 0.681, 0.555],
      [1.754, 0.639, 0.571],
      [1.999, 0.85, 0.554],
      [1.683, 0.849, 0.588],
    ])
    for (let i = 0; i < 6; i++) {
      const x = 1.267 + i * 0.069,
        h = 0.895 - i * 0.006
      beam(f.dark, [x, h, 0.427], [x + 0.04, h - 0.004, 0.549], 0.017)
      beam(p.tin, [x - 0.014, h + 0.01, 0.416], [x + 0.026, h + 0.007, 0.549], 0.005)
    }
    beam(p.tin, [1.06, 0.361, 0.513], [1.97, 0.268, 0.518], 0.032)
    panel(
      f.carbon,
      [
        [1.605, 0.222, 0.238],
        [1.611, 0.203, 0.549],
        [2.058, 0.238, 0.602],
        [2.105, 0.245, 0.406],
        [2.053, 0.23, 0.223],
      ],
      0.007,
    )
    block(body, f.paint, [1.965, 0.541, 0.566 * s], [0.128, 0.463, 0.093], 0.018).rotation.z = -0.19
    block(body, p.guide, [2.044, 0.599, 0.565 * s], [0.01, 0.243, 0.012]).rotation.z = -0.19
    block(body, p.tail, [2.038, 0.791, 0.376 * s], [0.026, 0.029, 0.307], 0.009)
    for (let i = 0; i < 6; i++)
      block(body, f.seal, [2.053, 0.792, s * (0.261 + i * 0.044)], [0.005, 0.036, 0.005])
    beam(p.tail, [2.037, 0.791, 0.518], [2.028, 0.746, 0.582], 0.014)
    beam(p.tail, [2.028, 0.746, 0.582], [2.009, 0.647, 0.585], 0.012)
    for (const x of [0.563, 1.02, 1.142]) {
      block(body, p.tin, [x, 0.783, 0.517 * s], [0.041, 0.219, 0.048], 0.012)
      screw(body, p.titanium, x, 0.896, 0.519 * s, 0.014)
    }
  }
}

function aeroKits(body: Group, f: Finish, p: Palette) {
  const ion = group(body, 'Ion • thermal vanes', true)
  const ember = group(body, 'Ember • diffuser', true)
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const z = 0.102 + i * 0.118
      const { panel } = facets(ember, s)
      panel(
        f.carbon,
        [
          [1.534, 0.255, z],
          [2.087, 0.281, z],
          [2.174, 0.197, z],
          [2.065, 0.137, z],
          [1.71, 0.171, z],
        ],
        0.009,
      )
      block(ember, p.guide, [2.134, 0.236, s * z], [0.008, 0.123, 0.018]).rotation.z = 0.742
    }
    const { panel, beam } = facets(ion, s)
    for (let i = 0; i < 4; i++) {
      const z = 0.166 + i * 0.109
      panel(
        i % 2 === 0 ? f.orange : f.paint,
        [
          [1.236, 0.773, z],
          [1.318, 0.918, z],
          [1.814, 0.993, z],
          [1.624, 0.782, z],
        ],
        0.009,
      )
      beam(p.guide, [1.318, 0.926, z], [1.814, 0.999, z], 0.008)
    }
  }
  batchLocal(ion)
  batchLocal(ember)
  return { ion, ember }
}

export function createTail(body: Group, car: Group, f: Finish) {
  const p = materials()
  const frame = group(body, 'Turbine assembly')
  const rotors: Group[] = []
  tailStructure(frame, f, p)
  for (const s of sides) {
    plumbing(frame, f, p, s)
    rotors.push(inlet(frame, f, p, s), exhaust(frame, f, p, s))
  }
  const setHood = enclosure(frame, car, f, p)
  const { ion, ember } = aeroKits(frame, f, p)
  let style: Style = 'plain',
    kit = true,
    boost = 0
  function setKit(enabled: boolean) {
    kit = enabled
    ion.visible = enabled && style === 'ion'
    ember.visible = enabled && style === 'ember'
  }
  function setBoost(level: number) {
    boost = clamp(level)
    p.guide.emissiveIntensity = 0.106 + 0.34 * boost
    p.ring.emissiveIntensity = 0.398 + 2.35 * boost
    p.core.emissiveIntensity = 0.175 + 4.63 * boost * boost
    rotors.forEach((rotor, i) => {
      const sense = i === 0 || i === 3 ? 1 : -1
      rotor.rotation.y = sense * boost * (i % 2 === 0 ? 7.73 : 4.82)
    })
  }
  function setStyle(next: Style) {
    style = next
    const ink = { plain: 0xbeff09, ion: 0x19ebff, ember: 0xff6f0c }[style]
    for (const m of [p.ring, p.guide, p.core]) m.emissive.setHex(ink)
    p.ring.color.setHex(ink)
    p.guide.color.setHex(ink)
    p.core.color.setHex(ink).multiplyScalar(0.054)
    setKit(kit)
    setBoost(boost)
  }
  function lights(low: boolean, brake: boolean, high: boolean, park: boolean) {
    p.tail.emissive.setHex(0xff1004)
    p.tail.emissiveIntensity = brake ? 4.73 : low || high ? 1.39 : park ? 0.735 : 0.095
  }
  setStyle('plain')
  setHood(true)
  lights(false, false, false, false)
  return { setStyle, setKit, setHood, lights, setBoost }
}
