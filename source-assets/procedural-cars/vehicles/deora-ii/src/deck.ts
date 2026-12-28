import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { V, PI, mix, patch, sweep, trace, mat, add, tex, type Finish } from './geometry'
import { group, hinge } from './surfaces'
import type { Style } from './car'

type Ink = CanvasRenderingContext2D
const LEVEL = 0.981
const STYLES: Style[] = ['plain', 'teku', 'sunset']
const NAMES = { plain: 'Highway 35', teku: 'Teku boards', sunset: 'Sunset boards' }
const NAME = 'Deora II • '

function block(
  root: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  a: number,
  b: number,
  c: number,
  r = 0,
) {
  const g = r ? new RoundedBoxGeometry(a, b, c, 1, r) : new T.BoxGeometry(a, b, c)
  return add(root, 'Deck trim', g, m, x, y, z)
}
function bolt(root: T.Group, m: T.Material, x: number, y: number, z: number, d = 0.015) {
  return add(root, 'Fastener', new T.CylinderGeometry(d * 0.5, d * 0.58, 0.005, 10), m, x, y, z)
}
function stamp(
  c: Ink,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  face = '900',
) {
  c.save()
  c.translate(x, y)
  c.textAlign = 'center'
  c.fillStyle = fill
  c.font = face + ' 140px Arial, sans-serif'
  c.scale(w / c.measureText(text).width, h / 100)
  c.fillText(text, 0, 49)
  c.restore()
}

function pinstripe(c: Ink, path: Path2D, color: string, w: number) {
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke(path)
}

function highway(c: Ink) {
  const shade = c.createLinearGradient(0, 0, 480, 0)
  shade.addColorStop(0, '#1a203c')
  shade.addColorStop(0.6, '#070914')
  shade.addColorStop(1, '#121629')
  c.fillStyle = shade
  c.fillRect(0, 0, 480, 1920)
  c.lineJoin = 'round'
  for (const end of [1, -1]) {
    c.save()
    c.translate(240, end > 0 ? 978 : 1032)
    c.scale(end, end)
    const flame = new Path2D(
      'M -149 118 C -223 255 -73 289 -118 385 Q -103 294 -178 351 Q -123 340 -151 468 C -169 568 -62 634 -87 732 C 14 632 -150 448 -76 440 C -18 434 -82 565 -32 579 Q -47 520 10 536 C 48 547 -46 578 36 840 C 19 689 119 534 56 415 C 20 321 123 337 102 436 Q 159 411 142 341 Q 99 234 157 109 L 162 0 L -154 0 Z',
    )
    pinstripe(c, flame, '#4998ff', 15)
    pinstripe(c, flame, '#ac1516', 8)
    const heat = c.createLinearGradient(0, 90, 0, 711)
    heat.addColorStop(0, '#ff5714')
    heat.addColorStop(0.37, '#ffb51d')
    heat.addColorStop(0.85, '#f12607')
    heat.addColorStop(1, '#a81500')
    c.fillStyle = heat
    c.fill(flame)
    c.fillStyle = '#ffde56'
    c.fill(
      new Path2D(
        'M-93 127 C-125 223 -136 226 -85 291 Q-47 232 -17 355 C 8 416 -67 494 -24 512 C -16 445 66 423 24 368 C-33 272 77 247 87 338 C64 267 163 223 86 127Z',
      ),
    )
    c.fillStyle = '#fff3b7'
    c.fill(new Path2D('M-69 123 Q-107 212 -31 235 Q0 216 8 291 Q79 233 39 112Z'))
    c.restore()
  }
  c.save()
  c.translate(240, 960)
  const plate = new Path2D(
    'M-163 -51 L-165 -130 L-91 -121 L0 -146 L91 -121 L165 -130 L163 -51 Q202 -8 169 91 Q139 153 0 188 Q-139 153 -169 91 Q-202 -8 -163 -51Z',
  )
  c.fillStyle = '#faf9ed'
  c.fill(plate)
  c.save()
  c.clip(plate)
  c.fillStyle = '#d5291a'
  c.fillRect(-202, -180, 404, 145)
  c.fillStyle = '#111530'
  c.fillRect(-201, -42, 402, 9)
  c.restore()
  pinstripe(c, plate, '#eef2d9', 26)
  pinstripe(c, plate, '#17141e', 19)
  pinstripe(c, plate, '#ece6d9', 6)
  stamp(c, 'HIGHWAY', 0, -82, 268, 56, '#fff')
  stamp(c, '35', 0, 49, 230, 132, '#12151e', 'italic 900')
  stamp(c, 'DEORA  II', 0, 139, 104, 16, '#b10b18')
  for (const s of [-1, 1]) {
    const star = new Path2D()
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 17 : 8
      star.lineTo(142 * s + r * Math.sin((k * PI) / 5), 38 - r * Math.cos((k * PI) / 5))
    }
    c.fillStyle = '#c82115'
    c.fill(star)
  }
  c.restore()
}

