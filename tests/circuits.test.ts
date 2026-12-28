import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUITS, CIRCUIT, circuitCourses, circuitTime, selectCircuit } from '../src/circuits';
import { STAGES, TOTAL_DISTANCE } from '../src/stages';
import { ROAD_HALF_WIDTH, ROSSO_TRACK, createFlatSample } from '../src/track';
import { LANES } from '../src/traffic';
import { COURSES } from '../src/courses';
import { CARS, createChallenge, createGame } from '../src/game';
import { PAINTS, paintChoices, paintColor } from '../src/paints';

test('the five open tracks and three closed Race circuits are selectable', () => {
  assert.deepEqual(CIRCUITS.map(circuit => circuit.id), ['forja-solar', 'reino-vulcao', 'reino-selva', 'reino-nuvens', 'reino-gelo', 'anel-ambar', 'pico-cobalto', 'volta-da-caldera']);
  const volcano = selectCircuit('reino-vulcao');
  assert.equal(volcano.id, 'reino-vulcao');
  assert.equal(ROSSO_TRACK, volcano.track());
  assert.equal(TOTAL_DISTANCE, volcano.profile.length);
  const circuit = selectCircuit('coast');
  assert.equal(circuit.id, 'forja-solar');
  assert.equal(CIRCUIT, circuit);
  assert.equal(ROSSO_TRACK, circuit.track());
  assert.equal(ROAD_HALF_WIDTH, circuit.profile.roadHalfWidth);
  assert.equal(STAGES, circuit.stages);
  assert.deepEqual(LANES, circuit.lanes);
});

test('the timing line joins the same racing surface at the end of each lap', () => {
  for (const circuit of CIRCUITS) {
    if (!circuit.lapLength) continue;
    const track = circuit.track();
    const start = track.sampleInto(0, createFlatSample());
    assert.equal(circuit.profile.length, circuit.lapLength * 3);
    for (let lap = 1; lap <= 3; lap++) {
      const finish = track.sampleInto(lap * circuit.lapLength, createFlatSample());
      assert.deepEqual([finish.x, finish.y, finish.z], [start.x, start.y, start.z]);
      assert.ok(Math.cos(finish.heading - start.heading) > .999999);
      assert.ok(Math.abs(finish.grade - start.grade) < .000001);
    }
  }
});

test('the free run has no traffic at all and the most time', () => {
  const free = COURSES.find(course => course.id === 'free')!;
  assert.equal(free.level, 0);
  assert.equal(free.traffic.count, 0);
  assert.ok(COURSES.every(course => course.time.start <= free.time.start));
});

test('paint: factory colour first, then the palette; fixed-paint cars keep their factory colour', () => {
  for (const car of CARS) {
    const choices = paintChoices(car);
    assert.equal(choices[0], null);
    if (car.id === 'jaguar-vision-gt-coupe') { assert.deepEqual(choices, [null]); continue; }
    assert.ok(choices.length > 1);
    assert.equal(paintColor(car, null), car.color);
    assert.equal(paintColor(car, '#123456'), car.color, 'colours outside the palette are ignored');
    assert.equal(paintColor(car, choices[1]!.color), choices[1]!.color);
  }
});

test('free run (no traffic) never draws a mission that needs traffic', () => {
  const traffic = new Set(['overtake', 'near-miss', 'near-miss-any']);
  const free = COURSES.find(course => course.traffic.count === 0)!;
  const draws = (noTraffic: boolean) => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const state = createGame(CARS[0].id, 'manual', seed, 2, free.time, noTraffic);
      assert.equal(state.noTraffic, noTraffic);
      kinds.add(state.challenge.kind);
      for (let i = 0; i < 25; i++) { state.challenge = createChallenge(state); kinds.add(state.challenge.kind); }
    }
    return [...kinds];
  };
  const free_ = draws(true);
  assert.ok(free_.length >= 5, free_.join(','));
  assert.ok(free_.every(kind => !traffic.has(kind)), free_.join(','));
  // With traffic the same draws do reach the traffic missions.
  assert.ok(draws(false).some(kind => traffic.has(kind)));
});
