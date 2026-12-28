import * as T from 'three'
import { type Finish, mat, sweep, patch, V, PI, mix, haloTexture, add, oval } from './geometry'
import { deck, shoulder } from './shape'

export function createLights(body: T.Group, f: Finish, carbon: T.Material) {
  const glass = f.glass.clone()
  glass.name = 'Perspex headlamp cover'
  glass.color.setHex(0x344153)
  glass.opacity = 0.433
  glass.roughness = 0.107
  const led = mat(0xe8f6ff, 0.53, 0.14),
    main = mat(0x777f94, 0.615, 0.168),
    high = main.clone()
  const tail = mat(0xc1050a, 0.32, 0.227),
    stop = mat(0x8c030c, 0.358, 0.258)
  const black = mat(0x050610, 0.35, 0.243),
    bezel = mat(0x414556, 0.927, 0.209)
  const rings = mat(0x96b4de, 0.781, 0.131)
  main.name = 'Low beam'
  high.name = 'High beam'
  led.name = 'Position lamps'
  stop.name = 'Brake strip'
  tail.name = 'Tail LED'
  const spriteMap = haloTexture(),
    glow = new T.SpriteMaterial({
      map: spriteMap,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0xa3dbff,
    })
  const flare = new T.SpriteMaterial({
    map: spriteMap,
    depthWrite: false,
    blending: T.AdditiveBlending,
    color: 0xff1c13,
  })
  function halo(m: T.SpriteMaterial, p: T.Vector3, w: number, h: number) {
    const sprite = new T.Sprite(m)
    body.add(sprite)
    sprite.position.copy(p)
    sprite.scale.set(w, h, 1)
  }
  for (const s of [-1, 1]) {
    function perimeter(u: number, v: number, offset: number) {
      const x = mix(-2.083, -1.352, u)
      const spread = Math.sin(u * PI) ** 0.68
      const center = 0.506 + 0.436 * (1 - (1 - u) ** 2) - 0.069 * u ** 4
      const radius = 0.181 * spread * (1 - 0.362 * u)
      const z = Math.min(shoulder(x) - 0.007, center + radius * (2 * v - 1))
      return deck(x, z, s, 0.008 + offset * spread * Math.sin(PI * v))
    }
    patch(body, 'Dark headlight pocket', black, 48, 21, (u, v) => perimeter(u, v, 0.025), s > 0)
    patch(body, 'Smoked fairing', glass, 48, 22, (u, v) => perimeter(u, v, 0.094), s > 0)
    for (const v of [0, 1]) {
      sweep(body, 'Lamp ring', black, 0.011, (t) => perimeter(t, v, 0), 44)
      sweep(body, 'Bevel', bezel, 0.004, (t) => perimeter(t, v, 0).add(V(0, 0.01, 0)), 44)
    }
    sweep(body, 'Light guide', led, 0.008, (t) => perimeter(0.031 + 0.758 * t, 0.078, 0.094), 44)
    sweep(
      body,
      'Daylight return',
      led,
      0.006,
      (t) => perimeter(0.048 + 0.631 * t, 0.918, 0.094),
      44,
    )
    for (const [u, r] of [
      [0.276, 0.072],
      [0.566, 0.057],
    ]) {
      const center = perimeter(u, 0.5, 0.055)
      const module = new T.Group()
      body.add(module)
      module.position.copy(center)
      const normal = V(-0.728, 0.68, 0.111 * s).normalize()
      module.quaternion.setFromUnitVectors(V(0, 0, 1), normal)
      function rim(m: T.Material, radius: number, depth: number, z: number) {
        const element = add(
          module,
          'Ellipse projector',
          new T.TorusGeometry(r * radius, r * depth, 8, 42),
          m,
        )
        element.position.z = z
      }
      rim(bezel, 1, 0.133, -0.006)
      rim(f.chrome, 0.852, 0.068, 0.002)
      rim(rings, 0.71, 0.136, 0.004)
      rim(led, 0.632, 0.05, 0.009)
      oval(module, 'Projector cup', bezel, V(0, 0, -0.009), r, r, 0.029, 22)
      oval(
        module,
        'Biconvex lens',
        u < 0.5 ? main : high,
        V(0, 0, 0.007),
        r * 0.612,
        r * 0.612,
        0.023,
        26,
      )
      if (u < 0.5) halo(glow, center.addScaledVector(normal, 0.103), 0.787, 0.558)
    }
    for (let i = 0; i < 5; i++) {
      const u = 0.673 + i * 0.04
      sweep(
        body,
        'Reflector',
        f.chrome,
        0.005,
        (t) => perimeter(u + 0.012 * t, 0.214 + t * 0.452, 0.057),
        10,
      )
    }
    // Concave light bar follows the upper rear cut-off. Corner markers wrap
    // forward around the sides and a separate central line indicates braking.
    const lamp = (t: number, y = 0) =>
      V(
        2.165 - 0.133 * t * t - 0.174 * t ** 6,
        0.454 + 0.034 * t + 0.019 * Math.sin(PI * t) + y,
        s * mix(0.219, 0.815, t),
      )
    sweep(body, 'Lamp body', black, 0.052, (t) => lamp(t))
    for (const direction of [-1, 1]) {
      sweep(body, 'Rear light blade', tail, 0.012, (t) =>
        lamp(t, direction * 0.018).add(V(0.045, 0, s * 0.043 * t)),
      )
      sweep(body, 'Shadow lip', carbon, 0.007, (t) =>
        lamp(t, direction * 0.041).add(V(0.028, 0, s * 0.035 * t)),
      )
    }
    for (let i = 0; i < 22; i++) {
      const t = 0.014 + i * 0.045
      sweep(
        body,
        'LED prism',
        stop,
        0.0045,
        (j) => lamp(t + 0.013 * j, 0.028 * (j - 0.5)).add(V(0.047, 0, s * 0.043 * t)),
        4,
      )
    }
    sweep(body, 'Brake', stop, 0.009, (t) => V(2.188 - 0.014 * t * t, 0.527, s * 0.244 * t))
    halo(flare, lamp(0.48).add(V(0.085, 0, 0.036 * s)), 0.821, 0.328)
  }
  function lights(on: boolean, brake = false, brights = false, park = false) {
    led.emissive.setHex(0xb8ecff)
    led.emissiveIntensity = on || park ? 2.95 : 0.146
    main.emissive.setHex(0xbee3ff)
    main.emissiveIntensity = on ? 5.2 : 0
    high.emissive.setHex(0xe0f2ff)
    high.emissiveIntensity = brights ? 8.1 : 0
    stop.emissive.setHex(0xff1203)
    stop.emissiveIntensity = brake ? 6.3 : 0.04
    tail.emissive.setHex(0xff0407)
    tail.emissiveIntensity = on || park ? 2.59 : 0.36
    glow.opacity = brights ? 1.57 : on ? 0.853 : 0
    flare.opacity = brake ? 1 : on || park ? 0.51 : 0
  }
  return lights
}
