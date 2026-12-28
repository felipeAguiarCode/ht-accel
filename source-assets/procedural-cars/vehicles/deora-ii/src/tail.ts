import * as T from 'three'
import { V, PI, mix, mat, sweep, patch, add, tex, haloTexture, type Finish } from './geometry'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { group, label } from './surfaces'
import type { Style } from './car'

export function rearFace(y: number, z: number) {
  return V(2.405 - 0.075 * (z / 0.94) ** 2 - 0.038 * ((y - 0.55) / 0.44) ** 2, y, z)
}

const face = (y: number, z: number, dx = 0) => rearFace(y, z).add(V(dx, 0, 0))
const opening = { bottom: 0.182, top: 0.703, half: 0.618, corner: 0.039 }
function halfWidth(y: number) {
  const { bottom, top, half, corner } = opening
  const d = Math.max(0, Math.max(bottom - y, y - top) + corner)
  return half - corner + Math.sqrt(Math.max(0, corner * corner - d * d))
}
function material(name: string, color: number, metal: number, rough: number) {
  const m = mat(color, metal, rough)
  m.name = 'Deora II • ' + name
  return m
}

function rearSkin(root: T.Group, f: Finish) {
  const { bottom, top, half, corner } = opening
  const inset = half - corner
  const patches = group(root, 'Deora II • fascia')
  const panel = (
    m: T.Material,
    a: number,
    b: number,
    n: number,
    offset: (y: number, z: number) => number = () => 0,
  ) => {
    patch(patches, 'Apron', m, n, 64, (u, v) => {
      const y = mix(a, b, u),
        z = mix(-0.94, 0.94, v)
      return face(y, z, offset(y, z))
    })
  }
  const lower = (y: number, z: number) =>
    0.035 * Math.sin((PI * (y - 0.112)) / (bottom - 0.112)) * (1 - (z / 0.94) ** 8)
  const accent = f.paint.clone()
  accent.name = 'Deora II • bumper trim'
  panel(f.paint, 0.112, 0.13, 4, lower)
  panel(accent, 0.13, bottom, 9, lower)
  panel(f.paint, top, 0.986, 18)
  const pockets = [bottom, bottom + corner, 0.235, top - corner, top]
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const h = (u: number) =>
        mix(pockets[i], pockets[i + 1], i === 1 || i === 2 ? u : (1 - Math.cos(PI * u)) / 2)
      const coat = i < 2 ? accent : f.paint
      patch(
        patches,
        'Rear quarter',
        coat,
        18,
        16,
        (u, v) => {
          const y = h(u),
            z = s * mix(halfWidth(y), 0.94, v)
          return face(y, z)
        },
        s < 0,
      )
      const flange = (u: number, v: number) => {
        const y = h(u),
          z = s * halfWidth(y)
        return face(y, z).lerp(V(2.232, y, z), v)
      }
      patch(patches, 'Aperture edge', coat, 18, 3, (u, v) => flange(u, v * 0.19))
      patch(patches, 'Aperture return', f.dark, 18, 2, (u, v) => flange(u, mix(0.19, 1, v)))
      sweep(patches, 'Rolled lip', coat, 0.0045, (t) => flange(t, 0), 18)
    }
  }
  for (const y of [bottom, top]) {
    const flange = (u: number, v: number) => {
      const z = mix(-inset, inset, u)
      return face(y, z).lerp(V(2.232, y, z), v)
    }
    const coat = y === bottom ? accent : f.paint
    patch(patches, 'Aperture edge', coat, 52, 2, (u, v) => flange(u, v * 0.17))
    patch(patches, 'Aperture return', f.dark, 52, 2, (u, v) => flange(u, mix(0.17, 1, v)))
    sweep(patches, 'Rolled lip', coat, 0.0045, (t) => flange(t, 0), 48)
  }
  // Close the underside and leave the central opening deep enough for four outlets.
  patch(patches, 'Lower valance', f.dark, 44, 3, (u, v) => {
    const z = mix(-0.94, 0.94, u)
    return face(0.112, z).lerp(V(2.17, 0.127, z), v)
  })
  const badge = label('Deora II • deck badge', 1024, 192, (c) => {
    c.fillStyle = '#eef0f8'
    c.font = 'italic 900 152px Arial'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.translate(512, 104)
    c.scale(973 / c.measureText('Deora II').width, 1.08)
    c.fillText('Deora II', 0, 0)
  })
  badge.metalness = 0.665
  badge.roughness = 0.235
  patch(patches, 'Deck signature', badge, 28, 6, (u, v) =>
    face(0.784 + v * 0.064, mix(0.19, -0.19, u), 0.003),
  )
  const builders = label('Deora II • coachbuilder', 512, 76, (c) => {
    c.fillStyle = 'white'
    c.font = 'italic 800 71px Arial'
    c.textAlign = 'center'
    c.fillText('F I V E   A X I S', 256, 64, 491)
  })
  patch(patches, 'Coachbuilder mark', builders, 18, 6, (u, v) => {
    const y = 0.135 + 0.026 * v,
      z = mix(0.086, -0.086, u)
    return face(y, z, lower(y, z) + 0.0015)
  })
  return (style: Style) => {
    accent.copy(style === 'teku' ? f.accent : f.paint)
    accent.name = 'Deora II • bumper trim'
    badge.color.setHex(style === 'teku' ? 0x152d62 : 0xfafafa)
    builders.color.setHex(0xf9f8ee)
  }
}

