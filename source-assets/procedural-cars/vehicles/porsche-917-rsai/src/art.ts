import { mat, tex } from './geometry'

type CTX = CanvasRenderingContext2D
const black = '#0b0b10',
  ivory = '#fffdf6',
  yellow = '#ffdb35',
  blue = '#172856'

function cut(c: CTX, color: string, path: string) {
  c.fillStyle = color
  c.fill(new Path2D(path), 'evenodd')
}
function oval(c: CTX, color: string, x: number, y: number, rx: number, ry = rx) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
  c.fillStyle = color
  c.fill()
}
function letter(
  c: CTX,
  color: string,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  font = 'bold 100px sans-serif',
) {
  c.save()
  c.font = font
  const m = c.measureText(label)
  c.translate(x, y + h)
  c.scale(w / m.width, h / (m.actualBoundingBoxAscent || 70))
  c.fillStyle = color
  c.fillText(label, 0, 0)
  c.restore()
}

function decal(name: string, w: number, h: number, paper: string | null, draw: (c: CTX) => void) {
  const material = mat(0xffffff, 0.055, 0.365)
  material.name = name
  material.map = tex(w, h, (c) => {
    if (paper) {
      c.fillStyle = paper
      c.fillRect(0, 0, w, h)
    }
    draw(c)
  })
  material.map.name = name
  if (!paper) material.alphaTest = 0.42
  return material
}

function raceNumber(c: CTX, number: string) {
  c.scale(1.024, 1.024)
  oval(c, ivory, 500, 500, 498)
  const glyphs: Record<string, string> = {
    '0': 'M169 0 Q335 0 335 169 V502 Q335 674 169 674 Q0 674 0 502 V169 Q0 0 169 0Z M169 90 Q98 90 98 172 V502 Q98 585 169 585 Q237 585 237 502 V172 Q237 90 169 90Z',
    '2': 'M6 191 Q6 0 169 0 Q337 0 337 165 Q337 251 266 343 L103 573 H340 V666H1V585 L190 311 Q241 237 241 160 Q241 90 169 90 Q95 90 95 191Z',
    '3': 'M0 149 Q19 0 168 0 Q329 0 329 163 Q329 275 260 318 Q347 351 347 485 Q347 675 167 675 Q24 675 0 521L95 496 Q106 581 169 581 Q244 581 244 473 Q244 365 165 365 H120V279H165 Q232 279 232 165 Q232 89 164 89 Q112 89 91 175Z',
  }
  c.save()
  c.translate(500, 163)
  c.scale(number.length === 1 ? 1.24 : 0.93, 1)
  c.translate(number.length === 1 ? -171 : -363, 0)
  for (const n of number) {
    cut(c, black, glyphs[n])
    c.translate(385, 0)
  }
  c.restore()
}

function gulf(c: CTX) {
  c.scale(2, 2)
  oval(c, '#09274e', 250, 250, 249)
  oval(c, ivory, 250, 250, 236)
  oval(c, '#ff6507', 250, 250, 221)
  cut(c, '#0a2856', 'M2 181 Q250 116 498 181 L498 319 Q250 384 2 319Z')
  cut(c, ivory, 'M12 191 Q250 126 488 191V309 Q250 374 12 309Z')
  letter(c, '#09274e', 'Gulf', 77, 161, 347, 168, '900 100px Arial')
}
function racing(c: CTX) {
  for (const [i, color] of [
    '#12284f',
    '#4ba9d4',
    '#f5f5f3',
    '#dc001a',
    '#f5f5f3',
    '#4ba9d4',
    '#12284f',
  ].entries()) {
    c.fillStyle = color
    c.fillRect(0, 18 + i * 31, 1100, 32)
  }
  oval(c, '#f3f3ee', 550, 128, 124)
  oval(c, '#df0b19', 550, 128, 116)
  c.fillStyle = ivory
  c.fillRect(190, 64, 720, 128)
  c.fillStyle = black
  c.fillRect(200, 72, 700, 112)
  letter(c, ivory, 'M A R T I N I', 231, 87, 636, 81)
}
// Hand-lettered wide racing script. Each character has a 131 by 100 design box.
function porsche(c: CTX) {
  c.scale(c.canvas.width / 1001, c.canvas.height / 100)
  for (const glyph of [
    'M0 0 H115 Q131 0 131 16 V47 Q131 61 115 61 H16 V100 H0 Z M16 22 V39 H114 V22 Z',
    'M16 0 H115 Q131 0 131 17 V83 Q131 100 115 100 H16 Q0 100 0 83 V17 Q0 0 16 0 Z M17 22 V78 H114 V22 Z',
    'M0 0 H115 Q131 0 131 17 V44 Q131 59 119 60 L133 100 H114 L100 61 H16 V100 H0 Z M16 22 V39 H114 V22 Z',
    'M131 0 V22 H17 V39 H116 Q131 39 131 54 V85 Q131 100 116 100 H0 V78 H114 V61 H15 Q0 61 0 46 V15 Q0 0 15 0 Z',
    'M131 0 V22 H17 V78 H131 V100 H16 Q0 100 0 83 V17 Q0 0 16 0 Z',
    'M0 0 H17 V39 H114 V0 H131 V100 H114 V61 H17 V100 H0 Z',
    'M0 0 H131 V22 H17 V39 H131 V61 H17 V78 H131 V100 H0 Z',
  ]) {
    cut(c, ivory, glyph)
    c.translate(145, 0)
  }
}

