import * as T from 'three'

// The grille is cast as one piece. A symmetric signed distance field blends
// the cheeks into the brow, then removes two sockets and a bifurcated nose.
function fillet(a: number, b: number, k: number) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
function mask(x: number, y: number, z: number) {
  const u = -x - 1.83
  const a = Math.abs(z)
  function lobe(x: number, y: number, z: number, w: number, h: number, d: number) {
    return (
      (Math.sqrt((x * x) / (w * w) + (y * y) / (h * h) + (z * z) / (d * d)) - 1) *
      Math.min(w, h, d)
    )
  }
  const w = (u - 0.011) / 0.262,
    h = (y - 0.778) / 0.246,
    t = a / 0.376
  const cranium =
    (Math.pow(
      w ** 4 + h ** 4 + t ** 4 + 1.22 * (w * w * t * t + h * h * t * t) + 0.67 * w * w * h * h,
      0.25,
    ) -
      1) *
    0.245
  const socketArch = lobe(
    u - 0.151,
    y - 0.776 - (a - 0.166) * 0.34,
    a - 0.168,
    0.137,
    0.122,
    0.185,
  )
  let skull = fillet(cranium, socketArch, 0.055)
  skull = fillet(skull, lobe(u - 0.092, y - 0.548, a - 0.235, 0.156, 0.092, 0.119), 0.057)
  skull = fillet(skull, lobe(u - 0.152, y - 0.529, a - 0.078, 0.135, 0.187, 0.126), 0.064)
  skull = fillet(skull, lobe(u - 0.224, y - 0.629, a, 0.095, 0.155, 0.093), 0.046)
  skull = fillet(skull, lobe(u - 0.039, y - 0.448, a - 0.186, 0.172, 0.11, 0.078), 0.045)
  skull = fillet(skull, lobe(u - 0.087, y - 0.35, a, 0.158, 0.082, 0.224), 0.048)
  const upper = (y - 0.694 - 0.427 * (a - 0.185)) / (0.103 + Math.min(0.024, 0.11 * (a - 0.184)))
  const across = (a - 0.188) / 0.123
  const eye =
    (Math.pow(upper ** 4 + across ** 4 + upper * upper * across * across, 0.25) - 1) * 0.11
  const cut = -fillet(-eye, u - 0.061, 0.028)
  skull = -fillet(-skull, cut, 0.016)
  const ny = (y - 0.556) / 0.079
  const nose = (Math.sqrt(((a - 0.043 + 0.028 * ny) / 0.028) ** 2 + ny * ny) - 1) * 0.044
  skull = -fillet(-skull, Math.max(0.18 - u, nose), 0.01)
  return skull
}

// Surface nets. Each intersected grid cell gets a vertex at the mean edge
// crossing, then the four cells at each sign change are connected.
export function sculptGrille() {
  const nx = 72,
    ny = 86,
    nz = 84,
    row = nx,
    layer = nx * ny
  const pitch = 0.0105,
    ox = -2.23,
    oy = 0.204,
    oz = -pitch * (nz - 1) * 0.5
  const field = new Float32Array(layer * nz),
    index = new Int32Array(field.length)
  const verts: number[] = [],
    tris: number[] = []
  const step = [1, row, layer]
  const offsets = [0, 1, row, row + 1, layer, layer + 1, layer + row, layer + row + 1]
  const crossings: number[][] = []
  for (let a = 0; a < 8; a++)
    for (let d = 0; d < 3; d++) if (!(a & (1 << d))) crossings.push([a, a | (1 << d), d])
  for (let k = 0; k < nz / 2; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const p = i + row * j
        field[p + layer * k] = field[p + layer * (nz - 1 - k)] = mask(
          ox + i * pitch,
          oy + j * pitch,
          oz + k * pitch,
        )
      }
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const p = i + j * row + k * layer
        const inside = field[p] < 0
        let different = false
        for (let b = 1; b < 8; b++)
          if (field[p + offsets[b]] < 0 !== inside) {
            different = true
            break
          }
        if (!different) continue
        const pos = [0, 0, 0]
        let count = 0
        for (const [from, to, axis] of crossings) {
          const a = field[p + offsets[from]],
            b = field[p + offsets[to]]
          if (a < 0 === b < 0) continue
          for (let d = 0; d < 3; d++) pos[d] += (from >> d) & 1
          pos[axis] += a / (a - b)
          count++
        }
        const a = (index[p] = verts.length / 3)
        verts.push(
          ox + (i + pos[0] / count) * pitch,
          oy + (j + pos[1] / count) * pitch,
          oz + (k + pos[2] / count) * pitch,
        )
        for (let d = 0; d < 3; d++) {
          if (field[p + step[d]] < 0 === inside) continue
          const du = step[(d + 1) % 3],
            dv = step[(d + 2) % 3]
          const b = index[p - du],
            c = index[p - du - dv],
            e = index[p - dv]
          if (inside) tris.push(a, b, c, a, c, e)
          else tris.push(a, e, c, a, c, b)
        }
      }
  const ring = Array.from({ length: verts.length / 3 }, () => [] as number[])
  for (let i = 0; i < tris.length; i += 6) {
    const [a, b, c, , , d] = tris.slice(i, i + 6)
    ring[a].push(b)
    ring[b].push(c)
    ring[c].push(d)
    ring[d].push(a)
  }
  // Relax along the quad edges to avoid a crease on the mirror plane.
  for (let pass = 0; pass < 8; pass++) {
    const old = verts.slice()
    ring.forEach((adj, i) => {
      if (!adj.length) return
      for (let axis = 0; axis < 3; axis++) {
        const sum = adj.reduce((t, j) => t + old[j * 3 + axis], 0)
        verts[3 * i + axis] = 0.467 * old[3 * i + axis] + (0.533 * sum) / adj.length
      }
    })
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  mesh.setIndex(tris)
  mesh.computeVertexNormals()
  return mesh
}
