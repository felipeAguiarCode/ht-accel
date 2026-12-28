import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { V, trace, add, mat, PI, patch, mix, oval, type XYZ, type Finish } from './geometry'
import { group, label, facets } from './surfaces'
import type { Style } from './car'
export function createPower(body: T.Group, f: Finish) {
  const root = group(body, 'V10 bay')
  const part = (name: string, color: number, metal = 0.64, rough = 0.285) => {
    const m = mat(color, metal, rough)
    m.name = name
    return m
  }
  const steel = part('Forged alloy', 0x959caa),
    cast = part('V10 • crankcase', 0x5c616d, 0.744, 0.361)
  const raw = part('Headers', 0xb58d6e, 0.823, 0.263),
    black = part('V10 • serpentine belt', 0x15161c, 0.18, 0.603),
    al = part('V10 • intake trumpets', 0xcfd9e1, 0.907, 0.196)
  const red = part('Terminal cap', 0xdc2311, 0.09, 0.453),
    inner = part('Engine bay', 0x151824, 0.409, 0.431)
  const cover = part('V10 • cam covers', 0x213cae, 0.612, 0.282)
  const emblem = label('Bassline • cam plaque', 768, 116, (c) => {
    c.textAlign = 'center'
    c.font = 'italic 900 89px Arial'
    c.fillStyle = '#f8fbff'
    c.fillText('T E K U   /   V10', 384, 92, 710)
  })
  const box = (m: T.Material, p: XYZ, d: XYZ, r = 0.005) =>
    add(root, m.name, new RoundedBoxGeometry(...d, 1, r), m, ...p)
  const cyl = (m: T.Material, p: XYZ, r: number, h: number, n = 18) =>
    add(root, m.name, new T.CylinderGeometry(r, r, h, n), m, ...p)
  const bolt = (p: XYZ, r = 0.011) => cyl(steel, p, r, 0.012, 6)
  box(inner, [-1.572, 0.266, 0], [1.245, 0.144, 1.29])
  box(inner, [-1.011, 0.61, 0], [0.043, 0.698, 1.467])
  box(cast, [-1.58, 0.555, 0], [0.735, 0.467, 0.493], 0.055)
  box(f.dark, [-2.148, 0.619, 0], [0.074, 0.523, 1.218])
  for (let i = -28; i <= 28; i++) {
    box(steel, [-2.125, 0.86, 0.0195 * i], [0.057, 0.072, 0.006], 0.002)
  }
  box(black, [-2.128, 0.897, 0], [0.068, 0.018, 1.161])
  for (const [y, z, r] of [
    [0.442, 0, 0.107],
    [0.645, 0.231, 0.072],
    [0.63, -0.224, 0.076],
    [0.726, 0, 0.052],
  ]) {
    for (const [x, k, m] of [
      [-1.975, 1, black],
      [-2.002, 0.807, steel],
      [-2.014, 0.612, cast],
      [-2.021, 0.215, f.chrome],
    ] as const) {
      cyl(m, [x, y, z], k * r, 0.028, 26).rotation.z = PI / 2
    }
  }
  for (const s of [1, -1]) {
    const a = facets(root, s)
    box(inner, [-1.585, 0.59, 0.663 * s], [1.14, 0.613, 0.081])
    box(f.carbon, [-1.563, 0.832, s * 0.568], [0.746, 0.132, 0.184], 0.033)
    box(f.dark, [-1.568, 0.739, 0.302 * s], [0.745, 0.195, 0.256], 0.033).rotation.x = 0.376 * s
    box(cover, [-1.562, 0.843, s * 0.328], [0.71, 0.115, 0.178], 0.036)
    box(inner, [-1.563, 0.902, s * 0.324], [0.514, 0.013, 0.098])
    patch(root, 'Cam plate', emblem, 4, 2, (u, v) =>
      V(-1.56 + s * (u - 0.5) * 0.488, 0.911, s * (0.324 - (v - 0.5) * 0.084)),
    )
    box(steel, [-1.568, 0.892, s * 0.398], [0.564, 0.016, 0.008])
    for (let k = 0; k < 5; k++) {
      const x = -1.849 + 0.144 * k,
        z = s * 0.122
      // Individual throttle bodies, rolled trumpets, butterfly and shaft.
      cyl(cast, [x, 0.83, z], 0.06, 0.12)
      cyl(cover, [x, 0.883, z], 0.061, 0.029)
      patch(root, 'Ram tube', al, 30, 6, (u, v) => {
        const r = 0.044 + 0.019 * v ** 3
        return V(x + r * Math.cos(PI * 2 * u), mix(0.895, 0.956, v), z + r * Math.sin(PI * 2 * u))
      })
      add(
        root,
        'Intake lip',
        new T.TorusGeometry(0.061, 0.004, 7, 30),
        f.chrome,
        x,
        0.955,
        z,
      ).rotation.x = PI / 2
      cyl(black, [x, 0.896, z], 0.043, 0.012)
      cyl(raw, [x, 0.913, z], 0.045, 0.004).rotation.z = 0.206
      a.beam(steel, [x, 0.918, 0.08], [x, 0.918, 0.164], 0.004)
      a.beam(f.orange, [x, 0.886, 0.212], [x, 0.819, 0.177], 0.009)
      for (const h of [0.265, 0.39]) bolt([x, 0.897, h * s], 0.006)
      trace(root, 'Primaries', raw, 0.026, [
        V(x, 0.622, 0.38 * s),
        V(x - 0.021, 0.608, 0.461 * s),
        V(x + 0.027, 0.428, 0.487 * s),
        V(x + 0.176, 0.336, 0.449 * s),
        V(-1.059, 0.301, 0.451 * s),
      ])
      trace(root, 'Coil wiring', black, 0.009, [
        V(x, 0.874, 0.419 * s),
        V(x, 0.828, 0.451 * s),
        V(x + 0.05, 0.762, 0.444 * s),
      ])
    }
    a.beam(steel, [-1.935, 0.892, 0.219], [-1.193, 0.892, 0.219], 0.014)
    a.beam(cover, [-1.936, 0.904, 0.223], [-1.193, 0.904, 0.223], 0.007)
    a.beam(black, [-1.916, 0.881, 0.01], [-1.188, 0.881, 0.01], 0.018)
    a.beam(black, [-1.998, 0.385, 0.094], [-1.998, 0.606, 0.285], 0.012)
    for (const r of [0.091, 0.073, 0.05, 0.03])
      cyl(
        r === 0.05 ? black : r === 0.03 ? f.orange : steel,
        [-1.369, 0.894 + (0.091 - r) * 0.47, s * 0.57],
        r,
        0.027,
      )
    for (let i = 0; i < 6; i++)
      bolt(
        [
          -1.369 + 0.078 * Math.sin((i * PI) / 3),
          0.921,
          (0.57 + 0.078 * Math.cos((i * PI) / 3)) * s,
        ],
        0.008,
      )
    trace(root, 'Coolant', black, 0.027, [
      V(-1.924, 0.685, 0.323 * s),
      V(-1.994, 0.779, 0.421 * s),
      V(-2.09, 0.801, 0.475 * s),
    ])
    for (let j = 0; j < 6; j++)
      box(steel, [-1.832 + 0.032 * j, 0.903, 0.575 * s], [0.008, 0.009, 0.139], 0.002)
    for (const x of [-1.085, -1.999]) {
      box(s === 1 ? inner : cast, [x, 0.758, s * 0.521], [0.141, 0.254, 0.238], 0.021)
      cyl(s === 1 ? red : f.orange, [x, 0.896, s * 0.532], 0.044, 0.035)
      for (const u of [-1, 1]) bolt([x + 0.051 * u, 0.887, s * 0.612])
    }
    a.beam(f.accent, [-1.355, 0.933, 0.56], [-1.112, 0.944, 0.319], 0.016)
    a.beam(al, [-1.112, 0.944, 0.319], [-1.112, 0.944, 0], 0.013)
    oval(root, 'Rail connector', steel, V(-1.135, 0.892, 0.222 * s), 0.033, 0.026, 0.033, 14)
  }
  return {
    setStyle(style: Style) {
      cover.color.setHex(style === 'plain' ? 0x1648b1 : style === 'pulse' ? 0xcf126c : 0xea5115)
    },
  }
}
