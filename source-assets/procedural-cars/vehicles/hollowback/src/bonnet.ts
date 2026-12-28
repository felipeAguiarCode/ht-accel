import type * as T from 'three'
import { V, patch, sweep, oval, mix, mat, spline, type Finish } from './geometry'
import { hinge, facets } from './surfaces'
import { getHoodWidth, getDeck } from './profile'
import type { Style } from './car'
// Distinctive plated spine between the two exposed cylinder banks.
const PROFILE = [
  [-2.17, 0.963, 0.131],
  [-2.071, 1.058, 0.128],
  [-1.935, 1.182, 0.123],
  [-1.781, 1.278, 0.113],
  [-1.612, 1.307, 0.107],
  [-1.288, 1.313, 0.107],
  [-1.135, 1.291, 0.111],
  [-1.017, 1.238, 0.106],
  [-0.882, 1.105, 0.09],
  [-0.831, 1.012, 0.078],
]
export function createBonnet(body: T.Group, car: T.Group, f: Finish) {
  const { paint, dark, seal, chrome, carbon } = f
  const { skin, axis } = hinge(car, 'Bonnet', -0.831, 1.016)
  const alloy = mat(0xe0e1e4, 0.85, 0.175)
  alloy.name = 'Hollowback • spine'
  const insert = mat(0xa5a9b2, 0.8, 0.244)
  insert.name = 'Hollowback • brushed aluminium'
  const trim = mat(0x302e35, 0.657, 0.24)
  trim.name = 'Hollowback • coach line'
  const span = (u: number) => mix(-2.17, -0.831, u)
  const bridge = (u: number, t: number) => {
    const x = span(u)
    return V(x, spline(PROFILE, x) - 0.013 * t * t - 0.022 * t ** 12, spline(PROFILE, x, 2) * t)
  }
  patch(skin, 'Polished backbone', alloy, 80, 34, (u, v) => bridge(u, v * 2 - 1), true)
  patch(skin, 'Backbone return', insert, 66, 12, (u, v) =>
    bridge(u, 2 * v - 1).add(V(0, -0.046, 0)),
  )
  for (const t of [0, 1]) {
    const s = t * 2 - 1
    patch(skin, 'Bridge edge', alloy, 80, 4, (u, v) => bridge(u, s).add(V(0, -0.046 * v, 0)))
    patch(skin, 'Bridge end', alloy, 22, 2, (u, v) => bridge(t, u * 2 - 1).add(V(0, -0.046 * v, 0)))
    sweep(skin, 'Rolled edge', chrome, 0.0055, (u) => bridge(u, s * 0.925))
    sweep(skin, 'Spine detail', trim, 0.0026, (u) => bridge(u, s * 0.69))
    const surface = (x: number, z: number) => getDeck(x, s * z).add(V(0, 0.004, 0))
    const frame = (u: number, v: number) => {
      const x = span(u)
      const z = mix(0.596 - 0.016 * (2 * u - 1) ** 8, getHoodWidth(x), v)
      return surface(x, z).add(V(0, 0.022 * (1 - v) ** 1.5, 0))
    }
    patch(skin, 'Hood surround', paint, 50, 14, frame, s > 0)
    for (const edge of [0, 1]) {
      const rail = (u: number) => frame(u, edge)
      patch(skin, 'Inner flange', edge ? dark : paint, 48, 3, (u, v) =>
        rail(u).add(V(0, -0.05 * v, 0)),
      )
      sweep(skin, 'Shutline', edge ? seal : insert, 0.006, rail, 60)
    }
    patch(skin, 'Panel backing', carbon, 50, 8, (u, v) => frame(u, v).add(V(0, -0.048, 0)), s < 0)
    // Pointed leading edge sweeps back from the chrome centreline.
    const nose = (u: number, v: number) => {
      const z = 0.595 * v
      const x = mix(-2.17, -2.049 + 0.184 * v ** 1.33, u)
      return surface(x, z).add(V(0, 0.087 * u ** 1.65 * (1 - v) + 0.02 * v ** 8, 0))
    }
    const apron = (u: number, v: number) => {
      const x = mix(-0.93 - 0.052 * v, -0.831, u)
      return surface(x, 0.594 * v).add(V(0, 0.023 * v ** 4 + 0.02 * (1 - u), 0))
    }
    for (const a of [nose, apron]) {
      patch(skin, 'Intake valley', paint, 22, 32, a, s > 0)
      const e = a === nose ? 1 : 0
      patch(skin, 'Duct wall', dark, 29, 3, (u, v) => a(e, u).add(V(0, -v * 0.088, 0)))
      sweep(skin, 'Moulding', chrome, 0.005, (v) => a(e, v))
    }
    patch(body, 'Bay insulation', dark, 45, 7, (u, v) => {
      const p = frame(u, 0)
      return V(p.x, mix(0.161, p.y - 0.026, v), s * (0.626 + 0.028 * v))
    })
    patch(body, 'Radiator surround', carbon, 24, 12, (u, v) =>
      V(t ? -0.816 : -2.12, mix(0.162, t ? 0.984 : 0.911, v), mix(-0.655, 0.655, u)),
    )
    sweep(body, 'Gasket', seal, 0.018, (u) => frame(u, 0.428).add(V(0, -0.052, 0)))
    const { beam } = facets(body, s)
    beam(chrome, [-0.967, 0.793, 0.638], [-0.846, 0.984, 0.651], 0.023, 0.014)
    for (let i = 0; i < 8; i++) {
      const p = frame(0.076 + i * 0.119, 0.39)
      oval(skin, 'Retainer', seal, p, 0.014, 0.007, 0.014, 14)
      oval(skin, 'Retainer', chrome, p.clone().add(V(0, 0.004, 0)), 0.011, 0.006, 0.011, 12)
    }
    for (const q of [0.031, 0.928]) {
      const p = bridge(q, s * 0.445)
      oval(skin, 'Quick release', dark, p, 0.014, 0.005, 0.014, 14)
      oval(skin, 'Quick release', chrome, p.clone().add(V(0, 0.004, 0)), 0.009, 0.005, 0.009, 12)
    }
  }
  patch(
    skin,
    'Crown inset',
    insert,
    60,
    7,
    (u, v) => bridge(0.031 + 0.925 * u, (v - 0.5) * 1.21).add(V(0, 0.002, 0)),
    true,
  )
  return {
    skin,
    setStyle: (style: Style) => {
      alloy.color.setHex(style === 'pulse' ? 0xd6bedf : style === 'rally' ? 0x43424a : 0xe3e7ec)
      insert.color.setHex(style === 'rally' ? 0x24242b : style === 'pulse' ? 0x9a72ad : 0xc2c4c6)
      trim.color.setHex(style === 'pulse' ? 0xff63a4 : style === 'rally' ? 0xfc2420 : 0x616570)
    },
    setHood: (shut: boolean) => {
      axis.rotation.z = shut ? 0 : -1.145
    },
  }
}
