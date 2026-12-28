import { createThrottle, beep, setRaceSound } from './rev'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { buildBoneShaker, type Style } from './car'
import { softboxes } from './light'
import { createRoad } from './road'
import { PI, clamp, type XYZ } from './geometry'

const byId = (id: string) => document.getElementById(id)!
const canvas = byId('view') as HTMLCanvasElement
const ui = document.body.classList
const cameraButtons = Array.from(
  document.querySelectorAll<HTMLButtonElement>('button[data-shot]'),
)
const pressed = (el: Element, selected: boolean) =>
  el.setAttribute('aria-pressed', String(selected))
const selectView = (index: number) =>
  cameraButtons.forEach((button, i) => pressed(button, i === index))
const FALLBACK = ['@front@', '@profile@', '@rear@', '@top@', '@doors@', '@engine@']

const PAINTS = [
  { label: 'Vermelho Candy', finish: 0xb20e1b, swatch: '#cf1628', metal: 0.44 },
  { label: 'Obsidiana', finish: 0x17131e, swatch: '#17131e', metal: 0.7 },
  { label: 'Prata', finish: 0x989da9, swatch: '#d8e0ee', metal: 0.76 },
  { label: 'Verde ácido', finish: 0x9fdf00, swatch: '#bdff09', metal: 0.32 },
  { label: 'Azul', finish: 0x0849b4, swatch: '#1176ff', metal: 0.55 },
  { label: 'Cobre', finish: 0xb54410, swatch: '#da6021', metal: 0.66 },
]
type Pose = {
  angle: number
  height: number
  zoom: number
  centerX: number
  centerY: number
  centerZ: number
}
const PRESETS: Record<number, Pose> = {
  0: { angle: 0.849, height: 0.225, zoom: 1.073, centerX: -0.087, centerY: 0.027, centerZ: 0 },
  1: { angle: 0, height: 0.068, zoom: 1.092, centerX: -0.05, centerY: 0.075, centerZ: 0 },
  2: { angle: -0.725, height: 0.307, zoom: 1.062, centerX: 0.024, centerY: 0.033, centerZ: 0 },
  3: { angle: 0, height: 1.561, zoom: 1.043, centerX: -0.06, centerY: 0.062, centerZ: 0 },
  9: { angle: PI / 2, height: 0.138, zoom: 1.311, centerX: -0.068, centerY: -0.106, centerZ: 0 },
}
// Camera eye, target and vertical field of view in the car's coordinate system.
const DETAILS: Partial<Record<number, [XYZ, XYZ, number]>> = {
  4: [[0.48, 1.183, -0.421], [-0.08, 0.779, 0.078], 57],
  5: [[-2.25, 1.84, 1.54], [-0.97, 0.658, 0], 39],
  6: [[0.55, 1.206, 0.314], [-0.375, 0.772, 0.314], 63],
  7: [[-0.225, 0.774, 2.07], [-0.805, 0.469, 0.65], 38],
  8: [[-0.133, 1.26, 0.003], [0.603, 0.884, 0], 62],
  10: [[0.022, 0.957, 0.314], [-0.106, 0.866, 0.314], 73],
  11: [[3.07, 2.15, 1.25], [1.52, 0.76, 0], 45],
  12: [[-3.89, 1.053, 0.64], [-1.914, 0.607, 0], 32],
}
function showImages() {
  ui.add('fallback', 'ready')
  const editions = ['street', 'sport', 'silk']
  const shots = [
    FALLBACK,
    [
      '@maniacs@',
      '@maniacs-perfil@',
      '@maniacs-traseira@',
      '@maniacs-topo@',
      '@maniacs-cabine@',
      '@maniacs-motor@',
    ],
    [
      '@teku@',
      '@teku-perfil@',
      '@teku-traseira@',
      '@teku-topo@',
      '@teku-cabine@',
      '@teku-motor@',
    ],
  ]
  let mode = 0,
    angle = 0
  const view = (i: number) => {
    angle = i
    selectView(i)
    byId('still').style.backgroundImage = 'url(' + (shots[mode][angle] ?? FALLBACK[angle]) + ')'
  }
  editions.forEach((id, j) => {
    byId(id).onclick = () => {
      mode = j
      document.body.dataset.style = ['plain', 'maniacs', 'teku'][j]
      editions.forEach((other, k) => pressed(byId(other), k === j))
      view(angle)
    }
  })
  byId('toast').textContent =
    'Prévia em imagens. Para girar o modelo, abra o HTML com WebGL 2 ativo.'
  cameraButtons.forEach((e, i) => (e.onclick = () => view(i)))
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    const key = e.key.toLowerCase()
    if (key === 's') byId(editions[(mode + 1) % 3]).click()
    if (key === 'c') byId('street').click()
    if (key === 'y') byId('silk').click()
    if (/^[1-6]$/.test(key)) view(Number(key) - 1)
  })
  view(0)
}
function download(blob: Blob, file: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}

