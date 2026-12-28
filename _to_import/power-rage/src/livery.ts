import type * as T from 'three'
import { V, mix, PI, tex, patch, type Finish } from './geometry'
import type { Style } from './car'
import { getSide, getEdge, getWide } from './profile'
import { label } from './surfaces'
import { hoodPoint } from './bonnet'
type Pen = CanvasRenderingContext2D
const INK = '#080d17',
  ICE = '#eff9ff',
  BLUE = '#008ce6',
  ORANGE = '#ff6404',
  PINK = '#ff0081',
  CYAN = '#00f0ff',
  GOLD = '#ffbc00',
  RED = '#ff270e'
function path(c: Pen, res: string, d: string, stroke?: string, width = 7) {
  const p = new Path2D(d)
  c.lineJoin = 'round'
  if (stroke) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke(p)
  }
  c.fillStyle = res
  c.fill(p)
}
function type(c: Pen, res: string, text: string, x: number, y: number, w: number, h: number) {
  c.save()
  c.translate(x, y)
  c.font = 'italic 900 120px Arial,sans-serif'
  c.scale(w / c.measureText(text).width, h / 87)
  c.lineWidth = 2
  c.strokeStyle = res
  c.fillStyle = res
  c.strokeText(text, 0, 0)
  c.fillText(text, 0, 0)
  c.restore()
}
function teku(c: Pen, ink: string, x: number, y: number, width: number, height: number) {
  c.save()
  c.translate(x, y)
  c.scale(width / 500, height / 100)
  path(
    c,
    ink,
    'M5 1H148L138 24H88L57 98H20L50 24H0Z M154 1H255L246 24H182L176 39H239L231 59H168L162 74H226L216 98H115Z M263 1H296L281 37L329 1H377L312 48L345 98H299L275 55L257 98H223Z M385 1H422L393 72H428L460 1H499L462 85L443 98H368L351 78Z',
  )
  c.restore()
}
function badge(c: Pen, mode: Style, side: number) {
  c.save()
  c.translate(56, 44)
  if (side < 0) {
    c.translate(308, 0)
    c.scale(-1, 1)
  }
  const flat = mode === 'plain',
    ink = flat ? INK : ICE,
    tone = flat ? ORANGE : mode === 'pulse' ? PINK : GOLD
  path(c, flat ? '#fffaf04a' : INK, 'M5 4H301V330H5Z', flat ? '#81828d' : tone, 3)
  teku(c, ink, 19, 18, 269, 62)
  path(c, ink, 'M80 93H281L128 320H50L174 153H58Z', flat ? ICE : INK, 7)
  path(c, tone, 'M24 164H107L69 220H9Z')
  c.restore()
}
function transfer(c: Pen, mode: Style, side: number) {
  if (mode === 'plain') {
    path(
      c,
      BLUE,
      'M150 412L666 113L1121 64L695 204L772 297L2046 338V489L1032 438L1120 384L501 412Z',
      '#8592a7',
      10,
    )
    path(c, ICE, 'M475 237L892 92L691 181L869 311L1135 314L984 357Z')
    path(
      c,
      ORANGE,
      'M10 338L275 198L231 266L880 300L728 191L1994 52L1789 126L864 202L991 321L2045 257V344L892 374L904 335Z',
      '#d3ccd2',
      8,
    )
    path(c, ORANGE, 'M164 249L86 120L716 19L267 176L318 201L57 290Z')
    path(c, BLUE, 'M364 236L759 62L1039 59L738 161L817 287Z', '#6b7089', 7)
    path(c, ICE, 'M330 194L653 50L859 19L705 85L606 110Z')
    path(c, ORANGE, 'M293 114L700 22L1072 14L680 55Z')
    path(
      c,
      INK,
      'M655 15C1042 33 1421 15 1826 10L1978 39Q2012 60 1951 104L1692 244L1126 218Q782 254 884 176Q997 112 1162 119L934 139Q860 162 980 172L1298 127Z',
      BLUE,
      11,
    )
    path(
      c,
      ICE,
      'M1061 56L1736 31L1591 86L1212 98Z M1627 87L1885 39L1734 151L1576 163Z M852 96L1232 132L972 165L1033 119Z',
    )
    path(c, BLUE, 'M967 50L1839 17L1798 48L1124 78Z M1060 199L1254 145L1569 155L1174 219Z')
  } else if (mode === 'pulse') {
    path(c, INK, 'M0 471L504 105L1425 12L2043 16L1043 421Z')
    for (let j = 0; j < 6; j++) {
      c.save()
      c.translate(0, 25 * j)
      path(
        c,
        [CYAN, '#987cf7', '#982dfe', PINK, ICE, CYAN][j],
        'M64 350L740 114L569 241L1370 2L1264 79L2014 4L1168 125L1230 72L442 302L590 182Z',
      )
      c.restore()
    }
    path(c, PINK, 'M50 466L638 333L879 407L1750 151L995 448Z')
    path(c, INK, 'M248 316L855 231L703 351L336 409Z')
    c.save()
    if (side < 0) {
      c.translate(1122, 0)
      c.scale(-1, 1)
    }
    type(c, ICE, 'P U L S E', 383, 340, 346, 68)
    c.restore()
  } else {
    path(c, '#161822', 'M0 4L450 8L2046 351L2048 491L974 492L0 241Z')
    for (let i = 0; i < 12; i++) {
      c.save()
      c.translate(i * 77, 0)
      path(c, i % 3 === 2 ? '#37384a' : INK, 'M326 2L402 2L627 332L553 311Z')
      c.restore()
    }
    path(c, RED, 'M68 352L1361 8L2015 5L693 245L1087 217L426 474Z')
    path(c, INK, 'M183 339L1924 2L1692 86L627 292L974 277L376 437Z')
    path(c, ICE, 'M322 351L1371 105L1049 211L527 339L819 311L377 389Z')
    path(c, GOLD, 'M514 301L1162 142L842 248Z')
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 3; i++) {
        c.save()
        c.translate(921 + j * 83 + (i % 2) * 41, 43 + i * 36)
        path(c, ICE, 'M0 0H40L61 36H21Z')
        c.restore()
      }
  }
  badge(c, mode, side)
}
function bonnet(c: Pen, mode: Style) {
  const pulse = mode === 'pulse',
    race = mode === 'carbon'
  const tone = pulse ? PINK : race ? RED : ORANGE,
    blue = pulse ? CYAN : race ? GOLD : '#066cd1'
  if (pulse) {
    for (let i = 0; i < 7; i++) {
      c.save()
      c.translate(i * 55, 0)
      path(c, i % 2 ? CYAN : PINK, 'M40 0L492 595L403 210L759 1111L439 438L488 741Z')
      c.restore()
    }
  } else if (race) {
    path(c, GOLD, 'M16 12H275L1246 1193H947Z M308 12H348L1366 1195H1326Z')
    path(c, RED, 'M356 12H421L1430 1195H1382Z')
  }
  // Elliptical Teku insignia, leaning towards the driver's side.
  c.save()
  c.translate(993, 451)
  c.rotate(-0.826)
  c.scale(1.096, 1.086)
  path(
    c,
    blue,
    'M-512 4 Q-498 -221 16 -226 Q430 -209 504 -31 Q552 87 383 169 Q51 300 -331 175 Q-146 189 14 158 Q-267 155 -350 61 Q-399 -78 -51 -153 Q-358 -115 -512 4Z',
    tone,
    18,
  )
  path(
    c,
    INK,
    'M-344 -1Q-254 -149 184 -134Q422 -104 427 -18Q404 68 219 93L-222 106Q-367 55 -344 -1Z',
    tone,
    15,
  )
  path(
    c,
    blue,
    'M-308 -43L224 -140Q363 -126 417 -62L139 -42L-76 148L-300 94L-61 67L16 -31Z',
    tone,
    16,
  )
  path(c, blue, 'M71 116L245 -18L379 -23L281 42L431 8Q339 128 71 116Z', tone, 16)
  path(
    c,
    tone,
    'M-505 61Q-458 -281 370 -204Q-154 -206 -505 61 M-557 14Q-500 -165 -259 -206L-458 -100Z',
  )
  c.restore()
  c.save()
  c.translate(289, 43)
  c.rotate(1.347)
  teku(c, pulse || race ? ICE : '#07559d', 0, 0, 943, 158)
  c.restore()
  type(c, tone, '7', 717, 1161, 57, 58)
}
function sponsor(c: Pen, light = false) {
  const tint = light ? ICE : INK
  type(c, tint, 'JT', 22, 102, 193, 63)
  type(c, tint, 'CLONE', 267, 98, 293, 61)
  path(
    c,
    tint,
    'M593 56L757 33L709 1Q823 14 862 25L1018 45L959 70L989 106L897 91Q835 159 593 56Z',
  )
  type(c, light ? INK : ICE, 'Hot Wheels', 651, 84, 270, 39)
}
export function createLivery(body: T.Group, doors: T.Group[], hood: T.Group, f: Finish) {
  const modes: Style[] = ['plain', 'pulse', 'carbon']
  const graphics = modes.map((mode) => ({
    top: tex(1500, 1200, (c) => bonnet(c, mode)),
    sides: [-1, 1].map((s) => tex(2048, 512, (c) => transfer(c, mode, s))),
  }))
  const decal = label('Teku • hood', 1, 1, () => {})
  const sideMaterials = doors.map(() => label('Teku • lateral', 1, 1, () => {}))
  const tag = label('Rocker panel • club', 1024, 128, sponsor)
  const lightTag = tex(1024, 128, (c) => sponsor(c, true)),
    baseTag = tag.map
  for (const m of [decal, ...sideMaterials, tag]) {
    m.roughness = 0.248
    m.metalness = 0.29
    m.polygonOffset = true
    m.polygonOffsetFactor = -1
    m.polygonOffsetUnits = -1
  }
  patch(hood, 'Teku • insignia', decal, 62, 49, (u, v) => hoodPoint(u, v).add(V(0, 0.003, 0)))
  for (const [idx, s] of [-1, 1].entries()) {
    const mat = sideMaterials[idx],
      door = doors[idx]
    function paint(panel: T.Group, fn: (u: number) => [number, number], n: number) {
      const mesh = patch(
        panel,
        'Transfer',
        mat,
        n,
        27,
        (u, v) => {
          const [x, min] = fn(u),
            y = mix(min, getEdge(x) - 0.012, v)
          return getSide(x, y, s).add(V(0, 0, 0.005 * s))
        },
        s < 0,
      )
      const { position, uv } = mesh.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i)
        uv.setXY(i, (x + 0.786) / 2.87, 1 - (getEdge(x) - 0.012 - y) / 0.653)
      }
    }
    paint(door, (u) => [mix(-0.778, 0.715, u), 0.336], 70)
    paint(body, (u) => [mix(0.725, 0.969, u), 0.339], 14)
    paint(body, (u) => [1.459 - 0.489 * Math.cos(PI * u), 0.47 + 0.489 * Math.sin(PI * u)], 76)
    paint(body, (u) => [mix(1.949, 2.083, u), 0.26], 12)
    patch(body, 'Sponsor line', tag, 38, 9, (u, v) => {
      const x = mix(-0.955, 0.209, s > 0 ? u : 1 - u),
        t = mix(0.19, 0.826, v)
      return getSide(x, 0.329, s)
        .lerp(V(x, 0.137, s * (getWide(x) + 0.018)), 1 - t)
        .add(V(0, 0, s * (0.017 * Math.sin(PI * t) + 0.006)))
    })
  }
  return {
    setStyle: (mode: Style) => {
      const pack = graphics[modes.indexOf(mode)]
      decal.map = pack.top
      for (const [i, m] of sideMaterials.entries()) m.map = pack.sides[i]
      tag.map = mode === 'pulse' ? lightTag : baseTag
      tag.color.copy(f.chrome.color)
    },
  }
}
