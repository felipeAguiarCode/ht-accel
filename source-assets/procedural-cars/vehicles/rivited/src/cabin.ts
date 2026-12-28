import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  V,
  add,
  oval,
  mat,
  mix,
  patch,
  PI,
  spline,
  smooth,
  sweep,
  trace,
  type Finish,
  type XYZ,
} from './geometry'
import { group, facets, label } from './surfaces'
import { lettering, carbonTrim, perforated, telemetry } from './display'
import type { Style } from './car'

function interiors(f: Finish) {
  const dials = telemetry()
  const material = (key: string, color: number, metal: number, rough: number) => {
    const m = mat(color, metal, rough)
    m.name = 'Rivited • ' + key
    return m
  }
  const leather = material('seat', 0x242432, 0.039, 0.51)
  const pads = material('suede bolster', 0x282f39, 0.031, 0.46)
  const grain = perforated()
  grain.name = 'Rivited • leather insert'
  const piping = material('piping', 0x2d70ae, 0.11, 0.48)
  const upholstery = material('upholstery', 0x242839, 0.027, 0.563)
  const carpet = material('moulded carpet', 0x302e32, 0.018, 0.799)
  const titanium = material('titanium trim', 0x676e75, 0.823, 0.292)
  const satin = material('brushed aluminium', 0xbfc6ce, 0.874, 0.258)
  const rubber = material('rubber', 0x14151a, 0.04, 0.539)
  const metal = material('shifter', 0x414853, 0.65, 0.183)
  const scarlet = material('release', 0xae0a0d, 0.19, 0.249)
  const led = material('indicator', 0x93c1ff, 0.06, 0.26)
  led.emissiveIntensity = 0.856
  const shiftLamps = [0x48ef85, 0xc3ff37, 0xffb622, 0xff2318].map((tint, index) => {
    const lamp = material('shift light ' + index, 0x1c1a18, 0.26, 0.23)
    lamp.emissive.setHex(tint)
    lamp.emissiveIntensity = 0
    return lamp
  })
  function setRPM(value: number, load?: number) {
    dials.setRPM(value, load)
    const thresholds = [2300, 4050, 5550, 6700]
    shiftLamps.forEach((lamp, i) => {
      lamp.emissiveIntensity = 2.65 * smooth(thresholds[i] - 120, thresholds[i], value)
    })
  }
  const shell = carbonTrim()
  const badge = label('Metal Maniacs • insignia', 384, 320, (c) => {
    c.fillStyle = '#fff'
    c.fill(
      new Path2D(
        'M 32 47 L 86 79 L 154 79 L 192 24 L 230 79 L 298 79 L 352 47 L 308 151 L 295 214 L 352 293 L 32 293 L 89 214 L 76 151 Z',
      ),
    )
    c.globalCompositeOperation = 'destination-out'
    c.fill(
      new Path2D(
        'M 113 119 L 144 119 L 133 259 L 91 259 Z M 177 119 L 207 119 L 211 259 L 173 259 Z M 240 119 L 271 119 L 293 259 L 251 259 Z',
      ),
    )
  })
  const legend = lettering('R I V I T E D')
  const cap = lettering('4 2 7   •   B I T U R B O')
  const setStyle = (mode: Style) => {
    const fire = mode === 'inferno',
      snow = mode === 'glacier'
    leather.color.setHex(fire ? 0x181416 : snow ? 0x203140 : 0x27262a)
    pads.color.setHex(fire ? 0x8a1820 : snow ? 0x4a6979 : 0x383638)
    grain.color.setHex(fire ? 0x8e191a : snow ? 0x5d7785 : 0x4a4242)
    piping.color.setHex(fire ? 0xff3917 : snow ? 0x24deef : 0xefab28)
    upholstery.color.setHex(fire ? 0x232527 : snow ? 0xb7cbd3 : 0x413d38)
    carpet.color.setHex(snow ? 0x1d2838 : 0x221f21)
    led.color.setHex(fire ? 0xff4e1e : snow ? 0x1ee8ff : 0xffbc3a)
    led.emissive.copy(led.color)
    badge.color.copy(led.color)
    dials.setStyle(mode)
  }
  setStyle('plain')
  return {
    ...f,
    leather,
    pads,
    piping,
    grain,
    carpet,
    upholstery,
    titanium,
    satin,
    rubber,
    metal,
    scarlet,
    led,
    shell,
    badge,
    legend,
    cap,
    dials,
    shiftLamps,
    setRPM,
    setStyle,
  }
}
type Trim = ReturnType<typeof interiors>
function tools(parent: T.Group) {
  function block(m: T.Material, xyz: XYZ, size: XYZ, r = 0.003, tilt = 0, n = 1) {
    const geo = r ? new RoundedBoxGeometry(...size, n, r) : new T.BoxGeometry(...size)
    const o = add(parent, 'Trim', geo, m, ...xyz)
    o.rotation.z = tilt
    return o
  }
  function disc(m: T.Material, c: XYZ, r: number, d: number, n = 24, r0 = r) {
    return add(parent, 'Switch', new T.CylinderGeometry(r, r0, d, n).rotateX(PI / 2), m, ...c)
  }
  function ring(m: T.Material, c: XYZ, r: number, d: number, n = 36) {
    return add(parent, 'Band', new T.TorusGeometry(r, d, 6, n), m, ...c)
  }
  function pipe(m: T.Material, r: number, points: XYZ[], n = 16) {
    return trace(
      parent,
      'Piping',
      m,
      r,
      points.map((p) => V(...p)),
      8,
      false,
      n,
    )
  }
  return { block, disc, ring, pipe, ...facets(parent, 1) }
}
// Instrument coordinates have +z pointing at the driver, +x to the right.
function facing(g: T.Group, name: string, xyz: XYZ, tilt: number) {
  const node = group(g, name)
  node.position.set(...xyz)
  node.rotation.set(0, PI / 2, tilt, 'ZXY')
  return node
}

