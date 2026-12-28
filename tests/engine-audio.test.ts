import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { REV_BLIPS } from '../src/audio/arcade';
import { ENGINE_PROFILES, engineMix, engineRecordingKey, engineRevId } from '../src/audio/engine';
import procedural from '../dist/assets/audio/engine/procedural/index.json';
import { CARS } from '../src/game';
import { vehicleSkins } from '../src/content/vehicleSetup';

const audio = new URL('../dist/assets/audio/', import.meta.url);

test('engine profiles resolve to our own race loops and menu revs', () => {
  const files = new Map(procedural.files.map(file => [file.id, file]));
  assert.equal(files.size, procedural.files.length);
  for (const car of CARS) {
    const profile = ENGINE_PROFILES[engineRecordingKey(car.id)];
    assert.ok(profile.layers.length >= 3, car.id);
    assert.ok(profile.layers.every((layer, i) => i === 0 || layer.rpm > profile.layers[i - 1].rpm), car.id);
    assert.equal(files.get(engineRevId(car.id)!)?.role, 'ui-rev', car.id);
    for (const skin of [undefined, ...vehicleSkins(car.id).map(each => each.id)]) {
      const variant = ENGINE_PROFILES[engineRecordingKey(car.id, skin)];
      assert.ok(variant.layers.every(layer => files.get(layer.id)?.loop), `${car.id} ${skin}`);
      assert.equal(files.get(variant.rev)?.role, 'ui-rev', `${car.id} ${skin}`);
    }
  }
  for (const { id, at, gain } of REV_BLIPS) {
    const rev = files.get(id);
    assert.equal(rev?.role, 'ui-rev', id);
    assert.ok(at >= 0 && at < rev!.duration && gain > 0 && gain < 2, id);
  }
  for (const file of files.values()) assert.equal(readFileSync(new URL(file.file, audio)).toString('ascii', 0, 4), 'OggS', file.id);
});

test('the recorded RPM bands crossfade smoothly and settle on the closest end at idle and redline', () => {
  const layers = [{ id: 'low', rpm: 1000 }, { id: 'mid', rpm: 4000 }, { id: 'high', rpm: 8000 }];
  assert.deepEqual(engineMix(700, layers), { lower: 0, upper: 0, blend: 0 });
  assert.deepEqual(engineMix(2000, layers), { lower: 0, upper: 1, blend: 0.5 });
  assert.deepEqual(engineMix(4000, layers), { lower: 0, upper: 1, blend: 1 });
  assert.ok(engineMix(4010, layers).blend < 0.0001);
  assert.deepEqual(engineMix(9000, layers), { lower: 2, upper: 2, blend: 0 });
});
