import * as T from 'three'
import { V, add, patch, mat, mix, smooth, PI, sweep, type Finish } from './geometry'
import { group, facets, label } from './surfaces'
import { getRear } from './profile'
import type { Style } from './car'

const BOTTOM = 0.155
const WIDTH = 0.983
const ARCH = 0.766
const BELT = 0.665
const depth = (z: number, y: number) =>
  2.285 -
  0.065 * z ** 4 +
  0.039 * smooth(0.666, 0.578, y) * smooth(0.284, 0.447, y) -
  0.037 * smooth(0.374, 0.155, y)
const topY = (t: number) => 1.013 - 0.023 - 0.071 * t ** 5.5
const opening = (z: number) => 0.404 + 0.012 * (z / ARCH) ** 2

export function createTail(body: T.Group, f: Finish) {
  const root = group(body, 'Chicane • rear clip')
  const team = group(root, 'Team • luminous diffuser', true)
  const carbon = group(root, 'Sakura • track diffuser', true)
  const { paint, dark, seal, chrome } = f
  const alloy = mat(0x95a7bc, 0.84, 0.279),
    smoke = mat(0x343744, 0.74, 0.272),
    ruby = mat(0xb80a15, 0.39, 0.18),
    stop = mat(0xeb0a0b, 0.19, 0.227),
    pilot = mat(0xff7213, 0.27, 0.28),
    heat = mat(0x371319, 0.21, 0.406),
    gunmetal = mat(0x22252f, 0.77, 0.197),
    amber = mat(0xfc7e16, 0.38, 0.242)
  // Dedicated materials keep the temperature bands independent of the brake lights.
  const plating = mat(0x787e8c, 0.85, 0.24),
    rim = chrome.clone(),
    blue = mat(0x2295e5, 0.81, 0.21),
    purple = mat(0x6a48b7, 0.78, 0.244),
    bronze = mat(0xc6954e, 0.79, 0.272),
    heatShield = mat(0x262731, 0.71, 0.34)
  plating.name = 'Exhaust • outer finish'
  rim.name = 'Exhaust • rolled edge'
  blue.name = 'Team • blue titanium'
  purple.name = 'Team • violet heat band'
  bronze.name = 'Sakura • bronze ferrule'
  heatShield.name = 'Sakura • black ceramic'
  ruby.name = 'Chicane • ruby optics'
  stop.name = 'Chicane • brake rings'
  pilot.name = 'Rear markers'
  heat.name = 'Exhaust heat'
  stop.emissive.setHex(0xff0604)
  ruby.emissive.setHex(0xff0309)
  amber.emissive.setHex(0xff4f00)

  // Revolve a meridian around the length of the car. Profiles progress from
  // the flange towards the bore. The lamps and pipes are distinct hollow parts.
  function radial(
    name: string,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    profile: [number, number][],
    n = 44,
    parent = root,
  ) {
    patch(parent, name, m, n, profile.length - 1, (u, v) => {
      const [r, d] = profile[Math.round(v * (profile.length - 1))]
      return V(x + d, y + r * Math.cos(2 * PI * u), z + r * Math.sin(2 * PI * u))
    })
  }
  for (const s of [-1, 1]) {
    const face = (z: number, y: number, offset = 0) => V(depth(z, y) + offset, y, s * z)
    // Blend the rear deck into the corner using the same profile as the side returns.
    const deck = (u: number, t: number) => {
      const start = getRear(t, s),
        end = face(WIDTH * t, topY(t))
      return V(
        mix(start.x, end.x, Math.sin((u * PI) / 2)),
        mix(start.y, end.y, u ** 4),
        mix(start.z, end.z, u ** 2.57),
      )
    }
    patch(root, 'Boot • rolled edge', paint, 15, 48, deck, s > 0)
    const side = (u: number, y: number) => {
      const p = deck(u, 1)
      p.y = y
      p.x += u * u * (depth(WIDTH, y) - depth(WIDTH, topY(1)))
      return p
    }
    for (const [a, b, n] of [
      [BOTTOM, opening(ARCH), 12],
      [opening(ARCH), BELT, 19],
      [BELT, 0.891, 9],
      [0.891, topY(1), 6],
    ]) {
      patch(
        root,
        'Rear quarter return',
        paint,
        15,
        n,
        (u, v) => side(u, mix(a, b === topY(1) ? deck(u, 1).y : b, v)),
        s < 0,
      )
    }
    const jamb = (u: number, v: number) =>
      face(mix(0.503 + 0.036 * v, 0.929 - 0.042 * v, u), mix(BELT, 0.948 - 0.057 * u, v))
    // Keep the surrounding painted panel continuous at all four corners of
    // each trapezoidal opening.
    const strip = (a: number, b: number, y0: number, y1: number, m: T.Material, name: string) => {
      patch(
        root,
        name,
        m,
        20,
        6,
        (u, v) => {
          const z = mix(a, b, u)
          return face(z, mix(mix(y0, y1, u), topY(z / WIDTH), v))
        },
        s > 0,
      )
    }
    strip(0, 0.539, 0.948, 0.948, paint, 'Boot lid')
    strip(0.539, 0.887, 0.948, 0.891, paint, 'Upper return')
    strip(0.887, WIDTH, 0.891, 0.891, paint, 'Cheek')
    patch(
      root,
      'Plate carrier',
      paint,
      24,
      9,
      (u, v) =>
        face(
          (0.503 + 0.036 * v) * u,
          mix(BELT, 0.948, v),
          -0.018 * Math.sin(v * PI) * (1 - u ** 5),
        ),
      s > 0,
    )
    patch(
      root,
      'Lamp corner',
      paint,
      6,
      9,
      (u, v) => face(mix(0.929 - 0.042 * v, WIDTH, u), mix(BELT, 0.891, v)),
      s > 0,
    )
    // Hand-formed lamp bucket. A narrow silver lip follows the faceted recess.
    const pocket = (u: number, v: number, t: number) => {
      const p = jamb(u, v)
      return V(mix(p.x, 2.205, t), mix(p.y, 0.8, t * 0.124), mix(p.z, 0.705 * s, t * 0.117))
    }
    for (const b of [0, 1]) {
      for (const [t0, t1, m] of [
        [0, 0.13, paint],
        [0.13, 0.23, alloy],
        [0.23, 1, dark],
      ] as const) {
        patch(root, 'Tail lamp return', m, 21, 1, (u, v) => pocket(u, b, mix(t0, t1, v)))
        patch(root, 'Lamp sidewall', m, 1, 9, (u, v) => pocket(b, v, mix(t0, t1, u)))
      }
    }
    patch(root, 'Graphite insert', gunmetal, 19, 7, (u, v) => pocket(u, v, 1), s > 0)
    const cx = 2.216,
      cy = 0.798,
      cz = s * 0.676
    radial('Optics • gasket', seal, cx, cy, cz, [
      [0.124, -0.013],
      [0.124, 0.021],
      [0.119, 0.031],
      [0.087, 0.046],
    ])
    radial('Turned lamp bezel', chrome, cx, cy, cz, [
      [0.12, 0.025],
      [0.119, 0.033],
      [0.115, 0.037],
      [0.111, 0.034],
      [0.108, 0.031],
    ])
    radial('Lens base', dark, cx, cy, cz, [
      [0.114, 0.031],
      [0.099, 0.043],
      [0.059, 0.043],
      [0.051, 0.039],
    ])
    radial('Tail lamp • tinted diffuser', ruby, cx, cy, cz, [
      [0.111, 0.032],
      [0.107, 0.039],
      [0.101, 0.044],
      [0.096, 0.046],
      [0.073, 0.046],
      [0.064, 0.041],
      [0.062, 0.039],
    ])
    radial('Ring light', stop, cx, cy, cz, [
      [0.098, 0.043],
      [0.096, 0.048],
      [0.087, 0.049],
      [0.083, 0.045],
    ])
    radial('Inner light guide', stop, cx, cy, cz, [
      [0.076, 0.044],
      [0.073, 0.047],
      [0.069, 0.046],
      [0.065, 0.04],
    ])
    patch(root, 'Fresnel facets', ruby, 96, 2, (u, v) => {
      const a = 2 * PI * u,
        r = 0.099 + 0.009 * v
      return V(
        cx + 0.045 - 0.003 * v + 0.0019 * Math.cos(48 * a),
        cy + r * Math.cos(a),
        cz + r * Math.sin(a),
      )
    })
    radial('Obsidian optic well', gunmetal, cx, cy, cz, [
      [0.062, 0.042],
      [0.059, 0.045],
      [0.047, 0.046],
      [0.042, 0.044],
    ])
    radial('Centre optic', ruby, cx, cy, cz, [
      [0.046, 0.044],
      [0.043, 0.048],
      [0.035, 0.052],
      [0.027, 0.053],
      [0.024, 0.05],
      [0.017, 0.055],
      [0, 0.055],
    ])
    for (let j = 0; j < 12; j++) {
      const a = (2 * PI * j) / 12
      patch(root, 'Brake emitter', stop, 4, 1, (u, v) => {
        const t = a + u * 0.334,
          r = 0.026 + 0.009 * v
        return V(cx + 0.054, cy + r * Math.cos(t), cz + r * Math.sin(t))
      })
    }
    for (let j = 0; j < 4; j++) {
      const y = 0.718 + j * 0.039
      patch(
        root,
        'Outboard reflector',
        j < 2 ? alloy : amber,
        3,
        3,
        (u, v) => {
          const z = 0.821 + 0.047 * u - (j + v) * 0.0047
          return V(2.219 + 0.005 * Math.sin(v * PI), y + 0.026 * v - 0.012 * u, z * s)
        },
        s > 0,
      )
    }
    // Fold the body-colour crash bar over the upper edge of the diffuser opening.
    patch(
      root,
      'Rear crash bar',
      paint,
      40,
      19,
      (u, v) => {
        const z = u * ARCH
        return face(z, mix(opening(z), BELT, v))
      },
      s > 0,
    )
    patch(
      root,
      'Outer crash bar',
      paint,
      16,
      19,
      (u, v) => face(mix(ARCH, WIDTH, u), mix(opening(ARCH), BELT, v)),
      s > 0,
    )
    patch(
      root,
      'Outer valance',
      paint,
      16,
      12,
      (u, v) => face(mix(ARCH, WIDTH, u), mix(BOTTOM, opening(ARCH), v)),
      s > 0,
    )
    patch(
      root,
      'Rear quarter • floor',
      f.carbon,
      15,
      10,
      (u, v) => {
        const a = face(ARCH, BOTTOM)
        a.x = mix(2.084, a.x, u)
        return a.lerp(side(u, BOTTOM), v)
      },
      s > 0,
    )
    patch(root, 'Diffuser reveal', f.carbon, 32, 2, (u, v) => {
      const z = ARCH * u
      const p = face(z, opening(z))
      return p.lerp(V(2.145, opening(z) - 0.04, z * s), v)
    })
    patch(root, 'Diffuser jamb', dark, 4, 11, (u, v) => {
      const p = face(ARCH, mix(BOTTOM, opening(ARCH), v))
      return p.lerp(V(2.145, mix(0.141, opening(ARCH) - 0.04, v), ARCH * s), u)
    })
    // Two dark, lined exhausts with rolled hems and a glowing ceramic core.
    const x = 2.221,
      y = 0.273,
      z = 0.516 * s
    radial('Exhaust insert', seal, x, y, z, [
      [0.118, -0.081],
      [0.116, 0.022],
      [0.1, 0.027],
      [0.097, -0.012],
    ])
    radial('Titanium exhaust shell', plating, x, y, z, [
      [0.1, -0.066],
      [0.099, 0.064],
      [0.095, 0.081],
      [0.09, 0.089],
      [0.084, 0.081],
    ])
    radial('Bright rolled lip', rim, x, y, z, [
      [0.1, 0.061],
      [0.101, 0.089],
      [0.098, 0.095],
      [0.094, 0.098],
      [0.087, 0.098],
      [0.081, 0.093],
      [0.079, 0.088],
    ])
    radial('Ceramic liner', dark, x, y, z, [
      [0.083, 0.092],
      [0.078, 0.081],
      [0.074, 0.019],
      [0.068, -0.015],
    ])
    radial('Hot turbine chamber', heat, x, y, z, [
      [0.074, 0.047],
      [0.069, 0.026],
      [0.065, 0.004],
      [0.051, -0.012],
      [0.044, -0.019],
      [0, -0.019],
    ])
    radial('Exhaust centre', seal, x, y, z, [
      [0.036, -0.014],
      [0.032, -0.001],
      [0, 0.002],
    ])
    radial(
      'Heat zone • violet',
      purple,
      x,
      y,
      z,
      [
        [0.101, 0.027],
        [0.102, 0.032],
        [0.102, 0.053],
        [0.1, 0.064],
      ],
      44,
      team,
    )
    radial(
      'Heat zone • blue',
      blue,
      x,
      y,
      z,
      [
        [0.102, 0.052],
        [0.103, 0.057],
        [0.103, 0.076],
        [0.101, 0.087],
      ],
      44,
      team,
    )
    radial(
      'Heat zone • blue lip',
      blue,
      x,
      y,
      z,
      [
        [0.094, 0.097],
        [0.092, 0.099],
        [0.089, 0.099],
        [0.086, 0.097],
      ],
      44,
      team,
    )
    radial(
      'Heat shield',
      heatShield,
      x,
      y,
      z,
      [
        [0.101, 0.019],
        [0.105, 0.027],
        [0.105, 0.083],
        [0.102, 0.091],
        [0.096, 0.096],
      ],
      44,
      carbon,
    )
    radial(
      'Shield band',
      bronze,
      x,
      y,
      z,
      [
        [0.105, 0.029],
        [0.106, 0.032],
        [0.106, 0.047],
        [0.105, 0.05],
      ],
      44,
      carbon,
    )
    for (let i = 0; i < 10; i++) {
      const a = (PI * i) / 5
      const dot = add(
        carbon,
        'Cap screws',
        new T.CylinderGeometry(0.0035, 0.0035, 0.004, 6),
        alloy,
        x + 0.099,
        y + 0.091 * Math.cos(a),
        z + 0.091 * Math.sin(a),
      )
      dot.rotation.z = PI / 2
    }
    // A dark reveal frames the Team light blade without painting over the reflectors.
    for (const [m, w, y0, d] of [
      [gunmetal, 0.052, 0.568, 0.003],
      [pilot, 0.014, 0.588, 0.006],
    ] as const) {
      patch(
        team,
        'Team • tail light blade',
        m,
        44,
        4,
        (u, v) => face(0.066 + 0.842 * u, y0 + 0.045 * u ** 3 + w * v * (1 - 0.63 * u ** 8), d),
        s > 0,
      )
    }
    // Thin trailing graphics lead into the central rain lamp.
    patch(
      carbon,
      'Sakura • bumper spear',
      f.orange,
      44,
      4,
      (u, v) => face(0.137 + 0.807 * u, 0.469 + 0.127 * u + 0.035 * v * (1 - u ** 3), 0.004),
      s > 0,
    )
    patch(
      carbon,
      'Sakura • bumper stripe',
      f.accent,
      44,
      3,
      (u, v) => face(0.145 + 0.72 * u, 0.511 + 0.114 * u + 0.009 * v, 0.006),
      s > 0,
    )
    const { beam, panel } = facets(root, s)
    const race = facets(carbon, s)
    const neon = facets(team, s)
    for (const z of [0.17, 0.353, 0.681]) {
      panel(
        f.carbon,
        [
          [2.095, 0.143, z],
          [2.308, 0.209, z],
          [2.309, 0.089, z],
          [2.216, 0.087, z],
          [2.093, 0.12, z],
        ],
        0.003,
      )
      beam(smoke, [2.307, 0.206, z], [2.309, 0.089, z], 0.008, 0.005)
    }
    race.panel(
      f.carbon,
      [
        [2.063, 0.146, 0.832],
        [2.246, 0.191, 0.819],
        [2.286, 0.103, 0.861],
        [2.179, 0.101, 0.855],
        [2.046, 0.117, 0.826],
      ],
      0.006,
    )
    race.panel(
      f.carbon,
      [
        [2.045, 0.121, 0.847],
        [2.272, 0.124, 0.84],
        [2.299, 0.129, 1.053],
        [2.061, 0.145, 1.089],
      ],
      0.005,
    )
    race.panel(
      f.carbon,
      [
        [2.063, 0.144, 1.085],
        [2.244, 0.274, 1.012],
        [2.299, 0.129, 1.054],
      ],
      0.005,
    )
    race.beam(f.accent, [2.059, 0.143, 1.087], [2.3, 0.127, 1.057], 0.007)
    for (const v of [0.082, 0.26]) {
      race.panel(
        f.carbon,
        [
          [2.095, 0.135, v],
          [2.325, 0.236, v],
          [2.325, 0.065, v],
          [2.188, 0.079, v],
          [2.087, 0.114, v],
        ],
        0.005,
      )
      race.beam(f.accent, [2.325, 0.234, v], [2.325, 0.068, v], 0.006)
    }
    for (let i = 0; i < 4; i++) {
      const w = 0.036 + 0.086 * i
      neon.panel(
        f.carbon,
        [
          [2.07, 0.141, w - 0.015],
          [2.314, 0.236, w],
          [2.302, 0.114, w + 0.036],
          [2.07, 0.115, w + 0.018],
        ],
        0.003,
      )
      neon.beam(pilot, [2.314, 0.234, w], [2.305, 0.113, w + 0.036], 0.005)
    }
    neon.panel(
      f.dark,
      [
        [2.081, 0.17, 0.753],
        [2.264, 0.178, 0.765],
        [2.304, 0.105, 0.881],
        [2.091, 0.118, 0.934],
      ],
      0.005,
    )
    neon.beam(pilot, [2.266, 0.181, 0.765], [2.306, 0.105, 0.881], 0.006)
    for (let i = 0; i < 3; i++) {
      const y = 0.225 + i * 0.047
      patch(
        team,
        'Team • jamb insert',
        pilot,
        8,
        2,
        (u, v) => face(0.803 + 0.13 * u, y + 0.016 * v + 0.021 * u, 0.002),
        s > 0,
      )
    }
    // Side reflectors sit in the painted crash bar.
    for (const m of [dark, ruby])
      patch(
        root,
        'Bumper marker',
        m,
        15,
        4,
        (u, v) => {
          const inset = m === ruby ? 0.005 : 0
          const t = mix(0.754 + inset, 0.939 - inset, u)
          return face(
            t,
            0.454 + u * 0.021 + inset + v * (0.026 - 2 * inset),
            m === ruby ? 0.006 : 0.003,
          )
        },
        s > 0,
      )
  }
  patch(
    root,
    'Diffuser • back',
    seal,
    26,
    5,
    (u, v) => {
      const z = (u * 2 - 1) * ARCH
      return V(2.145, mix(0.141, opening(z) - 0.04, v), z)
    },
    true,
  )
  patch(root, 'Floor pan', f.carbon, 18, 5, (u, v) =>
    V(mix(2.084, 2.145, u), mix(BOTTOM, 0.141, u), ARCH * (2 * v - 1)),
  )
  patch(root, 'Venturi ramp', f.carbon, 14, 36, (u, v) => {
    const z = (2 * v - 1) * ARCH
    return V(mix(2.14, 2.293 - 0.018 * z * z, u), 0.139 + 0.045 * u ** 2, z)
  })
  patch(root, 'Undertray • diffuser', f.carbon, 8, 36, (u, v) => {
    const z = (2 * v - 1) * ARCH
    return V(mix(2.14, 2.291 - 0.018 * z * z, u), 0.139 + 0.008 * u, z)
  })
  patch(root, 'Venturi • lip', gunmetal, 36, 4, (u, v) => {
    const z = (u * 2 - 1) * ARCH
    return V(2.293 - 0.018 * z * z - 0.002 * v, 0.184 - 0.037 * v, z)
  })
  for (let i = -13; i <= 13; i++) {
    const z = i * 0.054
    if (Math.abs(Math.abs(z) - 0.516) < 0.121) continue
    patch(root, 'Cooling grille', smoke, 1, 3, (u, v) =>
      V(2.154, 0.198 + 0.169 * v, 0.004 * u + z + 0.028 * v),
    )
  }
  for (let i = 0; i < 4; i++)
    patch(root, 'Floating grille bar', gunmetal, 5, 2, (u, v) =>
      V(2.153 + 0.005 * v, 0.217 + 0.042 * i + 0.012 * v, (u * 2 - 1) * ARCH),
    )
  // Compact FIA-style rain lamp, with individually inset diodes.
  add(
    carbon,
    'Rain light • housing',
    new T.BoxGeometry(0.038, 0.108, 0.211),
    gunmetal,
    2.32,
    0.513,
    0,
  )
  add(
    carbon,
    'Rain light • rubber seal',
    new T.BoxGeometry(0.012, 0.086, 0.177),
    seal,
    2.341,
    0.513,
    0,
  )
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 7; i++) {
      const lens = add(
        carbon,
        'Rain light • diode',
        new T.CylinderGeometry(0.009, 0.01, 0.012, 10),
        stop,
        2.35,
        0.489 + j * 0.024,
        (i - 3) * 0.024,
      )
      lens.rotation.z = PI / 2
    }
  for (const s of [-1, 1]) {
    const screw = add(
      carbon,
      'Rain light • screw',
      new T.CylinderGeometry(0.006, 0.006, 0.009, 6),
      alloy,
      2.34,
      0.513,
      s * 0.097,
    )
    screw.rotation.z = PI / 2
  }
  const plaque = label('Chicane • wordmark', 1024, 248, (c) => {
    c.fillStyle = '#f5f6ff'
    c.font = 'italic 900 110px Arial'
    c.textAlign = 'center'
    c.translate(512, 0)
    c.scale(900 / c.measureText('CHICANE').width, 1)
    c.fillText('CHICANE', 0, 144)
    c.font = 'bold 38px Arial'
    c.fillStyle = '#bccde8'
    c.fillText('T  E  K  U    /    M R', 0, 211)
  })
  function plate(m: T.Material, w: number, h: number, offset: number, y: number) {
    patch(root, 'Registration • Chicane', m, 20, 5, (u, v) => {
      const z = (0.5 - u) * w,
        dy = (v - 0.5) * h
      return V(depth(z, y + dy) + offset, y + dy, z)
    })
  }
  plate(seal, 0.662, 0.195, 0.002, 0.8)
  plate(smoke, 0.644, 0.184, 0.006, 0.8)
  plate(chrome, 0.629, 0.166, 0.009, 0.8)
  plate(dark, 0.617, 0.153, 0.01, 0.8)
  plate(plaque, 0.571, 0.141, 0.012, 0.8)
  for (const s of [-1, 1])
    radial(
      'Fastener',
      alloy,
      2.296,
      0.8,
      0.291 * s,
      [
        [0.008, -0.003],
        [0.007, 0.004],
        [0, 0.006],
      ],
      10,
    )
  plate(stop, 0.365, 0.011, 0.005, 0.949)
  sweep(
    root,
    'Boot panel gap',
    dark,
    0.003,
    (t) => {
      const z = (t * 2 - 1) * 0.514
      return V(depth(z, BELT), BELT, z)
    },
    27,
  )
  let mode: Style = 'plain',
    kit = true
  function setKit(on: boolean) {
    kit = on
    team.visible = kit && mode === 'team'
    carbon.visible = kit && mode === 'sakura'
  }
  function setStyle(style: Style) {
    mode = style
    plating.color.setHex(mode === 'team' ? 0x145aa1 : mode === 'sakura' ? 0x17171b : 0x343744)
    rim.color.setHex(mode === 'team' ? 0x56d6ff : mode === 'sakura' ? 0xeeac8b : 0xcacaca)
    rim.metalness = mode === 'plain' ? 0.988 : 0.821
    rim.roughness = mode === 'sakura' ? 0.256 : 0.151
    const marker = mode === 'team' ? 0x05adff : mode === 'sakura' ? 0xff3378 : 0xff590b
    pilot.color.setHex(marker)
    pilot.emissive.setHex(marker)
    heat.emissive.setHex(mode === 'team' ? 0x00bdff : mode === 'sakura' ? 0xfc25b1 : 0xff770e)
    setKit(kit)
  }
  function lights(low: boolean, brake = false, high = false, park = false) {
    const on = low || high || park
    stop.emissiveIntensity = brake ? 4.5 : on ? 2.2 : 0.176
    ruby.emissiveIntensity = brake ? 1.807 : on ? 0.342 : 0.045
    amber.emissiveIntensity = on ? 0.533 : 0.024
  }
  function setBoost(level: number) {
    pilot.emissiveIntensity = 0.478 + level * 2.84
    heat.emissiveIntensity = 0.016 + 8.18 * level ** 2
  }
  setStyle(mode)
  lights(false)
  setBoost(0)
  return { setStyle, setKit, lights, setBoost }
}