function reflector(red: boolean) {
  const m = material(red ? 'stop lens' : 'reversing lens', red ? 0xbd0611 : 0xeff3fb, 0.21, 0.188)
  m.map = tex(448, 448, (c) => {
    const grad = c.createRadialGradient(224, 224, 0, 224, 224, 224)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.27, '#ededed')
    grad.addColorStop(0.31, '#c7c7c7')
    grad.addColorStop(0.63, '#fefefe')
    grad.addColorStop(0.88, '#d1d1d1')
    grad.addColorStop(1, '#949494')
    c.fillStyle = grad
    c.fillRect(0, 0, 448, 448)
    c.lineWidth = 1.5
    for (let i = 0; i < 56; i++) {
      for (const sign of [0, 1]) {
        c.strokeStyle = sign ? '#ffffff55' : '#07081252'
        c.beginPath()
        c.moveTo(0, 8 * i + sign * 2)
        c.lineTo(448, 8 * i + sign * 2)
        c.moveTo(8 * i + sign * 2, 0)
        c.lineTo(8 * i + sign * 2, 448)
        c.stroke()
      }
    }
    for (const r of [51, 65, 146, 182, 198, 205, 210, 214]) {
      c.strokeStyle = '#ffffffa8'
      c.lineWidth = 2
      c.beginPath()
      c.arc(224, 224, r, 0, 2 * PI)
      c.stroke()
    }
  })
  if (red) {
    m.emissive.setHex(0xf00208)
    m.emissiveMap = m.map
  }
  return m
}

