import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Style } from './car'
import { add, V, PI, mix, mat, spline, patch, sweep, smooth, tex, type Finish } from './geometry'
import { facets, group, label } from './surfaces'
import { getFront } from './profile'

const WIDTH = 1.025
const crown = (z: number) => getFront(z / WIDTH, 1).y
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
  const root = group(body, 'Hollowback • front fascia')
  const kit = group(root, 'Front aero', true)
  const pulseKit = group(kit, 'Acceleron • double plane', true)
  const raceKit = group(kit, 'Rally • competition splitter', true)
  const { paint, dark, seal, chrome } = f
  const carbon = f.carbon.clone()
  carbon.color.setHex(0x282934)
  carbon.name = 'Chin • graphite'
  const shell = new T.Group()
  const mesh = honeycomb()
  const well = mat(0x091323, 0.38, 0.258)
  const alloy = mat(0x677284, 0.77, 0.26)
  const band = mat(0xe6effa, 0.862, 0.172)
  const coach = mat(0x616570, 0.657, 0.24)
  coach.name = 'Spine • groove'
  const lip = mat(0xc2cddc, 0.775, 0.237)
  const inlay = mat(0xd3e2ef, 0.66, 0.18)
  const lens = f.glass.clone()
  lens.name = 'Optical • curved cover'
  lens.side = T.FrontSide
  lens.metalness = 0.14
  lens.opacity = 0.166
  lens.roughness = 0.091
  const prism = mat(0x779ccc, 0.67, 0.158)
  const top = mat(0xccedff, 0.216, 0.169)
  const dip = mat(0xe3f6ff, 0.233, 0.165)
  const beacon = mat(0xf68e27, 0.584, 0.162)
  for (const m of [top, dip, beacon]) m.emissive.copy(m.color)
  const spot = mat(0xffc552, 0.33, 0.181)
  spot.emissive.setHex(0xff9b22)
  spot.name = 'Rally • amber H4'
  top.name = 'High beam • bi-xenon'
  dip.name = 'Low beam • projector'
  lip.name = 'Split grille • frame'
  band.name = 'Spine • over-rider'
  inlay.name = 'Chin • pinstriping'
  const lightRack = mat(0x20222c, 0.49, 0.253)
  const splitter = mat(0x1e222a, 0.55, 0.267)
  const pivot = mat(0xa4a6ac, 0.84, 0.215)
  const stamp = label('Metal Maniacs • badge', 256, 192, (c) => {
    c.fillStyle = '#0b090d'
    c.fillRect(0, 0, 256, 192)
    const m = new Path2D(
      'M10 164L39 85L33 18L68 42H107L128 15L151 42H189L223 18L217 85L246 164H191L180 77H167L174 160H143L140 77H116L113 160H82L89 77H76L65 164Z',
    )
    c.fillStyle = '#e2e5f2'
    c.fill(m)
    c.fillStyle = '#b61024'
    c.fillRect(12, 170, 232, 7)
  })
  for (const side of [-1, 1]) {
    const flip = side < 0
    const face = (z: number, y: number, x: number, d = 0) =>
      V(-2.17 - x * Math.sqrt(Math.max(0, 1 - (z / WIDTH) ** 4.24)) + d, y, side * z)
    const edge = (v: number) => 0.982 - 0.029 * (1 - v) - 0.061 * (v * 2 - 1) ** 6
    const y0 = (z: number) =>
      0.411 + 0.055 * smooth(0.12, 0.347, z) + 0.018 * smooth(0.81, 0.992, z)
    const y1 = (z: number) => 0.842 - 0.035 * (z / WIDTH) ** 4 - 0.008 * smooth(0.68, 0.94, z)
    const mask = (z: number, v: number, d = 0) =>
      face(z, mix(y0(z), y1(z), v), 0.281 - 0.033 * v - 0.011 * v ** 4, d)
    const lowWidth = (v: number) => 0.713 + 0.065 * v - 0.047 * (2 * v - 1) ** 6
    const lower = (z: number) => 0.218 + 0.019 * smooth(0.271, 0.869, z)
    const upper = (z: number) => 0.329 + 0.035 * smooth(0.265, 0.858, z)
    const valance = (z: number, v: number, d = 0) =>
      face(z, mix(lower(z), upper(z), v), 0.247 + 0.026 * v, d)
    const chin = (z: number, v: number) =>
      face(z, mix(0.159, lower(z), v), 0.198 + 0.049 * v + 0.007 * Math.sin(v * PI))
    const deck = (z: number, v: number) => {
      const rise =
        0.003 * smooth(0.709, 0.689, z) +
        0.019 * (z <= 0.595 ? (z / 0.595) ** 8 : Math.max(0, (0.698 - z) / 0.103) ** 1.5)
      return face(z, mix(y1(z), crown(z), v * (2 - v)) + rise * v ** 2, 0.237 * (1 - v))
    }
    patch(root, 'Upper radiator support', seal, 80, 3, (u, v) =>
      deck(u * 0.699, 1).add(V(0.005 * v, -0.075 * v, 0)),
    )
    const span = (u: number, z: number) => mix(z, WIDTH, Math.sin(PI * 0.5 * u))
    for (const outer of [false, true]) {
      const n = outer ? 22 : 64
      const from = (u: number) => (outer ? span(u, lowWidth(0)) : u * lowWidth(0))
      const lowerSpan = (u: number) => (outer ? span(u, lowWidth(1)) : u * lowWidth(1))
      const upperSpan = (u: number) => (outer ? span(u, edge(0)) : u * edge(0))
      patch(shell, 'Sill', paint, n, 7, (u, v) => chin(from(u), v), flip)
      patch(
        shell,
        'Bumper',
        paint,
        n,
        9,
        (u, v) => {
          const z = mix(lowerSpan(u), upperSpan(u), v)
          return face(z, mix(upper(z), y0(z), v), 0.273 + 0.008 * v + 0.009 * Math.sin(v * PI))
        },
        flip,
      )
      patch(
        shell,
        'Hood • return',
        paint,
        n,
        12,
        (u, v) => deck(outer ? span(u, edge(1)) : u * edge(1), v),
        flip,
      )
    }
    patch(shell, 'Chin • corner', paint, 22, 14, (u, v) => valance(span(u, lowWidth(v)), v), flip)
    patch(shell, 'Wing • corner', paint, 22, 36, (u, v) => mask(span(u, edge(v)), v), flip)
    // Two nested rectangles form the radiused deep-draw chrome stamping.
    // The bottom edge dips under the central over-rider.
    const contour = (u: number, v: number, t: number) => {
      const h = mix(v, 0.106 + 0.79 * v, t)
      const z = (edge(h) - 0.028 * t) * u
      return mask(z, h, 0.002 * t - 0.019 * Math.sin(PI * t))
    }
    for (const j of [0, 1, 2]) {
      const n = j === 2 ? 36 : 64
      const sideRail = (u: number, t: number) => (j === 2 ? contour(1, u, t) : contour(u, j, t))
      patch(
        root,
        'Grille • rolled surround',
        lip,
        n,
        9,
        sideRail,
        j === 2 ? side > 0 : j === 1 ? !flip : flip,
      )
      sweep(root, 'Grille • weather strip', seal, 0.006, (u) => sideRail(u, 0), n)
      sweep(root, 'Grille • chamfer', chrome, 0.004, (u) => sideRail(u, 0.715), n)
      patch(root, 'Grille • bucket', well, n, 5, (u, v) => sideRail(u, 1).add(V(0.109 * v, 0, 0)))
      sweep(root, 'Inner piping', alloy, 0.003, (u) => sideRail(u, 1).add(V(0.013, 0, 0)), n)
    }
    const recessed = (u: number, v: number, d: number) => contour(u, v, 1).add(V(d, 0, 0))
    patch(root, 'Grille • dark inset', seal, 64, 22, (u, v) => recessed(u, v, 0.106), flip)
    patch(root, 'Grille • radiator', mesh, 36, 16, (u, v) => recessed(u * 0.527, v, 0.098), flip)
    for (let j = 0; j < 10; j++) {
      const h = 0.063 + 0.096 * j
      const blade = (u: number, v: number) => recessed(u * 0.529, h + 0.041 * v, 0.047 + 0.044 * v)
      patch(root, 'Grille • ribs', lightRack, 29, 3, blade)
      sweep(
        root,
        'Grille • polished edge',
        j === 5 ? chrome : alloy,
        j === 5 ? 0.005 : 0.0025,
        (u) => blade(u, 0),
        29,
      )
    }
    patch(root, 'Lamp recess', well, 37, 16, (u, v) => recessed(0.527 + 0.473 * u, v, 0.094), flip)
    for (let j = 0; j < 4; j++) {
      const z = 0.169 + j * 0.105
      patch(root, 'Grille • stanchions', seal, 17, 4, (u, v) =>
        mask(z + 0.01 * v, 0.105 + 0.79 * u, 0.035 - 0.004 * Math.sin(v * PI)),
      )
    }
    // Deep halogen bowls, faceted reflectors, fluted lens and shielded projector.
    const optical = (
      g: T.Group,
      z: number,
      y: number,
      r: number,
      source: T.MeshStandardMaterial,
      isFog = false,
    ) => {
      const rim = (u: number, q: number, d: number, wobble = 0) => {
        const theta = u * PI * 2
        const zz = z + r * q * Math.sin(theta),
          yy = y + r * q * Math.cos(theta)
        if (isFog) return V(-2.494 + d, yy, side * zz)
        return mask(zz, (yy - y0(zz)) / (y1(zz) - y0(zz)), 0.016 + d + wobble)
      }
      const lathe = (name: string, m: T.Material, pts: number[][], n = 48, facet = 0) => {
        const part = patch(
          g,
          name,
          m,
          n,
          pts.length - 1,
          (u, v) => {
            const [q, d] = pts[Math.round(v * (pts.length - 1))]
            return rim(u, q, d, facet * Math.cos(u * 2 * PI * 24))
          },
          !flip,
        )
        return part
      }
      lathe('Lamp • barrel', isFog ? splitter : seal, [
        [1.03, 0.082],
        [1.03, 0.005],
        [1, -0.003],
        [0.97, -0.009],
        [0.86, -0.008],
      ])
      lathe('Lamp • crown', isFog ? pivot : lip, [
        [0.988, -0.003],
        [0.951, -0.013],
        [0.91, -0.015],
        [0.87, -0.012],
        [0.836, -0.003],
        [0.831, 0.016],
      ])
      lathe(
        'Lamp • reflector',
        chrome,
        [
          [0.83, 0.005],
          [0.75, 0.023],
          [0.55, 0.033],
          [0.39, 0.035],
          [0.35, 0.034],
        ],
        48,
        0.003,
      )
      lathe('Lamp • light guide', source, [
        [0.813, 0.002],
        [0.773, 0.002],
        [0.747, 0.008],
      ])
      lathe('Lamp • baffle', lightRack, [
        [0.471, 0.029],
        [0.46, 0.006],
        [0.414, 0.004],
        [0.383, 0.008],
      ])
      lathe(
        'Lamp • projector',
        source,
        [
          [0.386, 0.01],
          [0.326, 0.002],
          [0.147, -0.005],
          [0.004, -0.006],
        ],
        36,
      )
      lathe(
        'Lamp • optic',
        lens,
        [
          [0.836, 0.004],
          [0.73, -0.006],
          [0.558, -0.014],
          [0.257, -0.019],
          [0.001, -0.02],
        ],
        48,
      ).renderOrder = 4
      if (!isFog) {
        for (let j = 0; j < 8; j++) {
          const a = j / 8
          latheSegment(a)
        }
        function latheSegment(angle: number) {
          patch(g, 'Lamp • fluting', prism, 4, 2, (u, v) =>
            rim(angle + u * 0.013, 0.515 + 0.192 * v, 0.02 + 0.01 * (1 - v)),
          )
        }
      }
    }
    optical(root, 0.603, 0.642, 0.109, top)
    optical(root, 0.832, 0.64, 0.112, dip)
    // The long brake slot is recessed behind a lip and two shielded baffles.
    const slot = (u: number, v: number, d: number) => valance(lowWidth(v) * u, v, d)
    patch(root, 'Cooling slot', mesh, 38, 5, (u, v) => slot(u, v, 0.058), flip)
    for (const j of [0, 1, 2]) {
      const n = j === 2 ? 14 : 38
      const line = (u: number, d: number) => (j === 2 ? slot(1, u, d) : slot(u, j, d))
      patch(root, 'Cooling • wall', seal, n, 3, (u, v) => line(u, v * 0.058))
      sweep(root, 'Cooling • bead', splitter, 0.008, (u) => line(u, 0), n)
    }
    for (let j = 0; j < 2; j++)
      sweep(root, 'Cooling • louvre', alloy, 0.004, (u) => slot(u, 0.29 + 0.38 * j, 0.021), 35)
    for (let j = 0; j < 5; j++)
      sweep(root, 'Cooling • brace', dark, 0.008, (v) => valance(0.05 + j * 0.145, v, 0.012), 5)
    const marker = (u: number, v: number) =>
      valance(mix(0.796, 0.984, u), 0.42 + 0.27 * v + 0.038 * u, -0.006)
    patch(root, 'Turn signal', beacon, 18, 5, marker, flip)
    for (const j of [0, 1]) sweep(root, 'Bezel', alloy, 0.005, (u) => marker(u, j), 19)
    // Thin blade at the edge of the standard valance. Kits stay separate.
    const rail = (u: number, v: number, w: number) => {
      const z = WIDTH * Math.sin(PI * 0.5 * u),
        p = chin(z, 0)
      return V(
        mix(p.x - 0.045, -2.17, v),
        0.128 + 0.034 * w + 0.008 * u ** 4,
        side * (z + 0.014 * u),
      )
    }
    for (const j of [0, 1]) {
      patch(root, 'Splitter', carbon, 48, 3, (u, v) => rail(u, v, j), j === 0 ? !flip : flip)
      patch(root, 'Splitter • leading edge', splitter, 48, 3, (u, v) => rail(u, j, v))
    }
    patch(root, 'Splitter • tip', splitter, 4, 3, (u, v) => rail(1, u, v))
    sweep(root, 'Fine trim', inlay, 0.004, (u) => rail(u, 0, 0.55), 48)
    const pulseBlade = (u: number, v: number) => {
      const z = span(u, 0.575)
      return chin(z, 0.29 + 0.561 * u ** 4).add(
        V(-0.122 * v - 0.027 * u * v, -0.014 * v + 0.083 * u ** 6 * v, side * 0.061 * v * u),
      )
    }
    patch(pulseKit, 'Acceleron • gull', carbon, 42, 6, pulseBlade, !flip)
    sweep(pulseKit, 'Acceleron • outline', inlay, 0.008, (u) => pulseBlade(u, 1), 42)
    const { beam } = facets(raceKit, side)
    beam(splitter, [-2.466, 0.318, 0], [-2.466, 0.318, 0.475], 0.016)
    for (const j of [0, 1]) {
      const z = 0.111 + j * 0.218
      optical(raceKit, z, 0.374, 0.094, spot, true)
      beam(pivot, [-2.46, 0.323, z], [-2.434, 0.241, z], 0.01)
    }
    const skid = (u: number, v: number) =>
      V(
        mix(-2.476, -2.04, v),
        0.089 + 0.089 * (1 - v) ** 4 + 0.012 * u * u,
        side * u * (0.52 + v * 0.067),
      )
    patch(raceKit, 'Rally • underguard', alloy, 20, 11, skid)
    sweep(raceKit, 'Rally • bead', pivot, 0.009, (u) => skid(u, 0), 22)
    for (let j = 0; j < 5; j++) {
      sweep(raceKit, 'Rally • swage', pivot, 0.013, (u) => skid(0.104 + 0.19 * j, u), 11)
    }
  }
  // The bright metal spine rolls over the hood edge down to the centre bumper.
  const spinePath = [
    [0, -2.17, 0.963, 0.131],
    [0.061, -2.211, 0.935, 0.13],
    [0.124, -2.252, 0.925, 0.129],
    [0.23, -2.32, 0.915, 0.128],
    [0.39, -2.394, 0.879, 0.129],
    [0.51, -2.443, 0.825, 0.131],
    [0.62, -2.466, 0.751, 0.135],
    [0.84, -2.481, 0.535, 0.15],
    [0.97, -2.471, 0.439, 0.157],
    [1, -2.451, 0.413, 0.151],
  ]
  const center = (u: number, v: number) => {
    const t = u * 2 - 1
    const k = 0.017 * t ** 6
    const radius = mix(0.013 * t * t + 0.022 * t ** 12, k, smooth(0, 0.145, v))
    return V(
      spline(spinePath, v) + k * smooth(0.26, 0.52, v),
      spline(spinePath, v, 2) - radius * smooth(0.57, 0.26, v),
      t * spline(spinePath, v, 3),
    )
  }
  patch(root, 'Spine • end cap', band, 36, 2, (u, v) => center(u, 0).add(V(0, -0.091 * v, 0)))
  patch(root, 'Spine • polished nose', band, 36, 44, center, true)
  for (const j of [0, 1]) {
    patch(root, 'Spine • return', band, 44, 4, (u, v) =>
      center(j, u).add(V(0.092 * v * smooth(0.3, 0.49, u), -0.146 * v * smooth(0.75, 0.31, u), 0)),
    )
    sweep(root, 'Spine • flange', chrome, 0.0055, (u) => center(0.0375 + 0.925 * j, u), 44)
    sweep(
      root,
      'Spine • machined groove',
      coach,
      0.0026,
      (u) => center(mix(0.155 + 0.69 * j, 0.069 + 0.862 * j, smooth(0.08, 0.501, u)), u),
      44,
    )
  }
  const badge = (u: number, v: number) =>
    center(0.214 + 0.572 * u, 0.796 - 0.126 * v).add(V(-0.003, 0, 0))
  patch(root, 'Metal Maniacs • enamel', stamp, 16, 14, badge)
  for (const j of [0, 1]) {
    sweep(root, 'Badge • bezel', chrome, 0.003, (u) => badge(u, j), 17)
    sweep(root, 'Badge • bezel', chrome, 0.003, (u) => badge(j, u), 17)
  }
  // Weld contiguous sections for uninterrupted paint highlights around the bumper.
  const pieces = shell.children.map((o) => (o as T.Mesh).geometry as T.BufferGeometry)
  const raw = mergeGeometries(pieces)
  raw.deleteAttribute('normal')
  raw.deleteAttribute('uv')
  const skin = mergeVertices(raw, 0.00001)
  skin.computeVertexNormals()
  add(root, 'Hollowback • bumper', skin, paint)
  raw.dispose()
  pieces.forEach((p) => p.dispose())

  let low = false,
    high = false,
    park = false,
    boost = 0
  function applyLight() {
    dip.emissiveIntensity = (high ? 5.2 : low ? 3.9 : park ? 0.82 : 0.174) + boost * 0.91
    top.emissiveIntensity = (high ? 6.6 : low ? 1.81 : park ? 0.69 : 0.152) + boost * 1.1
    beacon.emissiveIntensity = park || low ? 0.92 : 0.16
    spot.emissiveIntensity = high ? 5.6 : low ? 3.4 : park ? 0.5 : 0.16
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
      race = style === 'rally'
    raceKit.visible = race
    pulseKit.visible = pulse
    lens.color.setHex(race ? 0x939fa6 : pulse ? 0x845bdf : 0x8faeca)
    band.color.setHex(pulse ? 0xd6bedf : race ? 0x43424a : 0xe3e7ec)
    coach.color.setHex(pulse ? 0xff63a4 : race ? 0xfc2420 : 0x616570)
    lip.color.setHex(pulse ? 0x7638c3 : race ? 0x15101a : 0xb7c9da)
    inlay.color.setHex(pulse ? 0xff4cd3 : race ? 0xe32327 : 0xe9f4ff)
    band.metalness = 0.85
    lip.metalness = pulse ? 0.49 : 0.686
    inlay.metalness = race ? 0.3 : 0.538
    applyLight()
  }
  setStyle('plain')
  return { setStyle, setKit, setBoost, lights }
}
