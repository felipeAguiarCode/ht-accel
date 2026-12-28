import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, patch, mat, clamp, PI, trace, add, tex, type Finish, type XYZ } from './geometry'
import { group, label, facets } from './surfaces'
import type { Style } from './car'

type Part = T.MeshStandardMaterial
type XY = [number, number]
const TAU = Math.PI * 2
const SIDES = [-1, 1]
function box(root: T.Group, m: Part, p: XYZ, d: XYZ, r = 0) {
  return add(
    root,
    'Pressing',
    r ? new RoundedBoxGeometry(...d, 1, r) : new T.BoxGeometry(...d),
    m,
    ...p,
  )
}
function post(
  root: T.Group,
  m: Part,
  p: XYZ,
  r: number,
  h: number,
  axis: 'x' | 'y' | 'z' = 'y',
  n = 16,
) {
  const o = add(root, 'Turned part', new T.CylinderGeometry(r, r, h, n), m, ...p)
  if (axis === 'x') o.rotation.z = -PI / 2
  if (axis === 'z') o.rotation.x = PI / 2
  return o
}
// Pairs of axial distance and radius, revolved around local z.
function turned(root: T.Group, m: Part, name: string, p: XYZ, profile: XY[], n = 36) {
  return patch(root, name, m, n, profile.length - 1, (u, v) => {
    const [z, r] = profile[Math.round(v * (profile.length - 1))]
    return V(p[0] + r * Math.cos(TAU * u), p[1] + r * Math.sin(TAU * u), p[2] + z)
  })
}
function rearLabel(root: T.Group, m: Part, p: XYZ, w: number, h: number) {
  add(root, m.name, new T.PlaneGeometry(w, h), m, ...p).rotation.y = PI / 2
}
// Pack only rigid subassemblies. The gate and its links stay independently hinged.
function batch(root: T.Group) {
  const buckets = new Map<T.Material, T.BufferGeometry[]>()
  root.updateWorldMatrix(true, true)
  const local = root.matrixWorld.clone().invert()
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry as T.BufferGeometry
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(local, o.matrixWorld))
    const list = buckets.get(o.material) ?? []
    list.push(g)
    buckets.set(o.material, list)
  })
  root.clear()
  for (const [m, gs] of buckets) {
    const g = mergeGeometries(gs)
    add(root, root.name + ' • ' + (m.name || 'Metal'), g, m)
    gs.forEach((g) => g.dispose())
  }
}

