import * as T from 'three'
import {
  type Finish,
  V,
  PI,
  mix,
  patch,
  mat,
  tex,
  sweep,
  spline,
  smooth,
  haloTexture,
} from './geometry'
import { group, facets, type Field } from './surfaces'
import { belt, breadth, hoodY, shoulder } from './profile'
import type { Style } from './car'

type Line = (u: number) => T.Vector3
const JOIN = -2.205
const FLOOR = 0.179
const TOP = 0.875
const CORNER = TOP - 0.046
// Bumper waterlines, measured at the center. The last column is the half-width
// at the bend where the fascia rolls back towards each front wheel.
const sections = [
  [0.179, -2.487, 0.904],
  [0.23, -2.505, 0.924],
  [0.366, -2.551, 0.946],
  [0.426, -2.558, 0.951],
  [0.468, -2.547, 0.947],
  [0.512, -2.504, 0.94],
  [0.56, -2.486, 0.935],
  [0.724, -2.445, 0.92],
  [0.829, -2.407, 0.915],
  [0.875, -2.379, 0.888],
]
const width = (h: number) => spline(sections, h, 2)
function surface(z: number, h: number, s: number, offset = 0) {
  const a = z / 0.932
  const x = spline(sections, h) + a * a * (0.061 + 0.019 * smooth(0.529, 0.384, h)) + 0.017 * a ** 8
  const y =
    h - 0.014 * a * a * smooth(0.55, 0.875, h) + 0.013 * (1 - a * a) * smooth(0.399, 0.179, h)
  return V(x + offset, y, z * s)
}
function grille() {
  const tile = tex(512, 256, (c) => {
    c.fillStyle = '#06080b'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i <= 12; i++)
      for (let j = -1; j < 6; j++) {
        const x = j * 128 + 64 * (i % 2),
          y = (i * 64) / 3
        const g = c.createLinearGradient(x, y - 22, x, y + 22)
        g.addColorStop(0, '#27292c')
        g.addColorStop(0.51, '#474b52')
        g.addColorStop(0.9, '#888c94')
        g.addColorStop(1, '#464d56')
        c.beginPath()
        for (let k = 0; k < 6; k++) {
          const a = (k * PI) / 3
          c.lineTo(x + 42.67 * Math.cos(a), y + 24.63 * Math.sin(a))
        }
        c.closePath()
        c.strokeStyle = g
        c.lineWidth = 7.5
        c.stroke()
        c.strokeStyle = '#22252b'
        c.lineWidth = 2
        c.stroke()
      }
  })
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  const mesh = mat(0xd8dce1, 0.59, 0.43)
  mesh.name = 'Bassline • diamond screen'
  mesh.map = tile
  return mesh
}
function led(name: string, hue: number, base = 0xc8d5e2) {
  const m = mat(base, 0.36, 0.237)
  m.emissive.setHex(hue)
  m.emissiveIntensity = 0
  m.name = name
  return m
}
function optics() {
  const drl = led('Bassline • LED guide', 0xc5f3ff)
  const beam = led('Bassline • low beam', 0xf2faff)
  const highBeam = led('Bassline • high beam', 0xfff9e1)
  const amber = led('Bassline • amber marker', 0xff6b09, 0xec8419)
  const flood = haloTexture()
  const glows: T.Sprite[] = []
  const optic = mat(0x9bb4d5, 0.52, 0.143)
  optic.transparent = true
  optic.opacity = 0.158
  optic.depthWrite = false
  optic.name = 'Bassline • crystal covers'
  const aluminum = mat(0xb6c8de, 0.87, 0.218)
  aluminum.name = 'Headlamp reflectors'
  const gasket = mat(0x12171e, 0.43, 0.34)
  gasket.name = 'Headlamp gaskets'
  function lamps(g: T.Group, s: number, shape: Field) {
    // Every lamp uses the same skewed quadrilateral as the opening. The back
    // surface is recessed, with a translucent shell just above the blades.
    const aperture = (u: number, v: number, k = 0) => shape(u, v).add(V(k, 0, 0))
    patch(g, 'Headlamp housing', gasket, 10, 8, (u, v) => aperture(u, v, 0.05), s < 0)
    for (const boundary of [
      (t: number) => shape(0, t),
      (t: number) => shape(1, t),
      (t: number) => shape(t, 0),
      (t: number) => shape(t, 1),
    ]) {
      patch(g, 'Optic return', aluminum, 12, 1, (u, v) => boundary(u).add(V(0.051 * v, 0, 0)))
      sweep(g, 'Weatherstrip', gasket, 0.006, boundary, 15)
      sweep(g, 'Lamp trim', aluminum, 0.0029, (u) => boundary(u).add(V(-0.003, 0, 0)), 14)
    }
    for (let j = 0; j < 3; j++) {
      const src = [highBeam, beam, drl][j]
      const y = (j + 0.5) / 3
      const z = (u: number) => mix(0.042, 0.907, u)
      const bar = (u: number, v: number, k = 0) => aperture(z(u), y + 0.254 * (v - 0.5), 0.015 + k)
      patch(
        g,
        'Reflector blade',
        aluminum,
        30,
        6,
        (u, v) => {
          const depth = 0.022 * Math.sin(PI * v) * (0.925 - 0.075 * Math.cos(PI * 12 * u))
          return bar(u, v, depth)
        },
        s < 0,
      )
      for (let i = 0; i < 6; i++) {
        patch(
          g,
          'Projector element',
          src,
          5,
          4,
          (u, v) => {
            const q = (i + mix(0.067, 0.933, u)) / 6
            return bar(q, 0.21 + 0.58 * v, 0.001 - 0.011 * Math.sin(PI * u) * Math.sin(PI * v))
          },
          s < 0,
        )
      }
      const strip = (t: number) => bar(t, 0.102, -0.009)
      sweep(g, 'Light pipe', src, 0.0058, strip, 10)
      sweep(g, 'Polished vane', aluminum, 0.0036, (t) => bar(t, 0.947, -0.006), 9)
    }
    for (const u of [0.939, 0.972])
      sweep(g, 'Turn indicator', amber, 0.003, (t) => aperture(u, mix(0.102, 0.897, t), 0.008), 7)
    const shield = patch(
      g,
      'Lamp lens',
      optic,
      16,
      14,
      (u, v) => aperture(u, v, -0.002 - 0.011 * Math.sin(u * PI) * Math.sin(v * PI)),
      s < 0,
    )
    shield.renderOrder = 4
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: flood,
        color: 0xc8eaff,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    glow.userData.dynamic = true
    glow.position.copy(aperture(0.5, 0.51, -0.035))
    glow.scale.set(0.664, 0.459, 1)
    glows.push(glow)
    g.add(glow)
  }
  function lights(low: boolean, _brake: boolean, high: boolean, park: boolean) {
    drl.emissiveIntensity = low || high ? 1.8 : park ? 1 : 0
    beam.emissiveIntensity = high ? 4.8 : low ? 3.2 : 0
    highBeam.emissiveIntensity = high ? 5.4 : low ? 0.175 : 0
    amber.emissiveIntensity = park || low || high ? 0.9 : 0
    for (const glow of glows) {
      glow.visible = low || high || park
      glow.material.opacity = high ? 0.96 : low ? 0.691 : 0.18
    }
  }
  return { lamps, lights }
}

