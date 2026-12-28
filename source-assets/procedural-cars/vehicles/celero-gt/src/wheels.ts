import type { Style } from './car'
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

type Profile = [radius: number, z: number][]
type Section = [radius: number, offset: number, halfWidth: number, top: number, thickness: number]

const { cos, sin, PI } = Math
const TAU = 2 * PI

// Each batch is one indexed mesh, including repeated little details such as rim
// beads, raised sidewall marks and centre-lock machining. Dimensions are in metres.
class Batch {
  private readonly vertices: number[] = []
  private readonly triangles: number[] = []

  private point(x: number, y: number, z: number) {
    this.vertices.push(x, y, z)
    return this.vertices.length / 3 - 1
  }

  private stitch(start: number, size: number, closed = true) {
    for (let j = 0; j < size - (closed ? 0 : 1); j++) {
      const a = start + j,
        b = start + ((j + 1) % size)
      this.triangles.push(a, a + size, b, b, a + size, b + size)
    }
  }

  lathe(profile: Profile, count = 80, x = 0, y = 0, start = 0, span = TAU) {
    const closed = span === TAU
    const n = count + (closed ? 0 : 1)
    for (let i = 0; i < profile.length; i++) {
      const [r, z] = profile[i]
      for (let j = 0; j < n; j++) {
        const a = start + (span * j) / count
        this.point(x + r * cos(a), y + r * sin(a), z)
      }
      if (i > 0) this.stitch(this.vertices.length / 3 - n * 2, n, closed)
    }
  }

  disc(x: number, y: number, z: number, radius: number, count = 12) {
    const center = this.point(x, y, z)
    for (let i = 0; i < count; i++) {
      const angle = (TAU * i) / count
      this.point(x + radius * cos(angle), y + radius * sin(angle), z)
      this.triangles.push(center, center + 1 + i, center + 1 + ((i + 1) % count))
    }
  }

  // Sweep a chamfered section along a polar spoke. Two vertices on each edge
  // let the wide face pick up a different highlight than the recessed flank.
  blade(angle: number, sections: Section[], bevel = 0.0017) {
    const c = cos(angle),
      s = sin(angle)
    const first = this.vertices.length / 3
    sections.forEach(([r, offset, half, top, thickness], i) => {
      const b = Math.min(bevel, half * 0.42, thickness * 0.36)
      const floor = top - thickness
      const pair = (u: number, z: number) =>
        this.point(r * c - (offset + u) * s, r * s + (offset + u) * c, z)
      pair(-half + b, floor)
      pair(-half, floor + b)
      pair(-half, top - b)
      pair(-half + b * 0.25, top - b * 0.25)
      pair(-half + b, top)
      pair(half - b, top)
      pair(half - b * 0.25, top - b * 0.25)
      pair(half, top - b)
      pair(half, floor + b)
      pair(half - b, floor)
      if (i) this.stitch(first + (i - 1) * 10, 10)
    })
    const end = first + (sections.length - 1) * 10
    for (let k = 1; k < 9; k++) {
      this.triangles.push(first, first + k, first + k + 1, end, end + k + 1, end + k)
    }
  }

  // Each sipe is a narrow strip over the curved shoulder. Advance the
  // centreline around the axle as the strip comes into the contact patch.
  sipe(profile: Profile, angle: number, side: number) {
    for (let i = 0; i < profile.length; i++) {
      const [r, z] = profile[i]
      const t = i / (profile.length - 1)
      const a = angle - 0.081 * t * t
      const span = 0.006 * (1 - 0.48 * t)
      for (const direction of [-side, side]) {
        this.point(r * cos(a + direction * span), r * sin(a + direction * span), side * z)
      }
      if (i) this.stitch(this.vertices.length / 3 - 4, 2, false)
    }
  }

  plate(outline: THREE.Vector2[], z: number, holes: THREE.Vector2[][] = []) {
    const triangles = THREE.ShapeUtils.triangulateShape(outline, holes)
    const offset = this.vertices.length / 3
    for (const v of [...outline, ...holes.flat()]) this.point(v.x, v.y, z)
    for (const [a, b, c] of triangles) this.triangles.push(offset + a, offset + b, offset + c)
  }
  geometry() {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3))
    geometry.setIndex(this.triangles)
    geometry.computeVertexNormals()
    return geometry
  }
}

