import * as T from 'three'
import { type Finish, V, PI, add, mat, tex, sweep, patch, oval, mix, haloTexture } from './geometry'
import { F, nose, CUT, FLOOR, SILL, BELT } from './profile'
import { group, wordmark, type Field } from './surfaces'
import type { Style } from './car'

function meshGrille() {
  const m = mat(0xe7e7e7, 0.46, 0.42)
  m.map = tex(96, 64, (c) => {
    c.fillStyle = '#0e1016'
    c.fillRect(0, 0, 96, 64)
    for (let i = -1; i <= 3; i++)
      for (let j = -2; j < 4; j++) {
        const x = i * 32 + (j % 2) * 16,
          y = j * 16
        c.strokeStyle = '#55575e'
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(x - 16, y)
        c.lineTo(x, y - 16)
        c.lineTo(x + 16, y)
        c.lineTo(x, y + 16)
        c.closePath()
        c.stroke()
        c.strokeStyle = '#29292c'
        c.lineWidth = 1.5
        c.stroke()
      }
  })
  m.name = 'Expanded mesh'
  return m
}
export function createFront(body: T.Group, hatch: T.Group, f: Finish) {
  const lamps = mat(0xedefef, 0.625, 0.222),
    dip = lamps.clone(),
    aux = lamps.clone()
  lamps.name = 'Deora II • xenon'
  dip.name = 'Deora II • dipped'
  aux.name = 'Deora II • fog'
  const shell = mat(0x2f3137, 0.9, 0.186)
  const clear = mat(0xa5bfdf, 0.68, 0.093)
  clear.transparent = true
  clear.opacity = 0.191
  clear.depthWrite = false
  clear.name = 'Headlight cover'
  const mesh = meshGrille()
  const beams: T.Sprite[] = []
  const halo = haloTexture()
  const silver = mat(0xe4e6ed, 0.93, 0.161)
  const band = group(body, 'TekuLip', true),
    extra = group(body, 'SunsetChrome', true)
  const badge = wordmark('Deora II • Five Axis', 'F I V E   A X I S', '#1a1c2b')
  const title = wordmark('Deora II • prow', 'D E O R A  II', '#edeef3')
  const insert = mat(0xa5abb2, 0.8, 0.18)
  function grille(g: T.Group, u: number, y: number, a: number, b: number, s: number) {
    const base = (i: number, h: number, w: number) =>
      nose(Math.abs(i), h, (i < 0 ? -1 : 1) * s).add(V(-w, h * 0, i * s * w))
    const surface = (p: number, q: number, d = 0) => {
      const x = p * 2 - 1
      return base(u + a * x, y + (2 * q - 1) * b * Math.sqrt(Math.max(0, 1 - x * x)), 0.004 + d)
    }
    const screen = patch(g, 'Intake screen', mesh, 60, 9, surface, true)
    const uv = screen.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i),
        z = uv.getY(i)
      uv.setXY(i, x * a * 40, (z - 0.5) * b * 31 * Math.sqrt(Math.max(0, 1 - (2 * x - 1) ** 2)))
    }
    const ring = (t: number, k: number, d: number) =>
      base(u + Math.cos(t * 2 * PI) * a * k, y + Math.sin(2 * PI * t) * b * k, d)
    patch(g, 'Bellmouth', shell, 66, 9, (t, v) =>
      ring(t, 1 + 0.144 * v, 0.006 + 0.007 * Math.sin(v * PI)),
    )
    sweep(g, 'Lip', f.dark, 0.004, (t) => ring(t, 1, 0.012), 60)
  }
  function flare(g: T.Group, p: T.Vector3, scale: number) {
    const sp = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: 0xc8efff,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    sp.position.copy(p)
    sp.scale.setScalar(scale)
    g.add(sp)
    beams.push(sp)
  }
  function projector(parent: T.Group, p: T.Vector3, normal: T.Vector3, r: number, m: T.Material) {
    const lens = group(parent, 'Projector')
    lens.position.copy(p)
    lens.quaternion.setFromUnitVectors(V(0, 0, 1), normal)
    function rim(rad: number, thick: number, h: number, m: T.Material) {
      add(lens, 'Optic rim', new T.TorusGeometry(rad, thick, 7, 42), m, 0, 0, h)
    }
    oval(lens, 'Reflector', shell, V(0, 0, 0), r, r, r * 0.297, 24)
    rim(0.95 * r, 0.05 * r, 0.005, silver)
    rim(0.792 * r, 0.109 * r, 0.009, f.chrome)
    rim(r * 0.555, 0.041 * r, 0.018, silver)
    oval(lens, 'Optic', m, V(0, 0, 0.015), r * 0.519, r * 0.517, 0.011, 20)
    oval(lens, 'Filament', silver, V(0, 0.003, 0.025), r * 0.129, r * 0.15, 0.003, 12)
    flare(lens, V(0, 0, 0.038), r * 7.1)
  }
  for (const s of [-1, 1]) {
    patch(body, 'Lower bumper', f.paint, 64, 36, (u, v) => nose(u, mix(FLOOR, SILL, v), s), s < 0)
    patch(
      hatch,
      'Hatch face',
      f.paint,
      49,
      33,
      (u, v) => nose(u * CUT, mix(SILL, BELT, v), s),
      s < 0,
    )
    patch(
      body,
      'Lamp return',
      f.paint,
      41,
      28,
      (u, v) => nose(mix(CUT, 1, u), mix(SILL, BELT, v), s),
      s < 0,
    )
    const rim = (u: number) => nose(u * CUT, SILL, s)
    sweep(body, 'Door gasket', f.seal, 0.007, rim, 50)
    patch(body, 'Entry step', f.dark, 41, 6, (u, v) =>
      rim(u).lerp(V(-2.068, 0.538, s * 0.83 * u), v),
    )
    patch(hatch, 'Hatch return', f.dark, 42, 11, (u, v) =>
      rim(u).add(V(0.036 * v, 0.009 * v, -0.037 * v * s * u)),
    )
    patch(body, 'Spoiler bottom', f.dark, 36, 5, (u, v) =>
      nose(u, FLOOR, s).lerp(V(F, 0.115, 0.674 * s * u), v),
    )
    const plane = (a: number, h: number, d: number) =>
      nose(a, h, s).add(V(-d * Math.cos((PI * a) / 2), 0, d * s * Math.sin((PI * a) / 2)))
    // The door divides the lamp into two independently mounted clusters.
    const shellPoint = (u: number, v: number, d = 0) => {
      const z = (u - 0.71) / 0.219
      return plane(
        u,
        0.798 + 0.026 * z + 0.128 * v * Math.sqrt(Math.max(0, 1 - z * z)) * (1 - 0.052 * z),
        d,
      )
    }
    for (const [g, a, b] of [
      [hatch, 0.491, CUT],
      [body, CUT, 0.929],
    ] as const) {
      for (const [m, o] of [
        [silver, 0.008],
        [clear, 0.041],
      ] as const) {
        const fn = (p: number, q: number) => {
          const x = mix(a, b, p)
          return shellPoint(
            x,
            2 * q - 1,
            0.005 + Math.sin(q * PI) * Math.sin((PI * (x - 0.491)) / 0.438) * o,
          )
        }
        const dish = patch(g, 'Lamp surround', m, 30, 20, fn, s < 0)
        if (m === clear) dish.renderOrder = 3
      }
      for (const i of [-1, 1]) {
        const outer = (p: number) => shellPoint(mix(a, b, (1 - Math.cos(PI * p)) / 2), i, 0.0057)
        sweep(g, 'Lens trim', shell, 0.0069, outer, 42)
        sweep(
          g,
          'Bright edging',
          f.chrome,
          0.0047,
          (p) => outer(p).add(V(-0.004, 0, 0.005 * s)),
          38,
        )
      }
    }
    const light = (g: T.Group, u: number, y: number, r: number, m: T.Material) => {
      const p = plane(u, y, 0.02)
      const n = plane(u + 0.01, y, 0.015)
        .sub(plane(u, y, 0.015))
        .normalize()
      projector(g, p, V(-s * n.z, 0.043, s * n.x).normalize(), r, m)
    }
    light(hatch, 0.597, 0.836, 0.052, lamps)
    light(hatch, 0.609, 0.731, 0.038, dip)
    light(body, 0.796, 0.821, 0.082, dip)
    grille(body, 0.201, 0.299, 0.09, 0.054, s)
    light(body, 0.473, 0.311, 0.072, aux)
    const lip = (u: number, v: number) =>
      plane(u, mix(FLOOR, 0.158, v), 0.021 + 0.032 * (1 - v) * Math.sin(PI * u))
    patch(band, 'Lower front blade', f.accent, 62, 8, lip)
    sweep(band, 'Splitter', f.carbon, 0.017, (u) => lip(u, 0), 56)
    sweep(band, 'Fluorescent line', f.orange, 0.007, (u) => lip(u, 1), 56)
    sweep(extra, 'Bumper guard', silver, 0.02, (u) => plane(0.962 * u, 0.46, 0.024), 60)
    sweep(extra, 'Pinstripe', f.accent, 0.011, (u) => plane(0.962 * u, 0.5, 0.008), 60)
  }
  grille(body, 0, 0.295, 0.081, 0.054, 1)
  // Upper grille is split at the hatch sill, keeping both halves clear of the doorway.
  grille(hatch, 0, 0.65, 0.241, 0.06, 1)
  const across =
    (y: number, w: number, h: number, d: number): Field =>
    (u, v) => {
      const a = (u - 0.5) * 2
      return nose(Math.abs(a) * w, y + h * (v - 0.5), a < 0 ? -1 : 1).add(V(-d, 0, 0))
    }
  patch(body, 'Air dam', insert, 62, 8, (u, v) => {
    const p = across(0.152, 0.283, 0.078, 0.01)(u, v)
    p.y = FLOOR + 0.09 * v * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))
    p.x -= 0.013 * (1 - v)
    return p
  })
  patch(body, 'Builder plate', badge, 42, 6, across(0.156, 0.118, 0.043, 0.031))
  patch(hatch, 'Badge', title, 36, 6, across(0.808, 0.108, 0.035, 0.008))
  let enabled = true,
    mode: Style = 'plain'
  function setVane(on: boolean) {
    enabled = on
    band.visible = on && mode === 'teku'
    extra.visible = on && mode === 'sunset'
  }
  function setStyle(theme: Style) {
    mode = theme
    setVane(enabled)
  }
  function lights(low: boolean, _brake: boolean, high: boolean, park: boolean) {
    for (const [m, strength] of [
      [lamps, high ? 5 : low ? 0.44 : 0],
      [dip, low ? 3.45 : park ? 0.87 : 0],
      [aux, low ? 1.3 : park ? 0.42 : 0],
    ] as const) {
      m.emissive.setHex(0xd3f0ff)
      m.emissiveIntensity = strength
    }
    for (const sp of beams) {
      sp.visible = low || park
      sp.material.opacity = high ? 0.961 : low ? 0.616 : 0.23
    }
  }
  return { setVane, setStyle, lights }
}
