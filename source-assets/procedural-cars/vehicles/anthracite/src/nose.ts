import * as T from 'three'
import { patch, sweep, mat, V, mix, smooth, PI, Finish } from './geometry'
import { group, facets } from './surfaces'
import { getNose, getDeck, getTint, FRONT } from './profile'
import { getBadge } from './graphics'
import type { Style } from './car'

function shape(z: number, y: number) {
  const bevel = 0.025 * (1 - smooth(0.158, 0.257, y)) + 0.011 * (1 - smooth(0.49, 0.571, y))
  return V(getNose(z) + bevel, y, z)
}
export function createNose(body: T.Group, f: Finish) {
  const veil = group(body, 'Veil • front air knife', true),
    solar = group(body, 'Solar • attack splitter', true)
  const bezel = mat(0x303347, 0.74, 0.212),
    projector = mat(0x878da3, 0.74, 0.11)
  const low = mat(0xeaf6ff, 0.276, 0.117),
    high = mat(0xdbecff, 0.215, 0.127),
    parking = mat(0xac7aff, 0.34, 0.146)
  low.name = 'HID arrays'
  high.name = 'High beams'
  parking.name = 'Daylight bands'
  const shade = mat(0x0b0811, 0.17, 0.264)
  const glass = f.glass.clone()
  glass.color.setHex(0x8695ab)
  glass.opacity = 0.213
  glass.roughness = 0.102
  glass.name = 'Headlamp glass'
  const crystal = mat(0x670e98, 0.341, 0.17)
  crystal.name = 'Front • prism'
  const emblem = getBadge()
  // The low nose is split by the tapering tip of the glazed spine.
  for (const s of [1, -1]) {
    const edge = (y: number) => 0.096 + 0.063 * smooth(0.289, 0.728, y)
    const y0 = (z: number) => 0.143 + 0.057 * (1 - smooth(0.062, 0.238, z))
    const face = (z: number, y: number, offset = 0) =>
      shape(z, y)
        .add(V(-offset, 0, 0))
        .multiply(V(1, 1, s))
    const point = (u: number, v: number) => {
      const y = mix(0.15, 0.683, v)
      const z = mix(edge(y), 1.013 - 0.018 * (1 - v), u)
      return face(z, mix(y0(z), getDeck(FRONT, u, 1).y - 0.042, v))
    }
    patch(body, 'Nose • point', f.paint, 48, 19, point, s > 0)
    patch(body, 'Nose • rollover', f.paint, 46, 7, (u, v) =>
      point(u, 1)
        .lerp(getDeck(FRONT, u, s), v)
        .add(V(-0.012 * Math.sin(v * PI), 0, 0)),
    )
    patch(body, 'Nose • corner return', f.paint, 18, 9, (u, v) => {
      const p = point(1, u),
        q = getDeck(FRONT, 1, s)
      const start = V(FRONT + (q.x - FRONT) * 0.7, 0.165, s * 0.992)
      const middle = V(FRONT + (q.x - FRONT) * 0.84, 0.45, s * 1.006)
      const end = q.add(V(0.002, -0.047, -0.005 * s))
      const far = (u < 0.5 ? start.lerp(middle, u * 2) : middle.lerp(end, 2 * u - 1)).add(
        V(0, 0, s * 0.008 * Math.sin(2 * PI * u)),
      )
      return p.lerp(far, v).add(V(-0.007 * Math.sin(v * PI), 0, s * 0.007 * Math.sin(v * PI)))
    })
    patch(body, 'Front undertray', f.carbon, 33, 3, (u, v) =>
      point(u, 0).lerp(V(-2.114, 0.135, s * mix(0.089, 1.049, u)), v),
    )
    patch(body, 'Divided keel', f.paint, 14, 4, (u, v) =>
      face(edge(0.196 + v * 0.102) * u, mix(0.197, 0.298, v), -0.006),
    )
    patch(body, 'Violet keel', crystal, 19, 12, (u, v) => {
      const y = mix(0.293, getTint(FRONT, u).y, v)
      return face(
        u * (0.096 + 0.063 * smooth(0.289, 0.733, y)),
        y,
        0.003 + 0.009 * Math.sin(PI * v) * (1 - u),
      )
    })
    patch(body, 'Prism lip', crystal, 19, 3, (u, v) => {
      const p = getTint(FRONT, u)
      return p.lerp(face(0.159 * u, p.y, 0.003), v)
    })
    sweep(body, 'Central seal', f.seal, 0.008, (t) => point(0, t), 26)
    sweep(body, 'Prism backlight', parking, 0.004, (t) => face(0.092 * t, 0.306, 0.005), 15)
    // Projector slots follow the arc of the nose, each with a lens and a light guide.
    function slot(u: number, v: number, h = 0) {
      const z = 0.19 + 0.704 * u
      const middle = 0.551 + 0.059 * u + 0.007 * Math.sin(u * PI)
      const scale = 0.022 + 0.978 * Math.pow(Math.sin(PI * u), 0.206)
      const y = middle + (0.062 - 0.005 * u) * scale * (2 * v - 1)
      return face(z, y, 0.009 + h)
    }
    patch(body, 'Headlight • rim', f.chrome, 57, 6, (u, v) => slot(u, v))
    patch(body, 'Headlight • bezel', bezel, 53, 7, (u, v) =>
      slot(0.01 + 0.98 * u, 0.045 + 0.911 * v, 0.003),
    )
    patch(body, 'Headlight • recess', shade, 52, 8, (u, v) =>
      slot(0.019 + 0.955 * u, 0.096 + 0.808 * v, 0.004),
    )
    patch(body, 'Light guide • blade', parking, 52, 3, (u, v) =>
      slot(0.056 + 0.853 * u, 0.707 + 0.139 * v, 0.007),
    )
    for (let i = 0; i < 7; i++) {
      const o = 0.084 + 0.12 * i
      const optic = (m: T.Material, w: number, h: number, offset: number) => {
        patch(body, 'Laser • projector', m, 13, 5, (u, v) =>
          slot(
            o + w * (v * 0.92 + 0.041) * Math.cos(2 * PI * u),
            0.408 + h * (v * 0.92 + 0.041) * Math.sin(2 * PI * u),
            offset + 0.002 * (1 - v),
          ),
        )
      }
      optic(projector, 0.041, 0.185, 0.0063)
      optic(i < 3 ? high : low, 0.033, 0.135, 0.0084)
      sweep(
        body,
        'LED',
        i < 3 ? high : low,
        0.003,
        (t) => slot(o - 0.022 + 0.044 * t, 0.407, 0.012),
        5,
      )
    }
    patch(body, 'Crystal • shield', glass, 48, 6, (u, v) =>
      slot(0.017 + 0.971 * u, 0.025 + 0.948 * v, 0.014),
    )
    const grille = (u: number, v: number, h: number) =>
      face(
        0.305 + 0.647 * u,
        0.233 + 0.017 * u + (0.042 + 0.029 * u) * Math.pow(Math.sin(PI * u), 0.32) * (v - 0.5),
        h,
      )
    patch(body, 'Air curtain', f.dark, 48, 3, (u, v) => grille(u, v, 0.007))
    sweep(body, 'Chrome return', bezel, 0.004, (u) => grille(u, 0, 0.008), 38)
    for (let i = 0; i < 17; i++)
      sweep(body, 'Grille • strake', bezel, 0.003, (v) => grille(0.056 + 0.055 * i, v, 0.01), 3)
    const spoiler = (g: T.Group, z: number) => {
      patch(g, 'Splitter', f.carbon, 53, 3, (u, v) =>
        V(
          mix(getNose(u * z) - 0.064, -2.136, v),
          0.117 + 0.025 * v + 0.024 * (1 - smooth(0.026, 0.254, u)),
          s * z * u,
        ),
      )
      patch(g, 'Splitter • edge', f.accent, 53, 3, (u, v) =>
        V(
          getNose(u * z) - 0.064,
          0.117 + 0.024 * (1 - smooth(0.026, 0.254, u)) + v * 0.017,
          s * z * u,
        ),
      )
    }
    spoiler(veil, 1.043)
    spoiler(solar, 1.122)
    const { panel } = facets(solar, s)
    panel(
      f.carbon,
      [
        [-2.354, 0.126, 1.12],
        [-2.213, 0.277, 1.119],
        [-2.146, 0.28, 1.118],
        [-2.144, 0.134, 1.12],
      ],
      0.006,
    )
    for (let i = 0; i < 2; i++) {
      const y = 0.278 + 0.088 * i
      panel(
        f.carbon,
        [
          [-2.328, y, 0.85],
          [-2.242, y, 1.119],
          [-2.149, y + 0.048, 1.097],
          [-2.235, y + 0.024, 0.881],
        ],
        0.006,
      )
    }
    patch(veil, 'Veil • lower grille', bezel, 46, 7, (u, v) =>
      face(0.146 + 0.816 * u, mix(0.198, 0.376 + 0.064 * u, v), 0.009),
    )
    for (let i = 0; i < 4; i++)
      sweep(
        veil,
        'Intake blades',
        i === 1 ? f.accent : f.dark,
        0.008,
        (t) => face(0.176 + 0.745 * t, 0.227 + i * 0.034 + 0.027 * t, 0.015),
        24,
      )
    patch(solar, 'Solar • plate', f.accent, 7, 26, (u, v) =>
      point(0.087 + 0.101 * u, v).add(V(-0.002, 0, 0)),
    )
    patch(solar, 'Solar • top return', f.accent, 7, 7, (u, v) =>
      point(0.087 + 0.101 * u, 1)
        .lerp(getDeck(FRONT, 0.087 + 0.101 * u, s), v)
        .add(V(-0.014 * Math.sin(v * PI) - 0.002, 0.002, 0)),
    )
  }
  patch(body, 'Silencerz nose badge', emblem, 25, 23, (u, v) =>
    getTint(-2.206 + (u - 0.5) * 0.129, 0.229 * (v * 2 - 1), 0.003),
  )
  let style: Style = 'plain',
    on = true,
    position = false,
    k = 0
  const update = () => {
    veil.visible = style === 'veil' && on
    solar.visible = style === 'solar' && on
    parking.emissiveIntensity = (position ? 2.55 : 0.26) + k * 1.6
    crystal.emissiveIntensity = 0.045 + 0.45 * k
  }
  return {
    setKit(value: boolean) {
      on = value
      update()
    },
    setStyle(mode: Style) {
      style = mode
      crystal.color.setHex({ plain: 0x7005ab, veil: 0x036b6b, solar: 0x191820 }[mode])
      crystal.emissive.copy(crystal.color)
      parking.color.setHex({ plain: 0xcf98ff, veil: 0x41fff6, solar: 0xffda89 }[mode])
      parking.emissive.copy(parking.color)
      update()
    },
    setBoost(level: number) {
      k = level
      update()
    },
    lights(l: boolean, _b: boolean, h: boolean, p: boolean) {
      position = l || p
      low.emissive.copy(low.color)
      high.emissive.copy(high.color)
      low.emissiveIntensity = l ? 5 : 0.085
      high.emissiveIntensity = h ? 7 : 0
      update()
    },
  }
}