function material(name: string, color: number, metalness: number, roughness: number) {
  const m = new THREE.MeshStandardMaterial({ color, metalness, roughness })
  m.name = name
  return m
}

function createFinishes(style: Style) {
  const stock = style === 'plain'
  const apex = style === 'apex'
  const stripe = material(
    'Celero GT • rim accent',
    stock ? 0xbf171c : apex ? 0xeeeaf5 : 0x079dff,
    0.4,
    0.27,
  )
  if (style === 'teku') {
    stripe.emissive.setHex(0x0099ff)
    stripe.emissiveIntensity = 1.15
  }
  return {
    rims: stock
      ? material('Celero GT • titanium', 0x383c46, 0.75, 0.298)
      : apex
        ? material('Apex • forged graphite', 0x1e1c25, 0.64, 0.32)
        : material('Teku • blue steel', 0x172539, 0.72, 0.268),
    edge: stock
      ? material('Diamond cut faces', 0x979da4, 0.827, 0.239)
      : material('Machined lip', apex ? 0x4a4751 : 0xc3d3e3, 0.84, 0.217),
    cover: material('Apex • white turbine', 0xfaf8ff, 0.31, 0.268),
    tire: material('Celero GT • road tyre', 0x202024, 0.023, 0.72),
    molded: material('Moulded tyre ribs', 0x292a2e, 0.024, 0.574),
    cuts: material('Water channels', 0x0c0c0e, 0.015, 0.831),
    stripe,
    letters: material(
      'Celero GT • tyre lettering',
      stock ? 0x65666a : apex ? 0xc1bdc9 : 0xa5cee2,
      0.07,
      0.61,
    ),
    dark: material('Cast recesses', 0x101115, 0.125, 0.57),
    hub: material('Steel flange', 0x3e3e44, 0.64, 0.36),
    silver: material('Centre lock', 0xcccdd2, 0.74, 0.261),
    calipers: material(
      'Four piston calipers',
      stock ? 0xe6101b : apex ? 0xff388c : 0xff660e,
      0.32,
      0.293,
    ),
    rotor: material('Vented rotor', 0x737270, 0.62, 0.372),
  }
}
type Finishes = ReturnType<typeof createFinishes>
type Batches = Record<keyof Finishes, Batch>
function batches(finishes: Finishes): Batches {
  return Object.fromEntries(Object.keys(finishes).map((k) => [k, new Batch()])) as Batches
}

// The stencil follows the sidewall and stays crisp in a close-up even without a texture.
function tyreStencil(b: Batch, half: number, r: number, text: string, phase: number) {
  const alphabet: Record<string, number[][]> = {
    C: [[2, 0, 0, 2, 0, 8, 2, 10, 12, 10, 12, 8, 3, 8, 3, 2, 12, 2, 12, 0]],
    E: [[0, 0, 0, 10, 12, 10, 12, 8, 3, 8, 3, 6, 11, 6, 11, 4, 3, 4, 3, 2, 12, 2, 12, 0]],
    L: [[0, 0, 0, 10, 3, 10, 3, 2, 12, 2, 12, 0]],
    R: [
      [0, 0, 0, 10, 10, 10, 12, 8, 12, 6, 10, 4, 12, 0, 8.5, 0, 6.6, 3.7, 3, 3.7, 3, 0],
      [3, 5.7, 9, 5.7, 9, 8, 3, 8],
    ],
    O: [
      [2, 0, 0, 2, 0, 8, 2, 10, 10, 10, 12, 8, 12, 2, 10, 0],
      [3, 2, 9, 2, 9, 8, 3, 8],
    ],
    G: [
      [
        0, 2, 0, 8, 2, 10, 12, 10, 12, 8, 3, 8, 3, 2, 9, 2, 9, 4, 6, 4, 6, 6, 12, 6, 12, 2, 10, 0,
        2, 0,
      ],
    ],
    T: [[0, 8, 0, 10, 12, 10, 12, 8, 7.5, 8, 7.5, 0, 4.5, 0, 4.5, 8]],
    H: [[0, 0, 0, 10, 3, 10, 3, 6, 9, 6, 9, 10, 12, 10, 12, 0, 9, 0, 9, 4, 3, 4, 3, 0]],
    W: [
      [
        0, 10, 2.9, 10, 4, 3.7, 5.4, 8.4, 7.6, 8.4, 9, 3.7, 10.1, 10, 13, 10, 11, 0, 8, 0, 6.5, 4.2,
        5, 0, 2, 0,
      ],
    ],
    S: [
      [
        0, 0, 0, 2, 9, 2, 9, 4, 2, 4, 0, 6, 0, 8, 2, 10, 12, 10, 12, 8, 3, 8, 3, 6, 10, 6, 12, 4,
        12, 2, 10, 0,
      ],
    ],
  }
  for (let n = 0; n < text.length; n++) {
    if (text[n] === ' ') continue
    const loops = alphabet[text[n]].map((points) => {
      const vertices: THREE.Vector2[] = []
      for (let i = 0; i < points.length; i += 2) {
        const u = points[i],
          v = points[i + 1] - 5
        const offset = n - (text.length - 1) / 2
        const a = phase - ((offset * 15 + u - 6 + v * 0.22) * 0.00136) / r
        const rad = r + v * 0.00121
        vertices.push(new THREE.Vector2(rad * cos(a), rad * sin(a)))
      }
      return vertices
    })
    b.plate(loops[0], half + 0.00039, loops.slice(1))
  }
}

