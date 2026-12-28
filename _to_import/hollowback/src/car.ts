import { bakeOcclusion, bakeWheelOcclusion } from './occlusion'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createChassis } from './chassis'
import { createEngine } from './engine'
import { createTail } from './tail'
import { createNose } from './nose'
import { createWheels } from './wheels'
import { createCore } from './core'
import { createFinish } from './geometry'
export type Style = 'plain' | 'pulse' | 'rally'

export function buildHollowback() {
  const car = new T.Group(),
    body = new T.Group()
  car.name = 'Hollowback'
  body.name = 'Body'
  car.add(body)
  const f = createFinish()
  const chassis = createChassis(body, car, f)
  const engine = createEngine(body, f)
  const tail = createTail(body, f)
  const nose = createNose(body, f)
  const core = createCore(body, f)
  const { setScreen, openDoors } = chassis
  const { setHood, raiseSpoiler } = chassis
  const active = [chassis, engine, tail, nose, core]
  function setKit(on: boolean) {
    for (const part of [chassis, nose, tail]) part.setKit(on)
  }
  let boost = 0,
    load = 0
  function updateBoost() {
    for (const part of active) part.setBoost(Math.max(boost, load * 0.909))
  }
  function setBoost(level: number) {
    boost = level
    updateBoost()
  }
  function setRPM(rpm: number, value: number) {
    load = value
    core.setRPM(rpm, load)
    updateBoost()
  }
  car.updateMatrixWorld(true)
  reduceBatches(body)
  for (const name of ['Door_L', 'Door_R', 'Bonnet', 'Wing']) {
    const frame = car.getObjectByName(name)
    if (frame instanceof T.Group) reduceBatches(frame)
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
      carbon = style === 'rally'
    f.paint.color.setHex(pulse ? 0xff6307 : carbon ? 0x17181c : rgb)
    f.paint.metalness = pulse ? 0.29 : carbon ? 0.52 : metal
    f.paint.roughness = pulse ? 0.235 : carbon ? 0.277 : 0.237
    f.paint.clearcoat = pulse ? 0.811 : carbon ? 0.565 : 0.83
    f.paint.clearcoatRoughness = pulse ? 0.11 : 0.109
    f.paint.name = { plain: 'Metal Maniacs', pulse: 'Acceleron', rally: 'Rally' }[style]
    f.accent.color.setHex(pulse ? 0xa557ff : carbon ? 0xef2025 : 0xc71d25)
    f.accent.metalness = carbon ? 0.33 : 0.39
    f.accent.emissive.copy(f.accent.color)
    f.accent.emissiveIntensity = 0.071
    f.accent.name = 'Hollowback • livery'
    f.orange.color.setHex(pulse ? 0xff4eab : carbon ? 0xf8e9d4 : 0xbbc4ce)
    f.orange.name = 'Hollowback • trim'
    for (const part of active) part.setStyle(style)
    updateBoost()
  }
  openDoors(0)
  setHood(true)
  raiseSpoiler(0)
  setPaint(0xd90e1c, 0.376, 'plain')
  lights(false)
  bakeOcclusion(car)
  return {
    car,
    body,
    lights,
    setRPM,
    setBoost,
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
      o.children.length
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
