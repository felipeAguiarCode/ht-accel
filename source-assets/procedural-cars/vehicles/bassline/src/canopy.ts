import * as T from 'three'
import { type Finish, V, patch, trace, sweep, mix, PI, add, mat, oval, smooth } from './geometry'
import { group, facets, type Field } from './surfaces'
import { left, right, edge, belt, hoodY } from './profile'
import { cowl } from './hood'
import { createRoofArt } from './graphics'
import type { Style } from './car'

const crown = (u: number, t: number, s: number) => {
  const x = mix(-0.625 + 0.123 * t * t, 0.375, u),
    w = mix(0.711, 0.737, u)
  return V(
    x,
    1.438 + (0.042 * Math.sin(PI * u) - 0.023 * (1 - u) - 0.061 * t ** 5 * (1 - u ** 3)),
    t * s * w,
  )
}
const shield = (u: number, t: number, s: number) => {
  const arc = Math.sin(t * PI)
  return cowl(u, s)
    .lerp(crown(0, u, s), t)
    .add(V(-0.033 * arc, 0.019 * arc, s * 0.014 * arc * u))
}
const side = (u: number, t: number, s: number) => {
  const x = mix(left, right, u)
  const p = V(x, belt(x), s * edge(x)).lerp(crown(u * 0.948, 1, s), t)
  return p.add(
    V(-0.033 * Math.sin(t * PI) * (1 - u), 0.019 * Math.sin(t * PI), s * 0.014 * Math.sin(t * PI)),
  )
}
const slope = (u: number, s: number) => V(mix(0.375, 1.005, u), mix(1.438, 1.118, u), s * 0.737)
const sail = (u: number, t: number, s: number) => {
  const x = mix(right, 1.005, u),
    a = side(1, 1, s).lerp(slope(0, s), smooth(0, 0.101, u))
  const base = V(x, belt(x), s * edge(x))
  return base
    .lerp(a.lerp(slope(u, s), smooth(0.015, 0.22, u)), t)
    .add(V(0, 0.019 * Math.sin(t * PI) * (1 - u), 0.014 * s * Math.sin(t * PI) * (1 - u)))
}
export function buildRoof(
  body: T.Group,
  car: T.Group,
  f: Finish,
  doors: T.Group[],
  panes: T.Mesh[],
) {
  const glass = f.glass.clone()
  glass.name = 'Bassline • side glass'
  glass.opacity = 0.682
  glass.roughness = 0.115
  glass.metalness = 0.228
  glass.clearcoat = 0.405
  const seam = mat(0x090b18, 0.408, 0.28)
  const rail = mat(0x3b424d, 0.686, 0.231)
  const stripe = createRoofArt()
  for (const s of [1, -1]) {
    const axis = group(car, s > 0 ? 'Door_L' : 'Door_R')
    axis.position.set(left + 0.008, 0.391, 0.951 * s)
    const door = group(axis, 'Door assembly')
    door.position.copy(axis.position).negate()
    doors.push(axis)
    function q(
      g: T.Group,
      m: T.Material,
      fn: Field,
      u0 = 0,
      u1 = 1,
      v0 = 0,
      v1 = 1,
      nu = 30,
      nv = 18,
      flip = false,
    ) {
      const mesh = patch(
        g,
        'Greenhouse',
        m,
        nu,
        nv,
        (u, v) => fn(mix(u0, u1, u), mix(v0, v1, v)),
        flip ? s > 0 : s < 0,
      )
      if (m === glass) {
        panes.push(mesh)
        mesh.renderOrder = 2
      }
      return mesh
    }
    const line = (g: T.Group, fn: (u: number) => T.Vector3, r = 0.009, m: T.Material = seam) =>
      sweep(g, 'Glass channel', m, r, fn, 36)
    const windshield: Field = (u, v) => shield(u, v, s)
    q(body, glass, windshield, 0, 0.938, 0.052, 0.94, 37, 20)
    q(body, f.paint, windshield, 0.938, 1, 0, 1, 7)
    q(body, f.paint, windshield, 0, 0.938, 0.94, 1, 31, 4)
    q(body, seam, windshield, 0, 0.938, 0, 0.052, 32, 4)
    line(body, (t) => windshield(t * 0.938, 0.94))
    line(body, (t) => windshield(t * 0.938, 0.052), 0.014)
    line(body, (t) => windshield(0.938, t), 0.009)
    line(body, (t) => windshield(0.97, t).add(V(0.011, -0.014, -s * 0.018)), 0.029, f.dark)
    line(body, (t) => windshield(1, t), 0.011, f.paint)
    const wiper = (p: number, k: number) => windshield(p, k).add(V(-0.012, 0.013, 0))
    trace(body, 'Wiper blade', seam, 0.007, [
      wiper(0.071, 0.058),
      wiper(0.42, 0.083),
      wiper(0.772, 0.101),
    ])
    trace(body, 'Wiper link', rail, 0.005, [
      wiper(0.864, 0.013),
      wiper(0.673, 0.079),
      wiper(0.424, 0.091),
    ])
    const top: Field = (u, v) => crown(u, v, s)
    q(body, f.paint, top, 0, 1, 0, 1, 37, 23, true)
    q(body, stripe.material, (u, v) => top(u, v).add(V(0, 0.00097, 0)), 0, 1, 0, 1, 37, 23, true)
    const pane: Field = (u, v) => side(u, v, s)
    q(door, glass, pane, 0, 1, 0, 1, 40, 18)
    line(door, (t) => pane(t, 0.012), 0.012)
    line(body, (t) => pane(t, 1), 0.014)
    line(body, (t) => pane(t, 1).add(V(0, 0.015, s * 0.004)), 0.012, f.paint)
    line(body, (t) => pane(1, t), 0.023)
    line(body, (t) => pane(1, t).add(V(0.009, 0, -0.014 * s)), 0.019, f.dark)
    // Thin rear quarter windows follow the inclined, sealed speaker enclosure.
    const end: Field = (u, v) => sail(u, v, s)
    const r = (t: number) => 0.733 - 0.581 * t - 0.052 * t ** 6
    const windowEnd: Field = (u, v) => end(mix(0, r(v), u), mix(0.025, 0.94, v))
    q(body, glass, windowEnd)
    q(body, f.paint, (u, t) => end(mix(r(t), 1, u), mix(0.025, 0.94, t)), 0, 1, 0, 1, 31, 21)
    q(body, f.paint, end, 0, 1, 0, 0.025, 32, 2)
    q(body, f.paint, end, 0, 1, 0.94, 1, 32, 5)
    line(body, (t) => windowEnd(1, t), 0.013)
    line(body, (t) => windowEnd(t, 1))
    line(body, (t) => windowEnd(t, 0))
    line(body, (t) => end(t, 1), 0.012, f.paint)
    line(body, (t) => end(t, 1).add(V(0, -0.017, s * 0.009)), 0.019, f.dark)
    const mirror = group(door, 'Aero mirror')
    const { beam } = facets(mirror, s)
    beam(f.dark, [-0.749, 1.045, 0.877], [-0.677, 1.109, 1.013], 0.021, 0.013)
    oval(mirror, 'Mirror housing', f.paint, V(-0.676, 1.119, 1.053 * s), 0.061, 0.049, 0.115, 24)
    oval(mirror, 'Inset', seam, V(-0.634, 1.119, 1.054 * s), 0.024, 0.042, 0.099, 18)
    oval(
      mirror,
      'Mirror',
      f.chrome,
      V(-0.622, 1.119, 1.054 * s),
      0.02,
      0.038,
      0.092,
      18,
    ).rotation.y = -s * 0.09
    line(mirror, (t) => V(-0.719 + 0.024 * t, 1.116, s * (1.029 + 0.127 * t)), 0.004, f.orange)
    // Bed shoulders taper into the rear fascia without crossing the sound deck.
    patch(
      body,
      'Bed rail',
      f.paint,
      49,
      11,
      (u, t) => {
        const x = mix(1.005, 2.2, u),
          z = mix(0.737, edge(x), t)
        const y = mix(1.118, belt(x), smooth(0, 0.948, t))
        return V(x, y, z * s)
      },
      s > 0,
    )
    patch(
      body,
      'Tail bridge',
      f.paint,
      34,
      9,
      (u, t) => {
        const x = mix(2.2, 2.355, t),
          z = mix(0.737, edge(x), u)
        return V(x, mix(mix(1.118, belt(2.2), smooth(0, 0.948, u)), hoodY(x, z), t), s * z)
      },
      s < 0,
    )
    patch(
      body,
      'Deck cap',
      f.paint,
      20,
      9,
      (u, t) => {
        const x = mix(2.2, 2.355, t)
        return V(x, mix(1.118, hoodY(x, u * 0.737), t), s * 0.737 * u)
      },
      s < 0,
    )
    line(body, (u) => V(mix(1.005, 2.195, u), 1.12, s * 0.736), 0.006, f.dark)
  }
  add(body, 'Cowl reinforcement', new T.BoxGeometry(0.229, 0.076, 1.495), f.dark, -0.896, 0.939, 0)
  const divider = add(
    body,
    'Acoustic partition',
    new T.BoxGeometry(0.042, 1.165, 1.516),
    f.dark,
    0.406,
    0.832,
    0,
  )
  divider.castShadow = true
  add(body, 'Rear cabin trim', new T.BoxGeometry(0.032, 0.794, 1.61), f.carbon, 0.389, 0.64, 0)
  return {
    setStyle(style: Style) {
      stripe.setStyle(style)
      glass.color.setHex(style === 'plain' ? 0x081c59 : style === 'apex' ? 0x11182d : 0x190d35)
    },
  }
}
