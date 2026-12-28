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

  // Project a vector contour onto the sidewall, keeping letter counters open.
  plate(outline: THREE.Vector2[], z: number, holes: THREE.Vector2[][] = [], wrap?: number) {
    const triangles = THREE.ShapeUtils.triangulateShape(outline, holes)
    const offset = this.vertices.length / 3
    for (const v of [...outline, ...holes.flat()]) {
      if (wrap !== undefined) {
        const a = wrap - v.x / z
        this.point(z * cos(a), z * sin(a), -v.y)
      } else this.point(v.x, v.y, z)
    }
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
  const stock = style === 'plain',
    aero = style === 'hippie'
  return {
    rims: stock
      ? material('RSAI • gunmetal barrel', 0x353845, 0.69, 0.269)
      : aero
        ? material('917 • gold turbofan', 0xdca556, 0.775, 0.287)
        : material('917 • Gulf magnesium', 0x302f31, 0.57, 0.29),
    edge: stock
      ? material('RSAI • machined titanium', 0xbabcc4, 0.813, 0.212)
      : material('Brushed lip', aero ? 0xded6c9 : 0x727377, 0.74, 0.226),
    tire: material('Race slick', 0x202024, 0.025, 0.694),
    molded: material('Moulded tyre ribs', 0x2a2b2c, 0.02, 0.559),
    enamel: material(
      '917-RS • tread markers',
      stock ? 0xc5ff07 : aero ? 0xb5ff18 : 0xff5b12,
      0.062,
      0.476,
    ),
    letters: material(
      'Porsche 917-RS • tyre lettering',
      stock ? 0xa2a6a9 : aero ? 0xfbf8cd : 0xc4ebff,
      0.12,
      0.598,
    ),
    carbon: material('RSAI • carbon disc', 0x21242c, 0.424, 0.303),
    wedge: material('RSAI • acid sector', 0xc5ff07, 0.23, 0.245),
    dark: material('Cast recesses', 0x0b0c10, 0.105, 0.551),
    hub: material('Steel flange', 0x36373a, 0.625, 0.36),
    silver: material('Centre lock', 0xdcd5bf, 0.74, 0.261),
    calipers: material(
      'Four piston calipers',
      stock ? 0xc5ff07 : aero ? 0xd5ff21 : 0xff5a16,
      0.32,
      0.293,
    ),
    rotor: material('Vented rotor', 0x545351, 0.51, 0.372),
  }
}
type Finishes = ReturnType<typeof createFinishes>
type Batches = Record<keyof Finishes, Batch>
function batches(): Batches {
  return {
    rims: new Batch(),
    edge: new Batch(),
    tire: new Batch(),
    molded: new Batch(),
    enamel: new Batch(),
    letters: new Batch(),
    carbon: new Batch(),
    wedge: new Batch(),
    dark: new Batch(),
    hub: new Batch(),
    silver: new Batch(),
    calipers: new Batch(),
    rotor: new Batch(),
  }
}

