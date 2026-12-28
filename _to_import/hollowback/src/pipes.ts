import * as T from 'three'
import { V, PI, trace, add, mat, patch, oval, mix, sweep, type Finish } from './geometry'
import { group, facets } from './surfaces'
import type { Style } from './car'
export function createPipes(body: T.Group, f: Finish) {
  const root = group(body, 'Hollowback • lake pipes')
  const collar = mat(0xa8a6ac, 0.77, 0.24),
    ceramic = mat(0xd1d1d5, 0.878, 0.16)
  collar.name = 'Header • coupling'
  ceramic.name = 'Hollowback • side exhaust'
  const hot = mat(0xcd4111, 0.1, 0.552)
  hot.name = 'Afterburner • heat'
  const { seal, dark, chrome } = f
  for (const s of [-1, 1]) {
    const { beam } = facets(root, s)
    const at = (x: number, y: number, z: number) => V(x, y, z * s)
    const collector = at(-0.866, 0.274, 0.57)
    trace(
      root,
      'Exhaust • collector',
      collar,
      0.066,
      [collector, at(-0.882, 0.239, 0.831), at(-0.87, 0.224, 1.013), at(-0.773, 0.225, 1.044)],
      12,
    )
    beam(dark, [-0.862, 0.222, 1.013], [0.818, 0.222, 1.046], 0.094)
    // Four horizontal primaries emerge into individual, slash-cut outlets per bank.
    for (let k = 0; k < 4; k++) {
      const x = 0.368 + 0.139 * k,
        a = k % 2,
        h = 0.179 + a * 0.089,
        z = 1.04 + 0.058 * Math.floor(k / 2)
      const p = at(x, 0.224, 1.191)
      const dir = V(0.438, 0, s * 0.899).normalize()
      const tube = [
        at(-0.854, 0.222, 0.91),
        at(-0.82, h, z - 0.041),
        at(-0.697, h, z),
        at(-0.148, h, z + 0.015),
        at(0.22, h, z + 0.022),
        at(x - 0.09, h, z + 0.027),
        p.clone().addScaledVector(dir, -0.062),
        p,
      ]
      trace(root, 'Swept header', ceramic, 0.044, tube, 16, false, 56)
      const axis = V(0, 1, 0),
        perp = V(-0.899, 0, 0.438 * s)
      const bell = (u: number, r: number, d: number) => {
        const q = 2 * PI * u
        return p
          .clone()
          .addScaledVector(dir, d)
          .addScaledVector(axis, r * Math.cos(q))
          .addScaledVector(perp, r * Math.sin(q))
      }
      const turned = (name: string, m: T.Material, profile: number[][]) => {
        patch(root, name, m, 32, profile.length - 1, (u, v) => {
          const [r, d] = profile[Math.round(v * (profile.length - 1))]
          return bell(u, r, d)
        })
      }
      turned('Outlet • rolled lip', ceramic, [
        [0.044, -0.052],
        [0.051, -0.029],
        [0.052, 0.013],
        [0.05, 0.019],
        [0.043, 0.019],
        [0.04, 0.015],
      ])
      turned('Ceramic insert', seal, [
        [0.04, 0.015],
        [0.038, -0.024],
        [0.001, -0.026],
      ])
      turned('Combustion', hot, [
        [0.035, -0.016],
        [0.02, -0.014],
        [0.001, -0.016],
      ])
      sweep(root, 'Ridge', chrome, 0.0025, (u) => bell(u, 0.052, -0.018), 32)
    }
    for (const x of [-0.724, -0.657, 0.151, 0.212]) {
      const r = 0.11
      const clip = (u: number, v: number) => {
        const a = mix(-1.33, 1.33, u)
        return at(x + 0.041 * v, 0.219 + r * 0.919 * Math.sin(a), 1.067 + r * Math.cos(a))
      }
      patch(root, 'Exhaust hanger', collar, 27, 4, clip)
      for (const v of [0, 1]) sweep(root, 'Flange', chrome, 0.004, (u) => clip(u, v), 22)
      oval(root, 'Rivet', chrome, clip(0.48, 0.51), 0.012, 0.012, 0.008, 12)
    }
    // A perforated heat shield over the upper channel.
    const shield = mat(0xb2b4b9, 0.79, 0.267)
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 64
    const c = canvas.getContext('2d')!
    c.fillStyle = '#fbfcff'
    c.fillRect(0, 0, 768, 64)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.arc(11 + i * 24 + 7 * (j % 2), 13 + j * 19, 6, 0, 2 * PI)
        c.fill()
      }
    shield.map = new T.CanvasTexture(canvas)
    shield.map.colorSpace = T.SRGBColorSpace
    shield.name = 'Heat screen'
    shield.alphaTest = 0.42
    patch(root, 'Bridge shield', shield, 42, 9, (u, v) =>
      at(
        -0.646 + 0.783 * u,
        0.222 + 0.098 * Math.cos(v * 1.298),
        1.066 + 0.106 * Math.sin(v * 1.298),
      ),
    )
    for (const t of [0, 1]) {
      const gasket = add(
        root,
        'Flex joint',
        new T.TorusGeometry(0.073, 0.01, 8, 26),
        chrome,
        -0.84 + 0.036 * t,
        0.22,
        0.972 * s,
      )
      gasket.rotation.y = PI * 0.114
    }
  }
  return {
    setStyle: (mode: Style) => {
      ceramic.color.setHex(mode === 'pulse' ? 0xc8b0ed : mode === 'rally' ? 0x797d84 : 0xeae8e9)
      collar.color.setHex(mode === 'pulse' ? 0x651faf : mode === 'rally' ? 0x37363b : 0x848997)
      hot.color.setHex(mode === 'pulse' ? 0x4e0b81 : 0x340b06)
      hot.emissive.setHex(mode === 'pulse' ? 0xe02aff : mode === 'rally' ? 0xff3811 : 0xff8616)
    },
    setBoost: (v: number) => {
      hot.emissiveIntensity = 0.059 + v * 5.5
    },
  }
}
