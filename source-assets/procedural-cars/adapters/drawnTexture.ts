import type { CanvasTexture } from 'three'

/** Pixels from which a canvas is worth giving back. */
export const RELEASE_FROM = 128 * 128
/** A texture still not on the card after this (ms) belongs to a skin the car is not wearing. */
export const RELEASE_AFTER = 5000

type Draw = (context: CanvasRenderingContext2D) => void
const repainted = new WeakMap<CanvasTexture, (paint: () => void) => () => void>()

/**
 * R413: a texture drawn once by the car gives its canvas back when it reaches the graphics card. The browser kept
 * every one of them (641 MB for the twelve cars) for nothing: only the copy on the card is drawn.
 *
 * - A texture drawn again after it was made (a gauge, a screen, a number that follows the skin) has `version` above 1
 *   and keeps its canvas: the car goes on drawing on it. Unless it is `repaintedTexture`.
 * - The skins the car is not wearing are drawn with it too and never reach the card: released a moment later.
 * - Whoever asks for the image of one already given back gets it all the same: the very canvas if the car still holds
 *   it, else a new one, drawn by the same function. three.js asks when the texture was disposed and is used again, or
 *   when the graphics card was lost and came back.
 */
export function drawnTexture(texture: CanvasTexture, draw: Draw): CanvasTexture {
  const { source } = texture
  let image: unknown = source.data
  const { width, height } = image as HTMLCanvasElement
  if (width * height < RELEASE_FROM || typeof WeakRef === 'undefined') return texture
  let released: { deref(): HTMLCanvasElement | undefined } | undefined
  let paint: (() => void) | undefined

  const release = () => {
    if (released || !(image instanceof HTMLCanvasElement) || (texture.version !== 1 && !paint)) return
    const canvas = image
    if (paint) {
      // The livery may hold its context, and the canvas with it: its pixels go anyway.
      canvas.width = canvas.height = 0
      released = { deref: () => canvas }
    } else released = new WeakRef(canvas)
    image = undefined
  }
  /** A canvas of the right size in its place, blank if the old one is gone. */
  const open = (): boolean => {
    let canvas = released!.deref()
    const blank = !canvas || !!paint
    if (blank) {
      canvas ??= document.createElement('canvas')
      canvas.width = width
      canvas.height = height
    }
    released = undefined
    image = canvas
    setTimeout(release, RELEASE_AFTER)
    return blank
  }
  Object.defineProperty(source, 'data', {
    configurable: true, enumerable: true,
    get() {
      if (!released || !open()) return image
      if (paint) {
        // It tells three.js there is something new to send: here it is the same picture.
        const { version } = texture, sent = source.version
        paint()
        texture.version = version
        source.version = sent
      } else draw((image as HTMLCanvasElement).getContext('2d')!)
      return image
    },
    // The car put another image in its place: that one is the car's.
    set(next: unknown) { released = undefined; image = next; if (!paint) texture.onUpdate = null },
  })
  // For the memory meter: looking at the image would draw it again.
  Object.defineProperty(source, 'released', { get: () => !!released })
  texture.onUpdate = release
  // A skin nobody picked never gets there.
  setTimeout(release, RELEASE_AFTER)
  repainted.set(texture, whole => {
    paint = whole
    return () => {
      if (released) open()
      whole()
    }
  })
  return texture
}

/**
 * A texture the car paints over from edge to edge, always with this function (the 3072-pixel liveries of two cars, 36 MB
 * each car): released as well, and painted again when somebody asks. Returns the function the car must paint it with.
 */
export function repaintedTexture(texture: CanvasTexture, paint: () => void): () => void {
  return repainted.get(texture)?.(paint) ?? paint
}