function addTyre(b: Batches, radius: number, half: number, face: number, style: Style) {
  const at = (t: number) => 0.201 + (radius - 0.201) * t
  const crest = at(0.415)
  const shoulder: Profile = [
    [0.185, face - 0.028],
    [0.199, face - 0.006],
    [at(0), face - 0.001],
    [at(0.04), face + 0.002],
    [at(0.09), face + 0.005],
    [at(0.18), half - 0.0035],
    [at(0.23), half - 0.0014],
    [at(0.29), half - 0.00023],
    [crest, half],
    [at(0.55), half - 0.00025],
    [at(0.62), half - 0.0015],
    [at(0.72), half - 0.0045],
    [at(0.8), half - 0.009],
    [at(0.88), half - 0.016],
    [at(0.94), half - 0.025],
    [at(0.978), half - 0.037],
    [at(0.994), half - 0.048],
    [radius - 0.00029, half * 0.607],
  ]
  // Four circumferential channels with recessed floors and bevelled shoulders.
  const tread: Profile = [...shoulder]
  for (const ratio of [0.482, 0.151]) {
    const z = ratio * half
    const road = ratio > 0.3 ? radius - 0.00018 : radius
    tread.push(
      [road, z + 0.0068],
      [road - 0.00035, z + 0.005],
      [road - 0.0053, z + 0.003],
      [road - 0.0053, z - 0.003],
      [road - 0.00035, z - 0.005],
      [road, z - 0.0068],
    )
    for (const side of [1, -1])
      b.cuts.lathe(
        [
          [road - 0.002, side * z + 0.0042],
          [road - 0.0051, side * z + 0.0029],
          [road - 0.0051, side * z - 0.0029],
          [road - 0.002, side * z - 0.0042],
        ],
        88,
      )
  }
  const inner: Profile = tread
    .slice()
    .reverse()
    .map(([r, z]) => [r, -z])
  b.tire.lathe([...tread, ...inner], 112)
  // Directional slits follow each shoulder, then turn gradually towards the centre.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 48; i++) {
      const start = ((i + 0.32 * sign) * TAU) / 48
      const path: Profile = [
        [at(0.801), half - 0.009],
        [at(0.881), half - 0.016],
        [at(0.941), half - 0.025],
        [at(0.979), half - 0.037],
        [at(0.995), half - 0.048],
        [radius + 0.00014, half * 0.607],
        [radius + 0.0002, half * 0.482 + 0.0065],
      ]
      b.cuts.sipe(path, start, sign)
    }
  }
  for (const [r, z] of [
    [at(0.175), half - 0.0035],
    [at(0.229), half - 0.00135],
    [at(0.607), half - 0.00117],
    [at(0.648), half - 0.00228],
  ]) {
    b.molded.lathe(
      [
        [r - 0.0007, z - 0.0004],
        [r, z + 0.00072],
        [r + 0.0007, z - 0.0004],
      ],
      92,
    )
  }
  for (let j = 0; j < 68; j++) {
    const a = (j * TAU) / 68
    b.molded.lathe(
      [
        [at(0.649), half - 0.00191],
        [at(0.702), half - 0.00351],
      ],
      1,
      0,
      0,
      a,
      0.008,
    )
  }
  tyreStencil(b.letters, half, crest, 'CELERO GT', PI / 2)
  tyreStencil(b.letters, half, crest, 'HOT WHEELS', -PI / 2)
  for (const a of [0, PI]) {
    for (let i = -1; i <= 1; i++) {
      const theta = a + i * 0.049
      b.letters.lathe(
        [
          [crest - 0.0048, half + 0.00038],
          [crest + 0.0048, half + 0.00038],
        ],
        1,
        0,
        0,
        theta,
        0.021,
      )
    }
    if (style === 'teku')
      b.stripe.lathe(
        [
          [at(0.555), half - 0.00004],
          [at(0.592), half - 0.00049],
        ],
        45,
        0,
        0,
        a - 0.968,
        1.936,
      )
  }
}

