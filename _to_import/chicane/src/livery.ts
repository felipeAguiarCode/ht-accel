import { blossom, spray } from './editions'
import type * as T from 'three'
import { V, mix, PI, tex, patch, type Finish } from './geometry'
import type { Style } from './car'
import { getDeck, getHoodWidth, getSide, getEdge, getWide } from './profile'
import { label } from './surfaces'
import { hoodPoint } from './bonnet'
type Pen = CanvasRenderingContext2D
const INK = '#071326',
  ICE = '#eff9ff',
  BLUE = '#0254aa',
  CYAN = '#00f0ff',
  PINK = '#ff4d97'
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
function crest(c: Pen, x: number, y: number, d: number, color: string, bg: string) {
  c.save()
  c.translate(x, y)
  c.scale(d / 200, d / 200)
  c.fillStyle = color
  c.beginPath()
  c.arc(0, 0, 99, 0, 2 * PI)
  c.fill()
  c.fillStyle = bg
  c.beginPath()
  c.arc(0, 0, 81, 0, 2 * PI)
  c.fill()
  path(c, color, 'M-88 -14L0 -61L88 -14L75 9L23 -18L23 20L67 10L0 82L-67 10L-23 20L-23 -18L-75 9Z')
  c.restore()
}
function transfer(c: Pen, mode: Style, s: number) {
  const team = mode === 'team',
    sakura = mode === 'sakura'
  const primary = team ? BLUE : sakura ? '#ffe0e6' : INK,
    band = team ? ICE : sakura ? PINK : INK
  const trim = team ? '#fa7724' : sakura ? CYAN : '#22aaff'
  // Follow the door shoulder in sheet coordinates. The lettering is re-set for each side.
  path(c, band, 'M35 98 L759 11 L1000 32 L1475 0 H2385 L1734 96 L1078 139 L789 50Z')
  path(c, band, 'M0 119L255 98L262 114L0 173Z M2060 72L2613 0H2774Z')
  path(c, band, 'M949 133 L1082 146 L1878 91 L1337 155 L1085 182Z')
  path(c, band, 'M877 159L1056 190 L1158 364 L1107 362Z M1218 372 L1911 226 L2107 117 L1963 249Z')
  path(c, band, 'M2071 198L2153 86L2214 79L2053 232 L1261 411Z')
  path(c, trim, 'M880 393L1488 371L1944 295L1590 381L982 407Z')
  path(c, band, 'M2811 23L3060 65V142L2941 85 L3009 84Z')
  path(c, band, 'M2855 172L3054 168V202Z')
  if (sakura) {
    path(c, CYAN, 'M987 8H1358L1288 28L990 29Z M1238 351L1894 254L2088 82L1940 259Z')
    spray(c, 790, 247, 0.97, -0.024)
    blossom(c, 272, 96, 63, 0.302)
    blossom(c, 2900, 69, 54, 0.22)
  }
  const readable = (x: number, w: number, fn: () => void) => {
    c.save()
    if (s < 0) {
      c.translate(2 * x + w, 0)
      c.scale(-1, 1)
    }
    fn()
    c.restore()
  }
  c.save()
  c.translate(0, 100)
  c.transform(1, -0.069, 0, 1, 0, 0)
  if (!sakura) {
    readable(1190, 690, () => teku(c, primary, 1190, 155, 690, 158))
  } else {
    readable(1280, 530, () => {
      c.save()
      c.translate(0, 14)
      path(c, INK, 'M1251 213H1877L1811 295H1197Z', PINK, 4)
      type(c, ICE, 'S A K U R A', 1280, 272, 530, 46)
      c.restore()
    })
  }
  c.restore()
  crest(c, 1097, 82, 107, trim, band)
  c.save()
  c.translate(0, 88)
  c.transform(1, -0.046, 0, 1, 0, 0)
  readable(1202, 718, () => {
    type(c, trim, sakura ? 'CHICANE  //  05' : 'JUMO    GT', 1202, 60, 272, 40)
    type(c, trim, 'RACING', 1515, 56, 135, 30)
    type(c, trim, 'WESCO', 1691, 52, 229, 38)
  })
  c.restore()
}
function bonnet(c: Pen, mode: Style) {
  const colour = mode === 'plain' ? INK : ICE
  teku(c, colour, 343, 1062, 814, 116)
  path(c, colour, 'M298 1058H1127L1160 1042H316Z')
  if (mode === 'sakura') {
    for (let i = 0; i < 2; i++) {
      c.save()
      if (i) {
        c.translate(1500, 0)
        c.scale(-1, 1)
      }
      path(c, PINK, 'M0 0H138L393 1057L76 309Z')
      path(c, CYAN, 'M182 0H205L314 562Z')
      spray(c, 83, 87, 0.491, 1.27)
      c.restore()
    }
  } else if (mode === 'team') {
    for (const k of [0, 1]) {
      c.save()
      if (k) {
        c.translate(1500, 0)
        c.scale(-1, 1)
      }
      path(c, BLUE, 'M0 0H125L318 977L0 263Z')
      path(c, ICE, 'M108 0H161L306 831Z')
      c.restore()
    }
  }
}
function fender(c: Pen, mode: Style) {
  const team = mode === 'team',
    sakura = mode === 'sakura'
  const ink = team ? BLUE : INK,
    light = team ? '#ff8622' : sakura ? PINK : '#2ba9ff'
  path(c, ink, 'M74 0L629 0L715 407L757 1430L31 1528L3 286Z')
  path(c, light, 'M11 470L32 281L96 0H125Z M670 118L765 969L732 582Z')
  if (sakura) {
    spray(c, 369, 41, 0.91, 1.454)
    path(c, CYAN, 'M35 0H78L21 636Z M759 1313L756 470L711 721Z')
  } else {
    crest(c, 366, 1197, 382, light, ink)
    type(c, light, 'WESCO', 122, 918, 511, 98)
    type(c, light, 'JUMO', 123, 739, 431, 104)
    type(c, light, 'GT', 111, 535, 398, 170)
    path(
      c,
      light,
      'M117 578H626L609 599H111Z M71 779H642L638 790H66Z M233 309H630L619 325H222Z M339 263H637L630 280H333Z M431 217H644L636 234H425Z',
    )
  }
}
function sponsor(c: Pen, mode: Style) {
  const color = mode === 'sakura' ? CYAN : mode === 'team' ? ICE : INK
  path(c, color, 'M0 17H985L948 41H0Z M0 62H115L67 111H0Z')
  type(c, color, 'T E K U    //    C H I C A N E', 146, 108, 752, 49)
}
export function createLivery(body: T.Group, doors: T.Group[], hood: T.Group, f: Finish) {
  const modes: Style[] = ['plain', 'team', 'sakura']
  const graphics = modes.map((mode) => ({
    top: tex(1500, 1200, (c) => bonnet(c, mode)),
    sides: [-1, 1].map((s) => tex(3072, 512, (c) => transfer(c, mode, s))),
    wing: tex(768, 1536, (c) => fender(c, mode)),
    tag: tex(1024, 128, (c) => sponsor(c, mode)),
  }))
  const decal = label('Teku • hood', 1, 1, () => {}),
    wing = label('Teku • fender', 1, 1, () => {})
  const sideMaterials = doors.map(() => label('Teku • lateral', 1, 1, () => {}))
  const tag = label('Rocker panel • club', 1, 1, () => {})
  for (const m of [decal, ...sideMaterials, tag, wing]) {
    m.roughness = 0.236
    m.metalness = 0.303
    m.polygonOffset = true
    m.polygonOffsetFactor = -1
    m.polygonOffsetUnits = -1
  }
  patch(hood, 'Teku • insignia', decal, 72, 55, (u, v) => hoodPoint(u, v).add(V(0, 0.003, 0)))
  for (const [idx, s] of [-1, 1].entries()) {
    const m = sideMaterials[idx]
    patch(body, 'Racing fender', wing, 38, 69, (u, v) => {
      const x = mix(-2.16, -0.859, v)
      const q = s === 1 ? u : 1 - u
      const t = mix(
        getHoodWidth(x) + 0.014,
        getWide(x) - 0.048,
        (0.797 - 0.092 * v) * q + 0.146 * v,
      )
      return getDeck(x, s * t).add(V(0, 0.0035, 0))
    })
    function paint(panel: T.Group, fn: (t: number) => [number, number], n: number) {
      const mesh = patch(
        panel,
        'Transfer',
        m,
        n,
        36,
        (u, v) => {
          const [x, min] = fn(u)
          const y = mix(min, getEdge(x) - 0.009, v)
          return getSide(x, y, s).add(V(0, 0, 0.0045 * s))
        },
        s < 0,
      )
      const { position, uv } = mesh.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i)
        uv.setXY(i, (x + 2.17) / 4.254, 1 - (getEdge(x) - 0.009 - y) / 0.653)
      }
    }
    paint(body, (u) => [mix(-2.168, -1.92, u), 0.32], 19)
    paint(body, (u) => [-1.478 - 0.441 * Math.cos(PI * u), 0.43 + 0.441 * Math.sin(PI * u)], 81)
    paint(body, (u) => [mix(-1.036, -0.79, u), 0.336], 19)
    paint(doors[idx], (u) => [mix(-0.782, 0.716, u), 0.333], 94)
    paint(body, (u) => [mix(0.724, 0.969, u), 0.339], 17)
    paint(body, (u) => [1.459 - 0.489 * Math.cos(PI * u), 0.477 + 0.489 * Math.sin(PI * u)], 89)
    paint(body, (u) => [mix(1.949, 2.083, u), 0.386], 15)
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
      wing.map = pack.wing
      sideMaterials.forEach((m, i) => (m.map = pack.sides[i]))
      tag.map = pack.tag
      tag.color.copy(f.chrome.color)
    },
  }
}
