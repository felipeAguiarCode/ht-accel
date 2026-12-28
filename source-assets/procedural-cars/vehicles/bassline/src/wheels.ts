import * as THREE from 'three'
import { tex, bell, smooth } from './geometry'
import type { Style } from './car'

type Profile = [radius: number, z: number][]
type Section = [radius: number, offset: number, halfWidth: number, top: number, thickness: number]

const { cos, sin, PI } = Math
const TAU = 2 * PI

// Each batch is one indexed mesh, including repeated little details such as lug
// sockets, rolled beads, raised sidewall marks and cooling vanes. Dimensions are in metres.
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
  blade(angle: number, sections: Section[], bevel = 0.0017, ridge = 0) {
    const c = cos(angle),
      s = sin(angle)
    const row = ridge > 0 ? 12 : 10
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
      if (ridge > 0) {
        pair(-0.00035, top + ridge)
        pair(0.00035, top + ridge)
      }
      pair(half - b, top)
      pair(half - b * 0.25, top - b * 0.25)
      pair(half, top - b)
      pair(half, floor + b)
      pair(half - b, floor)
      if (i) this.stitch(first + (i - 1) * row, row)
    })
    const end = first + (sections.length - 1) * row
    for (let k = 1; k < row - 1; k++) {
      this.triangles.push(first, first + k, first + k + 1, end, end + k + 1, end + k)
    }
  }

  // A flat casting with genuine recesses for the machined slots and vent holes.
  plate(outline: THREE.Vector2[], z: number, holes: THREE.Vector2[][] = [], reverse = false) {
    const triangles = THREE.ShapeUtils.triangulateShape(outline, holes)
    const offset = this.vertices.length / 3
    for (const v of [...outline, ...holes.flat()]) this.point(v.x, v.y, z)
    for (const [a, b, c] of triangles)
      this.triangles.push(offset + a, offset + (reverse ? c : b), offset + (reverse ? b : c))
  }
  // Low relief for letters molded into a surface.
  letterStroke(x: number, y: number, u: number, v: number, width: number, z: number) {
    const len = Math.hypot(u - x, v - y)
    const dx = (u - x) / len,
      dy = (v - y) / len
    const start = this.vertices.length / 3
    for (const sign of [-1, 1]) {
      const a = (sign < 0 ? x : u) + sign * dx * width * 0.45
      const b = (sign < 0 ? y : v) + sign * dy * width * 0.45
      for (const k of [-1.1, -0.8, 0.8, 1.1]) {
        this.point(a - dy * k * width, b + dx * k * width, z - (Math.abs(k) > 1 ? 0.0022 : 0))
      }
    }
    this.stitch(start, 4, false)
  }
  track(angle: number, profile: Section[]) {
    const start = this.vertices.length / 3
    for (const [i, [z, , w, r]] of profile.entries()) {
      for (const sign of [-1, 1]) {
        const a = angle + i * 0.008 + (sign * w) / r
        this.point(r * cos(a), r * sin(a), z)
      }
      if (i) {
        const a = start + 2 * i
        if (z > 0) this.triangles.push(a - 2, a - 1, a, a, a - 1, a + 1)
        else this.triangles.push(a - 2, a, a - 1, a, a + 1, a - 1)
      }
    }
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

function ceramicFinish() {
  const m = material('Cross-drilled carbon ceramic', 0xffffff, 0.51, 0.546)
  // Deterministic flecks and concentric brake-pad tracks, baked into the exported map.
  m.map = tex(512, 512, (c) => {
    let state = 3529
    const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
    const img = c.createImageData(512, 512)
    const data = img.data
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        const i = (x + y * 512) * 4
        const radial = Math.hypot(x - 256, y - 256)
        const mix =
          126 + 7 * Math.sin(radial * 1.213) + 3 * Math.sin(radial * 2.916) + 32 * (random() - 0.5)
        data[i] = mix
        data[i + 1] = mix + 4
        data[i + 2] = mix + 9
        data[i + 3] = 255
      }
    c.putImageData(img, 0, 0)
    for (let i = 0; i < 14100; i++) {
      const a = random() * TAU
      const r = random() * 198 + 65
      c.strokeStyle = random() > 0.64 ? '#9a9ca470' : '#13151e77'
      c.beginPath()
      c.arc(256, 256, r, a, a + 0.005 + 0.017 * random())
      c.lineWidth = 0.6 + random() * 0.7
      c.stroke()
    }
  })
  return m
}

// One small, deterministic texture for the rubber compound. Fine grain and
// patches of abraded rubber use the same local coordinates on all four tyres.
let compound: THREE.CanvasTexture | undefined
function rubberGrain() {
  return (compound ??= tex(384, 384, (ctx) => {
    const field = ctx.createImageData(384, 384)
    let seed = 198467
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const sample = new Float32Array(64 * 64).map(() => random() - 0.5)
    const at = (x: number, y: number) => sample[(x & 63) + 64 * (y & 63)]
    const noise = (x: number, y: number) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = x - i,
        v = y - j
      return (
        ((1 - u) * at(i, j) + u * at(i + 1, j)) * (1 - v) +
        ((1 - u) * at(i, j + 1) + u * at(i + 1, j + 1)) * v
      )
    }
    for (let j = 0; j < 384; j++)
      for (let i = 0; i < 384; i++) {
        const k = (i + 384 * j) * 4
        const d = Math.hypot(i - 192, j - 192)
        const dust = 22 * noise(i / 6, j / 6) + 15 * noise(i / 24, j / 24)
        const wear = smooth(140, 164, d)
        const level = 204 + dust + (random() - 0.5) * (41 + 18 * wear) + 10 * wear
        field.data[k] = level + 3 * wear
        field.data[k + 1] = level
        field.data[k + 2] = level - 4 * wear
        field.data[k + 3] = 255
      }
    ctx.putImageData(field, 0, 0)
  }))
}

