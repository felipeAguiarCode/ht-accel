import { spline, V, smooth, mix, bell } from './geometry'

// Each station gives x, spine radius, glass sill height, deck half-width,
// deck shoulder height and the crown of the central violet ribbon.
const STATIONS = [
  [-2.394, 0.159, 0.715, 1.013, 0.726, 0.754],
  [-2.26, 0.188, 0.734, 1.069, 0.79, 0.785],
  [-2.09, 0.222, 0.758, 1.099, 0.824, 0.819],
  [-1.8, 0.286, 0.797, 1.116, 0.912, 0.879],
  [-1.57, 0.347, 0.824, 1.114, 0.917, 0.932],
  [-1.31, 0.403, 0.862, 1.067, 0.872, 1.013],
  [-1.17, 0.435, 0.883, 1.032, 0.885, 1.074],
  [-0.68, 0.502, 0.957, 0.892, 0.974, 1.239],
  [-0.27, 0.525, 1.007, 0.781, 1.051, 1.288],
  [0.14, 0.521, 1.041, 0.745, 1.117, 1.286],
  [0.47, 0.514, 1.074, 0.758, 1.156, 1.253],
  [0.625, 0.511, 1.082, 0.813, 1.146, 1.23],
  [1.035, 0.498, 1.081, 1.006, 1.083, 1.16],
  [1.33, 0.472, 1.083, 1.099, 1.048, 1.119],
  [1.63, 0.394, 1.055, 1.127, 1.054, 1.081],
  [1.855, 0.303, 1.019, 1.134, 1.037, 1.044],
  [2.045, 0.226, 0.963, 1.133, 0.985, 0.991],
  [2.23, 0.177, 0.891, 1.101, 0.904, 0.931],
  [2.319, 0.16, 0.834, 1.025, 0.813, 0.888],
]
export const FRONT = -2.394,
  REAR = 2.319
export const getRadius = (x: number) => spline(STATIONS, x)
export const getSill = (x: number) => spline(STATIONS, x, 2)
export const getOuter = (x: number) => spline(STATIONS, x, 3)
export const getEdge = (x: number) => spline(STATIONS, x, 4)
export const getCrown = (x: number) => spline(STATIONS, x, 5)
export const getNose = (z: number) => FRONT + 0.093 * Math.pow(Math.abs(z), 3) + 0.008 * z * z
export function getDeck(x: number, t: number, s: number) {
  const z = mix(getRadius(x), getOuter(x), t)
  const crest =
    Math.sin(t * Math.PI) * (0.041 - 0.022 * bell(x, 0.14, 0.93) + 0.018 * bell(x, 1.62, 0.6))
  const y = mix(getSill(x), getEdge(x), t) + crest
  return V(x + (getNose(z) - FRONT) * (1 - smooth(FRONT, -2.067, x)), y, s * z)
}
export function getTint(x: number, a: number, offset = 0) {
  const phase = Math.PI * 0.5 * a
  // A progressively flatter cross-section at each end of the canopy
  const z = getRadius(x) * Math.sin(phase)
  const y = mix(getSill(x) + 0.003, getCrown(x), Math.cos(phase) ** 1.24)
  return V(x, y + offset, z)
}
export const WHEELS = [
  { x: -1.71, r: 0.407, d: 0.452 },
  { x: 1.806, r: 0.471, d: 0.507 },
]
export const L = -1.258,
  R = 1.299
