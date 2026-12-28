import * as T from 'three'
import type { Style } from './car'
import { V, PI, patch, add, mix, mat, sweep, oval, type Finish } from './geometry'
import { group, facets, hinge } from './surfaces'
import { getDeck, getWide, getSide, getCowl, getEdge, getHoodWidth } from './profile'
import { createPipes } from './pipes'
import { createWing } from './wing'
import { createLivery } from './livery'
import { createCanopy } from './canopy'
import { createBonnet } from './bonnet'
const DL = -0.786,
  DR = 0.72
export function createChassis(body: T.Group, car: T.Group, f: Finish) {
  const { paint, accent, chrome, dark, seal, carbon } = f
  const base = group(body, 'Hollowback • monocoque')
  const pulse = group(body, 'Acceleron • outriggers', true),
    track = group(body, 'Rally • rocker fins', true)
  const rail = (g: T.Group, m: T.Material, r: number, fn: (u: number) => T.Vector3, n = 42) =>
    sweep(g, 'Shutline', m, r, fn, n)
  const traceRail = (m: T.Material, r: number, fn: (u: number) => T.Vector3, n = 48) =>
    rail(base, m, r, fn, n)
  const pipes = createPipes(body, f)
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
    // Short crown on the rear quarter, with a central cutout for the fuel cell.
    deck(base, -0.831, DL, () => 0.865, 5)
    deck(door, DL, DR, () => 0.865, 52)
    deck(base, DR, 1.328, () => 0.865, 33)
    deck(base, 1.328, 1.981, () => 0.564, 39)
    deck(base, 1.981, 2.084, () => 0, 14)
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
    const grip = side(0.561, 0.899)
    oval(door, 'Flush receiver', seal, grip, 0.094, 0.018, 0.01, 24)
    oval(door, 'Release', paint, grip.clone().add(V(0, 0.004, s * 0.006)), 0.082, 0.011, 0.008, 24)
    // The mirrors pivot with the doors, leaving the A-pillars in place.
    const { beam } = facets(door, s)
    beam(dark, [-0.611, 0.981, 0.904], [-0.54, 1.057, 1.014], 0.036, 0.021)
    const pivot = V(-0.52, 1.073, s * 1.043)
    oval(door, 'Mirror surround', seal, pivot, 0.09, 0.046, 0.115, 28)
    oval(door, 'Mirror cap', paint, pivot.clone().add(V(-0.008, 0.014, 0)), 0.089, 0.039, 0.115, 28)
    oval(door, 'Mirror', chrome, pivot.clone().add(V(0.062, 0, 0)), 0.025, 0.035, 0.099, 26)
    rail(door, dark, 0.003, (u) => V(-0.581 + 0.041 * u, 1.077, s * (1.101 + 0.042 * u)), 12)
    // Rocker box, sculpted intake and polished side exit.
    const sill = (u: number, v: number) => {
      const x = mix(-1.036, 0.968, u)
      return side(x, 0.329)
        .lerp(V(x, 0.137, s * (getWide(x) - 0.043)), 1 - v)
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
    // Fluted brake relief just behind the front arch. Four recessed blades
    // inside a handed, riveted scoop belong to the moving door.
    const scoop = (u: number, v: number) => {
      const x = mix(-0.774 + 0.083 * (v * 2 - 1) ** 6, -0.429 + 0.05 * v, u)
      const p = side(x, 0.473 + v * 0.339 + 0.013 * u)
      p.z += s * (0.01 + 0.067 * (1 - u) ** 1.3 * (1 - (2 * v - 1) ** 10))
      return p
    }
    patch(door, 'Door scoop', paint, 36, 22, scoop, s < 0)
    patch(door, 'Scoop mouth', seal, 22, 8, (u, v) => {
      const p = scoop(0, u)
      return p.lerp(side(p.x - 0.019, p.y), v)
    })
    for (const t of [0, 1]) {
      patch(door, 'Pressing', paint, 20, 4, (u, v) => {
        const p = scoop(u, t)
        return p.lerp(side(p.x, p.y), v)
      })
      rail(door, paint, 0.007, (v) => scoop(t, v), 26)
      for (let j = 0; j < 3; j++)
        oval(
          door,
          'Roundhead rivet',
          chrome,
          scoop(0.18 + 0.32 * j, 0.026 + t * 0.949),
          0.008,
          0.008,
          0.005,
          10,
        )
    }
    for (let i = 0; i < 4; i++) {
      const fin = (u: number, v: number) =>
        scoop(0.103 + u * 0.774, 0.126 + i * 0.213 + v * 0.094).add(
          V(0, 0, s * (0.004 + 0.013 * v)),
        )
      patch(door, 'Pressure slot', seal, 26, 6, fin, s < 0)
      rail(door, paint, 0.01, (u) => fin(u, 1), 26)
      rail(door, dark, 0.006, (u) => fin(u, 0), 26)
    }
    // Deep lips and a pair of brake ducts in front of the rear wheels.
    const slit = (u: number, v: number) =>
      side(0.744 + u * (0.183 - 0.031 * v), 0.397 + 0.423 * v + 0.049 * u).add(
        V(0, 0, s * (0.006 + 0.022 * u)),
      )
    patch(base, 'Brake duct', dark, 12, 26, slit, s < 0)
    for (let i = 0; i < 7; i++)
      traceRail(i === 6 ? blade : carbon, 0.009, (u) => slit(u, 0.14 + i * 0.116), 14)
    traceRail(paint, 0.014, (v) => slit(1, v))
    for (const t of [0, 1]) traceRail(paint, 0.011, (u) => slit(u, t))
    const { panel } = facets(track, s)
    for (const [x, reach] of [
      [-1.023, 1.085],
      [1.978, 1.112],
    ]) {
      panel(
        dark,
        [
          [x, 0.412, 0.796],
          [x, 0.412, reach],
          [x + 0.086, 0.079, reach + 0.025],
          [x + 0.086, 0.073, 0.796],
        ],
        0.004,
        'Mudflaps',
      )
      panel(
        accent,
        [
          [x + 0.074, 0.124, 0.804],
          [x + 0.074, 0.124, reach + 0.018],
          [x + 0.085, 0.087, reach + 0.025],
          [x + 0.085, 0.087, 0.804],
        ],
        0.003,
      )
    }
    for (const k of [0, 1]) {
      const fn = (u: number, v: number) => {
        const x = mix(-2.164 + 0.09 * k, -0.884, u)
        const z = getHoodWidth(x) + 0.088 + 0.047 * k - 0.029 * Math.sin(PI * u)
        return getDeck(x, s * (z + v * (k ? 0.012 : 0.025))).add(V(0, 0.004, 0))
      }
      patch(pulse, 'Acceleron • intake pinstripes', k ? chrome : f.orange, 68, 3, fn, s > 0)
    }
    rail(pulse, accent, 0.011, (u) => sill(u, 0.018).add(V(0, -0.012, s * 0.113)))
    traceRail(dark, 0.0038, (u) => getDeck(mix(1.326, 2.063, u), s * (0.802 - 0.158 * u)))
    // Cab floor, backrest, hard points and lateral trim.
    for (const [a, b] of [
      [-0.831, DL],
      [DR, 1.328],
    ]) {
      patch(base, 'Cabin inner', dark, 19, 7, (u, v) => {
        const x = mix(a, b, u)
        return getCowl(x, s).lerp(V(x, 0.165, s * 0.796), v)
      })
    }
    patch(base, 'Rear shelf', dark, 12, 12, (u, v) =>
      V(mix(0.821, 1.328, u), 0.985 + 0.084 * u, s * 0.865 * v),
    )
    patch(base, 'Firewall', dark, 12, 7, (u, v) =>
      V(-0.77 - 0.061 * v, 0.165 + 0.821 * v, s * 0.865 * u),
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
  const art = createLivery(body, shells, canopy.top)
  const wing = createWing(body, car, f)
  let kit = true,
    mode: Style = 'plain'
  function setKit(on: boolean) {
    kit = on
    track.visible = kit && mode === 'rally'
    pulse.visible = kit && mode === 'pulse'
    wing.setKit(on)
  }
  function setStyle(style: Style) {
    mode = style
    canopy.setStyle(mode)
    bonnet.setStyle(mode)
    art.setStyle(mode)
    wing.setStyle(mode)
    pipes.setStyle(mode)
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
      pipes.setBoost(v)
      blade.emissiveIntensity = 0.078 + v * 5.1
    },
  }
}
