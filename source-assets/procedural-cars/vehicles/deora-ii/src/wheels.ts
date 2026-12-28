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
  bevel(rows: (readonly [THREE.Vector2, number])[][]) {
    for (const [i, row] of rows.entries()) {
      const start = this.vertices.length / 3
      for (const [p, z] of row) this.point(p.x, p.y, z)
      if (i) this.stitch(start - row.length, row.length)
    }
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
  rim(loop: THREE.Vector2[], z0: number, z1: number, reverse = false, closed = true) {
    const ring = reverse ? [...loop].reverse() : loop
    const first = this.vertices.length / 3
    for (const z of [z1, z0]) for (const p of ring) this.point(p.x, p.y, z)
    this.stitch(first, ring.length, closed)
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
  const sport = style === 'teku'
  const classic = style === 'sunset'
  const tire = material('Deora II • performance tyre', 0x29292c, 0.013, 0.714)
  tire.map = rubberGrain()
  const graphite = material('Graphite aluminium', 0x444754, 0.74, 0.298)
  const rims = material(
    sport ? 'Deora II • Teku' : classic ? 'Deora II • Sunset' : 'Deora II • Chrome Eight',
    sport ? 0xf6fafc : classic ? 0xfdf9f4 : 0xf4f6fa,
    sport ? 0.32 : classic ? 0.596 : 0.881,
    sport ? 0.22 : classic ? 0.221 : 0.144,
  )
  const hub = material('Gunmetal barrel', 0x35363a, 0.676, 0.33)
  const silver = material('Polished rim', 0xe7ecf1, 0.936, 0.156)
  const accent = material(
    'Anodised alloy',
    sport ? 0xff7613 : classic ? 0xcc4f14 : 0x225aa8,
    0.45,
    0.233,
  )
  const stamp = material('Ivory enamel', classic ? 0xfdeed2 : 0xfefbfa, 0.071, 0.461)
  const stencil = material('Embossed tyre', sport ? 0x8e8d88 : 0x4e4f55, 0.016, 0.668)
  for (const m of [graphite, rims, hub, silver, accent, stamp, stencil]) m.side = THREE.DoubleSide
  return {
    rims,
    graphite,
    silver,
    accent,
    hub,
    tire,
    stamp,
    stencil,
    dark: material('Recesses', 0x08090d, 0.081, 0.631),
    calipers: material(
      'Deora II • monobloc',
      sport ? 0xda230d : classic ? 0x3b434b : 0x1f5096,
      0.361,
      0.254,
    ),
    molded: material('Raised tyre markings', 0x414145, 0.01, 0.638),
    rotor: ceramicFinish(),
  }
}
type Finishes = ReturnType<typeof createFinishes>
type Batches = Record<keyof Finishes, Batch>
function batches(finishes: Finishes): Batches {
  return Object.fromEntries(Object.keys(finishes).map((key) => [key, new Batch()])) as Batches
}

const alphabet: Record<string, number[][]> = {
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
  classic: boolean,
) {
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
  for (const gap of [0.562, 0.187, -0.187, -0.562]) {
    const z = gap * half
    ribs.push(
      [radius, z + 0.007],
      [radius - 0.006, z + 0.004],
      [radius - 0.006, z - 0.004],
      [radius, z - 0.007],
    )
  }
  b.tire.lathe([...outside, ...ribs, ...inner], 104)
  for (let i = 0; i < 48; i++) {
    for (const side of [-1, 1]) {
      const a = (i * TAU) / 48 + side * 0.018
      const edge = (z: number, r: number): Section => [z * side, 0, 0.0014, r + 0.00043, 0.002]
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
    }
  }
  if (classic) {
    const band = lip + 0.022
    b.stamp.lathe(
      [
        [band - 0.001, half],
        [band, half + 0.0007],
        [band + 0.012, half + 0.0007],
        [band + 0.013, half],
      ],
      112,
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
      angle > 0 ? 'DEORA II' : 'RADIAL',
      angle,
      arc - 0.001,
      0.9,
      0.00121,
      half + 0.00058,
    )
  }
  text(b.molded, size, PI, arc + 0.008, 0.55, 0.00073, half + 0.00038)
  text(b.molded, 'SPORT', 0, arc + 0.008, 0.6, 0.00081, half + 0.00038)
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
  const classic = style === 'sunset'
  const count = plain ? 8 : 5
  const depth = classic ? 0.004 : 0.01
  const center = classic ? b.silver : b.rims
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
  const radius = plain ? 0.039 : 0.037
  b.hub.lathe(
    [
      [radius - 0.001, h + depth - 0.001],
      [radius + 0.002, h + depth],
      [radius + 0.004, h - 0.001],
    ],
    40,
  )
  b.silver.lathe(
    [
      [0.025, h + depth + 0.003],
      [0.031, h + depth + 0.003],
      [0.034, h + depth + 0.002],
      [radius, h + depth],
      [radius + 0.0005, h + 0.002],
    ],
    48,
  )
  const enamel = plain ? b.graphite : b.accent
  enamel.disc(0, 0, h + depth + 0.0035, 0.0275, 48)
  b.silver.lathe(
    [
      [0.025, h + depth + 0.0034],
      [0.026, h + depth + 0.004],
      [0.027, h + depth + 0.0042],
      [0.028, h + depth + 0.002],
    ],
    48,
  )
  // Twin diagonal enamel slashes can also be read at shallow angles.
  for (const side of [-1, 1]) {
    b.stamp.letterStroke(
      side * 0.006 - 0.005,
      -0.012,
      side * 0.006 + 0.005,
      0.012,
      0.00275,
      h + depth + 0.0043,
    )
  }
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
    const lug = style === 'teku' ? b.graphite : b.silver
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

function chromeEight(b: Batches, h: number, R: number, edge: number) {
  // Faceted chrome bars flare into the rolled rim. The centre rib makes a
  // narrow reflection as a spoke sweeps past a light source.
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + PI / 2
    const path: Section[] = [
      [0.067, 0, 0.025, h - 0.004, 0.048],
      [0.079, 0, 0.024, h - 0.002, 0.047],
      [0.092, 0, 0.022, h + 0.006, 0.048],
      [0.102, 0, 0.0215, h + 0.009, 0.044],
      [R * 0.48, 0, 0.0195, edge - 0.003, 0.043],
      [R * 0.79, 0, 0.0185, edge - 0.001, 0.039],
      [R * 0.91, 0, 0.019, edge - 0.001, 0.04],
      [R * 0.934, 0, 0.022, edge - 0.001, 0.044],
      [R * 0.958, 0, 0.032, edge - 0.003, 0.046],
      [R * 0.982, 0, 0.046, edge - 0.009, 0.048],
    ]
    b.rims.blade(a, path, 0.0052, 0.0047)
    // An inset of brushed metal trails the return face on either side.
    for (const sign of [-1, 1]) {
      b.silver.blade(
        a,
        path
          .slice(2, 9)
          .map(([r, off, w, z]) => [r, off + sign * (w - 0.0036), 0.004, z - 0.009, 0.018]),
        0.0016,
      )
    }
  }
}

function tekuWheel(b: Batches, h: number, R: number, edge: number) {
  // A broad five-arm star forks into ten slimmer outer blades.
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5 + PI * 0.5
    b.rims.blade(
      a,
      [
        [0.058, 0, 0.031, h - 0.006, 0.035],
        [0.083, 0, 0.041, h + 0.001, 0.043],
        [0.106, 0, 0.039, h + 0.007, 0.045],
        [0.128, 0, 0.041, h + 0.012, 0.046],
        [0.139, 0, 0.041, h + 0.013, 0.042],
        [0.146, 0, 0.038, h + 0.01, 0.04],
      ],
      0.0065,
      0.002,
    )
    for (const sign of [-1, 1]) {
      const path: Section[] = [
        [0.11, 0.018 * sign, 0.019, h + 0.005, 0.044],
        [0.141, 0.021 * sign, 0.02, h + 0.015, 0.044],
        [0.157, 0.022 * sign, 0.02, h + 0.019, 0.042],
        [R * 0.66, 0.029 * sign, 0.0157, edge - 0.002, 0.043],
        [R * 0.834, 0.036 * sign, 0.015, edge - 0.002, 0.038],
        [R * 0.889, 0.041 * sign, 0.016, edge - 0.004, 0.038],
        [R * 0.929, 0.047 * sign, 0.021, edge - 0.007, 0.042],
        [R * 0.947, 0.054 * sign, 0.024, edge - 0.012, 0.041],
      ]
      b.rims.blade(a, path, 0.0045, 0.0021)
      if (i === 1) {
        const pathStripe: Section[] = [
          [R * 0.66, 0.029 * sign, 0.0159, edge - 0.0014, 0.005],
          [R * 0.698, 0.0306 * sign, 0.0158, edge - 0.0014, 0.005],
        ]
        b.accent.blade(a, pathStripe, 0.0015, 0.0021)
      }
    }
  }
  b.accent.lathe(
    [
      [R - 0.018, edge - 0.005],
      [R - 0.016, edge - 0.001],
      [R - 0.011, edge],
      [R - 0.01, edge - 0.001],
    ],
    104,
  )
}

