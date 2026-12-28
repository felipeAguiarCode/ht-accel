import type { Style } from './car'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { add, mat, clamp, patch, PI, trace, tex, V, type Finish, type XYZ } from './geometry'

const AXIS = 1.012
const CENTERS = Array.from({ length: 6 }, (_, i) => AXIS + (i - 2.5) * 0.111)

function finish(name: string, color: number, metalness = 0.7, roughness = 0.29) {
  const m = mat(color, metalness, roughness)
  m.name = name
  return m
}

// Naturally aspirated longitudinal V12 for the Celero GT concept. Each
// bank has its own runners, fuel rail and six-into-two-into-one collector.
export function createEngine(body: T.Group, f: Finish) {
  const { seal, dark, chrome } = f
  const iron = finish('V12 • crankcase', 0x464951, 0.69, 0.41)
  const alloy = finish('Cast aluminium', 0xadb0b2, 0.69, 0.32)
  const satin = finish('V12 • intake runners', 0xd0c8b9, 0.74, 0.3)
  const brass = finish('V12 • brass couplings', 0xd4a055, 0.71, 0.27)
  const enamel = finish('V12 • ceramic', 0x1e2126, 0.36, 0.28)
  const cable = finish('V12 • ignition loom', 0x2d3037, 0.17, 0.47)
  const accent = finish('V12 • cam covers', 0xdf1119, 0.28, 0.35)
  const edge = finish('V12 • highlights', 0xfd8833, 0.32, 0.27)
  const titanium = finish('Titanium exhaust', 0xbab6b2, 0.81, 0.29)
  const violet = finish('Titanium • oxide', 0x706589, 0.73, 0.26)
  const cyan = finish('Titanium • temper', 0x416f99, 0.74, 0.23)
  const manifold = finish('V12 • headers', 0x99764e, 0.69, 0.42)
  const core = finish('Celero • exhaust temperature', 0x050406, 0.07, 0.68)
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
      r >= 0.035 ? 14 : r > 0.01 ? 8 : 5,
      false,
      r >= 0.035 ? 18 : Math.max(7, path.length * 2 - 1),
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
  function chassis() {
    box(iron, [AXIS, 0.281, 0], [0.773, 0.199, 0.306], 0.027)
    box(enamel, [AXIS, 0.172, 0], [0.75, 0.075, 0.206], 0.015)
    for (let i = -3; i <= 3; i++) box(alloy, [AXIS, 0.136, i * 0.024], [0.697, 0.018, 0.009])
    for (const side of [-1, 1]) {
      // Plates for timing drive and gearbox, fastened to the crankcase.
      const x = AXIS + side * 0.39
      cyl(iron, [x, 0.287, 0], 0.149, 0.139, 'x', 32)
      cyl(alloy, [x + side * 0.068, 0.287, 0], 0.137, 0.017, 'x', 32)
      cyl(enamel, [x + side * 0.076, 0.287, 0], 0.114, 0.014, 'x', 32)
      cyl(iron, [x + side * 0.078, 0.287, 0], 0.079, 0.021, 'x', 24)
      cyl(alloy, [x + side * 0.088, 0.287, 0], 0.054, 0.016, 'x', 20)
      for (let j = 0; j < 12; j++) {
        const a = (PI * j) / 6
        cyl(
          brass,
          [x + side * 0.078, 0.287 + 0.126 * Math.cos(a), 0.126 * Math.sin(a)],
          0.005,
          0.006,
          'x',
          6,
        )
      }
      box(iron, [AXIS, 0.351, 0.161 * side], [0.735, 0.194, 0.259], 0.031).rotation.x = side * 0.64
      box(iron, [AXIS, 0.407, 0.25 * side], [0.759, 0.155, 0.221], 0.023).rotation.x = side * 0.27
      box(alloy, [AXIS, 0.462, 0.256 * side], [0.762, 0.032, 0.247], 0.012)
      for (const x of [0.584, 1.438]) {
        box(enamel, [x, 0.388, side * 0.242], [0.125, 0.117, 0.156], 0.024)
        box(iron, [x, 0.443, side * 0.242], [0.119, 0.032, 0.139], 0.012)
        for (let i = -3; i <= 3; i++)
          box(alloy, [x + 0.012 * i, 0.46, side * 0.242], [0.006, 0.009, 0.106])
      }
    }
  }

  function induction() {
    // Dual cold air inlets meet ahead of the twelve inlet ports.
    box(iron, [AXIS, 0.478, 0], [0.818, 0.203, 0.221], 0.053)
    box(enamel, [AXIS, 0.576, 0], [0.87, 0.151, 0.198], 0.048)
    for (const side of [-1, 1]) {
      hose(
        dark,
        0.047,
        [1.418, 0.566, side * 0.045],
        [1.477, 0.565, side * 0.049],
        [1.493, 0.561, side * 0.132],
        [1.47, 0.529, side * 0.179],
        [1.47, 0.524, side * 0.207],
        [1.47, 0.524, side * 0.291],
      )
      for (const z of [0.215, 0.254, 0.262, 0.27]) {
        cyl(alloy, [1.47, 0.524, side * z], 0.049, 0.006, 'z', 24)
      }
      box(iron, [1.463, 0.469, side * 0.343], [0.146, 0.181, 0.125], 0.021)
      box(enamel, [1.463, 0.553, side * 0.343], [0.14, 0.034, 0.122], 0.017)
      for (let i = -2; i <= 2; i++)
        box(i === 0 ? edge : alloy, [1.463 + i * 0.019, 0.57, side * 0.343], [0.012, 0.006, 0.087])
      // The slightly offset individual runners give the opposed heads room
      // on the crankshaft. Their bright bands are separate hose clamps.
      for (const [i, c] of CENTERS.entries()) {
        const x = c + 0.006 * side
        const z = 0.2 * side
        const skew = (2.5 - i) * 0.006
        cyl(iron, [x, 0.495, z], 0.049, 0.039, 'y', 20)
        cyl(seal, [x, 0.519, z], 0.041, 0.034, 'y', 20)
        cyl(chrome, [x, 0.527, z], 0.042, 0.007, 'y', 20)
        hose(
          satin,
          0.035,
          [x, 0.53, z],
          [x, 0.575, z],
          [x + skew * 0.3, 0.603, side * 0.187],
          [x + skew, 0.622, side * 0.143],
          [x + skew, 0.615, side * 0.087],
          [x + skew, 0.581, side * 0.042],
        )
        cyl(alloy, [x + skew, 0.619, side * 0.109], 0.038, 0.012, 'z', 20)
        cyl(iron, [x + skew, 0.619, side * 0.102], 0.041, 0.008, 'z', 20)
        cyl(dark, [x, 0.508, side * 0.239], 0.013, 0.036, 'y', 10)
        cyl(brass, [x, 0.526, side * 0.239], 0.01, 0.019, 'y', 6)
        hose(
          chrome,
          0.004,
          [x, 0.533, side * 0.239],
          [x - 0.008, 0.556, side * 0.253],
          [x - 0.025, 0.547, side * 0.267],
          [x - 0.025, 0.517, side * 0.265],
        )
      }
      cyl(brass, [AXIS, 0.517, side * 0.265], 0.009, 0.714, 'x', 12)
      for (const end of [-1, 1]) {
        const x = AXIS + 0.355 * end
        cyl(alloy, [x, 0.517, side * 0.265], 0.014, 0.021, 'x', 6)
        hose(
          cable,
          0.008,
          [x, 0.517, side * 0.265],
          [x + end * 0.028, 0.523, side * 0.265],
          [x + end * 0.029, 0.493, side * 0.174],
          [x + end * 0.019, 0.411, side * 0.16],
        )
      }
    }
    // Raised intake spine and engraved black metal plate. Keep the bright
    // rails separate from the label so the bevels reflect the studio lights.
    box(alloy, [AXIS, 0.641, 0], [0.817, 0.049, 0.197], 0.024)
    box(accent, [AXIS, 0.655, 0], [0.817, 0.035, 0.188], 0.014)
    box(enamel, [AXIS, 0.669, 0], [0.784, 0.024, 0.156], 0.011)
    for (const side of [-1, 1]) {
      for (const x of [0.646, 1.378]) {
        nut([x, 0.681, side * 0.052], 0.006)
      }
      box(chrome, [AXIS, 0.679, side * 0.067], [0.688, 0.005, 0.004], 0.002)
      box(edge, [AXIS, 0.674, side * 0.079], [0.699, 0.007, 0.006], 0.002)
    }
    const badge = finish('V12 • identification', 0xffffff, 0.35, 0.31)
    badge.map = tex(1536, 256, (c) => {
      c.fillStyle = '#12151b'
      c.fillRect(0, 0, 1536, 256)
      c.textAlign = 'left'
      c.translate(46, 0)
      c.transform(1, 0, -0.23, 1, 0, 0)
      c.font = '900 134px Arial'
      c.fillStyle = '#f7f7f9'
      c.save()
      c.scale(990 / c.measureText('CELERO GT').width, 1)
      c.fillText('CELERO GT', 120, 148)
      c.restore()
      c.fillStyle = '#aeb2ba'
      c.font = '700 37px Arial'
      c.fillText('N A T U R A L L Y    A S P I R A T E D', 112, 205)
      c.fillRect(918, 182, 200, 15)
      c.fillRect(1175, 52, 7, 156)
      c.fillStyle = '#f7f7f9'
      c.font = '900 131px Arial'
      c.fillText('V12', 1220, 183, 265)
    })
    badge.map.name = 'Celero GT • V12 plate'
    patch(body, badge.name, badge, 1, 1, (u, v) =>
      V(AXIS + (u - 0.5) * 0.656, 0.6818, (0.5 - v) * 0.11),
    )
  }
  function camshaft(side: number) {
    const z = side * 0.333
    box(iron, [AXIS, 0.472, z], [0.751, 0.051, 0.138], 0.013)
    box(enamel, [AXIS, 0.497, z], [0.738, 0.032, 0.137], 0.015)
    box(accent, [AXIS, 0.52, z], [0.731, 0.057, 0.124], 0.02)
    box(enamel, [AXIS, 0.548, z], [0.696, 0.018, 0.064], 0.009)
    // The sequences on the cam covers are printed with opposite orientations
    // so the cylinders count from the front on either side of the vehicle.
    const plaque = finish('V12 • bank ' + (side === 1 ? 'A' : 'B'), 0xffffff, 0.23, 0.31)
    plaque.map = tex(1536, 100, (c) => {
      c.fillStyle = '#10141a'
      c.fillRect(0, 0, 1536, 100)
      c.textAlign = 'center'
      c.fillStyle = '#eff3f5'
      c.font = 'bold 63px Arial'
      for (let i = 0; i < 6; i++) {
        const x = 128 + i * 256
        c.fillText(String(side === 1 ? i + 1 : 12 - i).padStart(2, '0'), x, 73)
        c.fillRect(x - 110, 46, 46, 7)
        c.fillRect(x + 64, 46, 46, 7)
      }
    })
    plaque.map.name = plaque.name
    patch(body, plaque.name, plaque, 1, 1, (u, v) =>
      V(AXIS + (u - 0.5) * side * 0.666, 0.5575, z + side * (0.5 - v) * 0.043),
    )
    for (const dz of [-0.043, 0.043]) {
      box(alloy, [AXIS, 0.546, z + dz], [0.656, 0.009, 0.006], 0.003)
      for (const x of [0.676, 0.9, 1.124, 1.348]) nut([x, 0.548, z + dz], 0.0057)
    }
    for (const [i, x] of CENTERS.entries()) {
      cyl(iron, [x, 0.499, side * 0.401], 0.016, 0.029, 'z', 10)
      cyl(brass, [x, 0.499, side * 0.415], 0.01, 0.011, 'z', 6)
      hose(
        i === 1 || i === 4 ? edge : cable,
        0.006,
        [x, 0.499, side * 0.42],
        [x - 0.017, 0.498, side * 0.431],
        [x - 0.032, 0.461, side * 0.433],
        [x - 0.032, 0.434, side * 0.405],
        [x - 0.032, 0.432, side * 0.366],
      )
    }
    for (const dz of [0.399, 0.414]) {
      cyl(dz > 0.4 ? alloy : iron, [AXIS, 0.451, side * dz], 0.006, 0.784, 'x', 10)
    }
    for (const x of [0.658, 0.924, 1.157, 1.368]) {
      box(enamel, [x, 0.446, side * 0.384], [0.024, 0.041, 0.088], 0.005)
      nut([x, 0.466, side * 0.414])
    }
    // Oil filler and coolant reservoir with castellated caps.
    const cap: XYZ = [0.577, 0, side * 0.344]
    cyl(enamel, [cap[0], 0.411, cap[2]], 0.054, 0.149, 'y', 24)
    turned(
      body,
      alloy,
      cap,
      [
        [0.05, 0.448],
        [0.057, 0.452],
        [0.057, 0.493],
        [0.047, 0.514],
        [0.036, 0.518],
        [0.036, 0.523],
      ],
      28,
    )
    cyl(iron, [cap[0], 0.524, cap[2]], 0.043, 0.018, 'y', 24)
    cyl(side === 1 ? edge : brass, [cap[0], 0.534, cap[2]], 0.034, 0.006, 'y', 20)
    cyl(enamel, [cap[0], 0.539, cap[2]], 0.027, 0.006, 'y', 20)
    box(chrome, [cap[0], 0.543, cap[2]], [0.044, 0.005, 0.009], 0.002).rotation.y = 0.43 * side
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      box(
        enamel,
        [cap[0] + 0.043 * Math.cos(a), 0.525, cap[2] + 0.043 * Math.sin(a)],
        [0.009, 0.017, 0.011],
      ).rotation.y = -a
    }
    hose(
      iron,
      0.013,
      [0.575, 0.437, side * 0.371],
      [0.574, 0.437, side * 0.422],
      [0.637, 0.393, side * 0.424],
      [0.72, 0.401, side * 0.345],
    )
  }

  function exhaust(side: number) {
    const z = side * 0.354
    // Triads take separate paths under each bank, then meet before the can.
    for (const [i, x] of CENTERS.entries()) {
      const n = (i % 3) - 1
      const inner = i < 3
      const collector = side * (inner ? 0.238 : 0.365)
      const end = inner ? 1.098 : 1.433
      const channel = collector + side * 0.039 * n
      cyl(iron, [x, 0.309, 0.307 * side], 0.032, 0.068, 'y', 12)
      cyl(alloy, [x, 0.277, 0.307 * side], 0.027, 0.012, 'y', 12)
      hose(
        manifold,
        0.017,
        [x, 0.273, 0.307 * side],
        [x, 0.236, 0.319 * side],
        [x + 0.011, 0.173, channel],
        [end - 0.051, 0.172, channel],
        [end, 0.19, collector],
      )
      if (n === 0) {
        hose(
          manifold,
          0.03,
          [end - 0.022, 0.184, collector],
          [end, 0.189, collector],
          [inner ? 1.38 : 1.495, 0.205, collector],
          [1.533, 0.221, 0.321 * side],
          [1.581, 0.26, z],
        )
        cyl(alloy, [end + 0.005, 0.19, collector], 0.035, 0.013, 'x', 16)
      }
    }
    // Rolled titanium outlet with oxide tinting on the hottest edges. The
    // liner and recessed core respond independently to heat at the collector.
    const pipe = (m: Surface, profile: number[][], steps = 40) => {
      const mesh = turned(body, m, [0, 0.26, z], profile, steps)
      mesh.rotation.z = -PI / 2
    }
    pipe(titanium, [
      [0.032, 1.553],
      [0.047, 1.578],
      [0.07, 1.632],
      [0.072, 1.846],
      [0.047, 1.914],
      [0.044, 2.019],
      [0.061, 2.086],
      [0.063, 2.226],
      [0.066, 2.23],
      [0.066, 2.236],
      [0.063, 2.238],
      [0.058, 2.238],
      [0.054, 2.232],
      [0.054, 2.211],
    ])
    pipe(manifold, [
      [0.06, 2.092],
      [0.063, 2.113],
      [0.063, 2.166],
      [0.061, 2.173],
    ])
    pipe(violet, [
      [0.061, 2.146],
      [0.0635, 2.166],
      [0.064, 2.208],
      [0.062, 2.226],
    ])
    pipe(cyan, [
      [0.063, 2.206],
      [0.0645, 2.211],
      [0.0645, 2.221],
      [0.062, 2.23],
    ])
    for (const x of [1.64, 1.817, 1.936, 2.099]) {
      const r = x < 1.9 ? 0.072 : x < 2 ? 0.046 : 0.061
      pipe(
        alloy,
        [
          [r - 0.004, x],
          [r + 0.003, x + 0.002],
          [r + 0.003, x + 0.014],
          [r - 0.004, x + 0.016],
        ],
        28,
      )
    }
    pipe(liner, [
      [0.055, 2.233],
      [0.053, 2.208],
      [0.051, 2.159],
      [0.046, 2.114],
    ])
    for (let j = 0; j < 5; j++) {
      const x = 2.145 + j * 0.009
      pipe(
        dark,
        [
          [0.053, x + 0.006],
          [0.049, x + 0.003],
          [0.053, x],
        ],
        32,
      )
    }
    cyl(core, [2.138, 0.26, z], 0.051, 0.004, 'x', 40)
  }

  chassis()
  induction()
  for (const s of [-1, 1]) {
    camshaft(s)
    exhaust(s)
  }
  function setStyle(mode: Style) {
    accent.color.setHex({ plain: 0xc71520, teku: 0x0562db, apex: 0x731ba0 }[mode])
    edge.color.setHex({ plain: 0xe43629, teku: 0xff6803, apex: 0xf5eefb }[mode])
    satin.color.setHex({ plain: 0xd0c8b9, teku: 0xc4ccd6, apex: 0xcabca7 }[mode])
    cable.color.setHex({ plain: 0x292b32, teku: 0x0da9ee, apex: 0xb658b6 }[mode])
  }
  function setHeat(t: number) {
    const hot = clamp(t)
    core.emissiveIntensity = 2.55 * hot
    liner.emissiveIntensity = 0.69 * hot * hot
  }
  setStyle('plain')
  setHeat(0)
  return { setStyle, setHeat }
}