function teku(c: Ink) {
  c.fillStyle = '#fffbf5'
  c.fillRect(0, 0, 480, 1920)
  const stripe = (color: string, x: number, y: number, w: number, h: number, offset: number) => {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + w, y)
    c.lineTo(x + w + offset, y + h)
    c.lineTo(x + offset, y + h)
    c.fill()
  }
  for (const side of [1, -1]) {
    c.save()
    c.translate(240, 955)
    c.scale(side, side)
    stripe('#09367b', -232, -955, 65, 1900, 19)
    stripe('#fc7400', -159, -955, 8, 1900, 19)
    for (let i = 0; i < 4; i++) {
      const x = -245 + i * 38,
        y = 719 - i * 16
      stripe(['#0551cf', '#277eef', '#fc7400', '#071a43'][i], x, y, 33, -387, 259)
    }
    stripe('#0b398a', -295, 593, 143, -388, 244)
    stripe('#f98100', -229, 530, 10, -352, 225)
    c.restore()
  }
  c.save()
  c.translate(240, 950)
  c.rotate(-PI * 0.25)
  stamp(c, 'TEKU', -4, 3, 421, 124, '#f77b02', 'italic 900')
  stamp(c, 'TEKU', 0, -4, 406, 117, '#0957ba', 'italic 900')
  stamp(c, 'D E O R A   /   I I', 0, 83, 274, 21, '#101b3f', 'italic 900')
  c.restore()
}

// Long tapered pores and alternating strips of timber. Work in canvas coordinates
// so the same grain follows the long axis of the boards and of the tonneau.
function veneer(c: Ink, w: number, h: number, count: number) {
  let seed = 303553
  const sample = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < count; i++) {
    const edge = (i * w) / count
    c.fillStyle = ['#a55725', '#c3773a', '#a76229', '#c47a3d', '#b8682d'][i % 5]
    c.fillRect(edge, 0, w / count + 1, h)
    c.fillStyle = '#432513'
    c.fillRect(edge - 1, 0, 2, h)
    for (let k = 0; k < 133; k++) {
      const f = edge + (sample() * w) / count,
        y = h * (sample() * 1.5 - 0.45),
        length = (0.08 + sample() * 0.57) * h
      c.beginPath()
      c.moveTo(f, y)
      const stroke = (sample() - 0.5) * 8
      c.bezierCurveTo(f + stroke, y + length * 0.26, f - stroke, y + length * 0.69, f, y + length)
      c.lineWidth = 0.4 + sample() * 1.7
      c.strokeStyle = sample() < 0.6 ? 'rgba(75,33,14,.16)' : 'rgba(244,189,107,.22)'
      c.stroke()
    }
  }
}
function sunset(c: Ink) {
  veneer(c, 480, 1920, 7)
  for (const [w, colour] of [
    [166, '#482819'],
    [151, '#fff0b6'],
    [136, '#029697'],
    [90, '#fdefbe'],
    [72, '#eb5516'],
    [21, '#692d1f'],
  ] as const) {
    c.fillStyle = colour
    c.fillRect(240 - w / 2, 0, w, 1920)
  }
  c.save()
  c.translate(240, 869)
  for (const [r, color] of [
    [163, '#452c1d'],
    [156, '#fff1c5'],
    [145, '#073e47'],
  ] as const) {
    c.beginPath()
    c.arc(0, 0, r, 0, PI * 2)
    c.fillStyle = color
    c.fill()
  }
  for (let i = 0; i < 8; i++) {
    const y = -121 + i * 16
    const w = Math.sqrt(Math.max(0, 111 * 111 - (y + 31) ** 2))
    c.fillStyle = i < 3 ? '#ffe092' : i < 5 ? '#ff8d31' : '#fc531a'
    c.fillRect(-w, y, w * 2, 13)
  }
  for (let i = 0; i < 3; i++) {
    const y = 12 + i * 14
    c.beginPath()
    c.moveTo(-116, y)
    c.bezierCurveTo(-23, y + 28, 11, y - 30, 116, y)
    c.strokeStyle = i === 0 ? '#fff0c6' : '#3ec5bb'
    c.lineWidth = 8
    c.stroke()
  }
  stamp(c, 'SUNSET', 0, 74, 179, 34, '#ffeeb4', 'italic 900')
  stamp(c, 'S U R F   C O.', 0, 109, 114, 14, '#fff0cb')
  c.restore()
}

