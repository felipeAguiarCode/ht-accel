import * as T from 'three'
import { V, PI, mix, mat, add, patch, oval, sweep, type Finish } from './geometry'
import { group, wordmark, facets, label } from './surfaces'
import { BACK as X, width, sill, belt, deck, side } from './profile'
import type { Style } from './car'
export function createTail(body: T.Group, f: Finish) {
  const { seal, paint, dark, chrome, carbon, accent } = f
  const teku = group(body, 'Teku • diffuser', true),
    metal = group(body, 'Maniacs • drag pack', true)
  const lid = group(body, 'Spoiler', true)
  const frame = group(body, 'Transom')
  const lamp = mat(0x950207, 0.29, 0.179),
    ring = mat(0xf30016, 0.31, 0.191),
    centre = mat(0x4c0b0b, 0.25, 0.209),
    stop = mat(0xb70313, 0.29, 0.191)
  for (const m of [lamp, ring, centre, stop]) m.emissive.setHex(0xff0312)
  const black = mat(0x11131c, 0.29, 0.28),
    grate = mat(0x2e3037, 0.61, 0.343)
  const plate = label('Twin Mill • registration', 768, 229, (c) => {
    c.fillStyle = '#13171d'
    c.fillRect(0, 0, 768, 229)
    c.strokeStyle = '#c8bfb1'
    c.lineWidth = 6
    c.strokeRect(6, 6, 756, 217)
    c.fillStyle = '#ffb545'
    c.textAlign = 'center'
    c.font = 'bold 36px Arial'
    c.fillText('C A L I F O R N I A', 384, 51)
    c.fillStyle = '#f8e6bb'
    c.font = '900 148px Arial'
    c.fillText('TWN · 69', 384, 189)
  })
  patch(frame, 'Plate', plate, 3, 3, (u, v) => V(2.536, 0.431 + v * 0.153, 0.254 - u * 0.508))
  const type = wordmark('Rear script', 'T W I N   M I L L', '#f5e9cf')
  patch(frame, 'Script', type, 12, 2, (u, v) => V(2.542, 0.675 + v * 0.082, 0.231 - u * 0.462))
  for (const s of [-1, 1]) {
    const end = (u: number, v: number, d = 0) => {
      const a = deck(X, s * width(X) * u),
        lo = side(X, sill(X), s),
        hi = side(X, belt(X), s)
      const p = V(a.x - 0.114 * (1 - u ** 3), sill(X) - 0.21 * (1 - u ** 3), lo.z * u).lerp(a, v)
      p.z += u * (side(X, mix(sill(X), belt(X), v), s).z - mix(lo.z, hi.z, v))
      p.x += d + 0.047 * Math.sin(v * PI) * (1 - u ** 3)
      return p
    }
    patch(frame, 'Kamm tail', paint, 48, 22, (u, v) => end(u, v), s < 0)
    const rear = (u: number, v: number, d = 0) =>
      V(
        2.527 - 0.053 * u ** 4 + d,
        0.398 + 0.132 * u ** 3 + v * (0.388 - 0.017 * u ** 4),
        s * 0.962 * u,
      )
    patch(frame, 'Rear cove', black, 42, 12, (u, v) => rear(u, v), s < 0)
    for (let j = 0; j < 12; j++)
      sweep(
        frame,
        'Heat outlet',
        grate,
        0.0035,
        (u) => rear(0.268 + 0.71 * u, 0.032 + 0.081 * j, 0.002),
        36,
      )
    for (const v of [0, 1]) {
      patch(frame, 'Rolled lip', paint, 41, 3, (u, t) => {
        const p = rear(u, v)
        p.x -= t * 0.131
        p.y += (v ? 0.043 : -0.042) * t
        return p
      })
      sweep(frame, 'Transom edge', chrome, 0.007, (u) => rear(u, v), 34)
    }
    patch(frame, 'Corner return', paint, 12, 4, (u, v) =>
      rear(1, u).add(V(-v * 0.106, 0, v * s * 0.043)),
    )
    for (const j of [0, 1]) {
      const y = 0.606 + 0.067 * j,
        z = s * (0.503 + 0.274 * j),
        x = 2.542 - 0.023 * j
      const disc = (m: T.Material, r: number, d: number) => {
        const o = add(frame, 'Tail light', new T.CylinderGeometry(r, r, 0.051, 48), m, x + d, y, z)
        o.rotation.z = PI * 0.5
      }
      disc(seal, 0.132, -0.024)
      disc(chrome, 0.122, -0.011)
      disc(lamp, 0.113, -0.004)
      disc(centre, 0.081, 0.001)
      for (const n of [0.042, 0.059, 0.081, 0.091, 0.103]) {
        const o = add(
          frame,
          'Fresnel ring',
          new T.TorusGeometry(n, n === 0.091 ? 0.009 : 0.0022, 7, 48),
          ring,
          x + 0.026,
          y,
          z,
        )
        o.rotation.y = PI * 0.5
      }
      oval(frame, 'Reflex', lamp, V(x + 0.023, y, z), 0.014, 0.026, 0.026, 16)
    }
    const aero = (u: number, v: number) => {
      const z = s * u * 0.833
      return V(
        2.205 + 0.281 * v - 0.094 * u ** 3,
        0.869 + 0.063 * u * u + 0.052 * v + 0.008 * Math.sin(v * PI),
        z,
      )
    }
    for (const j of [0, 1])
      patch(
        lid,
        'Active lip',
        j ? paint : dark,
        35,
        8,
        (u, v) => aero(u, v).add(V(0, j ? 0 : -0.03, 0)),
        s > 0,
      )
    for (const j of [0, 1])
      patch(lid, 'Lip return', j ? black : paint, 35, 3, (u, v) =>
        aero(u, j).add(V(0, -v * 0.03, 0)),
      )
    patch(lid, 'Lip side', paint, 6, 2, (u, v) => aero(1, u).add(V(0, -v * 0.03, 0)))
    sweep(lid, 'Brake bar', stop, 0.009, (u) => aero(u * 0.51, 1).add(V(0.003, -0.013, 0)))
    const { beam } = facets(lid, s)
    beam(dark, [2.29, 0.656, 0.44], [2.33, 0.884, 0.44], 0.028)
    beam(chrome, [2.35, 0.677, 0.44], [2.372, 0.893, 0.44], 0.014)
    for (let j = 0; j < 5; j++) {
      const x = 1.82 + j * 0.065
      patch(
        frame,
        'Oil cooler outlet',
        dark,
        30,
        4,
        (u, v) => deck(x + v * 0.032, s * (0.02 + u * 0.507)).add(V(0, 0.003, 0)),
        s < 0,
      )
    }
    for (const k of [teku, metal]) {
      const race = k === teku,
        { panel } = facets(k, s)
      for (let j = 0; j < (race ? 4 : 3); j++) {
        const z = 0.264 + 0.201 * j
        panel(
          carbon,
          [
            [2.081, 0.144, z],
            [2.54, 0.152, z],
            [2.61, 0.284, z],
            [2.146, 0.407, z],
          ],
          0.008,
        )
        panel(
          accent,
          [
            [2.541, 0.153, z],
            [2.613, 0.284, z],
            [2.589, 0.286, z],
          ],
          0.004,
        )
      }
      patch(k, 'Rear apron', carbon, 24, 3, (u, v) =>
        V(2.11 + v * 0.46, 0.122 + 0.17 * v + 0.124 * u ** 3, u * s * 0.96),
      )
      sweep(k, 'Rear piping', accent, 0.009, (u) => V(2.57, 0.292 + 0.124 * u ** 3, u * s * 0.96))
    }
    for (const j of [0.4, 0.79]) {
      const { beam } = facets(metal, s)
      beam(dark, [2.24, 0.84, j], [2.47, 1.134, j], 0.022)
      beam(chrome, [2.364, 0.883, j], [2.47, 1.134, j], 0.013)
    }
    const { panel, beam: bar } = facets(metal, s)
    panel(
      carbon,
      [
        [2.278, 0.884, 0.93],
        [2.529, 1.228, 0.958],
        [2.619, 1.23, 0.972],
        [2.473, 0.859, 0.93],
      ],
      0.009,
    )
    bar(chrome, [2.316, 0.918, 0.89], [2.57, 1.203, 0.932], 0.009)
    for (const t of [0, 1])
      patch(
        metal,
        'Drag wing',
        t ? accent : carbon,
        25,
        6,
        (u, v) =>
          V(
            2.4 + 0.203 * v,
            1.081 + 0.123 * v + 0.03 * u * u - 0.013 * Math.sin(v * PI),
            s * (u * 0.949),
          ).add(V(0, t ? -0.023 : 0, 0)),
        s > 0,
      )
    sweep(metal, 'Gurney lip', dark, 0.011, (u) => V(2.601, 1.204 + 0.03 * u * u, s * u * 0.949))
    const { panel: blade } = facets(teku, s)
    blade(
      f.orange,
      [
        [2.078, 0.979, 0.92],
        [2.461, 1.066, 1.053],
        [2.36, 0.95, 1.034],
      ],
      0.008,
    )
  }
  let mode: Style = 'plain',
    kit = true
  function setKit(on: boolean) {
    kit = on
    teku.visible = kit && mode === 'teku'
    metal.visible = kit && mode === 'metal'
  }
  function setStyle(s: Style) {
    mode = s
    setKit(kit)
  }
  function lights(on: boolean, brake: boolean, _high: boolean, park: boolean) {
    lamp.emissiveIntensity = brake ? 4 : on ? 0.78 : 0.06
    ring.emissiveIntensity = brake ? 6 : on || park ? 2 : 0.19
    stop.emissiveIntensity = brake ? 6 : 0
  }
  const raiseSpoiler = (v: number) => {
    lid.position.y = 0.137 * v
  }
  return { lights, setStyle, setKit, raiseSpoiler }
}
