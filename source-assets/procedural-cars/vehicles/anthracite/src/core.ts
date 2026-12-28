import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, type XYZ, add, patch, tex, mat, V, clamp, PI, trace } from './geometry'
import { group } from './surfaces'
import { iris } from './graphics'
import type { Style } from './car'

type Canvas = CanvasRenderingContext2D
const THEME = { plain: '#cfa1ff', veil: '#39ffea', solar: '#ffac2a' }
const INK = '#f4f8ff',
  DIM = '#8fa5bc',
  RED = '#ff3b36'
const TAU = PI * 2
const LIMIT = 8600

function text(
  c: Canvas,
  x: number,
  y: number,
  t: string,
  size: number,
  ink: string,
  align: CanvasTextAlign = 'center',
) {
  c.font = 'bold ' + size + 'px monospace'
  c.fillStyle = ink
  c.textAlign = align
  c.fillText(t, x, y)
}

function arc(c: Canvas, x: number, y: number, r: number, ink: string, w = 0, a = 0, b = TAU) {
  c.beginPath()
  c.arc(x, y, r, a, b)
  if (!w) {
    c.fillStyle = ink
    c.fill()
  } else {
    c.strokeStyle = ink
    c.lineWidth = w
    c.stroke()
  }
}

function instruments(c: Canvas, tint: string, rpm: number, load: number, boost: number) {
  const value = clamp(rpm / LIMIT)
  c.fillStyle = '#03050c'
  c.fillRect(0, 0, 1280, 384)
  for (let i = 0; i < 40; i++) {
    c.fillStyle = '#0d1220'
    c.fillRect(i * 32, 0, 1, 384)
    if (i < 12) c.fillRect(0, i * 32, 1280, 1)
  }
  const start = PI * 0.81,
    sweep = PI * 1.38
  for (let i = 0; i < 88; i++) {
    const a = start + (i / 88) * sweep
    const ink = i >= 78 ? RED : tint
    arc(
      c,
      640,
      222,
      186,
      i < value * 88 ? ink : i >= 78 ? '#722233' : '#233245',
      25,
      a,
      a + sweep / 104,
    )
    if (i % 5 === 0) arc(c, 640, 222, 159, DIM, i % 10 === 0 ? 14 : 8, a, a + 0.009)
    if (i % 10 === 0)
      text(c, 640 + 135 * Math.cos(a), 231 + 135 * Math.sin(a), String(i / 10), 24, INK)
  }
  const a = start + value * sweep
  arc(c, 640, 222, 181, INK, 59, a - 0.007, a + 0.007)
  text(c, 640, 186, 'RPM', 26, tint)
  text(c, 640, 264, String(rpm).padStart(4, '0'), 84, INK)
  text(
    c,
    640,
    329,
    rpm > 7900 ? 'SHIFT' : rpm < 980 ? 'IDLE' : 'ACTIVE',
    33,
    rpm > 7900 ? RED : tint,
  )
  iris(c, 58, 57, 37, '#03050c', tint)
  text(c, 114, 53, 'SILENCERZ', 35, INK, 'left')
  text(c, 114, 84, 'ANTHRACITE', 24, DIM, 'left')
  text(c, 1216, 55, 'I8', 36, tint, 'right')
  text(c, 1216, 85, 'ENGINE', 22, DIM, 'right')
  text(c, 1020, 58, 'N', 46, INK)
  text(c, 1020, 84, 'GEAR', 19, DIM)
  const rows: [string, number][] = [
    ['THROTTLE', load],
    ['BOOST', boost],
  ]
  rows.forEach(([name, v], index) => {
    const y = 153 + index * 104
    text(c, 30, y, name, 26, DIM, 'left')
    text(c, 362, y, Math.round(v * 100) + '%', 31, INK, 'right')
    for (let i = 0; i < 24; i++) {
      c.fillStyle = i < Math.round(v * 24) ? tint : '#263246'
      c.fillRect(33 + i * 14, y + 16, 11, 27)
    }
  })
  for (let i = 0; i < 8; i++) {
    const phase = i / 7
    const height = 24 + load * (76 + 22 * Math.cos(i * 2))
    c.fillStyle = '#243045'
    c.fillRect(917 + phase * 280, 134, 22, 132)
    c.fillStyle = tint
    c.fillRect(917 + phase * 280, 266 - height, 22, height)
    text(c, 928 + phase * 280, 300, String(i + 1), 22, DIM)
  }
  text(c, 1067, 345, 'CYLINDER LOAD', 25, DIM)
}

