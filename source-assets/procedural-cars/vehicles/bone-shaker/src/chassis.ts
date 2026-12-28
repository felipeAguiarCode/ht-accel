import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { V, PI, mix, mat, add, trace, patch, oval, type Finish, type XYZ } from './geometry'
import { group, facets, label } from './surfaces'
import { createGraphics } from './livery'
import type { Style } from './car'

function plate(root: T.Group, id: string, m: T.Material, p: XYZ, size: XYZ, r = 0.006, n = 2) {
  return add(root, id, new RoundedBoxGeometry(...size, n, r), m, ...p)
}

export function createChassis(body: T.Group, car: T.Group, f: Finish) {
  const { chrome, seal, dark, paint, accent, glass } = f
  const frame = group(body, 'Coachwork')
  const seats = mat(0x632d16, 0.028, 0.586),
    piping = mat(0xba7842, 0.16, 0.41)
  seats.name = 'Upholstery • door panel'
  piping.name = 'Upholstery • pleats'
  const brushed = mat(0x90929a, 0.849, 0.25)
  const suede = mat(0x16151a, 0.02, 0.91)
  glass.name = 'Hot rod glass'
  glass.metalness = 0.099
  glass.roughness = 0.113
  glass.clearcoat = 0.35
  glass.clearcoatRoughness = 0.14
  const artwork = createGraphics()
  const activeArt = artwork.map(({ key, paint }) => ({ key, paint, panels: [] as T.Mesh[] }))
  const pinstripe = label('Signwriter • initials', 256, 256, (c) => {
    c.transform(1, 0, -0.16, 1, 24, 0)
    c.fillStyle = '#fff3c7'
    c.font = '900 114px Arial'
    c.fillText('H', 21, 136)
    c.fillText('W', 118, 222)
    c.fillRect(113, 30, 10, 199)
  })
  const maniacs = group(frame, 'Maniacs • roof guards', true)
  const teku = group(frame, 'Teku • running boards', true)
  const rockLight = mat(0x007cc6, 0.42, 0.19)
  rockLight.emissive.setHex(0x00afff)
  const sideWindows: T.Group[] = [],
    doors: T.Group[] = []
  // Boxed rockers, floor, rounded firewall and rear bulkhead.
  plate(frame, 'Floor pan', paint, [0.251, 0.271, 0], [1.33, 0.054, 1.33], 0.026)
  plate(frame, 'Carpet', suede, [0.256, 0.301, 0], [1.21, 0.021, 1.251], 0.009)
  plate(frame, 'Firewall', paint, [-0.379, 0.621, 0], [0.064, 0.719, 1.279], 0.035, 3)
  plate(frame, 'Firewall • brushed insert', brushed, [-0.413, 0.644, 0], [0.01, 0.562, 0.989])
  plate(frame, 'Cab • back', paint, [0.885, 0.653, 0], [0.069, 0.782, 1.339], 0.034, 3)
  plate(frame, 'Back • interior', seats, [0.85, 0.657, 0], [0.024, 0.697, 1.251])
  for (let i = -8; i <= 8; i++) {
    plate(
      frame,
      'Leather • channel',
      seats,
      [0.838, 0.699, i * 0.07],
      [0.018, 0.61, 0.065],
      0.008,
      1,
    )
  }
  plate(
    frame,
    'Cowl • raised shoulder',
    paint,
    [-0.291, 0.899, 0],
    [0.253, 0.164, 1.331],
    0.068,
    5,
  )
  plate(frame, 'Windshield • sill', paint, [-0.216, 0.974, 0], [0.127, 0.056, 1.304], 0.027, 3)
  plate(frame, 'Cowl • hand line', accent, [-0.388, 0.953, 0], [0.009, 0.006, 1.205], 0.002, 1)
  // Three-piece surround. A removable roof panel leaves the roof rails on the car.
  const roof = group(car, 'Roof')
  plate(roof, 'Hardtop • inner', suede, [0.361, 1.436, 0], [0.936, 0.039, 1.184], 0.014)
  plate(roof, 'Hardtop • outer', paint, [0.356, 1.459, 0], [0.985, 0.045, 1.237], 0.022, 3)
  plate(roof, 'Hardtop • seam', seal, [0.356, 1.443, 0], [0.991, 0.012, 1.236])
  plate(frame, 'Roof • header', paint, [-0.112, 1.418, 0], [0.15, 0.096, 1.333], 0.027, 4)
  plate(frame, 'Roof • drip', paint, [-0.17, 1.447, 0], [0.071, 0.044, 1.302], 0.018, 3)
  plate(frame, 'Roof • frame', paint, [0.849, 1.413, 0], [0.14, 0.107, 1.326], 0.029, 4)
  plate(frame, 'Rear • sill', paint, [0.887, 1.052, 0], [0.071, 0.082, 1.244], 0.024, 2)
  plate(frame, 'Rear • lip', seal, [0.891, 1.091, 0], [0.02, 0.017, 1.09], 0.006, 1)
  plate(frame, 'Rear • lip', seal, [0.891, 1.361, 0], [0.019, 0.015, 1.095], 0.007, 1)
  patch(frame, 'Rear glass', glass, 14, 6, (u, v) =>
    V(0.894 - v * 0.011, 1.083 + 0.282 * v, 1.087 * (u - 0.5)),
  )
  const point = (y: number) => -0.215 + (y - 0.984) * 0.263
  patch(frame, 'Windshield', glass, 42, 8, (u, v) => {
    const y = 1.007 + 0.362 * v
    return V(point(y) - 0.011 * Math.sin(PI * u), y, (u - 0.5) * (1.207 - 0.028 * v))
  })
  for (const y of [1.011, 1.366]) {
    const curve = (extra: number) =>
      Array.from({ length: 11 }, (_, i) =>
        V(point(y) - 0.011 * Math.sin((PI * i) / 10) - extra, y, (i - 5) * 0.12),
      )
    trace(frame, 'Windshield • seal', seal, 0.011, curve(0), 8)
    trace(frame, 'Windshield • reveal', chrome, 0.004, curve(0.011))
  }
  const trim = mat(0xb8b1a2, 0.74, 0.22)
  const bolt = (r: T.Group, p: XYZ, m: T.Material = chrome, rad = 0.009, dz = 0.014) => {
    const a = add(r, 'Rivet', new T.CylinderGeometry(rad, rad, dz, 10), m, ...p)
    a.rotation.x = PI / 2
    return a
  }
  for (const s of [1, -1]) {
    const dir = s > 0 ? 'L' : 'R'
    const axis = group(car, 'Door_' + dir)
    axis.position.set(-0.156, 0.648, s * 0.687)
    const door = group(axis, 'Door • ' + dir)
    door.position.copy(axis.position).negate()
    doors.push(axis)
    function panel(
      root: T.Group,
      id: string,
      m: T.Material,
      x: number,
      y: number,
      z: number,
      dx: number,
      dy: number,
      dz: number,
      r = 0.009,
      n = 2,
    ) {
      return plate(root, id, m, [x, y, s * z], [dx, dy, dz], r, n)
    }
    // A flat main pressing with rolled corners, an inset jamb and a belt moulding.
    panel(frame, 'Rocker', paint, 0.256, 0.291, 0.645, 1.296, 0.076, 0.068, 0.026, 3)
    panel(frame, 'Rocker • edge', chrome, 0.241, 0.295, 0.679, 1.192, 0.011, 0.008, 0.003, 1)
    panel(frame, 'A-pillar • base', paint, -0.291, 0.623, 0.634, 0.241, 0.679, 0.089, 0.041, 4)
    panel(frame, 'A-pillar • jamb', paint, -0.202, 0.633, 0.637, 0.081, 0.676, 0.081, 0.017)
    panel(frame, 'B-pillar • base', paint, 0.742, 0.633, 0.632, 0.345, 0.721, 0.089, 0.04, 4)
    panel(frame, 'B-pillar • jamb', paint, 0.619, 0.633, 0.637, 0.094, 0.681, 0.08, 0.019)
    panel(frame, 'Door • sill', seal, 0.199, 0.329, 0.647, 0.737, 0.017, 0.041, 0.008)
    for (const x of [-0.165, 0.57])
      panel(frame, 'Door seal', seal, x, 0.648, 0.646, 0.014, 0.649, 0.051, 0.006)
    panel(door, 'Door • skin', paint, 0.202, 0.645, 0.648, 0.724, 0.622, 0.072, 0.026, 4)
    panel(door, 'Door • belt', paint, 0.202, 0.951, 0.648, 0.72, 0.083, 0.071, 0.025, 4)
    panel(door, 'Door • inner panel', seats, 0.203, 0.646, 0.609, 0.684, 0.546, 0.027, 0.013)
    panel(door, 'Door • door cap', seats, 0.205, 0.937, 0.607, 0.675, 0.064, 0.032, 0.014)
    panel(door, 'Door • bolster', seats, 0.182, 0.672, 0.576, 0.31, 0.053, 0.048, 0.019)
    panel(door, 'Door • bolster', chrome, 0.183, 0.664, 0.571, 0.206, 0.012, 0.056, 0.005)
    for (let j = 0; j < 14; j++) {
      panel(
        door,
        'Door • pleat',
        piping,
        -0.101 + j * 0.047,
        0.558,
        0.595,
        0.042,
        0.316,
        0.012,
        0.006,
        1,
      )
    }
    bolt(door, [0.351, 0.832, s * 0.586], chrome, 0.033, 0.022)
    panel(
      door,
      'Interior release',
      chrome,
      0.313,
      0.814,
      0.572,
      0.113,
      0.016,
      0.019,
      0.008,
    ).rotation.z = 0.33
    bolt(door, [0.015, 0.798, 0.582 * s], brushed, 0.024, 0.027)
    panel(
      door,
      'Window crank',
      chrome,
      0.041,
      0.775,
      0.561,
      0.088,
      0.014,
      0.012,
      0.005,
    ).rotation.z = -0.718
    bolt(door, [0.073, 0.746, 0.546 * s], seats, 0.013, 0.032)
    for (const [root, x, dx, z] of [
      [frame, -0.284, 0.239, 0.679],
      [door, 0.202, 0.722, 0.688],
      [frame, 0.733, 0.322, 0.677],
    ] as const) {
      panel(root, 'Pressed bead', paint, x, 0.905, z, dx, 0.048, 0.024, 0.011, 3)
      panel(
        root,
        'Beltline • pinstripe',
        accent,
        x,
        0.892,
        z + 0.011,
        dx - 0.022,
        0.006,
        0.004,
        0.002,
        1,
      )
    }
    for (const y of [0.432, 0.881]) {
      panel(frame, 'Hinge plate', paint, -0.182, y, 0.689, 0.052, 0.071, 0.019)
      bolt(frame, [-0.19, y, 0.7 * s], chrome, 0.006, 0.006)
      add(
        frame,
        'Hinge pin',
        new T.CylinderGeometry(0.013, 0.013, 0.086, 16),
        brushed,
        -0.154,
        y,
        s * 0.697,
      )
      add(
        door,
        'Hinge pivot',
        new T.CylinderGeometry(0.017, 0.017, 0.044, 16),
        paint,
        -0.154,
        y,
        s * 0.697,
      )
    }
    bolt(door, [0.498, 0.935, 0.7 * s], brushed, 0.029, 0.029)
    panel(door, 'Door • handle', chrome, 0.449, 0.934, 0.726, 0.137, 0.021, 0.021, 0.01, 3)
    bolt(door, [0.499, 0.937, 0.736 * s], seal, 0.005, 0.008)
    // Flush graphics follow the door and its hinge through the whole swing.
    for (const { key, paint: m, panels } of activeArt) {
      const section = group(door, 'Skin • ' + key, true)
      const art = patch(
        section,
        'Enamel • ' + key,
        m,
        18,
        16,
        (u, v) => V(0.202 + s * 0.684 * (u - 0.5), 0.362 + 0.521 * v, s * 0.685),
        false,
      )
      panels.push(art)
      if (key === 'plain') {
        const badge = patch(
          group(frame, 'Flank • badge', true),
          'Gold monogram',
          pinstripe,
          7,
          5,
          (u, v) => V(0.742 + s * 0.196 * (u - 0.5), 0.481 + 0.237 * v, s * 0.6777),
        )
        panels.push(badge)
      }
    }
    // Quarter glass and quarter-light frame.
    panel(frame, 'C-pillar', paint, 0.861, 1.185, 0.61, 0.104, 0.442, 0.109, 0.032, 4)
    panel(frame, 'C-pillar • return', paint, 0.884, 1.228, 0.565, 0.064, 0.366, 0.108, 0.025)
    panel(frame, 'Quarter • lower', paint, 0.71, 0.992, 0.634, 0.274, 0.083, 0.082, 0.026, 3)
    panel(frame, 'Quarter • top', paint, 0.708, 1.38, 0.629, 0.276, 0.074, 0.069, 0.025)
    panel(frame, 'Pillar • rear', paint, 0.593, 1.173, 0.636, 0.047, 0.432, 0.064, 0.012)
    panel(frame, 'Roof • rail', paint, 0.361, 1.422, 0.622, 1.075, 0.087, 0.083, 0.027, 4)
    panel(frame, 'Drip edge', paint, 0.351, 1.412, 0.663, 1.069, 0.017, 0.015, 0.007, 2)
    patch(frame, 'Quarter glass', glass, 10, 6, (u, v) =>
      V(0.605 + u * 0.21, 1.018 + 0.335 * v, (0.64 - 0.014 * v) * s),
    )
    panel(frame, 'Quarter light • front', seal, 0.62, 1.187, 0.64, 0.014, 0.323, 0.011)
    panel(frame, 'Quarter light • back', seal, 0.805, 1.187, 0.64, 0.015, 0.319, 0.018)
    for (const y of [1.035, 1.34])
      panel(frame, 'Quarter • lip', seal, 0.717, y, 0.638, 0.205, 0.012, 0.02)
    const posts = (
      root: T.Group,
      id: string,
      m: T.Material,
      x: number,
      z: number,
      w: number,
      d: number,
    ) => {
      const part = panel(root, id, m, x, 1.179, z, w, 0.424, d, 0.011, 2)
      part.rotation.z = -0.257
    }
    posts(frame, 'A-pillar • outer', paint, -0.165, 0.621, 0.062, 0.076)
    posts(frame, 'A-pillar • seal', seal, -0.163, 0.585, 0.024, 0.024)
    posts(frame, 'Windshield • trim', chrome, -0.183, 0.581, 0.01, 0.014)
    posts(door, 'Sash • front', paint, -0.103, 0.646, 0.044, 0.048)
    posts(door, 'Sash • front seal', seal, -0.079, 0.645, 0.012, 0.022)
    panel(door, 'Sash • upper', paint, 0.266, 1.356, 0.647, 0.598, 0.045, 0.044, 0.014)
    panel(door, 'Sash • rear', paint, 0.541, 1.172, 0.648, 0.045, 0.415, 0.044, 0.015)
    panel(door, 'Sash • rear seal', seal, 0.514, 1.165, 0.647, 0.01, 0.362, 0.021, 0.004)
    panel(door, 'Sash • lower seal', seal, 0.193, 0.995, 0.647, 0.626, 0.02, 0.025, 0.009)
    panel(door, 'Sash • upper seal', seal, 0.246, 1.331, 0.644, 0.535, 0.011, 0.02, 0.005)
    const window = group(door, 'Glass • ' + dir, true)
    sideWindows.push(window)
    patch(window, 'Glass • roll-down', glass, 16, 6, (u, v) =>
      V(mix(-0.136 + 0.092 * v, 0.519, u), 0.987 + 0.349 * v, s * (0.649 - 0.003 * v)),
    )
    const { beam } = facets(door, s)
    beam(brushed, [-0.114, 1.036, 0.661], [-0.158, 1.04, 0.741], 0.009)
    beam(chrome, [-0.158, 1.04, 0.741], [-0.167, 1.085, 0.773], 0.009)
    oval(door, 'Door • mirror shell', chrome, V(-0.167, 1.111, s * 0.77), 0.028, 0.063, 0.063, 24)
    oval(door, 'Door • mirror bezel', seal, V(-0.147, 1.111, s * 0.77), 0.014, 0.055, 0.054, 24)
    oval(door, 'Door • mirror', brushed, V(-0.142, 1.111, s * 0.77), 0.014, 0.051, 0.05, 24)
    for (const x of [-0.317, -0.29, -0.263, -0.236]) {
      panel(frame, 'Louvre', dark, x, 0.727, 0.679, 0.012, 0.203, 0.005, 0.002, 1).rotation.z =
        -0.105
      panel(
        frame,
        'Louvre • ridge',
        paint,
        x - 0.007,
        0.727,
        0.679,
        0.014,
        0.208,
        0.016,
        0.006,
        2,
      ).rotation.z = -0.105
    }
    for (let i = 0; i < 6; i++)
      add(
        frame,
        'Firewall • fastener',
        new T.CylinderGeometry(0.011, 0.011, 0.009, 6),
        trim,
        -0.417,
        0.398 + 0.089 * i,
        s * 0.485,
      ).rotation.z = PI / 2
    // Alternate equipment attaches to the same hard points as the stock sill.
    panel(teku, 'Teku • footboard', f.carbon, 0.29, 0.239, 0.738, 1.22, 0.057, 0.252, 0.022, 3)
    panel(teku, 'Teku • running light', rockLight, 0.29, 0.231, 0.858, 1.18, 0.015, 0.014, 0.005)
    panel(teku, 'Teku • colour key', accent, 0.29, 0.249, 0.842, 1.131, 0.014, 0.044, 0.006)
    for (let i = 0; i < 9; i++)
      panel(
        teku,
        'Footboard • ribs',
        brushed,
        -0.13 + 0.103 * i,
        0.267,
        0.749,
        0.023,
        0.006,
        0.145,
        0.003,
        1,
      )
    trace(
      maniacs,
      'Chop • nerf bar',
      brushed,
      0.032,
      [
        V(-0.27, 0.24, s * 0.59),
        V(-0.227, 0.239, s * 0.752),
        V(-0.125, 0.239, s * 0.772),
        V(0.67, 0.239, s * 0.772),
        V(0.818, 0.242, s * 0.746),
        V(0.824, 0.247, s * 0.614),
      ],
      12,
      false,
      30,
    )
    for (let j = 0; j < 5; j++) {
      const x = 0.088 + j * 0.135
      panel(maniacs, 'Roof • fins', accent, x, 1.464, 0.637, 0.08, 0.018, 0.032, 0.006)
    }
  }
  // Short brushed aluminium street visor.
  plate(
    maniacs,
    'Visor • top',
    dark,
    [-0.244, 1.428, 0],
    [0.196, 0.019, 1.31],
    0.009,
  ).rotation.z = 0.162
  plate(maniacs, 'Visor • brass edge', accent, [-0.334, 1.411, 0], [0.013, 0.022, 1.304], 0.006)
  let kit = true,
    style: Style = 'plain'
  function setKit(on: boolean) {
    kit = on
    maniacs.visible = kit && style === 'maniacs'
    teku.visible = kit && style === 'teku'
  }
  function setStyle(s: Style) {
    style = s
    const hot = style === 'maniacs',
      cool = style === 'teku'
    glass.color.setHex(hot ? 0x633a1d : cool ? 0x0856ad : 0x7792a4)
    glass.opacity = hot ? 0.36 : cool ? 0.454 : 0.241
    seats.color.setHex(hot ? 0x200e0a : cool ? 0x0b1832 : 0x632d16)
    piping.color.setHex(hot ? 0x432214 : cool ? 0x123975 : 0xa3572a)
    for (const { key, panels } of activeArt) panels.forEach((p) => (p.visible = s === key))
    setKit(kit)
  }
  const setScreen = (on: boolean) => sideWindows.forEach((g) => (g.visible = on))
  const openDoors = (v: number) =>
    doors.forEach((g, i) => (g.rotation.y = (i ? 1 : -1) * 1.09 * v))
  const setRoof = (on: boolean) => {
    roof.visible = on
  }
  const setBoost = (level: number) => {
    rockLight.emissiveIntensity = 0.6 + level * 2
  }
  return { setStyle, setKit, setRoof, setScreen, setBoost, openDoors }
}
