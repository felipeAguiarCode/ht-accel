const coveredCircuits = new Set(['forja-solar', 'reino-vulcao', 'reino-selva', 'reino-nuvens', 'reino-gelo', 'anel-ambar', 'pico-cobalto', 'volta-da-caldera']);
const variationCount = 4;
const choices = new Map<string, { remaining: number[]; previous: number }>();

/** Shuffle once per cycle and avoid repeating a photo across the cycle boundary. */
export function loadingPhoto(circuit: string, fallback: string): string {
  if (!coveredCircuits.has(circuit)) return fallback;
  let gallery = choices.get(circuit);
  if (!gallery) {
    gallery = { remaining: [], previous: -1 };
    choices.set(circuit, gallery);
  }
  if (!gallery.remaining.length) {
    gallery.remaining = Array.from({ length: variationCount }, (_, index) => index);
    const first = gallery.remaining.splice(gallery.previous < 0 ? 0 : gallery.previous, 1)[0];
    gallery.remaining.unshift(first);
  }
  const firstInCycle = gallery.remaining.length === variationCount && gallery.previous >= 0 ? 1 : 0;
  const index = firstInCycle + Math.floor(Math.random() * (gallery.remaining.length - firstInCycle));
  gallery.previous = gallery.remaining.splice(index, 1)[0];
  return `assets/ui/loading/${circuit}-${gallery.previous + 1}.webp`;
}