function panel(parent: T.Object3D, m: T.Material, center: XYZ, size: XYZ, r = 0.005) {
  return add(
    parent,
    'Cockpit • trim',
    r ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size),
    m,
    ...center,
  )
}
function stud(parent: T.Object3D, m: T.Material, p: XYZ, r: number, h: number, n = 18) {
  const o = add(parent, 'Cockpit • switch', new T.CylinderGeometry(r, r, h, n), m, ...p)
  o.rotation.z = -PI / 2
  return o
}
function display(name: string, w: number, h: number) {
  const m = mat(0x101522, 0.05, 0.36)
  m.name = name
  const map = tex(w, h, () => {})
  m.emissiveMap = map
  m.emissive.setHex(0xffffff)
  m.emissiveIntensity = 1.02
  const c = (map.image as HTMLCanvasElement).getContext('2d')!
  return { m, c, map }
}
function controls(f: Finish) {
  const suede = mat(0x252838, 0.04, 0.78)
  const leather = mat(0x151927, 0.14, 0.56)
  const alloy = mat(0x798299, 0.78, 0.32)
  const light = mat(0x8b99aa, 0.12, 0.23)
  const strap = mat(0x7745ae, 0.14, 0.57)
  const red = mat(0x951519, 0.26, 0.31)
  red.emissive.setHex(0xcc171b)
  red.emissiveIntensity = 0.36
  const logo = mat(0xeeeeee, 0.35, 0.4)
  logo.map = tex(256, 256, (c) => iris(c, 128, 128, 122, '#14182a', INK))
  logo.alphaTest = 0.41
  for (const [key, m] of Object.entries({ suede, leather, alloy, light, strap, red, logo }))
    m.name = 'Silencerz • ' + key
  return { ...f, suede, leather, alloy, light, strap, red, logo }
}
type FinishSet = ReturnType<typeof controls>
function seat(root: T.Group, f: FinishSet) {
  const frame = group(root, 'Silencerz • bucket')
  panel(frame, f.carbon, [0.016, 0.286, 0], [0.548, 0.119, 0.522], 0.038)
  for (let j = 0; j < 6; j++) {
    panel(
      frame,
      f.suede,
      [-0.232 + 0.079 * j, 0.373 - 0.006 * j, 0],
      [0.077, 0.082, 0.378],
      0.016,
    ).rotation.z = -0.076
  }
  // Use a shared inclined local frame for the shoulders, belts and headrest.
  const rack = group(frame, 'Carbon shell')
  rack.position.set(0.205, 0.329, 0)
  rack.rotation.z = -0.32
  panel(rack, f.carbon, [0.044, 0.311, 0], [0.115, 0.651, 0.352], 0.047)
  panel(rack, f.leather, [0.013, 0.228, 0], [0.093, 0.445, 0.44], 0.041)
  for (let j = 0; j < 6; j++)
    panel(rack, f.suede, [-0.042, 0.071 + j * 0.062, 0], [0.054, 0.061, 0.349], 0.016)
  panel(rack, f.carbon, [0.004, 0.611, 0], [0.117, 0.174, 0.329], 0.039)
  panel(rack, f.suede, [-0.047, 0.615, 0], [0.086, 0.156, 0.282], 0.032)
  add(
    rack,
    'Silencerz • headrest',
    new T.PlaneGeometry(0.075, 0.075),
    f.logo,
    -0.091,
    0.624,
    0,
  ).rotation.y = -PI / 2
  for (const s of [-1, 1]) {
    panel(frame, f.leather, [-0.012, 0.395, 0.223 * s], [0.491, 0.15, 0.098], 0.043).rotation.z =
      0.111
    trace(
      frame,
      'Seat • piping',
      f.strap,
      0.005,
      [V(-0.25, 0.39, 0.248 * s), V(-0.2, 0.447, 0.23 * s), V(0.156, 0.483, 0.226 * s)],
      6,
      false,
      10,
    )
    panel(rack, f.leather, [-0.073, 0.232, 0.217 * s], [0.172, 0.44, 0.1], 0.043).rotation.z =
      0.071
    panel(rack, f.carbon, [-0.054, 0.425, 0.234 * s], [0.218, 0.144, 0.104], 0.04).rotation.z =
      -0.18
    panel(rack, f.suede, [-0.092, 0.43, 0.235 * s], [0.176, 0.121, 0.092], 0.033).rotation.z =
      -0.18
    panel(rack, f.alloy, [-0.028, 0.46, 0.1 * s], [0.042, 0.068, 0.111], 0.014)
    panel(rack, f.seal, [-0.046, 0.46, 0.1 * s], [0.024, 0.052, 0.093], 0.01)
    const harness = (u: number, v: number) =>
      V(
        -0.073 - 0.035 * Math.sin(PI * u) - 0.175 * u ** 7,
        0.463 - 0.456 * u,
        s * (0.1 - 0.046 * u + 0.062 * (v - 0.5)),
      )
    patch(rack, 'Four point harness', f.strap, 36, 5, harness)
    for (const edge of [0.06, 0.94])
      trace(
        rack,
        'Harness • woven edge',
        f.leather,
        0.0017,
        Array.from({ length: 16 }, (_, i) => harness(i / 15, edge)),
        5,
        false,
        18,
      )
    panel(rack, f.alloy, [-0.117, 0.305, 0.083 * s], [0.022, 0.068, 0.081], 0.006)
    panel(rack, f.strap, [-0.131, 0.307, 0.083 * s], [0.014, 0.038, 0.063], 0.004)
    panel(rack, f.seal, [-0.14, 0.306, 0.083 * s], [0.007, 0.009, 0.061], 0.002)
    trace(
      rack,
      'Shoulder welt',
      f.strap,
      0.005,
      [
        V(-0.161, 0.346, 0.24 * s),
        V(-0.179, 0.363, 0.239 * s),
        V(-0.183, 0.431, 0.236 * s),
        V(-0.176, 0.461, 0.232 * s),
        V(-0.152, 0.482, 0.226 * s),
        V(-0.084, 0.491, 0.221 * s),
        V(-0.038, 0.478, 0.214 * s),
      ],
      6,
      false,
      14,
    )
    panel(frame, f.strap, [-0.04, 0.401, 0.101 * s], [0.063, 0.017, 0.191], 0.006).rotation.x =
      -s * 0.06
  }
  const lock = group(frame, 'Harness clasp')
  lock.position.set(-0.033, 0.414, 0)
  lock.rotation.z = 1.37
  stud(lock, f.alloy, [0, 0, 0], 0.056, 0.016)
  stud(lock, f.seal, [0.011, 0, 0], 0.048, 0.016)
  stud(lock, f.red, [0.024, 0, 0], 0.037, 0.018)
  panel(lock, f.chrome, [0.037, 0, 0], [0.009, 0.012, 0.052], 0.002)
}
function yoke(root: T.Group, f: FinishSet) {
  const axis = group(root, 'Silencerz • yoke')
  axis.position.set(-0.329, 0.596, 0)
  axis.rotation.z = 0.364
  stud(axis, f.leather, [-0.205, 0, 0], 0.046, 0.391, 28)
  stud(axis, f.alloy, [-0.096, 0, 0], 0.052, 0.062, 28)
  for (let i = 0; i < 4; i++) stud(axis, f.dark, [-0.071 + i * 0.011, 0, 0], 0.058, 0.007, 28)
  panel(axis, f.carbon, [0, 0, 0], [0.059, 0.103, 0.316], 0.022)
  panel(axis, f.alloy, [0.026, 0, 0], [0.019, 0.087, 0.287], 0.014)
  panel(axis, f.leather, [0.037, 0, 0], [0.016, 0.08, 0.27], 0.012)
  stud(axis, f.chrome, [0.044, 0, 0], 0.056, 0.014, 40)
  stud(axis, f.dark, [0.053, 0, 0], 0.052, 0.014, 40)
  stud(axis, f.light, [0.059, 0, 0], 0.045, 0.006, 40)
  stud(axis, f.seal, [0.062, 0, 0], 0.042, 0.006, 40)
  add(axis, 'Yoke • iris', new T.PlaneGeometry(0.072, 0.072), f.logo, 0.066, 0, 0).rotation.y =
    PI / 2
  const bar: T.Vector3[] = []
  for (const s of [-1, 1]) {
    const points = [
      V(0.011, 0.073, 0.124 * s),
      V(0.009, 0.073, 0.168 * s),
      V(0.003, 0.041, 0.184 * s),
      V(0.008, -0.04, 0.182 * s),
      V(0.004, -0.085, 0.153 * s),
      V(0.001, -0.101, 0.081 * s),
    ]
    trace(axis, 'Suede grip', f.suede, 0.021, points, 12, false, 32)
    trace(
      axis,
      'Grip • inset',
      f.strap,
      0.002,
      points.map((p) => p.clone().add(V(0.0207, 0, 0))),
      6,
      false,
      34,
    )
    trace(
      axis,
      'Thumb support',
      f.leather,
      0.014,
      [points[0], V(0.017, 0.04, 0.132 * s), V(0.008, 0.022, 0.133 * s)],
      9,
      false,
      8,
    )
    bar.push(points[5])
    panel(axis, f.alloy, [-0.047, 0.028, 0.116 * s], [0.015, 0.128, 0.042], 0.007).rotation.x =
      -s * 0.13
    panel(axis, f.strap, [-0.04, 0.082, 0.109 * s], [0.008, 0.008, 0.033], 0.002)
    panel(axis, f.dark, [0.044, 0, 0.114 * s], [0.012, 0.092, 0.095], 0.01)
    for (let k = 0; k < 3; k++) {
      const z = (k === 2 ? 0.127 : 0.093) * s,
        y = [0.022, -0.021, -0.014][k]
      stud(axis, f.alloy, [0.051, y, z], 0.014, 0.005)
      stud(
        axis,
        k === 0 ? (s < 0 ? f.red : f.light) : k === 2 ? f.strap : f.dark,
        [0.058, y, z],
        0.0115,
        0.011,
      )
    }
    panel(axis, f.light, [0.065, -0.022, 0.093 * s], [0.003, 0.002, 0.012], 0)
    if (s < 0) panel(axis, f.light, [0.065, -0.022, 0.093 * s], [0.003, 0.012, 0.002], 0)
    trace(
      axis,
      'Lower yoke bridge',
      f.alloy,
      0.012,
      [V(0, -0.1, 0.076 * s), V(0, -0.087, 0.058 * s), V(0, -0.042, 0.03 * s)],
      8,
      false,
      8,
    )
  }
  trace(
    axis,
    'Grip • lower bar',
    f.leather,
    0.019,
    [bar[0], V(0, -0.101, 0), bar[1]],
    10,
    false,
    10,
  )
  add(
    axis,
    'Yoke • index',
    new T.CylinderGeometry(0.0201, 0.0201, 0.021, 24),
    f.strap,
    0,
    -0.101,
    0,
  ).rotation.x = PI / 2
}
function deck(root: T.Group, f: FinishSet) {
  panel(root, f.carbon, [-0.78, 0.535, 0], [0.179, 0.521, 0.156], 0.049)
  panel(root, f.dark, [-0.962, 0.699, 0], [0.397, 0.205, 0.752], 0.037).rotation.z = 0.096
  panel(root, f.suede, [-0.906, 0.789, 0], [0.398, 0.069, 0.738], 0.029).rotation.z = 0.089
  const dash = group(root, 'Anthracite • instruments')
  dash.position.set(-0.716, 0.76, 0)
  dash.rotation.z = 0.218
  panel(dash, f.leather, [-0.04, 0, 0], [0.125, 0.213, 0.592], 0.034)
  panel(dash, f.alloy, [0.018, 0, 0], [0.019, 0.182, 0.541], 0.009)
  panel(dash, f.seal, [0.025, 0, 0], [0.009, 0.176, 0.534], 0.004)
  const main = display('Silencerz • telemetry', 1280, 384)
  add(dash, 'Powertrain', new T.PlaneGeometry(0.513, 0.154), main.m, 0.0301, 0, 0).rotation.y =
    PI / 2
  panel(dash, f.carbon, [-0.017, 0.112, 0], [0.159, 0.019, 0.571], 0.011)
  panel(dash, f.seal, [0.026, 0.099, 0], [0.015, 0.019, 0.341], 0.006)
  const leds = Array.from({ length: 17 }, (_, i) => {
    const led = mat(0x33323e, 0.084, 0.228)
    led.name = 'Shift ' + (i + 1)
    panel(dash, led, [0.036, 0.099, 0.018 * (i - 8)], [0.006, 0.008, 0.014], 0.002)
    return led
  })
  for (let i = 0; i < 4; i++) {
    const z = 0.263 * (i < 2 ? 1 : -1),
      y = 0.083 * (i % 2 === 0 ? 1 : -1)
    stud(dash, f.alloy, [0.031, y, z], 0.0036, 0.002, 10)
    stud(dash, f.dark, [0.032, y, z], 0.002, 0.001, 6)
  }
  for (const s of [-1, 1]) {
    const vent = group(root, 'HVAC')
    vent.position.set(-0.722, 0.743, 0.325 * s)
    vent.rotation.y = 0.224 * s
    vent.rotation.z = 0.249
    panel(vent, f.alloy, [0, 0, 0], [0.108, 0.156, 0.092], 0.016)
    panel(vent, f.seal, [0.046, 0, 0], [0.03, 0.145, 0.083], 0.013)
    for (let i = 0; i < 6; i++)
      panel(vent, f.dark, [0.061, 0.05 - 0.02 * i, 0], [0.019, 0.008, 0.069], 0.003).rotation.z =
        0.117
    panel(vent, f.alloy, [0.076, 0.01, 0], [0.012, 0.01, 0.025], 0.004)
    panel(vent, f.light, [0.056, -0.075, 0], [0.003, 0.003, 0.077], 0.001)
    // Hinge each pedal to the forward bulkhead.
    panel(root, f.dark, [-1.142, 0.381, 0.094 * s], [0.054, 0.262, 0.133], 0.012)
    panel(root, f.alloy, [-1.095, 0.397, 0.094 * s], [0.128, 0.036, 0.028], 0.009).rotation.z =
      -0.258
    const tread = group(root, 'Pedal')
    tread.position.set(-1.02, 0.367, 0.094 * s)
    tread.rotation.z = 0.32
    panel(tread, f.dark, [-0.038, 0, 0], [0.078, 0.14, 0.065], 0.012)
    panel(tread, f.alloy, [0, 0, 0], [0.017, 0.151, 0.082], 0.008)
    for (let j = 0; j < 6; j++)
      panel(tread, f.seal, [0.01, 0.057 - j * 0.023, 0], [0.007, 0.009, 0.072], 0)
  }
  return { leds, main }
}