function createFinishes(style: Style) {
  const apex = style === 'apex'
  const plain = style === 'plain'
  const pulse = style === 'pulse'
  // The blue sidewall and dark tread share a continuous casing. Linear RGB
  // values on successive profile stations blend the two rubber compounds.
  const tire = material(
    'Bassline • performance tyre',
    plain ? 0xffffff : 0x28282b,
    0.02,
    plain ? 0.479 : apex ? 0.635 : 0.723,
  )
  tire.map = rubberGrain()
  const graphite = material('Graphite aluminium', 0x45464d, 0.74, 0.298)
  const rims = material(
    plain ? 'Bassline • CM6' : pulse ? 'Bassline • Pulse' : 'Bassline • Apex',
    plain ? 0x30333a : pulse ? 0xd6d9ec : 0xfffdf8,
    plain ? 0.74 : pulse ? 0.905 : 0.335,
    plain ? 0.256 : pulse ? 0.169 : 0.197,
  )
  const hub = material('Gunmetal barrel', 0x24272d, 0.658, 0.32)
  const silver = material('Polished rim', 0xe7ecf1, 0.912, 0.185)
  const accent = material(
    'Anodised alloy',
    plain ? 0x8b949f : pulse ? 0x7907cd : 0xe94508,
    0.611,
    0.235,
  )
  const stamp = material('Pad printing', apex ? 0xf6ecdc : 0xfaefe5, 0.086, 0.445)
  const stencil = material(
    'Embossed tyre',
    plain ? 0x27389b : pulse ? 0x53535d : 0xfff6ce,
    0.025,
    0.608,
  )
  const lamp = material(
    'Bassline • hub beacon',
    pulse ? 0x29f8ff : apex ? 0xff6600 : 0xf60004,
    0.28,
    0.223,
  )
  lamp.emissive.setHex(pulse ? 0x00f0ff : apex ? 0xff4900 : 0xff0000)
  lamp.emissiveIntensity = pulse ? 1.1 : apex ? 0.35 : 0.445
  for (const m of [graphite, rims, hub, silver, accent, stamp, stencil, lamp])
    m.side = THREE.DoubleSide
  return {
    rims,
    graphite,
    silver,
    accent,
    hub,
    tire,
    lamp,
    stamp,
    stencil,
    dark: material('Recesses', 0x08090d, 0.08, 0.665),
    calipers: material(
      'Bassline • monobloc',
      plain ? 0x1f4da4 : pulse ? 0xfa1377 : 0xf73d0b,
      0.32,
      0.219,
    ),
    molded: material('Raised tyre markings', plain ? 0x102778 : 0x42444a, 0.01, 0.63),
    rotor: ceramicFinish(),
  }
}
type Finishes = ReturnType<typeof createFinishes>
type Batches = Record<keyof Finishes, Batch>
function batches(finishes: Finishes): Batches {
  return Object.fromEntries(Object.keys(finishes).map((key) => [key, new Batch()])) as Batches
}

const alphabet: Record<string, number[][]> = {
  B: [
    [0, 0, 0, 5, 2.44, 5, 3.2, 4.3, 3.2, 3.2, 2.48, 2.5, 0, 2.5],
    [2.48, 2.5, 3.2, 1.9, 3.2, 0.7, 2.5, 0, 0, 0],
  ],
  N: [[0, 0, 0, 5, 3.2, 0, 3.2, 5]],
  X: [
    [0, 0, 3.2, 5],
    [0, 5, 3.2, 0],
  ],
  U: [[0, 5, 0, 0.7, 0.7, 0, 2.5, 0, 3.2, 0.7, 3.2, 5]],
  K: [
    [0, 0, 0, 5],
    [0, 2.3, 3.2, 5],
    [1, 3.15, 3.2, 0],
  ],
  P: [[0, 0, 0, 5, 2.4, 5, 3.2, 4.2, 3.2, 3.2, 2.4, 2.4, 0, 2.4]],
  O: [[0, 0.7, 0, 4.3, 0.7, 5, 2.5, 5, 3.2, 4.3, 3.2, 0.7, 2.5, 0, 0.7, 0, 0, 0.7]],
  T: [
    [0, 5, 3.2, 5],
    [1.6, 5, 1.6, 0],
  ],
  E: [
    [3.1, 5, 0, 5, 0, 0, 3.1, 0],
    [0, 2.5, 2.4, 2.5],
  ],
  L: [[0, 5, 0, 0, 3.15, 0]],
  ' ': [],
  '1': [
    [0.5, 4, 1.7, 5, 1.7, 0],
    [0.25, 0, 3.2, 0],
  ],
  '7': [[0, 5, 3.3, 5, 0.9, 0]],
  '8': [
    [0, 0.7, 0, 1.9, 0.7, 2.5, 2.5, 2.5, 3.2, 1.9, 3.2, 0.7, 2.5, 0, 0.7, 0, 0, 0.7],
    [0.7, 2.5, 0, 3.2, 0, 4.3, 0.7, 5, 2.5, 5, 3.2, 4.3, 3.2, 3.2, 2.5, 2.5],
  ],
  '9': [
    [
      3.2, 2.7, 2.5, 2.1, 0.7, 2.1, 0, 2.7, 0, 4.3, 0.7, 5, 2.5, 5, 3.2, 4.3, 3.2, 0.7, 2.5, 0, 0.7,
      0, 0, 0.6,
    ],
  ],
  V: [[0, 5, 1.4, 0, 1.9, 0, 3.3, 5]],
  C: [[3.2, 4.3, 2.5, 5, 0.7, 5, 0, 4.3, 0, 0.7, 0.7, 0, 2.5, 0, 3.2, 0.7]],
  G: [[3.2, 4.3, 2.5, 5, 0.7, 5, 0, 4.3, 0, 0.7, 0.7, 0, 2.5, 0, 3.2, 0.7, 3.2, 2.5, 1.8, 2.5]],
  I: [[1.6, 0, 1.6, 5]],
  S: [
    [
      3.2, 4.5, 2.6, 5, 0.6, 5, 0, 4.4, 0, 3.15, 0.6, 2.55, 2.6, 2.55, 3.2, 1.95, 3.2, 0.6, 2.6, 0,
      0.6, 0, 0, 0.6,
    ],
  ],
  '0': [[0, 0.7, 0, 4.3, 0.7, 5, 2.5, 5, 3.2, 4.3, 3.2, 0.7, 2.5, 0, 0.7, 0, 0, 0.7]],
  '4': [[2.45, 0, 2.45, 5, 0, 1.66, 3.35, 1.66]],
  '3': [
    [
      0, 0.5, 0.7, 0, 2.5, 0, 3.2, 0.7, 3.2, 1.8, 2.52, 2.5, 0.98, 2.5, 2.52, 2.5, 3.2, 3.2, 3.2,
      4.3, 2.5, 5, 0.7, 5, 0, 4.5,
    ],
  ],
  '6': [
    [
      3.2, 4.5, 2.4, 5, 0.6, 5, 0, 4.3, 0, 0.7, 0.7, 0, 2.5, 0, 3.2, 0.7, 3.2, 2.2, 2.5, 2.9, 0.7,
      2.9, 0, 2.2,
    ],
  ],
  '2': [[0, 4.3, 0.8, 5, 2.6, 5, 3.2, 4.3, 3.2, 3.5, 0, 0, 3.3, 0]],
  '5': [[3.2, 5, 0.2, 5, 0.1, 2.8, 2.6, 2.8, 3.2, 2.1, 3.2, 0.7, 2.5, 0, 0.8, 0, 0, 0.5]],
  '/': [[0, 0, 3, 5]],
  R: [
    [0, 0, 0, 5, 2.5, 5, 3.2, 4.3, 3.2, 3.1, 2.5, 2.5, 0, 2.5],
    [1.2, 2.5, 3.3, 0],
  ],
  A: [
    [0, 0, 1.3, 5, 2.1, 5, 3.4, 0],
    [0.6, 1.7, 2.8, 1.7],
  ],
  D: [[0, 0, 0, 5, 2.2, 5, 3.1, 4, 3.1, 1, 2.2, 0, 0, 0]],
}

