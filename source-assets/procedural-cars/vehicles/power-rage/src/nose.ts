import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Style } from './car'
import { add, V, PI, mix, mat, patch, sweep, smooth, tex, type Finish } from './geometry'
import { facets, group } from './surfaces'
import { getFront } from './profile'

const WIDTH = 1.026
const crown = (z: number) => getFront(z / WIDTH, 1).y
const ease = (v: number) => 0.5 - 0.5 * Math.cos(v * PI)
const waist = (z: number) => 0.549 + 0.033 * z * z + 0.067 * z ** 5
const upper = (z: number) => crown(z) - 0.058 + 0.033 * smooth(0.38, 0.89, z)
const intake = (v: number) => 0.69 - 0.049 * v - 0.055 * v ** 7
const shoulder = (v: number) => 0.053 + 0.075 * v + 0.011 * v ** 4 - 0.022 * Math.sin(PI * v)
const outer = (v: number) => 0.498 + 0.02 * v + 0.02 * Math.sin(PI * v) ** 0.56
const innerLamp = (v: number) => 0.536 + 0.048 * v + 0.009 * (1 - v) ** 8
const outerLamp = (v: number) => 0.766 + 0.194 * v + 0.063 * Math.sin(PI * v) ** 0.67
const widths = (v: number) => [0, shoulder(v), outer(v), innerLamp(v), outerLamp(v), WIDTH]

// Shaped cooling grille with a baked dark honeycomb and a brushed upper edge.
function honeycomb() {
  const m = mat(0x858fa3, 0.49, 0.46)
  m.map = tex(512, 128, (c) => {
    c.fillStyle = '#10131b'
    c.fillRect(0, 0, 512, 128)
    c.lineWidth = 2.7
    for (let y = -1; y < 11; y++)
      for (let x = -1; x < 33; x++) {
        c.beginPath()
        for (let i = 0; i <= 6; i++) {
          const a = (PI / 3) * i - PI / 2
          c.lineTo(x * 16 + (y % 2) * 8 + 8.05 * Math.cos(a), y * 12.8 + 8.96 * Math.sin(a))
        }
        c.strokeStyle = '#747e90'
        c.stroke()
        c.strokeStyle = '#bfcadb'
        c.beginPath()
        c.moveTo(x * 16 + (y % 2) * 8 - 6.8, y * 12.8 + 4.3)
        c.lineTo(x * 16 + (y % 2) * 8, y * 12.8 + 8.6)
        c.stroke()
      }
  })
  m.name = 'Ram air • perforated mesh'
  return m
}

