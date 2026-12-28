import * as T from 'three'
import { add, type Finish, haloTexture, mat, mix, patch, PI, sweep, tex, V } from './geometry'
import { facets, group, type Field } from './surfaces'
import { belt, breadth, edge, hoodY, shoulder } from './profile'
import type { Style } from './car'

// A repeating hexagonal steel screen. It is deliberately shaded at the top
// edge of each opening so the pitch survives minification at normal distance.
function honeycomb() {
  const screen = mat(0xb4b8bb, 0.64, 0.55)
  screen.name = 'Perforated graphite grille'
  const tile = tex(384, 222, (c) => {
    c.fillStyle = '#08090a'
    c.fillRect(0, 0, 384, 222)
    for (let j = -1; j <= 7; j++)
      for (let i = -1; i <= 4; i++) {
        const x = i * 128 + (j % 2) * 64,
          y = j * 37
        c.beginPath()
        for (let h = 0; h < 6; h++)
          c.lineTo(
            x + 42.71 * Math.cos((PI * h) / 3),
            y + (37 / Math.sin(PI / 3)) * Math.sin((PI * h) / 3),
          )
        c.closePath()
        const bevel = c.createLinearGradient(x, y - 38, x, y + 38)
        bevel.addColorStop(0, '#93979a')
        bevel.addColorStop(0.46, '#52555a')
        bevel.addColorStop(1, '#2e2e30')
        c.strokeStyle = bevel
        c.lineWidth = 11
        c.stroke()
        c.strokeStyle = '#252729'
        c.lineWidth = 4
        c.stroke()
      }
  })
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  screen.map = tile
  return screen
}

