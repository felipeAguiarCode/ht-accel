import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { CIRCUITS, TUNNEL_FADE, selectCircuit, tunnelAt } from '../src/circuits';
import { STAGES } from '../src/stages';
import { RAIL_OFFSET, ROSSO_TRACK } from '../src/track';
import { isCleared, keepClear, getMatrix, setClearZones } from '../src/world/common';
import { nearTunnel, tunnelClearZones } from '../src/world/tunnels';
import { createLightTrails, LIGHT_TRAILS, trailGoal } from '../src/render/lightTrails';
import { createChaseRig, SHIFT_KICK, type ChaseInput } from '../src/render/camera';
import { POST, speedLensIntensity } from '../src/render/post';
import { BodySuspension, highSpeedEffect, mountSprungBody, roadIrregularities } from '../src/render/bodyMotion';
import { getHandling } from '../src/physics/handling';
import { bassRumbleAmount, dopplerRatios, RAIL_RING, SPEED_OF_SOUND } from '../src/audio/sfx';
import { tunnelImpulse, TUNNEL_REVERB } from '../src/audio/mixer';
import { createCurveWarnings } from '../src/curveWarnings';
import { obstacleBetween } from '../src/obstacles';
import { expresswayDividers } from '../src/expresswayDividers';
import { initPhysics } from '../src/physics/rapier';
import { createDuelModel } from '../src/physics/vehicle';
import { createGame, getRpm } from '../src/game';
import { createTraffic } from '../src/traffic';
import { COURSES } from '../src/courses';

test('every circuit has its tunnels on the course, clear of the gates and the stage starts', () => {
  for (const circuit of CIRCUITS) {
    if (['hanshin-run', 'forja-solar', 'reino-vulcao', 'reino-selva', 'reino-nuvens', 'reino-gelo'].includes(circuit.id) || (circuit.lapLength && circuit.id !== 'monaco')) {
      assert.equal(circuit.tunnels.length, 0, `${circuit.id}: open-air circuit`);
      continue;
    }
    selectCircuit(circuit.id);
    if (circuit.lapLength) {
      const mid=(circuit.tunnels[0].start+circuit.tunnels[0].end)/2;
      for(let lap=0;lap<3;lap++) assert.equal(tunnelAt(mid+lap*circuit.lapLength,circuit),1);
    }
    if (circuit.tunnelRush) {
      // R305: the underground is one tube from just past the start line to just before the goal; its stage gates hang
      // under the ceiling (world roofAt), tested in underground.test.ts.
      assert.equal(circuit.tunnels.length, 1, `${circuit.id}: one tube`);
      const [tube] = circuit.tunnels;
      assert.ok(tube.start >= 150 && tube.end <= circuit.profile.length - 150 && tube.end - tube.start >= 0.95 * (circuit.profile.length - 400), `${circuit.id}: the tube runs the whole course`);
      continue;
    }
    // Valbrume has one tunnel and an open snow gallery with its own roof clearance.
    assert.ok(circuit.tunnels.length >= (['ghostline', 'monaco', 'yokohane-down', 'valbrume'].includes(circuit.id) ? 1 : 2), `${circuit.id}: tunnels`);
    for (const tunnel of circuit.tunnels) {
      // In Tokyo the mapped covered streets of Ginza include spans as short as 32 metres.
      const minimumLength = circuit.id === 'c1-inner' ? 32 : circuit.id === 'valbrume' ? 240 : circuit.id === 'wangan-west' ? 250 : 300;
      assert.ok(tunnel.end - tunnel.start >= minimumLength, `${circuit.id} ${tunnel.name}: tunnel length`);
      assert.ok(tunnel.start > 200 && tunnel.end < circuit.profile.length - 200, `${circuit.id} ${tunnel.name}: away from start and finish`);
      for (const stage of STAGES) assert.ok(Math.abs(stage.start - tunnel.start) > 120 && (stage.start < tunnel.start - 120 || stage.start > tunnel.end + 120), `${circuit.id} ${tunnel.name}: checkpoint gate at ${stage.start}`);
      assert.ok(tunnel.name.length > 0 && tunnel.jp.length > 0);
    }
  }
  selectCircuit('coast');
});

