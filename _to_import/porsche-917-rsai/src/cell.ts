import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Style } from './car'
import {
  V,
  PI,
  add,
  patch,
  trace,
  mat,
  tex,
  clamp,
  smooth,
  type XYZ,
  type Finish,
} from './geometry'
import { group, hinge } from './surfaces'

const X = 0.1095,
  L = 0.6865,
  W = 0.294,
  R = 0.108
const DECK = 0.496
const THEMES = {
  plain: { colour: 0xc5ff07, ink: 0x11141a, stroke: '#0c1016', led: 0xaaff12, no: '01' },
  gulf: { colour: 0xff620d, ink: 0x091e39, stroke: '#061a34', led: 0x28ddff, no: '20' },
  hippie: { colour: 0xbafb19, ink: 0x3a1265, stroke: '#44136c', led: 0x8aff23, no: '03' },
} as const
function paint(name: string, c: number, metal: number, rough: number) {
  const m = mat(c, metal, rough)
  m.name = 'RS AI • ' + name
  return m
}
function block(g: T.Group, m: T.Material, p: XYZ, d: XYZ, r = 0) {
  return add(g, m.name, r ? new RoundedBoxGeometry(...d, 1, r) : new T.BoxGeometry(...d), m, ...p)
}
function disc(
  g: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  n = 24,
  top = r,
) {
  return add(g, m.name, new T.CylinderGeometry(top, r, h, n), m, x, y, z)
}
function cable(g: T.Group, m: T.Material, r: number, ps: XYZ[], segments = 24) {
  return trace(
    g,
    m.name,
    m,
    r,
    ps.map((p) => V(...p)),
    6,
    false,
    segments,
  )
}

// Continuous rubber bead and small plated frame around the capsule.
function bead(g: T.Group, m: T.Material, shrink: number, y: number, r: number) {
  const p: T.Vector3[] = []
  const arc = R - shrink
  for (let j = 0; j < 4; j++) {
    const sx = j === 0 || j === 3 ? 1 : -1,
      sz = j < 2 ? 1 : -1
    for (let i = 0; i <= 12; i++) {
      const a = PI * (j + i / 12) * 0.5
      p.push(V(X + sx * (L - R) + arc * Math.cos(a), y, sz * (W - R) + arc * Math.sin(a)))
    }
  }
  const path = new T.CurvePath<T.Vector3>()
  for (let i = 0; i < p.length; i++) path.add(new T.LineCurve3(p[i], p[(i + 1) % p.length]))
  add(g, m.name, new T.TubeGeometry(path, 210, r, 8, true), m)
}

const INSET = 0.015
// Two shallow crowns flow into a transverse reveal in front of the vent bank.
function height(x: number, z: number) {
  const t = (x - X) / (L - INSET),
    side = z / (W - INSET)
  const bubble = Math.max(0, 1 - t * t) ** 0.72 * Math.max(0, 1 - side * side) ** 0.68
  return 0.518 + 0.078 * bubble - 0.006 * smooth(0.177, 0.191, x) + 0.006 * smooth(0.188, 0.23, x)
}
function point(u: number, v: number) {
  const z = -(W - INSET) * Math.cos(PI * v)
  const r = R - INSET,
    d = Math.max(0, Math.abs(z) - (W - R))
  const half = L - R + Math.sqrt(Math.max(0, r * r - d * d))
  const x = X - half * Math.cos(PI * u)
  return V(x, height(x, z), z)
}

