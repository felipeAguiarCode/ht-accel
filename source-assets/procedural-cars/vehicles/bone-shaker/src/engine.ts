import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Style } from './car'
import { add, mat, V, trace, tex, type Finish, type XYZ, PI } from './geometry'
import { group, label } from './surfaces'

const LONG_AXIS = V(-1, 0, 0)
const UP = V(0, 1, 0)

function cast(parent: T.Group, name: string, m: T.Material, p: XYZ, size: XYZ, chamfer = 0) {
  const g = chamfer ? new RoundedBoxGeometry(...size, 1, chamfer) : new T.BoxGeometry(...size)
  return add(parent, name, g, m, ...p)
}
function stud(parent: T.Group, m: T.Material, p: XYZ, r: number, length: number, n = 12, d = UP) {
  const o = add(parent, 'Machined fastener', new T.CylinderGeometry(r, r, length, n), m, ...p)
  o.quaternion.setFromUnitVectors(UP, d)
  return o
}
function lathe(parent: T.Group, name: string, m: T.Material, profile: number[][], n = 28) {
  return add(
    parent,
    name,
    new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      n,
    ),
    m,
  )
}

function line(parent: T.Group, m: T.Material, r: number, points: XYZ[], segments = 14, n = 7) {
  return trace(
    parent,
    'Plumbing',
    m,
    r,
    points.map((p) => V(...p)),
    n,
    false,
    segments,
  )
}
function clampLine(parent: T.Group, m: T.Material, tube: T.Mesh, t: number, r: number, w: number) {
  const path = (tube.geometry as T.TubeGeometry).parameters.path
  return stud(parent, m, path.getPointAt(t).toArray(), r, w, 18, path.getTangentAt(t))
}

// Bundle the removable sets independently so the entire bank switches at once.
function install(parent: T.Group, name: string, parts: T.Mesh[], material: T.Material) {
  const geo = mergeGeometries(
    parts.map((p) => {
      p.updateMatrix()
      p.removeFromParent()
      return p.geometry.applyMatrix4(p.matrix)
    }),
  )
  const merged = add(parent, name, geo, material)
  merged.userData.dynamic = true
  for (const p of parts) p.geometry.dispose()
  return merged
}