function pods(root: T.Group, f: FinishSet) {
  const map = display('Navigation', 400, 466)
  const status = display('Diagnostics', 400, 466)
  for (const s of [-1, 1]) {
    panel(root, f.dark, [-0.38, 0.331, 0.308 * s], [0.679, 0.208, 0.149], 0.029)
    const rail = group(root, 'Side console')
    rail.position.set(-0.398, 0.487, 0.317 * s)
    panel(rail, f.leather, [0.02, -0.064, 0], [0.703, 0.315, 0.118], 0.042)
    panel(rail, f.carbon, [0.141, 0.094, 0], [0.476, 0.021, 0.103], 0.011)
    // Recessed OLEDs wrap in towards the centreline.
    const pod = group(rail, 'Auxiliary')
    pod.position.set(-0.133, 0.163, 0)
    pod.rotation.y = s * 0.116
    pod.rotation.z = 0.738
    panel(pod, f.alloy, [-0.009, 0, 0], [0.072, 0.154, 0.122], 0.014)
    panel(pod, f.seal, [0.019, 0, 0], [0.026, 0.145, 0.115], 0.011)
    const screen = s > 0 ? map : status
    const o = add(
      pod,
      'Auxiliary display',
      new T.PlaneGeometry(0.101, 0.121),
      screen.m,
      0.033,
      0,
      0,
    )
    o.rotation.y = PI / 2

    panel(pod, f.light, [0.033, 0, 0.051 * s], [0.004, 0.115, 0.003], 0)
    const keypad = group(rail, 'Switch bank')
    keypad.position.set(0.052, 0.1, 0)
    keypad.rotation.z = PI / 2
    for (let j = 0; j < 3; j++) {
      const knob = j === 0
      if (knob) {
        stud(keypad, f.alloy, [0.005, 0, 0], 0.038, 0.022, 32)
        stud(keypad, f.strap, [0.02, 0, 0], 0.031, 0.024, 24)
        stud(keypad, f.seal, [0.033, 0, 0], 0.027, 0.009, 32)
        panel(keypad, f.light, [0.038, -0.016, 0], [0.003, 0.014, 0.004], 0)
      } else {
        for (let i = 0; i < 4; i++) {
          const z = 0.023 * (j === 1 ? 1 : -1)
          const y = -0.079 - i * 0.042
          panel(keypad, f.alloy, [0.003, y, z], [0.021, 0.034, 0.039], 0.005)
          panel(keypad, f.dark, [0.017, y, z], [0.014, 0.032, 0.037], 0.005)
          panel(
            keypad,
            i === 0 && j === 2 ? f.red : i % 2 === 0 ? f.light : f.suede,
            [0.025, y - 0.006, z],
            [0.003, 0.004, 0.021],
            0,
          )
        }
      }
    }
    stud(keypad, f.alloy, [0.006, -0.268, 0], 0.036, 0.019, 32)
    stud(keypad, s < 0 ? f.red : f.strap, [0.022, -0.268, 0], 0.028, 0.022, 32)
    stud(keypad, f.dark, [0.034, -0.268, 0], 0.02, 0.003, 32)
    panel(rail, f.carbon, [-0.242, 0.1, 0], [0.159, 0.254, 0.111], 0.028).rotation.z = -0.6
    panel(rail, f.leather, [-0.232, 0.14, 0], [0.174, 0.14, 0.112], 0.04).rotation.z = -0.6
    const line = [
      V(-0.276, 0.203, -0.056 * s),
      V(-0.165, 0.126, -0.059 * s),
      V(-0.114, 0.071, -0.061 * s),
      V(-0.038, 0.036, -0.061 * s),
      V(0.28, 0.034, -0.06 * s),
    ]
    trace(rail, 'Side • channel', f.dark, 0.009, line, 8, false, 26)
    trace(
      rail,
      'Side • light strip',
      f.light,
      0.0028,
      line.map((v) => v.clone().add(V(0, 0, -0.008 * s))),
      6,
      false,
      26,
    )
  }
  return (tint: string) => {
    const c = map.c
    for (const [screen, title] of [
      [map, 'NAV'],
      [status, 'SYSTEM'],
    ] as const) {
      const ctx = screen.c
      ctx.fillStyle = '#050b16'
      ctx.fillRect(0, 0, 400, 466)
      ctx.fillStyle = '#152333'
      ctx.fillRect(0, 0, 400, 54)
      text(ctx, 18, 39, title, 32, tint, 'left')
      iris(ctx, 360, 28, 20, '#152333', tint)
      screen.map.needsUpdate = true
    }
    c.save()
    c.translate(402, 20)
    c.rotate(PI / 2)
    c.scale(0.885, 1.25)
    for (let j = 0; j < 11; j++) {
      c.fillStyle = '#162735'
      c.fillRect(40 + j * 40, 54, 2, 266)
      if (j < 6) c.fillRect(0, 80 + 40 * j, 480, 2)
    }
    c.beginPath()
    c.moveTo(72, 236)
    c.bezierCurveTo(102, 164, 167, 192, 205, 138)
    c.bezierCurveTo(263, 66, 482, 77, 399, 212)
    c.bezierCurveTo(370, 257, 302, 116, 224, 238)
    c.bezierCurveTo(186, 290, 46, 299, 72, 236)
    c.strokeStyle = tint
    c.lineWidth = 8
    c.stroke()
    arc(c, 205, 138, 28, INK, 4)
    arc(c, 205, 138, 15, INK)
    c.restore()
    text(c, 200, 433, 'SECTOR  02', 34, DIM)
    const lines = ['COOLANT', 'OIL', 'BRAKES', 'FUEL']
    for (let j = 0; j < 4; j++) {
      text(status.c, 24, 127 + j * 94, lines[j], 34, DIM, 'left')
      status.c.fillStyle = '#293245'
      status.c.fillRect(24, 144 + j * 94, 352, 3)
      text(status.c, 369, 127 + j * 94, 'OK', 34, tint, 'right')
    }
  }
}

