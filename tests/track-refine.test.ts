import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { BIRCHES, PINES } from '../src/procedural/trees';
import * as THREE from 'three';
import { selectCircuit, type CircuitId } from '../src/circuits';
import { SHOULDER_HALF_WIDTH, TOTAL_LENGTH, getRoadSample } from '../src/track';
import { createRoadClearance } from '../src/world/clearance';
import { KENNEY_HOUSE_WINDOWS, blocksRoad, glowVariant, isCleared, keepClear, setClearZones, setRoadClearance, type Chunk, type Materials, type WorldTheme } from '../src/world/common';
import { nearTunnel, tunnelClearZones } from '../src/world/tunnels';
import { sceneryRecipe } from '../src/procedural/sceneryRecipes';
import { vegetationSpecies } from '../src/procedural/vegetation';
import { pieceHeading } from '../src/trackPieces';
import { ANCHORAGES, BELVEDERES, BORGHI, COAST_THEME, SEA_LEVEL, coastGround, shoreLateral } from '../src/world/coast';
import { STATION, TOUGE_THEME, tougeVerge, roadsideRise, stationSide, tougeZone } from '../src/world/touge';

/** Every chunk of a circuit, built in Node with stand-in materials (the textures need a canvas). */
function buildChunks(id: CircuitId, theme: WorldTheme): Chunk[] {
  const circuit = selectCircuit(id);
  setClearZones(tunnelClearZones(circuit));
  setRoadClearance(createRoadClearance(SHOULDER_HALF_WIDTH));
  const stand = new THREE.MeshBasicMaterial();
  const materials = new Proxy({} as Materials, { get: (_target, key) => { const m = stand.clone(); m.name = String(key); return m; } });
  const chunks: Chunk[] = [];
  for (let start = -300; start < TOTAL_LENGTH + 300; start += 300) {
    const chunk: Chunk = { group: new THREE.Group(), detail: new THREE.Group(), start, end: start + 300, placements: Object.fromEntries(theme.models.map(name => [name, []])) };
    keepClear(() => theme.chunk(chunk, materials));
    chunks.push(chunk);
  }
  return chunks;
}

const placementsOf = (chunks: Chunk[], model: string) => chunks.flatMap(chunk => chunk.placements[model] ?? []);
const done = () => { setRoadClearance(null); setClearZones([]); selectCircuit('coast'); };

test('R281: the refined tracks only use models that are in the game (no reactive petals, no cherry trees)', () => {
  for (const theme of [COAST_THEME, TOUGE_THEME]) {
    for (const model of theme.models) {
      const generated = sceneryRecipe(model) || vegetationSpecies(model);
      assert.equal(existsSync(`dist/assets/environment/${model}.glb`), !generated, `${model}: generated or shipped`);
      assert.ok(!/sakura_tree|cherry|petal/.test(model), `${model}: no cherry trees off the cherry pass`);
    }
    assert.equal(theme.petals, undefined, 'no falling petals');
    assert.equal(theme.canopies, undefined, 'no crowns shedding petals');
    assert.equal(theme.petalCarpet, undefined, 'no petals on the road');
  }
  for (const model of ['coast_cypress', 'coast_palm', 'coast_townhouse_a', 'coast_townhouse_b', 'coast_townhouse_c', 'coast_villa_a', 'coast_villa_b', 'coast_agave', 'coast_bougainvillea', 'road_barrier', 'touge_station', 'touge_fern']) {
    assert.equal(existsSync(`source-assets/environment/${model}.glb`), model === 'road_barrier', `${model}: source GLB only for shipped scenery`);
  }
});

test('opposing bends transfer curvature smoothly while preserving the turn of each arc', () => {
  const entry = 45, radius = 50, degrees = 165, arc = radius * degrees * Math.PI / 180;
  const heading = pieceHeading(0, 500, [[entry, radius, degrees], [5, radius, -degrees]], 30);
  const slope = (s: number) => (heading(s + 1) - heading(s - 1)) / 2;
  assert.equal(heading(0), 0);
  assert.ok(Math.abs(heading(450)) < 1e-9);
  assert.ok(slope(entry + arc / 2) < -.019);
  assert.ok(slope(entry + arc * 1.5 + 5) > .019);
  const crossover = entry + arc + 2.5;
  assert.ok(Math.abs(slope(crossover)) < .0002);
  assert.ok(Math.abs(heading(crossover) + degrees * Math.PI / 180) < .25);
});

