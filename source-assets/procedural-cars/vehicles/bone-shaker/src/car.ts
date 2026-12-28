import { createFrame } from './frame'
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
export type Style = 'plain' | 'maniacs' | 'teku'

export function buildBoneShaker() {
  const car = new T.Group(),
    body = new T.Group()
  car.name = 'Bone Shaker'
  body.name = 'Body'
  car.add(body)
  const f = createFinish()
  createFrame(body, f)
  const chassis = createChassis(body, car, f)
  const engine = createEngine(body, f)
  const tail = createTail(body, f)
  const nose = createNose(body, f)
  const core = createCore(body, f)
  const { setScreen, openDoors } = chassis
  const { setRoof } = chassis
  const active = [chassis, engine, tail, nose, core]
  function setKit(on: boolean) {
    for (const part of [chassis, nose, tail, engine]) part.setKit(on)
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
    engine.setRPM(rpm, load)
    updateBoost()
  }
  car.updateMatrixWorld(true)
  reduceBatches(body)
  for (const name of ['Door_L', 'Door_R', 'Roof', 'Tailgate']) {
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
    const maniacs = style === 'maniacs',
      teku = style === 'teku'
    f.paint.color.setHex(maniacs ? 0x161519 : teku ? 0xf8f8f0 : rgb)
    f.paint.metalness = maniacs ? 0.43 : teku ? 0.305 : metal
    f.paint.roughness = maniacs ? 0.38 : 0.22
    f.paint.clearcoat = maniacs ? 0.33 : 0.785
    f.paint.clearcoatRoughness = maniacs ? 0.29 : 0.132
    f.paint.name = { plain: 'Candy Apple', maniacs: 'Black Flame', teku: 'Pearl' }[style]
    f.accent.color.setHex(maniacs ? 0xff630b : teku ? 0x0750c9 : 0xe9af56)
    f.accent.metalness = 0.49
    f.accent.name = 'Bone Shaker • pinstripe'
    f.orange.color.setHex(maniacs ? 0xcc2111 : teku ? 0xff6413 : 0xfff3dc)
    f.orange.name = 'Bone Shaker • trim'
    for (const part of active) part.setStyle(style)
    updateBoost()
  }
  openDoors(0)
  setRoof(false)
  tail.setTailgate(0)
  setPaint(0xb20e1b, 0.44, 'plain')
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
    setRoof,
    setTailgate: tail.setTailgate,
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