const tunnelFixture = () => ({ ...CIRCUITS[0], tunnelHill: true,
  tunnels: [{ start: 600, end: 1100, name: 'Tunnel', jp: '' }],
});

test('tunnelAt: 0 in the open, rises through the portal, 1 deep inside, back to 0 after the exit', () => {
  const coast = tunnelFixture();
  const [tunnel] = coast.tunnels;
  assert.equal(tunnelAt(tunnel.start - 50, coast), 0);
  assert.equal(tunnelAt((tunnel.start + tunnel.end) / 2, coast), 1);
  assert.equal(tunnelAt(tunnel.start + TUNNEL_FADE, coast), 1);
  assert.equal(tunnelAt(tunnel.end + 50, coast), 0);
  let previous = -1;
  for (let d = tunnel.start - 15; d <= tunnel.start + TUNNEL_FADE; d += 2.5) {
    const value = tunnelAt(d, coast);
    assert.ok(value >= previous, `monotonic at ${d}`);
    previous = value;
  }
  assert.ok(tunnelAt(tunnel.start - 5, coast) > 0 && tunnelAt(tunnel.start - 5, coast) < 0.3, 'the reverb starts just before the portal');
});

test('props stay out of the tunnels and the hills over them; the guardrail and its reflectors stay', () => {
  const coast = tunnelFixture();
  setClearZones(tunnelClearZones(coast));
  const [tunnel] = coast.tunnels;
  const middle = (tunnel.start + tunnel.end) / 2;
  assert.equal(isCleared(middle, 12.6, 0), true, 'a roadside tree inside the tunnel');
  assert.equal(isCleared(middle, -40, 3), true, 'a rock under the hill');
  assert.equal(isCleared(middle, RAIL_OFFSET - 0.08, 1), false, 'a reflector on the rail');
  assert.equal(isCleared(middle, 0, 7.6), true, 'a gantry beam would cut the vault');
  assert.equal(isCleared(tunnel.start - 200, 12.6, 0), false, 'outside the tunnel');
  // getMatrix drops a cleared prop (zero scale) only while a theme places its props.
  const basis = (matrix: THREE.Matrix4) => Math.hypot(...matrix.elements.slice(0, 11));
  assert.equal(basis(keepClear(() => getMatrix(middle, 12.6, 0, new THREE.Vector3(1, 1, 1)))), 0);
  assert.ok(basis(getMatrix(middle, 12.6, 0, new THREE.Vector3(1, 1, 1))) > 1);
  assert.equal(nearTunnel(coast, tunnel.start - 5, 12), true, 'no street lamp by the portal');
  assert.equal(nearTunnel(coast, tunnel.start - 50, 12), false);
  setClearZones([]);
});

test('tail light trails are visible at cruise, brighten at top speed and fade when inactive', () => {
  const trails = createLightTrails();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 2, -6);
  const lamps: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-0.6, 0.8, 0), new THREE.Vector3(0.6, 0.8, 0)];
  const drive = (speedKmh: number, throttle: number, pulling: boolean, seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      for (const lamp of lamps) lamp.z += speedKmh / 3.6 / 60;
      trails.update(1 / 60, { lamps, camera, speedKmh, throttle, pulling });
    }
  };
  drive(180, 1, true, 1.5);
  assert.ok(trails.strength > .1 && trails.strength < .5);
  assert.equal(trails.object.visible, true);
  drive(LIGHT_TRAILS.full + 10, 1, true, 2);
  assert.ok(trails.strength > 0.8, `full at ${LIGHT_TRAILS.full} km/h: ${trails.strength}`);
  assert.equal(trails.object.visible, true);
  // The streak never gets longer than its bounded length (it is squeezed, not stretched by speed).
  const positions = trails.object.geometry.attributes.position.array as Float32Array;
  let longest = 0;
  for (let i = 0; i < LIGHT_TRAILS.samples * 2; i += 2) longest = Math.max(longest, Math.hypot(positions[i * 3] - positions[0], positions[i * 3 + 1] - positions[1], positions[i * 3 + 2] - positions[2]));
  assert.ok(longest <= LIGHT_TRAILS.length + 0.5, `streak ${longest.toFixed(2)} m`);
  drive(LIGHT_TRAILS.full + 10, 0, false, 1);
  assert.ok(trails.strength < 0.05, 'fades when the car no longer calls for a trail');
  trails.dispose();
});

