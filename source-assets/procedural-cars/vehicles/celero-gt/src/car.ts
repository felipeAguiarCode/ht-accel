import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createCell } from './cell'
import { createCabin } from './cabin'
import { createEngine } from './engine'
import { createBody } from './body'
import { createWheels } from './wheels'
import { createLivery, COLORS } from './livery'
import { group } from './surfaces'
import { createFinish, clamp } from './geometry'
import { bakeOcclusion, bakeWheelOcclusion } from './occlusion'
export type Style = 'plain' | 'teku' | 'apex'

export function buildCeleroGT() {
  const car = new T.Group()
  car.name = 'Celero GT'
  const body = group(car, 'Body')
  const f = createFinish(),
    kit = createLivery(f)
  const {
    setStyle,
    lights,
    raiseSpoiler,

    setKit: setAero,
  } = createBody(body, car, f, kit)
  const engine = createEngine(body, f)
  const cabin = createCabin(body, f)
  cabin.wheel.userData.dynamic = false
  reduceBatches(cabin.wheel)
  cabin.wheel.userData.dynamic = true
  const cell = createCell(body, car, f, kit)
  const { setScreen, setHood } = cell
  for (const piece of [...cell.hinges, cell.lid]) reduceBatches(piece)
  reduceBatches(body)
  const openCell = cell.open
  function fit(mode: Style) {
    const root = new T.Group()
    root.name = 'Axles_' + mode
    const assembly = createWheels(root, mode)
    root.traverse(fixNormals)
    return { root, ...assembly }
  }
  const store = new Map<Style, ReturnType<typeof fit>>()
  let wheels = fit('plain')
  store.set('plain', wheels)
  car.add(wheels.root)
  let steering = 0
  function steer(t: number) {
    steering = clamp(t, -1, 1)
    cabin.wheel.rotation.z = steering * 1.32
    const a = 0.179 * steering

    const inverseRadius = Math.tan(a) / 2.727
    for (const hub of wheels.front)
      hub.rotation.y = Math.atan2(2.727 * inverseRadius, 1 - hub.position.z * inverseRadius)
  }
  function setWheels(mode: Style) {
    let selected = store.get(mode)
    if (!selected) {
      selected = fit(mode)
      store.set(mode, selected)
      bakeWheelOcclusion(selected.root)
    }
    if (wheels === selected) return
    car.remove(wheels.root)
    wheels = selected
    car.add(wheels.root)
    steer(steering)
  }
  let held = 0,
    load = 0
  function warm() {
    engine.setHeat(Math.max(held, load ** 3))
  }
  function setBoost(t: number) {
    held = t
    warm()
  }
  function setRPM(rpm: number, currentLoad: number) {
    load = currentLoad

    cabin.setDisplay(rpm, currentLoad)
    warm()
  }
  let mode: Style = 'plain',
    rgb = COLORS.plain,
    metal = 0.32,
    marks = true
  function refresh() {
    setAero(marks)
    kit.apply(rgb, metal, mode, marks)
  }
  function setPaint(color: number, metalness: number, style: Style) {
    mode = style
    rgb = color
    metal = metalness
    refresh()
    setStyle(mode)
    engine.setStyle(mode)
    cell.setStyle(mode)
    cabin.setStyle(mode)
  }
  function setKit(on: boolean) {
    if (marks === on) return
    marks = on
    refresh()
  }
  openCell(0)
  setPaint(rgb, metal, 'plain')
  lights(false)
  setBoost(0)
  car.traverse(fixNormals)
  bakeOcclusion(car)
  car.updateMatrixWorld(true)
  return {
    car,
    body,
    lights,
    steer,
    setRPM,
    setPaint,
    setScreen,
    setWheels,
    setKit,
    setBoost,
    raiseSpoiler,
    openCell,
    setHood,
  }
}

function fixNormals(o: T.Object3D) {
  if (!(o instanceof T.Mesh)) return
  const m = o.material as T.Material
  if (!m.name) m.name = o.name || 'Trim'
  const a = o.geometry.getAttribute('normal')
  if (!a) return
  const v = new T.Vector3()
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i)
    if (Math.abs(v.lengthSq() - 1) < 1e-6) continue
    if (v.lengthSq() < 1e-9 && i > 0) v.fromBufferAttribute(a, i - 1)
    if (!(v.lengthSq() > 1e-9)) v.set(0, 1, 0)
    v.normalize()
    a.setXYZ(i, v.x, v.y, v.z)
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
      if (node.userData.dynamic || node.userData.raceMark) return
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
