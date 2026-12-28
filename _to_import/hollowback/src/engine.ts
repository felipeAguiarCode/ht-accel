import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Style } from './car'
import { add, mat, V, trace, patch, type Finish, type XYZ, PI } from './geometry'
import { group, label } from './surfaces'

// A front-mounted big block with two forward-facing throttle bodies. Coordinates are in metres.
export function createEngine(body: T.Group, f: Finish) {
  const rack = group(body, 'Hollowback • 7.1 L V8 SC')
  const alloy = mat(0xbccad5, 0.85, 0.245),
    iron = mat(0x505563, 0.8, 0.35),
    brass = mat(0xd68e46, 0.78, 0.26),
    header = mat(0xc2a58a, 0.87, 0.235),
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
  const crown = mat(0xf1f6fa, 0.863, 0.16)
  const cap = mat(0xbac7cf, 0.796, 0.211)
  const enamel = mat(0xb61718, 0.511, 0.252)
  const cable = mat(0xe62814, 0.282, 0.338)
  const band = mat(0x34396f, 0.79, 0.29)
  const charge = mat(0xff6913, 0.41, 0.164)
  const plate = mat(0x151922, 0.74, 0.233)
  const iris = mat(0xd0984b, 0.742, 0.2)
  crown.name = 'Hollowback • polished intake ribs'
  cap.name = 'Hollowback • polished rocker covers'
  enamel.name = '431 • enamel'
  header.name = 'Heat blued headers'
  cable.name = 'High tension leads'
  band.name = 'Tempered collar'
  charge.name = 'Boost • velocity rings'
  iris.name = 'Throttle plates'
  brass.name = 'Oil service • anodized'
  plate.name = 'Hollowback • valve plaques'
  const tag = label('Metal Maniacs • 431 V8', 1400, 186, (c) => {
    c.fillStyle = '#16171c'
    c.fillRect(0, 0, 1400, 186)
    c.transform(1, 0, -0.198, 1, 52, 0)
    c.fillStyle = '#f0441f'
    c.fillRect(16, 21, 24, 143)
    c.fillRect(53, 21, 24, 143)
    c.fillStyle = '#f7fcff'
    c.font = '900 153px Arial'
    c.fillText('431', 109, 148)
    c.font = '900 116px Arial'
    c.fillText('V8', 428, 136)
    c.font = '900 68px Arial'
    c.fillText('S U P E R C H A R G E D', 664, 114, 643)
  })
  const C = -1.449
  const blades: T.Group[] = []
  // Front subframe, motor mounts and two tilted four-cylinder castings.
  box('Wet sump', iron, C, 0.298, 0, 0.653, 0.197, 0.321, 0.032)
  box('Sump flange', seal, C, 0.38, 0, 0.689, 0.029, 0.356, 0.013)
  box('Crankcase', enamel, C, 0.49, 0, 0.678, 0.223, 0.342, 0.035)
  box('Valley brace', dark, C, 0.734, 0, 0.567, 0.363, 0.384, 0.037)
  box('Intake flange', alloy, C, 0.917, 0, 0.622, 0.077, 0.559, 0.024)
  box('Blower base', iron, C, 0.982, 0, 0.616, 0.071, 0.533, 0.019)
  box('Intake seal', enamel, C, 1.014, 0, 0.608, 0.019, 0.534, 0.009)
  box('Twin screw compressor', alloy, C, 1.086, 0, 0.593, 0.153, 0.502, 0.036)
  box('Intake valley', plate, C, 1.159, 0, 0.588, 0.064, 0.491, 0.03)
  box('Intake backbone', crown, C, 1.18, 0, 0.627, 0.078, 0.232, 0.034)
  box('Pressure lid', dark, C, 1.22, 0, 0.532, 0.008, 0.111, 0.003)
  for (const i of [-1, 1]) bolt(C + 0.237 * i, 1.214, 0, 0.009)
  for (const s of [-1, 1]) {
    box('Front chassis rail', iron, C, 0.28, 0.42 * s, 1.124, 0.116, 0.092, 0.024)
    box('Upper saddle', carbon, C, 0.66, 0.589 * s, 1.138, 0.109, 0.041, 0.014)
    box('Motor mount', dark, C, 0.402, 0.281 * s, 0.328, 0.131, 0.3, 0.027).rotation.x = -0.36 * s
    const bank = group(rack, s > 0 ? 'Cylinder bank L' : 'Cylinder bank R')
    bank.position.set(C, 0.479, 0)
    bank.rotation.x = s * 0.606
    const local = (part: T.Mesh) => {
      bank.add(part)
      return part
    }
    local(box('Block casting', enamel, 0, 0.231, 0.023 * s, 0.678, 0.347, 0.249, 0.034))
    local(box('Head gasket', seal, 0, 0.412, 0.023 * s, 0.683, 0.021, 0.253, 0.008))
    local(box('Aluminium head', alloy, 0, 0.473, 0.033 * s, 0.675, 0.131, 0.239, 0.019))
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 0.153
      local(box('Exhaust flange', iron, x, 0.472, 0.17 * s, 0.113, 0.102, 0.044, 0.015))
      local(cyl(seal, x, 0.474, 0.204 * s, 0.042, 0.054, 14)).rotation.x = PI / 2
    }
    // Canted polished rocker covers and machined stripes. Local Z points away from the manifold.
    const rocker = group(rack, s > 0 ? 'Chrome cover L' : 'Chrome cover R')
    rocker.position.set(C, 1.006, s * 0.377)
    rocker.rotation.x = s * 0.364
    const seat = (part: T.Mesh) => {
      rocker.add(part)
      return part
    }
    seat(box('Deck gasket', seal, 0, -0.087, 0, 0.683, 0.117, 0.224, 0.024))
    seat(box('Valve cover', cap, 0, -0.004, 0, 0.671, 0.142, 0.211, 0.036))
    seat(box('Cover reveal', dark, 0, 0.062, 0, 0.592, 0.019, 0.142, 0.009))
    for (const k of [-1, 1]) {
      for (let j = 0; j < 2; j++)
        seat(
          box('Milled stripe', crown, 0, 0.074, k * (0.046 + 0.015 * j), 0.558, 0.01, 0.01, 0.004),
        )
      for (let j = 0; j < 4; j++) {
        const x = -0.291 + j * 0.194
        seat(cyl(iron, x, 0.064, k * 0.082, 0.012, 0.006, 10))
        seat(cyl(chrome, x, 0.069, k * 0.082, 0.008, 0.008, 6))
      }
    }
    seat(box('Plaque', plate, 0, 0.073, 0, 0.499, 0.011, 0.072, 0.004))
    const stamp = add(
      rocker,
      'Displacement tag',
      new T.PlaneGeometry(0.461, 0.061),
      tag,
      0,
      0.08,
      0,
    )
    stamp.rotation.set(-PI / 2, s < 0 ? PI : 0, 0, 'YXZ')
    longitudinal(brass, C, 0.988, s * 0.256, 0.016, 0.664, 14)
    for (const end of [-1, 1]) {
      longitudinal(iron, C + end * 0.31, 0.988, s * 0.256, 0.021, 0.041, 8)
      longitudinal(chrome, C + end * 0.308, 0.988, s * 0.256, 0.022, 0.012, 8)
      box(
        'End seal',
        enamel,
        C + end * 0.312,
        1.024,
        s * 0.362,
        0.009,
        0.087,
        0.183,
        0.004,
      ).rotation.x = s * 0.362
    }
    // Four individually crowned inlet arches on each side. Their flattened cross section
    // leaves a dark reveal between neighbouring runners even under a white soft box.
    for (let i = 0; i < 4; i++) {
      const x = C + (i - 1.5) * 0.1475
      const centerline = new T.CatmullRomCurve3([
        V(x, 1.174, s * 0.059),
        V(x, 1.18, s * 0.131),
        V(x, 1.174, s * 0.201),
        V(x, 1.149, s * 0.249),
        V(x, 1.114, s * 0.271),
        V(x, 1.036, s * 0.27),
      ])
      const loop = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e)
      const shape = (u: number, v: number, d = 0) => {
        const normal = centerline
          .getTangentAt(u)
          .cross(V(s, 0, 0))
          .normalize()
        return centerline
          .getPointAt(u)
          .addScaledVector(normal, (0.043 + d) * loop(Math.cos(v * 2 * PI), 0.501))
          .add(V((0.059 + d) * loop(Math.sin(v * 2 * PI), 0.501), 0, 0))
      }
      patch(rack, 'Polished intake runner', crown, 20, 20, shape, s > 0)
      for (const t of [0.71, 0.905]) {
        patch(
          rack,
          'Runner band',
          t > 0.8 ? enamel : plate,
          3,
          20,
          (u, v) => shape(t + u * 0.046, v, 0.0018),
          s > 0,
        )
      }
      for (const offset of [-1, 1]) {
        tube(
          alloy,
          0.0028,
          [0, 0.133, 0.275, 0.41, 0.525, 0.598].map(
            (v) => shape(v, 0.055 * offset, 0.001).toArray() as XYZ,
          ),
          11,
          6,
        )
      }
      box('Runner foot', cap, x, 1.033, s * 0.267, 0.14, 0.039, 0.109, 0.009)
      bolt(x + 0.042, 1.051, s * 0.309, 0.007)
      // Hot gas path into the side collectors. Bends have discoloured welds.
      const elbow = tube(
        header,
        0.031,
        [
          [x, 0.76, s * 0.396],
          [x, 0.824, s * 0.445],
          [x + 0.008, 0.922, s * 0.479],
          [x + 0.028, 0.945, s * 0.511],
          [x + 0.049, 0.895, s * 0.544],
          [x + 0.064, 0.756, s * 0.553],
          [x + 0.083, 0.583, s * 0.535],
          [x + 0.106, 0.447, s * 0.506],
        ],
        24,
        13,
      )
      ferrules(elbow, 0.031, [0.14, 0.286, 0.437, 0.548, 0.771, 0.893], iron, 0.0024)
      ferrules(elbow, 0.031, [0.157, 0.414, 0.788], band, 0.0042)
      ferrules(elbow, 0.031, [0.303, 0.56], chrome, 0.0025)
      const wire = tube(
        cable,
        0.008,
        [
          [x - 0.043, 1.04, s * 0.309],
          [x - 0.052, 1.082, s * 0.305],
          [x - 0.058, 1.093, s * 0.336],
          [x - 0.064, 1.042, s * 0.441],
          [x - 0.07, 1.013, s * 0.483],
          [x - 0.079, 0.946, s * 0.478],
          [x - 0.068, 0.856, s * 0.432],
        ],
        20,
        7,
      )
      ferrules(wire, 0.009, [0.135, 0.662, 0.737], seal, 0.004)
      cyl(dark, x - 0.043, 1.048, s * 0.309, 0.013, 0.034, 8)
    }
    longitudinal(header, C + 0.076, 0.45, s * 0.508, 0.049, 0.673)
    const collector = tube(
      header,
      0.047,
      [
        [C + 0.33, 0.45, s * 0.508],
        [C + 0.408, 0.429, s * 0.517],
        [C + 0.463, 0.337, s * 0.532],
        [-0.928, 0.28, s * 0.554],
        [-0.866, 0.274, s * 0.569],
      ],
      17,
      14,
    )
    ferrules(collector, 0.048, [0.18, 0.242, 0.681, 0.913], alloy, 0.004)
    ferrules(collector, 0.049, [0.717, 0.823], band, 0.009)
    // Short intake bells, raised annular edges and operating throttle butterflies.
    const y = 1.098,
      z = s * 0.203
    const bell = lathe(
      crown,
      -1.721,
      y,
      z,
      [
        [0.089, -0.023],
        [0.091, 0.004],
        [0.085, 0.023],
        [0.09, 0.049],
        [0.095, 0.061],
        [0.095, 0.067],
        [0.093, 0.071],
        [0.086, 0.072],
        [0.08, 0.067],
        [0.074, 0.053],
        [0.071, 0.026],
        [0.069, 0.019],
        [0.069, -0.04],
      ],
      40,
    )
    bell.rotation.z = PI / 2
    longitudinal(plate, -1.649, y, z, 0.071, 0.063, 32)
    longitudinal(seal, -1.672, y, z, 0.069, 0.009, 32)
    const ring = add(
      rack,
      'Intake LED',
      new T.TorusGeometry(0.074, 0.003, 6, 36),
      charge,
      -1.766,
      y,
      z,
    )
    ring.rotation.y = PI / 2
    const pivot = group(rack, s > 0 ? 'Throttle_L' : 'Throttle_R', true)
    pivot.position.set(-1.745, y, z)
    blades.push(pivot)
    const disc = longitudinal(iris, 0, 0, 0, 0.064, 0.003, 36)
    pivot.add(disc)
    pivot.add(box('Butterfly shaft', iron, -0.005, 0, 0, 0.01, 0.013, 0.139, 0.004))
    for (const k of [-1, 1]) pivot.add(longitudinal(chrome, -0.012, 0, k * 0.024, 0.005, 0.006, 6))

    // A sealed pressure reservoir in each forward corner and braided return line.
    const capX = -1.935,
      capZ = 0.424 * s
    cyl(throat, capX, 0.638, capZ, 0.087, 0.323, 22)
    lathe(
      alloy,
      capX,
      0.811,
      capZ,
      [
        [0.087, -0.026],
        [0.092, -0.013],
        [0.093, 0.009],
        [0.079, 0.019],
        [0.074, 0.056],
        [0.05, 0.072],
        [0.029, 0.076],
      ],
      24,
    )
    cyl(iron, capX, 0.887, capZ, 0.049, 0.022, 14)
    cyl(brass, capX, 0.898, capZ, 0.04, 0.012, 12)
    box('Oil cap', dark, capX, 0.907, capZ, 0.058, 0.009, 0.011, 0.003).rotation.y = s * 0.67
    const hose = tube(
      seal,
      0.024,
      [
        [capX, 0.793, capZ],
        [capX - 0.021, 0.865, s * 0.298],
        [-1.881, 0.915, s * 0.271],
        [-1.79, 0.937, s * 0.307],
        [-1.75, 0.955, s * 0.344],
      ],
      19,
      12,
    )
    ferrules(hose, 0.025, [0.132, 0.186, 0.641, 0.747, 0.886], chrome, 0.005)
    ferrules(hose, 0.026, [0.235, 0.283, 0.776], enamel, 0.003)
    const returnLine = tube(
      iron,
      0.017,
      [
        [-1.936, 0.794, s * 0.45],
        [-1.893, 0.867, s * 0.557],
        [-1.752, 0.873, s * 0.576],
        [-1.501, 0.86, s * 0.583],
        [-1.141, 0.863, s * 0.583],
        [-1.024, 0.891, s * 0.548],
        [-0.995, 0.825, s * 0.442],
      ],
      28,
      10,
    )
    ferrules(returnLine, 0.018, [0.068, 0.228, 0.473, 0.617, 0.84, 0.933], alloy, 0.005)
    ferrules(returnLine, 0.018, [0.095, 0.128, 0.735, 0.761], brass, 0.004)
    box('Firewall saddle', carbon, -0.929, 0.704, s * 0.414, 0.136, 0.169, 0.237, 0.016)
    cyl(dark, -0.929, 0.795, s * 0.414, 0.089, 0.055, 18)
    cyl(enamel, -0.929, 0.824, s * 0.414, 0.072, 0.019, 20)
    bolt(-0.929, 0.831, s * 0.414, 0.021)
    const feed = tube(
      crown,
      0.036,
      [
        [-1.193, 1.063, s * 0.169],
        [-1.095, 1.059, s * 0.171],
        [-0.994, 0.969, s * 0.211],
        [-0.959, 0.887, s * 0.311],
        [-0.938, 0.774, s * 0.335],
      ],
      23,
      14,
    )
    ferrules(feed, 0.037, [0.204, 0.31, 0.706, 0.814], dark, 0.008)
    ferrules(feed, 0.038, [0.225, 0.287, 0.721, 0.79], enamel, 0.006)
  }
  // The timing drive faces the grille. Pulley spokes lie in the YZ plane.
  for (const [y, z, r] of [
    [0.469, 0, 0.107],
    [0.742, -0.234, 0.084],
    [0.742, 0.234, 0.084],
    [1.023, 0, 0.106],
    [0.78, 0, 0.071],
  ]) {
    longitudinal(iron, -1.787, y, z, r, 0.11, 28)
    longitudinal(seal, -1.859, y, z, r, 0.049, 30)
    longitudinal(alloy, -1.885, y, z, r - 0.003, 0.009, 32)
    longitudinal(plate, -1.891, y, z, r * 0.828, 0.012, 30)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      box(
        'Forged pulley spoke',
        chrome,
        -1.896,
        y + 0.455 * r * Math.cos(a),
        z + 0.455 * r * Math.sin(a),
        0.008,
        0.756 * r,
        0.165 * r,
        0.005,
      ).rotation.x = a
    }
    longitudinal(enamel, -1.899, y, z, r * 0.318, 0.016, 22)
    longitudinal(brass, -1.914, y, z, r * 0.182, 0.022, 6)
  }
  const profile = [
    [0.407, -0.089],
    [0.374, -0.057],
    [0.359, 0],
    [0.374, 0.057],
    [0.407, 0.089],
    [0.696, 0.306],
    [0.756, 0.32],
    [0.796, 0.301],
    [1.086, 0.088],
    [1.121, 0.052],
    [1.133, 0],
    [1.121, -0.052],
    [1.086, -0.088],
    [0.796, -0.301],
    [0.756, -0.32],
    [0.696, -0.306],
    [0.407, -0.089],
  ]
  for (let i = 1; i < profile.length; i++) {
    const [y, z] = profile[i],
      [ay, az] = profile[i - 1]
    box(
      'Poly-V drive belt',
      seal,
      -1.857,
      (y + ay) / 2,
      (z + az) / 2,
      0.042,
      0.008,
      Math.hypot(ay - y, az - z) + 0.003,
    ).rotation.x = -Math.atan2(y - ay, z - az)
  }
  box('Water cooler', throat, -2.048, 0.593, 0, 0.058, 0.41, 1.03, 0.023)
  box('Radiator tank', alloy, -2.05, 0.803, 0, 0.052, 0.044, 1.036, 0.014)
  for (let i = 0; i < 26; i++)
    box('Radiator fin', iron, -2.049, 0.597, (i - 12.5) * 0.039, 0.063, 0.342, 0.005)
  const relief = tube(
    iron,
    0.026,
    [
      [-1.175, 0.913, -0.211],
      [-1.051, 0.957, -0.218],
      [-0.957, 0.985, 0],
      [-1.051, 0.957, 0.218],
      [-1.175, 0.913, 0.211],
    ],
    23,
    11,
  )
  ferrules(relief, 0.027, [0.267, 0.36, 0.64, 0.733], chrome, 0.004)

  function setStyle(style: Style) {
    const pulse = style === 'pulse',
      rally = style === 'rally'
    crown.color.setHex(pulse ? 0xffe9ce : rally ? 0xc4cad3 : 0xf4f6f9)
    cap.color.setHex(pulse ? 0x996dcd : rally ? 0x282e3a : 0xe0e7f3)
    enamel.color.setHex(pulse ? 0xf76013 : rally ? 0xbc151b : 0xbe1a12)
    cable.color.setHex(pulse ? 0xee2996 : rally ? 0xf62018 : 0xc92116)
    brass.color.setHex(pulse ? 0xd8a764 : rally ? 0xd9e5f0 : 0xc08536)
    iris.color.setHex(pulse ? 0xca58d6 : rally ? 0xef4828 : 0xe69b43)
    charge.color.setHex(pulse ? 0xe236ef : rally ? 0xff1223 : 0xff7304)
    charge.emissive.copy(charge.color)
    band.color.setHex(pulse ? 0x802586 : rally ? 0x303c44 : 0x444783)
  }
  function setBoost(level: number) {
    for (const gate of blades) gate.rotation.z = 0.265 + level * 1.227
    charge.emissiveIntensity = 0.18 + level * 4
    header.emissiveIntensity = 0.008 + level * level * 0.46
  }
  setStyle('plain')
  setBoost(0)
  return { setStyle, setBoost }
}