function addTire(
  b: Batches,
  radius: number,
  half: number,
  lip: number,
  size: string,
  style: Style,
) {
  const slick = style === 'apex'
  const club = style === 'pulse'
  const arc = lip + 0.485 * (radius - lip)
  const outside: Profile = [
    [lip - 0.015, half - 0.036],
    [lip - 0.007, half - 0.022],
    [lip, half - 0.013],
    [lip + 0.003, half - 0.009],
    [lip + 0.005, half - 0.006],
    [lip + 0.007, half - 0.0025],
    [lip + 0.009, half - 0.0006],
    [lip + 0.011, half],
    [arc + 0.017, half],
    [arc + 0.0175, half - 0.0003],
    [radius - 0.015, half - 0.0031],
    [radius - 0.012, half - 0.006],
    [radius - 0.01, half - 0.01],
    [radius - 0.007, half - 0.016],
    [radius - 0.002, half - 0.024],
    [radius, half - 0.034],
  ]

  const inside: Profile = [...outside].reverse().map(([r, z]) => [r, -z])
  // The inner sidewall is largely hidden inside the wells.
  const inner = inside.filter(
    ([, z], i) => i < 6 || z === -half || i % 3 === 0 || i === inside.length - 1,
  )
  // Four radial grooves, flanked by swept siping through both shoulders.
  const ribs: Profile = []
  for (const gap of slick ? [] : [0.562, 0.187, -0.187, -0.562]) {
    const z = gap * half
    ribs.push(
      [radius, z + 0.007],
      [radius - (club ? 0.011 : 0.006), z + 0.004],
      [radius - (club ? 0.011 : 0.006), z - 0.004],
      [radius, z - 0.007],
    )
  }
  b.tire.lathe([...outside, ...ribs, ...inner], 104)
  const grooves = slick ? 0 : club ? 40 : 48
  for (let i = 0; i < grooves; i++) {
    for (const side of [-1, 1]) {
      const a = (i * TAU) / grooves + side * 0.018
      const edge = (z: number, r: number, w = club ? 0.0056 : 0.0014): Section => [
        z * side,
        0,
        w,
        r + 0.00043,
        0.002,
      ]
      // Convert from a cross section to the surface of the rolling tread.
      const path = [
        edge(0.562 * half + 0.009, radius),
        edge(half - 0.034, radius),
        edge(half - 0.024, radius - 0.002),
        edge(half - 0.016, radius - 0.007),
        edge(half - 0.01, radius - 0.01),
        edge(half - 0.006, radius - 0.012),
      ]
      b.dark.track(a, path)
      if (club) {
        b.dark.track(a - 0.009, [
          edge(0.187 * half + 0.005, radius),
          edge(0.434 * half, radius),
          edge(0.562 * half - 0.005, radius),
        ])
        b.dark.track(a + 0.05, [
          edge(0, radius, 0.0026),
          edge(0.187 * half - 0.005, radius, 0.0033),
        ])
      }
    }
  }
  if (slick) {
    for (const r of [lip + 0.025, arc + 0.026]) {
      b.molded.lathe(
        [
          [r - 0.002, half],
          [r, half + 0.00065],
          [r + 0.002, half],
        ],
        96,
      )
    }
    // Alignment mark across tyre and bead for checking slip after a lap.
    b.stamp.blade(
      -0.56,
      [
        [lip + 0.007, 0, 0.009, half - 0.001, 0.005],
        [lip + 0.015, 0, 0.009, half + 0.0006, 0.003],
        [arc + 0.015, 0, 0.009, half + 0.0006, 0.003],
      ],
      0.0004,
    )
  }

  for (const [r, z] of [
    [lip + 0.006, half - 0.0032],
    [radius - 0.015, half - 0.0025],
  ]) {
    b.molded.lathe(
      [
        [r - 0.0012, z - 0.0011],
        [r, z + 0.00053],
        [r + 0.0011, z - 0.0005],
      ],
      96,
    )
  }
  for (let i = 0; i < 32; i++) {
    b.molded.lathe(
      [
        [radius - 0.015, half - 0.0021],
        [radius - 0.012, half - 0.0041],
      ],
      2,
      0,
      0,
      (i * TAU) / 32,
      0.004,
    )
  }
  const point = (a: number, r: number): [number, number] => [r * cos(a), r * sin(a)]
  const text = (
    batch: Batch,
    t: string,
    center: number,
    r: number,
    scale: number,
    fontWidth: number,
    z: number,
  ) =>
    lettering(
      batch,
      t,
      (x, y) => point(center - (x + y * 0.219) * 0.0152 * scale, r + y * 0.00304 * scale),
      z,
      fontWidth,
    )

  for (const angle of [PI / 2, -PI / 2]) {
    text(
      b.stencil,
      angle > 0 ? 'BASSLINE' : club ? 'PULSE' : slick ? 'APEX' : 'TEKU',
      angle,
      arc - 0.001,
      slick ? 1.69 : club ? 1.18 : 0.82,
      slick ? 0.0029 : club ? 0.00176 : 0.00125,
      half + 0.00058,
    )
  }
  text(b.molded, size, PI, arc + 0.008, 0.55, 0.00073, half + 0.00038)
  text(b.molded, slick ? 'SLICK' : 'SPORT', 0, arc + 0.008, 0.6, 0.00081, half + 0.00038)
}

