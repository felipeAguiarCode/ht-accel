import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CIRCUITS, selectCircuit } from '../src/circuits';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, ROSSO_TRACK, TOTAL_LENGTH, getRoadSample, sceneryPoint } from '../src/track';
import { WALL_PROFILE, trackWalls } from '../src/procedural/orangeTrack/deck';
import { finishOf, trackLivery } from '../src/procedural/orangeTrack/livery';
import { DASHES, WALL_MARKS } from '../src/procedural/orangeTrack/surface';
import { TURN_BOARD, createTurnBoards, turnBoardLight } from '../src/procedural/orangeTrack/turnBoards';
import { GATE, flameShape } from '../src/procedural/orangeTrack/trackGates';
import { railFace } from '../src/physics/vehicle';

const liveryOf = (id: string) => trackLivery(id, { length: TOTAL_LENGTH, lapLength: ROSSO_TRACK.lapLength }, s => ROSSO_TRACK.curvature(s));

test('R402: every circuit gets coloured pieces of about 76 m, the same every time, in its own colours', () => {
  const homes = new Set<string>();
  for (const { id } of CIRCUITS) {
    selectCircuit(id);
    const livery = liveryOf(id);
    assert.deepEqual(livery, liveryOf(id));
    assert.ok(Math.abs(livery.piece - 76) < 2, `${id}: ${livery.piece}`);
    const { lapLength } = ROSSO_TRACK;
    if (lapLength) assert.ok(Math.abs(livery.piece * livery.finishes.length - lapLength) < 1e-6, `${id}: whole pieces in a lap`);
    else assert.ok(livery.first * livery.piece <= -300 && (livery.first + livery.finishes.length) * livery.piece >= TOTAL_LENGTH + 600);
    const start = -livery.first, [home] = [livery.finishes[start]];
    homes.add(home);
    for (let piece = 0; piece < 3; piece++) assert.equal(livery.finishes[start + piece], home, `${id}: the grid is on the colour of the circuit`);
    assert.equal(livery.finishes.at(-1), home);
    const share = livery.finishes.filter(finish => finish === home).length / livery.finishes.length;
    assert.ok(new Set(livery.finishes).size >= 3 && share > .25 && share < .75, `${id}: ${share}`);
    assert.ok(livery.warning.includes(true) && livery.warning.filter(Boolean).length < livery.warning.length * .4, `${id}: warnings in the tight bends only`);
    for (const finish of livery.finishes) assert.match(finishOf(finish).deck, /^#[0-9a-f]{6}$/);
  }
  assert.ok(homes.size >= 3);
  selectCircuit('forja-solar');
});

test('R402: the wall rises in a curve outside the cars and rolls into a round lip', () => {
  const heights = WALL_PROFILE.map(([, y]) => y), peak = Math.max(...heights);
  assert.ok(peak > 1.1 && peak < 1.3);
  // Where the side of a car touches the rail, the foot of the wall is still under its sill.
  const contact = railFace() - RAIL_OFFSET;
  for (const [x, y] of WALL_PROFILE) if (x < contact) assert.ok(y < .12, `${x}: ${y}`);
  for (let i = 1; i < WALL_PROFILE.length; i++) assert.ok(WALL_PROFILE[i][0] > WALL_PROFILE[i - 1][0]);
  for (const id of ['forja-solar', 'volta-da-caldera']) {
    selectCircuit(id);
    const geometry = trackWalls(1200, 1260, 2);
    const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv'), normal = geometry.getAttribute('normal');
    const road = new THREE.Vector3(), point = new THREE.Vector3();
    let up = 0, dashes = 0;
    for (let i = 0; i < position.count; i++) {
      const across = uv.getX(i) * 7, sample = getRoadSample(uv.getY(i) * 7);
      point.fromBufferAttribute(position, i);
      const lateral = -(point.x - sample.position.x) * sample.right.x - (point.z - sample.position.z) * sample.right.z;
      assert.ok(Math.abs(lateral) > ROAD_HALF_WIDTH - .06 || point.y < sceneryPoint(sample, lateral, road).y - 1, `${id}: only the hull passes under the deck`);
      if (Math.abs(across) > RAIL_OFFSET + 6) continue;
      assert.equal(Math.sign(across), Math.sign(lateral));
      if (Math.abs(across) < RAIL_OFFSET - .5) { up++; assert.ok(normal.getY(i) > .8, `${id}: the foot faces up`); }
      if (Math.abs(Math.abs(across) - RAIL_OFFSET - WALL_MARKS.dash) < .12) dashes++;
    }
    assert.ok(up > 0 && dashes > 0);
    geometry.dispose();
  }
  selectCircuit('forja-solar');
});

test('R402: the lights follow the measured rhythm: dashes over 24% of their spacing, boards every 0.6 s', () => {
  assert.equal(DASHES.share, .24);
  const samples = Array.from({ length: 600 }, (_, i) => turnBoardLight(i / 1000));
  assert.ok(Math.max(...samples) === 1 && Math.min(...samples) === 0);
  const lit = samples.filter(value => value > .5).length / 1000;
  assert.ok(lit > .15 && lit < .3, `lit for ${lit} s`);
  assert.ok(samples.filter(value => value === 0).length / 1000 > .28);
  assert.ok(Math.abs(turnBoardLight(.12) - turnBoardLight(.12 + TURN_BOARD.period * 7)) < 1e-9);
});

test('R402: boards stand outside the wall and the signs clear the cars', () => {
  const boards = createTurnBoards();
  boards.backing.computeBoundingBox();
  const { min, max } = boards.backing.boundingBox!;
  // In the frame of a bend sign: 1.6 m over the road, 0.65 m outside the rail, +x into the bend.
  assert.ok(max.x - .65 < 0, 'nothing over the deck');
  assert.ok(min.y + 1.6 > .7 && max.y + 1.6 < 3);
  assert.ok(GATE.signBottom > 5);
  const flame = flameShape(2, [[.2, 1, .1], [.6, 2, .2]]);
  assert.ok(new THREE.ShapeGeometry(flame).getAttribute('position').count > 20);
});
