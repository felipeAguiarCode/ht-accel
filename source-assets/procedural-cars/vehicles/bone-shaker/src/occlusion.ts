import * as T from 'three'

// Bake once on the assembled car in its neutral pose, before any scene transforms.
// Four scales of the same density field cover contact seams and larger recesses.
// The 6.13 × 2.4 × 2.67 m volume leaves padding around the closed body.
const RESOLUTION = 60 // Cells per metre
const WIDTH = 368
const HEIGHT = 144
const DEPTH = 160
const FLOOR = 24 // Cells below ground level
const ORIGIN = ((DEPTH / 2) * HEIGHT + FLOOR) * WIDTH + WIDTH / 2
type Volume = { width: number; slice: number; field: Uint8Array }
type Receiver = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  points: Float32Array
}

function positions(mesh: T.Mesh) {
  const p = mesh.geometry.getAttribute('position')
  const a = new Float32Array(3 * p.count)
  const m = mesh.matrixWorld.elements
  for (let i = 0, w = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    a[w++] = (m[0] * x + m[4] * y + m[8] * z + m[12]) * RESOLUTION
    a[w++] = (m[1] * x + m[5] * y + m[9] * z + m[13]) * RESOLUTION
    a[w++] = (m[2] * x + m[6] * y + m[10] * z + m[14]) * RESOLUTION
  }
  return a
}

function stamp(voxels: Uint8Array, { mesh, points: p }: Receiver) {
  const index = mesh.geometry.index?.array
  const size = index ? index.length : p.length / 3
  for (let i = 0; i < p.length; i += 3)
    voxels[
      ORIGIN + Math.floor(p[i]) + WIDTH * (Math.floor(p[i + 1]) + HEIGHT * Math.floor(p[i + 2]))
    ] = 255
  // Cover long triangles as well as the densely tessellated panels. Stepping
  // across the shortest edge avoids very expensive nearly-collinear fills.
  for (let i = 0; i < size; i += 3) {
    let a = index ? 3 * index[i] : 3 * i,
      b = index ? 3 * index[i + 1] : a + 3,
      c = index ? 3 * index[i + 2] : b + 3
    const ab = Math.max(
      Math.abs(p[a] - p[b]),
      Math.abs(p[a + 1] - p[b + 1]),
      Math.abs(p[a + 2] - p[b + 2]),
    )
    const bc = Math.max(
      Math.abs(p[b] - p[c]),
      Math.abs(p[b + 1] - p[c + 1]),
      Math.abs(p[b + 2] - p[c + 2]),
    )
    const ca = Math.max(
      Math.abs(p[c] - p[a]),
      Math.abs(p[c + 1] - p[a + 1]),
      Math.abs(p[c + 2] - p[a + 2]),
    )
    const span = Math.max(ab, bc, ca)
    if (span < 0.75) continue
    const shortest = Math.min(ab, bc, ca)
    if (ab === shortest) {
      const temp = c
      c = a
      a = temp
    } else if (ca === shortest) {
      const temp = a
      a = b
      b = temp
    }
    const ax = p[a],
      ay = p[a + 1],
      az = p[a + 2]
    const dx = p[b] - ax,
      dy = p[b + 1] - ay,
      dz = p[b + 2] - az
    const sx = p[c] - p[b],
      sy = p[c + 1] - p[b + 1],
      sz = p[c + 2] - p[b + 2]
    const rows = Math.ceil(1.5 * span)
    for (let j = 1; j <= rows; j++) {
      const v = j / rows
      const x = ax + dx * v,
        y = ay + dy * v,
        z = az + dz * v
      const cols = Math.max(1, Math.ceil(1.5 * v * shortest))
      for (let k = 0; k <= cols; k++) {
        const u = (k * v) / cols
        const cell =
          Math.floor(x + u * sx) +
          WIDTH * (Math.floor(y + u * sy) + HEIGHT * Math.floor(z + u * sz))
        voxels[ORIGIN + cell] = 255
      }
    }
  }
}

// A surface spans four voxels in each block of eight. Dividing by four
// instead of eight preserves the weight of thin panels when coarsening.
function reduce(raw: Uint8Array, w: number, h: number) {
  const s = w * h
  const output = new Uint8Array(raw.length / 8)
  let j = 0
  for (let k = 0; k < raw.length; k += s * 2)
    for (let y = k; y < k + s; y += w * 2)
      for (let i = y; i < y + w; i += 2) {
        const sum =
          raw[i] +
          raw[i + 1] +
          raw[i + w] +
          raw[i + w + 1] +
          raw[i + s] +
          raw[i + s + 1] +
          raw[i + s + w] +
          raw[i + s + w + 1]
        output[j++] = Math.min(255, (sum + 2) >> 2)
      }
  return output
}

// The two-cell border is empty. Filter one axis per pass using the binomial
// weights [1,4,6,4,1], leaving an approximately Gaussian density field.
function smooth(raw: Uint8Array, out: Uint8Array, n: number) {
  for (let i = 2 * n; i < raw.length - 2 * n; i++) {
    out[i] =
      (8 + raw[i - 2 * n] + raw[i + 2 * n] + 4 * (raw[i - n] + raw[i + n]) + 6 * raw[i]) >> 4
  }
}

