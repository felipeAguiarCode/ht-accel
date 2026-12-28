import './wheels.mjs'
import {
  Color,
  Euler,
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
  const bytes = readFileSync(new URL('../dist/celero-gt' + suffix + '.glb', import.meta.url))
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

const ROOT = 'Celero GT'
const editions = [
  {
    label: 'Normal',
    suffix: '',
    style: 'plain',
    paint: 0xcf1024,
    cam: 0xc71520,
    trim: 0xf42728,
    belt: 0x7c1116,
    blade: 'Standard blade',
    halfSpan: 0.887,
  },
  {
    label: 'Teku',
    suffix: '-teku',
    style: 'teku',
    paint: 0xf4f9ff,
    cam: 0x0562db,
    trim: 0xff7d11,
    belt: 0x1550b5,
    blade: 'Teku blade',
    halfSpan: 0.993,
  },
  {
    label: 'Apex',
    suffix: '-apex',
    style: 'apex',
    paint: 0x8326b9,
    cam: 0x731ba0,
    trim: 0xe9edf4,
    belt: 0x591090,
    blade: 'Apex blade',
    halfSpan: 0.917,
  },
].map((config) => ({
  ...config,
  original: load(config.label, config.suffix),
  display: load('Exposição ' + config.label, config.suffix + '-exposicao'),
}))

const door = (side) => ({
  pivot: [-0.819, 0.52, side * 0.683],
  shift: [0, 0.079, side * 0.207],
  rotation: new Euler(-side * 0.17, -side * 0.591, 1.106, 'YZX'),
  rise: 0.48,
})
const hinges = {
  'Door L': door(1),
  'Door R': door(-1),
  'Engine hatch': {
    pivot: [1.59, 0.709, 0],
    shift: [0, 0, 0],
    rotation: new Euler(0, 0, -1.017),
    rise: 0.54,
  },
  'Active wing': {
    pivot: [2.078, 0.882, 0],
    shift: [0.036, 0.107, 0],
    rotation: new Euler(0, 0, -0.14),
    // The trailing edge drops slightly as the pivot rises.
    rise: 0.06,
  },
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
  ['Body', 'Celero • deck'],
  ['Body', 'Celero • left'],
  ['Body', 'Celero • right'],
  ['Door L', 'Celero • left'],
  ['Door R', 'Celero • right'],
]) {
  test(part + ' • ' + name + ' • três padrões de pintura preservados com as peças abertas', () => {
    const seen = []
    for (const { original, display } of editions) {
      const closed = artwork(original, part, name)
      assert.ok(
        closed.equals(artwork(display, part, name)),
        original.title + ' • arte alterada após abrir',
      )
      assert.ok(!seen.some((other) => other.equals(closed)), original.title + ' • arte repetida')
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

function contains(model, parent, child) {
  const target = model.node(child)
  const has = (node) =>
    (node.children ?? []).some((i) => model.data.nodes[i] === target || has(model.data.nodes[i]))
  return has(model.node(parent))
}

function checkColour(model, name, expected) {
  const colour = model.data.materials.find((m) => m.name === name)?.pbrMetallicRoughness
    ?.baseColorFactor
  assert.ok(colour, name)
  new Color(expected).toArray().forEach((c, i) => close(colour[i], c, name + ' • canal ' + i))
}

for (const edition of editions) {
  const { original, display, style, paint, cam, trim, belt, halfSpan, blade } = edition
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
      assert.ok(node(ROOT).children?.length > 0)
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
        'Celero • left',
        'Celero • right',
        'Celero • deck',
        'Celero • Twill',
        'Celero • Perforated suede',
        'Celero • Embroidery',
        'Celero • Webbing label',
        'V12 • bank A',
        'V12 • bank B',
        'V12 • identification',
        'Hexagonal grille',
        'Tail badge',
      ]) {
        const label = data.materials.find((m) => m.name === name)
        const tex = label?.pbrMetallicRoughness?.baseColorTexture
        assert.ok(tex && data.images[data.textures[tex.index].source], name)
      }
    })

    test(title + ' • monocoque, vidros, portas e dobradiças independentes', () => {
      for (const name of ['Body', 'Axles_' + style, ...Object.keys(hinges)]) {
        const part = node(name)
        assert.ok(node(ROOT).children.includes(data.nodes.indexOf(part)), name)
        assert.ok(part.children?.length, name)
      }
      for (const [part, material] of [
        ['Body', 'glass'],
        ['Door L', 'Door window'],
        ['Door R', 'Door window'],
        ['Engine hatch', 'Celero • hatch glass'],
      ]) {
        assert.ok(partsUnder(model, part).has(material), part)
        const pane = data.materials.find((m) => m.name === material)
        assert.equal(pane.alphaMode, 'BLEND')
        const alpha = pane.pbrMetallicRoughness?.baseColorFactor?.[3]
        assert.ok(alpha > 0 && alpha < 1, material)
      }
      assert.ok(!partsUnder(model, 'Body').has('Door window'))
      const left = measure(model, 'Door L', 'Door window')
      const right = measure(model, 'Door R', 'Door window')
      close(left.min.z, -right.max.z, 'Bordas internas dos vidros')
      close(left.max.z, -right.min.z, 'Bordas externas dos vidros')
      close(left.max.y, right.max.y, 'Altura dos vidros')
    })

    test(title + ' • proporções e folga da carroceria sobre os quatro pneus', () => {
      const deck = measure(model, 'Body', 'Celero • deck')
      close(deck.min.x, -2.29, 'Bico', 0.035)
      close(deck.max.x, 2.145, 'Cauda', 0.035)
      close(deck.max.z, -deck.min.z, 'Paralamas espelhados')
      const stations = [
        [-1.364, 0.846, 0.339],
        [-1.364, -0.846, 0.339],
        [1.363, 0.833, 0.357],
        [1.363, -0.833, 0.357],
      ]
      const crowns = heights(model, 'Body', 'Celero • deck', stations)
      crowns.forEach((y, i) => {
        const rise = y - 2 * stations[i][2]
        assert.ok(rise > 0.025 && rise < 0.225, 'Folga acima do pneu ' + i)
      })
      close(crowns[0], crowns[1], 'Paralamas dianteiros')
      close(crowns[2], crowns[3], 'Paralamas traseiros')
      const [roof] = heights(model, 'Body', 'Obsidian • roof', [[0.012, 0.037]])
      assert.ok(roof > 1 && roof < 1.2, 'Teto')
    })

    test(title + ' • versão de fábrica, acabamento e conjunto aerodinâmico', () => {
      checkColour(model, 'Celero • enamel', paint)
      checkColour(model, 'Celero • Piping', trim)
      checkColour(model, 'Celero • Harness', belt)
      checkColour(model, 'V12 • cam covers', cam)
      assert.ok(contains(model, 'Active wing', blade))
      const wing = measure(model, 'Active wing')
      close(wing.max.z, -wing.min.z, 'Asa simétrica', 0.002)
      close(wing.max.z, halfSpan + 0.015, 'Extremidade da asa', 0.01)
      for (const variant of editions) {
        const active = variant === edition
        const included = (name) => data.nodes.some((n) => n.name === name)
        assert.equal(included(variant.blade), active, variant.blade)
        assert.equal(included('Axles_' + variant.style), active, variant.style)
        if (variant.style !== 'plain')
          assert.equal(included(variant.label + ' aero pack'), active, variant.label)
      }
    })

    test(title + ' • dois bancos com cintos, volante do piloto e painel de telemetria', () => {
      assert.ok(contains(model, 'Cockpit', 'Steering wheel'))
      assert.ok(contains(model, 'Column', 'Steering wheel'))
      const yoke = partsUnder(model, 'Steering wheel')
      for (const m of ['Celero • Controls', 'Celero • Live telemetry', 'Celero • Twill'])
        assert.ok(yoke.has(m), m)
      const index = data.materials.find((m) => m.name === 'Celero • Live telemetry').emissiveTexture
        ?.index
      assert.ok(Number.isInteger(index), 'Tela do volante')
      const image = data.images[data.textures[index].source]
      const start = bin + (data.bufferViews[image.bufferView].byteOffset ?? 0)
      assert.equal(bytes.readUInt32BE(start + 16), 768)
      assert.equal(bytes.readUInt32BE(start + 20), 352)
      const monitor = measure(model, 'Steering wheel', 'Celero • Live telemetry')
      close(monitor.getCenter(new Vector3()).z, 0.296, 'Volante diante do piloto', 0.01)
      assert.ok(monitor.max.x < 0, 'Posição do volante')
      for (const material of ['Celero • Embroidery', 'Celero • Harness']) {
        const seats = [new Box3(), new Box3()]
        const p = new Vector3()
        visitParts(model, 'Body', material, (prim, matrix) => {
          const vertices = floats(model, prim.attributes.POSITION, 'VEC3')
          for (let i = 0; i < vertices.length; i += 3) {
            p.fromArray(vertices, i).applyMatrix4(matrix)
            seats[+(p.z > 0)].expandByPoint(p)
          }
        })
        seats.forEach((bounds, i) => {
          assert.ok(!bounds.isEmpty(), material)
          close(bounds.getCenter(new Vector3()).z, i ? 0.296 : -0.296, material, 0.009)
          if (material.endsWith('Harness')) {
            assert.ok(bounds.min.y < 0.3 && bounds.max.y > 0.66, 'Altura dos cintos')
          }
        })
      }
    })

    test(title + ' • projetores dianteiros, luzes de posição e faixas de freio', () => {
      const cover = data.materials.find((m) => m.name === 'Perspex headlamp cover')
      assert.equal(cover?.alphaMode, 'BLEND')
      const envelope = measure(model, 'Body', 'Perspex headlamp cover')
      for (const material of ['Low beam', 'High beam', 'Position lamps']) {
        const lens = measure(model, 'Body', material)
        assert.ok(
          lens.min.x > envelope.min.x - 0.02 && lens.max.x < envelope.max.x + 0.02,
          material,
        )
        close(lens.max.z, -lens.min.z, material, 0.003)
        assert.ok(lens.min.z < -0.4 && lens.max.z > 0.4, 'Conjunto em cada lado')
      }
      for (const material of ['Brake strip', 'Tail LED']) {
        const lamps = measure(model, 'Body', material)
        close(lamps.max.z, -lamps.min.z, material, 0.003)
        assert.ok(lamps.min.x > 1.7 && lamps.max.x > 2.1 && lamps.min.y > 0.35, material)
      }
    })

    test(title + ' • superfícies texturizadas com UV válidos', () => {
      let count = 0
      for (const primitive of data.meshes.flatMap((m) => m.primitives)) {
        const material = data.materials[primitive.material]
        if (
          !material?.pbrMetallicRoughness?.baseColorTexture &&
          !material?.emissiveTexture &&
          !material?.normalTexture
        )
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

    test(title + ' • V12 central com seis dutos curvos por bancada', () => {
      const banks = [[], []]
      const p = new Vector3()
      visitParts(model, 'Body', 'V12 • intake runners', (prim, m) => {
        const vertices = floats(model, prim.attributes.POSITION, 'VEC3')
        for (let i = 0; i < vertices.length; i += 3) {
          p.fromArray(vertices, i).applyMatrix4(m)
          // Just above the lower clamps all twelve bores are vertical.
          if (p.y > 0.535 && p.y < 0.567 && Math.abs(p.z) > 0.163) banks[+(p.z > 0)].push(p.x)
        }
      })
      for (const [i, xs] of banks.entries()) {
        const groups = []
        for (const x of xs.sort((a, b) => a - b)) {
          const last = groups.at(-1)
          if (!last || x - last.end > 0.022) groups.push({ start: x, end: x })
          else last.end = x
        }
        assert.equal(groups.length, 6, 'Um duto por cilindro')
        for (const [j, { start, end }] of groups.entries()) {
          close(
            (start + end) * 0.5,
            1.012 + (j - 2.5) * 0.111 + (i ? 1 : -1) * 0.006,
            'Centro da admissão',
            0.003,
          )
          close(end - start, 0.07, 'Diâmetro da admissão', 0.005)
        }
      }
      const badge = measure(model, 'Body', 'V12 • identification')
      const block = measure(model, 'Body', 'V12 • crankcase')
      close(badge.getCenter(new Vector3()).x, 1.012, 'Placa central')
      assert.ok(badge.min.y > block.max.y && badge.max.y < 0.7, 'Placa sobre o bloco')
      assert.ok(block.min.x > 0.48 && block.max.x < 1.59, 'Bloco entre a cabine e a cauda')
      for (const name of ['V12 • ignition loom', 'V12 • brass couplings', 'V12 • headers'])
        assert.ok(hasMaterial(name), name)
    })

    test(title + ' • coletores duplos e bocas de escape vazadas', () => {
      const exhaust = measure(model, 'Body', 'Titanium exhaust')
      close(exhaust.max.x, 2.238, 'Extremidade do escape')
      close(exhaust.min.z, -exhaust.max.z, 'Escapes simétricos')
      const centres = [[], []]
      visitParts(model, 'Body', 'Celero • exhaust temperature', (part, matrix) => {
        const vertices = floats(model, part.attributes.POSITION, 'VEC3')
        const p = new Vector3()
        for (let j = 0; j < vertices.length; j += 3) {
          p.fromArray(vertices, j).applyMatrix4(matrix)
          centres[+(p.z > 0)].push(p.z)
        }
      })
      for (const [i, row] of centres.entries()) {
        assert.ok(row.length)
        close((Math.min(...row) + Math.max(...row)) * 0.5, i ? 0.354 : -0.354, 'Centro do escape')
      }
      const core = measure(model, 'Body', 'Celero • exhaust temperature')
      close(core.getCenter(new Vector3()).y, 0.26, 'Altura dos núcleos')
      assert.ok(core.max.x < exhaust.max.x - 0.08, 'Núcleos térmicos recuados')
      assert.ok(hasMaterial('V12 • headers') && hasMaterial('Refractory liner'))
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
  }
  test(original.title + ' • continuidade dos grafismos entre as portas e os para-lamas', () => {
    for (const [part, name] of [
      ['Door L', 'Celero • left'],
      ['Door R', 'Celero • right'],
    ]) {
      const corners = (parent) => {
        const ends = [[], []]
        visitParts(original, parent, name, (prim, m) => {
          const pos = floats(original, prim.attributes.POSITION, 'VEC3')
          const uv = floats(original, prim.attributes.TEXCOORD_0, 'VEC2')
          const point = new Vector3()
          for (let i = 0; i < pos.length / 3; i++) {
            point.fromArray(pos, 3 * i).applyMatrix4(m)
            const side = point.x < 0 ? 0 : 1
            const x = side === 0 ? -0.819 : 0.432
            if (Math.abs(point.x - x) < 0.0001)
              ends[side].push({ point: point.clone(), u: uv[2 * i], v: uv[2 * i + 1] })
          }
        })
        return ends.flatMap((edge) => {
          assert.ok(edge.length >= 2, parent + ' • cantos da junta')
          edge.sort((a, b) => a.point.y - b.point.y)
          return [edge[0], edge.at(-1)]
        })
      }
      const body = corners('Body'),
        door = corners(part)
      for (const [index, a] of body.entries()) {
        const b = door[index]
        close(a.point.distanceTo(b.point), 0, part + ' • fresta', 0.001)
        close(a.u, b.u, part + ' • U')
        close(a.v, b.v, part + ' • V')
      }
    }
  })

  test(display.title + ' • posições e rotações das duas portas, tampa e asa', () => {
    for (const [part, { pivot, shift, rotation, rise }] of Object.entries(hinges)) {
      for (const [model, opened] of [
        [original, false],
        [display, true],
      ]) {
        const moving = model.node(part)
        const pos = moving.translation ?? [0, 0, 0]
        pivot.forEach((c, i) => close(pos[i], c + (opened ? shift[i] : 0), part + ' • eixo ' + i))
        const actual = new Quaternion(...(moving.rotation ?? [0, 0, 0, 1]))
        const expected = opened ? new Quaternion().setFromEuler(rotation) : new Quaternion()
        close(actual.length(), 1, part)
        close(actual.normalize().angleTo(expected), 0, part + ' • ângulo local')
      }
      const rest = measure(original, part)
      const open = measure(display, part)
      assert.ok(open.max.y > rest.max.y + rise, part + ' • curso vertical')
    }
  })

  test(display.title + ' • acesso ao V12 sem mover o conjunto mecânico nem os bancos', () => {
    for (const material of [
      'Celero • Harness',
      'V12 • intake runners',
      'V12 • crankcase',
      'Titanium exhaust',
    ]) {
      const a = measure(original, 'Body', material)
      const b = measure(display, 'Body', material)
      for (const limit of ['min', 'max']) close(a[limit].distanceTo(b[limit]), 0, material)
    }
    const point = [[0.8, 0.013]]
    const lid = (model) => heights(model, 'Engine hatch', 'Celero • hatch glass', point)[0]
    const plate = heights(original, 'Body', 'V12 • identification', point)[0]
    assert.ok(Number.isFinite(plate) && lid(original) > plate, 'Vidro sobre a placa do motor')
    assert.equal(lid(display), -Infinity, 'Acesso pela tampa aberta')
  })
}
