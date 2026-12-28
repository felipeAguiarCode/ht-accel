import * as T from 'three'
import { type Finish, add, patch, mix, sweep, V, mat, trace } from './geometry'
import { edge, hoodY, left } from './profile'
import { group } from './surfaces'
import type { Style } from './car'

export const sill = (u: number) => left - 0.142 * (1 - u * u)
export const cowl = (u: number, s: number) => {
  const x = sill(u),
    z = s * u * edge(x)
  return V(x, hoodY(x, z), z)
}
export function buildHood(body: T.Group, car: T.Group, f: Finish) {
  const steel = group(car, 'Bonnet'),
    deck = mat(0x373a3e, 0.799, 0.32)
  const stripe = mat(0x141721, 0.51, 0.234)
  const bolt = mat(0xd8d8da, 0.907, 0.233)
  const opening = (x: number) => mix(0.575, 0.696, (x + 2.3) / 1.395)
  const pt = (x: number, z: number, dy = 0) => V(x, hoodY(x, z) + dy, z)
  for (const s of [1, -1]) {
    const zone = (
      g: T.Group,
      m: T.Material,
      a: number,
      b: number,
      lo: (x: number) => number,
      hi: (x: number) => number,
      n = 21,
    ) => {
      patch(
        g,
        'Hood skin',
        m,
        n,
        7,
        (u, v) => {
          const x = mix(a, b, u)
          return pt(x, s * mix(lo(x), hi(x), v))
        },
        s > 0,
      )
    }
    const zero = () => 0
    zone(body, f.paint, -2.3, -0.905, opening, edge, 45)
    zone(steel, f.accent, -2.3, -1.98, zero, opening)
    zone(steel, f.accent, -1.98, -1.095, () => 0.591, opening)
    zone(steel, f.accent, -1.095, -0.905, zero, opening)
    const seam = (t: number) => {
      const x = mix(-2.3, -0.905, t)
      return pt(x, s * opening(x))
    }
    sweep(body, 'Hood clearance', f.seal, 0.0045, seam, 50)
    patch(body, 'Inner flange', deck, 44, 2, (u, v) => seam(u).add(V(0, -0.052 * v, s * 0.006 * v)))
    sweep(body, 'Hood clearance', f.dark, 0.0041, (t) => pt(-0.905, t * 0.696 * s), 30)
    sweep(
      steel,
      'V8 surround',
      f.chrome,
      0.006,
      (t) => pt(mix(-1.98, -1.095, t), 0.591 * s, 0.0005),
      32,
    )
    for (const x of [-1.98, -1.095]) {
      sweep(steel, 'V8 surround', f.chrome, 0.006, (t) => pt(x, t * 0.591 * s), 18)
      patch(steel, 'Turned edge', deck, 12, 2, (u, v) => pt(x, u * 0.591 * s, -0.028 * v))
    }
    for (let k = 0; k <= 9; k++) {
      const x = mix(-2.234, -0.964, k / 9),
        p = pt(x, (opening(x) - 0.017) * s, 0.001)
      const a = add(
        steel,
        'Hood pin',
        new T.CylinderGeometry(0.006, 0.007, 0.004, 8),
        bolt,
        ...p.toArray(),
      )
      a.rotation.z = Math.atan2(hoodY(x + 0.004, p.z) - hoodY(x - 0.004, p.z), 0.008)
    }
    patch(
      body,
      'Plenum',
      f.paint,
      32,
      11,
      (u, v) => {
        const x = mix(-0.905, sill(u), v)
        return pt(x, u * edge(x) * s)
      },
      s < 0,
    )
    for (let k = 0; k < 12; k++) {
      const z = s * (0.019 + k * 0.037)
      const a = pt(-0.868, z, 0.002),
        b = pt(-0.756, z, 0.002)
      trace(body, 'Cowl slit', f.seal, 0.009, [a, b], 6, false, 2)
      trace(
        body,
        'Cowl vane',
        stripe,
        0.005,
        [a.clone().add(V(0, 0.008, 0.006)), b.clone().add(V(0, 0.008, 0.006))],
        6,
        false,
        2,
      )
    }
    for (const x of [-2.214, -1.032]) {
      const z = s * (opening(x) + 0.073)
      for (const r of [0.031, 0.018, 0.009]) {
        const pin = add(
          body,
          'Pin fastener',
          new T.CylinderGeometry(r, r, 0.006, 22),
          r === 0.018 ? f.dark : f.chrome,
          ...pt(x, z, 0.001 + (0.031 - r) * 0.291).toArray(),
        )
        pin.rotation.z = Math.atan2(hoodY(x + 0.005, z) - hoodY(x - 0.005, z), 0.01)
      }
      const ring = add(
        body,
        'Retainer',
        new T.TorusGeometry(0.021, 0.0019, 6, 25),
        f.chrome,
        ...pt(x + 0.017, z, 0.013).toArray(),
      )
      ring.rotation.x = 1.46
      ring.rotation.y = 0.28
    }
  }
  return {
    setHood(visible: boolean) {
      steel.visible = visible
    },
    setStyle(style: Style) {
      stripe.color.setHex(
        style === 'glacier' ? 0x02b2e2 : style === 'inferno' ? 0xa61e08 : 0x303239,
      )
    },
  }
}