function timber() {
  const wood = mat(0xffffff, 0.055, 0.397)
  wood.name = 'Bed • varnished oak'
  wood.map = tex(1024, 512, (c) => {
    c.fillStyle = '#8b4725'
    c.fillRect(0, 0, 1024, 512)
    let seed = 0x31a4
    function rng() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 4294967296
    }
    for (let j = 0; j < 1800; j++) {
      const dx = rng() * 1360 - 420,
        y = rng() * 532 - 10,
        a = rng() * 6,
        w = rng() * 900 + 55
      c.beginPath()
      c.strokeStyle = rng() > 0.47 ? '#efb77a' : '#331909'
      c.lineWidth = rng() ** 6 * 5 + 0.48
      c.globalAlpha = rng() * 0.28
      for (let k = 0; k <= 28; k++) {
        const x = dx + (w * k) / 28,
          dy =
            y +
            2.7 * Math.sin(x / 98 + y * 0.072) +
            3 * Math.sin(x / 260 + y * 0.09 + a) +
            12 * Math.cos(y * 0.059) * Math.exp(-((x - 510) ** 2) / 23000)
        c.lineTo(x, dy)
      }
      c.stroke()
    }
    c.globalAlpha = 1
  })
  return wood
}
function dropArtwork() {
  const art = label('Bone Shaker • gold leaf', 1536, 340, () => {})
  let variant: Style | undefined
  function setMark(style: Style) {
    if (variant === style) return
    variant = style
    const map = art.map!
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.clearRect(0, 0, 1536, 340)
    c.save()
    c.translate(768, 170)
    const [bone, gold, shadow] = {
      plain: ['#fff2cd', '#ecae4e', '#1f1416'],
      teku: ['#0c4ba5', '#ff7f19', '#ecfaff'],
      maniacs: ['#ff882c', '#ffce6d', '#310507'],
    }[style]
    c.lineJoin = 'round'
    c.lineCap = 'round'
    for (const s of SIDES) {
      c.save()
      c.scale(s, 1)
      c.strokeStyle = gold
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(80, -115)
      c.lineTo(674, -115)
      c.lineTo(732, -93)
      c.lineTo(704, -93)
      c.moveTo(98, 115)
      c.lineTo(698, 115)
      c.lineTo(755, 68)
      c.lineTo(720, 83)
      c.stroke()
      c.fillStyle = bone
      c.beginPath()
      c.moveTo(126, 96)
      c.lineTo(664, 99)
      c.lineTo(735, 60)
      c.lineTo(657, 89)
      c.fill()
      c.restore()
    }
    function letters(t: string, x: number, w: number) {
      c.save()
      c.translate(x, 0)
      c.font = '900 170px Georgia, serif'
      c.textAlign = 'center'
      c.scale(w / c.measureText(t).width, 1.24)
      c.lineWidth = 18
      c.strokeStyle = shadow
      c.strokeText(t, 0, 58)
      c.lineWidth = 7
      c.strokeStyle = gold
      c.strokeText(t, 0, 48)
      c.fillStyle = bone
      c.fillText(t, 0, 48)
      c.restore()
    }
    letters('BONE', -424, 518)
    letters('SHAKER', 424, 526)
    const outline = (d: string, ink: string, lw = 7) => {
      const p = new Path2D(d)
      c.fillStyle = ink
      c.strokeStyle = shadow
      c.lineWidth = lw
      c.stroke(p)
      c.fill(p)
    }
    for (const s of SIDES) {
      c.save()
      c.scale(s, 1)
      c.rotate(-0.795)
      outline(
        'M-144 -11 Q-185 -51 -192 -8 L-192 8 Q-185 51 -144 11 L144 11 Q185 51 192 8 L192 -8 Q185 -51 144 -11Z',
        bone,
        11,
      )
      c.restore()
    }
    outline(
      'M-91 -31 C-110 -159 110 -159 91 -31 L79 4 Q102 34 57 46 L44 92 Q0 105 -44 92 L-57 46 Q-102 34 -79 4 Z',
      bone,
      16,
    )
    for (const s of SIDES) {
      c.save()
      c.scale(s, 1)
      outline('M11 -19 Q51 -33 65 -48 Q76 23 29 11 Q16 8 11 -19Z', shadow, 1)
      c.restore()
    }
    outline('M0 7 L17 38 L0 33 L-17 38Z', shadow, 3)
    for (let n = -2; n <= 2; n++) {
      c.beginPath()
      c.moveTo(n * 17, 65)
      c.lineTo(n * 16, 92)
      c.lineWidth = 5
      c.stroke()
    }
    c.restore()
    map.needsUpdate = true
  }
  return { art, setMark }
}
function plate(root: T.Group, f: Finish) {
  const sign = label('V8 • black plate', 768, 360, (c) => {
    c.fillStyle = '#141518'
    c.fillRect(0, 0, 768, 360)
    c.strokeStyle = c.fillStyle = '#ffcf68'
    c.lineWidth = 6
    c.strokeRect(14, 14, 740, 332)
    c.font = 'bold 49px Arial'
    c.textAlign = 'center'
    c.fillText('C A L I F O R N I A', 384, 78)
    c.translate(384, 306)
    c.scale(1, 1.27)
    c.font = '900 192px monospace'
    c.fillText('V8 006', 0, 0, 618)
  })
  box(root, f.dark, [1.931, 0.446, 0], [0.045, 0.173, 0.336], 0.012)
  box(root, f.chrome, [1.953, 0.446, 0], [0.015, 0.166, 0.329], 0.006)
  rearLabel(root, sign, [1.961, 0.446, 0], 0.315, 0.155)
  for (const s of SIDES) {
    post(root, f.chrome, [1.963, 0.5, s * 0.12], 0.006, 0.008, 'x', 8)
    box(root, f.dark, [1.898, 0.498, s * 0.086], [0.049, 0.145, 0.029], 0.003)
  }
}
function lenses(root: T.Group, f: Finish) {
  const lens = mat(0xb4070d, 0.27, 0.19),
    stop = mat(0xf5160a, 0.16, 0.173)
  lens.name = 'Ruby glass'
  stop.name = 'Stop lamp'
  lens.emissive.setHex(0xff0706)
  stop.emissive.setHex(0xff0803)
  for (const s of SIDES) {
    const lamp = group(root, 'Tombstone • tail lamp')
    lamp.position.set(1.935, 0.456, 0.505 * s)
    lamp.rotation.y = PI / 2
    box(lamp, f.dark, [0, 0.058, -0.068], [0.067, 0.111, 0.025], 0.004)
    turned(
      lamp,
      f.paint,
      'Bucket',
      [0, 0, 0],
      [
        [-0.093, 0],
        [-0.089, 0.036],
        [-0.065, 0.056],
        [-0.04, 0.065],
        [-0.013, 0.069],
        [0, 0.069],
      ],
    )
    turned(
      lamp,
      f.seal,
      'Rubber seal',
      [0, 0, 0],
      [
        [-0.012, 0.069],
        [-0.008, 0.071],
        [0.011, 0.07],
        [0.011, 0.058],
      ],
    )
    turned(
      lamp,
      f.chrome,
      'Polished rim',
      [0, 0, 0],
      [
        [-0.006, 0.0705],
        [-0.004, 0.073],
        [0.003, 0.073],
        [0.011, 0.07],
        [0.017, 0.062],
        [0.017, 0.058],
        [0.013, 0.055],
      ],
    )
    turned(
      lamp,
      lens,
      'Fresnel lens',
      [0, 0, 0],
      [
        [0.011, 0.059],
        [0.019, 0.058],
        [0.026, 0.052],
        [0.028, 0.047],
        [0.027, 0.033],
        [0.029, 0.032],
        [0.029, 0.027],
        [0.031, 0.022],
        [0.031, 0.015],
        [0.033, 0.012],
        [0.034, 0],
      ],
    )
    turned(
      lamp,
      stop,
      'Stop lamp',
      [0, 0, 0],
      [
        [0.027, 0.046],
        [0.03, 0.044],
        [0.032, 0.041],
        [0.031, 0.038],
        [0.027, 0.036],
      ],
    )
    patch(lamp, 'Fluted ruby', lens, 88, 2, (u, v) => {
      const r = 0.047 + 0.009 * v
      return V(
        r * Math.cos(TAU * u),
        r * Math.sin(TAU * u),
        0.029 - 0.006 * v + 0.0014 * Math.cos(44 * TAU * u),
      )
    })
    for (const t of SIDES) post(lamp, f.chrome, [t * 0.064, 0, 0.016], 0.004, 0.005, 'z', 8)
  }
  return (low: boolean, brake = false, high = false, park = false) => {
    const on = low || high || park
    lens.emissiveIntensity = brake ? 2 : on ? 0.69 : 0.084
    stop.emissiveIntensity = brake ? 5.12 : on ? 1.51 : 0.183
  }
}
function rails(root: T.Group, f: Finish) {
  const timberMat = timber()
  box(root, f.dark, [1.417, 0.546, 0], [0.993, 0.032, 1.188], 0.006)
  for (let j = -4; j <= 4; j++) {
    const panel = box(root, timberMat, [1.435, 0.572, 0.126 * j], [0.951, 0.023, 0.118])
    const uv = panel.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) + j + 4) / 9)
  }
  for (let j = -4; j < 4; j++) {
    const z = 0.126 * (j + 0.5)
    box(root, f.chrome, [1.435, 0.577, z], [0.954, 0.015, 0.016], 0.002)
    for (const x of [1.019, 1.413, 1.854]) post(root, f.dark, [x, 0.585, z], 0.004, 0.003, 'y', 8)
  }
  box(root, f.paint, [0.944, 0.743, 0], [0.044, 0.369, 1.161], 0.008)
  for (let j = -3; j <= 3; j++)
    box(root, f.paint, [0.964, 0.743, j * 0.138], [0.02, 0.252, 0.084], 0.009)
  box(root, f.chrome, [0.947, 0.924, 0], [0.042, 0.011, 1.184], 0.005)
  for (const s of SIDES) {
    const z = (p: number) => s * p
    box(root, f.paint, [1.448, 0.733, z(0.597)], [1.035, 0.388, 0.05], 0.012)
    box(root, f.paint, [1.443, 0.583, z(0.607)], [1.037, 0.086, 0.068], 0.009)
    box(root, f.paint, [1.438, 0.865, z(0.61)], [1.029, 0.081, 0.053], 0.011)
    // Rolled upper bedside and the stake pockets on each end.
    box(root, f.paint, [1.446, 0.915, z(0.602)], [1.042, 0.04, 0.099], 0.012)
    post(root, f.chrome, [1.447, 0.923, z(0.644)], 0.014, 1.044, 'x', 24)
    post(root, f.accent, [1.445, 0.884, z(0.636)], 0.004, 1.017, 'x', 8)
    for (const x of [0.981, 1.916]) {
      box(root, f.paint, [x, 0.736, z(0.625)], [0.076, 0.37, 0.054], 0.009)
      box(root, f.chrome, [x, 0.933, z(0.601)], [0.077, 0.012, 0.078], 0.005)
      box(root, f.dark, [x, 0.939, z(0.601)], [0.053, 0.005, 0.051], 0.002)
      for (const h of [0.591, 0.744, 0.87])
        post(root, f.chrome, [x, h, z(0.654)], 0.009, 0.008, 'z', 8)
    }
    for (let j = 0; j < 5; j++)
      post(root, f.chrome, [1.108 + j * 0.169, 0.935, z(0.577)], 0.007, 0.006, 'y', 8)
    // End-post caps, latches and roller bearings.
    box(root, f.paint, [1.948, 0.74, z(0.59)], [0.047, 0.386, 0.083], 0.009)
    for (const h of [0.65, 0.823, 0.895])
      post(root, f.chrome, [1.972, h, z(0.578)], 0.009, 0.009, 'x', 8)
    post(root, f.dark, [1.941, 0.575, z(0.529)], 0.027, 0.099, 'z', 20)
    post(root, f.chrome, [1.942, 0.575, z(0.521)], 0.024, 0.103, 'z', 20)
    box(root, f.dark, [1.84, 0.514, z(0.359)], [0.141, 0.094, 0.067], 0.007)
  }
  box(root, f.paint, [1.845, 0.532, 0], [0.16, 0.08, 1.162], 0.011)
  // Polished nerf bar on two swept brackets under the number plate.
  for (const s of SIDES) {
    trace(root, 'Nerf iron', f.dark, 0.018, [
      V(1.803, 0.51, s * 0.362),
      V(1.831, 0.371, s * 0.362),
      V(1.901, 0.336, s * 0.362),
      V(1.967, 0.336, s * 0.362),
    ])
    post(root, f.chrome, [1.952, 0.335, s * 0.363], 0.033, 0.044, 'z', 20)
  }
  trace(
    root,
    'Nerf bar',
    f.chrome,
    0.027,
    [
      V(1.85, 0.336, -0.646),
      V(1.914, 0.336, -0.635),
      V(1.96, 0.336, -0.551),
      V(1.971, 0.336, -0.34),
      V(1.971, 0.336, 0.34),
      V(1.96, 0.336, 0.551),
      V(1.914, 0.336, 0.635),
      V(1.85, 0.336, 0.646),
    ],
    12,
    false,
    52,
  )
  for (const s of SIDES) post(root, f.chrome, [1.849, 0.336, s * 0.646], 0.027, 0.009, 'x')
}
function tailgate(root: T.Group, f: Finish) {
  const gate = group(root, 'Tailgate', true)
  gate.position.set(1.942, 0.575, 0)
  box(gate, f.paint, [0, 0.177, 0], [0.038, 0.332, 1.034], 0.009)
  box(gate, f.paint, [0.017, 0.18, 0], [0.023, 0.261, 0.947], 0.011)
  post(gate, f.paint, [0, 0.344, 0], 0.018, 1.044, 'z', 22)
  post(gate, f.chrome, [0, 0.354, 0], 0.009, 1.036, 'z', 16)
  post(gate, f.paint, [0, 0.01, 0], 0.021, 1.021, 'z', 20)
  const { art, setMark } = dropArtwork()
  rearLabel(gate, art, [0.0295, 0.18, 0], 0.888, 0.198)
  for (let j = -3; j <= 3; j++)
    box(gate, f.paint, [-0.021, 0.179, j * 0.134], [0.012, 0.245, 0.068], 0.005)
  for (const s of SIDES) {
    post(gate, f.chrome, [0.025, 0.18 + 0.117 * s, 0], 0.004, 0.882, 'z', 8)
    box(gate, f.chrome, [0.014, 0.274, s * 0.497], [0.018, 0.082, 0.032], 0.006)
    post(gate, f.chrome, [0.03, 0.277, s * 0.498], 0.012, 0.027, 'x')
    box(gate, f.chrome, [0.047, 0.253, s * 0.498], [0.016, 0.068, 0.015], 0.006)
    post(gate, f.chrome, [0, 0.002, s * 0.414], 0.023, 0.102, 'z', 18)
    box(gate, f.chrome, [0.021, 0.046, s * 0.412], [0.014, 0.09, 0.054], 0.007)
    post(gate, f.dark, [0.03, 0.053, s * 0.412], 0.007, 0.008, 'x', 6)
    post(gate, f.chrome, [-0.012, 0.282, s * 0.531], 0.015, 0.057, 'z', 16)
  }
  batch(gate)
  // Two pinned straps per side. Their elbow follows the lower intersection
  // of equal-radius circles throughout the gate's travel.
  const a = group(root, 'Bed stay • fixed pivots', true)
  const b = group(root, 'Bed stay • tailgate pivots', true)
  const L = 0.266
  for (const s of SIDES) {
    post(root, f.chrome, [1.802, 0.886, s * 0.553], 0.015, 0.053, 'z', 12)
    for (const [part, z] of [
      [a, 0.537],
      [b, 0.525],
    ] as const) {
      box(part, f.chrome, [L * 0.5, 0, s * z], [L, 0.019, 0.009], 0.004)
      box(part, f.dark, [L * 0.5, 0, s * z], [L * 0.79, 0.005, 0.01])
      for (const x of [0, L]) post(part, f.chrome, [x, 0, s * z], 0.014, 0.011, 'z', 14)
      post(part, f.dark, [0, 0, s * z], 0.007, 0.018, 'z', 6)
    }
    post(a, f.chrome, [L, 0, s * 0.531], 0.009, 0.033, 'z', 10)
  }
  batch(a)
  batch(b)
  const setTailgate = (t: number) => {
    const angle = (clamp(t) * PI) / 2
    gate.rotation.z = -angle
    a.position.set(1.802, 0.886, 0)
    b.position.set(
      gate.position.x + 0.282 * Math.sin(angle) - 0.012 * Math.cos(angle),
      gate.position.y + 0.282 * Math.cos(angle) + 0.012 * Math.sin(angle),
      0,
    )
    const dx = b.position.x - a.position.x,
      dy = b.position.y - a.position.y
    const heading = Math.atan2(dy, dx),
      alpha = Math.acos(clamp(Math.hypot(dx, dy) / (2 * L)))
    a.rotation.z = heading - alpha
    b.rotation.z = heading + alpha - PI
  }
  return { setTailgate, setMark }
}

