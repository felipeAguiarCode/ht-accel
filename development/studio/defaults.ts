import { CARS, getGearLimit } from '../../src/game';
import { CIRCUITS } from '../../src/circuits';
import { THEMES } from '../../src/world';
import { proceduralSceneryIds } from '../../src/procedural/sceneryRecipes';
import { vegetationSpecies } from '../../src/procedural/vegetation';
import { getHandling } from '../../src/physics/handling';
import { COURSES } from '../../src/courses';
import { CAMERA_PRESETS } from '../../src/render/camera';
import { TRAFFIC_CARS, trafficModelAt } from '../../src/trafficFleet';
import { ENGINE_PROFILES } from '../../src/audio/engine';
import { RACE_TRACKS } from '../../src/audio/synth/songs';
import { headLamp, rearLayout, hasCoolHeadlamps } from '../../src/carLights';

export async function defaults() {
  const tracks = CIRCUITS.map((c) => {
    return {
      id: c.id,
      name: c.name,
      length: c.profile.length,
      width: c.profile.roadHalfWidth * 2,
      lanes: c.lanes,
      stages: c.stages,
      checkpoints: c.stages.slice(1).map((s) => s.start),
    };
  });
  const cars = CARS.map((car) => ({
    ...car,
    drift: getHandling(car.id),
    limits: Array.from({ length: car.gears }, (_, i) => getGearLimit(car, i + 1)),
    front: headLamp(car.id, car.length),
    coolHeadlamps: hasCoolHeadlamps(car),
    rearWidth: rearLayout(car)[2],
    rear: [...rearLayout(car).slice(0, 2), -car.length / 2 + 0.09],
  }));
  const plants = Object.values(THEMES).flatMap(theme => theme.models).filter(model => !!vegetationSpecies(model));
  const procedural = [...new Set([...proceduralSceneryIds, ...plants])].map(id => ({
    id, name: id, procedural: true,
    usage: CIRCUITS.filter(c => THEMES[c.id]?.models.includes(id)).map(c => c.name),
  }));
  return {
    cars,
    tracks,
    objects: procedural.sort((a, b) => a.id.localeCompare(b.id)),
    cameras: CAMERA_PRESETS,
    courses: COURSES,
    fleet: TRAFFIC_CARS,
    mix: Array.from({ length: 12 }, (_, i) => trafficModelAt(i).id),
    playlist: RACE_TRACKS,
    engines: Object.keys(ENGINE_PROFILES),
  };
}
