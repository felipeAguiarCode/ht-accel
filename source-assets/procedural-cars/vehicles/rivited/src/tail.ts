import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  PI,
  V,
  mix,
  mat,
  clamp,
  patch,
  sweep,
  add,
  trace,
  tex,
  haloTexture,
  type Finish,
} from './geometry'
import { group, facets, label } from './surfaces'
import { hoodY, belt, breadth, shoulder } from './profile'
import type { Style } from './car'

const SEAM = 2.49
const base = 0.34
const ledge = 0.988
const at = (y: number, z: number, dx = 0) =>
  V(2.588 - 0.031 * z * z - 0.034 * (y - 0.76) - 0.047 * (y - 0.76) ** 2 + dx, y, z)

function material(name: string, col: number, metal: number, rough: number) {
  const m = mat(col, metal, rough)
  m.name = 'Rivited • ' + name
  return m
}
function box(
  g: T.Group,
  m: T.Material,
  name: string,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  r = 0.005,
) {
  const geo = r ? new RoundedBoxGeometry(dx, dy, dz, 1, r) : new T.BoxGeometry(dx, dy, dz)
  return add(g, name, geo, m, x, y, z)
}

function stud(g: T.Group, f: Finish, p: T.Vector3, r = 0.008, s = 0) {
  const o = add(g, 'Rivet', new T.CylinderGeometry(r * 0.858, r, 0.005, 8), f.chrome, p.x, p.y, p.z)
  if (s) o.rotation.x = (s * PI) / 2
  else o.rotation.z = -PI / 2
}

// Join three sections of the deck stamping to a smaller radiused rear panel.
function quarter(g: T.Group, f: Finish) {
  function corner(a: T.Vector3, b: T.Vector3, u: number) {
    const t = PI * 0.5 * u
    return V(mix(a.x, b.x, Math.sin(t)), mix(b.y, a.y, Math.cos(t)), mix(b.z, a.z, Math.cos(t)))
  }
  const facet = (y: number, z: number) => at(y, z)
  patch(g, 'Rear panel', f.paint, 29, 48, (u, v) =>
    facet(mix(base, ledge, u), mix(-0.855, 0.855, v)),
  )
  for (const s of [-1, 1]) {
    const side = (u: number, v: number) => {
      const y = mix(base, belt(SEAM) - 0.029, v)
      return corner(V(SEAM, y, s * breadth(SEAM, y)), facet(mix(base, ledge, v), 0.855 * s), u)
    }
    patch(g, 'Quarter return', f.paint, 14, 29, side, s < 0)
    const edge = (v: number) =>
      facet(ledge + 0.033 * Math.cos(PI * 0.5 * v), s * (0.82 + 0.035 * Math.sin(PI * 0.5 * v)))
    patch(
      g,
      'Trunk corner',
      f.paint,
      14,
      9,
      (u, v) => corner(shoulder(SEAM, v, s), edge(v), u),
      s > 0,
    )
    patch(g, 'Corner infill', f.paint, 3, 9, (u, v) => facet(mix(ledge, edge(v).y, u), edge(v).z))
    patch(g, 'Apron return', f.dark, 14, 2, (u, v) => side(u, 0).lerp(V(SEAM, base, 0.855 * s), v))
  }
  const top = (v: number) => facet(1.021 + 0.006 * (1 - v * v), 0.82 * v)
  patch(
    g,
    'Deck return',
    f.paint,
    14,
    90,
    (u, v) => {
      const z = (2 * v - 1) * 0.885
      return corner(V(SEAM, hoodY(SEAM, z), z), top(2 * v - 1), u)
    },
    true,
  )
  patch(g, 'Face crown', f.paint, 3, 90, (u, v) =>
    facet(mix(ledge, top(2 * v - 1).y, u), top(2 * v - 1).z),
  )
  patch(g, 'Apron floor', f.dark, 2, 48, (u, v) => {
    const z = mix(-0.855, 0.855, v)
    return V(SEAM, base, z).lerp(facet(base, z), u)
  })
  const sign = label('Rivited • cast emblem', 1024, 160, (c) => {
    c.fillStyle = '#f1f2f5'
    c.textAlign = 'center'
    c.font = 'italic 900 140px Arial'
    c.fillText('R I V I T E D', 512, 130, 996)
  })
  sign.metalness = 0.65
  const shadow = sign.clone()
  shadow.name = 'Cast emblem • gasket'
  shadow.color.setHex(0x111216)
  patch(g, 'Signature shadow', shadow, 21, 3, (u, v) =>
    at(0.877 + 0.047 * v, 0.168 - 0.336 * u, 0.0025),
  )
  patch(g, 'Signature', sign, 21, 3, (u, v) => at(0.88 + 0.047 * v, 0.17 - 0.336 * u, 0.0045))
}