export function createCore(body: T.Group, finish: Finish) {
  const root = group(body, 'Anthracite • cockpit'),
    f = controls(finish)
  panel(root, f.carbon, [-0.678, 0.227, 0], [0.966, 0.01, 0.53], 0.003)
  for (let i = 0; i < 17; i++)
    panel(root, f.leather, [-1.114 + i * 0.047, 0.234, 0], [0.018, 0.008, 0.432], 0.003)
  seat(root, f)
  yoke(root, f)
  const { leds, main } = deck(root, f)
  const updateAux = pods(root, f)
  let tint = THEME.plain,
    rpm = 950,
    load = 0,
    boost = 0
  function update() {
    instruments(main.c, tint, rpm, load, boost)
    main.map.needsUpdate = true
    leds.forEach((led, index) => {
      const n = 8 - Math.abs(index - 8)
      led.emissive.set(n > 6 ? RED : n > 4 ? '#ffbb30' : tint)
      led.emissiveIntensity = rpm / LIMIT > (n + 1) / 9.5 ? 2.09 : 0.025
    })
  }
  function setStyle(style: Style) {
    tint = THEME[style]
    f.strap.color.set({ plain: '#8858c1', veil: '#06948c', solar: '#ef7114' }[style])
    f.light.emissive.set(tint)
    f.light.emissiveIntensity = 0.81 + boost
    updateAux(tint)
    update()
  }
  function setRPM(current: number, pedal: number) {
    const n = Math.round(clamp(current, 0, LIMIT))
    if (n === rpm && pedal === load) return
    rpm = n
    load = clamp(pedal)
    update()
  }
  function setBoost(level: number) {
    if (boost === level) return
    boost = clamp(level)
    f.light.emissiveIntensity = 0.81 + boost
    update()
  }
  setStyle('plain')
  return { setStyle, setRPM, setBoost }
}
