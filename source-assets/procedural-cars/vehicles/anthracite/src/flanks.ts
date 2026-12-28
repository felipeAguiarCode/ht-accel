import * as T from 'three'
import { patch, sweep, mat, V, mix, spline, smooth, bell, PI, Finish } from './geometry'
import { group, facets, Field } from './surfaces'
import { getDeck, FRONT, REAR, L, R, WHEELS } from './profile'
import { sideDecal, getBadge } from './graphics'
import type { Style } from './car'

// Curved lower edge of the upper blade and the line where the rocker
// turns back toward the recessed circuit panel.
const CUT = [
  [L, 0.673, 0.371, 1.049, 1.041],
  [-1.08, 0.681, 0.39, 1.018, 0.966],
  [-0.42, 0.803, 0.439, 0.845, 0.853],
  [0.122, 0.91, 0.489, 0.748, 0.808],
  [0.431, 0.978, 0.514, 0.743, 0.82],
  [0.531, 0.988, 0.524, 0.756, 0.833],
  [0.668, 0.938, 0.531, 0.798, 0.858],
  [0.941, 0.78, 0.546, 0.903, 0.914],
  [1.13, 0.668, 0.565, 0.989, 0.989],
  [1.227, 0.632, 0.586, 1.027, 1.045],
  [R, 0.658, 0.604, 1.085, 1.107],
]
export function buildFlanks(body: T.Group, f: Finish) {
  const glow = mat(0xffffff, 0.35, 0.18)
  glow.name = 'Sill position lights'
  const shield = getBadge()
  const veil = group(body, 'Veil • side kit', true),
    solar = group(body, 'Solar • sill blades', true)
  const marks = { plain: sideDecal('plain'), veil: sideDecal('veil'), solar: sideDecal('solar') }
  const opposite = {
    plain: sideDecal('plain', true),
    veil: sideDecal('veil', true),
    solar: sideDecal('solar', true),
  }
  const labels: T.Mesh[] = []
  const insert = f.chrome.clone()
  insert.name = 'Vapor polished side flutes'
  const blade = mat(0x272431, 0.65, 0.26)
  for (const s of [1, -1]) {
    const edge = (x: number) => getDeck(x, 1, s)
    const lip = (x: number) => edge(x).add(V(0.002, -0.047, -0.005 * s))
    const strip = (
      name: string,
      m: T.Material,
      a: number,
      b: number,
      shape: (x: number, v: number) => T.Vector3,
      n = 56,
      k = 6,
    ) => patch(body, name, m, n, k, (u, v) => shape(mix(a, b, u), v), s > 0)
    strip(
      'Upper blade • rolled edge',
      f.paint,
      FRONT,
      REAR,
      (x, t) =>
        edge(x)
          .lerp(lip(x), t)
          .add(V(0, 0, s * 0.009 * Math.sin(t * PI))),
      154,
      5,
    )
    // Wheel openings are concentric with each casing. The hem folds back
    // over a separate dark liner so the tires can be seen in profile.
    for (const [j, { x: cx, r, d }] of WHEELS.entries()) {
      const p = (a: number, offset: number) =>
        V(
          cx - (d + offset) * Math.cos(a),
          r + (d + offset) * Math.sin(a),
          s * ((j ? 1.127 : 1.114) + 0.01 * Math.sin(a)),
        )
      patch(
        body,
        'Radial fender',
        f.paint,
        54,
        8,
        (u, v) => {
          const base = p(PI * u, 0),
            top = lip(base.x)
          return top
            .lerp(base, v)
            .add(V(0, 0, s * (0.016 * Math.sin(v * PI) - 0.008 * Math.sin(PI * v * 2))))
        },
        s > 0,
      )
      patch(
        body,
        'Arch • inner lip',
        f.paint,
        54,
        4,
        (u, v) => p(PI * u, -0.011 * v).add(V(0, 0, -s * 0.027 * v * v)),
        s > 0,
      )
      patch(
        body,
        'Felt well lining',
        f.seal,
        54,
        2,
        (u, v) => p(PI * u, -0.012).setZ(s * mix(j ? 1.102 : 1.09, 0.655, v)),
        s > 0,
      )
      patch(body, 'Wheelhouse', f.dark, 46, 3, (u, v) =>
        V(cx - d * v * Math.cos(u * PI), r + d * v * Math.sin(u * PI), s * 0.676),
      )
      for (const direction of [-1, 1]) {
        const bx = cx + direction * d
        const at = (t: number) =>
          p(direction === 1 ? PI : 0, 0).lerp(V(bx, 0.153, s * (j ? 1.08 : 1.05)), t)
        patch(body, 'Recess • wheelhouse', f.dark, 7, 3, (u, v) => {
          const origin = at(u)
          return origin.lerp(V(origin.x, origin.y, 0.66 * s), v)
        })
      }
      const x0 = j ? cx + d : FRONT,
        x1 = j ? REAR : cx - d
      const corner = (x: number, v: number) => {
        const a = smooth(j ? x0 : x1, j ? x1 : x0, x)
        const z = mix(j ? 1.127 : 1.114, j ? 1.025 : 1.006, a)
        const y = mix(r, j ? 0.53 : 0.45, a)
        const start = lip(x),
          mid = V(x + (start.x - x) * 0.84, y, z * s),
          bottom = V(
            x + (start.x - x) * 0.7,
            mix(0.153, 0.165, a),
            s * mix(j ? 1.08 : 1.05, j ? 1.025 : 0.992, a),
          )
        return (v < 0.5 ? start.lerp(mid, v * 2) : mid.lerp(bottom, 2 * v - 1)).add(
          V(0, 0, s * 0.008 * Math.sin(2 * PI * v)),
        )
      }
      strip('Fender corner', f.paint, x0, x1, corner, 14, 12)
    }
    // The reveal follows both contours of each stamped arch.
    // Close the narrow crevice between the arch and the undercut panel.
    for (const x of [L, R]) {
      const front = x === L,
        y = front ? 0.407 : 0.471
      const higher = lip(x)
      const out = V(x, y, s * (front ? 1.114 : 1.127))
      const bottom = V(x, 0.153, s * (front ? 1.05 : 1.08))
      const guide = (v: number) =>
        higher
          .clone()
          .lerp(out, v)
          .add(V(0, 0, s * (0.016 * Math.sin(PI * v) - 0.008 * Math.sin(PI * v * 2))))
      patch(body, 'Arch • reveal', f.paint, 26, 4, (u, v) => {
        const p = u < 0.5 ? guide(u * 2) : out.clone().lerp(bottom, u * 2 - 1)
        return p.lerp(V(x + (front ? 0.021 : -0.021), p.y, s * (Math.abs(p.z) - 0.165)), v)
      })
    }
    const line = (x: number, i = 1) => spline(CUT, x, i)
    const endBlend = (x: number) => 1 - smooth(L, L + 0.12, x) + smooth(R - 0.145, R, x)
    const zW = (x: number, y: number) => {
      const front = x < 0,
        r = front ? 0.407 : 0.471,
        w = front ? 1.114 : 1.127
      const start = lip(front ? L : R)
      if (y < r) return mix(front ? 1.05 : 1.08, w, (y - 0.153) / (r - 0.153))
      const t = (start.y - y) / (start.y - r)
      return (
        mix(Math.abs(start.z), w, t) + 0.016 * Math.sin(PI * t) - 0.008 * Math.sin(PI * t * 2)
      )
    }
    const blendEdge = (p: T.Vector3) => {
      const t = endBlend(p.x)
      if (t > 0) p.z = mix(p.z, s * zW(p.x, p.y), t)
      return p
    }

    const yt = (x: number) => line(x)
    const yb = (x: number) => line(x, 2)
    const outer = (x: number) => V(x, yt(x), s * mix(line(x, 3), zW(x, yt(x)), endBlend(x)))
    const inner = (x: number, t: number, dz = 0) => {
      const inset = (1 - endBlend(x)) * (0.071 + 0.036 * Math.sin(t * PI))
      const y = mix(yb(x), yt(x) - 0.014, t)
      const z = mix(line(x, 4), line(x, 3), t) - inset + dz
      return V(x, y, s * mix(z, zW(x, y), endBlend(x)))
    }
    strip(
      'Side • flying shoulder',
      f.paint,
      L,
      R,
      (x, v) =>
        blendEdge(
          lip(x)
            .lerp(outer(x), v)
            .add(V(0, 0.009 * Math.sin(PI * v), s * 0.024 * Math.sin(PI * v))),
        ),
      80,
      7,
    )
    strip('Blade return', f.paint, L, R, (x, v) => outer(x).lerp(inner(x, 1), v), 80, 4)
    strip('Inset panel', f.paint, L, R, (x, v) => inner(x, v), 90, 14)
    const band: Field = (u, v) => {
      const x = mix(-1.164, 1.003 - 0.592 * v, u)
      return inner(x, 0.076 + v * 0.806, 0.004)
    }
    const graphics = group(body, 'Silencerz electronic traces', true)
    labels.push(patch(graphics, 'Circuit inlay', marks.plain, 81, 11, band, s < 0))
    // The intake snakes along the rear diagonal of the carved panel.
    const inlet = (u: number, v: number) => {
      const x = mix(0.428, 1.188, u)
      const a = Math.pow(Math.max(0, Math.sin(PI * u)), 0.58)
      return inner(x, 0.939 - (0.031 + 0.48 * v) * a, 0.007).add(V(0, 0, s * 0.004))
    }
    patch(body, 'Brake scoop lip', insert, 48, 7, inlet)
    patch(body, 'Brake scoop', f.seal, 44, 8, (u, v) =>
      inlet(0.032 + 0.943 * u, 0.086 + 0.797 * v).add(V(0, 0, s * 0.005)),
    )
    for (let j = 0; j < 8; j++)
      sweep(
        body,
        'Intake ribs',
        blade,
        0.005,
        (t) => inlet(0.24 + 0.082 * j, 0.145 + 0.68 * t).add(V(0, 0, s * 0.01)),
        7,
      )
    sweep(
      body,
      'LED • brake duct',
      glow,
      0.004,
      (t) => inlet(0.134 + 0.618 * t, 0.167).add(V(0, 0, s * 0.012)),
      36,
    )
    // Recessed badge, mapped through the same side profile as the traces.
    patch(
      body,
      'Silencerz seal',
      shield,
      16,
      12,
      (u, v) => {
        const x = -1.048 + (u - 0.5) * 0.166
        return inner(x, (0.552 + (v - 0.5) * 0.166 - yb(x)) / (yt(x) - 0.014 - yb(x)), 0.013)
      },
      s < 0,
    )
    const sill = (x: number) =>
      blendEdge(
        V(
          x,
          0.298 + 0.039 * bell(x, 0.499, 0.89) + 0.104 * smooth(0.465, R, x),
          s * (1.024 + 0.036 * bell(x, L, 0.31) + 0.069 * smooth(0.02, R, x)),
        ),
      )
    strip(
      'Rocker • crease',
      f.paint,
      L,
      R,
      (x, v) =>
        inner(x, 0)
          .lerp(sill(x), v)
          .add(V(0, -0.016 * Math.sin(PI * v), 0)),
      82,
      7,
    )
    const floor = (x: number) =>
      blendEdge(
        V(
          x,
          0.152 + 0.057 * smooth(-1.079, -0.882, x) * (1 - smooth(0.322, 0.74, x)),
          s * (1.05 - 0.079 * bell(x, 0, 0.863) + 0.034 * smooth(0.22, R, x)),
        ),
      )
    strip(
      'Rocker • sill',
      f.paint,
      L,
      R,
      (x, v) =>
        sill(x)
          .lerp(floor(x), v)
          .add(V(0, 0, s * 0.011 * Math.sin(PI * v) * (1 - endBlend(x)))),
      82,
      7,
    )
    strip('Rocker • undercut', f.carbon, L, R, (x, t) => floor(x).lerp(V(x, 0.141, s * 0.616), t))
    sweep(
      body,
      'Lower LED',
      glow,
      0.005,
      (t) => floor(mix(-1.217, 1.279, t)).add(V(0, 0.013, s * 0.012)),
      49,
    )
    const skirt = (v: number, t: number) => {
      const x = mix(0.324 + v * 0.902, 1.292 - 0.031 * v, t)
      return V(
        x,
        0.15 + v * 0.272,
        s * (1.107 - 0.018 * bell(x, 0.36, 0.232) + 0.016 * Math.sin(PI * t)),
      )
    }
    patch(body, 'Chrome wedge • base', f.dark, 36, 12, skirt)
    patch(body, 'Chrome wedge', insert, 35, 13, (u, v) =>
      skirt(0.055 + v * 0.868, 0.055 + u * 0.882).add(
        V(0, 0, s * (0.006 + 0.022 * Math.sin(PI * v))),
      ),
    )
    patch(body, 'Chrome wedge • backing', insert, 22, 4, (u, v) =>
      skirt(u, 0).add(V(0, 0, -s * v * 0.192)),
    )
    for (const a of [1])
      patch(body, 'Chrome wedge • end', insert, 16, 4, (u, v) =>
        skirt(u, a).add(V(0, 0, -s * 0.171 * v)),
      )
    patch(body, 'Chrome wedge • return', insert, 17, 3, (u, v) =>
      skirt(0, u).add(V(0, 0, -s * 0.26 * v)),
    )
    const skirts = (kit: T.Group, w: number) => {
      const p = facets(kit, s)
      p.panel(
        f.carbon,
        [
          [L, 0.148, 1.012],
          [L + 0.23, 0.126, w],
          [0.928, 0.126, w],
          [R, 0.165, 1.114],
          [R, 0.127, 0.773],
          [L, 0.126, 0.75],
        ],
        0.007,
      )
      p.panel(
        f.accent,
        [
          [L + 0.23, 0.126, w],
          [0.928, 0.126, w],
          [0.998, 0.144, w],
          [L + 0.247, 0.145, w],
        ],
        0.002,
      )
    }
    skirts(veil, 1.137)
    skirts(solar, 1.193)
    for (let i = 0; i < 3; i++) {
      const x = 0.78 + i * 0.161
      facets(solar, s).panel(
        f.carbon,
        [
          [x, 0.143, 1.14],
          [x + 0.132, 0.248, 1.173],
          [x + 0.173, 0.143, 1.179],
        ],
        0.005,
      )
    }
    for (let i = 0; i < 4; i++) {
      const x0 = -1.14 + i * 0.129
      sweep(
        veil,
        'Veil • vent',
        f.accent,
        0.008,
        (t) => sill(x0 + 0.07 * t).add(V(0, -0.008 - 0.065 * t, 0.009 * s)),
        8,
      )
    }
  }
  let style: Style = 'plain',
    on = true
  const show = () => {
    veil.visible = on && style === 'veil'
    solar.visible = on && style === 'solar'
  }
  return {
    setStyle(mode: Style) {
      style = mode
      show()
      labels.forEach((a, i) => (a.material = (i === 0 ? marks : opposite)[mode]))
      glow.color.copy(f.orange.color)
      glow.emissive.copy(glow.color)
      insert.color.setHex(style === 'plain' ? 0xdce1ee : style === 'veil' ? 0x525c65 : 0x161820)
    },
    setKit(value: boolean) {
      on = value
      show()
    },
    setBoost(k: number) {
      glow.emissiveIntensity = 0.3 + 2 * k
    },
  }
}
