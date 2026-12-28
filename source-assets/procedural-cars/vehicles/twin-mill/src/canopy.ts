import * as T from 'three'
import { V, PI, patch, mat, sweep, mix, trace, type Finish } from './geometry'
import { hinge, group, facets } from './surfaces'
import { deck } from './profile'
import type { Style } from './car'

export function createCanopy(body: T.Group, car: T.Group, f: Finish) {
  const { paint, glass, chrome, dark, seal } = f
  const { axis, skin } = hinge(car, 'Canopy', 1.769, 0.91)
  const panes = group(skin, 'Removable glazing', true)
  const trim = mat(0xc4c1b9, 0.96, 0.135)
  const inner = mat(0x1b1b22, 0.17, 0.63)
  glass.name = 'Canopy glass'
  function surface(u: number, t: number, h = 0) {
    const a = Math.abs(t)
    const x = mix(-0.245, 1.771, u) + a ** 3 * (0.107 - 0.231 * u)
    const z = t * (0.713 + 0.054 * Math.sin(PI * u))
    const start = deck(x, z).y
    const y = 0.744 + 0.13 * u + 0.447 * Math.pow(Math.max(0, Math.sin(PI * u ** 1.13)), 1.115)
    const curve = (1 - a ** 3.51) ** 0.733
    return V(x, mix(start + 0.008, y, curve) + h, z)
  }
  for (const s of [1, -1]) {
    const edge = (u: number) => surface(u, s)
    const border = (t: number) => 0.426 - 0.241 * t ** 3
    const back = (t: number) => 0.637 + 0.168 * t ** 2.7
    const boundary = (t: number) => 0.76 - 0.072 * Math.sin(t * PI)
    const point = (u: number, v: number, h = 0) => surface(u, v * s, h)
    // Wraparound windscreen, then the two side lights. Leave the leading corners clear.
    patch(
      panes,
      'Panoramic windshield',
      glass,
      30,
      46,
      (u, v) => point(mix(0.018, border(v), u), v),
      s > 0,
    )
    patch(
      panes,
      'Quarter window',
      glass,
      30,
      24,
      (u, v) => {
        const a = mix(0.702, 1, v)
        return point(mix(border(a), back(a), u), a)
      },
      s > 0,
    )
    patch(
      panes,
      'Backlight',
      glass,
      25,
      22,
      (u, v) => point(mix(back(v * 0.785), 1, u), v * 0.785),
      s > 0,
    )
    const roof = (u: number, v: number, h: number) =>
      point(mix(border(v * 0.702), back(v * 0.702), u), v * 0.702, h)
    patch(skin, 'Crown', paint, 30, 20, (u, v) => roof(u, v, 0.004), s > 0)
    patch(skin, 'Headliner', inner, 30, 20, (u, v) => roof(u, v, -0.024), s < 0)
    for (const j of [0, 1]) {
      const frame = (u: number) => point(j ? back(u) : border(u), u, 0.001)
      sweep(skin, 'Window gasket', seal, 0.024, frame, 40)
      sweep(
        skin,
        'Brightwork',
        trim,
        0.012,
        (u) => frame(u).add(V(j ? 0.014 : -0.014, 0.011, 0.003 * s)),
        44,
      )
    }
    sweep(skin, 'Cant rail', paint, 0.022, (u) => roof(u, 1, 0))
    sweep(skin, 'Gutter', trim, 0.006, (u) => roof(u, 1, 0.014).add(V(0, 0, s * 0.018)))
    patch(
      skin,
      'Rear buttresses',
      paint,
      32,
      15,
      (u, v) => {
        const a = mix(0.784, 1, v)
        const pos = point(mix(back(a), 1, u), a, 0.003)
        pos.y += 0.056 * Math.sin(PI * u) * Math.sin(PI * v)
        return pos
      },
      s > 0,
    )
    for (const j of [0, 1]) {
      const rail = (u: number) => point(j ? 1 : 0, u)
      sweep(skin, 'Lower trim', dark, 0.019, rail, 44)
      sweep(
        skin,
        'Bodywork bead',
        paint,
        0.012,
        (u) => rail(u).add(V(j ? 0.011 : -0.014, 0.004, 0)),
        40,
      )
    }
    sweep(skin, 'Windshield rubber', seal, 0.013, (u) => point(0.018, u, 0.004), 40)
    sweep(skin, 'Side sill', paint, 0.026, edge, 54)
    sweep(skin, 'Belt trim', trim, 0.009, (u) => edge(u).add(V(0, 0.022, 0.007 * s)))
    sweep(body, 'Rubber stop', dark, 0.018, (u) => edge(u).add(V(0, -0.018, 0)))
    const { beam } = facets(skin, s)
    beam(dark, [1.75, 0.915, 0.536], [1.56, 0.926, 0.536], 0.025)
    beam(chrome, [1.59, 0.932, 0.526], [1.31, 0.965, 0.55], 0.013)
    const stalk = (u: number) => point(0.057 + 0.051 * u, 0.09 + 0.69 * u, 0.014)
    sweep(skin, 'Wiper blade', seal, 0.006, stalk, 27)
    sweep(skin, 'Wiper spine', dark, 0.005, (u) => stalk(u).add(V(0, 0.007, 0)), 22)
    trace(skin, 'Wiper lever', dark, 0.009, [
      point(0.024, 0.145, 0.011),
      point(0.039, 0.22, 0.026),
      stalk(0.51).add(V(0, 0.012, 0)),
    ])
    for (let j = 0; j < 6; j++) {
      const a = 0.667 + j * 0.051
      patch(
        skin,
        'Backlight louvre',
        j === 0 ? paint : dark,
        7,
        20,
        (u, v) => {
          const z = v * boundary(u)
          return point(mix(back(z), 1, (a - 0.637 + 0.04 * u) / 0.363), z, 0.009 + 0.021 * u)
        },
        s > 0,
      )
    }
    sweep(skin, 'Rear gasket', seal, 0.012, (u) => point(mix(back(0.784), 1, u), 0.784, 0.003))
  }
  function setStyle(style: Style) {
    const race = style === 'teku',
      hot = style === 'metal'
    glass.color.setHex(race ? 0x0b50b2 : hot ? 0x332728 : 0x18232f)
    glass.opacity = race ? 0.66 : hot ? 0.73 : 0.62
    glass.metalness = 0.19
    glass.roughness = 0.092
    glass.clearcoat = 0.565
    trim.color.setHex(race ? 0x358cd2 : hot ? 0xb78448 : 0xe5e4da)
  }
  return {
    setCanopy: (u: number) => {
      axis.rotation.z = -u * 0.758
    },
    setGlazing: (closed: boolean) => {
      panes.visible = closed
    },
    setStyle,
  }
}
