import { createOrangeTrack } from '../procedural/orangeTrack/track';
import { createTrackGates } from '../procedural/orangeTrack/trackGates';
import type { WorldTheme } from './common';

/** What the three kingdoms of R403 share: the moulded track, its gates, and nothing of a road of asphalt. */
export function kingdomTheme(build: (track: ReturnType<typeof createOrangeTrack>) => Pick<WorldTheme, 'materials' | 'background' | 'chunk'>): WorldTheme {
  const track = createOrangeTrack();
  return {
    generated: true, models: [], kerbs: false, lamps: { spacing: 0, layout: 'none' },
    roadPaint: false, guardrails: false, reflectors: false, shoulderMaterial: 'orangeShoulder',
    toyTrack: true, raceGates: createTrackGates,
    ...build(track),
  };
}
