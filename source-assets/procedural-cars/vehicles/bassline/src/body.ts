import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, type XYZ, V, add, mat, mix, patch, oval, trace, sweep, PI } from './geometry'
import { type Axle, arch, belt, front, rear, left, right, floor, shoulder, wall } from './profile'
import { facets } from './surfaces'
import { createLivery } from './graphics'
import { buildRoof } from './canopy'
import { buildHood } from './hood'
import type { Style } from './car'

function box(g: T.Group, m: T.Material, p: XYZ, d: XYZ, r = 0.009) {
  return add(g, 'Coachwork', new RoundedBoxGeometry(...d, 2, r), m, ...p)
}
function wheelHouse(g: T.Group, s: number, f: Finish, a: Axle) {
  const point = (u: number, t: number) => {
    const { x, y } = arch(a, u, t * 0.037)
    return wall(x, y, s).add(V(0, 0, s * (0.002 + 0.018 * (1 - t * t))))
  }
  const width = a.x > 0 ? 0.646 : 0.649
  const inner = (u: number) => {
    const p = point(u, 0)
    p.z = width * s
    return p
  }
  patch(g, 'Rolled edge', f.paint, 76, 5, point, s < 0)
  patch(g, 'Wheel tub', f.seal, 66, 7, (u, v) => point(u, 0).lerp(inner(u), v), s > 0)
  patch(g, 'Inner arch', f.dark, 55, 3, (u, v) => inner(u).lerp(V(a.x, 0.177, s * width), v))
  patch(g, 'Undertray insert', f.seal, 14, 3, (u, v) =>
    V(mix(arch(a, 0).x, arch(a, 1).x, u), mix(0.154, a.h, v), s * (width - 0.007)),
  )
  sweep(g, 'Return', f.dark, 0.009, (u) => point(u, 0), 70)
  for (const i of [0, 1]) {
    const end = (v: number, t: number) => {
      const p = point(i, t)
      const y = mix(p.y, floor(p.x), v)
      return wall(p.x, y, s).add(V(0, 0, s * (0.002 + 0.018 * (1 - t * t))))
    }
    patch(g, 'Flare return', f.paint, 7, 5, end)
    patch(g, 'Well', f.dark, 8, 6, (u, v) =>
      end(u, 0).lerp(V(point(i, 0).x, end(u, 0).y, s * width), v),
    )
  }
}
function doorLining(g: T.Group, f: Finish, s: number) {
  const z = 0.831 * s
  const leather = mat(0x191a1e, 0.11, 0.525),
    brushed = mat(0x636572, 0.773, 0.32)
  const corner = (x: number, t: number) => wall(x, mix(0.237, belt(x) - 0.046, t), s)
  for (const x of [left, right]) {
    const side = (v: number) => corner(x, v)
    patch(g, 'Door hem', f.paint, 26, 6, (u, v) => {
      const p = side(u)
      return p.lerp(V(x + (x === left ? 0.046 : -0.022), p.y, z), v)
    })
    sweep(g, 'Shut line', f.seal, 0.00397, side, 45)
    sweep(g, 'Shut line', f.seal, 0.004, (u) => shoulder(x, u, s), 16)
    sweep(
      g,
      'Door rubber',
      f.seal,
      0.0087,
      (u) => V(x + (x === left ? 0.033 : -0.022), mix(0.24, belt(x) - 0.066, u), z + s * 0.012),
      14,
    )
  }
  patch(g, 'Window ledge', f.paint, 35, 4, (u, v) => {
    const x = mix(left, right, u)
    return shoulder(x, 0, s).lerp(V(x, belt(x) - 0.037, z), v)
  })
  patch(g, 'Door lower fold', f.paint, 33, 4, (u, v) => {
    const p = wall(mix(left, right, u), 0.237, s)
    return p.lerp(V(p.x, 0.237, z), v)
  })
  sweep(g, 'Door seal', f.seal, 0.0034, (u) => wall(mix(left, right, u), 0.237, s), 48)
  const trim = new T.Group()
  g.add(trim)
  trim.position.x = -0.368
  trim.scale.x = 0.829
  box(trim, leather, [0.149, 0.592, s * 0.825], [1.365, 0.704, 0.035], 0.035)
  box(trim, f.dark, [0.152, 0.904, s * 0.848], [1.36, 0.082, 0.085], 0.03).rotation.z = 0.061
  box(trim, brushed, [0.181, 0.814, s * 0.812], [1.222, 0.029, 0.016]).rotation.z = 0.058
  box(trim, f.carbon, [0.25, 0.617, s * 0.82], [1.027, 0.271, 0.041], 0.03).rotation.z = 0.058
  box(trim, leather, [0.209, 0.536, s * 0.79], [0.885, 0.079, 0.124], 0.032)
  box(trim, f.orange, [0.184, 0.565, s * 0.736], [0.767, 0.008, 0.009])
  box(trim, f.seal, [-0.219, 0.739, s * 0.807], [0.202, 0.074, 0.024])
  box(trim, f.chrome, [-0.226, 0.746, s * 0.784], [0.135, 0.019, 0.021])
  trace(trim, 'Pull strap', f.orange, 0.018, [
    V(-0.113, 0.576, s * 0.76),
    V(-0.024, 0.714, s * 0.75),
    V(0.058, 0.808, s * 0.808),
  ])
  for (const r of [0.107, 0.093, 0.077, 0.036]) {
    const speaker = add(
      trim,
      'Woofer',
      new T.CylinderGeometry(r, r, 0.014, 36),
      r === 0.107 ? brushed : r === 0.077 ? leather : f.seal,
      -0.374,
      0.417,
      s * (0.812 + r * 0.24 - 0.033),
    )
    speaker.rotation.x = PI * 0.5
  }
  const xyz = (x: number, y: number, k: number) => wall(x, y, s).add(V(0, 0, s * k))
  const inset = xyz(0.202, 0.966, 0.001)
  oval(g, 'Flush handle', f.seal, inset, 0.085, 0.025, 0.007, 20)
  const pull = box(g, brushed, xyz(0.202, 0.972, 0.008).toArray(), [0.139, 0.017, 0.008], 0.004)
  pull.rotation.z = 0.062
}
export function createBody(body: T.Group, car: T.Group, f: Finish) {
  const doors: T.Group[] = [],
    panes: T.Mesh[] = []
  const livery = createLivery()
  const cover = buildHood(body, car, f)
  const roof = buildRoof(body, car, f, doors, panes)
  for (const s of [1, -1]) {
    const axis = doors[s === 1 ? 0 : 1],
      door = axis.children[0] as T.Group
    const graphics = livery.materials[s === 1 ? 0 : 1]
    // The stamping and the lacquer have the same parameterization across panel gaps.
    function side(
      g: T.Group,
      xAt: (u: number) => number,
      bottom: (u: number) => number,
      n: number,
      top?: (x: number) => number,
    ) {
      const fn = (u: number, v: number) => {
        const x = xAt(u),
          y = mix(bottom(u), top ? top(x) : belt(x) - 0.046, v)
        return wall(x, y, s)
      }
      const m = top ? 7 : 29
      patch(g, 'Quarter', top ? f.carbon : f.paint, n, m, fn, s < 0)
      const skin = patch(
        g,
        'Lacquer',
        graphics,
        n,
        m,
        (u, v) => fn(u, v).add(V(0, 0, s * 0.00085)),
        s < 0,
      )
      const pos = skin.geometry.attributes.position,
        uv = skin.geometry.attributes.uv
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, (pos.getX(i) + 2.205) / 4.56, (pos.getY(i) - 0.106) / 1.064)
      if (!top) patch(g, 'Shoulder', f.paint, n, 9, (u, v) => shoulder(xAt(u), 1 - v, s), s < 0)
    }
    function slab(a: number, b: number, base = floor, root = body) {
      const x = (t: number) => mix(a, b, t)
      side(root, x, (t) => base(x(t)), Math.max(5, Math.ceil((b - a) * 36)))
    }
    const x0 = arch(front, 0).x,
      x1 = arch(front, 1).x,
      x2 = arch(rear, 0).x,
      x3 = arch(rear, 1).x
    slab(-2.205, x0)
    slab(x1, left)
    slab(left, right, () => 0.237, door)
    side(
      body,
      (t) => mix(left, right, t),
      (t) => floor(mix(left, right, t)),
      43,
      () => 0.237,
    )
    slab(right, x2)
    slab(x3, 2.355)
    for (const a of [front, rear]) {
      side(
        body,
        (u) => arch(a, u).x,
        (u) => arch(a, u).y,
        72,
      )
      wheelHouse(body, s, f, a)
    }
    for (const [a, b] of [
      [-2.205, x0],
      [x1, x2],
      [x3, 2.355],
    ]) {
      patch(body, 'Rocker return', f.dark, 36, 5, (u, v) => {
        const x = mix(a, b, u)
        return wall(x, floor(x), s).lerp(V(x, floor(x), s * 0.58), v)
      })
    }
    sweep(
      body,
      'Rocker blade',
      f.accent,
      0.012,
      (u) => {
        const x = mix(x1 + 0.012, x2 - 0.012, u)
        return wall(x, floor(x) + 0.006, s)
      },
      48,
    )
    // Wind blades on the leading and trailing edges of the door recess.
    for (const k of [-1, 1]) {
      const center = (t: number) => (k === -1 ? -1.004 - 0.128 * t : 0.785 + 0.133 * t)
      const crest = (t: number, u: number) => {
        const x = center(t) + k * mix(-0.092, 0.091 - (k < 0 ? 0.052 : 0.009) * t ** 2, u)
        const y = mix(belt(x) - 0.046, floor(x), t)
        return wall(x, y, s).add(V(0, 0, s * 0.025 * Math.sin(t * Math.PI) * Math.sin(u * Math.PI)))
      }
      for (const u of [0, 1]) sweep(body, 'Flare contour', f.paint, 0.004, (t) => crest(t, u), 28)
    }
    const rocker = (u: number, t: number) => {
      const x = mix(x1 + 0.004, x2 - 0.004, u)
      const y = mix(0.115, 0.223 - 0.052 * (2 * u - 1) ** 2, t)
      return wall(x, y, s).add(V(0, 0, s * (0.014 + 0.034 * (1 - t) ** 4)))
    }
    patch(body, 'Composite side skirt', f.carbon, 68, 7, rocker, s < 0)
    sweep(body, 'Rocker trim', f.accent, 0.008, (u) => rocker(u, 0.12), 66)
    sweep(body, 'Perimeter light', f.orange, 0.004, (u) => rocker(u, 0.24), 60)
    doorLining(door, f, s)
    box(body, f.dark, [-0.246, 0.207, s * 0.765], [1.214, 0.093, 0.143], 0.017)
    box(body, f.chrome, [-0.247, 0.255, s * 0.799], [0.981, 0.005, 0.064])
    for (const x of [left, right]) {
      const dx = x === left ? -0.023 : 0.026
      patch(body, 'Door jamb', f.dark, 24, 6, (u, v) => {
        const y = mix(0.221, belt(x) - 0.046, u)
        return wall(x, y, s).lerp(V(x + dx, y, s * 0.809), v)
      })
      for (const h of [0.371, 0.813])
        box(body, f.accent, [x + dx, h, s * 0.818], [0.063, 0.072, 0.056])
    }
    const { beam } = facets(body, s)
    beam(f.dark, [-1.08, 0.181, 0.543], [1.21, 0.181, 0.543], 0.046)
    box(body, f.dark, [0.686, 0.581, s * 0.721], [0.666, 0.868, 0.226])
    box(body, f.dark, [-1.004, 0.585, s * 0.733], [0.312, 0.748, 0.171])
  }
  box(body, f.dark, [0.066, 0.168, 0], [4.533, 0.047, 1.24])
  box(body, f.dark, [1.413, 0.585, 0], [2.035, 0.782, 1.262], 0.067)
  return {
    openDoors(t: number) {
      doors.forEach((axis, i) => (axis.rotation.y = (i === 0 ? -1 : 1) * 1.04 * t))
    },
    setStyle(style: Style) {
      livery.setStyle(style)
      roof.setStyle(style)
      cover.setStyle(style)
    },
    setScreen(visible: boolean) {
      for (const glass of panes) glass.visible = visible
    },
    setHood: cover.setHood,
  }
}
