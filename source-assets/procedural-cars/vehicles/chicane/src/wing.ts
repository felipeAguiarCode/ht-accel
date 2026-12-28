import * as T from 'three'
import type { Style } from './car'
import { PI, V, add, patch, mat, mix, clamp, sweep, type Finish } from './geometry'
import { hinge, group, label } from './surfaces'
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
// Low, colour-matched bridge with upswept tips and an optional upper carbon foil.
export function createWing(body: T.Group, car: T.Group, f: Finish) {
  const { axis, skin } = hinge(car, 'Wing', 2.154, 1.293)
  const mount = group(body, 'Wing • uprights')
  const original = group(skin, 'Teku • stock end plates', true)
  const team = group(skin, 'Team • prism wing', true)
  const race = group(skin, 'Sakura • high wing', true)
  const { chrome, paint, carbon, accent, seal, dark } = f
  const copper = mat(0xedac85, 0.76, 0.232)
  copper.name = 'Sakura • anodized adjusters'
  const prism = mat(0x008fef, 0.37, 0.116)
  prism.name = 'Team • cyan tip'
  prism.emissive.setHex(0x098ccf)
  prism.emissiveIntensity = 0.25
  const span = 0.901
  function section(t: number, q: number, upper = false) {
    const k = t * t,
      w = 0.5 - 0.5 * Math.cos(PI * q)
    const x = upper ? mix(2.119, 2.385, w) : mix(1.973 + 0.075 * k, 2.342 + 0.009 * k, w)
    const y = upper ? 1.46 + 0.074 * w * w - 0.076 * k : 1.315 + 0.037 * w * w - 0.033 * k
    const h = (upper ? 0.061 : 0.11) * Math.sqrt(w) * (1 - w) + 0.006 * w
    return V(x, y - Math.sign(q) * h, t * span)
  }
  for (const second of [false, true]) {
    const g = second ? race : skin
    patch(g, 'Foil', second ? carbon : paint, 40, 72, (u, v) =>
      section(2 * v - 1, 2 * u - 1, second),
    )
    patch(g, 'Trailing seam', second ? accent : paint, 72, 3, (u, v) =>
      section(2 * u - 1, 1, second).lerp(section(2 * u - 1, -1, second), v),
    )
    sweep(g, 'Gurney', second ? accent : carbon, 0.006, (u) => section(2 * u - 1, -1, second), 60)
  }
  const sponsor = label('Sakura • wing print', 1200, 152, (c) => {
    c.fillStyle = '#fed3db'
    c.font = 'italic 900 137px Arial'
    c.textAlign = 'center'
    c.fillText('S A K U R A', 600, 130)
  })
  patch(race, 'Print', sponsor, 44, 14, (u, v) =>
    section(0.52 - u * 1.04, -Math.acos(-0.52 + 1.04 * v) / PI, true).add(V(0, 0.002, 0)),
  )
  for (const s of [-1, 1]) {
    const z = s * 0.796,
      y = getDeck(1.946, z).y
    plate(
      mount,
      'Buttress',
      paint,
      z,
      0.082,
      [
        [1.715, y - 0.05],
        [1.908, y + 0.045],
        [2.071, 1.262],
        [2.126, 1.305],
        [2.192, 1.301],
        [2.167, 1.24],
        [2.021, y - 0.034],
      ],
      0.011,
    )
    plate(
      mount,
      'Inlet',
      dark,
      s * 0.84,
      0.004,
      [
        [1.909, y + 0.025],
        [2.117, 1.259],
        [2.14, 1.26],
        [2.018, y + 0.039],
      ],
      0.004,
    )
    pin(mount, seal, 2.154, 1.293, z, 0.036, 0.113)
    pin(mount, chrome, 2.154, 1.293, z, 0.024, 0.125)
    const end: Path = [
      [2.036, 1.275],
      [2.11, 1.342],
      [2.285, 1.403],
      [2.374, 1.41],
      [2.349, 1.263],
      [2.2, 1.234],
      [2.081, 1.244],
    ]
    plate(original, 'Flying blade', paint, s * span, 0.028, end, 0.008)
    plate(
      original,
      'Intaglio',
      carbon,
      s * 0.919,
      0.004,
      [
        [2.116, 1.302],
        [2.34, 1.377],
        [2.323, 1.339],
        [2.163, 1.303],
      ],
      0.002,
    )
    plate(
      team,
      'Lantern',
      prism,
      s * span,
      0.026,
      [
        [2.018, 1.284],
        [2.105, 1.365],
        [2.34, 1.46],
        [2.41, 1.454],
        [2.356, 1.237],
        [2.231, 1.205],
        [2.058, 1.242],
      ],
      0.006,
    )
    plate(
      team,
      'Lightning',
      chrome,
      s * 0.92,
      0.006,
      [
        [2.053, 1.285],
        [2.393, 1.423],
        [2.333, 1.335],
        [2.242, 1.285],
      ],
      0.002,
    )
    plate(
      race,
      'Wing uprights',
      carbon,
      s * span,
      0.028,
      [
        [1.968, 1.294],
        [2.09, 1.446],
        [2.41, 1.507],
        [2.397, 1.353],
        [2.324, 1.21],
        [2.111, 1.19],
      ],
      0.006,
    )
    for (let i = 0; i < 3; i++) {
      const mid = 2.079 + i * 0.07
      plate(race, 'Petal', i === 0 ? accent : copper, s * 0.919, 0.003, [
        [mid, 1.306],
        [mid + 0.112, 1.416],
        [mid + 0.157, 1.426],
        [mid + 0.043, 1.306],
      ])
    }
    for (const [a, b] of [
      [2.119, 1.272],
      [2.289, 1.301],
    ]) {
      pin(skin, chrome, a, b, s * 0.92, 0.01, 0.012)
      pin(skin, seal, a, b, s * 0.927, 0.005, 0.006, 6)
    }
    for (const k of [0, 1]) {
      patch(team, 'Flying stripe', k ? chrome : accent, 48, 4, (u, v) =>
        section(
          s * (0.213 + 0.778 * u),
          -0.236 - u * 0.32 - 0.136 * k - v * (k ? 0.024 : 0.095),
        ).add(V(0, 0.002, 0)),
      )
    }
  }
  let active: Style = 'plain',
    enabled = true
  function setKit(on: boolean) {
    enabled = on
    original.visible = !on || active === 'plain'
    team.visible = on && active === 'team'
    race.visible = on && active === 'sakura'
  }
  function setStyle(style: Style) {
    active = style
    setKit(enabled)
  }
  function raiseSpoiler(value: number) {
    axis.rotation.z = 0.22 * clamp(value)
  }
  setStyle('plain')
  return { setKit, setStyle, raiseSpoiler }
}
