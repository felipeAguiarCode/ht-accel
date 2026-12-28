import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Color } from 'three'

const variants = [
  ['', 'Celero GT • titanium', 0xbf171c, 0xe6101b],
  ['-teku', 'Teku • blue steel', 0x079dff, 0xff660e],
  ['-apex', 'Apex • forged graphite', 0xeeeaf5, 0xff388c],
]
const hubs = [
  ['FL', -1.364, 0.339, 0.846, 0.275],
  ['FR', -1.364, 0.339, -0.846, 0.275],
  ['RL', 1.363, 0.357, 0.833, 0.34],
  ['RR', 1.363, 0.357, -0.833, 0.34],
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

for (const [suffix, rim, ink, brakes] of variants) {
  for (const state of ['', '-exposicao']) {
    const file = 'celero-gt' + suffix + state + '.glb'
    test(file + ' • bitolas, sulcos, grafismos e rotação independente das rodas', () => {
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
        assert.ok(moving.has('Celero GT • tyre lettering'), key + ' • letras no flanco')
        const tyre = positions(moving.get('Celero GT • road tyre'))
        const ys = tyre.map((p) => p[1]),
          zs = tyre.map((p) => p[2])
        close(radius + Math.min(...ys), 0, key + ' • contato com a pista')
        close(Math.max(...ys), radius, key + ' • raio')
        close(Math.max(...zs) - Math.min(...zs), width, key + ' • largura do pneu')
        colour(parts(hub).get('Four piston calipers'), brakes)
        const accent = moving.get('Celero GT • rim accent')
        colour(accent, ink)
        const emitted = gltf.materials[accent.material].emissiveFactor ?? [0, 0, 0]
        assert.equal(emitted[2] > 0, suffix === '-teku', key + ' • aro luminoso')
        assert.equal(moving.has('Apex • white turbine'), suffix === '-apex' && key.startsWith('F'))
        const grooves = positions(moving.get('Water channels'))
        const corners = new Set(
          grooves
            .filter(([u, v, z]) => Math.abs(z) < width * 0.28 && Math.hypot(u, v) < radius - 0.005)
            .map(([, , z]) => z),
        )
        const channels = [...corners].sort((a, b) => a - b)
        assert.equal(channels.length, 8, key + ' • quatro canais de drenagem')
        for (const [i, ratio] of [-0.482, -0.151, 0.151, 0.482].entries()) {
          const inside = channels[2 * i],
            outside = channels[2 * i + 1]
          close(inside + outside, ratio * width, key + ' • posição do sulco')
          close(outside - inside, 0.0058, key + ' • largura do sulco')
        }
        assert.ok(moving.has('Vented rotor'), key + ' • disco de freio')
        assert.ok(
          positions(moving.get('Celero GT • tyre lettering')).every(
            ([u, v, z]) => Math.hypot(u, v) < radius && Math.abs(z - width / 2) < 0.001,
          ),
          key + ' • inscrições sobre a lateral do pneu',
        )
      }
    })
  }
}
