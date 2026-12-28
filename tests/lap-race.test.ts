import assert from 'node:assert/strict';
import test from 'node:test';
import { selectCircuit } from '../src/circuits';
import { createFlatSample } from '../src/track';
import { createBattleSession, gridLanes, placeOnGrid } from '../src/battle/session';
import { rivalById } from '../src/battle/rivals';
import { initPhysics } from '../src/physics/rapier';
import { createDuelModel } from '../src/physics/vehicle';
import { getHandling } from '../src/physics/handling';
import { createGame } from '../src/game';
import { createTraffic } from '../src/traffic';

test('the two decks cross at Forja Solar without contacting the other car or its rails', async () => {
  const course = selectCircuit(), track = course.track();
  const model = createDuelModel(await initPhysics(),track);
  try {
    const distances = [2115,7036];
    const [under,over] = distances.map(s => track.sampleInto(s,createFlatSample()));
    assert.ok(Math.hypot(under.x-over.x,under.z-over.z)<14);
    assert.ok(over.y-under.y>80);
    const cars = distances.map(s => {
      const car = createGame('458','auto',1,0,undefined,true,{ rules:'battle' });
      car.distance=s-12; car.speed=72; car.gear=2; return car;
    });
    const traffic = createTraffic(1,0), coast = {throttle:0,brake:0,steer:0,handbrake:false};
    model.reset(cars,traffic);
    for (let frame=0; frame<135; frame++) {
      const update=model.step(cars,traffic,[coast,coast],1/120);
      assert.equal(update.contacts.length,0);
      for (const car of cars) assert.equal(car.scraping,false);
    }
    cars.forEach((car,i)=>assert.ok(car.distance>distances[i]+6));
  } finally { model.dispose(); selectCircuit('coast'); }
});

test('Race starts from a standing grid and runs to the Forja Solar finish', async () => {
  const circuit = selectCircuit(), track = circuit.track();
  const model = createDuelModel(await initPhysics(), track);
  try {
    const profile = rivalById('hush');
    const player = createGame('rivited', 'auto', 1, 0, undefined, true, { rules: 'battle' });
    const rival = createGame(profile.carId, profile.transmission, 2, 0, undefined, true, { rules: 'ai' });
    const traffic = createTraffic(2, 0);
    placeOnGrid(player, rival, gridLanes(circuit.lanes, []));
    model.reset([player, rival], traffic);
    const run = createBattleSession(model, player, rival, traffic, track, getHandling(rival.car.id),
      { rule: 'grid', rival: profile, oncoming: [], seed: 3 });
    run.rollToLine(0);
    assert.deepEqual([player.distance, rival.distance, player.speed, rival.speed], [0, 0, 0, 0]);
    run.go();
    assert.equal(run.battle?.finish, circuit.profile.length);
  } finally {
    model.dispose();
  }
});