function lamps(root: T.Group, f: Finish) {
  const body = group(root, 'Deora II • lamp assemblies')
  const red = reflector(true),
    clear = reflector(false)
  const rim = material('lens bead', 0x48506a, 0.8, 0.236)
  const glow = new T.MeshBasicMaterial({
    map: haloTexture(),
    color: 0xff0d05,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  glow.name = 'Deora II • brake glow'
  for (const side of [-1, 1]) {
    for (const isRed of [true, false]) {
      const cy = isRed ? 0.822 : 0.838,
        cz = side * (isRed ? 0.815 : 0.59),
        r = isRed ? 0.111 : 0.09
      const p = (a: number, t: number, dx: number) =>
        face(cy + Math.cos(2 * PI * a) * t * r, cz + Math.sin(2 * PI * a) * t * r, dx)
      sweep(body, 'Lens weatherstrip', f.seal, 0.007, (u) => p(u, 1, 0.001), 57)
      sweep(body, 'Polished bezel', rim, 0.0035, (u) => p(u, 0.968, 0.005), 57)
      const lens = patch(body, 'Moulded reflector', isRed ? red : clear, 11, 64, (u, v) =>
        p(v, u * 0.959, 0.005 + 0.02 * (1 - u * u)),
      )
      const coords = lens.geometry.getAttribute('uv')
      for (let i = 0; i < coords.count; i++) {
        const a = coords.getY(i) * PI * 2,
          t = 0.5 * coords.getX(i)
        coords.setXY(i, 0.5 - t * Math.sin(a), 0.5 + t * Math.cos(a))
      }
      if (isRed) {
        patch(body, 'Brake falloff', glow, 8, 8, (u, v) =>
          face(cy + 0.412 * (v - 0.5), cz + 0.412 * (0.5 - u), 0.032),
        )
      }
    }
  }
  return (low: boolean, brake: boolean, high: boolean, park: boolean) => {
    const on = low || high || park
    red.emissiveIntensity = brake ? 1.49 : on ? 0.476 : 0.032
    glow.visible = brake || on
    glow.opacity = brake ? 0.5 : on ? 0.171 : 0
  }
}

// Each tip has a rolled, tapered wall and a separate blackened bore.
function outlet(g: T.Group, f: Finish, steel: T.Material, z: number) {
  const cy = 0.252
  const edge = 2.457 - 0.068 * z * z
  const curve = (u: number, v: number, a: number, b: number, ix: number, ox: number) => {
    const t = PI * 2 * u
    const sin = Math.sin(t),
      cos = Math.cos(t)
    const scale = (Math.abs(sin) ** 9 + Math.abs(cos) ** 9) ** (-1 / 9)
    const height = cos * scale,
      width = sin * scale
    const d = mix(a, b, v),
      dz = width * (0.131 - d)
    return V(mix(ix, ox, v) - 0.131 * z * dz + 0.008 * height, cy + height * (0.052 - d), z + dz)
  }
  const ring = (m: T.Material, a: number, b: number, x: number, w: number) =>
    patch(g, 'Rectangular tailpipe', m, 56, 2, (u, v) => curve(u, v, a, b, x, w))
  ring(steel, 0.01, 0, 2.26, edge - 0.004)
  ring(steel, 0, 0.002, edge - 0.004, edge)
  ring(steel, 0.002, 0.007, edge, edge)
  ring(steel, 0.007, 0.011, edge, edge - 0.006)
  ring(f.dark, 0.011, 0.014, edge - 0.006, edge - 0.065)
  ring(f.seal, 0.014, 0.016, edge - 0.065, 2.263)
}

function cooling(root: T.Group, f: Finish) {
  const g = group(root, 'Deora II • rear cooling')
  const slat = material('louvers', 0xd3d6d8, 0.712, 0.249)
  const brushed = material('alloy baffles', 0x9ea3aa, 0.587, 0.348)
  const exhaust = material('exhaust tips', 0xdadfe6, 0.911, 0.17)
  const box = (
    m: T.Material,
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    corner = 0.009,
  ) => {
    const mesh = corner
      ? new RoundedBoxGeometry(dx, dy, dz, 1, corner)
      : new T.BoxGeometry(dx, dy, dz)
    return add(g, 'Cooler', mesh, m, x, y, z)
  }
  box(f.seal, 2.208, 0.446, 0, 0.055, 0.55, 1.266, 0)
  box(f.dark, 2.255, 0.258, 0, 0.065, 0.129, 1.185, 0.013)
  for (const z of [-0.45, -0.15, 0.15, 0.45]) {
    outlet(g, f, exhaust, z)
    const x = 2.351 - 0.075 * z * z
    box(f.dark, 2.276, 0.507, z, 0.104, 0.392, 0.294, 0.016)
    box(brushed, x - 0.024, 0.507, z, 0.045, 0.371, 0.28, 0.016)
    box(f.dark, x - 0.004, 0.505, z, 0.013, 0.33, 0.233, 0.006)
    // Individual stamped cooling fins curl back into the recessed panel.
    for (let i = 0; i < 7; i++) {
      const h = 0.365 + i * 0.046
      const blade = (u: number, v: number) => {
        const s = 2 * u - 1
        const a = Math.sqrt(1 - 0.88 * s ** 10)
        return V(
          x + 0.005 + a * (0.025 - 0.019 * v + 0.005 * Math.sin(PI * v)),
          h + v * 0.035 * a,
          z + 0.121 * s,
        )
      }
      patch(g, 'Pressed vent', slat, 18, 6, blade, true)
      patch(g, 'Lower return', brushed, 18, 2, (u, v) =>
        blade(u, 0).lerp(V(x, h - 0.006, z + 0.121 * (2 * u - 1)), v),
      )
    }
    for (const side of [-1, 1])
      for (const t of [-1, 1]) {
        const bolt = add(
          g,
          'Panel bolt',
          new T.CylinderGeometry(0.005, 0.005, 0.005, 6),
          f.chrome,
          x,
          0.506 + side * 0.168,
          z + t * 0.123,
        )
        bolt.rotation.z = PI / 2
      }
  }
  return (style: Style) => {
    brushed.color.setHex(style === 'teku' ? 0x5b6475 : style === 'sunset' ? 0xb7a084 : 0x9ea3aa)
    slat.color.setHex(style === 'sunset' ? 0xf1ddbe : 0xd3d6d8)
    exhaust.color.setHex(style === 'teku' ? 0x9babbc : 0xe2e4e5)
  }
}

export function createTail(body: T.Group, f: Finish) {
  const g = group(body, 'Deora II • tail')
  const skin = rearSkin(g, f)
  const lights = lamps(g, f)
  const setCooling = cooling(g, f)
  const setStyle = (style: Style) => {
    skin(style)
    setCooling(style)
  }
  setStyle('plain')
  lights(false, false, false, false)
  return { setStyle, lights }
}