function addBarrel(b: Batches, face: number, dish: number, phase: number, style: Style) {
  b.rims.lathe(
    [
      [0.199, -face + 0.008],
      [0.201, -face + 0.002],
      [0.199, -face - 0.001],
      [0.194, -face - 0.001],
      [0.192, -face],
      [0.186, -face + 0.004],
      [0.181, -face + 0.012],
      [0.178, -face + 0.026],
      [0.178, dish - 0.024],
      [0.176, dish - 0.017],
      [0.175, dish - 0.009],
      [0.175, dish + 0.002],
      [0.178, dish + 0.008],
      [0.18, face - 0.02],
      [0.182, face - 0.014],
      [0.186, face - 0.009],
      [0.188, face - 0.006],
      [0.191, face - 0.003],
      [0.195, face],
      [0.2, face],
      [0.201, face - 0.003],
      [0.201, face - 0.013],
      [0.199, -face + 0.008],
    ],
    96,
  )
  b.edge.lathe(
    [
      [0.191, face - 0.0026],
      [0.195, face + 0.00045],
      [0.2, face + 0.00045],
      [0.201, face - 0.0016],
    ],
    96,
  )
  if (style === 'teku') {
    b.stripe.lathe(
      [
        [0.1807, face - 0.0195],
        [0.1829, face - 0.0125],
        [0.186, face - 0.0084],
      ],
      104,
    )
    b.stripe.lathe(
      [
        [0.196, face + 0.00093],
        [0.2004, face + 0.00093],
      ],
      104,
    )
  }
  b.rims.lathe(
    [
      [0.031, dish - 0.015],
      [0.031, dish + 0.035],
      [0.034, dish + 0.042],
      [0.04, dish + 0.045],
      [0.045, dish + 0.045],
      [0.049, dish + 0.044],
      [0.053, dish + 0.041],
      [0.055, dish + 0.039],
      [0.058, dish + 0.033],
      [0.06, dish + 0.025],
      [0.059, dish - 0.018],
      [0.054, dish - 0.024],
      [0.031, dish - 0.015],
    ],
    60,
  )
  b.stripe.lathe(
    [
      [0.034, dish + 0.0541],
      [0.037, dish + 0.0541],
      [0.04, dish + 0.0525],
    ],
    64,
  )
  const valve = phase + PI / 10
  const x = 0.182 * cos(valve),
    y = 0.182 * sin(valve)
  b.dark.lathe(
    [
      [0.0026, face - 0.004],
      [0.004, face - 0.006],
      [0.004, face - 0.026],
      [0.007, face - 0.03],
      [0.007, face - 0.034],
    ],
    14,
    x,
    y,
  )
  b.silver.disc(x, y, face - 0.0039, 0.0036, 12)
  b.silver.lathe(
    [
      [0.0035, face - 0.004],
      [0.004, face - 0.005],
      [0.004, face - 0.011],
    ],
    14,
    x,
    y,
  )
}

