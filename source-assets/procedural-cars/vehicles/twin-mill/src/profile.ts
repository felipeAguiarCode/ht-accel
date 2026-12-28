import { V, mix, smooth, bell, spline } from './geometry'
// Longitudinal sections. x, half track at shoulder, bonnet centre, ridge, belt, sill
const data = [
  [-2.59, 0.924, 0.413, 0.467, 0.398, 0.277],
  [-2.52, 0.971, 0.463, 0.525, 0.43, 0.216],
  [-2.375, 1.014, 0.525, 0.58, 0.483, 0.171],
  [-2.17, 1.055, 0.596, 0.66, 0.594, 0.149],
  [-1.93, 1.081, 0.644, 0.767, 0.714, 0.131],
  [-1.72, 1.092, 0.677, 0.827, 0.785, 0.134],
  [-1.47, 1.091, 0.691, 0.855, 0.811, 0.146],
  [-1.23, 1.078, 0.692, 0.827, 0.79, 0.141],
  [-0.99, 1.046, 0.695, 0.759, 0.724, 0.133],
  [-0.69, 1, 0.712, 0.714, 0.661, 0.129],
  [-0.38, 0.981, 0.734, 0.72, 0.662, 0.128],
  [-0.13, 0.969, 0.75, 0.734, 0.67, 0.132],
  [0.29, 0.974, 0.763, 0.769, 0.701, 0.141],
  [0.63, 1.014, 0.797, 0.834, 0.77, 0.148],
  [0.9, 1.075, 0.84, 0.924, 0.842, 0.155],
  [1.19, 1.137, 0.881, 1.018, 0.923, 0.163],
  [1.45, 1.165, 0.894, 1.086, 0.987, 0.174],
  [1.647, 1.175, 0.895, 1.096, 1.006, 0.188],
  [1.85, 1.166, 0.882, 1.079, 0.992, 0.204],
  [2.113, 1.13, 0.851, 1.031, 0.947, 0.237],
  [2.325, 1.08, 0.838, 0.988, 0.891, 0.284],
  [2.472, 1.018, 0.846, 0.979, 0.853, 0.369],
  [2.5, 0.981, 0.832, 0.964, 0.85, 0.425],
]
export const FRONT = -2.59,
  BACK = 2.5
export const hubs = [
  { x: -1.46, r: 0.367, w: 0.405 },
  { x: 1.63, r: 0.463, w: 0.503 },
]
export const width = (x: number) => spline(data, x, 1)
export const belt = (x: number) => spline(data, x, 4)
export const sill = (x: number) => spline(data, x, 5)
export const long = (x: number, t: number) =>
  x +
  smooth(-2.034, FRONT, x) * (0.21 * t ** 1.43 + 0.055 * t ** 9) -
  smooth(2.15, BACK, x) * 0.074 * t ** 6
export function deck(x: number, z: number) {
  const w = width(x),
    t = Math.abs(z) / w
  const h = spline(data, x, 2),
    ridge = spline(data, x, 3)
  const y =
    mix(h - 0.015 * t * t, ridge, smooth(0.537, 0.882, t)) -
    (ridge - belt(x)) * (1 - Math.sqrt(Math.max(0, 1 - (Math.max(0, t - 0.882) / 0.118) ** 2))) +
    (0.047 * bell(x, 1.792, 0.66) + 0.018 * bell(x, -1.46, 0.71)) * bell(t, 0.873, 0.037) -
    0.018 * bell(t, 0.612, 0.046) * smooth(-0.7, -1.88, x) +
    0.016 * bell(t, 0, 0.053) * smooth(-1.8, -2.41, x)
  return V(
    long(x, t),
    y + 0.081 * bell(x, 1.63, 0.382) * smooth(0.413, 0.655, t) * (1 - smooth(0.676, 0.867, t)),
    z,
  )
}
export function side(x: number, y: number, s: number) {
  const q = belt(x) - y,
    t = Math.min(1, q / (belt(x) - sill(x)))
  const mid = smooth(-1.13, -0.514, x) * smooth(1.37, 0.65, x)
  const cut = bell(y, 0.352, 0.169) * mid
  const z =
    width(x) +
    0.009 * Math.sin(4.35 * t) -
    0.082 * t * t -
    0.102 * cut +
    0.013 * bell(q, 0.09, 0.041) * smooth(0, 0.08, q) -
    0.025 * smooth(0.78, 1, t) * mid +
    0.031 * smooth(0.853, 0.99, t) * mid
  return V(long(x, 1) - 0.013 * t * t * smooth(2.29, BACK, x), y, z * s)
}
export function archFloor(x: number) {
  for (const a of hubs) {
    const dx = Math.abs(x - a.x)
    if (dx <= a.w) return a.r + Math.sqrt(Math.max(0, a.w * a.w - dx * dx))
    if (dx < a.w + 0.071) return mix(a.r, sill(x), Math.sqrt((dx - a.w) / 0.071))
  }
  return sill(x)
}
export function bow(x: number, z: number) {
  return deck(x, z).y
}
