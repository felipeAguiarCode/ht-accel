import * as T from 'three'
import type { Style } from './car'
import { V, PI, add, patch, oval, sweep, mix, mat, smooth, type Finish } from './geometry'
import { getRear } from './profile'
import { group, label, facets } from './surfaces'

const width = 1.047
const crown = (z: number) => getRear(z / width, 1).y
const lower = (z: number) => 0.602 + 0.034 * (z / width) ** 4
const upper = (z: number) => 0.983 - 0.036 * (z / width) ** 6
const edge = (v: number) => 0.963 + 0.018 * v - 0.059 * (2 * v - 1) ** 8
const taper = (z: number) => Math.sqrt(Math.max(0, 1 - (z / width) ** 6))
const depth = (y: number) =>
  0.161 + 0.052 * smooth(0.159, 0.477, y) - 0.031 * smooth(0.575, 1.086, y)
const face = (z: number, y: number, d = 0) => V(2.084 + taper(z) * (depth(y) + d), y, z)
const belt = (z: number, v: number, d = 0) => face(z, mix(lower(z), upper(z), v), d)
const roundEnd = (u: number, start: number) => mix(start, width, Math.sin(u * PI * 0.5))

function registration() {
  return label('Hollowback • plate', 1280, 464, (c) => {
    const ground = c.createLinearGradient(0, 0, 0, 464)
    ground.addColorStop(0, '#111118')
    ground.addColorStop(0.42, '#282a30')
    ground.addColorStop(1, '#0b0a11')
    c.fillStyle = ground
    c.fillRect(0, 0, 1280, 464)
    c.strokeStyle = '#afb6bd'
    c.lineWidth = 10
    c.strokeRect(18, 18, 1244, 428)
    c.fillStyle = '#db1724'
    c.fillRect(34, 34, 1212, 83)
    c.fillStyle = '#fcfcfa'
    c.textAlign = 'center'
    c.font = '900 59px Arial'
    c.fillText('M E T A L   M A N I A C S', 640, 98, 860)
    c.save()
    c.transform(1, 0, -0.124, 1, 35, 0)
    c.font = '900 218px Arial'
    c.fillStyle = '#08080e'
    c.fillText('HOLLOWBACK', 645, 335, 1145)
    c.fillStyle = '#f3f4ea'
    c.fillText('HOLLOWBACK', 640, 327, 1145)
    c.restore()
    c.fillStyle = '#a5aab4'
    c.font = 'bold 47px Arial'
    c.fillText('4 3 1    •    S U P E R C H A R G E D    •    0 5', 640, 407)
  })
}