// Split Y spokes. Machined caps taper away at the outer shoulder of the wheel.
function addSplitSpokes(b: Batches, face: number, dish: number, phase: number, teku: boolean) {
  const count = teku ? 5 : 10
  for (let j = 0; j < count; j++) {
    const a = phase + (j * TAU) / count
    const root: Section[] = [
      [0.04, 0, 0.012, dish + 0.039, 0.048],
      [0.054, 0, 0.014, dish + 0.041, 0.049],
      [0.069, 0, 0.017, dish + 0.041, 0.044],
      [0.081, 0, 0.019, dish + 0.042, 0.037],
    ]
    if (teku)
      b.rims.blade(
        a,
        root.map(([r, u, w, z, t]) => [r, u, w * 1.55, z, t]),
        0.0034,
      )
    for (const direction of [-1, 1]) {
      const p = direction
      const base: Section[] = teku
        ? [
            [0.058, p * 0.007, 0.014, dish + 0.038, 0.047],
            [0.079, p * 0.016, 0.015, dish + 0.042, 0.043],
            [0.094, p * 0.023, 0.013, dish + 0.046, 0.039],
            [0.119, p * 0.034, 0.011, face - 0.022, 0.032],
            [0.15, p * 0.048, 0.0104, face - 0.016, 0.027],
            [0.174, p * 0.057, 0.014, face - 0.013, 0.022],
          ]
        : [
            [0.04, p * 0.005, 0.007, dish + 0.041, 0.044],
            [0.057, p * 0.007, 0.0083, dish + 0.041, 0.043],
            [0.078, p * 0.009, 0.007, dish + 0.044, 0.039],
            [0.108, p * 0.012, 0.0065, face - 0.026, 0.032],
            [0.145, p * 0.019, 0.0069, face - 0.018, 0.028],
            [0.166, p * 0.024, 0.0081, face - 0.013, 0.022],
            [0.18, p * 0.026, 0.011, face - 0.012, 0.019],
          ]
      b.rims.blade(a, base, 0.0026)
      const top: Section[] = base.map(([r, u, w, z]) => [
        r,
        u,
        w * (teku ? 0.708 : 0.77),
        z + 0.0019,
        0.009,
      ])
      b.edge.blade(a, top, 0.0015)
    }
    if (teku)
      b.stripe.blade(
        a,
        [
          [0.046, 0, 0.006, dish + 0.044, 0.006],
          [0.073, 0, 0.001, dish + 0.0445, 0.006],
        ],
        0.0007,
      )
  }
}

// The front Apex wheel uses an independent convex fairing with open cooling slots.
function addTurbine(b: Batches, face: number, dish: number, phase: number) {
  const z = face - 0.007
  b.cover.lathe(
    [
      [0.036, dish + 0.05],
      [0.041, dish + 0.051],
      [0.052, dish + 0.049],
      [0.066, z - 0.011],
      [0.107, z - 0.003],
      [0.139, z - 0.001],
      [0.144, z - 0.002],
      [0.147, z - 0.004],
      [0.147, z - 0.021],
      [0.14, z - 0.024],
      [0.066, z - 0.032],
      [0.04, dish + 0.002],
      [0.036, dish + 0.05],
    ],
    92,
  )
  b.cover.lathe(
    [
      [0.172, z - 0.025],
      [0.173, z - 0.006],
      [0.175, z - 0.001],
      [0.18, z + 0.002],
      [0.19, z + 0.002],
      [0.193, z + 0.001],
      [0.194, z - 0.01],
    ],
    96,
  )
  b.stripe.lathe(
    [
      [0.194, face + 0.001],
      [0.199, face + 0.001],
    ],
    96,
  )
  for (let i = 0; i < 22; i++) {
    const a = phase + (i * TAU) / 22
    b.cover.blade(
      a,
      [
        [0.14, -0.011, 0.0072, z - 0.002, 0.027],
        [0.154, -0.007, 0.0062, z - 0.001, 0.028],
        [0.168, 0.002, 0.006, z, 0.027],
        [0.18, 0.009, 0.008, z + 0.0005, 0.026],
      ],
      0.002,
    )
  }
  for (let j = 0; j < 5; j++) {
    const a = phase + (j * TAU) / 5
    const x = 0.135 * cos(a),
      y = 0.135 * sin(a)
    b.dark.disc(x, y, z - 0.0005, 0.004, 10)
    b.silver.lathe(
      [
        [0.0002, z + 0.00013],
        [0.0028, z + 0.00013],
        [0.003, z - 0.001],
      ],
      6,
      x,
      y,
    )
  }
}