function markings(mode: Style) {
  const theme = THEMES[mode]
  return tex(2304, 1024, (c) => {
    c.translate(1152, 512)
    c.scale(2304 / (2 * L), 1024 / (2 * W))
    c.translate(-X, 0)
    c.fillStyle = c.strokeStyle = theme.stroke
    function text(word: string, x: number, z: number, w: number, h: number, rotation: number) {
      c.save()
      c.translate(x, -z)
      c.rotate(rotation)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 100px Arial'
      c.scale(w / c.measureText(word).width, h / 72)
      c.fillText(word, 0, 0)
      c.restore()
    }
    text(theme.no, -0.083, 0, 0.077, 0.036, -PI / 2)
    text('RS · AI', -0.025, 0.226, 0.089, 0.015, 0)
    text('T E S T', -0.032, -0.229, 0.085, 0.013, PI)
    text('P O R S C H E', 0.492, 0, 0.199, 0.022, -PI / 2)
    text('W E I S S A C H', 0.544, 0, 0.121, 0.012, -PI / 2)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 7; j++) c.fillRect(-0.304 + j * 0.021, s * 0.233, 0.012, 0.006)
      c.fillRect(-0.338, 0.224 * s, 0.11, 0.0024)
      c.fillRect(0.625, s * 0.054, 0.154, 0.004)
      c.fillRect(0.65, s * 0.071, 0.129, 0.003)
      if (mode === 'gulf') {
        c.fillRect(-0.577, s * 0.104 - 0.014, 1.38, 0.028)
        c.fillRect(-0.577, s * 0.125 - 0.003, 1.38, 0.006)
      } else if (mode === 'hippie') {
        const k = s
        c.fill(
          new Path2D(
            `M-.584 ${0.111 * k} C-.417 ${0.2 * k} -.324 ${0.018 * k} -.142 ${0.128 * k} S.125 ${0.072 * k} .292 ${0.141 * k} C.066 ${0.041 * k} .17 ${0.234 * k} -.151 ${0.11 * k} S-.375 ${0.197 * k} -.59 ${0.063 * k}Z`,
          ),
        )
        c.fill(
          new Path2D(
            `M.279 ${0.1 * k}Q.412 ${0.039 * k} .69 ${0.162 * k}Q.457 ${0.091 * k} .279 ${0.1 * k}`,
          ),
        )
      }
    }
  })
}

function carbonFibre() {
  const m = paint('carbon', 0x32333b, 0.59, 0.36)
  m.map = tex(128, 128, (c) => {
    c.fillStyle = '#868990'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++) {
        const turn = (i + j) % 4 < 2
        c.save()
        c.translate(i * 8 + 4, j * 8 + 4)
        if (turn) c.rotate(PI * 0.5)
        for (let k = 0; k < 4; k++) {
          c.fillStyle = turn ? ['#a2a2a2', '#bdbdbd'][k % 2] : ['#e7e7e7', '#cecece'][k % 2]
          c.fillRect(-4 + 2 * k, -4, 2, 8)
        }
        c.restore()
      }
  })
  m.map.wrapS = m.map.wrapT = T.RepeatWrapping
  m.map.repeat.set(11, 5)
  return m
}

