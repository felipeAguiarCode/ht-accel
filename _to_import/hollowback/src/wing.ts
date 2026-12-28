import * as T from 'three'
import type { Style } from './car'
import { PI, V, add, patch, mat, mix, clamp, sweep, type Finish } from './geometry'
import { hinge, group, facets } from './surfaces'
import { getDeck } from './profile'

type Path = [number, number][]

function plate(
  root: T.Group,
  n: string,
  m: T.Material,
  z: number,
  d: number,
  pts: Path,
  bevel = 0.002,
) {
  const path = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)))
  path.closePath()
  const g = new T.ExtrudeGeometry(path, {
    depth: d,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    bevelEnabled: bevel > 0,
  })
  return add(root, n, g, m, 0, 0, z - d * 0.5)
}
function pin(
  root: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  w: number,
  sides = 16,
) {
  const p = add(root, 'Pivot hardware', new T.CylinderGeometry(r, r, w, sides), m, x, y, z)
  p.rotation.x = PI / 2
}
// Hollow central deck and recessed bay. The fuel cell and lines stay attached to the body.
function createCell(body: T.Group, f: Finish) {
  const { carbon, dark, chrome, paint, seal, accent } = f
  const tray = group(body, 'Recessed cell')
  const center = 1.6545
  const frame = (side: number, t: number, k: number) => {
    const corners = [
      [-1, -1],
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ]
    const [a, b] = corners[side],
      [c, d] = corners[side + 1]
    const x = center + mix(a, c, t) * (0.3265 - k)
    const z = mix(b, d, t) * (0.564 - k)
    return getDeck(x, z)
  }
  for (let i = 0; i < 4; i++) {
    const contour = (t: number, k: number, height = 0) => frame(i, t, k).add(V(0, height, 0))
    patch(tray, 'Rolled edge', paint, 38, 12, (u, v) => contour(u, 0.034 * v, -0.042 * v ** 3))
    patch(tray, 'Well', carbon, 38, 6, (u, v) => {
      const p = contour(u, 0.034, -0.042),
        q = contour(u, 0.047)
      q.y = 0.874
      return p.lerp(q, v)
    })
    sweep(tray, 'Lip', seal, 0.005, (u) => contour(u, 0.034, -0.04))
  }
  add(tray, 'Pan', new T.BoxGeometry(0.59, 0.018, 1.08), seal, center, 0.875, 0)
  const alloy = mat(0x7d8185, 0.866, 0.32)
  alloy.name = 'Nitrox • brushed cap'
  const disk = (m: T.Material, r: number, rt: number, h: number, y: number, n = 64) =>
    add(tray, 'Fuel assembly', new T.CylinderGeometry(rt, r, h, n), m, center, y, 0)
  disk(dark, 0.261, 0.26, 0.084, 0.913)
  disk(alloy, 0.271, 0.266, 0.028, 0.958)
  disk(seal, 0.244, 0.235, 0.022, 0.976)
  disk(chrome, 0.216, 0.208, 0.018, 0.997)
  disk(alloy, 0.19, 0.114, 0.076, 1.042)
  disk(accent, 0.114, 0.111, 0.025, 1.087)
  disk(chrome, 0.113, 0.097, 0.023, 1.11)
  disk(dark, 0.089, 0.083, 0.01, 1.124, 12)
  disk(chrome, 0.069, 0.069, 0.01, 1.131, 8)
  disk(alloy, 0.053, 0.053, 0.008, 1.138)
  for (let i = 0; i < 16; i++) {
    const t = (i * PI) / 8,
      x = center + Math.sin(t) * 0.252,
      z = 0.252 * Math.cos(t)
    add(tray, 'M8', new T.CylinderGeometry(0.011, 0.012, 0.01, 6), chrome, x, 0.975, z)
    add(
      tray,
      'Radiator',
      new T.BoxGeometry(0.072, 0.012, 0.021),
      dark,
      center + 0.152 * Math.sin(t),
      1.045,
      0.152 * Math.cos(t),
    ).rotation.set(0, t - PI / 2, -0.74, 'YXZ')
  }
  for (const s of [-1, 1]) {
    const { beam } = facets(tray, s)
    for (let j = -1; j <= 1; j++) {
      const x = center + 0.142 * j
      beam(alloy, [x, 0.95, 0.142], [x, 0.95, 0.473], 0.025)
      beam(j === 0 ? accent : chrome, [x, 0.95, 0.327], [x, 0.95, 0.399], 0.043)
      beam(dark, [x, 0.95, 0.34], [x, 0.95, 0.36], 0.047)
    }
    for (const d of [-1, 1])
      beam(chrome, [center + d * 0.244, 1.059, 0.51], [center + d * 0.173, 0.912, 0.24], 0.018)
    for (let j = 0; j < 6; j++)
      beam(alloy, [1.41 + 0.092 * j, 0.9, 0.44], [1.41 + 0.092 * j, 1.095, 0.513], 0.018)
  }
}
export function createWing(body: T.Group, car: T.Group, f: Finish) {
  createCell(body, f)
  const { skin, axis } = hinge(car, 'Wing', 1.995, 1.151)
  const { paint, chrome, seal, carbon, dark, accent } = f
  const pulse = group(skin, 'Acceleron • fin', true)
  const race = group(skin, 'Rally • extended blade', true)
  const aura = mat(0xbe65fb, 0.41, 0.158)
  aura.name = 'Acceleron • violet glass'
  aura.emissive.setHex(0x8800ff)
  aura.emissiveIntensity = 0.53
  // Wrapped body-colour lip rising slightly at the trailing edge.
  const edge = (u: number, v: number, q: number) => {
    const t = 2 * u - 1,
      x = mix(1.984, 2.228 - 0.072 * t ** 6, v)
    const y = 1.128 + 0.06 * v * v - 0.065 * t ** 6 + 0.016 * t ** 4
    return V(x, y - q * (0.049 + 0.039 * Math.sin(PI * v) + 0.015 * v), t * (1.007 - 0.005 * v))
  }
  for (const k of [0, 1]) {
    patch(skin, 'Lip', paint, 78, 24, (u, v) => edge(u, v, k), !!k)
    patch(skin, 'Wing ends', paint, 21, 4, (u, v) => edge(k, u, v), !!k)
    patch(skin, 'Trailing panel', k ? paint : dark, 78, 4, (u, v) => edge(u, k, v))
  }
  sweep(skin, 'Lip finish', seal, 0.006, (u) => edge(u, 1, 0.88), 72)
  for (const s of [-1, 1]) {
    pin(skin, dark, 2.036, 1.122, 0.71 * s, 0.039, 0.052)
    pin(skin, chrome, 2.036, 1.122, 0.71 * s, 0.02, 0.066, 6)
    plate(
      pulse,
      'Winglet',
      paint,
      0.86 * s,
      0.048,
      [
        [1.993, 1.103],
        [2.049, 1.247],
        [2.252, 1.273],
        [2.172, 1.103],
      ],
      0.008,
    )
    plate(race, 'Pylon', carbon, s * 0.583, 0.027, [
      [2.01, 1.129],
      [2.092, 1.326],
      [2.043, 1.362],
      [2.184, 1.393],
      [2.13, 1.312],
      [2.191, 1.142],
    ])
    plate(
      race,
      'Blade fence',
      carbon,
      s * 1.003,
      0.015,
      [
        [1.96, 1.329],
        [2.033, 1.424],
        [2.352, 1.478],
        [2.298, 1.293],
        [2.166, 1.268],
      ],
      0.005,
    )
    plate(
      race,
      'Fascia',
      accent,
      s * 1.015,
      0.003,
      [
        [1.985, 1.336],
        [2.038, 1.406],
        [2.332, 1.455],
      ],
      0.001,
    )
    for (const x of [2.078, 2.216])
      pin(race, chrome, x, 1.326 + 0.176 * (x - 2.078), 1.016 * s, 0.013, 0.009, 6)
  }
  for (const track of [true, false]) {
    const root = track ? race : pulse
    const section = (u: number, v: number) => {
      const t = 2 * u - 1,
        h = 0.5 - 0.5 * Math.cos(PI * v)
      return V(
        (track ? 1.992 : 2.036) + (track ? 0.312 : 0.212) * h + 0.034 * t * t,
        (track ? 1.378 : 1.24) +
          (track ? 0.057 : 0.035) * h * h -
          0.04 * t * t -
          Math.sign(v) * (0.069 * Math.sqrt(h) * (1 - h) + 0.006 * h),
        (track ? 1 : 0.903) * t,
      )
    }
    patch(root, 'Airfoil', track ? carbon : paint, 70, 32, (u, v) => section(u, 2 * v - 1))
    patch(root, 'Trailing line', track ? accent : aura, 70, 3, (u, v) =>
      section(u, -1).lerp(section(u, 1), v),
    )
    for (const t of [0, 1])
      patch(root, 'Closed tip', track ? carbon : aura, 18, 2, (u, v) =>
        section(t, -u).lerp(section(t, u), v),
      )
    sweep(root, 'Gurney', track ? accent : aura, 0.008, (u) => section(u, -1), 64)
  }
  let style: Style = 'plain',
    kit = true
  function setKit(on: boolean) {
    kit = on
    pulse.visible = on && style === 'pulse'
    race.visible = on && style === 'rally'
  }
  return {
    setKit,
    setStyle(s: Style) {
      style = s
      setKit(kit)
    },
    raiseSpoiler(value: number) {
      axis.rotation.z = 0.32 * clamp(value)
    },
  }
}