function slotMag(b: Batches, h: number, R: number, edge: number) {
  // A deep-dish five-slot casting. The rounded slots pass through both
  // skins so the brake disc remains visible through the bevels.
  const slot = (angle: number, expand: number) => {
    const shape: THREE.Vector2[] = []
    for (let j = 0; j < 32; j++) {
      const t = (TAU * j) / 32
      const signed = (x: number) => Math.sign(x) * Math.abs(x) ** 0.656
      const dr = (R * 0.157 + expand) * signed(cos(t))
      const a = angle + (0.307 + expand / 0.219) * signed(sin(t))
      const r = R * 0.68 + dr
      shape.push(new THREE.Vector2(r * cos(a), r * sin(a)))
    }
    return shape
  }
  const capR = 0.147
  const perimeter = R * 0.895
  const face = h - 0.022
  const slots = Array.from({ length: 5 }, (_, i) => PI * 0.5 + (TAU * i) / 5)
  const outer = slots.map((a) => slot(a, 0.0075))
  const inner = slots.map((a) => slot(a, 0))
  b.rims.plate(circle(perimeter, 100), face, [circle(capR, 60), ...outer])
  b.hub.plate(circle(perimeter, 100), face - 0.034, [circle(0.066, 60), ...inner], true)
  const rim = (a: number, t: number, z: number) => slot(a, t).map((p) => [p, z] as const)
  for (const a of slots) {
    b.silver.bevel([
      rim(a, 0.0075, face),
      rim(a, 0.005, face - 0.0007),
      rim(a, 0.0015, face - 0.0046),
      rim(a, 0, face - 0.0082),
    ])
    b.hub.rim(slot(a, 0), face - 0.034, face - 0.0082, true)
  }
  b.rims.lathe(
    [
      [0.071, h - 0.004],
      [0.076, h - 0.001],
      [0.082, h + 0.0004],
      [0.092, h],
      [0.101, h - 0.0011],
      [0.11, h - 0.0045],
      [0.119, h - 0.0115],
      [0.127, h - 0.0185],
      [0.134, h - 0.0209],
      [0.139, face],
      [0.142, face - 0.001],
      [0.145, face - 0.001],
      [capR, face],
    ],
    84,
  )
  b.silver.lathe(
    [
      [0.078, h - 0.001],
      [0.081, h + 0.00085],
      [0.093, h + 0.00035],
      [0.097, h - 0.001],
    ],
    84,
  )
  b.hub.lathe(
    [
      [0.14, face - 0.0003],
      [0.142, face - 0.0005],
      [0.146, face - 0.0004],
    ],
    84,
  )
  b.silver.lathe(
    [
      [0.149, face],
      [0.15, face + 0.00095],
      [0.153, face + 0.0008],
      [0.154, face],
    ],
    84,
  )
  b.silver.lathe(
    [
      [perimeter, face],
      [perimeter + 0.004, face + 0.002],
      [perimeter + 0.009, face + 0.01],
      [R - 0.019, edge - 0.01],
      [R - 0.015, edge - 0.002],
      [R - 0.01, edge - 0.001],
    ],
    100,
  )
  for (let i = 0; i < 25; i++) {
    const a = PI * 0.5 + (i * TAU) / 25,
      x = cos(a) * R * 0.873,
      y = sin(a) * R * 0.873
    b.hub.disc(x, y, face + 0.00075, 0.00485, 10)
    b.silver.lathe(
      [
        [0.0011, face + 0.0029],
        [0.0037, face + 0.0024],
        [0.004, face + 0.0005],
      ],
      8,
      x,
      y,
    )
    b.graphite.disc(x, y, face + 0.00293, 0.00142, 6)
  }
}

