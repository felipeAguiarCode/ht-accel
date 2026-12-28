import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Style } from './car'
import { add, mat, V, trace, patch, type Finish, type XYZ, PI } from './geometry'
import { group, label } from './surfaces'

// A front-mounted longitudinal turbo four. Coordinates are in metres.
export function createEngine(body: T.Group, f: Finish) {
  const rack = group(body, 'Power Rage • 2.8 DOHC')
  const alloy = mat(0xbccad5, 0.85, 0.245),
    iron = mat(0x505563, 0.8, 0.35),
    brass = mat(0xd68e46, 0.78, 0.26),
    header = mat(0xc48958, 0.87, 0.235),
    throat = mat(0x202533, 0.74, 0.355)
  header.emissive.setHex(0xff4810)
  header.emissiveIntensity = 0.016
  const { chrome, seal, dark, accent, orange, carbon } = f
  const box = (
    name: string,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    l: number,
    h: number,
    w: number,
    b = 0,
  ) =>
    add(
      rack,
      name,
      b ? new RoundedBoxGeometry(l, h, w, 1, b) : new T.BoxGeometry(l, h, w),
      m,
      x,
      y,
      z,
    )
  const cyl = (m: T.Material, x: number, y: number, z: number, r: number, h: number, s = 20) =>
    add(rack, 'Machined disc', new T.CylinderGeometry(r, r, h, s), m, x, y, z)
  const lathe = (m: T.Material, x: number, y: number, z: number, profile: number[][], n = 24) =>
    add(
      rack,
      'Turned alloy',
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        n,
      ),
      m,
      x,
      y,
      z,
    )
  const tube = (m: T.Material, r: number, pts: XYZ[], n = 13, s = 8) =>
    trace(
      rack,
      'Fluid line',
      m,
      r,
      pts.map((p) => V(...p)),
      s,
      false,
      n,
    )
  function bolt(x: number, y: number, z: number, r = 0.011) {
    cyl(iron, x, y, z, r * 1.28, 0.004, 10)
    cyl(chrome, x, y + 0.006, z, r, 0.01, 6)
  }

  function longitudinal(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    n = 18,
  ) {
    const p = cyl(m, x, y, z, r, w, n)
    p.rotation.z = PI / 2
    return p
  }
  function ferrules(
    line: T.Mesh,
    r: number,
    at: number[],
    m: T.Material = chrome,
    bead = 0.0025,
  ) {
    const path = (line.geometry as T.TubeGeometry).parameters.path
    for (const t of at) {
      const p = path.getPointAt(t)
      const ring = add(rack, 'Clamp', new T.TorusGeometry(r, bead, 4, 14), m, p.x, p.y, p.z)
      ring.quaternion.setFromUnitVectors(V(0, 0, 1), path.getTangentAt(t))
    }
  }
  const cover = mat(0x1556b9, 0.59, 0.26)
  cover.name = 'Powder coat • cam cover'
  header.name = 'Heat blued exhaust • Power Rage'
  brass.name = 'Gold anodized hardware'
  const blueing = mat(0x493c75, 0.78, 0.31)
  const centre = -1.397
  box('Oil sump', dark, centre, 0.291, 0, 0.719, 0.226, 0.362, 0.026)
  box('Lower crankcase', iron, centre, 0.473, 0, 0.715, 0.219, 0.338, 0.033)
  box('Oil gallery', seal, centre, 0.589, 0, 0.728, 0.033, 0.343, 0.014)
  box('Cylinder head', alloy, centre, 0.646, 0, 0.719, 0.108, 0.325, 0.02)
  box('Cam cover gasket', seal, centre, 0.704, 0, 0.709, 0.032, 0.301, 0.011)
  box('Camshaft carrier', cover, centre, 0.742, 0, 0.691, 0.071, 0.277, 0.018)
  box('Cam channel', carbon, centre, 0.777, 0, 0.688, 0.026, 0.115, 0.009)
  for (const s of [-1, 1]) {
    box('Twin cam', cover, centre, 0.769, s * 0.097, 0.686, 0.069, 0.088, 0.029)
    for (const dz of [-0.017, 0, 0.017])
      box('Polished rib', alloy, centre, 0.803, s * 0.097 + dz, 0.608, 0.006, 0.006)
    for (let j = 0; j < 5; j++) bolt(-1.68 + j * 0.143, 0.806, s * 0.097, 0.0068)
    box('Chassis rail', iron, -1.49, 0.236, 0.402 * s, 1.139, 0.112, 0.195, 0.019)
    box('Elastomer mount', seal, -1.364, 0.349, 0.274 * s, 0.234, 0.124, 0.294, 0.018)
    box('Mount', throat, -1.364, 0.42, 0.279 * s, 0.201, 0.067, 0.278, 0.009)
    bolt(-1.379, 0.457, 0.36 * s, 0.016)
  }
  const plaque = label('Power Rage • 16V 2.8', 1220, 202, (c) => {
    c.fillStyle = '#0d121b'
    c.fillRect(0, 0, 1220, 202)
    c.transform(1, 0, -0.201, 1, 39, 0)
    c.fillStyle = '#eff5fe'
    c.font = '900 126px Arial'
    c.fillText('TEKU', 133, 154)
    c.fillStyle = '#b9cad9'
    c.font = 'bold 73px Arial'
    c.fillText('POWER RAGE', 553, 146)
  })
  add(
    rack,
    'TEKU cam plaque',
    new T.PlaneGeometry(0.523, 0.086),
    plaque,
    -1.455,
    0.791,
    0,
  ).rotation.x = -PI / 2
  for (let i = 0; i < 3; i++)
    box('Division', accent, -1.705 + i * 0.014, 0.792, 0, 0.008, 0.002, 0.064).rotation.y = 0.2
  cyl(dark, -1.124, 0.787, 0, 0.047, 0.032, 16)
  cyl(accent, -1.124, 0.808, 0, 0.038, 0.012, 12)
  box('Oil cap', iron, -1.124, 0.817, 0, 0.063, 0.012, 0.016, 0.005)

  // One forged timing pulley per cam and a toothed belt around the crankshaft.
  box('Timing cover', throat, -1.747, 0.548, 0, 0.056, 0.431, 0.333, 0.039)
  for (const [y, z, r] of [
    [0.705, 0.077, 0.067],
    [0.705, -0.077, 0.067],
    [0.384, 0, 0.075],
    [0.524, -0.123, 0.044],
    [0.547, 0.093, 0.042],
  ]) {
    longitudinal(seal, -1.808, y, z, r, 0.051, 36)
    longitudinal(brass, -1.835, y, z, r - 0.003, 0.009, 32)
    longitudinal(iron, -1.843, y, z, r * 0.79, 0.01, 28)
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3
      const rib = box(
        'Timing • spokes',
        brass,
        -1.85,
        y + r * 0.49 * Math.cos(a),
        z + r * 0.49 * Math.sin(a),
        0.009,
        0.67 * r,
        0.167 * r,
      )
      rib.rotation.x = a
      longitudinal(
        seal,
        -1.85,
        y + r * 0.494 * Math.cos(a + 0.479),
        z + r * 0.494 * Math.sin(a + 0.479),
        r * 0.14,
        0.006,
        9,
      )
    }
    longitudinal(chrome, -1.857, y, z, r * 0.282, 0.021, 12)
    longitudinal(iron, -1.872, y, z, r * 0.167, 0.016, 6)
  }
  const belt = [
    [-0.077, 0.776],
    [0.077, 0.776],
    [0.113, 0.766],
    [0.139, 0.74],
    [0.147, 0.7],
    [0.136, 0.534],
    [0.071, 0.354],
    [0.048, 0.325],
    [0, 0.306],
    [-0.05, 0.327],
    [-0.146, 0.479],
    [-0.17, 0.533],
    [-0.146, 0.721],
    [-0.127, 0.754],
    [-0.077, 0.776],
  ]
  for (let k = 1; k < belt.length; k++) {
    const [z1, y1] = belt[k - 1],
      [z2, y2] = belt[k]
    const beltPart = box(
      'Timing belt',
      seal,
      -1.807,
      (y1 + y2) / 2,
      (z1 + z2) / 2,
      0.044,
      0.009,
      Math.hypot(y2 - y1, z2 - z1) + 0.003,
    )
    beltPart.rotation.x = -Math.atan2(y2 - y1, z2 - z1)
  }
  // Inlet runners, throttle plenum, braided fuel feed and ignition leads.
  box('Plenum', alloy, -1.408, 0.64, -0.319, 0.679, 0.196, 0.184, 0.067)
  box('Inlet crown', carbon, -1.409, 0.725, -0.325, 0.543, 0.056, 0.124, 0.023)
  box('Spine', accent, -1.42, 0.755, -0.318, 0.509, 0.01, 0.011)
  box('Fuel rail', brass, -1.403, 0.733, -0.173, 0.628, 0.034, 0.025, 0.005)
  for (let i = 0; i < 4; i++) {
    const x = -1.655 + 0.169 * i
    const inlet = tube(
      alloy,
      0.048,
      [
        [x, 0.618, -0.125],
        [x, 0.659, -0.176],
        [x, 0.664, -0.218],
        [x, 0.646, -0.314],
      ],
      13,
      12,
    )
    ferrules(inlet, 0.0485, [0.337, 0.719], iron)
    cyl(iron, x, 0.704, -0.174, 0.021, 0.066, 10)
    bolt(x, 0.751, -0.173, 0.008)
    for (const side of [-1, 1]) bolt(x, 0.741, -0.316 + 0.069 * side, 0.006)
    tube(
      dark,
      0.009,
      [
        [x, 0.74, -0.178],
        [x + 0.029, 0.749, -0.173],
        [x + 0.023, 0.772, -0.147],
        [x + 0.021, 0.774, -0.118],
      ],
      8,
      6,
    )
    // Each primary has its own equal-radius sweep and weld beads.
    const primary = tube(
      header,
      0.032,
      [
        [x, 0.649, 0.142],
        [x + 0.006, 0.694, 0.204],
        [x + 0.011, 0.733, 0.257],
        [x - 0.026, 0.738, 0.29],
        [x - 0.099, 0.688, 0.288],
        [x - 0.128, 0.572, 0.293],
        [x - 0.144, 0.547, 0.302],
      ],
      23,
      14,
    )
    ferrules(primary, 0.0323, [0.144, 0.258, 0.377, 0.537, 0.66, 0.774], iron, 0.0018)
    ferrules(primary, 0.0326, [0.21, 0.236, 0.467, 0.497], blueing, 0.006)
    cyl(iron, x, 0.665, 0.163, 0.039, 0.042, 12).rotation.x = PI / 2
    cyl(alloy, x, 0.675, 0.181, 0.036, 0.006, 16).rotation.x = PI / 2
  }
  const collector = tube(
    header,
    0.049,
    [
      [-1.273, 0.543, 0.309],
      [-1.416, 0.542, 0.304],
      [-1.593, 0.541, 0.306],
      [-1.747, 0.537, 0.305],
      [-1.804, 0.535, 0.309],
      [-1.798, 0.498, 0.359],
      [-1.682, 0.487, 0.419],
      [-1.624, 0.512, 0.408],
    ],
    20,
    14,
  )
  longitudinal(header, -1.279, 0.543, 0.309, 0.049, 0.013, 14)
  ferrules(collector, 0.049, [0.254, 0.513, 0.738], iron)
  tube(
    iron,
    0.046,
    [
      [-1.556, 0.481, 0.357],
      [-1.409, 0.423, 0.372],
      [-1.288, 0.408, 0.342],
      [-0.948, 0.315, 0.295],
    ],
    18,
    12,
  )
  // Compressor inlet tilted up toward the front wing. The curved blades
  // share a single pivot so the throttle can change the wheel phase.
  const turbo = group(rack, 'Turbo • 2.8')
  turbo.position.set(-1.688, 0.643, 0.421)
  turbo.rotation.z = 0.494
  const ring = (m: T.Material, h: number, r: number, d: number, n = 30) =>
    add(turbo, 'Cartridge', new T.CylinderGeometry(r, r, d, n), m, 0, h)
  ring(header, -0.124, 0.123, 0.118)
  ring(iron, -0.065, 0.105, 0.059)
  ring(chrome, -0.036, 0.121, 0.018)
  ring(iron, -0.003, 0.093, 0.052)
  patch(turbo, 'Turbocharger • compressor scroll', alloy, 54, 15, (u, v) => {
    const theta = (0.5 + 2 * u) * PI,
      phi = v * 2 * PI,
      r = 0.024 + 0.018 * u
    const radius = 0.089 + 0.018 * u + r * Math.cos(phi)
    return V(radius * Math.cos(theta), r * Math.sin(phi), radius * Math.sin(theta))
  })
  const inletProfile = [
    [0.065, -0.026],
    [0.078, 0.034],
    [0.081, 0.055],
    [0.086, 0.061],
    [0.086, 0.067],
    [0.077, 0.073],
    [0.068, 0.071],
    [0.06, 0.049],
    [0.056, 0.02],
    [0.056, -0.02],
  ]
  const inletShroud = lathe(chrome, 0, 0, 0, inletProfile, 36)
  turbo.add(inletShroud)
  ring(seal, 0.021, 0.059, 0.014)
  const fan = group(turbo, 'Billet impeller', true)
  for (let i = 0; i < 12; i++)
    patch(fan, 'Inducer blade', alloy, 7, 3, (u, v) => {
      const a = (i * PI) / 6 + 0.67 * u + 0.12 * v,
        r = 0.007 + u * 0.047
      return V(r * Math.cos(a), 0.029 + (0.027 - 0.012 * u) * v, r * Math.sin(a))
    })
  ring(iron, 0.046, 0.012, 0.038, 14)
  ring(brass, 0.066, 0.009, 0.008, 6)
  for (let j = 0; j < 7; j++)
    add(
      turbo,
      'Shroud bolt',
      new T.CylinderGeometry(0.004, 0.004, 0.008, 6),
      iron,
      0.075 * Math.cos((j * 2 * PI) / 7),
      0.071,
      0.075 * Math.sin((j * 2 * PI) / 7),
    )

  // Front heat exchanger with a cast cap and two polished charge pipes.
  box('Charge cooler', throat, -2.019, 0.475, 0, 0.134, 0.456, 1.064, 0.025)
  box('Core', seal, -2.019, 0.699, 0, 0.124, 0.018, 1.004, 0.002)
  for (let j = 0; j < 57; j++)
    box('Heat exchanger fin', alloy, -2.02, 0.71, -0.464 + 0.01656 * j, 0.116, 0.012, 0.005)
  for (const s of [-1, 1]) {
    box('Coolant tank', alloy, -2.019, 0.625, s * 0.483, 0.16, 0.233, 0.134, 0.021)
    box('Tank seam', iron, -2.024, 0.672, s * 0.484, 0.157, 0.013, 0.143, 0.005)
    bolt(-2.083, 0.742, s * 0.516, 0.008)
    bolt(-1.958, 0.742, s * 0.516, 0.008)
  }
  box('Fan housing', dark, -1.927, 0.47, 0, 0.041, 0.4, 0.72, 0.022)
  for (const s of [-1, 1]) {
    longitudinal(iron, -1.918, 0.462, s * 0.172, 0.171, 0.032, 28)
    longitudinal(seal, -1.897, 0.462, s * 0.172, 0.151, 0.019, 28)
    longitudinal(alloy, -1.882, 0.462, s * 0.172, 0.048, 0.019, 14)
  }
  const cross = box(
    'Upper radiator tie bar',
    carbon,
    -2.027,
    0.747,
    0,
    0.102,
    0.036,
    0.884,
    0.014,
  )
  const id = label('Power Rage • I4 Turbo', 920, 96, (c) => {
    c.fillStyle = '#e1e8f1'
    c.font = 'italic 900 77px Arial'
    c.textAlign = 'center'
    c.fillText('2.8    /    16V    /    TURBO', 460, 77)
  })
  add(
    rack,
    'Equipment badge',
    new T.PlaneGeometry(0.45, 0.047),
    id,
    cross.position.x,
    0.766,
    0,
  ).rotation.set(-PI / 2, -PI / 2, 0, 'YXZ')
  for (const s of [-1, 1]) {
    bolt(-2.026, 0.765, 0.39 * s, 0.01)
    bolt(-2.026, 0.765, 0.346 * s, 0.01)
  }
  const hot = tube(
    alloy,
    0.04,
    [
      [-1.681, 0.642, 0.529],
      [-1.804, 0.609, 0.525],
      [-1.893, 0.628, 0.493],
      [-1.992, 0.656, 0.473],
    ],
    13,
    14,
  )
  ferrules(hot, 0.041, [0.534, 0.754], dark, 0.008)
  ferrules(hot, 0.042, [0.505, 0.785], chrome, 0.003)
  const feed = tube(
    blueing,
    0.013,
    [
      [-1.641, 0.532, 0.377],
      [-1.716, 0.57, 0.301],
      [-1.819, 0.594, 0.239],
      [-1.727, 0.623, 0.122],
    ],
    16,
    8,
  )
  ferrules(feed, 0.014, [0.257, 0.427, 0.683], brass)
  const cold = tube(
    chrome,
    0.048,
    [
      [-1.99, 0.67, -0.488],
      [-1.901, 0.681, -0.488],
      [-1.819, 0.672, -0.457],
      [-1.792, 0.663, -0.357],
      [-1.732, 0.664, -0.317],
      [-1.615, 0.665, -0.318],
    ],
    24,
    16,
  )
  ferrules(cold, 0.049, [0.256, 0.71], accent, 0.013)
  ferrules(cold, 0.05, [0.207, 0.302, 0.668, 0.745], iron, 0.005)
  const returnLine = tube(
    dark,
    0.022,
    [
      [-1.954, 0.603, 0.191],
      [-1.891, 0.635, 0.183],
      [-1.822, 0.694, 0.187],
      [-1.72, 0.695, 0.148],
    ],
    14,
    9,
  )
  ferrules(returnLine, 0.023, [0.312, 0.84])
  // Suspension towers, adjustable strut brace and pressure reservoir.
  for (const s of [-1, 1]) {
    const z = s * 0.479
    cyl(throat, -1.373, 0.519, z, 0.107, 0.372)
    cyl(iron, -1.373, 0.711, z, 0.094, 0.024)
    cyl(dark, -1.373, 0.732, z, 0.067, 0.026)
    cyl(accent, -1.373, 0.749, z, 0.05, 0.013)
    cyl(chrome, -1.373, 0.768, z, 0.021, 0.031, 6)
    for (let j = 0; j < 5; j++)
      bolt(
        -1.373 + 0.078 * Math.cos(j * PI * 0.4),
        0.725,
        z + 0.078 * Math.sin(j * PI * 0.4),
        0.009,
      )
    box('Clevis', iron, -1.279, 0.739, z, 0.12, 0.058, 0.072, 0.012)
    bolt(-1.261, 0.771, z, 0.01)
  }
  const brace = tube(
    alloy,
    0.021,
    [
      [-1.27, 0.756, -0.48],
      [-1.148, 0.822, -0.428],
      [-1.013, 0.833, -0.226],
      [-1.002, 0.84, 0],
      [-1.013, 0.833, 0.226],
      [-1.148, 0.822, 0.428],
      [-1.27, 0.756, 0.48],
    ],
    36,
    10,
  )
  ferrules(brace, 0.022, [0.104, 0.13, 0.87, 0.896], accent, 0.007)
  const reservoir = -0.989
  cyl(iron, reservoir, 0.54, 0.454, 0.082, 0.229)
  lathe(alloy, reservoir, 0.672, 0.454, [
    [0.081, -0.067],
    [0.087, -0.062],
    [0.084, -0.057],
    [0.084, 0.017],
    [0.074, 0.028],
    [0.048, 0.048],
    [0.035, 0.053],
  ])
  cyl(seal, reservoir, 0.732, 0.454, 0.044, 0.027, 12)
  cyl(accent, reservoir, 0.748, 0.454, 0.035, 0.009, 12)
  tube(
    iron,
    0.011,
    [
      [-0.988, 0.672, 0.499],
      [-0.965, 0.713, 0.377],
      [-1.101, 0.713, 0.338],
      [-1.184, 0.67, 0.276],
    ],
    12,
    7,
  )
  box('Battery box', seal, -1.032, 0.521, -0.443, 0.248, 0.264, 0.219, 0.012)
  box('Battery lid', throat, -1.032, 0.663, -0.443, 0.251, 0.038, 0.224, 0.009)
  for (const s of [-1, 1]) {
    box(
      'Cell cap',
      s < 0 ? dark : accent,
      -1.033 + s * 0.079,
      0.688,
      -0.504,
      0.046,
      0.03,
      0.041,
      0.003,
    )
    for (let j = s < 0 ? 1 : 0; j < 4; j++)
      box('Cooling rib', iron, -1.035 + j * 0.025 * s, 0.685, -0.408, 0.009, 0.011, 0.119)
    tube(
      s < 0 ? dark : accent,
      0.009,
      [
        [-1.033 + s * 0.079, 0.69, -0.505],
        [-1.049 + s * 0.079, 0.717, -0.542],
        [-1.216, 0.684, -0.534],
        [-1.311, 0.596, -0.506],
      ],
      12,
      7,
    )
  }
  box('Electrical tray', iron, -1.068, 0.352, -0.418, 0.324, 0.091, 0.306, 0.009)
  box('Tank bracket', iron, -1.041, 0.392, 0.423, 0.236, 0.121, 0.252, 0.021)
  box('Expansion cap', seal, -0.989, 0.755, 0.454, 0.051, 0.007, 0.012, 0.003)
  for (const s of [-1, 1]) {
    const line = tube(
      iron,
      0.008,
      [
        [-0.937, 0.607, 0.434 + 0.018 * s],
        [-1.122, 0.628, 0.501 + 0.018 * s],
        [-1.216, 0.613, 0.533 + 0.018 * s],
        [-1.337, 0.581, 0.512 + 0.018 * s],
      ],
      14,
      6,
    )
    ferrules(line, 0.008, [0.57, 0.63], dark, 0.002)
  }
  const loom = tube(
    orange,
    0.009,
    [
      [-1.422, 0.65, -0.458],
      [-1.465, 0.699, -0.458],
      [-1.587, 0.67, -0.48],
      [-1.739, 0.662, -0.467],
      [-1.821, 0.615, -0.432],
      [-1.873, 0.611, -0.272],
      [-1.906, 0.563, -0.207],
    ],
    16,
    7,
  )
  ferrules(loom, 0.009, [0.25, 0.39, 0.53], dark, 0.002)
  for (let j = 0; j < 3; j++)
    tube(
      j === 1 ? accent : dark,
      0.009,
      [
        [-1.046, 0.556, 0.031 + j * 0.046],
        [-0.99, 0.561, 0.031 + j * 0.046],
        [-1.025, 0.713, 0.168 + j * 0.043],
        [-1.112, 0.724, 0.217 + j * 0.044],
        [-1.178, 0.715, 0.187 + j * 0.042],
        [-1.195, 0.687, 0.129 + j * 0.006],
      ],
      12,
      6,
    )
  return {
    setStyle(style: Style) {
      cover.color.setHex(style === 'plain' ? 0x0b57c4 : style === 'pulse' ? 0x941c96 : 0xe23914)
      brass.color.setHex(style === 'plain' ? 0xe3a331 : style === 'pulse' ? 0x6cf2ff : 0xffcf38)
    },
    setBoost(level: number) {
      fan.rotation.y = level * 10.4
      header.emissiveIntensity = 0.012 + 0.44 * level * level
      blueing.emissive.copy(header.emissive)
      blueing.emissiveIntensity = 0.21 * level * level
    },
  }
}
