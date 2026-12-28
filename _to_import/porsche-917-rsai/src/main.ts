import { createThrottle, beep, setRaceSound } from './rev'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { build917RSAI, type Style } from './car'
import { softboxes } from './light'
import { createRoad } from './road'
import { PI, clamp, type XYZ } from './geometry'

const byId = (id: string) => document.getElementById(id)!
const canvas = byId('view') as HTMLCanvasElement
const ui = document.body.classList
const cameraButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-shot]'))
const pressed = (el: Element, selected: boolean) =>
  el.setAttribute('aria-pressed', String(selected))
const selectView = (index: number) =>
  cameraButtons.forEach((button, i) => pressed(button, i === index))
const FALLBACK = ['@front@', '@profile@', '@rear@', '@top@', '@doors@', '@engine@']

const PAINTS = [
  { label: 'Antracite', finish: 0x262d38, swatch: '#343e4d', metal: 0.32 },
  { label: 'Aqua', finish: 0x00abc0, swatch: '#12cce6', metal: 0.58 },
  { label: 'Prata', finish: 0x989da9, swatch: '#d8e0ee', metal: 0.76 },
  { label: 'Azul cobalto', finish: 0x0844d8, swatch: '#1367ef', metal: 0.48 },
  { label: 'Pérola', finish: 0xebeef7, swatch: '#f6f8ff', metal: 0.32 },
  { label: 'Vermelho', finish: 0xc81320, swatch: '#ed1520', metal: 0.31 },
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
  0: { angle: 0.912, height: 0.367, zoom: 1.023, centerX: -0.057, centerY: -0.153, centerZ: 0 },
  1: { angle: 0, height: 0.082, zoom: 1.025, centerX: -0.076, centerY: 0.025, centerZ: 0 },
  2: { angle: -0.94, height: 0.369, zoom: 1.021, centerX: -0.024, centerY: -0.035, centerZ: 0 },
  3: { angle: 0, height: 1.561, zoom: 1.046, centerX: -0.06, centerY: 0, centerZ: 0 },
  9: { angle: PI / 2, height: 0.286, zoom: 1.081, centerX: -0.068, centerY: -0.192, centerZ: 0 },
  11: { angle: -1.05, height: 0.423, zoom: 1.86, centerX: 1.877, centerY: 0.037, centerZ: 0 },
  12: { angle: -PI / 2, height: 0.252, zoom: 1.086, centerX: -0.043, centerY: 0.002, centerZ: 0 },
}
// Camera eye, target and vertical field of view in the car's coordinate system.
const DETAILS: Partial<Record<number, [XYZ, XYZ, number]>> = {
  4: [[0.859, 1.527, 0.494], [0.103, 0.534, 0], 43],
  5: [[1.902, 1.764, 0.611], [1.718, 0.43, 0], 38],
  6: [[-0.17, 0.896, 0.016], [-1.866, 0.192, 0], 55],
  7: [[3.59, 0.401, 0.282], [2.332, 0.253, 0], 28],
  8: [[-1.799, 0.612, 2.461], [-1.08, 0.339, 0.945], 30],
  10: [[-3.23, 0.426, 1.131], [-2.277, 0.177, 0.714], 24],
}
const STYLES: Style[] = ['plain', 'gulf', 'hippie']
const CATALOG = {
  plain: ['Test', 'RS AI'],
  gulf: ['Gulf', 'Nº 20'],
  hippie: ['Hippie', 'Nº 03'],
} as const
function setEditionInfo(mode: Style) {
  const [name, designation] = CATALOG[mode]
  document.body.dataset.style = mode
  byId('editionName').textContent = name.toUpperCase()
  byId('editionYear').textContent = designation
  byId('editionInfo').title = 'Porsche 917 • ' + name + ' • ' + designation
}