// The rear Apex wheel remains open so its brake disc can shed heat.
function addFanSpokes(b: Batches, face: number, dish: number, phase: number) {
  for (let j = 0; j < 10; j++) {
    const a = phase + (j * TAU) / 10
    const web: Section[] = [
      [0.04, -0.004, 0.012, dish + 0.04, 0.042],
      [0.058, -0.007, 0.014, dish + 0.041, 0.042],
      [0.09, -0.008, 0.018, dish + 0.046, 0.037],
      [0.121, -0.003, 0.018, face - 0.023, 0.03],
      [0.152, 0.009, 0.017, face - 0.017, 0.024],
      [0.18, 0.026, 0.018, face - 0.015, 0.021],
    ]
    b.rims.blade(a, web, 0.0035)
    b.edge.blade(
      a,
      web.map(([r, u, w, z]) => [r, u - w + 0.0036, 0.003, z + 0.00059, 0.007]),
      0.0013,
    )
  }
  b.stripe.lathe(
    [
      [0.194, face + 0.001],
      [0.1963, face + 0.001],
    ],
    96,
  )
}

function addCentreLock(b: Batches, dish: number, phase: number, rear: boolean) {
  const z = dish + 0.044
  b.hub.lathe(
    [
      [0.012, z - 0.002],
      [0.019, z + 0.009],
      [0.038, z + 0.009],
      [0.045, z + 0.006],
      [0.046, z + 0.002],
      [0.046, z],
    ],
    48,
  )
  // Chamfered hex nut and the separate spindle end.
  b.silver.lathe(
    [
      [0.023, z + 0.011],
      [0.024, z + 0.023],
      [0.026, z + 0.024],
      [0.038, z + 0.024],
      [0.041, z + 0.021],
      [0.041, z + 0.009],
      [0.039, z + 0.007],
      [0.031, z + 0.006],
    ],
    6,
    0,
    0,
    phase + 0.31,
  )
  b.silver.lathe(
    [
      [0.024, z + 0.018],
      [0.024, z + 0.024],
      [0.0255, z + 0.025],
      [0.031, z + 0.025],
      [0.033, z + 0.024],
      [0.033, z + 0.023],
    ],
    48,
  )
  b.dark.lathe(
    [
      [0.001, z + 0.012],
      [0.022, z + 0.012],
      [0.022, z + 0.023],
      [0.024, z + 0.023],
      [0.024, z + 0.01],
    ],
    36,
  )
  if (rear) {
    b.hub.lathe(
      [
        [0.01, z + 0.019],
        [0.014, z + 0.022],
        [0.016, z + 0.021],
        [0.017, z + 0.012],
      ],
      24,
    )
    b.dark.disc(0, 0, z + 0.017, 0.012, 18)
    b.silver.lathe(
      [
        [0.009, z + 0.018],
        [0.011, z + 0.018],
        [0.011, z + 0.015],
      ],
      6,
      0,
      0,
      phase,
    )
  } else {
    b.silver.lathe(
      [
        [0.0004, z + 0.023],
        [0.015, z + 0.022],
        [0.018, z + 0.021],
        [0.02, z + 0.018],
        [0.02, z + 0.013],
      ],
      32,
    )
    b.hub.disc(0.012 * cos(phase), 0.012 * sin(phase), z + 0.0224, 0.0025, 10)
  }
}
function addBrakes(b: Batches, fixed: Batches, dish: number, rear: boolean) {
  const z = dish - 0.047
  const r = 0.1525
  const depth = rear ? 0.02 : 0.03
  b.rotor.lathe(
    [
      [0.074, z - depth],
      [0.076, z - 0.002],
      [0.078, z],
      [r - 0.001, z],
      [r, z - 0.0015],
      [r, z - 0.3 * depth],
      [r - 0.012, z - 0.33 * depth],
      [r - 0.012, z - 0.66 * depth],
      [r, z - 0.69 * depth],
      [r, z - 0.89 * depth],
      [r - 0.002, z - depth],
      [0.075, z - depth],
    ],
    72,
  )
  b.hub.lathe(
    [
      [0.0001, z + 0.049],
      [0.052, z + 0.049],
      [0.077, z + 0.014],
      [0.078, z + 0.007],
      [0.084, z + 0.003],
      [0.091, z + 0.001],
      [0.092, z - 0.012],
    ],
    64,
  )
  // Clean rear faces for views with the tail raised.
  b.hub.lathe(
    [
      [0.079, z - 0.003],
      [0.079, z - depth],
      [0.077, z - depth - 0.002],
      [0.058, z - depth - 0.003],
      [0.047, z - depth - 0.023],
      [0.034, z - depth - 0.066],
      [0.001, z - depth - 0.066],
    ],
    48,
  )
  for (let i = 0; i < 4; i++) {
    const rad = 0.101 + i * 0.0148
    b.hub.lathe(
      [
        [rad, z + 0.00016],
        [rad + 0.0006, z + 0.00016],
      ],
      72,
    )
  }
  // Drilled faces in staggered groups across the brake track.
  for (let j = 0; j < 20; j++) {
    for (let k = 0; k < 3; k++) {
      const radius = 0.106 + k * 0.019
      const angle = (j * TAU) / 20 + k * 0.055
      b.dark.disc(radius * cos(angle), radius * sin(angle), z + 0.00031, 0.0025, 7)
    }
  }
  // The cooling vanes are visible along the edge of the rotor.
  for (let i = 0; i < 32; i++) {
    b.hub.lathe(
      [
        [r - 0.013, z - 0.3 * depth],
        [r - 0.002, z - 0.3 * depth],
        [r - 0.002, z - 0.7 * depth],
        [r - 0.013, z - 0.7 * depth],
      ],
      1,
      0,
      0,
      (i * TAU) / 32,
      0.032,
    )
  }
  // Opposed-piston caliper, attached to the knuckle rather than the wheel.
  const c = fixed.calipers
  const face = z + 0.032
  const path: Section[] = []
  for (const [k, w, d] of [
    [-1, 0.007, 0.016],
    [-0.86, 0.016, 0.006],
    [-0.7, 0.022, 0.002],
    [-0.49, 0.024, 0],
    [0, 0.024, 0],
    [0.49, 0.024, 0],
    [0.7, 0.022, 0.002],
    [0.86, 0.016, 0.006],
    [1, 0.007, 0.016],
  ]) {
    const y = (rear ? 0.074 : 0.089) * k
    path.push([y, -Math.sqrt((r - 0.014) ** 2 - y * y), w, face - d, 0.075])
  }
  c.blade(PI / 2, path, 0.006)
  const mark = r - 0.018
  c.blade(
    PI / 2,
    [
      [-0.051, -mark, 0.006, face, 0.008],
      [-0.043, -mark, 0.013, face + 0.006, 0.012],
      [0.043, -mark, 0.013, face + 0.006, 0.012],
      [0.051, -mark, 0.006, face, 0.008],
    ],
    0.002,
  )

  for (const side of [-1, 1]) {
    c.lathe(
      [
        [0.0001, face + 0.004],
        [0.018, face + 0.004],
        [0.02, face + 0.002],
        [0.021, face - 0.005],
      ],
      24,
      r - 0.018,
      side * 0.027,
    )
    fixed.silver.disc(r - 0.022, 0.055 * side, face, 0.0035, 6)
    for (let i = 0; i < 2; i++) {
      const center = side * 0.014 + i * 0.009
      fixed.silver.blade(
        PI / 2,
        [
          [center - 0.003, -mark - 0.008, 0.0021, face + 0.0065, 0.002],
          [center + 0.003, -mark + 0.008, 0.0021, face + 0.0065, 0.002],
        ],
        0.0004,
      )
    }
  }
}
function parts(b: Batches, finishes: Finishes, scale: number) {
  return (Object.keys(b) as (keyof Finishes)[]).flatMap((key) => {
    const geometry = b[key].geometry()
    if (!geometry.attributes.position.count) return []
    const g = key === 'rims' ? mergeVertices(geometry.deleteAttribute('normal'), 1e-6) : geometry
    if (g !== geometry) {
      g.computeVertexNormals()
      geometry.dispose()
    }
    g.scale(scale, scale, 1)
    // Planar coordinates are shared by both sides. All meshes use the
    // same wheel-local +Z axis, prior to the passenger-side transform.
    const { position, normal } = g.attributes
    const coords = new Float32Array(2 * position.count)
    for (let i = 0; i < position.count; i++) {
      coords[2 * i] = 0.5 + position.getX(i) / 0.822
      coords[2 * i + 1] = 0.5 + position.getY(i) / 0.822
      if (normal.getX(i) === 0 && normal.getY(i) === 0 && normal.getZ(i) === 0)
        normal.setXYZ(i, 0, 0, 1)
    }
    g.setAttribute('uv', new THREE.BufferAttribute(coords, 2))
    const mesh = new THREE.Mesh(g, finishes[key])
    mesh.name = key
    return [mesh]
  })
}