// Painted shapes are outlined in tyre space so they remain sharp in the GLB.
// Every letter follows the curvature of the sidewall, including its counters.
function tyreStencil(
  b: Batch,
  half: number,
  r: number,
  text: string,
  phase: number,
  tread = false,
) {
  const alphabet: Record<string, number[][]> = {
    P: [
      [0, 0, 0, 10, 10, 10, 12, 8, 12, 5, 10, 3, 3, 3, 3, 0],
      [3, 5, 9, 5, 9, 8, 3, 8],
    ],
    O: [
      [2, 0, 0, 2, 0, 8, 2, 10, 10, 10, 12, 8, 12, 2, 10, 0],
      [3, 2, 9, 2, 9, 8, 3, 8],
    ],
    R: [
      [0, 0, 0, 10, 10, 10, 12, 8, 12, 6, 10, 4, 12, 0, 8.5, 0, 6.6, 3.7, 3, 3.7, 3, 0],
      [3, 5.7, 9, 5.7, 9, 8, 3, 8],
    ],
    S: [
      [
        0, 0, 0, 2, 9, 2, 9, 4, 2, 4, 0, 6, 0, 8, 2, 10, 12, 10, 12, 8, 3, 8, 3, 6, 10, 6, 12, 4,
        12, 2, 10, 0,
      ],
    ],
    C: [[2, 0, 0, 2, 0, 8, 2, 10, 12, 10, 12, 8, 3, 8, 3, 2, 12, 2, 12, 0]],
    H: [[0, 0, 0, 10, 3, 10, 3, 6, 9, 6, 9, 10, 12, 10, 12, 0, 9, 0, 9, 4, 3, 4, 3, 0]],
    E: [[0, 0, 0, 10, 12, 10, 12, 8, 3, 8, 3, 6, 11, 6, 11, 4, 3, 4, 3, 2, 12, 2, 12, 0]],
    '9': [
      [0, 0, 0, 2, 9, 2, 9, 4, 2, 4, 0, 6, 0, 8, 2, 10, 10, 10, 12, 8, 12, 2, 10, 0],
      [3, 6, 9, 6, 9, 8, 3, 8],
    ],
    '1': [[2, 8, 6, 10, 9, 10, 9, 0, 6, 0, 6, 8, 2, 6]],
    '7': [[0, 8, 0, 10, 12, 10, 12, 8, 6, 0, 2, 0, 8, 8]],
    '-': [[2, 4, 2, 6, 10, 6, 10, 4]],
  }
  for (let n = 0; n < text.length; n++) {
    const loops = alphabet[text[n]].map((points) => {
      const vertices: THREE.Vector2[] = []
      for (let i = 0; i < points.length; i += 2) {
        const u = points[i],
          v = points[i + 1] - 5
        const offset = n - (text.length - 1) / 2
        if (tread) {
          vertices.push(new THREE.Vector2((offset * 18 + u - 6) * 0.00156, v * 0.00146))
          continue
        }
        const a = phase - ((offset * 14.2 + u - 6) * 0.0017) / r
        const rad = r + v * 0.00136
        vertices.push(new THREE.Vector2(rad * cos(a), rad * sin(a)))
      }
      return vertices
    })
    if (tread) b.plate(loops[0], r + 0.00042, loops.slice(1), phase)
    else b.plate(loops[0], half + 0.00028, loops.slice(1))
  }
}

