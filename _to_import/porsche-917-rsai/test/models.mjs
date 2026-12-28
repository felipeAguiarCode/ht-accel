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
  const bytes = readFileSync(new URL('../dist/porsche-917-rsai' + suffix + '.glb', import.meta.url))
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

const ROOT = 'Porsche 917-RS AI'
const editions = [
  {
    label: 'TEST',
    suffix: '',
    colour: 0x262d38,
    accent: 0xc5ff07,
    capsule: 0xc5ff07,
    horn: 0xc99d5d,
    aero: 'Test aero',
    foil: 'Low drag',
    span: 1.196,
  },
  {
    label: 'Gulf',
    suffix: '-gulf',
    colour: 0x77c8ef,
    accent: 0xff5800,
    capsule: 0xff620d,
    horn: 0xb6c6d6,
    aero: 'Endurance aero',
    foil: 'Long plane',
    span: 1.438,
  },
  {
    label: 'Hippie',
    suffix: '-hippie',
    colour: 0x55168d,
    accent: 0xa8ed17,
    capsule: 0xbafb19,
    horn: 0xeab658,
    aero: 'Sprint aero',
    foil: 'End plates',
    span: 2.142,
  },
].map((config) => ({
  ...config,
  original: load(config.label, config.suffix),
  display: load('Exposição ' + config.label, config.suffix + '-exposicao'),
}))

