import {
  Color,
  Matrix4,
  Vector3,
  Quaternion,
  Box3,
  BufferGeometry,
  BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  DoubleSide,
  Raycaster,
} from 'three'
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'

function load(title, suffix) {
  const bytes = readFileSync(new URL('../dist/power-rage' + suffix + '.glb', import.meta.url))
  const jsonEnd = 20 + bytes.readUInt32LE(12)
  const data = JSON.parse(bytes.toString('utf8', 20, jsonEnd))
  const node = (name) => {
    const found = data.nodes.find((n) => n.name === name)
    assert.ok(found, title + ' • ' + name)
    return found
  }
  const hasMaterial = (name) => data.materials.some((m) => m.name === name)
  return { title, bytes, data, node, hasMaterial, bin: jsonEnd + 8 }
}

const editions = [
  {
    label: 'Normal',
    style: 'plain',
    suffix: '',
    panel: 'Teku',
    color: 0xf1f0e8,
    rim: 'Power Rage • CM6',
  },
  {
    label: 'Pulse',
    style: 'pulse',
    suffix: '-pulse',
    panel: 'Pulse',
    color: 0x3c176c,
    rim: 'Power Rage • Pulse',
  },
  {
    label: 'Carbon GT',
    style: 'carbon',
    suffix: '-carbon',
    panel: 'Carbon GT',
    color: 0xffb300,
    rim: 'Power Rage • Carbon',
  },
].map((config) => ({
  ...config,
  original: load(config.label, config.suffix),
  display: load('Exposição ' + config.label, config.suffix + '-exposicao'),
}))

const hubs = {
  FL: [-1.478, 0.401, 0.911],
  FR: [-1.478, 0.401, -0.911],
  RL: [1.459, 0.447, 0.938],
  RR: [1.459, 0.447, -0.938],
}
const hinges = {
  Door_L: { axis: 'y', angle: -1.09, side: 1, pivot: [-0.786, 0.354, 0.958] },
  Door_R: { axis: 'y', angle: 1.09, side: -1, pivot: [-0.786, 0.354, -0.958] },
  Bonnet: { axis: 'z', angle: -1.013, lift: 0.57, pivot: [-0.825, 0.923, 0] },
  Wing: { axis: 'z', angle: 0.22, lift: 0.025, pivot: [1.957, 1.304, 0] },
}
function close(actual, expected, label, tolerance = 1e-5) {
  assert.ok(Math.abs(actual - expected) < tolerance, label + ' • ' + actual + ' ≠ ' + expected)
}

// Read the native, potentially interleaved, float accessor without assuming
// that the first vector starts at the beginning of a binary buffer view.
function floats(model, index, type) {
  const { data, bytes, bin } = model
  const a = data.accessors[index]
  assert.equal(a.componentType, 5126)
  assert.equal(a.type, type)
  const view = data.bufferViews[a.bufferView]
  const start = bin + (view.byteOffset ?? 0) + (a.byteOffset ?? 0)
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type]
  const stride = view.byteStride ?? 4 * width
  assert.ok(a.count > 0)
  assert.ok((a.byteOffset ?? 0) + stride * (a.count - 1) + 4 * width <= view.byteLength)
  const result = new Float32Array(a.count * width)
  for (let i = 0; i < a.count; i++)
    for (let j = 0; j < width; j++)
      result[i * width + j] = bytes.readFloatLE(start + i * stride + j * 4)
  return result
}

function indices(model, index) {
  const { data, bytes, bin } = model
  const a = data.accessors[index]
  const view = data.bufferViews[a.bufferView]
  const start = bin + (view.byteOffset ?? 0) + (a.byteOffset ?? 0)
  const width = { 5121: 1, 5123: 2, 5125: 4 }[a.componentType]
  assert.equal(a.type, 'SCALAR')
  assert.ok(width && a.count > 0 && a.count % 3 === 0)
  assert.ok((a.byteOffset ?? 0) + a.count * width <= view.byteLength)
  return Uint32Array.from({ length: a.count }, (_, i) =>
    bytes.readUIntLE(start + width * i, width),
  )
}

