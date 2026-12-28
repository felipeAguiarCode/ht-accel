import * as T from 'three'
import { patch, sweep, mat, V, mix, smooth, PI, Finish, add } from './geometry'
import { group, facets, hinge } from './surfaces'
import { getDeck, getRadius, getSill, getTint, FRONT, REAR } from './profile'
import { buildFlanks } from './flanks'
import type { Style } from './car'

export function createChassis(body: T.Group, car: T.Group, f: Finish) {
  const flanks = buildFlanks(body, f)
  const canopy = hinge(car, 'Canopy', -1.17, 0.888),
    hatch = hinge(car, 'EngineHatch', 2, 0.991)
  const wing = hinge(car, 'Wing', 1.175, 1.103)
  const veil = group(body, 'Veil • edge illumination', true),
    solar = group(body, 'Solar • wide stripes', true)
  const wingV = group(wing.skin, 'Veil • pilot lights', true),
    wingS = group(wing.skin, 'Solar • endplates', true)
  const band = mat(0x462663, 0.45, 0.177),
    led = mat(0xc3b7f4, 0.2, 0.23)
  led.name = 'Fibre optic guides'
  const smoked = f.glass,
    fixed = smoked.clone()
  fixed.name = 'Spine • lacquer'
  fixed.opacity = 1
  fixed.transparent = false
  fixed.depthWrite = true
  smoked.name = 'Anthracite • polarized canopy'
  smoked.opacity = 0.757
  smoked.metalness = 0.31
  smoked.roughness = 0.115
  smoked.clearcoat = 0.63
  smoked.side = T.FrontSide
  const hatchGlass = smoked.clone()
  hatchGlass.name = 'Anthracite • smoked engine cover'
  hatchGlass.opacity = 0.819
  const frame = mat(0x16111d, 0.61, 0.312)
  const glassParts: T.Mesh[] = []
  const dark = mat(0x20212a, 0.412, 0.341)
  const glaze = mat(0x687182, 0.81, 0.281)
  const tub = (x0: number, x1: number, r: number, y: number) => {
    const solid = (
      x: number,
      h: number,
      z: number,
      w: number,
      d: number,
      b: number,
      m: T.Material,
    ) => add(body, 'Tub', new T.BoxGeometry(w, d, b), m, x, h, z)
    solid((x0 + x1) / 2, y - 0.043, 0, x1 - x0, 0.086, r * 2 + 0.041, f.seal)
    for (const s of [1, -1]) {
      patch(body, 'Tub • walls', dark, 48, 6, (u, v) => {
        const x = mix(x0, x1, u)
        return V(x, mix(y - 0.009, getSill(x) - 0.019, v), s * r)
      })
      patch(body, 'Tub • sill', f.carbon, 54, 6, (u, v) => {
        const x = mix(x0, x1, u)
        return V(x, getSill(x) - 0.019 + v * 0.019, s * mix(r, getRadius(x) + 0.004, v))
      })
      sweep(
        body,
        'Light pipe',
        led,
        0.004,
        (u) => {
          const x = mix(x0 + 0.047, x1 - 0.047, u)
          return V(x, getSill(x) - 0.047, s * (r - 0.003))
        },
        31,
      )
      sweep(body, 'Press seal', f.seal, 0.013, (u) => getTint(mix(x0, x1, u), s, -0.007))
    }
    for (const x of [x0, x1]) {
      const h = getSill(x)
      solid(
        x + (x === x0 ? -0.009 : 0.009),
        0.5 * (h + y) - 0.011,
        0,
        0.018,
        h - y + 0.012,
        2 * r,
        dark,
      )
    }
  }
  tub(-1.17, 0.538, 0.401, 0.22)
  tub(0.599, 2.001, 0.485, 0.21)
  const box = (
    x: number,
    y: number,
    z: number,
    l: number,
    h: number,
    w: number,
    m: T.Material = f.dark,
  ) => add(body, 'Monocoque', new T.BoxGeometry(l, h, w), m, x, y, z)
  box(0.033, 0.156, 0, 4.516, 0.044, 1.367, f.carbon)
  box(-1.731, 0.413, 0, 1.077, 0.511, 1.35)
  box(2.155, 0.434, 0, 0.302, 0.565, 1.262)
  box(0.568, 0.622, 0, 0.057, 0.908, 1.21)
  for (const s of [1, -1]) {
    box(0.024, 0.395, 0.593 * s, 4.561, 0.474, 0.135)
    box(0, 0.19, 0.764 * s, 2.542, 0.072, 0.295)
    const { beam } = facets(body, s)
    for (const x of [-1.71, 1.806]) {
      const y = x < 0 ? 0.407 : 0.471
      beam(f.dark, [x, y, 0.497], [x, y, 0.905], 0.055)
      for (const a of [-1, 1])
        beam(glaze, [x + 0.272 * a, y - 0.164, 0.565], [x, y - 0.106, 0.916], 0.022)
    }
  }
  function pane(g: T.Group, m: T.Material, x0: number, x1: number, n: number, mobile: boolean) {
    const obj = patch(
      g,
      'Violet spine',
      m,
      n,
      36,
      (u, t) => getTint(mix(x0, x1, u), t * 2 - 1),
      true,
    )
    if (mobile) {
      glassParts.push(obj)
      const inner = m.clone() as T.MeshPhysicalMaterial
      inner.name = m.name + ' • interior'
      inner.opacity = 0.41
      // Reverse the inner winding explicitly so the coating also exports to glTF.
      inner.side = T.FrontSide
      const lining = obj.geometry.clone()
      const order = lining.getIndex()!
      for (let i = 0; i < order.count; i += 3) {
        const a = order.getX(i)
        order.setX(i, order.getX(i + 1))
        order.setX(i + 1, a)
      }
      lining.computeVertexNormals()
      const inside = add(g, 'Interior coating', lining, inner)
      inside.renderOrder = 1
      obj.renderOrder = 2
      glassParts.push(inside)
    }
    for (const side of [-1, 1]) {
      sweep(g, 'Glazing • trim', frame, 0.013, (u) => getTint(mix(x0, x1, u), side), n)
      sweep(
        g,
        'Glazing • brightwork',
        glaze,
        0.005,
        (u) => getTint(mix(x0, x1, u), side * 0.949, 0.003),
        n,
      )
    }
    for (const x of [x0, x1])
      sweep(g, 'Glazing • hoop', frame, 0.009, (u) => getTint(x, u * 2 - 1), 38)
  }
  pane(body, fixed, FRONT, -1.17, 31, false)
  pane(canopy.skin, smoked, -1.17, 0.545, 44, true)
  pane(body, fixed, 0.545, 0.596, 4, false)
  pane(hatch.skin, hatchGlass, 0.596, 2, 42, true)
  pane(body, fixed, 2, REAR, 12, false)
  for (const x of [-1.17, 0.546, 0.599, 2]) {
    patch(body, 'Pressure bulkhead', frame, 36, 3, (u, v) => {
      const p = getTint(x, 2 * u - 1)
      p.y = mix(getSill(x) - 0.025, p.y - 0.004, v)
      return p
    })
  }
  for (const s of [1, -1]) {
    patch(
      body,
      'Sculpted pontoon',
      f.paint,
      159,
      19,
      (u, v) => getDeck(mix(FRONT, REAR, u), v, s),
      s === 1,
    )
    sweep(body, 'Deck seam', f.seal, 0.007, (t) => getDeck(mix(FRONT, REAR, t), 0.009, s), 111)
    // Triangular extractors above the front tires.
    const port = (u: number, v: number, h = 0) => {
      const x = mix(-1.941, -0.817, u)
      const width = 0.246 * (1 - u) ** 0.879 * (0.72 + 0.28 * smooth(0, 0.059, u))
      const ridge = 0.635 - 0.157 * u
      return getDeck(x, ridge + width * (v - 0.5), s).add(V(0, h, 0))
    }
    patch(body, 'NACA • lip', glaze, 41, 5, (u, v) => port(u, v, 0.003))
    patch(body, 'NACA • depth', dark, 36, 4, (u, v) =>
      port(0.016 + 0.924 * u, 0.061 + 0.881 * v, 0.006),
    )
    patch(body, 'NACA • floor', band, 36, 4, (u, v) =>
      port(0.08 + 0.834 * u, 0.123 + 0.756 * v, 0.0073),
    )
    for (let i = 0; i < 5; i++)
      sweep(
        body,
        'Extractor fins',
        glaze,
        0.004,
        (t) => port(0.036 + 0.049 * i, 0.131 + 0.758 * t, 0.011),
        11,
      )
    // Thin optical guide follows the inside edge of each shoulder.
    sweep(
      body,
      'Shoulder bead',
      led,
      0.0031,
      (t) => getDeck(mix(-2.274, -0.741, t), 0.032, s).add(V(0, 0.003, 0)),
      44,
    )
    for (let i = 0; i < 2; i++) {
      const left = i === 0 ? 0.085 : 0.21
      patch(solar, 'Solar • ribbons', i ? f.orange : f.accent, 111, 4, (u, v) =>
        getDeck(mix(FRONT, 1.167, u), left + v * (i ? 0.024 : 0.104), s).add(V(0, 0.005, 0)),
      )
    }
    patch(veil, 'Veil • aqua blade', f.accent, 122, 4, (u, v) =>
      getDeck(mix(-2.323, 1.192, u), 0.93 + 0.053 * v, s).add(V(0, 0.004, 0)),
    )
    for (let i = 0; i < 8; i++) {
      const x = -0.59 + i * 0.105
      patch(veil, 'Veil • gills', glaze, 5, 5, (u, v) =>
        getDeck(x + 0.045 * u + 0.094 * v, 0.25 + 0.495 * v, s).add(
          V(0, 0.004 + Math.sin(PI * u) * 0.009, 0),
        ),
      )
    }
    // Each fin grows from a narrow point and widens toward the rear.
    const plane = (t: number, v: number) => {
      const arc = smooth(0, 0.98, t)
      const edge = 0.583 - 0.182 * arc + 0.043 * Math.sin(t * PI)
      const z = mix(edge, 0.761 + 0.253 * arc + 0.024 * Math.sin(PI * t), v)
      const x = mix(1.175 + 0.174 * v, 2.429 - 0.027 * v - 0.062 * v ** 9, t)
      const y =
        1.14 + 0.055 * arc - 0.028 * v + 0.014 * Math.sin(PI * v) - 0.012 * Math.sin(PI * t)
      return V(x, y, s * z)
    }
    const lower = (u: number, v: number) => plane(u, v).add(V(0, -0.04 - 0.022 * (1 - u), 0))
    patch(wing.skin, 'Split fin • top', f.paint, 36, 14, plane, s > 0)
    patch(wing.skin, 'Split fin • underside', f.paint, 36, 14, lower, s < 0)
    for (const q of [0, 1]) {
      patch(wing.skin, 'Split fin • seam', f.paint, 36, 5, (u, v) =>
        plane(u, q)
          .lerp(lower(u, q), v)
          .add(V(0, 0, s * (q ? 1 : -1) * 0.014 * Math.sin(PI * v))),
      )
      patch(wing.skin, 'Split fin • bevel', f.paint, 18, 6, (u, v) =>
        plane(q, u)
          .lerp(lower(q, u), v)
          .add(V((q ? 1 : -1) * 0.016 * Math.sin(PI * v), 0, 0)),
      )
    }
    for (const v of [0.061, 0.947])
      sweep(wing.skin, 'Fin • hem', f.paint, 0.005, (t) => plane(t, v), 32)
    patch(wing.skin, 'Fin port', glaze, 20, 9, (u, v) =>
      plane(0.043 + 0.162 * u, 0.119 + v * 0.713 * (0.98 - u)).add(V(0, 0.003, 0)),
    )
    patch(wing.skin, 'Fin port • dark insert', dark, 20, 9, (u, v) =>
      plane(0.059 + 0.113 * u, 0.155 + v * 0.59 * (0.99 - u)).add(V(0, 0.005, 0)),
    )
    const frame = facets(body, s)
    frame.panel(
      f.paint,
      [
        [1.158, 1.072, 0.581],
        [1.36, 1.062, 0.603],
        [1.356, 1.094, 0.63],
        [1.193, 1.11, 0.589],
      ],
      0.009,
    )
    for (const [x, z] of [
      [1.23, 0.61],
      [1.285, 0.642],
    ])
      frame.beam(glaze, [x, 1.026, z], [x, 1.114, z], 0.018)
    for (let i = 0; i < 2; i++) {
      const m = i === 0 ? f.accent : f.orange
      patch(wingS, 'Solar • fin ribbon', m, 34, 4, (u, v) =>
        plane(u, 0.071 + 0.126 * i + v * (i ? 0.021 : 0.107)).add(V(0, 0.005, 0)),
      )
    }
    const end = facets(wingS, s)
    end.panel(
      f.carbon,
      [
        [1.784, 1.11, 0.926],
        [2.361, 1.084, 1.023],
        [2.417, 1.296, 1.026],
        [2.244, 1.292, 1.0],
        [1.83, 1.179, 0.928],
      ],
      0.009,
    )
    end.beam(f.accent, [2.422, 1.297, 1.03], [2.241, 1.295, 1.001], 0.006)
    patch(wingV, 'Veil • fin illuminate', f.accent, 31, 3, (u, v) =>
      plane(u, 0.877 + 0.072 * v).add(V(0, 0.005, 0)),
    )
    for (let i = 0; i < 3; i++)
      patch(wingV, 'Veil • vortex', f.carbon, 27, 4, (u, v) =>
        plane(0.38 + 0.501 * u, 0.331 + 0.125 * i).add(V(0, v * 0.074 * Math.sin(PI * u), 0)),
      )
  }
  // Stepped strakes follow the transparent engine cover.
  for (let j = 0; j < 9; j++) {
    const x = 0.798 + j * 0.104
    patch(hatch.skin, 'Micro louvre', band, 28, 4, (u, v) =>
      getTint(
        x + 0.019 * v + 0.02 * Math.abs(2 * u - 1),
        (0.41 - 0.015 * j) * (2 * u - 1),
        0.004 + 0.004 * v,
      ),
    )
  }
  const supports: (() => void)[] = []
  for (const [hinge, base, tie] of [
    [canopy, [-0.828, 0.791, 0.395], [-0.503, 0.945, 0.48]],
    [hatch, [1.666, 0.846, 0.48], [1.298, 1.051, 0.47]],
    [wing, [1.29, 1.058, 0.795], [1.693, 1.084, 0.84]],
  ] as const)
    for (const s of [-1, 1]) {
      const wall = V(base[0], base[1], base[2] * s),
        tip = V(tie[0], tie[1], tie[2] * s)
      const mount = group(car, 'Pneumatic support', true)
      const cylinder = (m: T.Material, r: number) =>
        add(mount, 'Rod', new T.CylinderGeometry(r, r, 1, 12), m)
      const shaft = cylinder(f.chrome, 0.009),
        boot = cylinder(dark, 0.016)
      const pivot = hinge.axis
      supports.push(() => {
        const b = tip
          .clone()
          .sub(pivot.position)
          .applyQuaternion(pivot.quaternion)
          .add(pivot.position)
        const distance = wall.distanceTo(b)
        for (const [part, d] of [
          [shaft, distance],
          [boot, Math.min(0.28, 0.59 * distance)],
        ] as const) {
          part.position.copy(wall).lerp(b, (0.5 * d) / distance)
          part.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(wall).normalize())
          part.scale.y = d
        }
      })
    }
  let on = true,
    style: Style = 'plain'
  function refresh() {
    for (const f of supports) f()
  }
  function kit() {
    veil.visible = wingV.visible = on && style === 'veil'
    solar.visible = wingS.visible = on && style === 'solar'
  }
  return {
    setKit(value: boolean) {
      on = value
      kit()
      flanks.setKit(on)
    },
    setStyle(mode: Style) {
      style = mode
      kit()
      flanks.setStyle(style)
      const tint = { plain: 0x730bb6, veil: 0x01615f, solar: 0x22202b }[style]
      for (const m of [
        fixed,
        smoked,
        hatchGlass,
        ...glassParts.map((a) => a.material as T.MeshPhysicalMaterial),
      ]) {
        m.color.setHex(tint)
        m.emissive.copy(m.color)
        m.emissiveIntensity = style === 'plain' ? 0.089 : 0.028
      }
      band.color.setHex({ plain: 0x58496c, veil: 0x20343c, solar: 0x392e22 }[style])
      led.color.copy(style === 'solar' ? f.accent.color : f.orange.color)
      led.emissive.copy(led.color)
    },
    setBoost(level: number) {
      led.emissiveIntensity = 0.35 + 2 * level
      flanks.setBoost(level)
    },
    openDoors(value: number) {
      canopy.axis.rotation.z = value * 1.12
      refresh()
    },
    setHood(shut: boolean) {
      hatch.axis.rotation.z = shut ? 0 : -1.05
      refresh()
    },
    raiseSpoiler(value: number) {
      wing.axis.rotation.z = 0.5 * value
      refresh()
    },
    setScreen(visible: boolean) {
      for (const pane of glassParts) pane.visible = visible
    },
  }
}