function fuelTank(root: T.Group, f: Finish) {
  const tank = group(root, 'Spun alloy tank', true)
  const alu = mat(0xcbd1db, 0.828, 0.274)
  alu.name = 'Satin aluminium'
  const x = 1.206,
    y = 0.764
  turned(
    tank,
    alu,
    'Tank • spun heads',
    [x, y, 0],
    [
      [-0.493, 0],
      [-0.491, 0.071],
      [-0.48, 0.115],
      [-0.456, 0.145],
      [-0.438, 0.153],
      [-0.405, 0.156],
      [0.405, 0.156],
      [0.438, 0.153],
      [0.456, 0.145],
      [0.48, 0.115],
      [0.491, 0.071],
      [0.493, 0],
    ],
    44,
  )
  for (const s of SIDES) {
    post(tank, f.chrome, [x, y, s * 0.405], 0.158, 0.008, 'z', 44)
    post(tank, f.seal, [x, y, s * 0.295], 0.16, 0.059, 'z', 44)
    post(tank, f.chrome, [x, y, s * 0.295], 0.164, 0.05, 'z', 44)
    box(tank, f.dark, [x, 0.61, 0.295 * s], [0.313, 0.051, 0.068], 0.007)
    for (const side of SIDES) {
      box(tank, alu, [x + side * 0.11, 0.651, 0.295 * s], [0.022, 0.103, 0.055], 0.006).rotation.z =
        -side * 0.64
      post(tank, f.chrome, [x + side * 0.14, 0.636, 0.295 * s], 0.009, 0.012, 'y', 6)
    }
  }
  post(tank, alu, [x, 0.927, 0], 0.064, 0.048, 'y', 28)
  post(tank, f.seal, [x, 0.949, 0], 0.061, 0.008, 'y', 28)
  post(tank, f.chrome, [x, 0.964, 0], 0.068, 0.024, 'y', 28)
  post(tank, f.accent, [x, 0.977, 0], 0.05, 0.005, 'y', 28)
  box(tank, f.chrome, [x, 0.984, 0], [0.12, 0.016, 0.021], 0.006)
  for (let j = 0; j < 24; j++) {
    const a = (TAU * j) / 24
    post(tank, alu, [x + 0.068 * Math.cos(a), 0.964, 0.068 * Math.sin(a)], 0.003, 0.018, 'y', 5)
  }
  const crest = label('Tank • insignia', 512, 256, (c) => {
    c.translate(256, 128)
    c.fillStyle = '#19181c'
    c.font = 'italic 900 230px Georgia,serif'
    c.textAlign = 'center'
    c.fillText('V8', 0, 72, 249)
    for (const side of SIDES) {
      c.save()
      c.scale(side, 1)
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.moveTo(137, -50 + j * 28)
        c.lineTo(249 - j * 23, -79 + j * 25)
        c.lineTo(231 - j * 23, -56 + j * 25)
        c.lineTo(137, -33 + j * 28)
        c.fill()
      }
      c.restore()
    }
  })
  patch(tank, 'V8 crest', crest, 1, 14, (u, v) => {
    const a = 0.79 * (v - 0.5) + 0.55
    return V(x + 0.157 * Math.cos(a), y + 0.157 * Math.sin(a), (0.5 - u) * 0.249)
  })
  for (const s of SIDES) {
    post(tank, f.chrome, [x + 0.155, y, 0.21 * s], 0.021, 0.03, 'x', 6)
    post(tank, f.orange, [x + 0.18, y, 0.21 * s], 0.015, 0.027, 'x', 6)
    trace(tank, 'Braided fuel hose', f.dark, 0.011, [
      V(x + 0.189, y, 0.21 * s),
      V(x + 0.278, y, 0.24 * s),
      V(x + 0.322, 0.715, 0.402 * s),
      V(x + 0.292, 0.593, 0.463 * s),
    ])
    post(tank, alu, [x + 0.292, 0.593, 0.463 * s], 0.025, 0.021, 'y', 8)
  }
  batch(tank)
  return tank
}

