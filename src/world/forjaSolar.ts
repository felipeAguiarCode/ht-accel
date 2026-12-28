import { ROSSO_TRACK } from '../track';
import { FORJA_SOLAR } from '../tracks/forjaSolar';
import { createOrangeTrack } from '../procedural/orangeTrack/track';
import { addOrangeSupports, orangeSupportMaterials } from '../procedural/orangeTrack/supports';
import { addOrangeIslets } from '../procedural/orangeTrack/islets';
import { addOrangeGates } from '../procedural/orangeTrack/gates';
import { createTrackGates } from '../procedural/orangeTrack/trackGates';
import { createWater, raceCentre, setWaterAtmosphere, type WorldTheme } from './common';

const track = createOrangeTrack();

export const FORJA_SOLAR_THEME: WorldTheme = {
  generated: true,
  models: [], lamps: { spacing: 0, layout: 'none' }, kerbs: false,
  roadPaint: false, guardrails: false, reflectors: false, shoulderMaterial: 'orangeShoulder',
  toyTrack: true, raceGates: createTrackGates,
  materials: () => ({ ...track.materials(), ...orangeSupportMaterials() }),
  background(root) {
    const { length } = FORJA_SOLAR.profile;
    const sea = createWater(root, raceCentre(length), 0);
    addOrangeIslets(root, length);
    return {
      update(elapsed) { sea.uniforms.time.value = elapsed; },
      setAtmosphere(atmosphere, glitter) { setWaterAtmosphere(sea, atmosphere, glitter); track.setAtmosphere(atmosphere); },
      dispose() { track.dispose(); },
    };
  },
  chunk(chunk, materials) {
    track.addDeck(chunk, materials, ROSSO_TRACK.lapLength ? 2 : 3);
    addOrangeSupports(chunk, materials);
    addOrangeGates(chunk, materials, FORJA_SOLAR.profile.length);
  },
};
