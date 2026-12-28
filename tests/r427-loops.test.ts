// R427, R428: loops and broken bridges, in fixed steps with the game's own physics.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CARS, createGame, getRpm, type GameEvent, type GameInput, type GameState } from '../src/game';
import { CIRCUITS, selectCircuit } from '../src/circuits';
import { createCurveWarnings } from '../src/curveWarnings';
import { initPhysics } from '../src/physics/rapier';
import { RIDE, holdSpeed, loopKmh } from '../src/physics/loop';
import { createDuelModel, createRapierModel } from '../src/physics/vehicle';
import { axleLift, carAxes, createLoopView } from '../src/render/loopView';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, ROSSO_TRACK, createFlatSample, createTrack, getRoadSample, overRoad, roadPoint, type Track } from '../src/track';
import { BROKEN, BROKEN_KMH, JUMP_SHAPES, withJumps } from '../src/trackPieces';
import { LOOP, courseDistance, gapNear, hasDeck, loopNear, roadParts, withStunts } from '../src/stunts';
import { createTraffic } from '../src/traffic';
import { createLoopScenery } from '../src/procedural/orangeTrack/loops';

const R = await initPhysics();
const STEP = 1 / 120;
const flat = () => 0;
const straight = (elevation: (d: number) => number = flat) => createTrack({ heading: flat, elevation, start: -200, end: 3200 });
const looped = withStunts(straight(), { length: 3000, width: 18.9, loops: [{ at: 600, side: 1 }] });
const broken = withStunts(straight(withJumps(flat, [{ at: 600, kind: 'broken' }])), { length: 3000, width: 18.9, jumps: [{ at: 600, kind: 'broken' }] });

interface Run { state: GameState; events: (GameEvent & { t: number; at: number; kmh: number })[]; points: { t: number; distance: number; kmh: number; height: number; lateral: number }[] }
function drive(track: Track, kmh: number, at: number, done: (state: GameState) => boolean, { car = 'deora-ii', lateral = 0, control = {} as (Partial<GameInput> | ((state: GameState) => Partial<GameInput>)) } = {}): Run {
  const state = createGame(car, 'auto', 5);
  Object.assign(state, { speed: kmh, distance: at, lateral, gear: state.car.gears, rules: 'battle' });
  while (state.gear > 1 && getRpm(state) < state.car.redline * .62) state.gear--;
  state.rpm = getRpm(state);
  const traffic = createTraffic(1, 0), model = createRapierModel(R, track), run: Run = { state, events: [], points: [] };
  model.reset(state, traffic);
  for (let t = 0; t < 30 && !done(state); t += STEP) {
    const input: GameInput = { throttle: 1, brake: 0, steer: -.12 * state.lateral, handbrake: false, ...(typeof control === 'function' ? control(state) : control) };
    for (const event of model.step(state, traffic, input, STEP)) run.events.push({ ...event, t, at: state.distance, kmh: state.speed });
    run.points.push({ t, distance: state.distance, kmh: state.speed, height: state.airHeight, lateral: state.lateral });
  }
  model.dispose();
  return run;
}
const has = (run: Run, type: string) => run.events.filter(event => event.type === type).length;