function bottles(root: T.Group, f: Finish, glow: Part) {
  const rack = group(root, 'Maniacs • twin bottles', true)
  const brass = mat(0xd79a44, 0.81, 0.27)
  brass.name = 'Brushed brass'
  const mark = label('Nitrous • stencil', 384, 176, (c) => {
    c.fillStyle = '#ffc256'
    c.fillRect(0, 0, 384, 176)
    c.fillStyle = '#211d1b'
    c.fillRect(5, 5, 374, 166)
    c.font = 'italic 900 116px Arial'
    c.fillStyle = '#ff7923'
    c.textAlign = 'center'
    c.fillText('N₂O', 192, 104, 360)
    c.font = 'bold 37px Arial'
    c.fillStyle = '#fff8d2'
    c.fillText('N  I  T  R  O  U  S', 192, 152)
  })
  const dial = label('Bottle pressure', 256, 256, (c) => {
    c.translate(128, 128)
    c.fillStyle = '#17191d'
    c.beginPath()
    c.arc(0, 0, 127, 0, TAU)
    c.fill()
    c.fillStyle = 'white'
    c.textAlign = 'center'
    c.font = 'bold 34px Arial'
    c.fillText('PSI', 0, 76)
    c.save()
    c.rotate(-2.22)
    for (let j = 0; j <= 28; j++) {
      c.fillStyle = j > 23 ? '#ff4824' : '#ffead2'
      c.fillRect(-3, -114, 6, j % 4 ? 14 : 31)
      c.rotate(4.44 / 28)
    }
    c.restore()
    c.rotate(0.78)
    c.fillStyle = '#ff2f17'
    c.fillRect(-5, -84, 10, 99)
    c.beginPath()
    c.arc(0, 0, 16, 0, TAU)
    c.fill()
  })
  for (const s of SIDES) {
    const z = 0.245 * s
    const tube = group(rack, 'Pressure vessel')
    tube.position.set(1.36, 0.777, z)
    tube.rotation.y = PI / 2
    turned(
      tube,
      brass,
      'Seamless brass',
      [0, 0, 0],
      [
        [-0.334, 0],
        [-0.333, 0.1],
        [-0.324, 0.127],
        [-0.289, 0.147],
        [-0.268, 0.151],
        [0.228, 0.151],
        [0.257, 0.148],
        [0.292, 0.126],
        [0.326, 0.072],
        [0.336, 0.038],
        [0.347, 0.033],
        [0.347, 0],
      ],
    )
    for (const t of [-0.216, 0.182]) {
      post(tube, f.seal, [0, 0, t], 0.155, 0.051, 'z', 36)
      post(tube, f.chrome, [0, 0, t], 0.159, 0.039, 'z', 36)
      box(tube, f.dark, [0, -0.17, t], [0.31, 0.05, 0.08], 0.008)
      for (const side of SIDES) post(tube, brass, [side * 0.133, -0.141, t], 0.012, 0.015, 'y', 6)
    }
    patch(tube, 'Bottle stencil', mark, 2, 32, (u, v) => {
      const a = (v - 0.5) * 1.09
      return V(0.152 * Math.sin(a), 0.152 * Math.cos(a), -0.183 + 0.326 * u)
    })
    post(tube, f.dark, [0, 0, 0.354], 0.039, 0.026, 'z', 24)
    post(tube, brass, [0, 0, 0.38], 0.028, 0.04, 'z', 6)
    box(tube, f.chrome, [0, 0, 0.408], [0.044, 0.05, 0.051], 0.006)
    post(tube, brass, [0, 0.045, 0.41], 0.009, 0.062)
    post(tube, f.orange, [0, 0.083, 0.41], 0.041, 0.014, 'y', 14)
    post(tube, f.chrome, [0, 0.09, 0.41], 0.011, 0.011, 'y', 6)
    post(tube, glow, [0, 0, 0.433], 0.012, 0.006, 'z', 10)
    post(tube, brass, [s * 0.049, 0, 0.406], 0.01, 0.067, 'x', 8)
    const gauge = group(tube, 'Manometer')
    gauge.position.set(s * 0.096, 0, 0.406)
    gauge.rotation.x = -0.91
    post(gauge, brass, [0, 0, 0], 0.044, 0.029, 'z', 22)
    post(gauge, f.chrome, [0, 0, 0.016], 0.045, 0.009, 'z', 22)
    add(gauge, 'Dial', new T.PlaneGeometry(0.08, 0.08), dial, 0, 0, 0.021)
    const hose = [
      V(1.77, 0.777, z + s * 0.019),
      V(1.788, 0.777, z + s * 0.089),
      V(1.706, 0.753, z + s * 0.171),
      V(1.61, 0.589, z + s * 0.199),
    ]
    trace(rack, 'Solenoid hose', f.dark, 0.011, hose)
    post(rack, brass, [1.61, 0.589, z + s * 0.199], 0.024, 0.017, 'y', 8)
  }
  batch(rack)
  return rack
}
function aero(root: T.Group, f: Finish, glow: Part) {
  const kit = group(root, 'Teku • aero deck', true)
  const fin = label('Teku • blade', 448, 144, (c) => {
    c.font = 'italic 900 135px Arial'
    c.textAlign = 'center'
    c.fillStyle = '#eff9ff'
    c.fillText('TEKU', 224, 127, 414)
  })
  box(kit, f.carbon, [1.448, 0.913, 0], [0.934, 0.043, 1.13], 0.014)
  box(kit, f.accent, [1.448, 0.935, 0], [0.93, 0.004, 0.172])
  box(kit, f.orange, [1.448, 0.935, 0.108], [0.93, 0.004, 0.019])
  for (const s of SIDES) {
    for (let i = 0; i < 5; i++) {
      const x = 1.078 + 0.089 * i
      box(kit, f.dark, [x, 0.936, s * 0.31], [0.064, 0.009, 0.269], 0.004)
      box(kit, f.carbon, [x - 0.009, 0.945, s * 0.31], [0.056, 0.015, 0.261], 0.005).rotation.z =
        0.263
    }
    for (const x of [1.018, 1.839]) post(kit, f.chrome, [x, 0.936, 0.49 * s], 0.012, 0.006, 'y', 6)
    const bracket = facets(kit, s)
    box(kit, f.dark, [1.714, 0.945, s * 0.446], [0.176, 0.022, 0.092], 0.008)
    for (const x of [1.651, 1.772]) post(kit, f.chrome, [x, 0.956, s * 0.446], 0.013, 0.008, 'y', 6)
    const contour: XYZ[] = [
      [1.655, 0.953, 0.446],
      [1.744, 0.953, 0.446],
      [1.82, 1.077, 0.446],
      [1.881, 1.11, 0.446],
      [1.881, 1.132, 0.446],
      [1.755, 1.131, 0.446],
      [1.755, 1.095, 0.446],
    ]
    bracket.panel(f.carbon, contour, 0.009)
    bracket.beam(f.accent, [1.684, 0.96, 0.446], [1.785, 1.105, 0.446], 0.008)
    for (const x of [1.787, 1.846]) post(kit, f.chrome, [x, 1.107, 0.446 * s], 0.008, 0.027, 'z', 6)
    bracket.panel(
      f.accent,
      [
        [1.676, 1.094, 0.909],
        [1.72, 1.164, 0.909],
        [1.995, 1.203, 0.909],
        [1.969, 1.089, 0.909],
        [1.851, 1.069, 0.909],
      ],
      0.007,
    )
    bracket.beam(f.orange, [1.763, 1.169, 0.916], [1.993, 1.201, 0.916], 0.008)
    const logo = add(
      kit,
      'Endplate • lettering',
      new T.PlaneGeometry(0.178, 0.059),
      fin,
      1.852,
      1.127,
      0.918 * s,
    )
    if (s < 0) logo.rotation.y = PI
    logo.rotation.z = s * 0.11
  }
  // Closed, gently swept foil. Blue trim is recessed into its trailing edge.
  const wing = (u: number, v: number, side: number) => {
    const t = 2 * v - 1
    return V(
      1.65 + 0.266 * u + 0.046 * t * t,
      1.12 + 0.036 * u * u + 0.012 * t * t + side * (0.004 + 0.017 * Math.sin(PI * u) ** 0.69),
      0.909 * t,
    )
  }
  for (const s of SIDES)
    patch(kit, 'Airfoil skin', f.carbon, 18, 18, (u, v) => wing(u, v, s), s > 0)
  for (const u of [0, 1])
    patch(kit, 'Trailing edge', u ? glow : f.accent, 1, 22, (t, v) => wing(u, v, 2 * t - 1))
  batch(kit)
  return kit
}
export function createTail(body: T.Group, f: Finish) {
  const root = group(body, 'Bone Shaker • pickup bed')
  const glow = mat(0x22bbff, 0.21, 0.229)
  glow.name = 'Boost • markers'
  rails(root, f)
  plate(root, f)
  const lights = lenses(root, f)
  const { setTailgate, setMark } = tailgate(root, f)
  const tank = fuelTank(root, f)
  const nitrous = bottles(root, f, glow)
  const spoiler = aero(root, f, glow)
  let kit = true,
    mode: Style = 'plain'
  function setKit(on: boolean) {
    kit = on
    tank.visible = !kit || mode === 'plain'
    nitrous.visible = kit && mode === 'maniacs'
    spoiler.visible = kit && mode === 'teku'
  }
  function setStyle(style: Style) {
    mode = style
    setMark(mode)
    glow.color.setHex(mode === 'maniacs' ? 0xff4613 : 0x00a3ff)
    glow.emissive.copy(glow.color)
    setKit(kit)
  }
  function setBoost(level: number) {
    glow.emissiveIntensity = 0.395 + level * 2.81
  }
  setTailgate(0)
  setStyle(mode)
  setBoost(0)
  lights(false)
  return { lights, setKit, setStyle, setBoost, setTailgate }
}