// A separate UV plane uses the actual XY projection of the moulded surface.
function shell(
  g: T.Group,
  f: Finish,
  carbon: T.Material,
  trim: T.MeshStandardMaterial,
  vent: T.MeshStandardMaterial,
) {
  const base = f.paint.clone()
  base.name = 'RS AI • capsule'
  base.clearcoat = 0.85
  base.clearcoatRoughness = 0.102
  base.metalness = 0.225
  base.roughness = 0.208
  patch(g, 'Opaque shell', base, 106, 48, point, true)
  patch(g, 'Lining', carbon, 88, 38, (u, v) => point(u, v).add(V(0, -0.006, 0)))
  const prints = { plain: markings('plain'), gulf: markings('gulf'), hippie: markings('hippie') }
  const ink = paint('graphics', 0xffffff, 0.146, 0.29)
  ink.map = prints.plain
  ink.alphaTest = 0.37
  ink.polygonOffset = true
  ink.polygonOffsetUnits = -1
  ink.polygonOffsetFactor = -1
  const transfer = patch(
    g,
    'Stencils',
    ink,
    106,
    48,
    (u, v) => point(u, v).add(V(0, 0.00076, 0)),
    true,
  )
  const { position, uv } = transfer.geometry.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, 0.5 + (position.getX(i) - X) / (2 * L), 0.5 + position.getZ(i) / (2 * W))
  for (const s of [0, 1]) {
    for (const side of [0, 1]) {
      patch(g, 'Laminated rim', base, side ? 104 : 52, 3, (u, v) => {
        const a = side ? point(u, s) : point(s, u)
        return a.lerp(V(a.x, 0.5058, a.z), v)
      })
    }
  }
  bead(g, carbon, 0.019, 0.507, 0.0048)
  // Curved rubber joint, intake inserts and the two rows of swept vanes.
  const strip = (x: number, z: number, dy: number) => V(x, height(x, z) + dy, z)
  patch(
    g,
    'Service seam',
    trim,
    4,
    58,
    (u, v) => strip(0.179 + 0.015 * u, 0.558 * (v - 0.5), 0.0017),
    true,
  )
  for (const side of [-1, 1]) {
    const port = (u: number, v: number, h: number) => {
      const x = 0.198 + 0.472 * u + 0.039 * v
      const z = side * (0.151 + 0.112 * v + 0.011 * u)
      return strip(x, z, h)
    }
    patch(g, 'Vent surrounds', carbon, 40, 16, (u, v) => port(u, v, 0.0032), side === 1)
    patch(
      g,
      'Recesses',
      f.seal,
      40,
      16,
      (u, v) => port(0.02 + 0.96 * u, 0.06 + 0.88 * v, 0.0041),
      side === 1,
    )
    for (let i = 0; i < 7; i++) {
      const vane = (u: number, v: number, h: number) =>
        port(0.045 + i * 0.132 + 0.081 * u - 0.046 * v, 0.069 + 0.86 * v, 0.006 + 0.014 * u + h)
      patch(g, 'Intake blades', vent, 3, 8, (u, v) => vane(u, v, 0), side === 1)
      patch(g, 'Vane edge', trim, 8, 2, (u, v) => vane(1, u, -0.012 * v))
      for (const end of [0, 1])
        patch(g, 'Return', vent, 3, 2, (u, v) => vane(u, end, -0.013 * u * v))
    }
    const spine = (u: number, v: number) =>
      strip(0.04 + 0.736 * u, side * (0.008 + 0.003 * v), 0.0015)
    patch(g, 'Antenna trace', trim, 90, 1, spine, side === 1)
    // Stiffening ribs under the lifted lid.
    for (const x of [-0.32, -0.126, 0.183, 0.344, 0.513, 0.621]) {
      const points: T.Vector3[] = []
      for (let j = 0; j <= 18; j++) points.push(strip(x, 0.5 * (j / 18 - 0.5), -0.0075))
      if (side === 1) trace(g, 'Lid stiffener', trim, 0.0042, points, 6, false, 22)
    }
  }
  // Aerial base, compression collars and a gently tapered carbon whip.
  const y = height(0.008, 0)
  disc(g, f.seal, 0.008, y + 0.004, 0, 0.037, 0.009, 32, 0.033)
  disc(g, vent, 0.008, y + 0.014, 0, 0.032, 0.017, 32, 0.016)
  disc(g, f.chrome, 0.008, y + 0.023, 0, 0.015, 0.003)
  disc(g, f.dark, 0.008, y + 0.036, 0, 0.011, 0.024, 20, 0.0065)
  disc(g, f.dark, 0.008, y + 0.271, 0, 0.0047, 0.452, 14, 0.0031)
  disc(g, trim, 0.008, y + 0.499, 0, 0.0045, 0.013, 12, 0.004)
  for (const z of [-0.138, 0.138]) {
    const pin = disc(g, f.chrome, -0.559, 0.511, z, 0.012, 0.049, 20)
    pin.rotation.x = PI / 2
  }
  return (mode: Style) => {
    const style = THEMES[mode]
    base.color.setHex(style.colour)
    base.emissive.setHex(style.colour)
    base.emissiveIntensity = 0.068
    ink.map = prints[mode]
    trim.color.setHex(style.ink)
    vent.color.setHex(mode === 'hippie' ? 0x44195e : mode === 'gulf' ? 0x182f48 : 0x222327)
  }
}