// The tread is cylindrical across the contact patch. The sidewall profile
// is parameterised by the space left between the rim and the shoulder.
function addSlick(b: Batches, radius: number, half: number, face: number) {
  const span = radius - 0.201
  const at = (t: number) => 0.201 + span * t
  const crest = at(0.415)
  const shoulder: Profile = [
    [0.185, face - 0.028],
    [0.199, face - 0.006],
    [at(0), face - 0.001],
    [at(0.04), face + 0.002],
    [at(0.09), face + 0.005],
    [at(0.17), half - 0.0035],
    [at(0.23), half - 0.0014],
    [at(0.29), half - 0.00023],
    [crest, half],
    [at(0.55), half - 0.00025],
    [at(0.63), half - 0.0015],
    [at(0.72), half - 0.0045],
    [at(0.8), half - 0.009],
    [at(0.88), half - 0.016],
    [at(0.94), half - 0.025],
    [at(0.978), half - 0.037],
    [at(0.994), half - 0.054],
    [radius, half * 0.58],
  ]
  const inner: Profile = shoulder
    .slice()
    .reverse()
    .map(([r, z]) => [r, -z])
  b.tire.lathe([...shoulder, ...inner], 128)
  for (const [r, z] of [
    [at(0.15), half - 0.0044],
    [at(0.228), half - 0.00135],
    [at(0.615), half - 0.00117],
    [at(0.654), half - 0.00237],
  ]) {
    b.molded.lathe(
      [
        [r - 0.0007, z - 0.0004],
        [r, z + 0.00075],
        [r + 0.0007, z - 0.0004],
      ],
      96,
    )
  }
  for (let i = 0; i < 64; i++) {
    const a = (i * TAU) / 64
    b.molded.lathe(
      [
        [at(0.64), half - 0.00138],
        [at(0.712), half - 0.0037],
      ],
      1,
      0,
      0,
      a,
      0.008,
    )
  }
  // The tyre serial is interrupted by a double row of fine registration
  // marks. Project the lettering onto the circumference of the moving tyre.
  for (let i = 0; i < 128; i++) {
    const a = (i * TAU) / 128
    if (Math.abs((i % 32) - 15.5) < 7) continue
    const mark = (z: number, w: number, len: number) =>
      b.enamel.lathe(
        [
          [radius + 0.00027, z + w],
          [radius + 0.00027, z - w],
        ],
        1,
        0,
        0,
        a,
        (TAU / 128) * len,
      )
    mark(0, 0.00355, i % 8 === 0 ? 0.96 : 0.6)
    mark(-0.008, 0.00088, 0.44)
    mark(0.008, 0.00088, 0.44)
  }
  for (let i = 0; i < 4; i++)
    tyreStencil(b.enamel, half, radius, '917-RS', (TAU * (2 * i + 1)) / 8, true)
  tyreStencil(b.letters, half, crest, 'PORSCHE', PI / 2)
  tyreStencil(b.letters, half, crest, '917-RS', -PI / 2)
  // The inner lip can be seen from under the nose, between the wheel and
  // the suspension fairings. Its colour matches the tyre marks.
  b.enamel.lathe(
    [
      [0.199, -face - 0.0019],
      [0.193, -face - 0.0019],
      [0.191, -face - 0.0006],
    ],
    96,
  )
  b.enamel.lathe(
    [
      [at(0.045), face + 0.0026],
      [at(0.072), face + 0.0049],
    ],
    96,
  )
  for (const a of [0, PI]) {
    for (let i = 0; i < 3; i++) {
      const theta = a + (i - 1) * 0.055
      b.letters.lathe(
        [
          [crest - 0.0042, half + 0.00032],
          [crest + 0.0042, half + 0.00032],
        ],
        1,
        0,
        0,
        theta,
        0.022,
      )
    }
  }
}

// The continuous black lenticular cover has a shallow lip around the hub.
// Its luminous crescent is part of the wheel, so it spins about the axle.
function rsaiDisc(b: Batches, face: number) {
  const carbon = b.carbon
  carbon.lathe(
    [
      [0.0002, face + 0.001],
      [0.032, face + 0.002],
      [0.08, face + 0.001],
      [0.129, face - 0.001],
      [0.172, face - 0.004],
      [0.18, face - 0.007],
      [0.184, face - 0.011],
      [0.188, face - 0.011],
      [0.192, face - 0.004],
      [0.196, face + 0.0007],
      [0.201, face],
      [0.203, face - 0.004],
      [0.203, face - 0.012],
    ],
    112,
  )
  carbon.disc(0, 0, face + 0.0011, 0.001)
  b.hub.lathe(
    [
      [0.182, face - 0.008],
      [0.184, face - 0.009],
      [0.188, face - 0.009],
      [0.191, face - 0.004],
    ],
    112,
  )
  b.edge.lathe(
    [
      [0.1905, face - 0.0043],
      [0.1915, face - 0.003],
      [0.192, face - 0.003],
    ],
    112,
  )
  const arc = (profile: Profile, angle: number) =>
    b.wedge.lathe(profile, 80, 0, 0, PI - angle, 2 * angle)
  arc(
    [
      [0.054, face + 0.0025],
      [0.08, face + 0.002],
      [0.129, face],
      [0.17, face - 0.0029],
      [0.176, face - 0.0045],
    ],
    1.9,
  )
  arc(
    [
      [0.037, face + 0.0029],
      [0.048, face + 0.00265],
      [0.054, face + 0.0025],
    ],
    1.48,
  )
  arc(
    [
      [0.178, face - 0.0051],
      [0.18, face - 0.0058],
    ],
    2.33,
  )
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8
    carbon.disc(0.185 * cos(a), 0.185 * sin(a), face - 0.0077, 0.0023, 8)
  }
  b.hub.lathe(
    [
      [0.022, face + 0.003],
      [0.028, face + 0.0039],
      [0.032, face + 0.003],
      [0.034, face + 0.0015],
    ],
    64,
  )
  b.dark.disc(0, 0, face + 0.0031, 0.023, 48)
  b.silver.lathe(
    [
      [0.011, face + 0.0037],
      [0.013, face + 0.004],
      [0.017, face + 0.004],
      [0.019, face + 0.003],
    ],
    6,
  )
}

