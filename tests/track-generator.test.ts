import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { circuitCourses, getCircuit } from '../src/circuits';
import {
  ENVELOPE, STYLES, closestPass, elevationOf, generateTrack, speedEnvelope, statsOf, suggestClocks, trackOf, type TrackStyle,
} from '../development/tracks/generator';
import { circuitSnippet, renderSvg } from '../development/tracks/render';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const STYLE_IDS = Object.keys(STYLES) as TrackStyle[];

test('the generator is seeded: the same options lay the same road, another seed another one', () => {
  const a = generateTrack({ style: 'mountain', seed: 3 });
  const b = generateTrack({ style: 'mountain', seed: 3 });
  assert.deepEqual(a.pieces, b.pieces);
  assert.deepEqual(a.elevation, b.elevation);
  assert.notDeepEqual(generateTrack({ style: 'mountain', seed: 4 }).pieces, a.pieces);
});

test('every style lays a clean road by the game\'s rules: long stages, no pass too close, radii it can drive', () => {
  for (const style of STYLE_IDS) {
    const spec = STYLES[style];
    for (const seed of [1, 2, 3]) {
      const plan = generateTrack({ style, seed });
      const label = `${style} seed ${seed}`;
      // Stages back to back from 0, each about 3 km or more (R276: room to link drifts).
      assert.equal(plan.stages[0].start, 0, label);
      for (let i = 1; i < plan.stages.length; i++) assert.equal(plan.stages[i].start, plan.stages[i - 1].end, label);
      for (const stage of plan.stages) assert.ok(stage.length >= 3000, `${label}: ${stage.id} is ${stage.length} m`);
      assert.equal(plan.length, plan.stages[plan.stages.length - 1].end, label);
      // The pieces cover the whole run, the 300 m before the start and the run-out past the finish.
      const covered = plan.pieces.reduce((sum, [straight, radius, degrees]) => sum + straight + radius * Math.abs(degrees) * Math.PI / 180, 0);
      assert.ok(covered >= plan.length + 300 + 150, `${label}: pieces cover ${covered.toFixed(0)} m`);
      const track = trackOf(plan);
      // tests/circuits.test.ts: no two passes 400 m apart along the road closer than both roadsides plus 40 m.
      if (style !== 'highway') assert.ok(closestPass(plan, track) > plan.profile.railOffset * 2 + 40, `${label}: closest pass ${closestPass(plan, track).toFixed(1)} m`);
      let kappa = 0;
      for (let d = 0; d <= plan.length; d += 2) kappa = Math.max(kappa, Math.abs(track.curvature(d)));
      if (style !== 'highway') assert.ok(1 / kappa >= spec.minRadius - 1, `${label}: tightest radius ${(1 / kappa).toFixed(0)} m`);
      for (let d = 0; d <= plan.length; d += 50) assert.ok(Number.isFinite(track.elevation(d)), `${label}: elevation at ${d}`);
    }
  }
});

test('the downhill styles follow the Hanafubuki recipe: esses and a hairpin off the ridge, a switchback ladder, a double hairpin', () => {
  for (const style of ['touge', 'mountain'] as const) {
    for (const seed of [1, 2, 3]) {
      const plan = generateTrack({ style, seed });
      const stats = statsOf(plan);
      const label = `${style} seed ${seed}`;
      const motifs = (k: number) => plan.groups.filter(group => group.stage === k).map(group => group.motif);
      assert.ok(motifs(0).includes('esses') && motifs(0).includes('hairpin'), `${label}: stage 1 ${motifs(0)}`);
      assert.ok(motifs(1).includes('ladder'), `${label}: stage 2 ${motifs(1)}`);
      assert.ok(motifs(2).includes('doubleHairpin'), `${label}: stage 3 ${motifs(2)}`);
      assert.ok(stats.hairpins[1] >= 4, `${label}: ${stats.hairpins[1]} hairpins on the switchbacks`);
      // Downhill all the way, ending above the valley floor.
      assert.ok(stats.drop > 300, `${label}: drops ${stats.drop} m`);
      assert.ok(trackOf(plan).elevation(plan.length) > 20, `${label}: ends at ${trackOf(plan).elevation(plan.length).toFixed(0)} m`);
      assert.equal(stats.clearance.length, 0, label);
      assert.equal(stats.tunnels.length, 2, `${label}: two tunnel spots`);
    }
  }
});