function circuit() {
  const m = paint('circuit board', 0xffffff, 0.38, 0.34)
  m.map = tex(2048, 800, (c) => {
    c.fillStyle = '#102b2a'
    c.fillRect(0, 0, 2048, 800)
    c.lineCap = 'round'
    for (const side of [-1, 1]) {
      c.save()
      c.translate(1024, 400)
      c.scale(1, side)
      for (let j = 0; j < 34; j++) {
        c.beginPath()
        const f = j % 6,
          d = -890 + j * 51
        c.moveTo(d, -10)
        c.lineTo(d, 72 + f * 9)
        c.lineTo(d + 127, 199 + f * 9)
        c.lineTo(d + 127, 302 + f * 4)
        c.lineTo(d + 164, 339 + f * 4)
        c.lineWidth = j % 3 === 0 ? 4 : 2
        c.strokeStyle = j % 7 === 0 ? '#cf923c' : '#56907e'
        c.stroke()
        for (let n = 0; n < 6; n++) {
          c.fillStyle = '#bda569'
          c.fillRect(d + 152 + n * 6, 337 + f * 4, 3, 8)
        }
      }
      c.restore()
    }
    for (let i = 0; i < 23; i++) {
      for (let j = 0; j < 6; j++) {
        const x = 37 + i * 85,
          y = 39 + 139 * j
        c.strokeStyle = '#c8c4a8'
        c.lineWidth = 1
        c.strokeRect(x - 4, y - 4, 48, 22)
        c.fillStyle = '#cab989'
        for (let q = 0; q < 5; q++) c.fillRect(x + q * 8, y, 4, 13)
        c.fillStyle = '#d1d5be'
        c.font = '11px monospace'
        c.fillText('C' + (i * 7 + j), x, y + 33)
      }
    }
  })
  return m
}

function dieLabel() {
  const m = paint('processor', 0xffffff, 0.54, 0.22)
  m.map = tex(896, 512, (c) => {
    c.fillStyle = '#202328'
    c.fillRect(0, 0, 896, 512)
    c.strokeStyle = '#989ea3'
    c.lineWidth = 6
    c.strokeRect(12, 12, 872, 488)
    c.fillStyle = '#d1d7d5'
    c.textAlign = 'center'
    c.font = '900 86px Arial'
    c.fillText('P O R S C H E', 448, 132, 700)
    c.font = '900 italic 169px Arial'
    c.fillText('917 RS AI', 448, 317, 704)
    c.fillStyle = '#d5fe28'
    c.fillRect(101, 356, 693, 6)
    c.fillStyle = '#d7dade'
    c.font = '37px monospace'
    c.fillText('AUTONOMOUS   /   TEST UNIT', 448, 433)
  })
  return m
}