test('rear trails use the individual lamp count and clear the previous car path', () => {
  const trails = createLightTrails();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 2, -7);
  camera.lookAt(0, .7, 0);
  const lamps = [-.72, -.46, .46, .72].map(x => new THREE.Vector3(x, .8, 0));
  const frame = { lamps, camera, speedKmh: 210, throttle: 0, pulling: false, braking: true };
  for (let i = 0; i < 20; i++) {
    camera.position.z += 1;
    for (const lamp of lamps) lamp.z += 1;
    trails.update(1 / 60, frame);
  }
  assert.equal(trails.object.geometry.attributes.position.count, LIGHT_TRAILS.samples * 4 * lamps.length);
  assert.ok(trails.length > 10);
  trails.update(1 / 60, { ...frame, lamps: [] });
  assert.equal(trails.object.visible, false);
  trails.update(1 / 60, { ...frame, lamps: [new THREE.Vector3()] });
  assert.equal(trails.object.geometry.attributes.position.count, LIGHT_TRAILS.samples * 4);
  assert.ok(trails.length < 2);
  trails.dispose();
});

test('tail light trails follow acceleration and the nitro: longer and brighter with nitro, bent along the path (R176)', () => {
  const trails = createLightTrails();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 2, -6);
  const lamps: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-0.6, 0.8, 0), new THREE.Vector3(0.6, 0.8, 0)];
  let heading = 0;
  const drive = (speedKmh: number, accel: number, nitro: number, seconds: number, turn = 0) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      heading += turn / 60;
      const step = speedKmh / 3.6 / 60;
      for (const lamp of lamps) { lamp.x += Math.sin(heading) * step; lamp.z += Math.cos(heading) * step; }
      camera.position.set(lamps[0].x - Math.sin(heading) * 6, 2, lamps[0].z - Math.cos(heading) * 6);
      trails.update(1 / 60, { lamps, camera, speedKmh, throttle: 1, pulling: true, accel, nitro });
    }
  };
  // Cruising at 150 km/h: nothing; pulling hard at the same speed: the streaks come out.
  drive(150, 0, 0, 1.5);
  assert.ok(trails.strength < 0.02, `cruise ${trails.strength}`);
  assert.equal(trailGoal({ speedKmh: 150, throttle: 1, pulling: true, accel: 5 }) > 0.7, true);
  drive(150, 5, 0, 1.5);
  assert.ok(trails.strength > 0.6, `accelerating ${trails.strength}`);
  const plain = trails.length;
  assert.ok(plain > 3 && plain <= LIGHT_TRAILS.length, `length ${plain}`);
  // The nitro: longer than the plain streak, up to length + nitroLength.
  drive(150, 5, 1, 1);
  assert.ok(trails.nitro > 0.9, `nitro ${trails.nitro}`);
  assert.ok(trails.length > plain + 3 && trails.length <= LIGHT_TRAILS.length + LIGHT_TRAILS.nitroLength + 1e-6, `nitro length ${trails.length}`);
  // Through a turn the ribbon bends with the lamp's path (its tail is off the line through the lamp's heading).
  drive(150, 5, 1, 0.8, 1.6);
  const positions = trails.object.geometry.attributes.position.array as Float32Array;
  const vertsPerStrip = LIGHT_TRAILS.samples * 2;
  const tail = (LIGHT_TRAILS.samples - 1) * 2;
  const hx = positions[0], hz = positions[2];
  let farthest = 0;
  for (let i = 0; i < vertsPerStrip; i += 2) {
    const dx = positions[i * 3] - hx, dz = positions[i * 3 + 2] - hz;
    farthest = Math.max(farthest, Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading)));
  }
  assert.ok(farthest > 0.4, `bend ${farthest.toFixed(2)} m (tail vertex ${tail})`);
  // Off the throttle and nitro, the ribbons fade out smoothly (not in one frame).
  trails.update(1 / 60, { lamps, camera, speedKmh: 150, throttle: 0, pulling: true, accel: 0, nitro: 0 });
  assert.ok(trails.strength > 0.5 && trails.object.visible, 'no pop');
  drive(150, 0, 0, 2.5);
  assert.ok(trails.strength < 0.02 && trails.nitro < 0.05, `faded ${trails.strength} ${trails.nitro}`);
  trails.dispose();
});

