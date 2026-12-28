import type { Style } from './car'

type Pen = CanvasRenderingContext2D
const INK = '#101017',
  ICE = '#f0f2f5',
  RED = '#ed1826',
  PINK = '#fd1685'
function path(c: Pen, shape: string, fill: string, line = '', width = 1) {
  const p = new Path2D(shape)
  c.lineJoin = 'round'
  if (line) {
    c.lineWidth = width
    c.strokeStyle = line
    c.stroke(p)
  }
  c.fillStyle = fill
  c.fill(p, 'evenodd')
}
function words(
  c: Pen,
  str: string,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  angle = -0.16,
) {
  c.save()
  c.font = '900 100px Arial'
  c.textAlign = 'center'
  c.translate(x, y)
  c.transform(1, 0, angle, 1, 0, 0)
  c.scale(w / c.measureText(str).width, h / 69)
  c.fillStyle = col
  c.fillText(str, 0, 0)
  c.restore()
}
function crest(c: Pen, x: number, y: number, scale: number, col = INK, stroke = ICE) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  const outline =
    'M-104 -102 L-31 -65 L0 -117 L31 -65 L104 -102 L88 -54 L82 44 L107 99 L44 81 L51 49 L56 -27 L40 -17 L29 47 L32 79 L-32 79 L-29 47 L-40 -17 L-56 -27 L-51 49 L-44 81 L-107 99 L-82 44 L-88 -54 Z M-9 -31 L0 -49 L9 -31 L0 29Z'
  path(c, outline, col, stroke, 8)
  words(c, 'METAL MANIACS', 0, 124, 214, 20, col, 0)
  c.restore()
}
function raceNumber(c: Pen, x: number, y: number, w: number) {
  c.save()
  c.translate(x, y)
  c.scale(w / 360, w / 360)
  c.transform(1, 0, -0.13, 1, 0, 0)
  path(c, 'M-180 -106H180V110H-180Z', ICE, INK, 8)
  c.fillStyle = RED
  c.fillRect(-180, -106, 360, 47)
  words(c, 'R O A D   R A L L Y', 0, -71, 289, 26, ICE, 0)
  words(c, '776', 0, 85, 300, 128, INK, 0)
  c.restore()
}
function tribal(c: Pen) {
  const silver = c.createLinearGradient(0, 14, 0, 432)
  silver.addColorStop(0, '#fdfdff')
  silver.addColorStop(0.24, '#888893')
  silver.addColorStop(0.6, '#fcffff')
  silver.addColorStop(1, '#808391')
  const stroke = (p: string, width = 13) => {
    c.lineWidth = width
    c.lineJoin = 'round'
    c.strokeStyle = silver
    const shape = new Path2D(p)
    c.stroke(shape)
    c.fillStyle = INK
    c.fill(shape)
  }
  stroke(
    'M17 176 Q263 -3 521 11 C748 26 1026 92 1430 70 C1801 44 2094 -6 2485 23 Q2170 33 1842 117 Q1913 117 1974 114 C1739 145 1519 256 1284 141 Q1293 171 1360 190 Q1123 126 875 82 C564 14 355 16 17 176Z',
    9,
  )
  stroke(
    'M2927 55 C2469 2 2223 84 2160 157 C2215 121 2282 121 2326 131 C2145 174 2044 273 2027 357 Q2010 291 2064 232 Q1965 253 1926 339 Q1961 162 2162 89 C2434 9 2727 11 2927 55Z',
    10,
  )
  stroke(
    'M2010 154 C1820 159 1697 364 1460 288 Q1491 332 1544 350 C1301 331 1256 177 1092 151 C1197 202 1236 337 1455 405 Q1406 379 1399 361 C1593 441 1662 395 1721 346 Q1624 362 1599 335 C1799 344 1807 223 2010 154Z',
    11,
  )
  stroke(
    'M852 73 C1053 110 1244 186 1450 220 C1349 226 1287 210 1243 195 Q1265 239 1362 286 Q1192 207 1109 191 Q1144 224 1167 286 Q1075 161 852 73Z',
    8,
  )
  stroke('M1831 228 C1976 98 2065 168 2214 74 C2054 105 1981 107 1831 228Z', 6)
  stroke(
    'M2626 20 Q2884 4 3056 148 Q3004 120 2953 116 Q3007 159 3046 243 L3016 237 Q3051 325 3050 402 Q2940 72 2626 20Z',
    7,
  )
}
function energy(c: Pen) {
  path(
    c,
    'M-10 179 Q407 -92 914 92 L1575 107 L1732 42 L2404 12 L1864 171 L1793 229 L1424 232 L1817 287 L2499 37 L2839 30 L2028 399 L938 444 L1494 325 L768 77 Q356 -22 -10 179Z',
    INK,
    ICE,
    14,
  )
  path(
    c,
    'M605 28 L1598 135 L1718 89 L2002 58 L1784 170 L1606 168 L1354 207 Z M1149 411 L1818 308 L2490 56 L2013 376Z',
    PINK,
  )
  path(
    c,
    'M873 148 L1539 310 L701 255 L1309 267Z M2096 400L2521 69 L2738 19 L2831 72 L2521 83Z',
    ICE,
    INK,
    6,
  )
  for (let i = 0; i < 8; i++) {
    c.save()
    c.translate(2100 + 88 * i, 151 - 20 * i)
    path(c, 'M-46 0L40 -34L18 0L-68 34Z', i % 2 === 0 ? ICE : PINK, INK, 6)
    c.restore()
  }
}
function rally(c: Pen) {
  path(
    c,
    'M-10 293L193 45L894 43 L1144 111 L1957 111 L2231 7 H3077V73L2516 66L2076 316L1067 374L768 114L155 120Z',
    RED,
  )
  path(
    c,
    'M-10 359L140 99L771 69L1044 223L1766 215L2346 36H3079V56L2422 94L1966 388L1121 423L719 99L209 134Z',
    ICE,
  )
  path(c, 'M2097 162L2356 85L2261 150L2148 192Z M1395 434L1962 390L2072 351L2012 414Z', RED)
  for (let j = 0; j < 4; j++) {
    c.save()
    c.translate(1100 + j * 82, 64)
    path(c, 'M0 0 H55L-59 145H-114Z', j % 2 === 0 ? RED : ICE)
    c.restore()
  }
}
export function transfer(c: Pen, style: Style, s: number) {
  if (style === 'plain') {
    tribal(c)
    c.translate(1825, 348)
    c.scale(s, 1)
    crest(c, 0, 0, 0.79)
  } else if (style === 'pulse') {
    energy(c)
    c.translate(1615, 215)
    c.scale(s, 1)
    words(c, 'A C C E L E R O N', 0, 43, 446, 47, ICE)
  } else {
    rally(c)
    c.translate(1626, 0)
    c.scale(s, 1)
    raceNumber(c, 0, 165, 370)
    words(c, 'HOLLOWBACK', -3, 367, 573, 76, INK)
  }
}
export function insignia(c: Pen, style: Style) {
  if (style === 'plain') crest(c, 768, 144, 0.62)
  if (style === 'pulse') {
    path(
      c,
      'M-80 194 L517 364 L295 173 L701 319 H836 L1242 173 L1020 364 L1615 194 L1112 519 L1254 483 L940 644 L596 644 L281 483 L423 519Z',
      INK,
      ICE,
      23,
    )
    path(
      c,
      'M50 270 L662 456 L602 534 L360 421 L449 445Z M1486 270 L875 456 L935 534 L1176 421 L1087 445Z',
      PINK,
    )
    crest(c, 768, 432, 2.84, INK, ICE)
  }
  if (style === 'rally') {
    c.fillStyle = ICE
    c.fillRect(130, 0, 239, 896)
    c.fillStyle = RED
    c.fillRect(404, 0, 68, 896)
    raceNumber(c, 860, 454, 756)
  }
}