function reflector(red: boolean) {
  const m = material(red ? 'stop lens' : 'reversing lens', red ? 0xbd0611 : 0xeff3fb, 0.21, 0.188)
  m.map = tex(448, 448, (c) => {
    const grad = c.createRadialGradient(224, 224, 0, 224, 224, 224)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.27, '#ededed')
    grad.addColorStop(0.31, '#c7c7c7')
    grad.addColorStop(0.63, '#fefefe')
    grad.addColorStop(0.88, '#d1d1d1')
    grad.addColorStop(1, '#949494')
    c.fillStyle = grad
    c.fillRect(0, 0, 448, 448)
    c.lineWidth = 1.5
    for (let i = 0; i < 56; i++) {
      for (const sign of [0, 1]) {
        c.strokeStyle = sign ? '#ffffff55' : '#07081252'
        c.beginPath()
        c.moveTo(0, 8 * i + sign * 2)
        c.lineTo(448, 8 * i + sign * 2)
        c.moveTo(8 * i + sign * 2, 0)
        c.lineTo(8 * i + sign * 2, 448)
        c.stroke()
      }
    }
    for (const r of [51, 65, 146, 182, 198, 205, 210, 214]) {
      c.strokeStyle = '#ffffffa8'
      c.lineWidth = 2
      c.beginPath()
      c.arc(224, 224, r, 0, 2 * PI)
      c.stroke()
    }
  })
  if (red) {
    m.emissive.setHex(0xf00208)
    m.emissiveMap = m.map
  }
  return m
}

