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
  const bytes = readFileSync(new URL('../dist/hollowback' + suffix + '.glb', import.meta.url))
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
    panel: 'Metal Maniacs',
    color: 0xd90e1c,
    tint: 0x2b2227,
    rim: 'Hollowback • CM5',
  },
  {
    label: 'Acceleron',
    style: 'pulse',
    suffix: '-pulse',
    panel: 'Acceleron',
    color: 0xff6307,
    tint: 0x600da0,
    rim: 'Hollowback • Acceleron',
  },
  {
    label: 'Rally',
    style: 'rally',
    suffix: '-rally',
    panel: 'Rally',
    color: 0x17181c,
    tint: 0x1d2430,
    rim: 'Hollowback • Rally',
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
  Bonnet: { axis: 'z', angle: -1.145, lift: 0.76, pivot: [-0.831, 1.016, 0] },
  Wing: { axis: 'z', angle: 0.32, lift: 0.012, pivot: [1.995, 1.151, 0] },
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
  return Uint32Array.from({ length: a.count }, (_, i) => bytes.readUIntLE(start + width * i, width))
}

function wheelPart(model, wheel, name, inspect) {
  const { data } = model
  const part = wheel.children
    .flatMap((i) => data.meshes[data.nodes[i].mesh]?.primitives ?? [])
    .find((p) => data.materials[p.material]?.name === name)
  assert.ok(part, wheel.name)
  return inspectMesh(model, part, inspect)
}

// Keep temporary test geometry independent of any browser or rendering context.
function inspectMesh(model, part, inspect) {
  const g = new BufferGeometry()
  g.setAttribute(
    'position',
    new BufferAttribute(floats(model, part.attributes.POSITION, 'VEC3'), 3),
  )
  if (part.indices !== undefined) g.setIndex(new BufferAttribute(indices(model, part.indices), 1))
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

// Visit primitives with the full transform through the exported pivot chain.
function visitParts(model, name, materialName, inspect) {
  const { node, data } = model
  const target = node(name)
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
        if (materialName && data.materials[prim.material].name !== materialName) continue
        inspect(prim, m)
      }
    }
    for (const child of n.children ?? []) visit(data.nodes[child], m, include)
  }
  for (const index of data.scenes[data.scene ?? 0].nodes)
    visit(data.nodes[index], new Matrix4(), false)
}

function measure(model, name, materialName) {
  const bounds = new Box3()
  const p = new Vector3()
  visitParts(model, name, materialName, (prim, m) => {
    const positions = floats(model, prim.attributes.POSITION, 'VEC3')
    for (let j = 0; j < positions.length; j += 3)
      bounds.expandByPoint(p.fromArray(positions, j).applyMatrix4(m))
  })
  assert.ok(!bounds.isEmpty(), materialName ?? name)
  return bounds
}

// The leading intersection is the highest visible point on the selected parts.
function heights(model, group, material, probes) {
  const rays = probes.map(([x, z]) => new Raycaster(new Vector3(x, 3, z), new Vector3(0, -1, 0)))
  const surface = rays.map(() => -Infinity)
  visitParts(model, group, material, (prim, m) =>
    inspectMesh(model, prim, (mesh) => {
      mesh.matrixWorld.copy(m)
      rays.forEach((ray, i) => {
        const [hit] = ray.intersectObject(mesh, false)
        if (hit) surface[i] = Math.max(surface[i], hit.point.y)
      })
    }),
  )
  return surface
}