export function createNose(body: T.Group, f: Finish) {
  const spectrum = group(body, 'Pulse • spectrum', true)
  const aero = group(body, 'Apex • front splitter', true)
  const { lights, lamps } = optics()
  const screen = grille()
  const metal = mat(0x707886, 0.86, 0.24)
  metal.name = 'Satin gunmetal • inlet'
  const trim = mat(0x171921, 0.546, 0.239)
  trim.name = 'Black chrome • surround'
  const frost = mat(0xc4c7ce, 0.863, 0.244)
  frost.name = 'Intake rib • brushed aluminium'
  const magenta = led('Pulse • fuchsia light bars', 0xfd1469, 0xff267b)
  const blue = led('Pulse • cyan light bars', 0x03d9ff, 0x19f0ff)
  const levels = Array.from({ length: 6 }, (_, i) => {
    const m = (i < 3 ? blue : magenta).clone()
    m.color.multiplyScalar(0.42)
    m.name = 'Pulse • meter ' + (i + 1)
    return m
  })
  for (const s of [-1, 1]) {
    const sheet = (m: T.Material, fn: Field, n = 20, k = 6, label = 'Fascia') =>
      patch(body, label, m, n, k, fn, s < 0)
    const foil = (m: T.Material, a: Line, b: Line, n = 24) =>
      sheet(m, (u, v) => a(u).lerp(b(u), v), n, 2, 'Turned edge')
    const face = (z: number, y: number, d = 0) => surface(z, y, s, d)
    const outer = (y: number) => face(width(y), y)
    // Finish the side and hood lofts at the exact waterlines of the body. The
    // first and last derivatives are matched at the upper shoulder junction.
    const blend = (p: T.Vector3, back: (x: number) => T.Vector3, u: number, round = 0) => {
      const b = back(JOIN)
      const dx = JOIN - p.x
      const slope = back(JOIN + 0.002)
        .sub(b)
        .multiplyScalar(dx / 0.002)
      const delta = b.clone().sub(p).sub(slope)
      const pt = p.lerp(b, u).addScaledVector(delta, u * u * (1 - u))
      pt.x += round * 0.046 * u * (1 - u) * (2 * u - 3)
      pt.z += round * s * 0.055 * u * (1 - u) ** 2
      return pt
    }
    const cap = (u: number, v: number) =>
      blend(
        face(0.888 * v, TOP),
        (x) => V(x, hoodY(x, 0.905 * v), s * 0.905 * v),
        u,
        smooth(0.81, 1, v) * 0.55,
      )
    patch(body, 'Hood edge', f.paint, 12, 32, cap, s > 0)
    const leading = (u: number) => outer(CORNER + 0.046 * Math.cos(0.5 * PI * u))
    const roll = (u: number, v: number) =>
      blend(leading(v), (x) => shoulder(x, v, s), u, mix(0.55, 1, v))
    patch(body, 'Upper radius', f.paint, 12, 9, roll, s > 0)
    const flank = (u: number, v: number) =>
      blend(
        outer(mix(FLOOR, CORNER, v)),
        (x) => {
          const y = mix(FLOOR, belt(x) - 0.046, v)
          return V(x, y, s * breadth(x, y))
        },
        u,
        1,
      )
    sheet(f.paint, flank, 12, 33, 'Fender corner')
    // A small folded flange pierces neither of the visible panels, but keeps
    // light from slipping through where the two sampling intervals differ.
    patch(
      body,
      'Corner return',
      f.paint,
      42,
      1,
      (u, v) => {
        const p = outer(mix(FLOOR, CORNER, u))
        return p.add(V(v * 0.005, 0, -s * 0.004 * (1 - v)))
      },
      s < 0,
    )
    const sin = (u: number) => 0.5 - 0.5 * Math.cos(PI * u)
    function zone(
      low: number,
      high: number,
      a: (y: number) => number,
      b: (y: number) => number,
      n: number,
      m: number,
      curve = false,
    ) {
      sheet(
        f.paint,
        (u, v) => {
          const y = mix(low, high, curve ? sin(v) : v)
          return face(mix(a(y), b(y), u), y)
        },
        n,
        m,
      )
    }
    const radius = (t: number, r: number) =>
      t >= r ? 0 : r - Math.sqrt(Math.max(0, t * (2 * r - t)))
    const right = (y: number) =>
      mix(0.489, 0.551, (y - 0.554) / 0.275) - radius(Math.min(y - 0.554, 0.829 - y), 0.026)
    const leftLamp = (y: number) =>
      mix(0.557, 0.601, (y - 0.576) / 0.236) + radius(Math.min(y - 0.576, 0.812 - y), 0.021)
    const rightLamp = (y: number) =>
      mix(0.867, 0.872, (y - 0.576) / 0.236) - radius(Math.min(y - 0.576, 0.812 - y), 0.022)
    const lower = (y: number) =>
      mix(0.844, 0.726, ((y - 0.208) / 0.199) ** 2) - radius(Math.min(y - 0.208, 0.407 - y), 0.035)
    const zero = () => 0
    zone(0.829, TOP, zero, width, 36, 5)
    zone(0.812, 0.829, right, width, 19, 4)
    zone(0.576, 0.812, right, leftLamp, 7, 22, true)
    zone(0.576, 0.812, rightLamp, width, 6, 22, true)
    zone(0.554, 0.576, right, width, 21, 4)
    zone(0.407, 0.554, zero, width, 39, 12)
    zone(0.208, 0.407, lower, width, 14, 18, true)
    zone(FLOOR, 0.208, zero, width, 34, 4)
    // Three horizontal optics in a single deep lamp pocket.
    lamps(body, s, (u, v) => {
      const y = mix(0.576, 0.812, v)
      return face(mix(leftLamp(y), rightLamp(y), u), y)
    })
    function opening(
      lo: number,
      hi: number,
      w: (y: number) => number,
      depth: number,
      apron = false,
    ) {
      const shape = (u: number, v: number, d = 0) => {
        const y = mix(lo, hi, sin(v))
        return face(u * w(y), y, d)
      }
      const lattice = sheet(screen, (u, v) => shape(u, v, depth), 26, 15, 'Intake mesh')
      const p = lattice.geometry.attributes.position,
        uv = lattice.geometry.attributes.uv
      for (let i = 0; i < p.count; i++) uv.setXY(i, Math.abs(p.getZ(i)) / 0.205, p.getY(i) / 0.104)
      const border = [
        (u: number) => shape(u, 0),
        (u: number) => shape(1, u),
        (u: number) => shape(u, 1),
      ]
      for (let i = 0; i < 3; i++) {
        const edge = border[i]
        const lip = (u: number) =>
          edge(u).add(V(0.014, i === 0 ? 0.006 : i === 1 ? 0 : -0.006, i === 1 ? -s * 0.007 : 0))
        const back = (u: number) => edge(u).add(V(depth, 0, 0))
        foil(i === 0 && !apron ? f.paint : trim, edge, lip, 20)
        foil(i === 0 && !apron ? metal : f.dark, lip, back, 20)
        sweep(body, 'Intake relief', apron ? trim : f.paint, 0.0046, edge, 19)
        sweep(body, 'Radiator bead', i === 0 ? metal : trim, 0.004, lip, 19)
        sweep(
          spectrum,
          'Pulse light guide',
          apron ? blue : magenta,
          0.005,
          (u) => lip(u).add(V(-0.004, 0, 0)),
          19,
        )
      }
    }
    opening(0.554, 0.829, right, 0.082)
    opening(0.208, 0.407, lower, 0.14, true)
    // The separate cooling duct is a flared racetrack extrusion under the
    // bumper. Its brushed face catches a sharp reflection along the lower lip.
    const floor = (u: number) => face(0.447 * u, 0.23, 0.007)
    const foot = (u: number) => face(0.411 * u, 0.32, 0.066)
    const outerLip = (u: number) => floor(u).add(V(-0.011, -0.023, 0.005 * s * u))
    foil(frost, outerLip, floor)
    foil(metal, floor, foot)
    foil(
      f.dark,
      (u) => floor(1).lerp(foot(1), u),
      (u) => face(mix(0.447, 0.411, u), mix(0.23, 0.32, u), 0.14),
      7,
    )
    foil(f.dark, foot, (u) => face(0.412 * u, 0.318, 0.14))
    for (const z of [0.447, 0.69]) {
      const blade = (u: number, v: number) => {
        const y = mix(0.219, 0.409, u)
        const p = z === 0.447 ? z + 0.041 * u : z - 0.07 * u
        return face(p, y, mix(0.002, 0.14, v))
      }
      sheet(trim, blade, 16, 5, 'Brake duct vane')
      sweep(body, 'Vane lip', z === 0.447 ? metal : trim, 0.011, (t) => blade(t, 0), 14)
    }
    for (let j = 0; j < 8; j++) {
      const y = 0.229 + j * 0.022
      sweep(body, 'Heat exchanger', metal, 0.0037, (t) => face(t * lower(y), y, 0.131), 11)
    }
    for (const y of [0.245, 0.315, 0.389]) {
      sweep(body, 'Outer scoop rib', trim, 0.005, (t) => face(mix(0.702, lower(y), t), y, 0.033), 4)
    }
    foil(
      f.dark,
      (t) => face(width(FLOOR) * t, FLOOR),
      (u) => V(JOIN, 0.179, s * u * width(FLOOR)),
    )
    foil(
      f.dark,
      (t) => flank(t, 0),
      (t) => V(JOIN, 0.179, s * mix(width(FLOOR), breadth(JOIN, FLOOR), t)),
      13,
    )
    // Equalizer strips sit in the top grille cavity. Each row is an addressable
    // material, so a beat costs six uniform updates and no mesh rebuilds.
    for (let j = 0; j < 6; j++) {
      for (let i = 0; i < 10; i++) {
        const z = 0.026 + i * 0.047
        const count = 2 + Math.round(2 + 1.68 * Math.sin(i * 1.723 + 0.8))
        if (j >= count) continue
        patch(
          spectrum,
          'Meter segment',
          levels[j],
          1,
          1,
          (u, v) => face(z + (u - 0.5) * 0.035, 0.598 + j * 0.032 + 0.019 * v, 0.047),
          s < 0,
        )
      }
    }
    const { beam, panel } = facets(aero, s)
    const blade = (u: number, v: number) =>
      V(
        mix(-2.652 + 0.122 * u ** 2 + 0.237 * u ** 8, -2.162, v),
        0.148 + 0.012 * u ** 5 + 0.009 * v,
        s * u * 1.041,
      )
    patch(aero, 'Carbon tray', f.carbon, 30, 5, blade)
    patch(aero, 'Tray bottom', f.dark, 30, 4, (u, v) => blade(u, v).add(V(0, -0.018, 0)))
    for (const rim of [
      (t: number) => blade(t, 0),
      (t: number) => blade(1, t),
      (t: number) => blade(t, 1),
    ]) {
      patch(aero, 'Splitter rim', trim, 30, 1, (u, v) => rim(u).add(V(0, -0.018 * v, 0)))
      sweep(
        aero,
        'Splitter trim',
        f.accent,
        0.004,
        (t) => rim(t).add(V(-0.001, -0.008, t * s * 0.002)),
        24,
      )
    }
    for (const q of [0.411, 0.693]) {
      const p = blade(q, 0.079),
        r = face(q, 0.446, -0.005)
      beam(f.chrome, [p.x, p.y, Math.abs(p.z)], [r.x, r.y, q], 0.005)
      beam(trim, [r.x - 0.004, r.y, q], [r.x + 0.016, r.y, q], 0.013)
      beam(trim, [p.x, p.y - 0.004, Math.abs(p.z)], [p.x, p.y + 0.011, Math.abs(p.z)], 0.014)
    }
    panel(
      f.carbon,
      [
        [-2.292, 0.156, 1.038],
        [-2.269, 0.215, 1.038],
        [-2.148, 0.271, 1.038],
        [-2.15, 0.152, 1.038],
      ],
      0.004,
      'End fence',
    )
    for (const h of [0.31, 0.434]) {
      const winglet = (u: number, v: number) => {
        const p = flank(u, (h + 0.092 * u * u - FLOOR) / (CORNER - FLOOR))
        return p.add(
          V(
            -0.109 * v * (1 - u),
            -0.019 * v + 0.046 * u * u * v,
            s * (-0.005 + 0.098 * v * (0.73 + 0.27 * u)),
          ),
        )
      }
      patch(aero, 'Dive plane', f.carbon, 12, 4, winglet)
      sweep(aero, 'Winglet return', f.accent, 0.006, (t) => winglet(t, 1), 12)
    }
  }
  let style: Style = 'plain',
    kit = true
  function setKit(on: boolean) {
    kit = on
    spectrum.visible = kit && style === 'pulse'
    aero.visible = kit && style === 'apex'
  }
  function setStyle(value: Style) {
    style = value
    setKit(kit)
  }
  function setBass(level: number) {
    blue.emissiveIntensity = 0.65 + level * 1.83
    magenta.emissiveIntensity = 0.85 + level * 2.12
    levels.forEach((m, i) => {
      m.emissiveIntensity = 0.47 + level * 0.17 + 3.25 * smooth(i / 7, i / 7 + 0.18, level)
    })
  }
  lights(false, false, false, false)
  setBass(0)
  setKit(true)
  return { lights, setKit, setStyle, setBass }
}
