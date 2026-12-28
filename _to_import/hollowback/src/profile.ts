import { V, spline, mix, bell, smooth } from './geometry'
export const getFront = (t: number, s: number) => V(-2.17, 0.919 - 0.074 * t ** 6, 1.025 * s * t)
export const getRear = (t: number, s: number) => V(2.084, 1.103 - 0.055 * t ** 6, 1.047 * s * t)
// Long hood, high waist and rolled shoulders of the two-seat muscle coupe.
const stations = [
  [-2.17, 0.919, 1.025, 0.845, 0.895],
  [-2.076, 0.923, 1.047, 0.876, 0.928],
  [-1.925, 0.93, 1.065, 0.893, 0.95],
  [-1.68, 0.948, 1.084, 0.916, 0.967],
  [-1.478, 0.964, 1.092, 0.93, 0.976],
  [-1.24, 0.975, 1.08, 0.925, 0.973],
  [-1, 0.989, 1.045, 0.918, 0.967],
  [-0.813, 0.996, 1.011, 0.921, 0.969],
  [-0.43, 1.005, 0.989, 0.939, 0.991],
  [0.055, 1.017, 0.981, 0.952, 1.012],
  [0.493, 1.026, 0.996, 0.981, 1.036],
  [0.797, 1.06, 1.043, 1.022, 1.08],
  [1.16, 1.097, 1.098, 1.066, 1.121],
  [1.459, 1.118, 1.128, 1.102, 1.15],
  [1.75, 1.131, 1.125, 1.108, 1.162],
  [1.975, 1.123, 1.083, 1.079, 1.135],
  [2.084, 1.103, 1.047, 1.048, 1.098],
]
export const getSpine = (x: number) => spline(stations, x)
export const getWide = (x: number) => spline(stations, x, 2)
export const getEdge = (x: number) => spline(stations, x, 3)
export function getDeck(x: number, z: number) {
  const t = Math.abs(z) / getWide(x),
    c = spline(stations, x, 4)
  const y =
    mix(getSpine(x) - 0.009 * t ** 2, c, smooth(0.56, 0.845, t)) -
    (c - getEdge(x)) * Math.max(0, (t - 0.839) / 0.161) ** 2.4 -
    0.018 * bell(t, 0.728, 0.046) * bell(x, -1.504, 0.672)
  return V(
    x,
    mix(
      mix(y, getFront(t, 1).y, smooth(-1.946, -2.17, x)),
      getRear(t, 1).y,
      smooth(1.965, 2.084, x),
    ),
    z,
  )
}
export function getSide(x: number, y: number, s: number) {
  const q = getEdge(x) - y
  const envelope = smooth(-2.17, -2.012, x) * smooth(2.084, 1.966, x)
  const door = smooth(-1.12, -0.733, x) * smooth(1.029, 0.72, x)
  const crease =
    0.018 * bell(q, 0.084, 0.039) - 0.035 * bell(y, 0.524, 0.238) - 0.042 * smooth(0.49, 0.242, y)
  const roll = 0.016 * (1 - Math.exp(-Math.max(0, q) * 30)) - 0.024 * smooth(0.49, 0.16, y)
  return V(x, y, s * (getWide(x) + envelope * (roll + door * smooth(0, 0.049, q) * crease)))
}
export const getHoodWidth = (x: number) => 0.698 + 0.06 * smooth(-2.17, -0.831, x)
export const getCowl = (x: number, s: number) => getDeck(x, s * 0.865)
