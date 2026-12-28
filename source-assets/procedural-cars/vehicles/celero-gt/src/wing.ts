import * as T from 'three'
import { type Finish, mat, smooth, V, patch, sweep, PI, oval } from './geometry'
import { group, facets, wordmark, label } from './surfaces'
import { type Style } from './car'
import { teku } from './livery'

export function aerofoil(body: T.Group, car: T.Group, f: Finish) {
  const graphite = mat(0x131520, 0.418, 0.233),
    tint = mat(0x181d2a, 0.36, 0.24),
    steel = mat(0x737582, 0.74, 0.29)
  tint.name = 'Wing endplates'
  const lift = group(car, 'Active wing')
  const supports = group(car, 'Actuators')
  const names: Record<Style, T.Group> = {
    plain: group(lift, 'Standard blade'),
    teku: group(lift, 'Teku blade'),
    apex: group(lift, 'Apex blade'),
  }
  const badges: Record<Style, T.Group> = {
    plain: group(names.plain, 'Celero insignia'),
    teku: group(names.teku, 'Teku insignia'),
    apex: group(names.apex, 'Apex insignia'),
  }
  const designs = {
    plain: wordmark('GT • foil', 'CELERO   GT', '#abb2bb'),
    teku: wordmark('Teku foil', 'T E K U', '#f7fbff'),
    apex: wordmark('Apex foil', 'A P E X   0 9', '#fcf3ff'),
  }
  const emblem = label('Teku graphic', 256, 256, (c) => teku(c, 128, 128, 237, 0))
  for (const s of [-1, 1]) {
    const base = facets(body, s)
    base.panel(
      graphite,
      [
        [1.702, 0.68, 0.513],
        [1.975, 0.795, 0.513],
        [2.013, 0.73, 0.513],
        [1.953, 0.617, 0.513],
      ],
      0.023,
      'Swan neck',
    )
    base.beam(steel, [1.96, 0.672, 0.509], [2.062, 0.886, 0.509], 0.024, 0.021)
    base.beam(graphite, [1.96, 0.672, 0.509], [2.006, 0.783, 0.509], 0.032)
    const mount = facets(supports, s)
    mount.beam(steel, [1.988, 0.738, 0.509], [2.061, 0.932, 0.509], 0.016)
    mount.beam(graphite, [2.054, 0.913, 0.459], [2.054, 0.913, 0.56], 0.028)
    for (const mode of ['plain', 'teku', 'apex'] as const) {
      const root = names[mode],
        blade = mode === 'plain' ? graphite : tint
      const half = mode === 'teku' ? 0.993 : mode === 'apex' ? 0.917 : 0.887
      const foil = (u: number, v: number, h = 0) => {
        const z = u * half,
          step = smooth(0.219, 0.378, z)
        const chord = 0.245 + 0.03 * step + (mode === 'apex' ? 0.03 : 0)
        const x = -0.095 + 0.041 * step + chord * v - 0.077 * u ** 6
        const y =
          0.044 * step - 0.039 * (1 - step) + 0.052 * v - 0.009 * Math.sin(PI * v) + 0.013 * u ** 6
        return V(x, y + h, z * s)
      }
      const lower = (u: number, v: number) => foil(u, v, -0.019 - 0.025 * Math.sin(PI * v) ** 0.624)
      patch(root, 'Cranked airfoil', blade, 65, 14, foil, s < 0)
      patch(root, 'Pressure face', blade, 65, 14, lower, s > 0)
      for (const v of [0, 1]) {
        patch(root, 'Wing edge', blade, 65, 3, (u, t) => foil(u, v).lerp(lower(u, v), t))
        sweep(root, 'Radius', blade, 0.01, (t) => foil(t, v, -0.01))
      }
      const piece = facets(root, s)
      piece.panel(
        tint,
        [
          [-0.142, -0.023, half],
          [-0.102, 0.12, half],
          [0.115, 0.16, half],
          [0.178, 0.11, half],
          [0.194, -0.023, half],
        ],
        0.011,
        'Endplate',
      )
      if (mode === 'teku') {
        patch(root, 'Secondary element', graphite, 48, 6, (u, v) =>
          foil(u, 0.827 + 0.289 * v, 0.042 + v * 0.025),
        )
        patch(
          badges.teku,
          'Teku mark',
          emblem,
          9,
          4,
          (u, v) => V(-0.066 + 0.171 * (s > 0 ? u : 1 - u), 0.005 + 0.125 * v, s * (half + 0.003)),
          s < 0,
        )
        piece.beam(f.chrome, [0.041, 0.085, half], [0.041, 0.163, half], 0.005)
      }
      if (mode === 'apex') patch(root, 'Gurney', tint, 53, 2, (u, v) => foil(u, 1, 0.033 * v))
      for (const [x, y] of [
        [-0.089, 0.048],
        [0.118, 0.087],
      ])
        oval(root, 'Fastener', steel, V(x, y, s * (half + 0.011)), 0.011, 0.011, 0.004, 10)
      patch(
        badges[mode],
        'Wing graphics',
        designs[mode],
        31,
        5,
        (u, v) => foil(0.458 + 0.433 * (s > 0 ? 1 - u : u), 0.75 - 0.44 * v, 0.002),
        s < 0,
      )
    }
  }
  const raiseSpoiler = (n: number) => {
    lift.position.set(2.078 + 0.036 * n, 0.882 + 0.107 * n, 0)
    lift.rotation.z = -0.14 * n
    supports.position.set(0.036 * n, 0.107 * n, 0)
  }
  raiseSpoiler(0)
  function setStyle(mode: Style, show: boolean) {
    tint.color.setHex(mode === 'plain' ? 0x161821 : mode === 'teku' ? 0x154aba : 0xc530a8)
    for (const [key, g] of Object.entries(names)) g.visible = key === mode
    for (const g of Object.values(badges)) g.visible = show
  }
  return { raiseSpoiler, setStyle }
}
