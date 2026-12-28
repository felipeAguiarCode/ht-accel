import { V, PI, mix, smooth, spline, clamp } from './geometry'
// Longitudinal loft at the fender crease. X, height, half breadth, top half breadth.
const waterlines = [
  [-2.51, 0.678, 0.924, 0.855],
  [-2.3, 0.775, 0.958, 0.886],
  [-2.14, 0.837, 0.984, 0.9],
  [-1.94, 0.889, 1.006, 0.921],
  [-1.64, 0.946, 1.022, 0.938],
  [-1.39, 0.969, 1.019, 0.928],
  [-1.08, 0.981, 0.995, 0.894],
  [-0.66, 0.99, 0.965, 0.842],
  [-0.51, 0.995, 0.963, 0.839],
  [-0.03, 1.014, 0.957, 0.831],
  [0.48, 1.049, 0.964, 0.836],
  [0.86, 1.084, 0.977, 0.845],
  [1.24, 1.111, 1.029, 0.89],
  [1.68, 1.134, 1.062, 0.932],
  [1.94, 1.12, 1.053, 0.928],
  [2.24, 1.082, 1.015, 0.91],
  [2.49, 1.052, 0.957, 0.885],
]
export const belt = (x: number) => spline(waterlines, x)
export const edge = (x: number) => spline(waterlines, x, 3)
export function hoodY(x: number, z: number) {
  const t = z / edge(x)
  return belt(x) + (0.014 + 0.009 * smooth(-2.27, -0.6, x)) * (1 - t * t)
}
export function breadth(x: number, y: number) {
  const t = clamp((belt(x) - 0.029 - y) / 0.823)
  const waist = smooth(-1.17, -0.58, x) * (1 - smooth(0.855, 1.224, x))
  const shoulder = 0.008 * Math.sin(PI * t)
  const inset = 0.039 * smooth(0.04, 0.9, t) + 0.006 * smooth(0.39, 0.62, t)
  const scoop = 0.047 * smooth(0.795, 0.698, y) * (1 - smooth(0.32, 0.47, y))
  const lip = 0.02 * smooth(0.25, 0.142, y)
  const tail = smooth(2.15, 2.55, x) * 0.037 * smooth(0.76, 0.42, y)
  return spline(waterlines, x, 2) + shoulder - inset + waist * (lip - scoop - 0.009 * t) - tail
}
export function shoulder(x: number, u: number, s: number) {
  const a = u * PI * 0.5,
    y = belt(x) - 0.029,
    w = breadth(x, y)
  return V(x, y + 0.029 * Math.cos(a), s * mix(edge(x), w, Math.sin(a)))
}
export const wall = (x: number, y: number, s: number) => V(x, y, s * breadth(x, y))
export const left = -0.578,
  right = 0.854
export const floor = (x: number) =>
  0.144 + 0.044 * (1 - smooth(-1.96, -1.1, x)) + 0.196 * smooth(2.16, 2.49, x)
export const front = { x: -1.5, h: 0.396, r: 0.427 }
export const rear = { x: 1.68, h: 0.467, r: 0.499 }
export type Axle = typeof front
export function arch(a: Axle, t: number, offset: number = 0) {
  const r = a.r + offset,
    dx = r * (1 + 0.022 * Math.abs(Math.cos(t * PI)))
  const x = a.x - dx * Math.cos(t * PI),
    y = a.h + r * Math.sin(t * PI)
  return { x, y }
}