function viewer() {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.003
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(25, 1, 0.04, 160)
  const road = createRoad(scene)
  const setStudio = softboxes(scene, renderer)
  const model = buildBoneShaker()
  scene.add(model.car)
  function enableShadows() {
    model.car.traverse((o) => {
      if (o instanceof T.Mesh && !o.material.transparent) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
  }
  enableShadows()
  let studio = true,
    lit = false,
    doorsOpen = false,
    roofOn = false,
    high = false,
    brake = false,
    timeout = 0,
    exporting = false
  let detail = -1
  const inspection = { yaw: 0, pitch: 0, zoom: 1, offset: new T.Vector3() }
  const closeup = () => DETAILS[detail]
  let current: Pose = { ...PRESETS[0] }
  let scheduled = false
  const note = (msg: string) => {
    ui.add('engaged')
    byId('toast').textContent = msg
    byId('toast').classList.add('show')
    clearTimeout(timeout)
    timeout = window.setTimeout(() => byId('toast').classList.remove('show'), 1850)
  }
  function render() {
    const { angle: a, height: h, zoom } = current
    const aspect = innerWidth / innerHeight
    const portrait = aspect < 0.91
    const top = clamp((h - 0.4) / 0.92)
    const fit = Math.max(1, Math.min(1.78, aspect * 1.06))
    const span = Math.min(5.79 / fit, (3.42 * 1.78) / Math.min(aspect, 1.88))
    let fov = (2 * Math.atan(Math.max(span, 5.66 / aspect) / 15.54) * 180) / PI
    fov += top * 1.4
    const extension = Number(doorsOpen) * (0.277 + 0.45 * top) * (1 - clamp((zoom - 1.16) / 0.71))
    // Compact landscape has two toolbar rows. Reserve vertical space
    // for the roof and the bottom controls without changing PNG framing.
    const compact =
      !ui.contains('clean') && aspect > 1.11 && (innerWidth < 1250 || innerHeight < 740)
    const headroom = compact
      ? clamp(142 / innerHeight, 0.1, 0.42)
      : ui.contains('clean')
        ? 0
        : 0.097
    const raised =
      gateOpen || roofOn
        ? (gateOpen ? 0.046 : 0.01) * (1 - top) * (1 - clamp((zoom - 1.31) / 0.38))
        : 0
    const gain = 1 + headroom * (1 - clamp((zoom - 1.31) / 0.51)) + raised
    const d = (7.77 * gain * (1 + extension * (compact ? 0.095 : 0.189))) / zoom
    camera.near = zoom < 2.1 ? 0.42 : 0.04
    const tele = 1 + 0.408 * (1 - clamp((zoom - 1.18) / 0.86))
    fov = (Math.atan(Math.tan((fov * PI) / 360) / tele) * 360) / PI
    camera.aspect = aspect
    camera.fov = fov
    const x =
      current.centerX +
      0.067 -
      0.068 * Math.sin(2 * a) * (1 - top) * (1 - clamp((zoom - 1.5) / 0.9))
    const y =
      current.centerY +
      0.673 +
      0.028 * top +
      0.11 * extension +
      (gateOpen ? 0.015 : 0) * (1 - top)
    camera.position.set(
      x - d * tele * Math.sin(a) * Math.cos(h),
      y + d * tele * Math.sin(h),
      current.centerZ + d * tele * Math.cos(a) * Math.cos(h),
    )
    camera.lookAt(x, y, current.centerZ)
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      0,
      portrait && !ui.contains('clean') ? -innerHeight * 0.019 : 0,
      innerWidth,
      innerHeight,
    )
    const cameraDetail = closeup()
    if (cameraDetail) {
      const [origin, aim, angle] = cameraDetail
      const target = new T.Vector3(...aim).add(inspection.offset)
      const delta = new T.Vector3(...origin).sub(new T.Vector3(...aim))
      const pose = new T.Spherical().setFromVector3(delta)
      pose.theta += inspection.yaw
      pose.phi = clamp(pose.phi + inspection.pitch, 0.04, PI - 0.04)
      camera.position.copy(target).add(delta.setFromSpherical(pose))
      camera.lookAt(target)
      const base = Math.min(
        111,
        (360 / PI) * Math.atan(Math.tan((PI * angle) / 360) * Math.max(1, 1.68 / aspect)),
      )
      camera.fov = clamp(base / inspection.zoom, 14, 111)
      camera.near = 0.011
      camera.clearViewOffset()
    }
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  let labelPending = false
  function updateLabel() {
    labelPending = false
    if (throttle()) requestLabel()
  }
  function requestLabel() {
    if (labelPending) return
    labelPending = true
    requestAnimationFrame(updateLabel)
  }
  const throttle = createThrottle(byId('throttle'), requestLabel, (rpm: number, load: number) => {
    model.setRPM(rpm, load)
    request()
  })
  let lowered = false
  let rim: Style = 'plain'
  const rimLabel = {
    plain: 'Clássicas • Faixa branca',
    maniacs: 'Maniacs • Bronze',
    teku: 'Teku • Turbina',
  }
  const next = (choice: Style) =>
    choice === 'plain' ? 'maniacs' : choice === 'maniacs' ? 'teku' : 'plain'
  let style: Style = 'plain'
  let fog = false
  model.setScreen(true)
  pressed(byId('windows'), false)
  byId('seats').onclick = () => go(8)
  byId('windows').onclick = () => {
    lowered = !lowered
    model.setScreen(!lowered)
    pressed(byId('windows'), lowered)
    highlightEdition()
    note(lowered ? 'Vidros abaixados' : 'Vidros fechados')
    request()
  }
  byId('rims').onclick = () => {
    rim = next(rim)
    model.setWheels(rim)
    enableShadows()
    pressed(byId('rims'), rim !== 'plain')
    note(rimLabel[rim])
    request()
  }
  let kitOff = false
  byId('noWing').onclick = () => {
    if (style === 'plain') return
    kitOff = !kitOff
    model.setKit(!kitOff)
    pressed(byId('noWing'), kitOff)
    note(kitOff ? 'Kit removido' : 'Kit instalado')
    request()
  }
  byId('boardsCam').onclick = () => go(7)
  byId('skullCam').onclick = () => go(12)
  byId('wingCam').onclick = () => go(11)
  let gateOpen = false
  function toggleTailgate(on: boolean) {
    gateOpen = on
    model.setTailgate(on ? 1 : 0)
    pressed(byId('brakes'), on)
    highlightEdition()
    request()
  }
  byId('brakes').onclick = () => {
    toggleTailgate(!gateOpen)
    note(gateOpen ? 'Tampa da caçamba aberta' : 'Tampa da caçamba fechada')
  }
  function frame() {
    scheduled = false
    render()
  }
  function request() {
    if (!scheduled) {
      scheduled = true
      requestAnimationFrame(frame)
    }
  }
  function size() {
    const maxRatio = innerWidth < 700 ? 2 : 1.65
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, maxRatio, 2380 / Math.max(innerWidth, innerHeight)),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    request()
  }
  function updateLights() {
    road(studio, lit, brake)
    model.lights(lit, brake, high, fog)
    pressed(byId('high'), high)
    pressed(byId('fog'), fog)
    pressed(byId('bulbs'), lit)
    highlightEdition()
    pressed(byId('night'), !studio)
    pressed(byId('studio'), studio)
    setStudio(studio)
    request()
  }
  function setDoors(open: boolean) {
    ui.add('engaged')
    model.openDoors(+open)
    doorsOpen = open
    pressed(byId('doors'), open)
    highlightEdition()
    request()
  }
  let gaugeView = false
  function go(index: number) {
    const prior = detail
    detail = index
    inspection.yaw = inspection.pitch = 0
    inspection.zoom = 1
    inspection.offset.set(0, 0, 0)
    gaugeView = index === 10
    pressed(byId('dial'), gaugeView)
    pressed(byId('seats'), index === 8)
    pressed(byId('skullCam'), index === 12)
    pressed(byId('wingCam'), index === 11)
    pressed(byId('boardsCam'), index === 7)
    if (lowered && (index === 4 || index === 5)) byId('windows').click()
    if (DETAILS[index] || DETAILS[prior]) {
      setDoors(index === 4 || index === 8)
      toggleRoof(false)
    }
    byId('mfd').hidden = ![4, 8].includes(index)
    byId('drive').hidden = ![2, 5, 6, 7, 10, 11].includes(index)
    selectView(
      [6, 8, 10].includes(index)
        ? 4
        : index === 7
          ? 2
          : index === 9 || index === 12
            ? 0
            : index === 11
              ? 2
              : index,
    )
    ui.add('engaged')
    const initial = PRESETS[index] ?? PRESETS[0]
    current = { ...initial }
    request()
  }
  function interrupted() {
    ui.add('engaged')
    if (!closeup()) {
      byId('mfd').hidden = true
      byId('drive').hidden = true
      pressed(byId('wingCam'), false)
    }
    selectView(-1)
  }
  function environment(on: boolean) {
    ui.add('engaged')
    studio = on
    updateLights()
  }
  const pointer = new Map<number, [number, number]>()
  let separation = 0
  const distance = () => {
    const [a, b] = [...pointer.values()]
    return Math.hypot(b[0] - a[0], b[1] - a[1])
  }
  function zoomBy(factor: number) {
    if (closeup()) {
      inspection.zoom = clamp(inspection.zoom * factor, 0.54, 4.75)
      request()
      return
    }
    current.zoom = clamp(current.zoom * factor, 0.69, 3.87)
    request()
  }
  function pan(dx: number, dy: number) {
    const close = closeup()
    const distance = close
      ? new T.Vector3(...close[0]).distanceTo(new T.Vector3(...close[1]))
      : 7.77 / current.zoom
    const scale = (2 * distance * Math.tan((camera.fov * PI) / 360)) / innerHeight
    const right = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
    const up = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
    const delta = right.multiplyScalar(-dx * scale).addScaledVector(up, dy * scale)
    if (closeup()) {
      inspection.offset.add(delta).clampLength(0, 0.51)
      request()
      return
    }
    current.centerX = clamp(current.centerX + delta.x, -1.98, 1.98)
    current.centerY = clamp(current.centerY + delta.y, -0.38, 1.22)
    current.centerZ = clamp(current.centerZ + delta.z, -0.9, 0.9)
    request()
  }
  canvas.oncontextmenu = (event) => event.preventDefault()
  function orbit(x: number, y: number) {
    if (closeup()) {
      inspection.yaw -= x
      inspection.pitch -= y
      request()
      return
    }
    current.angle += x
    current.height = clamp(current.height + y, 0.012, PI / 2 - 0.012)
    request()
  }
  canvas.addEventListener('pointerdown', (e) => {
    interrupted()
    canvas.setPointerCapture(e.pointerId)
    pointer.set(e.pointerId, [e.clientX, e.clientY])
    if (pointer.size === 2) separation = distance()
  })
  canvas.addEventListener('pointermove', (e) => {
    const previous = pointer.get(e.pointerId)
    if (!previous) return
    pointer.set(e.pointerId, [e.clientX, e.clientY])
    if (pointer.size === 2) {
      const d = distance()
      if (separation > 0) zoomBy(d / separation)
      pan((e.clientX - previous[0]) / 2, (e.clientY - previous[1]) / 2)
      separation = d
    } else if (pointer.size === 1 && (e.buttons === 2 || e.shiftKey)) {
      pan(e.clientX - previous[0], e.clientY - previous[1])
    } else if (pointer.size === 1) {
      const speed = 4.28 / Math.max(530, innerWidth)
      orbit(
        (previous[0] - e.clientX) * speed,
        ((e.clientY - previous[1]) * 3.6) / Math.max(640, innerHeight),
      )
    }
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, (e) => pointer.delete((e as PointerEvent).pointerId))
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      interrupted()
      zoomBy(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.043 : 0.0011)))
    },
    { passive: false },
  )
  canvas.ondblclick = () => {
    ui.remove('clean')
    go(0)
  }
  cameraButtons.forEach((e, i) => (e.onclick = () => go(i)))
  byId('auto').onclick = () => go(0)
  byId('doors').onclick = () => {
    if (lowered) byId('windows').click()
    setDoors(!doorsOpen)
  }
  byId('hood').onclick = () => {
    if (lowered) byId('windows').click()
    toggleRoof(!roofOn)
    note(roofOn ? 'Teto instalado' : 'Teto removido')
  }
  function toggleRoof(on: boolean) {
    if (!roofOn && !on) return
    ui.add('engaged')
    model.setRoof(on)
    roofOn = on
    highlightEdition()
    pressed(byId('hood'), roofOn)
    request()
  }
  byId('high').onclick = () => {
    high = !high
    if (high) {
      lit = true
    }
    updateLights()
    note(high ? 'Farol alto' : 'Farol baixo')
  }
  byId('fog').onclick = () => {
    fog = !fog
    updateLights()
    note(fog ? 'Lanternas acesas' : 'Lanternas apagadas')
  }
  let boost = false
  function setBoost(on: boolean) {
    boost = on
    model.setBoost(on ? 1 : 0)
    pressed(byId('trunk'), on)
    request()
  }
  byId('trunk').onclick = () => {
    setBoost(!boost)
    note(boost ? 'Boost ativo · Ver escape [7]' : 'Boost desligado')
  }
  byId('mfd').onclick = () => go(6)
  byId('bulbs').onclick = () => {
    ui.add('engaged')

    lit = !lit
    if (!lit) high = false
    updateLights()
  }
  byId('horn').onclick = () => {
    beep()
    note('Sinal sonoro')
  }
  byId('night').onclick = () => environment(false)
  byId('studio').onclick = () => environment(true)
  byId('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      ui.toggle('clean')
      request()
      note('Toque duas vezes na cena para voltar')
    }
  }
  byId('camera').onclick = () => {
    render()
    canvas.toBlob((data) => {
      if (data) {
        download(data, getFileName('png'))
        note('Foto pronta')
      }
    }, 'image/png')
  }
  const swatches = byId('swatches')
  for (const [i, c] of PAINTS.entries()) {
    const btn = document.createElement('button')
    btn.title = c.label
    btn.setAttribute('aria-label', c.label)
    btn.style.setProperty('--ink', c.swatch)
    pressed(btn, i === 0)
    btn.onclick = () => {
      if (style !== 'plain') setStyle('plain', i)
      else finish(i)
    }
    swatches.appendChild(btn)
  }
  function finish(i: number) {
    ui.add('engaged')
    const c = PAINTS[i]
    for (const [j, other] of Array.from(swatches.children).entries())
      pressed(other, j === i && style === 'plain')
    byId('color-name').textContent =
      style === 'maniacs'
        ? 'Maniacs • Chamas'
        : style === 'teku'
          ? 'Teku • Azul e branco'
          : c.label
    model.setPaint(c.finish, c.metal, style)
    model.setBoost(boost ? 1 : 0)
    updateLights()
    highlightEdition()
    request()
  }
  function highlightEdition() {
    byId('noWing').style.display = style === 'plain' ? 'none' : ''
    pressed(byId('street'), style === 'plain')
    pressed(byId('sport'), style === 'maniacs')
    pressed(byId('silk'), style === 'teku')

    pressed(byId('display'), !lowered && roofOn && gateOpen && doorsOpen)
  }
  function setStyle(mode: typeof style, i = 0) {
    style = mode
    document.body.dataset.style = mode
    kitOff = false
    model.setKit(true)
    pressed(byId('noWing'), false)

    rim = mode
    model.setWheels(mode)
    enableShadows()
    pressed(byId('rims'), rim !== 'plain')
    setRaceSound(mode)
    finish(i)
    const label =
      mode !== 'plain' ? byId('color-name').textContent! : 'Normal · ' + PAINTS[i].label
    note(label)
  }
  byId('dial').onclick = () => {
    go(gaugeView ? 6 : 10)
  }
  byId('street').onclick = () => setStyle('plain')
  byId('sport').onclick = () => setStyle('maniacs')
  byId('silk').onclick = () => setStyle('teku')
  byId('display').onclick = () => {
    const open = lowered || !(doorsOpen && roofOn && gateOpen)
    if (lowered) byId('windows').click()
    go(0)
    toggleTailgate(open)
    setDoors(open)
    toggleRoof(open)
    if (open) note('Bone Shaker em exposição')
  }
  function getFileName(ext: string) {
    const suffix =
      (style === 'plain' ? '' : style === 'maniacs' ? '-maniacs' : '-teku') +
      (doorsOpen && roofOn && gateOpen ? '-exposicao' : '')
    return 'bone-shaker' + suffix + '.' + ext
  }
  async function getGlb() {
    const root = model.car.clone()
    const omit: T.Object3D[] = []
    root.traverse((o) => {
      if (o instanceof T.Sprite || !o.visible || (o instanceof T.Mesh && !o.material.visible))
        omit.push(o)
    })
    for (const obj of omit) obj.removeFromParent()
    const prune = (node: T.Object3D) => {
      for (const child of [...node.children]) {
        prune(child)
        if (child instanceof T.Group && !child.children.length) child.removeFromParent()
      }
    }
    prune(root)
    // Explicit orthonormal frames avoid differences between glTF viewers on
    // the ribbed headlamp lenses and brushed metal surfaces.
    root.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      if (!o.material.normalMap) return
      const geo: T.BufferGeometry = o.geometry.clone()
      o.geometry = geo
      if (!geo.index)
        geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
      geo.computeTangents()
      const tangent = geo.attributes.tangent
      const n = new T.Vector3(),
        v = new T.Vector3(),
        axis = new T.Vector3()
      for (let i = 0; i < tangent.count; i++) {
        v.fromBufferAttribute(tangent, i)
        n.fromBufferAttribute(geo.attributes.normal, i).normalize()
        v.addScaledVector(n, -v.dot(n))
        if (!(v.lengthSq() > 1e-8)) {
          if (Math.abs(n.x) < 0.85) axis.set(1, 0, 0)
          else axis.set(0, 1, 0)
          v.crossVectors(n, axis)
        }
        v.normalize()
        tangent.setXYZW(i, v.x, v.y, v.z, tangent.getW(i) < 0 ? -1 : 1)
      }
    })
    root.updateMatrixWorld(true)
    return (await new GLTFExporter().parseAsync(root, {
      binary: true,
      onlyVisible: true,
      trs: true,
    })) as ArrayBuffer
  }
  async function saveModel() {
    if (exporting) return
    exporting = true
    try {
      note('Preparando o modelo')
      const filename = getFileName('glb')
      download(new Blob([await getGlb()], { type: 'model/gltf-binary' }), filename)
      note('Modelo GLB pronto')
    } catch (e) {
      console.error(e)
      note('Não foi possível exportar o modelo')
    } finally {
      exporting = false
    }
  }
  byId('download').onclick = () => void saveModel()
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    const k = e.key.toLowerCase()
    if (['1', '2', '3', '4', '5', '6'].includes(k)) go(Number(k) - 1)
    if (k === ' ' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      if (!e.repeat) byId('auto').click()
    }
    if (k.startsWith('arrow')) {
      e.preventDefault()
      interrupted()
      orbit(
        k === 'arrowright' ? 0.087 : k === 'arrowleft' ? -0.087 : 0,
        k === 'arrowup' ? 0.049 : k === 'arrowdown' ? -0.049 : 0,
      )
    }
    if (k === '+' || k === '=' || k === '-') {
      interrupted()
      zoomBy(k === '-' ? 0.89 : 1.12)
    }
    if (e.repeat) return
    if (k === 'j') go(11)
    if (k === 'q') go(12)
    if (k === 'z') byId('brakes').click()
    if (k === 'i') byId('noWing').click()
    if (k === 's') setStyle(next(style))
    if (k === 'y') setStyle('teku')
    if (k === 'c') setStyle('plain')
    if (k === 'x') byId('display').click()
    if (k === 'v') byId('windows').click()
    if (k === 'w') byId('rims').click()
    if (k === 'd') byId('doors').click()
    if (k === 'o') byId('hood').click()
    if (k === 'n') byId('horn').click()
    if (k === 'l') byId('bulbs').click()
    if (k === 'p') byId('camera').click()
    if (k === 'f') byId('full').click()
    if (k === 'g') void saveModel()
    if (k === 'b') {
      brake = true
      updateLights()
    }
    if (k === 'u') byId('fog').click()
    if (k === 'k') byId('trunk').click()
    if (k === 'h') byId('high').click()
    if (k === '0') byId('dial').click()
    if (k === 't') go(6)
    if (k === '7') go(7)
    if (k === '8') go(8)
    if (k === '9') go(9)
    if (k === 'm' || k === 'escape') {
      ui.toggle('clean', k === 'm' && !ui.contains('clean'))
      request()
    }
    if (k === 'r') {
      setBoost(false)
      if (lowered) byId('windows').click()
      toggleTailgate(false)
      lit = high = fog = brake = false
      updateLights()

      setDoors(false)
      toggleRoof(false)
      go(0)
    }
  })
  function stopBraking() {
    if (brake) {
      brake = false
      updateLights()
    }
  }
  window.addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() === 'b') stopBraking()
  })
  window.addEventListener('blur', stopBraking)
  window.addEventListener('resize', size)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    showImages()
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  size()
  updateLights()
  requestAnimationFrame(() => {
    ui.add('ready')
    setTimeout(() => ui.add('engaged'), 6200)
  })
}
try {
  viewer()
} catch (error) {
  console.error(error)
  showImages()
}
