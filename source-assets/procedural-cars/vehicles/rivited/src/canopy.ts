import * as T from 'three'
import { V, mat, patch, sweep, trace, PI, mix, add, oval, type Finish } from './geometry'
import { group, facets, type Field } from './surfaces'
import { left, right, edge, belt, hoodY } from './profile'
import { cowl } from './hood'
import type { Style } from './car'

function roof(u: number, t: number, s: number) {
  const x = mix(-0.14 + 0.103 * t * t, 1.226 - 0.342 * t * t, u),
    w = 0.675 + 0.012 * Math.sin(u * PI) + u * 0.013
  const rise = 0.026 * Math.sin(u * PI)
  return V(x, 1.347 + rise - 0.038 * t * t - 0.037 * t ** 8 - 0.015 * u, t * s * w)
}
function wind(u: number, t: number, s: number) {
  const p = cowl(u, s).lerp(roof(0, u, s), t),
    r = Math.sin(PI * t)
  return p.add(V(-0.019 * r, 0.023 * r, 0.027 * s * u * r))
}
function port(u: number, t: number, s: number) {
  const x = mix(left, right, u)
  const base = V(x, belt(x), edge(x) * s)
  const p = base.lerp(roof(u, 1, s), t)
  return p.add(
    V(-0.019 * Math.sin(t * PI) * (1 - u), 0.023 * Math.sin(t * PI), 0.027 * s * Math.sin(t * PI)),
  )
}
const tailStart = 2.18
function backlight(u: number, t: number, s: number) {
  const x = tailStart - 0.775 * u ** 4
  const z = u * edge(x)
  return roof(1, u, s)
    .lerp(V(x, hoodY(x, z), s * z), t)
    .add(
      V(0.004 * u * Math.sin(t * PI), 0.023 * Math.sin(t * PI), 0.032 * s * u * Math.sin(t * PI)),
    )
}
function quarter(u: number, t: number, s: number) {
  const x = mix(right, tailStart - 0.775, u)
  const bottom = V(x, belt(x), s * edge(x))
  return bottom
    .lerp(roof(1, 1, s), t)
    .add(
      V(
        0.004 * u * Math.sin(PI * t),
        0.023 * Math.sin(PI * t),
        (0.027 + 0.005 * u) * s * Math.sin(PI * t),
      ),
    )
}
export function buildRoof(
  body: T.Group,
  car: T.Group,
  f: Finish,
  doors: T.Group[],
  panes: T.Mesh[],
) {
  const panels = group(car, 'T-tops')
  const glass = f.glass.clone()
  glass.color.setHex(0x1b2840)
  glass.name = 'Rivited • side glass'
  glass.metalness = 0.209
  glass.opacity = 0.633
  glass.roughness = 0.124
  const top = glass.clone()
  top.name = 'Rivited • skylight'
  top.color.setHex(0x111e32)
  top.opacity = 0.821
  top.metalness = 0.26
  const molding = mat(0x0e1015, 0.375, 0.31)
  const silver = mat(0x989da0, 0.858, 0.242)
  const louvers = mat(0x16191e, 0.513, 0.362)
  for (const s of [1, -1]) {
    const axis = group(car, s === 1 ? 'Door_L' : 'Door_R')
    axis.position.set(left + 0.008, 0.39, s * 0.935)
    const door = group(axis, 'Door skin')
    door.position.copy(axis.position).negate()
    doors.push(axis)
    const q = (
      root: T.Group,
      m: T.Material,
      fn: Field,
      u0: number,
      u1: number,
      v0: number,
      v1: number,
      n = 25,
      k = 13,
      flip = false,
    ) => {
      const o = patch(
        root,
        'Greenhouse',
        m,
        n,
        k,
        (u, v) => fn(mix(u0, u1, u), mix(v0, v1, v)),
        flip ? s > 0 : s < 0,
      )
      if (m === glass || m === top) {
        panes.push(o)
        o.renderOrder = 3
      }
      return o
    }
    const gasket = (g: T.Group, fn: (u: number) => T.Vector3, r = 0.009, m: T.Material = molding) =>
      sweep(g, 'Glazing channel', m, r, fn, 36)
    const windshield = (u: number, v: number) => wind(u, v, s)
    q(body, glass, windshield, 0, 0.937, 0.039, 0.938, 37, 18)
    q(body, f.paint, windshield, 0.937, 1, 0, 1, 9)
    q(body, molding, windshield, 0, 0.937, 0, 0.039, 32, 3)
    q(body, f.paint, windshield, 0, 0.937, 0.938, 1, 32, 3)
    gasket(body, (t) => windshield(t * 0.937, 0.039), 0.011)
    gasket(body, (t) => windshield(t * 0.937, 0.938))
    gasket(body, (t) => windshield(0.937, t))
    gasket(body, (t) => windshield(0.978, t).add(V(0.013, -0.009, -s * 0.015)), 0.03, f.dark)
    gasket(body, (t) => windshield(1, t), 0.007, f.paint)
    const wiper = (p: number, k: number) => windshield(p, k).add(V(-0.012, 0.011, 0))
    trace(body, 'Wiper blade', molding, 0.007, [
      wiper(0.07, 0.061),
      wiper(0.44, 0.088),
      wiper(0.799, 0.12),
    ])
    trace(body, 'Wiper link', f.dark, 0.006, [
      wiper(0.855, 0.024),
      wiper(0.757, 0.073),
      wiper(0.443, 0.093),
    ])
    const window = (u: number, v: number) => port(u, v, s)
    q(door, glass, window, 0, 1, 0, 1, 40, 17)
    gasket(door, (t) => window(t, 0.012), 0.011)
    gasket(body, (t) => window(t, 1), 0.013)
    gasket(body, (t) => window(t, 1).add(V(0, 0.011, 0.002 * s)), 0.009, f.paint)
    gasket(body, (t) => window(1, t), 0.013)
    gasket(body, (t) => window(0.986, t), 0.006)
    const bPanel = (u: number, v: number) => quarter(u, v, s)
    q(body, f.paint, bPanel, 0, 1, 0, 1, 19, 18)
    gasket(body, (t) => bPanel(1, t), 0.011, f.paint)
    // Circular quick-release filler inset in the sail panel
    const cap = group(body, 'Dry break')
    cap.position.copy(bPanel(0.219, 0.42)).add(V(0, 0, 0.004 * s))
    cap.rotation.x = -s * 0.523
    cap.rotation.y = 0.123 * s
    for (const [r, h, k, m] of [
      [0.097, 0.022, 0, f.dark],
      [0.088, 0.013, 0.015, silver],
      [0.074, 0.015, 0.018, f.seal],
      [0.065, 0.008, 0.027, silver],
      [0.051, 0.006, 0.031, f.accent],
    ] as const) {
      add(cap, 'Filler', new T.CylinderGeometry(r, r, h, 48), m, 0, 0, k * s).rotation.x = PI / 2
    }
    add(
      cap,
      'Latch',
      new T.BoxGeometry(0.076, 0.015, 0.009),
      f.chrome,
      0,
      0,
      0.036 * s,
    ).rotation.z = 0.87
    for (let i = 0; i < 8; i++)
      add(
        cap,
        'Filler bolt',
        new T.CylinderGeometry(0.003, 0.004, 0.005, 6),
        f.seal,
        0.081 * Math.cos((i * PI) / 4),
        0.081 * Math.sin((i * PI) / 4),
        0.022 * s,
      ).rotation.x = PI / 2

    const canopy = (u: number, v: number) => roof(u, v, s)
    q(body, f.paint, canopy, 0, 0.124, 0, 1, 8, 22, true)
    q(body, f.paint, canopy, 0.738, 1, 0, 1, 20, 28, true)
    q(body, f.paint, canopy, 0.124, 0.738, 0, 0.314, 28, 8, true)
    q(body, f.paint, canopy, 0.124, 0.738, 0.954, 1, 28, 5, true)
    q(panels, top, canopy, 0.124, 0.738, 0.314, 0.954, 28, 18, true)
    for (const [a, b, c, d] of [
      [0.124, 0.124, 0.314, 0.954],
      [0.738, 0.738, 0.314, 0.954],
      [0.124, 0.738, 0.314, 0.314],
      [0.124, 0.738, 0.954, 0.954],
    ]) {
      const path = (u: number) => roof(mix(a, b, u), mix(c, d, u), s)
      gasket(body, path)
      gasket(body, (t) => path(t).add(V(0, -0.013, 0)), 0.012, f.dark)
    }
    const rearGlass = (u: number, v: number) => backlight(u, v, s)
    q(body, glass, rearGlass, 0, 0.756, 0.051, 0.962, 36, 27)
    q(body, f.paint, rearGlass, 0.756, 1, 0, 1, 29, 20)
    q(body, f.paint, rearGlass, 0, 0.756, 0, 0.051, 34, 4)
    q(body, f.paint, rearGlass, 0, 0.756, 0.962, 1, 34, 4)
    gasket(body, (t) => rearGlass(0.756, t), 0.012)
    gasket(body, (t) => rearGlass(0.756 * t, 0.051), 0.013)
    gasket(body, (t) => rearGlass(0.756 * t, 0.962), 0.011)
    for (const v of [0.229, 0.462, 0.694]) {
      const blade = (u: number, t: number) =>
        rearGlass(u * 0.756, v + 0.103 * t).add(V(-0.004 * t, 0.007 + 0.037 * t, 0))
      q(body, louvers, blade, 0, 1, 0, 1, 26, 3)
      gasket(body, (t) => blade(t, 1), 0.006, louvers)
      gasket(body, (t) => blade(1, t), 0.009, f.dark)
    }
    patch(
      body,
      'Trunk lid',
      f.paint,
      45,
      19,
      (u, v) => {
        const x = mix(tailStart - 0.775 * u ** 4, 2.49, v),
          z = u * edge(x)
        return V(x, hoodY(x, z), s * z)
      },
      s < 0,
    )
    // Compact aero mirrors with a cast stalk and a silver return.
    const mirror = group(door, 'Mirror')
    const { beam } = facets(mirror, s)
    beam(f.dark, [-0.427, 0.999, 0.852], [-0.373, 1.072, 1.016], 0.024, 0.013)
    oval(mirror, 'Mirror back', f.accent, V(-0.375, 1.082, 1.03 * s), 0.055, 0.041, 0.104, 22)
    const lens = oval(
      mirror,
      'Mirror surface',
      f.chrome,
      V(-0.338, 1.083, 1.033 * s),
      0.018,
      0.033,
      0.086,
      22,
    )
    lens.rotation.y = -s * 0.12
    gasket(body, (t) => rearGlass(0.765, t).add(V(0, -0.017, 0)), 0.021, f.dark)
  }
  return {
    setRoof(visible: boolean) {
      panels.visible = visible
    },
    setStyle(style: Style) {
      glass.color.setHex(style === 'plain' ? 0x1d2d44 : style === 'inferno' ? 0x211a20 : 0x173844)
      top.color.setHex(glass.color.getHex())
      louvers.color.setHex(style === 'glacier' ? 0x0b2c49 : 0x171920)
    },
  }
}
