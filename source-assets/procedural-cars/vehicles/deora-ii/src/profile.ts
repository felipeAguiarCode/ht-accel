import { V, PI, bell, mix, smooth, spline, clamp } from './geometry'
export const FLOOR = 0.112,
  BELT = 0.95,
  SILL = 0.586,
  MAX = 1.658,
  F = -1.868,
  END = 2.202,
  BED = -0.68
export const CUT = 0.663
// Width and nose projection at horizontal waterlines. The forward cab and
// wraparound windshield are surfaces of the same continuous hull.
const lines = [
  [0.112, -2.374, F, 1.024, BED],
  [0.196, -2.367, F, 1.038, BED],
  [0.399, -2.39, F, 1.061, BED],
  [0.51, -2.365, F, 1.064, BED],
  [0.586, -2.324, F, 1.069, BED],
  [0.65, -2.36, F, 1.078, BED],
  [0.798, -2.398, F, 1.093, BED],
  [0.889, -2.394, F, 1.091, BED],
  [0.95, -2.382, F, 1.082, BED],
  [1.02, -2.355, -1.853, 1.048, -0.687],
  [1.112, -2.311, -1.829, 1.007, -0.701],
  [1.246, -2.234, -1.775, 0.967, -0.71],
  [1.407, -2.101, -1.706, 0.916, -0.714],
  [1.5, -1.981, -1.653, 0.865, -0.754],
  [1.564, -1.864, -1.59, 0.793, -0.808],
  [1.612, -1.713, -1.514, 0.665, -0.931],
  [1.644, -1.565, -1.425, 0.406, -1.055],
  [1.658, -1.341, -1.337, 0.00001, -1.336],
]
export function breadth(x: number, y: number) {
  const base = spline(lines, y, 3)
  const flares = bell(x, -1.39, 0.52) + bell(x, 1.715, 0.56)
  const depth = smooth(F, -0.88, x)
  const edge = 1 - smooth(1.96, 2.24, x)
  const waste = depth * (1 - smooth(0.743, 1.29, x))
  const scoop = waste * (0.037 + 0.036 * bell(y, 0.431, 0.15))
  const inset = 0.022 * bell(y, 0.256, 0.096) * depth
  const lip = 0.035 * bell(y, 0.138, 0.09) * smooth(-2, -1.39, x)
  const haunch = (flares - 0.429) * 0.017 * smooth(F, -1.6, x) + 0.021 * smooth(0.876, 1.422, x)
  return mix(
    1.036 + 0.031 * Math.sin((PI * (y - FLOOR)) / 0.901),
    base + haunch - scoop - inset + lip,
    edge,
  )
}
export function nose(u: number, y: number, s: number) {
  const join = spline(lines, y, 2),
    start = spline(lines, y, 1),
    w = spline(lines, y, 3)
  const a = u * PI * 0.5
  return V(
    join - (join - start) * Math.max(0, Math.cos(a)) ** 1.08,
    y,
    s * w * Math.sin(a) ** 0.913,
  )
}
export const wall = (x: number, y: number, s: number) => V(x, y, s * breadth(x, y))
// Side glass sweeps from the corner of the nose to the rear cabin pillar.
export function canopy(u: number, y: number, s: number) {
  if (u < 1) return nose(u, y, s)
  const x = mix(spline(lines, y, 2), spline(lines, y, 4), u - 1)
  const z =
    spline(lines, y, 3) -
    (u - 1) ** 3 *
      (0.125 * smooth(0.947, 1.188, y) + 0.09 * smooth(1.48, 1.643, y)) *
      (1 - smooth(1.595, MAX, y))
  return V(x, y, s * z)
}
export function well(x: number) {
  const front = x < 0
  const axle = front ? -1.39 : 1.715,
    h = front ? 0.422 : 0.434,
    r = h + 0.026
  const dx = Math.abs(x - axle)
  if (dx <= r) return h + Math.sqrt(Math.max(0, r * r - dx * dx))
  return mix(h, FLOOR, clamp((dx - r) / 0.021))
}
export function rearDoor(y: number, z: number) {
  const end = canopy(2, y, 1)
  const c = clamp(Math.abs(z) / end.z)
  return V(end.x + 0.029 * (1 - c * c) * (1 - smooth(1.6, MAX, y)), y, z)
}
