import * as T from 'three'
import { V, XYZ, patch, add, mat, tex } from './geometry'

export function group(parent: T.Object3D, name: string, dynamic = false) {
  const g = new T.Group()
  parent.add(g)
  g.name = name
  if (dynamic) g.userData.dynamic = true
  return g
}
export function hinge(car: T.Group, name: string, x: number, y: number) {
  const axis = group(car, name)
  axis.position.set(x, y, 0)
  const skin = group(axis, name + ' • shell')
  skin.position.set(-x, -y, 0)
  return { axis, skin }
}
type Point = T.Vector3
export type Field = (u: number, v: number) => Point
export function facets(root: T.Object3D, s: number) {
  const point = (p: XYZ) => V(p[0], p[1], s * p[2])
  const panel = (m: T.Material, pts: XYZ[], edging = 0, label = 'Fold') => {
    const ps = pts.map(point),
      normal = V(0, 0, 0)
    for (let i = 0; i < ps.length; i++) normal.add(ps[i].clone().cross(ps[(i + 1) % ps.length]))
    const k = normal.toArray().map(Math.abs)
    const main = k.indexOf(Math.max(...k))
    const uv = ps.map(
      (p) => new T.Vector2(p.getComponent((main + 1) % 3), p.getComponent((main + 2) % 3)),
    )
    const g = new T.BufferGeometry().setFromPoints(ps)
    const idx = T.ShapeUtils.triangulateShape(uv, []).flat()
    g.setIndex(idx)
    g.setAttribute(
      'uv',
      new T.Float32BufferAttribute(
        uv.flatMap((q) => [q.x, q.y]),
        2,
      ),
    )
    g.computeVertexNormals()
    if (edging) for (let i = 0; i < ps.length; i++) rod(m, ps[i], ps[(i + 1) % ps.length], edging)
    return add(root, label, g, m)
  }
  function rod(m: T.Material, a: Point, b: Point, r: number, r2 = r) {
    const d = b.clone().sub(a)
    const part = add(root, 'Strut', new T.CylinderGeometry(r2, r, d.length(), 10), m)
    part.position.copy(a).lerp(b, 0.5)
    part.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
    return part
  }
  const beam = (m: T.Material, a: XYZ, b: XYZ, r: number, r2 = r) =>
    rod(m, point(a), point(b), r, r2)
  function quad(m: T.Material, a: XYZ, b: XYZ, c: XYZ, d: XYZ, bulge = 0) {
    const pa = point(a),
      pb = point(b),
      pc = point(c),
      pd = point(d)
    return patch(root, 'Aero panel', m, 12, 5, (u, v) =>
      pa
        .clone()
        .lerp(pb, u)
        .lerp(pd.clone().lerp(pc, u), v)
        .add(V(0, bulge * Math.sin(u * Math.PI), 0)),
    )
  }
  return { point, panel, beam, quad }
}
export function ribbon(
  g: T.Group,
  m: T.Material,
  fn: Field,
  left: (u: number) => number,
  right: (u: number) => number,
  offset: number,
  s: number,
) {
  patch(g, 'Livery', m, 54, 5, (u, v) => {
    const t = left(u) * (1 - v) + right(u) * v
    return fn(u, t).add(V(0, offset, s * offset * t))
  })
}
export function label(
  name: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const m = mat(0xffffff, 0.13, 0.29)
  m.name = name
  m.map = tex(w, h, draw)
  m.alphaTest = 0.4
  return m
}
export function wordmark(name: string, text: string, ink: string) {
  return label(name, 1024, 192, (c) => {
    c.font = 'italic 900 119px Arial'
    c.fillStyle = ink
    c.textAlign = 'center'
    c.translate(512, 0)
    c.scale(950 / c.measureText(text).width, 1)
    c.fillText(text, 0, 137)
  })
}
