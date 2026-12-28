import type * as T from 'three'
import { V, patch, sweep, oval, mix, smooth, mat, type Finish } from './geometry'
import { hinge, group } from './surfaces'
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
  const { paint, dark, seal, chrome, carbon, accent } = f
  const skin = group(body, 'Front clamshell')
  patch(skin, 'Hood skin', paint, 72, 55, hoodPoint)
  // Tapered intake, with twin ridges and three ducts inside the carbon insert.
  const top = (u: number, v: number) => {
    const k = u * 2 - 1
    const x = mix(-1.918 + 0.044 * k ** 10, -1.017 - 0.061 * k ** 10, v)
    const z = k * mix(0.19, 0.424, v)
    const p = hoodPoint(0.5 + (0.5 * z) / getHoodWidth(x), (x + 2.17) / 1.339)
    const lift = (1 - k ** 10) * (0.006 + 0.074 * smooth(0, 0.47, v) * smooth(1, 0.42, v))
    p.y += 0.008 + lift * (0.43 + 0.57 * Math.exp(-(((Math.abs(k) - 0.37) / 0.155) ** 2)))
    return p
  }
  const insert = mat(0x0e1620, 0.56, 0.196)
  insert.name = 'Intake • spine'
  patch(skin, 'Intake plinth', insert, 64, 55, top)
  for (const t of [0, 1]) {
    sweep(skin, 'Intake seal', seal, 0.008, (v) => top(t, v))
    sweep(skin, 'Intake seal', seal, 0.008, (u) => top(u, t))
    sweep(skin, 'Scoop panel gap', dark, 0.003, (v) => hoodPoint(t, v))
    sweep(skin, 'Shutline', dark, 0.003, (u) => hoodPoint(u, t))
    const s = 2 * t - 1
    for (let j = 0; j < 4; j++) {
      const fn = (u: number, v: number) =>
        top(0.5 + s * (0.258 + 0.172 * u), 0.39 + j * 0.112 + v * 0.075 - 0.058 * u).add(
          V(0, 0.004 + 0.011 * v * (1 - (u * 2 - 1) ** 8), 0),
        )
      patch(skin, 'Cooling aperture', seal, 18, 6, fn)
      sweep(skin, 'Vent lip', j === 3 ? accent : carbon, 0.004, (u) => fn(u, 1), 18)
    }
    sweep(skin, 'Blade', chrome, 0.003, (v) =>
      top(0.5 + s * 0.184, 0.08 + 0.798 * v).add(V(0, 0.002, 0)),
    )
  }
  patch(skin, 'Divider', carbon, 12, 45, (u, v) =>
    top(0.469 + u * 0.062, 0.082 + 0.853 * v).add(V(0, 0.006, 0)),
  )
  const { axis, skin: lid } = hinge(car, 'Bonnet', 0.863, 1.055)
  const panel = (u: number, v: number) => {
    const z = 0.688 * (2 * v - 1),
      x = mix(0.863, 1.994, u)
    const p = getDeck(x, z)
    p.y += 0.004 + (0.019 + 0.074 * (1 - u) ** 2) * Math.sin(u * Math.PI) * (1 - (v * 2 - 1) ** 6)
    return p
  }
  const glass = mat(0xaed6ec, 0.14, 0.135)
  Object.assign(glass, {
    name: 'Engine display • silica',
    transparent: true,
    opacity: 0.245,
    depthWrite: false,
    forceSinglePass: true,
  })
  // A graphite gasket runs the full perimeter of the transparent engine cover.
  const outlet = (u: number, v: number) => {
    const q = 2 * v - 1
    return panel(
      mix(0.069 + 0.081 * q ** 10, 0.935 - 0.038 * q ** 10, u),
      0.5 + q * mix(0.374, 0.423, u),
    )
  }
  patch(lid, 'Engine display', glass, 50, 38, outlet, true).renderOrder = 4
  for (const t of [0, 1]) {
    const s = t * 2 - 1
    for (const end of [true, false]) {
      const out = (u: number) => (end ? panel(t, u) : panel(u, t))
      const rim = (u: number) => (end ? outlet(t, u) : outlet(u, t))
      patch(
        lid,
        'Clamshell rim',
        paint,
        48,
        7,
        (u, v) => out(u).lerp(rim(u), v),
        end ? t === 1 : t === 0,
      )
      patch(lid, 'Upper return', carbon, 48, 3, (u, v) => out(u).add(V(0, -0.029 * v, 0)))
      patch(lid, 'Hatch liner', dark, 48, 3, (u, v) =>
        out(u)
          .lerp(rim(u), v)
          .add(V(0, -0.027, 0)),
      )
      patch(lid, 'Lower return', seal, 48, 3, (u, v) => rim(u).add(V(0, -0.028 * v, 0)))
      sweep(lid, 'Lip', seal, 0.009, rim)
      sweep(lid, 'Outside gasket', seal, 0.005, out)
      patch(body, 'Engine well', carbon, 48, 12, (u, v) => {
        let p = out(u)
        p.y = mix(0.164, p.y - 0.019, v)
        return p
      })
      sweep(body, 'Bay seal', dark, 0.013, (u) => out(u).add(V(0, -0.025, 0)))
    }
    for (let j = 0; j < 9; j++) {
      const x = 1 + j * 0.113
      const p = getDeck(x, s * 0.706)
      oval(body, 'Cam fastener', chrome, p, 0.013, 0.005, 0.013, 12)
      if (j >= 7) continue
      const louvre = (u: number, v: number) => {
        const a = 0.12 + j * 0.093 + 0.04 * u + 0.028 * v
        return panel(a, 0.5 + s * (0.411 + 0.071 * u + 0.021 * a)).add(V(0, 0.005 + 0.009 * v, 0))
      }
      patch(lid, 'Heat relief', seal, 18, 4, louvre)
      sweep(lid, 'Vent lip', carbon, 0.003, (u) => louvre(u, 1), 12)
    }
    const piv = V(0.876, 1.028, s * 0.46)
    oval(body, 'Hatch hinge', dark, piv, 0.064, 0.031, 0.049, 16)
    oval(lid, 'Hinge', chrome, piv, 0.041, 0.024, 0.052, 16)
    sweep(
      lid,
      'Pull rail',
      chrome,
      0.008,
      (u) =>
        panel(0.31 + 0.28 * u, 0.5 + s * 0.47).add(V(0, -0.041 - 0.029 * Math.sin(u * Math.PI), 0)),
      28,
    )
  }
  return {
    skin,
    setStyle: (style: Style) => {
      insert.color.setHex(style === 'plain' ? 0x163254 : style === 'team' ? 0x071122 : 0x260e28)
      glass.color.setHex(style === 'plain' ? 0xf2b36e : style === 'team' ? 0x99e3fc : 0xebaae2)
    },
    setHood: (shut: boolean) => {
      axis.rotation.z = shut ? 0 : 1.13
    },
  }
}