// The shell follows a single spine running up the squab and backrest.
// t, fore-aft centre, height, half-width, depth of lateral support.
const SEAT = [
  [0, 0.049, 0.258, 0.239, 0.023],
  [0.076, 0.036, 0.35, 0.245, 0.038],
  [0.11, 0.072, 0.367, 0.25, 0.052],
  [0.29, 0.26, 0.328, 0.257, 0.089],
  [0.415, 0.407, 0.302, 0.256, 0.095],
  [0.49, 0.482, 0.328, 0.249, 0.133],
  [0.58, 0.524, 0.409, 0.247, 0.127],
  [0.75, 0.543, 0.582, 0.253, 0.157],
  [0.9, 0.575, 0.732, 0.268, 0.133],
  [1.05, 0.607, 0.882, 0.274, 0.085],
  [1.111, 0.623, 0.94, 0.245, 0.046],
  [1.17, 0.644, 1.008, 0.161, 0.015],
  [1.35, 0.675, 1.189, 0.158, 0.028],
  [1.395, 0.686, 1.222, 0.142, 0.013],
  [1.417, 0.702, 1.229, 0.121, 0.009],
]
function bucket(cab: T.Group, m: Trim, z: number) {
  const seat = group(cab, z > 0 ? 'Driver' : 'Passenger')
  seat.position.z = z
  const { block, beam } = tools(seat)
  const end = 1.417
  const surface = (t: number, k: number, rear = false) => {
    const x = spline(SEAT, t),
      y = spline(SEAT, t, 2),
      w = spline(SEAT, t, 3)
    const dx = spline(SEAT, t + 0.002) - spline(SEAT, t - 0.002),
      dy = spline(SEAT, t + 0.002, 2) - spline(SEAT, t - 0.002, 2)
    const length = Math.max(1e-6, Math.hypot(dx, dy))
    const a = Math.abs(k)
    const depth =
      spline(SEAT, t, 4) * (smooth(0.499, 0.914, a) - 0.227 * smooth(0.914, 1, a)) +
      0.007 * (1 - a * a)
    const lift = rear ? -0.053 + 0.012 * a : depth
    return V(x - (lift * dy) / length, y + (lift * dx) / length, k * w)
  }
  patch(seat, 'Bucket • suede', m.leather, 23, 62, (u, v) => surface(end * v, 2 * u - 1))
  patch(seat, 'Back shell', m.shell, 9, 32, (u, v) => surface(end * v, 2 * u - 1, true), true)
  for (const s of [-1, 1]) {
    const turn = (t: number, u: number) =>
      surface(t, s)
        .lerp(surface(t, s, true), u)
        .add(V(0, 0, s * 0.009 * Math.sin(PI * u)))
    patch(seat, 'Cheek', m.shell, 4, 41, (u, v) => turn(v * end, u), s < 0)
    sweep(seat, 'Binding', m.piping, 0.0028, (t) => surface(end * t, s * 0.923), 52)
    const cap = s > 0 ? end : 0
    patch(seat, 'Seat edge', m.leather, 15, 3, (u, v) =>
      surface(cap, 2 * u - 1).lerp(surface(cap, 2 * u - 1, true), v),
    )
    block(m.metal, [0.284, 0.222, s * 0.194], [0.488, 0.039, 0.032], 0.006)
    block(m.satin, [0.287, 0.246, s * 0.194], [0.481, 0.021, 0.025], 0.004)
    beam(m.satin, [0.48, 0.232, s * 0.195], [0.532, 0.329, s * 0.195], 0.017)
  }
  const pad = (a: number, b: number, upper: boolean) => {
    const side = upper ? V(-1, 0, 0) : V(0, 1, 0)
    const surfacePad = (u: number, v: number) => {
      const lift = 0.007 + 0.007 * Math.sin(PI * 4 * v) ** 2 + 0.006 * Math.sin(PI * u)
      return surface(mix(a, b, v), 0.653 * (u * 2 - 1)).addScaledVector(side, lift)
    }
    patch(seat, 'Perforated insert', m.grain, 14, 27, surfacePad)
    for (const u of [0, 1]) sweep(seat, 'Inset beading', m.pads, 0.005, (v) => surfacePad(u, v), 24)
    for (let i = 0; i <= 4; i++)
      sweep(seat, 'Bolster seam', m.leather, 0.0023, (u) => surfacePad(u, i / 4), 11)
  }
  pad(0.095, 0.465, false)
  pad(0.536, 1.123, true)
  patch(seat, 'Seat logo', m.legend, 10, 4, (u, v) =>
    surface(1.25 + 0.047 * v, (u - 0.5) * 1.38).add(V(-0.003, 0, 0)),
  )
  // Racing harnesses run through two recessed slots over the shoulders.
  for (const s of [-1, 1]) {
    block(m.titanium, [0.606, 0.919, s * 0.11], [0.038, 0.062, 0.112], 0.014, -0.18)
    block(m.seal, [0.597, 0.92, s * 0.11], [0.033, 0.043, 0.094], 0.013, -0.18)
    const path = (t: number) => {
      const k = 0.454 - 0.26 * smooth(0.3, 1, t)
      const p = surface(1.087 - 0.555 * t, k * s)
      return p.add(
        V(
          -0.048 - 0.023 * Math.sin(PI * t) + 0.028 * smooth(0.915, 1, t),
          0.013 * smooth(0.7, 1, t),
          0,
        ),
      )
    }
    patch(seat, 'Shoulder belt', m.piping, 4, 23, (u, v) =>
      path(v).add(V(-0.005 * Math.sin(u * PI), 0, (u - 0.5) * 0.059)),
    )
    const buckle = path(0.318)
    const tab = group(seat, 'Belt guide')
    tab.position.copy(buckle)
    tab.rotation.z = -0.293
    const b = tools(tab)
    b.block(m.titanium, [0, 0, 0], [0.019, 0.064, 0.069], 0.006)
    b.block(m.leather, [-0.008, 0, 0], [0.01, 0.043, 0.053], 0.004)
    b.block(m.satin, [-0.014, 0.005, 0], [0.007, 0.012, 0.058], 0.002)
    const lap = (t: number) =>
      V(0.459 - 0.067 * t, 0.389 - 0.036 * t + 0.013 * Math.sin(t * PI), s * (0.021 + 0.204 * t))
    patch(seat, 'Lap belt', m.rubber, 5, 12, (u, v) =>
      lap(v).add(V((u - 0.5) * 0.068, 0.006 * Math.sin(u * PI), 0)),
    )
    sweep(seat, 'Lap piping', m.piping, 0.0013, (u) => lap(u).add(V(-0.028, 0.006, 0)), 12)
    const strip = (u: number, v: number) =>
      path(0.428 + 0.12 * v).add(V(-0.008, 0, (u - 0.5) * 0.047))
    patch(seat, 'Harness patch', m.leather, 4, 5, strip)
    patch(seat, 'Team crest', m.badge, 4, 5, (u, v) =>
      strip(0.061 + 0.878 * u, 0.831 - 0.662 * v).add(V(-0.001, 0, 0)),
    )
  }
  beam(m.chrome, [0.46, 0.377, 0], [0.46, 0.412, 0], 0.046)
  beam(m.scarlet, [0.46, 0.402, 0], [0.46, 0.422, 0], 0.031)
}
function floor(cab: T.Group, m: Trim) {
  const { block, beam, pipe } = tools(cab)
  block(m.carpet, [0.23, 0.194, 0], [1.77, 0.032, 1.65], 0)
  block(m.upholstery, [-0.621, 0.548, 0], [0.071, 0.69, 1.641], 0.029)
  block(m.shell, [1.076, 0.595, 0], [0.067, 0.802, 1.64], 0.021)
  block(m.leather, [0.921, 0.868, 0], [0.372, 0.081, 1.581], 0.029)
  for (const s of [-1, 1]) {
    const z = s * 0.401
    block(m.rubber, [-0.282, 0.215, z], [0.574, 0.019, 0.532], 0.009)
    for (let j = 0; j < 8; j++)
      block(m.carpet, [-0.06 - 0.039 * j, 0.227, z], [0.011, 0.006, 0.391], 0)
    block(m.leather, [-0.588, 0.409, z], [0.063, 0.358, 0.53], 0.017)
    // Braced main hoop, triangulated through the rear bulkhead.
    pipe(
      m.piping,
      0.024,
      [
        [0.732, 0.211, s * 0.765],
        [0.728, 0.856, s * 0.765],
        [0.752, 1.005, s * 0.708],
        [0.786, 1.205, s * 0.575],
        [0.793, 1.256, s * 0.529],
        [0.795, 1.28, s * 0.419],
        [0.795, 1.28, 0],
      ],
      24,
    )
    beam(m.titanium, [0.783, 1.204, s * 0.57], [0.935, 0.529, -s * 0.601], 0.016)
    beam(m.piping, [0.761, 1.064, s * 0.676], [1.029, 0.541, s * 0.746], 0.017)
    beam(m.metal, [0.755, 1.223, s * 0.565], [-0.011, 1.249, s * 0.56], 0.017)
    beam(m.metal, [-0.011, 1.249, s * 0.56], [-0.478, 0.857, s * 0.744], 0.017)
    block(m.titanium, [0.734, 0.263, s * 0.765], [0.127, 0.031, 0.109], 0.008)
    for (const dx of [-0.048, 0.048])
      for (const dz of [-0.037, 0.037]) {
        const x = 0.734 + dx,
          z = (0.765 + dz) * s
        beam(m.chrome, [x, 0.278, z], [x, 0.285, z], 0.006)
      }
    // Reinforcement sleeves at the roof junction.
    beam(m.titanium, [-0.011, 1.249, s * 0.56], [0.053, 1.247, s * 0.56], 0.021)
    beam(m.titanium, [-0.011, 1.249, s * 0.56], [-0.071, 1.199, s * 0.584], 0.021)
    beam(m.leather, [-0.087, 1.185, s * 0.59], [-0.349, 0.965, s * 0.693], 0.024)
    beam(m.titanium, [-0.413, 0.912, s * 0.719], [-0.459, 0.873, s * 0.737], 0.027)
  }
  beam(m.metal, [-0.011, 1.249, 0.56], [-0.011, 1.249, -0.56], 0.017)
  beam(m.titanium, [0.757, 0.737, 0.761], [0.757, 0.737, -0.761], 0.019)
  for (const [z, width, height] of [
    [0.25, 0.059, 0.129],
    [0.394, 0.089, 0.064],
    [0.538, 0.077, 0.094],
  ]) {
    beam(m.titanium, [-0.557, 0.522, z], [-0.434, 0.343, z], 0.011)
    block(m.satin, [-0.432, 0.351, z], [0.015, height, width], 0.005, 0.31)
    for (let j = 0; j < 4; j++) {
      const h = (j - 1.5) * height * 0.2
      block(m.rubber, [-0.423 - h * 0.306, 0.351 + h, z], [0.004, 0.005, width - 0.011], 0, 0.31)
    }
  }
}
// A six-speed gate, the hydraulic brake and a dedicated isolator occupy
// a narrow tunnel between the two buckets.
function consoleTrim(cab: T.Group, m: Trim) {
  const { block, beam } = tools(cab)
  block(m.upholstery, [0.12, 0.295, 0], [1.393, 0.189, 0.242], 0.028)
  block(m.shell, [0.075, 0.376, 0], [0.904, 0.074, 0.222], 0.026)
  block(m.leather, [0.419, 0.403, 0], [0.355, 0.108, 0.232], 0.044)
  block(m.satin, [0.015, 0.413, 0.024], [0.226, 0.015, 0.128], 0.007)
  block(m.metal, [0.015, 0.421, 0.024], [0.177, 0.002, 0.111], 0.001)
  block(m.seal, [0.015, 0.4222, 0.024], [0.013, 0.002, 0.099], 0.001)
  for (let i = -1; i <= 1; i++)
    block(m.seal, [0.015, 0.4222, 0.024 + i * 0.034], [0.162, 0.002, 0.012], 0.001)
  for (const x of [-0.081, 0.111])
    for (const z of [-0.026, 0.074]) beam(m.titanium, [x, 0.42, z], [x, 0.425, z], 0.0042)
  beam(m.satin, [0.014, 0.418, 0.024], [0.072, 0.589, 0.024], 0.011, 0.008)
  beam(m.titanium, [0.059, 0.554, 0.024], [0.064, 0.573, 0.024], 0.015)
  oval(cab, 'Shifter', m.scarlet, V(0.071, 0.59, 0.024), 0.036, 0.036, 0.036, 20)
  const gate = label('Rivited • 6-speed', 256, 256, (c) => {
    c.fillStyle = '#fff'
    c.fillRect(48, 121, 160, 14)
    c.font = 'bold 51px Arial'
    c.textAlign = 'center'
    for (let j = 0; j < 3; j++) {
      const x = 48 + 80 * j
      c.fillRect(x - 6, 72, 12, 112)
      c.fillText(String(2 * j + 1), x, 57)
      c.fillText(String(2 * j + 2), x, 234)
    }
  })
  patch(cab, 'Gear selector', gate, 14, 14, (u, v) => {
    const x = (0.5 - v) * 0.044,
      z = (0.5 - u) * 0.044
    return V(x + 0.071, 0.59 + Math.sqrt(0.0363 ** 2 - x * x - z * z), z + 0.024)
  })
  block(m.metal, [0.168, 0.424, -0.065], [0.084, 0.058, 0.048], 0.011, 0.152)
  beam(m.titanium, [0.166, 0.438, -0.065], [0.015, 0.517, -0.065], 0.009)
  beam(m.leather, [0.091, 0.477, -0.065], [-0.057, 0.554, -0.065], 0.015)
  beam(m.chrome, [-0.056, 0.554, -0.065], [-0.069, 0.56, -0.065], 0.008)
  const stack = facing(cab, 'Breaker panel', [-0.178, 0.565, 0], 0.366)
  const q = tools(stack)
  q.block(m.titanium, [0, 0, -0.047], [0.249, 0.413, 0.091], 0.019)
  q.block(m.shell, [0, 0, 0], [0.235, 0.372, 0.016], 0.008)
  const labels = label('Rivited • auxiliaries', 1024, 724, (c) => {
    c.font = '800 57px Arial'
    c.fillStyle = '#d6e3e8'
    c.textAlign = 'center'
    const rows = [
      ['FUEL', 'PUMP', 'ECU', 'FAN'],
      ['AUX', 'FOG', 'TCS', 'RAD'],
    ]
    rows.forEach((row, i) => row.forEach((s, j) => c.fillText(s, 139 + j * 249, 96 + 284 * i)))
    c.fillStyle = '#ffbb49'
    c.font = 'bold 52px Arial'
    c.fillText('P O W E R', 746, 694)
  })
  add(stack, 'Stencils', new T.PlaneGeometry(0.201, 0.159), labels, 0, 0.015, 0.0085)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.049
    q.disc(m.metal, [x, 0.133, 0.01], 0.019, 0.012, 18)
    q.disc(i === 0 ? m.scarlet : m.led, [x, 0.133, 0.017], 0.012, 0.005, 16)
    for (let j = 0; j < 2; j++) {
      const y = 0.055 - 0.062 * j
      q.disc(m.satin, [x, y, 0.013], 0.011, 0.009, 6)
      q.disc(m.rubber, [x, y, 0.019], 0.007, 0.005, 12)
      const end: XYZ = [x, y + ((i + j) % 2 === 0 ? 0.009 : -0.009), 0.044]
      q.beam(m.chrome, [x, y, 0.021], end, 0.003, 0.004)
      oval(stack, 'Breaker', m.satin, V(...end), 0.005, 0.005, 0.005, 8)
    }
  }
  q.disc(m.titanium, [0.046, -0.099, 0.014], 0.036, 0.018, 36)
  q.disc(m.scarlet, [0.046, -0.099, 0.028], 0.031, 0.024, 30)
  q.block(m.scarlet, [0.046, -0.097, 0.046], [0.036, 0.069, 0.018], 0.008, -0.47)
  q.disc(m.leather, [-0.048, -0.099, 0.014], 0.033, 0.018, 30)
  q.disc(m.metal, [-0.048, -0.099, 0.027], 0.03, 0.019, 30)
  q.ring(m.satin, [-0.048, -0.099, 0.036], 0.025, 0.0025, 32)
  q.block(m.led, [-0.048, -0.084, 0.037], [0.004, 0.014, 0.002], 0)
}
function dashboard(cab: T.Group, m: Trim) {
  const { block } = tools(cab)
  block(m.leather, [-0.432, 0.793, 0], [0.454, 0.216, 1.634], 0.048, 0, 2)
  block(m.upholstery, [-0.401, 0.637, 0], [0.378, 0.137, 1.638], 0.037)
  block(m.shell, [-0.259, 0.754, 0], [0.129, 0.195, 1.587], 0.031)
  block(m.titanium, [-0.192, 0.684, 0], [0.025, 0.012, 1.562], 0.005)
  block(m.piping, [-0.199, 0.859, 0], [0.009, 0.005, 1.53], 0.001)
  for (const s of [-1, 1]) {
    block(m.rubber, [-0.488, 0.903, 0.435 * s], [0.067, 0.008, 0.477], 0.004)
    for (let j = 0; j < 4; j++)
      block(m.titanium, [-0.506 + 0.012 * j, 0.907, 0.435 * s], [0.006, 0.004, 0.459], 0)
  }
  const dash = facing(cab, 'Passenger panel', [-0.188, 0.762, -0.395], 0.019)
  const p = tools(dash)
  p.block(m.leather, [0, 0, 0], [0.417, 0.132, 0.015], 0.007)
  p.block(m.satin, [0, 0, 0.005], [0.387, 0.092, 0.012], 0.005)
  p.block(m.titanium, [0, 0, 0.01], [0.377, 0.081, 0.008], 0.004)
  add(dash, 'Signature', new T.PlaneGeometry(0.213, 0.039), m.legend, -0.037, 0.012, 0.0145)
  add(dash, 'Engine', new T.PlaneGeometry(0.131, 0.013), m.cap, -0.036, -0.021, 0.0147)
  add(dash, 'Team', new T.PlaneGeometry(0.065, 0.053), m.badge, 0.117, 0.003, 0.0147)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) p.disc(m.chrome, [s * 0.179, t * 0.032, 0.015], 0.0035, 0.004, 8)
  p.pipe(m.rubber, 0.013, [
    [-0.147, -0.102, -0.041],
    [-0.131, -0.101, 0.024],
    [-0.106, -0.092, 0.047],
    [0.106, -0.092, 0.047],
    [0.131, -0.101, 0.024],
    [0.147, -0.102, -0.041],
  ])
  // Machined eyeball vents paired over the transmission tunnel.
  for (const z of [-0.707, 0.707, -0.061, 0.061]) {
    const vent = facing(cab, 'Nozzle', [-0.184, Math.abs(z) > 0.1 ? 0.774 : 0.82, z], 0.162)
    const q = tools(vent)
    q.disc(m.titanium, [0, 0, -0.012], 0.056, 0.052, 32)
    q.disc(m.seal, [0, 0, 0.014], 0.051, 0.01, 32)
    q.ring(m.chrome, [0, 0, 0.018], 0.052, 0.004, 32)
    for (let i = -2; i <= 2; i++)
      q.block(
        m.metal,
        [0, i * 0.016, 0.021],
        [Math.sqrt(0.045 ** 2 - (i * 0.016) ** 2) * 2, 0.004, 0.012],
        0,
      )
    q.block(m.satin, [0, 0, 0.028], [0.018, 0.008, 0.009], 0.002)
  }
  // Three metal instrument cans are aimed upward, along the driver's sightline.
  const g = facing(cab, 'Instrument rack', [-0.156, 0.818, 0.401], 0.314)
  g.scale.set(0.87, 0.87, 1)
  const b = tools(g)
  b.block(m.leather, [0, -0.019, -0.066], [0.414, 0.154, 0.103], 0.047, 0, 2)
  b.block(m.titanium, [0, -0.023, -0.041], [0.397, 0.126, 0.099], 0.039, 0, 2)
  for (const side of [-1, 1])
    b.block(m.titanium, [side * 0.093, 0.036, -0.012], [0.071, 0.039, 0.026], 0.011)
  for (const [x, y, r, face] of [
    [-0.122, -0.012, 0.045, m.dials.speed],
    [0, 0, 0.066, m.dials.rpm],
    [0.122, -0.012, 0.045, m.dials.power],
  ] as const) {
    b.disc(m.rubber, [x, y, -0.051], r + 0.011, 0.133, 48)
    b.disc(m.satin, [x, y, 0.009], r + 0.0085, 0.022, 48)
    b.disc(m.rubber, [x, y, 0.017], r + 0.002, 0.011, 48)
    b.ring(m.chrome, [x, y, 0.02], r + 0.005, 0.0031, 46)
    b.ring(m.piping, [x, y, 0.023], r + 0.0002, 0.0009, 46)
    add(g, 'Instrument', new T.CircleGeometry(r, 52), face, x, y, 0.023)
    for (const a of [-1, 1]) b.disc(m.metal, [x + a * (r + 0.005), y, 0.023], 0.0015, 0.002, 8)
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = s * (0.071 + 0.015 * i)
      b.disc(m.metal, [x, 0.048, 0.001], 0.006, 0.011, 12)
      b.disc(m.shiftLamps[i], [x, 0.048, 0.008], 0.0048, 0.005, 12)
    }
}
function column(cab: T.Group, m: Trim) {
  const base = facing(cab, 'Rivited • rack', [0.012, 0.793, 0.401], 0.341)
  const b = tools(base)
  b.disc(m.rubber, [0, 0, -0.141], 0.034, 0.195, 33, 0.038)
  for (let j = 0; j < 6; j++)
    b.disc(j === 5 ? m.piping : m.metal, [0, 0, -0.138 + 0.012 * j], 0.038, 0.007, 24)
  b.disc(m.titanium, [0, 0, -0.048], 0.026, 0.071, 32, 0.039)
  for (const s of [-1, 1]) {
    b.beam(m.titanium, [s * 0.022, -0.006, -0.115], [s * 0.159, -0.044, -0.085], 0.008, 0.005)
    b.beam(m.rubber, [s * 0.116, -0.033, -0.095], [s * 0.18, -0.049, -0.081], 0.011, 0.014)
    b.beam(m.chrome, [s * 0.161, -0.044, -0.085], [s * 0.166, -0.045, -0.084], 0.014)
  }
  const wheel = group(base, 'Rivited • steering', true)
  const q = tools(wheel)
  const R = 0.176
  add(wheel, 'Leather wheel', new T.TorusGeometry(R, 0.019, 13, 76), m.leather, 0, 0, 0.013)
  const band = (m: T.Material, start: number, arc: number, r: number, steps: number) => {
    const band = add(wheel, 'Grip', new T.TorusGeometry(R, r, 12, steps, arc), m, 0, 0, 0.013)
    band.rotation.z = start
  }
  band(m.piping, PI / 2 - 0.055, 0.11, 0.0205, 8)
  for (const s of [0, PI]) {
    band(m.pads, s - 0.473, 0.946, 0.021, 24)
    for (const sign of [-1, 1]) band(m.titanium, s + sign * 0.476 - 0.015, 0.03, 0.0214, 4)
  }
  for (let i = 0; i < 3; i++) {
    const spoke = group(wheel, 'Drilled alloy')
    spoke.rotation.z = [-0.103, PI + 0.103, -PI / 2][i]
    const r = tools(spoke)
    const slot = new T.Shape()
    slot.moveTo(0.019, 0.031)
    slot.lineTo(0.119, 0.018)
    slot.lineTo(0.159, 0.024)
    slot.lineTo(0.168, 0.006)
    slot.lineTo(0.158, -0.023)
    slot.lineTo(0.114, -0.018)
    slot.lineTo(0.019, -0.032)
    slot.closePath()
    for (let j = 0; j < 3; j++) {
      const hole = new T.Path()
      hole.absarc(0.057 + j * 0.029, 0, 0.0099 - 0.0013 * j, 0, 2 * PI, false)
      slot.holes.push(hole)
    }
    const geo = new T.ExtrudeGeometry(slot, {
      depth: 0.008,
      bevelSegments: 1,
      bevelThickness: 0.0012,
      bevelSize: 0.001,
      curveSegments: 7,
    })
    const blade = add(spoke, 'Spoke', geo, m.titanium, 0, 0, -0.009)
    blade.rotation.y = -0.117
    if (i !== 2) {
      r.disc(m.rubber, [0.131, 0, 0.016], 0.013, 0.013, 21)
      r.disc(i === 0 ? m.scarlet : m.led, [0.131, 0, 0.024], 0.009, 0.005, 18)
    }
  }
  q.disc(m.metal, [0, 0, -0.006], 0.043, 0.039, 40)
  q.ring(m.satin, [0, 0, 0.01], 0.041, 0.002, 34)
  q.disc(m.rubber, [0, 0, 0.012], 0.031, 0.013, 36)
  q.ring(m.piping, [0, 0, 0.018], 0.03, 0.001, 32)
  add(wheel, 'M crest', new T.PlaneGeometry(0.039, 0.032), m.badge, 0, 0, 0.019)
  for (let j = 0; j < 6; j++) {
    const x = 0.036 * Math.cos((PI * j) / 3),
      y = 0.036 * Math.sin((PI * j) / 3)
    q.disc(m.satin, [x, y, 0.014], 0.003, 0.003, 12)
    q.disc(m.rubber, [x, y, 0.0156], 0.0015, 0.0009, 6)
  }
  return (angle: number) => {
    wheel.rotation.z = angle
  }
}
export function createCabin(body: T.Group, f: Finish) {
  const cab = group(body, 'Cabin')
  const m = interiors(f)
  floor(cab, m)
  for (const s of [-1, 1]) bucket(cab, m, 0.401 * s)
  consoleTrim(cab, m)
  dashboard(cab, m)
  const steer = column(cab, m)
  return { steer, setStyle: m.setStyle, setRPM: m.setRPM }
}