// Reflect the directional fan around the vertical wheel axis, preserving
// outward winding and the readable orientation of the tyre stencil.
function passengerCasting(g: THREE.BufferGeometry) {
  const copy = g.clone()
  copy.scale(-1, 1, 1)
  const index = copy.getIndex()!
  for (let j = 0; j < index.count; j += 3) {
    const k = index.getX(j)
    index.setX(j, index.getX(j + 1))
    index.setX(j + 1, k)
  }
  return copy
}

export function createWheels(parent: THREE.Group, style: Style = 'plain') {
  const finishes = createFinishes(style)
  const front: THREE.Group[] = [],
    spin: THREE.Group[] = []
  for (const rear of [false, true]) {
    const x = rear ? 1.363 : -1.364,
      z = rear ? 0.833 : 0.846
    const radius = rear ? 0.357 : 0.339,
      half = rear ? 0.17 : 0.1375
    const edge = half - 0.014
    const dish = rear ? 0.065 : 0.0515
    const phase = rear ? 0.286 : PI / 2
    // Normalised radii make it possible to share hub and brake profiles
    // while producing the larger rear rim. Axial dimensions stay in metres.
    const radialScale = rear ? 1.362 : 1.305
    const moving = batches(finishes),
      fixed = batches(finishes)
    addTyre(moving, radius / radialScale, half, edge, style)
    addBarrel(moving, edge, dish, phase, style)
    if (style === 'apex') {
      if (rear) addFanSpokes(moving, edge, dish, phase)
      else addTurbine(moving, edge, dish, phase)
    } else addSplitSpokes(moving, edge, dish, phase, style === 'teku')
    addCentreLock(moving, dish, phase, rear)
    addBrakes(moving, fixed, dish, rear)
    const rotatingParts = parts(moving, finishes, radialScale)
    const stationaryParts = parts(fixed, finishes, radialScale)
    for (const side of [1, -1]) {
      const pivot = new THREE.Group(),
        rotating = new THREE.Group()
      const name = (rear ? 'R' : 'F') + (side > 0 ? 'L' : 'R')
      pivot.name = 'Hub_' + name
      rotating.name = 'Wheel_' + name
      pivot.position.set(x, radius, side * z)
      parent.add(pivot)
      pivot.add(rotating)
      for (const template of rotatingParts) {
        const mesh = template.clone()
        if (side < 0) {
          if (
            mesh.name === 'cuts' ||
            (style === 'apex' && ['rims', 'edge', 'cover'].includes(mesh.name))
          ) {
            mesh.geometry = passengerCasting(mesh.geometry)
          }
          mesh.rotateY(PI)
        }
        rotating.add(mesh)
      }
      for (const template of stationaryParts) {
        const mesh = template.clone()
        if (rear) mesh.rotateZ(PI)
        if (side < 0) mesh.rotateX(PI)
        pivot.add(mesh)
      }
      if (!rear) front.push(pivot)
      spin.push(rotating)
    }
  }
  return { front, spin, rims: finishes.rims, calipers: finishes.calipers }
}