function crest(c: CTX) {
  c.scale(2, 2)
  const gold = '#efb748'
  const shield = new Path2D('M3 12 Q80 -8 157 12 L154 106 Q154 172 80 198 Q6 172 6 106 Z')
  c.fillStyle = gold
  c.strokeStyle = black
  c.lineWidth = 4
  c.fill(shield)
  c.stroke(shield)
  c.clip(shield)
  letter(c, black, 'PORSCHE', 15, 14, 130, 16)
  for (const [x, y] of [
    [80, 37],
    [3, 111],
  ]) {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#b01c18' : black
      c.fillRect(x, y + i * 19, 77, 18)
    }
  }
  c.stroke(new Path2D('M4 36 H156 M5 111 H155 M80 36 V198'))
  c.lineWidth = 3
  for (const [x, y, w] of [
    [12, 59, 1],
    [12, 81, 0.9],
    [13, 102, 0.8],
    [94, 132, 1],
    [93, 152, 0.82],
    [86, 172, 0.6],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(w, 0.9)
    c.stroke(
      new Path2D(
        'M0 0 Q22 -10 47 0 M9 -2 Q8 -12 14 -17 M21 -4 Q19 -12 27 -18 M33 -4 Q33 -11 41 -15',
      ),
    )
    c.restore()
  }
  const center = new Path2D('M49 73 H111 V119 Q111 137 80 148 Q49 137 49 119 Z')
  c.fillStyle = gold
  c.fill(center)
  c.stroke(center)
  letter(c, black, 'STUTTGART', 53, 78, 54, 6)
  cut(
    c,
    black,
    `M68 92 L73 91 L75 86 Q89 92 87 102
    L92 109 C103 111 97 91 105 96 Q108 102 104 108
    Q101 113 96 112 L98 118 L92 126 L96 136 H92 L86 126 L89 121
    L85 121 L80 129 L72 129 L68 135 L68 126 L76 125 L78 115 L74 108
    L63 111 L59 118 L57 109 L69 103 L61 103 L57 97 L61 97 L64 100 L74 99 L76 94
    L66 97 L64 94 Z`,
  )
}

function lemans(c: CTX) {
  c.scale(2, 2)
  c.fillStyle = ivory
  c.fillRect(0, 0, 192, 100)
  c.fillStyle = yellow
  c.fillRect(0, 31, 132, 58)
  letter(c, '#bc1918', '24', 5, 5, 46, 22, 'italic 100px serif')
  letter(c, blue, 'HEURES DU MANS', 59, 9, 127, 14)
  letter(c, black, '1970', 140, 41, 43, 15)
  oval(c, blue, 161, 75, 17, 10)
  letter(c, ivory, 'ACO', 148, 71, 26, 8)
  letter(c, black, 'AUTOMOBILE CLUB DE L’OUEST', 6, 92, 120, 6)
  c.fillStyle = '#0071a9'
  c.fillRect(210, 6, 70, 73)
  letter(c, ivory, 'BILSTEIN', 212, 36, 57, 12)
  oval(c, yellow, 307, 43, 36)
  oval(c, black, 285, 42, 11, 26)
  c.fillStyle = ivory
  for (let i = 0; i < 7; i++) c.fillRect(277, 23 + i * 5, 16, 3)
  letter(c, black, 'GAS', 300, 27, 24, 7)
  letter(c, black, 'DRUCK', 300, 37, 36, 7)
  letter(c, black, 'DÄMPFER', 295, 56, 40, 6)
}

export function createArt() {
  return {
    gulf: decal('Gulf 20', 1024, 1024, null, (c) => raceNumber(c, '20')),
    hippie: decal('Hippie 3', 1024, 1024, null, (c) => raceNumber(c, '3')),
    oil: decal('Gulf', 1000, 1000, null, gulf),
    racing: decal('Martini', 1100, 256, null, racing),
    porsche: decal('porsche', 1200, 120, null, porsche),
    crest: decal('crest', 320, 400, null, crest),
    lemans: decal('lemans', 690, 200, null, lemans),
  }
}
