import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { EFFECTS, createDriftEffects, type EffectsFrame } from '../src/render/effects';
import { SMOKE_VARIANTS } from '../src/procedural/smokeAtlas';
import { createExhaustFlames } from '../src/render/exhaustFlames';

const STEP = 1 / 60;

function driftFrame(overrides: Partial<EffectsFrame> = {}): EffectsFrame {
  return {
    active: true,
    wheels: [new THREE.Vector3(-0.8, 0.05, -1.3), new THREE.Vector3(0.8, 0.05, -1.3), new THREE.Vector3(-0.8, 0.05, 1.3), new THREE.Vector3(0.8, 0.05, 1.3)],
    forward: new THREE.Vector3(0, 0, 1),
    right: new THREE.Vector3(-1, 0, 0),
    velocity: new THREE.Vector3(0, 0, 42),
    speedKmh: 150,
    slip: 0.7,
    drifting: true,
    multiplier: 1,
    styleRank: -1,
    throttle: 1,
    braking: false,
    offRoad: false,
    heat: true,
    scraping: false,
    scrapeSide: 1,
    smokeColor: new THREE.Color('#f6f3ec'),
    camera: new THREE.PerspectiveCamera(),
    ...overrides,
  };
}

/** Runs the effects for `seconds` and records when sparks and flames first show up. */
function run(effects: ReturnType<typeof createDriftEffects>, frame: EffectsFrame, seconds: number, clock: { t: number; sparks?: number; flames?: number }): void {
  for (let i = 0; i < Math.round(seconds / STEP); i++) {
    effects.update(STEP, frame);
    clock.t += STEP;
    const stats = effects.stats();
    if (clock.sparks === undefined && stats.sparks > 0) clock.sparks = clock.t;
    if (clock.flames === undefined && stats.flames > 0) clock.flames = clock.t;
  }
}

test('drift smoke keeps growing over the first seconds', () => {
  const effects = createDriftEffects(new THREE.Scene());
  const clock = { t: 0 };
  run(effects, driftFrame(), 0.5, clock);
  const early = effects.levels().build;
  assert.ok(early > 0.05 && early < 0.25, `build after 0.5 s: ${early}`);
  run(effects, driftFrame(), EFFECTS.smokeBuildTime, clock);
  assert.equal(effects.levels().build, 1);
  // Straightening up thins it out again.
  run(effects, driftFrame({ drifting: false, slip: 0 }), EFFECTS.smokeFadeTime + 0.1, clock);
  assert.equal(effects.levels().build, 0);
  effects.dispose();
});

test('A drift emits smoke and flame from both rear tyres', () => {
  for (const side of [-1, 1]) {
    const scene = new THREE.Scene();
    const effects = createDriftEffects(scene);
    const frame = driftFrame({
      slip: side * 0.7, velocity: new THREE.Vector3(),
      wheels: [new THREE.Vector3(-30, 0, -40), new THREE.Vector3(30, 0, -40),
        new THREE.Vector3(-30, 0, 40), new THREE.Vector3(30, 0, 40)],
    });
    run(effects, frame, 20, { t: 0 });
    for (const pool of scene.children.slice(0, 2) as THREE.Mesh<THREE.InstancedBufferGeometry>[]) {
      const positions = pool.geometry.getAttribute('iPos');
      const data = pool.geometry.getAttribute('iData');
      const visible = Array.from({ length: pool.geometry.instanceCount }, (_, index) => index)
        .filter(index => data.getY(index) > 0);
      const front = visible.filter(index => positions.getZ(index) > 15);
      assert.equal(front.length, 0);
      for (const rear of [-1, 1]) {
        assert.ok(visible.some(index => positions.getZ(index) < -15 && Math.sign(positions.getX(index)) === rear));
      }
    }
    effects.dispose();
  }
});

test('tyre plumes point against the velocity of a sliding car and submit only live flames', () => {
  const scene = new THREE.Scene();
  const effects = createDriftEffects(scene);
  const frame = driftFrame({ velocity: new THREE.Vector3(30, 0, 42), multiplier: 5, styleRank: 6 });
  run(effects, frame, 15, { t: 0 });
  const flame = scene.children[1] as THREE.Mesh<THREE.InstancedBufferGeometry>;
  const { instanceCount } = flame.geometry;
  const trail = flame.geometry.getAttribute('iVel');
  assert.ok(instanceCount > 0 && instanceCount === effects.stats().flames);
  for (let i = 0; i < instanceCount; i++) {
    assert.ok(trail.getX(i) < 0 && trail.getZ(i) < 0, 'flame points back along the slide');
    assert.ok(trail.getY(i) > 0, 'flame lifts off the tyre contact patch');
  }
  effects.reset();
  assert.equal(flame.geometry.instanceCount, 0);
  effects.dispose();
});