// The front pentastar has five broad diamond-cut faces with dark recessed flanks.
// The flared tips curve towards the outer edge of the barrel.
function rsaiFace(b: Batches, dish: number, phase: number, face: number) {
  const plate = b.edge
  for (let j = 0; j < 5; j++) {
    const a = phase + (TAU * j) / 5
    const outline: Section[] = [
      [0.039, 0, 0.024, dish + 0.037, 0.053],
      [0.056, 0, 0.038, dish + 0.035, 0.049],
      [0.081, 0, 0.043, dish + 0.033, 0.045],
      [0.109, 0, 0.039, dish + 0.029, 0.041],
      [0.133, 0, 0.041, dish + 0.023, 0.037],
      [0.154, 0, 0.049, dish + 0.016, 0.029],
      [0.169, 0, 0.054, dish + 0.011, 0.024],
    ]
    b.rims.blade(a, outline, 0.0046)
    plate.blade(
      a,
      [
        [0.043, 0, 0.026, dish + 0.042, 0.014],
        [0.058, 0, 0.033, dish + 0.039, 0.013],
        [0.08, 0, 0.035, dish + 0.037, 0.012],
        [0.106, 0, 0.031, dish + 0.034, 0.012],
        [0.132, 0, 0.032, dish + 0.028, 0.012],
        [0.151, 0, 0.038, dish + 0.021, 0.013],
        [0.17, 0, 0.047, dish + 0.016, 0.014],
      ],
      0.0041,
    )
    const x = 0.067 * cos(a),
      y = 0.067 * sin(a),
      z = dish + 0.038
    b.dark.lathe(
      [
        [0.0003, z + 0.0024],
        [0.01, z + 0.0024],
        [0.01, z - 0.004],
      ],
      14,
      x,
      y,
    )
    b.silver.lathe(
      [
        [0.002, z + 0.004],
        [0.0065, z + 0.004],
        [0.0065, z + 0.001],
      ],
      6,
      x,
      y,
      phase,
    )
    b.hub.disc(x, y, z + 0.0038, 0.003, 6)
  }
  plate.lathe(
    [
      [0.031, dish + 0.045],
      [0.036, dish + 0.047],
      [0.05, dish + 0.047],
      [0.053, dish + 0.044],
      [0.053, dish + 0.04],
    ],
    64,
  )
  plate.lathe(
    [
      [0.166, dish + 0.001],
      [0.169, dish + 0.003],
      [0.173, dish + 0.004],
      [0.176, dish + 0.014],
      [0.179, face - 0.025],
      [0.182, face - 0.023],
      [0.188, face - 0.018],
      [0.19, face - 0.005],
      [0.192, face - 0.002],
      [0.195, face + 0.0007],
      [0.2, face + 0.0007],
      [0.202, face - 0.003],
    ],
    96,
  )
  b.dark.lathe(
    [
      [0.173, dish + 0.0045],
      [0.175, dish + 0.009],
      [0.176, dish + 0.011],
    ],
    96,
  )
}
// Long-tail wheel insert with full-depth swept passages and a shallow
// annular pressure plate. The front and rear barrels have different depths.
function aeroFace(b: Batches, dish: number, phase: number, face: number) {
  const flange = face - 0.026
  const lock = dish + 0.044
  b.rims.lathe(
    [
      [0.044, lock - 0.004],
      [0.046, lock + 0.001],
      [0.053, lock + 0.002],
      [0.058, lock - 0.002],
      [0.061, lock - 0.006],
      [0.067, lock - 0.009],
      [0.102, flange - 0.007],
      [0.114, flange - 0.003],
      [0.117, flange - 0.002],
      [0.12, flange - 0.004],
      [0.121, flange - 0.008],
      [0.121, flange - 0.018],
      [0.112, flange - 0.021],
      [0.062, dish + 0.009],
      [0.043, dish - 0.009],
      [0.044, lock - 0.004],
    ],
    72,
  )
  b.edge.lathe(
    [
      [0.048, lock + 0.0025],
      [0.054, lock + 0.0025],
      [0.058, lock],
    ],
    64,
  )
  b.edge.lathe(
    [
      [0.111, flange - 0.0035],
      [0.114, flange - 0.002],
      [0.117, flange - 0.0015],
      [0.119, flange - 0.0025],
    ],
    88,
  )
  b.edge.lathe(
    [
      [0.167, flange - 0.025],
      [0.166, flange - 0.004],
      [0.166, flange + 0.003],
      [0.169, flange + 0.004],
      [0.173, flange + 0.004],
      [0.177, flange + 0.002],
      [0.18, flange - 0.002],
    ],
    96,
  )
  b.hub.lathe(
    [
      [0.119, flange - 0.021],
      [0.12, flange - 0.012],
      [0.12, flange - 0.006],
    ],
    88,
  )
  // The blades fan out from the cover. Recessed inner webs link the insert
  // back to the original hub casting instead of floating in the barrel.
  for (let j = 0; j < 18; j++) {
    const a = phase + (TAU * j) / 18
    b.rims.blade(
      a,
      [
        [0.109, -0.021, 0.013, flange - 0.006, 0.013],
        [0.125, -0.015, 0.0137, flange - 0.004, 0.023],
        [0.148, 0.002, 0.0146, flange + 0.0002, 0.026],
        [0.17, 0.023, 0.0158, flange + 0.0015, 0.025],
      ],
      0.0021,
    )
    b.edge.blade(
      a,
      [
        [0.119, -0.031, 0.0024, flange - 0.004, 0.006],
        [0.149, -0.011, 0.0029, flange + 0.0006, 0.005],
        [0.165, 0.003, 0.0028, flange + 0.0021, 0.005],
      ],
      0.001,
    )
    if (j % 3 !== 0) continue
    const x = 0.113 * cos(a),
      y = 0.113 * sin(a)
    b.dark.disc(x, y, flange - 0.0005, 0.0049, 10)
    b.silver.lathe(
      [
        [0.0001, flange + 0.0005],
        [0.0037, flange + 0.0005],
        [0.0039, flange - 0.002],
      ],
      6,
      x,
      y,
    )
    b.hub.blade(
      a,
      [
        [0.046, 0, 0.017, dish + 0.011, 0.038],
        [0.091, 0, 0.011, dish + 0.004, 0.029],
        [0.174, 0, 0.017, dish - 0.004, 0.024],
      ],
      0.002,
    )
  }
}

