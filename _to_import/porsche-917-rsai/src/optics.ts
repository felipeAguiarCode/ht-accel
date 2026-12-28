import * as T from 'three'
import { V, add, mat, mix, trace, sweep, patch, oval, PI, type Finish } from './geometry'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
type Material = T.MeshStandardMaterial
export function createOptics(
  g: T.Group,
  f: Finish,
  nose: (z: number) => T.Vector3,
  accent: Material,
  marker: Material,
  carbon: Material,
  metal: Material,
  iris: T.Group,
) {
  const { dark, chrome, seal } = f
  const red = mat(0xad0006, 0.16, 0.2)
  red.name = 'RS • rear OLED'
  red.emissive.setHex(0xff0003)
  const led = mat(0xe1f7ff, 0.21, 0.146)
  led.name = 'RS • low beam'
  led.emissive.setHex(0xdaeeff)
  const high = led.clone()
  high.name = 'RS • main beam'
  const sapphire = mat(0x082037, 0.57, 0.19)
  sapphire.name = 'RS • sapphire sensor'
  const lens = f.glass.clone()
  lens.name = 'Smoked crystal'
  lens.color.setHex(0x0c131a)
  lens.opacity = 0.48
  lens.roughness = 0.08
  lens.side = T.DoubleSide
  lens.forceSinglePass = true
  const place = (z: number, y: number, dx = 0) => {
    const p = nose(z)
    return V(p.x + dx, y, z)
  }
  const front = (u: number, v: number, a = 0) => {
    const z = 0.978 * u
    const outer = nose(z * 0.971)
    const x = outer.x - 0.078 + 0.091 * v + 0.047 * u ** 18
    return V(x, 0.054 + 0.006 * u * u + 0.007 * v + a, z * (1 - 0.019 * v))
  }
  for (const delta of [0, -0.024])
    patch(
      g,
      'Carbon splitter',
      carbon,
      154,
      10,
      (u, v) => front(2 * u - 1, v * 5.34, delta),
      delta === 0,
    )
  patch(g, 'Splitter nose', metal, 150, 3, (u, v) => front(2 * u - 1, 0, -0.024 * v))
  sweep(g, 'Splitter lip', dark, 0.003, (u) => front(2 * u - 1, 0, 0), 142)
  // Large central mouth. Three separate levels keep the light blades inset.
  for (const s of [-1, 1]) {
    patch(g, 'Intake shadow', seal, 56, 12, (u, v) => {
      const z = u * s * 0.954
      return place(z, mix(0.052, nose(z).y + 0.002, v), 0.104 * (1 - v ** 8))
    })
    patch(g, 'Nose return', carbon, 60, 12, (u, v) => {
      const p = nose(s * 0.951 * u)
      return p.add(V(0.119 * v, -0.026 * (1 - (1 - v) ** 6), 0))
    })
    sweep(g, 'Upper lip', metal, 0.003, (u) => nose(s * 0.947 * u).add(V(-0.001, -0.007, 0)), 60)
    for (const y of [0.062, 0.071, 0.079, 0.087, 0.095, 0.103, 0.111, 0.119, 0.127, 0.135])
      sweep(g, 'Radiator', dark, 0.002, (t) => place(s * t * 0.537, y, 0.096))
    for (const z of [0.29, 0.543]) {
      patch(g, 'Vane', carbon, 7, 3, (u, v) =>
        place(s * (z + 0.008 * v), 0.062 + v * 0.086, 0.005 + 0.115 * u),
      )
      sweep(g, 'Titanium edge', metal, 0.003, (u) =>
        place(s * (z + 0.008 * u), 0.062 + u * 0.086, 0.005),
      )
    }
    const light = (u: number, v: number) => {
      const z = mix(0.55, 0.936, u) * s
      const top = nose(z)
      return place(
        z,
        mix(0.118 + u * 0.014, top.y - 0.009, v),
        -0.003 - 0.011 * Math.sin(v * PI) * Math.sin(u * PI),
      )
    }
    patch(g, 'Lens housing', dark, 48, 12, (u, v) => light(u, v).add(V(0.04, 0, 0)))
    patch(g, 'Headlight cover', lens, 48, 12, light, s < 0)
    for (let i = 0; i < 5; i++) {
      const u = 0.131 + 0.165 * i
      const p = light(u, 0.453).add(V(0.018, 0, 0))
      const ring = oval(g, 'Projector', chrome, p, 0.014, 0.019, 0.026, 24)
      ring.rotation.y = s * 0.26
      oval(g, 'Lens', sapphire, p.clone().add(V(-0.005, 0, 0)), 0.012, 0.0156, 0.023, 22)
      oval(
        g,
        'Emitter',
        i < 2 ? high : led,
        p.clone().add(V(-0.011, 0, 0)),
        0.008,
        0.009,
        0.0175,
        20,
      )
    }
    const boundary = [
      place(0.551 * s, 0.134, -0.006),
      light(0, 0.51),
      light(0.016, 0.88),
      light(0.071, 1),
      ...Array.from({ length: 17 }, (_, i) => light(0.101 + i * 0.048, 1)),
      light(0.926, 0.934),
      light(0.984, 0.776),
      light(1, 0.473),
      light(0.993, 0.211),
      place(0.916 * s, 0.109, -0.004),
      place(0.871 * s, 0.092, -0.004),
      place(0.79 * s, 0.083, -0.004),
    ]
    trace(g, 'Light bezel', seal, 0.0093, boundary, 10, false, 80)
    trace(
      g,
      'Running lights',
      marker,
      0.0055,
      boundary.map((q) => q.clone().add(V(-0.008, 0, s * 0.001))),
      12,
      false,
      80,
    )
    for (const d of [-0.015, -0.009])
      sweep(g, 'Corner marker', d < -0.01 ? accent : marker, 0.004, (t) =>
        front(s * (0.601 + t * 0.182), 0, d).add(V(-0.003, 0, 0)),
      )
    const cheek = (u: number, v: number) => {
      const x = mix(-2.2, -1.574, u),
        z = 0.957 + 0.03 * Math.sin(PI * u) - 0.095 * u ** 8
      return V(x, 0.074 + v * (0.069 + 0.074 * u), s * (z - 0.042 * v))
    }
    patch(g, 'Front cheek', carbon, 39, 10, cheek)
    sweep(g, 'Front canard', metal, 0.004, (t) => cheek(t, 0))
    const lightBar = (v: number) =>
      V(2.362 - 0.008 * v * v, 0.35 + 0.009 * v * v, s * (0.027 + v * 0.544))
    for (const y of [-0.008, 0.008])
      sweep(g, 'Rear light strip', red, 0.004, (v) => lightBar(v).add(V(0, y, 0)))
    for (let i = 0; i < 16; i++) {
      const p = lightBar(0.376 + i * 0.039)
      add(g, 'Tail lamp', new RoundedBoxGeometry(0.009, 0.014, 0.011, 1, 0.001), red, p.x, p.y, p.z)
    }
    // The camera pods sit in the intake in the shadow of the painted crossbar.
    const p = place(0.445 * s, 0.107, 0.032)
    add(
      iris,
      'Radar housing',
      new RoundedBoxGeometry(0.124, 0.057, 0.092, 2, 0.012),
      dark,
      p.x + 0.048,
      p.y,
      p.z,
    )
    patch(g, 'Air dam', carbon, 44, 6, (u, v) =>
      place(s * mix(0.553, 0.942, u), mix(0.057, 0.15, v), 0.032),
    )
    patch(g, 'Corner radius', carbon, 22, 6, (u, v) =>
      place(s * (0.932 + u * 0.008), mix(0.054, 0.176, v), 0.25 * u),
    )
    sweep(g, 'Cooling guide', metal, 0.0025, (t) => place(s * mix(0.721, 0.901, t), 0.075, 0.028))
    oval(iris, 'Forward camera', metal, p, 0.038, 0.03, 0.043, 24)
    for (const [r, x, m] of [
      [0.022, -0.026, dark],
      [0.016, -0.029, chrome],
      [0.013, -0.032, sapphire],
    ] as const)
      oval(iris, 'IR array', m, p.clone().add(V(x, 0, 0)), 0.011, r, r, 20)
    const q = V(2.354, 0.239, s * 0.487)
    oval(iris, 'Rear camera', dark, q, 0.015, 0.033, 0.043)
    oval(iris, 'Rear vision', sapphire, q.clone().add(V(0.012, 0, 0)), 0.01, 0.019, 0.019)
  }
  return (on: boolean, brake = false, brights = false, park = false) => {
    high.emissiveIntensity = brights ? 5.2 : 0.012
    led.emissiveIntensity = on ? 3 : 0.061
    red.emissiveIntensity = brake ? 4.2 : on || park ? 1.82 : 0.438
    marker.emissiveIntensity = on || park ? 1.471 : 0.375
  }
}
