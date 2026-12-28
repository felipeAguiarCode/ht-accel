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
  spline,
  tex,
  haloTexture,
  type Finish,
} from './geometry'
import { group, facets, label } from './surfaces'
import { hoodY, belt, breadth, shoulder } from './profile'
import type { Style } from './car'

const SEAM = 2.355
const base = 0.226
const ledge = 1.048

// A small step separates the recessed gate from the wraparound bumper.
const offsets = [
  [0.226, 2.469],
  [0.306, 2.482],
  [0.43, 2.536],
  [0.586, 2.585],
  [0.609, 2.59],
  [0.626, 2.565],
  [0.649, 2.537],
  [0.687, 2.536],
  [1.012, 2.535],
  [1.104, 2.525],
]
const at = (y: number, z: number, dx = 0) => V(spline(offsets, y) - 0.026 * z * z + dx, y, z)

function material(name: string, col: number, metal: number, rough: number) {
  const m = mat(col, metal, rough)
  m.name = 'Bassline • ' + name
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
  patch(g, 'Rear panel', f.paint, 72, 48, (u, v) =>
    facet(mix(base, ledge, u), mix(-0.925, 0.925, v)),
  )
  for (const s of [-1, 1]) {
    const side = (u: number, v: number) => {
      const y = mix(base, belt(SEAM) - 0.046, v)
      return corner(V(SEAM, y, s * breadth(SEAM, y)), facet(mix(base, ledge, v), 0.925 * s), u)
    }
    patch(g, 'Quarter return', f.paint, 18, 72, side, s < 0)
    const edge = (v: number) =>
      facet(ledge + 0.041 * Math.cos(PI * 0.5 * v), s * (0.89 + 0.035 * Math.sin(PI * 0.5 * v)))
    patch(
      g,
      'Trunk corner',
      f.paint,
      14,
      9,
      (u, v) => corner(shoulder(SEAM, v, s), edge(v), u),
      s > 0,
    )
    patch(
      g,
      'Corner infill',
      f.paint,
      3,
      9,
      (u, v) => facet(mix(ledge, edge(v).y, u), edge(v).z),
      s < 0,
    )
    patch(g, 'Apron return', f.dark, 14, 2, (u, v) => side(u, 0).lerp(V(SEAM, base, 0.925 * s), v))
  }
  const top = (v: number) => facet(1.089 + 0.006 * (1 - v * v), 0.89 * v)
  patch(
    g,
    'Deck return',
    f.paint,
    14,
    90,
    (u, v) => {
      const z = (2 * v - 1) * 0.91
      return corner(V(SEAM, hoodY(SEAM, z), z), top(2 * v - 1), u)
    },
    true,
  )
  patch(g, 'Face crown', f.paint, 3, 90, (u, v) =>
    facet(mix(ledge, top(2 * v - 1).y, u), top(2 * v - 1).z),
  )
  patch(g, 'Apron floor', f.dark, 2, 48, (u, v) => {
    const z = mix(-0.925, 0.925, v)
    return V(SEAM, base, z).lerp(facet(base, z), u)
  })
  for (const s of [-1, 1]) {
    const z = s * 0.637
    const gate = (v: number) => at(mix(0.651, top(z / 0.89).y, v), s * (0.619 + 0.018 * v), 0.001)
    sweep(g, 'Tailgate gap', f.seal, 0.0035, gate, 26)
    sweep(
      g,
      'Tailgate gap',
      f.seal,
      0.0035,
      (u) => corner(V(SEAM, hoodY(SEAM, z) + 0.0008, z), gate(1), u),
      15,
    )
  }
  sweep(g, 'Tailgate gap', f.seal, 0.0037, (t) => at(0.653, mix(-0.619, 0.619, t), 0.003), 40)
  const sign = label('Bassline • cast emblem', 1024, 160, (c) => {
    c.fillStyle = '#f1f2f5'
    c.textAlign = 'center'
    c.font = 'italic 900 140px Arial'
    c.fillText('B A S S L I N E', 512, 130, 996)
  })
  sign.metalness = 0.65
  const shadow = sign.clone()
  shadow.name = 'Cast emblem • gasket'
  shadow.color.setHex(0x111216)
  patch(g, 'Signature shadow', shadow, 21, 3, (u, v) =>
    at(0.982 + 0.063 * v, 0.232 - 0.464 * u, 0.0025),
  )
  patch(g, 'Signature', sign, 21, 3, (u, v) => at(0.985 + 0.063 * v, 0.234 - 0.464 * u, 0.0045))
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
  const g = group(root, 'Bassline • lamp assemblies')
  const red = reflector(true),
    clear = reflector(false)
  const housing = material('lamp piano black', 0x0e101a, 0.59, 0.188)
  const rim = material('lens bead', 0x9da1a9, 0.89, 0.217)
  const running = material('light guide', 0xa70608, 0.183, 0.201)
  running.emissive.setHex(0xff0704)
  const glow = new T.MeshBasicMaterial({
    map: haloTexture(),
    color: 0xff0e0a,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  glow.name = 'Bassline • brake glow'
  for (const s of [-1, 1]) {
    // Three optical elements share one slightly canted, piano-black surround.
    const panel = group(g, 'Rear light housing')
    panel.position.copy(at(0.859, 0.789 * s, -0.001))
    panel.rotation.y = s * 0.038
    panel.rotation.z = 0.032
    box(panel, f.seal, 'Weatherstrip', -0.004, 0, 0, 0.025, 0.392, 0.269, 0.012)
    box(panel, housing, 'Bezel', 0.004, 0, 0, 0.021, 0.378, 0.256, 0.009)
    for (const y of [-0.172, 0.172])
      for (const z of [-0.109, 0.109]) stud(panel, f, V(0.015, y, z), 0.004)
    for (const [i, [y, z, r]] of [
      [0.063, 0, 0.106],
      [-0.109, 0.053, 0.057],
      [-0.125, -0.065, 0.034],
    ].entries()) {
      const circular = (u: number, t: number, x: number) =>
        V(x, y + t * r * Math.cos(2 * PI * u), s * z + t * r * Math.sin(2 * PI * u))
      const lit = i === 0
      sweep(panel, 'Polished bezel', rim, 0.0032, (u) => circular(u, 1, 0.016), 45)
      sweep(panel, 'Lens shadow', f.seal, 0.004, (u) => circular(u, 0.933, 0.019), 43)
      sweep(
        panel,
        'Taillight ring',
        lit ? running : rim,
        lit ? 0.005 : 0.0025,
        (u) => circular(u, 0.85, 0.022),
        45,
      )
      const glass = patch(panel, 'Lens', lit || i === 2 ? red : clear, 7, 44, (u, v) =>
        circular(v, 0.867 * u, 0.021 + 0.015 * (1 - u * u)),
      )
      const uv = glass.geometry.getAttribute('uv')
      for (let j = 0; j < uv.count; j++) {
        const q = uv.getX(j) * 0.5,
          t = 2 * PI * uv.getY(j)
        uv.setXY(j, 0.5 - q * Math.sin(t), 0.5 + q * Math.cos(t))
      }
      if (lit) {
        patch(panel, 'Brake glow', glow, 5, 5, (u, v) =>
          V(0.045, y + 0.485 * (v - 0.5), 0.485 * (0.5 - u)),
        )
        for (let k = 0; k < 18; k++) {
          const pt = circular(k / 18, 0.64, 0.029)
          const lens = add(
            panel,
            'LED',
            new T.CylinderGeometry(0.005, 0.006, 0.003, 8),
            running,
            ...pt.toArray(),
          )
          lens.rotation.z = PI / 2
        }
      }
    }
  }
  box(g, f.dark, 'High mount stop light', 2.532, 1.067, 0, 0.017, 0.022, 0.335, 0.007)
  box(g, running, 'Stop strip', 2.54, 1.067, 0, 0.008, 0.009, 0.317, 0.003)
  return (low: boolean, brake: boolean, high: boolean, park: boolean) => {
    const on = low || high || park
    red.emissiveIntensity = brake ? 1.77 : on ? 0.421 : 0.098
    running.emissiveIntensity = brake ? 2.32 : on ? 0.93 : 0.15
    glow.visible = brake || on
    glow.opacity = brake ? 0.78 : on ? 0.24 : 0
  }
}
function plate(g: T.Group, f: Finish) {
  const m = material('vanity plate', 0xffffff, 0.19, 0.353)
  const names = { plain: 'SHIRAKO', pulse: 'PULSE', apex: 'APEX' }
  const plates = (['plain', 'pulse', 'apex'] as Style[]).map((style) => {
    const accent = { plain: '#72baff', pulse: '#4bf7ff', apex: '#ff7d27' }[style]
    return tex(792, 324, (c) => {
      c.fillStyle = '#10141e'
      c.fillRect(0, 0, 792, 324)
      c.textAlign = 'center'
      c.fillStyle = accent
      c.font = 'italic 900 43px Arial'
      c.fillText('T E K U', 396, 52)
      c.font = '900 170px Arial'
      c.fillStyle = '#fff'
      c.fillText(names[style], 396, 225, 734)
      c.fillStyle = accent
      c.font = 'bold 35px Arial'
      c.fillText('T O K Y O    •    0 9', 396, 294)
    })
  })
  box(g, f.seal, 'Plate recess', 2.541, 0.768, 0, 0.038, 0.211, 0.55, 0.017)
  box(g, f.chrome, 'Plate rim', 2.561, 0.768, 0, 0.008, 0.178, 0.433, 0.004)
  patch(g, 'Registration', m, 1, 1, (u, v) => V(2.566, 0.685 + 0.166 * v, 0.21 - 0.42 * u))
  for (const x of [-0.18, 0.18]) for (const y of [0.699, 0.839]) stud(g, f, V(2.568, y, x), 0.005)
  for (const z of [-0.22, 0.22])
    box(g, f.dark, 'Number plate light', 2.561, 0.859, z, 0.035, 0.016, 0.067, 0.006)
  return (style: Style) => {
    m.map = plates[style === 'plain' ? 0 : style === 'pulse' ? 1 : 2]
    m.needsUpdate = true
  }
}

function outlets(g: T.Group, f: Finish) {
  const sleeve = material('burnished titanium', 0xcad3db, 0.924, 0.207)
  const heat = material('heat tint', 0x807575, 0.882, 0.281)
  const bore = material('fire sleeve', 0x282931, 0.736, 0.364)
  const soot = material('carbon deposits', 0x020204, 0.021, 0.89)
  // Soft rectangular cross-sections with a raked opening, folded lip and black bore.
  const rounded = (t: number) => Math.sign(t) * Math.abs(t) ** 0.342
  const stages: [number, number, T.Material][] = [
    [2.354, 1.075, bore],
    [2.562, 1.075, f.seal],
    [2.582, 1.06, bore],
    [2.589, 1.023, bore],
    [2.59, 0.986, sleeve],
    [2.606, 0.986, heat],
    [2.651, 0.981, sleeve],
    [2.658, 0.954, sleeve],
    [2.658, 0.867, sleeve],
    [2.65, 0.846, bore],
    [2.618, 0.84, bore],
    [2.591, 0.836, soot],
    [2.589, 0.001, soot],
  ]
  box(g, f.dark, 'Pressure tray', 2.359, 0.211, 0, 0.504, 0.043, 1.78, 0.015).rotation.z = 0.053
  patch(g, 'Lower diffuser surround', f.dark, 52, 17, (u, v) => {
    const z = mix(-0.87, 0.87, u)
    const y = mix(0.221, 0.397 + 0.013 * Math.cos(z * PI), v)
    return at(y, z, 0.004)
  })
  for (const s of [-1, 1]) {
    for (let i = 1; i < stages.length; i++) {
      const [x0, r0] = stages[i - 1],
        [x1, r1, m] = stages[i]
      patch(g, 'Outlet profile', m, 44, 1, (u, v) => {
        const r = mix(r0, r1, v),
          ty = rounded(Math.sin(2 * PI * u)),
          tz = rounded(Math.cos(2 * PI * u))
        return V(
          mix(x0, x1, v) + 0.017 * ty - 0.014 * tz,
          0.301 + ty * r * 0.089,
          s * (0.532 + r * tz * (0.168 + 0.01 * ty)),
        )
      })
    }
    box(g, f.dark, 'Rear reflector bezel', 2.537, 0.467, s * 0.753, 0.019, 0.027, 0.187, 0.007)
    const red = material('reflector', 0xda0911, 0.145, 0.192)
    box(g, red, 'Rear reflector', 2.548, 0.468, s * 0.754, 0.009, 0.016, 0.172, 0.004)
  }
  return (style: Style) => {
    heat.color.setHex(style === 'plain' ? 0x726779 : style === 'pulse' ? 0x4745ae : 0x95715d)
  }
}

function lightbar(root: T.Group, f: Finish) {
  const g = group(root, 'Pulse • equalizer', true)
  const blue = material('cyan diode', 0x27dcea, 0.183, 0.227)
  const pink = material('pink diode', 0xf042bc, 0.187, 0.216)
  blue.emissive.setHex(0x04dcee)
  pink.emissive.setHex(0xf506a9)
  const bars: T.Mesh[] = []
  box(g, f.dark, 'Spectrum lens', 2.536, 0.927, 0, 0.03, 0.085, 1.193, 0.011)
  box(g, f.seal, 'LED matrix', 2.551, 0.928, 0, 0.004, 0.073, 1.171, 0.002)
  for (let k = 0; k < 29; k++) {
    const s = (k - 14) / 14
    const bar = box(
      g,
      Math.abs(s) < 0.46 ? blue : pink,
      'Frequency ' + k,
      2.555,
      0.907,
      0.557 * s,
      0.006,
      0.061,
      0.03,
      0,
    )
    bars.push(bar)
  }
  patch(g, 'Bumper light gasket', f.dark, 8, 32, (u, v) =>
    at(mix(0.575, 0.598, u), mix(-0.876, 0.876, v), 0.0028),
  )
  patch(g, 'Bumper light pipe', blue, 5, 32, (u, v) =>
    at(mix(0.58, 0.593, u), mix(-0.723, 0.723, v), 0.0054),
  )
  for (const s of [1, -1]) {
    patch(
      g,
      'Bumper light end',
      pink,
      5,
      6,
      (u, v) => at(mix(0.58, 0.593, u), s * mix(0.731, 0.869, v), 0.0054),
      s < 0,
    )
  }
  return {
    g,
    setBass(level: number) {
      const t = clamp(level)
      blue.emissiveIntensity = 0.713 + t * 1.42
      pink.emissiveIntensity = 0.817 + t * 1.56
      bars.forEach((bar, i) => {
        const u = Math.abs(i - 14) / 14
        const amount =
          0.2 +
          (1 - u) * (0.18 + 0.115 * Math.sin(i * 1.72)) +
          (0.105 + t * 0.562) * (0.592 + 0.4 * Math.sin(i * 2.04 + 3 * t))
        bar.scale.y = clamp(amount, 0.065, 1)
        bar.position.y = 0.895 + 0.0305 * bar.scale.y
      })
    },
  }
}
function raceKit(root: T.Group, f: Finish) {
  const g = group(root, 'Apex • diffuser', true)
  box(g, f.carbon, 'Apron', 2.418, 0.187, 0, 0.465, 0.041, 1.819, 0.011).rotation.z = 0.105
  for (const s of [-1, 1]) {
    for (const z of [0.119, 0.277, 0.757, 0.856]) {
      box(g, f.carbon, 'Strake', 2.44, 0.168, s * z, 0.405, 0.108, 0.013, 0.005).rotation.z = 0.099
      box(g, f.orange, 'Accent', 2.641, 0.188, s * z, 0.009, 0.086, 0.014, 0.003).rotation.z = 0.099
    }
    const { panel, beam } = facets(g, s)
    panel(f.carbon, [
      [2.272, 0.177, 0.9],
      [2.597, 0.192, 0.913],
      [2.661, 0.363, 0.929],
      [2.52, 0.329, 0.934],
      [2.359, 0.291, 0.906],
    ])
    beam(f.orange, [2.597, 0.193, 0.918], [2.66, 0.363, 0.936], 0.005)
    for (const d of [0, 0.072]) {
      panel(f.carbon, [
        [2.363, 0.365 + d, 0.977],
        [2.482, 0.39 + d, 0.925],
        [2.593, 0.398 + d, 0.999],
        [2.38, 0.381 + d, 1.052],
      ])
      beam(f.accent, [2.377, 0.38 + d, 1.051], [2.588, 0.398 + d, 0.995], 0.006)
    }
  }
  return g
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
  const x = 2.386,
    y = 1.364,
    z = 0.729
  for (const s of [-1, 1]) {
    // The foot flares into the trailing sail in one broad sweep.
    const sail: Outline = [
      [2.208, 1.124],
      [2.41, 1.11],
      [2.45, 1.188],
      [2.603, 1.229],
      [2.69, 1.411],
      [2.672, 1.433],
      [2.38, 1.402],
      [2.334, 1.386],
      [2.21, 1.153],
    ]
    endPlate(g, f.paint, sail, z * s, 0.061, 0.011)
    box(g, f.dark, 'Fin pad', 2.316, 1.124, z * s, 0.222, 0.008, 0.083, 0.004).rotation.z = -0.051
    pin(g, f, x, y, z + 0.031, s, true)
    pin(g, f, x, y, z, s, false)
    for (const xx of [2.251, 2.38]) stud(g, f, V(xx, 1.148, (z + 0.031) * s), 0.007, s)
  }
  blade(
    panel,
    f,
    f.paint,
    { start: 2.328, end: 2.621, height: y, half: 0.699, rise: 0.028, thickness: 0.044 },
    false,
  )
}
function pulseWing(g: T.Group, panel: T.Group, f: Finish) {
  const x = 2.408,
    y = 1.318
  const glow = material('aero light', 0x62e9ff, 0.164, 0.196)
  glow.emissive.setHex(0x17cfff)
  glow.emissiveIntensity = 1.09
  for (const s of [-1, 1]) {
    const z = 0.529
    const { beam } = facets(g, s)
    const points: Outline = [
      [2.228, 1.126],
      [2.386, 1.11],
      [2.481, 1.287],
      [2.461, 1.318],
      [2.387, 1.312],
    ]
    endPlate(g, f.accent, points, z * s, 0.041, 0.006)
    box(
      g,
      f.dark,
      'Light bridge foot',
      2.306,
      1.125,
      z * s,
      0.185,
      0.009,
      0.067,
      0.004,
    ).rotation.z = -0.06
    pin(g, f, x, y, z + 0.021, s, true)
    pin(g, f, x, y, z, s, false)
    beam(glow, [2.281, 1.151, z + 0.022], [2.396, 1.274, z + 0.022], 0.006)
    const fin: Outline = [
      [2.297, 1.312],
      [2.389, 1.271],
      [2.628, 1.239],
      [2.64, 1.27],
      [2.651, 1.373],
      [2.462, 1.364],
    ]
    endPlate(panel, f.paint, fin, s * 0.847, 0.026, 0.004)
    const edge = facets(panel, s)
    edge.panel(f.accent, [
      [2.348, 1.314, 0.862],
      [2.611, 1.26, 0.862],
      [2.632, 1.348, 0.862],
      [2.455, 1.341, 0.862],
    ])
    edge.beam(glow, [2.441, 1.31, 0.865], [2.647, 1.334, 0.865], 0.005)
  }
  blade(
    panel,
    f,
    f.accent,
    { start: 2.302, end: 2.633, height: y, half: 0.839, rise: 0.028, thickness: 0.031 },
    false,
  )
  box(panel, glow, 'End-to-end light pipe', 2.634, 1.346, 0, 0.009, 0.008, 1.688, 0.003)
}
function raceWing(g: T.Group, panel: T.Group, f: Finish) {
  const x = 2.413,
    y = 1.445
  for (const s of [-1, 1]) {
    const z = 0.537
    const { beam } = facets(g, s)
    const bracket: Outline = [
      [2.222, 1.126],
      [2.323, 1.117],
      [2.43, 1.334],
      [2.448, 1.442],
      [2.416, 1.462],
      [2.375, 1.438],
      [2.361, 1.342],
    ]
    endPlate(g, f.dark, bracket, z * s, 0.022, 0.004)
    box(g, f.accent, 'Upright foot', 2.303, 1.126, z * s, 0.196, 0.018, 0.085, 0.008).rotation.z =
      -0.055
    pin(g, f, x, y, z + 0.014, s, true)
    pin(g, f, x, y, z, s, false)
    beam(f.chrome, [2.381, 1.145, z], [2.401, 1.39, z], 0.011)
    beam(f.accent, [2.244, 1.135, z], [2.43, 1.433, z], 0.009)
    const fin: Outline = [
      [2.285, 1.411],
      [2.329, 1.37],
      [2.649, 1.378],
      [2.69, 1.444],
      [2.691, 1.526],
      [2.48, 1.509],
      [2.331, 1.451],
    ]
    endPlate(panel, f.carbon, fin, s * 0.963, 0.021, 0.004)
    const edge = facets(panel, s)
    edge.panel(f.accent, [
      [2.298, 1.416, 0.976],
      [2.627, 1.393, 0.976],
      [2.681, 1.476, 0.976],
      [2.443, 1.462, 0.976],
    ])
    edge.panel(f.orange, [
      [2.331, 1.423, 0.978],
      [2.568, 1.456, 0.978],
      [2.494, 1.416, 0.978],
      [2.668, 1.49, 0.978],
      [2.52, 1.465, 0.978],
    ])
    for (const [a, b] of [
      [2.324, 1.411],
      [2.601, 1.425],
      [2.661, 1.495],
    ])
      stud(panel, f, V(a, b, 0.978 * s), 0.007, s)
  }
  blade(
    panel,
    f,
    f.carbon,
    { start: 2.303, end: 2.648, height: y, half: 0.954, rise: 0.044, thickness: 0.039 },
    true,
  )
  box(panel, f.accent, 'Gurney flap', 2.647, 1.499, 0, 0.016, 0.037, 1.91, 0.005)
}
function wings(parent: T.Group, f: Finish) {
  const rules = {
    plain: { x: 2.386, y: 1.364, build: stockWing },
    pulse: { x: 2.408, y: 1.318, build: pulseWing },
    apex: { x: 2.413, y: 1.445, build: raceWing },
  }
  const wing = group(parent, 'Wing', true)
  const styles = (['plain', 'pulse', 'apex'] as Style[]).map((style) => {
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

export function createTail(body: T.Group, f: Finish) {
  const g = group(body, 'Bassline • tail')
  quarter(g, f)
  const lights = lamps(g, f)
  const wing = wings(g, f)
  const skins = [wing.setStyle, plate(g, f), outlets(g, f)]
  const pulse = lightbar(g, f),
    apex = raceKit(g, f)
  let active: Style = 'plain',
    kit = true
  function setKit(on: boolean) {
    kit = on
    pulse.g.visible = on && active === 'pulse'
    apex.visible = on && active === 'apex'
  }
  function setStyle(style: Style) {
    active = style
    for (const apply of skins) apply(style)
    setKit(kit)
  }
  setStyle('plain')
  pulse.setBass(0)
  lights(false, false, false, false)
  return { setStyle, setKit, lights, raiseSpoiler: wing.raiseSpoiler, setBass: pulse.setBass }
}