function lamps(root: T.Group, f: Finish) {
  const body = group(root, 'Rivited • lamp assemblies')
  const red = reflector(true),
    clear = reflector(false)
  const rim = material('lens bead', 0xb5bdce, 0.8, 0.236)
  const glow = new T.MeshBasicMaterial({
    map: haloTexture(),
    color: 0xff0d05,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  glow.name = 'Rivited • brake glow'
  for (const side of [-1, 1]) {
    for (const isRed of [true, false]) {
      const cy = 0.896,
        cz = side * (isRed ? 0.477 : 0.716),
        r = isRed ? 0.069 : 0.066
      const p = (a: number, t: number, dx: number) =>
        at(cy + Math.cos(2 * PI * a) * t * r, cz + Math.sin(2 * PI * a) * t * r, dx)
      sweep(body, 'Lens weatherstrip', f.seal, 0.006, (u) => p(u, 1, 0.001), 57)
      sweep(body, 'Polished bezel', rim, 0.0035, (u) => p(u, 0.968, 0.005), 57)
      const lens = patch(body, 'Moulded reflector', isRed ? red : clear, 11, 64, (u, v) =>
        p(v, u * 0.959, 0.005 + 0.02 * (1 - u * u)),
      )
      const coords = lens.geometry.getAttribute('uv')
      for (let i = 0; i < coords.count; i++) {
        const a = coords.getY(i) * PI * 2,
          t = 0.5 * coords.getX(i)
        coords.setXY(i, 0.5 - t * Math.sin(a), 0.5 + t * Math.cos(a))
      }
      if (isRed) {
        patch(body, 'Brake falloff', glow, 8, 8, (u, v) =>
          at(cy + 0.32 * (v - 0.5), cz + 0.32 * (0.5 - u), 0.032),
        )
      }
    }
  }
  return (low: boolean, brake: boolean, high: boolean, park: boolean) => {
    const on = low || high || park
    red.emissiveIntensity = brake ? 1.49 : on ? 0.476 : 0.032
    glow.visible = brake || on
    glow.opacity = brake ? 0.5 : on ? 0.171 : 0
  }
}

// Brushed steel bars wrap the outer corners before returning into the body.
function bumper(g: T.Group, f: Finish) {
  const alloy = material('brushed steel', 0xa8a7a4, 0.822, 0.289)
  const lower = material('lower guards', 0x6e7275, 0.76, 0.36)
  function guard(u: number, y: number, offset: number) {
    const t = 2 * u - 1,
      s = Math.sign(t)
    if (Math.abs(t) < 0.8) return at(y, t * 1.035, offset)
    const a = (PI * 0.5 * (Math.abs(t) - 0.8)) / 0.2
    const z = 0.828 + (breadth(SEAM, y) + offset * 0.52 - 0.828) * Math.sin(a)
    const x = 2.443 + (at(y, 0.828, offset).x - 2.443) * Math.cos(a)
    return V(x, y, s * z)
  }
  const bands: [number, number, T.Material][] = [
    [0.461, -0.038, lower],
    [0.474, 0.028, lower],
    [0.479, 0.044, lower],
    [0.492, 0.057, lower],
    [0.583, 0.057, lower],
    [0.594, 0.048, lower],
    [0.597, 0.038, f.seal],
    [0.615, 0.038, f.seal],
    [0.618, 0.049, alloy],
    [0.627, 0.057, alloy],
    [0.745, 0.057, alloy],
    [0.756, 0.051, alloy],
    [0.761, 0.038, alloy],
    [0.764, -0.03, alloy],
  ]
  for (let i = 1; i < bands.length; i++) {
    const [y0, r0] = bands[i - 1],
      [y1, r1, m] = bands[i]
    patch(g, 'Bumper bar', m, 80, 1, (u, v) => guard(u, mix(y0, y1, v), mix(r0, r1, v)), true)
  }
  for (const s of [-1, 1]) {
    for (const z of [0.286, 0.768])
      for (const y of [0.534, 0.687]) {
        stud(g, f, at(y, z * s, 0.058), 0.0105)
      }
    // Rolled cylindrical bumper endings are recessed into the quarter panels.
    for (const [h, d, m] of [
      [0.534, 0.122, lower],
      [0.687, 0.139, alloy],
    ] as const) {
      box(g, m, 'Bumper end', 2.444, h, s * (breadth(SEAM, h) - 0.011), 0.035, d, 0.082, 0.014)
    }
  }
  return (style: Style) => {
    alloy.color.setHex(style === 'inferno' ? 0x535459 : style === 'glacier' ? 0x626d7d : 0xa8a7a4)
    lower.color.setHex(style === 'inferno' ? 0x28282b : style === 'glacier' ? 0x313951 : 0x6e7275)
  }
}

function exhaust(g: T.Group, f: Finish) {
  const sleeve = material('titanium outlets', 0xc3c7c7, 0.911, 0.2)
  const cobalt = material('heat tint', 0x665969, 0.81, 0.316)
  const char = material('carbon deposits', 0x010101, 0.01, 0.89)
  const bore = material('fire sleeve', 0x323034, 0.716, 0.341)
  const y = 0.691
  for (const s of [-1, 1]) {
    const z = s * 0.104
    // Each station is the beginning of another annular surface. Return the
    // rolled edge to the inside of the pipe, then close with a sooted depth cap.
    const sections: [number, number, T.Material][] = [
      [2.532, 0.103, f.seal],
      [2.652, 0.103, f.seal],
      [2.658, 0.099, bore],
      [2.658, 0.096, sleeve],
      [2.692, 0.096, cobalt],
      [2.722, 0.095, sleeve],
      [2.726, 0.092, sleeve],
      [2.726, 0.0875, sleeve],
      [2.721, 0.085, bore],
      [2.687, 0.084, bore],
      [2.652, 0.083, char],
      [2.651, 0.001, char],
    ]
    for (let i = 1; i < sections.length; i++) {
      const [x0, r0] = sections[i - 1],
        [x1, r1, m] = sections[i]
      patch(g, 'Rolled outlet', m, 56, 1, (u, v) => {
        const r = mix(r0, r1, v)
        return V(mix(x0, x1, v), y + r * Math.cos(2 * PI * u), z + r * Math.sin(2 * PI * u))
      })
    }
  }
  return (style: Style) => {
    cobalt.color.setHex(style === 'glacier' ? 0x456bac : style === 'inferno' ? 0x785443 : 0x847c7e)
  }
}

function valance(g: T.Group, f: Finish) {
  const black = material('diffuser', 0x121218, 0.36, 0.395)
  const grill = material('radiator guard', 0x5f6061, 0.61, 0.375)
  grill.map = tex(512, 128, (c) => {
    c.fillStyle = '#08080c'
    c.fillRect(0, 0, 512, 128)
    c.strokeStyle = '#8c8d8f'
    c.lineWidth = 1.7
    for (let i = -1; i < 42; i++)
      for (let j = -1; j < 8; j++) {
        c.beginPath()
        for (let k = 0; k <= 6; k++) {
          const a = (PI * k) / 3
          c.lineTo(i * 13 + 9 * Math.cos(a), j * 16 + (i % 2) * 8 + 9 * Math.sin(a))
        }
        c.stroke()
      }
  })
  box(g, f.seal, 'Rear cooling frame', 2.451, 0.377, 0, 0.142, 0.228, 1.753, 0.016)
  box(g, black, 'Lower diffuser', 2.4, 0.245, 0, 0.415, 0.034, 1.757, 0.011).rotation.z = 0.118
  box(g, f.paint, 'Rear lip', 2.574, 0.271, 0, 0.087, 0.038, 1.751, 0.013)
  for (const s of [-1, 1]) {
    const z = 0.511 * s
    box(g, f.dark, 'Exit duct', 2.563, 0.38, z, 0.101, 0.197, 0.718, 0.015)
    patch(g, 'Stamped mesh', grill, 4, 2, (u, v) =>
      V(2.6143, 0.3 + 0.156 * v, z + 0.626 * (0.5 - u)),
    )
    for (let k = 0; k < 3; k++) {
      const a = (0.315 + k * 0.2) * s
      box(g, black, 'Diffuser vane', 2.41, 0.211, a, 0.48, 0.063, 0.012, 0.004).rotation.z = 0.164
    }
    box(g, f.paint, 'Spat', 2.525, 0.389, 0.882 * s, 0.179, 0.25, 0.089, 0.021).rotation.z = -0.12
    for (let j = 0; j < 3; j++)
      stud(g, f, V(2.614 + (0.046 * j - 0.042) * 0.12, 0.347 + 0.046 * j, 0.887 * s), 0.007)
  }
  box(g, f.dark, 'Plate frame', 2.603, 0.371, 0, 0.061, 0.193, 0.377, 0.015)
  box(g, f.chrome, 'Plate bead', 2.633, 0.371, 0, 0.009, 0.182, 0.366, 0.007)
  const set = material('vanity plate', 0xffffff, 0.187, 0.39)
  const names = { plain: 'TARO', inferno: 'INFERNO', glacier: 'GLACIER' }
  const plates = (['plain', 'inferno', 'glacier'] as Style[]).map((style) => {
    const color = { plain: '#ffc74e', inferno: '#ff7532', glacier: '#64dfff' }[style]
    return tex(768, 370, (c) => {
      c.fillStyle = '#11131b'
      c.fillRect(0, 0, 768, 370)
      c.textAlign = 'center'
      c.fillStyle = color
      c.font = 'italic 900 42px Arial'
      c.fillText('METAL MANIACS', 384, 55)
      c.font = '900 202px Arial'
      c.fillStyle = '#fbf7ea'
      c.fillText(names[style], 384, 250, 696)
      c.fillStyle = color
      c.font = 'bold 36px Arial'
      c.fillText('M M     •     0 4', 384, 338)
    })
  })
  patch(g, 'Plate', set, 1, 1, (u, v) => V(2.638, 0.285 + 0.172 * v, 0.177 - 0.354 * u))
  for (const s of [-1, 1]) for (const y of [0.307, 0.436]) stud(g, f, V(2.641, y, 0.155 * s), 0.006)
  return (style: Style) => {
    set.map = plates[style === 'plain' ? 0 : style === 'inferno' ? 1 : 2]
    set.needsUpdate = true
  }
}

type Outline = [number, number][]
function endPlate(
  g: T.Group,
  m: T.Material,
  points: Outline,
  z: number,
  thickness: number,
  bevel: number,
) {
  const section = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const geometry = new T.ExtrudeGeometry(section, {
    depth: thickness - 2 * bevel,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelThickness: bevel,
    bevelSize: bevel,
    steps: 1,
  })
  return add(g, 'Wing cheek', geometry, m, 0, 0, z - thickness * 0.5 + bevel)
}

type Aerofoil = {
  start: number
  end: number
  height: number
  half: number
  rise: number
  thickness: number
}

// Inverted cambered foil. Sample along a cosine distribution to keep the
// leading-edge radius smooth even when seen from the side at full zoom.
function blade(g: T.Group, f: Finish, paint: T.Material, form: Aerofoil, stripe: boolean) {
  const { start, end, height, half, rise, thickness } = form
  const section = (t: number, w: number, face: number) => {
    const x = mix(start, end, t) + 0.01 * w * w
    const camber = -0.021 * Math.sin(PI * t) + rise * t - 0.004 * w * w
    const y =
      height +
      camber +
      thickness * face * (0.94 - 0.65 * t) * Math.sqrt(4 * t * (1 - t)) +
      0.003 * face
    return V(x, y, w * half)
  }
  function surface(u: number, v: number, s: number) {
    return section(0.5 - 0.5 * Math.cos(PI * u), 2 * v - 1, s)
  }
  for (const s of [-1, 1]) {
    patch(
      g,
      'Inverted foil',
      s === 1 ? paint : f.accent,
      28,
      14,
      (u, v) => surface(u, v, s),
      s === 1,
    )
    patch(g, 'Wing tip', paint, 28, 2, (u, v) => surface(u, (s + 1) * 0.5, 2 * v - 1))
  }
  for (const u of [0, 1]) {
    patch(g, 'Foil seam', paint, 16, 2, (a, b) => surface(u, a, 2 * b - 1))
    sweep(g, 'Rolled edge', paint, 0.0034, (t) => surface(u, t, 0), 20)
  }
  if (stripe) {
    // Inlaid colour strips bend towards the tips.
    patch(
      g,
      'Wing stripe',
      f.orange,
      3,
      30,
      (u, v) => {
        const w = 2 * v - 1
        const t = 0.8 + 0.085 * u - 0.12 * w ** 6
        return section(t, w, 1).add(V(0, 0.0017, 0))
      },
      true,
    )
  }
}

function pin(g: T.Group, f: Finish, x: number, y: number, z: number, s: number, cover: boolean) {
  const assemble = (m: T.Material, r: number, d: number, offset: number, n: number) => {
    const pin = add(g, 'Hinge pin', new T.CylinderGeometry(r, r, d, n), m, x, y, s * (z + offset))
    pin.rotation.x = PI / 2
  }
  if (cover) {
    assemble(f.accent, 0.02, 0.004, 0.002, 24)
    assemble(f.chrome, 0.016, 0.004, 0.005, 24)
    assemble(f.dark, 0.007, 0.004, 0.006, 6)
  } else {
    assemble(f.accent, 0.013, 0.123, -0.025, 24)
  }
}

function stockWing(g: T.Group, panel: T.Group, f: Finish) {
  const x = 2.31,
    y = 1.333
  for (const s of [-1, 1]) {
    const z = 0.844
    const points: Outline = [
      [2.273, hoodY(2.273, z) - 0.013],
      [2.55, 1.008],
      [2.518, 1.339],
      [2.5, 1.351],
      [2.267, 1.35],
      [2.262, 1.336],
    ]
    endPlate(g, f.paint, points, s * z, 0.046, 0.009)
    // Bonded base and two flush anchors on each fin.
    box(g, f.dark, 'Fin foot', 2.387, 1.067, z * s, 0.251, 0.011, 0.065, 0.004).rotation.z = -0.122
    for (const [u, v] of [
      [2.3, 1.114],
      [2.505, 1.087],
    ])
      stud(g, f, V(u, v, 0.867 * s), 0.008, s)
    pin(g, f, x, y, 0.867, s, true)
    pin(g, f, x, y, 0.84, s, false)
  }
  blade(
    panel,
    f,
    f.paint,
    { start: 2.269, end: 2.52, height: y, half: 0.819, rise: 0.013, thickness: 0.033 },
    false,
  )
}

function dragWing(g: T.Group, panel: T.Group, f: Finish) {
  const x = 2.393,
    y = 1.163
  const half = 0.889
  for (const s of [-1, 1]) {
    const z = 0.601
    const bottom = hoodY(2.367, z)
    const { beam } = facets(g, s)
    box(
      g,
      f.accent,
      'Alloy drag mount',
      2.369,
      bottom + 0.004,
      z * s,
      0.21,
      0.027,
      0.086,
      0.011,
    ).rotation.z = -0.124
    beam(f.chrome, [2.305, bottom + 0.012, z], [x, y, z], 0.014)
    beam(f.chrome, [2.443, bottom - 0.005, z], [x, y, z], 0.014)
    beam(f.accent, [2.538, 0.93, z], [2.436, y - 0.017, z], 0.011)
    pin(g, f, x, y, z, s, true)
    pin(g, f, x, y, z, s, false)
    const pts: Outline = [
      [2.312, 1.151],
      [2.368, 1.11],
      [2.842, 1.156],
      [2.869, 1.199],
      [2.872, 1.33],
      [2.678, 1.31],
      [2.419, 1.214],
    ]
    endPlate(panel, f.paint, pts, half * s, 0.018, 0.003)
    const paint = facets(panel, s)
    paint.panel(f.dark, [
      [2.327, 1.153, half + 0.01],
      [2.843, 1.176, half + 0.01],
      [2.868, 1.286, half + 0.01],
      [2.648, 1.256, half + 0.01],
      [2.461, 1.201, half + 0.01],
    ])
    paint.panel(f.orange, [
      [2.531, 1.225, half + 0.012],
      [2.853, 1.28, half + 0.012],
      [2.858, 1.298, half + 0.012],
    ])
    for (const [a, b] of [
      [2.383, 1.157],
      [2.707, 1.195],
      [2.832, 1.226],
    ])
      stud(panel, f, V(a, b, (half + 0.012) * s), 0.007, s)
  }
  blade(
    panel,
    f,
    f.carbon,
    { start: 2.318, end: 2.846, height: y, half, rise: 0.072, thickness: 0.034 },
    true,
  )
  box(panel, f.accent, 'Gurney flap', 2.845, 1.244, 0, 0.016, 0.034, half * 1.996, 0.004)
}

function iceWing(g: T.Group, panel: T.Group, f: Finish) {
  const x = 2.31,
    y = 1.437
  for (const s of [-1, 1]) {
    const z = 0.825
    const frame: Outline = [
      [2.231, hoodY(2.231, z) - 0.013],
      [2.528, 1.009],
      [2.573, 1.341],
      [2.632, 1.455],
      [2.609, 1.493],
      [2.265, 1.476],
      [2.202, 1.402],
      [2.317, 1.244],
    ]
    endPlate(g, f.paint, frame, s * z, 0.037, 0.007)
    const edge = facets(g, s)
    edge.panel(f.accent, [
      [2.238, 1.39, 0.846],
      [2.35, 1.246, 0.846],
      [2.283, 1.105, 0.846],
      [2.479, 1.069, 0.846],
      [2.547, 1.349, 0.846],
      [2.585, 1.436, 0.846],
      [2.425, 1.396, 0.846],
    ])
    edge.panel(f.orange, [
      [2.348, 1.246, 0.848],
      [2.532, 1.324, 0.848],
      [2.555, 1.396, 0.848],
      [2.295, 1.323, 0.848],
    ])
    for (const [a, b] of [
      [2.341, 1.13],
      [2.46, 1.109],
      [2.41, 1.236],
      [2.516, 1.267],
    ])
      stud(g, f, V(a, b, 0.848 * s), 0.007, s)
    pin(g, f, x, y, 0.844, s, true)
    pin(g, f, x, y, 0.817, s, false)
  }
  blade(
    panel,
    f,
    f.accent,
    { start: 2.25, end: 2.605, height: y, half: 0.806, rise: 0.027, thickness: 0.036 },
    true,
  )
  blade(
    g,
    f,
    f.paint,
    { start: 2.317, end: 2.56, height: 1.235, half: 0.814, rise: 0.029, thickness: 0.023 },
    false,
  )
}

function wings(parent: T.Group, f: Finish) {
  const rules = {
    plain: { x: 2.31, y: 1.333, build: stockWing },
    inferno: { x: 2.393, y: 1.163, build: dragWing },
    glacier: { x: 2.31, y: 1.437, build: iceWing },
  }
  const wing = group(parent, 'Wing', true)
  const styles = (['plain', 'inferno', 'glacier'] as Style[]).map((style) => {
    const { build, x, y } = rules[style]
    const supports = group(parent, 'Wing mounts • ' + style, true)
    const blade = group(wing, 'Adjustable aerofoil • ' + style, true)
    blade.position.set(-x, -y, 0)
    build(supports, blade, f)
    return { style, supports, blade }
  })
  function setStyle(style: Style) {
    const { x, y } = rules[style]
    wing.position.set(x, y, 0)
    for (const item of styles) item.supports.visible = item.blade.visible = item.style === style
  }
  const raiseSpoiler = (t: number) => {
    wing.rotation.z = 0.28 * clamp(t)
  }
  return { raiseSpoiler, setStyle }
}

function dragPack(parent: T.Group, f: Finish) {
  const g = group(parent, 'Drag • braking parachute', true)
  const cloth = material('parachute cover', 0x191b20, 0.052, 0.73)
  const orange = material('safety tag', 0xf42618, 0.09, 0.46)
  box(g, f.accent, 'Pack cradle', 2.666, 0.964, 0, 0.038, 0.232, 0.302, 0.013)
  for (const s of [-1, 1]) {
    const { beam } = facets(g, s)
    beam(f.accent, [2.506, 0.825, 0.204], [2.663, 0.92, 0.104], 0.013)
    beam(f.chrome, [2.494, 0.986, 0.144], [2.665, 1.023, 0.103], 0.012)
  }
  box(g, cloth, 'Parachute • bag', 2.747, 0.958, 0, 0.158, 0.236, 0.284, 0.045)
  box(g, f.dark, 'Seam', 2.799, 0.958, 0, 0.053, 0.205, 0.247, 0.021)
  for (const s of [-1, 1]) {
    box(g, f.orange, 'Harness strap', 2.748, 0.958, 0.083 * s, 0.167, 0.25, 0.027, 0.013)
    box(g, f.accent, 'Buckle', 2.835, 0.957, 0.083 * s, 0.011, 0.048, 0.038, 0.004)
    for (const t of [-1, 1]) {
      const cord = [
        V(2.822, 0.958 + t * 0.084, 0.104 * s),
        V(2.84, 0.958 + 0.044 * t, 0.059 * s),
        V(2.851, 0.958, 0),
      ]
      trace(g, 'Release loop', f.dark, 0.006, cord, 6, false, 7)
    }
  }
  const pin = add(g, 'Ripcord', new T.TorusGeometry(0.024, 0.003, 7, 23), f.chrome, 2.855, 0.962, 0)
  pin.rotation.y = PI / 2
  const ribbon = label('Pull tab', 384, 94, (c) => {
    c.fillStyle = '#f1311f'
    c.fillRect(0, 0, 384, 94)
    c.textAlign = 'center'
    c.font = 'bold 52px Arial'
    c.fillStyle = '#fff6e1'
    c.fillText('P U L L', 192, 65)
  })
  patch(g, 'Release tab', ribbon, 12, 1, (u, v) =>
    V(
      2.862 + 0.008 * Math.sin(u * PI),
      0.959 - 0.115 * u - 0.016 * v,
      0.014 - 0.046 * u - 0.027 * v,
    ),
  )
  box(g, orange, 'Toggle', 2.859, 0.956, 0, 0.009, 0.014, 0.033)
  return g
}

function rallyPack(parent: T.Group, f: Finish) {
  const g = group(parent, 'Rally • mudflaps & tow eye', true)
  const flaps = material('rally mudflaps', 0x153766, 0.045, 0.632)
  const markings = label('Mudflap print', 384, 98, (c) => {
    c.textAlign = 'center'
    c.fillStyle = '#8deaff'
    c.font = 'italic 900 84px Arial'
    c.fillText('RIVITED', 192, 82, 365)
  })
  for (const s of [-1, 1]) {
    const plate = (u: number, v: number) =>
      V(2.192 + 0.038 * (1 - v) ** 2 + 0.012 * u * u, 0.054 + 0.17 * v, 0.858 * s - 0.176 * u)
    patch(g, 'Polymer flap', flaps, 8, 11, (u, v) => plate(2 * u - 1, v))
    patch(g, 'Flap mark', markings, 9, 5, (u, v) =>
      plate((u - 0.5) * 1.43, 0.12 + 0.316 * v).add(V(0.002, 0, 0)),
    )
    box(g, f.accent, 'Flap mount', 2.202, 0.201, 0.858 * s, 0.016, 0.038, 0.354, 0.005)
    for (const k of [-1, 0, 1]) stud(g, f, V(2.211, 0.201, 0.858 * s + 0.131 * k), 0.007)
  }
  box(g, f.accent, 'Tow bracket', 2.615, 0.487, -0.512, 0.103, 0.054, 0.119)
  const eye = add(
    g,
    'Tow eye',
    new T.TorusGeometry(0.049, 0.01, 8, 26),
    f.orange,
    2.674,
    0.427,
    -0.512,
  )
  eye.rotation.y = PI * 0.5
  return g
}

export function createTail(body: T.Group, f: Finish) {
  const g = group(body, 'Rivited • tail')
  quarter(g, f)
  const lights = lamps(g, f)
  const wing = wings(g, f)
  const skins = [bumper(g, f), exhaust(g, f), valance(g, f), wing.setStyle]
  const parachute = dragPack(g, f),
    flaps = rallyPack(g, f)
  let selected: Style = 'plain',
    enabled = true
  function setKit(on: boolean) {
    enabled = on
    parachute.visible = enabled && selected === 'inferno'
    flaps.visible = enabled && selected === 'glacier'
  }
  function setStyle(style: Style) {
    selected = style
    for (const apply of skins) apply(style)
    setKit(enabled)
  }
  setStyle('plain')
  lights(false, false, false, false)
  return { lights, setStyle, setKit, raiseSpoiler: wing.raiseSpoiler }
}
