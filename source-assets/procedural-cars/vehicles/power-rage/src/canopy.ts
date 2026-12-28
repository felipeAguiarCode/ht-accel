import type * as T from 'three'
import {
  V,
  PI,
  spline,
  mix,
  smooth,
  clamp,
  mat,
  sweep,
  patch,
  oval,
  type Finish,
} from './geometry'
import { getCowl, getDeck } from './profile'
import { group, wordmark } from './surfaces'
import type { Style } from './car'
const START = -0.831,
  END = 1.504
// Heights and widths along the ridge of the greenhouse, before wrapping the glass.
const roofProfile = [
  [START, 0.924, 0.865, 0.116],
  [-0.705, 0.989, 0.824, 0.124],
  [-0.322, 1.211, 0.744, 0.101],
  [-0.087, 1.319, 0.697, 0.074],
  [0.12, 1.369, 0.67, 0.035],
  [0.348, 1.395, 0.665, 0],
  [0.585, 1.391, 0.674, -0.028],
  [0.812, 1.35, 0.705, -0.065],
  [1.12, 1.225, 0.778, -0.105],
  [1.411, 1.082, 0.846, -0.144],
  [END, 1.045, 0.865, -0.154],
]
function top(p: number, t: number) {
  const x = p + spline(roofProfile, p, 3) * t * t,
    z = spline(roofProfile, p, 2) * t
  const ends = smooth(START, -0.664, p) * smooth(END, 1.364, p)
  const y = spline(roofProfile, p) - (0.042 * t * t + 0.022 * t ** 8) * ends
  const trim = mix(
    getDeck(START + 0.116 * t * t, 0.865 * t).y - 0.924,
    getDeck(END - 0.154 * t * t, 0.865 * t).y - 1.045,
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
  const shell = group(body, 'Fastback • upper shell')
  const border = mat(0x070c19, 0.38, 0.23)
  const roof = paint.clone()
  roof.name = 'Roof enamel'
  glass.name = 'Cobalt'
  glass.metalness = 0.222
  glass.roughness = 0.154
  glass.clearcoat = 0.72
  glass.forceSinglePass = true
  const front = glass.clone(),
    back = glass.clone()
  front.name = 'Cobalt • windscreen'
  back.name = 'Cobalt • rear glass'
  const panes: T.Mesh[] = []
  const line = (g: T.Group, m: T.Material, r: number, fn: (t: number) => T.Vector3, n = 48) =>
    sweep(g, 'Rubber gasket', m, r, fn, n)
  function station(m: T.Material, p: number, q: number, a = -1, b = 1) {
    const piece = patch(
      shell,
      'Fastback',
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
      station(paint, p, q, dir * k, dir)
      line(shell, border, 0.013, (u) => top(mix(p, q, u), dir * k))
      line(shell, dark, 0.004, (u) => top(mix(p, q, u), dir * (k - 0.022)))
    }
    for (const end of [p, q]) line(shell, border, 0.012, (u) => top(end, mix(-k, k, u)))
  }
  station(paint, START, -0.798)
  glazing(front, -0.798, -0.048, 0.906)
  station(roof, -0.048, 0.758)
  glazing(back, 0.758, 1.462, 0.859)
  station(paint, 1.462, END)
  for (const p of [START, END]) {
    patch(
      shell,
      'Scuttle return',
      paint,
      8,
      56,
      (u, v) => {
        const a = top(p, 2 * v - 1)
        return getDeck(mix(p, a.x, u), a.z)
      },
      true,
    )
  }
  // Hot-wire defroster and third brake lamp under the rear glass.
  for (let j = 0; j < 10; j++)
    line(
      shell,
      dark,
      0.001,
      (u) => top(0.844 + j * 0.058, mix(-0.81, 0.81, u)).add(V(0, -0.012, 0)),
      32,
    )
  const brake = mat(0x9f0711, 0.37, 0.209)
  brake.emissive.setHex(0xd90009)
  brake.emissiveIntensity = 0.57
  line(shell, seal, 0.021, (u) => top(1.402, mix(-0.32, 0.32, u)).add(V(0, -0.036, 0)))
  line(shell, brake, 0.009, (u) => top(1.401, mix(-0.298, 0.298, u)).add(V(0, -0.014, 0)))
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
      d = END - 0.154,
      lo = -0.587,
      hi = 1.049
    const surface = (x: number, t: number) => {
      const p = getCowl(x, s)
      return p
        .lerp(edge(x, s), t)
        .add(V(0, 0, s * 0.016 * Math.sin(t * PI) * smooth(a, -0.42, x) * smooth(d, 1.121, x)))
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
      const lower = (0.026 + 0.006 * Math.sin(w * PI) + 0.022 * smooth(0.7, 1, w)) / h
      const upper = 1 - (0.049 + 0.027 * smooth(0.68, 1, w)) / h
      const r = Math.sqrt(Math.max(0, smooth(0, 0.044, w) * smooth(1, 0.913, w)))
      return surface(x, mix((lower + upper) * 0.5, mix(lower, upper, v), r))
    }
    section(shell, paint, a, lo, surface, 14)
    section(shell, paint, hi, d, surface, 19)
    // Upper channel belongs to the roof. Both lower seals follow their own doors.
    for (const [g, x1, x2, v] of [
      [shell, lo, hi, 1],
      [door, lo, 0.669, 0],
      [shell, 0.669, hi, 0],
    ] as const) {
      section(g, paint, x1, x2, (x, t) => surface(x, v).lerp(win(x, v), t), 80)
      line(g, border, 0.011, (u) => win(mix(x1, x2, u), v), 80)
      if (v === 0)
        line(g, chrome, 0.003, (u) => win(mix(x1, x2, u), 0).add(V(0, -0.011, 0.006 * s)))
    }
    // Frameless doors leave a narrow fixed triangular quarter light.
    for (const [x1, x2, m] of [
      [lo, 0.669, glass],
      [0.669, 0.724, border],
      [0.724, hi, glass],
    ] as const) {
      const item = section(x1 === lo ? door : shell, m, x1, x2, win, x1 === lo ? 64 : 32)
      item.renderOrder = 2
      if (x1 === lo) panes.push(item)
    }
    for (const x of [0.669, 0.724]) line(shell, border, 0.008, (v) => win(x, v), 12)
    line(shell, paint, 0.009, (u) => edge(mix(a, d, u), s), 68)
    line(shell, dark, 0.018, (u) => edge(mix(a, d, u), s).add(V(0, -0.021, -s * 0.024)), 68)
    // Wrap the A pillar into a dark lining, including the inner windshield rail.
    line(shell, seal, 0.029, (u) =>
      top(mix(START, -0.048, u), s * 0.955).add(V(0, -0.022, -s * 0.011)),
    )
    line(shell, seal, 0.021, (u) =>
      top(mix(0.758, END, u), s * 0.901).add(V(0, -0.024, -s * 0.015)),
    )
    line(door, dark, 0.008, (u) => win(mix(lo, 0.667, u), 0).add(V(0, -0.022, 0)))

    // Interior trim panels at both ends of the door aperture.
    for (const [frontX, backX] of [
      [a, lo],
      [hi, d],
    ]) {
      section(
        shell,
        dark,
        frontX,
        backX,
        (x, v) => surface(x, v).add(V(0, -0.01, -s * 0.018)),
        12,
      )
    }
  }
  patch(shell, 'Headlining', dark, 28, 24, (u, v) =>
    top(mix(-0.047, 0.755, u), mix(-0.99, 0.99, v)).add(V(0, -0.018, 0)),
  )
  line(shell, dark, 0.013, (u) => V(-0.108, 1.268 - 0.125 * u, 0), 6)
  oval(shell, 'Rear view mirror', seal, V(-0.106, 1.163, 0), 0.026, 0.05, 0.154)
  oval(shell, 'Reflector', chrome, V(-0.088, 1.163, 0), 0.013, 0.044, 0.145)
  function setStyle(mode: Style) {
    const pulse = mode === 'pulse',
      carbon = mode === 'carbon'
    for (const m of [glass, front, back]) {
      m.color.setHex(pulse ? 0x382861 : carbon ? 0x131519 : 0x0b36bb)
      m.opacity = (m === front ? 0.649 : m === glass ? 0.724 : 0.78) + (carbon ? 0.036 : 0)
      m.emissive.copy(m.color)
      m.emissiveIntensity = carbon ? 0.018 : 0.096
    }
    roof.color.setHex(carbon ? 0x242633 : paint.color.getHex())
    roof.metalness = carbon ? 0.52 : paint.metalness
  }
  return {
    setStyle,
    setScreen: (on: boolean) => {
      for (const p of panes) p.visible = on
    },
  }
}