test('gear shift kick: a short pitch kick on upshifts (bigger on a perfect shift), the other way on downshifts', () => {
  const peak = (up: boolean, perfect: boolean) => {
    const rig = createChaseRig();
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
    const input: ChaseInput = { position: new THREE.Vector3(), bodyYaw: 0, travelYaw: 0, roadYaw: 0, grade: 0, speedKmh: 200, slip: 0, steering: 0, drifting: false, driftTime: 0 };
    for (let i = 0; i < 60; i++) rig.update(camera, input, 1 / 60);
    rig.addShiftKick(up, perfect);
    let extreme = 0;
    for (let i = 0; i < 12; i++) { rig.update(camera, input, 1 / 60); if (Math.abs(rig.shiftKick) > Math.abs(extreme)) extreme = rig.shiftKick; }
    for (let i = 0; i < 60; i++) rig.update(camera, input, 1 / 60);
    return { extreme, settled: rig.shiftKick };
  };
  const up = peak(true, false);
  const perfect = peak(true, true);
  const down = peak(false, false);
  assert.ok(up.extreme > 0.004, `upshift kick ${up.extreme}`);
  assert.ok(perfect.extreme > up.extreme, 'perfect shift kicks harder');
  assert.ok(down.extreme < 0, 'downshift kicks the other way');
  assert.ok(Math.abs(perfect.extreme) <= SHIFT_KICK.maxAngle + 1e-9, 'kept small');
  for (const run of [up, perfect, down]) assert.ok(Math.abs(run.settled) < 0.002, `settles within a second: ${run.settled}`);
});

test('the speed lens builds before 300 km/h, levels off at the top and fades on braking', () => {
  assert.equal(speedLensIntensity(250), 0);
  assert.equal(speedLensIntensity(270), 0);
  const speeds = [275, 285, 300, 315, 330, 340];
  const intensities = speeds.map(speedLensIntensity);
  assert.ok(intensities[0] > 0 && intensities[0] < 0.05);
  assert.ok(intensities[2] > 0.3 && intensities[2] < 0.55);
  assert.ok(intensities.every((value, i) => i === 0 || value > intensities[i - 1]));
  assert.equal(speedLensIntensity(340), 1);
  assert.equal(speedLensIntensity(410), 1);
  assert.ok(speedLensIntensity(271) < 0.001 && speedLensIntensity(339) > 0.999);
  assert.ok(POST.fisheye.amount >= 0.15 && POST.fisheye.amount <= 0.20);
  assert.ok(POST.fisheye.blur > 0 && POST.fisheye.blur <= 0.05);
  assert.equal(highSpeedEffect(300), 0);
  assert.ok(highSpeedEffect(315) > 0 && highSpeedEffect(315) < highSpeedEffect(330));
  assert.equal(highSpeedEffect(345), 1);
  assert.equal(highSpeedEffect(410), 1);
});

