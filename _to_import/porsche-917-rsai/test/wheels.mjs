import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Color } from 'three'

const variants = [
  ['', 'RSAI • gunmetal barrel', 0xc5ff07],
  ['-gulf', '917 • Gulf magnesium', 0xff5b12],
  ['-hippie', '917 • gold turbofan', 0xb5ff18],
]
const hubs = [
  ['FL', -1.08, 0.345, 0.921, 0.368],
  ['FR', -1.08, 0.345, -0.921, 0.368],
  ['RL', 1.87, 0.409, 0.932, 0.439],
  ['RR', 1.87, 0.409, -0.932, 0.439],
]

const close = (actual, expected, label) =>
  assert.ok(Math.abs(actual - expected) < 1e-5, label + ' • ' + actual + ' ≠ ' + expected)

function readWheels(file) {
  const buffer = readFileSync(new URL('../dist/' + file, import.meta.url))
  const end = 20 + buffer.readUInt32LE(12)
  const gltf = JSON.parse(buffer.toString('utf8', 20, end))
  function node(name) {
    const found = gltf.nodes.filter((n) => n.name === name)
    assert.equal(found.length, 1, name)
    return found[0]
  }
  function parts(parent) {
    const result = new Map()
    for (const i of parent.children ?? []) {
      const mesh = gltf.meshes[gltf.nodes[i].mesh]
      for (const p of mesh?.primitives ?? []) result.set(gltf.materials[p.material].name, p)
    }
    return result
  }
  function positions(primitive) {
    const accessor = gltf.accessors[primitive.attributes.POSITION]
    assert.equal(accessor.componentType, 5126)
    assert.equal(accessor.type, 'VEC3')
    const view = gltf.bufferViews[accessor.bufferView]
    const offset = end + 8 + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
    return Array.from({ length: accessor.count }, (_, i) => {
      const start = offset + i * (view.byteStride ?? 12)
      return [0, 4, 8].map((k) => buffer.readFloatLE(start + k))
    })
  }
  function colour(primitive, hex) {
    const mat = gltf.materials[primitive.material]
    const values = mat.pbrMetallicRoughness.baseColorFactor
    new Color(hex).toArray().forEach((v, i) => close(values[i], v, mat.name))
  }
  return { node, gltf, parts, positions, colour }
}

for (const [suffix, rim, ink] of variants) {
  for (const state of ['', '-exposicao']) {
    const file = 'porsche-917-rsai' + suffix + state + '.glb'
    test(file + ' • bitolas, slicks, grafismos e rotação independente das rodas', () => {
      const { node, gltf, parts, positions, colour } = readWheels(file)
      assert.equal(gltf.nodes.filter((n) => n.name?.startsWith('Wheel_')).length, 4)
      for (const [key, x, radius, z, width] of hubs) {
        const hub = node('Hub_' + key),
          wheel = node('Wheel_' + key)
        assert.deepEqual(hub.translation, [x, radius, z], key)
        assert.ok(hub.children.includes(gltf.nodes.indexOf(wheel)), key)
        const moving = parts(wheel)
        assert.ok(parts(hub).has('Four piston calipers'), key + ' • pinça fixa')
        assert.ok(!moving.has('Four piston calipers'))
        assert.ok(moving.has(rim), key + ' • aro')
        assert.ok(moving.has('Porsche 917-RS • tyre lettering'), key + ' • letras no flanco')
        const tyre = positions(moving.get('Race slick'))
        const ys = tyre.map((p) => p[1]),
          zs = tyre.map((p) => p[2])
        close(radius + Math.min(...ys), 0, key + ' • contato com a pista')
        close(Math.max(...ys), radius, key + ' • raio')
        close(Math.max(...zs) - Math.min(...zs), width, key + ' • largura do pneu')
        const graphics = moving.get('917-RS • tread markers')
        colour(graphics, ink)
        const tread = positions(graphics).filter(([, , z]) => Math.abs(z) < 0.01)
        assert.ok(tread.length > 400, key + ' • faixa pontilhada e inscrição no centro do pneu')
        assert.ok(
          tread.every(([u, v]) => {
            const d = Math.hypot(u, v) - radius
            return d > 0 && d < 0.001
          }),
          key + ' • grafismos na superfície da banda',
        )
        const disc = !suffix && key.startsWith('R')
        assert.equal(moving.has('RSAI • carbon disc'), disc)
        assert.equal(moving.has('RSAI • acid sector'), disc)
        if (disc) colour(moving.get('RSAI • acid sector'), ink)
      }
    })
  }
}