function showImages() {
  ui.remove('clean')
  ui.add('fallback', 'ready')
  const editions = ['street', 'sport', 'silk']
  const shots = [
    FALLBACK,
    [
      '@gulf@',
      '@gulf-perfil@',
      '@gulf-traseira@',
      '@gulf-topo@',
      '@gulf-central-ia@',
      '@gulf-motor@',
    ],
    [
      '@hippie@',
      '@hippie-perfil@',
      '@hippie-traseira@',
      '@hippie-topo@',
      '@hippie-central-ia@',
      '@hippie-motor@',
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
      setEditionInfo(STYLES[j])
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
  const current = STYLES.findIndex((s) => s === document.body.dataset.style)
  byId(editions[Math.max(0, current)]).click()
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
  const settings = {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  } as const
  const context = canvas.getContext('webgl2', settings) as WebGL2RenderingContext | null
  if (!context) return showImages()
  const renderer = new T.WebGLRenderer({ canvas, context, ...settings })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.003
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(25, 1, 0.04, 160)
  const road = createRoad(scene)
  const setStudio = softboxes(scene, renderer)
  const model = build917RSAI()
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
    canopyOpen = false,
    hoodOpen = false,
    high = false,
    brake = false,
    timeout = 0,
    exporting = false
  let detail = 0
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
    const extension = Number(canopyOpen) * (0.277 + 0.45 * top) * (1 - clamp((zoom - 1.16) / 0.71))
    // Compact landscape has two toolbar rows. Reserve vertical space
    // for the spoiler and the bottom controls without changing PNG framing.
    const compact =
      !ui.contains('clean') && aspect > 1.11 && (innerWidth < 1250 || innerHeight < 740)
    const headroom = compact
      ? clamp(142 / innerHeight, 0.1, 0.42)
      : ui.contains('clean')
        ? 0
        : 0.069
    const raised =
      wingRaised || canopyOpen
        ? (wingRaised ? 0.028 : 0.026) * (1 - top) * (1 - clamp((zoom - 1.31) / 0.38))
        : 0
    const gain = 1 + headroom * (1 - clamp((zoom - 1.11) / 0.58)) + raised
    const d = (1.05 * (7.77 * gain * (1 + extension * (compact ? 0.095 : 0.189)))) / zoom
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
      0.379 +
      0.028 * top +
      0.202 * extension +
      (canopyOpen ? 0.075 : wingRaised ? 0.061 : 0) * (1 - top)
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
  let sensorsOff = false
  let rim: Style = 'plain'
  const rimLabel = {
    plain: 'RS AI • Carbono',
    gulf: 'Gulf • Magnésio',
    hippie: 'Hippie • 18 aletas',
  }
  const next = (choice: Style) =>
    choice === 'plain' ? 'gulf' : choice === 'gulf' ? 'hippie' : 'plain'
  let style: Style = 'plain'
  let fog = false
  model.setScreen(true)
  pressed(byId('windows'), false)
  byId('seats').onclick = () => go(8)
  byId('windows').onclick = () => {
    sensorsOff = !sensorsOff
    model.setScreen(!sensorsOff)
    pressed(byId('windows'), sensorsOff)
    highlightEdition()
    note(sensorsOff ? 'Sensores removidos' : 'Sensores instalados')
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
    kitOff = !kitOff
    model.setKit(!kitOff)
    pressed(byId('noWing'), kitOff)
    note(kitOff ? 'Adesivos removidos' : 'Adesivos aplicados')
    request()
  }
  byId('boardsCam').onclick = () => go(7)
  byId('wingCam').onclick = () => go(11)
  let wingRaised = false
  function setSpoiler(on: boolean) {
    wingRaised = on
    model.raiseSpoiler(on ? 1 : 0)
    pressed(byId('brakes'), on)
    highlightEdition()
    request()
  }
  byId('brakes').onclick = () => {
    setSpoiler(!wingRaised)
    note(wingRaised ? 'Asa elevada' : 'Asa em posição normal')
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
  function setCanopy(open: boolean) {
    ui.add('engaged')
    model.openCell(+open)
    canopyOpen = open
    pressed(byId('doors'), open)
    highlightEdition()
    request()
  }
  let lampView = false
  function go(index: number) {
    const prior = detail
    detail = index
    inspection.yaw = inspection.pitch = 0
    inspection.zoom = 1
    inspection.offset.set(0, 0, 0)
    lampView = index === 10
    pressed(byId('dial'), lampView)
    pressed(byId('seats'), index === 8)
    pressed(byId('wingCam'), index === 11)
    pressed(byId('boardsCam'), index === 7)

    if (DETAILS[index] || DETAILS[prior]) {
      setCanopy(index === 4)
      setHoodOpen(index === 5)
    }
    byId('mfd').hidden = index !== 4
    byId('drive').hidden = ![2, 5, 6, 7, 10, 11].includes(index)
    selectView(
      index === 6 ? 4 : [7, 11, 12].includes(index) ? 2 : [8, 9, 10].includes(index) ? 0 : index,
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
  // An active end view doubles as a direct front/rear camera, including on touch.
  cameraButtons.forEach((button, index) => {
    button.onclick = () => {
      const active = detail === index && button.getAttribute('aria-pressed') === 'true'
      const aligned = index === 0 ? 9 : index === 2 ? 12 : index
      go(active ? aligned : index)
    }
  })
  byId('auto').onclick = () => go(0)
  byId('doors').onclick = () => {
    setCanopy(!canopyOpen)
  }
  byId('hood').onclick = () => {
    setHoodOpen(!hoodOpen)
    note(hoodOpen ? 'Dutos abertos' : 'Dutos fechados')
  }
  function setHoodOpen(on: boolean) {
    if (!hoodOpen && !on) return
    ui.add('engaged')
    model.setHood(!on)
    hoodOpen = on
    highlightEdition()
    pressed(byId('hood'), hoodOpen)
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
    note(boost ? 'Escape aquecido · Ver [7]' : 'Escape frio')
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
      style === 'gulf' ? 'Gulf • Azul e laranja' : style === 'hippie' ? 'Hippie • Violeta' : c.label
    model.setPaint(c.finish, c.metal, style)
    model.setBoost(boost ? 1 : 0)
    updateLights()
    highlightEdition()
    request()
  }
  function highlightEdition() {
    pressed(byId('street'), style === 'plain')
    pressed(byId('sport'), style === 'gulf')
    pressed(byId('silk'), style === 'hippie')

    pressed(byId('display'), !sensorsOff && hoodOpen && wingRaised && canopyOpen)
  }
  function setStyle(mode: typeof style, i = 0) {
    style = mode
    setEditionInfo(mode)
    kitOff = false
    model.setKit(true)
    pressed(byId('noWing'), false)

    rim = mode
    model.setWheels(mode)
    enableShadows()
    pressed(byId('rims'), rim !== 'plain')
    setRaceSound(mode)
    finish(i)
    const label = mode !== 'plain' ? byId('color-name').textContent! : 'Normal · ' + PAINTS[i].label
    note(label)
  }
  byId('dial').onclick = () => {
    go(lampView ? 0 : 10)
  }
  byId('street').onclick = () => setStyle('plain')
  byId('sport').onclick = () => setStyle('gulf')
  byId('silk').onclick = () => setStyle('hippie')
  byId('display').onclick = () => {
    const open = sensorsOff || !(canopyOpen && hoodOpen && wingRaised)
    if (sensorsOff) byId('windows').click()
    go(0)
    setSpoiler(open)
    setCanopy(open)
    setHoodOpen(open)
    if (open) note('Porsche 917-RS AI em exposição')
  }
  function getFileName(ext: string) {
    const suffix =
      (style === 'plain' ? '' : style === 'gulf' ? '-gulf' : '-hippie') +
      (canopyOpen && hoodOpen && wingRaised ? '-exposicao' : '')
    return 'porsche-917-rsai' + suffix + '.' + ext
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
  let steering = 0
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
    if (k === '[' || k === ']' || k === '\\' || k === 'r') {
      steering =
        k === '[' ? Math.max(-1, steering - 0.25) : k === ']' ? Math.min(1, steering + 0.25) : 0
      model.steer(steering)
      request()
    }
    if (k === 'q') go(12)
    if (k === 'j') go(11)
    if (k === 'z') byId('brakes').click()
    if (k === 'i') byId('noWing').click()
    if (k === 's') setStyle(next(style))
    if (k === 'y') setStyle('hippie')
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
      if (sensorsOff) byId('windows').click()
      setSpoiler(false)
      lit = high = fog = brake = false
      updateLights()

      setCanopy(false)
      setHoodOpen(false)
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
    setEditionInfo(style)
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