function createOptics(f: Finish) {
  const chrome = mat(0xdeddd8, 0.93, 0.165)
  chrome.name = 'Spun aluminium'
  const reflector = mat(0xd1d8df, 0.854, 0.173)
  const main = reflector.clone(),
    driving = reflector.clone(),
    fog = reflector.clone()
  const rally = reflector.clone()
  main.name = 'Halogen • dipped'
  driving.name = 'Halogen • long range'
  fog.name = 'Halogen • low fog'
  rally.name = 'Auxiliary • snow'
  rally.color.setHex(0xffd66c)
  const lens = mat(0xc6d4df, 0.14, 0.092)
  lens.name = 'Fluted glass'
  lens.transparent = true
  lens.opacity = 0.235
  lens.depthWrite = false
  const pattern = tex(256, 256, (c) => {
    for (let i = 0; i < 256; i++) {
      const k = Math.round(128 + 90 * Math.sin((PI * i) / 8))
      c.fillStyle = 'rgb(' + k + ',128,239)'
      c.fillRect(i, 0, 1, 256)
    }
  })
  pattern.colorSpace = T.NoColorSpace
  lens.normalMap = pattern
  lens.normalScale.set(0.39, 0.16)
  const socket = mat(0x36393d, 0.76, 0.178)
  socket.name = 'Halogen • bulb shield'
  const beam = haloTexture()
  const lamps: { glow: T.Sprite; source: T.MeshStandardMaterial }[] = []
  // The mounting lip is at p.x, the bowl runs backwards into the body.
  function lamp(
    parent: T.Group,
    p: T.Vector3,
    r: number,
    source: T.MeshStandardMaterial,
    tilt = 0,
  ) {
    const frame = group(parent, 'Sealed beam')
    frame.position.copy(p)
    frame.rotation.y = -PI / 2 + tilt
    const rim = (m: T.Material, diam: number, thickness: number, d: number) => {
      add(
        frame,
        'Rolled bezel',
        new T.TorusGeometry(diam * r, thickness * r, 6, 32),
        m,
        0,
        0,
        d * r,
      )
    }
    function bowl(a: number, b: number, z: number, z2: number, m: T.Material, open = false) {
      add(
        frame,
        'Lamp canister',
        new T.CylinderGeometry(b * r, a * r, (z2 - z) * r, 32, 1, open),
        m,
        0,
        0,
        0.5 * r * (z + z2),
      ).rotation.x = PI / 2
    }
    bowl(0.68, 1.01, -0.96, -0.32, source === rally ? f.dark : f.accent)
    bowl(1.01, 1.01, -0.32, -0.054, f.dark, true)
    rim(f.seal, 0.982, 0.046, -0.046)
    rim(chrome, 0.912, 0.068, -0.026)
    rim(f.seal, 0.838, 0.024, -0.018)
    // The open parabolic reflector is faceted along its circumference.
    patch(
      frame,
      'Parabolic dish',
      source,
      48,
      6,
      (u, v) => {
        const a = u * PI * 2
        const d = mix(0.145, 0.828, v)
        return V(
          r * d * Math.cos(a),
          r * d * Math.sin(a),
          r * (-0.172 + 0.158 * v * v + 0.027 * Math.cos(16 * a) * v),
        )
      },
      true,
    )
    bowl(0.222, 0.213, -0.173, 0.027, socket)
    bowl(0.129, 0.138, 0.028, 0.054, source)
    rim(chrome, 0.213, 0.017, 0.02)
    rim(chrome, 0.776, 0.019, -0.015)
    const cover = patch(
      frame,
      'Pressed crystal',
      lens,
      32,
      6,
      (u, v) => {
        const a = PI * u * 2,
          d = 0.836 * r * v
        return V(d * Math.cos(a), d * Math.sin(a), r * (0.125 - 0.117 * v * v))
      },
      true,
    )
    const uv = cover.geometry.attributes.uv,
      pos = cover.geometry.attributes.position
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + (0.59 * pos.getX(i)) / r, 0.5 + (0.59 * pos.getY(i)) / r)
    cover.renderOrder = 3
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: beam,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: source === rally ? 0xffcd62 : 0xffe8ba,
        transparent: true,
      }),
    )
    glow.position.z = 0.22 * r
    glow.scale.setScalar(7.5 * r)
    frame.add(glow)
    lamps.push({ glow, source })
  }
  function lights(low: boolean, _brake: boolean, high: boolean, park: boolean) {
    for (const [m, intensity] of [
      [main, high ? 5 : low ? 2.9 : park ? 0.45 : 0],
      [driving, high ? 6 : low ? 0.22 : 0],
      [fog, high ? 2.9 : low ? 1.35 : park ? 0.32 : 0],
      [rally, high ? 4 : low ? 1.35 : 0],
    ] as const) {
      m.emissive.setHex(m === rally ? 0xffb621 : 0xffefd2)
      m.emissiveIntensity = intensity
    }
    for (const { glow, source } of lamps) {
      glow.visible = source.emissiveIntensity > 0
      glow.material.opacity = Math.min(0.96, 0.33 * Math.sqrt(source.emissiveIntensity))
    }
  }
  return { lamp, main, fog, driving, rally, lights }
}