test('R287: the bridge style lays circular areas and main spans on every stage, islands for the tunnels, high over the sea', () => {
  for (const seed of [1, 2, 3, 10]) {
    const plan = generateTrack({ style: 'bridge', seed });
    const stats = statsOf(plan);
    const label = `bridge seed ${plan.seed}`;
    assert.ok(stats.loops.every(count => count >= 1) && stats.loops.reduce((a, b) => a + b, 0) >= 7, `${label}: loops ${stats.loops}`);
    // Loops are not counted as hairpins; there are hairpins besides them, and tight bends all along.
    assert.ok(stats.hairpins.reduce((a, b) => a + b, 0) >= 2, `${label}: hairpins ${stats.hairpins}`);
    const built = trackOf(plan);
    let tight = 0, samples = 0;
    for (let d = 0; d < plan.length; d += 5, samples++) if (Math.abs(built.curvature(d)) > 1 / 120) tight++;
    assert.ok(tight / samples > 0.3, `${label}: ${(tight / samples * 100).toFixed(0)}% in tight bends`);
    for (const k of plan.stages.keys()) assert.ok(plan.groups.some(group => group.stage === k && group.motif === 'span'), `${label}: a main span on stage ${k + 1}`);
    assert.equal(stats.clearance.length, 0, label);
    assert.equal(plan.elevation.kind, 'bridge');
    assert.ok(plan.elevation.bumps.some(([, rise]) => rise > 0), `${label}: humps over the main spans`);
    const track = trackOf(plan);
    let lowest = Infinity;
    for (let d = 0; d <= plan.length; d += 10) lowest = Math.min(lowest, track.elevation(d));
    assert.ok(lowest > 8, `${label}: the road stays over the sea (lowest ${lowest.toFixed(1)} m)`);
    assert.ok(stats.maxGrade < 8, `${label}: steepest grade ${stats.maxGrade}%`);
    // Each tunnel is on an island (a dip in the deck), clear of the main spans.
    for (const tunnel of stats.tunnels) {
      const middle = (tunnel.start + tunnel.end) / 2;
      assert.ok(plan.elevation.bumps.some(([at, rise]) => rise < 0 && Math.abs(at - middle) < 20), `${label}: island under the tunnel at ${middle}`);
    }
  }
});

test('the circuit code it writes builds the road it planned (pieces, stages and elevation)', async () => {
  const dir = join(root, 'development', 'output', 'test-snippets');
  mkdirSync(dir, { recursive: true });
  try {
    for (const [style, seed] of [['mountain', 3], ['touge', 2], ['coast', 1], ['city', 2], ['highway', 1], ['bridge', 10]] as const) {
      const plan = generateTrack({ id: `check-${style}`, style, seed });
      const stats = statsOf(plan);
      const file = join(dir, `${plan.id}.ts`);
      writeFileSync(file, circuitSnippet(plan, stats, { module: '../../../src' }));
      const C = plan.id.replace(/-/g, '_').toUpperCase();
      const c = plan.id.replace(/-([a-z])/g, (_, x: string) => x.toUpperCase());
      const mod = await import(pathToFileURL(file).href) as Record<string, unknown>;
      assert.deepEqual(mod[`${C}_PIECES`], plan.pieces, style);
      assert.deepEqual((mod[`${C}_STAGES`] as { start: number; end: number }[]).map(s => [s.start, s.end]), plan.stages.map(s => [s.start, s.end]), style);
      const elevation = mod[`${c}Elevation`] as (d: number) => number;
      const planned = elevationOf(plan);
      for (let d = -200; d <= plan.length + 200; d += 137) assert.ok(Math.abs(elevation(d) - planned(d)) < 1e-6, `${style}: elevation at ${d}`);
      const courses = mod[`${C}_COURSES`] as Record<string, { time: { start: number; bonus: number } }>;
      assert.equal(courses.normal.time.start, stats.clocks.normal.start, style);
      const svg = renderSvg(plan, stats, trackOf(plan));
      assert.ok(svg.startsWith('<svg') && svg.includes('START') && svg.includes('GOAL'), style);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
