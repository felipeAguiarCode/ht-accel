import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Style } from './car'
import { add, mat, V, trace, patch, type Finish, type XYZ, PI } from './geometry'
import { group, label } from './surfaces'

// A longitudinal mid-mounted V8 with a paired booster system. Coordinates are in metres.
export function createEngine(body: T.Group, f: Finish) {
  const rack = group(body, 'Chicane • 6.5 DOHC')
  const alloy = mat(0xbccad5, 0.85, 0.245),
    iron = mat(0x505563, 0.8, 0.35),
    brass = mat(0xd68e46, 0.78, 0.26),
    header = mat(0xc48958, 0.87, 0.235),
    throat = mat(0x202533, 0.74, 0.355)
  header.emissive.setHex(0xff4810)
  header.emissiveIntensity = 0.016
  const { chrome, seal, dark, carbon } = f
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
  function ferrules(line: T.Mesh, r: number, at: number[], m: T.Material = chrome, bead = 0.0025) {
    const path = (line.geometry as T.TubeGeometry).parameters.path
    for (const t of at) {
      const p = path.getPointAt(t)
      const ring = add(rack, 'Clamp', new T.TorusGeometry(r, bead, 5, 18), m, p.x, p.y, p.z)
      ring.quaternion.setFromUnitVectors(V(0, 0, 1), path.getTangentAt(t))
    }
  }
  const cover = mat(0x1556b9, 0.59, 0.26)
  cover.name = 'Powder coat • cam cover'
  header.name = 'Heat blued exhaust • Chicane'
  brass.name = 'Gold anodized hardware'
  const blueing = mat(0x34396f, 0.79, 0.29)
  const ignition = mat(0xff9024, 0.43, 0.284)
  const rim = mat(0x0f509f, 0.67, 0.238)
  const energy = mat(0x44beff, 0.34, 0.208)
  const hot = mat(0xc63b17, 0.96, 0.36)
  hot.emissive.setHex(0xff480a)
  energy.name = 'Charge • annular stages'
  hot.name = 'Rocket • combustion throat'
  const plaque = label('6.5 • DOHC • Chicane', 1280, 242, (c) => {
    c.fillStyle = '#111721'
    c.fillRect(0, 0, 1280, 242)
    c.transform(1, 0, -0.158, 1, 43, 0)
    c.fillStyle = '#eaf6ff'
    c.font = '900 129px Arial'
    c.fillText('6.5', 75, 167)
    c.font = '900 101px Arial'
    c.fillText('V8   DOHC', 370, 165)
    c.fillStyle = '#ffbd55'
    c.fillRect(986, 63, 20, 105)
    c.fillRect(1018, 63, 20, 105)
    c.fillRect(1050, 63, 82, 105)
    c.fillStyle = '#111721'
    c.fillRect(1069, 78, 43, 10)
  })
  const brand = label('Cam bank • Teku', 960, 148, (c) => {
    c.fillStyle = '#f1faff'
    c.transform(1, 0, -0.218, 1, 51, 0)
    c.font = '1000 123px Arial'
    c.fillText('T E K U', 25, 121)
    c.font = 'bold 52px Arial'
    c.fillText('C H I C A N E', 566, 97)
  })
  const C = 1.409
  // A narrow wet sump sits below the V, sandwiched by the lower support rails.
  box('Structural sump', throat, C, 0.34, 0, 0.703, 0.151, 0.362, 0.024)
  box('Crankcase', iron, C, 0.473, 0, 0.703, 0.216, 0.381, 0.03)
  box('Oil seal', seal, C, 0.404, 0, 0.714, 0.022, 0.391, 0.008)
  box('Valley', dark, C, 0.626, 0, 0.661, 0.231, 0.32, 0.035)
  box('Charge plenum', alloy, C, 0.851, 0, 0.606, 0.186, 0.204, 0.058)
  box('Carbon plenum shell', carbon, C, 0.93, 0, 0.565, 0.081, 0.18, 0.04)
  box('Serial plate', throat, C, 0.968, 0, 0.423, 0.009, 0.097, 0.004)
  add(rack, 'Intake inlay', new T.PlaneGeometry(0.41, 0.078), plaque, C, 0.973, 0).rotation.x =
    -PI / 2
  for (const s of [-1, 1]) {
    for (const x of [C - 0.234, C + 0.234]) bolt(x, 0.968, s * 0.034, 0.007)
    box('Anodized inlay', rim, C, 0.964, 0.064 * s, 0.48, 0.006, 0.011)
    box('Rail', iron, C, 0.295, 0.467 * s, 1.017, 0.079, 0.113, 0.01)
    box('Upper rail', carbon, C, 0.727, 0.635 * s, 0.981, 0.089, 0.075, 0.015)
    for (const x of [1.183, 1.615]) {
      box('Solid mount', dark, x, 0.397, 0.359 * s, 0.142, 0.105, 0.458, 0.015)
      bolt(x, 0.45, 0.493 * s, 0.017)
    }
    // Rotate the head and both cam carriers as a unit about the crank centre.
    const bank = group(rack, s > 0 ? 'V8 • bank A' : 'V8 • bank B')
    bank.position.set(C, 0.43, 0)
    bank.rotation.x = s * 0.653
    const onBank = (p: T.Mesh) => {
      bank.add(p)
      return p
    }
    onBank(box('Cylinder casting', iron, 0, 0.196, s * 0.033, 0.666, 0.282, 0.215, 0.027))
    onBank(box('Head gasket', seal, 0, 0.33, s * 0.037, 0.695, 0.041, 0.234, 0.01))
    onBank(box('Cylinder head', alloy, 0, 0.386, s * 0.033, 0.688, 0.103, 0.246, 0.018))
    onBank(box('Cam cover gasket', seal, 0, 0.436, s * 0.029, 0.702, 0.016, 0.239, 0.006))
    onBank(box('Cam cover', cover, 0, 0.469, s * 0.033, 0.702, 0.076, 0.239, 0.019))
    for (const dz of [-0.082, 0.082]) {
      onBank(box('Cam carrier', cover, 0, 0.494, s * (0.033 + dz), 0.678, 0.074, 0.072, 0.033))
      for (const j of [-1, 1])
        onBank(
          box('Polished rib', chrome, 0, 0.529, s * (0.033 + dz + 0.012 * j), 0.64, 0.007, 0.006),
        )
      for (let i = 0; i < 5; i++) {
        const x = -0.303 + i * 0.1515
        onBank(cyl(iron, x, 0.499, s * (0.033 + 1.365 * dz), 0.013, 0.009, 10))
        onBank(cyl(chrome, x, 0.505, s * (0.033 + 1.365 * dz), 0.009, 0.008, 6))
      }
    }
    onBank(box('Coil cover', throat, 0, 0.505, s * 0.031, 0.65, 0.042, 0.086, 0.015))
    const tag = add(
      bank,
      'Anodized badge',
      new T.PlaneGeometry(0.422, 0.063),
      brand,
      -0.023 * s,
      0.527,
      s * 0.031,
    )
    tag.rotation.set(-PI / 2, s < 0 ? PI : 0, 0, 'YXZ')
    const oilX = s > 0 ? 0.255 : -0.261
    onBank(cyl(seal, oilX, 0.53, s * 0.031, 0.04, 0.018, 14))
    onBank(cyl(brass, oilX, 0.544, s * 0.031, 0.034, 0.012, 14))
    onBank(
      box('Oil cap key', throat, oilX, 0.552, s * 0.031, 0.053, 0.008, 0.013, 0.003),
    ).rotation.y = 0.55
    // Individual dry intake runners between a shared plenum and each head.
    for (let i = 0; i < 4; i++) {
      const x = C + (i - 1.5) * 0.148 + s * 0.0115
      const runner = tube(
        alloy,
        0.046,
        [
          [x, 0.905, 0.05 * s],
          [x, 0.909, 0.123 * s],
          [x, 0.897, 0.176 * s],
          [x + 0.005, 0.868, 0.209 * s],
          [x + 0.013, 0.81, 0.226 * s],
          [x + 0.014, 0.741, 0.236 * s],
        ],
        20,
        16,
      )
      ferrules(runner, 0.0466, [0.244, 0.739], throat, 0.005)
      ferrules(runner, 0.0463, [0.221, 0.268, 0.7, 0.775], chrome)
      cyl(brass, x, 0.866, 0.255 * s, 0.013, 0.066, 8)
      cyl(dark, x, 0.88, 0.255 * s, 0.019, 0.019, 10)
      const loom = tube(
        ignition,
        0.0075,
        [
          [x, 0.894, 0.255 * s],
          [x + 0.005, 0.916, 0.267 * s],
          [x + 0.024, 0.908, 0.285 * s],
          [x + 0.031, 0.883, 0.301 * s],
          [x + 0.029, 0.854, 0.31 * s],
          [x + 0.026, 0.836, 0.308 * s],
        ],
        12,
        7,
      )
      ferrules(loom, 0.008, [0.105, 0.788], dark, 0.003)
      onBank(cyl(seal, x - C + 0.026, 0.532, -0.023 * s, 0.016, 0.018, 12))
      onBank(cyl(brass, x - C + 0.026, 0.543, -0.023 * s, 0.012, 0.008, 8))
      // The header discharges into a separate side collector for each bank.
      const primary = tube(
        header,
        0.0295,
        [
          [x, 0.633, 0.322 * s],
          [x, 0.674, 0.421 * s],
          [x + 0.016, 0.711, 0.486 * s],
          [x + 0.058, 0.698, 0.53 * s],
          [x + 0.096, 0.638, 0.545 * s],
          [x + 0.105, 0.515, 0.527 * s],
        ],
        24,
        14,
      )
      ferrules(primary, 0.03, [0.19, 0.254, 0.321, 0.51, 0.63, 0.744], iron, 0.002)
      ferrules(primary, 0.03, [0.211, 0.473], blueing, 0.004)
      onBank(cyl(iron, x - C, 0.384, 0.17 * s, 0.039, 0.061, 14)).rotation.x = PI / 2
    }
    longitudinal(brass, C, 0.858, 0.254 * s, 0.012, 0.629, 10)
    for (const v of [-1, 1]) longitudinal(iron, C + 0.305 * v, 0.858, 0.254 * s, 0.019, 0.037, 8)
    longitudinal(header, 1.511, 0.488, 0.529 * s, 0.052, 0.731)
    tube(
      iron,
      0.046,
      [
        [1.804, 0.491, 0.53 * s],
        [1.854, 0.475, 0.443 * s],
        [1.856, 0.493, 0.373 * s],
        [1.864, 0.591, 0.347 * s],
      ],
      13,
      10,
    )
    // Braided outer circuit, returning to the front pressure accumulator.
    const braided = tube(
      blueing,
      0.018,
      [
        [0.982, 0.724, 0.505 * s],
        [1.009, 0.8, 0.542 * s],
        [1.183, 0.818, 0.588 * s],
        [1.435, 0.812, 0.599 * s],
        [1.668, 0.796, 0.577 * s],
        [1.819, 0.749, 0.408 * s],
      ],
      27,
      9,
    )
    ferrules(braided, 0.0184, [0.087, 0.226, 0.361, 0.572, 0.744, 0.944], chrome, 0.0045)
    ferrules(braided, 0.019, [0.103, 0.124, 0.553, 0.591, 0.926], brass, 0.0039)
    for (let j = 0; j < 4; j++) {
      const p = 1.171 + j * 0.172
      box('Rail saddle', iron, p, 0.781, 0.623 * s, 0.033, 0.031, 0.093, 0.005)
      bolt(p, 0.798, 0.649 * s, 0.009)
    }
    // Lateral reservoirs, service cap and diagonal pickup hoses.
    cyl(iron, 0.997, 0.617, 0.424 * s, 0.09, 0.251, 24)
    lathe(
      alloy,
      0.997,
      0.743,
      0.424 * s,
      [
        [0.085, -0.024],
        [0.093, -0.01],
        [0.093, 0.002],
        [0.081, 0.013],
        [0.079, 0.054],
        [0.058, 0.07],
        [0.038, 0.076],
      ],
      24,
    )
    cyl(dark, 0.997, 0.825, 0.424 * s, 0.047, 0.026, 16)
    cyl(ignition, 0.997, 0.841, 0.424 * s, 0.037, 0.012, 12)
    box('Service lock', iron, 0.997, 0.849, 0.424 * s, 0.057, 0.009, 0.016, 0.003)
    const hose = tube(
      cover,
      0.023,
      [
        [0.994, 0.752, 0.39 * s],
        [0.985, 0.793, 0.285 * s],
        [0.988, 0.85, 0.248 * s],
        [1.085, 0.884, 0.226 * s],
        [1.152, 0.855, 0.214 * s],
      ],
      15,
      10,
    )
    ferrules(hose, 0.024, [0.217, 0.732, 0.799])
    const boost = tube(
      chrome,
      0.052,
      [
        [1.638, 0.844, 0.042 * s],
        [1.754, 0.873, 0.097 * s],
        [1.821, 0.877, 0.197 * s],
        [1.859, 0.838, 0.289 * s],
        [1.851, 0.744, 0.38 * s],
      ],
      24,
      21,
    )
    ferrules(boost, 0.052, [0.33, 0.716], rim, 0.013)
    ferrules(boost, 0.053, [0.292, 0.364, 0.674, 0.748], alloy, 0.0038)
  }

  // Paired annular boost stages with swept impellers, nozzle inserts and pressure LEDs.
  const rotors: T.Group[] = []
  for (const s of [-1, 1]) {
    const stage = group(rack, s > 0 ? 'Booster_L' : 'Booster_R')
    stage.position.set(1.828, 0.745, s * 0.524)
    stage.rotation.z = -0.303
    const casing = (m: T.Material, h: number, r: number, w: number, n = 32) =>
      add(stage, 'Booster cartridge', new T.CylinderGeometry(r, r, w, n), m, 0, h)
    casing(iron, -0.093, 0.121, 0.203)
    casing(hot, 0.002, 0.123, 0.055)
    casing(chrome, 0.033, 0.125, 0.008)
    casing(throat, 0.051, 0.118, 0.031)
    casing(energy, 0.064, 0.116, 0.007)
    casing(header, 0.074, 0.117, 0.013)
    const mould = lathe(
      alloy,
      0,
      0,
      0,
      [
        [0.119, 0.081],
        [0.116, 0.093],
        [0.107, 0.113],
        [0.096, 0.124],
        [0.089, 0.125],
        [0.083, 0.118],
        [0.078, 0.09],
        [0.078, 0.063],
      ],
      36,
    )
    stage.add(mould)
    add(
      stage,
      'Charge gauge',
      new T.TorusGeometry(0.087, 0.003, 6, 44),
      energy,
      0,
      0.124,
    ).rotation.x = PI / 2
    casing(energy, 0.092, 0.079, 0.012)
    casing(seal, 0.102, 0.076, 0.011)
    const rotor = group(stage, 'Inducer', true)
    rotors.push(rotor)
    for (let i = 0; i < 12; i++) {
      patch(rotor, 'Inducer vane', alloy, 6, 3, (u, v) => {
        const a = (i / 6 + 0.25 * u + 0.043 * v) * PI * s,
          r = 0.011 + u * 0.063
        return V(r * Math.cos(a), 0.108 + v * (0.022 - 0.014 * u), r * Math.sin(a))
      })
    }
    casing(iron, 0.119, 0.023, 0.023, 14)
    casing(brass, 0.134, 0.015, 0.013, 6)
    for (let j = 0; j < 8; j++) {
      const a = (PI * j) / 4
      const p = add(
        stage,
        'Retaining nut',
        new T.CylinderGeometry(0.006, 0.007, 0.012, 6),
        throat,
        0.103 * Math.cos(a),
        0.123,
        0.103 * Math.sin(a),
      )
      p.rotation.z = -0.32 * Math.cos(a)
    }
    const tail = tube(
      header,
      0.061,
      [
        [1.83, 0.66, s * 0.524],
        [1.815, 0.551, 0.417 * s],
        [1.872, 0.489, 0.33 * s],
        [1.905, 0.42, 0.263 * s],
      ],
      16,
      13,
    )
    ferrules(tail, 0.062, [0.354, 0.666, 0.763], iron, 0.004)
  }

  // Forged accessory pulleys mounted just behind the casting.
  for (const [y, z, r] of [
    [0.596, 0, 0.105],
    [0.726, 0.16, 0.063],
    [0.726, -0.16, 0.063],
    [0.426, 0, 0.068],
  ]) {
    longitudinal(iron, 1.774, y, z, r, 0.081, 24)
    longitudinal(seal, 1.82, y, z, r - 0.003, 0.036, 24)
    longitudinal(cover, 1.838, y, z, r - 0.005, 0.014, 26)
    longitudinal(throat, 1.844, y, z, r * 0.721, 0.011, 26)
    for (let j = 0; j < 6; j++) {
      const a = (PI * j) / 3
      const rib = box(
        'Spoke',
        alloy,
        1.852,
        y + 0.439 * r * Math.cos(a),
        z + 0.439 * r * Math.sin(a),
        0.008,
        0.64 * r,
        0.132 * r,
      )
      rib.rotation.x = a
    }
    longitudinal(brass, 1.856, y, z, 0.28 * r, 0.022, 6)
  }
  const belt: XYZ[] = [
    [1.816, 0.794, -0.165],
    [1.816, 0.794, 0.165],
    [1.816, 0.772, 0.209],
    [1.816, 0.701, 0.216],
    [1.816, 0.415, 0.073],
    [1.816, 0.36, 0.017],
    [1.816, 0.359, -0.016],
    [1.816, 0.415, -0.073],
    [1.816, 0.701, -0.216],
    [1.816, 0.772, -0.209],
    [1.816, 0.794, -0.165],
  ]
  for (let i = 1; i < belt.length; i++) {
    const [, y, z] = belt[i],
      [, oy, oz] = belt[i - 1]
    box(
      'Accessory belt',
      seal,
      1.819,
      (y + oy) / 2,
      (z + oz) / 2,
      0.034,
      0.006,
      Math.hypot(oy - y, oz - z) + 0.003,
    ).rotation.x = -Math.atan2(y - oy, z - oz)
  }
  // Water-jacket header and cowl strut.
  longitudinal(throat, 1.018, 0.757, 0, 0.103, 0.243, 24)
  longitudinal(brass, 1.062, 0.762, 0, 0.107, 0.026, 24)
  for (const s of [-1, 1]) {
    const coolant = tube(
      iron,
      0.036,
      [
        [1.166, 0.803, 0.08 * s],
        [1.05, 0.864, 0.096 * s],
        [0.964, 0.85, 0.159 * s],
        [0.96, 0.795, 0.27 * s],
      ],
      17,
      12,
    )
    ferrules(coolant, 0.037, [0.331, 0.563, 0.727], chrome, 0.003)
  }
  const bar = tube(
    alloy,
    0.018,
    [
      [1.151, 0.782, -0.644],
      [1.048, 0.886, -0.474],
      [0.977, 0.925, -0.231],
      [0.965, 0.947, 0],
      [0.977, 0.925, 0.231],
      [1.048, 0.886, 0.474],
      [1.151, 0.782, 0.644],
    ],
    36,
    10,
  )
  ferrules(bar, 0.018, [0.207, 0.237, 0.763, 0.793], cover, 0.009)
  ferrules(bar, 0.019, [0.189, 0.251, 0.749, 0.811], chrome, 0.004)
  function setStyle(style: Style) {
    const team = style === 'team',
      night = style === 'sakura'
    cover.color.setHex(team ? 0xf45a0a : night ? 0x733452 : 0x075cba)
    brass.color.setHex(team ? 0x2666c7 : night ? 0xec8f72 : 0xe69d49)
    ignition.color.setHex(team ? 0x143683 : night ? 0x38f3ee : 0xfc7a08)
    rim.color.setHex(team ? 0xff6400 : night ? 0xd33280 : 0x0d6acb)
    blueing.color.setHex(team ? 0x266599 : night ? 0x752357 : 0x382c65)
    energy.color.setHex(team ? 0x87d5ff : night ? 0xf23894 : 0x00adff)
    energy.emissive.copy(energy.color)
    hot.emissive.setHex(night ? 0xfc187a : 0xff480a)
  }
  function setBoost(level: number) {
    for (let i = 0; i < rotors.length; i++) rotors[i].rotation.y = (2 * i - 1) * 8.83 * level
    energy.emissiveIntensity = 0.34 + 3.8 * level
    hot.emissiveIntensity = 0.043 + 1.42 * level
    header.emissiveIntensity = 0.012 + 0.63 * level * level
  }
  setStyle('plain')
  setBoost(0)
  return { setStyle, setBoost }
}
