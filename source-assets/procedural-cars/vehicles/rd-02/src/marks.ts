import * as T from 'three'
import { mat, tex } from './geometry'
import { drawDroneBadge } from './nose'
import type { Style } from './car'
type Pen = CanvasRenderingContext2D
const colors = {
  plain: ['#c3ff15', '#f0f4ef', '#090e0e'],
  ion: ['#01eafe', '#0052bf', '#091946'],
  ember: ['#ff7007', '#ffde97', '#260b1a'],
}
function paint(c: Pen, points: string, col: string) {
  c.fillStyle = col
  c.fill(new Path2D(points))
}
function type(
  c: Pen,
  word: string,
  x: number,
  y: number,
  w: number,
  h: number,
  s: number,
  col: string,
) {
  c.save()
  c.translate(x, y)
  c.scale(s, 1)
  c.transform(1, 0, -0.18, 1, 0, 0)
  c.font = '900 ' + h + 'px Arial'
  c.scale(w / c.measureText(word).width, 1)
  c.fillStyle = col
  c.textAlign = 'center'
  c.fillText(word, 0, 0)
  c.restore()
}
function marks(c: Pen, x: number, y: number, w: number, col: string, mask: string) {
  c.save()
  c.translate(x, y)
  c.scale(w / 512, w / 512)
  drawDroneBadge(c, col, mask)
  c.restore()
}
// Longitudinal plates in a 1600 by 400 drawing space, mirrored glyph alignment on the far side.
function flanks(c: Pen, style: Style, s: number) {
  const [ink, hi, bg] = colors[style]
  if (style === 'plain') {
    paint(c, 'M-80 36H1547L1342 58H104L112 267L721 285L817 322L1589 357H-20Z', ink)
    paint(c, 'M132 68L940 63L142 83ZM0 22H1241L0 31ZM0 367H975L0 374Z', hi)
    paint(c, 'M150 239L706 259L773 301L719 273Z', ink)
    marks(c, 1256, 63, 276, ink, bg)
    type(c, 'R D   •   0 2', 1008, 279, 247, 42, s, '#a5aeac')
  } else if (style === 'ion') {
    paint(c, 'M-30 44H1370L1434 97L713 333H221L-28 265Z', bg)
    paint(c, 'M-10 61H690L459 103H202L112 234L429 271L897 260L490 349L-10 368Z', hi)
    paint(c, 'M-10 13H1123L928 72L360 37L0 56ZM-10 260L440 318L1008 195L1174 202L588 356H-9Z', ink)
    for (let a = 0; a < 10; a++) {
      c.save()
      c.translate(220 + 43 * a, 115)
      paint(c, 'M0 0H35L-8 105H-44Z', a < 6 ? ink : hi)
      c.restore()
    }
    type(c, 'ION', 871, 246, 363, 229, s, '#f4fafe')
    marks(c, 1305, 88, 222, bg, ink)
  } else {
    paint(c, 'M0 56L755 0H1570L1532 333H256Z', bg)
    paint(
      c,
      'M0 23L554 109L788 75L1325 121L1066 162L676 136L511 202L0 97ZM0 164L537 237L801 209L484 320L0 204ZM0 273L460 359H0Z',
      ink,
    )
    paint(
      c,
      'M299 144L527 177L693 125L728 132L532 191ZM513 286L942 170L638 290L531 306ZM603 332L732 284L1116 275L1475 356H601Z',
      hi,
    )
    paint(c, 'M819 75L924 56L1481 115L1468 211L922 253L899 182Z', bg)
    type(c, '02', 1195, 276, 323, 290, s, '#fff3d0')
    type(c, 'E M B E R', 857, 348, 306, 61, s, bg)
    marks(c, 1368, 37, 157, ink, bg)
  }
}
function dorsal(c: Pen, style: Style, s: number) {
  const [ink, hi, bg] = colors[style]
  if (style === 'plain') {
    // Segmented Racing Drones pictograms.
    const parts = [
      'M0 0H154V182H211V240H92V58H0ZM0 86H61V240H0Z',
      'M0 0H208V153H67V184H208V240H0V93H143V57H0Z',
      'M0 0H217V58H61V240H0ZM94 87H217V240H94Z',
      'M0 0H205V238H147V64H61V172H116V238H0Z',
    ]
    for (const [i, d] of parts.entries()) {
      c.save()
      c.translate(198 + i * 236, 82)
      paint(c, d, ink)
      c.restore()
    }
    marks(c, 1152, 68, 262, hi, bg)
    paint(c, 'M200 342H1443L1132 356H194Z', ink)
  } else {
    paint(c, 'M0 27H1237L1498 106L1600 105V303H1355L1036 368H0Z', bg)
    paint(c, 'M0 84H702L1167 39H0ZM0 286L613 319H1383L901 381H0Z', ink)
    for (let j = 0; j < 5; j++) {
      c.save()
      c.translate(923 + j * 71, 91)
      paint(c, 'M0 0H47L-50 216H-94Z', j < 2 ? hi : ink)
      c.restore()
    }
    type(c, style === 'ion' ? 'ION   //   02' : 'EMBER', 500, 268, 622, 202, s, '#f3ffff')
    marks(c, 1279, 89, 223, ink, bg)
  }
}
function sideFin(c: Pen, style: Style) {
  const [ink, hi, bg] = colors[style]
  if (style !== 'plain') paint(c, 'M112 22H1320L1547 217L763 350H0Z', bg)
  paint(c, 'M80 84L1431 39L1534 158L1092 121L912 282L1185 343L0 353L54 303L621 269L908 119Z', ink)
  paint(c, 'M0 376L1240 355L539 388H0Z', hi)
}
function decal() {
  const m = mat(0xffffff, 0.213, 0.288)
  m.alphaTest = 0.416
  return m
}
export function createMarks() {
  const sides = [decal(), decal()],
    codes = [decal(), decal()],
    fin = decal()
  const cache = new Map<string, T.Texture>()
  function setStyle(style: Style) {
    const get = (name: string, draw: (c: Pen) => void) => {
      const key = style + name
      if (!cache.has(key)) cache.set(key, tex(1600, 400, draw))
      return cache.get(key)!
    }
    for (const [i, s] of [1, -1].entries()) {
      sides[i].name = 'RD-02 • ' + style + (i ? ' • right' : ' • left')
      sides[i].map = get('side' + i, (c) => flanks(c, style, s))
      codes[i].name = 'RD-02 • dorsal code'
      codes[i].map = get('top' + i, (c) => dorsal(c, style, s))
      codes[i].needsUpdate = sides[i].needsUpdate = true
    }
    fin.name = 'RD-02 • nacelle flash'
    fin.map = get('fin', (c) => sideFin(c, style))
    fin.needsUpdate = true
  }
  return { sides, codes, fin, setStyle }
}
