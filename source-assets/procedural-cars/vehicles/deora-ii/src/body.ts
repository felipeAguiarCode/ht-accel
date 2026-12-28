import * as T from 'three'
import { V, PI, mat, mix, patch, sweep, smooth, oval, bell, type Finish } from './geometry'
import { hinge, facets, wordmark, type Field } from './surfaces'
import {
  wall,
  FLOOR,
  BELT,
  END,
  F,
  CUT,
  SILL,
  MAX,
  BED,
  canopy,
  well,
  rearDoor,
  nose,
} from './profile'
import { createFront } from './front'
import { rearFace } from './tail'
import { createGraphics } from './graphics'
import type { Style } from './car'

const SHUT = 1.61
function windows(
  body: T.Group,
  hatch: T.Group,
  f: Finish,
  s: number,
  glass: T.Mesh[],
  top: T.Material,
) {
  const dark = mat(0x090a0e, 0.246, 0.334)
  const pane = f.glass.clone()
  pane.opacity = 0.588
  pane.roughness = 0.102
  pane.color.setHex(0x1d3047)
  pane.metalness = 0.232
  pane.clearcoat = 0.347
  pane.name = 'Deora II • canopy'
  const draw = (g: T.Group, m: T.Material, fn: Field, nu = 36, nv = 17) => {
    const mesh = patch(g, 'Greenhouse', m, nu, nv, fn, s < 0)
    if (m === pane) {
      glass.push(mesh)
      mesh.renderOrder = 2
    }
    return mesh
  }
  const sweepY = (v: number, a: number, b: number) => mix(a, b, 0.5 - 0.5 * Math.cos(v * PI))
  // Apply rounded glazing cutouts directly in the smooth hull coordinates.
  const windowBand = (
    g: T.Group,
    lo: number,
    hi: number,
    base: number,
    limit: number,
    center: (v: number) => number,
    span: (v: number) => number,
    front: boolean,
  ) => {
    const h = (v: number) => sweepY(v, base, limit)
    const edge = (v: number, k: number) => center(v) + k * span(v)
    const inner = front ? 0 : -1
    const fn = (u: number, v: number) => canopy(edge(v, mix(inner, 1, u)), h(v), s)
    draw(g, pane, fn, 52, 43)
    draw(g, f.paint, (u, v) => canopy(mix(lo, hi, u), mix(BELT, base, v), s), 48, 17)
    draw(g, top, (u, v) => canopy(mix(lo, hi, u), mix(limit, SHUT, v), s), 56, 13)
    for (const k of front ? [1] : [-1, 1]) {
      const e = (v: number) => edge(v, k)
      const pos = (t: number, v: number) => canopy(mix(e(v), k < 0 ? lo : hi, t), h(v), s)
      draw(g, f.paint, pos, 26, 43)
      const seal = (v: number) => pos(0, v)
      sweep(g, 'Flush glazing channel', dark, 0.0133, seal, 77)
      sweep(g, 'Weather seal', f.seal, 0.0059, (v) => seal(v).add(V(-0.005, 0.004, s * 0.006)), 74)
    }
  }
  const fade = (v: number, p: number) => Math.max(0, Math.sin(v * PI)) ** p
  windowBand(
    hatch,
    0,
    CUT,
    1.022,
    1.569,
    () => 0,
    (v) => 0.565 * fade(v, 0.56) * (0.991 + 0.056 * v),
    true,
  )
  windowBand(
    body,
    CUT,
    2,
    0.992,
    1.518,
    (v) => 1.242 + 0.287 * (v - 0.36),
    (v) => 0.486 * fade(v, 0.876),
    false,
  )
  const rear = (t: number, v: number) => {
    const y = sweepY(v, 1.043, 1.519)
    const w = 0.718 * fade(v, 0.636) * (1 - 0.141 * v)
    return rearDoor(y, w * t * s)
  }
  draw(body, pane, rear, 42, 39)
  sweep(body, 'Rear screen seal', f.seal, 0.013, (u) => rear(1, u), 71)
  draw(
    body,
    f.paint,
    (u, v) => {
      const p = rear(1, v),
        end = canopy(2, p.y, s)
      return rearDoor(p.y, mix(p.z, end.z, u))
    },
    24,
    39,
  )
  const back = (a: number, b: number) => (t: number, v: number) => {
    const y = mix(a, b, v)
    return rearDoor(y, t * canopy(2, y, s).z)
  }
  draw(body, f.paint, back(0.95, 1.043))
  draw(body, top, back(1.519, MAX), 30, 37)
  draw(body, top, (u, v) => canopy(u * 2, mix(SHUT, MAX, v), s), 80, 25)
  draw(body, top, (u, v) => canopy(u * 2, MAX, s).lerp(V(-1.313, MAX + 0.002, 0), v))
  const seam = (v: number) => canopy(CUT, mix(SILL, SHUT, v), s)
  sweep(hatch, 'Entry gap', f.seal, 0.0043, seam, 82)
  sweep(hatch, 'Roof split', f.dark, 0.0046, (u) => canopy(CUT * u, SHUT, s), 49)
  const inner = (v: number) => seam(v).add(V(0.031, -0.016, -0.04 * s))
  patch(hatch, 'Door perimeter', f.dark, 56, 5, (u, v) => seam(u).lerp(inner(u), v))
  sweep(body, 'Cabin gasket', f.seal, 0.0123, inner, 64)
  const { beam } = facets(body, s)
  beam(f.dark, [-1.497, 1.598, 0], [-1.497, 1.598, 0.462], 0.017)
  beam(f.chrome, [-1.497, 1.598, 0.462], [-1.376, 1.593, 0.527], 0.016)
}
function flank(g: T.Group, f: Finish, s: number) {
  const spans = [
    [F, -1.838],
    [-1.838, -0.942],
    [-0.942, 1.255],
    [1.255, 2.175],
    [2.175, END],
  ]
  spans.forEach(([a, b], i) => {
    const x = (u: number) => mix(a, b, i % 2 ? (1 - Math.cos(u * PI)) / 2 : u)
    const lower = (u: number) => wall(x(u), well(x(u)), s)
    const n = i % 2 ? 90 : i === 2 ? 123 : 15
    patch(
      g,
      'Sculpted side',
      f.paint,
      n,
      50,
      (u, v) => wall(x(u), mix(well(x(u)), BELT, v), s),
      s < 0,
    )
    patch(g, 'Underflange', f.dark, n, 6, (u, v) =>
      lower(u).lerp(V(x(u), well(x(u)) - 0.004, s * 0.716), v),
    )
    if (i % 2) {
      const axis = i === 1 ? -1.39 : 1.715,
        h = i === 1 ? 0.422 : 0.434
      const arch = (u: number) => lower(u)
      sweep(g, 'Rolled arch', f.paint, 0.007, arch, n)
      sweep(g, 'Fender lining', f.seal, 0.007, (u) => arch(u).add(V(0, -0.007, -s * 0.02)), n)
      patch(g, 'Shadow liner', f.seal, 70, 6, (u, v) =>
        V(x(u), mix(0.118, well(x(u)), v), s * 0.717),
      )
      const { beam } = facets(g, s)
      beam(f.dark, [axis, h, 0.431], [axis, h, 0.882], 0.061)
    }
  })
  const { quad } = facets(g, s)
  quad(f.dark, [F, 0.144, 0], [END, 0.144, 0], [END, 0.126, 0.717], [F, 0.126, 0.717])
  quad(f.dark, [-0.81, 0.122, 0], [-0.81, 0.122, 0.968], [-0.81, 0.952, 0.965], [-0.81, 0.952, 0])
  quad(f.seal, [-0.806, 0.955, 0], [0.57, 0.955, 0], [0.57, 0.955, 0.799], [-0.806, 0.955, 0.799])
  patch(g, 'Cabin step', f.paint, 30, 6, (u, v) =>
    rearDoor(0.95, s * canopy(2, 0.95, 1).z * u).lerp(V(BED, 0.983, s * 0.68 * u), v),
  )
  const corner = (v: number, y: number) => {
    const a = wall(END, y, s),
      b = rearFace(y, s * 0.94)
    const p = mix(0, PI * 0.5, v)
    return V(mix(a.x, b.x, Math.sin(p)), y, mix(b.z, a.z, Math.cos(p)))
  }
  patch(g, 'Tail corner', f.paint, 23, 49, (u, v) => corner(u, mix(FLOOR, 0.986, v)), s < 0)
  patch(g, 'Tail underside', f.dark, 24, 6, (u, v) =>
    corner(u, FLOOR).lerp(V(END, FLOOR, s * 0.663), v),
  )
  const rail = (x: number, t: number) => {
    const p = wall(x, BELT, s)
    const z = mix(Math.abs(p.z), 0.68, 1 - Math.cos((t * PI) / 2))
    const ht = 0.033 + 0.026 * bell(x, 1.41, 0.807) + 0.045 * bell(x, -0.62, 0.184)
    const y = BELT + ht * Math.sin((t * PI) / 2) + 0.045 * Math.sin(t * PI)
    return V(x, mix(y, 0.986, smooth(2.017, END, x) * t), s * z)
  }
  patch(g, 'Bed rail', f.paint, 103, 21, (u, v) => rail(mix(BED, END, u), v), s < 0)
  patch(g, 'Bed liner', f.dark, 85, 6, (u, v) => {
    const x = mix(BED, 2.17, u)
    return rail(x, 1).lerp(V(x, 0.913, s * 0.679), v)
  })
  patch(g, 'Rolled corner join', f.paint, 14, 6, (u, v) =>
    rail(END, u).lerp(corner(0, 0.986).lerp(V(END, 0.986, 0.68 * s), u), v),
  )
  patch(g, 'Heel', f.paint, 34, 16, (u, v) =>
    V(2.17, 0.986, s * 0.94 * u).lerp(rearFace(0.986, s * 0.94 * u), v),
  )
  patch(g, 'Corner return', f.paint, 22, 11, (u, v) =>
    corner(u, 0.986).lerp(V(2.17, 0.986, 0.94 * s), v),
  )
  const stamp = wordmark('Bed script', 'Deora II', '#d3edff')
  patch(g, 'Hand lettering', stamp, 27, 7, (u, v) => {
    const x = 1.75 + 0.323 * (s > 0 ? u : 1 - u)
    return wall(x, mix(0.894, 0.943, v), s).add(V(0, 0.001, 0.004 * s))
  })
  // Recessed ram inlet aft of the cabin.
  const inlet = (t: number, k: number, d: number) => {
    const a = PI * 2 * t,
      y = 0.598 + 0.223 * k * Math.cos(a)
    const x = 0.936 - 0.071 * k * Math.cos(a) + 0.107 * k * Math.sin(a) * (1 - 0.18 * Math.cos(a))
    return wall(x, y, s).add(V(0, 0, s * d))
  }
  patch(g, 'Side duct', f.seal, 64, 10, (u, v) => inlet(u, v, 0.008))
  patch(g, 'Inlet return', f.paint, 72, 12, (u, v) =>
    inlet(
      u,
      1.05 - 0.248 * v,
      0.008 + 0.069 * (0.52 + 0.48 * Math.sin(PI * 2 * u)) * Math.sin(0.765 * PI * v),
    ),
  )
  patch(g, 'Inner duct wall', f.dark, 64, 5, (u, v) =>
    inlet(
      u,
      0.802,
      0.008 + 0.069 * (0.52 + 0.48 * Math.sin(PI * 2 * u)) * Math.sin(0.765 * PI) * v,
    ),
  )
}
function bridge(g: T.Group, f: Finish, s: number) {
  // The return of this hoop blends into the waist behind the board skegs.
  const arch = (u: number, v: number, k: number) => {
    const a = u * PI * 0.5
    const edge = u ** 4
    const x = 1.684 + 0.102 * u * u + 0.209 * v + edge * mix(-0.284, 0.224, v)
    const lift = 0.434 - 0.108 * v - 0.052 * k
    const y = 0.997 + lift * Math.max(0, Math.cos(a)) ** 0.707
    const z = (0.936 - 0.105 * k + 0.016 * v) * Math.sin(a) ** 0.93
    return V(x, y, s * z)
  }
  for (const t of [0, 1]) {
    patch(
      g,
      'Arch',
      t === 0 ? f.paint : f.dark,
      60,
      22,
      (u, v) => arch(u, v, t),
      s * (1 - 2 * t) < 0,
    )
    patch(g, 'Arch reveal', f.paint, 60, 9, (u, v) => arch(u, t, v))
    sweep(g, 'Bead', f.paint, 0.0065, (u) => arch(u, t, 0), 65)
  }
  patch(g, 'Foot', f.paint, 22, 8, (u, v) => arch(1, u, v))
  const p = arch(0.948, 0.419, 0.514)
  oval(g, 'Trim stud', f.chrome, p, 0.013, 0.013, 0.015, 16)
}
export function createBody(body: T.Group, car: T.Group, f: Finish) {
  const cab = hinge(car, 'Canopy', -1.497, 1.598)
  const arch = hinge(car, 'Hoop', 2.18, 0.986)
  const front = createFront(body, cab.skin, f)
  const top = f.paint.clone()
  const glass: T.Mesh[] = []
  for (const s of [-1, 1]) {
    windows(body, cab.skin, f, s, glass, top)
    flank(body, f, s)
    bridge(arch.skin, f, s)
    sweep(body, 'Lamp rim', f.dark, 0.003, (v) => nose(CUT, mix(SILL, BELT, v), s), 28)
  }
  const graphics = createGraphics(body, f)
  const setStyle = (style: Style) => {
    top.copy(f.paint)
    top.name = 'Cab roof'
    if (style === 'teku') top.color.setHex(0x1758bb)
    if (style === 'sunset') top.color.setHex(0xffe8ba)
    front.setStyle(style)
    graphics.setStyle(style)
  }
  return {
    setStyle,
    lights: front.lights,
    setVane: front.setVane,
    openCockpit: (t: number) => {
      cab.axis.rotation.z = -1.33 * t
    },
    raiseSpoiler: (t: number) => {
      arch.axis.rotation.z = -0.962 * t
    },
    setScreen: (show: boolean) => glass.forEach((m) => (m.visible = show)),
  }
}