function computer(
  g: T.Group,
  f: Finish,
  carbon: T.MeshStandardMaterial,
  led: T.MeshStandardMaterial,
) {
  const alloy = paint('machined alloy', 0x949fa9, 0.82, 0.266)
  const brass = paint('copper bus', 0xd99043, 0.797, 0.22)
  const optic = paint('sensor', 0x081e2f, 0.644, 0.105)
  optic.emissive.setHex(0x195ead)
  optic.emissiveIntensity = 0.27
  const red = paint('data lines', 0xd53818, 0.158, 0.352)
  const blue = paint('signal lines', 0x1357b8, 0.152, 0.366)
  const { seal, dark, chrome } = f
  const screw = (x: number, y: number, z: number) => {
    disc(g, chrome, x, y, z, 0.005, 0.004, 12)
    disc(g, dark, x, y + 0.0022, z, 0.0024, 0.001, 6)
  }
  function plate(x: number, y: number, z: number, length: number, width: number, m: T.Material) {
    patch(g, m.name, m, 2, 2, (u, v) => V(x + length * (0.5 - v), y, z + width * (0.5 - u)), false)
  }
  block(g, carbon, [X, 0.5, 0], [1.158, 0.009, 0.482], 0.006)
  block(g, seal, [X, 0.505, 0], [1.111, 0.006, 0.432], 0.003)
  const board = circuit()
  patch(
    g,
    'Controller',
    board,
    4,
    3,
    (u, v) => V(X + 1.1 * (u - 0.5), 0.509, 0.422 * (v - 0.5)),
    true,
  )
  // Ceramic compute module on a bolted cold plate.
  block(g, brass, [0.119, 0.517, 0], [0.249, 0.015, 0.245], 0.004)
  block(g, alloy, [0.119, 0.527, 0], [0.232, 0.014, 0.224], 0.005)
  block(g, seal, [0.119, 0.537, 0], [0.201, 0.015, 0.207], 0.005)
  block(g, chrome, [0.119, 0.546, 0], [0.168, 0.005, 0.191], 0.002)
  plate(0.119, 0.5495, 0, 0.106, 0.178, dieLabel())
  // Dark ceramic sockets flank the package. Copper pins and individual
  // indicator lamps remain visible on the inner edge of each rail.
  for (const s of [-1, 1]) {
    const z = 0.165 * s
    block(g, dark, [0.119, 0.519, z], [0.516, 0.018, 0.067], 0.004)
    for (let i = 0; i < 14; i++) {
      const x = -0.11 + 0.035 * i
      block(g, alloy, [x, 0.526, z], [0.018, 0.011, 0.043])
      block(g, seal, [x, 0.531, z], [0.013, 0.009, 0.048])
      block(g, brass, [x, 0.533, z - s * 0.021], [0.012, 0.006, 0.005])
    }
    for (let i = 0; i < 12; i++) {
      const x = 0.029 + i * 0.01632
      block(g, led, [x, 0.543, s * 0.1], [0.008, 0.003, 0.005])
      block(g, brass, [x, 0.519, s * 0.126], [0.009, 0.007, 0.008])
    }
    for (let i = 0; i < 8; i++) {
      const x = 0.053 + 0.0188 * i
      block(g, alloy, [x, 0.55, s * 0.092], [0.006, 0.003, 0.004])
    }
    for (const x of [0.024, 0.214]) screw(x, 0.535, 0.097 * s)
    for (let i = 0; i < 7; i++) screw(-0.403 + i * 0.172, 0.507, 0.223 * s)
    for (const x of [-0.43, 0.648]) {
      block(g, alloy, [x, 0.512, s * 0.105], [0.024, 0.012, 0.184], 0.002)
      for (const pos of [0.03, 0.182]) screw(x, 0.52, s * pos)
    }
    // Copper heat pipes, coolant returns, wiring looms and quick connects.
    const run = (h: number, d: number): XYZ[] => [
      [-0.351, 0.516, s * (0.133 + d)],
      [-0.295, 0.524, s * (0.154 + d)],
      [-0.218, 0.532, s * (0.179 + d)],
      [-0.157, 0.53, s * (0.183 + d)],
      [-0.106, 0.53 + h, s * (0.159 + d)],
      [-0.038, 0.532 + h, s * (0.145 + d)],
      [0.022, 0.531 + h, s * (0.096 + d * 0.3)],
    ]
    for (let i = 0; i < 3; i++) {
      cable(g, [red, brass, seal][i], 0.0052, run(0.006 * i, 0.012 * i))
      cable(
        g,
        [blue, seal, brass][i],
        0.005,
        run(0.006 * i, 0.012 * i).map(([x, y, z]): XYZ => [0.225 - x, y, z]),
      )
    }
    for (const x of [-0.319, 0.545]) {
      block(g, alloy, [x, 0.518, s * 0.158], [0.039, 0.013, 0.072], 0.003)
      block(g, seal, [x, 0.525, s * 0.158], [0.022, 0.008, 0.064], 0.002)
    }
  }
  // Pair of finned graphite heat spreaders and optical transceiver pods.
  for (const x of [-0.136, 0.369]) {
    block(g, brass, [x, 0.516, 0], [0.185, 0.015, 0.221], 0.005)
    block(g, dark, [x, 0.526, 0], [0.169, 0.012, 0.211], 0.004)
    for (let j = 0; j < 19; j++) {
      const x1 = x - 0.072 + 0.008 * j
      block(g, alloy, [x1, 0.536, 0], [0.003, 0.022, 0.191])
    }
    for (const s of [-1, 1]) {
      block(g, carbon, [x, 0.544, s * 0.078], [0.164, 0.007, 0.019], 0.002)
      for (const u of [-1, 1]) screw(x + u * 0.071, 0.549, s * 0.078)
    }
  }
  for (const x of [-0.313, 0.541]) {
    disc(g, carbon, x, 0.519, 0, 0.096, 0.019, 12)
    disc(g, alloy, x, 0.529, 0, 0.077, 0.008, 40, 0.073)
    disc(g, seal, x, 0.534, 0, 0.064, 0.006, 40)
    disc(g, led, x, 0.538, 0, 0.053, 0.005, 40)
    disc(g, chrome, x, 0.541, 0, 0.049, 0.004, 40)
    disc(g, dark, x, 0.544, 0, 0.044, 0.004, 40)
    disc(g, optic, x, 0.547, 0, 0.038, 0.006, 36, 0.033)
    disc(g, seal, x, 0.55, 0, 0.022, 0.004, 36)
    disc(g, optic, x, 0.553, 0, 0.017, 0.003, 36)
    disc(g, led, x - 0.004, 0.555, 0.005, 0.004, 0.001, 18)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      screw(x + 0.085 * Math.sin(a), 0.53, 0.085 * Math.cos(a))
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        block(g, dark, [x - 0.052 + i * 0.031, 0.515, s * 0.116], [0.024, 0.011, 0.022])
        block(g, brass, [x - 0.052 + i * 0.031, 0.521, s * 0.116], [0.015, 0.004, 0.015])
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const x of [-0.51, 0.727]) {
      block(g, carbon, [x, 0.504, s * 0.07], [0.076, 0.013, 0.117], 0.004)
      for (let j = 0; j < 4; j++)
        block(g, chrome, [x - 0.024 + j * 0.016, 0.511, s * 0.07], [0.006, 0.004, 0.092])
    }
  }
}