test('R427: a loop turns the road right over and brings it out beside its own entry, level, without touching it', () => {
  const { track, length } = looped, [loop] = track.loops!;
  assert.equal(length - 3000, Math.round(length - 3000), 'whole metres are added');
  const entry = getRoadSample(loop.start, track), top = getRoadSample((loop.start + loop.end) / 2, track), exit = getRoadSample(loop.end, track);
  assert.ok(Math.abs(top.position.y - entry.position.y - LOOP.height) < .5, `${top.position.y} m tall`);
  assert.ok(top.up!.y < -.999, 'upside down at the top');
  assert.ok(Math.abs(exit.position.y - entry.position.y) < .05);
  for (const end of [entry, exit]) assert.ok(end.up!.y > .9999 && end.forward.z > .9999);
  const apart = Math.abs(exit.position.x - entry.position.x);
  assert.ok(apart > 2 * (RAIL_OFFSET + .6) && apart < 24, `${apart.toFixed(1)} m between the two roads`);
  // Continuous, and any two stretches of it at the same height stay a car's room apart.
  let previous = getRoadSample(loop.start - 2, track);
  const points: THREE.Vector3[] = [];
  for (let s = loop.start - 1; s <= loop.end + LOOP.back; s += 1) {
    const sample = getRoadSample(s, track), step = sample.position.distanceTo(previous.position);
    assert.ok(Math.abs(step - 1) < .06, `${step.toFixed(3)} m for one at ${s}`);
    assert.ok(sample.forward.dot(previous.forward) > .99 && (sample.up ?? new THREE.Vector3(0, 1, 0)).dot(previous.up ?? new THREE.Vector3(0, 1, 0)) > .99, `a kink at ${s}`);
    previous = sample;
    points.push(sample.position);
  }
  for (let i = 0; i < points.length; i += 3) for (let j = i + 60; j < points.length; j += 3) {
    if (Math.abs(points[i].y - points[j].y) < 5) assert.ok(Math.hypot(points[i].x - points[j].x, points[i].z - points[j].z) > 13, `${i} and ${j} meet`);
  }
  // Back on the line of the course.
  assert.ok(Math.abs(getRoadSample(loop.end + LOOP.back + 1, track).position.x) < .01);
  assert.equal(getRoadSample(loop.end + 5, track).up, undefined);
});

test('R427: every car goes round on its wheels at speed, stuck to the road, and comes out as fast as it went in', () => {
  const { track } = looped, [loop] = track.loops!;
  for (const car of CARS) {
    const run = drive(track, 290, loop.start - 40, state => state.distance > loop.end + 20, { car: car.id });
    assert.equal(has(run, 'loop'), 1);
    assert.equal(has(run, 'looped'), 1);
    assert.equal(has(run, 'rolled-back') + has(run, 'collision') + has(run, 'respawn') + has(run, 'jump'), 0, car.id);
    assert.ok(run.points.every(point => point.height === 0), 'never off the road');
    const slowest = Math.min(...run.points.map(point => point.kmh));
    assert.ok(slowest > 200 && slowest < 260, `${car.id}: ${slowest.toFixed(0)} km/h over the top`);
    assert.ok(run.state.speed > 270, `${car.id}: out at ${run.state.speed.toFixed(0)} km/h`);
    assert.ok(run.events.at(-1)!.t < 4);
  }
});

test('R427: the four wheels stand on the surface all the way round, in any lane', () => {
  const { track } = looped, [loop] = track.loops!, forward = new THREE.Vector3(), right = new THREE.Vector3();
  let worst = 0;
  for (let s = loop.start; s <= loop.end; s += 1.5) for (const lateral of [-6, 0, 6]) {
    const road = getRoadSample(s, track), body = overRoad(road, roadPoint(road, lateral), axleLift(track, s));
    carAxes(road, road.heading, forward, right);
    assert.ok(Math.abs(forward.dot(road.up!)) < 1e-6 && right.dot(road.right) > .94);
    for (const along of [-1.42, 1.42]) for (const side of [-.8, .8]) {
      const tyre = body.clone().addScaledVector(forward, along).addScaledVector(right, side);
      // Its height over the road right under it.
      let gap = Infinity, near = Infinity;
      for (let d = s + along - .8; d <= s + along + .8; d += .02) {
        const under = getRoadSample(d, track), off = tyre.clone().sub(under.position), ahead = Math.abs(off.dot(under.forward.clone().cross(under.right).cross(under.right)));
        if (ahead < near) { near = ahead; gap = Math.abs(off.dot(under.up ?? new THREE.Vector3(0, 1, 0))); }
      }
      worst = Math.max(worst, gap);
    }
  }
  assert.ok(worst < .03, `${(worst * 100).toFixed(1)} cm off`);
});