function lettering(
  b: Batch,
  text: string,
  point: (x: number, y: number) => [number, number],
  z: number,
  width: number,
) {
  const offset = (5 * text.length - 1.8) / 2
  for (let j = 0; j < text.length; j++) {
    const shift = j * 5 - offset
    for (const line of alphabet[text[j]]) {
      for (let k = 2; k < line.length; k += 2) {
        const [x, y] = point(line[k - 2] + shift, line[k - 1] - 2.5)
        const [u, v] = point(line[k] + shift, line[k + 1] - 2.5)
        b.letterStroke(x, y, u, v, width, z)
      }
    }
  }
}

function circle(r: number, n: number, x = 0, y = 0) {
  return Array.from(
    { length: n },
    (_, i) => new THREE.Vector2(x + r * cos((i * TAU) / n), y + r * sin((i * TAU) / n)),
  )
}

function valve(b: Batches, r: number, a: number, z: number) {
  const x = r * cos(a),
    y = r * sin(a)
  b.dark.lathe(
    [
      [0.0033, z + 0.013],
      [0.0039, z + 0.0105],
      [0.0048, z + 0.002],
      [0.007, z - 0.005],
    ],
    14,
    x,
    y,
  )
  b.silver.lathe(
    [
      [0.00315, z + 0.014],
      [0.0036, z + 0.013],
      [0.0036, z + 0.008],
    ],
    14,
    x,
    y,
  )
  b.hub.disc(x, y, z + 0.0142, 0.00315)
}

// Rolling-wheel geometry uses +Z toward the viewer, with mirrored assemblies
// rotated about Y to keep the lettering readable on the right.
function cap(b: Batches, h: number, style: Style) {
  const plain = style === 'plain'
  const count = plain ? 6 : 5
  const depth = plain ? 0.014 : 0.009
  const center = b.rims
  b.hub.lathe(
    [
      [0.001, h - 0.082],
      [0.063, h - 0.081],
      [0.069, h - 0.048],
      [0.069, h - 0.014],
    ],
    54,
  )
  center.lathe(
    [
      [0.035, h + 0.001],
      [0.063, h + 0.001],
      [0.071, h],
      [0.076, h - 0.004],
      [0.08, h - 0.026],
      [0.075, h - 0.044],
      [0.068, h - 0.046],
    ],
    64,
  )
  const radius = plain ? 0.047 : 0.037
  b.hub.lathe(
    [
      [radius - 0.001, h + depth - 0.001],
      [radius + 0.002, h + depth],
      [radius + 0.004, h - 0.001],
    ],
    40,
  )
  ;(plain ? b.graphite : b.silver).lathe(
    [
      [0.025, h + depth + 0.003],
      [0.031, h + depth + 0.003],
      [0.034, h + depth + 0.002],
      [radius, h + depth],
      [radius + 0.0005, h + 0.002],
    ],
    48,
  )
  b.lamp.disc(0, 0, h + depth + 0.0035, plain ? 0.036 : 0.0275, 40)
  if (plain) {
    b.lamp.lathe(
      [
        [0.007, h + depth + 0.009],
        [0.023, h + depth + 0.008],
        [0.03, h + depth + 0.006],
        [0.036, h + depth + 0.0035],
      ],
      48,
    )
    b.lamp.disc(0, 0, h + depth + 0.009, 0.007, 22)
  }
  if (!plain)
    b.silver.lathe(
      [
        [0.025, h + depth + 0.0034],
        [0.026, h + depth + 0.004],
        [0.027, h + depth + 0.0042],
        [0.028, h + depth + 0.002],
      ],
      48,
    )
  for (let i = 0; i < count; i++) {
    const angle = (TAU * (i + 0.5)) / count + PI * 0.5
    const x = 0.056 * cos(angle),
      y = 0.056 * sin(angle)
    b.dark.disc(x, y, h + 0.0015, 0.012, 20)
    b.hub.lathe(
      [
        [0.011, h + 0.0013],
        [0.012, h + 0.0018],
        [0.013, h + 0.0013],
      ],
      18,
      x,
      y,
    )
    const lug = style === 'pulse' ? b.graphite : b.silver
    lug.lathe(
      [
        [0.006, h + 0.01],
        [0.0089, h + 0.008],
        [0.0089, h + 0.001],
      ],
      6,
      x,
      y,
    )
    lug.disc(x, y, h + 0.01, 0.006, 6)
    b.dark.disc(x, y, h + 0.0103, 0.0035, 6)
  }
}