export function createNose(body: T.Group, f: Finish) {
  const mesh = honeycomb()
  const steel = mat(0x81858b, 0.87, 0.257)
  steel.name = 'Satin steel • bumper'
  const trim = mat(0x41444b, 0.61, 0.258)
  trim.name = 'Grille bead'
  const lampWell = mat(0x17171a, 0.28, 0.425)
  lampWell.name = 'Headlight recess'
  const splitter = group(body, 'Inferno • front splitter', true)
  const bank = group(body, 'Glacier • auxiliary light bridge', true)
  const { lamp, main, fog, driving, rally, lights } = createOptics(f)
  const rear = -2.3
  // Match the body loft's tangent as well as its position. Otherwise the
  // hard reflection of a softbox would break at the nose/fender joint.
  const join = (p: T.Vector3, end: (x: number) => T.Vector3, t: number) => {
    const b = end(rear)
    const slope = end(rear + 0.002)
      .sub(b)
      .multiplyScalar((rear - p.x) / 0.002)
    const delta = b.clone().sub(p).sub(slope)
    return p.lerp(b, t).addScaledVector(delta, t * t * (1 - t))
  }
  const gate = (z: number) => -2.527 + 0.049 * (z / 0.55) ** 2
  const cap = (z: number) => 0.692 - 0.008 * (z / 0.55) ** 2
  // Both grilles get the same mesh pitch, independent of panel length.
  const grille = (w: number, b: number, t: number, x: (z: number, y: number) => number) => {
    const screen = patch(body, 'Honeycomb screen', mesh, 48, 10, (u, v) => {
      const z = (2 * u - 1) * w,
        y = mix(b, t, v)
      return V(x(z, y), y, z)
    })
    const uv = screen.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (2 * w * uv.getX(i)) / 0.119, ((t - b) * uv.getY(i)) / 0.069)
  }
  grille(0.516, 0.512, 0.643, (z) => gate(z) + 0.04)
  const chin = (z: number, y: number) =>
    -2.572 + 0.071 * (z / 0.571) ** 2 + 0.091 * (1 - ((0.414 - y) / 0.243) ** 2)
  grille(0.566, 0.193, 0.426, (z, y) => chin(z, y) + 0.051)
  const head = (z: number, y: number) =>
    -2.478 + (0.084 * (z - 0.55)) / 0.347 + 0.009 * ((y - 0.585) / 0.115) ** 2
  for (const s of [-1, 1]) {
    const sheet = (name: string, m: T.Material, fn: Field, n = 16, k = 5, reverse = false) =>
      patch(body, name, m, n, k, fn, s < 0 !== reverse)
    const link = (
      m: T.Material,
      a: (t: number) => T.Vector3,
      b: (t: number) => T.Vector3,
      n = 26,
      name = 'Folded lip',
    ) => sheet(name, m, (u, v) => a(u).lerp(b(u), v), n, 2)
    // Extend the painted shoulder of the front fender from the hood joint.
    const crown = (u: number, v: number) => {
      const top = 0.575 * v,
        z = 0.55 * v
      const p = V(gate(z), cap(z), s * z)
      return join(p, (x) => V(x, hoodY(x, top), s * top), u)
    }
    const fender = (u: number, v: number) => {
      const z = mix(0.55, 0.882, v)
      const p = V(mix(gate(0.55), head(0.882, 0.69), v), mix(cap(0.55), 0.697, v), s * z)
      return join(
        p,
        (x) => {
          const w = mix(0.575, edge(x), v)
          return V(x, hoodY(x, w), s * w)
        },
        u,
      )
    }
    sheet('Hood • leading edge', f.accent, crown, 10, 28, true)
    sheet('Hood • corner', f.paint, fender, 10, 18, true)
    sweep(body, 'Hood seam', f.seal, 0.003, (t) => fender(t, 0), 14)
    const shoulderEdge = (v: number) => {
      const a = PI * 0.5 * v
      return fender(0, 1).add(
        V(0.023 * (1 - Math.cos(a)), -0.037 * (1 - Math.cos(a)), s * 0.039 * Math.sin(a)),
      )
    }
    sheet(
      'Fender bead',
      f.paint,
      (u, v) => join(shoulderEdge(v), (x) => shoulder(x, v, s), u),
      10,
      10,
      true,
    )
    const side = (u: number, v: number) => {
      const end = shoulderEdge(1)
      const start = V(-2.367, 0.43, s * 0.928)
      return join(
        start.lerp(end, v),
        (x) => {
          const y = mix(0.43, belt(x) - 0.029, v)
          return V(x, y, s * breadth(x, y))
        },
        u,
      )
    }
    sheet('Fender side', f.paint, side, 10, 16)
    // The main beam sits behind a deep, sculpted aperture below the brow.
    const point = (z: number, y: number) => V(head(z, y), y, s * z)
    const lower = (u: number) => V(mix(gate(0.55), -2.367, u), 0.43, s * mix(0.55, 0.928, u))
    const surround = (u: number) => point(mix(0.615, 0.871, u), 0.664)
    const base = (u: number) => point(mix(0.615, 0.871, u), 0.467)
    const outside = (u: number) => base(1).lerp(surround(1), u)
    const inside = (u: number) => base(0).lerp(surround(0), u)
    link(f.paint, (u) => fender(0, u), surround, 18, 'Headlamp brow')
    link(f.paint, lower, base)
    link(f.paint, (u) => lower(0).lerp(fender(0, 0), u), inside)
    link(f.paint, (u) => side(0, u), outside)
    link(f.paint, shoulderEdge, () => surround(1), 10)
    const recess = (u: number, v: number) =>
      V(-2.337, mix(0.472, 0.657, v), s * mix(0.63, 0.857, u))
    for (const [front, back] of [
      [surround, (u: number) => recess(u, 1)],
      [base, (u: number) => recess(u, 0)],
      [inside, (u: number) => recess(0, u)],
      [outside, (u: number) => recess(1, u)],
    ] as const) {
      link(f.paint, front, back, 14, 'Headlamp return')
      sweep(body, 'Rounded lamp edge', f.paint, 0.004, front, 12)
    }
    sheet('Reflector pocket', lampWell, recess, 12, 6)
    lamp(body, V(-2.399, 0.565, s * 0.754), 0.092, main, s * 0.055)
    // Floating steel frame around the top radiator. Recess the screen 40 mm.
    const rake = (t: number, y: number, d = 0, w = 0.55) => V(gate(t * w) + d, y, s * t * w)
    link(
      f.accent,
      (t) => crown(0, t),
      (t) => rake(t, 0.643, 0, 0.516),
    )
    link(
      trim,
      (t) => rake(t, 0.643, 0, 0.516),
      (t) => rake(t, 0.643, 0.04, 0.516),
    )
    link(
      f.accent,
      (t) => rake(t, 0.471),
      (t) => rake(t, 0.512, 0, 0.516),
    )
    link(
      trim,
      (t) => rake(t, 0.512, 0, 0.516),
      (t) => rake(t, 0.512, 0.04, 0.516),
    )
    link(
      f.dark,
      (t) => rake(t, 0.471),
      (t) => rake(t, 0.428, 0.02),
    )
    link(
      f.accent,
      (t) => rake(1, mix(0.471, cap(0.55), t)),
      (t) => rake(1, mix(0.512, 0.643, t), 0, 0.516),
    )
    link(
      trim,
      (t) => rake(1, mix(0.512, 0.643, t), 0, 0.516),
      (t) => rake(1, mix(0.512, 0.643, t), 0.04, 0.516),
    )
    for (const y of [0.512, 0.643])
      sweep(body, 'Grille bright edge', steel, 0.004, (t) => rake(t, y, 0, 0.516), 24)
    sweep(body, 'Nose roll', f.accent, 0.004, (t) => crown(0, t), 30)
    const bolt = (g: T.Group, x: number, y: number, z: number, head: number) => {
      add(
        g,
        'Fastener surround',
        new T.CylinderGeometry(head, head, 0.003, 12),
        f.dark,
        x,
        y,
        s * z,
      ).rotation.z = PI / 2
      add(
        g,
        'Fastener head',
        new T.CylinderGeometry(head * 0.69, head * 0.69, 0.004, 6),
        f.chrome,
        x - 0.0015,
        y,
        s * z,
      ).rotation.z = PI / 2
    }
    for (const z of [0.112, 0.327, 0.502]) {
      bolt(body, gate(z) - 0.002, 0.491, z, 0.007)
      bolt(body, gate(z) - 0.002, 0.662, z, 0.007)
    }
    // Lower apron's return to the wheel house. Keep the round pods separate
    // from the painted apron so their rims have a crisp shadow against it.
    const inner = (v: number) => {
      const y = mix(0.171, 0.43, v)
      return V(chin(0.587, y), y, s * 0.587)
    }
    const outer = (v: number) => V(-2.34 - 0.022 * v, mix(0.188, 0.43, v), s * (0.902 + 0.026 * v))
    const cheek = (u: number, v: number) => {
      const a = inner(v),
        b = outer(v)
      return a.lerp(b, u).add(V((0.044 - 0.063 * v) * Math.sin(PI * u), 0, 0))
    }
    sheet('Apron • outer', f.paint, cheek, 24, 14)
    const tie = (v: number) => V(rear, mix(0.188, 0.43, v), s * mix(0.932, breadth(rear, 0.43), v))
    const wing = (u: number, v: number) => {
      const y = mix(0.188, 0.43, v),
        x = mix(rear, -1.99, u)
      const width = mix(0.932, breadth(x, 0.43), v)
      return V(x, y, s * mix(width, breadth(x, y), u * u))
    }
    sheet('Apron • side', f.paint, wing, 22, 12)
    sheet(
      'Apron • corner',
      f.paint,
      (u, v) =>
        outer(v)
          .lerp(tie(v), u)
          .add(V(0, 0, s * 0.004 * Math.sin(PI * u))),
      10,
      12,
    )
    // Close the ledge behind the bumper, including the step at the intake.
    link(f.dark, (u) => cheek(u, 1), lower)
    link(
      f.dark,
      (u) => lower(1).lerp(side(1, 0), u),
      (u) => outer(1).lerp(tie(1), u),
    )
    const lowerRim = (t: number, y: number, d = 0, w = 0.566) => V(chin(t * w, y) + d, y, s * t * w)
    link(
      f.paint,
      (t) => lowerRim(t, 0.171, 0, 0.587),
      (t) => lowerRim(t, 0.193),
    )
    link(
      trim,
      (t) => lowerRim(t, 0.193),
      (t) => lowerRim(t, 0.193, 0.051),
    )
    link(f.paint, inner, (t) => lowerRim(1, mix(0.193, 0.426, t)))
    link(
      trim,
      (t) => lowerRim(1, mix(0.193, 0.426, t)),
      (t) => lowerRim(1, mix(0.193, 0.426, t), 0.051),
    )
    sweep(body, 'Apron hem', f.paint, 0.006, (t) => lowerRim(t, 0.171, 0, 0.587), 27)
    const underside = (a: (t: number) => T.Vector3) => {
      link(
        f.dark,
        a,
        (t) => V(-1.99, 0.188, (a(t).z * breadth(-1.99, 0.188)) / 0.932),
        22,
        'Lower undertray',
      )
    }
    underside((t) => lowerRim(t, 0.171, 0, 0.587))
    underside((t) => cheek(t, 0))
    underside((t) => outer(0).lerp(tie(0), t))
    // Bullet-shaped lamp nacelles are cast into the apron.
    sheet(
      'Fog lamp nacelle',
      f.paint,
      (u, v) => {
        const a = PI * 2 * v
        const r = 0.069 + 0.009 * u
        return V(
          mix(-2.441, -2.26, u) + 0.065 * u * Math.cos(a),
          0.267 + 0.005 * u + r * Math.sin(a),
          s * (0.83 + r * Math.cos(a)),
        )
      },
      10,
      32,
    )
    lamp(body, V(-2.456, 0.267, s * 0.83), 0.069, fog, s * 0.023)
    lamp(body, V(-2.533, 0.287, s * 0.115), 0.071, driving)
    facets(body, s).beam(steel, [-2.493, 0.422, 0.115], [-2.493, 0.32, 0.115], 0.013)
    // Continuous bumper including the short wrap in front of the tyres.
    const rail = new T.CatmullRomCurve3(
      [
        V(-2.547, 0.433, 0),
        V(-2.547, 0.433, 0.094),
        V(-2.537, 0.433, 0.321),
        V(-2.504, 0.433, 0.565),
        V(-2.446, 0.433, 0.777),
        V(-2.405, 0.433, 0.916),
        V(-2.356, 0.433, 0.961),
        V(-2.287, 0.433, 0.977),
        V(-2.104, 0.433, 0.996),
        V(-2.019, 0.433, 0.994),
      ],
      false,
      'centripetal',
    )
    const beamSection = (u: number, v: number) => {
      const at = rail.getPoint(u),
        n = rail.getTangent(u)
      if (u < 0.0001) n.set(0, 0, 1)
      const sp = (x: number) => Math.sign(x) * Math.abs(x) ** 0.47
      const a = 2 * PI * v,
        size = u < 0.916 ? 1 : Math.sqrt(Math.max(0.0001, 1 - ((u - 0.916) / 0.084) ** 2))
      const width = (0.047 + 0.008 * u) * size * sp(Math.cos(a))
      return V(at.x - n.z * width, at.y + 0.032 * size * sp(Math.sin(a)), s * (at.z + n.x * width))
    }
    sheet('Wraparound steel bumper', steel, beamSection, 65, 18)
    sweep(body, 'Bumper lower trim', trim, 0.004, (t) => beamSection(t, 0.86), 54)
    // The drag kit includes a broad carbon tray with exposed stays.
    const blade = (u: number, v: number) => {
      const dx = 0.061 * u * u + 0.297 * u ** 8
      return V(mix(-2.667 + dx, -2.003, v), 0.155 + 0.019 * u ** 5 + 0.004 * v, s * u * 1.019)
    }
    patch(splitter, 'Carbon blade', f.carbon, 32, 4, blade)
    patch(splitter, 'Blade underside', f.dark, 32, 4, (u, v) => blade(u, v).add(V(0, -0.021, 0)))
    const bladeTrim = (fn: (t: number) => T.Vector3) => {
      patch(splitter, 'Blade edge', f.dark, 32, 2, (u, v) => fn(u).add(V(0, -0.021 * v, 0)))
      sweep(
        splitter,
        'Hot edge',
        f.orange,
        0.004,
        (t) => fn(t).add(V(-0.002, -0.012, s * 0.002 * t)),
        32,
      )
    }
    bladeTrim((t) => blade(t, 0))
    bladeTrim((t) => blade(1, t))
    const { beam: brace, panel } = facets(splitter, s)
    panel(
      f.carbon,
      [
        [-2.309, 0.173, 1.018],
        [-2.23, 0.226, 1.018],
        [-2.035, 0.304, 1.018],
        [-2.015, 0.176, 1.018],
      ],
      0.005,
    )
    for (const [a, b] of [
      [0.48, 0.48],
      [0.693, 0.69],
    ]) {
      const rim = blade(b, 0.04)
      const x = a < 0.6 ? -2.577 : -2.534
      brace(f.chrome, [x, 0.436, a], [rim.x, rim.y, rim.z * s], 0.006)
      brace(trim, [x - 0.004, 0.436, a], [x + 0.058, 0.436, a], 0.016)
      bolt(splitter, x - 0.005, 0.436, a, 0.012)
      brace(trim, [rim.x, rim.y + 0.009, rim.z * s], [rim.x, rim.y - 0.01, rim.z * s], 0.017)
    }
    // Glacier carries four deep driving lights on an independent steel rail.
    const cradle = facets(bank, s)
    cradle.beam(steel, [-2.605, 0.462, 0], [-2.605, 0.462, 0.472], 0.015)
    cradle.beam(f.dark, [-2.604, 0.462, 0.365], [-2.522, 0.428, 0.365], 0.023)
    for (const z of [0.117, 0.353]) {
      const radius = z < 0.2 ? 0.111 : 0.103
      const x = z < 0.2 ? -2.672 : -2.663
      const pivot = z < 0.2 ? 0.594 : 0.583
      lamp(bank, V(x, pivot, s * z), radius, rally, s * (z < 0.2 ? 0.02 : 0.136))
      cradle.beam(f.dark, [-2.605, 0.456, z], [-2.605, pivot, z], 0.025)
      cradle.beam(f.orange, [-2.605, 0.474, z], [-2.605, 0.483, z], 0.029)
    }
  }
  let kit = true,
    theme: Style = 'plain'
  function setKit(on: boolean) {
    kit = on
    splitter.visible = on && theme === 'inferno'
    bank.visible = on && theme === 'glacier'
  }
  function setStyle(style: Style) {
    theme = style
    steel.color.setHex(style === 'plain' ? 0x98979a : style === 'inferno' ? 0x424650 : 0x6d7e91)
    setKit(kit)
  }
  setStyle(theme)
  lights(false, false, false, false)
  return { setKit, setStyle, lights }
}