test('R427: without the speed it runs out of push, rolls back out of the entry, and the next try goes round', () => {
  const { track } = looped, [loop] = track.loops!, sign = loopKmh(loop);
  assert.ok(sign >= 190 && sign <= 230, `${sign} km/h on the sign`);
  assert.equal(has(drive(track, sign, loop.start - 1, state => state.distance > loop.end + 5 || state.rollingBack), 'rolled-back'), 0, 'the speed on the sign is enough');
  for (const kmh of [90, 140, 170]) {
    const run = drive(track, kmh, loop.start - 1, state => state.distance > loop.end + 5);
    assert.equal(has(run, 'rolled-back'), 1, `${kmh} km/h`);
    assert.equal(has(run, 'looped'), 1, `${kmh} km/h: round at the second try`);
    assert.equal(has(run, 'respawn') + has(run, 'collision'), 0);
    const lost = run.events.find(event => event.type === 'rolled-back')!;
    const after = run.points.filter(point => point.t >= lost.t), lowest = Math.min(...after.map(point => point.distance));
    assert.ok(lost.at > loop.start + 10 && lost.at < (loop.start + loop.end) / 2, `it lost it ${(lost.at - loop.start).toFixed(0)} m into the climb`);
    assert.ok(loop.start - lowest > 40 && loop.start - lowest < 75, `it rolled to ${(loop.start - lowest).toFixed(0)} m before the entry`);
    assert.ok(run.points.at(-1)!.t < 13, `${run.points.at(-1)!.t.toFixed(1)} s in all`);
  }
  // Letting go or braking on the way up loses it too.
  assert.equal(has(drive(track, 215, loop.start - 1, state => state.distance > loop.end + 5 || state.rollingBack, { control: { throttle: 0, brake: 1 } }), 'rolled-back'), 1);
  assert.equal(holdSpeed(loop, 0), 0);
  assert.ok(holdSpeed(loop, Math.PI * .95) > holdSpeed(loop, Math.PI * .6));
  assert.ok(RIDE.boostTo * sign > sign * 1.05, 'the booster takes it well over what the loop asks for');
});

test('R427: a car that rolls back is not run over by the others, and does not stop them', () => {
  const { track } = looped, [loop] = track.loops!;
  for (const behind of [40, 80, 120, 200, 280, 360, 440]) {
    const player = createGame('deora-ii', 'auto', 5), rival = createGame('bone-shaker', 'auto', 6);
    Object.assign(player, { speed: 120, distance: loop.start - 1, gear: 2, rules: 'battle' });
    Object.assign(rival, { speed: 285, distance: loop.start - behind, gear: rival.car.gears, rules: 'battle' });
    const traffic = createTraffic(1, 0), model = createDuelModel(R, track), log: [string[], string[]] = [[], []];
    model.reset([player, rival], traffic);
    let t = 0;
    for (; t < 20 && player.distance < loop.end + 5; t += STEP) {
      const inputs = [player, rival].map(state => ({ throttle: 1, brake: 0, steer: -.12 * state.lateral, handbrake: false }));
      model.step([player, rival], traffic, inputs, STEP).events.forEach((events, i) => log[i].push(...events.map(event => event.type)));
    }
    const count = (who: 0 | 1, type: string) => log[who].filter(one => one === type).length;
    assert.deepEqual([count(0, 'rolled-back'), count(0, 'looped')], [1, 1], `a rival from ${behind} m behind`);
    // Closer than that it still hits the slow car on its way up, and loses the loop with it.
    if (behind >= 200) assert.deepEqual([count(1, 'rolled-back'), count(1, 'looped'), count(0, 'collision')], [0, 1, 0], `a rival from ${behind} m behind`);
    assert.ok(t < 13, `${t.toFixed(1)} s with a rival from ${behind} m behind`);
    model.dispose();
  }
});