function alloy(b: Batches, half: number, lip: number, rear: boolean, style: Style) {
  const edge = half - 0.006
  const h =
    edge - (style === 'plain' ? 0.019 : style === 'teku' ? 0.032 : 0.027) - (rear ? 0.005 : 0)
  cap(b, h, style)
  if (style === 'plain') chromeEight(b, h, lip, edge)
  else if (style === 'teku') tekuWheel(b, h, lip, edge)
  else slotMag(b, h, lip, edge)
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
  const ring = style === 'teku' ? b.rims : b.silver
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
  const tracer = style === 'teku' ? b.accent : b.silver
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
function addBrakes(b: Batches, fixed: Batches, half: number, rear: boolean) {
  const z = half - 0.126
  const r = rear ? 0.208 : 0.219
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
    fixed.dark,
    'DEORA II',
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

function parts(b: Batches, finishes: Finishes, half: number, lip: number, radius: number) {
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
      } else if (key === 'rotor') uv.setXY(i, 0.5 + x * 2.25, 0.5 + y * 2.25)
      rgb.setXYZ(i, shade, shade, shade)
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
    const radius = rear ? 0.434 : 0.422,
      half = rear ? 0.1615 : 0.153
    const classic = style === 'sunset'
    const lip = classic ? 0.313 : rear ? 0.351 : 0.342
    const x = rear ? 1.715 : -1.39,
      z = rear ? 0.899 : 0.902
    const moving = batches(finishes),
      fixed = batches(finishes)
    const size = (rear ? '325/' : '305/') + (classic ? '40 R24' : '30 R26')
    addTire(moving, radius, half, lip, size, classic)
    alloy(moving, half, lip, rear, style)
    addBrakes(moving, fixed, half, rear)
    const rotatingParts = parts(moving, finishes, half, lip, radius)
    const stationaryParts = parts(fixed, finishes, half, lip, radius)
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
          if (mesh.name === 'dark') mesh.rotateX(PI)
          else mesh.scale.z = -1
        }
        pivot.add(mesh)
      }
      if (!rear) front.push(pivot)
    }
  }
  return { front }
}