test('road motion moves only the sprung body and keeps wheel pivots and steering axes in place', () => {
  const model = new THREE.Group(), source = new THREE.Group(), body = new THREE.Group();
  model.position.set(20, 4, -13);
  model.rotation.y = 1.2;
  source.position.set(1, 0.5, -2);
  source.scale.setScalar(0.5);
  source.rotation.y = -0.4;
  model.add(source);
  source.add(body);
  const wheels = [source, model].map((parent, i) => {
    const node = new THREE.Group();
    node.position.set(i + 1, 0.6, -1);
    node.rotation.x = 0.7;
    parent.add(node);
    return { node };
  });
  model.updateMatrixWorld(true);
  const anchors = wheels.map(({node}) => node.matrixWorld.clone());
  const shell = mountSprungBody(model, wheels);
  const suspension = new BodySuspension(shell, getHandling('f40'), 'f40');
  const car = { distance: 200, speed: 345, steering: 0.3, lateral: 0, slip: 0, yawOffset: 0 };
  for (let i = 0; i < 30; i++) {
    car.distance += car.speed / 3.6 / 60;
    suspension.update(1 / 60, car, -i * 0.001, 0, 0, () => 0.01);
  }
  assert.ok(shell.position.y > 0.01 && shell.position.y < 0.03);
  assert.ok(Math.abs(shell.rotation.z) > 0.001 && Math.abs(shell.rotation.z) < 0.105, `roll ${shell.rotation.z}`); // R410: up to 6 degrees
  model.updateMatrixWorld(true);
  wheels.forEach(({node}, i) => node.matrixWorld.elements.forEach((v, j) => assert.ok(Math.abs(v - anchors[i].elements[j]) < 1e-10)));
  suspension.reset();
  assert.equal(Math.abs(shell.position.y) + Math.abs(shell.rotation.x) + Math.abs(shell.rotation.z), 0);
});

test('road irregularities are sparse, route-specific, continuous at the lap seam and shared by both cars', () => {
  const lap = 2775, sample = roadIrregularities('c1-inner', lap, lap), other = roadIrregularities('wangan-west', lap);
  let smooth = 0, different = 0;
  for (let d = -100; d < lap; d++) {
    const height = sample(d, 2);
    if (height === 0) smooth++;
    if (height !== other(d, 2)) different++;
    assert.ok(Math.abs(sample(d + lap, 2) - height) < 1e-10);
  }
  assert.ok(smooth / (lap + 100) > 0.85 && different > 80);
  assert.equal(sample(-0.01, 2), sample(0.01, 2));
});

test('each car has a restrained amount of suspension movement at its top speed', () => {
  const peakPitch = (id: string) => {
    const shell = new THREE.Group();
    const suspension = new BodySuspension(shell, getHandling(id), id);
    const car = { car: { maxSpeed: 340 }, distance: 0, speed: 340, lateral: 0, steering: 0, slip: 0, yawOffset: 0 };
    let peak = 0;
    for (let i = 0; i < 360; i++) {
      car.distance += car.speed / 3.6 / 120;
      suspension.update(1 / 120, car, 0, 0, 0, () => 0);
      peak = Math.max(peak, Math.abs(shell.rotation.x));
    }
    assert.ok(peak > 0.0007 && peak < 0.0034, `${id} peak ${peak} rad`);
    return peak;
  };
  assert.ok(Math.abs(peakPitch('f40') - peakPitch('bmw-m5')) > 0.00005);
});

