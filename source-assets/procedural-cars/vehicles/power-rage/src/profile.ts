import { V } from './geometry'
export const getFront = (t: number, s: number) =>
  V(-2.17, 0.808 - 0.102 * t ** 5.5, 1.026 * s * t)
export const getRear = (t: number, s: number) => V(2.084, 1.013 - 0.071 * t ** 5.5, 1.047 * s * t)
import { mix, bell, smooth, spline } from './geometry'

// Longitudinal stations in metres. Spine, half-beam, beltline and fender crown.
const stations = [
  [-2.17, 0.808, 1.026, 0.706, 0.755],
  [-2.06, 0.834, 1.062, 0.759, 0.818],
  [-1.915, 0.859, 1.083, 0.809, 0.864],
  [-1.685, 0.885, 1.093, 0.86, 0.919],
  [-1.478, 0.897, 1.097, 0.887, 0.938],
  [-1.261, 0.904, 1.091, 0.878, 0.931],
  [-1.024, 0.913, 1.054, 0.869, 0.921],
  [-0.814, 0.924, 1.005, 0.862, 0.908],
  [-0.428, 0.93, 0.987, 0.875, 0.917],
  [0.154, 0.954, 0.992, 0.911, 0.951],
  [0.622, 0.985, 1.022, 0.95, 0.99],
  [0.991, 1.016, 1.082, 0.997, 1.045],
  [1.226, 1.035, 1.117, 1.028, 1.075],
  [1.459, 1.045, 1.132, 1.047, 1.09],
  [1.763, 1.04, 1.115, 1.025, 1.066],
  [1.96, 1.031, 1.084, 0.987, 1.036],
  [2.084, 1.013, 1.047, 0.942, 0.991],
]
export const getSpine = (x: number) => spline(stations, x)
export const getWide = (x: number) => spline(stations, x, 2)
export const getEdge = (x: number) => spline(stations, x, 3)
export function getDeck(x: number, z: number) {
  const t = Math.abs(z) / getWide(x),
    h = getSpine(x),
    c = spline(stations, x, 4)
  const angle = smooth(0.53, 0.83, t)
  const y =
    mix(h - 0.012 * t * t, c, angle) -
    (c - getEdge(x)) * Math.max(0, (t - 0.812) / 0.188) ** 3 -
    0.008 * bell(t, 0.612, 0.057) * bell(x, -1.449, 0.55)
  return V(
    x,
    mix(
      mix(y, getFront(t, 1).y, smooth(-1.935, -2.17, x)),
      getRear(t, 1).y,
      smooth(1.89, 2.084, x),
    ),
    z,
  )
}
export function getSide(x: number, y: number, s: number) {
  const e = getEdge(x),
    q = e - y
  const shell = smooth(-2.17, -2.01, x) * smooth(2.084, 1.973, x)
  const flare = smooth(-1.045, -0.734, x) * smooth(1.02, 0.732, x)
  const crease =
    0.013 * bell(q, 0.074, 0.036) + 0.009 * bell(q, 0.31, 0.18) - 0.029 * bell(y, 0.352, 0.064)
  const intake = 0.062 * bell(y, 0.48, 0.18) * smooth(-0.18, 0.53, x) * smooth(0.89, 0.551, x)
  const roll = 0.016 * (1 - Math.exp(-Math.max(0, q) * 30)) - 0.03 * smooth(0.49, 0.158, y)
  return V(
    x,
    y,
    s * (getWide(x) + shell * (roll + flare * smooth(0, 0.039, q) * (crease - intake))),
  )
}
export const getHoodWidth = (x: number) =>
  0.57 + 0.136 * smooth(-2.24, -0.84, x) + 0.027 * bell(x, -1.66, 0.46)
export const getCowl = (x: number, s: number) => getDeck(x, s * 0.865)
