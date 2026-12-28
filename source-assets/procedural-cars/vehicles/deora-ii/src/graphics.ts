import * as T from 'three'
import { type Finish, tex, patch, mix, PI, V } from './geometry'
import type { Style } from './car'
import { wall, well, FLOOR, END, F, BELT, nose } from './profile'
import { group } from './surfaces'
type Ink = CanvasRenderingContext2D
const WHITE = '#fffdfa',
  BLUE = '#064db3',
  ORANGE = '#fc6c05',
  DARK = '#091b47',
  SAND = '#ffebc5',
  SEA = '#069797'
function paint(c: Ink, d: string, ink: string | CanvasGradient, line?: string, w = 3) {
  const p = new Path2D(d)
  c.fillStyle = ink
  c.fill(p)
  if (line) {
    c.strokeStyle = line
    c.lineWidth = w
    c.stroke(p)
  }
}
function pen(c: Ink, d: string, ink: string, w: number) {
  c.strokeStyle = ink
  c.lineCap = 'round'
  c.lineWidth = w
  c.stroke(new Path2D(d))
}
function text(
  c: Ink,
  value: string,
  x: number,
  y: number,
  w: number,
  h: number,
  ink: string,
  style = 'italic 900',
  border?: string,
) {
  c.save()
  c.translate(x, y)
  c.font = style + ' 128px Arial, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.scale(w / c.measureText(value).width, h / 92)
  if (border) {
    c.strokeStyle = border
    c.lineWidth = 8
    c.strokeText(value, 0, 45)
  }
  c.fillStyle = ink
  c.fillText(value, 0, 45)
  c.restore()
}
function wave(c: Ink, s: number) {
  c.translate(-16, 38)
  c.scale(1, 0.929)
  const gradient = c.createLinearGradient(0, 115, 0, 593)
  gradient.addColorStop(0, '#098ce4')
  gradient.addColorStop(0.55, '#71dcff')
  gradient.addColorStop(1, '#1361ce')
  const field =
    'M-151 501 Q51 215 559 161 C1058 109 1456 322 1962 71 Q1947 131 1908 155 Q2116 162 2264 -28 Q2254 165 2138 193 Q2283 131 2336 94 C2274 249 1994 474 1583 510 Q1217 534 991 522 C472 497 399 573 190 708 Q247 590 405 524 Q96 582 -30 794Z'
  paint(c, field, gradient, '#082157', 14)
  pen(c, field, '#b5e3ff', 4.5)
  paint(c, 'M0 631 C275 335 788 507 1225 476 C923 579 262 408 0 748 Z', '#081841')
  paint(c, 'M0 687 Q218 448 744 539 Q188 522 31 771Z', '#d3f9ff')
  paint(c, 'M8 381 C543 36 1266 330 1783 157 C1456 333 420 91 8 439Z', '#b2edff')
  paint(c, 'M1325 459 Q2046 386 2257 92 Q2019 387 1563 446Z', '#195fbd')
  for (const d of [
    'M187 231 Q487 29 814 108 C714 25 508 75 399 89 Q600 8 807 62 Q1064 151 1497 129',
    'M331 714 Q393 611 679 591 Q920 605 1074 572 M451 744 C899 536 1286 712 1620 491',
    'M1296 544 C1758 501 1913 418 2145 248 Q2125 332 2041 399 Q2217 337 2309 255',
    'M46 307 Q87 187 239 187 Q498 118 537 103',
  ])
    pen(c, d, '#97d4ff', 5)
  // Each letter follows the rising line of the painted wave.
  const name = 'HOTWHEELS'
  for (let j = 0; j < name.length; j++) {
    const t = s > 0 ? j : name.length - 1 - j
    const x = 195 + t * 166
    const lift = (t - 4.7) ** 2
    const y = 329 + 4.33 * lift - 6.9 * t
    c.save()
    c.translate(x, y)
    c.rotate(Math.atan((8.66 * (t - 4.7) - 6.9) / 166))
    c.transform(1, 0, -0.128, 1, 0, 0)
    text(
      c,
      name[j],
      0,
      0,
      (j === 3 ? 199 : 160) * s,
      174 + (j === 0 ? 27 : 0),
      '#d4f2ff',
      'italic 1000',
      '#1678be',
    )
    c.restore()
  }
}
function teku(c: Ink, s: number) {
  paint(c, 'M-338 195L1781 22H2430V97L2147 89L1873 152L1494 146Z', ORANGE)
  paint(c, 'M-348 190L1564 50L-125 150Z', BLUE)
  paint(c, 'M0 640L1499 573L2197 27L2544 28L1851 606L0 746Z', DARK)
  paint(c, 'M527 635L1582 562L2056 277L1783 545Z', BLUE)
  paint(c, 'M1250 649L1775 582L2201 333L1654 646Z', ORANGE)
  paint(c, 'M-1 730L1823 676L2601 271V845H-1Z', BLUE)
  pen(c, 'M0 769L1823 719L2397 414', WHITE, 9)
  c.save()
  c.translate(865, 389)
  c.rotate(-0.074)
  text(c, 'TEKU', 0, 18, s * 1349, 243, '#0f2045', 'italic 1000', WHITE)
  text(c, 'TEKU', 0, 0, s * 1349, 243, '#145cff', 'italic 1000')
  text(c, 'S O U N D   •   S Y S T E M', 0, 170, s * 641, 31, BLUE)
  text(c, 'TEKU   /   AUDIO                       D E O R A    0 2', 86, 309, s * 1424, 47, WHITE)
  c.restore()
}
function beach(c: Ink, s: number) {
  paint(
    c,
    'M-540 34 L-120 69 Q363 24 819 141 Q1712 329 2461 119 L2458 456 C1851 570 1535 398 1170 371 Q300 101 -363 481Z',
    SAND,
  )
  paint(c, 'M-365 524 C594 -108 1499 684 2455 311 L2455 382 C1378 720 612 -15 -362 599Z', SEA)
  pen(c, 'M-163 501 C673 32 1472 817 2440 408', SAND, 14)
  pen(c, 'M-172 579 C667 72 1507 850 2457 444', '#073654', 10)
  c.save()
  c.translate(812, 352)
  c.scale(s, 1)
  c.beginPath()
  c.arc(0, 0, 295, 0, PI * 2)
  c.fillStyle = '#083943'
  c.fill()
  c.strokeStyle = SAND
  c.lineWidth = 17
  c.stroke()
  c.beginPath()
  c.arc(0, 0, 251, 0, PI * 2)
  c.clip()
  for (let i = 0; i < 9; i++) {
    c.fillStyle = [
      '#ffde7a',
      '#ffbb40',
      '#ff8b1c',
      '#ee583b',
      '#c83a40',
      '#13c4bc',
      '#03ada6',
      '#168591',
      '#0a6b75',
    ][i]
    c.fillRect(-251, -244 + 54 * i, 502, 43)
  }
  c.restore()
  c.save()
  c.translate(812, 374)
  c.rotate(-0.105 * s)
  text(c, 'Sunset', 0, 3, s * 762, 193, SAND, 'italic 900', '#07333e')
  text(c, 'S U R F   C L U B', 0, 143, s * 381, 43, WHITE, '900', '#053941')
  c.restore()
  text(c, 'P A C I F I C   C O A S T', 806, 740, s * 964, 41, SAND)
}
export function createGraphics(g: T.Group, f: Finish) {
  const maps = new Map<string, T.Texture>()
  const pairs = [-1, 1].map((s) => {
    const side = f.paint.clone()
    side.name = 'Deora II • flank ' + s
    side.color.setHex(0xffffff)
    side.metalness = 0.292
    side.roughness = 0.224
    side.alphaTest = 0.42
    const sections = [
      [F, -1.838],
      [-1.838, -0.942],
      [-0.942, 1.255],
      [1.255, 2.175],
      [2.175, END],
    ]
    sections.forEach(([a, b], i) => {
      const patchwork = patch(
        g,
        'Surf graphics',
        side,
        i % 2 ? 90 : i === 2 ? 123 : 15,
        42,
        (u, v) => {
          const x = mix(a, b, i % 2 ? (1 - Math.cos(u * PI)) / 2 : u)
          return wall(x, mix(Math.max(well(x), FLOOR), BELT, v), s).add(V(0, 0, s * 0.0037))
        },
        s < 0,
      )
      const uv = patchwork.geometry.attributes.uv
      const pos = patchwork.geometry.attributes.position
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          ((pos.getX(i) + 0.942) * 1000 + 950) / 4096,
          (pos.getY(i) - FLOOR) / (BELT - FLOOR),
        )
    })
    const tekuGroup = group(g, 'Rocker stripes', true),
      beachGroup = group(g, 'Surfer pinstripe', true)
    for (const [a, b] of [
      [F, -1.861],
      [2.194, END],
    ]) {
      patch(tekuGroup, 'Accent', f.accent, 5, 5, (u, v) =>
        wall(mix(a, b, u), mix(0.131, 0.235, v), s).add(V(0, 0, s * 0.0057)),
      )
    }
    for (const [a, b] of [
      [F, -0.731],
      [1.093, END],
    ]) {
      patch(tekuGroup, 'Belt stripe', f.orange, 60, 8, (u, v) =>
        wall(mix(a, b, u), mix(0.91, 0.94, v), s).add(V(0, 0, s * 0.0057)),
      )
      patch(beachGroup, 'Surf stripe', f.accent, 55, 8, (u, v) =>
        wall(mix(a, b, u), mix(0.904, 0.93, v), s).add(V(0, 0, s * 0.0057)),
      )
    }
    patch(tekuGroup, 'Front stripe', f.orange, 22, 4, (u, v) =>
      nose(0.936 + u * 0.064, 0.91 + 0.03 * v, s).add(V(0, 0, s * 0.004)),
    )
    return (style: Style) => {
      const key = style + s
      if (!maps.has(key))
        maps.set(
          key,
          tex(4096, 840, (c) => {
            c.translate(950, 0)
            ;(style === 'plain' ? wave : style === 'teku' ? teku : beach)(c, s)
          }),
        )
      side.map = maps.get(key)!
      side.needsUpdate = true
      tekuGroup.visible = style === 'teku'
      beachGroup.visible = style === 'sunset'
    }
  })
  return { setStyle: (v: Style) => pairs.forEach((fn) => fn(v)) }
}
