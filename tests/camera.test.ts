import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { CAMERA_PRESETS, DEFAULT_CAMERA, coverShotFor, createChaseRig, type ChaseInput, twoWheelRoll } from '../src/render/camera.ts';
import { CARS, collide, createGame } from '../src/game.ts';

const right = (yaw: number) => new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw));

function simulate(slip: number, drifting: boolean, seconds: number, preset = 0) {
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  const rig = createChaseRig();
  rig.setPreset(preset);
  const position = new THREE.Vector3();
  const yaw = 0.3;
  const input: ChaseInput = { position, bodyYaw: yaw - slip, travelYaw: yaw, roadYaw: yaw, grade: 0, speedKmh: 180, slip, steering: Math.sign(slip) * 0.6, drifting, driftTime: 0 };
  const dt = 1 / 60;
  for (let t = 0; t < seconds; t += dt) {
    position.addScaledVector(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), 50 * dt);
    input.driftTime = drifting ? t : 0;
    rig.update(camera, input, dt);
  }
  camera.updateMatrixWorld(true);
  const relative = camera.position.clone().sub(position);
  return { camera, rig, position, relative, side: relative.dot(right(yaw)), screen: position.clone().project(camera) };
}

test('R399: every race starts on the ALTA camera, whatever the last one ended on', () => {
  assert.equal(DEFAULT_CAMERA, 'high');
  assert.equal(CAMERA_PRESETS.find(preset => preset.id === DEFAULT_CAMERA)?.label, 'ALTA');
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  const start = main.slice(main.indexOf('function startRace('));
  assert.match(start.slice(0, start.indexOf('\n}\n')), /setCameraMode\(DEFAULT_CAMERA_MODE\)/);
  assert.doesNotMatch(main, /rosso-camera-id/, 'no camera is carried over from another session');
});

test('drift cinematic: camera swings low and close to the OUTSIDE, car framed in the lower outside corner', () => {
  const grip = simulate(0, false, 2);
  const rightDrift = simulate(0.45, true, 3);
  const leftDrift = simulate(-0.45, true, 3);
  assert.ok(rightDrift.rig.cinematic > 0.9, `blend ${rightDrift.rig.cinematic}`);
  // A slide to the right turns right: the outside is the driver's left.
  assert.ok(rightDrift.side < -0.1, `right drift camera side ${rightDrift.side}`);
  assert.ok(leftDrift.side > 0.1, `left drift camera side ${leftDrift.side}`);
  assert.ok(rightDrift.screen.x < -0.08 && rightDrift.screen.y < 0, `right drift car on screen ${rightDrift.screen.x}, ${rightDrift.screen.y}`);
  assert.ok(leftDrift.screen.x > 0.08 && leftDrift.screen.y < 0, `left drift car on screen ${leftDrift.screen.x}, ${leftDrift.screen.y}`);
  // Closer, lower and zoomed in compared with the grip framing.
  assert.ok(rightDrift.relative.length() < grip.relative.length() * 0.88);
  assert.ok(rightDrift.relative.y < grip.relative.y * 0.7);
  assert.ok(rightDrift.camera.fov < grip.camera.fov - 5);
});

test('drift cinematic waits for a held drift and glides back after it ends', () => {
  const quick = simulate(0.45, true, 0.25);
  assert.ok(quick.rig.cinematic < 0.05, 'no camera move in the first instant of a drift');
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  const rig = createChaseRig();
  const input: ChaseInput = { position: new THREE.Vector3(), bodyYaw: -0.45, travelYaw: 0, roadYaw: 0, grade: 0, speedKmh: 180, slip: 0.45, steering: 0.6, drifting: true, driftTime: 0 };
  for (let t = 0; t < 3; t += 1 / 60) { input.driftTime = t; rig.update(camera, input, 1 / 60); }
  input.drifting = false; input.slip = 0; input.driftTime = 0;
  rig.update(camera, input, 1 / 60);
  assert.ok(rig.cinematic > 0.8, 'no snap back');
  for (let t = 0; t < 2; t += 1 / 60) rig.update(camera, input, 1 / 60);
  assert.ok(rig.cinematic < 0.05);
});

