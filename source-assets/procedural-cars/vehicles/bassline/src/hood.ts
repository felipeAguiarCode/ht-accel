import * as T from 'three'
import { type Finish, V, patch, mix, add, sweep, smooth, trace, mat } from './geometry'
import { edge, hoodY, left } from './profile'
import { hinge, facets } from './surfaces'
import { createHoodArt } from './graphics'
import type { Style } from './car'
const NOSE = -2.205,
  HINGE = -0.985,
  HALF = 0.705
export function cowl(u: number, s: number) {
  const x = mix(HINGE, left, u * u)
  return V(x, hoodY(x, u * edge(x)), s * u * edge(x))
}
export function buildHood(body: T.Group, car: T.Group, f: Finish) {
  const { axis, skin } = hinge(car, 'Bonnet', HINGE, hoodY(HINGE, HALF))
  const art = createHoodArt()
  const metal = mat(0x272933, 0.523, 0.386)
  const fn = (u: number, v: number) => {
    const x = mix(NOSE, HINGE, v),
      z = (2 * u - 1) * HALF
    return V(x, hoodY(x, z) + 0.018 * smooth(0.729, 0.623, Math.abs(z)) * Math.sin(v * Math.PI), z)
  }
  patch(skin, 'Bonnet shell', f.paint, 56, 37, fn)
  patch(skin, 'Hood graphics', art.material, 56, 37, (u, v) => fn(u, v).add(V(0, 0.00097, 0)))
  patch(skin, 'Pressed backing', metal, 36, 22, (u, v) => fn(u, v).add(V(0, -0.024, 0)), true)
  for (const [a, b, c, d] of [
    [0, 0, 0, 1],
    [1, 1, 0, 1],
    [0, 1, 0, 0],
    [0, 1, 1, 1],
  ]) {
    const side = (t: number) => fn(mix(a, b, t), mix(c, d, t))
    sweep(skin, 'Hood shut line', f.seal, 0.0039, side, 44)
    patch(skin, 'Hem', f.paint, 44, 3, (u, v) => side(u).add(V(0, -0.024 * v, 0)))
    sweep(body, 'Seal', f.seal, 0.011, (t) => side(t).add(V(0, -0.038, 0)), 42)
  }
  for (const s of [-1, 1]) {
    patch(
      body,
      'Fender return',
      f.paint,
      46,
      12,
      (u, v) => {
        const x = mix(NOSE, HINGE, u),
          z = mix(HALF, edge(x), v)
        return V(x, hoodY(x, z), s * z)
      },
      s > 0,
    )
    patch(
      body,
      'Cowl',
      f.paint,
      38,
      8,
      (u, v) => {
        const x = mix(HINGE, cowl(u, s).x, v),
          z = u * edge(x)
        return V(x, hoodY(x, z), s * z)
      },
      s < 0,
    )
    patch(body, 'Gutter', metal, 32, 3, (u, v) => {
      const x = mix(NOSE, HINGE, u)
      return V(x, hoodY(x, HALF) - 0.115 * v, s * HALF)
    })
    const { beam } = facets(skin, s)
    beam(metal, [HINGE, 0.979, 0.614], [-1.137, 0.946, 0.617], 0.018)
    trace(skin, 'Webbing', f.dark, 0.023, [
      V(-1.077, 0.962, 0.509 * s),
      V(-1.339, 0.972, 0.396 * s),
      V(-1.979, 0.948, 0.143 * s),
      V(-2.124, 0.906, 0.138 * s),
    ])
    sweep(
      skin,
      'Inner rib',
      f.dark,
      0.02,
      (u) => fn(s > 0 ? 0.932 : 0.068, mix(0.076, 0.902, u)).add(V(0, -0.036, 0)),
      28,
    )
    for (const x of [-2.1, -1.162]) {
      const z = 0.772 * s
      for (const r of [0.024, 0.017, 0.008]) {
        const o = add(
          body,
          'Quick lock',
          new T.CylinderGeometry(r, r, 0.006, 20),
          r === 0.017 ? f.seal : f.chrome,
          x,
          hoodY(x, z) + (0.024 - r) * 0.34,
          z,
        )
        o.rotation.z = x < -2 ? 0.218 : 0.049
      }
    }
  }
  return {
    setHood(visible: boolean) {
      axis.rotation.z = visible ? 0 : -1.126
    },
    setStyle: art.setStyle as (style: Style) => void,
  }
}