test('the same seam gives a lighter car a quicker, larger response, consistent across frame rates', () => {
  const seam = (d: number) => Math.abs(d - 80) < 7 ? 0.055 * (1 - ((d - 80) / 7) ** 2) ** 3 : 0;
  const run = (id: string, hz: number) => {
    const shell = new THREE.Group(), suspension = new BodySuspension(shell, getHandling(id), id);
    const car = { distance: 0, speed: 252, lateral: 0, steering: 0, slip: 0, yawOffset: 0 };
    let peak = 0, peakTime = 0, motion = 0;
    suspension.update(1 / hz, car, 0, 0, 0, seam);
    for (let i = 1; i <= 5 * hz; i++) {
      car.distance = i / hz * 70;
      suspension.update(1 / hz, car, 0, 0, 0, seam);
      if (shell.position.y > peak) { peak = shell.position.y; peakTime = i / hz; }
      if (Math.abs(shell.position.y) > 0.001) motion++;
    }
    assert.ok(motion / (5 * hz) < 0.16 && Math.abs(shell.position.y) < 1e-9);
    return { peak, peakTime };
  };
  const light = run('toyota-ae86', 120), heavy = run('bmw-m5', 120);
  assert.ok(light.peak > heavy.peak * 1.45 && light.peakTime < heavy.peakTime);
  for (const hz of [30, 60]) assert.ok(Math.abs(run('bmw-m5', hz).peak / heavy.peak - 1) < 0.05);
});

test('on a smooth straight the high-speed chase camera settles, then follows a suspension bump', () => {
  const camera = new THREE.PerspectiveCamera(), rig = createChaseRig();
  const input = { position: new THREE.Vector3(), bodyYaw: 0, travelYaw: 0, roadYaw: 0, grade: 0,
    speedKmh: 335, steering: 0, slip: 0, roadHeave: 0 };
  for (let i = 0; i < 180; i++) rig.update(camera, input, 1 / 60);
  const pos = camera.position.clone(), orientation = camera.quaternion.clone();
  for (let i = 0; i < 60; i++) rig.update(camera, input, 1 / 60);
  assert.ok(camera.position.distanceTo(pos) < 1e-8 && camera.quaternion.angleTo(orientation) < 1e-7);
  rig.update(camera, { ...input, roadHeave: 0.03 }, 1 / 60);
  assert.ok(camera.position.y > pos.y && camera.quaternion.angleTo(orientation) > 0.0001);
});

test('audio maths: Doppler, bass rumble and guardrail ring', () => {
  const [up, down] = dopplerRatios(40);
  assert.ok(up > 1.1 && down < 0.91, `${up} ${down}`);
  assert.ok(Math.abs(up - SPEED_OF_SOUND / (SPEED_OF_SOUND - 40)) < 1e-9);
  const [still, stillDown] = dopplerRatios(0);
  assert.equal(still, 1); assert.equal(stillDown, 1);
  assert.equal(bassRumbleAmount(200), 0);
  assert.equal(bassRumbleAmount(360), 1);
  assert.ok(bassRumbleAmount(300) > 0 && bassRumbleAmount(300) < bassRumbleAmount(330));
  for (let i = 1; i < RAIL_RING.length; i++) {
    assert.ok(RAIL_RING[i][0] > RAIL_RING[i - 1][0] && RAIL_RING[i][1] < RAIL_RING[i - 1][1], 'higher partials die sooner');
    assert.ok(Math.abs(RAIL_RING[i][0] / RAIL_RING[0][0] - Math.round(RAIL_RING[i][0] / RAIL_RING[0][0])) > 0.05, 'inharmonic (metal, not a string)');
  }
});

test('tunnel reverb impulse: early slaps, then a tail that decays', () => {
  const channels: Float32Array[] = [];
  const fake = {
    sampleRate: 22050,
    createBuffer(count: number, length: number) {
      for (let i = 0; i < count; i++) channels.push(new Float32Array(length));
      return { getChannelData: (index: number) => channels[index] };
    },
  } as unknown as BaseAudioContext;
  tunnelImpulse(fake);
  assert.equal(channels.length, 2);
  const data = channels[0];
  assert.equal(data.length, Math.round(TUNNEL_REVERB.seconds * 22050));
  const rms = (from: number, to: number) => { let sum = 0; for (let i = from; i < to; i++) sum += data[i] * data[i]; return Math.sqrt(sum / (to - from)); };
  const tenth = Math.floor(data.length / 10);
  assert.ok(rms(0, tenth) > rms(data.length - tenth, data.length) * 20, 'the tail dies away');
  assert.ok(Math.abs(data[Math.round(TUNNEL_REVERB.early[0] * 22050)]) > 0.3, 'a first slap off the wall');
  assert.notDeepEqual(channels[0].slice(0, 2000), channels[1].slice(0, 2000), 'stereo');
});