function boardFinish(style: Style) {
  const m = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.253,
    metalness: style === 'plain' ? 0.18 : 0.06,
    clearcoat: 0.78,
    clearcoatRoughness: 0.105,
    side: T.DoubleSide,
  })
  m.name = NAME + NAMES[style]
  m.map = tex(480, 1920, { plain: highway, teku, sunset }[style])
  return m
}

function makeFin(
  g: T.Group,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  scale: number,
  lean: number,
) {
  // A swept foil with an elliptical leading edge, narrow trailing edge and
  // slight outboard cant. Cross sections shrink continuously into the tip.
  const fn = (u: number, v: number) => {
    const h = Math.sin(v * PI * 0.5),
      a = u * PI * 2
    const chord = 0.153 * Math.sqrt(Math.max(0, 1 - h ** 1.56))
    const f = (1 - Math.cos(a)) * 0.5
    const pos = x + scale * (0.12 * h ** 1.7 + chord * (f - 0.5))
    const edge = scale * 0.012 * Math.sin(a) * (1.22 - 0.64 * f) * (1 - h) ** 0.37
    return V(pos, y + 0.136 * scale * h, z + scale * 0.136 * h * lean + edge)
  }
  const face = patch(g, 'Hydrofoil', m, 16, 14, fn)
  const normals = face.geometry.getAttribute('normal')
  for (let k = normals.count - 17; k < normals.count; k++) normals.setXYZ(k, 0, 1, 0)
  block(g, m, x, y + 0.003, z, 0.167 * scale, 0.014, 0.026 * scale, 0.006)
}

function shape(style: Style, u: number) {
  const sunset = style === 'sunset'
  const start = sunset ? -0.595 : -0.585
  const end = style === 'teku' ? 1.568 : 1.617
  const x = mix(start, end, u)
  // A moderate nose rocker with the wax side down, for transport.
  const y = 1.058 - (sunset ? 0.035 : 0.052) * (1 - u) ** 4 - 0.023 * u ** 4
  const rail = 4 * u * (1 - u)
  const thickness = 0.0255 * Math.max(0, rail) ** 0.365
  const width =
    (sunset ? 0.252 : style === 'teku' ? 0.227 : 0.24) *
    Math.max(0, rail) ** (sunset ? 0.376 : style === 'teku' ? 0.659 : 0.54)
  return { x, y, width, thickness }
}
function makeBoards(parent: T.Group, style: Style, f: Finish) {
  const pair = group(parent, 'Boards_' + style, true)
  const top = boardFinish(style)
  const fins =
    style === 'teku'
      ? mat(0x074cba, 0.35, 0.17)
      : style === 'sunset'
        ? mat(0x00867e, 0.22, 0.24)
        : mat(0xbfcddd, 0.822, 0.165)
  fins.name = NAME + style + ' fins'
  for (const side of [-1, 1]) {
    const board = group(pair, side === 1 ? 'Board_L' : 'Board_R')
    const offset = 0.312 * side
    function hull(u: number, v: number, upper: boolean) {
      const t = (1 - Math.cos(u * PI)) * 0.5
      const { x, y, width, thickness } = shape(style, t)
      const angle = (v - 0.5) * PI
      const depth = thickness * Math.max(0, Math.cos(angle)) ** 0.63
      return V(x, y + (upper ? depth : -depth), offset + width * Math.sin(angle))
    }
    for (const upper of [true, false]) {
      const m = upper || style !== 'plain' ? top : f.dark
      const shell = patch(
        board,
        upper ? 'Surfboard' : 'Wax side',
        m,
        70,
        16,
        (u, v) => hull(u, v, upper),
        upper,
      )
      const uv = shell.geometry.getAttribute('uv')
      const normals = shell.geometry.getAttribute('normal')
      for (let k = 0; k < uv.count; k++) {
        const u = uv.getX(k),
          v = uv.getY(k)
        uv.setXY(
          k,
          0.5 + (upper ? -0.5 : 0.5) * Math.sin((v - 0.5) * PI),
          0.5 + 0.5 * Math.cos(u * PI),
        )
        // Make all vertices sharing an end point use the same outward normal.
        if (u === 0 || u === 1) normals.setXYZ(k, 2 * u - 1, 0, 0)
      }
    }
    for (const edge of [0, 1]) {
      sweep(
        board,
        'Rounded rail',
        style === 'plain' ? f.chrome : style === 'teku' ? f.orange : f.accent,
        0.0046,
        (u) => hull(u, edge, true),
        64,
      )
      sweep(board, 'Pin line', fins, 0.0023, (u) => hull(u, edge ? 0.917 : 0.083, true), 60)
    }
    const foil = (u: number, dz: number, k: number) => {
      const p = shape(style, u)
      const root = p.y + p.thickness * Math.pow(1 - (dz / p.width) ** 2, 0.315)
      makeFin(board, fins, p.x, root - 0.009, offset + dz, k, dz * 0.98)
    }
    if (style === 'sunset') foil(0.846, 0, 1.25)
    else {
      for (const z of [-0.093, 0.093]) foil(0.823, z, style === 'teku' ? 0.84 : 0.935)
      if (style === 'teku') foil(0.89, 0, 0.988)
    }
    const p = shape(style, style === 'plain' ? 0.876 : 0.951)
    bolt(board, f.chrome, p.x, p.y + p.thickness, offset, 0.041)
    bolt(board, f.dark, p.x, p.y + p.thickness + 0.002, offset, 0.022)
  }
  return pair
}