export function createTail(body: T.Group, f: Finish) {
  const root = group(body, 'Hollowback • rear clip')
  const kit = group(root, 'Rear aero', true)
  const pulse = group(kit, 'Acceleron • luminous diffuser', true)
  const rally = group(kit, 'Rally • track diffuser', true)
  const { paint, chrome, seal, carbon, dark } = f
  const die = mat(0xb9bfcb, 0.788, 0.184)
  const smoked = mat(0x121119, 0.51, 0.206)
  const brushed = mat(0x686771, 0.811, 0.293)
  const garnet = mat(0x690315, 0.334, 0.192)
  const ruby = mat(0xb00616, 0.219, 0.159)
  const stop = mat(0xf81b0d, 0.283, 0.155)
  const clear = mat(0xbacdde, 0.38, 0.171)
  const reflector = mat(0xcf0c08, 0.4, 0.253)
  const accent = mat(0xc538ff, 0.324, 0.198)
  const hook = mat(0xef141c, 0.311, 0.274)
  die.name = 'Bumper • satin chrome'
  smoked.name = 'Backlight • smoked recess'
  garnet.name = 'Tail • reflector facets'
  ruby.name = 'Hollowback • ruby optics'
  stop.name = 'Hollowback • brake rings'
  clear.name = 'Reverse • clear prisms'
  reflector.name = 'Rear markers'
  accent.name = 'Acceleron • light guides'
  hook.name = 'Rally • recovery eye'
  ruby.emissive.setHex(0xf40511)
  stop.emissive.setHex(0xff1a05)
  clear.emissive.setHex(0xcce0ff)
  reflector.emissive.setHex(0xff1507)
  accent.emissive.setHex(0xea28ff)

  // Each end of the rear pressing rolls continuously into the rear quarter.
  // The dark lamp panel sits behind the metal lip instead of flush with it.
  for (const s of [-1, 1]) {
    const flip = s > 0
    const spread = (u: number, e: number, outside: boolean) =>
      s * (outside ? roundEnd(u, e) : e * u)
    for (const outer of [false, true]) {
      const n = outer ? 22 : 62
      patch(
        root,
        'Valance',
        paint,
        n,
        24,
        (u, v) => {
          const z = spread(u, edge(0), outer)
          return face(z, mix(0.159, lower(z), v))
        },
        flip,
      )
      patch(
        root,
        'Trunk return',
        paint,
        n,
        16,
        (u, v) => {
          const z = spread(u, edge(1), outer)
          const h = upper(z),
            a = PI * v * 0.5
          return V(2.084 + depth(h) * taper(z) * Math.cos(a), mix(h, crown(z), Math.sin(a)), z)
        },
        flip,
      )
    }
    patch(root, 'Quarter wrap', paint, 22, 38, (u, v) => belt(s * roundEnd(u, edge(v)), v), flip)
    patch(
      root,
      'Rear undertray',
      dark,
      62,
      4,
      (u, v) => {
        const z = s * width * Math.sin(u * PI * 0.5)
        return face(z, 0.159).lerp(V(2.051, 0.125 + 0.034 * (z / width) ** 6, z), v)
      },
      flip,
    )

    const contour = (u: number, v: number, t: number, d: number) => {
      const h = mix(v, 0.09 + 0.82 * v, t)
      return belt((edge(h) - 0.033 * t) * s * u, h, d)
    }
    patch(root, 'Tail • dark insert', smoked, 58, 20, (u, v) => contour(u, v, 1, -0.047), flip)
    for (const j of [0, 1, 2]) {
      const border = (u: number, t: number, d: number) =>
        j === 2 ? contour(1, u, t, d) : contour(u, j, t, d)
      const count = j === 2 ? 38 : 62
      patch(root, 'Tail • turned surround', die, count, 10, (u, t) =>
        border(u, t, 0.014 * Math.sin(PI * t) - 0.009 * t * t),
      )
      patch(root, 'Tail • inner return', brushed, count, 3, (u, v) =>
        border(u, 1, -0.009 - 0.039 * v),
      )
      sweep(root, 'Tail • welt', seal, 0.005, (u) => border(u, 0, 0), count)
      sweep(root, 'Tail • brightwork', chrome, 0.0035, (u) => border(u, 0.41, 0.013), count)
      sweep(root, 'Tail • shadow line', seal, 0.006, (u) => border(u, 1, -0.037), count)
    }
    // Three stepped, swept light pods per side. Each receives a dark socket,
    // silver land, folded ruby lens and a separate brake-light perimeter.
    for (let i = 0; i < 3; i++) {
      const z0 = 0.379 + i * 0.211,
        y0 = 0.807 - 0.007 * i
      const shape = [
        [-0.083, -0.78],
        [-0.061, -1],
        [0.059, -1],
        [0.084, -0.77],
        [0.084, 0.74],
        [0.061, 1],
        [-0.061, 1],
        [-0.083, 0.79],
        [-0.083, -0.78],
      ]
      const point = (q: number, h: number, r: number, d: number) => {
        const z = s * (z0 + (q + 0.023 * h) * r)
        return face(z, y0 + 0.105 * r * h, d)
      }
      const loop = (u: number, r: number, d: number) => {
        const n = Math.min(7, Math.floor(u * 8)),
          a = u * 8 - n
        const p = shape[n],
          b = shape[n + 1]
        return point(mix(p[0], b[0], a), mix(p[1], b[1], a), r, d)
      }
      const lip = (m: T.Material, path: number[][]) => {
        patch(
          root,
          'Lamp • bezel',
          m,
          32,
          path.length - 1,
          (u, v) => {
            const [r, d] = path[Math.round(v * (path.length - 1))]
            return loop(u, r, d)
          },
          flip,
        )
      }
      lip(seal, [
        [1.1, -0.049],
        [1.1, -0.02],
        [1.077, -0.01],
        [1.025, -0.008],
      ])
      lip(die, [
        [1.025, -0.008],
        [0.992, -0.003],
        [0.939, -0.004],
        [0.914, -0.015],
      ])
      lip(garnet, [
        [0.914, -0.015],
        [0.907, -0.004],
        [0.89, 0.009],
        [0.846, 0.015],
      ])
      lip(stop, [
        [0.846, 0.015],
        [0.822, 0.018],
        [0.744, 0.018],
        [0.711, 0.011],
      ])
      lip(ruby, [
        [0.711, 0.011],
        [0.69, 0.005],
        [0.646, -0.001],
        [0.56, -0.018],
      ])
      lip(garnet, [
        [0.561, -0.017],
        [0.003, -0.022],
      ])
      // Small segmented reflectors at the base of the lens.
      for (let j = 0; j < 7; j++) {
        const h = (j - 3) * 0.133
        patch(
          root,
          'LED • prism',
          j === 3 ? stop : ruby,
          8,
          4,
          (u, v) =>
            point((u - 0.5) * 0.083, h + (v - 0.5) * 0.095, 1, -0.013 + 0.008 * Math.sin(PI * v)),
          flip,
        )
      }
      // Six clear prismatic reversing strips under the light clusters.
      const strip = (u: number, v: number, d: number) =>
        face(s * (z0 + 0.142 * (u - 0.5) + 0.005 * v), 0.661 + 0.009 * v + 0.006 * (z0 - 0.379), d)
      patch(
        root,
        'Backup lamp',
        clear,
        24,
        4,
        (u, v) => strip(u, v, -0.024 - 0.002 * Math.cos(PI * u * 24)),
        flip,
      )
      for (const t of [0, 1]) {
        sweep(root, 'Reverse • bezel', brushed, 0.003, (u) => strip(u, t, -0.026), 16)
      }
    }

    // A padded rub strip splits a polished blade with rolled, round ends.
    const bumper = (u: number, v: number, d = 0) => {
      const a = PI * (v - 0.5)
      const z = s * (1.033 - 0.028 * (2 * v - 1) ** 6) * Math.sin(PI * u * 0.5)
      return face(
        z,
        0.501 + 0.054 * Math.sin(a) + 0.031 * (z / width) ** 4,
        0.005 + 0.033 * Math.cos(a) + d,
      )
    }
    patch(root, 'Rear • chrome blade', die, 65, 18, bumper, flip)
    patch(root, 'Blade • end cap', die, 18, 4, (u, v) => bumper(1, u, -0.046 * v))
    for (const z of [0.316, 0.711, 0.924]) {
      const t = (2 * Math.asin(z / 1.033)) / PI
      const point = bumper(t, 0.5, 0.008)
      oval(root, 'Blade • retainer', brushed, point, 0.006, 0.011, 0.011, 12)
      oval(root, 'Blade • screw', chrome, point.add(V(0.005, 0, 0)), 0.004, 0.006, 0.006, 8)
    }
    patch(
      root,
      'Rear • rubber insert',
      seal,
      65,
      5,
      (u, v) => bumper(u, 0.398 + 0.204 * v, 0.005 + 0.002 * Math.sin(PI * v)),
      flip,
    )
    for (const v of [0, 1]) {
      patch(root, 'Bumper • hem', brushed, 65, 3, (u, t) => bumper(u, v, -0.008 * t))
      sweep(root, 'Chrome • bead', chrome, 0.004, (u) => bumper(u, 0.148 + 0.704 * v), 58)
    }
    sweep(
      root,
      'Rear seam',
      seal,
      0.004,
      (u) => face(s * 1.033 * u, 0.431 + 0.034 * u ** 4, 0.001),
      59,
    )
    // Tiny ruby corner reflectors at the outer shoulders of the apron.
    const marker = (u: number, v: number, d: number) =>
      face(s * (0.839 + 0.128 * u + 0.014 * v), 0.361 + 0.033 * v + 0.013 * u, d)
    patch(
      root,
      'Parking reflector',
      reflector,
      32,
      6,
      (u, v) => marker(u, v, 0.009 + 0.002 * Math.cos(26 * PI * u)),
      flip,
    )
    for (const t of [0, 1]) {
      sweep(root, 'Reflector • side', seal, 0.004, (u) => marker(u, t, 0.006), 16)
      sweep(root, 'Reflector • end', seal, 0.004, (u) => marker(t, u, 0.006), 6)
    }

    // A wide carbon venturi with scalloped shoulders and a metal trailing lip.
    const under = (u: number, v: number, d = 0) => {
      const z = s * u * (0.858 - 0.106 * v - 0.029 * v ** 8)
      const y = 0.139 + v * (0.224 + 0.018 * u ** 2 - 0.026 * u ** 10)
      return face(z, y, 0.027 - 0.021 * v + d)
    }
    patch(root, 'Venturi • ramp', carbon, 49, 16, (u, v) => under(u, v), flip)
    patch(root, 'Venturi • underside', dark, 49, 5, (u, v) =>
      under(u, 0).lerp(V(2.068, 0.118, s * 0.851 * u), v),
    )
    patch(root, 'Venturi • flank', brushed, 16, 3, (u, v) => under(1, u, -0.031 * v))
    patch(root, 'Venturi • cap', brushed, 49, 3, (u, v) => under(u, 1, -0.012 * v))
    sweep(root, 'Rear • return', dark, 0.011, (u) => under(u, 1), 48)
    sweep(root, 'Outer lip', brushed, 0.009, (u) => under(u, 0), 48)
    sweep(root, 'Rear • sill', seal, 0.009, (u) => under(1, u), 20)
    for (const k of [0, 1, 2]) {
      const z = 0.114 + k * 0.257
      const { panel, beam } = facets(root, s)
      const fin: [number, number, number][] = [
        [2.139, 0.146, z],
        [2.264, 0.315, z],
        [2.298, 0.307, z],
        [2.328, 0.163, z + 0.01],
        [2.318, 0.111, z + 0.01],
        [2.14, 0.111, z],
      ]
      for (const j of [-1, 1])
        panel(
          dark,
          fin.map(([x, y, q]) => [x, y, q + j * 0.009]),
          0,
          'Venturi • fin',
        )
      for (const [j, a] of fin.entries()) {
        const b = fin[(j + 1) % fin.length]
        patch(root, 'Fin • edge', brushed, 2, 3, (u, v) =>
          V(mix(a[0], b[0], u), mix(a[1], b[1], u), s * (mix(a[2], b[2], u) + 0.018 * (v - 0.5))),
        )
      }
      beam(brushed, [2.29, 0.14, z], [2.312, 0.14, z], 0.012)
    }
    const blade = (u: number, v: number) =>
      under(0.092 + 0.872 * u, 0.154 + 0.265 * u ** 4, 0.008 + 0.088 * v).add(
        V(0, 0.018 * v + 0.036 * u ** 5 * v, s * 0.046 * v * u),
      )
    patch(pulse, 'Acceleron • underwing', carbon, 46, 7, blade)
    sweep(pulse, 'Acceleron • afterglow', accent, 0.009, (u) => blade(u, 1), 40)
    sweep(
      pulse,
      'Acceleron • running light',
      accent,
      0.004,
      (u) => belt(s * (0.307 + 0.548 * u), 0.903, 0.006),
      48,
    )
    const guard = (u: number, v: number) =>
      under(0.13 + 0.73 * u, 0.02 + 0.49 * v, 0.016 + 0.025 * v)
    patch(rally, 'Gravel • skid plate', brushed, 30, 6, guard)
    for (let k = 0; k < 6; k++)
      sweep(rally, 'Gravel • swage', dark, 0.008, (u) => guard(0.061 + 0.174 * k, u), 8)
    sweep(rally, 'Gravel • upper rail', hook, 0.009, (u) => guard(u, 1), 34)
  }

  const plate = registration()
  const frame = (u: number, v: number, d: number) => face((0.5 - u) * 0.517, 0.699 + 0.188 * v, d)
  patch(root, 'License • backing', seal, 18, 8, (u, v) => frame(u, v, -0.035))
  for (const j of [0, 1]) {
    const path = (u: number, v: number) => frame(u, j, mix(-0.049, -0.008, v))
    patch(root, 'License • top', smoked, 18, 4, path)
    patch(root, 'License • side', smoked, 10, 4, (u, v) => frame(j, u, mix(-0.049, -0.008, v)))
    sweep(root, 'Registration • surround', die, 0.007, (u) => path(u, 1), 17)
    sweep(root, 'Registration • surround', die, 0.007, (u) => frame(j, u, -0.008), 10)
  }
  patch(root, 'License • lettering', plate, 26, 13, (u, v) => frame(u, v, -0.012))
  for (const u of [0.055, 0.945])
    for (const v of [0.153, 0.845]) {
      const p = frame(u, v, -0.01)
      oval(root, 'Plate bolt', chrome, p, 0.006, 0.007, 0.007, 12)
      oval(root, 'Allen socket', seal, p.add(V(0.006, 0, 0)), 0.001, 0.003, 0.003, 8)
    }
  for (const j of [-1, 1]) {
    patch(root, 'Plate light', clear, 16, 4, (u, v) =>
      face(j * (0.046 + 0.104 * u), 0.904 + 0.012 * v, -0.019),
    )
  }
  // A square array of rain lights is recessed between the two inner strakes.
  const rain = (u: number, v: number, d = 0) => V(2.304 + d, 0.184 + 0.127 * v, (0.5 - u) * 0.142)
  patch(rally, 'Rain lamp • socket', seal, 10, 6, (u, v) => rain(u, v))
  for (const j of [0, 1]) {
    patch(rally, 'Rain lamp • side', brushed, 5, 3, (u, v) => rain(j, u, -0.055 * v))
    patch(rally, 'Rain lamp • return', dark, 5, 3, (u, v) => rain(u, j, -0.055 * v))
  }
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const p = rain(0.144 + i * 0.178, 0.136 + j * 0.182, 0.002)
      oval(rally, 'Rain lamp • reflector', garnet, p, 0.007, 0.011, 0.011, 10)
      oval(rally, 'Rain lamp • diode', stop, p.add(V(0.004, 0, 0)), 0.006, 0.006, 0.006, 8)
    }
  // Recovery handle bolted to the right-hand chassis leg.
  const { beam } = facets(rally, -1)
  beam(dark, [2.21, 0.302, 0.384], [2.345, 0.302, 0.384], 0.042)
  beam(hook, [2.32, 0.302, 0.384], [2.355, 0.302, 0.384], 0.03)
  beam(chrome, [2.344, 0.302, 0.348], [2.344, 0.302, 0.42], 0.014)
  const eye = add(
    rally,
    'Recovery ring',
    new T.TorusGeometry(0.063, 0.014, 10, 36),
    hook,
    2.353,
    0.24,
    -0.384,
  )
  eye.rotation.y = PI / 2
  let low = false,
    brake = false,
    high = false,
    park = false,
    boost = 0
  function update() {
    const on = low || high || park
    ruby.emissiveIntensity = (on ? 0.97 : 0.186) + 0.18 * boost
    stop.emissiveIntensity = (brake ? 4.02 : on ? 1.25 : 0.34) + 0.18 * boost
    reflector.emissiveIntensity = on ? 0.72 : 0.132
    clear.emissiveIntensity = on ? 0.24 : 0.082
    accent.emissiveIntensity = (on ? 0.93 : 0.51) + boost * 3.1
  }
  function lights(l: boolean, b = false, h = false, p = false) {
    low = l
    brake = b
    high = h
    park = p
    update()
  }
  function setBoost(level: number) {
    boost = level
    update()
  }
  function setKit(on: boolean) {
    kit.visible = on
  }
  function setStyle(style: Style) {
    const race = style === 'rally',
      charged = style === 'pulse'
    pulse.visible = charged
    rally.visible = race
    die.color.setHex(charged ? 0xac78d6 : race ? 0x555764 : 0xd7dbe6)
    smoked.color.setHex(charged ? 0x230d34 : race ? 0x101117 : 0x16151b)
    garnet.color.setHex(charged ? 0x860749 : 0x6d0414)
    ruby.emissive.setHex(charged ? 0xff075b : 0xeb0513)
    stop.emissive.setHex(charged ? 0xff1270 : 0xff1104)
    update()
  }
  setStyle('plain')
  return { setStyle, setKit, setBoost, lights }
}
