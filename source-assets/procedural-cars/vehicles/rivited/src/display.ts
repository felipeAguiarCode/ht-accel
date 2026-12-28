import * as T from 'three'
import { tex, mat, PI } from './geometry'
import type { Style } from './car'

type Ctx = CanvasRenderingContext2D
const INK = '#eff6ff'
export function carbonTrim() {
  const m = mat(0xc9d3e5, 0.37, 0.407)
  m.name = 'Cockpit • 2x2 twill'
  const t = tex(256, 256, (g) => {
    for (let i = -1; i < 32; i++)
      for (let j = 0; j < 32; j++) {
        const x = i * 8,
          y = j * 8
        const row = (i + 2 * j) % 4
        const v = row === 0 || row === 1
        const grad = g.createLinearGradient(x, y, x + (v ? 8 : 0), y + (v ? 0 : 8))
        grad.addColorStop(0, v ? '#131519' : '#191b20')
        grad.addColorStop(0.55, v ? '#2d3137' : '#494d52')
        grad.addColorStop(1, v ? '#16191d' : '#202327')
        g.fillStyle = grad
        g.fillRect(x, y, 8, 8)
        g.fillStyle = '#0002'
        g.fillRect(x + 3, y + 3, v ? 1 : 7, v ? 7 : 1)
      }
  })
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(8, 7)
  m.map = t
  return m
}

export function perforated() {
  const m = mat(0x5a5a5a, 0.051, 0.64)
  m.name = 'Hex perforation'
  const t = tex(256, 256, (c) => {
    c.fillStyle = '#d1d3d4'
    c.fillRect(0, 0, 256, 256)
    for (let j = -1; j < 9; j++)
      for (let i = -1; i < 9; i++) {
        const a = i * 32 + 16 * (j % 2),
          b = j * 32
        c.beginPath()
        for (let k = 0; k < 6; k++)
          c.lineTo(a + 6 * Math.sin((k * PI) / 3), b + 6 * Math.cos((k * PI) / 3))
        c.closePath()
        c.fillStyle = '#050709'
        c.fill()
        c.lineWidth = 1.2
        c.strokeStyle = '#ffffff'
        c.stroke()
      }
  })
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(9, 11)
  m.map = t
  return m
}

export function lettering(word: string) {
  const m = mat(0xffffff, 0.25, 0.32)
  m.name = 'Rivited • ' + word
  m.alphaTest = 0.39
  m.map = tex(512, 116, (c) => {
    c.font = '800 90px Arial'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fff'
    c.translate(256, 58)
    c.scale(483 / c.measureText(word).width, 0.91)
    c.fillText(word, 0, 0)
  })
  return m
}
const HUES = {
  plain: '#ffbc41',
  inferno: '#ff4422',
  glacier: '#53e1fa',
}
type Dial = 'tachometer' | 'speedometer' | 'load'
const ARC = 2.254
const angle = (n: number) => ARC * (2 * n - 1)

function print(c: Ctx, str: string, x: number, y: number, size: number, col = INK, sort = '600') {
  c.fillStyle = col
  c.font = sort + ' ' + size + 'px Arial'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(str, x, y)
}