// Polished induction plumbing and cast-aluminium boxes just below the rear arch.
function induction(root: T.Group, f: Finish) {
  const alloy = mat(0xb7bdc6, 0.71, 0.27)
  alloy.name = NAME + 'intake'
  const blue = mat(0x21389a, 0.12, 0.34)
  blue.name = NAME + 'induction leads'
  const x = 1.868
  block(root, f.dark, x, 1.001, 0, 0.461, 0.045, 1.208, 0.021)
  block(root, alloy, x + 0.046, 1.038, 0, 0.288, 0.077, 1.17, 0.03)
  block(root, f.carbon, x + 0.079, 1.077, 0, 0.188, 0.015, 0.662, 0.007)
  for (let i = 0; i < 8; i++) {
    const z = (i - 3.5) * 0.076
    block(root, alloy, x + 0.081, 1.084, z, 0.157, 0.011, 0.058, 0.004)
    for (const sign of [-1, 1]) bolt(root, f.chrome, x + 0.081 + sign * 0.058, 1.091, z, 0.012)
  }
  for (const s of [-1, 1]) {
    const z = s * 0.455
    block(root, alloy, x, 1.066, z, 0.343, 0.137, 0.242, 0.052)
    block(root, f.dark, x - 0.015, 1.127, z, 0.267, 0.009, 0.166, 0.004)
    block(root, alloy, x - 0.015, 1.132, z, 0.256, 0.009, 0.153, 0.004)
    for (let i = -2; i <= 2; i++) {
      block(root, f.chrome, x - 0.007, 1.137, z + i * 0.024, 0.212, 0.008, 0.006, 0.003)
    }
    trace(
      root,
      'Suction pipe',
      alloy,
      0.053,
      [
        V(x - 0.124, 1.029, z),
        V(x - 0.129, 1.111, z - s * 0.042),
        V(x - 0.078, 1.166, z - s * 0.134),
        V(x - 0.057, 1.17, s * 0.161),
      ],
      16,
      false,
      20,
    )
    for (const k of [0.186, 0.291]) {
      const band = add(
        root,
        'Coupling',
        new T.CylinderGeometry(0.057, 0.057, 0.024, 24),
        f.dark,
        x - 0.059,
        1.17,
        k * s,
      )
      band.rotation.x = PI / 2
    }
    for (let i = 0; i < 3; i++) {
      const lead = (t: number) =>
        V(
          x - 0.144 + 0.009 * i + 0.017 * Math.sin(t * PI),
          1.074 + i * 0.009 - 0.026 * t,
          s * (0.012 + t * 0.359),
        )
      sweep(root, 'Lead', blue, 0.0041, lead, 24)
      for (const p of [0, 0.6]) bolt(root, f.dark, lead(p).x, lead(p).y + 0.004, lead(p).z, 0.011)
    }
  }
  const tube = (z: number, length: number, r: number, m: T.Material) => {
    const mesh = add(
      root,
      'Billet plenum',
      new T.CylinderGeometry(r, r, length, 28),
      m,
      x - 0.057,
      1.17,
      z,
    )
    mesh.rotation.x = PI / 2
  }
  tube(0, 0.354, 0.052, f.dark)
  for (let i = -6; i <= 6; i++) tube(i * 0.026, 0.017, 0.061, f.chrome)
  tube(-0.167, 0.015, 0.065, alloy)
  tube(0.167, 0.015, 0.065, alloy)
}

