import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Style } from './car'
import { add, V, PI, mix, mat, patch, sweep, smooth, tex, type Finish } from './geometry'
import { facets, group } from './surfaces'
import { getFront } from './profile'

const WIDTH = 1.026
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
  const root = group(body, 'Chicane • front fascia')
  const kit = group(root, 'Front aero', true)
  const teamKit = group(kit, 'Team • double plane', true)
  const raceKit = group(kit, 'Sakura • competition splitter', true)
  const { paint, dark, carbon, seal, chrome } = f
  const shell = new T.Group()
  const mesh = honeycomb()
  const well = mat(0x091323, 0.38, 0.258)
  const alloy = mat(0x677284, 0.77, 0.26)
  const band = mat(0xe6effa, 0.862, 0.172)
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
  for (const side of [-1, 1]) {
    // Sweep the front surfaces around the plan-view ellipse. The perimeter is fixed
    // at the first body station. Varying the bow produces the rounded wedge profile.
    const face = (z: number, y: number, bow: number, recess = 0) => {
      const q = Math.sqrt(Math.max(0, 1 - (z / WIDTH) ** 3.27))
      return V(-2.17 - bow * q + recess, y, side * z)
    }
    const throat = (v: number) => 0.719 - 0.163 * v - 0.023 * (2 * v - 1) ** 10
    const inner = (v: number) => 0.803 - 0.156 * v + 0.012 * (2 * v - 1) ** 8
    const outer = (v: number) => 0.959 + 0.036 * v - 0.014 * (2 * v - 1) ** 8
    const right = (v: number) => 0.973 + 0.018 * v - 0.011 * (2 * v - 1) ** 12
    const left = (v: number) => 0.464 - 0.092 * v + 0.012 * (2 * v - 1) ** 10
    const floor = (z: number) => 0.189 + 0.022 * smooth(0.53, 0.98, z)
    const lintel = (z: number) => 0.456 + 0.037 * smooth(0.28, 0.96, z) - 0.006 * smooth(0.92, 1, z)
    const line = (z: number) => 0.552 + 0.006 * smooth(0.54, 0.997, z)
    const over = (z: number) => 0.677 - 0.006 * smooth(0.84, 1, z)
    const foot = (z: number, v: number) => face(z, mix(0.158, floor(z), v), 0.256 + 0.008 * v)
    const lower = (z: number, v: number, d = 0) =>
      face(z, mix(floor(z), lintel(z), v), 0.264 + 0.009 * v - 0.018 * v * v, d)
    const belt = (z: number, v: number) =>
      face(z, mix(lintel(z), line(z), v), 0.255 - 0.016 * v - 0.006 * v * v)
    const beam = (z: number, v: number, d = 0) =>
      face(z, mix(line(z), over(z), v), 0.233 - 0.028 * v - 0.025 * v * v, d)
    const lid = (z: number, v: number) =>
      face(z, mix(over(z), crown(z), v * (2 - v)), 0.18 * (1 - v))
    const samples = [32, 9, 21, 11]
    const span = (k: number, u: number, edges: number[]) =>
      mix(edges[k], edges[k + 1], k === 3 ? Math.sin((PI * u) / 2) : u)
    const bottom = (v: number) => [0, throat(v), inner(v), outer(v), WIDTH]
    const upper = (v: number) => [0, left(v), mix(left(v), right(v), 0.3), right(v), WIDTH]
    for (let k = 0; k < 4; k++) {
      const n = samples[k]
      patch(
        root,
        'Chin • front return',
        lip,
        n,
        3,
        (u, v) => foot(span(k, u, bottom(0)), v),
        side < 0,
      )
      if (k === 1 || k === 3)
        patch(
          k === 1 ? root : shell,
          'Brake duct • frame',
          k === 1 ? band : paint,
          n,
          22,
          (u, v) => {
            const z = span(k, u, bottom(v)),
              amount = k === 1 ? -0.014 * Math.sin(PI * v) * Math.sin(PI * u) : 0
            return lower(z, v, amount)
          },
          side < 0,
        )
      patch(
        shell,
        'Fascia upper rail',
        paint,
        n,
        7,
        (u, v) => belt(mix(span(k, u, bottom(1)), span(k, u, upper(0)), v), v),
        side < 0,
      )
      if (k === 0 || k === 3)
        patch(
          shell,
          'Fascia • wing',
          paint,
          n,
          16,
          (u, v) => beam(span(k, u, upper(v)), v),
          side < 0,
        )
      patch(
        shell,
        'Wedge • hood return',
        paint,
        n,
        13,
        (u, v) => lid(span(k, u, upper(1)), v),
        side < 0,
      )
    }
    // Polished arch with a gently radiused front edge. The return widens into
    // a pair of flared pillars separating the side channels from the radiator.
    const surround = (u: number, v: number) => {
      const z = mix(0, outer(1), u)
      const w =
        0.035 + 0.034 * Math.exp(-(((z - 0.569) / 0.118) ** 2)) - 0.019 * smooth(0.75, 0.99, z)
      const p = belt(z, (v * w) / (line(z) - lintel(z)))
      p.x -= 0.004 + 0.009 * Math.sin(PI * (0.12 + 0.88 * v))
      return p
    }
    patch(root, 'Intake • chrome upper arch', band, 58, 7, surround, side < 0)
    sweep(root, 'Chrome • return', inlay, 0.0037, (u) => surround(u, 1), 56)
    // Both openings have real depth, a rolled border and a recessed grille.
    const mouth = (u: number, v: number, k: number) =>
      lower(u * throat(v) * (1 - 0.055 * k), 0.069 * k + (1 - 0.143 * k) * v, 0.129 * k)
    const brake = (u: number, v: number, k: number) =>
      lower(
        mix(inner(v), outer(v), 0.063 * k + (1 - 0.126 * k) * u),
        0.093 * k + (1 - 0.187 * k) * v,
        0.077 * k,
      )
    for (const main of [true, false]) {
      const opening = main ? mouth : brake
      const width = main ? 32 : 21
      patch(root, 'Grille • backing', seal, width, 9, (u, v) => opening(u, v, 1.15), side < 0)
      const grid = patch(
        root,
        'Grille • honeycomb',
        mesh,
        width,
        14,
        (u, v) => opening(u, v, 1),
        side < 0,
      )
      const uv = grid.geometry.attributes.uv
      for (let i = 0; i < uv.count; i++) {
        uv.setX(i, uv.getX(i) * (main ? 0.84 : 0.372))
        uv.setY(i, uv.getY(i) * 1.19)
      }
      for (const e of [0, 1]) {
        for (const h of [false, true]) {
          if (!h && !e && main) continue
          const edge = (t: number, v: number) => (h ? opening(t, e, v) : opening(e, t, v))
          const steps = h ? width : 22
          patch(root, 'Grille • duct wall', well, steps, 5, edge)
          sweep(root, 'Duct • rolled border', h && !e ? lip : band, 0.009, (t) => edge(t, 0), steps)
          sweep(root, 'Duct • black seal', dark, 0.005, (t) => edge(t, 0.168), steps)
        }
      }
    }
    // Deep radiator louvres, separated from the open central span.
    for (const y of [0.225, 0.46, 0.695]) {
      const blade = (u: number, v: number) => mouth(u, y + 0.052 * v, 0.317 + 0.505 * v)
      patch(root, 'Radiator • vane', dark, 32, 4, blade)
      sweep(root, 'Vane • brushed edge', alloy, 0.0055, (u) => blade(u, 0), 32)
    }
    for (const z of [0.334]) {
      const web = (u: number, v: number) => mouth(z / throat(u), u, 0.24 + 0.683 * v)
      patch(root, 'Radiator • web', seal, 14, 2, web)
      sweep(root, 'Radiator • web edge', dark, 0.006, (u) => web(u, 0), 14)
    }
    for (const y of [0.291, 0.579]) {
      const blade = (u: number, v: number) => brake(u, y + 0.115 * v, 0.094 + 0.856 * v)
      patch(root, 'Brake • horizontal louvre', carbon, 20, 4, blade)
      sweep(root, 'Brake • louvre edge', alloy, 0.006, (u) => blade(u, 0), 21)
    }
    const marker = (u: number, v: number) => brake(0.169 + 0.679 * u, 0.793 + 0.044 * v, 0.112)
    patch(root, 'Side marker', beacon, 15, 2, marker, side < 0)
    sweep(root, 'Side marker • visor', dark, 0.007, (u) => brake(u, 0.859, 0.096), 20)

    // A smoked, swept cover seals two uninterrupted horizontal LED light pipes.
    const glass = (u: number, v: number, d = 0) => beam(mix(left(v), right(v), u), v, d)
    patch(root, 'Lamp • cavity', well, 36, 16, (u, v) => glass(u, v, 0.049), side < 0)
    patch(
      root,
      'Lamp • crystal',
      lens,
      36,
      16,
      (u, v) => glass(u, v, -0.002),
      side < 0,
    ).renderOrder = 3
    for (const e of [0, 1])
      for (const h of [false, true]) {
        const edge = (t: number, k: number) => (h ? glass(t, e, k) : glass(e, t, k))
        const n = h ? 36 : 16
        patch(root, 'Lamp • bezel', well, n, 3, (u, v) => edge(u, 0.05 * v))
        sweep(root, 'Lamp • weatherstrip', seal, 0.006, (u) => edge(u, 0), n)
        sweep(root, 'Lamp • chrome trim', chrome, 0.0027, (u) => edge(u, 0.006), n)
      }
    for (const y of [0.291, 0.704]) {
      const guide = (t: number, v: number, d = 0) => {
        const z = mix(left(y) + 0.028, right(y) - 0.019, t)
        return beam(z, y + 0.196 * (v - 0.5), d + 0.01 - 0.0039 * Math.sin(PI * v))
      }
      patch(
        root,
        'Optical • reflector',
        prism,
        37,
        6,
        (u, v) => guide(u, 1.72 * v - 0.36, 0.017 + 0.009 * Math.sin(PI * v)),
        side < 0,
      )
      for (const e of [0, 1]) {
        patch(root, 'LED • edge', prism, 37, 3, (u, v) => guide(u, e, 0.021 * v))
        patch(root, 'LED • end cap', chrome, 6, 4, (u, v) => guide(e, u, 0.021 * v))
        sweep(root, 'LED • filament line', inlay, 0.0027, (u) => guide(u, e, 0.003), 36)
      }
      patch(root, 'LED • light guide', y > 0.5 ? top : dip, 36, 6, (u, v) => guide(u, v), side < 0)
      for (let i = 0; i < 14; i++) {
        const t = 0.028 + 0.072 * i
        patch(root, 'Optical • fluted reflector', chrome, 2, 3, (u, v) =>
          guide(t + 0.014 * u, 1 + 0.303 * v, 0.011 - 0.003 * Math.sin(PI * u)),
        )
      }
    }
    sweep(root, 'Lamp • splitter rib', dark, 0.0055, (u) => glass(u, 0.5, 0.007), 32)
    // Carbon floor and an arched leading edge. Additional aero can be removed.
    const plate = (u: number, v: number, w: number) => {
      const z = WIDTH * Math.sin(PI * 0.5 * u)
      const q = foot(z, 0)
      q.x = mix(q.x - 0.037, -2.17, v)
      q.z += side * 0.017 * u
      q.y = 0.131 + 0.029 * w + 0.009 * u ** 5
      return q
    }
    for (const e of [0, 1]) {
      patch(root, 'Undertray', carbon, 48, 3, (u, v) => plate(u, v, e))
      patch(root, 'Chin • blade', lip, 48, 2, (u, v) => plate(u, e, v))
    }
    patch(root, 'Chin • corner', lip, 3, 2, (u, v) => plate(1, u, v))
    sweep(root, 'Chin • pinstripe', inlay, 0.0045, (u) => plate(u, 0, 0.41), 45)
    for (const j of [0, 1]) {
      const foil = (u: number, v: number) => {
        const z = mix(0.724 - 0.057 * j, 1.026, Math.sin((u * PI) / 2))
        const p = lower(z, 0.148 + 0.311 * j + 0.267 * u ** 2)
        p.x -= v * (0.021 + 0.058 * Math.sin(PI * u))
        p.z += side * v * 0.077 * u
        p.y += 0.012 * v + 0.023 * v * u ** 2
        return p
      }
      patch(teamKit, 'Team • double canard', lip, 21, 5, foil)
      sweep(teamKit, 'Team • white leading edge', inlay, 0.006, (u) => foil(u, 1), 21)
      sweep(teamKit, 'Team • tip', lip, 0.006, (v) => foil(1, v), 6)
    }
    const extension = (u: number, v: number) => {
      const p = plate(u, 0, 0)
      return p.add(V(-(0.061 + 0.026 * u) * (1 - v), -0.017 * (1 - v), side * 0.029 * u * (1 - v)))
    }
    patch(raceKit, 'Sakura • endurance floor', carbon, 51, 3, extension)
    sweep(raceKit, 'Sakura • accent line', inlay, 0.0075, (u) => extension(u, 0), 51)
    const wing = facets(raceKit, side)
    const rod = (m: T.Material, a: T.Vector3, b: T.Vector3, r: number) =>
      wing.beam(m, [a.x, a.y, side * a.z], [b.x, b.y, side * b.z], r)
    wing.panel(
      carbon,
      [
        [-2.278, 0.123, 1.069],
        [-2.17, 0.124, 1.065],
        [-2.17, 0.281, 1.048],
        [-2.281, 0.201, 1.059],
      ],
      0.004,
      'Front fence',
    )
    wing.panel(
      inlay,
      [
        [-2.281, 0.201, 1.059],
        [-2.17, 0.281, 1.048],
        [-2.17, 0.263, 1.05],
      ],
      0.002,
      'Sakura • fin tip',
    )
    for (const z of [0.41, 0.72]) {
      const u = (Math.asin(z / WIDTH) * 2) / PI
      const from = extension(u, 0.205)
      const to = lower(z < 0.5 ? z + 0.06 : 0.677, z < 0.5 ? 1 : 0.517, -0.007)
      rod(alloy, from, to, 0.0055)
      rod(dark, from, from.clone().lerp(to, 0.29), 0.01)
      rod(chrome, to, to.clone().lerp(from, 0.21), 0.008)
    }
  }
  // Enamel nose badge. The two pieces follow the same slanted T as the hood.
  const crest = (t: number, r: number, d: number) =>
    V(-2.425 + d, 0.521 + 0.029 * r * Math.cos(t * 2 * PI), 0.061 * r * Math.sin(t * 2 * PI))
  patch(root, 'Teku • bezel', chrome, 44, 4, (u, v) =>
    crest(u, 1 - 0.105 * v, 0.012 * (1 - v) ** 2),
  )
  const enamel = new T.CircleGeometry(0.901, 44).scale(0.061, 0.029, 1).rotateY(-PI * 0.5)
  add(root, 'Teku • enamel', enamel, well, -2.4249, 0.521, 0)
  sweep(root, 'Teku • border', inlay, 0.0022, (t) => crest(t, 0.892, -0.001), 44)
  const insignia = facets(root, 1)
  const mark = (material: T.Material, points: number[][]) =>
    insignia.panel(
      material,
      points.map(([x, y]) => [-2.427, 0.521 - 0.000112 * y, 0.000112 * x]),
      0,
      'Teku • insignia',
    )
  mark(inlay, [
    [-308, -43],
    [224, -140],
    [363, -110],
    [417, -62],
    [139, -42],
    [-76, 148],
    [-300, 94],
    [-61, 67],
    [16, -31],
  ])
  mark(chrome, [
    [71, 116],
    [245, -18],
    [379, -23],
    [281, 42],
    [431, 8],
    [326, 86],
  ])
  // Weld contiguous sections for uninterrupted paint highlights around the bumper.
  const pieces = shell.children.map((o) => (o as T.Mesh).geometry as T.BufferGeometry)
  const raw = mergeGeometries(pieces)
  raw.deleteAttribute('normal')
  raw.deleteAttribute('uv')
  const skin = mergeVertices(raw, 0.00001)
  skin.computeVertexNormals()
  add(root, 'Chicane • bumper', skin, paint)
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
    const team = style === 'team',
      race = style === 'sakura'
    raceKit.visible = race
    teamKit.visible = team
    lens.color.setHex(race ? 0x827094 : team ? 0x71a1ee : 0x8faeca)
    band.color.setHex(team ? 0x164de6 : race ? 0x2b2234 : 0xe6effa)
    lip.color.setHex(team ? 0x103db0 : race ? 0x15101a : 0xb7c9da)
    inlay.color.setHex(team ? 0xf1fafc : race ? 0xf82089 : 0xe9f4ff)
    band.metalness = team ? 0.41 : 0.806
    lip.metalness = team ? 0.49 : 0.686
    inlay.metalness = race ? 0.3 : 0.538
    applyLight()
  }
  setStyle('plain')
  return { setStyle, setKit, setBoost, lights }
}