test('the exhaust fires briefly from each configured outlet on a shift or high-rev throttle lift', () => {
  const car = new THREE.Group();
  const exhaust = createExhaustFlames(car);
  const jets = car.getObjectByName('exhaust-flames')!;
  const ports = [new THREE.Vector3(-0.6, 0.4, -2), new THREE.Vector3(0.6, 0.4, -2)];
  exhaust.setPorts(ports, new THREE.Color('red'));
  assert.equal(jets.visible, false);
  exhaust.update(STEP, 0.1, 1, 0.8);
  assert.equal(jets.visible, true);
  assert.deepEqual(jets.children.map(jet => jet.position.toArray()), ports.map(port => port.toArray()));
  for (let i = 0; i < 33; i++) exhaust.update(STEP, 0, 1, 0.8);
  assert.equal(jets.visible, false);
  exhaust.update(STEP, 0, 0, 0.8);
  assert.equal(jets.visible, true);
  exhaust.setPorts([], new THREE.Color('red'));
  exhaust.update(STEP, 0.1, 1, 0.8);
  assert.equal(jets.visible, false);
  exhaust.dispose();
});

test('a long drift heats the tyres to full fire without emitting wheel sparks', () => {
  const effects = createDriftEffects(new THREE.Scene());
  const clock: { t: number; sparks?: number; flames?: number } = { t: 0 };
  run(effects, driftFrame(), 3, clock);
  assert.equal(effects.stats().flames, 0, 'no fire in the first seconds');
  assert.ok(effects.levels().heat < EFFECTS.flameHeat[0]);
  run(effects, driftFrame(), 30, clock);
  assert.equal(effects.levels().heat, 1);
  assert.equal(clock.sparks, undefined);
  assert.ok(clock.flames !== undefined);
  assert.ok(clock.flames > 4, `flames already at ${clock.flames.toFixed(1)} s`);
  assert.ok(effects.stats().flames > 0);
  effects.dispose();
});

test('full heat takes longer at ×1 than with a high multiplier and rank, and cools off after the drift', () => {
  const timeToFull = (multiplier: number, styleRank: number) => {
    const effects = createDriftEffects(new THREE.Scene());
    let t = 0;
    while (effects.levels().heat < 1 && t < 60) { effects.update(STEP, driftFrame({ multiplier, styleRank })); t += STEP; }
    effects.dispose();
    return t;
  };
  const slow = timeToFull(1, -1);
  const fast = timeToFull(5, 6);
  assert.ok(slow > 10 && slow < 25, `×1: ${slow.toFixed(1)} s`);
  assert.ok(fast < slow * 0.75, `×5 SSS: ${fast.toFixed(1)} s`);

  const effects = createDriftEffects(new THREE.Scene());
  run(effects, driftFrame({ multiplier: 5, styleRank: 6 }), 30, { t: 0 });
  run(effects, driftFrame({ drifting: false, slip: 0 }), EFFECTS.burnCoolTime + 0.2, { t: 0 });
  assert.equal(effects.levels().heat, 0);
  effects.dispose();
});

test('only the player in a race heats up (the title duel keeps plain smoke)', () => {
  const effects = createDriftEffects(new THREE.Scene());
  run(effects, driftFrame({ heat: false, multiplier: 5, styleRank: 6 }), 20, { t: 0 });
  assert.equal(effects.levels().heat, 0);
  assert.equal(effects.levels().build, 1);
  assert.equal(effects.stats().flames, 0);
  effects.dispose();
});

test('setting the same quality every frame keeps the smoke (the duel rival sets it each frame, R212 fix)', () => {
  const effects = createDriftEffects(new THREE.Scene());
  const frame = driftFrame({ heat: false });
  let peak = 0;
  for (let i = 0; i < 90; i++) {
    effects.setQuality('high');
    effects.update(STEP, frame);
    peak = Math.max(peak, effects.stats().smoke);
  }
  // A frame emits two or three jets, and a sustained drift keeps over ten of them on the road.
  assert.ok(peak > 10, `smoke alive ${peak}`);
  effects.setQuality('low');
  assert.equal((effects.update(STEP, driftFrame({ active: false })), effects.stats().smoke), 0, 'a real change still clears the pools');
  effects.dispose();
});