// Compare the actual embedded PNG data, independent of GLB packing order.
function artwork(model, part, name) {
  const { data, bytes, bin } = model
  const mats = new Set()
  visitParts(model, part, name, (prim) => mats.add(prim.material))
  assert.equal(mats.size, 1, part + ' • ' + name)
  const [index] = mats
  const mat = data.materials[index]
  const imageIndex = mat?.pbrMetallicRoughness?.baseColorTexture?.index
  assert.ok(Number.isInteger(imageIndex), name)
  const image = data.images[data.textures[imageIndex].source]
  const view = data.bufferViews[image.bufferView]
  const start = bin + (view.byteOffset ?? 0)
  return bytes.subarray(start, start + view.byteLength)
}
for (const [part, name] of [
  ['Door_L', 'Maniacs • tribal'],
  ['Door_R', 'Maniacs • tribal'],
  ['Body', 'Maniacs • insignia'],
]) {
  test(part + ' • ' + name + ' • três padrões de pintura preservados com as peças abertas', () => {
    const seen = []
    for (const { original, display } of editions) {
      const closed = artwork(original, part, name)
      assert.ok(closed.equals(artwork(display, part, name)), original.title)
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

for (const { style, original, display, panel, color, tint, rim } of editions) {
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
      assert.ok(node('Hollowback').children?.length > 0)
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
        'Hollowback • plate',
        'Metal Maniacs • 431 V8',
        'Metal Maniacs • badge',
        'Maniacs • tribal',
        'Maniacs • insignia',
        'Heat screen',
        'Cross-drilled carbon ceramic',
        'Hollowback • performance tyre',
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
        'Metal Maniacs • embroidery',
        'Metal Maniacs • suede',
        'Hollowback • polished rocker covers',
        'Hollowback • polished intake ribs',
        'Hollowback • spine',
        'Hollowback • side exhaust',
        'Heat blued headers',
        'Afterburner • heat',
        'Boost • velocity rings',
        'Throttle plates',
        'Hollowback • hub jewel',
        'Optical • curved cover',
        'High beam • bi-xenon',
        'Low beam • projector',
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
      const activePart = (name) => data.nodes.some((n) => n.name === name && n.children?.length > 0)
      for (const other of editions.filter((edition) => edition.style !== style)) {
        assert.ok(!hasMaterial(other.rim), 'Jogo de rodas inativo exportado')
        assert.ok(!activePart('Axles_' + other.style))
      }
      assert.ok(activePart('Axles_' + style))
      const glass = data.materials.filter((m) => m.name?.startsWith('Canopy glass'))
      const names = new Set(glass.map((m) => m.name))
      for (const part of ['Canopy glass', 'Canopy glass • windscreen', 'Canopy glass • rear glass'])
        assert.ok(names.has(part), part)
      for (const m of glass) {
        const [r, g, b, alpha] = m.pbrMetallicRoughness.baseColorFactor
        assert.ok(
          m.alphaMode === 'BLEND' && alpha > 0 && alpha < 1,
          m.name + ' • vidro translúcido',
        )
        const expectedTint = new Color(tint).toArray()
        for (const [channel, value] of [r, g, b].entries())
          close(value, expectedTint[channel], m.name + ' • tonalidade em ' + title)
      }
    })

    test(title + ' • portas opostas, capô dianteiro e asa traseira', () => {
      for (const key of ['Door_L', 'Door_R']) {
        const parts = partsUnder(model, key)
        assert.ok(parts.has('Canopy glass'), key + ' • vidro')
        assert.ok(parts.has('Maniacs • tribal'), key + ' • grafismo')
      }
      const body = partsUnder(model, 'Body')
      const hatch = partsUnder(model, 'Bonnet')
      assert.ok(body.has('Maniacs • insignia'))
      assert.ok(hatch.has('Hollowback • spine') && hatch.has(panel))
      for (const name of [
        'Maniacs • insignia',
        'Maniacs • tribal',
        'Hollowback • polished rocker covers',
      ]) {
        assert.ok(!hatch.has(name), name + ' • não deve acompanhar o capô')
      }
      const roof = measure(model, 'Body', 'Maniacs • insignia')
      assert.ok(roof.min.y > 1.13 && roof.min.x > -0.83 && roof.max.x < 1.43, 'Emblema no teto')
      assert.ok(roof.min.z < 0 && roof.max.z > 0, 'Emblema cruza o centro do teto')
      const plate = measure(model, 'Body', 'Hollowback • plate')
      assert.ok(plate.min.x > 1.8 && plate.min.z < 0 && plate.max.z > 0, 'Placa traseira')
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
      assert.ok(hood.max.x < -0.52 && hood.min.z < -0.65 && hood.max.z > 0.65)
      if (model === original) {
        assert.ok(hood.min.x < -2.16 && hood.max.y > 1.29 && hood.max.y < 1.4, 'Capô fechado')
      } else assert.ok(hood.min.x > -1.62 && hood.max.y > 2.15, 'Capô levantado para trás')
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
        ['Metal Maniacs • telemetry', 1320, 448],
        ['Metal Maniacs • track', 640, 424],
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
    test(title + ' • V8 dianteiro, cabeçotes e borboletas independentes', () => {
      const covers = measure(model, 'Body', 'Hollowback • polished rocker covers')
      assert.ok(covers.min.x < hubs.FL[0] && covers.max.x > hubs.FL[0])
      assert.ok(covers.min.x > -1.86 && covers.max.x < -1.06)
      assert.ok(covers.min.y > 0.86 && covers.max.y > 1.07)
      assert.ok(covers.min.z < -0.46 && covers.max.z > 0.46)
      close(covers.min.z, -covers.max.z, 'Simetria das tampas')
      const badge = measure(model, 'Body', 'Metal Maniacs • 431 V8')
      const center = badge.getCenter(new Vector3())
      close(center.x, -1.449, 'Posição do bloco')
      close(center.y, 1.006 + 0.08 * Math.cos(0.364), 'Altura das plaquetas')
      close(center.z, 0, 'Alinhamento das plaquetas')
      assert.ok(badge.min.z < -0.4 && badge.max.z > 0.4, 'Plaqueta em cada bancada')
      for (const [key, side] of [
        ['Throttle_L', 1],
        ['Throttle_R', -1],
      ]) {
        const pivot = node(key)
        assert.deepEqual(pivot.translation, [-1.745, 1.098, side * 0.203])
        assert.ok(pivot.children.length >= 2, key)
        const plate = measure(model, key, 'Throttle plates')
        const mid = plate.getCenter(new Vector3())
        close(mid.distanceTo(new Vector3(...pivot.translation)), 0, key + ' • centro do disco')
        close(plate.max.z - plate.min.z, 0.128, key + ' • diâmetro')
      }
    })
    test(title + ' • quatro saídas de escape independentes em cada lateral', () => {
      const pipes = measure(model, 'Body', 'Hollowback • side exhaust')
      assert.ok(pipes.min.x < -0.8 && pipes.max.x > 0.82 && pipes.max.y < 0.35)
      assert.ok(pipes.min.z < -1.21 && pipes.max.z > 1.21)
      close(pipes.max.z, -pipes.min.z, 'Simetria das ponteiras')
      // The eight glowing inserts are batched into one mesh. Recover each mouth
      // by looking for gaps along the length of each bank, independently of indices.
      const banks = [[], []],
        p = new Vector3()
      visitParts(model, 'Body', 'Afterburner • heat', (primitive, m) => {
        const xyz = floats(model, primitive.attributes.POSITION, 'VEC3')
        for (let i = 0; i < xyz.length; i += 3) {
          p.fromArray(xyz, i).applyMatrix4(m)
          assert.ok(Math.abs(p.z) > 1.15 && p.y > 0.18 && p.y < 0.265, 'Interior da ponteira')
          banks[Number(p.z > 0)].push(p.x)
        }
      })
      for (const bank of banks) {
        const mouths = []
        for (const x of bank.sort((a, b) => a - b)) {
          const last = mouths.at(-1)
          if (!last || x - last.end > 0.04) mouths.push({ start: x, end: x })
          else last.end = x
        }
        assert.equal(mouths.length, 4)
        for (const [i, { start, end }] of mouths.entries()) {
          close((start + end) / 2, 0.361 + 0.139 * i, 'Posição da saída ' + (i + 1), 0.003)
          close(end - start, 0.063, 'Largura projetada', 0.003)
        }
      }
    })
    test(title + ' • os apêndices aerodinâmicos pertencem à versão selecionada', () => {
      const kits = {
        pulse: ['Acceleron • outriggers', 'Acceleron • double plane'],
        rally: ['Rally • rocker fins', 'Rally • competition splitter'],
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
              (prim) => data.materials[prim.material].name === 'Hollowback • monobloc',
            ),
          ),
          corner,
        )
      }
    })
    test(title + ' • contagem geométrica de raios e aberturas em cada eixo', () => {
      // Check topology at the spoke roots and near the outer lip.
      const target = { plain: [5, 5], pulse: [6, 6], rally: [8, 8] }[style]
      for (const axle of ['FL', 'RL']) {
        const radii = [0.1, axle === 'FL' ? 0.2 : 0.225]
        const counts = wheelPart(model, node('Wheel_' + axle), rim, (mesh) =>
          radii.map((radius) => countSpokes(mesh, radius)),
        )
        assert.deepEqual(counts, target, axle)
      }
    })
    test(title + ' • profundidade dos sulcos nos pneus de rua, de chuva e de cascalho', () => {
      const expected = { plain: 0.006, pulse: 0.011, rally: 0.015 }[style]
      const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
      for (const axle of ['FL', 'RL']) {
        const halfWidth = axle === 'FL' ? 0.1485 : 0.1685
        wheelPart(model, node('Wheel_' + axle), 'Hollowback • performance tyre', (mesh) => {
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
      assert.equal(data.nodes.filter((n) => n.name?.startsWith('Wheel_')).length, 4)
      for (const corner of Object.keys(hubs)) {
        const b = measure(model, 'Wheel_' + corner, 'Hollowback • performance tyre')
        const diameter = 2 * hubs[corner][1]
        close(b.min.y, 0, corner, 0.0005)
        close(b.max.y - b.min.y, diameter, corner, 0.003)
        close(b.max.z - b.min.z, corner.startsWith('F') ? 0.297 : 0.337, corner, 0.002)
      }
    })
  }
  test(original.title + ' • oito dutos aparentes pelas duas aberturas do capô fechado', () => {
    const probes = []
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++) probes.push([-1.449 + (i - 1.5) * 0.1475, side * 0.192])
    const ribs = heights(original, 'Body', 'Hollowback • polished intake ribs', probes)
    const skin = heights(original, 'Bonnet', null, probes)
    for (const [i, y] of ribs.entries()) {
      assert.ok(y > 1.195 && y < 1.235, 'Duto elevado ' + (i + 1))
      assert.equal(skin[i], -Infinity, 'Abertura sobre o duto ' + (i + 1))
    }
    const [spine, left, right] = heights(original, 'Bonnet', null, [
      [-1.49, 0],
      [-1.49, 0.653],
      [-1.49, -0.653],
    ])
    assert.ok(spine > 1.29 && left > 0.9 && right > 0.9, 'Espinha e bordas das aberturas')
    close(left, right, 'Altura das bordas')
    const fixed = heights(display, 'Body', 'Hollowback • polished intake ribs', probes)
    assert.deepEqual(fixed, ribs, 'O V8 permanece no chassi com o capô aberto')
  })
  test(display.title + ' • rotação das portas, tampa do motor e aerofólio', () => {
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
  test(display.title + ' • curso das peças móveis com a carroceria em posição de exposição', () => {
    for (const [name, { axis, lift, side }] of Object.entries(hinges)) {
      const rest = measure(original, name)
      const raised = measure(display, name)
      if (side) {
        const extreme = side === 1 ? 'max' : 'min'
        assert.ok(
          (raised[extreme].z - rest[extreme].z) * side > 0.58,
          name + ' • abertura para fora',
        )
        assert.ok(rest.max.x > raised.max.x + 0.22, name + ' • giro em torno da coluna dianteira')
      } else assert.ok(raised.max.y > rest.max.y + lift, name + ' • curso vertical')
      close(rest.min[axis], raised.min[axis], name + ' • limite inferior no eixo da dobradiça')
      close(rest.max[axis], raised.max[axis], name + ' • limite superior no eixo da dobradiça')
    }
  })
}
