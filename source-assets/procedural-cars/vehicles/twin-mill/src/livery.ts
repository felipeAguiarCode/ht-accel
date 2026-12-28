import * as T from 'three'
import { V, patch, tex, mix, mat, type Finish } from './geometry'
import { group } from './surfaces'
import { side, belt, archFloor, deck, width, FRONT, BACK, hubs } from './profile'
import type { Style } from './car'
type Pen = CanvasRenderingContext2D
const white = '#f6fbff',
  navy = '#071739',
  azure = '#0077eb',
  sky = '#00ceff',
  orange = '#ff6b00',
  coal = '#150f18',
  gold = '#ffbc58'
function shape(c: Pen, d: string, fill: string | CanvasGradient, edge?: string, size = 3) {
  const path = new Path2D(d)
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = size
    c.lineJoin = 'round'
    c.stroke(path)
  }
  c.fillStyle = fill
  c.fill(path)
}
function word(
  c: Pen,
  txt: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  side = 1,
  slant = 0.22,
) {
  c.save()
  c.font = '1000 128px Arial'
  c.translate(x, y)
  c.scale((side * w) / c.measureText(txt).width, h / 92)
  c.transform(1, 0, -slant, 1, 0, 0)
  c.textAlign = 'center'
  c.fillStyle = color
  c.fillText(txt, 0, 0)
  c.restore()
}
function teku(c: Pen, x: number, y: number, w: number, h: number, s = 1) {
  c.save()
  c.translate(x, y)
  c.scale((w * s) / 358, h / 73)
  c.transform(1, 0, -0.23, 1, 0, 0)
  shape(
    c,
    'M-180 -32H-94L-99 -14H-128V36H-151V-14H-180ZM-91 -32H-7V-15H-66V-5H-21L-25 9H-66V20H-8V36H-91ZM0 -32H24V-6L58 -32H91L48 1L91 36H56L24 12V36H0ZM97 -32H121V19H153V-32H177V26L162 36H111L97 25Z',
    white,
  )
  c.restore()
}
function skull(c: Pen, x: number, y: number, scale: number) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  for (const s of [1, -1]) {
    c.save()
    c.scale(s, 1)
    shape(
      c,
      'M-9 0L-71 -42L-69 -52L-84 -62L-113 -20L-98 -10L-87 -15L-5 22L91 68L103 51L64 30Z',
      '#e1ab61',
      coal,
      9,
    )
    shape(c, 'M-86 -53L-102 -29L-96 -25L-80 -49Z', coal)
    c.restore()
  }
  shape(
    c,
    'M-55 -4Q-77 -73 0 -78Q77 -73 55 -4L60 20L36 35L28 63L-28 63L-36 35L-60 20Z',
    '#f6dda1',
    coal,
    11,
  )
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    shape(c, 'M-51 -19L-8 -4Q-39 37 -51 -19M-15 32L-4 8L-3 30Z', coal)
    shape(c, 'M-58 -22L-36 -55L-13 -57L-25 -47L-3 -30Z', '#ca852e')
    c.restore()
  }
  for (let i = -2; i <= 2; i++) {
    c.fillStyle = coal
    c.fillRect(i * 10 - 2, 42, 4, 21)
  }
  c.restore()
}
function flames(c: Pen, scale = 1) {
  const grad = c.createLinearGradient(0, 0, 1040, 0)
  grad.addColorStop(0, '#b40900')
  grad.addColorStop(0.28, '#fd3502')
  grad.addColorStop(0.64, '#ff8004')
  grad.addColorStop(1, '#ffd151')
  c.save()
  c.scale(scale, scale)
  shape(
    c,
    'M0 28C187 115 205 -8 429 23C286 20 274 105 383 88C521 63 640 -24 880 7C709 4 596 77 657 76C753 77 766 35 1077 49C756 72 878 121 643 119C493 93 475 192 611 177C755 161 807 107 963 130C887 135 864 148 867 168C867 184 938 185 1040 156C869 250 777 184 636 242C456 317 307 195 267 262C229 317 408 316 522 302C260 394 140 267 0 327Z',
    grad,
    '#ffcc6a',
    5,
  )
  shape(
    c,
    'M0 87C91 137 212 44 282 53C151 118 260 148 406 126C308 196 161 136 164 201C165 244 248 174 371 206C130 201 281 295 0 277Z',
    '#8b0a03',
  )
  shape(c, 'M240 153C354 168 431 77 609 64C461 79 461 170 345 159Z', gold)
  shape(c, 'M532 225C698 258 823 129 863 147C728 216 751 227 532 225Z', '#ffdf78')
  c.restore()
}
function paintSide(c: Pen, mode: Style, s: number) {
  // Canvas coordinates follow the full wheelbase, irrespective of the wheel opening.
  if (mode === 'plain') {
    word(c, 'Twin Mill', 1486, 341, 254, 49, '#310806', s, 0.39)
    word(c, 'Twin Mill', 1487, 338, 254, 47, '#efdfc2', s, 0.39)
    c.fillStyle = '#edc26b'
    c.fillRect(1322, 351, 324, 3)
  } else if (mode === 'teku') {
    shape(
      c,
      'M0 213L711 191L1352 297L1570 302L2276 48L2098 158L2998 6L2650 159L1919 431L2117 304L1508 553L1171 515L480 237Z',
      navy,
    )
    shape(
      c,
      'M0 100L641 137L998 267L1521 294L1807 214L1680 309L2285 48L2147 156L2885 34L2174 215L1423 423L701 305Z',
      azure,
    )
    shape(
      c,
      'M596 215L1267 320L982 299L1493 355L1359 384L2053 161L1842 279L2585 84L2130 281L1334 451L837 331Z',
      orange,
    )
    shape(c, 'M1104 245L1906 225L1767 402L1055 418Z', navy, white, 6)
    shape(c, 'M1080 381L1810 360L1781 403L1050 421Z', '#03418f')
    teku(c, 1427, 314, 440, 81, s)
    word(c, 'T W I N    M I L L', 1422, 395, 319, 20, white, s)
    shape(c, 'M1525 584L2230 251L1877 476L2284 342L1912 541L2190 416L1840 616Z', azure)
    shape(c, 'M0 306L587 179L1035 245L476 198Z', orange)
    for (let i = 0; i < 6; i++) {
      const x = 1955 + i * 45
      shape(c, 'M' + x + ' 339l103 -120l25 -6l-101 112Z', i % 2 ? sky : white)
    }
  } else {
    c.save()
    c.translate(0, 156)
    flames(c)
    c.restore()
    c.save()
    c.translate(1310, 236)
    c.rotate(-0.134)
    c.scale(1.54, 1.01)
    flames(c)
    c.restore()
    shape(c, 'M1097 210L1545 220L1905 185L1812 404L1093 405Z', coal, gold, 6)
    const a = s === 1 ? 1289 : 1670
    skull(c, a, 304, 1.14)
    const b = s === 1 ? 1605 : 1380
    word(c, 'METAL', b, 303, 302, 70, '#f9e9c7', s, 0.17)
    word(c, 'MANIACS', b, 376, 309, 57, '#ff851a', s, 0.2)
  }
}
function wingArt(c: Pen, tekuMode: boolean) {
  if (tekuMode) {
    shape(c, 'M0 190L1119 11L766 142L1845 57L1682 96L2880 0L3010 65L1809 215L0 241Z', navy)
    shape(
      c,
      'M0 159L1005 29L711 136L1043 128L1608 63L1149 165L2204 42L2124 97L2901 0L2678 96L1239 204L29 246Z',
      azure,
    )
    shape(
      c,
      'M0 184L930 83L710 157L1403 95L1280 123L1932 98L1154 161L1390 120L508 198L690 138Z',
      orange,
    )
    for (let i = 0; i < 8; i++)
      shape(c, 'M' + (1980 + i * 56) + ' 210l153 -133l31 -7l-137 142Z', i % 3 ? white : orange)
  } else {
    c.save()
    c.translate(-58, 32)
    c.scale(1.36, 0.49)
    flames(c)
    c.restore()
    c.save()
    c.translate(1132, 43)
    c.scale(1.69, 0.45)
    flames(c)
    c.restore()
  }
}
export function createLivery(body: T.Group, _f: Finish) {
  const pieces = group(body, 'Coachlines', true)
  const sideInk = () => {
    const m = mat(0xffffff, 0.29, 0.246)
    m.alphaTest = 0.48
    return m
  }
  const stripes = sideInk()
  const primary = [sideInk(), sideInk()]
  const variations = ['plain', 'teku', 'metal'] as const
  const maps = variations.map((mode) => ({
    side: [1, -1].map((s) => tex(3000, 650, (c) => paintSide(c, mode, s))),
    stripes: tex(3000, 242, (c) => {
      if (mode !== 'plain') wingArt(c, mode === 'teku')
    }),
  }))
  const crest = sideInk()
  const fronts = ['teku', 'metal'].map((m) =>
    tex(1024, 1024, (c) => {
      if (m === 'teku') {
        shape(c, 'M0 0H1024L855 439L979 374L592 992H380L428 848L183 866L241 616L108 659Z', navy)
        shape(c, 'M95 0L792 0L654 505L899 417L555 969L721 647L330 828L479 451L299 533Z', azure)
        shape(
          c,
          'M87 0H199L295 383L655 197L564 568L811 460L488 826L554 656L361 728L389 476L241 550Z',
          orange,
        )
        shape(c, 'M129 196H924L845 380H77Z', navy)
        teku(c, 518, 298, 558, 119)
      } else {
        c.save()
        c.translate(860, -5)
        c.rotate(Math.PI * 0.5)
        c.scale(0.93, 2.19)
        flames(c)
        c.restore()
        skull(c, 512, 406, 2.51)
      }
    }),
  )
  for (const [i, s] of [1, -1].entries()) {
    const points: number[] = []
    for (let j = 0; j <= 317; j++) points.push(mix(FRONT, BACK, j / 317))
    for (const a of hubs)
      for (let j = 0; j < 70; j++) points.push(a.x + a.w * Math.cos((j / 69) * Math.PI))
    points.sort((a, b) => a - b)
    const g = patch(
      pieces,
      'Door art',
      primary[i],
      points.length - 1,
      30,
      (u, v) => {
        const x = points[Math.round(u * (points.length - 1))]
        return side(x, mix(archFloor(x), belt(x), v), s).add(V(0, 0, s * 0.003))
      },
      s < 0,
    ).geometry
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++)
      g.attributes.uv.setXY(j, (p.getX(j) + 2.61) / 5.14, p.getY(j) / 1.116)
    patch(
      pieces,
      'Shoulder graphics',
      stripes,
      187,
      44,
      (u, v) => {
        const x = mix(FRONT, BACK, u)
        return deck(x, s * mix(width(x) - 0.004, Math.max(0.796, width(x) * 0.694), v)).add(
          V(0, 0.003, s * 0.0015),
        )
      },
      s < 0,
    )
  }
  patch(
    pieces,
    'Nose graphic',
    crest,
    70,
    36,
    (u, v) => deck(mix(-2.523, -1.759, v), (u - 0.5) * 1.08).add(V(0, 0.004, 0)),
    false,
  )
  function setStyle(mode: Style) {
    const i = variations.indexOf(mode)
    for (let a = 0; a < 2; a++) {
      primary[a].map = maps[i].side[a]
      primary[a].name = mode + ' • side ' + a
    }
    stripes.map = maps[i].stripes
    stripes.name = mode + ' • shoulder'
    stripes.visible = i > 0
    crest.map = fronts[i === 1 ? 0 : 1]
    crest.visible = i > 0
    crest.name = mode + ' • crest'
  }
  return { setStyle }
}
