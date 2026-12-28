import type * as T from 'three'
import { V, patch, sweep, oval, mix, smooth, mat, type Finish } from './geometry'
import { hinge, facets } from './surfaces'
import { getHoodWidth, getDeck } from './profile'
import type { Style } from './car'

export function hoodPoint(u: number, v: number) {
  const x = mix(-2.17, -0.831, v),
    t = u * 2 - 1
  const p = getDeck(x, getHoodWidth(x) * t)
  p.y +=
    0.004 +
    0.024 *
      smooth(-2.15, -1.808, x) *
      smooth(-0.846, -1.16, x) *
      (1 - smooth(0.55, 0.88, Math.abs(t)))
  return p
}
export function createBonnet(body: T.Group, car: T.Group, f: Finish) {
  const { carbon, dark, seal, chrome } = f
  const { skin, axis } = hinge(car, 'Bonnet', -0.825, 0.923)
  const base = mat(0x34353b, 0.471, 0.275)
  base.name = 'Carbon fibre • intake'
  base.map = carbon.map!.clone()
  base.map.repeat.set(6, 6)
  patch(skin, 'Power dome', base, 58, 42, hoodPoint)
  const inner = (u: number, v: number) => hoodPoint(u, v).add(V(0, -0.023, 0))
  patch(skin, 'Bonnet inner', carbon, 34, 34, inner, true)
  for (const e of [0, 1]) {
    for (const swap of [true, false]) {
      const rim = (t: number) => (swap ? hoodPoint(e, t) : hoodPoint(t, e))
      patch(skin, 'Hem', dark, 44, 2, (u, v) => rim(u).add(V(0, -0.023 * v, 0)))
      sweep(skin, 'Panel gap', seal, 0.005, rim, 48)
    }
    const s = 2 * e - 1
    const { beam } = facets(body, s)
    beam(dark, [-0.928, 0.827, 0.53], [-0.841, 0.903, 0.53], 0.027, 0.018)
    for (const v of [0.089, 0.888]) {
      const p = hoodPoint(0.5 + 0.415 * s, v)
      oval(skin, 'Bonnet latch', seal, p, 0.024, 0.008, 0.023, 18)
      oval(skin, 'Bonnet latch', chrome, p.clone().add(V(0, 0.008, 0)), 0.016, 0.006, 0.016, 18)
      oval(skin, 'Bonnet pin', dark, p.clone().add(V(0, 0.014, 0)), 0.011, 0.002, 0.004, 14)
    }
    sweep(
      skin,
      'Brace',
      dark,
      0.023,
      (u) => inner(0.5 + s * mix(0.02, 0.382, u), mix(0.883, 0.13, u)),
      23,
    )
    for (const h of [0.115, 0.919])
      sweep(skin, 'Box beam', dark, 0.018, (u) => inner(0.092 + 0.816 * u, h), 31)
    // Recess between the painted wings and the engine, above the suspension legs.
    patch(body, 'Fender web', dark, 44, 5, (u, v) => {
      const x = mix(-2.17, -0.831, u)
      return getDeck(x, getHoodWidth(x) * s).lerp(V(x, getDeck(x, 0.598).y - 0.054, s * 0.598), v)
    })
    patch(body, 'Engine well', carbon, 39, 9, (u, v) => {
      const x = mix(-2.17, -0.831, u)
      return V(x, mix(0.165, getDeck(x, 0.598).y - 0.054, v), s * 0.598)
    })
    sweep(
      body,
      'Gasket',
      seal,
      0.012,
      (u) => getDeck(mix(-2.17, -0.831, u), s * 0.606).add(V(0, -0.048, 0)),
      32,
    )
    for (let j = 0; j < 6; j++) {
      const x = -2.078 + 0.232 * j
      oval(
        body,
        'Fastener',
        chrome,
        getDeck(x, s * 0.635).add(V(0, -0.033, 0)),
        0.011,
        0.008,
        0.011,
        14,
      )
    }
    patch(body, 'Firewall', dark, 23, 6, (u, v) => {
      const x = e ? -0.833 : -2.152,
        z = mix(-0.719, 0.719, u)
      return V(x, mix(0.163, getDeck(x, z).y - 0.024, v), z)
    })
  }
  // Carbon vent with a slim, curved upper lip.
  const lip = (u: number, v: number) => {
    const z = (u - 0.5) * 0.93,
      x = -1.919 + z * z * 0.487 + v * 0.211
    return hoodPoint(0.5 + (0.5 * z) / getHoodWidth(x), (x + 2.17) / 1.339).add(
      V(0, 0.013 + 0.032 * (1 - v) ** 1.85 * smooth(0, 0.084, u) * smooth(1, 0.916, u), 0),
    )
  }
  patch(skin, 'Ram air', carbon, 44, 8, lip)
  patch(skin, 'Scoop', seal, 44, 2, (u, v) => {
    const p = lip(u, 0)
    p.y = mix(getDeck(p.x, p.z).y + 0.016, p.y, v)
    return p
  })
  sweep(skin, 'Edge', dark, 0.006, (u) => lip(u, 0))
  function setStyle(style: Style) {
    base.color.setHex(style === 'pulse' ? 0x3c1d61 : style === 'carbon' ? 0x28292c : 0x393b45)
  }
  return {
    skin,
    setStyle,
    setHood: (shut: boolean) => {
      axis.rotation.z = shut ? 0 : -1.013
    },
  }
}