function mipmaps(raw: Uint8Array) {
  const levels: Volume[] = []
  const tmp = new Uint8Array(raw.length)
  for (let w = WIDTH, h = HEIGHT; levels.length < 4; w /= 2, h /= 2) {
    const next = levels.length < 3 ? reduce(raw, w, h) : raw
    const work = tmp.subarray(0, raw.length)
    if (levels.length) work.fill(0)
    const field = new Uint8Array(raw.length)
    smooth(raw, work, 1)
    smooth(work, raw, w)
    smooth(raw, field, w * h)
    levels.push({ width: w, slice: w * h, field })
    raw = next
  }
  return levels
}
function sample(v: Volume, x: number, y: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z)
  const w = v.width,
    s = v.slice,
    a = v.field
  if (i < 0 || i >= w - 1 || j < 0 || j >= s / w - 1 || k < 0 || (k + 1) * s >= a.length) return 0
  const offset = i + w * j + s * k,
    back = offset + s
  const u = x - i,
    t = y - j,
    f = z - k
  const r =
    (1 - t) * (a[offset] * (1 - u) + a[offset + 1] * u) +
    t * (a[offset + w] * (1 - u) + a[offset + w + 1] * u)
  const l =
    (1 - t) * (a[back] * (1 - u) + a[back + 1] * u) +
    t * (a[back + w] * (1 - u) + a[back + w + 1] * u)
  // Reject the low-density tail contributed by the receiving surface itself.
  return Math.max(0, Math.min(1, (r + f * (l - r) - 24) / 92))
}

function bake({ mesh, points: p }: Receiver, grid: Volume[]) {
  const geo = mesh.geometry,
    n = geo.getAttribute('normal')
  const rgb = new Uint8Array(3 * n.count)
  const m = new T.Matrix3().getNormalMatrix(mesh.matrixWorld).elements
  const previous = geo.getAttribute('color')
  for (let i = 0, k = 0; i < n.count; i++, k += 3) {
    const a = n.getX(i),
      b = n.getY(i),
      c = n.getZ(i)
    let dx = m[0] * a + m[3] * b + m[6] * c
    let dy = m[1] * a + m[4] * b + m[7] * c
    let dz = m[2] * a + m[5] * b + m[8] * c
    const length = 2.35 / Math.sqrt(dx * dx + dy * dy + dz * dz || 1)
    dx *= length
    dy *= length
    dz *= length
    let x = p[k] + WIDTH / 2,
      y = p[k + 1] + FLOOR,
      z = p[k + 2] + DEPTH / 2
    // Both directions are evaluated for the entire cone. Thin stamped panels
    // can be wound either way, so use the less occluded hemisphere.
    let pos = 0,
      neg = 0
    for (let l = 0; l < 4; l++) {
      const g = grid[l],
        weight = l === 0 ? 0.29 : l === 1 ? 0.3 : l === 2 ? 0.245 : 0.165
      pos += weight * sample(g, x - 0.5 + dx, y - 0.5 + dy, z - 0.5 + dz)
      neg += weight * sample(g, x - 0.5 - dx, y - 0.5 - dy, z - 0.5 - dz)
      x *= 0.5
      y *= 0.5
      z *= 0.5
    }
    const obstruction = Math.min(pos, neg)
    const lower = Math.max(0, 1 - p[k + 1] / (RESOLUTION * 0.386))
    const shade = Math.max(0.32, 1 - 0.674 * obstruction - 0.26 * lower * lower)
    // Preserve the wheel modeller's sidewall and steel rim shading.
    if (previous) {
      rgb[k] = Math.round(255 * previous.getX(i) * shade)
      rgb[k + 1] = Math.round(255 * previous.getY(i) * shade)
      rgb[k + 2] = Math.round(255 * previous.getZ(i) * shade)
    } else rgb[k] = rgb[k + 1] = rgb[k + 2] = Math.round(255 * shade)
  }
  geo.setAttribute('color', new T.BufferAttribute(rgb, 3, true))
}

// Keep only the filtered fields for other interchangeable wheel sets.
let wheelField: Volume[] | undefined
const baked = new WeakSet<T.BufferGeometry>()
function collect(root: T.Group, raw?: Uint8Array) {
  root.updateWorldMatrix(true, true)
  const parts: Receiver[] = []
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.geometry.attributes.normal) return
    const m = o.material
    if (!m.isMeshStandardMaterial || m.transparent || m.opacity < 0.999) return
    if (!m.vertexColors) {
      m.vertexColors = true
      m.needsUpdate = true
    }
    const cached = baked.has(o.geometry)
    if (cached && !raw) return
    const part = { mesh: o, points: positions(o) }
    // Hidden variants receive light from the same field without adding
    // occluders to the initial assembly.
    if (raw) {
      let visible = true
      for (let obj: T.Object3D | null = o; obj; obj = obj.parent)
        if (!obj.visible) {
          visible = false
          break
        }
      if (visible) stamp(raw, part)
    }
    if (cached) return
    parts.push(part)
    baked.add(o.geometry)
  })
  return parts
}
export function bakeOcclusion(car: T.Group): void {
  const raw = new Uint8Array(WIDTH * HEIGHT * DEPTH)
  const parts = collect(car, raw)
  const grid = mipmaps(raw)
  for (const part of parts) bake(part, grid)
  wheelField = grid
}

// Wheel sets share hub coordinates. Sample at zero steering angle.
export function bakeWheelOcclusion(wheels: T.Group): void {
  if (!wheelField) return
  for (const part of collect(wheels)) bake(part, wheelField)
}
