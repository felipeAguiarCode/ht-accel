/** One level of the density field the cars sample to shade their creases (vehicles/<id>/src/occlusion.ts). */
export interface Volume { width: number; slice: number; field: Uint8Array }

/** The same level with its empty air counted instead of stored: `runs` alternates empty and full lengths. */
export interface PackedVolume { width: number; slice: number; length: number; runs: Uint32Array; full: Uint8Array }

/** Empty cells inside a full stretch that are cheaper to store than to count. */
const GAP = 16

/**
 * R413: each car kept its field for the wheel sets nobody mounted yet, 9 MB a car, for as long as the page lived. Most
 * of it is empty air. Packed without loss, and opened again for the moment a new wheel set is shaded.
 */
export function packField(levels: readonly Volume[]): PackedVolume[] {
  return levels.map(({ width, slice, field }) => {
    const runs: number[] = []
    let size = 0
    for (let i = 0; i < field.length;) {
      const from = i
      while (i < field.length && !field[i]) i++
      const start = i
      let end = i
      while (i < field.length && i - end < GAP) if (field[i++]) end = i
      runs.push(start - from, end - start)
      size += end - start
      i = end
    }
    const full = new Uint8Array(size)
    for (let run = 0, at = 0, to = 0; run < runs.length; run += 2) {
      at += runs[run]
      full.set(field.subarray(at, at + runs[run + 1]), to)
      at += runs[run + 1]
      to += runs[run + 1]
    }
    return { width, slice, length: field.length, runs: Uint32Array.from(runs), full }
  })
}

export function openField(levels: readonly PackedVolume[]): Volume[] {
  return levels.map(({ width, slice, length, runs, full }) => {
    const field = new Uint8Array(length)
    for (let run = 0, at = 0, from = 0; run < runs.length; run += 2) {
      at += runs[run]
      field.set(full.subarray(from, from + runs[run + 1]), at)
      at += runs[run + 1]
      from += runs[run + 1]
    }
    return { width, slice, field }
  })
}
