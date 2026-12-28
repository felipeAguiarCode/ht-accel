import * as T from 'three'
import { type Style } from './car'
import { type Finish, patch, tex, PI } from './geometry'
import { createArt } from './art'

type Piece = 'deck' | 'left' | 'right'
type Ctx = CanvasRenderingContext2D
type Surface = (u: number, v: number) => T.Vector3
type Motif = keyof ReturnType<typeof createArt>
const WHITE = '#fffdf4',
  ORANGE = '#ff6102',
  BLUE = '#102559',
  GREEN = '#9dd829'
export const COLORS = { plain: 0x262d38, gulf: 0x77c8ef, hippie: 0x55168d }
export function createLivery(f: Finish) {
  const art = createArt()
  const paint = f.paint
  const maps: { paint: T.MeshPhysicalMaterial; draw: () => void }[] = []
  let base = '#262d38',
    style: Style = 'plain',
    decals = true
  function logo(c: Ctx, key: Motif, x: number, y: number, w: number, h: number, r = 0, flip = 1) {
    c.save()
    c.translate(x, y)
    c.rotate(r)
    c.scale(flip, 1)
    c.drawImage(art[key].map!.image, -w / 2, -h / 2, w, h)
    c.restore()
  }
  function psychedelic(c: Ctx, path: string) {
    const curve = new Path2D(path)
    c.fillStyle = GREEN
    c.lineWidth = 0.019
    c.lineJoin = 'round'
    c.strokeStyle = WHITE
    c.stroke(curve)
    c.fill(curve, 'evenodd')
  }
  function top(c: Ctx) {
    if (style === 'plain') {
      if (!decals) return
      // The wordmark reads nose to tail on the right-hand side of the deck.
      logo(c, 'porsche', -0.353, 0.442, 2.717, 0.171, 0)
      c.fillStyle = '#e2e6ea'
      c.font = 'bold 60px Arial'
      c.save()
      c.translate(-1.695, 0.332)
      c.scale(0.00094, 0.001)
      for (const [i, ch] of [...'TEST'].entries()) c.fillText(ch, i * 97, 0)
      c.fillRect(414, -31, 68, 4)
      c.restore()
      logo(c, 'crest', -2.235, 0, 0.039, 0.05, Math.PI / 2)
      c.save()
      c.translate(-0.06, -0.725)
      c.scale(0.001, 0.001)
      c.fillStyle = '#bbc4cc'
      c.font = 'bold 24px monospace'
      c.fillText('917–RS   /   001', 0, 0)
      c.fillStyle = '#c5ff07'
      c.fillRect(0, 12, 81, 4)
      c.restore()
      return
    }
    if (style === 'gulf') {
      c.fillStyle = BLUE
      c.fillRect(-2.65, -0.193, 5.3, 0.386)
      c.fillStyle = ORANGE
      c.fillRect(-2.65, -0.177, 5.3, 0.354)
      for (const s of [-1, 1]) {
        c.save()
        c.scale(1, s)
        const band = new Path2D('M-2.57 .14H-2.015 Q-2.143 .41 -1.99 .834 L-1.5 1.12 H-2.57Z')
        c.fillStyle = ORANGE
        c.strokeStyle = BLUE
        c.lineWidth = 0.022
        c.stroke(band)
        c.fill(band)
        c.restore()
      }
    }
    if (style === 'hippie') {
      for (const s of [1, -1]) {
        c.save()
        c.scale(1, s)
        psychedelic(
          c,
          'M-2.4 .34 C-1.983 .05 -1.35 .191 -1.485 .385 C-1.596 .528 -1.952 .18 -2 .55 C-2.103 .9 -1.534 .856 -1.256 .664 C-.619 .214 -.737 .878 -.258 .684 C.449 .353 .26 .826 .812 .631 C1.36 .43 1.66 .255 2.316 .492 L2.316 .817 C1.8 .377 1.48 .816 .945 .851 C.282 .889 .417 .637 -.056 .822 C-.94 1.2 -.67 .7 -1.319 .921 C-1.863 1.083 -2.03 .824 -2.3 .749Z M1.057 .742 C1.369 .504 1.75 .424 1.778 .534 C1.805 .65 1.36 .63 1.057 .742Z',
        )
        psychedelic(
          c,
          'M-.955 .422 C-.467 -.012 -.128 .461 .543 .221 C1.294 -.031 1.262 .477 1.968 .228 Q2.221 .139 2.319 .198 L2.33 .34 C1.825 .31 1.653 .571 1.125 .329 C.628 .1 .841 .672 .219 .478 C-.403 .317 -.526 .09 -.955 .422Z',
        )
        c.restore()
      }
      psychedelic(
        c,
        'M-2.23 -.125C-1.829 -.286 -1.801 -.055 -1.503 -.105C-1.171 -.16 -.935 .15 -.44 .042 Q-.116 -.021 .142 -.159 Q-.189 .292 -.82 .164 Q-1.698 -.046 -2.215 .199Z',
      )
    }
    if (!decals) return
    logo(c, style, -1.247, 0, 0.49, 0.55, PI / 2)
    logo(c, 'porsche', -2.206, 0, 0.574, 0.054, PI / 2)
    for (const s of [-1, 1]) {
      const gulf = style === 'gulf'
      logo(
        c,
        gulf ? 'oil' : 'racing',
        -0.205,
        0.716 * s,
        gulf ? 0.232 : 0.427,
        gulf ? 0.232 : 0.092,
        s === 1 ? 0 : PI,
      )
      c.save()
      if (gulf) c.globalAlpha = 0.984
      logo(c, 'porsche', -0.328, 0.455 * s, 1.689, 0.122, s === 1 ? 0 : PI)
      c.restore()
      logo(c, style, 0.357, 0.711 * s, 0.264, 0.277, s === 1 ? 0 : PI)
    }
  }
  function side(c: Ctx, s: number) {
    if (style === 'plain') {
      if (!decals) return
      logo(c, 'porsche', 0.284, -0.302, 0.841, 0.075, 0, s)
      c.fillStyle = '#c5ff07'
      c.fillRect(0.799, -0.321, 0.15, 0.012)
      return
    } else if (style === 'gulf') {
      c.fillStyle = BLUE
      c.fillRect(-2.25, -0.223, 4.5, 0.21)
      c.fillStyle = ORANGE
      c.fillRect(-2.25, -0.207, 4.5, 0.21)
      c.fillRect(-2.25, -0.372, 0.57, 0.278)
    } else {
      c.save()
      c.scale(1, -1)
      psychedelic(
        c,
        'M-2.224 .121 Q-2.08 .376 -1.655 .254 C-1.535 .221 -1.463 .379 -1.313 .375 C-.938 .399 -.886 .168 -.587 .224 C-.242 .31 -.162 .059 .32 .36 C.575 .522 .843 .69 1.17 .57 C1.73 .342 1.892 .868 2.326 .455 L2.326 .797 C1.967 .796 1.98 .839 1.568 .652 C.927 .373 .795 .831 .001 .393 C-.298 .24 -.406 .583 -.814 .4 C-1.08 .282 -1.461 .59 -1.619 .346 Q-1.953 .496 -2.315 .271Z',
      )
      psychedelic(
        c,
        'M-.951 .067 C-.778 .389 -.463 .033 -.067 .197 C.254 .309 .48 .085 .622 .245 C.748 .373 .318 .345 .821 .538 C.952 .44 1.116 .108 .721 .111 L.649 .046Z',
      )
      c.restore()
    }
    if (!decals) return
    logo(c, style, -0.308, -0.307, 0.217, 0.213, 0, s)
    logo(c, 'porsche', 0.332, -0.295, 0.8, 0.068, 0, s)
    logo(c, 'lemans', 0.964, -0.287, 0.303, 0.095, 0, s)
  }
  function material(piece: Piece) {
    const p = paint.clone()
    p.name = '917 • ' + piece
    p.color.setHex(0xffffff)
    const map = tex(3072, piece === 'deck' ? 1536 : 768, () => {})
    const ctx = map.image.getContext('2d')!
    const draw = () => {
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
    paint.name = '917 • enamel'
    paint.metalness = style === 'plain' ? metal : style === 'gulf' ? 0.136 : 0.315
    paint.clearcoat = style === 'plain' ? 0.305 : 0.76
    paint.roughness = style === 'plain' ? 0.402 : 0.226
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
  return { apply, panel, art }
}
export type Livery = ReturnType<typeof createLivery>
