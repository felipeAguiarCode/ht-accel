import type * as T from 'three'
import { V, PI, spline, mix, smooth, clamp, mat, sweep, patch, oval, type Finish } from './geometry'
import { getCowl, getDeck } from './profile'
import { group, wordmark } from './surfaces'
import type { Style } from './car'
const START = -0.831,
  END = 0.863
// Short cab, steep trailing spine and curved wraparound windscreen.
const roofProfile = [
  [START, 0.924, 0.865, 0.116],
  [-0.662, 0.998, 0.846, 0.137],
  [-0.408, 1.163, 0.787, 0.157],
  [-0.228, 1.275, 0.732, 0.156],
  [-0.078, 1.337, 0.693, 0.138],
  [0.12, 1.378, 0.678, 0.094],
  [0.364, 1.391, 0.672, 0.051],
  [0.554, 1.377, 0.663, 0.022],
  [0.702, 1.343, 0.675, 0.01],
  [0.782, 1.283, 0.733, 0.003],
  [0.84, 1.132, 0.826, 0],
  [END, 1.023, 0.865, 0],
]
function top(p: number, t: number) {
  const x = p + spline(roofProfile, p, 3) * t * t,
    z = spline(roofProfile, p, 2) * t
  const ends = smooth(START, -0.664, p) * smooth(END, 0.785, p)
  const y = spline(roofProfile, p) - (0.042 * t * t + 0.022 * t ** 8) * ends
  const trim = mix(
    getDeck(START + 0.116 * t * t, 0.865 * t).y - 0.924,
    getDeck(END, 0.865 * t).y - 1.023,
    smooth(0.43, 0.96, p),
  )
  return V(x, y + trim * (1 - ends), z)
}
function edge(x: number, s: number) {
  let p = x
  for (let j = 0; j < 7; j++) p = clamp(x - spline(roofProfile, p, 3), START, END)
  return top(p, s)
}
export function createCanopy(body: T.Group, doors: T.Group[], f: Finish) {
  const { glass, paint, dark, seal, chrome } = f
  const shell = group(body, 'Canopy • upper shell')
  const border = mat(0x070c19, 0.38, 0.23)
  const roof = paint.clone()
  roof.name = 'Roof enamel'
  glass.name = 'Canopy glass'
  glass.metalness = 0.222
  glass.roughness = 0.154
  glass.clearcoat = 0.72
  glass.forceSinglePass = true
  const front = glass.clone(),
    back = glass.clone()
  front.name = 'Canopy glass • windscreen'
  back.name = 'Canopy glass • rear glass'
  const panes: T.Mesh[] = []
  const line = (g: T.Group, m: T.Material, r: number, fn: (t: number) => T.Vector3, n = 48) =>
    sweep(g, 'Rubber gasket', m, r, fn, n)
  function station(m: T.Material, p: number, q: number, a = -1, b = 1) {
    const piece = patch(
      shell,
      'Canopy',
      m,
      Math.max(4, Math.ceil((q - p) * 42)),
      Math.max(4, Math.ceil((b - a) * 32)),
      (u, v) => top(mix(p, q, u), mix(a, b, v)),
      true,
    )
    if (m.transparent) piece.renderOrder = 3
  }
  function glazing(m: T.Material, p: number, q: number, k: number) {
    station(m, p, q, -k, k)
    for (const dir of [-1, 1]) {
      station(border, p, q, dir * k, dir)
      line(shell, border, 0.013, (u) => top(mix(p, q, u), dir * k))
      line(shell, dark, 0.004, (u) => top(mix(p, q, u), dir * (k - 0.022)))
    }
    for (const end of [p, q]) line(shell, border, 0.012, (u) => top(end, mix(-k, k, u)))
  }
  station(paint, START, -0.808)
  glazing(front, -0.808, -0.053, 0.971)
  station(roof, -0.053, 0.712)
  glazing(back, 0.712, 0.834, 0.708)
  station(paint, 0.834, END)
  patch(
    shell,
    'Scuttle return',
    paint,
    11,
    60,
    (u, v) => {
      const a = top(START, 2 * v - 1)
      return getDeck(mix(START, a.x, u), a.z)
    },
    true,
  )
  for (let j = 0; j < 4; j++)
    line(
      shell,
      dark,
      0.001,
      (u) => top(0.756 + j * 0.022, mix(-0.67, 0.67, u)).add(V(-0.008, 0, 0)),
      35,
    )
  const brake = mat(0x8a0711, 0.37, 0.2)
  brake.emissive.setHex(0xfe101f)
  brake.emissiveIntensity = 0.39
  line(shell, seal, 0.019, (u) => top(0.723, mix(-0.39, 0.39, u)))
  line(shell, brake, 0.009, (u) => top(0.723, mix(-0.376, 0.376, u)).add(V(0.017, 0.008, 0)))
  for (const s of [-1, 1]) {
    line(shell, border, 0.006, (u) =>
      top(mix(-0.05, 0.71, u), s * (0.946 - 0.041 * Math.sin(u * PI))),
    )
    line(shell, paint, 0.009, (u) =>
      top(mix(-0.047, 0.71, u), s * (0.972 - 0.04 * Math.sin(u * PI))),
    )
  }
  // Embossed, low-profile wiper arms.
  for (const d of [-1, 1]) {
    line(shell, seal, 0.007, (u) =>
      top(-0.758 + 0.044 * Math.sin(u * PI) + 0.026 * u, -0.81 + (d + 1) * 0.37 + 0.82 * u).add(
        V(0, 0.012, 0),
      ),
    )
    line(shell, dark, 0.009, (u) =>
      top(-0.798 + 0.088 * u, -0.118 + (d - 1) * 0.35 + 0.411 * u).add(V(0, 0.019, 0)),
    )
  }
  const brand = wordmark('Glass • Teku', 'T E K U', '#d4eeff')
  patch(shell, 'Windshield signature', brand, 24, 6, (u, v) =>
    top(-0.176 + 0.093 * v, -0.264 + 0.528 * u).add(V(0, 0.006, 0)),
  )
  for (const [index, s] of [-1, 1].entries()) {
    const door = doors[index]
    const a = START + 0.116,
      d = END,
      lo = -0.569,
      hi = 0.8
    const surface = (x: number, t: number) => {
      const p = getCowl(x, s)
      return p
        .lerp(edge(x, s), t)
        .add(V(0, 0, s * 0.016 * Math.sin(t * PI) * smooth(a, -0.42, x) * smooth(d, 0.751, x)))
    }
    function section(
      g: T.Group,
      m: T.Material,
      x1: number,
      x2: number,
      fn: (x: number, v: number) => T.Vector3,
      n = 40,
    ) {
      return patch(g, 'Side light', m, n, 9, (u, v) => fn(mix(x1, x2, u), v), s < 0)
    }
    const win = (x: number, v: number) => {
      const h = Math.max(0.09, edge(x, s).y - getCowl(x, s).y)
      const w = (x - lo) / (hi - lo)
      const lower = (0.013 + 0.006 * Math.sin(w * PI) + 0.022 * smooth(0.7, 1, w)) / h
      const upper = 1 - (0.018 + 0.061 * smooth(0.68, 1, w)) / h
      const r = Math.sqrt(Math.max(0, smooth(0, 0.044, w) * smooth(1, 0.913, w)))
      return surface(x, mix((lower + upper) * 0.5, mix(lower, upper, v), r))
    }
    section(shell, border, a, lo, surface, 14)
    section(shell, paint, hi, d, surface, 19)
    // Upper channel belongs to the roof. Both lower seals follow their own doors.
    for (const [g, x1, x2, v] of [
      [shell, lo, hi, 1],
      [door, lo, 0.696, 0],
      [shell, 0.696, hi, 0],
    ] as const) {
      section(g, border, x1, x2, (x, t) => surface(x, v).lerp(win(x, v), t), 80)
      line(g, border, 0.011, (u) => win(mix(x1, x2, u), v), 80)
      if (v === 0)
        line(g, chrome, 0.003, (u) => win(mix(x1, x2, u), 0).add(V(0, -0.011, 0.006 * s)))
    }
    // Frameless doors leave a narrow fixed triangular quarter light.
    for (const [x1, x2, m] of [
      [lo, 0.696, glass],
      [0.696, 0.72, border],
      [0.72, hi, glass],
    ] as const) {
      const item = section(x1 === lo ? door : shell, m, x1, x2, win, x1 === lo ? 64 : 32)
      item.renderOrder = 2
      if (x1 === lo) panes.push(item)
    }
    for (const x of [0.696, 0.72]) line(shell, border, 0.008, (v) => win(x, v), 12)
    line(shell, paint, 0.009, (u) => edge(mix(a, d, u), s), 68)
    line(shell, dark, 0.018, (u) => edge(mix(a, d, u), s).add(V(0, -0.021, -s * 0.024)), 68)
    // Wrap the A pillar into a dark lining, including the inner windshield rail.
    line(shell, seal, 0.016, (u) =>
      top(mix(START, -0.048, u), s * 0.981).add(V(0, -0.022, -s * 0.011)),
    )
    line(shell, seal, 0.021, (u) =>
      top(mix(0.707, END, u), s * 0.901).add(V(0, -0.024, -s * 0.015)),
    )
    line(door, dark, 0.008, (u) => win(mix(lo, 0.667, u), 0).add(V(0, -0.022, 0)))

    // Interior trim panels at both ends of the door aperture.
    for (const [frontX, backX] of [
      [a, lo],
      [hi, d],
    ]) {
      section(shell, dark, frontX, backX, (x, v) => surface(x, v).add(V(0, -0.01, -s * 0.018)), 12)
    }
  }
  patch(shell, 'Headlining', dark, 28, 24, (u, v) =>
    top(mix(-0.047, 0.709, u), mix(-0.99, 0.99, v)).add(V(0, -0.018, 0)),
  )
  line(shell, dark, 0.013, (u) => V(-0.108, 1.268 - 0.125 * u, 0), 6)
  oval(shell, 'Rear view mirror', seal, V(-0.106, 1.163, 0), 0.026, 0.05, 0.154)
  oval(shell, 'Reflector', chrome, V(-0.088, 1.163, 0), 0.013, 0.044, 0.145)
  function setStyle(mode: Style) {
    const team = mode === 'team',
      carbon = mode === 'sakura'
    for (const m of [glass, front, back]) {
      m.color.setHex(team ? 0x085590 : carbon ? 0x39143f : 0xe56b09)
      m.opacity = (m === front ? 0.602 : m === glass ? 0.638 : 0.69) + (carbon ? 0.065 : 0)
      m.emissive.copy(m.color)
      m.emissiveIntensity = carbon ? 0.018 : 0.111
    }
    roof.color.setHex(mode === 'plain' ? 0x101b30 : paint.color.getHex())
    roof.metalness = carbon ? 0.54 : paint.metalness
  }
  return {
    setStyle,
    setScreen: (on: boolean) => {
      for (const p of panes) p.visible = on
    },
  }
}
