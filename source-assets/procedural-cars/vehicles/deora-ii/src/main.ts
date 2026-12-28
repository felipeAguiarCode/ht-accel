import { createThrottle, beep, setRaceSound } from './rev'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { buildDeora } from './car'
import { softboxes } from './light'
import { createRoad } from './road'
import { PI, clamp } from './geometry'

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
  { label: 'Azul Pacífico', finish: 0x243eae, swatch: '#274abe', metal: 0.68 },
  { label: 'Azul Glacial', finish: 0x75bfef, swatch: '#73c0fc', metal: 0.376 },
  { label: 'Vermelho Rallye', finish: 0xdc121c, swatch: '#ef3338', metal: 0.27 },
  { label: 'Amarelo Solar', finish: 0xffbf15, swatch: '#ffbc1e', metal: 0.213 },
  { label: 'Titânio', finish: 0x999fa8, swatch: '#afafb5', metal: 0.719 },
  { label: 'Azul Noturno', finish: 0x092245, swatch: '#0a2754', metal: 0.492 },
]
const PRESETS = [
  { angle: 0.716, height: 0.238, zoom: 0.885, centerX: -0.029, centerY: 0.083 },
  { angle: 0, height: 0.061, zoom: 0.976, centerX: -0.065, centerY: 0.17 },
  { angle: -0.822, height: 0.338, zoom: 0.886, centerX: -0.131, centerY: 0.046 },
  { angle: 0, height: 1.566, zoom: 0.975, centerX: -0.065, centerY: -0.068 },
  { angle: -0.74, height: 0.442, zoom: 4.4, centerX: 0.154, centerY: -0.039 },
  { angle: -PI / 2, height: 1.31, zoom: 2.32, centerX: 1.358, centerY: -0.112 },
  { angle: -PI / 2, height: 0.398, zoom: 12.4, centerX: -0.17, centerY: -0.099 },
  { angle: 1.473, height: 1.138, zoom: 2.187, centerX: -1.745, centerY: -0.247 },
  { angle: 0.77, height: 0.66, zoom: 8.5, centerX: 0.43, centerY: -0.077 },
  { angle: PI / 2, height: 0.096, zoom: 1.105, centerX: -0.068, centerY: 0.048 },
  { angle: -PI / 2, height: 0.38, zoom: 24.2, centerX: -0.228, centerY: -0.014, centerZ: -0.323 },
  { angle: -1.05, height: 0.336, zoom: 1.728, centerX: 1.64, centerY: 0.207 },
].map((view) => ({ centerZ: 0, ...view }))
type Pose = (typeof PRESETS)[number]
function showImages() {
  ui.add('fallback', 'ready')
  const editions = ['street', 'sport', 'silk']
  const shots = [
    FALLBACK,
    ['@teku@', '@teku-perfil@', '@teku-traseira@', '@teku-topo@', '@teku-cabine@', '@teku-motor@'],
    [
      '@sunset@',
      '@sunset-perfil@',
      '@sunset-traseira@',
      '@sunset-topo@',
      '@sunset-cabine@',
      '@sunset-motor@',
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
  const model = buildDeora()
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
    raised = false,
    high = false,
    brake = false,
    timeout = 0,
    exporting = false
  let detail = -1
  const inspection = { yaw: 0, pitch: 0, zoom: 1, offset: new T.Vector3() }
  const closeup = () => [4, 5, 6, 7, 8, 10].includes(detail)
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
    let fov = (2 * Math.atan(Math.max(span, 5.41 / aspect) / 15.54) * 180) / PI
    fov += top * 1.4 + clamp((zoom - 4) / 4.1) * (42.35 - 12 * clamp((zoom - 9.96) / 0.76))
    if (zoom > 5) fov = Math.min(fov, portrait ? 98 : 76)
    const extension = Number(canopyOpen) * (1 + 1.3 * top) * (1 - clamp((zoom - 1.16) / 0.71))
    const lidLift = Number(raised) * (1 - top) * (1 - clamp((zoom - 1.2) / 0.54))
    const d = (7.77 * (1 + extension * 0.145 + lidLift * 0.23)) / zoom
    camera.near = zoom < 2.1 ? 0.42 : 0.04
    const tele = 1 + 0.408 * (1 - clamp((zoom - 1.18) / 0.86))
    fov = (Math.atan(Math.tan((fov * PI) / 360) / tele) * 360) / PI
    camera.aspect = aspect
    camera.fov = fov
    if (gaugeView) {
      camera.fov = Math.max(50, (Math.atan(0.81 / aspect) * 360) / PI)
      camera.near = 0.012
    } else if (!portrait && zoom > 9) camera.fov = Math.sin(a) < 0 ? 65 : 74
    const x =
      current.centerX +
      0.067 -
      0.068 * Math.sin(2 * a) * (1 - top) * (1 - clamp((zoom - 1.5) / 0.9))
    const y = current.centerY + 0.618 + 0.028 * top + 0.186 * extension + lidLift * 0.618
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
      portrait ? innerHeight * 0.063 : 0,
      innerWidth,
      innerHeight,
    )
    if (closeup()) {
      const [origin, aim, angle] = (
        detail === 4
          ? [[-2.675, 1.253, -0.193], [-1.395, 0.819, 0.105], 59]
          : detail === 5
            ? [[2.42, 4.1, 0], [1.36, 0.69, 0], 27]
            : detail === 6
              ? [[-1.102, 1.243, 0.35], [-1.846, 0.915, 0.31], 57]
              : detail === 7
                ? [[2.02, 3.928, 0], [0.624, 1, 0], 50]
                : detail === 8
                  ? [[-2.153, 1.18, 0.17], [-1.02, 0.848, -0.257], 62]
                  : [[-1.472, 1.005, 0.35], [-1.823, 0.856, 0.35], 47]
      ) as [[number, number, number], [number, number, number], number]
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
    const lid = model.car.getObjectByName('Tonneau')!
    const hoop = model.car.getObjectByName('Hoop')!
    if (detail === 5) {
      lid.visible = false
      hoop.visible = false
    }
    renderer.render(scene, camera)
    lid.visible = true
    hoop.visible = true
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
  let rim: import('./car').Style = 'plain'
  const rimLabel = {
    plain: 'Cromo 8',
    teku: 'Teku',
    sunset: 'Sunset • retrô',
  }
  const next = (choice: import('./car').Style) =>
    choice === 'plain' ? 'teku' : choice === 'teku' ? 'sunset' : 'plain'
  let style: import('./car').Style = 'plain'
  let fog = false,
    boardsOff = false
  model.setScreen(true)
  pressed(byId('windows'), false)
  byId('windows').onclick = () => {
    lowered = !lowered
    model.setScreen(!lowered)
    pressed(byId('windows'), lowered)
    highlightEdition()
    note(lowered ? 'Vidro da cabine oculto' : 'Vidro da cabine visível')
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
  let noWing = false
  byId('noWing').onclick = () => {
    if (style === 'plain') return
    noWing = !noWing
    model.setVane(!noWing)
    pressed(byId('noWing'), noWing)
    note(noWing ? 'Acabamento dianteiro removido' : 'Acabamento dianteiro instalado')
    request()
  }
  byId('boardsCam').onclick = () => go(7)
  byId('wingCam').onclick = () => go(11)
  let opened = false
  function setSpoiler(on: boolean) {
    opened = on
    model.raiseSpoiler(on ? 1 : 0)
    pressed(byId('brakes'), on)
    request()
  }
  byId('brakes').onclick = () => {
    if (raised) setHood(false)
    else setSpoiler(!opened)
    note(opened ? 'Arco elevado' : 'Arco recolhido')
  }
  let steering = 0
  function setSteering(direction: number) {
    steering = direction === steering ? 0 : direction
    model.steer(steering)
    pressed(byId('left'), steering === 1)
    pressed(byId('right'), steering === -1)
    request()
  }
  byId('left').onclick = () => setSteering(1)
  byId('right').onclick = () => setSteering(-1)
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
    model.openCockpit(+open)
    canopyOpen = open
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
    if ([4, 5, 6, 7, 8, 9, 10, 11].includes(index) || [4, 5, 6, 7, 8, 10].includes(prior)) {
      setCanopy(index === 4 || index === 8)
      if (index === 7) hideBoards(false)
      setHood(index === 5)
    }
    byId('mfd').hidden = ![4, 8].includes(index)
    byId('mfd').querySelector('span')!.textContent = index === 4 ? 'Ver painel' : 'Ver cabine'
    byId('mfd').title = index === 4 ? 'Ver painel (T)' : 'Ver cabine (5)'
    byId('drive').hidden = ![3, 5, 6, 10].includes(index)
    byId('left').hidden = byId('right').hidden = index === 5 || index === 10

    byId('throttle').hidden = index === 3

    selectView([6, 8, 10].includes(index) ? 4 : index === 7 ? 0 : index)
    ui.add('engaged')
    const initial = PRESETS[index]
    current = { ...initial }
    request()
  }
  function interrupted() {
    ui.add('engaged')
    byId('mfd').hidden = true
    byId('drive').hidden = true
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
    current.zoom = clamp(
      current.zoom * factor,
      0.69,
      gaugeView ? 68 : current.zoom > 4 ? 17.5 : 3.87,
    )
    request()
  }
  function pan(dx: number, dy: number) {
    const scale = (2 * 7.77 * Math.tan((camera.fov * PI) / 360)) / current.zoom / innerHeight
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
    setCanopy(!canopyOpen)
  }
  byId('hood').onclick = () => {
    if (raised && cameraButtons[5].getAttribute('aria-pressed') === 'true') go(0)
    else setHood(!raised)
  }
  function setHood(on: boolean) {
    if (!raised && !on) return
    ui.add('engaged')
    if (on !== opened) setSpoiler(on)
    model.openEngine(+on)
    raised = on
    highlightEdition()
    pressed(byId('hood'), raised)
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
  function hideBoards(on: boolean) {
    boardsOff = on
    model.setBoards(!on)
    pressed(byId('trunk'), on)
    highlightEdition()
    request()
  }
  byId('trunk').onclick = () => {
    hideBoards(!boardsOff)
    note(boardsOff ? 'Pranchas retiradas' : 'Pranchas instaladas')
  }
  byId('mfd').onclick = () => go(detail === 4 ? 6 : 4)
  byId('bulbs').onclick = () => {
    ui.add('engaged')

    lit = !lit
    if (!lit) high = false
    updateLights()
  }
  byId('horn').onclick = () => {
    beep()
    note('Buzina bitonal')
  }
  byId('night').onclick = () => environment(false)
  byId('studio').onclick = () => environment(true)
  byId('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      ui.toggle('clean')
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
      style === 'teku' ? 'Teku' : style === 'sunset' ? 'Sunset' : c.label
    model.setPaint(c.finish, c.metal, style)
    updateLights()
    highlightEdition()
    request()
  }
  function highlightEdition() {
    byId('noWing').style.display = style === 'plain' ? 'none' : ''
    pressed(byId('street'), style === 'plain')
    pressed(byId('sport'), style === 'teku')
    pressed(byId('silk'), style === 'sunset')

    pressed(byId('display'), raised && canopyOpen)
  }
  function setStyle(mode: typeof style, i = 0) {
    style = mode
    noWing = false
    model.setVane(true)
    pressed(byId('noWing'), false)

    rim = mode
    model.setWheels(mode)
    enableShadows()
    pressed(byId('rims'), rim !== 'plain')
    setRaceSound(mode !== 'plain')
    finish(i)
    note(mode !== 'plain' ? byId('color-name').textContent! : 'Normal · ' + PAINTS[i].label)
  }
  byId('dial').onclick = () => {
    go(gaugeView ? 6 : 10)
  }
  byId('street').onclick = () => setStyle('plain')
  byId('sport').onclick = () => setStyle('teku')
  byId('silk').onclick = () => setStyle('sunset')
  byId('display').onclick = () => {
    const open = !(canopyOpen && raised)
    go(0)
    setSpoiler(open)
    setCanopy(open)
    setHood(open)
    hideBoards(false)
    if (open) note('Exposição · Deora II')
  }
  function getFileName(ext: string) {
    const suffix =
      (style === 'plain' ? '' : style === 'teku' ? '-teku' : '-sunset') +
      (canopyOpen && raised ? '-exposicao' : '')
    return 'deora-ii' + suffix + '.' + ext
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
    // the ribbed headlamp lenses and the grain of the upholstery.
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || !o.material.normalMap) return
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
    if (k === 'z') byId('brakes').click()
    if (k === 'i') byId('noWing').click()
    if (k === 's') setStyle(next(style))
    if (k === 'y') setStyle('sunset')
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
    if (k === 'm') ui.toggle('clean')
    if (k === 'escape') ui.remove('clean')
    if (k === 'q') setSteering(1)
    if (k === 'e') setSteering(-1)
    if (k === 'r') {
      setSteering(0)
      setSpoiler(false)
      lit = high = fog = brake = false
      updateLights()

      setCanopy(false)
      setHood(false)
      hideBoards(false)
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