test('R427: the wheel moves the car across inside the loop, the walls hold it, and a slide is over at the entry', () => {
  const { track } = looped, [loop] = track.loops!;
  const run = drive(track, 300, loop.start - 2, state => state.distance > loop.end, { control: { steer: 1 } });
  assert.equal(has(run, 'looped'), 1);
  assert.ok(run.state.lateral > 4 && run.state.lateral < RAIL_OFFSET);
  const slide = drive(track, 260, loop.start - 70, state => state.distance > loop.end + 5, { control: state => state.distance < loop.start - 40 ? { steer: .8, brake: 1 } : { steer: -.12 * state.lateral } });
  assert.equal(slide.state.drifting, false);
});

test('R428: the lip throws a car higher and farther than any whole bridge, and it lands past the gap', () => {
  const { track } = broken, [gap] = track.gaps!;
  assert.equal(gap.end - gap.start, BROKEN.gap);
  assert.equal(gapNear(track, gap.start + 20)!.along, 20);
  const whole = straight(withJumps(flat, [{ at: 600, kind: 'bridge' }]));
  const flight = (road: Track, kmh: number) => {
    const run = drive(road, kmh, 560, state => state.distance > 1000, { control: state => ({ steer: -.12 * state.lateral, throttle: state.speed < kmh ? 1 : .3 }) });
    const up = run.events.find(event => event.type === 'jump')!, down = run.events.find(event => event.type === 'land')!;
    assert.ok(up && down, `${kmh} km/h`);
    assert.equal(has(run, 'gap-fall') + has(run, 'respawn') + has(run, 'collision'), 0);
    return { seconds: down.t - up.t, metres: down.at - up.at, height: Math.max(...run.points.map(point => point.height)), landed: down.at };
  };
  const bold = flight(track, 290), known = flight(whole, 290);
  assert.ok(bold.height > known.height * 1.3 && bold.metres > known.metres * 1.15, `${bold.height.toFixed(1)} m and ${bold.metres.toFixed(0)} m against ${known.height.toFixed(1)} and ${known.metres.toFixed(0)}`);
  assert.ok(bold.seconds > 2.6);
  assert.ok(flight(track, BROKEN_KMH).landed > gap.end + 10, 'the speed on the sign lands with room to spare');
});

test('R428: too slow a car falls into the gap and is put back on the far side, never stuck', () => {
  const { track } = broken, [gap] = track.gaps!;
  for (const kmh of [30, 90, 140]) {
    const run = drive(track, kmh, gap.start - 25, state => state.distance > gap.end + 40, { control: state => ({ steer: 0, throttle: state.speed < kmh || state.distance > gap.end ? 1 : 0 }) });
    assert.equal(has(run, 'gap-fall'), 1, `${kmh} km/h`);
    assert.equal(has(run, 'respawn'), 1, `${kmh} km/h`);
    const back = run.events.find(event => event.type === 'respawn')!;
    assert.ok(back.at > gap.end && back.at < gap.end + 30);
    assert.ok(back.t - run.events.find(event => event.type === 'gap-fall')!.t < 2.8);
    assert.ok(Math.min(...run.points.map(point => point.height)) < -8, 'it is seen to fall');
    assert.equal(run.state.airHeight, 0);
    assert.ok(run.points.every(point => Number.isFinite(point.distance + point.kmh + point.height + point.lateral)));
  }
});

