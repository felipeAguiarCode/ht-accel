import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, type XYZ, add, clamp, mat, patch, PI, V, trace, tex } from './geometry'
import { group, label } from './surfaces'
import type { Style } from './car'

type FinishMat = T.MeshStandardMaterial
type Unit = { name: string; x: number; z: number; radius: number }
const STAGE_HALF_WIDTH = 0.737
const SLOPE_LENGTH = Math.hypot(0.63, 0.32)
const LOW_DRIVERS: Unit[] = [
  { name: 'Driver_L', x: 0.357, z: 0.35, radius: 0.304 },
  { name: 'Driver_R', x: 0.357, z: -0.35, radius: 0.304 },
]
const FLAT_DRIVERS: Unit[] = [
  { name: 'Driver_C', x: 0.309, z: 0, radius: 0.269 },
  { name: 'Mid_L', x: 0.26, z: 0.483, radius: 0.172 },
  { name: 'Mid_R', x: 0.26, z: -0.483, radius: 0.172 },
]
function metal(name: string, tone: number, metalness: number, rough: number) {
  const m = mat(tone, metalness, rough)
  m.name = 'Bassline • ' + name
  return m
}
function lamp(name: string, tone: number) {
  const m = metal(name, tone, 0.18, 0.217)
  m.emissive.setHex(tone)
  return m
}
function materials(f: Finish) {
  const emblem = label('Teku • dust cap', 512, 352, (c) => {
    c.fillStyle = '#f1f6fd'
    c.fill(
      new Path2D(
        'M448 96 C395 41 315 26 251 37 C153 44 80 109 79 177 C78 241 151 286 247 296 C333 301 429 265 483 177 C452 272 332 334 212 321 C108 310 12 261 17 179 C21 92 139 17 257 14 C348 9 417 42 448 96 Z',
      ),
    )
    c.fill(
      new Path2D(
        'M154 99 Q232 42 373 77 L406 96 Z M145 110 L414 108 L430 136 L286 138 Q242 219 173 248 Q122 220 122 176 L163 176 L178 206 L251 139 L124 142Z M207 252 Q335 286 424 197 L331 197 L304 233 L267 227 L325 147 L438 147 L441 181 Q370 302 192 266 Z',
      ),
    )
  })
  emblem.metalness = 0.53
  const plate = label('Bassline • amplifier mark', 1024, 190, (c) => {
    c.fillStyle = '#c6d6eb'
    c.translate(509, 0)
    c.transform(1, 0, -0.215, 1, 0, 0)
    c.textAlign = 'center'
    c.font = 'bold 151px Arial'
    c.fillText('TEKU', -161, 151, 473)
    c.fillRect(79, 40, 5, 107)
    c.font = 'bold 57px Arial'
    c.fillText('POWER', 282, 85, 365)
    c.font = 'bold 54px Arial'
    c.fillText('B L  •  0 9', 277, 149, 372)
  })
  const display = label('Bassline • console', 512, 148, (c) => {
    c.fillStyle = '#f4faff'
    c.textAlign = 'center'
    c.font = 'italic 900 84px Arial'
    c.fillText('BASSLINE', 256, 75, 496)
    c.fillStyle = '#9ea5ba'
    c.font = 'bold 39px Arial'
    c.fillText('S O U N D   S Y S T E M', 256, 134, 480)
  })
  const panel = metal('Deck composite', 0x222632, 0.34, 0.405)
  // Die-stamped perforations. The texture is tiled in physical deck coordinates.
  const surface = tex(128, 128, (c) => {
    c.fillStyle = '#e5e5e5'
    c.fillRect(0, 0, 128, 128)
    for (let col = -1; col <= 8; col++) {
      for (let row = -1; row <= 8; row++) {
        const x = col * 16 + (row % 2 === 0 ? 0 : 8)
        const y = row * 16
        const bevel = c.createLinearGradient(x, y - 4, x, y + 4)
        bevel.addColorStop(0, '#969696')
        bevel.addColorStop(0.77, '#c9c9c9')
        bevel.addColorStop(1, '#ffffff')
        c.fillStyle = bevel
        c.beginPath()
        c.arc(x, y, 5, 0, 2 * PI)
        c.fill()
        c.fillStyle = '#666666'
        c.beginPath()
        c.arc(x, y, 3.6, 0, 2 * PI)
        c.fill()
      }
    }
  })
  surface.wrapS = surface.wrapT = T.RepeatWrapping
  surface.repeat.set(13, 13)
  panel.map = surface
  return {
    f,
    emblem,
    plate,
    display,
    panel,
    flake: metal('Cone graphite', 0x333941, 0.35, 0.389),
    cap: metal('Dust dome', 0x21232c, 0.495, 0.264),
    rubber: metal('Suspension', 0x13141a, 0.074, 0.52),
    alloy: metal('Machined surround', 0xcdd0d7, 0.869, 0.217),
    frame: metal('Basket', 0x363f49, 0.713, 0.317),
    sink: metal('Heatsink', 0x555861, 0.833, 0.346),
    guide: lamp('Speaker light guide', 0x1175ff),
    led: lamp('Deck LEDs', 0xff6709),
    aux: lamp('Satellite halos', 0xff197f),
  }
}
type Palette = ReturnType<typeof materials>
function box(g: T.Group, m: FinishMat, p: XYZ, d: XYZ, r = 0) {
  const geometry = r ? new RoundedBoxGeometry(...d, 1, r) : new T.BoxGeometry(...d)
  return add(g, m.name, geometry, m, ...p)
}
function lathe(g: T.Group, m: FinishMat, path: [number, number][], n: number) {
  return add(
    g,
    m.name,
    new T.LatheGeometry(
      path.map((a) => new T.Vector2(...a)),
      n,
    ),
    m,
  )
}
function washer(g: T.Group, m: FinishMat, r: number, w: number, h: number, n: number) {
  const pipe = add(g, m.name, new T.TorusGeometry(r, w, 6, n), m, 0, h, 0)
  pipe.rotation.x = -PI / 2
}
function decal(g: T.Group, m: FinishMat, x: number, y: number, z: number, w: number, h: number) {
  return patch(g, m.name, m, 1, 1, (u, v) => V(x + (0.5 - v) * h, y, z + (0.5 - u) * w))
}
// Holes through both inclined and flat baffles give the cones real excursion
// space. The local Y axis is perpendicular to the mounting surface.
function baffle(g: T.Group, m: Palette, length: number, openings: Unit[]) {
  const s = new T.Shape()
  const width = STAGE_HALF_WIDTH
  s.moveTo(0, -width)
  s.lineTo(0, width)
  s.lineTo(length, width)
  s.lineTo(length, -width)
  s.closePath()
  for (const { x, z, radius } of openings) {
    const path = new T.Path()
    path.absarc(x, -z, radius * 0.832, 0, 2 * PI, false)
    s.holes.push(path)
  }
  const slab = add(
    g,
    'Inset acoustic baffle',
    new T.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: false, curveSegments: 32 }),
    m.panel,
    0,
    -0.024,
    0,
  )
  slab.rotation.x = -PI / 2
  for (const x of [0.032, length - 0.032]) {
    for (const z of [-0.646, 0.646]) {
      add(
        g,
        'Baffle fastener',
        new T.CylinderGeometry(0.012, 0.012, 0.004, 12),
        m.sink,
        x,
        0.002,
        z,
      )
      add(g, 'Baffle recess', new T.CylinderGeometry(0.006, 0.006, 0.002, 6), m.f.seal, x, 0.004, z)
    }
  }
  for (const sign of [-1, 1]) {
    box(g, m.f.paint, [length * 0.5, -0.005, sign * 0.715], [length, 0.025, 0.044], 0.005)
    box(g, m.f.seal, [length * 0.5, 0.0002, sign * 0.687], [length, 0.004, 0.016])
    box(g, m.guide, [length * 0.5, 0.0025, sign * 0.687], [length - 0.02, 0.003, 0.005])
  }
}
function driver(frame: T.Group, p: Palette, u: Unit) {
  const small = u.radius < 0.2
  const count = small ? 48 : 72
  const g = group(frame, 'Basket • ' + u.name)
  g.position.set(u.x, 0, u.z)
  g.scale.setScalar(u.radius)
  lathe(
    g,
    p.frame,
    [
      [0.002, -0.39],
      [0.594, -0.39],
      [0.798, -0.21],
      [0.815, -0.071],
      [0.87, -0.012],
      [0.991, 0.001],
      [1, 0.019],
      [0.99, 0.052],
      [0.81, 0.051],
      [0.81, -0.02],
    ],
    count,
  )
  lathe(
    g,
    p.alloy,
    [
      [0.992, 0.028],
      [0.998, 0.051],
      [0.975, 0.068],
      [0.882, 0.068],
      [0.855, 0.052],
      [0.84, 0.01],
    ],
    count,
  )
  washer(g, p.f.chrome, 0.988, 0.008, 0.056, count)
  washer(g, p.guide, 0.861, 0.02, 0.074, count)
  // Rolled rubber overlaps the piston edge even at peak stroke.
  lathe(
    g,
    p.rubber,
    [
      [0.851, 0.038],
      [0.838, 0.089],
      [0.814, 0.124],
      [0.776, 0.148],
      [0.735, 0.151],
      [0.695, 0.133],
      [0.675, 0.095],
      [0.658, 0.028],
      [0.666, -0.042],
      [0.692, -0.085],
    ],
    count,
  )
  const n = small ? 8 : 12
  for (let i = 0; i < n; i++) {
    const a = (2 * PI * (i + 0.5)) / n
    const x = Math.cos(a) * 0.928,
      z = Math.sin(a) * 0.928
    add(g, 'Socket head', new T.CylinderGeometry(0.034, 0.035, 0.012, 10), p.frame, x, 0.072, z)
    add(g, 'Hex recess', new T.CylinderGeometry(0.019, 0.019, 0.006, 6), p.f.seal, x, 0.079, z)
  }
  const piston = group(g, u.name, true)
  lathe(
    piston,
    p.flake,
    [
      [0.68, 0.053],
      [0.653, 0.022],
      [0.617, -0.034],
      [0.553, -0.093],
      [0.477, -0.148],
      [0.389, -0.182],
      [0.281, -0.196],
      [0.251, -0.198],
    ],
    count,
  )
  lathe(
    piston,
    p.rubber,
    [
      [0.327, -0.176],
      [0.305, -0.158],
      [0.275, -0.162],
      [0.266, -0.205],
    ],
    count,
  )
  lathe(
    piston,
    p.cap,
    [
      [0.304, -0.173],
      [0.289, -0.115],
      [0.258, -0.065],
      [0.21, -0.035],
      [0.17, -0.026],
      [0.14, -0.025],
      [0.0001, -0.025],
    ],
    count,
  )
  washer(piston, p.led, 0.292, 0.011, -0.107, count)
  decal(piston, p.emblem, 0, -0.021, 0, 0.35, 0.238)
  return piston
}
function amplifiers(g: T.Group, p: Palette) {
  for (const s of [-1, 1]) {
    const z = 0.409 * s
    box(g, p.f.seal, [0.862, 0.01, z], [0.465, 0.03, 0.453], 0.014)
    box(g, p.frame, [0.862, 0.037, z], [0.443, 0.057, 0.427], 0.017)
    box(g, p.f.accent, [0.862, 0.061, z], [0.367, 0.019, 0.405], 0.009)
    for (const edge of [-1, 1]) {
      for (let i = 0; i < 17; i++) {
        box(g, p.sink, [0.862, 0.072, z + edge * (0.072 + 0.0076 * i)], [0.363, 0.019, 0.0043])
      }
      for (const x of [0.669, 1.055]) {
        add(
          g,
          'Amplifier bolt',
          new T.CylinderGeometry(0.009, 0.009, 0.006, 9),
          p.alloy,
          x,
          0.068,
          z + edge * 0.177,
        )
        add(
          g,
          'Amplifier bolt recess',
          new T.CylinderGeometry(0.005, 0.005, 0.003, 6),
          p.f.seal,
          x,
          0.072,
          z + edge * 0.177,
        )
      }
      const offset = 0.058 * edge
      box(g, p.guide, [0.862, 0.08, z + offset], [0.328, 0.009, 0.005])
    }
    box(g, p.f.dark, [0.862, 0.073, z], [0.368, 0.014, 0.108], 0.005)
    box(g, p.f.carbon, [0.862, 0.081, z], [0.348, 0.008, 0.088])
    // Amplifier markings read across the car from each respective side.
    const mark = decal(g, p.plate, 0.862, 0.086, z, 0.284, 0.055)
    mark.geometry
      .translate(-0.862, 0, -z)
      .rotateY((-s * PI) / 2)
      .translate(0.862, 0, z)
    for (let i = 0; i < 4; i++) {
      const offset = s * (0.246 + 0.022 * i)
      const finish = i === 0 ? p.f.orange : i === 1 ? p.f.dark : p.alloy
      trace(
        g,
        'Copper loom',
        finish,
        i < 2 ? 0.008 : 0.005,
        [
          V(0.648, 0.043, offset),
          V(0.606, 0.046, offset),
          V(0.572, 0.034, offset),
          V(0.559, -0.007, offset),
        ],
        7,
        false,
        9,
      )
      box(g, p.sink, [0.64, 0.042, offset], [0.02, 0.021, 0.021], 0.004)
    }
    const pod = group(g, 'Signal rail')
    pod.position.set(0.982, 0, s * 0.641)
    box(pod, p.f.dark, [0.049, 0.016, 0], [0.134, 0.04, 0.034], 0.006)
    for (let i = 0; i < 8; i++) {
      box(pod, i === 7 ? p.led : p.guide, [i * 0.014, 0.036, 0], [0.007, 0.012, 0.014])
    }
  }
  box(g, p.frame, [0.852, 0.028, 0], [0.48, 0.067, 0.33], 0.019)
  box(g, p.f.dark, [0.852, 0.063, 0], [0.451, 0.012, 0.31], 0.005)
  decal(g, p.display, 0.684, 0.072, 0, 0.221, 0.061)
  for (const side of [-1, 1]) {
    box(g, p.guide, [0.845, 0.071, 0.142 * side], [0.394, 0.006, 0.003])
    box(g, p.alloy, [0.844, 0.071, 0.123 * side], [0.197, 0.003, 0.002])
  }
  const cells = Array.from({ length: 10 }, (_, i) => {
    const m = lamp('VU ' + (i + 1), 0x0caaff)
    for (const s of [-1, 1]) {
      box(g, m, [0.944 - i * 0.022, 0.071, s * 0.06], [0.014, 0.004, 0.091])
    }
    return m
  })
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 0.08
    add(g, 'Gain trim', new T.CylinderGeometry(0.026, 0.03, 0.017, 24), p.sink, 1.019, 0.077, z)
    add(g, 'Gain cap', new T.CylinderGeometry(0.021, 0.022, 0.005, 24), p.f.dark, 1.019, 0.087, z)
    box(g, p.led, [1.008, 0.09, z], [0.014, 0.002, 0.003])
  }
  return cells
}
function satellitePair(g: T.Group, p: Palette) {
  const pair = group(g, 'Pulse • satellite pair', true)
  for (const s of [1, -1]) {
    const driver = group(pair, 'HF unit')
    driver.position.set(0.532, 0.005, s * 0.564)
    lathe(
      driver,
      p.frame,
      [
        [0.001, 0.003],
        [0.097, 0.003],
        [0.104, 0.014],
        [0.097, 0.036],
        [0.083, 0.04],
        [0.075, 0.026],
        [0.065, 0.02],
        [0.05, 0.016],
        [0.02, 0.013],
      ],
      36,
    )
    lathe(
      driver,
      p.alloy,
      [
        [0.076, 0.029],
        [0.054, 0.024],
        [0.037, 0.031],
        [0.022, 0.047],
        [0.0001, 0.052],
      ],
      36,
    )
    washer(driver, p.aux, 0.087, 0.006, 0.041, 36)
    washer(driver, p.guide, 0.038, 0.003, 0.031, 32)
  }
  return pair
}
function speakerGuards(g: T.Group, p: Palette) {
  const kit = group(g, 'Apex • speaker guards', true)
  for (const u of LOW_DRIVERS) {
    for (const s of [-1, 1]) {
      const a = group(kit, 'Tubular guard')
      a.position.set(u.x, 0, u.z)
      a.rotation.y = s * 0.75
      const d = 0.09 * s
      trace(
        a,
        'Titanium bar',
        p.sink,
        0.012,
        [
          V(-0.27, 0.018, d),
          V(-0.218, 0.058, d),
          V(0, 0.076, d),
          V(0.218, 0.058, d),
          V(0.27, 0.018, d),
        ],
        8,
        false,
        19,
      )
      for (const x of [-0.27, 0.27])
        add(
          a,
          'Guard foot',
          new T.CylinderGeometry(0.019, 0.023, 0.015, 12),
          p.f.orange,
          x,
          0.024,
          d,
        )
    }
  }
  return kit
}
export function createSoundstage(body: T.Group, f: Finish) {
  const p = materials(f)
  const frame = group(body, 'Bassline • acoustic stage')
  const slope = group(frame, 'Inclined baffle')
  slope.position.set(0.375, 1.438, 0)
  slope.rotation.z = -Math.atan2(0.32, 0.63)
  const deck = group(frame, 'Bed')
  deck.position.set(1.005, 1.118, 0)
  baffle(slope, p, SLOPE_LENGTH, LOW_DRIVERS)
  baffle(deck, p, 1.195, FLAT_DRIVERS)
  box(deck, f.dark, [0.009, 0.006, 0], [0.018, 0.013, 1.376], 0.005)
  box(deck, p.sink, [0.009, 0.013, 0], [0.009, 0.004, 1.344])
  for (const s of [-1, 1]) {
    box(deck, p.f.seal, [0.025, 0.001, 0.466 * s], [0.012, 0.004, 0.316])
    box(deck, p.led, [0.025, 0.003, 0.466 * s], [0.008, 0.003, 0.29])
  }
  const cones = [
    ...LOW_DRIVERS.map((u) => driver(slope, p, u)),
    ...FLAT_DRIVERS.map((u) => driver(deck, p, u)),
  ]
  const cells = amplifiers(deck, p)
  const satellite = satellitePair(deck, p),
    guards = speakerGuards(slope, p)
  let edition: Style = 'plain',
    kit = true,
    energy = 0
  function setKit(on: boolean) {
    kit = on
    satellite.visible = kit && edition === 'pulse'
    guards.visible = kit && edition === 'apex'
  }
  function setBass(level: number) {
    energy = clamp(level)
    cones.forEach((cone, i) => {
      cone.position.y = energy * (i < 3 ? 0.077 : 0.058)
    })
    p.guide.emissiveIntensity = 0.62 + 1.78 * energy
    p.led.emissiveIntensity = 0.354 + 1.04 * energy
    p.aux.emissiveIntensity = 0.736 + 1.34 * energy
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i]
      const intensity = clamp(2.33 + energy * 8.54 - i)
      cell.emissiveIntensity = 0.028 + intensity * (0.78 + energy)
      cell.color.copy(cell.emissive).multiplyScalar(0.052 + 0.768 * intensity)
    }
  }
  function setStyle(style: Style) {
    edition = style
    const plain = style === 'plain',
      pulse = style === 'pulse'
    const base = plain ? 0x077bff : pulse ? 0xef128d : 0xff5b06
    const alternate = plain ? 0xff7308 : pulse ? 0x00eeff : 0x1089ff
    const guide = p.guide,
      led = p.led
    guide.color.setHex(base)
    guide.emissive.setHex(base)
    led.color.setHex(alternate)
    led.emissive.setHex(alternate)
    p.panel.color.setHex(plain ? 0x303746 : pulse ? 0x231832 : 0x12172a)
    p.alloy.color.setHex(plain ? 0xd7d9df : pulse ? 0xac8bd9 : 0x888e97)
    p.aux.color.setHex(alternate)
    p.aux.emissive.setHex(alternate)
    for (let i = 0; i < cells.length; i++)
      cells[i].emissive.setHex(i > 8 ? 0xfa3030 : i > 6 ? alternate : base)
    setKit(kit)
    setBass(energy)
  }
  setStyle('plain')
  return { setKit, setStyle, setBass }
}