function drawing(id: Dial, hue: string) {
  const layer = document.createElement('canvas')
  layer.width = layer.height = 512
  const g = layer.getContext('2d')!
  g.translate(256, 256)
  const shade = g.createRadialGradient(0, -56, 28, 0, 0, 256)
  shade.addColorStop(0, '#252627')
  shade.addColorStop(0.57, '#151417')
  shade.addColorStop(1, '#010305')
  g.fillStyle = shade
  g.fillRect(-256, -256, 512, 512)
  const rpm = id === 'tachometer',
    speed = id === 'speedometer'
  const step = rpm ? 8 : speed ? 6 : 4,
    minor = rpm ? 10 : 5
  const paint = (a: number, b: number, r: number, w: number, c: string) => {
    g.beginPath()
    g.arc(0, 0, r, angle(a) - PI / 2, angle(b) - PI / 2)
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke()
  }
  paint(0, 1, 218, 25, hue + '28')
  paint(0, 1, 237, 5, hue)
  if (rpm) paint(0.84, 1, 217, 34, '#d92916')
  for (let j = 0; j <= step * minor; j++) {
    const t = j / (step * minor),
      a = angle(t)
    const big = j % minor === 0
    g.save()
    g.rotate(a)
    g.fillStyle = big ? INK : hue
    const w = big ? 9 : rpm ? 3 : 5
    g.fillRect(-w / 2, -226, w, big ? 37 : j % 5 === 0 ? 26 : 14)
    g.restore()
    if (!big) continue
    const nr = (j / minor) * (rpm ? 1 : speed ? 60 : 25)
    print(g, '' + nr, 148 * Math.sin(a), -148 * Math.cos(a), rpm ? 45 : 35)
  }
  if (rpm) {
    print(g, 'RIVITED', 0, -78, 24, hue, 'italic 900')
    print(g, '× 1000', 0, 65, 21)
    g.fillStyle = '#080a0f'
    g.fillRect(-89, 107, 178, 56)
    g.lineWidth = 1
    g.strokeStyle = '#526583'
    g.strokeRect(-89, 107, 178, 56)
    print(g, 'RPM', 0, 175, 20, hue)
  } else if (speed) {
    print(g, 'km/h', 0, 63, 32, hue)
    print(g, '000427', 0, 166, 32)
    print(g, 'N', 0, -69, 43, '#78ff72')
  } else {
    print(g, 'LOAD', 0, 73, 35, hue)
    print(g, '%', 0, 124, 32)
    print(g, 'V8', 0, -65, 43, INK, 'italic 900')
  }
  return layer
}

function dial(id: Dial) {
  const matFace = mat(0x2c303a, 0.14, 0.316)
  matFace.name = 'Rivited • ' + id
  matFace.emissive.setHex(0xffffff)
  matFace.emissiveIntensity = 1.08
  const atlas = tex(512, 512, () => {})
  const c = (atlas.image as HTMLCanvasElement).getContext('2d')!
  matFace.map = matFace.emissiveMap = atlas
  let hue = HUES.plain
  let base = drawing(id, hue)
  let last = -1
  function update(value: number) {
    if (last === value) return
    last = value
    c.drawImage(base, 0, 0)
    const ratio =
      id === 'tachometer' ? value / 8000 : id === 'speedometer' ? value / 360 : value / 100
    c.save()
    c.translate(256, 256)
    if (id === 'tachometer') print(c, String(value), 0, 136, 43, value >= 6700 ? '#ff6047' : hue)
    c.rotate(angle(ratio))
    c.shadowColor = '#000d'
    c.shadowBlur = 8
    c.beginPath()
    c.moveTo(-9, 39)
    c.lineTo(-4, -192)
    c.lineTo(0, -218)
    c.lineTo(4, -192)
    c.lineTo(9, 39)
    c.fillStyle = '#ff5336'
    c.fill()
    c.beginPath()
    c.arc(0, 0, 21, 0, 2 * PI)
    c.fillStyle = '#22242a'
    c.fill()
    c.lineWidth = 4
    c.strokeStyle = '#9ca2aa'
    c.stroke()
    c.restore()
    atlas.needsUpdate = true
  }
  function setStyle(style: Style) {
    hue = HUES[style]
    base = drawing(id, hue)
    const initial = last < 0 ? (id === 'tachometer' ? 700 : 0) : last
    last = -1
    update(initial)
  }
  return { matFace, update, setStyle }
}
export function telemetry() {
  const rpm = dial('tachometer')
  const speed = dial('speedometer')
  const power = dial('load')
  function setStyle(style: Style) {
    for (const d of [rpm, speed, power]) d.setStyle(style)
  }
  function setRPM(value: number, load = Math.max(0, (value - 700) / 6500)) {
    rpm.update(Math.max(0, Math.min(8000, Math.round(value))))
    power.update(Math.max(0, Math.min(100, Math.round(load * 100))))
  }
  return { setStyle, setRPM, speed: speed.matFace, rpm: rpm.matFace, power: power.matFace }
}
