import * as T from 'three'
import { type Finish, mat, patch, sweep, mix, smooth, PI, bell, tex, V, add } from './geometry'
import { group, facets, wordmark } from './surfaces'
import { type Livery } from './livery'
import { type Style } from './car'
import { createLights } from './optics'
import {
  NOSE,
  TAIL,
  DOOR_A,
  DOOR_B,
  baseWidth,
  deck,
  flank,
  shoulder,
  deckY,
  FRONT,
  REAR,
  HATCH_END,
  SCREEN_A,
} from './shape'
import { aerofoil } from './wing'
const widthForLip = (x: number) => shoulder(x) * 0.14

const ribs = (s: number, x: number, t: number) =>
  V(
    x,
    0.093 + 0.012 * Math.cos((t * PI) / 2) + 0.052 * bell(x, 0.345, 0.382) * t,
    s * mix(0.564, 0.954 - 0.17 * bell(x, 0.283, 0.412) - 0.028 * bell(x, -0.991, 0.24), t),
  )

function grille() {
  const m = mat(0xffffff, 0.42, 0.47)
  m.name = 'Hexagonal grille'
  m.map = tex(1200, 384, (c) => {
    c.fillStyle = '#363944'
    c.fillRect(0, 0, 1200, 384)
    for (let j = -1; j < 18; j++)
      for (let i = -1; i < 46; i++) {
        const cx = (1200 / 45) * (i + (j % 2) * 0.5),
          cy = (384 / 16) * j
        c.beginPath()
        for (let k = 0; k < 6; k++)
          c.lineTo(cx + 13.3 * Math.sin((PI * k) / 3), cy + 13.8 * Math.cos((PI * k) / 3))
        c.closePath()
        c.fillStyle = '#03040a'
        c.fill()
      }
  })
  return m
}
export function createBody(body: T.Group, car: T.Group, f: Finish, kit: Livery) {
  const carbon = mat(0x171922, 0.431, 0.277),
    gunmetal = mat(0x373e4c, 0.702, 0.265),
    lip = mat(0x292e35, 0.62, 0.27)
  const vent = grille(),
    floorMat = mat(0x16181e, 0.16, 0.45),
    flap = mat(0x292d32, 0.41, 0.244)
  const teku = group(car, 'Teku aero pack'),
    apex = group(car, 'Apex aero pack')
  const stripe = mat(0xf4720c, 0.21, 0.253),
    cyan = mat(0x16cfff, 0.34, 0.23)
  cyan.emissive.setHex(0x019eff)
  cyan.emissiveIntensity = 1.25
  const pink = mat(0xe939ac, 0.27, 0.193)
  carbon.name = 'Graphite • weave'
  lip.name = 'Outer splitter'
  flap.name = 'Turning blades'
  const logo = wordmark('Tail badge', 'C E L E R O    G T', '#e5e8f4')
  const under = add(
    body,
    'Undertray',
    new T.BoxGeometry(4.072, 0.066, 1.143),
    floorMat,
    -0.005,
    0.123,
  )
  under.geometry.translate(0.02, 0, 0)
  const parts = facets(body, 1)
  const wing = aerofoil(body, car, f)
  const lights = createLights(body, f, carbon)
  for (const s of [-1, 1]) {
    const side = facets(body, s)
    // The shoulder and the lower cheek meet at a common curve. Use matching
    // station counts to avoid cracks around the tyre cutouts.
    for (const [a, b, n] of [
      [NOSE, SCREEN_A, 94],
      [SCREEN_A, DOOR_A, 82],
      [DOOR_B, HATCH_END, 131],
      [HATCH_END, TAIL, 69],
    ]) {
      const run = (t: number) => mix(a, b, t)
      kit.panel(
        body,
        'Fender',
        0,
        n,
        38,
        (u, v) => {
          const x = run(u),
            z = mix(a === NOSE || a === HATCH_END ? 0 : baseWidth(x), shoulder(x), v)
          return deck(x, z, s)
        },
        s > 0,
      )
      kit.panel(body, 'Haunch', s, n, 18, (u, v) => flank(run(u), v, s), s > 0)
      patch(
        body,
        'Wheel lip',
        f.paint,
        n,
        4,
        (u, v) =>
          flank(run(u), 1, s).add(V(0, -0.009 * v, -s * Math.min(0.036, widthForLip(run(u))) * v)),
        s > 0,
      )
      patch(
        body,
        'Wheelhouse',
        f.seal,
        n,
        8,
        (u, v) => {
          const x = run(u),
            p = flank(x, 1, s)
          const close = Math.min(Math.abs(x - FRONT), Math.abs(x - REAR)),
            z = mix(Math.abs(p.z) - 0.032, Math.min(Math.abs(p.z) * 0.86, 0.544), v)
          return V(
            x,
            Math.min(
              deckY(x, z) - 0.027,
              p.y - 0.011 + 0.028 * Math.sin(PI * v) * smooth(0.462, 0.263, close),
            ),
            s * z,
          )
        },
        s > 0,
      )
    }
    for (const x of [FRONT, REAR]) {
      const h = x < 0 ? 0.339 : 0.357
      const r = x < 0 ? 0.369 : 0.387
      patch(body, 'Wheel liner', f.seal, 69, 5, (u, v) => {
        const a = mix(-0.626, PI + 0.626, u)
        return V(
          x + r * Math.cos(a),
          Math.min(h + r * Math.sin(a), deckY(x + r * Math.cos(a), mix(0.551, 0.844, v)) - 0.032),
          s * mix(0.551, 0.844, v),
        )
      })
      for (const d of [-1, 1])
        side.beam(gunmetal, [x + 0.118 * d, 0.208, 0.462], [x, 0.31, 0.781], 0.022)
    }
    // Tapered black channel, floating lip and deep radiator behind the door.
    const bridge = (u: number) => mix(-0.976, 0.944, u)
    const bed = (u: number, v: number) => ribs(s, bridge(u), v)
    patch(body, 'Sill deck', lip, 76, 14, bed, s > 0)
    patch(
      body,
      'Sill return',
      lip,
      76,
      6,
      (u, v) => {
        const b = bed(u, 1)
        return b.add(V(0, -0.039 * v, -s * 0.031 * v * v))
      },
      s > 0,
    )
    patch(
      body,
      'Floor return',
      floorMat,
      76,
      6,
      (u, v) => bed(u, v).add(V(0, -0.038, -s * 0.031 * v)),
      s < 0,
    )
    sweep(body, 'Metal edge', lip, 0.008, (t) => bed(t, 1), 48)
    sweep(
      body,
      'Chine',
      gunmetal,
      0.011,
      (t) =>
        V(
          -0.92 + 0.845 * t,
          0.287 + 0.044 * Math.sin(t * PI) + 0.034 * t,
          s * (0.72 + 0.113 * (1 - t) ** 4),
        ),
      28,
    )
    patch(body, 'Channel vane', carbon, 32, 5, (u, v) =>
      V(
        -0.92 + 0.845 * u,
        0.287 + 0.044 * Math.sin(u * PI) + 0.034 * u - 0.032 * v,
        s * mix(0.72 + 0.113 * (1 - u) ** 4, 0.614, v),
      ),
    )
    const duct = (u: number, v: number) => {
      const x = bridge(u)
      const z =
        0.629 +
        0.164 * bell(x, -0.948, 0.316) +
        0.218 * bell(x, 0.811, 0.228) -
        0.033 * Math.sin(PI * v)
      return V(x, mix(0.099, x < DOOR_A || x > DOOR_B ? 0.556 : 0.361, v), s * z)
    }
    patch(body, 'Ground effect channel', carbon, 86, 18, duct, s > 0)
    patch(
      body,
      'Fixed sill',
      f.dark,
      86,
      8,
      (u, v) => duct(u, 1).lerp(V(bridge(u), 0.307, s * 0.555), v),
      s > 0,
    )
    patch(body, 'Side radiator', vent, 21, 7, (u, v) =>
      V(0.266 + 0.392 * u, 0.145 + 0.262 * v, s * (0.649 + 0.192 * u - 0.017 * v)),
    )
    for (let i = 0; i < 6; i++)
      side.beam(
        gunmetal,
        [0.315 + 0.052 * i, 0.178, 0.672 + 0.028 * i],
        [0.389 + 0.052 * i, 0.387, 0.715 + 0.028 * i],
        0.004,
      )
    const skeg = (t: number) => bed(0.018 + 0.79 * t, 1)
    sweep(teku, 'Side strip', cyan, 0.008, skeg)
    sweep(apex, 'Apex sill', pink, 0.006, skeg)
    patch(teku, 'Sill wing', stripe, 46, 5, (u, v) =>
      skeg(u).add(V(0, Math.sin(PI * u) * (0.016 + 0.038 * u) * v, s * 0.012 * v)),
    )
    const start = facets(teku, s)
    start.panel(
      carbon,
      [
        [0.321, 0.139, 0.82],
        [0.565, 0.293, 0.913],
        [0.702, 0.236, 0.939],
        [0.643, 0.109, 0.868],
      ],
      0.005,
      'Vortex fence',
    )
    for (let n = 0; n < 2; n++) {
      const xx = -0.908 + n * 0.089
      side.beam(gunmetal, [xx, 0.152, 0.651], [xx + 0.019, 0.41, 0.741], 0.012)
    }
    patch(body, 'Bay shield', f.dark, 41, 8, (u, v) =>
      V(0.466 + 1.168 * u, mix(0.125, 0.693, v), s * (0.481 + 0.034 * v)),
    )
    patch(body, 'Cooling duct wall', f.dark, 32, 6, (u, v) => {
      const x = mix(0.481, 1.597, u)
      return deck(x, baseWidth(x), s).lerp(V(x, 0.642, s * 0.511), v)
    })
    sweep(body, 'Bonnet channel', f.seal, 0.024, (t) => {
      const x = mix(0.474, HATCH_END, t)
      return deck(x, baseWidth(x), s, -0.032)
    })
    patch(body, 'Wheel tunnel', f.dark, 21, 8, (u, v) =>
      V(-1.728 + 0.806 * u, 0.126 + 0.474 * v, s * (0.58 - 0.068 * v)),
    )
    // Double-deck nose, upturned outer dive planes and lower intake.
    const nose = (u: number, v: number) => {
      const x = mix(NOSE, -1.749, u),
        p = flank(x, 1, s)
      return V(
        x + 0.067 * v,
        mix(p.y - 0.006, 0.107, v),
        p.z * (1 - 0.285 * v - 0.085 * Math.sin(PI * v)),
      )
    }
    patch(body, 'Inlet', carbon, 66, 14, nose, s > 0)
    const splitter = (u: number, v: number) => {
      const z = 0.966 * u
      const lead = -2.318 + 0.155 * u * u + 0.227 * u ** 7
      const bottom = 0.061 + 0.045 * u ** 5 + 0.015 * Math.cos(PI * u)
      return V(mix(lead, -1.762, v), bottom + 0.028 * v + 0.007 * Math.sin(PI * v), s * z)
    }
    patch(body, 'Splitter', lip, 54, 16, splitter, s < 0)
    patch(
      body,
      'Dam',
      carbon,
      54,
      8,
      (u, v) => splitter(u, 0).add(V(0.027 * v * v, -0.033 * v, -s * 0.008 * u * v)),
      s < 0,
    )
    patch(
      body,
      'Floor',
      carbon,
      54,
      5,
      (u, v) => splitter(u, v).add(V(0.027 * (1 - v), -0.033, -s * 0.008 * u)),
      s > 0,
    )
    patch(body, 'Splitter end', lip, 12, 4, (u, v) =>
      splitter(1, u).add(V(0.027 * (1 - u) * v, -0.033 * v, -s * 0.008 * v)),
    )
    patch(body, 'Inner bumper', f.dark, 24, 8, (u, v) =>
      V(-2.12 + 0.361 * u, 0.087 + 0.222 * v, s * (0.379 + 0.434 * u - 0.057 * v)),
    )
    patch(body, 'Side return', carbon, 22, 6, (u, v) =>
      V(-1.776 - 0.081 * u, 0.094 + 0.246 * v, s * (0.767 + 0.134 * u)),
    )
    patch(body, 'Brake scoop', vent, 28, 9, (u, v) =>
      V(-2.092 + 0.304 * u, 0.093 + 0.188 * v, s * (0.38 + 0.456 * u - 0.024 * v)),
    )
    patch(body, 'Central radiator', vent, 39, 12, (u, v) => {
      const z = (0.459 - 0.101 * v) * u
      return V(-2.256 + 0.126 * u * u - 0.02 * v, 0.098 + 0.174 * v, s * z)
    })
    sweep(body, 'Front intake rim', gunmetal, 0.011, (t) =>
      V(-2.129 - 0.019 * t, 0.098 + 0.181 * t, s * (0.45 - 0.091 * t)),
    )
    const canard = (t: number, v: number) => {
      const a = smooth(0.088, 0.291, t),
        b = smooth(0.604, 1, t)
      return V(
        -2.21 + 0.216 * t * t + 0.195 * t + 0.084 * v,
        0.271 - 0.107 * a + 0.055 * b + 0.063 * v,
        s * (0.37 + 0.574 * t - 0.029 * v),
      )
    }
    patch(body, 'Front guide', flap, 47, 6, canard, s > 0)
    sweep(body, 'Guide piping', flap, 0.018, (t) => canard(t, 0))
    patch(body, 'End fence', flap, 19, 9, (u, v) =>
      canard(1, u).lerp(splitter(0.972, 0.937 - u * 0.13), v),
    )
    sweep(teku, 'Front marker', stripe, 0.01, (t) => canard(t, 0).add(V(-0.013, 0, s * 0.007)))
    for (let j = 0; j < 2; j++)
      patch(teku, 'Dive plane', carbon, 24, 4, (u, v) => {
        const x = -2.015 + 0.225 * u
        return V(
          x,
          0.17 + 0.073 * j + 0.083 * u * u + 0.011 * v,
          s * (0.793 + 0.129 * u + 0.07 * Math.sin(PI * u) * v),
        )
      })
    // Kamm tail. Leave a pair of clear passages around the exhaust barrels.
    patch(body, 'Tail return', carbon, 34, 10, (u, v) => {
      const p = flank(mix(1.76, TAIL, u), 1, s)
      return p.lerp(V(mix(1.773, 2.113, u), 0.12 + 0.03 * u, s * (0.934 - 0.304 * u ** 3)), v)
    })
    patch(
      body,
      'Rear fascia',
      f.paint,
      38,
      6,
      (u, v) => {
        const p = deck(TAIL, shoulder(TAIL) * u, s)
        return p.lerp(V(2.16 - 0.069 * u * u, 0.397 - 0.016 * u * u, s * 0.695 * u), v)
      },
      s < 0,
    )
    patch(body, 'Rear corner', carbon, 21, 8, (u, v) =>
      V(1.757 + 0.288 * u, 0.078 + 0.242 * v, s * (0.822 - 0.065 * u * u)),
    )
    patch(body, 'Rear mesh', vent, 36, 8, (u, v) =>
      V(2.059 - 0.091 * u ** 4, 0.132 + 0.31 * v, s * 0.856 * u),
    )
    patch(body, 'Light shelf', carbon, 42, 6, (u, v) =>
      V(2.16 - 0.069 * u * u - 0.093 * v, 0.399 - 0.016 * u * u - 0.046 * v, s * 0.696 * u),
    )
    patch(body, 'Diffuser', carbon, 24, 9, (u, v) =>
      V(1.57 + 0.642 * u - 0.087 * v * v, 0.068 + 0.072 * u ** 3, s * 0.906 * v),
    )
    for (let k = 0; k < 5; k++) {
      const z = [0.05, 0.218, 0.492, 0.686, 0.814][k]
      const x = 2.235 - 0.095 * z
      side.panel(
        carbon,
        [
          [1.678, 0.065, z],
          [x, 0.053, z],
          [x, 0.155, z],
          [1.885, 0.12, z],
        ],
        0.006,
        'Diffuser strake',
      )
    }
    patch(apex, 'Spat', lip, 18, 6, (u, v) =>
      V(1.79 + 0.24 * u, 0.11 + 0.117 * v, s * (0.954 - 0.113 * u + 0.022 * v)),
    )
  }
  parts.panel(
    f.dark,
    [
      [1.637, 0.116, -0.526],
      [1.637, 0.116, 0.526],
      [1.637, 0.694, 0.526],
      [1.637, 0.694, -0.526],
    ],
    0.004,
  )
  patch(body, 'Script mount', carbon, 44, 4, (u, v) =>
    V(2.167 - 0.007 * (2 * u - 1) ** 2, 0.41 + v * 0.102, (0.5 - u) * 0.454),
  )
  patch(body, 'Script', logo, 42, 5, (u, v) =>
    V(2.171 - 0.007 * (2 * u - 1) ** 2, 0.412 + v * 0.089, (0.5 - u) * 0.418),
  )
  let mode: Style = 'plain',
    show = true
  function refresh() {
    teku.visible = show && mode === 'teku'
    apex.visible = show && mode === 'apex'
    wing.setStyle(mode, show)
  }
  return {
    setKit(on: boolean) {
      show = on
      refresh()
    },
    setStyle(style: Style) {
      mode = style
      refresh()
      lip.color.setHex(mode === 'teku' ? 0x112452 : mode === 'apex' ? 0xfaf4fe : 0x1d212d)
      flap.color.setHex(mode === 'apex' ? 0xc21eb4 : mode === 'teku' ? 0x0a5acc : 0x262a31)
    },
    lights,
    raiseSpoiler: wing.raiseSpoiler,
  }
}
