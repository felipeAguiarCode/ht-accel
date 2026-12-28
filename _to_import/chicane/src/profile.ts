import { Mesh, Matrix3 } from 'three'
import { clamp } from './geometry'
import { V } from './geometry'
export const getFront = (t: number, s: number) => V(-2.17, 0.808 - 0.102 * t ** 5.5, 1.026 * s * t)
export const getRear = (t: number, s: number) => V(2.084, 1.013 - 0.071 * t ** 5.5, 1.047 * s * t)
import { mix, bell, smooth, spline } from './geometry'

// Longitudinal stations in metres. Spine, half-beam, beltline and fender crown.
const stations = [
  [-2.17, 0.808, 1.026, 0.706, 0.755],
  [-2.06, 0.814, 1.048, 0.746, 0.79],
  [-1.915, 0.826, 1.068, 0.795, 0.859],
  [-1.685, 0.841, 1.092, 0.865, 0.933],
  [-1.478, 0.854, 1.099, 0.901, 0.96],
  [-1.261, 0.872, 1.081, 0.891, 0.947],
  [-1.024, 0.901, 1.036, 0.857, 0.919],
  [-0.814, 0.924, 1.005, 0.862, 0.908],
  [-0.428, 0.933, 0.977, 0.876, 0.925],
  [0.154, 0.964, 0.974, 0.915, 0.958],
  [0.622, 0.998, 1.026, 0.973, 1.013],
  [0.991, 1.035, 1.097, 1.022, 1.084],
  [1.226, 1.046, 1.127, 1.06, 1.118],
  [1.459, 1.05, 1.139, 1.081, 1.145],
  [1.763, 1.047, 1.117, 1.046, 1.108],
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
  const intake = 0.101 * bell(y, 0.506, 0.15) * smooth(-0.18, 0.53, x) * smooth(0.89, 0.551, x)
  const roll = 0.016 * (1 - Math.exp(-Math.max(0, q) * 30)) - 0.03 * smooth(0.49, 0.158, y)
  return V(
    x,
    y,
    s * (getWide(x) + shell * (roll + flare * smooth(0, 0.039, q) * (crease - intake))),
  )
}
export const getHoodWidth = (x: number) => 0.433 + 0.149 * smooth(-2.21, -0.88, x)
export const getCowl = (x: number, s: number) => getDeck(x, s * 0.865)

// Apply the nose rake in body coordinates to keep the headlamps, seals, bonnet
// graphics and brake ducts together. Wheel centres and arches remain unchanged.
export function setNoseRake(body: import('three').Group) {
  body.updateWorldMatrix(true, true)
  body.traverse((node) => {
    if (!(node instanceof Mesh)) return
    const mesh = node.geometry
    mesh.computeBoundingBox()
    if (mesh.boundingBox.clone().applyMatrix4(node.matrixWorld).min.x > -1.725) return
    const inverse = node.matrixWorld.clone().invert()
    const nMat = new Matrix3().getNormalMatrix(node.matrixWorld),
      invMat = nMat.clone().invert()
    const { position, normal } = mesh.attributes
    const p = V(0, 0, 0),
      n = p.clone()
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld)
      if (p.x > -1.725) continue
      const u = clamp((-1.725 - p.x) / 0.716),
        k = u * u * (3 - 2 * u),
        dk = (-6 * u * (1 - u)) / 0.716
      const sy = 1 - k * 0.213,
        sz = 1 - k * 0.082
      n.fromBufferAttribute(normal, i).applyMatrix3(nMat)
      n.y /= sy
      n.z /= sz
      n.x += dk * (0.213 * (p.y - 0.129) * n.y + 0.082 * p.z * n.z)
      n.applyMatrix3(invMat).normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
      p.y = 0.129 + (p.y - 0.129) * sy
      p.z *= sz
      p.applyMatrix4(inverse)
      position.setXYZ(i, p.x, p.y, p.z)
    }
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
  })
}
