import { readFile, readdir } from 'node:fs/promises';
import { CARS, getGearLimit } from '../../src/game';
import { CIRCUITS } from '../../src/circuits';
import { THEMES } from '../../src/world';
import { proceduralSceneryIds, sceneryRecipe } from '../../src/procedural/sceneryRecipes';
import { vegetationSpecies } from '../../src/procedural/vegetation';
import { getHandling } from '../../src/physics/handling';
import { COURSES } from '../../src/courses';
import { CAMERA_PRESETS } from '../../src/render/camera';
import { TRAFFIC_CARS, trafficModelAt } from '../../src/trafficFleet';
import { ENGINE_PROFILES } from '../../src/audio/engine';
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
  const files = await readdir('dist/assets/environment');
  const credits = (
    await Promise.all(
      ['environment-assets', 'credits'].map((doc) => readFile('docs/' + doc + '.md', 'utf8')),
    )
  )
    .join('\n')
    .split(/\r?\n/)
    .filter((row) => row.startsWith('|'));
  const objects = files
    .filter((file) => file.endsWith('.glb') && !file.endsWith('-lod.glb') && !sceneryRecipe(file.slice(0, -4)) && !vegetationSpecies(file.slice(0, -4)))
    .sort()
    .map((file) => {
      const id = file.slice(0, -4);
      const row =
        credits.find((line) => line.split('|')[1]?.includes(file)) ??
        (id.startsWith('coast_townhouse_')
          ? credits.find((line) => line.includes('coast_townhouse_a/b/c.glb'))
          : undefined);
      const cells = row?.split('|') ?? [];
      const plain = (s: string) =>
        s
          .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
          .replace(/[*`]/g, '')
          .trim();
      const credit = cells[2] ?? '';
      return {
        id,
        file: 'assets/environment/' + file,
        name: id,
        author: credit ? plain(credit).split(',')[0] : undefined,
        license: cells[3] ? plain(cells[3]) : undefined,
        source: credit.match(/https?:\/\/[^)\s]+/)?.[0] ?? 'docs/environment-assets.md · docs/credits.md',
        lods: files.filter((f) => f.startsWith(id + '-lod') && f.endsWith('.glb')),
        usage: CIRCUITS.filter((c) => THEMES[c.id]?.models.includes(id)).map((c) => c.name),
      };
    });
  const plants = Object.values(THEMES).flatMap(theme => theme.models).filter(model => !!vegetationSpecies(model));
  const procedural = [...new Set([...proceduralSceneryIds, ...plants])].map(id => ({
    id, name: id, procedural: true,
    usage: CIRCUITS.filter(c => THEMES[c.id]?.models.includes(id)).map(c => c.name),
  }));
  const radio = JSON.parse(await readFile('dist/assets/audio/music/eurobeat.json', 'utf8'));
  return {
    cars,
    tracks,
    objects: [...objects, ...procedural].sort((a, b) => a.id.localeCompare(b.id)),
    cameras: CAMERA_PRESETS,
    courses: COURSES,
    fleet: TRAFFIC_CARS,
    mix: Array.from({ length: 12 }, (_, i) => trafficModelAt(i).id),
    playlist: radio.tracks,
    engines: Object.keys(ENGINE_PROFILES),
  };
}
