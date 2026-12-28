import * as T from 'three'
import { V, patch, sweep, mat, mix, PI, smooth, bell, type Finish } from './geometry'
import { facets, group, label } from './surfaces'
import type { Style } from './car'
import { getDeck, getRadius, getOuter, getTint, REAR } from './profile'
const EDGE = getOuter(REAR)
const RADIUS = getRadius(REAR)
// Offset the centre of the return beneath the vertical glass.
const edgeY = (z: number) =>
  getDeck(REAR, Math.max(0, Math.abs(z) - RADIUS) / (EDGE - RADIUS), 1).y
const crown = (z: number) =>
  edgeY(z) - 0.126 * smooth(RADIUS - 0.002, RADIUS - 0.012, Math.abs(z))
const base = (z: number) => 0.165 + 0.04 * bell(z, 0, 0.144)
const lower = (z: number) =>
  0.328 + 0.194 * bell(z, 0.32, 0.197) + 0.021 * bell(z, 0, 0.121) - 0.106 * smooth(0.61, 1.1, z)
const depth = (z: number, y: number) =>
  2.384 -
  0.023 * z * z -
  0.016 * smooth(0.929, EDGE, Math.abs(z)) -
  0.016 * smooth(0.727, 0.857, y) -
  0.011 * smooth(0.43, 0.175, y) +
  0.007 * bell(y, 0.584, 0.111)

// The two wings of the light cluster rise along the crease of the upper shell.
function slot(t: number) {
  const z = mix(0.199, 0.95, t)
  const mid = 0.603 + 0.095 * t + 0.035 * Math.sin(PI * t)
  const height = (0.03 + 0.012 * t) * (0.18 + 0.82 * Math.pow(Math.sin(PI * t), 0.32))
  return { z, mid, height }
}

function tailBadge() {
  return label('Anthracite • enamel', 1024, 160, (c) => {
    c.fillStyle = '#e9e7ee'
    c.textAlign = 'center'
    c.font = 'italic 900 116px Arial'
    const name = 'ANTHRACITE'
    for (let i = 0; i < name.length; i++) c.fillText(name[i], 62 + 99 * i, 120)
  })
}

