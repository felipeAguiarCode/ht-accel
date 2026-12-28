import * as T from 'three'
import { type Style } from './car'
import { type Finish, patch, tex, PI } from './geometry'

type Piece = 'deck' | 'left' | 'right'
type Ctx = CanvasRenderingContext2D
type Surface = (u: number, v: number) => T.Vector3
const WHITE = '#fffefa',
  ORANGE = '#ff6607',
  BLUE = '#0750ce',
  INK = '#061439',
  PINK = '#ed429f',
  BERRY = '#37114e'
export const COLORS = { plain: 0xcf1024, teku: 0xf4f9ff, apex: 0x8326b9 }

function path(c: Ctx, fill: string, d: string, stroke = '', size = 0.008) {
  const curve = new Path2D(d)
  if (stroke) {
    c.lineWidth = size
    c.strokeStyle = stroke
    c.stroke(curve)
  }
  if (fill) {
    c.fillStyle = fill
    c.fill(curve)
  }
}
function lettering(
  c: Ctx,
  word: string,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  r = 0,
  flip = 1,
  outline = false,
) {
  c.save()
  c.translate(x, y)
  c.rotate(r)
  c.scale(flip, 1)
  c.font = 'italic 1000 130px Arial'
  c.textAlign = 'center'
  c.scale(width / c.measureText(word).width, height / 92)
  c.fillStyle = color
  c.strokeStyle = color
  c.lineWidth = 3
  if (outline) c.strokeText(word, 0, 46)
  else c.fillText(word, 0, 46)
  c.restore()
}
function roundel(c: Ctx, x: number, y: number, r: number, rad: number, flip = 1) {
  c.save()
  c.translate(x, y)
  c.rotate(rad)
  c.scale(flip * r, r)
  c.beginPath()
  c.arc(0, 0, 1, 0, PI * 2)
  c.fillStyle = BERRY
  c.fill()
  c.strokeStyle = WHITE
  c.lineWidth = 0.081
  c.stroke()
  lettering(c, '9', -0.057, 0, 1.166, 1.51, WHITE)
  c.restore()
}
// Vector mark used on the Teku bonnet and the track wing.
export function teku(c: Ctx, x: number, y: number, w: number, rad: number) {
  c.save()
  c.translate(x, y)
  c.rotate(rad)
  c.scale(w / 100, w / 100)
  c.translate(-50, -37)
  path(c, WHITE, 'M0 0H100L80 22H63L27 79L14 62L43 22H22Z')
  path(c, ORANGE, 'M71 26H92L72 46H60L43 69L39 64Z M2 27H32L24 40H16Z')
  c.restore()
}
export function createLivery(f: Finish) {
  const paint = f.paint,
    maps: { paint: T.MeshPhysicalMaterial; draw: () => void }[] = []
  let base = '#cf1024',
    style: Style = 'plain',
    decals = true
  function top(c: Ctx) {
    if (!decals) return
    for (const s of [-1, 1]) {
      c.save()
      c.scale(1, s)
      if (style === 'plain') {
        lettering(
          c,
          'CELERO',
          s === 1 ? 0.895 : 1.075,
          0.824,
          0.805,
          0.08,
          '#f0a19e',
          -0.063,
          s,
          true,
        )
        lettering(
          c,
          'GT',
          s > 0 ? 1.433 : 0.522,
          s > 0 ? 0.86 : 0.823,
          0.194,
          0.073,
          '#f7c1bd',
          -0.063,
          s,
        )
      } else if (style === 'apex') {
        path(c, WHITE, 'M-2.49 -.001L-2.49 .989H-2.13L-1.684 .529Q-2.12 .333 -2.124 -.001Z')
        path(c, '', 'M-2.066 0Q-2.054 .281 -1.705 .459L-1.473 .703', WHITE, 0.019)
        path(
          c,
          PINK,
          'M-1.967 -.001Q-1.952 .233 -1.538 .396 Q-1.261 .468 -1.042 .561 Q-1.329 .379 -1.486 .264Q-1.59 .212 -1.598 -.001Z',
        )
        path(
          c,
          WHITE,
          'M-.863 .76Q.046 .79 .697 .806 C1.313 .798 1.648 .884 1.919 .831 Q1.636 .683 1.031 .714Q.293 .781 -.863 .76Z',
        )
        path(c, '', 'M-.644 .703 Q.124 .762 .708 .704T1.762 .739', PINK, 0.015)
        path(c, '', 'M.211 .674Q1.346 .526 1.728 .695', WHITE, 0.012)
        lettering(c, 'TH', -0.947, 0.751, 0.092, 0.044, WHITE, 0, s)
      } else {
        path(
          c,
          INK,
          'M-2.41 -.001V.187C-2.156 .098 -1.972 .382 -1.68 .338L-1.491 .308L-1.585 .382L-1.003 .521L-.666 .608L-.93 .374L-1.144 -.001Z',
        )
        path(
          c,
          BLUE,
          'M-2.416 -.002V.064C-2.08 .026 -1.928 .328 -1.651 .281L-1.37 .245L-1.495 .353L-.85 .523L-.68 -.002Z',
        )
        path(
          c,
          ORANGE,
          'M-2.296 .245Q-2.032 .232 -1.821 .407L-1.498 .4L-1.779 .458Q-2.046 .313 -2.296 .322Z',
        )
        path(
          c,
          INK,
          'M-1.738 .87L-1.087 .601L-.178 .789L-.392 .673L.57 .716L.377 .588L1.54 .794L2.167 .619L2.2 1.08L.148 1.05L-.361 .874L-.247 .94L-1.032 .739Z',
        )
        path(
          c,
          BLUE,
          'M-1.61 .873L-1.041 .637L.14 .848L-.139 .708L.796 .776L.61 .658L1.688 .837L2.163 .643V1.04L.471 1.03L-.634 .826L-.384 .918L-1.033 .716Z',
        )
        path(
          c,
          ORANGE,
          'M-.991 .802L-.072 .953L.36 .946L.217 .877L.932 .92L1.764 .873L1.197 .974L.544 1.015L-.336 .963Z',
        )
        path(c, ORANGE, 'M1.011 .541L1.316 .518L1.252 .46L2.164 .143V.437L1.592 .589L1.688 .477Z')
        path(c, INK, 'M1.32 .382L2.164 .007V.092Z')
        lettering(c, 'TEKU', 1.29, 0.842, 0.425, 0.078, WHITE, 0, s)
      }
      c.restore()
    }
    if (style === 'apex') roundel(c, -1.724, 0, 0.207, PI / 2)
    else if (style === 'teku') teku(c, -1.738, 0, 0.389, PI / 2)
    else {
      c.save()
      c.translate(-2.08, 0)
      c.rotate(PI / 2)
      path(c, '#1d2028', 'M-.044 -.026H.044L.035 .021L0 .049L-.035 .021Z', '#f3d69f', 0.006)
      lettering(c, 'GT', 0, 0.002, 0.062, 0.026, WHITE)
      c.restore()
    }
  }
  function side(c: Ctx, s: number) {
    if (!decals) return
    if (style === 'apex') {
      path(c, PINK, 'M.08 -.422L.941 -.661L1.209 -.435L.59 -.141L.372 -.151Z')
      path(c, WHITE, 'M.347 -.233L1.19 -.335L1.081 0H.228Z')
      path(c, '', 'M.17 -.264L1.198 -.378', WHITE, 0.018)
      roundel(c, 0.754, -0.485, 0.182, 0, s)
    } else if (style === 'teku') {
      path(
        c,
        INK,
        'M-1.993 -.149L-1.429 -.804L-.502 -.524L-.718 -.661L.303 -.529L.12 -.647L1.448 -.774L1.943 -.48L1.034 -.58L.723 -.01L.172 -.099L-.715 -.446Z',
      )
      path(
        c,
        BLUE,
        'M-1.42 -.743L-.453 -.501L-.53 -.607L.472 -.471L.33 -.61L1.23 -.727L1.81 -.585L.867 -.567L.962 -.489L.526 -.055L.184 -.142L-.818 -.485Z',
      )
      path(
        c,
        ORANGE,
        'M.401 -.218L1.243 -.56L.703 -.009L.529 -.151Z M1.341 -.773L2.294 -.476L2.296 -.326Z',
      )
      lettering(c, 'TEKU', 0.73, -0.511, 0.44, 0.121, WHITE, -0.23, s)
      lettering(c, '01', 0.771, -0.309, 0.14, 0.082, INK, -0.23, s)
    }
  }
  function material(piece: Piece) {
    const p = paint.clone()
    p.name = 'Celero • ' + piece
    p.color.setHex(0xffffff)
    const map = tex(3072, piece === 'deck' ? 1536 : 768, () => {})
    const draw = () => {
      // Each finish owns a fresh backing store, including undecorated panels.
      const canvas = document.createElement('canvas')
      canvas.width = map.image.width
      canvas.height = map.image.height
      const ctx = canvas.getContext('2d', { alpha: false })!
      ctx.save()
      ctx.fillStyle = base
      ctx.fillRect(0, 0, map.image.width, map.image.height)
      ctx.translate(1536, map.image.height)
      ctx.scale(3072 / 5.4, 3072 / 5.4)
      if (piece === 'deck') {
        ctx.translate(0, -1.35)
        top(ctx)
      } else side(ctx, piece === 'left' ? 1 : -1)
      ctx.restore()
      map.image = canvas
      map.needsUpdate = true
    }
    p.map = map
    maps.push({ paint: p, draw })
    return p
  }
  const layers = { deck: material('deck'), left: material('left'), right: material('right') }
  const apply = (rgb: number, metal: number, mode: Style, marks: boolean) => {
    style = mode
    decals = marks
    paint.color.setHex(style === 'plain' ? rgb : COLORS[style])
    base = '#' + paint.color.getHexString()
    paint.name = 'Celero • enamel'
    paint.metalness = style === 'plain' ? metal : style === 'teku' ? 0.136 : 0.51
    paint.clearcoat = style === 'plain' ? 0.495 : 0.76
    paint.roughness = style === 'plain' ? 0.331 : 0.194
    paint.clearcoatRoughness = style === 'plain' ? 0.25 : 0.114
    for (const { paint: layer, draw } of maps) {
      layer.metalness = paint.metalness
      layer.clearcoat = paint.clearcoat
      layer.roughness = paint.roughness
      layer.clearcoatRoughness = paint.clearcoatRoughness
      draw()
    }
  }
  function panel(
    g: T.Group,
    name: string,
    s: number,
    n: number,
    m: number,
    fn: Surface,
    flip = false,
  ) {
    const surface = patch(
      g,
      name,
      s === 0 ? layers.deck : s > 0 ? layers.left : layers.right,
      n,
      m,
      fn,
      flip,
    )
    const position = surface.geometry.getAttribute('position')
    const uv = surface.geometry.getAttribute('uv')
    for (let i = 0; i < position.count; i++) {
      uv.setXY(
        i,
        0.5 + position.getX(i) / 5.4,
        s === 0 ? 0.5 - position.getZ(i) / 2.7 : position.getY(i) / 1.35,
      )
    }
    return surface
  }
  return { apply, panel }
}
export type Livery = ReturnType<typeof createLivery>