export function createNose(body: T.Group, f: Finish) {
  const root = group(body, 'Power Rage • front fascia')
  const kit = group(root, 'Front aero', true)
  const neon = group(kit, 'Pulse • swept blades', true)
  const track = group(kit, 'Carbon • race splitter', true)
  const { dark, chrome, paint, seal, accent, carbon } = f
  const mesh = honeycomb()
  const lamp = f.glass.clone()
  lamp.name = 'Power Rage • headlight cover'
  lamp.side = T.FrontSide
  lamp.depthWrite = false
  lamp.metalness = 0.1
  lamp.roughness = 0.128
  lamp.clearcoat = 0.36
  const housing = mat(0x171c28, 0.67, 0.3)
  const bezel = mat(0xadc1d8, 0.89, 0.16)
  const alloy = mat(0x647487, 0.84, 0.29)
  const drl = mat(0xc6eeff, 0.19, 0.17),
    spot = mat(0x8fcef9, 0.58, 0.118),
    signal = mat(0xe77e19, 0.28, 0.12)
  const under = mat(0x111b2a, 0.46, 0.38)
  const projector = mat(0x234c81, 0.42, 0.106)
  projector.name = 'Biconvex projectors'
  const blueCoat = mat(0x619ed5, 0.62, 0.19)
  const shell = new T.Group()
  const row0 = widths(0),
    row1 = widths(1)
  const counts = [5, 19, 4, 20, 10]
  for (const s of [-1, 1]) {
    // Bowed sections terminate at the same tangent as the outer fender.
    const shape = (z: number, y: number, depth: number) => {
      const t = z / WIDTH,
        q = Math.sqrt(Math.max(0, 1 - t ** 2.74))
      const flare = 0.031 * smooth(0.74, 1, t) * q * (1 - smooth(0.175, 0.287, y))
      return V(-2.17 - depth * q, y, s * (z + flare))
    }
    const chin = (z: number, v: number) =>
      shape(z, 0.158 + 0.189 * v, 0.232 + 0.029 * (2 * v - v * v))
    const mid = (z: number, v: number) =>
      shape(
        z,
        mix(0.347, waist(z), v),
        0.261 -
          0.027 * v * v +
          0.0015 * Math.sin(PI * v) ** 2 -
          0.0075 * Math.exp(-(((v - 0.817) / 0.094) ** 2)),
      )
    const face = (z: number, v: number, d = 0) =>
      shape(z, mix(waist(z), upper(z), v), 0.234 - 0.058 * v - 0.045 * v * v).add(V(d, 0, 0))
    const brow = (z: number, v: number) =>
      shape(z, mix(upper(z), crown(z), v * (2 - v)), 0.131 * (1 - v))
    for (let k = 0; k < 5; k++) {
      const n = counts[k]
      const span = (u: number, a: number, b: number) =>
        mix(a, b, k === 4 ? Math.sin((u * PI) / 2) : u)
      const low = (k: number, v: number) => (k < 4 ? (intake(v) * k) / 3 : row0[k])
      if (k >= 3)
        patch(
          shell,
          'Lower chin',
          paint,
          n,
          14,
          (u, v) => chin(span(u, low(k, v), low(k + 1, v)), v),
          s < 0,
        )
      patch(
        shell,
        'Bumper',
        paint,
        n,
        16,
        (u, v) => mid(span(u, mix(low(k, 1), row0[k], v), mix(low(k + 1, 1), row0[k + 1], v)), v),
        s < 0,
      )
      if (k !== 1 && k !== 3)
        patch(
          shell,
          'Nose bridge',
          paint,
          n,
          14,
          (u, v) => {
            const w = widths(ease(v))
            return face(span(u, w[k], w[k + 1]), ease(v))
          },
          s < 0,
        )
      patch(
        shell,
        'Hood return',
        paint,
        n,
        8,
        (u, v) => brow(span(u, row1[k], row1[k + 1]), v),
        s < 0,
      )
    }
    patch(
      root,
      'Undertray',
      carbon,
      38,
      1,
      (u, v) => {
        const p = chin(WIDTH * Math.sin((PI * u) / 2), 0)
        p.x = mix(p.x, -2.17, v)
        return p
      },
      s > 0,
    )

    // Twin ram scoops rise into short recessed ducts above the painted ramps.
    const duct = (u: number, v: number, d: number) => face(mix(shoulder(v), outer(v), u), v, d)
    const mouth = (u: number, v: number, d: number) =>
      duct(0.057 + 0.886 * u, 0.51 + 0.372 * v, 0.072 + d)
    patch(root, 'Intake honeycomb', mesh, 19, 7, (u, v) => mouth(u, v, 0.024), s < 0)
    for (const e of [0, 1]) {
      const side = (u: number, v: number) => duct(e, ease(u), 0).lerp(mouth(e, ease(u), 0), v)
      const shelf = (u: number, v: number) => duct(u, e, 0).lerp(mouth(u, e, 0), v)
      patch(root, 'Duct cheek', paint, 14, 5, side)
      patch(root, 'Duct lip', paint, 19, 7, shelf)
      patch(root, 'Inset moulding', dark, 15, 2, (u, v) => mouth(e, u, 0.025 * v))
      patch(root, 'Transfer tube', dark, 19, 2, (u, v) => mouth(u, e, 0.025 * v))
      sweep(root, 'Scoop fillet', paint, 0.006, (u) => side(u, 0), 14)
      sweep(root, 'Scoop ridge', paint, 0.006, (u) => shelf(u, 0), 20)
    }
    sweep(root, 'Duct baffle', under, 0.005, (u) => mouth(u, 0.44, 0.009), 14)

    // Twin aspherical projectors. All components follow the raked outer lens.
    const lens = (u: number, v: number, d: number) =>
      face(mix(innerLamp(v), outerLamp(v), u), v, d * (1 - 0.32 * u ** 4 * v ** 2))
    patch(root, 'Optical tub', housing, 20, 14, (u, v) => lens(u, ease(v), 0.068), s < 0)
    patch(
      root,
      'Projector lens',
      lamp,
      20,
      14,
      (u, v) => lens(u, ease(v), 0.001),
      s < 0,
    ).renderOrder = 3
    for (const e of [0, 1]) {
      const horizontal = (u: number, v: number) => lens(u, e, 0.069 * v)
      const vertical = (u: number, v: number) => lens(e, ease(u), 0.069 * v)
      for (const edge of [horizontal, vertical]) {
        patch(root, 'Lamp surround', housing, 20, 2, edge)
        sweep(root, 'Gasket', seal, 0.006, (u) => edge(u, 0), 20)
        sweep(root, 'Chrome inlay', bezel, 0.003, (u) => edge(u, 0.12), 20)
      }
    }
    for (const [z, r] of [
      [0.631, 0.046],
      [0.76, 0.054],
    ]) {
      const ring = (t: number, radius: number, d: number) => {
        const a = 2 * PI * t
        return face(z + radius * Math.cos(a), 0.526 + (radius * Math.sin(a)) / 0.19, d)
      }
      const arc = (m: T.Material, r0: number, r1: number, d0: number, d1: number, steps = 1) =>
        patch(root, 'Optical module', m, 26, steps, (u, v) =>
          ring(u, mix(r0, r1, v) * r, mix(d0, d1, v)),
        )
      arc(housing, 1.16, 1.2, 0.064, 0.034)
      arc(bezel, 1.2, 1.04, 0.034, 0.022)
      arc(drl, 1.04, 0.952, 0.022, 0.022)
      arc(chrome, 0.952, 0.744, 0.022, 0.038)
      arc(dark, 0.744, 0.685, 0.038, 0.031)
      arc(bezel, 0.685, 0.614, 0.031, 0.026)
      arc(blueCoat, 0.614, 0.549, 0.026, 0.027)
      // The inner lamp is a glass dome with a reflective iris around a bright centre.
      const lensCap = (u: number, v: number) =>
        ring(u, 0.549 * r * Math.sin(PI * 0.5 * v), 0.028 - 0.014 * Math.cos(PI * 0.5 * v))
      patch(root, 'Projector dome', projector, 23, 5, (u, v) => lensCap(u, 0.198 + 0.802 * v))
      patch(root, 'Projector filament', spot, 23, 2, (u, v) => lensCap(u, 0.198 * v))
    }
    patch(
      root,
      'Light guide',
      drl,
      24,
      2,
      (u, v) => lens(0.055 + 0.849 * u, 0.054 + 0.054 * v + 0.079 * u ** 4, 0.012),
      s < 0,
    )
    for (let k = 0; k < 4; k++)
      patch(
        root,
        'Turn signal prism',
        signal,
        3,
        9,
        (u, v) =>
          lens(
            0.835 + 0.037 * k + 0.018 * u,
            0.443 + 0.426 * v,
            0.014 + 0.004 * Math.sin(u * PI),
          ),
        s < 0,
      )
    patch(root, 'Eyebrow', under, 24, 2, (u, v) => lens(u, 0.916 + 0.071 * v, 0.008), s < 0)

    // Cooling aperture: a dark box with a heat exchanger, two chambers and projected lip.
    const inlet = (u: number, v: number, d: number) => chin(u * intake(v), v).add(V(d, 0, 0))
    patch(root, 'Heat exchanger', dark, 20, 4, (u, v) => inlet(u, v, 0.118))
    patch(root, 'Air dam', seal, 20, 5, (u, v) => inlet(1, u, v * 0.119))
    sweep(root, 'Intake sidewall', under, 0.019, (u) => inlet(1, u, 0.013), 18)
    for (const e of [0, 1]) {
      patch(root, 'Intake floor', under, 28, 4, (u, v) => inlet(u, e, 0.118 * v))
      sweep(root, 'Intake flange', under, 0.017, (u) => inlet(u, e, 0.014), 28)
    }
    for (let i = 0; i < 7; i++)
      patch(root, 'Intercooler fins', alloy, 23, 3, (u, v) =>
        inlet(u, 0.118 + i * 0.121 + v * 0.07, 0.089 - 0.014 * Math.sin(PI * v)),
      )
    for (let i = 0; i < 20; i++)
      patch(root, 'Cooling tube', alloy, 2, 3, (u, v) =>
        inlet(0.02 + i * 0.05 + 0.009 * u, v, 0.094 - 0.009 * Math.sin(PI * u)),
      )
    for (const k of [0.016, 0.777, 0.964]) {
      patch(root, 'Intake vane', housing, 11, 2, (u, v) => inlet(k, u, 0.024 + 0.056 * v))
      sweep(root, 'Intake leading edge', under, 0.011, (u) => inlet(k, u, 0.023), 10)
    }
    for (const e of [0, 1]) {
      patch(root, 'Air deflector', carbon, 26, 5, (u, v) => {
        const y = e ? 0.796 + 0.104 * v : 0.207 - 0.122 * v
        return inlet(u, y, 0.013 + 0.067 * v)
      })
      sweep(root, 'Lip trim', under, 0.008, (u) => inlet(u, e ? 0.796 : 0.207, 0.011), 22)
    }

    // The undertray is permanent. The two detachable kits share these mounting points.
    const lip = (u: number, v: number, h: number) => {
      const p = chin(WIDTH * Math.sin((PI * u) / 2), 0)
      p.x = mix(p.x - 0.028, -2.17, v)
      p.y = 0.133 + 0.026 * h + 0.013 * u ** 6
      p.z += s * 0.013 * u
      return p
    }
    for (const e of [0, 1]) {
      patch(root, 'Splitter', carbon, 36, 3, (u, v) => lip(u, v, e))
      patch(root, 'Splitter wall', under, 36, 1, (u, v) => lip(u, e, v))
    }
    patch(root, 'Splitter return', under, 2, 1, (u, v) => lip(1, u, v))
    for (let j = 0; j < 2; j++) {
      const blade = (u: number, v: number) => {
        const t = 0.151 + 0.329 * j + 0.321 * u + 0.168 * u ** 3
        const z = mix(0.684, 1.016, Math.sin(PI * u * 0.4))
        const p = chin(z, t)
        p.x -= v * (0.038 * (1 - u) + 0.008)
        p.z += s * v * 0.091 * u
        p.y += 0.015 * v + 0.039 * v * u ** 2
        return p
      }
      patch(neon, 'Side foil', carbon, 19, 4, blade)
      sweep(neon, 'Pulse • neon vane', j === 0 ? accent : f.orange, 0.007, (u) => blade(u, 1), 19)
      sweep(neon, 'Blade edge', dark, 0.005, (v) => blade(1, v), 4)
      sweep(neon, 'Blade edge', dark, 0.005, (v) => blade(0, v), 4)
    }
    sweep(
      neon,
      'Pulse • electroluminescent strip',
      drl,
      0.005,
      (u) => inlet(u, 0.142, -0.001),
      24,
    )
    const gt = facets(track, s)
    gt.panel(
      carbon,
      [
        [-2.364, 0.228, 0.822],
        [-2.285, 0.259, 0.941],
        [-2.17, 0.372, 1.026],
        [-2.17, 0.38, 1.113],
        [-2.321, 0.259, 1.055],
      ],
      0.004,
      'Canard',
    )
    gt.panel(
      accent,
      [
        [-2.321, 0.259, 1.055],
        [-2.17, 0.38, 1.113],
        [-2.17, 0.425, 1.109],
      ],
      0.002,
      'Front air fence',
    )
    gt.panel(
      carbon,
      [
        [-2.303, 0.14, 1.016],
        [-2.17, 0.14, 1.041],
        [-2.17, 0.263, 1.045],
        [-2.253, 0.197, 1.029],
      ],
      0.005,
      'Winglet',
    )
    const blade = (u: number, v: number) => {
      const p = lip(u, 0, 0)
      return p.add(V(-0.081 * (1 - v), -0.018 * (1 - v), s * 0.02 * u * (1 - v)))
    }
    patch(track, 'Endurance splitter', carbon, 38, 3, blade)
    sweep(track, 'Split line', accent, 0.009, (u) => blade(u, 0), 39)
    gt.beam(bezel, [-2.471, 0.123, 0.341], [-2.405, 0.376, 0.453], 0.006)
    gt.beam(dark, [-2.471, 0.123, 0.341], [-2.451, 0.201, 0.377], 0.009)
  }
  // Weld contiguous sections for uninterrupted paint highlights around the bumper.
  const pieces = shell.children.map((o) => (o as T.Mesh).geometry as T.BufferGeometry)
  const raw = mergeGeometries(pieces)
  raw.deleteAttribute('normal')
  raw.deleteAttribute('uv')
  const skin = mergeVertices(raw, 0.00001)
  skin.computeVertexNormals()
  add(root, 'Power Rage • bumper', skin, paint)
  raw.dispose()
  pieces.forEach((p) => p.dispose())

  let low = false,
    high = false,
    park = false,
    boost = 0
  function applyLight() {
    spot.emissiveIntensity = high ? 12 : low ? 6 : 0.24
    projector.emissiveIntensity = high ? 8.3 : low ? 2.9 : 0.018
    drl.emissiveIntensity = (low || high ? 2.21 : park ? 1.45 : 0.18) + boost * 2.2
    signal.emissiveIntensity = park ? 0.76 : 0.14
  }
  function lights(l: boolean, _brake = false, h = false, p = false) {
    low = l
    high = h
    park = p
    applyLight()
  }
  function setBoost(level: number) {
    boost = level
    applyLight()
  }
  function setKit(on: boolean) {
    kit.visible = on
  }
  function setStyle(style: Style) {
    const pulse = style === 'pulse',
      race = style === 'carbon'
    neon.visible = pulse
    track.visible = race
    lamp.color.setHex(pulse ? 0x7163ca : race ? 0xa3814b : 0x6887ba)
    lamp.opacity = pulse ? 0.202 : race ? 0.19 : 0.147
    drl.color.setHex(pulse ? 0x21fff6 : race ? 0xffaf31 : 0xd8f6ff)
    spot.color.setHex(pulse ? 0x85fffe : race ? 0xffe7a8 : 0xadcfff)
    signal.color.setHex(pulse ? 0xff1aae : race ? 0xff5140 : 0xff9b21)
    for (const m of [drl, spot, signal]) m.emissive.copy(m.color)
    projector.color.setHex(pulse ? 0x285a6b : race ? 0x805329 : 0x12365e)
    projector.emissive.copy(spot.color)
    blueCoat.color.setHex(pulse ? 0x37bfc3 : race ? 0xcfa152 : 0x438fd3)
    applyLight()
  }
  setStyle('plain')
  return { setStyle, setKit, setBoost, lights }
}
