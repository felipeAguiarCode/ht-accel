import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Style } from './car'
import { add, mat, trace, V, type Finish, type XYZ } from './geometry'
import { group, label } from './surfaces'
import { iris } from './graphics'

// Longitudinal eight. The bell mouths and primaries are on opposite faces
// of the same head. Both exhaust collectors pass below the cassette.
export function createEngine(body: T.Group, f: Finish) {
  const rack = group(body, 'Anthracite • Inline eight')
  function alloy(name: string, color: number, metal: number, roughness: number) {
    const m = mat(color, metal, roughness)
    m.name = name
    return m
  }
  const forged = alloy('I8 • Cast alloy', 0x636875, 0.72, 0.354)
  const titanium = alloy('I8 • Turned titanium', 0xb9bcc4, 0.89, 0.225)
  const gunmetal = alloy('I8 • Gunmetal', 0x343a45, 0.65, 0.295)
  const jacket = alloy('I8 • Ceramic cam cover', 0x532399, 0.47, 0.23)
  const hot = alloy('I8 • Inconel', 0xb68659, 0.84, 0.259)
  const heat = alloy('I8 • Heat tint', 0x594565, 0.86, 0.27)
  const pulse = alloy('I8 • Induction light', 0xb985ff, 0.14, 0.23)
  const red = alloy('I8 • Safety locks', 0xd23514, 0.32, 0.29)

  function billet(mat: T.Material, loc: XYZ, size: XYZ, radius = 0) {
    const shape = radius ? new RoundedBoxGeometry(...size, 1, radius) : new T.BoxGeometry(...size)
    return add(rack, 'Milled housing', shape, mat, ...loc)
  }
  function barrel(mat: T.Material, loc: XYZ, radius: number, height: number, n = 12) {
    return add(rack, 'Collar', new T.CylinderGeometry(radius, radius, height, n), mat, ...loc)
  }
  function hose(mat: T.Material, r: number, points: XYZ[], n = 13, sides = 7) {
    return trace(
      rack,
      'Line',
      mat,
      r,
      points.map((p) => V(...p)),
      sides,
      false,
      n,
    )
  }
  function spin(mat: T.Material, loc: XYZ, path: number[][], n = 24) {
    const shape = new T.LatheGeometry(
      path.map((p) => new T.Vector2(p[0], p[1])),
      n,
    )
    return add(rack, 'Turned stack', shape, mat, ...loc)
  }
  function bolt(x: number, y: number, z: number) {
    barrel(titanium, [x, y, z], 0.009, 0.008, 6)
    barrel(f.dark, [x, y + 0.004, z], 0.0042, 0.001, 6)
  }
  function rail(m: T.Material, loc: XYZ, r: number, length: number) {
    barrel(m, loc, r, length).rotation.z = Math.PI * 0.5
  }
  const bores = Array.from({ length: 8 }, (_, i) => 0.82 + i * 0.135)
  const throttle = group(rack, 'I8 • Butterfly shaft', true)
  throttle.position.set(0, 0.794, -0.234)
  const plates = bores.map((x) =>
    new T.CylinderGeometry(0.038, 0.038, 0.002, 20).translate(x, 0, 0),
  )
  const bronze = alloy('I8 • Throttle plates', 0xc49962, 0.72, 0.39)
  add(throttle, 'I8 • Eight throttle plates', mergeGeometries(plates), bronze)
  plates.forEach((g) => g.dispose())
  rail(gunmetal, [1.2925, 0.794, -0.234], 0.0044, 1.083)

  function block() {
    billet(gunmetal, [1.2925, 0.37, 0], [1.148, 0.076, 0.405], 0.019)
    for (const x of [0.871, 1.66]) {
      billet(gunmetal, [x, 0.298, 0], [0.302, 0.17, 0.381], 0.025)
    }
    billet(forged, [1.2925, 0.502, 0], [1.153, 0.32, 0.341], 0.031)
    billet(f.dark, [1.2925, 0.655, 0], [1.147, 0.038, 0.347], 0.01)
    billet(titanium, [1.2925, 0.688, 0], [1.146, 0.049, 0.353], 0.012)
    for (const x of bores) {
      billet(gunmetal, [x, 0.493, 0], [0.018, 0.289, 0.371])
      billet(forged, [x, 0.724, 0.035], [0.125, 0.11, 0.271], 0.009)
    }
    for (const z of [-0.352, 0.352]) {
      rail(gunmetal, [1.294, 0.31, z], 0.042, 1.37)
      for (const x of [0.776, 1.45, 1.809]) {
        billet(forged, [x, 0.314, z * 0.706], [0.063, 0.08, 0.264], 0.013)
      }
    }
  }
  function badge() {
    const plaque = label('I8 • Anthracite', 1536, 168, (c) => {
      c.fillStyle = '#0e1119'
      c.fillRect(0, 0, 1536, 168)
      c.fillStyle = '#f0f7ff'
      c.font = 'italic 900 114px Arial'
      c.textAlign = 'center'
      c.fillText('A N T H R A C I T E', 675, 124, 1070)
      c.fillRect(1243, 34, 4, 100)
      c.font = 'italic 900 120px Arial'
      c.fillText('I8', 1373, 127)
      iris(c, 82, 84, 58, '#e9f2fc', '#262944')
    })
    const face = new T.PlaneGeometry(0.69, 0.0755)
    add(rack, 'I8 identity', face, plaque, 1.2925, 0.8665, 0.011).rotation.x = -Math.PI / 2
  }
  function head() {
    billet(f.dark, [1.2925, 0.752, 0.011], [1.141, 0.108, 0.306], 0.022)
    billet(jacket, [1.2925, 0.793, 0.011], [1.132, 0.115, 0.288], 0.038)
    billet(gunmetal, [1.2925, 0.844, 0.011], [0.789, 0.041, 0.108], 0.014)
    billet(titanium, [1.2925, 0.862, 0.011], [0.708, 0.0075, 0.087], 0.003)
    badge()
    for (const side of [-1, 1]) {
      const z = 0.011 + 0.082 * side
      billet(gunmetal, [1.2925, 0.849, z], [0.993, 0.009, 0.023], 0.004)
      billet(pulse, [1.2925, 0.854, z], [0.963, 0.002, 0.008])
      billet(titanium, [1.2925, 0.849, z - 0.021 * side], [1.014, 0.007, 0.007])
      for (const x of bores) {
        barrel(gunmetal, [x, 0.846, z + 0.026 * side], 0.013, 0.008, 10)
        bolt(x, 0.851, z + 0.026 * side)
      }
      bolt(1.2925 + 0.371 * side, 0.866, 0.011)
    }
    for (let i = 0; i < 5; i++) {
      billet(titanium, [0.793 + i * 0.021, 0.851, 0.011], [0.009, 0.006, 0.095])
    }
    barrel(gunmetal, [1.769, 0.848, 0.011], 0.055, 0.012, 20)
    barrel(titanium, [1.769, 0.859, 0.011], 0.046, 0.014, 18)
    barrel(f.dark, [1.769, 0.866, 0.011], 0.036, 0.011, 8)
    billet(titanium, [1.769, 0.875, 0.011], [0.013, 0.012, 0.068], 0.005).rotation.y = 0.49
  }

  function intake(x: number) {
    const z = -0.234
    hose(
      forged,
      0.047,
      [
        [x, 0.586, -0.135],
        [x, 0.619, -0.203],
        [x, 0.661, z],
        [x, 0.742, z],
      ],
      7,
      12,
    )
    barrel(gunmetal, [x, 0.72, z], 0.056, 0.057, 16)
    barrel(f.dark, [x, 0.744, z], 0.052, 0.029, 16)
    barrel(titanium, [x, 0.733, z], 0.058, 0.012, 16)
    // Rolled flared lip, inner wall and dark throttle bore.
    spin(
      titanium,
      [x, 0, z],
      [
        [0.047, 0.739],
        [0.047, 0.807],
        [0.049, 0.836],
        [0.056, 0.857],
        [0.062, 0.864],
        [0.062, 0.871],
        [0.059, 0.875],
        [0.055, 0.873],
        [0.048, 0.863],
        [0.043, 0.845],
        [0.041, 0.84],
      ],
    )
    spin(
      f.dark,
      [x, 0, z],
      [
        [0.041, 0.84],
        [0.04, 0.744],
      ],
      20,
    )
    spin(
      pulse,
      [x, 0, z],
      [
        [0.04, 0.839],
        [0.04, 0.832],
      ],
      20,
    )
    barrel(f.seal, [x, 0.746, z], 0.043, 0.006, 16)
    barrel(heat, [x, 0.773, z], 0.048, 0.011, 22)
    const injector = x - 0.018
    billet(f.dark, [injector, 0.74, -0.305], [0.045, 0.055, 0.055], 0.006)
    billet(red, [injector, 0.769, -0.312], [0.029, 0.006, 0.012])
    hose(
      jacket,
      0.006,
      [
        [injector, 0.747, -0.32],
        [x, 0.785, -0.362],
        [x + 0.034, 0.768, -0.397],
        [x + 0.047, 0.742, -0.419],
      ],
      9,
      6,
    )
  }
  function exhaust(x: number, index: number) {
    const bank = Math.floor(index / 4)
    const port = index % 4
    const center = 1.05 + bank * 0.54
    const z = port % 2 === 0 ? 0.289 : 0.359
    const destination = center + (port < 2 ? -0.035 : 0.035)
    const rise = 0.738 + (port === 1 || port === 2 ? 0.033 : 0)
    hose(
      hot,
      0.032,
      [
        [x, 0.67, 0.129],
        [x, 0.68, 0.197],
        [x, rise, 0.253],
        [0.75 * x + 0.25 * destination, rise - 0.012, z + 0.035],
        [0.38 * x + 0.62 * destination, 0.639, z + 0.048],
        [destination, 0.538, z],
        [destination, 0.459, z],
      ],
      17,
      10,
    )
    // Narrow weld beads at the manifold flanges.
    barrel(titanium, [x, 0.718, 0.233], 0.0337, 0.005, 16).rotation.x = 0.801
    barrel(heat, [x, 0.68, 0.189], 0.038, 0.033).rotation.x = 1.163
    barrel(titanium, [x, 0.679, 0.18], 0.042, 0.014).rotation.x = 1.163
    barrel(heat, [destination, 0.493, z], 0.036, 0.024, 10)
    billet(gunmetal, [x + 0.006, 0.801, 0.16], [0.043, 0.022, 0.036], 0.006)
    rail(gunmetal, [x + 0.052, 0.779, 0.219], 0.012, 0.019)
    hose(
      jacket,
      0.006,
      [
        [x, 0.8, 0.166],
        [x, 0.814, 0.19],
        [x + 0.039, 0.804, 0.215],
        [x + 0.052, 0.78, 0.221],
      ],
      8,
      6,
    )
  }
  function auxiliaries() {
    for (const center of [1.05, 1.59]) {
      barrel(gunmetal, [center, 0.456, 0.324], 0.096, 0.046, 16)
      spin(
        heat,
        [center, 0, 0.324],
        [
          [0.065, 0.345],
          [0.066, 0.391],
          [0.097, 0.435],
        ],
        16,
      )
    }
    hose(
      hot,
      0.053,
      [
        [1.05, 0.377, 0.324],
        [1.146, 0.281, 0.19],
        [1.23, 0.278, -0.2],
        [1.73, 0.393, -0.324],
        [1.935, 0.47, -0.32],
        [1.998, 0.47, -0.32],
      ],
      15,
      10,
    )
    hose(
      hot,
      0.053,
      [
        [1.59, 0.377, 0.324],
        [1.762, 0.385, 0.324],
        [1.896, 0.469, 0.32],
        [1.998, 0.47, 0.32],
      ],
      12,
      10,
    )
    rail(titanium, [1.2925, 0.779, 0.219], 0.009, 1.121)
    rail(gunmetal, [1.2925, 0.731, -0.419], 0.017, 1.166)
    rail(titanium, [1.2925, 0.71, -0.34], 0.016, 1.129)
    for (const x of [0.797, 1.02, 1.567, 1.787]) {
      rail(hot, [x, 0.731, -0.419], 0.023, 0.021)
      rail(jacket, [x, 0.71, -0.34], 0.022, 0.027)
    }
    for (const x of [0.696, 1.899]) {
      billet(gunmetal, [x, 0.529, 0], [0.115, 0.382, 0.413], 0.029)
      for (let i = -5; i <= 5; i++) {
        billet(forged, [x, 0.72, 0.03 * i], [0.093, 0.012, 0.01])
      }
      for (const s of [-1, 1]) {
        const z = s * 0.347
        barrel(gunmetal, [x, 0.566, z], 0.078, 0.297, 18)
        barrel(titanium, [x, 0.708, z], 0.081, 0.019, 18)
        barrel(f.dark, [x, 0.735, z], 0.065, 0.039, 18)
        barrel(jacket, [x, 0.754, z], 0.059, 0.013, 18)
        barrel(titanium, [x, 0.762, z], 0.046, 0.012, 18)
        barrel(gunmetal, [x, 0.774, z], 0.028, 0.017, 6)
        barrel(pulse, [x, 0.783, z], 0.014, 0.002, 12)
        hose(
          f.dark,
          0.017,
          [
            [x, 0.688, z],
            [x, 0.748, 0.251 * s],
            [x, 0.778, 0.19 * s],
            [1.2925 + 0.535 * Math.sign(x - 1), 0.77, 0.11 * s],
          ],
          9,
          8,
        )
      }
    }
    // A low longitudinal harness and service couplings along the frame edges.
    for (const s of [-1, 1]) {
      rail(forged, [1.302, 0.552, 0.452 * s], 0.018, 1.333)
      rail(f.dark, [1.307, 0.614, 0.441 * s], 0.016, 1.35)
      rail(jacket, [1.306, 0.639, 0.447 * s], 0.009, 1.347)
      for (const x of [0.89, 1.29, 1.69]) {
        billet(titanium, [x, 0.592, 0.45 * s], [0.032, 0.135, 0.044], 0.008)
        bolt(x, 0.663, 0.45 * s)
      }
    }
  }
  block()
  head()
  bores.forEach(intake)
  bores.forEach(exhaust)
  auxiliaries()

  function setBoost(value: number) {
    throttle.rotation.x = 0.16 + 1.365 * value
    pulse.emissiveIntensity = 0.29 + 4.3 * value * value
    hot.emissiveIntensity = 0.17 * value ** 4
  }
  function setStyle(style: Style) {
    jacket.color.setHex({ plain: 0x5f239b, veil: 0x047777, solar: 0xe65c09 }[style])
    pulse.color.setHex({ plain: 0xc085ff, veil: 0x31f9eb, solar: 0xffc545 }[style])
    pulse.emissive.copy(pulse.color)
    hot.emissive.setHex(0xff390c)
  }
  setStyle('plain')
  setBoost(0)
  return { setStyle, setBoost }
}