// The rear casting sits further inboard inside the exceptionally deep barrel.
function addMagnesium(
  style: Style,
  b: Batches,
  face: number,
  dish: number,
  phase: number,
  rear: boolean,
) {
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
      [0.177, dish - 0.026],
      [0.173, dish - 0.017],
      [0.169, dish - 0.011],
      [0.169, dish - 0.005],
      [0.169, dish - 0.001],
      [0.171, dish + 0.001],
      [0.173, dish + 0.002],
      [0.175, dish + 0.004],
      [0.178, dish + 0.008],
      [0.179, dish + 0.019],
      [0.18, face - 0.028],
      [0.181, face - 0.025],
      [0.185, face - 0.022],
      [0.186, face - 0.018],
      [0.188, face - 0.006],
      [0.191, face - 0.003],
      [0.196, face],
      [0.2, face],
      [0.201, face - 0.003],
      [0.201, face - 0.013],
      [0.199, -face + 0.008],
    ],
    96,
  )
  b.edge.lathe(
    [
      [0.19, face - 0.0039],
      [0.1915, face - 0.001],
      [0.193, face - 0.00125],
      [0.194, face - 0.0015],
    ],
    96,
  )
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
  if (style === 'plain' && rear) rsaiDisc(b, face)
  else if (style === 'plain') rsaiFace(b, dish, phase, face)
  else if (style === 'hippie') aeroFace(b, dish, phase, face)
  else
    for (let j = 0; j < 5; j++) {
      const a = phase + (TAU * j) / 5
      b.rims.blade(
        a,
        [
          [0.036, 0, 0.027, dish + 0.038, 0.04],
          [0.052, 0, 0.03, dish + 0.037, 0.05],
          [0.067, 0, 0.028, dish + 0.032, 0.051],
          [0.091, 0, 0.026, dish + 0.026, 0.045],
          [0.132, 0, 0.0215, dish + 0.013, 0.037],
          [0.153, 0, 0.02, dish + 0.007, 0.032],
          [0.164, 0, 0.024, dish + 0.003, 0.026],
          [0.174, 0, 0.027, dish + 0.0006, 0.023],
        ],
        0.005,
      )
      // A shallow spine runs down the middle of each taper.
      b.edge.blade(
        a,
        [
          [0.049, 0, 0.004, dish + 0.04, 0.008],
          [0.063, 0, 0.0048, dish + 0.037, 0.009],
          [0.094, 0, 0.004, dish + 0.028, 0.007],
          [0.137, 0, 0.003, dish + 0.014, 0.007],
          [0.16, 0, 0.002, dish + 0.007, 0.008],
          [0.169, 0, 0.002, dish + 0.001, 0.006],
        ],
        0.0019,
      )
    }
  const valve = phase + PI / 5
  const x = 0.181 * cos(valve),
    y = 0.181 * sin(valve)
  b.dark.lathe(
    [
      [0.0026, face - 0.004],
      [0.004, face - 0.006],
      [0.004, face - 0.026],
      [0.007, face - 0.03],
      [0.007, face - 0.034],
    ],
    16,
    x,
    y,
  )
  b.silver.disc(x, y, face - 0.0039, 0.0036, 14)
  b.silver.lathe(
    [
      [0.0035, face - 0.004],
      [0.004, face - 0.005],
      [0.004, face - 0.011],
    ],
    16,
    x,
    y,
  )
  // A pair of rectangular balancing weights clipped to the inside lip.
  for (const offset of [0, 0.104]) {
    b.hub.lathe(
      [
        [0.178, face - 0.012],
        [0.181, face - 0.012],
        [0.185, face - 0.022],
      ],
      4,
      0,
      0,
      valve - 1.644 + offset,
      0.091,
    )
  }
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
  const z = dish - 0.069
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
    const x = rear ? 1.87 : -1.08,
      z = rear ? 0.932 : 0.921
    const radius = rear ? 0.409 : 0.345,
      half = rear ? 0.2195 : 0.184
    const edge = half - 0.014
    const dish = rear ? 0.123 : 0.106
    const phase = rear ? 0.286 : PI / 2
    const radialScale = rear ? 1.58 : 1.36
    const moving = batches(),
      fixed = batches()
    addSlick(moving, radius / radialScale, half, edge)
    addMagnesium(style, moving, edge, dish, phase, rear)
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
            (style === 'hippie' || (style === 'plain' && rear)) &&
            ['rims', 'edge', 'wedge'].includes(mesh.name)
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
