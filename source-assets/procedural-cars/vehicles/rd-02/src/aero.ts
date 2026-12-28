import * as T from 'three'
import { type Finish, V, patch, mix, mat, sweep, add } from './geometry'
import { facets, group, hinge, type Field } from './surfaces'
import { createMarks } from './marks'
import type { Style } from './car'

// Each section defines the two edges of a swept blade and the two core thicknesses.
type Section = [
  x: number,
  yi: number,
  zi: number,
  yo: number,
  zo: number,
  di: number,
  outerDepth: number,
]
function foil(
  root: T.Group,
  f: Finish,
  s: number,
  sections: Section[],
  top: T.Material,
  vinyl?: T.Material,
  side: T.Material = top,
) {
  const n = sections.length - 1
  const point = (u: number, v: number, w: number) => {
    const a = Math.min(n - 1, Math.floor(u * n))
    const k = (j: number) => mix(sections[a][j], sections[a + 1][j], u * n - a)
    const h = mix(k(1), k(3), v) + 0.0055 * Math.sin(Math.PI * v)
    return V(k(0), h - w * mix(k(5), k(6), v), s * mix(k(2), k(4), v))
  }
  // Explicit bevel bands keep sharp reflections all the way around the laminate.
  const face: Field = (u, v) => point(u, 0.023 + 0.954 * v, 0)
  const lower: Field = (u, v) => point(u, 0.023 + 0.954 * v, 1)
  const count = n * 8
  patch(root, 'Airfoil', top, count, 8, face, s > 0)
  patch(root, 'Airfoil • underside', f.carbon, count, 6, lower, s < 0)
  if (vinyl) {
    const cover = patch(
      root,
      'Enamel',
      vinyl,
      count,
      8,
      (u, v) => face(u, v).add(V(0, 0.0013, 0)),
      s > 0,
    )
    const attr = cover.geometry.getAttribute('uv')
    const x0 = sections[0][0],
      range = sections[n][0] - x0
    const pos = cover.geometry.getAttribute('position')
    for (let i = 0; i < attr.count; i++) attr.setXY(i, (pos.getX(i) - x0) / range, 1 - attr.getY(i))
  }
  for (const edge of [0, 1]) {
    const line = (u: number, v: number) => point(u, edge, v)
    patch(root, 'Polished edge', top, count, 2, (u, v) => face(u, edge).lerp(line(u, 0.159), v))
    patch(root, 'Shear web', side, count, 4, (u, v) => line(u, mix(0.159, 0.887, v)))
    patch(root, 'Edge return', f.dark, count, 2, (u, v) => line(u, 0.887).lerp(lower(u, edge), v))
    patch(root, 'Tip', side, 8, 5, (u, v) => point(edge, u, v))
    sweep(root, 'Lacquer bead', top, 0.0049, (t) => face(t, edge), count)
  }
  return { face, point }
}
export function createAero(body: T.Group, car: T.Group, f: Finish) {
  const { paint, dark, carbon, chrome, accent } = f
  const iron = mat(0x4f5762, 0.873, 0.241),
    edge = mat(0x1b2028, 0.787, 0.311)
  const light = mat(0xffffff, 0.268, 0.219)
  const { axis, skin } = hinge(car, 'Wing', 1.197, 1.105)
  const markings = createMarks()
  const ion = group(skin, 'Ion • field stabilizers', true)
  const ember = group(skin, 'Ember • speed brakes', true)
  let style: Style = 'plain',
    kit = true
  for (const [i, s] of [1, -1].entries()) {
    const { panel, beam } = facets(body, s)
    // Narrow fender pylons on the inside edges of the inboard front suspension.
    panel(
      paint,
      [
        [-2.079, 0.563, 0.541],
        [-1.937, 0.637, 0.541],
        [-1.387, 0.921, 0.594],
        [-0.827, 0.973, 0.608],
        [-0.812, 0.717, 0.519],
        [-1.541, 0.577, 0.509],
      ],
      0.008,
    )
    panel(
      paint,
      [
        [-2.077, 0.564, 0.567],
        [-1.416, 0.913, 0.657],
        [-0.827, 0.964, 0.687],
        [-0.829, 0.726, 0.584],
        [-1.581, 0.565, 0.619],
      ],
      0.008,
    )
    panel(
      paint,
      [
        [-2.077, 0.564, 0.567],
        [-1.416, 0.913, 0.657],
        [-0.827, 0.964, 0.687],
        [-0.827, 0.973, 0.608],
        [-1.387, 0.921, 0.594],
        [-1.937, 0.637, 0.541],
      ],
      0.007,
    )
    beam(iron, [-1.513, 0.625, 0.563], [-1.232, 0.873, 0.776], 0.036, 0.026)
    const visor = foil(
      body,
      f,
      s,
      [
        [-1.97, 0.846, 1.045, 0.839, 1.121, 0.031, 0.026],
        [-1.698, 0.897, 0.849, 0.87, 1.041, 0.05, 0.04],
        [-1.399, 0.925, 0.577, 0.908, 0.937, 0.061, 0.042],
        [-0.858, 0.987, 0.562, 0.96, 0.758, 0.072, 0.04],
        [-0.776, 0.952, 0.598, 0.931, 0.714, 0.05, 0.031],
      ],
      paint,
      undefined,
      edge,
    )
    sweep(body, 'Tapered marker', light, 0.0056, (t) => visor.point(0.031 + 0.908 * t, 1, 0.65), 39)
    // Arrowhead side pods wrap around the intercooler and end just ahead of the rear tyre.
    const pod = foil(
      body,
      f,
      s,
      [
        [-1.07, 0.882, 0.581, 0.837, 0.717, 0.111, 0.065],
        [-0.895, 0.874, 0.55, 0.766, 0.865, 0.139, 0.078],
        [-0.658, 0.852, 0.545, 0.667, 1.076, 0.175, 0.072],
        [0.21, 0.786, 0.561, 0.511, 1.156, 0.195, 0.093],
        [0.704, 0.717, 0.618, 0.416, 1.171, 0.191, 0.084],
        [0.913, 0.643, 0.707, 0.403, 1.096, 0.179, 0.073],
      ],
      paint,
      markings.sides[i],
      edge,
    )
    sweep(body, 'Lower reveal', iron, 0.006, (t) => pod.point(t, 1, 0.761), 55)
    sweep(body, 'Side light', light, 0.005, (t) => pod.point(0.422 + 0.544 * t, 1, 0.278), 35)
    panel(
      carbon,
      [
        [-0.652, 0.583, 1.047],
        [0.44, 0.392, 1.136],
        [0.708, 0.326, 1.142],
        [0.818, 0.212, 0.813],
        [0.059, 0.142, 0.712],
        [-0.573, 0.233, 0.617],
      ],
      0.006,
    )
    panel(
      iron,
      [
        [-0.567, 0.234, 0.616],
        [-0.422, 0.217, 0.692],
        [0.148, 0.227, 0.879],
        [0.814, 0.245, 0.924],
        [0.629, 0.156, 0.811],
        [0.263, 0.142, 0.753],
      ],
      0.009,
    )
    beam(iron, [-0.447, 0.269, 0.609], [0.255, 0.501, 0.991], 0.032)
    beam(dark, [0.446, 0.241, 0.775], [0.76, 0.415, 1.086], 0.039)
    const vane = foil(
      body,
      f,
      s,
      [
        [0.252, 0.993, 0.478, 0.98, 0.636, 0.219, 0.191],
        [0.481, 1.022, 0.498, 1.024, 0.738, 0.291, 0.291],
        [0.909, 1.067, 0.516, 1.11, 0.805, 0.359, 0.43],
        [1.239, 1.13, 0.521, 1.198, 0.864, 0.171, 0.205],
        [1.706, 1.246, 0.608, 1.353, 0.973, 0.08, 0.065],
        [1.866, 1.326, 0.682, 1.41, 1.009, 0.053, 0.042],
      ],
      paint,
      markings.fin,
      paint,
    )
    // Recessed diagonal slots using parametric coordinates on the nacelle.
    const face = (u: number, v: number) => vane.point(u, 1, v).add(V(0, 0, s * 0.002))
    const inlet = (a: number, b: number) =>
      face(0.198 + 0.386 * a - 0.052 * b, 0.281 + (0.441 - 0.125 * a) * b)
    patch(body, 'Blade vent', f.seal, 32, 6, inlet)
    for (const e of [0, 1]) {
      sweep(body, 'Vent lip', iron, 0.0059, (t) => inlet(t, e))
      sweep(body, 'Vent jamb', iron, 0.0059, (t) => inlet(e, t))
    }
    for (const j of [0.325, 0.677])
      sweep(body, 'Vent slat', edge, 0.008, (t) => inlet(t, j).add(V(0, 0, s * 0.006)))
    sweep(body, 'Rail', iron, 0.016, (t) => vane.point(t * 0.728, 0, 0.233))
    // Hinge and paired electrohydraulic adjusters exposed at the root of the two prongs.
    beam(edge, [1.203, 1.083, 0.036], [1.203, 1.083, 0.534], 0.076)
    beam(chrome, [1.203, 1.083, 0.342], [1.203, 1.083, 0.38], 0.084)
    beam(iron, [1.167, 0.843, 0.346], [1.34, 1.108, 0.346], 0.042)
    beam(iron, [1.295, 0.846, 0.165], [1.575, 1.061, 0.165], 0.036)
    const fork = foil(
      skin,
      f,
      s,
      [
        [1.079, 1.088, 0.028, 1.094, 0.303, 0.074, 0.095],
        [1.261, 1.177, 0.062, 1.154, 0.467, 0.157, 0.13],
        [1.696, 1.254, 0.106, 1.226, 0.524, 0.214, 0.169],
        [2.013, 1.326, 0.13, 1.304, 0.507, 0.226, 0.208],
        [2.54, 1.437, 0.196, 1.419, 0.49, 0.103, 0.098],
        [2.658, 1.46, 0.222, 1.45, 0.46, 0.046, 0.051],
      ],
      paint,
      markings.codes[i],
      paint,
    )
    for (const k of [0, 1])
      sweep(skin, 'Tail strip', light, 0.009, (u) => fork.point(0.576 + 0.397 * u, k, 0.621))
    for (const u of [0.208, 0.66, 0.76, 0.916]) {
      const p = fork.point(u, 1, 0.385)
      add(
        skin,
        'Flush screw',
        new T.CylinderGeometry(0.012, 0.011, 0.006, 10),
        iron,
        p.x,
        p.y,
        p.z,
      ).rotation.x = Math.PI / 2
    }
    foil(
      ion,
      f,
      s,
      [
        [1.52, 1.242, 0.426, 1.271, 0.516, 0.079, 0.054],
        [1.923, 1.355, 0.483, 1.591, 0.663, 0.092, 0.04],
        [2.369, 1.429, 0.45, 1.662, 0.705, 0.082, 0.033],
        [2.541, 1.416, 0.452, 1.522, 0.624, 0.061, 0.032],
      ],
      f.orange,
      undefined,
      accent,
    )
    const end = foil(
      ember,
      f,
      s,
      [
        [1.945, 1.317, 0.41, 1.322, 0.516, 0.1, 0.075],
        [2.178, 1.435, 0.381, 1.467, 0.76, 0.062, 0.071],
        [2.361, 1.478, 0.314, 1.545, 0.91, 0.052, 0.039],
        [2.446, 1.508, 0.279, 1.551, 0.945, 0.041, 0.038],
      ],
      carbon,
      undefined,
      accent,
    )
    sweep(ember, 'End plate', accent, 0.013, (t) => end.face(t, 1))
  }
  const setKit = (on: boolean) => {
    kit = on
    ion.visible = style === 'ion' && on
    ember.visible = style === 'ember' && on
  }
  return {
    setStyle(next: Style) {
      style = next
      markings.setStyle(style)
      setKit(kit)
      light.color.copy(f.accent.color)
      light.emissive.copy(light.color)
    },
    setKit,
    setBoost(value: number) {
      light.emissiveIntensity = 0.257 + 1.82 * value
    },
    raiseSpoiler(t: number) {
      axis.rotation.z = 0.28 * t
    },
  }
}