test('R427, R428: what each of the eight tracks got, clear of its jumps, stage lines and other decks', () => {
  const got = Object.fromEntries(CIRCUITS.map(circuit => [circuit.id, [circuit.track().loops?.length ?? 0, circuit.track().gaps?.length ?? 0]]));
  assert.deepEqual(got, {
    'forja-solar': [1, 2], 'reino-vulcao': [0, 1], 'reino-selva': [1, 1], 'reino-nuvens': [2, 1], 'reino-gelo': [0, 1],
    'anel-ambar': [0, 0], 'pico-cobalto': [0, 1], 'volta-da-caldera': [1, 0],
  });
  const previous = CIRCUITS[0].id, a = createFlatSample(), b = createFlatSample();
  for (const circuit of CIRCUITS) {
    selectCircuit(circuit.id);
    const track = ROSSO_TRACK, length = circuit.lapLength ?? circuit.profile.length;
    for (const loop of track.loops ?? []) {
      for (const { at, kind } of circuit.jumps ?? []) {
        const { up, down } = JUMP_SHAPES[kind];
        assert.ok(at + down < loop.start - 60 || at - up > loop.end + 60, `${circuit.id}: the jump at ${at} and the loop`);
      }
      for (const stage of circuit.stages) assert.ok(stage.start < loop.start - 60 || stage.start > loop.end + 30, `${circuit.id}: a stage line by the loop`);
      assert.ok(loop.end + LOOP.back < length);
      for (let s = loop.start - 90; s < loop.start; s += 5) assert.ok(Math.abs(track.curvature(s)) < .0045, `${circuit.id}: a bend before the loop`);
      for (let s = loop.start; s <= loop.end; s += 9) {
        track.sampleInto(s, a);
        for (let d = 0; d < length; d += 7) {
          if (d > loop.start - 60 && d < loop.end + 120) continue;
          track.sampleInto(d, b);
          assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2 * RAIL_OFFSET + 3 || Math.abs(a.y - b.y) > 9, `${circuit.id}: the loop meets the road at ${d}`);
        }
      }
    }
    for (const gap of track.gaps ?? []) {
      assert.ok(circuit.jumps!.some(jump => jump.kind === 'broken' && Math.abs(jump.at - gap.start) < 1e-6));
      assert.equal(hasDeck(track, gap.start + 40), false);
      assert.ok(hasDeck(track, gap.end + 20));
    }
    // The deck covers the whole course but for the gaps.
    const parts = roadParts(track, 0, length), laid = parts.reduce((sum, part) => sum + part.end - part.start, 0), missing = (track.gaps ?? []).reduce((sum, gap) => sum + gap.end - gap.start, 0);
    assert.ok(Math.abs(laid + missing - length) < 1e-6);
    // The unrolled twin of the physics keeps the same distances and laterals.
    if (track.flat) for (let s = 40; s < length; s += 173) {
      const road = getRoadSample(s, track.flat), at = roadPoint(road, 4), back = track.flat.project(at.x, at.z, s);
      assert.ok(Math.abs(back.distance - s) < .1 && Math.abs(back.lateral - 4) < .05, `${circuit.id} ${s}`);
      if (!loopNear(track, s)) {
        const real = roadPoint(getRoadSample(s, track), 4), place = track.project(real.x, real.z, s);
        assert.ok(Math.abs(place.distance - s) < 1.2 && Math.abs(place.lateral - 4) < .3, `${circuit.id} ${s}: ${place.distance.toFixed(2)} ${place.lateral.toFixed(2)}`);
      }
    }
  }
  selectCircuit(previous);
  assert.equal(courseDistance({ loops: undefined }, 900), 900);
});

test('R427: the course is level where a loop begins and ends, and nothing that holds it up stands on a road', () => {
  const previous = CIRCUITS[0].id, matrix = new THREE.Matrix4(), point = new THREE.Vector3(), offset = new THREE.Vector3();
  let seen = 0;
  for (const circuit of CIRCUITS) {
    selectCircuit(circuit.id);
    for (const loop of ROSSO_TRACK.loops ?? []) {
      for (const end of [loop.start, loop.end]) {
        const before = getRoadSample(end - .4).right, after = getRoadSample(end + .4).right;
        assert.ok(before.angleTo(after) < .01, `${circuit.id}: a step of ${(before.angleTo(after) * 57.3).toFixed(1)}° at ${end}`);
      }
      const group = new THREE.Group();
      createLoopScenery([loop], '#ffffff')({ start: loop.start - 1, end: loop.start + 1, group, detail: group } as unknown as Parameters<ReturnType<typeof createLoopScenery>>[0], () => true);
      const road = Array.from({ length: 470 }, (_, i) => getRoadSample(loop.start - 150 + i));
      for (const mesh of group.children) {
        if (!(mesh instanceof THREE.InstancedMesh) || !/legs|columns/.test(mesh.name)) continue;
        for (let i = 0; i < mesh.count; i++) for (let t = -.5; t <= .5; t += .025) {
          mesh.getMatrixAt(i, matrix);
          point.set(0, t, 0).applyMatrix4(matrix);
          seen++;
          for (const sample of road) {
            offset.copy(point).sub(sample.position);
            if (Math.abs(offset.dot(sample.forward)) > .7) continue;
            const height = offset.dot(sample.up ?? THREE.Object3D.DEFAULT_UP);
            assert.ok(Math.abs(offset.dot(sample.right)) > RAIL_OFFSET + .6 || height < -.7 || height > 7, `${circuit.id}: ${mesh.name} ${height.toFixed(1)} m over the road`);
          }
        }
      }
    }
  }
  assert.ok(seen > 1000);
  selectCircuit(previous);
});

