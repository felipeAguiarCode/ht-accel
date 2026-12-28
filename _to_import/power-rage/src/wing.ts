import * as T from 'three'
import type { Style } from './car'
import { PI, V, add, patch, mat, smooth, mix, clamp, sweep, type Finish } from './geometry'
import { hinge, group } from './surfaces'
import { getDeck } from './profile'

type Path = [number, number][]

// Thickness and incidence vary independently of the stepped centre plane.
function foil(t: number, q: number) {
  const h = Math.abs(t),
    u = 0.5 - 0.5 * Math.cos(PI * q)
  const step = smooth(0.506, 0.786, h)
  const x = mix(1.76 + 0.041 * h * h, 2.275 - 0.036 * step + 0.019 * h ** 8, u)
  const neutral = 1.345 + 0.034 * u * u - 0.013 * Math.sin(PI * u) - 0.072 * step
  const half = (0.072 * Math.sqrt(u) * (1 - u) + 0.0061 * u) * (1 - 0.116 * step)
  return V(x, neutral - Math.sign(q) * half, t * 0.952)
}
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
export function createWing(body: T.Group, car: T.Group, f: Finish) {
  const px = 1.957,
    py = 1.304
  const { axis, skin } = hinge(car, 'Wing', px, py)
  const mount = group(body, 'Wing • clevis and mounts')
  const pulse = group(skin, 'Pulse • prism wing', true)
  const race = group(skin, 'Carbon • high wing', true)
  const black = mat(0x14161d, 0.41, 0.228),
    titanium = mat(0x8893a3, 0.838, 0.235),
    light = mat(0x19e9ff, 0.22, 0.215)
  const { chrome, seal, carbon, dark } = f
  light.emissive.setHex(0x00efff)
  light.emissiveIntensity = 0.84
  // Keep the glass independent of the opaque composite structure.
  const prism = new T.MeshPhysicalMaterial({
    color: 0x00ceeb,
    metalness: 0.24,
    roughness: 0.143,
    clearcoat: 0.58,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    side: T.DoubleSide,
  })
  prism.name = 'Pulse • cyan tip'
  prism.forceSinglePass = true
  patch(skin, 'Stepped aerofoil', carbon, 38, 88, (u, v) => foil(v * 2 - 1, u * 2 - 1))
  patch(
    skin,
    'Wing trailing seam',
    black,
    88,
    3,
    (u, v) => foil(2 * u - 1, 1).lerp(foil(2 * u - 1, -1), v),
    true,
  )
  for (const s of [-1, 1]) {
    const z = 0.401 * s
    const y = getDeck(1.942, z).y
    // Boots follow the curved deck. The base overlaps the deck slightly so
    // a small change to the roofline cannot leave the wing floating.
    const base: Path = [
      [1.835, y - 0.013],
      [1.851, y + 0.014],
      [1.928, y + 0.017],
      [2.053, y + 0.009],
      [2.081, y - 0.024],
    ]
    plate(mount, 'Mount shoe', seal, z, 0.082, base, 0.007)
    plate(
      mount,
      'Cast upright',
      black,
      z,
      0.059,
      [
        [1.866, y + 0.008],
        [1.895, y + 0.036],
        [1.927, 1.227],
        [1.93, 1.3],
        [1.938, 1.318],
        [1.977, 1.316],
        [1.984, 1.296],
        [1.983, 1.218],
        [2.006, y + 0.039],
        [2.043, y + 0.007],
      ],
      0.006,
    )
    for (const d of [-1, 1]) {
      plate(
        mount,
        'Carbon pillar insert',
        carbon,
        z + d * 0.032,
        0.003,
        [
          [1.902, y + 0.025],
          [1.949, 1.26],
          [1.972, 1.262],
          [1.991, y + 0.017],
        ],
        0.002,
      )
      plate(
        skin,
        'Pitch bearing cheek',
        black,
        z + d * 0.046,
        0.012,
        [
          [1.863, 1.33],
          [1.935, 1.284],
          [1.958, 1.279],
          [1.989, 1.293],
          [2.05, 1.327],
          [2.058, 1.34],
          [1.86, 1.34],
        ],
        0.002,
      )
      pin(skin, chrome, px, py, z + d * 0.056, 0.014, 0.008)
      pin(skin, seal, px, py, z + d * 0.061, 0.009, 0.004, 6)
      pin(skin, titanium, px, py, z + d * 0.063, 0.0043, 0.004, 6)
    }
    pin(mount, titanium, px, py, z, 0.019, 0.084)
    for (const x of [1.861, 2.046]) {
      const head = add(
        mount,
        'Mount screw',
        new T.CylinderGeometry(0.008, 0.012, 0.01, 8),
        titanium,
        x,
        y + (x < px ? 0.02 : 0.012),
        z,
      )
      head.rotation.z = -0.081
    }
    // Moulded end plates taper forward on the lower edge, as on the model.
    plate(
      skin,
      'Swept end plate',
      black,
      s * 0.949,
      0.023,
      [
        [1.743, 1.341],
        [1.753, 1.362],
        [1.778, 1.372],
        [2.241, 1.439],
        [2.277, 1.439],
        [2.299, 1.417],
        [2.295, 1.381],
        [2.234, 1.205],
        [2.217, 1.188],
        [2.185, 1.18],
        [1.884, 1.17],
        [1.827, 1.185],
        [1.79, 1.224],
      ],
      0.009,
    )
    plate(
      skin,
      'Carbon inlay',
      carbon,
      s * 0.97,
      0.002,
      [
        [1.782, 1.341],
        [2.269, 1.416],
        [2.202, 1.214],
        [1.853, 1.202],
        [1.817, 1.241],
      ],
      0.003,
    )
    for (const [x, h] of [
      [1.863, 1.266],
      [2.18, 1.301],
    ]) {
      pin(skin, dark, x, h, s * 0.973, 0.013, 0.008)
      pin(skin, titanium, x, h, s * 0.978, 0.008, 0.004, 6)
      pin(skin, seal, x, h, s * 0.981, 0.003, 0.002, 6)
    }
    // Cyan acrylic fins sweep around the stock plate without changing its pivot.
    plate(
      pulse,
      'Prismatic vane',
      prism,
      s * 0.989,
      0.014,
      [
        [1.754, 1.366],
        [1.982, 1.413],
        [2.318, 1.516],
        [2.28, 1.422],
        [2.164, 1.343],
        [1.932, 1.319],
        [1.781, 1.336],
      ],
      0.003,
    )
    plate(
      pulse,
      'Upper light guide',
      light,
      s * 1.0,
      0.005,
      [
        [1.78, 1.362],
        [1.968, 1.397],
        [2.298, 1.5],
        [2.288, 1.482],
        [1.97, 1.385],
      ],
      0.001,
    )
    plate(
      pulse,
      'Pink vane',
      f.orange,
      s * 0.987,
      0.007,
      [
        [1.805, 1.239],
        [2.226, 1.252],
        [2.199, 1.215],
        [1.874, 1.211],
      ],
      0.003,
    )
    pin(pulse, titanium, 2.144, 1.368, s * 0.998, 0.011, 0.011, 6)
    // The race attachment carries a second plane and a pair of outer fence extensions.
    plate(
      race,
      'Wing stay',
      carbon,
      s * 0.628,
      0.017,
      [
        [1.927, 1.309],
        [2.025, 1.388],
        [2.064, 1.45],
        [2.19, 1.452],
        [2.124, 1.406],
        [2.07, 1.306],
      ],
      0.002,
    )
    plate(
      race,
      'Two-plane fin',
      carbon,
      s * 0.995,
      0.026,
      [
        [1.817, 1.295],
        [2.056, 1.377],
        [2.307, 1.512],
        [2.362, 1.51],
        [2.325, 1.273],
        [2.227, 1.197],
        [1.948, 1.176],
      ],
      0.005,
    )
    plate(
      race,
      'Red chase',
      f.accent,
      s * 1.014,
      0.004,
      [
        [1.898, 1.29],
        [2.318, 1.462],
        [2.286, 1.395],
        [2.02, 1.311],
      ],
      0.002,
    )
    for (const [x, h] of [
      [2.039, 1.235],
      [2.208, 1.276],
      [2.214, 1.434],
    ]) {
      pin(race, titanium, x, h, s * 1.015, 0.012, 0.012, 6)
      pin(race, seal, x, h, s * 1.021, 0.005, 0.003, 6)
    }
  }
  const second = (t: number, q: number) => {
    const u = 0.5 - 0.5 * Math.cos(PI * q),
      h = Math.abs(t)
    return V(
      mix(2.036 - 0.038 * h, 2.327 + 0.008 * h, u),
      1.446 +
        0.049 * u ** 2 -
        0.044 * h * h -
        Math.sign(q) * (0.041 * Math.sqrt(u) * (1 - u) + 0.004 * u),
      0.99 * t,
    )
  }
  patch(race, 'Upper aerofoil', carbon, 26, 44, (u, v) => second(2 * v - 1, 2 * u - 1))
  patch(
    race,
    'Gurney flap',
    f.accent,
    44,
    3,
    (u, v) => second(2 * u - 1, 1).add(V(0, v * 0.018, 0)),
    true,
  )
  sweep(
    pulse,
    'Rear light channel',
    light,
    0.0054,
    (u) => foil(2 * u - 1, 1).add(V(0.003, 0.004, 0)),
    64,
  )
  let active: Style = 'plain',
    enabled = true
  function setKit(on: boolean) {
    enabled = on
    pulse.visible = on && active === 'pulse'
    race.visible = on && active === 'carbon'
  }
  function setStyle(style: Style) {
    active = style
    setKit(enabled)
  }
  function raiseSpoiler(value: number) {
    axis.rotation.z = 0.22 * clamp(value)
  }
  setStyle(active)
  raiseSpoiler(0)
  return { setKit, setStyle, raiseSpoiler }
}