const hinges = {
  Canopy: { pivot: [-0.562, 0.511, 0], rotation: new Euler(0, 0, Math.PI / 3) },
  Intake_L: { pivot: [1.275, 0.501, 0.478], rotation: new Euler(-1.149, 0, 0) },
  Intake_R: { pivot: [1.275, 0.501, -0.478], rotation: new Euler(1.149, 0, 0) },
  Wing: { pivot: [2.154, 0.423, 0], rotation: new Euler(0, 0, 0.188), lift: 0.131 },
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
  ['Body', '917 • left'],
  ['Body', '917 • right'],
  ['Body', '917 • deck'],
  ['Canopy', 'RS AI • graphics'],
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
  const { original, display, colour, accent, capsule, horn, span } = edition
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
        '917 • left',
        '917 • right',
        '917 • deck',
        'RS • woven carbon',
        'RS AI • graphics',
        'RS AI • circuit board',
        'RS AI • processor',
        'V12 • cylinder tags',
      ]) {
        const label = data.materials.find((m) => m.name === name)
        const tex = label?.pbrMetallicRoughness?.baseColorTexture
        assert.ok(tex && data.images[data.textures[tex.index].source], name)
      }
    })

    test(title + ' • chassi autônomo e articulações independentes', () => {
      for (const part of ['Body', 'Cooling_fan', ...Object.keys(hinges)]) {
        const obj = node(part)
        assert.ok(node(ROOT).children.includes(data.nodes.indexOf(obj)), part)
        assert.ok(obj.children?.length, part)
      }
      assert.ok(
        !data.nodes.some((n) =>
          ['Door_L', 'Door_R', 'Steering_wheel', 'Rear_clip'].includes(n.name),
        ),
      )
      assert.ok(!hasMaterial('Door window'))
      const deck = measure(model, 'Body', '917 • deck')
      close(deck.min.x, -2.36, 'Extremidade dianteira', 0.003)
      close(deck.max.x, 2.339, 'Extremidade traseira', 0.003)
      const probes = [
        [-1.08, 0.83],
        [-1.08, -0.83],
        [1.87, 0.83],
        [1.87, -0.83],
        [1.72, 0],
      ]
      const cover = heights(model, 'Body', '917 • deck', probes)
      assert.ok(
        cover.every((y) => y === -Infinity),
        'Aberturas das rodas e do ventilador',
      )
    })

    test(title + ' • pintura, aletas e largura da asa da versão ativa', () => {
      checkColour(model, '917 • enamel', colour)
      checkColour(model, 'RS • high visibility', accent)
      checkColour(model, 'RS AI • capsule', capsule)
      checkColour(model, 'Intake trumpets', horn)
      const wing = measure(model, 'Wing')
      close(wing.max.z - wing.min.z, span, 'Envergadura da asa', 0.027)
      close(wing.max.z, -wing.min.z, 'Asa simétrica', 0.003)
      for (const variant of editions) {
        for (const name of [variant.aero, variant.foil]) {
          assert.equal(
            data.nodes.some((n) => n.name === name),
            variant === edition,
            name,
          )
        }
      }
      assert.ok(contains(model, 'Body', edition.aero))
      assert.ok(contains(model, 'Wing', edition.foil))
    })

    test(title + ' • cápsula opaca, circuito e processador da central de IA', () => {
      const lid = partsUnder(model, 'Canopy')
      assert.ok(lid.has('RS AI • capsule') && lid.has('RS AI • graphics'))
      const shell = data.materials.find((m) => m.name === 'RS AI • capsule')
      assert.equal(shell.alphaMode ?? 'OPAQUE', 'OPAQUE')
      for (const material of [
        'RS AI • circuit board',
        'RS AI • processor',
        'RS AI • copper bus',
        'RS AI • status',
        'RS AI • sensor',
      ]) {
        assert.ok(partsUnder(model, 'Body').has(material), material)
        assert.ok(!lid.has(material), material)
      }
      const chip = measure(model, 'Body', 'RS AI • processor')
      const board = measure(model, 'Body', 'RS AI • circuit board')
      const center = chip.getCenter(new Vector3())
      close(center.x, 0.119, 'Centro do processador')
      close(center.y, 0.5495, 'Altura do processador')
      close(center.z, 0, 'Alinhamento central')
      assert.ok(chip.min.y > board.max.y && chip.max.x < board.max.x && chip.min.x > board.min.x)
      close(chip.max.z - chip.min.z, 0.178, 'Largura do processador')
    })
    test(title + ' • cinco projetores por farol, cristal fumê e lanternas OLED', () => {
      const crystal = data.materials.find((m) => m.name === 'Smoked crystal')
      assert.equal(crystal?.alphaMode, 'BLEND')
      const cover = measure(model, 'Body', 'Smoked crystal')
      const rear = measure(model, 'Body', 'RS • rear OLED')
      assert.ok(cover.max.x < -2 && rear.min.x > 2.3)
      close(rear.max.z, -rear.min.z, 'Simetria das lanternas', 0.002)
      for (const [material, n] of [
        ['RS • main beam', 2],
        ['RS • low beam', 3],
      ]) {
        const z = []
        const point = new Vector3()
        visitParts(model, 'Body', material, (part, matrix) => {
          const vertices = floats(model, part.attributes.POSITION, 'VEC3')
          for (let i = 0; i < vertices.length; i += 3)
            z.push(point.fromArray(vertices, i).applyMatrix4(matrix).z)
        })
        for (const sign of [-1, 1]) {
          const side = z.filter((v) => v * sign > 0).sort((a, b) => a - b)
          const lamps = side.filter((v, i) => i === 0 || v - side[i - 1] > 0.018)
          assert.equal(lamps.length, n, material)
        }
      }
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

    test(title + ' • doze cornetas abertas em duas bancadas de seis', () => {
      const banks = [[], []],
        point = new Vector3()
      visitParts(model, 'Body', 'Intake trumpets', (part, m) => {
        const vertices = floats(model, part.attributes.POSITION, 'VEC3')
        for (let i = 0; i < vertices.length; i += 3) {
          point.fromArray(vertices, i).applyMatrix4(m)
          assert.ok(Math.abs(Math.abs(point.z) - 0.266) < 0.043)
          banks[+(point.z > 0)].push(point.x)
        }
      })
      const openings = []
      for (const [idx, bank] of banks.entries()) {
        const side = idx ? 1 : -1
        const groups = []
        for (const x of bank.sort((a, b) => a - b)) {
          const last = groups.at(-1)
          if (!last || x - last.end > 0.018) groups.push({ start: x, end: x })
          else last.end = x
        }
        assert.equal(groups.length, 6, 'Cornetas por bancada')
        for (const [j, { start, end }] of groups.entries()) {
          const x = (start + end) * 0.5
          close(x, 1.43 + j * 0.11, 'Centro da corneta', 0.001)
          close(end - start, 0.084, 'Diâmetro externo', 0.001)
          openings.push([x, side * 0.266])
        }
      }
      const probes = openings.map(([x, z]) => [x + 0.04, z])
      for (const value of heights(model, 'Body', 'V12 • inlet lips', probes))
        close(value, 0.521, 'Aro da admissão', 0.001)
      const through = heights(model, 'Body', 'Intake trumpets', openings)
      assert.ok(
        through.every((y) => y === -Infinity),
        'Centros das cornetas desobstruídos',
      )
      assert.ok(hasMaterial('V12 • crankcase'))
      assert.ok(hasMaterial('Ignition leads'))
    })
    test(title + ' • eixo central e onze pás independentes da carcaça fixa', () => {
      assert.deepEqual(node('Cooling_fan').translation, [1.72, 0.543, 0])
      const blade = 'Cooling fan • titanium'
      const fan = measure(model, 'Cooling_fan', blade)
      close(fan.max.x - fan.min.x, 0.34, 'Diâmetro do ventilador', 0.006)
      const probes = Array.from({ length: 220 }, (_, i) => {
        const a = ((i + 0.5) * Math.PI) / 110
        return [1.72 + 0.135 * Math.cos(a), 0.135 * Math.sin(a)]
      })
      const present = heights(model, 'Cooling_fan', blade, probes).map(Number.isFinite)
      assert.equal(present.filter((hit, i) => hit && !present.at(i - 1)).length, 11)
      assert.ok(!partsUnder(model, 'Body').has(blade))
    })
    test(title + ' • coletores duplos e bocas de escape vazadas', () => {
      const exhaust = measure(model, 'Body', 'Titanium exhaust')
      close(exhaust.max.x, 2.38, 'Extremidade do escape')
      close(exhaust.min.z, -exhaust.max.z, 'Escapes simétricos')
      const centres = [[], []]
      visitParts(model, 'Body', '917 • exhaust temperature', (part, matrix) => {
        const vertices = floats(model, part.attributes.POSITION, 'VEC3')
        const p = new Vector3()
        for (let j = 0; j < vertices.length; j += 3) {
          p.fromArray(vertices, j).applyMatrix4(matrix)
          centres[+(p.z > 0)].push(p.z)
        }
      })
      for (const [i, row] of centres.entries()) {
        assert.ok(row.length)
        close((Math.min(...row) + Math.max(...row)) * 0.5, i ? 0.22 : -0.22, 'Centro do escape')
      }
      const core = measure(model, 'Body', '917 • exhaust temperature')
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
  test(display.title + ' • posições, cursos e dobradiças das peças móveis', () => {
    for (const [part, { pivot, rotation, lift = 0 }] of Object.entries(hinges)) {
      for (const [model, opened] of [
        [original, false],
        [display, true],
      ]) {
        const moving = model.node(part)
        const [x, y, z] = moving.translation
        close(x, pivot[0], part + ' • eixo longitudinal')
        close(y, pivot[1] + (opened ? lift : 0), part + ' • elevação')
        close(z, pivot[2], part + ' • eixo transversal')
        const expected = opened ? new Quaternion().setFromEuler(rotation) : new Quaternion()
        const actual = new Quaternion(...(moving.rotation ?? [0, 0, 0, 1]))
        close(actual.length(), 1, part)
        close(actual.normalize().angleTo(expected), 0, part + ' • ângulo local')
      }
      // Measure the shell itself. The flexible radio mast is higher than the closed shell.
      const skin = part === 'Canopy' ? 'RS AI • capsule' : undefined
      const rest = measure(original, part, skin)
      const open = measure(display, part, skin)
      const travel = { Canopy: 1, Wing: 0.12, Intake_L: 0.028, Intake_R: 0.028 }
      assert.ok(open.max.y > rest.max.y + travel[part], part + ' • curso vertical')
    }
    for (const material of ['RS AI • processor', 'Intake trumpets', 'V12 • crankcase']) {
      const a = measure(original, 'Body', material)
      const b = measure(display, 'Body', material)
      for (const limit of ['min', 'max']) close(a[limit].distanceTo(b[limit]), 0, material)
    }
    const probe = [[0.15, 0]]
    const cover = (model) => heights(model, 'Canopy', 'RS AI • capsule', probe)[0]
    assert.ok(cover(original) > 0.55, 'Processador sob a cápsula fechada')
    assert.equal(cover(display), -Infinity, 'Acesso à central de IA em exposição')
  })
}
