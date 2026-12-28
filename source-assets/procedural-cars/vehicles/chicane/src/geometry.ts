import * as T from 'three'

export type XYZ = [number, number, number]
export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export const clamp = (t: number, min = 0, max = 1) => Math.min(max, Math.max(min, t))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, t: number) => {
  const f = clamp((t - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export const bell = (x: number, center: number, radius: number) =>
  Math.exp(-(((x - center) / radius) ** 2))
export const PI = Math.PI
export function spline(pts: number[][], x: number, field = 1) {
  let i = 0
  while (i < pts.length - 2 && pts[i + 1][0] < x) i++
  const p = pts[Math.max(0, i - 1)],
    a = pts[i],
    b = pts[i + 1],
    q = pts[Math.min(i + 2, pts.length - 1)]
  const d = b[0] - a[0],
    t = clamp((x - a[0]) / d)
  const m = ((b[field] - p[field]) / (b[0] - p[0])) * d,
    n = ((q[field] - a[field]) / (q[0] - a[0])) * d
  return mix(a[field], b[field], t * t * (3 - 2 * t)) + t * (1 - t) * ((1 - t) * m - t * n)
}

export function add(
  parent: T.Object3D,
  name: string,
  geo: T.BufferGeometry,
  m: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const o = new T.Mesh(geo, m)
  o.name = name
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
export function patch(
  parent: T.Object3D,
  name: string,
  m: T.Material,
  nx: number,
  ny: number,
  f: (u: number, v: number) => T.Vector3,
  flip = false,
) {
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = []
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = i / nx,
        v = j / ny,
        p = f(u, v)
      pos.push(p.x, p.y, p.z)
      uv.push(u, v)
      if (i && j) {
        const d = i + j * (nx + 1),
          c = d - 1,
          b = d - (nx + 1),
          a = b - 1
        if (flip) index.push(a, c, b, c, d, b)
        else index.push(a, b, c, c, b, d)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return add(parent, name, geo, m)
}
export function trace(
  parent: T.Object3D,
  name: string,
  material: T.Material,
  r: number,
  points: T.Vector3[],
  round = 7,
  closed = false,
  segments = Math.max(20, points.length * 2),
) {
  return add(
    parent,
    name,
    new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), segments, r, round, closed),
    material,
  )
}
export function sweep(
  parent: T.Object3D,
  name: string,
  m: T.Material,
  r: number,
  f: (t: number) => T.Vector3,
  n = 48,
) {
  return trace(
    parent,
    name,
    m,
    r,
    Array.from({ length: n + 1 }, (_, i) => f(i / n)),
    6,
    false,
    n,
  )
}
export function oval(
  parent: T.Object3D,
  name: string,
  m: T.Material,
  center: T.Vector3,
  rx: number,
  ry: number,
  rz: number,
  n = 36,
) {
  const obj = add(parent, name, new T.SphereGeometry(1, n, n / 2), m)
  obj.position.copy(center)
  obj.scale.set(rx, ry, rz)
  return obj
}
export function mat(color: number, metalness = 0.12, roughness = 0.4) {
  return new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide })
}
export function tex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function haloTexture() {
  return tex(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [r, a] of [
      [0, 1],
      [0.1, 0.65],
      [0.24, 0.22],
      [0.42, 0.09],
      [0.75, 0.017],
      [1, 0],
    ])
      g.addColorStop(r, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
export function createFinish() {
  const paint = new T.MeshPhysicalMaterial({
    color: 0xeaeef4,
    metalness: 0.215,
    roughness: 0.245,
    clearcoat: 0.517,
    clearcoatRoughness: 0.16,
    side: T.DoubleSide,
  })
  const dark = mat(0x0b0e13, 0.23, 0.45)
  const seal = mat(0x030408, 0.02, 0.71)
  const chrome = mat(0xcacaca, 0.988, 0.113)
  const glass = new T.MeshPhysicalMaterial({
    color: 0x101919,
    metalness: 0.29,
    roughness: 0.15,
    clearcoat: 0.43,
    clearcoatRoughness: 0.079,
    transparent: true,
    opacity: 0.814,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const accent = paint.clone()
  accent.color.setHex(0x0665c7)
  accent.metalness = 0.54
  const carbon = mat(0x484950, 0.42, 0.344)
  const orange = mat(0xfc590d, 0.36, 0.24)
  const weave = tex(128, 128, (c) => {
    c.fillStyle = '#383a43'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++) {
        const x = i * 8,
          y = j * 8,
          v = (i + j) % 4 < 2
        const ramp = c.createLinearGradient(x, y, x + (v ? 0 : 8), y + (v ? 8 : 0))
        ramp.addColorStop(0, v ? '#555966' : '#393e46')
        ramp.addColorStop(0.42, v ? '#858793' : '#51545c')
        ramp.addColorStop(1, v ? '#6a6c77' : '#4b5058')
        c.fillStyle = ramp
        c.fillRect(x, y, 7.64, 7.69)
      }
  })
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.repeat.set(8, 8)
  carbon.map = weave
  for (const [name, m] of Object.entries({
    paint,
    dark,
    seal,
    chrome,
    glass,
    carbon,
    orange,
    accent,
  }))
    m.name = name
  return { paint, dark, seal, chrome, glass, carbon, orange, accent }
}
export type Finish = ReturnType<typeof createFinish>
