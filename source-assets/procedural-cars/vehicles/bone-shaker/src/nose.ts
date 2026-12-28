import * as T from 'three'
import { sculptGrille } from './skull'
import { V, PI, add, mat, oval, trace, patch, haloTexture, tex, type Finish } from './geometry'
import { facets, group } from './surfaces'
import type { Style } from './car'

export function createNose(body: T.Group, f: Finish) {
  const g = group(body, 'Death mask')
  const nickel = mat(0xd3d6d6, 0.853, 0.251),
    enamel = mat(0xbfc3c4, 0.868, 0.221)
  const joints = mat(0x676361, 0.89, 0.302)
  nickel.name = 'Cast nickel • skull'
  enamel.name = 'Polished steel • jaw'
  add(g, 'Skull grille', sculptGrille(), nickel)
  const mesh = mat(0x232428, 0.59, 0.275)
  mesh.name = 'Woven steel • sockets'
  mesh.map = tex(512, 512, (c) => {
    c.fillStyle = '#050913'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 36; j++)
      for (let i = 0; i < 36; i++) {
        let x = i * 15 + (j % 2) * 7.5,
          y = j * 13
        c.strokeStyle = '#979fab'
        c.lineWidth = 2.2
        c.beginPath()
        c.arc(x, y, 6.7, 0, PI * 2)
        c.stroke()
      }
  })
  mesh.color.setHex(0x999ba5)
  const sockets = mat(0x0d0b09, 0.24, 0.43)
  const lamp = mat(0xe6d7b7, 0.26, 0.226)
  const ring = mat(0xf7f1d6, 0.69, 0.16)
  const lens = new T.MeshPhysicalMaterial({
    color: 0xe2f0ff,
    roughness: 0.1,
    clearcoat: 1,
    opacity: 0.19,
    transparent: true,
    depthWrite: false,
  })
  const glow = new T.SpriteMaterial({
    color: 0xffdfab,
    map: haloTexture(),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0,
  })
  const v8 = group(g, 'Radiator • brace')
  const ornament = group(g, 'Eye • halo', true)
  const eyeLight = mat(0x661103, 0.21, 0.265)
  eyeLight.name = 'Ignition • sockets'
  const lensRing = mat(0x333638, 0.61, 0.25)
  const halos: T.Sprite[] = []
  function round(
    parent: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
  ) {
    const a = add(parent, 'Bezels', new T.TorusGeometry(r, w, 8, 56), m, x, y, z)
    a.rotation.y = -PI / 2
  }
  for (const s of [-1, 1]) {
    const { beam } = facets(g, s)
    const { beam: brace } = facets(v8, s)
    // Polished rods from the temples to the firewall.
    brace(f.chrome, [-1.738, 0.819, 0.329], [-0.412, 0.915, 0.566], 0.013)
    brace(joints, [-1.738, 0.819, 0.329], [-1.61, 0.831, 0.355], 0.021)
    brace(f.chrome, [-1.75, 0.528, 0.195], [-1.605, 0.27, 0.357], 0.022)
    brace(nickel, [-1.722, 0.593, 0.18], [-1.67, 0.293, 0.272], 0.042, 0.027)
    // Curved mesh follows the temple without protruding beyond the brow.
    patch(
      g,
      'Socket • screen',
      mesh,
      32,
      22,
      (u, v) => {
        const t = 2 * u - 1
        const a = 0.188 + 0.128 * t
        const height = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t), 3))) * (0.11 + 0.013 * t)
        return V(
          -2.018 + 0.044 * t + 0.013 * t * t,
          0.694 + 0.427 * (a - 0.185) + height * (2 * v - 1),
          s * a,
        )
      },
      s < 0,
    )
    const inset = oval(
      g,
      'Nasal opening',
      sockets,
      V(-2.044, 0.553, s * 0.043),
      0.011,
      0.073,
      0.024,
    )
    inset.rotation.x = -s * 0.381
    trace(
      ornament,
      'Running light',
      eyeLight,
      0.006,
      [V(-2.047, 0.688, s * 0.093), V(-2.025, 0.746, s * 0.186), V(-1.998, 0.782, s * 0.259)],
      7,
      false,
      12,
    )
    // A separate pair of dental arches leaves a narrow open bite.
    for (let i = 0; i < 4; i++) {
      const a = 0.5 + i,
        z = 0.056 * a - 0.001 * i * i
      const x = -2.095 + 0.009 * a * a
      const tilt = -0.15 * a * s
      const tooth = oval(
        g,
        'Upper molar',
        enamel,
        V(x, 0.425 + 0.001 * i, s * z),
        0.052,
        0.074 - 0.003 * i,
        0.031,
        24,
      )
      tooth.rotation.y = tilt
      const jaw = oval(
        g,
        'Lower molar',
        nickel,
        V(x + 0.006, 0.344, s * z),
        0.052,
        0.047,
        0.031,
        24,
      )
      jaw.rotation.y = tilt
    }
    // Chromed phalanges curl over the lamp, with separate joints and thumb.
    beam(joints, [-1.792, 0.531, 0.249], [-1.792, 0.556, 0.513], 0.055, 0.037)
    beam(enamel, [-1.939, 0.511, 0.36], [-1.809, 0.543, 0.479], 0.035, 0.046)
    beam(f.chrome, [-1.812, 0.548, 0.461], [-1.74, 0.279, 0.365], 0.019)
    const cy = 0.542,
      cz = 0.504
    oval(g, 'Headlight cup', enamel, V(-1.891, cy, cz * s), 0.156, 0.131, 0.132)
    function disk(m: T.Material, x: number, r: number, width: number) {
      add(g, 'Headlamp', new T.CylinderGeometry(r, r, width, 52), m, x, cy, cz * s).rotation.z =
        PI / 2
    }
    disk(joints, -1.962, 0.135, 0.071)
    disk(f.chrome, -1.991, 0.138, 0.036)
    disk(f.seal, -2.01, 0.123, 0.006)
    round(g, enamel, -2.01, cy, cz * s, 0.128, 0.0095)
    disk(lamp, -2.016, 0.114, 0.008)
    round(g, ring, -2.02, cy, cz * s, 0.11, 0.005)
    round(g, lensRing, -2.021, cy, cz * s, 0.078, 0.002)
    round(g, lamp, -2.021, cy, cz * s, 0.057, 0.005)
    oval(g, 'Lens • bulb', lamp, V(-2.025, cy, cz * s), 0.021, 0.037, 0.037, 24)
    oval(g, 'Convex lens', lens, V(-2.016, cy, cz * s), 0.037, 0.116, 0.116)
    for (let j = -12; j <= 12; j++) {
      const z = 0.0086 * j,
        dy = Math.sqrt(0.113 ** 2 - z * z)
      trace(
        g,
        'Fresnel rib',
        ring,
        0.00115,
        [-1, -0.63, 0, 0.63, 1].map((t) =>
          V(-2.02 - ((0.032 * dy) / 0.113) * Math.sqrt(1 - t * t), cy + dy * t, s * (cz + z)),
        ),
        5,
        false,
        8,
      )
    }
    const light = new T.Sprite(glow)
    g.add(light)
    light.position.set(-2.071, cy, cz * s)
    light.scale.setScalar(0.873)
    halos.push(light)
    for (let j = 0; j < 4; j++) {
      const u = j - 1.5,
        z = cz + u * 0.044
      const h = cy + Math.sqrt(0.138 ** 2 - (z - cz) ** 2) + 0.015
      const ps = [
        V(-1.724, cy + 0.021, s * (0.363 + 0.028 * j)),
        V(-1.806, h - 0.013, s * z),
        V(-1.939, h, s * z),
        V(-1.987, h - 0.012, s * z),
        V(-2.029 + 0.006 * u * u, h - 0.054, s * z),
      ]
      for (let k = 1; k < ps.length; k++) {
        const dir = ps[k].clone().sub(ps[k - 1]),
          r = 0.0158 - (k === 4 ? 0.002 : 0)
        const o = add(g, 'Phalanx', new T.CylinderGeometry(r * 0.93, r, dir.length(), 10), nickel)
        o.position.copy(ps[k]).lerp(ps[k - 1], 0.5)
        o.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize())
        oval(g, 'Knuckle', enamel, ps[k], r * 1.37, r * 1.28, r * 1.28, 12)
      }
    }
    trace(
      g,
      'Thumb',
      nickel,
      0.021,
      [
        V(-1.749, 0.543, s * 0.352),
        V(-1.913, 0.533, s * 0.35),
        V(-2.021, 0.535, s * 0.367),
        V(-2.055, 0.566, s * 0.416),
      ],
      9,
      false,
      12,
    )
    oval(g, 'Thumb', enamel, V(-2.055, 0.566, s * 0.416), 0.024, 0.021, 0.025, 14)
  }
  patch(g, 'Jaw seam', joints, 44, 3, (u, v) => {
    const a = (u - 0.5) * 8
    return V(-2.135 + 0.009 * a * a, 0.375 + 0.009 * v, 0.053 * a)
  })
  const apron = group(g, 'Chin', true)
  patch(
    apron,
    'Chin • scoop',
    enamel,
    46,
    7,
    (u, v) => {
      const t = u * 2 - 1
      return V(
        -1.784 - 0.36 * v + 0.126 * t * t * v,
        0.298 - 0.026 * v + 0.015 * (1 - v) ** 2 + 0.041 * t * t,
        0.23 * t * (1 - 0.16 * v),
      )
    },
    true,
  )
  trace(
    apron,
    'Scoop • rolled edge',
    enamel,
    0.009,
    Array.from({ length: 23 }, (_, i) => {
      const u = (i - 11) / 11
      return V(-2.144 + 0.126 * u * u, 0.271 + 0.041 * u * u, 0.1932 * u)
    }),
    10,
    false,
    32,
  )
  for (const s of [-1, 1]) {
    const { beam } = facets(g, s)
    beam(joints, [-1.868, 0.224, 0.355], [-1.917, 0.283, 0.251], 0.028)
    beam(enamel, [-1.868, 0.224, 0.355], [-1.919, 0.236, 0.289], 0.033)
    beam(nickel, [-1.917, 0.235, 0.295], [-1.956, 0.343, 0.198], 0.032)
    add(
      g,
      'Frame cap',
      new T.CylinderGeometry(0.022, 0.025, 0.037, 6),
      enamel,
      -1.88,
      0.223,
      0.355 * s,
    ).rotation.z = PI / 2
  }
  const styleMap = {
    plain: [0xd6d8db, 0xffe6b8, 0xe51208],
    maniacs: [0xb08d58, 0xffb244, 0xff4105],
    teku: [0xcdd9eb, 0xb9edff, 0x009fff],
  }
  let style: Style = 'plain',
    active = true,
    level = 0,
    lit = false
  function setBoost(n: number) {
    level = n
    ornament.visible = (n > 0.05 || (lit && style !== 'plain')) && active
    eyeLight.emissiveIntensity = 0.98 + n * 4
    mesh.emissiveIntensity = 0.06 * n
  }
  function setStyle(name: Style) {
    style = name
    const [mask, light, iris] = styleMap[style]
    nickel.color.setHex(mask)
    nickel.roughness = style === 'maniacs' ? 0.319 : 0.245
    lamp.emissive.setHex(light)
    ring.emissive.setHex(light)
    glow.color.setHex(light)
    eyeLight.color.setHex(iris)
    eyeLight.emissive.setHex(iris)
    mesh.emissive.setHex(iris)
    setBoost(level)
  }
  function lights(low: boolean, _brake = false, high = false, park = false) {
    lit = low || high || park
    lamp.emissiveIntensity = high ? 5 : low ? 2.2 : park ? 0.084 : 0.045
    ring.emissiveIntensity = high ? 3 : low ? 1.7 : park ? 1.5 : 0.04
    glow.opacity = high ? 0.83 : low ? 0.512 : park ? 0.142 : 0
    halos.forEach((h) => {
      h.visible = lit
      h.scale.setScalar(high ? 1.33 : low ? 0.88 : 0.423)
    })
    setBoost(level)
  }
  return {
    setStyle,
    lights,
    setBoost,
    setKit(on: boolean) {
      active = on
      setBoost(level)
    },
  }
}
