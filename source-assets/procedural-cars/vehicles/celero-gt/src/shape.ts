import { bell, clamp, mix, smooth, spline, V } from './geometry'

// Sections are measured from the axle midpoint. The channel between the two
// wheel housings remains very low even where the haunches are at full height.
// x, half breadth, centre, crown, shoulder, crown z, base of glazing z
const LOFT = [
  [-2.29, 0.003, 0.294, 0.293, 0.288, 0.001, 0],
  [-2.27, 0.214, 0.333, 0.313, 0.285, 0.145, 0],
  [-2.22, 0.392, 0.363, 0.337, 0.299, 0.306, 0],
  [-2.16, 0.526, 0.389, 0.372, 0.313, 0.43, 0],
  [-2.09, 0.676, 0.412, 0.427, 0.358, 0.565, 0],
  [-2.01, 0.808, 0.44, 0.493, 0.386, 0.682, 0],
  [-1.9, 0.903, 0.47, 0.582, 0.434, 0.741, 0],
  [-1.765, 0.968, 0.504, 0.68, 0.501, 0.792, 0],
  [-1.6, 0.994, 0.535, 0.758, 0.65, 0.827, 0],
  [-1.425, 1.007, 0.568, 0.796, 0.734, 0.843, 0.06],
  [-1.276, 1.007, 0.598, 0.796, 0.739, 0.838, 0.259],
  [-1.08, 0.997, 0.624, 0.759, 0.669, 0.815, 0.427],
  [-0.93, 0.971, 0.628, 0.716, 0.615, 0.806, 0.534],
  [-0.747, 0.931, 0.62, 0.683, 0.597, 0.794, 0.603],
  [-0.476, 0.891, 0.613, 0.662, 0.582, 0.773, 0.648],
  [-0.106, 0.877, 0.612, 0.666, 0.584, 0.777, 0.663],
  [0.21, 0.886, 0.628, 0.704, 0.616, 0.774, 0.652],
  [0.46, 0.91, 0.658, 0.747, 0.664, 0.775, 0.598],
  [0.75, 0.964, 0.685, 0.79, 0.704, 0.783, 0.538],
  [1, 1.003, 0.702, 0.818, 0.743, 0.81, 0.491],
  [1.32, 1.024, 0.715, 0.835, 0.78, 0.835, 0.423],
  [1.54, 1.016, 0.713, 0.814, 0.744, 0.825, 0.331],
  [1.775, 0.965, 0.694, 0.759, 0.658, 0.792, 0.16],
  [1.953, 0.907, 0.66, 0.691, 0.56, 0.712, 0],
  [2.075, 0.821, 0.618, 0.601, 0.506, 0.64, 0],
  [2.132, 0.685, 0.566, 0.561, 0.493, 0.512, 0],
  [2.145, 0.504, 0.544, 0.526, 0.484, 0.406, 0],
]
export const NOSE = -2.29,
  TAIL = 2.145,
  FRONT = -1.364,
  REAR = 1.363
export const DOOR_A = -0.819,
  DOOR_B = 0.432
export const SCREEN_A = -1.452,
  HATCH = 0.493,
  HATCH_END = 1.59
export const width = (x: number) => spline(LOFT, x)
export const edge = (x: number) => spline(LOFT, x, 4)
export const baseWidth = (x: number) =>
  x < SCREEN_A || x > HATCH_END
    ? 0
    : Math.max(0.002, spline(LOFT, x, 6)) * smooth(SCREEN_A - 0.01, SCREEN_A + 0.05, x)
export const shoulder = (x: number) => width(x) - Math.min(0.053, width(x) * 0.117)
export function deckY(x: number, z: number) {
  const mid = spline(LOFT, x, 2),
    hi = spline(LOFT, x, 3),
    peak = spline(LOFT, x, 5),
    r = Math.abs(z)
  const t = clamp(r / peak),
    k = clamp((r - peak) / Math.max(0.001, shoulder(x) - peak))
  const swell = smooth(0.34, 1, t)
  const crest = mix(0.45, 0.79, smooth(-1.86, -1.44, x))
  const fluting =
    bell(t, 0.517, 0.176) * (0.032 * bell(x, -1.424, 0.516) + 0.016 * bell(x, 0.969, 0.64))
  const first = mix(mid, hi, mix(smooth(0, 1, t), swell, crest)) - fluting
  return first - (hi - edge(x)) * (0.68 * k * k + 0.32 * k ** 5)
}
export const deck = (x: number, z: number, s: number, offset = 0) =>
  V(x, deckY(x, z) + offset, z * s)
export const sill = (x: number) =>
  spline(
    [
      [-2.29, 0.271],
      [-2.14, 0.266],
      [-1.96, 0.298],
      [-1.732, 0.319],
      [-1.49, 0.356],
      [-1.13, 0.337],
      [-1.003, 0.232],
      [-0.953, 0.25],
      [-0.897, 0.46],
      [-0.79, 0.486],
      [-0.517, 0.499],
      [-0.122, 0.491],
      [0.222, 0.459],
      [0.406, 0.411],
      [0.545, 0.321],
      [0.717, 0.161],
      [0.779, 0.133],
      [0.842, 0.153],
      [0.954, 0.291],
      [1.115, 0.355],
      [1.625, 0.354],
      [1.796, 0.244],
      [1.987, 0.247],
      [2.091, 0.328],
      [2.145, 0.426],
    ],
    x,
  )
export function lip(x: number) {
  const front = x < 0,
    c = front ? FRONT : REAR,
    r = front ? 0.378 : 0.397,
    h = front ? 0.339 : 0.357
  const d = Math.abs(x - c)
  const bottom = sill(x),
    circle = h + Math.sqrt(Math.max(0, r * r - d * d))
  return Math.min(
    edge(x) - 0.013,
    mix(bottom, Math.max(bottom, circle), smooth(r + 0.012, r - 0.002, d)),
  )
}
export function flank(x: number, v: number, s: number) {
  const t = 1 - v,
    y = edge(x),
    bottom = lip(x),
    lift = bell(x, 0.73, 0.23)
  const z = mix(shoulder(x), width(x), 1 - t ** 4) - v * v * (0.017 + 0.042 * lift)
  return V(x, y - (y - bottom) * v * (0.43 + 0.57 * v), s * z)
}
const ROOF = [
  [SCREEN_A, 0.564],
  [-1.39, 0.59],
  [-1.222, 0.687],
  [-0.923, 0.864],
  [-0.622, 0.993],
  [-0.34, 1.064],
  [-0.098, 1.093],
  [0.104, 1.093],
  [0.242, 1.076],
  [0.496, 1.007],
  [0.871, 0.921],
  [1.258, 0.839],
  [1.489, 0.778],
  [HATCH_END, 0.719],
]
export const sky = (x: number) => spline(ROOF, x)
export function canopy(x: number, t: number, s: number) {
  const w = baseWidth(x),
    z = (w * Math.sin(1.368 * t)) / Math.sin(1.368)
  const base = deckY(x, w)
  const bowl = (Math.cos(1.368 * t) - Math.cos(1.368)) / (1 - Math.cos(1.368))
  const y = mix(base, Math.max(base + 0.001, sky(x)), bowl ** 0.783)
  return V(x, y, z * s)
}
