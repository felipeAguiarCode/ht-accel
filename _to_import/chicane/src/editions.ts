type Pen = CanvasRenderingContext2D
import { PI } from './geometry'

// An individual flower is built from lobed petals and a ring of stamens.
// These same drawings are projected onto curved panels in livery.ts.
export function blossom(c: Pen, x: number, y: number, r: number, a = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  c.scale(r / 100, r / 100)
  const p = new Path2D('M0 6 C-60 -33 -42 -89 -11 -99 L0 -85 L12 -99 C51 -79 58 -34 0 6Z')
  let g = c.createLinearGradient(0, -92, 0, 0)
  g.addColorStop(0, '#fff5ed')
  g.addColorStop(0.48, '#ffabcb')
  g.addColorStop(0.87, '#d71e6a')
  c.lineWidth = 1.5
  c.strokeStyle = '#af1e55'
  c.fillStyle = g
  for (let j = 0; j < 5; j++) {
    c.fill(p)
    c.stroke(p)
    c.rotate(PI * 0.4)
  }
  c.lineWidth = 1.7
  c.fillStyle = '#fff8bb'
  c.strokeStyle = '#fff0cc'
  for (let j = 0; j < 14; j++) {
    const d = j % 2 ? 31 : 46
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(0, -d)
    c.stroke()
    c.beginPath()
    c.arc(0, -d, 3.5, 0, 2 * PI)
    c.fill()
    c.rotate((2 * PI) / 14)
  }
  c.restore()
}
export function spray(c: Pen, x: number, y: number, scale: number, angle: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, scale)
  for (const [data, width] of [
    ['M0 0Q250 90 422 22T877 17Q1090 64 1442 -144', 11],
    [
      'M435 17Q542 13 598 -118L692 -135M813 5Q921 23 1060 96L1211 89L1320 123M1110 -4L1211 -101L1290 -122M262 50L467 115L650 81',
      5,
    ],
    [
      'M529 -28L609 -52L724 -164M809 7L901 -84L1043 -104L1077 -149M984 54L1031 135L1193 184M356 78L455 187',
      3,
    ],
  ] as const) {
    c.strokeStyle = '#ffc282'
    c.lineWidth = width
    c.stroke(new Path2D(data))
  }
  for (let i = 0; i < 65; i++) {
    c.save()
    c.translate(((i * 281.61) % 1491) - 27, Math.sin(i * 34.7) * 172 + 13)
    c.rotate(i * 0.45)
    c.fillStyle = ['#ffc7cf', '#ff4997', '#ffe2e9', '#60efd9'][i % 4]
    c.beginPath()
    c.ellipse(0, 0, 3 + (i % 6), 12 + (i % 11), 0, 0, 2 * PI)
    c.fill()
    c.restore()
  }
  for (const [x, y, r] of [
    [125, 32, 46],
    [245, 43, 26],
    [325, 37, 71],
    [464, 111, 98],
    [436, 25, 54],
    [572, 26, 28],
    [595, -112, 78],
    [683, -139, 42],
    [763, -28, 63],
    [854, 11, 120],
    [915, -85, 51],
    [1047, -101, 66],
    [1054, 90, 97],
    [1184, 88, 44],
    [1227, -90, 115],
    [1328, -71, 62],
    [1315, 99, 31],
    [1397, -137, 49],
  ]) {
    blossom(c, x, y, r, x * 0.1)
  }
  c.restore()
}