function wheelPart(model, wheel, name, inspect) {
  const { data } = model
  const part = wheel.children
    .flatMap((i) => data.meshes[data.nodes[i].mesh]?.primitives ?? [])
    .find((p) => data.materials[p.material]?.name === name)
  assert.ok(part, wheel.name)
  const g = new BufferGeometry()
  g.setAttribute(
    'position',
    new BufferAttribute(floats(model, part.attributes.POSITION, 'VEC3'), 3),
  )
  g.setIndex(new BufferAttribute(indices(model, part.indices), 1))
  const mesh = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }))
  try {
    return inspect(mesh)
  } finally {
    g.dispose()
    mesh.material.dispose()
  }
}

// Count transitions from open space to metal at a given radius.
function countSpokes(mesh, radius) {
  const ray = new Raycaster(new Vector3(), new Vector3(0, 0, -1))
  const samples = Array.from({ length: 360 }, (_, i) => {
    const angle = ((i + 0.5) * Math.PI) / 180
    ray.ray.origin.set(radius * Math.cos(angle), radius * Math.sin(angle), 1)
    return ray.intersectObject(mesh, false).length > 0
  })
  return samples.filter((hit, k) => hit && !samples.at(k - 1)).length
}

// Transform all vertices from local space through their pivot chain.
function measure(model, name) {
  const { node, data } = model
  const target = node(name)
  const bounds = new Box3()
  const p = new Vector3()
  function visit(n, parent, selected) {
    const m = new Matrix4()
      .compose(
        new Vector3(...(n.translation ?? [0, 0, 0])),
        new Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
        new Vector3(...(n.scale ?? [1, 1, 1])),
      )
      .premultiply(parent)
    const include = selected || n === target
    if (include && n.mesh !== undefined) {
      for (const prim of data.meshes[n.mesh].primitives) {
        const positions = floats(model, prim.attributes.POSITION, 'VEC3')
        for (let j = 0; j < positions.length; j += 3)
          bounds.expandByPoint(p.fromArray(positions, j).applyMatrix4(m))
      }
    }
    for (const child of n.children ?? []) visit(data.nodes[child], m, include)
  }
  for (const index of data.scenes[data.scene ?? 0].nodes)
    visit(data.nodes[index], new Matrix4(), false)
  assert.ok(!bounds.isEmpty(), name)
  return bounds
}

// Transform the actual tread vertices, including wheel rotation and steering.
// An axis-aligned local box gives false ground intersections after rotation.
function tyreBounds(model) {
  const { data } = model
  const tyres = new Map()
  function visit(i, parent, corner) {
    const n = data.nodes[i]
    if (n.name?.startsWith('Wheel_')) corner = n.name.slice(6)
    const local = new Matrix4()
      .compose(
        new Vector3(...(n.translation ?? [0, 0, 0])),
        new Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
        new Vector3(...(n.scale ?? [1, 1, 1])),
      )
      .premultiply(parent)
    if (corner && n.mesh !== undefined) {
      for (const prim of data.meshes[n.mesh].primitives) {
        if (data.materials[prim.material].name !== 'Power Rage • performance tyre') continue
        const positions = floats(model, prim.attributes.POSITION, 'VEC3')
        const bounds = tyres.get(corner) ?? new Box3()
        const p = new Vector3()
        for (let j = 0; j < positions.length; j += 3)
          bounds.expandByPoint(p.fromArray(positions, j).applyMatrix4(local))
        tyres.set(corner, bounds)
      }
    }
    for (const child of n.children ?? []) visit(child, local, corner)
  }
  for (const idx of data.scenes[data.scene ?? 0].nodes) visit(idx, new Matrix4())
  return tyres
}

