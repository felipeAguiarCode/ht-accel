import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  type Finish,
  V,
  add,
  patch,
  smooth,
  sweep,
  PI,
  mat,
  mix,
  spline,
  trace,
  type XYZ,
} from './geometry'
import { group, facets } from './surfaces'
import type { Style } from './car'

const deck = (x: number) =>
  spline(
    [
      [-1.78, 0.646],
      [-1.58, 0.702],
      [-1.43, 0.744],
      [-1.32, 0.765],
      [-0.86, 0.791],
      [0, 0.844],
      [0.22, 0.859],
      [0.469, 0.849],
    ],
    x,
  )
function bubble(x: number, u: number, s: number) {
  const t = (x + 1.78) / 1.926
  const q = Math.max(0, 1 - Math.max(0, 1 - t) ** 2)
  const h = 0.352 * Math.pow(q, 0.699) * (1 - 0.055 * smooth(0.78, 1, t))
  const r = 0.243 * (0.072 + 0.928 * Math.pow(q, 0.489))
  return V(
    x,
    deck(x) + 0.007 + h * Math.pow(Math.sin(u * PI), 0.954),
    s * (0.254 - r * Math.cos(u * PI)),
  )
}
export function createChassis(body: T.Group, car: T.Group, f: Finish) {
  const { dark, paint, seal, carbon, chrome } = f
  const iron = mat(0x4e5969, 0.798, 0.278),
    satin = mat(0x888e98, 0.829, 0.32)
  const emitter = mat(0xffffff, 0.13, 0.215)
  const glass = f.glass
  glass.name = 'RD-02 • polarized canopy'
  glass.metalness = 0.117
  glass.roughness = 0.101
  glass.clearcoat = 0.892
  glass.opacity = 0.806
  glass.clearcoatRoughness = 0.084
  const screens: T.Mesh[] = [],
    hatches: T.Group[] = [],
    elevators: T.Group[] = []
  const box = (g: T.Group, m: T.Material, c: XYZ, d: XYZ, r = 0.013) =>
    add(g, 'Monocoque', new RoundedBoxGeometry(...d, 2, r), m, ...c)
  box(body, carbon, [-0.413, 0.326, 0], [2.45, 0.364, 0.99], 0.08)
  box(body, seal, [-0.598, 0.505, 0], [1.979, 0.034, 0.967], 0.016)
  box(body, dark, [-0.573, 0.503, 0], [1.93, 0.015, 0.955], 0.004)
  // Octagonal titanium spaceframe and faceted, tapered undertray.
  const section = (x: number) =>
    spline(
      [
        [-1.595, 0.505],
        [-1.385, 0.51],
        [-1.18, 0.543],
        [-0.855, 0.591],
        [0.1, 0.597],
        [0.49, 0.629],
        [0.777, 0.618],
      ],
      x,
    )
  for (const s of [1, -1]) {
    const { beam, panel } = facets(body, s)
    const wall = (x: number, k: number) => {
      const r = section(x),
        y = deck(x)
      return [
        V(x, 0.137, 0),
        V(x, 0.137, s * (r - 0.184)),
        V(x, 0.249, s * (r - 0.041)),
        V(x, 0.342, s * r),
        V(x, y - 0.119, s * r),
        V(x, y - 0.016, s * (r - 0.007)),
        V(x, y, s * 0.492),
        V(x, y - 0.004, s * 0.462),
        V(x, 0.506, s * 0.462),
      ][k]
    }
    for (let k = 0; k < 8; k++)
      patch(
        body,
        'Tub',
        [seal, carbon, iron, iron, dark, paint, paint, seal][k],
        42,
        2,
        (u, v) => {
          const x = mix(-1.595, 0.49, u)
          return wall(x, k).lerp(wall(x, k + 1), v)
        },
        s < 0,
      )
    for (const [a, b] of [
      [-1.595, -1.332],
      [0.117, 0.49],
    ]) {
      patch(
        body,
        'Upper bulkhead',
        dark,
        12,
        2,
        (u, v) => {
          const x = mix(a, b, u)
          return V(x, deck(x) - 0.003, 0.469 * v * s)
        },
        s > 0,
      )
      const d = a < 0 ? b : a
      patch(body, 'Bulkhead', seal, 2, 2, (u, v) => V(d, mix(0.31, deck(d), v), s * 0.49 * u))
    }
    sweep(body, 'Recovery rail', satin, 0.007, (t) => wall(mix(-1.51, 0.428, t), 6))
    // Suspension hardpoints, side heat exchangers and shielded hydraulic lines.
    const qs: XYZ[] = [
      [-1.232, 0.33, 0.579],
      [-0.937, 0.524, 0.633],
      [-0.639, 0.513, 0.646],
      [0.24, 0.343, 0.711],
      [0.278, 0.247, 0.709],
      [-0.795, 0.238, 0.614],
    ]
    panel(iron, qs, 0.012)
    panel(
      carbon,
      [
        [-0.964, 0.258, 0.615],
        [-0.725, 0.407, 0.652],
        [0.198, 0.311, 0.736],
        [0.173, 0.274, 0.746],
      ],
      0.009,
    )
    for (const k of [0, 1, 2]) {
      const y = 0.342 + 0.067 * k
      trace(
        body,
        'Coolant hose',
        k === 2 ? f.orange : satin,
        k === 2 ? 0.014 : 0.027,
        [
          V(-1.238, y, 0.488 * s),
          V(-1.087, y, 0.572 * s),
          V(-0.828, y, 0.609 * s),
          V(-0.467, y, 0.624 * s),
          V(-0.373, y + 0.041, 0.655 * s),
        ],
        9,
      )
      for (const x of [-1.074, -0.837, -0.57]) {
        const z = x < -0.98 ? 0.575 : 0.62
        beam(dark, [x - 0.015, y, z], [x + 0.012, y, z], 0.036)
        beam(chrome, [x - 0.008, y, z], [x + 0.005, y, z], 0.038)
      }
    }
    box(body, seal, [-0.026, 0.486, 0.626 * s], [0.774, 0.329, 0.091], 0.04)
    for (let i = 0; i < 16; i++) {
      const x = -0.39 + 0.047 * i
      const fin = box(body, iron, [x, 0.486, 0.687 * s], [0.016, 0.273, 0.063], 0.006)
      fin.rotation.z = -0.24
    }
    for (let j = 0; j < 3; j++) {
      const x = -1.048 + j * 0.103
      beam(satin, [x, 0.571, 0.563], [x, 0.571, 0.601], 0.047)
      beam(seal, [x, 0.571, 0.602], [x, 0.571, 0.606], 0.033)
      beam(iron, [x, 0.571, 0.606], [x, 0.571, 0.612], 0.019)
    }
    // Double-bubble data canopy. Each shell and its edge seal swing out on their own rail.
    const carrier = group(car, s === 1 ? 'Guide_L' : 'Guide_R')
    elevators.push(carrier)
    const pivot = group(carrier, s === 1 ? 'Canopy_L' : 'Canopy_R')
    const cover = group(pivot, 'Canopy frame')
    pivot.position.set(-0.465, 0.813, 0.495 * s)
    cover.position.copy(pivot.position).negate()
    hatches.push(pivot)
    const arc = (t: number, u: number) => bubble(mix(-1.78, 0.146, t * t * (2 - t)), u, s)
    sweep(cover, 'Nose seal', seal, 0.012, (u) => arc(0, u), 10)
    const canopy = patch(cover, 'Laminated screen', glass, 58, 37, arc, s > 0)
    canopy.renderOrder = 2
    screens.push(canopy)
    for (const t of [0, 1]) {
      sweep(cover, 'Rubber molding', seal, 0.012, (u) => arc(u, t))
      sweep(cover, 'Titanium seal', iron, 0.006, (u) => arc(u, t).add(V(0, 0.011, 0)))
      sweep(cover, 'Window light', emitter, 0.004, (u) =>
        arc(u, t ? 0.974 : 0.026).add(V(0, -0.003, 0)),
      )
    }
    const ram = facets(carrier, s)
    const anchors = facets(cover, s)
    for (const x of [-0.976, -0.397, -0.043]) {
      const y = deck(x)
      const pad = bubble(x, 1, 1)
      beam(iron, [x, y - 0.24, 0.493], [x, y - 0.013, 0.493], 0.031)
      beam(satin, [x, y - 0.014, 0.493], [x, y, 0.493], 0.033)
      ram.beam(chrome, [x, 0.533, 0.493], [x, 0.808, 0.493], 0.014)
      ram.beam(iron, [x - 0.044, 0.813, 0.495], [x + 0.044, 0.813, 0.495], 0.019)
      ram.beam(satin, [x - 0.018, 0.813, 0.495], [x + 0.018, 0.813, 0.495], 0.021)
      anchors.beam(iron, [x, 0.813, 0.495], [x, pad.y, pad.z], 0.014)
    }
    const ring = (u: number, v: number) => {
      const w = PI * v
      return V(
        0.135 + 0.335 * u,
        deck(0.145) + (0.349 - 0.092 * u ** 2) * Math.sin(w),
        s * (0.265 - (0.26 - 0.028 * u ** 2) * Math.cos(w)),
      )
    }
    patch(body, 'Dorsal collar', paint, 14, 30, ring, s > 0)
    patch(body, 'Inner arch', seal, 12, 26, (u, v) => ring(u, v).add(V(0, -0.035, 0)), s < 0)
    patch(body, 'Rear firewall', dark, 24, 4, (u, v) =>
      ring(1, u).lerp(V(0.471, 0.718, s * 0.262), v),
    )
    for (const w of [0, 1])
      patch(body, 'Collar returns', paint, 10, 2, (u, v) => ring(u, w).add(V(0, -0.061 * v, 0)))
    for (const u of [0, 0.96]) sweep(body, 'Fairing seal', iron, 0.013, (v) => ring(u, v), 38)
    sweep(body, 'Seam', seal, 0.016, (v) => ring(0, v).add(V(-0.008, -0.011, 0)), 43)
    sweep(cover, 'Glass bead', satin, 0.009, (v) => arc(1, v), 37)
    for (let i = 0; i < 5; i++)
      sweep(body, 'Thermal slots', dark, 0.009, (v) => ring(0.556 + i * 0.07, 0.52 + v * 0.298), 15)
  }
  const setStyle = (style: Style) => {
    const p = style === 'plain',
      i = style === 'ion'
    glass.color.setHex(p ? 0xa1d505 : i ? 0x00aee6 : 0x942609)
    glass.emissive.setHex(p ? 0x92ce00 : i ? 0x00aaff : 0xff3300)
    glass.emissiveIntensity = p ? 0.123 : i ? 0.136 : 0.071
    glass.opacity = p ? 0.814 : i ? 0.745 : 0.781
    emitter.color.copy(f.accent.color)
    emitter.emissive.copy(emitter.color)
  }
  return {
    setStyle,
    openDoors(t: number) {
      elevators.forEach((g) => (g.position.y = 0.218 * smooth(0, 0.53, t)))
      hatches.forEach((g, i) => (g.rotation.x = (i ? -1 : 1) * 1.588 * smooth(0.53, 1, t)))
    },
    setScreen(show: boolean) {
      for (const o of screens) o.visible = show
    },
    setBoost(z: number) {
      emitter.emissiveIntensity = 0.38 + z * 1.88
    },
  }
}