// CM6. A scalloped black casting runs under six short steel tie plates.
// Each lip recess mates with the clamp at the end of the corresponding spoke.
function tekuSix(b: Batches, h: number, r: number, edge: number) {
  b.accent.lathe(
    [
      [r - 0.065, edge - 0.031],
      [r - 0.06, edge - 0.012],
      [r - 0.056, edge - 0.008],
      [r - 0.039, edge - 0.007],
      [r - 0.032, edge - 0.009],
      [r - 0.029, edge - 0.016],
    ],
    84,
  )
  b.silver.lathe(
    [
      [r - 0.035, edge - 0.014],
      [r - 0.034, edge - 0.006],
      [r - 0.026, edge - 0.004],
      [r - 0.015, edge - 0.004],
      [r - 0.01, edge - 0.008],
    ],
    84,
  )
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + PI / 2
    const rad = (rr: number): [number, number] => [rr * cos(a), rr * sin(a)]
    const spoke: Section[] = [
      [0.061, 0, 0.035, h - 0.004, 0.042],
      [0.085, 0, 0.036, h + 0.001, 0.047],
      [0.099, 0, 0.031, h + 0.006, 0.049],
      [r * 0.427, 0, 0.027, h + 0.014, 0.051],
      [r * 0.571, 0, 0.026, edge - 0.006, 0.047],
      [r * 0.724, 0, 0.029, edge - 0.003, 0.047],
      [r * 0.847, 0, 0.032, edge - 0.004, 0.049],
      [r * 0.913, 0, 0.033, edge - 0.008, 0.043],
      [r * 0.95, 0, 0.035, edge - 0.016, 0.038],
    ]
    b.rims.blade(a, spoke, 0.006, 0.0026)
    b.graphite.blade(
      a,
      spoke.slice(2, 7).map(([r, offset, w, z]) => [r, offset, w * 0.69, z + 0.0016, 0.004]),
      0.001,
      0.0016,
    )
    b.hub.blade(
      a,
      [
        [r - 0.074, 0, 0.024, edge - 0.001, 0.014],
        [r - 0.063, 0, 0.027, edge + 0.002, 0.017],
        [r - 0.023, 0, 0.028, edge + 0.003, 0.016],
        [r - 0.011, 0, 0.026, edge + 0.0005, 0.015],
      ],
      0.003,
    )
    b.silver.blade(
      a,
      [
        [r - 0.069, 0, 0.018, edge + 0.001, 0.006],
        [r - 0.064, 0, 0.023, edge + 0.005, 0.006],
        [r - 0.022, 0, 0.023, edge + 0.006, 0.006],
        [r - 0.013, 0, 0.019, edge + 0.001, 0.006],
      ],
      0.002,
    )
    b.dark.blade(
      a,
      [
        [r - 0.061, 0, 0.006, edge + 0.0055, 0.004],
        [r - 0.055, 0, 0.008, edge + 0.0059, 0.004],
        [r - 0.031, 0, 0.008, edge + 0.0067, 0.004],
        [r - 0.026, 0, 0.005, edge + 0.0065, 0.004],
      ],
      0.001,
    )
    const [x, y] = rad(r - 0.044)
    b.graphite.disc(x, y, edge + 0.007, 0.0054, 6)
    for (const k of [1, 2, 3]) {
      const t = a + (k * TAU) / 24
      const x = (r - 0.046) * cos(t),
        y = (r - 0.046) * sin(t)
      b.dark.disc(x, y, edge - 0.006, 0.008, 10)
      b.graphite.disc(x, y, edge - 0.0055, 0.0045, 6)
    }
    b.accent.lathe(
      [
        [r - 0.031, edge - 0.005],
        [r - 0.029, edge - 0.003],
        [r - 0.012, edge - 0.003],
        [r - 0.009, edge - 0.005],
      ],
      12,
      0,
      0,
      a + 0.123,
      TAU / 6 - 0.246,
    )
  }
}