// Compare the actual embedded PNG data, independent of GLB packing order.
function artwork(model, name) {
  const { data, bytes, bin } = model
  const mat = data.materials.find((m) => m.name === name)
  const imageIndex = mat?.pbrMetallicRoughness?.baseColorTexture?.index
  assert.ok(Number.isInteger(imageIndex), name)
  const image = data.images[data.textures[imageIndex].source]
  const view = data.bufferViews[image.bufferView]
  const start = bin + (view.byteOffset ?? 0)
  return bytes.subarray(start, start + view.byteLength)
}
for (const name of ['Teku • lateral', 'Teku • hood']) {
  test(name + ' • três padrões de pintura preservados com as peças abertas', () => {
    const seen = []
    for (const { original, display } of editions) {
      const closed = artwork(original, name)
      assert.ok(closed.equals(artwork(display, name)), original.title)
      assert.ok(!seen.some((other) => other.equals(closed)), original.title)
      seen.push(closed)
    }
  })
}

function partsUnder(model, name) {
  const { data, node } = model
  const materials = new Set()
  function visit(n) {
    if (n.mesh !== undefined)
      for (const primitive of data.meshes[n.mesh].primitives)
        materials.add(data.materials[primitive.material].name)
    for (const id of n.children ?? []) visit(data.nodes[id])
  }
  visit(node(name))
  return materials
}

