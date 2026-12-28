import * as T from 'three'
import { tex, mat } from './geometry'
import type { Style } from './car'

type Ink = CanvasRenderingContext2D
function fill(c: Ink, path: string, color: string | CanvasGradient, line?: string, width = 0.59) {
  const p = new Path2D(path)
  c.fillStyle = color
  c.fill(p)
  if (line) {
    c.strokeStyle = line
    c.lineWidth = width
    c.stroke(p)
  }
}
function text(
  c: Ink,
  s: number,
  word: string,
  x: number,
  y: number,
  width: number,
  size: number,
  col: string,
) {
  c.save()
  c.translate(x, y)
  c.scale(s, 1)
  c.transform(1, 0, -0.156, 1, 0, 0)
  c.font = '900 ' + size + 'px Arial'
  c.textAlign = 'center'
  c.scale(width / c.measureText(word).width, 1)
  c.fillStyle = col
  c.fillText(word, 0, 0)
  c.restore()
}
function badge(c: Ink, x: number, y: number, k: number, color: string) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  fill(
    c,
    'M-24 -11 L-16 -8 L-9 -11 L-2 -9 L0 -14 L2 -9 L9 -11 L16 -8 L24 -11 Q18 1 23 14 L14 11 L11 -4 L9 -3 L11 11 L4 10 L2 -4 L-2 -4 L-4 10 L-11 11 L-9 -3 L-11 -4 L-14 11 L-23 14 Q-17 1 -24 -11 Z',
    color,
  )
  c.restore()
}
// Flame islands are cut through the lacquer so they pick up the actual paint.
function maniacs(c: Ink) {
  const soot = '#101014',
    line = '#9f2614'
  fill(
    c,
    `M108 115 Q130 92 175 82 L163 91 Q191 81 244 82 Q270 83 293 72 Q278 81 275 86 Q322 88 357 71 Q341 83 324 88 L348 92 L358 85 L360 92 Q389 87 436 67 Q420 81 403 82 Q455 85 509 60 L492 74 Q520 63 548 64 Q565 64 578 60 L564 68 Q593 78 630 73 C619 79 598 80 596 80 C612 83 625 84 633 83 Q619 97 592 92 Q615 101 628 100 L614 104 Q626 112 631 115 Q612 113 593 104 L564 118 L540 173 L176 178 L120 151 L140 132 L110 135Z`,
    soot,
    line,
  )
  const holes = [
    'M240 96 C253 89 273 90 290 96 Q277 102 255 99 C273 110 317 98 327 105 C343 111 329 122 331 127 Q299 128 283 120 L306 123 Q317 119 316 110 C296 112 264 119 240 96Z',
    'M294 96 C310 86 325 98 350 98 Q393 99 420 86 L412 97 C391 101 343 105 294 96Z',
    'M432 91 Q454 81 484 88 Q472 104 433 102 L458 96 Q442 96 432 91Z',
    'M376 105 C392 100 439 113 470 107 Q459 115 433 114 L451 119 C425 114 410 125 398 125 Q389 118 392 107 L374 108Z',
    'M274 137 C297 117 316 145 365 130 Q396 125 425 137 Q456 119 480 133 L467 131 Q482 138 480 154 C457 154 427 149 420 142 C409 161 384 138 357 146 Q331 163 293 151 C302 147 304 144 313 144 Q300 134 274 137Z',
    'M244 145 Q266 128 290 146 Q273 162 244 145Z',
  ]
  for (const p of holes) {
    c.globalCompositeOperation = 'destination-out'
    fill(c, p, 'black')
    c.globalCompositeOperation = 'source-over'
    c.strokeStyle = line
    c.lineWidth = 0.47
    c.stroke(new Path2D(p))
  }
  // A metallic paint window for the team's four-pronged insignia.
  c.globalCompositeOperation = 'destination-out'
  fill(c, 'M314 103 Q352 105 397 104 L401 125 Q357 129 318 130Z', 'black')
  c.globalCompositeOperation = 'source-over'
  badge(c, 354, 115, 0.878, soot)
}
function inferno(c: Ink, s: number) {
  const carbon = '#100f16',
    thin = '#ffc178'
  const fire = c.createLinearGradient(100, 0, 590, 0)
  fire.addColorStop(0, '#e31a03')
  fire.addColorStop(0.36, '#ff5405')
  fire.addColorStop(0.58, '#ffcd48')
  fire.addColorStop(0.85, '#fa5f0a')
  fire.addColorStop(1, '#ff1600')
  fill(
    c,
    `M104 114 Q145 86 193 84 Q159 97 154 111 C205 95 243 94 299 77 Q282 95 264 98 C299 104 332 77 398 78 Q378 83 375 91 Q435 98 524 62 Q501 77 499 87 Q556 67 612 77 Q575 80 573 91 L585 122 L570 180 L161 175Z`,
    carbon,
    thin,
    0.94,
  )
  fill(
    c,
    `M114 119 C165 85 261 108 293 85 C280 98 267 102 242 106 C286 115 304 94 355 88 C328 94 316 108 309 114 Q342 91 434 98 C487 90 510 66 560 68 Q516 75 505 89 Q561 70 618 86 Q596 86 573 92 C613 91 602 110 621 116 Q575 109 570 93 Q509 95 447 118 C451 110 471 102 478 101 Q423 103 407 122 C411 115 420 108 425 105 Q344 100 295 136 Q303 117 314 112 Q287 129 227 125 L215 148 L171 151Z`,
    fire,
    thin,
    0.44,
  )
  fill(
    c,
    `M130 139 Q181 104 273 116 L229 122 L232 151 Q281 145 313 123 Q291 147 259 150 Q294 147 326 139 Q300 155 262 155 L227 172 L156 171Z`,
    fire,
  )
  fill(
    c,
    'M326 157 Q363 152 397 131 Q385 143 376 146 Q439 132 497 110 Q467 125 442 136 Q470 130 483 132 L509 152 Q469 131 416 150 Q424 143 433 140 Q377 159 326 157Z',
    fire,
    thin,
    0.46,
  )
  fill(c, 'M333 116 Q361 104 412 103 L394 119 L406 118 L398 132 L307 144Z', carbon)
  text(c, s, 'RIVITED', 356, 129, 79, 17, '#ffeed5')
  text(c, s, 'D R A G   D I V I S I O N', 350, 136, 65, 4.5, '#ff8c28')
  badge(c, 463, 87, 0.49, thin)
}
function glacier(c: Ink, s: number) {
  const deep = '#071b3b',
    mid = '#1251ad',
    blue = '#08c6ef',
    ice = '#9af4ff'
  fill(
    c,
    'M106 106 L220 92 L270 110 L359 105 L413 81 L477 75 L506 52 L614 59 L635 88 L520 128 L430 129 L389 160 L171 158Z',
    deep,
  )
  fill(c, 'M108 102 L224 96 L291 130 L348 139 L279 141 L161 116 L112 114Z', blue)
  fill(c, 'M210 103 L249 114 L288 137 L275 136Z', '#ffffff')
  fill(
    c,
    'M434 125 L504 64 L520 60 L456 118 L557 76 L600 76 L622 84 L504 123 L468 149 L400 150Z',
    mid,
  )
  fill(
    c,
    'M249 160 L282 142 L342 138 L464 67 L484 67 L360 146 L315 158ZM393 132 L520 66 L464 112Z',
    blue,
  )
  fill(
    c,
    'M253 155 L327 131 L338 134 L282 151ZM319 155 L359 148 L469 81 L384 149 L418 132 L382 156Z',
    ice,
  )
  fill(c, 'M409 135 L510 87 L475 113 L572 75 L622 80 L577 82 L481 134 L460 132 L477 117Z', blue)
  fill(c, 'M321 110 L354 84 L361 91 L375 80 L389 94 L423 76 L397 106Z', mid)
  fill(
    c,
    'M324 110 L354 84 L362 93 L374 80 L401 101 L367 102 L372 96 L365 94 L357 102 L351 94Z',
    ice,
  )
  fill(c, 'M296 103 L339 101 L334 141 L290 142Z', deep, '#ffffff', 0.95)
  text(c, s, '04', 315, 133, 32, 29, '#ffffff')
  text(c, s, 'T. KITANO', 317, 109, 32, 4.75, ice)
  text(c, s, 'GLACIER', 387, 121, 84, 18, deep)
  text(c, s, 'GLACIER', 386, 120, 84, 18, '#ffffff')
  text(c, s, 'I C E   R A L L Y', 377, 128, 64, 5.5, '#ffffff')
  badge(c, 451, 85, 0.51, deep)
}
export function createLivery() {
  const skins = new Map<string, T.Texture>()
  const materials = [1, -1].map(() => {
    const m = mat(0xffffff, 0.302, 0.292)
    m.alphaTest = 0.46
    return m
  })
  function setStyle(style: Style) {
    materials.forEach((m, i) => {
      const id = style === 'plain' ? style : style + i
      let pattern = skins.get(id)
      if (!pattern) {
        pattern = tex(3072, 704, (c) => {
          c.scale((3072 * 0.009) / 4.79, (704 * 0.009) / 1.08)
          c.translate(2.3 / 0.009 - 358, 1.18 / 0.009 - 176)
          c.lineJoin = 'round'
          const paint = { plain: maniacs, inferno, glacier }[style]
          paint(c, i === 0 ? 1 : -1)
        })
        skins.set(id, pattern)
      }
      m.name = 'Rivited • ' + style + ' • ' + (i === 0 ? 'left' : 'right')
      m.map = pattern
      m.needsUpdate = true
    })
  }
  return { materials, setStyle }
}
