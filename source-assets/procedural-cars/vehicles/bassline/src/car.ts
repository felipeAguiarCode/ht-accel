import { createSoundstage } from './soundstage'
import { bakeOcclusion, bakeWheelOcclusion } from './occlusion'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createBody } from './body'
import { createPower } from './power'
import { createTail } from './tail'
import { createWheels } from './wheels'
import { createNose } from './nose'
import { createCabin } from './cabin'
import { createFinish } from './geometry'

export type Style = 'plain' | 'pulse' | 'apex'

export function buildBassline() {
  const car = new T.Group(),
    body = new T.Group()
  car.name = 'Bassline'
  body.name = 'Body'
  car.add(body)
  const f = createFinish()
  const side = createBody(body, car, f)
  const cabin = createCabin(body, f)

  const nose = createNose(body, f)
  const tail = createTail(body, f)
  const deck = createSoundstage(body, f)
  const engine = createPower(body, f)

  const { openDoors, setScreen, setHood } = side
  const { raiseSpoiler } = tail
  function setKit(on: boolean) {
    tail.setKit(on)
    nose.setKit(on)
    deck.setKit(on)
  }
  let bass = -1
  function setBass(level: number) {
    if (level === bass) return
    bass = level
    for (const part of [deck, nose, tail, cabin]) part.setBass(level)
  }
  function setRPM(rpm: number, load = 0) {
    cabin.setRPM(rpm, load)
  }
  car.updateMatrixWorld(true)
  reduceBatches(body)
  const controls = car.getObjectByName('Bassline • steering')
  if (controls instanceof T.Group) {
    controls.userData.dynamic = false
    reduceBatches(controls)
    controls.userData.dynamic = true
  }
  for (const name of ['Door_L', 'Door_R', 'Bonnet']) {
    const group = car.getObjectByName(name)
    if (group instanceof T.Group) reduceBatches(group)
  }
  const setup = (name: Style) => {
    const root = new T.Group()
    root.name = 'Axles_' + name
    return { root, ...createWheels(root, name) }
  }
  const sets = new Map<Style, ReturnType<typeof setup>>()
  let wheels = setup('plain')
  sets.set('plain', wheels)
  car.add(wheels.root)
  let rack = 0
  function steer(value: number) {
    rack = T.MathUtils.clamp(value, -1, 1)
    const angle = 0.111 * rack
    cabin.steer(angle * 6.8)
    const curve = Math.tan(angle) / 3.19
    for (const hub of wheels.front)
      hub.rotation.y = Math.atan2(3.19 * curve, 1 - hub.position.z * curve)
  }
  function setWheels(style: Style) {
    let chosen = sets.get(style)
    if (!chosen) {
      chosen = setup(style)
      sets.set(style, chosen)
      chosen.root.traverse(fixNormals)
      bakeWheelOcclusion(chosen.root)
    }
    if (chosen === wheels) return
    car.remove(wheels.root)
    wheels = chosen
    car.add(wheels.root)
    steer(rack)
  }
  function fixNormals(o: T.Object3D) {
    if (!(o instanceof T.Mesh)) return
    const material = o.material as T.Material
    if (!material.name) material.name = o.name || 'Trim'
    // Collapsed ends of parametric strips can have coincident vertices.
    const a = o.geometry.getAttribute('normal')
    const n = new T.Vector3()
    for (let i = 0; i < a.count; i++) {
      n.fromBufferAttribute(a, i)
      if (Math.abs(n.lengthSq() - 1) > 1e-6) {
        if (n.lengthSq() < 1e-9 && i > 0) n.fromBufferAttribute(a, i - 1)
        if (n.lengthSq() < 1e-9) n.set(0, 1, 0)
        n.normalize()
        a.setXYZ(i, n.x, n.y, n.z)
      }
    }
  }
  car.traverse(fixNormals)
  function lights(low: boolean, brake = false, high = false, park = false) {
    nose.lights(low, brake, high, park)

    tail.lights(low, brake, high, park)
  }
  function setPaint(rgb: number, metal: number, style: Style) {
    const pulse = style === 'pulse',
      apex = style === 'apex'
    f.paint.color.setHex(pulse ? 0x5013ae : apex ? 0xff5810 : rgb)
    f.paint.metalness = pulse ? 0.603 : apex ? 0.485 : metal
    f.paint.roughness = pulse ? 0.179 : apex ? 0.218 : 0.223
    f.paint.clearcoat = pulse ? 0.82 : 0.674
    f.paint.clearcoatRoughness = pulse ? 0.091 : 0.122
    f.paint.name = { plain: 'Teku', pulse: 'Pulse', apex: 'Apex' }[style]
    f.accent.color.setHex(pulse ? 0x9526cc : apex ? 0x0b1d48 : 0x104ccb)
    f.accent.name = 'Bassline • trim'
    f.orange.color.setHex(pulse ? 0x06eafe : apex ? 0xff7f0a : 0xff7309)
    for (const part of [side, nose, tail, engine, cabin, deck]) part.setStyle(style)
    setBass(0)
  }
  openDoors(0)
  setHood(true)

  raiseSpoiler(0)
  setPaint(0xf6f8ff, 0.32, 'plain')
  lights(false)
  bakeOcclusion(car)
  return {
    car,
    finish: f,
    body,
    lights,
    steer,
    setRPM,
    setBass,
    setPaint,
    setWheels,
    setKit,
    setScreen,
    openDoors,
    setHood,

    raiseSpoiler,
  }
}

// Merge fixed parts only. Wheel pivots, lenses, sprites and glass retain their transforms.
function reduceBatches(body: T.Group) {
  const groups = new Map<T.Material, T.Mesh[]>()
  body.updateWorldMatrix(true, true)
  const inverse = body.matrixWorld.clone().invert()
  body.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      o.material.transparent ||
      o.geometry.attributes.color ||
      o.children.length ||
      o.name === 'Tachometer needle'
    )
      return
    for (let node: T.Object3D | null = o; node; node = node.parent) {
      if (node.userData.dynamic) return
    }
    const current = groups.get(o.material) ?? []
    current.push(o)
    groups.set(o.material, current)
  })
  for (const [material, items] of groups) {
    if (items.length < 2) continue
    const parts = items.map((o) => {
      const g = o.geometry.clone() as T.BufferGeometry
      if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      if (!g.attributes.uv)
        g.setAttribute(
          'uv',
          new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2),
        )
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld))
      return g
    })
    const merged = mergeGeometries(parts)
    if (merged) {
      const obj = new T.Mesh(merged, material)
      obj.name = material.name || items[0].name
      body.add(obj)
      items.forEach((o) => {
        o.removeFromParent()
        o.geometry.dispose()
      })
    }
    parts.forEach((g) => g.dispose())
  }
  const empty: T.Group[] = []
  body.traverse((o) => {
    if (o instanceof T.Group && !o.children.length) empty.push(o)
  })
  empty.forEach((o) => o.removeFromParent())
}
