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
    for (const [i, [z, phase, w, r]] of profile.entries()) {
      for (const sign of [-1, 1]) {
        const a = angle + phase + (sign * w) / r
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
  const plain = style === 'plain'
  const steel = style === 'maniacs'
  const tire = material(
    plain ? 'Whitewall bias ply' : steel ? 'Redline radial' : 'Racing slick',
    0x282829,
    0.012,
    steel ? 0.68 : 0.62,
  )
  tire.map = rubberGrain()
  const inset = material(
    plain ? 'Ivory vulcanised rubber' : steel ? 'Vermilion band' : 'Cobalt band',
    plain ? 0xf5edda : steel ? 0xe0190a : 0x0068d9,
    0.026,
    plain ? 0.61 : 0.49,
  )
  const rims = material(
    plain ? 'Polished five-spoke' : steel ? 'Bronze steelie' : 'Porcelain turbine',
    plain ? 0xe8e6df : steel ? 0xc07a3a : 0xf2f7ff,
    plain ? 0.869 : steel ? 0.758 : 0.19,
    plain ? 0.173 : steel ? 0.297 : 0.241,
  )
  const accent = material(
    'Hub accent',
    plain ? 0x9a1014 : steel ? 0xce2713 : 0xff6f09,
    0.496,
    0.225,
  )
  const lamp = material('Enamel', plain ? 0x9d0408 : steel ? 0x1f1d1a : 0x1698ff, 0.36, 0.215)
  if (style === 'teku') {
    lamp.emissive.setHex(0x057dff)
    lamp.emissiveIntensity = 0.675
  }
  const finishes = {
    rims,
    tire,
    lamp,
    inset,
    accent,
    graphite: material('Graphite hub', 0x525257, 0.72, 0.289),
    hub: material('Gunmetal barrel', 0x252629, 0.636, 0.36),
    silver: material('Machined chrome', 0xecebe9, 0.95, 0.141),
    stencil: material(
      'Tire lettering',
      plain ? 0x424140 : steel ? 0xdbbc88 : 0xfffdf2,
      0.013,
      0.61,
    ),
    stamp: material('Screen print', 0xfff8e8, 0.05, 0.432),
    dark: material('Recess', 0x050507, 0.02, 0.769),
    calipers: material(
      'Forged calipers',
      plain ? 0xac060b : steel ? 0xb34213 : 0xff6107,
      0.37,
      0.235,
    ),
    molded: material('Mold relief', 0x323131, 0.01, 0.621),
    rotor: ceramicFinish(),
  }
  for (const [name, m] of Object.entries(finishes)) if (name !== 'tire') m.side = THREE.DoubleSide
  return finishes
}

type Finishes = ReturnType<typeof createFinishes>
type Batches = Record<keyof Finishes, Batch>
function batches(finishes: Finishes): Batches {
  return Object.fromEntries(Object.keys(finishes).map((key) => [key, new Batch()])) as Batches
}

const alphabet: Record<string, number[][]> = {
  F: [
    [0, 0, 0, 5, 3.2, 5],
    [0, 2.5, 2.4, 2.5],
  ],
  W: [[0, 5, 0.65, 0, 1.6, 2.7, 2.55, 0, 3.2, 5]],
  H: [
    [0, 0, 0, 5],
    [0, 2.5, 3.2, 2.5],
    [3.2, 0, 3.2, 5],
  ],
  M: [[0, 0, 0, 5, 1.6, 2.2, 3.2, 5, 3.2, 0]],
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

// Relative to the distance between bead and crown, the outer sidewall
// has a rolled inner bead, a soft bulge and a small flat area for lettering.
function addTire(
  b: Batches,
  radius: number,
  half: number,
  lip: number,
  size: string,
  style: Style,
) {
  const slick = style === 'teku'
  const white = style === 'plain'
  const rear = radius > 0.4
  const d = radius - lip
  const at = (t: number) => lip + d * t
  const bulge = Math.min(0.018, d * 0.121)
  const sidewall = (t: number, lift = 0): [number, number] => [
    at(t),
    half - bulge * Math.max(0, 1 - t / 0.56) ** 2 + lift,
  ]
  const shoulder: Profile = [
    [radius - 0.025, half - 0.0035],
    [radius - 0.016, half - 0.008],
    [radius - 0.009, half - 0.014],
    [radius - 0.003, half - 0.023],
    [radius, half - 0.039],
  ]
  const outside: Profile = [
    [lip - 0.01, half - 0.037],
    [lip - 0.003, half - 0.023],
    sidewall(0),
    sidewall(0.046),
    sidewall(0.14),
    sidewall(0.24),
    sidewall(0.38),
    sidewall(0.5),
    sidewall(0.58),
    sidewall(slick ? 0.625 : 0.72),
    [radius - 0.032, half - 0.0011],
    ...shoulder,
  ]
  const inside: Profile = [...outside].reverse().map(([r, z]) => [r, -z])
  // The vintage tread has five continuous ribs up front and two out back.
  // Only the rally casing has staggered sipes between its four channels.
  const ribs: Profile = []
  const spacing = (half - 0.039) / (white ? (rear ? 2 : 3) : 4)
  const gap = white ? (rear ? 0.0028 : 0.0037) : rear ? 0.0065 : 0.0049
  for (const k of slick ? [] : white ? (rear ? [1, -1] : [2, 1, 0, -1, -2]) : [3, 1, -1, -3]) {
    ribs.push(
      [radius, k * spacing + gap],
      [radius - 0.009, k * spacing + 0.56 * gap],
      [radius - 0.009, k * spacing - 0.56 * gap],
      [radius, k * spacing - gap],
    )
  }
  b.tire.lathe([...outside, ...ribs, ...inside], 96)
  const grooves = white || slick ? 0 : rear ? 56 : 46
  for (let j = 0; j < grooves; j++)
    for (const sign of [-1, 1]) {
      const a = ((j + 0.24 * sign) * TAU) / grooves
      const edge = (z: number, r: number, phase: number, w = white ? 0.0035 : 0.005): Section => [
        sign * z,
        phase,
        w,
        r + 0.00046,
        0,
      ]
      b.dark.track(a, [
        edge(3 * spacing + gap, radius, 0.047),
        edge(4 * spacing, radius, 0.062),
        edge(half - 0.023, radius - 0.003, 0.071),
        edge(half - 0.014, radius - 0.009, 0.074),
        edge(half - 0.008, radius - 0.016, 0.073),
        edge(half - 0.0035, radius - 0.025, 0.072, 0.00068),
      ])
      b.dark.track(a, [
        edge(spacing + gap, radius, 0.031),
        edge(2.1 * spacing, radius, 0.053),
        edge(2.28 * spacing, radius, 0.048),
        edge(3 * spacing - gap, radius, 0.06),
      ])
      b.dark.track(a, [edge(0.0001, radius, 0.006, 0.0015), edge(spacing - gap, radius, 0.022)])
    }
  // Integrated contrasting rings follow the crown. Reveal just enough of
  // the bead to separate the ivory stripe from the bright metal rim.
  const band = (batch: Batch, a: number, z: number) => {
    const ring: Profile = [sidewall(a - 0.003, -0.00008)]
    const segments = white ? 6 : 2
    for (let j = 0; j <= segments; j++)
      ring.push(
        sidewall(a + ((z - a) * j) / segments, j === 0 || j === segments ? 0.00079 : 0.0011),
      )
    ring.push(sidewall(z + 0.004, -0.00008))
    batch.lathe(ring, 96)
  }
  if (white) band(b.inset, 0.045, 0.571)
  else if (slick) {
    band(b.inset, 0.105, 0.288)
    band(b.lamp, 0.329, 0.373)
  } else {
    band(b.inset, 0.253, 0.334)
    band(b.inset, 0.369, 0.388)
  }
  for (const t of [0.028, 0.587])
    b.molded.lathe([sidewall(t - 0.012), sidewall(t, 0.00125), sidewall(t + 0.012)], 96)
  for (let i = 0; i < 40; i++)
    b.molded.lathe(
      [
        [radius - 0.026, half - 0.002],
        [radius - 0.017, half - 0.006],
      ],
      2,
      0,
      0,
      (i * TAU) / 40,
      0.004,
    )
  const arc = at(slick ? 0.575 : 0.667)
  const text = (batch: Batch, t: string, center: number, scale: number, w: number) => {
    const spacing = (0.00461 * scale) / arc
    lettering(
      batch,
      t,
      (x, y) => {
        const a = center - (x + 0.16 * y) * spacing
        const r = arc + y * 0.0034 * scale
        return [r * cos(a), r * sin(a)]
      },
      half + 0.00083,
      w,
    )
  }
  const font = rear ? 1.32 : 0.934
  text(b.stencil, white ? 'BONE SHAKER' : slick ? 'TEKU' : 'METAL', PI / 2, font, 0.00174 * font)
  text(b.stencil, white ? 'HOT ROD' : slick ? 'SLICK' : 'MANIACS', -PI / 2, font, 0.00174 * font)
  text(b.molded, size, PI, 0.65 * font, 0.00093 * font)
  text(b.molded, white ? 'BIAS' : slick ? 'RACING' : 'RADIAL', 0, 0.66 * font, 0.00084 * font)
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
// Five polished rounded castings on a recessed centre, following the
// convex sweep of a classic American magnesium wheel.
function castFive(b: Batches, h: number, r: number) {
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + PI / 2
    const sections: Section[] = []
    for (let j = 0; j <= 13; j++) {
      const u = j / 13
      const width = r * (0.127 + 0.068 * (1 - u) ** 3 + 0.079 * u ** 6)
      const radius = 0.05 + (r - 0.073) * u
      const height = h - 0.008 + 0.027 * sin(Math.PI * u ** 0.86) - 0.009 * u ** 4
      sections.push([radius, 0, width, height, 0.044 + 0.008 * sin(PI * u)])
    }
    b.rims.blade(a, sections, 0.022, 0.0064)
  }
  b.rims.lathe(
    [
      [r - 0.052, h - 0.054],
      [r - 0.044, h - 0.024],
      [r - 0.041, h - 0.019],
      [r - 0.034, h - 0.016],
      [r - 0.025, h - 0.023],
      [r - 0.022, h - 0.041],
    ],
    80,
  )
}
// The dished stamped wheel has twelve open cooling ports with rolled lips.
// A spun moon cap and a narrow annular groove cover the lug seats.
function steelie(b: Batches, h: number, r: number) {
  const holes = [circle(r * 0.442, 72)]
  const face = h - 0.015
  for (let i = 0; i < 12; i++) {
    const theta = (i * TAU) / 12
    const x = r * 0.643 * cos(theta),
      y = r * 0.643 * sin(theta)
    const port = r * 0.096
    holes.push(circle(port, 16, x, y))
    b.rims.lathe(
      [
        [port - 0.0035, face - 0.021],
        [port - 0.0035, face - 0.002],
        [port - 0.002, face + 0.002],
        [port, face + 0.0021],
        [port + 0.003, face - 0.00022],
      ],
      16,
      x,
      y,
    )
    b.graphite.lathe(
      [
        [port - 0.003, face - 0.019],
        [port - 0.003, face - 0.003],
        [port - 0.002, face + 0.001],
      ],
      16,
      x,
      y,
    )
  }
  b.rims.plate(circle(r * 0.784, 96), face, holes)
  b.rims.lathe(
    [
      [r * 0.75, face - 0.008],
      [r * 0.776, face - 0.0004],
      [r * 0.787, face + 0.001],
      [r * 0.802, face + 0.002],
      [r - 0.035, face - 0.005],
      [r - 0.03, face - 0.008],
      [r - 0.02, face - 0.03],
    ],
    96,
  )
  b.rims.lathe(
    [
      [0.001, h - 0.012],
      [r * 0.28, h - 0.007],
      [r * 0.366, h - 0.004],
      [r * 0.41, h - 0.006],
      [r * 0.444, face],
      [r * 0.455, face - 0.003],
    ],
    72,
  )
  b.graphite.lathe(
    [
      [r * 0.32, h + 0.004],
      [r * 0.376, h + 0.006],
      [r * 0.413, h + 0.002],
      [r * 0.414, h - 0.008],
    ],
    72,
  )
  b.silver.lathe(
    [
      [r * 0.085, h + 0.044],
      [r * 0.163, h + 0.04],
      [r * 0.236, h + 0.032],
      [r * 0.31, h + 0.024],
      [r * 0.353, h + 0.012],
      [r * 0.355, h + 0.009],
      [r * 0.376, h + 0.009],
      [r * 0.381, h + 0.008],
      [r * 0.389, h + 0.005],
      [r * 0.389, h - 0.007],
    ],
    72,
  )
  b.accent.lathe(
    [
      [r * 0.341, h + 0.016],
      [r * 0.35, h + 0.013],
      [r * 0.354, h + 0.009],
    ],
    72,
  )
  b.lamp.disc(0, 0, h + 0.044, r * 0.086, 24)
  lettering(b.stamp, '8', (x, y) => [x * 0.0044, y * 0.0046], h + 0.0446, 0.0021)
}
// The ten turbine blades are swept back at the outer radius, leaving
// sight lines through to the calipers. A blue pinstripe tracks each fillet.
function turbine(b: Batches, h: number, r: number, edge: number) {
  b.rims.lathe(
    [
      [r - 0.04, edge - 0.038],
      [r - 0.034, edge - 0.022],
      [r - 0.031, edge - 0.011],
      [r - 0.026, edge - 0.008],
      [r - 0.015, edge - 0.008],
      [r - 0.01, edge - 0.017],
    ],
    88,
  )
  b.lamp.lathe(
    [
      [r - 0.027, edge - 0.008],
      [r - 0.026, edge - 0.007],
      [r - 0.02, edge - 0.007],
      [r - 0.019, edge - 0.008],
    ],
    88,
  )
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10 + PI / 2
    const blade: Section[] = []
    for (let j = 0; j <= 11; j++) {
      const u = j / 11
      const arc = r * (0.015 * sin(PI * u) + 0.33 * u ** 2)
      const rad = 0.059 + (r * 0.85 - 0.059) * u
      const top = h - 0.007 + (edge - h - 0.001) * smooth(0, 0.88, u) - 0.008 * u ** 6
      const width = r * (0.064 + 0.016 * sin(PI * u) + 0.032 * u ** 4)
      blade.push([rad, arc, width, top, 0.047 - 0.014 * u])
    }
    b.rims.blade(a, blade, 0.005, 0.002)
    b.lamp.blade(
      a,
      blade
        .slice(4, 11)
        .map(([rad, off, w, z]) => [rad, off - w * 0.56, 0.00231, z + 0.0016, 0.004]),
      0.00066,
    )
  }
}
function center(b: Batches, h: number, style: Style) {
  const classic = style === 'plain'
  b.hub.lathe(
    [
      [0.001, h - 0.081],
      [0.06, h - 0.08],
      [0.069, h - 0.05],
      [0.068, h - 0.01],
    ],
    40,
  )
  if (style === 'maniacs') return
  b.rims.lathe(
    [
      [0.026, h],
      [0.06, h + 0.001],
      [0.071, h - 0.001],
      [0.076, h - 0.006],
      [0.078, h - 0.031],
      [0.068, h - 0.049],
    ],
    52,
  )
  b.graphite.lathe(
    [
      [0.023, h + 0.009],
      [0.038, h + 0.009],
      [0.043, h + 0.004],
      [0.044, h - 0.006],
    ],
    44,
  )
  const tip = h + (classic ? 0.031 : 0.013)
  b.silver.lathe(
    [
      [0.023, tip],
      [0.026, tip + 0.0006],
      [0.03, tip - 0.001],
      [0.033, tip - 0.006],
      [0.038, h + 0.009],
      [0.039, h + 0.007],
      [0.041, h + 0.006],
      [0.041, h - 0.002],
    ],
    48,
  )
  b.lamp.disc(0, 0, tip, 0.024, 36)
  lettering(
    b.stamp,
    classic ? 'V8' : 'T',
    (x, y) => [x * 0.0038, y * 0.0038],
    tip + 0.00067,
    0.00157,
  )
  for (let j = 0; j < 5; j++) {
    const a = PI / 2 + ((j + 0.5) * TAU) / 5
    const x = 0.057 * cos(a),
      y = 0.057 * sin(a)
    b.dark.disc(x, y, h + 0.0014, 0.014, 16)
    b.hub.lathe(
      [
        [0.0115, h + 0.0015],
        [0.0125, h + 0.0021],
        [0.0135, h + 0.0014],
      ],
      14,
      x,
      y,
    )
    const lug = classic ? b.silver : b.accent
    lug.lathe(
      [
        [0.0068, h + 0.012],
        [0.0095, h + 0.01],
        [0.0095, h + 0.002],
        [0.011, h + 0.0014],
      ],
      6,
      x,
      y,
    )
    lug.disc(x, y, h + 0.012, 0.0068, 6)
    b.dark.disc(x, y, h + 0.0124, 0.0035, 6)
  }
}
function dish(half: number, rear: boolean, style: Style) {
  return half - (style === 'teku' ? (rear ? 0.082 : 0.061) : rear ? 0.105 : 0.068)
}
function alloy(b: Batches, half: number, lip: number, rear: boolean, style: Style) {
  const edge = half - 0.011
  const h = dish(half, rear, style)
  center(b, h, style)
  if (style === 'plain') castFive(b, h, lip)
  else if (style === 'maniacs') steelie(b, h, lip)
  else turbine(b, h, lip, edge)
  b.hub.lathe(
    [
      [lip, -edge],
      [lip - 0.012, -edge],
      [lip - 0.017, -edge + 0.013],
      [lip - 0.029, -edge + 0.038],
      [lip - 0.029, h - 0.033],
      [lip - 0.023, h - 0.012],
      [lip, edge - 0.012],
      [lip, -edge],
    ],
    80,
  )
  const barrel = style === 'maniacs' ? b.rims : style === 'plain' ? b.hub : b.silver
  barrel.lathe(
    [
      [lip - 0.029, h - 0.049],
      [lip - 0.028, h - 0.026],
      [lip - 0.025, h - 0.013],
      [lip - 0.024, edge - 0.024],
      [lip - 0.021, edge - 0.014],
      [lip - 0.018, edge - 0.01],
      [lip - 0.009, edge - 0.008],
      [lip - 0.008, edge - 0.003],
      [lip - 0.005, edge],
      [lip - 0.001, edge + 0.00075],
      [lip + 0.002, edge],
      [lip + 0.003, edge - 0.002],
      [lip + 0.003, edge - 0.007],
      [lip, edge - 0.018],
    ],
    96,
  )
  valve(b, lip - 0.013, -0.315, edge - 0.0085)
}

function drillRotor(b: Batches, radius: number, z: number) {
  const holes = [circle(0.078, 72)]
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 3; j++) {
      const a = (i * TAU) / 9 + 0.071 * j
      const r = 0.098 + (j * (radius - 0.109)) / 2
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
  const z = dish(half, rear, style) - 0.093
  const r = style === 'teku' ? (rear ? 0.225 : 0.171) : rear ? 0.173 : 0.142
  b.hub.lathe(
    [
      [0.058, z - 0.031],
      [0.067, z - 0.037],
      [0.078, z - 0.032],
      [0.081, z - 0.027],
    ],
    44,
  )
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
  for (let i = 0; i < 2; i++) {
    const rad = 0.104 + i * (r - 0.108)
    b.hub.lathe(
      [
        [rad, z + 0.00035],
        [rad + 0.0006, z + 0.00035],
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
    const y = r * 0.593 * k
    path.push([y, -Math.sqrt((r - 0.014) ** 2 - y * y), w * 1.3, face - d, 0.075])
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
    style === 'teku' ? 'TEKU' : 'V8',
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

// Bearings end at the inboard axle shoulders. The beam and spring
// mounts belong to the chassis so changing wheels leaves them in place.
function suspension(fixed: Batches, half: number, rear: boolean, style: Style) {
  const seat = -half + 0.021
  const end = rear ? -0.246 : -0.162
  const start = dish(half, rear, style) - 0.102
  fixed.hub.lathe(
    [
      [0.053, start + 0.011],
      [0.064, start + 0.008],
      [0.067, start - 0.025],
      [0.065, start - 0.034],
      [0.056, seat],
      [0.053, seat - 0.012],
      [0.038, seat - 0.019],
      [0.037, end],
      [0.017, end],
      [0.017, end + 0.034],
    ],
    36,
  )
  fixed.graphite.lathe(
    [
      [0.049, seat - 0.005],
      [0.057, seat - 0.007],
      [0.057, seat - 0.016],
      [0.049, seat - 0.019],
      [0.032, seat - 0.02],
    ],
    36,
  )
  fixed.silver.lathe(
    [
      [0.038, end + 0.016],
      [0.041, end + 0.011],
      [0.041, end + 0.006],
      [0.035, end + 0.004],
    ],
    32,
  )
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6
    const x = 0.044 * cos(a),
      y = 0.044 * sin(a)
    fixed.silver.lathe(
      [
        [0.005, seat - 0.016],
        [0.005, seat - 0.022],
        [0.003, seat - 0.024],
        [0.0001, seat - 0.024],
      ],
      6,
      x,
      y,
    )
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
      if (r > lip && ['tire', 'inset', 'molded', 'dark', 'stencil', 'stamp'].includes(key)) {
        const contact = smooth(radius - 0.055, radius, -y)
        const dy = (radius - 0.001 + y) * smooth(radius - 0.009, radius - 0.001, -y)
        const flex = 0.00048 * bell(r, radius - 0.028, 0.023) * contact
        pos.setXYZ(
          i,
          x,
          y - dy,
          Math.sign(z) * Math.min(Math.abs(z) + flex, half + (key === 'tire' ? 0 : 0.001)),
        )
        const tread = smooth(radius - 0.03, radius - 0.001, r)
        const scale = (1 + (0.5 - z / (2 * half)) * tread * 0.128) / (radius * 2.31)
        uv.setXY(i, 0.5 + x * scale, 0.5 + y * scale)
        shade = (0.58 + 0.42 * smooth(lip, lip + 0.014, r)) * (1 - 0.25 * contact)
        shade *= 1 - 0.31 * bell(r, radius - 0.015, 0.002)
        shade *= 1 - 0.36 * tread * (1 - smooth(radius - 0.005, radius - 0.001, r))
      } else if (key === 'rims') {
        shade = 0.782 + 0.218 * smooth(half - 0.108, half - 0.052, z)
        shade *= 0.64 + 0.36 * Math.abs(g.attributes.normal.getZ(i))
        shade *= 1 - 0.17 * bell(r, lip - 0.008, 0.0029)
      } else if (key === 'rotor')
        uv.setXY(
          i,
          0.5 + x * (radius > 0.421 ? 1.91 : 2.22),
          0.5 + y * (radius > 0.421 ? 1.91 : 2.22),
        )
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
    const radius = rear ? 0.471 : 0.35
    const half = rear ? 0.205 : 0.125
    const rimInches =
      style === 'teku' ? (rear ? 25 : 19) : style === 'maniacs' ? (rear ? 21 : 17) : rear ? 20 : 17
    const lip = 0.0127 * rimInches + 0.012
    const x = rear ? 1.38 : -1.57
    const z = rear ? 0.895 : 0.872
    const moving = batches(finishes),
      fixed = batches(finishes)
    const section = Math.round(((radius - rimInches * 0.0127) / (2 * half)) * 20) * 5
    const size = (rear ? '410/' : '250/') + section + (style === 'plain' ? ' B' : ' R') + rimInches
    addTire(moving, radius, half, lip, size, style)
    alloy(moving, half, lip, rear, style)
    addBrakes(moving, fixed, half, rear, style)
    suspension(fixed, half, rear, style)
    const rotatingParts = parts(moving, finishes, half, lip, radius)
    const stationaryParts = parts(fixed, finishes, half, lip, radius)
    for (const side of [1, -1]) {
      const pivot = new THREE.Group(),
        rotating = new THREE.Group()
      const name = (rear ? 'R' : 'F') + (side > 0 ? 'L' : 'R')
      pivot.name = 'Hub_' + name
      rotating.name = 'Wheel_' + name
      pivot.position.set(x, radius - 0.001, side * z)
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