test('R427: the lens runs round behind the car, on the road\'s side of it, and nothing changes away from the loop', () => {
  const { track } = looped, [loop] = track.loops!, view = createLoopView(), camera = new THREE.PerspectiveCamera();
  const place = (distance: number) => {
    const onFlat = getRoadSample(distance, track.flat), car = roadPoint(getRoadSample(distance, track), 0), flatCar = roadPoint(onFlat, 0);
    camera.up.set(0, 1, 0);
    camera.position.copy(flatCar).addScaledVector(onFlat.forward, -6).add(new THREE.Vector3(0, 2.2, 0));
    camera.lookAt(flatCar.clone().addScaledVector(onFlat.forward, 8).add(new THREE.Vector3(0, 1, 0)));
    view.place(camera, track, distance, flatCar, car);
    return { car, look: new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up: new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion) };
  };
  let last = null as THREE.Vector3 | null;
  for (let s = loop.start - 60; s < loop.end + 60; s += 1) {
    const { car, look, up } = place(s), road = getRoadSample(s, track), away = camera.position.distanceTo(car);
    assert.ok(away > 3.2 && away < 7.5, `${away.toFixed(1)} m away at ${s}`);
    const behind = getRoadSample(s - 6, track);
    assert.ok(camera.position.clone().sub(behind.position).dot(behind.up ?? new THREE.Vector3(0, 1, 0)) > 1.6, `through the road at ${s}`);
    assert.ok(look.dot(road.forward) > .8 && up.dot(road.up ?? new THREE.Vector3(0, 1, 0)) > .8, `it looks away at ${s}`);
    if (last) assert.ok(camera.position.distanceTo(last) < 1.6, `it jumps at ${s}`);
    last = camera.position.clone();
  }
  const far = place(loop.start - 200);
  assert.ok(Math.abs(camera.position.y - 2.2) < 1e-6 && Math.abs(camera.position.z - far.car.z + 6) < 1e-6);
});

test('R427, R428: the sign says how fast before the entry, once per lap, ahead of any bend', () => {
  const heard: string[] = [], warnings = createCurveWarnings(tone => heard.push(tone));
  const at = (track: Track, distance: number, speed: number) => warnings.step({ track, length: 3000, finish: 3000, roadHalfWidth: ROAD_HALF_WIDTH, distance, speed });
  const [loop] = looped.track.loops!, [gap] = broken.track.gaps!;
  assert.equal(at(looped.track, loop.start - 700, 290), null);
  const sign = at(looped.track, loop.start - 300, 290)!;
  assert.deepEqual([sign.shape, sign.kmh, sign.at], ['loop', loopKmh(loop), loop.start]);
  assert.equal(at(looped.track, loop.start - 100, 120), sign, 'the same sign to the entry');
  assert.equal(heard.length, 1);
  warnings.reset();
  const jump = at(broken.track, gap.start - 230, 100)!;
  assert.deepEqual([jump.shape, jump.kmh], ['gap', BROKEN_KMH]);
  assert.equal(heard.at(-1), 'hazard', 'too slow: the urgent tone');
});
