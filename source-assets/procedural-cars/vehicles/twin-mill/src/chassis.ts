import * as T from 'three'
import { V, mix, PI, patch, mat, sweep, trace, add, type Finish } from './geometry'
import { FRONT, BACK, hubs, belt, sill, width, deck, side, archFloor } from './profile'
import { group } from './surfaces'
import { createCanopy } from './canopy'
import { createLivery } from './livery'
import type { Style } from './car'

export function createChassis(body: T.Group, car: T.Group, f: Finish) {
  const { paint, chrome, seal, carbon, accent, dark } = f
  const shell = group(body, 'Glassfibre monocoque')
  const teku = group(body, 'Teku • ground effects', true),
    metal = group(body, 'Maniacs • hot rod', true)
  const tips = mat(0x261d19, 0.52, 0.35),
    heat = mat(0x070604, 0.22, 0.43),
    steel = mat(0xb6b4af, 0.92, 0.219)
  const H0 = -1.75,
    H1 = -0.35,
    C0 = -0.14,
    C1 = 1.47
  for (const s of [-1, 1]) {
    function sheet(a: number, b: number, inner: number, out?: number) {
      patch(
        shell,
        'Coachwork',
        paint,
        Math.max(4, Math.ceil((b - a) * 31)),
        out ? 6 : 52,
        (u, v) => {
          const x = mix(a, b, u)
          return deck(x, s * mix(inner, out ?? width(x), v))
        },
        s > 0,
      )
    }
    sheet(FRONT, H0, 0)
    sheet(H0, H1, 0.788)
    sheet(H0, H1, 0, 0.062)
    sheet(H1, C0, 0)
    sheet(C0, C1, 0.655)
    sheet(C1, BACK, 0)
    // Stepped recesses, rolled edge and weatherstrip around the exposed blocks.
    for (const [a, b, lo, hi, drop] of [
      [H0, H1, 0.062, 0.788, 0.423],
      [C0, C1, 0, 0.655, 0.204],
    ]) {
      for (let i = 0; i < 4; i++) {
        if (!lo && i === 2) continue
        const lip = (u: number) =>
          deck(
            i < 2 ? (i ? b : a) : mix(a, b, u),
            s * (i >= 2 ? (i === 2 ? lo : hi) : mix(lo, hi, u)),
          )
        patch(shell, 'Engine bay liner', seal, 36, 3, (u, v) => {
          const p = lip(u)
          p.y = mix(p.y, drop, v)
          return p
        })
        sweep(shell, 'Reveal', lo ? steel : seal, lo ? 0.007 : 0.015, lip)
      }
      patch(shell, 'Floor', dark, 3, 3, (u, v) => V(mix(a, b, u), drop, s * mix(lo, hi, v)), s > 0)
    }
    // Vary the sampling rate at each vertical tangent of the wheel openings.
    for (const [start, end] of [
      [H0, H0 + 0.066],
      [H1 - 0.132, H1],
    ]) {
      const liner = (u: number, v: number) =>
        deck(mix(start, end, v), s * mix(0.068, 0.786, u)).add(V(0, -0.016, 0))
      patch(shell, 'Service cowl', carbon, 30, 5, liner, s < 0)
      for (const j of [0.035, 0.194, 0.805, 0.965]) {
        const p = liner(j, 0.43)
        add(
          shell,
          'Captive bolt',
          new T.CylinderGeometry(0.009, 0.009, 0.008, 6),
          steel,
          p.x,
          p.y + 0.004,
          p.z,
        )
      }
      for (let i = 0; i < 7; i++)
        sweep(
          shell,
          'Service slot',
          seal,
          0.006,
          (u) => liner(0.26 + 0.077 * i, mix(0.18, 0.79, u)).add(V(0, 0.002, 0)),
          5,
        )
    }
    const xs: number[] = []
    function span(a: number, b: number, n: number, mode = 0) {
      for (let j = 0; j < n; j++) {
        const u = j / n
        xs.push(
          mix(
            a,
            b,
            mode === 1
              ? (1 - Math.cos(PI * u)) * 0.5
              : mode === 2
                ? 1 - (1 - u) ** 2
                : mode === 3
                  ? u * u
                  : u,
          ),
        )
      }
    }
    let x0 = FRONT
    for (const a of hubs) {
      const l = a.x - a.w,
        r = a.x + a.w
      span(x0, l - 0.071, Math.ceil((l - 0.071 - x0) * 40))
      span(l - 0.071, l, 11, 2)
      span(l, r, 64, 1)
      span(r, r + 0.071, 11, 3)
      x0 = r + 0.071
      const ax = (u: number) =>
        u < 0.1
          ? l - 0.071 * (1 - u * 10) ** 2
          : u > 0.9
            ? r + 0.071 * ((u - 0.9) * 10) ** 2
            : a.x - a.w * Math.cos(((u - 0.1) * PI) / 0.8)
      const arch = (u: number, h = 0) => {
        const x = ax(u)
        return side(x, archFloor(x) + h, s)
      }
      patch(shell, 'Arch return', paint, 106, 5, (u, v) =>
        arch(u, 0.001).add(V(0, -0.009 * v, -s * 0.033 * v)),
      )
      patch(shell, 'Wheel tub', seal, 106, 6, (u, v) => {
        const p = arch(u)
        p.z = mix(p.z, s * 0.68, v)
        p.y = Math.min(p.y - 0.007, deck(p.x, p.z).y - 0.012)
        return p
      })
      patch(shell, 'Tub liner', seal, 84, 3, (u, v) => {
        const p = arch(u)
        p.z = s * 0.671
        p.y = mix(Math.min(p.y, deck(p.x, p.z).y - 0.01), 0.153, v)
        return p
      })
      sweep(shell, 'Wheel lip', paint, 0.012, (u) => arch(u, 0.008), 120)
      sweep(shell, 'Pinch weld', dark, 0.007, (u) => arch(u).add(V(0, -0.004, -s * 0.023)), 98)
      patch(metal, 'Wide arch armour', carbon, 100, 6, (u, v) =>
        arch(u, 0.005 + 0.029 * v).add(V(0, 0, s * (0.019 - 0.009 * v))),
      )
      sweep(
        teku,
        'Cobalt wheel arch band',
        f.orange,
        0.006,
        (u) => arch(u, 0.022).add(V(0, 0, 0.004 * s)),
        96,
      )
      for (let i = 1; i < 12; i++) {
        const p = arch(i / 12, 0.02)
        const o = add(
          metal,
          'Fender bolt',
          new T.CylinderGeometry(0.008, 0.008, 0.007, 8),
          steel,
          p.x,
          p.y,
          p.z + s * 0.016,
        )
        o.rotation.x = PI * 0.5
      }
    }
    span(x0, BACK, 22)
    xs.push(BACK)
    patch(
      shell,
      'Quarter panels',
      paint,
      xs.length - 1,
      28,
      (u, v) => {
        const x = xs[Math.round(u * (xs.length - 1))]
        return side(x, mix(archFloor(x), belt(x), v), s)
      },
      s < 0,
    )
    patch(shell, 'Undertray', dark, xs.length - 1, 4, (u, v) => {
      const x = xs[Math.round(u * (xs.length - 1))],
        y = sill(x)
      const p = side(x, y, s)
      p.z *= v * (archFloor(x) > y + 0.0001 ? 0.58 : 1)
      return p
    })
    const edge = (u: number) => {
      const x = mix(-0.974, 1.053, u)
      return side(x, sill(x) + 0.024, s)
    }
    for (const [g, t, h] of [
      [shell, steel, 0.014],
      [teku, accent, 0.036],
      [metal, carbon, 0.043],
    ] as const) {
      patch(
        g,
        'Sill blade',
        t,
        35,
        4,
        (u, v) => {
          const p = edge(u)
          p.z += s * (0.042 + 0.112 * v) * Math.sin(PI * u) ** 0.5
          p.y += v * h - h - 0.01
          return p
        },
        s > 0,
      )
    }
    // Four individual swept, ceramic-lined pipes exit just ahead of each rear wheel.
    for (let i = 0; i < 4; i++) {
      const ys = 0.199 + i * 0.067
      const x = -0.91 + i * 0.143,
        xe = 0.367 + i * 0.139
      const points = [
        V(x, 0.548, s * 0.69),
        V(x, 0.49, s * 0.852),
        V(x + 0.037, ys + 0.096, s * 0.967),
        V(x + 0.118, ys + 0.019, s * 0.99),
        V(x + 0.288, ys, s * 0.975),
        V(xe - 0.21, ys, s * 0.991),
        V(xe - 0.087, ys + 0.009, s * 1.01),
        V(xe, ys + 0.032, s * 1.065),
      ]
      trace(shell, 'Four-into-four • header ' + i, chrome, 0.0315, points, 16, false, 44)
      const start = points[7],
        axis = V(0.726, 0.229, s * 0.648).normalize()
      const nozzle = (rad: number, len: number, offset: number, m: T.Material, open = true) => {
        const p = start.clone().addScaledVector(axis, offset)
        const piece = add(
          shell,
          'Slash cut • exhaust',
          new T.CylinderGeometry(rad, rad, len, 36, 1, open),
          m,
          p.x,
          p.y,
          p.z,
        )
        piece.quaternion.setFromUnitVectors(V(0, 1, 0), axis)
      }
      nozzle(0.036, 0.116, -0.001, steel)
      nozzle(0.038, 0.008, 0.055, chrome)
      nozzle(0.032, 0.082, 0.017, tips)
      nozzle(0.0325, 0.004, 0.027, heat, false)
      nozzle(0.035, 0.004, 0.052, steel)
      nozzle(0.036, 0.007, -0.051, chrome)
    }
    for (const x of [-0.194, 0.148]) {
      sweep(
        shell,
        'Exhaust strap',
        steel,
        0.009,
        (u) => V(x, 0.162 + u * 0.265, s * (0.963 + 0.046 * Math.sin(PI * u) ** 0.26)),
        14,
      )
    }
    for (const g of [teku, metal])
      for (let i = 0; i < 3; i++)
        patch(
          g,
          'Corner vanes',
          g === teku ? accent : carbon,
          19,
          3,
          (u, v) => {
            const x = mix(0.809 + i * 0.071, 0.966 + i * 0.06, u),
              y = 0.31 + 0.33 * u + 0.013 * i
            return side(x, y + 0.034 * v, s).add(V(0, 0, s * (v * 0.055 + 0.007)))
          },
          s < 0,
        )
  }
  const lid = createCanopy(body, car, f),
    ink = createLivery(body, f)
  let kit = true,
    style: Style = 'plain'
  function setKit(on: boolean) {
    kit = on
    teku.visible = on && style === 'teku'
    metal.visible = on && style === 'metal'
  }
  function setStyle(mode: Style) {
    style = mode
    setKit(kit)
    lid.setStyle(mode)
    ink.setStyle(mode)
    steel.color.setHex(mode === 'metal' ? 0xc1874a : 0xc5cbd3)
    heat.emissive.setHex(mode === 'teku' ? 0x00adff : 0xff4307)
  }
  function setBoost(v: number) {
    heat.emissiveIntensity = 5.2 * v
    tips.emissive.copy(heat.emissive)
    tips.emissiveIntensity = 0.56 * v
  }
  return { setKit, setStyle, setBoost, setCanopy: lid.setCanopy, setGlazing: lid.setGlazing }
}