for (const { style, original, display, panel, color, rim } of editions) {
  for (const model of [original, display]) {
    const { title, bytes, data, bin, node, hasMaterial } = model
    test(title + ' • GLB 2.0 estático com materiais e texturas incorporados', () => {
      assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
      assert.equal(bytes.readUInt32LE(4), 2)
      assert.equal(bytes.readUInt32LE(8), bytes.length)
      assert.equal(bytes.toString('ascii', 16, 20), 'JSON')
      assert.equal(bytes.toString('ascii', bin - 4, bin), 'BIN\0')
      assert.equal(bin + bytes.readUInt32LE(bin - 8), bytes.length)
      assert.equal(data.asset.version, '2.0')
      assert.equal(data.animations?.length ?? 0, 0)
      assert.ok(node('Power Rage').children?.length > 0)
      assert.equal(data.buffers.length, 1)
      assert.ok(!data.buffers[0].uri)
      assert.ok(data.buffers[0].byteLength <= bytes.length - bin)
      assert.ok(data.images.length > 0)
      for (const image of data.images) {
        assert.equal(image.mimeType, 'image/png')
        assert.ok(!image.uri && Number.isInteger(image.bufferView))
        const view = data.bufferViews[image.bufferView]
        assert.ok(view.byteLength > 24)
        const start = bin + (view.byteOffset ?? 0)
        assert.equal(bytes.readUInt32BE(start), 0x89504e47)
        assert.equal(bytes.readUInt32BE(start + 4), 0x0d0a1a0a)
        assert.ok(bytes.readUInt32BE(start + 16) > 0 && bytes.readUInt32BE(start + 20) > 0)
        assert.ok((view.byteOffset ?? 0) + view.byteLength <= data.buffers[0].byteLength)
      }
      for (const name of [
        'Power Rage • wordmark',
        'Power Rage • 16V 2.8',
        'Power Rage • I4 Turbo',
        'Teku • hood',
        'Teku • lateral',

        'Teku • logo',
        'Cross-drilled carbon ceramic',
        'Power Rage • performance tyre',
      ]) {
        const label = data.materials.find((m) => m.name === name)
        const tex = label?.pbrMetallicRoughness?.baseColorTexture
        assert.ok(tex && data.images[data.textures[tex.index].source], name)
      }
    })
    test(title + ' • pintura, vidros, acabamento e instrumentos', () => {
      for (const material of [
        panel,
        rim,
        'Cobalt',
        'Teku • strap',
        'Teku • leather',
        'Powder coat • cam cover',
        'Heat blued exhaust • Power Rage',
        'Power Rage • ruby optics',
        'Power Rage • brake rings',
      ]) {
        assert.ok(hasMaterial(material), material)
      }
      const paint = data.materials.find(
        (m) => m.name === panel && !m.pbrMetallicRoughness?.baseColorTexture,
      )?.pbrMetallicRoughness
      assert.ok(paint?.baseColorFactor, 'Cor de base da pintura ' + panel)
      const expected = new Color(color).toArray()
      for (const [channel, value] of expected.entries()) {
        close(paint.baseColorFactor[channel], value, panel)
      }
      const activePart = (name) =>
        data.nodes.some((n) => n.name === name && n.children?.length > 0)
      for (const other of editions.filter((edition) => edition.style !== style)) {
        assert.ok(!hasMaterial(other.rim), 'Jogo de rodas inativo exportado')
        assert.ok(!activePart('Axles_' + other.style))
      }
      assert.ok(activePart('Axles_' + style))
      for (const name of ['Cobalt', 'Cobalt • windscreen', 'Cobalt • rear glass']) {
        const m = data.materials.find((m) => m.name === name)
        const alpha = m?.pbrMetallicRoughness?.baseColorFactor?.[3]
        assert.ok(
          m?.alphaMode === 'BLEND' && alpha > 0 && alpha < 1,
          name + ' • vidro translúcido',
        )
      }
    })

    test(title + ' • portas opostas, capô dianteiro e asa traseira', () => {
      for (const key of ['Door_L', 'Door_R']) {
        const parts = partsUnder(model, key)
        assert.ok(parts.has('Cobalt'), key + ' • vidro')
        assert.ok(parts.has('Teku • lateral'), key + ' • grafismo')
      }
      assert.ok(partsUnder(model, 'Bonnet').has('Teku • hood'), 'Grafismo do capô')
      const left = measure(model, 'Door_L'),
        right = measure(model, 'Door_R')
      assert.ok(left.min.z > 0 && right.max.z < 0)
      assert.ok(left.max.x - left.min.x > 0.55 && right.max.x - right.min.x > 0.55)
      for (const edge of ['min', 'max']) {
        close(left[edge].x, right[edge].x, 'Simetria das portas no comprimento', 0.012)
        close(left[edge].y, right[edge].y, 'Simetria das portas na altura', 0.012)
      }
      close(left.max.z, -right.min.z, 'Extremidades das portas', 0.012)
      close(left.min.z, -right.max.z, 'Faces internas das portas', 0.012)
      const hood = measure(model, 'Bonnet')
      const wing = measure(model, 'Wing')
      assert.ok(hood.max.x < -0.53 && hood.min.z < -0.31 && hood.max.z > 0.31)
      assert.ok(wing.min.x > 1.3 && wing.min.z < -0.55 && wing.max.z > 0.55)
    })
    test(title + ' • superfícies texturizadas com UV válidos', () => {
      let count = 0
      for (const primitive of data.meshes.flatMap((m) => m.primitives)) {
        const material = data.materials[primitive.material]
        if (!material?.pbrMetallicRoughness?.baseColorTexture && !material?.emissiveTexture)
          continue
        const { POSITION, TEXCOORD_0 } = primitive.attributes
        assert.ok(Number.isInteger(TEXCOORD_0), material.name)
        const uv = floats(model, TEXCOORD_0, 'VEC2')
        assert.equal(uv.length, 2 * data.accessors[POSITION].count)
        assert.ok(uv.every(Number.isFinite), material.name)
        count++
      }
      assert.ok(count >= 8, 'Materiais com UV')
    })
    test(title + ' • telemetria, mapa e LEDs de troca de marcha', () => {
      for (const [key, w, h] of [
        ['Teku • telemetry', 1320, 448],
        ['Teku • track', 640, 424],
      ]) {
        const texture = data.materials.find((m) => m.name === key)?.emissiveTexture
        assert.ok(texture, key)
        const view = data.bufferViews[data.images[data.textures[texture.index].source].bufferView]
        const start = bin + (view.byteOffset ?? 0)
        assert.equal(bytes.readUInt32BE(start + 16), w, key)
        assert.equal(bytes.readUInt32BE(start + 20), h, key)
      }
      for (let n = 1; n <= 15; n++) assert.ok(hasMaterial('Shift ' + n), 'Shift ' + n)
    })
    test(title + ' • turbocompressor dianteiro com doze pás no rotor', () => {
      const turbo = node('Turbo • 2.8'),
        fan = node('Billet impeller')
      assert.ok(turbo.children.includes(data.nodes.indexOf(fan)))
      assert.deepEqual(turbo.translation, [-1.688, 0.643, 0.421])
      const blades = fan.children
        .map((index) => data.nodes[index])
        .filter((n) => n.name === 'Inducer blade')
      assert.equal(blades.length, 12)
      for (const n of blades) {
        const geom = data.meshes[n.mesh].primitives[0]
        const vertices = floats(model, geom.attributes.POSITION, 'VEC3')
        let inner = Infinity,
          outer = 0
        for (let i = 0; i < vertices.length; i += 3) {
          const r = Math.hypot(vertices[i], vertices[i + 2])
          inner = Math.min(inner, r)
          outer = Math.max(outer, r)
        }
        close(inner, 0.007, 'Raio interno')
        close(outer, 0.054, 'Raio externo')
      }
    })
    test(title + ' • os apêndices aerodinâmicos pertencem à versão selecionada', () => {
      const kits = {
        pulse: [
          'Pulse • outriggers',
          'Pulse • luminous diffuser',
          'Pulse • swept blades',
          'Pulse • prism wing',
        ],
        carbon: [
          'Carbon • rocker fins',
          'Carbon • track diffuser',
          'Carbon • race splitter',
          'Carbon • high wing',
        ],
      }
      for (const [type, names] of Object.entries(kits)) {
        for (const name of names) {
          const mounted = data.nodes.some((n) => n.name === name && n.children?.length)
          assert.equal(mounted, type === style, name)
        }
      }
    })
    test(title + ' • malhas triangulares com coordenadas finitas e normais unitárias', () => {
      const checked = new Set()
      for (const part of data.meshes.flatMap((m) => m.primitives)) {
        const { POSITION, NORMAL } = part.attributes
        const n = data.accessors[POSITION].count
        assert.equal(part.mode ?? 4, 4)
        assert.equal(data.accessors[NORMAL].count, n)
        if (part.indices !== undefined) {
          const ix = indices(model, part.indices)
          assert.ok(
            ix.every((i) => i < n),
            'Índice fora da malha',
          )
        } else assert.equal(n % 3, 0)
        if (checked.has(POSITION)) continue
        checked.add(POSITION)
        assert.ok(floats(model, POSITION, 'VEC3').every(Number.isFinite))
        const normals = floats(model, NORMAL, 'VEC3')
        for (let i = 0; i < normals.length; i += 3) {
          const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2])
          if (!(Math.abs(len - 1) < 0.0001)) assert.fail('Normal inválida em ' + NORMAL)
        }
      }
      assert.ok(checked.size > 10)
    })
    test(title + ' • oclusão nos vértices das superfícies opacas', () => {
      const parts = data.meshes.flatMap((m) => m.primitives)
      const shaded = parts.filter((p) => Number.isInteger(p.attributes.COLOR_0))
      assert.ok(shaded.length > parts.length * 0.75)
      for (const { attributes } of shaded) {
        const a = data.accessors[attributes.COLOR_0]
        assert.equal(a.count, data.accessors[attributes.POSITION].count)
        assert.equal(a.type, 'VEC3')
        assert.ok(a.normalized || a.componentType === 5126)
      }
    })

    test(title + ' • eixos, bitolas, rodas independentes e pinças fixas', () => {
      for (const [corner, position] of Object.entries(hubs)) {
        const pivot = node('Hub_' + corner)
        const wheel = node('Wheel_' + corner)
        assert.deepEqual(pivot.translation, position)
        const wheelIndex = data.nodes.indexOf(wheel)
        assert.ok(pivot.children.includes(wheelIndex))
        const fixed = pivot.children.filter((i) => i !== wheelIndex)
        assert.ok(
          fixed.some((i) =>
            data.meshes[data.nodes[i].mesh]?.primitives.some(
              (prim) => data.materials[prim.material].name === 'Power Rage • monobloc',
            ),
          ),
          corner,
        )
      }
    })
    test(title + ' • contagem geométrica de raios e aberturas em cada eixo', () => {
      // Two radii distinguish the five inner arms and ten outer branches of the split spokes.
      const target = { plain: [6, 6], pulse: [7, 7], carbon: [5, 10] }[style]
      for (const axle of ['FL', 'RL']) {
        const radii = [0.1, axle === 'FL' ? 0.225 : 0.25]
        const counts = wheelPart(model, node('Wheel_' + axle), rim, (mesh) =>
          radii.map((radius) => countSpokes(mesh, radius)),
        )
        assert.deepEqual(counts, target, axle)
      }
    })
    test(title + ' • profundidade dos sulcos nos pneus de rua, de chuva e slick', () => {
      const expected = { plain: 0.006, pulse: 0.011, carbon: 0 }[style]
      const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
      for (const axle of ['FL', 'RL']) {
        const halfWidth = axle === 'FL' ? 0.1485 : 0.1685
        wheelPart(model, node('Wheel_' + axle), 'Power Rage • performance tyre', (mesh) => {
          // Compare tread height at the centre of each channel and on the central rib.
          function height(t) {
            ray.ray.origin.set(0, 1, t * halfWidth)
            const [hit] = ray.intersectObject(mesh, false)
            assert.ok(hit, axle + ' • banda de rodagem')
            return hit.point.y
          }
          const centre = height(0)
          close(centre, hubs[axle][1], axle)
          for (const t of [-0.562, -0.187, 0.187, 0.562])
            close(centre - height(t), expected, axle + ' • sulco')
        })
      }
    })
    test(title + ' • seção, diâmetro e contato de cada pneu com o solo', () => {
      const bounds = tyreBounds(model)
      assert.equal(bounds.size, 4)
      for (const [corner, b] of bounds) {
        const diameter = 2 * hubs[corner][1]
        close(b.min.y, 0, corner, 0.0005)
        close(b.max.y - b.min.y, diameter, corner, 0.003)
        close(b.max.z - b.min.z, corner.startsWith('F') ? 0.297 : 0.337, corner, 0.002)
      }
    })
  }
  test(display.title + ' • rotação das portas, capô e aerofólio', () => {
    for (const [name, { axis, angle, pivot }] of Object.entries(hinges)) {
      const rotation = new Quaternion().setFromAxisAngle(
        axis === 'y' ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1),
        angle,
      )
      const start = original.node(name)
      const end = display.node(name)
      assert.ok(start.children?.length > 0 && end.children?.length > 0, name)
      assert.deepEqual(start.translation, pivot, name + ' • posição da dobradiça')
      assert.deepEqual(start.translation, end.translation)
      for (const [n, expected] of [
        [start, new Quaternion()],
        [end, rotation],
      ]) {
        const actual = new Quaternion(...(n.rotation ?? [0, 0, 0, 1]))
        close(actual.length(), 1, name)
        close(actual.normalize().angleTo(expected), 0, name + ' • rotação')
      }
    }
  })
  test(
    display.title + ' • curso das peças móveis com a carroceria em posição de exposição',
    () => {
      for (const [name, { axis, lift, side }] of Object.entries(hinges)) {
        const rest = measure(original, name)
        const raised = measure(display, name)
        if (side) {
          const extreme = side === 1 ? 'max' : 'min'
          assert.ok(
            (raised[extreme].z - rest[extreme].z) * side > 0.58,
            name + ' • abertura para fora',
          )
          assert.ok(
            rest.max.x > raised.max.x + 0.22,
            name + ' • giro em torno da coluna dianteira',
          )
        } else assert.ok(raised.max.y > rest.max.y + lift, name + ' • curso vertical')
        close(rest.min[axis], raised.min[axis], name + ' • limite inferior no eixo da dobradiça')
        close(rest.max[axis], raised.max[axis], name + ' • limite superior no eixo da dobradiça')
      }
    },
  )
}
