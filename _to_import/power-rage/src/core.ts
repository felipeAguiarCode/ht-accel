import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Finish, type XYZ, add, patch, tex, mat, V, clamp, PI, trace } from './geometry'
import { group } from './surfaces'
import type { Style } from './car'

type Canvas = CanvasRenderingContext2D
const THEME = { plain: '#ff9130', pulse: '#26dfff', carbon: '#ff4837' }
const INK = '#f4f8ff',
  DIM = '#8fa5bc',
  RED = '#ff3b36'
const TAU = PI * 2
const LIMIT = 9000

function text(
  c: Canvas,
  x: number,
  y: number,
  t: string,
  size: number,
  ink: string,
  align: CanvasTextAlign = 'center',
) {
  c.save()
  c.translate(x, y)
  c.scale(1.12, 1)
  c.font = 'bold ' + size + 'px monospace'
  c.fillStyle = ink
  c.textAlign = align
  c.strokeStyle = '#061126'
  c.lineWidth = 3.1
  c.strokeText(t, 0, 0)
  c.fillText(t, 0, 0)
  c.restore()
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

function crest(c: Canvas, x: number, y: number, r: number, base: string, ink: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  arc(c, 0, 0, 1, base)
  arc(c, 0, 0, 0.94, ink, 0.052, 0.21, TAU - 0.21)
  c.transform(1, 0, -0.2, 1, 0, 0)
  c.fillStyle = ink
  c.beginPath()
  c.moveTo(-0.8, -0.4)
  c.lineTo(0.72, -0.4)
  c.lineTo(0.54, -0.14)
  c.lineTo(0.155, -0.14)
  c.lineTo(0.155, 0.42)
  c.lineTo(-0.155, 0.7)
  c.lineTo(-0.155, -0.14)
  c.lineTo(-0.6, -0.14)
  c.fill()
  for (const s of [-1, 1]) {
    c.beginPath()
    c.moveTo(s * 0.58, -0.07)
    c.lineTo(s * 0.23, -0.07)
    c.lineTo(s * 0.23, 0.32)
    c.fill()
  }
  c.restore()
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
  const suede = mat(0x1e2632, 0.04, 0.78)
  const leather = mat(0x101622, 0.14, 0.56)
  const alloy = mat(0x798299, 0.78, 0.32)
  const light = mat(0x8b99aa, 0.12, 0.23)
  const strap = mat(0xff7804, 0.14, 0.57)
  const red = mat(0x951519, 0.26, 0.31)
  red.emissive.setHex(0xcc171b)
  red.emissiveIntensity = 0.36
  const logo = mat(0xeeeeee, 0.35, 0.4)
  logo.map = tex(256, 256, (c) => crest(c, 128, 128, 122, '#14182a', INK))
  logo.alphaTest = 0.41
  const embroidery = mat(0xffffff, 0.01, 0.75)
  embroidery.alphaTest = 0.3
  embroidery.map = tex(512, 128, (c) => {
    c.transform(1, 0, -0.21, 1, 11, 0)
    c.font = 'italic 900 112px sans-serif'
    c.textAlign = 'center'
    c.fillStyle = INK
    c.fillText('T E K U', 256, 106)
  })
  for (const [key, m] of Object.entries({
    suede,
    leather,
    alloy,
    light,
    strap,
    red,
    logo,
    embroidery,
  }))
    m.name = 'Teku • ' + key
  return { ...f, suede, leather, alloy, light, strap, red, logo, embroidery }
}
type FinishSet = ReturnType<typeof controls>

function seat(root: T.Group, f: FinishSet, z: number) {
  const frame = group(root, 'Teku • bucket')
  frame.position.set(0.098, 0.047, z)
  frame.scale.set(1, 1.097, 1)
  for (const side of [-1, 1]) {
    panel(frame, f.dark, [0, 0.138, 0.184 * side], [0.515, 0.047, 0.062], 0.009)
    panel(frame, f.alloy, [0.015, 0.177, 0.184 * side], [0.453, 0.041, 0.041], 0.005)
    panel(frame, f.carbon, [0.09, 0.212, 0.184 * side], [0.362, 0.031, 0.061], 0.005)
    for (const x of [-0.206, 0.197])
      add(
        frame,
        'Rail fastener',
        new T.CylinderGeometry(0.012, 0.012, 0.016, 6),
        f.chrome,
        x,
        0.196,
        0.184 * side,
      )
  }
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
  panel(rack, f.carbon, [0.028, 0.47, 0], [0.092, 0.101, 0.496], 0.046)
  panel(rack, f.leather, [0.013, 0.228, 0], [0.093, 0.445, 0.44], 0.041)
  for (let j = 0; j < 6; j++)
    panel(rack, f.suede, [-0.042, 0.071 + j * 0.062, 0], [0.054, 0.061, 0.349], 0.016)
  panel(rack, f.carbon, [0.022, 0.545, 0], [0.084, 0.098, 0.295], 0.028)
  panel(rack, f.carbon, [0.004, 0.645, 0], [0.117, 0.174, 0.329], 0.039)
  panel(rack, f.suede, [-0.047, 0.649, 0], [0.086, 0.156, 0.282], 0.032)
  add(
    rack,
    'Teku • headrest',
    new T.PlaneGeometry(0.067, 0.067),
    f.logo,
    -0.091,
    0.664,
    0,
  ).rotation.y = -PI / 2

  add(
    rack,
    'Headrest • embroidery',
    new T.PlaneGeometry(0.12, 0.024),
    f.embroidery,
    -0.091,
    0.617,
    0,
  ).rotation.y = -PI / 2
  for (const s of [-1, 1]) {
    trace(
      rack,
      'Padded bolster • seam',
      f.strap,
      0.0026,
      [
        V(-0.077, 0.586, 0.12 * s),
        V(-0.086, 0.611, 0.122 * s),
        V(-0.086, 0.685, 0.122 * s),
        V(-0.077, 0.712, 0.12 * s),
      ],
      7,
      false,
      8,
    )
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
    for (let j = 0; j < 2; j++)
      panel(rack, f.orange, [-0.18, 0.436 + j * 0.013, 0.235 * s], [0.009, 0.007, 0.064], 0.002)
    const pad = group(rack, 'Harness • shoulder pad')
    pad.position.set(-0.107, 0.222, 0.076 * s)
    pad.rotation.x = 0.101 * s
    panel(pad, f.leather, [0, 0, 0], [0.02, 0.098, 0.068], 0.008)
    const label = add(
      pad,
      'Harness • embroidery',
      new T.PlaneGeometry(0.092, 0.022),
      f.embroidery,
      -0.011,
      0,
      0,
    )
    label.rotation.y = -PI / 2
    label.rotateZ(PI / 2)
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

const DRIVER = 0.407
const NEEDLE = '#fb4a4a'
function scaleFace(
  ctx: Canvas,
  x: number,
  y: number,
  r: number,
  ink: string,
  n: number,
  position: number,
  multiplier: number,
  over: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r / 200, r / 200)
  const start = PI * 0.845,
    range = PI * 1.31
  const paint = ctx.createRadialGradient(0, 0, 41, 0, 0, 193)
  paint.addColorStop(0, '#19283a')
  paint.addColorStop(1, '#040814')
  ctx.beginPath()
  ctx.arc(0, 0, 194, 0, TAU)
  ctx.fillStyle = paint
  ctx.fill()
  arc(ctx, 0, 0, 184, '#506582', 5, start, start + range)
  arc(ctx, 0, 0, 184, ink, 6, start, start + range * position)
  if (over < 1) arc(ctx, 0, 0, 187, RED, 13, start + range * over, start + range)
  ctx.save()
  ctx.rotate(start + range * position)
  ctx.fillStyle = NEEDLE
  ctx.beginPath()
  ctx.moveTo(-31, -6)
  ctx.lineTo(173, -1.7)
  ctx.lineTo(173, 1.7)
  ctx.lineTo(-31, 6)
  ctx.fill()
  ctx.restore()
  for (let i = 0; i <= n * 5; i++) {
    const pct = i / (n * 5),
      a = start + range * pct,
      main = i % 5 === 0
    const inkTick = pct >= over ? RED : main ? INK : DIM
    ctx.save()
    ctx.rotate(a)
    ctx.fillStyle = inkTick
    ctx.fillRect(177, main ? -2.85 : -1.375, main ? -24 : -12, main ? 5.7 : 2.75)
    ctx.restore()
    if (main)
      text(
        ctx,
        127 * Math.cos(a),
        127 * Math.sin(a) + 10,
        String((multiplier * i) / 5),
        multiplier === 1 ? 32 : 25,
        inkTick,
      )
  }
  arc(ctx, 0, 0, 17, INK)
  arc(ctx, 0, 0, 13, '#121c2e')
  arc(ctx, 0, 0, 6, ink)
  ctx.restore()
}
function instruments(ctx: Canvas, ink: string, rpm: number, load: number, boost: number) {
  ctx.fillStyle = '#071021'
  ctx.fillRect(0, 0, 1320, 448)
  ctx.fillStyle = '#112339'
  ctx.fillRect(0, 0, 401, 53)
  ctx.fillRect(919, 0, 401, 53)
  crest(ctx, 32, 26, 22, '#101722', ink)
  text(ctx, 68, 38, 'TEKU 7', 29, INK, 'left')
  text(ctx, 390, 36, 'POWER RAGE', 24, ink, 'right')
  text(ctx, 950, 37, '2.8 TURBO', 29, DIM, 'left')
  text(ctx, 1293, 37, '6MT', 30, ink, 'right')
  scaleFace(ctx, 209, 223, 156, ink, 6, 0, 50, 1.1)
  text(ctx, 209, 296, '0', 55, INK)
  text(ctx, 209, 326, 'KM/H', 21, DIM)
  scaleFace(ctx, 660, 223, 216, ink, 9, rpm / LIMIT, 1, 8000 / LIMIT)
  text(ctx, 660, 313, String(rpm).padStart(4, '0'), 58, rpm >= 8100 ? NEEDLE : INK)
  text(ctx, 660, 347, 'R P M', 23, ink)
  scaleFace(ctx, 1111, 223, 156, ink, 5, boost, 20, 1.1)
  text(ctx, 1111, 296, Math.round(boost * 100) + '%', 45, INK)
  text(ctx, 1111, 326, 'BOOST', 21, DIM)
  text(ctx, 40, 417, 'GEAR', 27, DIM, 'left')
  text(ctx, 153, 418, 'N', 35, INK)
  text(
    ctx,
    228,
    416,
    rpm > 8200 ? 'LIMIT' : rpm > 980 ? 'ACTIVE' : 'IDLE',
    28,
    rpm > 8200 ? RED : ink,
    'left',
  )
  text(ctx, 934, 417, 'ACC', 28, DIM, 'left')
  for (let k = 0; k < 23; k++) {
    ctx.fillStyle = k < Math.round(load * 23) ? ink : '#31415a'
    ctx.fillRect(1027 + k * 11, 396, 8, 23)
  }
  for (let i = 0; i < 2; i++) {
    text(ctx, i === 0 ? 408 : 912, 137, i === 0 ? 'OIL' : 'H₂O', 22, DIM)
    text(ctx, i === 0 ? 408 : 912, 180, i === 0 ? '89°' : '81°', 31, INK)
    for (let k = 0; k < 7; k++) {
      ctx.fillStyle = k < 4 ? ink : '#33435d'
      ctx.fillRect(i === 0 ? 395 : 899, 302 - 14 * k, 26, 9)
    }
  }
}
function readout(parent: T.Object3D, m: T.Material, at: XYZ, w: number, h: number) {
  const obj = add(parent, 'Instrument glass', new T.PlaneGeometry(w, h), m, ...at)
  obj.rotation.y = PI / 2
  return obj
}
function dial(g: T.Group, m: T.Material, p: XYZ, r: number, w: number) {
  const ring = add(g, 'Turned bezel', new T.TorusGeometry(r, w, 8, 36), m, ...p)
  ring.rotation.y = PI / 2
}
function pattern() {
  const m = mat(0xf7f6fa, 0.28, 0.28)
  m.name = 'Teku • manual'
  m.map = tex(224, 224, (c) => {
    arc(c, 112, 112, 111, '#0e1522')
    arc(c, 112, 112, 108, INK, 5)
    c.fillStyle = INK
    c.fillRect(45, 108, 134, 7)
    for (let i = 0; i < 3; i++) {
      const x = 47 + 65 * i
      c.fillRect(x - 3, 69, 6, 84)
      text(c, x, 59, String(i * 2 + 1), 34, INK)
      text(c, x, 184, String(i * 2 + 2), 34, INK)
    }
  })
  m.alphaTest = 0.43
  return m
}
function steering(root: T.Group, f: FinishSet) {
  const g = group(root, 'Teku • tiller')
  g.position.set(-0.165, 0.608, DRIVER)
  g.rotation.z = 0.401
  stud(g, f.leather, [-0.216, 0, 0], 0.047, 0.43, 24)
  stud(g, f.alloy, [-0.108, 0, 0], 0.043, 0.124, 24)
  for (let i = 0; i < 6; i++) stud(g, f.dark, [-0.082 + 0.012 * i, 0, 0], 0.051, 0.009, 24)
  for (const direction of [-1, 1]) {
    const a = group(g, 'Switch pod')
    a.position.z = 0.104 * direction
    panel(a, f.carbon, [-0.012, 0.008, 0], [0.034, 0.058, 0.129], 0.011)
    panel(a, f.alloy, [0.001, 0.008, 0], [0.021, 0.051, 0.122], 0.008)
    panel(a, f.dark, [0.008, 0.007, 0], [0.02, 0.042, 0.115], 0.008)
    for (let j = 0; j < 2; j++) {
      const z = direction * (j === 0 ? -0.02 : 0.014)
      stud(a, f.alloy, [0.021, 0.007, z], 0.014, 0.009)
      stud(
        a,
        j === 0 ? (direction > 0 ? f.red : f.strap) : f.light,
        [0.028, 0.007, z],
        0.011,
        0.011,
      )
      if (j === 1) {
        panel(a, f.dark, [0.034, 0.007, z], [0.002, 0.002, 0.012], 0)
        if (direction < 0) panel(a, f.dark, [0.034, 0.007, z], [0.002, 0.012, 0.002], 0)
      }
    }
    panel(g, f.alloy, [0, -0.086, direction * 0.028], [0.024, 0.124, 0.018], 0.005).rotation.x =
      -direction * 0.15
    panel(
      g,
      f.dark,
      [0.012, -0.086, direction * 0.028],
      [0.005, 0.119, 0.011],
      0.002,
    ).rotation.x = -direction * 0.15
    // Wiper and turn-signal stalks.
    panel(
      g,
      f.leather,
      [-0.111, 0.043, 0.094 * direction],
      [0.017, 0.018, 0.134],
      0.006,
    ).rotation.x = -direction * 0.18
    panel(g, f.dark, [-0.093, 0.055, 0.174 * direction], [0.035, 0.034, 0.055], 0.011)
    panel(g, f.alloy, [-0.093, 0.055, 0.174 * direction], [0.036, 0.035, 0.005], 0.003)
  }
  const point = (t: number) =>
    V(0.016 * Math.sin(t) ** 2, Math.max(-0.137, 0.158 * Math.cos(t)), 0.163 * Math.sin(t))
  const contour = Array.from({ length: 64 }, (_, i) => point((i * TAU) / 64))
  trace(g, 'D-cut suede rim', f.leather, 0.0165, contour, 12, true, 80)
  for (const sign of [-1, 1]) {
    const strip = Array.from({ length: 15 }, (_, i) => point(sign * (0.89 + i * 0.098)))
    trace(g, 'Hand rest', f.suede, 0.021, strip, 12, false, 24)
    trace(
      g,
      'Stitching',
      f.strap,
      0.0018,
      strip.map((p) => p.clone().add(V(0.02, 0, -sign * 0.006))),
      6,
      false,
      28,
    )
    trace(
      g,
      'Thumb rest',
      f.leather,
      0.015,
      [
        V(0.007, 0.079, 0.139 * sign),
        V(0.018, 0.05, 0.126 * sign),
        V(0.017, 0.015, 0.134 * sign),
      ],
      10,
      false,
      12,
    )
  }
  add(
    g,
    'Direction index',
    new T.CylinderGeometry(0.0174, 0.0174, 0.021, 28),
    f.strap,
    0,
    0.158,
    0,
  ).rotation.x = PI / 2
  stud(g, f.dark, [0.006, 0, 0], 0.067, 0.041, 36)
  stud(g, f.alloy, [0.025, 0, 0], 0.063, 0.012, 36)
  stud(g, f.carbon, [0.033, 0, 0], 0.06, 0.014, 36)
  dial(g, f.chrome, [0.038, 0, 0], 0.043, 0.003)
  dial(g, f.light, [0.039, 0, 0], 0.041, 0.0017)
  readout(g, f.logo, [0.042, 0, 0], 0.075, 0.075)
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6
    stud(g, f.alloy, [0.042, 0.052 * Math.cos(a), 0.052 * Math.sin(a)], 0.004, 0.005, 6)
  }
}
function vent(parent: T.Group, f: FinishSet, p: XYZ, r: number) {
  const g = group(parent, 'Vent')
  g.position.set(...p)
  stud(g, f.dark, [-0.014, 0, 0], r, 0.043, 32)
  dial(g, f.alloy, [0.008, 0, 0], r, 0.005)
  dial(g, f.strap, [0.012, 0, 0], r * 0.874, 0.002)
  stud(g, f.seal, [0.009, 0, 0], r * 0.817, 0.008, 32)
  for (let i = -3; i <= 3; i++) {
    const y = r * 0.205 * i
    panel(g, f.dark, [0.016, y, 0], [0.007, 0.004, 2 * Math.sqrt((0.78 * r) ** 2 - y * y)], 0.001)
  }
  panel(g, f.alloy, [0.02, 0, 0], [0.012, 0.009, r * 0.678], 0.002)
}
function dashboard(root: T.Group, f: FinishSet) {
  panel(root, f.dark, [-0.627, 0.659, 0], [0.272, 0.359, 1.567], 0.057)
  panel(root, f.suede, [-0.62, 0.812, 0], [0.281, 0.073, 1.566], 0.03)
  panel(root, f.leather, [-0.572, 0.591, -0.437], [0.185, 0.178, 0.676], 0.026)
  panel(root, f.carbon, [-0.482, 0.744, -0.409], [0.057, 0.135, 0.633], 0.023)
  panel(root, f.alloy, [-0.475, 0.684, -0.429], [0.012, 0.009, 0.532], 0.003)
  panel(root, f.light, [-0.455, 0.709, -0.4], [0.004, 0.004, 0.437], 0.001)
  readout(root, f.embroidery, [-0.451, 0.755, -0.362], 0.155, 0.031)
  for (const z of [-0.708, 0.708]) vent(root, f, [-0.466, 0.749, z], 0.055)
  for (const sign of [-1, 1]) {
    const vent = group(root, 'Air diffuser')
    vent.position.set(-0.679, 0.848, 0.402 * sign)
    panel(vent, f.leather, [0, 0, 0], [0.048, 0.01, 0.324], 0.005)
    for (let j = -14; j <= 14; j++) {
      panel(vent, f.seal, [0, 0.005, j * 0.011], [0.033, 0.002, 0.006], 0)
    }
    panel(vent, f.alloy, [0.017, 0.006, 0], [0.002, 0.002, 0.295], 0)
  }
  const console = group(root, 'Driver instruments')
  console.position.set(-0.472, 0.755, DRIVER)
  console.rotation.z = 0.31
  panel(console, f.carbon, [-0.057, 0.003, 0], [0.11, 0.214, 0.522], 0.025)
  panel(console, f.alloy, [0.001, 0, 0], [0.021, 0.183, 0.491], 0.008)
  panel(console, f.seal, [0.01, 0, 0], [0.014, 0.175, 0.482], 0.005)
  const main = display('Teku • telemetry', 1320, 448)
  readout(console, main.m, [0.018, 0, 0], 0.469, 0.1591)
  panel(console, f.leather, [-0.023, 0.103, 0], [0.116, 0.022, 0.526], 0.011)
  panel(console, f.seal, [0.019, 0.094, 0], [0.017, 0.022, 0.284], 0.006)
  const leds = Array.from({ length: 15 }, (_, i) => {
    const m = mat(0x22212a, 0.064, 0.222)
    m.name = 'Shift ' + (i + 1)
    panel(console, m, [0.029, 0.094, (i - 7) * 0.0175], [0.005, 0.008, 0.013], 0.002)
    return m
  })
  for (const s of [-1, 1]) {
    for (const t of [-1, 1])
      stud(console, f.chrome, [0.02, s * 0.082, t * 0.238], 0.003, 0.002, 6)
  }
  const lower = group(root, 'Track dashboard')
  lower.position.set(-0.436, 0.632, 0)
  lower.rotation.z = 0.246
  lower.rotation.y = -0.096
  panel(lower, f.carbon, [-0.036, 0, 0], [0.134, 0.403, 0.288], 0.025)
  panel(lower, f.alloy, [0.027, 0.011, 0], [0.013, 0.181, 0.256], 0.006)
  panel(lower, f.seal, [0.035, 0.011, 0], [0.012, 0.174, 0.248], 0.005)
  const nav = display('Teku • track', 640, 424)
  readout(lower, nav.m, [0.042, 0.011, 0], 0.235, 0.156)
  for (const t of [-1, 1]) vent(lower, f, [0.03, 0.151, t * 0.075], 0.043)
  for (let k = 0; k < 3; k++) {
    const z = (k - 1) * 0.081
    stud(lower, f.alloy, [0.032, -0.121, z], 0.034, 0.027)
    stud(lower, k === 2 ? f.red : f.light, [0.047, -0.121, z], 0.029, 0.018)
    stud(lower, f.dark, [0.058, -0.121, z], 0.026, 0.014)
    panel(lower, k === 2 ? f.strap : f.light, [0.066, -0.105, z], [0.003, 0.012, 0.003], 0.001)
  }
  for (let k = 0; k < 3; k++) {
    const pedal = group(root, ['Clutch', 'Brake', 'Throttle'][k])
    pedal.position.set(k === 2 ? -0.659 : -0.641, 0.319, 0.407 + 0.115 * (1 - k))
    pedal.rotation.z = 0.218
    panel(pedal, f.dark, [-0.032, 0.133, 0], [0.033, 0.258, 0.031], 0.007)
    panel(pedal, f.alloy, [0, 0, 0], [0.037, 0.121, 0.074], 0.009)
    for (let j = -2; j <= 2; j++)
      panel(pedal, f.seal, [0.02, j * 0.021, 0], [0.007, 0.008, 0.068], 0.002)
  }
  return { main, nav, leds }
}

function tunnel(root: T.Group, f: FinishSet) {
  panel(root, f.leather, [0.143, 0.301, 0], [1.183, 0.249, 0.218], 0.039)
  panel(root, f.carbon, [0.042, 0.424, 0], [0.836, 0.044, 0.217], 0.016)
  for (const s of [-1, 1]) {
    panel(root, f.alloy, [0.023, 0.426, 0.107 * s], [0.762, 0.023, 0.008], 0.004)
    panel(root, f.light, [0.033, 0.412, 0.109 * s], [0.693, 0.004, 0.005], 0.002)
  }
  panel(root, f.suede, [0.391, 0.452, 0], [0.341, 0.089, 0.21], 0.039)
  const shift = group(root, '6MT • shifter')
  shift.position.set(-0.088, 0.449, 0.01)
  const boot = add(
    shift,
    'Shift gaiter',
    new T.CylinderGeometry(0.024, 0.067, 0.084, 18),
    f.leather,
    0,
    0.035,
    0,
  )
  boot.scale.x = 1.17
  for (let k = 0; k < 4; k++) {
    const r = 0.069 - 0.012 * k
    add(
      shift,
      'Gaiter fold',
      new T.CylinderGeometry(r, r + 0.004, 0.009, 24),
      k === 0 ? f.chrome : f.suede,
      0,
      0.006 + k * 0.019,
      0,
    ).scale.x = 1.17
  }
  add(shift, 'Shift lever', new T.CylinderGeometry(0.012, 0.016, 0.135, 24), f.alloy, 0, 0.129, 0)
  add(
    shift,
    'Reverse collar',
    new T.CylinderGeometry(0.021, 0.019, 0.025, 24),
    f.strap,
    0,
    0.14,
    0,
  )
  add(shift, 'Shift knob', new T.SphereGeometry(0.038, 24, 16), f.chrome, 0, 0.186, 0)
  const crown = group(shift, '6MT • shift pattern')
  crown.position.y = 0.186
  crown.rotation.z = 1.18
  stud(crown, f.alloy, [0.033, 0, 0], 0.028, 0.012, 28)
  readout(crown, pattern(), [0.0393, 0, 0], 0.052, 0.052)
  const brake = group(root, 'Handbrake')
  brake.position.set(0.196, 0.436, 0.08)
  brake.rotation.z = -0.316
  panel(brake, f.alloy, [-0.066, 0, 0], [0.155, 0.024, 0.024], 0.009)
  panel(brake, f.leather, [-0.165, 0, 0], [0.153, 0.034, 0.038], 0.014)
  panel(brake, f.chrome, [-0.246, 0, 0], [0.01, 0.018, 0.021], 0.004)
  for (let i = 0; i < 5; i++) {
    const z = 0.075 - i * 0.0375
    panel(root, f.alloy, [-0.276, 0.451, z], [0.059, 0.016, 0.035], 0.004)
    panel(root, f.seal, [-0.276, 0.458, z], [0.055, 0.016, 0.031], 0.004)
    panel(
      root,
      i === 0 ? f.red : i === 2 ? f.strap : f.light,
      [-0.293, 0.467, z],
      [0.01, 0.002, 0.021],
      0.001,
    )
  }
}
function audio(root: T.Group, f: FinishSet) {
  panel(root, f.carbon, [0.852, 0.467, 0], [0.302, 0.59, 1.417], 0.05)
  panel(root, f.dark, [0.857, 0.812, 0], [0.292, 0.174, 1.425], 0.031)
  for (const sign of [-1, 1]) {
    const g = group(root, 'Reference woofer')
    g.position.set(0.858, 0.894, sign * 0.378)
    g.rotation.z = PI / 2
    stud(g, f.seal, [0, 0, 0], 0.135, 0.035, 40)
    dial(g, f.chrome, [0.018, 0, 0], 0.124, 0.004)
    dial(g, f.light, [0.016, 0, 0], 0.116, 0.003)
    dial(g, f.suede, [0.02, 0, 0], 0.103, 0.009)
    stud(g, f.suede, [0.013, 0, 0], 0.094, 0.015, 40)
    stud(g, f.carbon, [0.02, 0, 0], 0.074, 0.009, 36)
    stud(g, f.alloy, [0.027, 0, 0], 0.049, 0.007, 36)
    readout(g, f.logo, [0.031, 0, 0], 0.092, 0.092)
    for (let j = 0; j < 8; j++)
      stud(
        g,
        f.alloy,
        [0.018, 0.129 * Math.cos((j * PI) / 4), 0.129 * Math.sin((j * PI) / 4)],
        0.005,
        0.005,
        8,
      )
  }
  panel(root, f.alloy, [0.867, 0.909, 0], [0.203, 0.022, 0.323], 0.008)
  for (let i = 0; i < 14; i++)
    panel(root, f.dark, [0.786 + 0.012 * i, 0.927, 0], [0.008, 0.018, 0.304], 0.002)
}
function setRoute(c: Canvas, tint: string) {
  c.fillStyle = '#061021'
  c.fillRect(0, 0, 640, 424)
  c.fillStyle = '#19283e'
  for (let i = 0; i < 17; i++) c.fillRect(i * 40, 0, 2, 424)
  for (let i = 0; i < 11; i++) c.fillRect(0, i * 40, 640, 2)
  c.fillStyle = '#162238'
  c.fillRect(0, 0, 640, 60)
  crest(c, 32, 29, 22, '#11172b', tint)
  text(c, 79, 42, 'TRACK', 32, INK, 'left')
  text(c, 612, 42, 'SECTOR 07', 32, tint, 'right')
  const course = new Path2D(
    'M 75 269 C 32 254 64 182 169 196 S 279 112 349 107 Q 435 103 473 217 Q 496 255 539 177 C 602 120 625 372 471 329 Q 344 229 306 276 L 233 333 Q 184 352 143 302 Z',
  )
  c.strokeStyle = '#040811'
  c.lineWidth = 24
  c.stroke(course)
  c.strokeStyle = tint
  c.lineWidth = 11
  c.stroke(course)
  arc(c, 473, 217, 26, INK, 5)
  arc(c, 473, 217, 17, INK)
}
export function createCore(body: T.Group, finish: Finish) {
  const root = group(body, 'Power Rage • cabin')
  const f = controls(finish)
  for (const s of [-1, 1]) {
    seat(root, f, s * DRIVER)
    panel(root, f.suede, [-0.449, 0.178, s * 0.426], [0.593, 0.012, 0.534], 0.005)
    for (let j = 0; j < 14; j++)
      panel(root, f.leather, [-0.703 + j * 0.037, 0.188, s * 0.426], [0.014, 0.01, 0.5], 0.004)
  }
  const { main, nav, leds } = dashboard(root, f)
  steering(root, f)
  audio(root, f)
  tunnel(root, f)
  let tint = THEME.plain,
    rpm = 900,
    load = 0,
    boost = 0
  function update() {
    instruments(main.c, tint, rpm, load, boost)
    main.map.needsUpdate = true
    leds.forEach((led, i) => {
      const n = 7 - Math.abs(i - 7)
      led.emissive.set(n >= 6 ? RED : n >= 4 ? '#ffb632' : tint)
      led.emissiveIntensity = rpm / LIMIT > (n + 1) / 8.66 ? 2.2 : 0.022
    })
  }
  function setStyle(style: Style) {
    tint = THEME[style]
    f.light.emissive.set(tint)
    f.light.emissiveIntensity = 0.72 + boost
    f.strap.color.set({ plain: '#f87312', pulse: '#e92a9e', carbon: '#ce2518' }[style])
    setRoute(nav.c, tint)
    nav.map.needsUpdate = true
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
    if (level === boost) return
    boost = clamp(level)
    f.light.emissiveIntensity = 0.72 + boost
    update()
  }
  setStyle('plain')
  return { setStyle, setRPM, setBoost }
}
