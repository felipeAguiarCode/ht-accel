import { V, PI, mix, spline, smooth, bell, clamp } from './geometry'
// Stations of the body loft, from the nose to the tailgate.
// x, shoulder height, maximum half width, break between top and shoulder.
const stations = [
  [-2.205, 0.915, 0.999, 0.905],
  [-2.05, 0.954, 1.048, 0.945],
  [-1.76, 0.986, 1.068, 0.956],
  [-1.41, 1.004, 1.073, 0.962],
  [-1.16, 1.013, 1.07, 0.947],
  [-1.028, 1.018, 1.036, 0.919],
  [-0.85, 1.026, 0.991, 0.879],
  [-0.54, 1.044, 0.983, 0.869],
  [0.17, 1.074, 0.992, 0.875],
  [0.45, 1.09, 1.01, 0.896],
  [0.698, 1.108, 1.06, 0.929],
  [0.882, 1.125, 1.093, 0.979],
  [1.177, 1.144, 1.098, 0.99],
  [1.617, 1.166, 1.103, 0.992],
  [2.03, 1.152, 1.069, 0.966],
  [2.355, 1.123, 1.01, 0.91],
]
export const front = { x: -1.65, h: 0.416, r: 0.447 }
export const rear = { x: 1.54, h: 0.466, r: 0.499 }
export type Axle = typeof rear
export const left = -0.845,
  right = 0.335
export const belt = (x: number) => spline(stations, x)
export const edge = (x: number) => spline(stations, x, 3)
export const floor = (x: number) =>
  0.136 + 0.043 * (1 - smooth(-2.205, -1.24, x)) + 0.09 * smooth(1.965, 2.355, x)
export function hoodY(x: number, z: number) {
  const y = belt(x),
    t = z / edge(x)
  return y + (1 - t * t) * (0.016 + 0.019 * bell(x, -1.51, 0.47) - 0.011 * smooth(-0.95, 0.35, x))
}
export function breadth(x: number, y: number) {
  const t = clamp((belt(x) - 0.046 - y) / 0.884)
  const width = spline(stations, x, 2)
  const waist = smooth(-1.081, -0.78, x) * (1 - smooth(0.512, 0.921, x))
  // The wheel blisters run diagonally into a pinched door section.
  const frontFace = bell(x, -1.012 - 0.124 * t, 0.118),
    rearFace = bell(x, 0.788 + 0.138 * t, 0.117)
  const flare = 0.082 * (frontFace + rearFace)
  const channel = (0.023 * bell(t, 0.45, 0.34) + 0.048 * t) * waist
  return (
    width +
    0.018 * Math.sin(t * PI) -
    0.028 * t -
    channel +
    flare * smooth(0, 0.48, t) -
    0.018 * smooth(0.041, 0.199, t) * waist +
    0.013 * bell(t, 0.99, 0.054) * waist
  )
}
export const wall = (x: number, y: number, s: number) => V(x, y, breadth(x, y) * s)
export function shoulder(x: number, u: number, s: number) {
  const y = belt(x) - 0.046
  return V(
    x,
    y + 0.046 * Math.cos((PI * u) / 2),
    s * mix(edge(x), breadth(x, y), Math.sin((PI * u) / 2)),
  )
}
export function arch(a: Axle, t: number, offset = 0) {
  const r = a.r + offset,
    theta = t * PI
  return {
    x: a.x - r * Math.cos(theta) * (1 + 0.022 * Math.abs(Math.cos(theta))),
    y: a.h + r * Math.sin(theta),
  }
}