export function createEngine(body: T.Group, f: Finish) {
  const rack = group(body, 'Bone Shaker • blown V8')
  rack.position.x = -0.957
  const { chrome, dark, seal } = f
  const steel = mat(0xbac1c5, 0.82, 0.275)
  const nickel = mat(0xe0e1df, 0.901, 0.165)
  const block = mat(0x74100b, 0.42, 0.316)
  const leads = mat(0xdb190d, 0.19, 0.405)
  const iron = mat(0x343943, 0.76, 0.33)
  const brass = mat(0xebbb6a, 0.84, 0.266)
  const cover = mat(0x990a0d, 0.58, 0.209)
  const stacks = mat(0xeeeeec, 0.94, 0.123)
  const gasket = mat(0x17191b, 0.2, 0.515)
  const headers = mat(0xf2ede8, 0.906, 0.167)
  const cinder = mat(0x080508, 0.06, 0.68)
  const anodized = mat(0x91493c, 0.67, 0.27)
  const plasma = mat(0x008bfa, 0.42, 0.21)
  const screen = mat(0xe2a65e, 0.82, 0.319)
  screen.map = tex(512, 128, (c) => {
    c.fillStyle = '#fff'
    for (let i = 0; i < 64; i++) c.fillRect(i * 8, 0, 3, 128)
    for (let j = 0; j < 16; j++) c.fillRect(0, j * 8, 512, 3)
  })
  screen.alphaTest = 0.47
  for (const [key, m] of Object.entries({
    steel,
    nickel,
    block,
    leads,
    iron,
    brass,
    cover,
    stacks,
    gasket,
    headers,
    cinder,
    anodized,
    plasma,
    screen,
  }))
    m.name = 'V8 • ' + key
  plasma.emissive.setHex(0x009dff)
  headers.emissive.setHex(0xff4310)
  cinder.emissive.setHex(0xff3c09)
  const badge = label('Bone Shaker • rocker badge', 740, 124, (c) => {
    c.fillStyle = '#211e1f'
    c.fillRect(0, 0, 740, 124)
    c.strokeStyle = '#c2c1bd'
    c.lineWidth = 5
    c.strokeRect(6, 6, 728, 112)
    c.textAlign = 'center'
    c.font = 'italic 900 76px sans-serif'
    c.fillStyle = '#ffffff'
    c.fillText('BONE SHAKER', 370, 89)
  })
  const bolt = (parent: T.Group, p: XYZ, r = 0.009, m: T.Material = chrome) =>
    stud(parent, m, p, r, 0.012, 6)

  // Crankcase and two inclined banks of cylinders.
  cast(rack, 'Wet sump', iron, [0, 0.303, 0], [0.678, 0.112, 0.345], 0.031)
  cast(rack, 'Sump flange', nickel, [0, 0.356, 0], [0.728, 0.028, 0.39], 0.01)
  cast(rack, 'Crankcase', block, [0, 0.431, 0], [0.727, 0.155, 0.393], 0.026)
  cast(rack, 'Valley', steel, [0, 0.545, 0], [0.693, 0.158, 0.44], 0.037)
  for (const s of [-1, 1]) {
    cast(rack, 'Motor mount', iron, [0.073, 0.31, s * 0.276], [0.187, 0.096, 0.229], 0.024)
    bolt(rack, [0.08, 0.36, s * 0.343], 0.018)
    const bank = group(rack, 'Cylinder head')
    bank.position.set(0.013 * s, 0.559, 0.24 * s)
    bank.rotation.x = s * 0.679
    cast(bank, 'Bore casting', block, [0, -0.1, 0], [0.715, 0.221, 0.242], 0.022)
    cast(bank, 'Head gasket', seal, [0, 0.018, 0], [0.748, 0.019, 0.282], 0.008)
    cast(bank, 'Cylinder head', steel, [0, 0.073, 0], [0.751, 0.106, 0.286], 0.015)
    cast(bank, 'Channel', iron, [0, 0.132, 0], [0.733, 0.022, 0.277], 0.009)
    cast(bank, 'Polished flange', nickel, [0, 0.15, 0], [0.749, 0.022, 0.269], 0.009)
    cast(bank, 'Rocker cover', cover, [0, 0.185, 0], [0.728, 0.09, 0.248], 0.032)
    for (let i = -4; i <= 4; i++) {
      const l = Math.abs(i) < 2 ? 0.132 : 0.64
      for (const x of l < 0.5 ? [-0.254, 0.254] : [0]) {
        cast(bank, 'Milled cooling rib', nickel, [x, 0.232, 0.019 * i], [l, 0.008, 0.007])
      }
    }
    cast(bank, 'Cam badge', nickel, [0, 0.23, 0], [0.353, 0.012, 0.069], 0.006)
    const plate = add(bank, 'Bone Shaker', new T.PlaneGeometry(0.344, 0.057), badge, 0, 0.237, 0)
    plate.rotation.set(-PI / 2, 0, s === 1 ? 0 : PI)
    for (const z of [-0.112, 0.112]) {
      for (let n = 0; n < 5; n++) bolt(bank, [-0.322 + 0.161 * n, 0.222, z], 0.008)
    }
    for (let j = 0; j < 4; j++) {
      const x = -0.273 + 0.182 * j
      cast(bank, 'Port casting', iron, [x, 0.058, 0.143 * s], [0.148, 0.12, 0.041], 0.014)
      for (const v of [-1, 1]) {
        stud(bank, nickel, [x + 0.062 * v, 0.054, s * 0.17], 0.009, 0.019, 6, V(0, 0, s))
      }
      const pipe = line(
        rack,
        headers,
        0.047,
        [
          [x + 0.013 * s, 0.512, s * 0.361],
          [x + 0.013 * s, 0.483, s * 0.432],
          [x + 0.036, 0.393, s * 0.501],
          [x + 0.083, 0.314, s * 0.58],
          [x + 0.124, 0.31, s * 0.642],
          [x + 0.139, 0.348, s * 0.717],
          [x + 0.14, 0.385, s * 0.775],
        ],
        23,
        19,
      )
      clampLine(rack, iron, pipe, 0.166, 0.051, 0.022)
      clampLine(rack, brass, pipe, 0.196, 0.049, 0.006)
      clampLine(rack, anodized, pipe, 0.531, 0.048, 0.004)
      clampLine(rack, steel, pipe, 0.804, 0.048, 0.005)
      const curve = (pipe.geometry as T.TubeGeometry).parameters.path
      const tip = group(rack, 'Sweep-cut exhaust')
      tip.position.copy(curve.getPointAt(0.995))
      tip.quaternion.setFromUnitVectors(UP, curve.getTangentAt(0.995))
      lathe(tip, 'Chrome tip', headers, [
        [0.047, -0.003],
        [0.05, 0.009],
        [0.054, 0.025],
        [0.054, 0.097],
        [0.056, 0.105],
        [0.056, 0.111],
        [0.054, 0.114],
        [0.048, 0.114],
        [0.047, 0.111],
        [0.047, 0.096],
      ])
      lathe(tip, 'Inner wall', iron, [
        [0.047, 0.097],
        [0.041, 0.012],
      ])
      lathe(tip, 'Tip collar', nickel, [
        [0.053, 0.03],
        [0.055, 0.031],
        [0.055, 0.045],
        [0.053, 0.046],
      ])
      stud(tip, cinder, [0, 0.017, 0], 0.042, 0.008, 24)
      const side = V(0, 0.12, s * 0.99277).normalize()
      const plugX = x - 0.054 + s * 0.013
      stud(rack, steel, [plugX, 0.558, 0.415 * s], 0.014, 0.049, 8, side)
      stud(rack, seal, [plugX, 0.565, 0.449 * s], 0.015, 0.039, 12, side)
      line(
        rack,
        leads,
        0.0068,
        [
          [plugX, 0.565, 0.459 * s],
          [plugX + 0.014, 0.571, 0.477 * s],
          [plugX + 0.068, 0.59 + 0.014 * j, 0.478 * s],
          [0.34 + 0.012 * j, 0.6 + 0.014 * j, 0.466 * s],
          [0.406 + 0.015 * j, 0.652, 0.406 * s],
          [0.46 + 0.009 * j, 0.698, 0.153 * s],
          [0.444 + 0.008 * j, 0.736, 0.045 * s],
        ],
        22,
      )
    }
    for (const x of [0.017, 0.212]) {
      cast(rack, 'Lead comb', gasket, [x, 0.606, 0.474 * s], [0.018, 0.06, 0.027], 0.004)
    }
    // Braided coolant hose around each bank.
    const lineIn = line(
      rack,
      gasket,
      0.025,
      [
        [-0.331, 0.693, 0.268 * s],
        [-0.413, 0.706, 0.297 * s],
        [-0.48, 0.677, 0.331 * s],
        [-0.524, 0.581, 0.329 * s],
        [-0.565, 0.52, 0.259 * s],
        [-0.625, 0.51, 0.215 * s],
      ],
      19,
      10,
    )
    for (const t of [0.14, 0.21, 0.81, 0.87]) clampLine(rack, chrome, lineIn, t, 0.027, 0.009)
    const feed = line(rack, nickel, 0.012, [
      [0.324, 0.766, 0.176 * s],
      [0.412, 0.786, 0.181 * s],
      [0.479, 0.741, 0.193 * s],
      [0.504, 0.578, 0.226 * s],
      [0.485, 0.438, 0.302 * s],
      [0.347, 0.342, 0.319 * s],
    ])
    for (const t of [0.133, 0.821]) clampLine(rack, brass, feed, t, 0.02, 0.036)
  }
  stud(rack, iron, [0.441, 0.556, 0], 0.061, 0.269)
  stud(rack, brass, [0.441, 0.672, 0], 0.088, 0.027)
  stud(rack, seal, [0.441, 0.712, 0], 0.079, 0.058)
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    stud(rack, leads, [0.441 + 0.058 * Math.cos(a), 0.745, 0.058 * Math.sin(a)], 0.012, 0.027)
  }

  // Polished Roots case, end plates, drive snout and studs.
  cast(rack, 'Blower manifold', iron, [0, 0.606, 0], [0.69, 0.061, 0.399], 0.022)
  for (const s of [-1, 1]) {
    stud(rack, steel, [0, 0.687, s * 0.073], 0.104, 0.593, 28, LONG_AXIS)
    cast(rack, 'Blower end plate', nickel, [s * 0.307, 0.689, 0], [0.04, 0.19, 0.368], 0.019)
    for (let i = 0; i <= 6; i++) {
      const x = -0.258 + i * 0.086
      cast(rack, 'Blower case flute', nickel, [x, 0.694, 0.163 * s], [0.022, 0.132, 0.047], 0.011)
      bolt(rack, [x, 0.757, 0.171 * s], 0.007, brass)
    }
  }
  stud(rack, iron, [-0.374, 0.693, 0], 0.071, 0.148, 28, LONG_AXIS)
  stud(rack, nickel, [-0.415, 0.693, 0], 0.079, 0.023, 28, LONG_AXIS)
  cast(rack, 'Plenum base', nickel, [0, 0.777, 0], [0.73, 0.035, 0.344], 0.014)
  cast(rack, 'Intake gasket', gasket, [0, 0.801, 0], [0.727, 0.019, 0.343], 0.008)
  cast(rack, 'Intake plate', steel, [0, 0.818, 0], [0.73, 0.021, 0.344], 0.007)

  // Eight flared bellmouths. Kits add wire gauze or ionized inlet rings.
  const grilles: T.Mesh[] = [],
    rings: T.Mesh[] = []
  for (const s of [-1, 1]) {
    line(
      rack,
      brass,
      0.013,
      [
        [-0.342, 0.851, 0.184 * s],
        [0.342, 0.851, 0.184 * s],
      ],
      1,
      12,
    )
    for (const x of [-0.343, 0.343]) {
      stud(rack, iron, [x, 0.851, 0.184 * s], 0.019, 0.019, 6, LONG_AXIS)
    }
    for (let j = 0; j < 4; j++) {
      const x = -0.267 + j * 0.178
      const stem = group(rack, 'Velocity stack')
      stem.position.set(x, 0.824, 0.086 * s)
      stem.rotation.x = s * 0.118
      lathe(
        stem,
        'Cast throttle body',
        iron,
        [
          [0.069, 0],
          [0.069, 0.026],
          [0.063, 0.032],
          [0.061, 0.036],
          [0.061, 0.064],
          [0.057, 0.07],
        ],
        20,
      )
      lathe(
        stem,
        'Heeled inlet',
        stacks,
        [
          [0.061, 0.049],
          [0.066, 0.053],
          [0.066, 0.065],
          [0.045, 0.073],
          [0.045, 0.13],
          [0.046, 0.155],
          [0.048, 0.179],
          [0.053, 0.197],
          [0.063, 0.205],
          [0.065, 0.209],
          [0.063, 0.213],
          [0.057, 0.211],
          [0.048, 0.199],
          [0.043, 0.18],
          [0.041, 0.16],
          [0.04, 0.135],
          [0.04, 0.094],
        ],
        32,
      )
      lathe(
        stem,
        'Throat',
        iron,
        [
          [0.04, 0.095],
          [0.039, 0.046],
        ],
        20,
      )
      stud(stem, seal, [0, 0.053, 0], 0.047, 0.009, 24)
      stud(stem, brass, [0, 0.059, 0], 0.003, 0.092, 6, LONG_AXIS)
      stud(stem, brass, [0, 0.033, s * 0.073], 0.014, 0.058, 8, V(0, 0, s))
      stud(rack, anodized, [x, 0.856, 0.187 * s], 0.018, 0.039, 10)
      for (const dx of [-0.062, 0.062]) bolt(rack, [x + dx, 0.831, 0.147 * s], 0.007)
      const guard = add(
        rack,
        'Wire gauze',
        new T.SphereGeometry(0.056, 20, 7, 0, 2 * PI, 0, PI / 2),
        screen,
      )
      guard.scale.y = 0.52
      guard.rotation.x = stem.rotation.x
      guard.position
        .copy(UP)
        .applyQuaternion(stem.quaternion)
        .multiplyScalar(0.204)
        .add(stem.position)
      grilles.push(guard)
      const ring = add(rack, 'Inlet ring', new T.TorusGeometry(0.048, 0.004, 6, 24), plasma)
      ring.position
        .copy(UP)
        .applyQuaternion(stem.quaternion)
        .multiplyScalar(0.17)
        .add(stem.position)
      ring.rotation.x = stem.rotation.x + PI / 2
      rings.push(ring)
    }
  }
  const meshFilter = install(rack, 'Intake screens', grilles, screen)
  const halos = install(rack, 'Induction rings', rings, plasma)
  // Fixed two-sheave belt. Bolt circles and cutouts on both hubs rotate as a unit.
  const cams: T.Group[] = []
  const gearRadius = 0.099
  for (const y of [0.41, 0.693]) {
    stud(rack, iron, [-0.412, y, 0], 0.088, 0.134, 30, LONG_AXIS)
    stud(rack, gasket, [-0.497, y, 0], gearRadius, 0.091, 40, LONG_AXIS)
    for (const x of [-0.447, -0.546]) stud(rack, nickel, [x, y, 0], 0.103, 0.011, 40, LONG_AXIS)
    stud(rack, seal, [-0.551, y, 0], 0.087, 0.009, 38, LONG_AXIS)
    const wheel = group(rack, 'Drive pulley', true)
    wheel.position.set(-0.559, y, 0)
    cams.push(wheel)
    const cutout = new T.Shape()
    cutout.absarc(0, 0, 0.083, 0, 2 * PI, false)
    for (let j = 0; j < 8; j++) {
      const angle = (j * PI) / 4
      const hole = new T.Path()
      hole.absarc(0.057 * Math.cos(angle), 0.057 * Math.sin(angle), 0.015, 0, 2 * PI, true)
      cutout.holes.push(hole)
    }
    add(
      wheel,
      'Lightened pulley',
      new T.ExtrudeGeometry(cutout, { depth: 0.008, bevelEnabled: false, curveSegments: 9 }),
      steel,
    ).rotation.y = -PI / 2
    stud(wheel, brass, [-0.01, 0, 0], 0.031, 0.023, 22, LONG_AXIS)
    stud(wheel, iron, [-0.024, 0, 0], 0.019, 0.017, 6, LONG_AXIS)
  }
  for (const s of [-1, 1]) {
    cast(rack, 'Blower belt', gasket, [-0.497, 0.552, gearRadius * s], [0.091, 0.285, 0.011])
    for (let i = 0; i < 21; i++)
      cast(rack, 'Belt rib', dark, [-0.497, 0.416 + 0.0135 * i, 0.092 * s], [0.087, 0.007, 0.006])
    stud(rack, iron, [-0.4, 0.472, 0.256 * s], 0.076, 0.119, 24, LONG_AXIS)
    for (const x of [-0.455, -0.423, -0.39])
      stud(rack, steel, [x, 0.472, 0.256 * s], 0.08, 0.011, 24, LONG_AXIS)
    stud(rack, brass, [-0.474, 0.472, 0.256 * s], 0.049, 0.033, 24, LONG_AXIS)
    stud(rack, chrome, [-0.496, 0.472, 0.256 * s], 0.027, 0.027, 6, LONG_AXIS)
    line(
      rack,
      iron,
      0.019,
      [
        [-0.394, 0.477, 0.254 * s],
        [-0.442, 0.361, 0.22 * s],
        [-0.409, 0.333, 0.123 * s],
      ],
      7,
    )
  }

  let style: Style = 'plain',
    kit = true
  function updateKit() {
    meshFilter.visible = kit && style === 'maniacs'
    halos.visible = kit && style === 'teku'
  }
  function setStyle(next: Style) {
    style = next
    const hot = style === 'maniacs',
      club = style === 'teku'
    cover.color.setHex(hot ? 0x141619 : club ? 0x154aab : 0x990a0d)
    leads.color.setHex(hot ? 0xff6a06 : club ? 0x0a9bff : 0xb41007)
    block.color.setHex(hot ? 0x4f280f : club ? 0x18365d : 0x74100b)
    stacks.color.setHex(hot ? 0xf3bf82 : club ? 0x96c8ed : 0xf0f0f0)
    headers.color.setHex(hot ? 0xe8c59a : club ? 0xb5deff : 0xf4f0ea)
    brass.color.setHex(club ? 0xff7d15 : 0xebbb6a)
    anodized.color.setHex(hot ? 0xfe7617 : club ? 0x2a77cf : 0x9a1610)
    updateKit()
  }
  setStyle('plain')
  return {
    setStyle,
    setKit(on: boolean) {
      kit = on
      updateKit()
    },
    setRPM(rpm: number, load: number) {
      for (const cam of cams) cam.rotation.x = (rpm / 900 + load * 0.25) * PI
    },
    setBoost(level: number) {
      const heat = level * level
      headers.emissiveIntensity = 0.058 * heat
      plasma.emissiveIntensity = 1.05 + heat * 2
      cinder.emissiveIntensity = heat * 3.1
    },
  }
}