// Five forked blades carry a polished barrel with two cyan light guides.
// The deeper rear lip leaves the offset of the tyre shoulder unchanged.
function pulseFive(b: Batches, h: number, r: number, edge: number) {
  const deep = edge - 0.043
  b.accent.lathe(
    [
      [r - 0.042, h - 0.031],
      [r - 0.043, deep - 0.012],
      [r - 0.039, deep + 0.005],
      [r - 0.032, deep + 0.012],
      [r - 0.025, edge - 0.02],
      [r - 0.017, edge - 0.011],
    ],
    88,
  )
  b.lamp.lathe(
    [
      [r - 0.043, deep + 0.001],
      [r - 0.04, deep + 0.0055],
      [r - 0.035, deep + 0.011],
      [r - 0.032, deep + 0.012],
    ],
    88,
  )
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5 + PI / 2
    b.rims.blade(
      a,
      [
        [0.056, 0, 0.028, h - 0.002, 0.038],
        [0.08, 0, 0.025, h, 0.04],
        [0.11, 0, 0.026, h + 0.007, 0.04],
        [r * 0.43, 0, 0.03, h + 0.014, 0.039],
      ],
      0.004,
      0.002,
    )
    for (const sign of [1, -1]) {
      const branch: Section[] = [
        [0.088, 0.012 * sign, 0.008, h + 0.004, 0.033],
        [r * 0.402, 0.015 * sign, 0.013, h + 0.013, 0.037],
        [r * 0.48, 0.028 * sign, 0.016, h + 0.022, 0.04],
        [r * 0.582, 0.056 * sign, 0.013, h + 0.029, 0.038],
        [r * 0.687, 0.09 * sign, 0.011, h + 0.03, 0.035],
        [r * 0.748, 0.116 * sign, 0.014, h + 0.022, 0.039],
        [r * 0.789, 0.13 * sign, 0.017, deep + 0.009, 0.039],
        [r * 0.837, 0.14 * sign, 0.019, deep - 0.004, 0.036],
      ]
      b.rims.blade(a, branch, 0.003, 0.0029)
      b.accent.blade(
        a,
        branch
          .slice(1, 7)
          .map(([r, off, w, z]) => [r, off + sign * (w - 0.0038), 0.0028, z + 0.00095, 0.004]),
        0.0008,
        0.001,
      )
    }
    b.lamp.blade(
      a,
      [
        [0.082, 0, 0.0035, h + 0.006, 0.005],
        [0.109, 0, 0.005, h + 0.011, 0.005],
        [r * 0.423, 0, 0.004, h + 0.017, 0.005],
      ],
      0.001,
    )
    for (let k = 0; k < 5; k++) {
      const p = a + (TAU / 25) * k
      b.dark.disc(cos(p) * (r - 0.012), sin(p) * (r - 0.012), edge + 0.001, 0.0054, 8)
      b.silver.disc(cos(p) * (r - 0.012), sin(p) * (r - 0.012), edge + 0.002, 0.0033, 6)
    }
  }
}

// Ten straight, satin white forged spokes with recessed centers, track
// identification stripes and a central orange locking nut.
function apexTen(b: Batches, h: number, r: number, edge: number) {
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10 + PI / 2
    const blade: Section[] = [
      [0.065, 0, 0.021, h - 0.004, 0.046],
      [0.083, 0, 0.021, h + 0.001, 0.048],
      [0.113, 0, 0.017, h + 0.006, 0.047],
      [r * 0.485, 0, 0.015, h + 0.019, 0.045],
      [r * 0.69, 0, 0.015, edge - 0.003, 0.046],
      [r * 0.84, 0, 0.016, edge - 0.001, 0.046],
      [r * 0.903, 0, 0.022, edge - 0.003, 0.048],
      [r * 0.961, 0, 0.029, edge - 0.013, 0.049],
    ]
    b.rims.blade(a, blade, 0.004, 0.0014)
    b.rims.blade(
      a,
      blade.slice(2, 7).map(([r, o, w, z]) => [r, o, w * 0.74, z + 0.003, 0.009]),
      0.001,
    )
    if (i === 0 || i === 1 || i === 5 || i === 6) {
      b.accent.blade(
        a,
        [
          [r * 0.694, 0, 0.0155, edge + 0.001, 0.01],
          [r * 0.78, 0, 0.016, edge + 0.0035, 0.012],
        ],
        0.002,
      )
    }
  }
  b.accent.lathe(
    [
      [0.035, h + 0.012],
      [0.041, h + 0.0125],
      [0.048, h + 0.007],
      [0.048, h - 0.001],
    ],
    6,
  )
}

function alloy(b: Batches, half: number, lip: number, rear: boolean, style: Style) {
  const edge = half - 0.006
  const h =
    edge - (style === 'plain' ? 0.037 : style === 'pulse' ? 0.052 : 0.033) - (rear ? 0.005 : 0)
  cap(b, h, style)
  if (style === 'plain') tekuSix(b, h, lip, edge)
  else if (style === 'pulse') pulseFive(b, h, lip, edge)
  else apexTen(b, h, lip, edge)
  // Deep cylindrical barrel and rolled perimeter.
  b.hub.lathe(
    [
      [lip, -edge],
      [lip - 0.014, -edge],
      [lip - 0.017, -edge + 0.012],
      [lip - 0.031, -edge + 0.061],
      [lip - 0.033, edge - 0.048],
      [lip - 0.021, edge - 0.02],
      [lip, edge - 0.019],
      [lip, -edge],
    ],
    84,
  )
  const ring = style === 'plain' ? b.silver : b.rims
  ring.lathe(
    [
      [lip - 0.031, edge - 0.054],
      [lip - 0.027, edge - 0.036],
      [lip - 0.019, edge - 0.017],
      [lip - 0.019, edge - 0.012],
      [lip - 0.017, edge - (style === 'plain' ? 0.01 : 0.002)],
      [lip - 0.011, edge - (style === 'plain' ? 0.008 : 0.001)],
      [lip - 0.008, edge - (style === 'plain' ? 0.002 : 0)],
      [lip - 0.004, edge + 0.0003],
      [lip - 0.002, edge - 0.001],
      [lip, edge - 0.005],
      [lip, edge - 0.016],
      [lip - 0.002, edge - 0.022],
    ],
    96,
  )
  const tracer = style === 'plain' ? b.silver : style === 'pulse' ? b.lamp : b.accent
  tracer.lathe(
    [
      [lip - 0.006, edge - 0.0008],
      [lip - 0.004, edge + 0.0007],
      [lip - 0.0028, edge + 0.0005],
      [lip - 0.001, edge - 0.002],
    ],
    104,
  )
  valve(b, lip - 0.012, PI * 0.15, edge - 0.007)
}