test('R281: lit windows are stable per building and about the share asked for', () => {
  let lit = 0;
  const total = 4000;
  for (let i = 0; i < total; i++) {
    const distance = i * 37.3, lateral = 20 + (i % 7) * 3;
    const variant = glowVariant(KENNEY_HOUSE_WINDOWS, distance, lateral);
    assert.equal(variant, glowVariant(KENNEY_HOUSE_WINDOWS, distance, lateral), 'the same every build');
    assert.ok(variant >= -1 && variant < (KENNEY_HOUSE_WINDOWS.cells?.length ?? 1));
    if (variant >= 0) lit++;
  }
  assert.ok(Math.abs(lit / total - (KENNEY_HOUSE_WINDOWS.lit ?? 1)) < 0.06, `share lit ${lit / total}`);
  const variants = new Set<number>();
  const glow = COAST_THEME.modelGlow!.coast_townhouse_a;
  for (let i = 0; i < 600; i++) variants.add(glowVariant(glow, i * 15.5, -21));
  assert.equal(variants.size, (glow.cells?.length ?? 1) + 1, 'every window pattern and some dark townhouses');
  for (const model of Object.keys({ ...COAST_THEME.modelGlow, ...TOUGE_THEME.modelGlow })) {
    assert.ok(COAST_THEME.models.includes(model) || TOUGE_THEME.models.includes(model), `${model}: glows only if it is used`);
  }
});

test('R281: Tsukimi Touge gets cedars, ferns, the lit village and a halt on its own terrace', () => {
  try {
    const chunks = buildChunks('touge', TOUGE_THEME);
    const cedars = placementsOf(chunks, 'sakura_cedar');
    assert.ok(cedars.length > 50, `cedars ${cedars.length}`);
    for (const cedar of cedars) assert.ok(tougeZone(cedar.distance) <= 1, 'cedars at the summit and in Hairpin Alley');
    const ferns = placementsOf(chunks, 'touge_fern');
    assert.ok(ferns.length > 200, `ferns ${ferns.length}`);
    for (const fern of ferns) {
      assert.ok(Math.abs(fern.lateral) > SHOULDER_HALF_WIDTH, 'off the road');
      assert.ok(tougeZone(fern.distance) > 0, 'the summit keeps its pampas grass');
      const side = fern.lateral > 0 ? 1 : -1;
      const ground = roadsideRise(fern.distance, side, Math.abs(fern.lateral) - tougeVerge());
      assert.ok(Math.abs(fern.height - (ground - 0.12)) < 1e-6, 'on the ground');
    }
    // The halt: one, on the uphill side, on the flat terrace, clear of the tunnel, with nothing else on its terrace.
    const [station, ...more] = placementsOf(chunks, 'touge_station');
    assert.ok(station && more.length === 0, 'one halt');
    const side = stationSide();
    assert.equal(Math.sign(station.lateral), side);
    assert.ok(!nearTunnel(selectCircuit('touge'), station.distance, 40), 'clear of the Kohan tunnel');
    for (const d of [3, 8, 13, 18]) for (const ds of [-30, 0, 30]) assert.ok(Math.abs(roadsideRise(STATION.s + ds, side, d) - 0.15) < 0.02, `flat at ${ds}/${d}`);
    for (const model of ['touge_pine_tall', ...PINES, ...BIRCHES, 'touge_birch', 'touge_maple', 'sakura_cedar', 'touge_house_a', 'touge_house_b', 'touge_fern']) {
      for (const p of placementsOf(chunks, model)) {
        const inside = Math.sign(p.lateral) === side && Math.abs(p.distance - STATION.s) < STATION.half && Math.abs(p.lateral) - tougeVerge() < 20;
        assert.ok(!inside, `${model} at ${p.distance.toFixed(0)}: not on the halt's terrace`);
      }
    }
    assert.deepEqual(TOUGE_THEME.modelGlow?.touge_house_a, KENNEY_HOUSE_WINDOWS, 'village windows lit');
    assert.deepEqual(TOUGE_THEME.modelGlow?.touge_station?.materials, ['mat10'], 'name boards lit');
  } finally {
    done();
  }
});
