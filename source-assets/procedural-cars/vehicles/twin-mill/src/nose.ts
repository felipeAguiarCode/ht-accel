import * as T from 'three'
import { V, PI, mat, sweep, patch, mix, oval, type Finish } from './geometry'
import { group } from './surfaces'
import { FRONT as X, deck, side, sill, belt, width } from './profile'
import type { Style } from './car'
export function createNose(body: T.Group, f: Finish) {
  const { paint, seal, chrome, carbon, dark, accent } = f
  const mask = group(body, 'Sting nose')
  const teku = group(body, 'Teku • air dam', true),
    metal = group(body, 'Metal • chin spoiler', true)
  const bright = mat(0x322925, 0.34, 0.216),
    driving = mat(0x3c413d, 0.49, 0.113),
    amber = mat(0xcd3800, 0.4, 0.27)
  const grille = mat(0x252933, 0.62, 0.26)
  for (const s of [-1, 1]) {
    function face(u: number, v: number, d = 0) {
      const hi = side(X, belt(X), s),
        low = side(X, sill(X), s)
      const a = deck(X, s * width(X) * u)
      const foot = V(a.x + 0.118 * (1 - u ** 2), sill(X) - 0.058 * (1 - u ** 4), low.z * u)
      const p = foot.lerp(a, v)
      p.x += 0.037 * (1 - u ** 3) * Math.sin(v * PI) - d
      p.z += u * (side(X, mix(sill(X), belt(X), v), s).z - mix(low.z, hi.z, v))
      return p
    }
    patch(mask, 'Raked nose', paint, 58, 12, (u, v) => face(u, v), s > 0)
    const intake = (a: number, b: number, y0: number, y1: number, m: T.Material, d: number) => {
      patch(
        mask,
        'Recess',
        m,
        48,
        8,
        (u, v) => {
          const t = mix(a, b, u)
          return face(t, mix(y0, y1, v), d)
        },
        s > 0,
      )
    }
    intake(0.009, 0.938, 0.196, 0.778, seal, 0.0035)
    for (let j = 0; j < 4; j++)
      intake(0.037, 0.596, 0.263 + 0.115 * j, 0.278 + 0.115 * j, grille, 0.009)
    for (let i = 0; i < 14; i++)
      sweep(
        mask,
        'Radiator mesh',
        grille,
        0.002,
        (u) => face(0.042 + i * 0.041, mix(0.232, 0.737, u), 0.006),
        4,
      )
    for (const y of [0.184, 0.802])
      sweep(mask, 'Grille brow', chrome, 0.005, (u) => face(u * 0.948, y, 0.006), 53)
    sweep(mask, 'Nose spine', paint, 0.015, (u) => face(0, u, 0.009), 12)
    sweep(mask, 'Lower edge', dark, 0.012, (u) => face(u, 0.025, 0.001))
    const head = (a: number, w: number, m: T.Material, y = 0.476) => {
      const p = face(a, y, 0.015)
      const g = oval(mask, 'Lamp bezel', chrome, p, 0.022, 0.043, w, 28)
      g.rotation.y = s * 0.366
      const o = oval(
        mask,
        'Lenticular driving light',
        m,
        p.add(V(-0.006, 0, 0.004 * s)),
        0.023,
        0.035,
        w * 0.9,
        30,
      )
      o.rotation.y = s * 0.366
      for (let j = -3; j <= 3; j++) {
        const e = face(a + j * w * 0.217, y, 0.038)
        const fin = oval(mask, 'Fresnel line', m, e, 0.002, 0.022, 0.002, 8)
        fin.rotation.z = -0.15
      }
    }
    head(0.679, 0.069, bright)
    head(0.829, 0.067, driving)
    head(0.917, 0.016, amber)
    const top = (u: number, v: number, h = 0.0028) =>
      deck(mix(-2.42 + 0.013 * v, -2.182 + 0.051 * v, u), s * mix(0.57 + 0.054 * u, 0.892, v)).add(
        V(0, h, 0),
      )
    patch(mask, 'Flush lamp cover', dark, 18, 18, (u, v) => top(u, v), s > 0)
    patch(
      mask,
      'Pop-up doors',
      paint,
      18,
      18,
      (u, v) => top(mix(0.016, 0.984, u), mix(0.014, 0.986, v), 0.0053),
      s > 0,
    )
    for (let j = 0; j < 3; j++) {
      patch(
        mask,
        'NACA vents',
        seal,
        18,
        4,
        (u, v) => {
          const x = -2.025 + j * 0.047 + 0.027 * u + 0.024 * v
          return deck(x, s * mix(0.209, 0.57, u)).add(V(0, 0.003, 0))
        },
        s > 0,
      )
    }
    for (const [g, m, h] of [
      [teku, f.orange, 0.164],
      [metal, carbon, 0.175],
    ] as const) {
      const dam = (u: number, v: number) =>
        face(u, 0.218, 0.025).add(V(-0.078 * v, -v * h + 0.005, s * v * 0.057 * u))
      const inlet = (u: number, v: number) => {
        const w = (2 * v - 1) ** 6
        return dam(
          mix(0.071 + 0.035 * w + 0.026 * v, 0.821 - 0.035 * w - 0.092 * v, u),
          0.139 + 0.67 * v,
        ).add(V(-0.005, 0, 0.004 * s))
      }
      patch(g, 'Cooling duct', seal, 42, 12, inlet, s < 0)
      for (let i = 0; i < 3; i++) {
        sweep(
          g,
          'Dam grille',
          grille,
          0.005,
          (u) => inlet(u, 0.234 + 0.257 * i).add(V(-0.003, 0, 0)),
          23,
        )
      }
      for (const v of [0, 1]) sweep(g, 'Bezel', carbon, 0.007, (u) => inlet(u, v), 22)
      for (const a of [0.259, 0.673]) {
        const p = dam(a, 0.074).add(V(-0.009, 0, 0)),
          q = dam(a, 1).add(V(-0.056, 0.004, 0))
        sweep(g, 'Splitter stay', chrome, 0.007, (u) => p.clone().lerp(q, u), 6)
        for (const e of [p, q]) oval(g, 'Clevis', chrome, e, 0.013, 0.011, 0.014, 10)
      }
      for (const t of [0.055, 0.164, 0.359, 0.54, 0.703, 0.861, 0.956]) {
        const p = dam(t, 0.068).add(V(-0.004, 0, 0))
        oval(g, 'Air dam fastener', chrome, p, 0.006, 0.006, 0.006, 8)
      }
      const fillet = (u: number, v: number) => {
        const x = mix(-2.5, -1.978, u)
        const p = side(x, mix(sill(x) - 0.021, 0.305, 1 - v), s)
        return dam(1, v)
          .lerp(p, u ** 0.622)
          .add(V(0, 0, 0.024 * s * Math.sin(u * PI) + 0.005 * s))
      }
      patch(g, 'Dam return', m, 18, 8, fillet, s > 0)
      sweep(g, 'Blade return', carbon, 0.014, (u) => fillet(u, 1), 21)
      patch(g, 'Splitter floor', dark, 24, 2, (u, v) =>
        dam(u, 1).lerp(V(-2.042, 0.112, s * u * 0.967), v),
      )
      sweep(g, 'Bumper cap', dark, 0.012, (u) => dam(u, 0))
      patch(
        g,
        'Splitter',
        m,
        46,
        6,
        (u, v) => {
          const p = face(u, 0.218, 0.025)
          p.y -= v * h - 0.005
          p.x -= 0.078 * v
          p.z += s * v * 0.057 * u
          return p
        },
        s > 0,
      )
      patch(
        g,
        'Chin lip',
        carbon,
        46,
        4,
        (u, v) => {
          const p = face(u, 0.218, 0.025)
          p.y -= h - 0.005
          p.x -= 0.078 * v + 0.066
          p.z += s * (0.057 + 0.028 * v) * u
          return p
        },
        s > 0,
      )
      sweep(g, 'Front piping', accent, 0.007, (u) =>
        face(u, 0.218, 0.025).add(V(-0.144, -h + 0.009, s * 0.085 * u)),
      )
    }
    for (let j = 0; j < 2; j++) {
      patch(
        metal,
        'Canard',
        carbon,
        18,
        3,
        (u, v) => {
          const x = mix(-2.3, -2.002, u),
            y = 0.298 + 0.108 * u * u + 0.076 * j
          return side(x, y, s).add(V(0, 0.024 * v, s * 0.063 * v))
        },
        s > 0,
      )
    }
  }
  const coin = deck(-2.288, 0).add(V(0, 0.006, 0))
  oval(mask, 'Badge', chrome, coin, 0.064, 0.009, 0.063, 24).rotation.z = 0.29
  oval(mask, 'Enamel', seal, coin.add(V(0, 0.004, 0)), 0.055, 0.008, 0.054, 24).rotation.z = 0.29
  for (const s of [-1, 1])
    sweep(
      mask,
      'Twin emblem',
      accent,
      0.007,
      (u) => deck(-2.33 + 0.084 * u, s * (0.009 + u * 0.018)).add(V(0, 0.017, 0)),
      12,
    )
  let mode: Style = 'plain',
    kit = true
  function setKit(on: boolean) {
    kit = on
    metal.visible = kit && mode === 'metal'
    teku.visible = kit && mode === 'teku'
  }
  function setStyle(s: Style) {
    mode = s
    setKit(kit)
    bright.emissive.setHex(s === 'teku' ? 0x8edefc : 0xffebc5)
    driving.emissive.copy(bright.emissive)
    amber.emissive.setHex(0xff5508)
  }
  function lights(on: boolean, _stop: boolean, high: boolean, park: boolean) {
    bright.emissiveIntensity = high ? 8 : on ? 3 : 0.072
    driving.emissiveIntensity = high ? 7 : on ? 2 : 0.038
    amber.emissiveIntensity = on || park ? 2 : 0.133
  }
  return { setKit, setStyle, lights }
}