function drillRotor(b: Batches, radius: number, z: number) {
  const holes = [circle(0.078, 72)]
  for (let i = 0; i < 11; i++) {
    for (let j = 0; j < 4; j++) {
      const a = (i * TAU) / 11 + 0.071 * j
      const r = 0.11 + (j * (radius - 0.125)) / 3
      const x = cos(a) * r,
        y = sin(a) * r
      holes.push(circle(0.0031, 7, x, y))
      b.hub.lathe(
        [
          [0.0026, z - 0.009],
          [0.0026, z - 0.001],
          [0.0031, z],
        ],
        7,
        x,
        y,
      )
      b.dark.disc(x, y, z - 0.0088, 0.0028, 7)
    }
  }
  b.rotor.plate(circle(radius - 0.001, 72), z, holes)
}
function addBrakes(b: Batches, fixed: Batches, half: number, rear: boolean, style: Style) {
  const z = half - (style === 'pulse' ? 0.151 : 0.138)
  const r = rear ? 0.233 : 0.208
  const inner: Profile = [
    [0.074, z - 0.025],
    [0.076, z - 0.002],
    [0.078, z],
  ]
  b.rotor.lathe(inner, 72)
  drillRotor(b, r, z)
  b.rotor.lathe(
    [
      [r - 0.001, z],
      [r, z - 0.0015],
      [r, z - 0.009],
      [r - 0.012, z - 0.01],
      [r - 0.012, z - 0.019],
      [r, z - 0.02],
      [r, z - 0.025],
      [r - 0.002, z - 0.028],
      [0.075, z - 0.028],
    ],
    72,
  )
  b.hub.lathe(
    [
      [0.0001, z + 0.033],
      [0.069, z + 0.036],
      [0.077, z + 0.014],
      [0.078, z + 0.007],
      [0.084, z + 0.003],
      [0.091, z + 0.001],
      [0.092, z - 0.012],
    ],
    64,
  )
  for (let i = 0; i < 4; i++) {
    const rad = 0.099 + (i * (r - 0.102)) / 3
    b.hub.lathe(
      [
        [rad, z + 0.00016],
        [rad + 0.0006, z + 0.00016],
      ],
      72,
    )
  }

  // Bolted disc hat and opposed caliper bleeders.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * TAU) / 8,
      x = cos(a) * 0.0846,
      y = sin(a) * 0.0846
    b.dark.disc(x, y, z + 0.0061, 0.0081, 13)
    b.silver.lathe(
      [
        [0.0029, z + 0.0072],
        [0.0054, z + 0.0081],
        [0.0063, z + 0.0067],
        [0.0063, z + 0.003],
      ],
      13,
      x,
      y,
    )
    b.hub.disc(x, y, z + 0.0073, 0.0031, 6)
  }
  // The cooling vanes are visible along the edge of the rotor.
  for (let i = 0; i < 32; i++) {
    b.hub.lathe(
      [
        [r - 0.013, z - 0.009],
        [r - 0.002, z - 0.009],
        [r - 0.002, z - 0.021],
        [r - 0.013, z - 0.021],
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
    const y = (rear ? 0.135 : 0.153) * k
    path.push([y, -Math.sqrt((r - 0.014) ** 2 - y * y), w * 1.64, face - d, 0.075])
  }
  c.blade(PI / 2, path, 0.006)
  const mark = r - 0.018
  c.blade(
    PI / 2,
    [
      [-0.064, -mark, 0.006, face, 0.008],
      [-0.058, -mark, 0.013, face + 0.006, 0.012],
      [0.058, -mark, 0.013, face + 0.006, 0.012],
      [0.064, -mark, 0.006, face, 0.008],
    ],
    0.002,
  )
  for (const sign of [-1, 1]) {
    const a = sign * 0.381
    const rad = r - 0.013
    const x = rad * cos(a),
      y = rad * sin(a)
    fixed.hub.lathe(
      [
        [0.001, z + 0.033],
        [0.0045, z + 0.033],
        [0.0055, z + 0.03],
        [0.0057, z + 0.022],
      ],
      9,
      x,
      y,
    )
    fixed.silver.disc(x, y, z + 0.0332, 0.0021, 6)
    c.blade(
      PI / 2,
      [
        [sign * 0.052, -0.998 * mark, 0.009, face + 0.001, 0.012],
        [sign * 0.056, -0.995 * mark, 0.01, face + 0.002, 0.013],
        [sign * 0.061, -0.99 * mark, 0.009, face + 0.001, 0.013],
      ],
      0.0015,
    )
  }

  lettering(
    fixed.stamp,
    'TEKU',
    (x, y) => [mark - y * 0.0034, x * 0.00313 + y * 0.00063],
    face + 0.0069,
    0.00136,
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

// The knuckle and double wishbone links stay with each steering pivot. The
// carrier bolts into the rotor, leaving the tyre and alloy free to turn.
function suspension(fixed: Batches, half: number, rear: boolean) {
  const seat = -half + 0.034
  const chassis = rear ? -0.225 : -0.236
  fixed.hub.lathe(
    [
      [0.022, -0.018],
      [0.058, -0.022],
      [0.063, -0.043],
      [0.056, seat + 0.005],
      [0.051, seat - 0.018],
      [0.037, seat - 0.031],
      [0.034, chassis - 0.012],
    ],
    26,
  )
  fixed.graphite.blade(
    PI / 2,
    [
      [-0.145, 0, 0.018, seat + 0.022, 0.035],
      [-0.12, 0, 0.028, seat + 0.041, 0.043],
      [-0.054, 0.011, 0.03, seat + 0.039, 0.034],
      [0, 0.013, 0.042, seat + 0.035, 0.046],
      [0.13, 0.018, 0.026, seat + 0.025, 0.038],
      [0.153, 0.017, 0.02, seat + 0.015, 0.031],
    ],
    0.006,
  )
  for (const tier of [-1, 1]) {
    const y = tier * 0.13
    const run = tier > 0 ? 0.136 : 0.167
    for (const side of [-1, 1]) {
      const height = side * y
      fixed.graphite.blade(
        side < 0 ? PI : 0,
        [
          [0, height, 0.018, seat + 0.024, 0.033],
          [0.021, height, 0.017, seat + 0.016, 0.036],
          [run * 0.56, height - 0.008 * side, 0.012, seat - 0.041, 0.028],
          [run, height - 0.019 * side, 0.014, chassis + 0.015, 0.036],
        ],
        0.005,
      )
      fixed.hub.lathe(
        [
          [0.008, chassis + 0.022],
          [0.021, chassis + 0.019],
          [0.021, chassis - 0.015],
        ],
        12,
        run * side,
        y - 0.019,
      )
      fixed.silver.disc(run * side, y - 0.019, chassis + 0.024, 0.009, 6)
    }
    fixed.silver.disc(0, y, seat + 0.043, 0.01, 6)
  }
}

function parts(
  b: Batches,
  finishes: Finishes,
  half: number,
  lip: number,
  radius: number,
  style: Style,
) {
  const sidewall = new THREE.Color(0x1025e9)
  const treadColor = new THREE.Color(0x26262b)
  const innerColor = new THREE.Color(0x0c1e99)
  const tone = new THREE.Color()
  return (Object.keys(b) as (keyof Finishes)[]).flatMap((key) => {
    const g = b[key].geometry()
    const pos = g.attributes.position
    if (!pos.count) return []
    const uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2)
    const rgb = new THREE.BufferAttribute(new Uint8Array(pos.count * 3), 3, true)
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      const r = Math.hypot(x, y)
      let shade = 1
      if (r > lip && ['tire', 'molded', 'dark', 'stencil', 'stamp'].includes(key)) {
        const contact = smooth(radius - 0.055, radius, -y)
        const dy = (radius + y) * smooth(radius - 0.009, radius - 0.001, -y)
        const flex = 0.00048 * bell(r, radius - 0.028, 0.023) * contact
        pos.setXYZ(
          i,
          x,
          y - dy,
          Math.sign(z) * Math.min(Math.abs(z) + flex, half + (key === 'tire' ? 0 : 0.001)),
        )
        const tread = smooth(radius - 0.03, radius - 0.001, r)
        const scale = (1 + (0.5 - z / (2 * half)) * tread * 0.128) / 0.99
        uv.setXY(i, 0.5 + x * scale, 0.5 + y * scale)
        shade = (0.58 + 0.42 * smooth(lip, lip + 0.014, r)) * (1 - 0.25 * contact)
        shade *= 1 - 0.31 * bell(r, radius - 0.015, 0.002)
        shade *= 1 - 0.36 * tread * (1 - smooth(radius - 0.005, radius - 0.001, r))
      } else if (key === 'rims') {
        shade = 0.47 + 0.53 * smooth(half - 0.089, half - 0.04, z)
        shade *= 0.57 + 0.43 * Math.abs(g.attributes.normal.getZ(i))
        shade *= 1 - 0.17 * bell(r, lip - 0.008, 0.0029)
      } else if (key === 'rotor') uv.setXY(i, 0.5 + x * 2.11, 0.5 + y * 2.11)
      if (key === 'tire' && style === 'plain') {
        const fade = smooth(half - 0.023, half - 0.005, Math.abs(z))
        tone.copy(treadColor).lerp(z > 0 ? sidewall : innerColor, fade)
        rgb.setXYZ(i, tone.r * shade, tone.g * shade, tone.b * shade)
      } else rgb.setXYZ(i, shade, shade, shade)
    }
    if (key === 'tire' || key === 'rotor') g.setAttribute('uv', uv)
    if (key === 'tire') g.computeVertexNormals()
    g.setAttribute('color', rgb)
    finishes[key].vertexColors = true
    const mesh = new THREE.Mesh(g, finishes[key])
    mesh.name = key
    return [mesh]
  })
}

export function createWheels(parent: THREE.Group, style: Style = 'plain') {
  const finishes = createFinishes(style)
  const front: THREE.Group[] = []
  for (const rear of [false, true]) {
    const radius = rear ? 0.466 : 0.416,
      half = rear ? 0.173 : 0.145
    const slick = style === 'apex'
    const club = style === 'pulse'
    const rimInches = (rear ? 28 : 25) + (slick ? -2 : club ? 1 : 0)
    const lip = 0.0127 * rimInches + 0.012
    const x = rear ? 1.54 : -1.65,
      z = rear ? 0.869 : 0.879
    const moving = batches(finishes),
      fixed = batches(finishes)
    const section = slick ? 40 : club ? 30 : 35
    const size = (rear ? '345/' : '290/') + section + ' R' + rimInches
    addTire(moving, radius, half, lip, size, style)
    alloy(moving, half, lip, rear, style)
    addBrakes(moving, fixed, half, rear, style)
    suspension(fixed, half, rear)
    const rotatingParts = parts(moving, finishes, half, lip, radius, style)
    const stationaryParts = parts(fixed, finishes, half, lip, radius, style)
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
        if (side < 0) mesh.rotateY(PI)
        rotating.add(mesh)
      }
      for (const template of stationaryParts) {
        const mesh = template.clone()
        if (side < 0) {
          if (mesh.name === 'stamp') mesh.rotateX(PI)
          else mesh.scale.z = -1
        }
        pivot.add(mesh)
      }
      if (!rear) front.push(pivot)
    }
  }
  return { front }
}