test('drift cinematic is off for the bumper camera and can be disabled', () => {
  const bumper = CAMERA_PRESETS.findIndex(preset => preset.mounted);
  assert.ok(simulate(0.45, true, 3, bumper).rig.cinematic < 1e-6);
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  const rig = createChaseRig();
  rig.setCinematic(false);
  const input: ChaseInput = { position: new THREE.Vector3(), bodyYaw: -0.45, travelYaw: 0, roadYaw: 0, grade: 0, speedKmh: 180, slip: 0.45, steering: 0.6, drifting: true, driftTime: 0 };
  for (let t = 0; t < 3; t += 1 / 60) { input.driftTime = t; rig.update(camera, input, 1 / 60); }
  assert.ok(rig.cinematic < 1e-6);
});

test('goal photo angles are random but repeatable, never from straight behind the car', () => {
  assert.deepEqual(coverShotFor(0.37), coverShotFor(0.37));
  const shots = Array.from({ length: 400 }, (_, index) => coverShotFor(index / 400));
  const angles = shots.map(shot => Math.atan2(shot.side, shot.along) * 180 / Math.PI);
  assert.ok(angles.every(angle => Math.abs(angle) <= 130.01), 'the smoke trail behind the car stays out of the lens');
  assert.ok(angles.some(angle => angle > 60) && angles.some(angle => angle < -60) && angles.some(angle => Math.abs(angle) < 30), 'both sides and the front');
  assert.ok(shots.some(shot => shot.height > 3) && shots.some(shot => shot.height < 1), 'low shots and a few from up high');
  for (const shot of shots) {
    const range = Math.hypot(shot.along, shot.side);
    assert.ok(range > 6 && range < 11.2 && shot.fov >= 30 && shot.fov <= 42 && shot.height <= 4);
  }
});

function cornerTilt(curvature: number, level: number, preset = 0, twoWheel = 0) {
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  const rig = createChaseRig();
  rig.setPreset(preset);
  rig.setCornerRoll(level);
  const yaw = 0.3;
  const input: ChaseInput = { position: new THREE.Vector3(), bodyYaw: yaw, travelYaw: yaw, roadYaw: yaw, grade: 0, speedKmh: 200, slip: 0, steering: 0, drifting: false, curvature, twoWheel };
  for (let t = 0; t < 3; t += 1 / 60) rig.update(camera, input, 1 / 60);
  camera.updateMatrixWorld(true);
  // How far the top of the frame leans toward the driver's right.
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  return up.dot(right(yaw));
}

test('camera roll: a slight lean into the bend, symmetric, off when disabled, stronger when set strong', () => {
  const rightBend = cornerTilt(0.004, 1);
  const leftBend = cornerTilt(-0.004, 1);
  assert.ok(rightBend > 0.01, `leans right in a right-hand bend (${rightBend})`);
  assert.ok(leftBend < -0.01, `leans left in a left-hand bend (${leftBend})`);
  assert.ok(Math.abs(rightBend + leftBend) < 1e-3, 'symmetric');
  assert.ok(Math.abs(rightBend) < Math.sin(THREE.MathUtils.degToRad(5)), 'a slight lean, a few degrees at most');
  assert.ok(Math.abs(cornerTilt(0.004, 0)) < 1e-4, 'off');
  assert.ok(cornerTilt(0.004, 2) > rightBend * 1.5, 'strong');
  assert.ok(Math.abs(cornerTilt(0, 1)) < 1e-4, 'level on a straight');
});

test('new chase cameras: CHASE W sits further back and higher, CHASE FOV Y low with a tall vertical field of view', () => {
  const ids = CAMERA_PRESETS.map(preset => preset.id);
  const w = CAMERA_PRESETS[ids.indexOf('chase-w')];
  const fovY = CAMERA_PRESETS[ids.indexOf('chase-fov-y')];
  const outrun = CAMERA_PRESETS[ids.indexOf('outrun')];
  assert.equal(w.label, 'CHASE W');
  assert.equal(fovY.label, 'CHASE FOV Y');
  assert.ok(w.distance > outrun.distance + 3 && w.height > outrun.height);
  assert.ok(fovY.height < outrun.height && fovY.fovMin > outrun.fovMin + 10 && fovY.fovMax > outrun.fovMax + 10);
  const chaseW = simulate(0, false, 2, ids.indexOf('chase-w'));
  const chaseFov = simulate(0, false, 2, ids.indexOf('chase-fov-y'));
  assert.ok(chaseW.relative.length() > chaseFov.relative.length() + 3, 'CHASE W further from the car');
  assert.ok(chaseFov.camera.fov > chaseW.camera.fov + 15, 'CHASE FOV Y wider vertically');
  assert.ok(chaseW.screen.y < 0 && chaseFov.screen.y < 0, 'car below the centre of the frame');
});