/** What is on screen: the atlas cell and the axis (root to tip) of every live smoke sprite. */
function smokeSprites(scene: THREE.Scene): { variant: number; axis: THREE.Vector3 }[] {
  const { geometry } = scene.children[0] as THREE.Mesh<THREE.InstancedBufferGeometry>;
  const data = geometry.getAttribute('iData'), axis = geometry.getAttribute('iAxis');
  return Array.from({ length: geometry.instanceCount }, (_, index) => index).filter(index => data.getY(index) > 0)
    .map(index => ({ variant: Math.floor(data.getW(index)), axis: new THREE.Vector3(axis.getX(index), axis.getY(index), axis.getZ(index)) }));
}
const kinds = (scene: THREE.Scene) => new Set(smokeSprites(scene).map(({ variant }) =>
  Object.entries(SMOKE_VARIANTS).find(([, cells]) => (cells as readonly number[]).includes(variant))![0]));

/** Every kind of smoke seen while `frame` lasts, sampled at each step. */
function kindsSeen(overrides: Partial<EffectsFrame>, seconds: number): Set<string> {
  const scene = new THREE.Scene(), effects = createDriftEffects(scene), seen = new Set<string>();
  for (let t = 0; t < seconds; t += STEP) {
    effects.update(STEP, driftFrame(overrides));
    for (const kind of kinds(scene)) seen.add(kind);
  }
  effects.dispose();
  return seen;
}

test('R401: a fast slide throws fans, road dashes and curtains; a slow one only thin lines; a launch round cloudlets', () => {
  const fast = kindsSeen({}, 2);
  for (const kind of ['fan', 'mist', 'column']) assert.ok(fast.has(kind), `${kind} in ${[...fast]}`);
  assert.ok(fast.has('puff') && !fast.has('ball'), 'soft tufts between the fans (R409)');
  assert.ok(kindsSeen({ speedKmh: 55, velocity: new THREE.Vector3(0, 0, 15) }, 2).has('whisker'));
  const launch = { drifting: false, slip: 0, heat: false, speedKmh: 20, velocity: new THREE.Vector3(0, 0, 6) };
  assert.deepEqual([...kindsSeen({ ...launch, wheelspin: 1 }, 1)], ['puff']);
  assert.deepEqual([...kindsSeen({ ...launch, speedKmh: 90, offRoad: true }, 1)], ['puff'], 'sand comes up as dust');
  assert.equal(kindsSeen(launch, 1).size, 0);
});

test('R401: on a banked, sloping road the jets rise along its normal and never point into it', () => {
  const scene = new THREE.Scene(), effects = createDriftEffects(scene);
  // 20° of bank and a 10% descent.
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, 0.35));
  const wheels = driftFrame().wheels.map(wheel => wheel.clone().applyQuaternion(tilt)) as EffectsFrame['wheels'];
  const normal = new THREE.Vector3(0, 1, 0).applyQuaternion(tilt);
  for (let t = 0; t < 2; t += STEP) {
    effects.update(STEP, driftFrame({ wheels, velocity: new THREE.Vector3(0, 0, 42).applyQuaternion(tilt) }));
    for (const { axis } of smokeSprites(scene)) if (axis.lengthSq() > 0) assert.ok(axis.dot(normal) > 0.05, `into the road: ${axis.toArray()}`);
  }
  effects.dispose();
});

test('R401: the smoke rises off the road, a curtain stands several metres tall and none of it outlives the slide by half a second', () => {
  const scene = new THREE.Scene(), effects = createDriftEffects(scene);
  let tallest = 0;
  for (let t = 0; t < 3; t += STEP) {
    effects.update(STEP, driftFrame());
    for (const { axis } of smokeSprites(scene)) { assert.ok(axis.y > 0 || axis.lengthSq() === 0); tallest = Math.max(tallest, axis.y); }
  }
  assert.ok(tallest > 1.2 && tallest < 3, `held curtain ${tallest.toFixed(1)} m`); // lower while it holds (R409)
  run(effects, driftFrame({ drifting: false, slip: 0 }), 0.5, { t: 0 });
  assert.equal(effects.stats().smoke, 0);
  // The entry's curtain is there on its first frame and gone in about a third of a second.
  effects.smokeBurst(driftFrame(), 14);
  effects.update(STEP, driftFrame({ drifting: false, slip: 0 }));
  const entry = Math.max(...smokeSprites(scene).map(({ axis }) => axis.y));
  // One frame in it stands at about 0.7 of its height: 1.07 m for the lowest one since R409 made the curtains smaller.
  assert.ok(entry > 1 && entry < 6, `entry curtain ${entry.toFixed(2)} m`);
  let seconds = STEP;
  do { effects.update(STEP, driftFrame({ drifting: false, slip: 0 })); seconds += STEP; } while (effects.stats().smoke > 0 && seconds < 2);
  assert.ok(seconds > 0.28 && seconds < 0.45, `curtain lived ${seconds.toFixed(2)} s`);
  effects.dispose();
});