test('tail light trails keep a bright arc in a drift and taper at lower speeds', () => {
  const trails = createLightTrails();
  const camera = new THREE.PerspectiveCamera();
  const lamps: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-0.6, 0.8, 0), new THREE.Vector3(0.6, 0.8, 0)];
  let heading = 0;
  const drive = (speedKmh: number, accel: number, drifting: boolean, seconds: number, turn = 0) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      heading += turn / 60;
      const step = speedKmh / 3.6 / 60;
      for (const lamp of lamps) { lamp.x += Math.sin(heading) * step; lamp.z += Math.cos(heading) * step; }
      camera.position.set(lamps[0].x - Math.sin(heading) * 6, 2, lamps[0].z - Math.cos(heading) * 6);
      trails.update(1 / 60, { lamps, camera, speedKmh, throttle: 1, pulling: true, accel, drifting });
    }
  };
  // Pulling hard, then a drift scrubs speed (negative acceleration): the streaks stay, at the drift share.
  drive(160, 5, false, 1.5);
  const pulling = trails.strength;
  assert.ok(pulling > 0.6, `pulling ${pulling}`);
  drive(150, -4, true, 2, 0.9);
  assert.ok(trails.object.visible, 'still on in the drift');
  assert.ok(Math.abs(trails.strength - LIGHT_TRAILS.driftShare) < 0.05, `drift strength ${trails.strength}`);
  assert.ok(trails.strength >= pulling && trails.length > 10, 'strong enough for a visible arc');
  assert.ok(trailGoal({ speedKmh: 150, throttle: 1, pulling: true, accel: -4, drifting: false }) < .03);
  assert.equal(trailGoal({ speedKmh: 40, throttle: 1, pulling: true, accel: -4, drifting: true }), 0, 'not at a crawl');
  // Long exposure: at low speed the plain ribbon is short.
  drive(70, 5, false, 2);
  assert.ok(trails.length <= 70 / 3.6 * LIGHT_TRAILS.exposure + 1e-6, `length ${trails.length}`);
  // Soft line: a shader with a gaussian across the strip (+1 / -1 on the two edges), no flat band.
  const material = trails.object.material as THREE.ShaderMaterial;
  assert.equal(material.type, 'ShaderMaterial');
  assert.match(material.fragmentShader, /exp\(/);
  const across = trails.object.geometry.attributes.across.array as Float32Array;
  assert.equal(across[0], 1);
  assert.equal(across[1], -1);
  trails.dispose();
});

test('individual suspensions settle flat on straights and bank differently through the same loaded corner', () => {
  function trace(id: string, speed: number) {
    const shell = new THREE.Group(), suspension = new BodySuspension(shell, getHandling(id), id);
    const car = { distance: 0, speed, steering: 0, lateral: 0, slip: 0, yawOffset: 0 };
    const tick = (heading: number) => {
      car.distance += speed / 216;
      suspension.update(1 / 60, car, heading, 0, 0, () => 0);
    };
    tick(0);
    assert.equal(shell.rotation.z, 0);
    for (let i = 1; i <= 90; i++) tick(-i * speed / 216 / 420);
    const roll = shell.rotation.z;
    for (let i = 0; i < 180; i++) tick(-90 * speed / 216 / 420);
    assert.ok(Math.abs(shell.rotation.z) < 1e-6);
    return roll;
  }
  const models = ['toyota-ae86', 'miami-cab', 'f40', 'ferrari-dino-gts'];
  const corners = models.map(id => trace(id, 200));
  assert.equal(new Set(corners.map(x => x.toFixed(5))).size, models.length);
  assert.ok(Math.abs(trace('miami-cab', 100)) < Math.abs(corners[1]));
});