test('WANGAN camera: tight behind the car, centred low in the frame with a consistent field of view', () => {
  const ids = CAMERA_PRESETS.map(preset => preset.id);
  const index = ids.indexOf('wangan');
  const wangan = CAMERA_PRESETS[index];
  const outrun = CAMERA_PRESETS[ids.indexOf('outrun')];
  assert.equal(wangan.label, 'WANGAN');
  assert.equal(index, 1, 'right after the default in the C / Y cycle');
  assert.ok(wangan.distance < 5.5 && wangan.height < outrun.height, 'low rear perspective with a view of the roof');
  assert.ok(wangan.fovMax < outrun.fovMax - 10, 'narrower view');
  assert.ok(wangan.frequency > outrun.frequency && wangan.travelBlend > outrun.travelBlend, 'locked tighter behind the car');
  const view = simulate(0, false, 2, index);
  assert.ok(Math.abs(view.screen.x) < 0.03, `centred: ${view.screen.x}`);
  const rearPoint = view.position.clone().add(new THREE.Vector3(-2.15 * Math.sin(.3), 0.55, -2.15 * Math.cos(.3)));
  const rear = rearPoint.clone().project(view.camera);
  const rearWidth = rearPoint.clone().addScaledVector(right(.3), .93).project(view.camera).x - rear.x;
  assert.ok(view.screen.y < -0.25 && view.screen.y > -0.62, `car below centre: ${view.screen.y}`);
  assert.ok(rear.y < -0.47 && rear.y > -.9, `rear bumper inside the bottom edge: ${rear.y}`);
  assert.ok(rearWidth > .24 && rearWidth < .34, `rear width share: ${rearWidth}`);
});

test('chase impact recoils away from the contact and recentres the view', () => {
  const position = new THREE.Vector3();
  const input: ChaseInput = { position, bodyYaw: 0, travelYaw: 0, roadYaw: 0, grade: 0, speedKmh: 200, slip: 0, steering: 0 };
  const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000);
  const rig = createChaseRig();
  rig.setPreset(CAMERA_PRESETS.findIndex(preset => preset.id === 'wangan'));
  rig.update(camera, input, 1 / 60);
  const settled = camera.position.clone();
  const rotation = camera.quaternion.clone();
  rig.addContact({ right: 1, forward: 0.3 }, 1);
  rig.update(camera, input, 1 / 60);
  assert.ok(camera.position.x > settled.x + 0.05);
  assert.ok(camera.quaternion.angleTo(rotation) > 0.01);
  for (let tick = 0; tick < 60; tick++) rig.update(camera, input, 1 / 60);
  assert.ok(camera.position.distanceTo(settled) < 0.001);
  assert.ok(camera.quaternion.angleTo(rotation) < 0.001);
});

test('two-wheel driving tips the view a little toward the side the car leans onto (at most 4 degrees)', () => {
  const tippedRight = cornerTilt(0, 1, 0, 1);
  const tippedLeft = cornerTilt(0, 1, 0, -1);
  assert.ok(tippedRight > 0.01 && tippedLeft < -0.01);
  assert.ok(Math.abs(tippedRight) <= Math.sin(THREE.MathUtils.degToRad(4)) + 1e-6);
  // Spec scale: ~2° held, +1° at high speed, +1° when struggling, 4° at most; half way up about 1°.
  const deg = (value: number) => THREE.MathUtils.radToDeg(value);
  assert.ok(Math.abs(deg(twoWheelRoll(1, 0, 120)) - 2) < 0.05);
  assert.ok(Math.abs(deg(twoWheelRoll(0.5, 0, 120)) - 1) < 0.05);
  assert.ok(Math.abs(deg(twoWheelRoll(1, 0, 320)) - 3) < 0.05);
  assert.ok(deg(twoWheelRoll(1, 1, 330)) <= 4 + 1e-9 && deg(twoWheelRoll(1, 1, 330)) > 3.9);
  // Camera roll set to off: none on two wheels either.
  assert.ok(Math.abs(cornerTilt(0, 0, 0, 1)) < 1e-6);
});


test('a collision reports the speed of the hit before the car loses speed', () => {
  const state = createGame(CARS[0].id, 'manual');
  state.status = 'running';
  state.speed = 243;
  const [event] = collide(state, 'traffic', 1);
  assert.equal(event.speed, 243);
  assert.ok(state.speed < 243, 'the hit still costs speed');
});
