import { label } from './surfaces'
import type { Style } from './car'

export function iris(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  base: string,
  ink: string,
) {
  c.save()
  c.translate(x, y)
  c.scale(r / 100, r / 100)
  const disk = (radius: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.fill()
  }
  disk(100, ink)
  disk(91, base)
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    c.beginPath()
    c.moveTo(-45, -68)
    c.quadraticCurveTo(0, -98, 45, -68)
    c.quadraticCurveTo(73, -38, 49, 18)
    c.quadraticCurveTo(49, -49, -45, -68)
    c.fillStyle = ink
    c.fill()
  }
  disk(22, ink)
  c.restore()
}
export function getBadge() {
  return label('Silencerz • lens', 384, 384, (c) => iris(c, 192, 192, 187, '#dfe4ec', '#0f0c21'))
}
export const sideDecal = (mode: Style, reverse = false) =>
  label('Silencerz • ' + mode + (reverse ? ' • right' : ' • left'), 1536, 336, (c) => {
    const normal = mode === 'plain',
      stealth = mode === 'veil'
    const main = normal ? '#838594' : stealth ? '#40fdda' : '#ffefe0'
    const sec = normal ? '#e2e5ed' : stealth ? '#377677' : '#211d24'
    c.strokeStyle = main
    c.lineWidth = normal ? 13 : 7
    c.lineJoin = 'round'
    if (!normal) {
      c.fillStyle = sec
      c.beginPath()
      c.moveTo(30, 308)
      c.lineTo(631, 308)
      c.lineTo(682, 249)
      c.lineTo(1376, 249)
      c.lineTo(1518, 2)
      c.lineTo(1208, 2)
      c.lineTo(1066, 183)
      c.lineTo(466, 179)
      c.fill()
      c.fillStyle = main
      for (let i = 0; i < 8; i++) {
        const x = 800 + 46 * i
        c.beginPath()
        c.moveTo(x, 164)
        c.lineTo(x + 30, 164)
        c.lineTo(x + 142, 10)
        c.lineTo(x + 112, 10)
        c.fill()
      }
      c.save()
      c.transform(reverse ? -1 : 1, 0, -0.22, 1, reverse ? 1123 : 43, 0)
      c.font = 'italic 900 140px Arial'
      c.fillText(stealth ? 'VEIL' : 'SOLAR', 305, 154, 487)
      c.fillStyle = stealth ? '#145257' : '#241b24'
      c.font = 'italic 900 122px Arial'
      c.fillText(stealth ? '08' : '03', reverse ? -294 : 1227, 147)
      c.restore()
      c.fillStyle = main
      c.fillRect(38, 318, 1240, 7)
      return
    }
    const nodes = [
      [56, 185, 541, 236, 1033],
      [127, 151, 456, 85, 840],
      [100, 219, 381, 296, 667],
      [201, 110, 334, 45, 606],
      [641, 151, 788, 103, 992],
      [555, 198, 908, 153, 1143],
      [869, 49, 1104, 91, 1306],
      [739, 294, 1074, 243, 1284],
      [993, 209, 1202, 153, 1399],
      [1327, 92, 1384, 73, 1507],
    ]
    for (const [x, y, u, v, b] of nodes) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, y)
      c.lineTo(u + Math.abs(y - v) * 1.65, v)
      c.lineTo(b - 19, v)
      c.stroke()
      for (const [cx, cy] of [
        [x, y],
        [b, v],
      ]) {
        c.beginPath()
        c.arc(cx, cy, 19, 0, 2 * Math.PI)
        c.fillStyle = sec
        c.fill()
        c.stroke()
      }
    }
  })