function makeSurface(root: T.Group, f: Finish) {
  const deck = mat(0x282932, 0.051, 0.59)
  deck.name = NAME + 'deck'
  const pad = tex(64, 64, (c) => {
    c.fillStyle = '#dddddd'
    c.fillRect(0, 0, 64, 64)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++) {
        c.fillStyle = (i + j) % 2 === 0 ? '#9b9b9b' : '#bbbbbb'
        c.fillRect(i * 4, j * 4, 3, 3)
      }
  })
  pad.wrapS = pad.wrapT = T.RepeatWrapping
  pad.repeat.set(17, 32)
  let timber: T.Texture | undefined
  const plate = patch(
    root,
    'Tonneau skin',
    deck,
    74,
    38,
    (u, v) => V(mix(-0.68, 2.17, u), LEVEL, mix(-0.68, 0.68, v)),
    true,
  )
  const uv = plate.geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i))
  block(root, f.dark, 0.745, LEVEL - 0.015, 0, 2.85, 0.029, 1.36, 0.013)
  block(root, f.carbon, 0.745, LEVEL - 0.031, 0, 2.76, 0.007, 1.235, 0.003)
  for (const s of [-1, 1]) {
    block(root, f.chrome, 0.745, LEVEL - 0.001, s * 0.67, 2.834, 0.01, 0.01, 0.004)
    block(root, f.dark, 0.745, LEVEL - 0.002, s * 0.657, 2.826, 0.011, 0.012, 0.005)
    for (const x of [-0.564, 0.18, 0.9, 1.58, 2.084]) {
      bolt(root, f.chrome, x, LEVEL, s * 0.637)
      bolt(root, f.dark, x, LEVEL + 0.0025, s * 0.637, 0.006)
    }
    for (const x of [-0.149, 1.044]) {
      const z = 0.312 * s
      block(root, f.dark, x, LEVEL + 0.012, z, 0.078, 0.025, 0.41, 0.011)
      block(root, f.chrome, x, LEVEL + 0.024, z, 0.062, 0.011, 0.41, 0.005)
      block(root, f.seal, x, LEVEL + 0.038, z, 0.058, 0.026, 0.322, 0.011)
      for (const sign of [-1, 1]) {
        bolt(root, f.dark, x, LEVEL + 0.031, z + 0.18 * sign, 0.023)
        bolt(root, f.chrome, x, LEVEL + 0.034, z + 0.18 * sign, 0.012)
      }
    }
  }
  for (const x of [-0.54, 0.113, 0.738, 1.418, 2.02]) {
    block(root, f.dark, x, LEVEL - 0.034, 0, 0.047, 0.008, 1.249, 0.004)
    for (const s of [-1, 1]) bolt(root, f.chrome, x, LEVEL - 0.035, s * 0.569)
  }
  for (const s of [-1, 1]) {
    block(root, f.dark, 0.742, LEVEL - 0.036, s * 0.485, 2.67, 0.012, 0.045, 0.003)
    block(root, f.chrome, 0.742, LEVEL - 0.043, s * 0.485, 2.64, 0.004, 0.009, 0.001)
  }
  return (style: Style) => {
    const wood = style === 'sunset',
      sport = style === 'teku'
    if (wood && !timber) timber = tex(672, 1392, (c) => veneer(c, 672, 1392, 14))
    deck.map = wood ? timber! : pad
    deck.color.setHex(wood ? 0xeee1d5 : sport ? 0xf58206 : 0x303038)
    deck.roughness = wood ? 0.318 : sport ? 0.38 : 0.632
    deck.needsUpdate = true
  }
}

export function createDeck(body: T.Group, car: T.Group, f: Finish) {
  const { axis, skin } = hinge(car, 'Tonneau', 2.17, LEVEL)
  const setSurface = makeSurface(skin, f)
  induction(skin, f)
  const boards = group(skin, 'Surfboards', true)
  const sets = STYLES.map((style) => makeBoards(boards, style, f))
  for (const s of [-1, 1]) {
    block(body, f.dark, 0.745, 0.951, s * 0.673, 2.85, 0.015, 0.014)
    block(body, f.seal, 2.142, 0.953, s * 0.471, 0.056, 0.018, 0.107, 0.007)
  }
  function setStyle(style: Style) {
    sets.forEach((set, i) => {
      set.visible = STYLES[i] === style
    })
    setSurface(style)
  }
  setStyle('plain')
  return {
    setStyle,
    openEngine(t: number) {
      axis.rotation.z = -0.83 * t
    },
    setBoards(visible: boolean) {
      boards.visible = visible
    },
  }
}