export function createCell(body: T.Group, car: T.Group, f: Finish) {
  const { axis, skin } = hinge(car, 'Canopy', -0.562, 0.511)
  const base = group(body, 'RS AI • autonomous unit')
  const trim = paint('insert', 0x11141a, 0.5, 0.219)
  const vent = paint('vent', 0x222327, 0.74, 0.25)
  const led = paint('status', 0x86ec75, 0.215, 0.19)
  led.emissiveIntensity = 2.2
  const carbon = carbonFibre()
  bead(base, f.seal, 0.008, DECK + 0.006, 0.009)
  bead(base, f.chrome, 0.003, DECK + 0.008, 0.0029)
  bead(base, f.dark, 0.015, DECK + 0.009, 0.0034)
  for (const s of [-1, 1]) {
    block(base, f.dark, [-0.553, 0.502, s * 0.138], [0.037, 0.017, 0.086], 0.005)
    block(base, f.chrome, [0.761, 0.501, s * 0.12], [0.021, 0.01, 0.074], 0.004)
  }
  computer(base, f, carbon, led)
  const setColour = shell(skin, f, carbon, trim, vent)
  function setStyle(mode: Style) {
    setColour(mode)
    led.emissive.setHex(THEMES[mode].led)
    led.color.setHex(THEMES[mode].led)
  }
  function open(t: number) {
    axis.rotation.z = (clamp(t) * PI) / 3
  }
  open(0)
  setStyle('plain')
  return { open, setStyle }
}
