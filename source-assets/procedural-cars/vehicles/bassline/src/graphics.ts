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
const orange = '#ff7613',
  blue = '#1450bb',
  navy = '#0b1b41',
  white = '#fbfbff',
  cyan = '#0ffaff',
  pink = '#ff1882'
function teku(c: Ink, x: number, y: number, w: number, h: number, ink: string, edge: string) {
  c.save()
  c.translate(x, y)
  c.scale(w / 387, h / 86)
  c.transform(1, 0, -0.23, 1, -181, -43)
  c.lineJoin = 'miter'
  const a =
    'M0 9 L100 9 L100 24 L69 24 L69 77 L38 77 L38 24 L0 24 Z M108 9 H194 V24 H137 V35 H178 V48 H137 V61 H194 L207 77 H108 Z M201 9 H231 V38 L268 9 H304 L255 44 L312 77 H265 L231 52 V77 H201 Z M302 9 H329 V58 H361 V9 H387 V64 L372 77 H324 L302 64 Z'
  c.strokeStyle = white
  c.lineWidth = 9
  c.stroke(new Path2D(a))
  fill(c, a, ink, edge, 3.7)
  c.fillStyle = edge
  c.fillRect(-12, -2, 403, 4)
  c.restore()
}
function crest(c: Ink, x: number, y: number, w: number, h: number, main: string, shade: string) {
  c.save()
  c.translate(x, y)
  c.scale(w / 512, h / 352)
  c.translate(-256, -176)
  const ring =
    'M460 88 C395 38 321 23 246 38 C148 50 74 117 82 191 C91 264 176 304 262 295 C350 285 432 244 482 169 C444 269 332 330 212 321 C111 311 14 264 17 179 C19 93 135 16 257 14 C347 8 421 42 460 88 Z'
  const glyph =
    'M142 96 Q238 41 375 72 L408 96 Z M135 111 L416 108 L431 138 L287 138 Q238 220 174 249 Q123 228 119 174 L164 174 L180 204 L245 139 L123 142 Z M198 259 Q316 282 386 202 L340 202 L306 236 L262 231 L327 149 L439 149 Q436 206 388 236 Q308 289 198 259 Z'
  c.lineJoin = 'round'
  for (const p of [ring, glyph]) {
    c.save()
    c.translate(-7, 6)
    fill(c, p, shade, white, 6)
    c.restore()
    fill(c, p, main, white, 2.15)
  }
  c.restore()
}
function livery(c: Ink, s: number) {
  // Coordinates in the side plane. x = −1.2 to +1.2 m, y = 1.1 to .1 m.
  fill(
    c,
    'M127 372 L170 268 L242 168 L409 98 L325 92 L471 46 L798 23 L1106 74 L962 149 L875 131 L722 84 L514 78 L353 148 L280 238 L347 269 L550 144 L591 144 L522 171 L435 277 L326 339 L274 308 L211 355Z',
    orange,
    white,
    6,
  )
  fill(c, 'M119 236 L255 97 L362 78 L257 75 L419 47 L250 116Z', orange, white, 4)
  fill(
    c,
    'M345 311 L438 280 L568 184 L627 96 L777 145 L949 197 L1077 234 L1056 293 L888 242 L729 185 L585 250 L517 303Z',
    orange,
    white,
    6,
  )
  fill(c, 'M547 258 L699 213 L872 256 L1132 320 L1081 358 L758 278 L683 251Z', blue, white, 6)
  fill(
    c,
    'M386 344 L640 317 L775 264 L966 310 L1129 376 L1093 410 L812 328 L682 323 L562 349Z',
    orange,
    white,
    6,
  )
  fill(
    c,
    'M336 373 L611 351 L758 316 L800 356 L1021 427 L712 407 L570 379 L416 407 L350 398Z',
    blue,
    white,
    4,
  )
  fill(c, 'M112 346 L285 316 L342 352 L162 421Z', white)
  c.save()
  c.translate(287, 226)
  c.scale(0.85 * s, 0.88)
  c.translate(-202, -217)
  fill(c, 'M88 157 H321 L290 391 H82 Z', white)
  teku(c, 202, 198, 185, 54, blue, orange)
  for (const [i, word] of ['STI', 'CLONE', 'STORM'].entries()) {
    const y = 257 + 52 * i
    fill(c, 'M104 ' + (y - 34) + ' l179 -6 l-9 7 l-168 6Z', orange)
    text(c, 1, word, 192, y, 149, 34, blue)
    fill(c, 'M120 ' + (y + 5) + ' h151 l-6 3 h-150Z', orange)
  }
  c.restore()
}
function nightlife(c: Ink, s: number) {
  const fade = c.createLinearGradient(0, 0, 1090, 0)
  fade.addColorStop(0, '#032050')
  fade.addColorStop(0.4, '#180c42')
  fade.addColorStop(0.86, '#311a74')
  fade.addColorStop(1, '#521b86')
  fill(
    c,
    'M-238 293 L217 161 L423 87 L571 116 L922 43 L1402 75 L1788 137 L1562 210 L1118 211 L1002 335 L547 428 L-12 450Z',
    fade,
    pink,
    6,
  )
  fill(
    c,
    'M-316 210 L25 151 L240 151 L506 81 L671 120 L970 52 L724 154 L500 111 L300 149 L236 179 L4 211Z',
    cyan,
  )
  fill(
    c,
    'M-122 303 L98 198 L154 203 L-143 355ZM-40 402 L271 296 L704 334 L1057 158 L1614 136 L1255 211 L786 378 L424 344 L15 454Z',
    pink,
  )
  fill(c, 'M12 461 L418 355 L731 397 L1088 244 L912 351 L760 412 L430 379 L300 392Z', cyan)
  for (let i = 0; i < 37; i++) {
    const x = 448 + i * 15.4,
      k = 1 + Math.floor(5 + 2.7 * Math.sin(i * 0.56) + 2.1 * Math.sin(i * 1.41))
    for (let j = 0; j < k; j++) {
      c.fillStyle = j < 3 ? cyan : j < 6 ? '#8978ff' : pink
      c.fillRect(x, 302 - i * 2.5 - j * 13, 10, 9.5)
    }
  }
  text(c, s, 'PULSE', 316, 272, 241, 81, pink)
  text(c, s, 'PULSE', 312, 265, 241, 81, white)
  text(c, s, 'S O U N D    S Y S T E M', 311, 303, 213, 19, cyan)
}
function race(c: Ink, s: number) {
  fill(
    c,
    'M-499 114 L-64 151 L475 63 L767 26 L383 287 L1027 93 L1762 64 L1215 301 L568 380 L269 354 L-249 468Z',
    navy,
  )
  fill(
    c,
    'M-507 91 L-61 123 L241 84 L-100 160Z M-99 431 L202 313 L449 320 L885 103 L1376 65 L938 146 L570 367 L245 343Z',
    white,
  )
  fill(c, 'M292 451 L771 239 L1086 151 L818 289 L1277 266 L692 430Z', navy)
  fill(c, 'M584 314 L945 169 L1243 103 L958 197 L868 206Z M644 420 L1065 291 L847 388Z', '#1092ff')
  fill(c, 'M197 155 L438 106 L401 330 L168 347Z', white)
  text(c, s, '09', 298, 295, 183, 153, navy)
  text(c, s, 'S. TAKAMOTO', 312, 182, 171, 20, blue)
  c.save()
  c.translate(571, 0)
  c.scale(s, 1)
  c.translate(-571, 0)
  teku(c, 571, 214, 255, 78, navy, white)
  c.restore()
  text(c, s, 'A P E X', 573, 270, 235, 44, orange)
  text(c, s, 'TOURING   DIVISION', 387, 391, 298, 22, white)
}
function vinyl(name: string) {
  const m = mat(0xffffff, 0.245, 0.249)
  m.name = name
  m.alphaTest = 0.415
  return m
}
export function createLivery() {
  const cache = new Map<string, T.Texture>()
  const materials = [vinyl('Port'), vinyl('Starboard')]
  const setStyle = (style: Style) => {
    materials.forEach((m, i) => {
      const id = style + (i ? ' • right' : ' • left')
      let map = cache.get(id)
      if (!map) {
        map = tex(3584, 832, (c) => {
          c.scale(3584 / 2280, 832 / 532)
          c.translate(502.5, 35)
          c.lineJoin = 'round'
          const paint = { plain: livery, pulse: nightlife, apex: race }[style]
          paint(c, i ? -1 : 1)
        })
        cache.set(id, map)
      }
      m.map = map
      m.name = 'Bassline • ' + id
      m.needsUpdate = true
    })
  }
  return { materials, setStyle }
}
function graphic(name: string, w: number, h: number, draw: (c: Ink, style: Style) => void) {
  const material = vinyl(name),
    cache = new Map<Style, T.Texture>()
  return {
    material,
    setStyle(style: Style) {
      if (!cache.has(style))
        cache.set(
          style,
          tex(w, h, (c) => draw(c, style)),
        )
      material.map = cache.get(style)!
      material.needsUpdate = true
    },
  }
}
export function createHoodArt() {
  return graphic('Bassline • hood graphic', 1536, 1344, (c, style) => {
    if (style === 'plain') {
      crest(c, 768, 512, 1210, 846, orange, blue)
      teku(c, 769, 1104, 1011, 218, blue, orange)
    } else if (style === 'pulse') {
      const g = c.createLinearGradient(768, 166, 768, 1079)
      g.addColorStop(0, cyan)
      g.addColorStop(0.7, '#ad58fa')
      g.addColorStop(1, pink)
      c.fillStyle = g
      c.beginPath()
      c.arc(768, 603, 466, 0, Math.PI * 2)
      c.fill()
      for (let i = 0; i < 11; i++) c.clearRect(120, 495 + i * 52, 1312, 8 + 2.6 * i)
      crest(c, 768, 592, 876, 613, navy, pink)
      text(c, 1, 'P U L S E', 768, 1233, 1051, 145, white)
    } else {
      fill(c, 'M315 0 H1124 L1284 1344 H164Z', navy)
      fill(c, 'M226 0 H268 L112 1344 H29Z M1174 0 H1233 L1475 1344 H1357Z', white)
      text(c, 1, '09', 768, 789, 782, 679, white)
      teku(c, 776, 1076, 928, 211, white, orange)
    }
  })
}
export function createRoofArt() {
  return graphic('Bassline • roof ribbons', 512, 384, (c, style) => {
    const a = style === 'plain' ? blue : style === 'pulse' ? cyan : navy,
      b = style === 'plain' ? orange : style === 'pulse' ? pink : white
    c.fillStyle = a
    c.fillRect(0, 119, 512, 27)
    c.fillStyle = b
    c.fillRect(0, 83, 512, 29)
    if (style !== 'plain') {
      c.fillStyle = a
      c.fillRect(0, 68, 512, 9)
    }
  })
}
