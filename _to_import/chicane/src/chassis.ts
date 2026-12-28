import * as T from 'three'
import type { Style } from './car'
import { V, PI, patch, add, mix, mat, sweep, oval, type Finish } from './geometry'
import { group, facets, hinge } from './surfaces'
import { getDeck, getWide, getSide, getCowl, getEdge, getHoodWidth } from './profile'
import { createWing } from './wing'
import { createLivery } from './livery'
import { createCanopy } from './canopy'
import { createBonnet } from './bonnet'
const DL = -0.786,
  DR = 0.72
export function createChassis(body: T.Group, car: T.Group, f: Finish) {
  const { paint, accent, chrome, dark, seal, carbon } = f
  const base = group(body, 'Chicane • monocoque')
  const team = group(body, 'Team • outriggers', true),
    track = group(body, 'Sakura • rocker fins', true)
  const rail = (g: T.Group, m: T.Material, r: number, fn: (u: number) => T.Vector3, n = 42) =>
    sweep(g, 'Shutline', m, r, fn, n)
  const traceRail = (m: T.Material, r: number, fn: (u: number) => T.Vector3, n = 48) =>
    rail(base, m, r, fn, n)
  const blade = mat(0x0e0f15, 0.336, 0.19)
  blade.name = 'Sill lamp'
  const shells: T.Group[] = [],
    axes: T.Group[] = []
  for (const s of [-1, 1]) {
    const { axis, skin: door } = hinge(car, s > 0 ? 'Door_L' : 'Door_R', DL, 0.354)
    axis.position.z = s * 0.958
    door.position.z = -s * 0.958
    axes.push(axis)
    shells.push(door)
    const deck = (g: T.Group, x1: number, x2: number, w: (x: number) => number, n = 34) => {
      const panel = patch(
        g,
        'Shoulder',
        paint,
        n,
        24,
        (u, v) => {
          const x = mix(x1, x2, u)
          return getDeck(x, s * mix(w(x), getWide(x), v))
        },
        s > 0,
      )
      const { position, normal } = panel.geometry.attributes
      for (let j = 0; j < position.count; j++) {
        const x = position.getX(j),
          z = position.getZ(j),
          d = 0.0012
        const N = V(
          getDeck(x - d, z).y - getDeck(x + d, z).y,
          2 * d,
          getDeck(x, z - d).y - getDeck(x, z + d).y,
        ).normalize()
        normal.setXYZ(j, N.x, N.y, N.z)
      }
    }
    deck(base, -2.17, -0.831, getHoodWidth, 54)
    // Fit the extractors to the front fender, outside the intake insert.
    const fender = (x: number, z: number, height: number) => getDeck(x, s * z).add(V(0, height, 0))
    const archVent = (u: number, v: number, h: number) => {
      const border = 0.02 * (2 * v - 1) ** 10
      const x = mix(-1.556 + border, -1.12 - border, u) + 0.056 * v
      return fender(x, 0.776 + (0.204 - 0.02 * u) * v, h)
    }
    patch(track, 'Wheel arch extractor', seal, 20, 20, (u, v) => archVent(u, v, 0.0035), s > 0)
    for (let i = 0; i < 5; i++) {
      const flap = (u: number, v: number, h = 0) =>
        archVent(
          0.048 + 0.187 * i + u * 0.13,
          0.048 + 0.904 * v,
          0.004 + (0.002 + 0.014 * u) * (1 - (v * 2 - 1) ** 8) + h,
        )
      patch(track, 'Carbon louvre', carbon, 4, 16, flap, s > 0)
      rail(track, i === 4 ? accent : dark, 0.0024, (v) => flap(1, v, 0.001), 16)
    }
    for (let j = 0; j < 2; j++) {
      patch(
        team,
        'Crest line',
        j ? chrome : accent,
        38,
        3,
        (u, v) => {
          const x = mix(-1.96 + 0.22 * j, -0.91 - 0.06 * j, u)
          const z = getHoodWidth(x) + 0.038 + j * 0.032 + 0.092 * Math.sin(u * PI * 0.86)
          return fender(x, z + v * (j ? 0.007 : 0.022) * (1 - 0.962 * u), 0.0032)
        },
        s > 0,
      )
    }
    deck(base, -0.831, DL, () => 0.865, 5)
    deck(door, DL, DR, () => 0.865, 56)
    deck(base, DR, 0.863, () => 0.865, 11)
    deck(base, 0.863, 1.994, () => 0.688, 53)
    deck(base, 1.994, 2.084, () => 0, 12)
    const side = (x: number, y: number) => getSide(x, y, s)
    const wall = (x1: number, x2: number, n: number) => {
      patch(
        base,
        'Fender',
        paint,
        n,
        28,
        (u, v) => {
          const x = mix(x1, x2, u)
          return side(x, mix(0.159, getEdge(x), v))
        },
        s < 0,
      )
      patch(base, 'Return', dark, n, 3, (u, v) => {
        const x = mix(x1, x2, u)
        return side(x, 0.159).lerp(V(x, 0.12, s * 0.704), v)
      })
    }
    wall(-2.17, -1.919, 16)
    wall(-1.037, DL, 15)
    wall(DR, 0.97, 15)
    wall(1.948, 2.084, 12)
    for (const [cx, h, r] of [
      [-1.478, 0.401, 0.441],
      [1.459, 0.447, 0.489],
    ]) {
      const inner = cx < 0 ? 0.749 : 0.755
      const arc = (u: number, extra = 0) =>
        side(cx - (r + extra) * Math.cos(PI * u), h + (r + extra) * Math.sin(PI * u))
      patch(
        base,
        'Overfender',
        paint,
        64,
        13,
        (u, v) => {
          const p = arc(u)
          return side(p.x, mix(p.y, getEdge(p.x), v))
        },
        s < 0,
      )
      patch(
        base,
        'Wheel arch • liner',
        seal,
        64,
        4,
        (u, v) => {
          const p = arc(u)
          p.z = mix(p.z, s * inner, v)
          p.y -= 0.017 * v ** 2 * Math.sin(PI * u)
          return p
        },
        s < 0,
      )
      patch(
        base,
        'Wheel arch lip',
        paint,
        64,
        5,
        (u, v) => arc(u, 0.026 * v).add(V(0, 0, s * (0.003 + 0.007 * Math.sin(PI * v)))),
        s < 0,
      )
      traceRail(dark, 0.006, (u) => arc(u).add(V(0, -0.001, 0)), 65)
      for (const d of [-1, 1]) {
        const x = cx + r * d
        const at = (v: number) => side(x, mix(0.159, h, v))
        patch(base, 'Vertical return', seal, 4, 9, (u, v) =>
          at(v).lerp(V(x, at(v).y, s * inner), u),
        )
        traceRail(paint, 0.009, at, 15)
      }
      patch(base, 'Wheelhouse back', seal, 46, 2, (u, v) =>
        V(cx - r * Math.cos(PI * u), mix(0.149, h + (r - 0.017) * Math.sin(PI * u), v), s * inner),
      )
    }
    // Run a short folded lip under each outer edge to seal against the wheelhouses.
    for (const [g, xa, xb] of [
      [base, -2.17, DL],
      [door, DL, DR],
      [base, DR, 2.084],
    ] as const) {
      patch(
        g,
        'Rolled edge',
        paint,
        90,
        2,
        (u, v) => {
          const x = mix(xa, xb, u)
          return getDeck(x, s * (getWide(x) - 0.008)).add(V(0, -0.019 * v, -s * 0.004 * v))
        },
        s > 0,
      )
    }
    const flank = (x: number, v: number) => side(x, mix(0.329, getEdge(x), v))
    const apron = (u: number, v: number) => flank(mix(DL, DR, u), v)
    patch(door, 'Door skin', paint, 80, 33, apron, s < 0)
    const inner = (u: number, v: number) => {
      const x = mix(DL + 0.022, DR - 0.024, u),
        y = mix(0.321, getCowl(x, s).y - 0.018, v)
      return V(x, y, s * (0.815 + 0.019 * (2 * u - 1) ** 4 + 0.023 * v ** 4))
    }
    patch(door, 'Door card', dark, 32, 15, inner, s > 0)
    patch(door, 'Brushed aluminium', carbon, 34, 9, (u, v) =>
      inner(0.094 + 0.817 * u, 0.29 + 0.46 * v).add(V(0, 0, -s * 0.005)),
    )
    for (const v of [0, 1])
      patch(
        door,
        'Door cap',
        v ? dark : paint,
        47,
        4,
        (u, k) => {
          const p = v ? getCowl(mix(DL, DR, u), s) : apron(u, v)
          return p.lerp(inner(u, v), k)
        },
        v === 1 ? s < 0 : s > 0,
      )
    for (const u of [0, 1]) {
      const x = mix(DL, DR, u)
      patch(door, 'Door hem', paint, 6, 24, (k, v) => apron(u, v).lerp(inner(u, v), k))
      patch(door, 'Shoulder return', paint, 14, 3, (t, v) =>
        getDeck(x, s * mix(0.865, getWide(x), t)).lerp(inner(u, 1), v),
      )
      rail(door, seal, 0.005, (v) => apron(u, v))
      rail(door, seal, 0.004, (v) => getDeck(x, s * mix(0.865, getWide(x), v)), 15)
      patch(base, 'Door jamb', paint, 16, 8, (v, k) =>
        apron(u, v).lerp(V(x, apron(u, v).y, s * 0.804), k),
      )
      traceRail(dark, 0.011, (v) => V(x, mix(0.337, getEdge(x), v), s * 0.814))
      for (const h of [0.445, 0.749]) {
        oval(base, 'Strike plate', chrome, V(x, h, 0.898 * s), 0.014, 0.036, 0.031, 14)
        oval(
          base,
          'Strike lock',
          seal,
          V(x + 0.009 * (1 - 2 * u), h, 0.898 * s),
          0.01,
          0.022,
          0.014,
          14,
        )
      }
    }
    rail(door, seal, 0.005, (u) => apron(u, 0))
    rail(door, accent, 0.008, (u) =>
      inner(0.04 + 0.92 * u, 0.77 - 0.15 * u).add(V(0, 0, -s * 0.012)),
    )
    rail(door, dark, 0.039, (u) =>
      inner(0.227 + 0.498 * u, 0.49 - 0.078 * u).add(V(0, 0, -s * 0.036)),
    )
    rail(door, chrome, 0.014, (u) => inner(0.244 + 0.165 * u, 0.67).add(V(0, 0, -s * 0.013)), 16)
    for (const [r, m] of [
      [0.107, seal],
      [0.091, carbon],
      [0.038, chrome],
    ] as const)
      oval(
        door,
        'Door woofer',
        m,
        inner(0.128, 0.247).add(V(0, 0, -s * (0.032 - 0.16 * r))),
        r,
        0.98 * r,
        0.016,
        24,
      )
    const grip = side(0.567, 0.739)
    oval(door, 'Flush receiver', seal, grip, 0.094, 0.018, 0.01, 24)
    oval(door, 'Release', paint, grip.clone().add(V(0, 0.004, s * 0.006)), 0.082, 0.011, 0.008, 24)
    // The mirrors pivot with the doors, leaving the A-pillars in place.
    const { beam } = facets(door, s)
    beam(dark, [-0.611, 0.908, 0.904], [-0.54, 0.986, 1.014], 0.036, 0.021)
    const pivot = V(-0.52, 1.001, s * 1.043)
    oval(door, 'Mirror surround', seal, pivot, 0.09, 0.046, 0.115, 28)
    oval(door, 'Mirror cap', paint, pivot.clone().add(V(-0.008, 0.014, 0)), 0.089, 0.039, 0.115, 28)
    oval(door, 'Mirror', chrome, pivot.clone().add(V(0.062, 0, 0)), 0.025, 0.035, 0.099, 26)
    rail(door, dark, 0.003, (u) => V(-0.581 + 0.041 * u, 1.005, s * (1.101 + 0.042 * u)), 12)
    // Rocker box, sculpted intake and polished side exit.
    const sill = (u: number, v: number) => {
      const x = mix(-1.036, 0.968, u)
      return side(x, 0.329)
        .lerp(V(x, 0.137, s * (getWide(x) + 0.018)), 1 - v)
        .add(V(0, 0, s * 0.015 * Math.sin(PI * v)))
    }
    patch(base, 'Rocker', paint, 72, 15, sill, s < 0)
    patch(base, 'Inner sill', dark, 46, 4, (u, v) =>
      V(mix(-1.036, 0.968, u), mix(0.14, 0.326, v), s * 0.798),
    )
    patch(base, 'Threshold', carbon, 66, 5, (u, v) =>
      sill(u, 1).lerp(V(sill(u, 1).x, 0.326, s * 0.797), v),
    )
    patch(base, 'Rock guard', carbon, 67, 4, (u, v) =>
      sill(u, 0).lerp(V(sill(u, 0).x, 0.128, 0.674 * s), v),
    )
    traceRail(chrome, 0.005, (u) => V(mix(-0.684, 0.613, u), 0.33, s * 0.84))
    const splitter = (u: number, v: number) =>
      sill(u, 0).add(V(0, -0.007 + v * 0.026 * u ** 6, s * (v * 0.079 - 0.037)))
    patch(base, 'Sill diffuser', carbon, 54, 5, splitter)
    traceRail(dark, 0.008, (u) => splitter(u, 1))
    const vent = (u: number, v: number) =>
      sill(mix(0.678 + 0.069 * v + 0.036 * v * v, 0.982, u), 0.061 + v * (0.797 + 0.092 * u)).add(
        V(0, 0, s * (0.003 + 0.014 * Math.sin(v * PI))),
      )
    patch(base, 'Outlet', chrome, 26, 9, vent)
    patch(base, 'Aperture', seal, 23, 8, (u, v) =>
      vent(0.107 + 0.797 * u, 0.108 + 0.724 * v).add(V(0, 0, 0.006 * s)),
    )
    for (let j = 0; j < 3; j++)
      traceRail(
        chrome,
        0.009,
        (u) => vent(0.073 + 0.879 * u, 0.193 + 0.274 * j).add(V(0, 0, 0.014 * s)),
        25,
      )
    traceRail(blade, 0.006, (u) => vent(0.079 + 0.885 * u, 0.906).add(V(0, 0, 0.012 * s)), 22)
    for (const end of [0, 1]) traceRail(chrome, 0.011, (v) => vent(end, v), 19)
    const { panel } = facets(track, s)
    for (let i = 0; i < 2; i++) {
      const x = 0.448 + i * 0.195,
        z = getWide(x) + 0.064
      panel(
        carbon,
        [
          [x - 0.132, 0.135, z],
          [x + 0.179, 0.139, z + 0.054],
          [x + 0.263, 0.315 + 0.057 * i, z + 0.07],
          [x + 0.114, 0.214, z + 0.014],
        ],
        0.006,
      )
    }
    rail(track, accent, 0.008, (u) => splitter(u, 1).add(V(0, 0.01, 0)))
    rail(team, accent, 0.011, (u) => splitter(u, 1))
    for (const k of [0, 1])
      patch(team, 'Side blade', k ? f.orange : carbon, 35, 5, (u, v) => {
        const x = mix(-1.011, -0.776, u)
        return side(x, 0.62 + 0.082 * k + 0.081 * u).add(
          V(0, 0.029 * v, s * (0.018 + 0.05 * v * Math.sin(PI * u))),
        )
      })
    // Wheel arch trailing air slit and fastback shut line.
    const slit = (u: number, v: number) =>
      side(mix(-0.993 + 0.018 * v, -0.936 + 0.093 * v, u), 0.366 + v * 0.399 - 0.026 * u).add(
        V(0, 0, 0.006 * s),
      )
    patch(base, 'Extractor', dark, 5, 27, slit)
    traceRail(paint, 0.009, (v) => slit(1, v))
    for (let i = 0; i < 4; i++)
      traceRail(carbon, 0.008, (u) => slit(u, 0.23 + 0.16 * i).add(V(0, 0, s * 0.007)), 14)
    traceRail(dark, 0.0035, (u) => getDeck(mix(0.907, 2.075, u), s * (0.994 - 0.221 * u)))
    // Cab floor, backrest, hard points and lateral trim.
    for (const [a, b] of [
      [-0.831, DL],
      [DR, 0.863],
    ]) {
      patch(base, 'Cabin inner', dark, 19, 7, (u, v) => {
        const x = mix(a, b, u)
        return getCowl(x, s).lerp(V(x, 0.165, s * 0.796), v)
      })
    }
    patch(base, 'Rear shelf', dark, 12, 12, (u, v) =>
      V(mix(0.82, 0.863, u), 0.983 + 0.015 * u, s * 0.865 * v),
    )
    patch(base, 'Firewall', dark, 12, 7, (u, v) =>
      V(-0.77 - 0.061 * v, 0.165 + 0.748 * v, s * 0.865 * u),
    )
  }
  patch(
    base,
    'Cabin floor',
    dark,
    18,
    13,
    (u, v) => V(mix(-0.789, 0.852, u), 0.167, mix(-0.813, 0.813, v)),
    true,
  )
  patch(base, 'Rear bulkhead', dark, 20, 14, (u, v) =>
    V(0.835, 0.167 + 0.837 * v, mix(-0.828, 0.828, u)),
  )
  add(base, 'Tub', new T.BoxGeometry(4.25, 0.049, 1.481), carbon, -0.043, 0.14, 0)
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      patch(base, 'Undertray', dark, 26, 2, (u, v) =>
        V(
          mix(-2.145, 2.081, u),
          0.114 - v * 0.019 * Math.sin(PI * u),
          s * (0.144 + i * 0.146 + v * 0.009),
        ),
      )
  const canopy = createCanopy(body, shells, f)
  const bonnet = createBonnet(body, car, f)
  const art = createLivery(body, shells, bonnet.skin, f)
  const wing = createWing(body, car, f)
  let kit = true,
    mode: Style = 'plain'
  function setKit(on: boolean) {
    kit = on
    track.visible = kit && mode === 'sakura'
    team.visible = kit && mode === 'team'
    wing.setKit(on)
  }
  function setStyle(style: Style) {
    mode = style
    canopy.setStyle(mode)
    bonnet.setStyle(mode)
    art.setStyle(mode)
    wing.setStyle(mode)
    setKit(kit)
    blade.emissive.copy(accent.color)
  }
  return {
    setStyle,
    setKit,
    setHood: bonnet.setHood,
    raiseSpoiler: wing.raiseSpoiler,
    setScreen: canopy.setScreen,
    openDoors: (amount: number) => {
      axes[0].rotation.y = amount * 1.09
      axes[1].rotation.y = -amount * 1.09
    },
    setBoost: (v: number) => {
      blade.emissiveIntensity = 0.078 + v * 5.1
    },
  }
}
