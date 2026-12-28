import type { Atmosphere } from '../../render/atmosphere';
import { CIRCUIT } from '../../circuits';
import type { Chunk, Materials } from '../../world/common';
import { addOrangeDeck, orangeDeckMaterials } from './deck';
import type { MouldedUniforms } from './surface';

/** The toy track of one world: its materials, its deck chunk by chunk, and its lights through the day (R402). */
export function createOrangeTrack() {
  let uniforms: MouldedUniforms | undefined;
  return {
    materials(): Materials {
      const made = orangeDeckMaterials(CIRCUIT.id);
      uniforms = made.uniforms;
      return made.materials;
    },
    addDeck(chunk: Chunk, materials: Materials, step?: number): void {
      if (uniforms) addOrangeDeck(chunk, materials, uniforms.deckPieces.value.x, step);
    },
    setAtmosphere({ lamps }: Atmosphere): void {
      if (uniforms) uniforms.deckGlow.value = 1.05 + .75 * Math.min(1, lamps);
    },
    dispose(): void { uniforms?.deckLivery.value.dispose(); },
  };
}