export function createTail(body: T.Group, f: Finish) {
  const tail = group(body, 'Fastback')
  const veil = group(body, 'Veil • flow guides', true)
  const solar = group(body, 'Solar • rear diffuser', true)
  const steel = mat(0x8b909e, 0.92, 0.26),
    hot = mat(0x42383d, 0.8, 0.34)
  const trim = mat(0x292c36, 0.67, 0.29)
  const rim = mat(0x69758c, 0.872, 0.221)
  steel.name = 'Brushed titanium'
  hot.name = 'Annealed steel'
  trim.name = 'Graphite • air guides'
  rim.name = 'Satin lens rim'
  const beam = mat(0xb00319, 0.22, 0.204),
    stop = mat(0x680513, 0.31, 0.234)
  beam.name = 'Tail • position'
  stop.name = 'Tail • brake array'
  beam.emissive.setHex(0xff0410)
  stop.emissive.setHex(0xff0111)
  const cell = mat(0x771abb, 0.48, 0.18)
  const light = mat(0xa782fd, 0.245, 0.23)
  const heat = mat(0x100f11, 0.45, 0.44)
  const combustion = mat(0x403136, 0.66, 0.29)
  cell.name = 'Tail • optical core'
  heat.name = 'Twin exhaust • throat'
  combustion.name = 'Twin exhaust • glow rings'
  const lens = new T.MeshPhysicalMaterial({
    color: 0xbec8ea,
    metalness: 0.132,
    roughness: 0.13,
    clearcoat: 0.91,
    depthWrite: false,
    transparent: true,
    opacity: 0.2,
    side: T.DoubleSide,
  })
  lens.name = 'Fused optical covers'
  const jacket = lens.clone()
  jacket.name = 'Tail • smoked quartz'
  jacket.opacity = 0.39

  // Shell loft and diffuser. Extrude a returned top lip so that there is
  // continuous paint across the interface with the front part of the deck.
  for (const s of [-1, 1]) {
    const point = (z: number, y: number, offset = 0) => V(depth(z, y) + offset, y, s * z)
    const diffuser = (z: number, y: number) =>
      V(REAR + 0.01 - 0.004 * z * z + 0.003 * bell(y, 0.392, 0.136), y, s * z)
    const surface = (
      name: string,
      material: T.Material,
      at: (z: number, v: number) => T.Vector3,
      n = 5,
    ) =>
      patch(
        tail,
        name,
        material,
        56,
        n,
        (u, v) =>
          at(u < 0.25 ? u * 4 * RADIUS : RADIUS + ((u - 0.25) * (EDGE - RADIUS)) / 0.75, v),
        s > 0,
      )
    surface('Rear lip', f.paint, (z, v) => {
      const y = edgeY(z)
      return V(mix(REAR, depth(z, crown(z) - 0.007), v), mix(y, crown(z) - 0.007, v ** 3), s * z)
    })
    surface('Transom', f.paint, (z, v) => point(z, mix(lower(z), crown(z) - 0.007, v)), 28)
    surface('Valance roll', f.paint, (z, v) => {
      const y = lower(z)
      return V(
        mix(depth(z, y), depth(z, y) - 0.009, 1 - Math.cos((v * PI) / 2)),
        y - 0.01 * Math.sin((v * PI) / 2),
        z * s,
      )
    })
    surface('Lower return', trim, (z, v) => {
      const y = lower(z) - 0.01
      return V(mix(depth(z, lower(z)) - 0.009, diffuser(z, y).x, v), y + 0.004 * v, s * z)
    })
    surface(
      'Diffuser core',
      f.carbon,
      (z, v) => diffuser(z, mix(base(z), lower(z) - 0.006, v)),
      7,
    )
    surface('Underfloor', f.carbon, (z, v) =>
      V(mix(REAR + 0.001, diffuser(z, base(z)).x, v), base(z), s * z),
    )
    surface('Chin diffuser', trim, (z, v) => {
      const extra = 0.019 * smooth(0.996, 0.891, z) + 0.008 * bell(z, 0.31, 0.23)
      return V(mix(diffuser(z, base(z)).x - 0.001, 2.381 + extra, v), base(z) - 0.009 * v, s * z)
    })
    surface(
      'Diffuser rim',
      trim,
      (z, v) => {
        const extra = 0.019 * smooth(0.996, 0.891, z) + 0.008 * bell(z, 0.31, 0.23)
        return V(2.381 + extra, base(z) - 0.009 - 0.009 * v, s * z)
      },
      1,
    )
    for (let i = 0; i < 3; i++) {
      const a = 0.239 + 0.024 * i
      patch(tail, 'Staggered grating', trim, 18, 2, (u, v) => {
        const z = mix(0.433, 0.766, u)
        const y = a - 0.028 * u + 0.005 * v
        return diffuser(z, y).add(V(0.017 - 0.012 * v, 0, 0))
      })
    }
    // Match both parts of the rolled fender seam, then carry the free
    // edge around the final corner of the car into the painted surface.
    const edge = getDeck(REAR, 1, s)
    const lip = edge.clone().add(V(0.002, -0.047, -0.005 * s))
    const mid = V(REAR + 0.00168, 0.53, EDGE * s)
    const bottom = V(REAR + 0.0014, 0.165, EDGE * s)
    const side = (v: number) =>
      (v < 0.5 ? lip.clone().lerp(mid, 2 * v) : mid.clone().lerp(bottom, 2 * v - 1)).add(
        V(0, 0, s * 0.008 * Math.sin(2 * PI * v)),
      )
    const turn = (p: T.Vector3, t: number) => {
      const y = Math.max(p.y, lower(EDGE))
      const x = mix(
        diffuser(EDGE, p.y).x,
        depth(EDGE, y),
        smooth(lower(EDGE) - 0.028, lower(EDGE), p.y),
      )
      return V(
        mix(p.x, x, t),
        p.y - 0.007 * t ** 3 * smooth(0.768, 0.813, p.y),
        s * EDGE + (p.z - s * EDGE) * (1 - t) ** 2,
      )
    }
    patch(tail, 'Upper return', f.paint, 5, 5, (u, v) =>
      turn(
        edge
          .clone()
          .lerp(lip, v)
          .add(V(0, 0, s * 0.009 * Math.sin(PI * v))),
        u,
      ),
    )
    patch(tail, 'Lower return', f.paint, 5, 24, (u, v) => turn(side(v), u))
    // Smoked tapered lamps in three depths. Individual brake modules sit
    // behind a continuous position filament and a lightly curved lens.
    function strip(
      name: string,
      m: T.Material,
      offset: number,
      height: number,
      left = 0,
      right = 1,
      amount = 0,
    ) {
      patch(
        tail,
        name,
        m,
        42,
        4,
        (u, v) => {
          const p = slot(mix(left, right, u)),
            y = p.mid + p.height * ((2 * v - 1) * height + amount)
          return point(p.z, y, offset + 0.0015 * Math.sin(PI * v))
        },
        s > 0,
      )
    }
    strip('Machined edge', rim, 0.0025, 1.18)
    strip('Recess', f.seal, 0.0054, 1.056)
    strip('Ruby light pipe', beam, 0.009, 0.15, 0.012, 0.99, 0.481)
    strip('Red inner reflector', stop, 0.008, 0.12, 0.045, 0.987, -0.6)
    for (let i = 0; i < 19; i++) {
      const t = 0.046 + i * 0.048
      patch(
        tail,
        'Brake tile',
        stop,
        2,
        2,
        (u, v) => {
          const p = slot(t + 0.041 * u + 0.015 * v)
          return point(p.z, p.mid + p.height * mix(-0.381, 0.167, v), 0.0098)
        },
        s > 0,
      )
    }
    strip('Lamp lens', lens, 0.012, 0.985, 0.005, 0.996)

    // Concentric rolled, double-walled outlets with a recessed hot pipe.
    const ring = (m: T.Material, x: number, radius: number, front: number, r2: number) => {
      patch(
        tail,
        'Twin titanium tailpipe',
        m,
        36,
        1,
        (u, v) => {
          const theta = 2 * PI * u
          const r = mix(radius, r2, v)
          return V(
            mix(x, front, v),
            0.405 + Math.cos(theta) * r,
            s * (0.32 + Math.sin(theta) * 1.37 * r),
          )
        },
        s > 0,
      )
    }
    ring(hot, 2.331, 0.076, 2.392, 0.076)
    ring(steel, 2.388, 0.077, 2.405, 0.074)
    ring(f.chrome, 2.405, 0.074, 2.408, 0.069)
    ring(steel, 2.408, 0.069, 2.397, 0.066)
    ring(hot, 2.397, 0.066, 2.351, 0.064)
    ring(combustion, 2.351, 0.064, 2.348, 0.057)
    ring(f.seal, 2.348, 0.057, 2.337, 0.052)
    ring(heat, 2.337, 0.052, 2.337, 0.001)
    for (let i = 0; i < 13; i++) {
      patch(tail, 'Exhaust iris', hot, 2, 1, (u, v) => {
        const r = mix(0.042, 0.052, v)
        const a = (PI * 2 * (i + 0.4 * u + 0.4 * v)) / 13
        return V(2.341, 0.405 + r * Math.cos(a), s * (0.32 + 1.37 * r * Math.sin(a)))
      })
    }
    ring(combustion, 2.34, 0.037, 2.34, 0.034)

    function vane(owner: T.Group, z: number, upper: number, tailX: number, m: T.Material) {
      const blade = facets(owner, s)
      blade.panel(
        m,
        [
          [REAR, upper, z],
          [tailX, upper - 0.047, z],
          [tailX, 0.135, z],
          [2.372, 0.121, z],
          [REAR, 0.122, z],
        ],
        0.004,
        'Ventral fin',
      )
    }
    for (const z of [0.126, 0.506, 0.711]) vane(tail, z, 0.263, 2.389, trim)
    for (const z of [0.604, 0.837]) vane(solar, z, 0.24, 2.418, f.carbon)
    sweep(
      solar,
      'Race lip',
      f.accent,
      0.006,
      (u) => V(2.417, 0.134 + 0.037 * u, s * (0.603 + 0.27 * u)),
      10,
    )
    patch(solar, 'Strake', f.carbon, 6, 2, (u, v) =>
      V(mix(2.322, 2.417, v), 0.134 + 0.037 * u, s * (0.603 + 0.27 * u)),
    )
    patch(veil, 'Bypass slot', f.dark, 16, 4, (u, v) => {
      const z = 0.563 + 0.37 * u - 0.017 * v
      return point(z, 0.381 + 0.085 * u + v * 0.028, 0.004)
    })
    sweep(
      veil,
      'Veil light guide',
      light,
      0.0056,
      (u) => point(0.573 + 0.338 * u, 0.398 + 0.078 * u, 0.011),
      14,
    )
  }

  // Vertical keel with a pair of prism light bars, tapered into the diffuser.
  function spine(u: number, v: number, d: number, width = 1) {
    const h = smooth(0.7, 1, v)
    const key = getTint(REAR, (2 / PI) * Math.asin(2 * u - 1))
    const y = mix(0.45, 0.878, v) + (key.y - 0.878) * h - Math.max(0, width - 1) * 0.094 * h
    const z = (u * 2 - 1) * mix(0.118, RADIUS, v) * mix(width, 1, h ** 3)
    return V(mix(depth(z, y) + d, REAR, h ** 5), y, z)
  }
  patch(tail, 'Central keyway', f.seal, 16, 28, (u, v) => spine(u, v, 0.004, 1.073), true)
  patch(tail, 'Quartz', cell, 18, 32, (u, v) => spine(u, v, 0.009, 1), true)
  for (const s of [-1, 1]) {
    patch(
      tail,
      'Light pipe socket',
      f.dark,
      8,
      28,
      (u, v) => spine(0.5 + s * (0.052 + u * 0.378), 0.039 + v * 0.874, 0.012),
      s > 0,
    )
    patch(
      tail,
      'Vertical guide',
      light,
      8,
      26,
      (u, v) => spine(0.5 + s * (0.218 + 0.04 * u), 0.071 + v * 0.811, 0.014),
      s > 0,
    )
    for (let i = 0; i < 8; i++) {
      patch(
        tail,
        'Keel detail',
        cell,
        4,
        2,
        (u, v) => spine(0.5 + s * (0.082 + 0.3 * u), 0.08 + 0.102 * i + 0.038 * v, 0.016),
        s > 0,
      )
    }
    patch(
      tail,
      'Optical jacket',
      jacket,
      8,
      26,
      (u, v) =>
        spine(0.5 + s * (0.045 + u * 0.395), 0.028 + v * 0.892, 0.019 + 0.006 * Math.sin(PI * u)),
      s > 0,
    )
  }
  for (const sign of [-1, 1]) {
    patch(tail, 'Keel wall', f.seal, 2, 28, (u, v) => {
      const p = spine(0.5 + 0.5 * sign, v, 0.004, 1.073)
      p.x = mix(p.x, REAR, u)
      return p
    })
    patch(tail, 'Keel bevel', cell, 2, 28, (u, v) => {
      return spine(0.5 + 0.5 * sign, v, mix(0.004, 0.009, u), mix(1.06, 1, u))
    })
  }
  const badge = tailBadge()
  patch(tail, 'Rear plaque', trim, 10, 2, (u, v) => {
    const z = 0.111 - u * 0.222
    const y = 0.397 + 0.044 * v
    return V(depth(z, y) + 0.003, y, z)
  })
  patch(tail, 'Rear lettering', badge, 8, 2, (u, v) => {
    const z = 0.105 - u * 0.21
    const y = 0.402 + 0.034 * v
    return V(depth(z, y) + 0.006, y, z)
  })
  let style: Style = 'plain'
  let enabled = true
  function setKit(on: boolean) {
    enabled = on
    veil.visible = enabled && style === 'veil'
    solar.visible = enabled && style === 'solar'
  }
  function setStyle(mode: Style) {
    style = mode
    const shade = mode === 'plain' ? 0x660b9f : mode === 'veil' ? 0x066d78 : 0x941c05
    const edge = mode === 'plain' ? 0xb163ff : mode === 'veil' ? 0x0ffde9 : 0xff7212
    cell.color.setHex(shade)
    cell.emissive.setHex(shade)
    jacket.color.setHex(edge)
    light.color.setHex(edge)
    light.emissive.setHex(edge)
    heat.emissive.setHex(edge)
    combustion.emissive.setHex(edge)
    setKit(enabled)
  }
  function lights(low: boolean, brake: boolean, _high: boolean, park: boolean) {
    const running = low || park
    beam.emissiveIntensity = brake ? 4.4 : running ? 2.3 : 0.144
    stop.emissiveIntensity = brake ? 4.3 : running ? 0.33 : 0.022
  }
  function setBoost(level: number) {
    light.emissiveIntensity = 0.78 + level * 2.8
    cell.emissiveIntensity = 0.14 + level * 0.56
    heat.emissiveIntensity = 1.7 * level ** 3
    combustion.emissiveIntensity = 0.012 + 4.3 * level ** 2
  }
  setStyle(style)
  lights(false, false, false, false)
  setBoost(0)
  return { setKit, lights, setStyle, setBoost }
}
