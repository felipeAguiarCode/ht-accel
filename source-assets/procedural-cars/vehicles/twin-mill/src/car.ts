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
export type Style = 'plain' | 'teku' | 'metal'

export function buildTwinMill() {
  const car = new T.Group(),
    body = new T.Group()
  car.name = 'Twin Mill'
  body.name = 'Body'
  car.add(body)
  const f = createFinish()
  const chassis = createChassis(body, car, f)
  const engine = createEngine(body, f)
  const tail = createTail(body, f)
  const nose = createNose(body, f)
  const core = createCore(body, f)
  const { setGlazing, setCanopy } = chassis
  const { raiseSpoiler } = tail
  const active = [chassis, engine, tail, nose, core]
  const charged = [chassis, engine, core]
  function setKit(on: boolean) {
    for (const part of [chassis, nose, tail]) part.setKit(on)
  }
  let boost = 0,
    load = 0
  function updateBoost() {
    for (const part of charged) part.setBoost(Math.max(boost, load * 0.909))
  }
  function setBoost(level: number) {
    boost = level
    updateBoost()
  }
  let intakeOpen = false,
    rpmNow = 850
  function setIntakeClosed(closed: boolean) {
    intakeOpen = !closed
    engine.setRPM(rpmNow, intakeOpen ? 1 : load)
  }
  function setRPM(rpm: number, value: number) {
    load = value
    rpmNow = rpm
    engine.setRPM(rpm, intakeOpen ? 1 : load)
    core.setRPM(rpm, load)
    updateBoost()
  }
  car.updateMatrixWorld(true)
  reduceBatches(body)
  for (const name of ['Canopy']) {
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
    const race = style === 'teku',
      heavy = style === 'metal'
    f.paint.color.setHex(race ? 0xf3f4fb : heavy ? 0x292936 : rgb)
    f.paint.metalness = race ? 0.31 : heavy ? 0.623 : metal
    f.paint.roughness = heavy ? 0.294 : 0.205
    f.paint.clearcoat = heavy ? 0.516 : 0.84
    f.paint.clearcoatRoughness = 0.105
    f.paint.name = { plain: 'Candy Red', teku: 'Teku', metal: 'Metal Maniacs' }[style]
    f.accent.color.setHex(race ? 0xff7606 : heavy ? 0xff5a0a : 0xf2bf69)
    f.accent.metalness = 0.45
    f.accent.emissive.copy(f.accent.color)
    f.accent.emissiveIntensity = 0.08
    f.accent.name = 'Twin Mill • livery'
    f.orange.color.setHex(race ? 0x034dae : heavy ? 0xcc7f31 : 0x930500)
    f.orange.name = 'Twin Mill • trim'
    for (const part of active) part.setStyle(style)
    updateBoost()
  }
  setCanopy(0)
  setIntakeClosed(true)
  raiseSpoiler(0)
  setPaint(0xc90b13, 0.515, 'plain')
  setRPM(850, 0)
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
    setGlazing,
    setCanopy,
    setIntakeClosed,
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
