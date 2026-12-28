import type * as T from 'three'
import type { Style } from './car'
import { patch, mix, PI, V, tex } from './geometry'
import { label } from './surfaces'
import { getEdge, getSide } from './profile'
import { transfer, insignia } from './editions'

export function createLivery(
  body: T.Group,
  doors: T.Group[],
  top: (p: number, t: number) => T.Vector3,
) {
  const modes: Style[] = ['plain', 'pulse', 'rally']
  const graphics = modes.map((mode) => ({
    top: tex(1536, 896, (c) => insignia(c, mode)),
    sides: [-1, 1].map((s) => tex(3072, 512, (c) => transfer(c, mode, s))),
  }))
  const decal = label('Maniacs • insignia', 1, 1, () => {})
  const sideMaterials = doors.map(() => label('Maniacs • tribal', 1, 1, () => {}))
  for (const m of [decal, ...sideMaterials]) {
    m.roughness = 0.236
    m.metalness = 0.292
    m.polygonOffset = true
    m.polygonOffsetFactor = -1
    m.polygonOffsetUnits = -1
  }
  patch(body, 'Roof print', decal, 48, 38, (u, v) =>
    top(mix(0.013, 0.77, v), mix(-0.96, 0.96, u)).add(V(0, 0.003, 0)),
  )
  for (const [idx, s] of [-1, 1].entries()) {
    const m = sideMaterials[idx]
    // The same full-length artwork spans three separate moving and fixed panels.
    function paint(panel: T.Group, fn: (t: number) => [number, number], n: number) {
      const mesh = patch(
        panel,
        'Transfer',
        m,
        n,
        36,
        (u, v) => {
          const [x, min] = fn(u)
          const y = mix(min, getEdge(x) - 0.009, v)
          return getSide(x, y, s).add(V(0, 0, 0.0045 * s))
        },
        s < 0,
      )
      const { position, uv } = mesh.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i)
        uv.setXY(i, (x + 2.17) / 4.254, 1 - (getEdge(x) - 0.009 - y) / 0.653)
      }
    }
    paint(body, (u) => [mix(-2.168, -1.92, u), 0.32], 19)
    paint(body, (u) => [-1.478 - 0.441 * Math.cos(PI * u), 0.43 + 0.441 * Math.sin(PI * u)], 81)
    paint(body, (u) => [mix(-1.036, -0.79, u), 0.336], 19)
    paint(doors[idx], (u) => [mix(-0.782, 0.716, u), 0.333], 94)
    paint(body, (u) => [mix(0.724, 0.969, u), 0.339], 17)
    paint(body, (u) => [1.459 - 0.489 * Math.cos(PI * u), 0.477 + 0.489 * Math.sin(PI * u)], 89)
    paint(body, (u) => [mix(1.949, 2.083, u), 0.386], 15)
  }
  return {
    setStyle(mode: Style) {
      const pack = graphics[modes.indexOf(mode)]
      decal.map = pack.top
      sideMaterials.forEach((m, i) => (m.map = pack.sides[i]))
    },
  }
}
