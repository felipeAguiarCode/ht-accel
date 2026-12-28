import test from 'node:test';
import assert from 'node:assert/strict';
import { SHIFT_ANIMATION, createRaceGauges, gearAngle, shiftPose } from '../src/ui/raceGauges';
import { createGame } from '../src/game';

test('the drag gauges follow a manual shift, speed and engine RPM', () => {
  function node() {
    const attributes = new Map<string, string>();
    const classes = new Set<string>();
    return {
      dataset: {} as Record<string, string>, innerHTML: '', textContent: '', children: [], offsetWidth: 30,
      setAttribute: (key: string, value: string) => attributes.set(key, value),
      getAttribute: (key: string) => attributes.get(key),
      classList: { add: (key: string) => classes.add(key), remove: (key: string) => classes.delete(key),
        toggle: (key: string, on: boolean) => on ? classes.add(key) : classes.delete(key), contains: (key: string) => classes.has(key) },
    };
  }
  const nodes = new Map<string, ReturnType<typeof node>>();
  const cluster = {
    ...node(),
    querySelector(selector: string) {
      const key = /"(\w+)"/.exec(selector)?.[1] ?? selector;
      if (!nodes.has(key)) nodes.set(key, node());
      return nodes.get(key);
    },
  };
  const gauges = createRaceGauges(cluster as unknown as HTMLElement);
  const car = createGame('rivited', 'manual', 1);
  gauges.setCar(car);
  car.speed = 118.9;
  car.rpm = car.car.shiftRpm;
  for (let i = 0; i < 30; i++) gauges.update(car, 1 / 60);
  const before = nodes.get('needle')?.getAttribute('transform');
  assert.equal(nodes.get('speed')?.textContent, '118');
  const plate = nodes.get('plate')?.getAttribute('transform');
  assert.equal(nodes.get('shift')?.textContent, 'SUBA A MARCHA');
  car.gear = 2;
  car.rpm = 4100;
  car.shiftFeedback = 'TROCA PERFEITA';
  car.shiftFeedbackTime = 1;
  // The number goes out first, the empty plate slides, and the new number comes up on it (R400).
  for (let i = 0; i < 6; i++) gauges.update(car, 1 / 60);
  assert.equal(nodes.get('gearRail')?.dataset.shiftDirection, 'up');
  assert.ok(nodes.get('gearRail')?.classList.contains('shifting'));
  assert.equal(nodes.get('gear')?.getAttribute('opacity'), '0.00');
  assert.equal(nodes.get('gear')?.textContent, '1');
  for (let i = 0; i < 24; i++) gauges.update(car, 1 / 60);
  assert.equal(nodes.get('gear')?.textContent, '2');
  assert.equal(nodes.get('gear')?.getAttribute('opacity'), '1.00');
  assert.notEqual(nodes.get('plate')?.getAttribute('transform'), plate);
  assert.ok(!nodes.get('gearRail')?.classList.contains('shifting'));
  assert.equal(nodes.get('shift')?.textContent, 'TROCA PERFEITA');
  assert.notEqual(nodes.get('needle')?.getAttribute('transform'), before);
  car.speed = 7.4;
  gauges.update(car, 1 / 60);
  assert.equal(nodes.get('speed')?.textContent, '007', 'the box always lights three digits');
});

test('R400: the shift animation empties the plate, slides it and shows the new gear within a quarter of a second', () => {
  assert.deepEqual([shiftPose(0).number, shiftPose(0).travel, shiftPose(0).showsNew], [1, 0, false]);
  let last = 0;
  for (let t = 0; t <= SHIFT_ANIMATION.end; t += 1 / 120) {
    const pose = shiftPose(t);
    assert.ok(pose.travel >= last && pose.travel <= 1 && pose.number >= 0 && pose.number <= 1);
    if (pose.travel > 0 && pose.travel < 1) assert.equal(pose.number, 0, 'no number rides on the moving plate');
    last = pose.travel;
  }
  const end = shiftPose(SHIFT_ANIMATION.end);
  assert.deepEqual([end.number, end.travel, end.showsNew], [1, 1, true]);
  assert.ok(SHIFT_ANIMATION.end <= .27);
  for (const gears of [5, 6, 7]) {
    const angles = Array.from({ length: gears }, (_, index) => gearAngle(index + 1, gears));
    assert.ok(angles.every((angle, index) => !index || Math.sign(angle - angles[index - 1]) === Math.sign(angles[1] - angles[0])));
  }
});
