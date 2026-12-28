import * as T from 'three'
import { type Finish, mat, patch, sweep, oval, mix, smooth, V } from './geometry'
import { group, hinge, facets } from './surfaces'
import { type Livery } from './livery'
import { type Style } from './car'
import {
  SCREEN_A,
  DOOR_A,
  DOOR_B,
  HATCH,
  HATCH_END,
  baseWidth,
  canopy,
  deck,
  flank,
  shoulder,
} from './shape'

const frame = (x: number) => 0.454 - 0.087 * smooth(-0.32, 0.38, x)
function cut(x: number, t: number, s: number) {
  return t < 0.62
    ? deck(x, mix(baseWidth(x), shoulder(x), t / 0.62), s)
    : flank(x, (t - 0.62) / 0.38, s)
}
export function createCell(body: T.Group, car: T.Group, f: Finish, kit: Livery) {
  const piano = mat(0x0c101b, 0.421, 0.19),
    weld = mat(0x343843, 0.62, 0.297)
  piano.name = 'Obsidian • roof'
  const accent = mat(0x292c33, 0.52, 0.24)
  accent.name = 'Roof rails'
  const { axis: lid, skin: hatch } = hinge(car, 'Engine hatch', HATCH_END, 0.709)
  const rear = f.glass.clone()
  rear.name = 'Celero • hatch glass'
  rear.opacity = 0.643
  f.glass.opacity = 0.721
  const windows = f.glass.clone()
  windows.opacity = 0.682
  windows.name = 'Door window'
  const hinges: T.Group[] = [],
    sides: T.Group[] = []
  for (const s of [1, -1]) {
    const axis = group(car, s === 1 ? 'Door L' : 'Door R')
    const door = group(axis, 'Door shell')
    axis.position.set(DOOR_A, 0.52, s * 0.683)
    door.position.copy(axis.position).negate()
    hinges.push(axis)
    const pane = group(door, 'Side window', true)
    sides.push(pane)
    const frontRoof = (t: number) => mix(-0.292, -0.116, t * t)
    const line = (x: number, t: number) => canopy(x, t, s)
    const top = (
      g: T.Group,
      m: T.Material,
      name: string,
      n: number,
      fn: (u: number, t: number) => T.Vector3,
    ) => patch(g, name, m, n, 22, fn, s > 0)
    top(body, f.glass, 'Panoramic windscreen', 56, (u, v) => line(mix(SCREEN_A, DOOR_A, u), v))
    top(body, f.glass, 'Windscreen', 38, (u, v) => {
      const x = mix(DOOR_A, frontRoof(v), u)
      return line(x, v * frame(x))
    })
    top(body, piano, 'Carbon roof', 36, (u, v) => {
      const x = mix(frontRoof(v), DOOR_B, u)
      const p = line(x, v * frame(x))
      p.y += 0.005 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u)
      return p
    })
    top(body, piano, 'Roll hoop', 6, (u, v) => line(mix(DOOR_B, HATCH, u), v))
    top(hatch, rear, 'Engine glazing', 56, (u, v) => line(mix(HATCH, HATCH_END, u), v))
    top(pane, windows, 'Door glass', 46, (u, v) => {
      const x = mix(DOOR_A, DOOR_B, u)
      return line(x, mix(frame(x), 1, v))
    })
    const travel = (t: number) => mix(DOOR_A, DOOR_B, t)
    sweep(body, 'Header', piano, 0.009, (t) => line(frontRoof(t), t * frame(frontRoof(t))))
    sweep(body, 'A pillar', piano, 0.015, (t) => line(travel(t), frame(travel(t))))
    sweep(body, 'Pillar inlay', accent, 0.004, (t) =>
      line(travel(t), frame(travel(t)) - 0.017).add(V(0, 0.011, s * 0.006)),
    )
    sweep(body, 'Screen base', f.seal, 0.012, (t) => line(mix(SCREEN_A, DOOR_A, t), 1))
    sweep(door, 'Belt seal', piano, 0.012, (t) => line(travel(t), 1))
    sweep(door, 'Quarter frame', piano, 0.012, (t) => line(DOOR_B, mix(frame(DOOR_B), 1, t)))
    sweep(door, 'Forward guide', piano, 0.009, (t) => line(DOOR_A, mix(frame(DOOR_A), 1, t)))
    sweep(door, 'Top gasket', f.seal, 0.008, (t) => line(travel(t), frame(travel(t))))
    sweep(hatch, 'Hatch front', piano, 0.016, (t) => line(HATCH, t))
    sweep(hatch, 'Hatch rear', piano, 0.012, (t) => line(HATCH_END, t))
    sweep(hatch, 'Hatch side', piano, 0.027, (t) => line(mix(HATCH, HATCH_END, t), 1))
    sweep(hatch, 'Hatch fillet', accent, 0.007, (t) => line(mix(HATCH, HATCH_END, t), 0.868))
    // Floating satin metal gills on either side of the transparent engine cover.
    for (let i = 0; i < 7; i++) {
      const a = 0.695 + i * 0.11
      patch(
        hatch,
        'Cooling vane',
        piano,
        6,
        13,
        (u, v) => {
          const x = a + 0.057 * u + 0.097 * v
          return line(x, mix(0.512, 0.918, v)).add(V(0, 0.007 + 0.009 * u, s * 0.005))
        },
        s > 0,
      )
      sweep(
        hatch,
        'Vane trim',
        weld,
        0.004,
        (t) => line(a + 0.057 + 0.097 * t, mix(0.512, 0.918, t)).add(V(0, 0.016, s * 0.005)),
        12,
      )
    }
    // A closed shell around each dihedral door. Side surfaces are painted by
    // orthographic UV projection, so the graphics move with the door.
    kit.panel(door, 'Door top', 0, 64, 20, (u, v) => cut(travel(u), v * 0.62, s), s > 0)
    kit.panel(door, 'Door flank', s, 64, 16, (u, v) => flank(travel(u), v, s), s > 0)
    const trim = (x: number, t: number) =>
      V(
        x,
        mix(cut(x, 0, s).y - 0.019, 0.343 - 0.043 * smooth(0.28, 0.432, x), t),
        s * (0.619 + 0.018 * Math.sin(t * Math.PI)),
      )
    patch(door, 'Inner panel', f.dark, 34, 8, (u, v) => trim(travel(u), v), s < 0)
    patch(door, 'Return', piano, 48, 11, (u, v) => trim(travel(u), 1).lerp(cut(travel(u), 1, s), v))
    patch(door, 'Window runner', f.dark, 39, 7, (u, v) =>
      trim(travel(u), 0).lerp(cut(travel(u), 0, s), v),
    )
    sweep(door, 'Trim piping', accent, 0.006, (t) => trim(travel(t), 0.38), 24)
    for (const x of [DOOR_A, DOOR_B]) {
      patch(door, 'Hinge closeout', f.dark, 19, 5, (u, v) => trim(x, u).lerp(cut(x, u, s), v))
      sweep(body, 'Door cut', f.seal, 0.0048, (t) => cut(x, t, s))
      sweep(body, 'Cabin seal', f.dark, 0.017, (t) => trim(x, t), 14)
    }
    const parts = facets(door, s)
    parts.beam(weld, [-0.268, 0.389, 0.608], [-0.196, 0.471, 0.598], 0.013)
    parts.beam(f.dark, [-0.196, 0.471, 0.598], [-0.012, 0.471, 0.602], 0.017)
    const lock = deck(0.284, 0.737, s, 0.002)
    oval(door, 'Flush release', f.seal, lock, 0.069, 0.009, 0.016, 16)
    oval(door, 'Handle', weld, lock.add(V(0.003, 0.003, 0)), 0.057, 0.008, 0.012, 16)
    // Compact rear-facing cameras are faired into the belt line.
    const cam = deck(-0.68, 0.797, s, 0.011)
    parts.beam(piano, [cam.x, cam.y - 0.012, 0.797], [-0.714, 0.734, 0.915], 0.023, 0.016)
    oval(door, 'Camera pod', piano, V(-0.716, 0.735, s * 0.911), 0.092, 0.032, 0.046, 24)
    oval(door, 'Camera cap', f.paint, V(-0.727, 0.746, s * 0.911), 0.084, 0.025, 0.046, 24)
    oval(door, 'Rear camera', f.chrome, V(-0.63, 0.735, s * 0.912), 0.006, 0.016, 0.019, 16)
    oval(door, 'Lens', piano, V(-0.625, 0.735, s * 0.912), 0.005, 0.013, 0.015, 16)
    // Hinge plate and gas spring, concealed below the roof rail when shut.
    const brace = facets(body, s)
    brace.beam(weld, [DOOR_A - 0.049, 0.327, 0.625], [DOOR_A, 0.52, 0.68], 0.022)
    brace.beam(f.chrome, [DOOR_A, 0.52, 0.619], [DOOR_A, 0.52, 0.729], 0.024)
  }
  return {
    hinges,
    lid,
    setStyle(style: Style) {
      accent.color.setHex(style === 'plain' ? 0x383c42 : style === 'teku' ? 0x0571ed : 0xb146b3)
    },
    open(t: number) {
      hinges.forEach((pivot, i) => {
        const s = 1 - 2 * i
        pivot.rotation.set(s * -0.17 * t, -s * 0.591 * t, 1.106 * t, 'YZX')
        pivot.position.z = s * (0.683 + 0.207 * t)
        pivot.position.y = 0.52 + 0.079 * t
      })
    },
    setScreen(on: boolean) {
      sides.forEach((g) => (g.visible = on))
    },
    setHood(closed: boolean) {
      lid.rotation.z = closed ? 0 : -1.017
    },
  }
}
