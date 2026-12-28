import { label } from './surfaces'
import type { Style } from './car'

type Pen = CanvasRenderingContext2D
function lettering(
  p: Pen,
  str: string,
  x: number,
  y: number,
  w: number,
  h: number,
  ink: string,
  border?: string,
) {
  p.save()
  p.translate(x, y)
  p.font = '900 133px Arial,sans-serif'
  p.textAlign = 'center'
  p.scale(w / p.measureText(str).width, h / 93)
  if (border) {
    p.strokeStyle = border
    p.lineWidth = 14
    p.strokeText(str, 0, 0)
  }
  p.fillStyle = ink
  p.fillText(str, 0, 0)
  p.restore()
}
function fill(p: Pen, d: string, ink: string | CanvasGradient, edge?: string, w = 5) {
  const path = new Path2D(d)
  if (edge) {
    p.strokeStyle = edge
    p.lineWidth = w
    p.stroke(path)
  }
  p.fillStyle = ink
  p.fill(path)
}
function skull(p: Pen, color: string, edge: string) {
  p.save()
  for (const side of [-1, 1]) {
    p.save()
    p.scale(side, 1)
    fill(
      p,
      'M-13 26 L172 -69 C164 -113 224 -116 216 -76 C253 -79 265 -31 214 -31 L22 58 L-175 149 C-163 190 -212 207 -218 163 C-265 170 -252 122 -217 120 Z',
      color,
      edge,
      18,
    )
    p.restore()
  }
  fill(
    p,
    'M0 -174 C-123 -176 -173 -120 -171 -37 Q-173 5 -143 19 L-152 62 L-104 94 L-99 148 L-68 177 H68 L99 148 L104 94 L152 62 L143 19 Q173 5 171 -37 C173 -120 123 -176 0 -174Z',
    color,
    edge,
    24,
  )
  for (const side of [-1, 1]) {
    p.save()
    p.scale(side, 1)
    fill(
      p,
      'M13 -11 Q18 66 108 34 C133 20 136 -20 126 -60 Q96 -38 13 -11 M4 17 L32 74 L20 81 L3 69 Z M106 89 L140 62 L127 38 L120 63 L77 81 L97 87 L86 148 Z',
      edge,
    )
    fill(
      p,
      'M18 -126 C96 -126 126 -108 144 -65 L106 -97 Z M148 -16 L148 -63 L136 -44 Z',
      '#8d8b81',
    )
    fill(p, 'M-2 132 L87 126 L77 115 L0 121Z', edge)
    for (let k = 0; k < 4; k++) {
      const a = k * 22
      fill(p, 'M' + (a - 3) + ' 96 l4 67 4 -66Z', edge)
    }
    p.restore()
  }
  p.restore()
}
function normal(p: Pen) {
  const dark = '#170f12',
    cream = '#fff2d7',
    gold = '#ffcf7c'
  p.translate(512, 384)
  for (const s of [-1, 1]) {
    p.save()
    p.scale(s, 1)
    fill(
      p,
      'M0 -260L405 -332L201 -254L401 -285L175 -174L379 -184L225 -118L395 -94L333 241L395 103L344 338L156 293L96 311L38 302L0 324Z',
      dark,
    )
    fill(p, 'M384 -103L209 -67L357 -27L183 92L375 8L193 171L344 87L301 167Z', '#bc2322')
    fill(p, 'M65 -257L355 -296L176 -256L335 -270L70 -234Z', '#9d1515')
    p.restore()
  }
  p.save()
  p.translate(0, 73)
  p.scale(1.145, 1.145)
  skull(p, cream, dark)
  p.restore()
  p.save()
  p.translate(0, -169)
  const str = 'BONE SHAKER'
  for (let j = 0; j < str.length; j++) {
    const x = (j - 5) * 65
    p.save()
    p.translate(x, x * x * 0.00079)
    p.rotate(0.00121 * x)
    if (str[j] !== ' ') lettering(p, str[j], 0, 0, 62, 105 + (j % 2) * 7, gold, dark)
    p.restore()
  }
  p.restore()
  fill(
    p,
    'M-31 -171 Q13 -211 -3 -272 Q-5 -307 35 -351 Q11 -295 33 -274 Q51 -239 30 -209 L65 -240 Q59 -185 -8 -126 L-11 -175 L-45 -147 L-56 -201Z',
    '#f58b23',
    dark,
    8,
  )
  fill(p, 'M0 -179Q26 -235 8 -270Q58 -222 0 -179Z', cream)
  fill(
    p,
    'M-362 228L-252 230L-206 193Q0 254 219 193L248 208L357 174L318 238L374 245L238 276L215 265Q-2 308 -224 264L-320 292L-291 253Z',
    '#ec7c18',
    dark,
    14,
  )
  lettering(p, 'HOT WHEELS', 0, 266, 355, 42, dark)
}
function maniacs(p: Pen) {
  const orange = p.createLinearGradient(0, 340, 985, 220)
  orange.addColorStop(0, '#fff6bf')
  orange.addColorStop(0.24, '#ffb509')
  orange.addColorStop(0.61, '#ff5109')
  orange.addColorStop(1, '#ba0900')
  const curve =
    'M0 36 C162 190 262 3 425 114 C577 200 689 14 820 44 C657 78 691 171 513 163 C704 227 876 105 1024 209 C806 159 758 359 568 275 C783 427 771 300 1009 341 C844 376 819 475 688 424 C533 357 506 473 719 485 C851 495 941 430 1024 552 C825 447 834 682 595 590 C764 722 895 545 997 699 C835 600 794 797 581 692 C347 567 323 796 0 684Z'
  fill(p, curve, orange, '#8a2416', 18)
  fill(p, curve, orange, '#ffe576', 4)
  const black = '#151419'
  fill(
    p,
    'M0 161C213 193 231 77 435 191C269 146 283 331 0 204ZM0 341C197 383 273 275 366 298C288 336 309 490 0 395ZM0 647 C195 722 280 365 594 668C275 537 293 744 0 677Z',
    black,
  )
  p.save()
  p.translate(514, 347)
  p.rotate(-0.105)
  fill(
    p,
    'M-298 -203L-103 -132L0 -296L83 -125L292 -209L228 12L316 85L134 87L64 188L0 228L-143 94L-288 116L-215 38Z',
    black,
    '#ffdc91',
    12,
  )
  p.save()
  p.translate(0, -18)
  p.scale(0.85, 0.85)
  skull(p, '#e3b97a', black)
  p.restore()
  lettering(p, 'METAL MANIACS', 0, 225, 638, 74, '#fff6d6', black)
  p.restore()
}
function teku(p: Pen) {
  const blue = '#0763db',
    dark = '#071c43',
    orange = '#ff6600'
  fill(p, 'M0 73L550 166L0 149ZM0 237L402 272L126 323L0 299Z', orange)
  fill(
    p,
    'M0 651L819 105L510 407L1024 10L1024 195L758 398L1024 271L664 584L1024 442L1024 557L797 700L0 756Z',
    blue,
  )
  fill(p, 'M0 554L473 312L306 493L1024 145L718 418L1024 353L624 639L0 738Z', dark)
  fill(p, 'M0 689L950 246L734 418L1024 302L789 482L894 369L638 464L768 370L0 736Z', '#00cdff')
  fill(p, 'M0 760L1024 573L1024 619L685 669L1024 642L1024 674Z', orange)
  p.save()
  p.translate(409, 371)
  p.transform(1, 0, -0.24, 1, 0, 0)
  fill(p, 'M0 -259 L244 -136 L137 74 L0 216 L-143 77 L-244 -136Z', dark, '#fcffff', 26)
  for (let s of [-1, 1]) {
    p.save()
    p.scale(s, 1)
    fill(p, 'M15 -229L213 -129L186 -75L15 -149ZM67 -103L171 -53L151 -7L70 -40Z', '#fdfefa')
    p.restore()
  }
  fill(p, 'M0 -128 L53 -99 V24 L130 -9 L93 59 L0 173 L-93 59 L-130 -9 L-53 24 V-99Z', orange)
  lettering(p, 'TEKU', 30, 295, 424, 85, '#fff', dark)
  p.restore()
}
export function createGraphics() {
  const options = { plain: normal, maniacs, teku }
  return (Object.keys(options) as Style[]).map((key) => {
    const paint = label('Door art • ' + key, 1536, 1152, (p) => {
      p.scale(1.5, 1.5)
      options[key](p)
    })
    paint.metalness = 0.18
    paint.roughness = 0.28
    return { key, paint }
  })
}
