import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { REV_BLIPS } from '../src/audio/arcade';
import { ENGINE_PROFILES, engineMix, engineRecordingKey, engineRevId } from '../src/audio/engine';
import recordings from '../dist/assets/audio/engine/recorded/index.json';
import procedural from '../dist/assets/audio/engine/procedural/index.json';
import { CARS } from '../src/game';
import { vehicleSkins } from '../src/content/vehicleSetup';

const audio = new URL('../dist/assets/audio/', import.meta.url);

test('engine profiles resolve to packaged race loops and menu revs', () => {
  const files = new Map(recordings.files.map(file => [file.id, file]));
  const local = new Map(procedural.files.map(file => [file.id, file]));
  assert.equal(files.size, recordings.files.length);
  assert.equal(local.size, procedural.files.length);
  for (const car of CARS) {
    const key = engineRecordingKey(car.id);
    if (key === 'electric') {
      assert.equal(car.id, 'jaguar-vision-gt-coupe');
      assert.equal(engineRevId(car.id), undefined);
      continue;
    }
    const profile = ENGINE_PROFILES[key];
    assert.ok(profile.layers.length >= 3, car.id);
    assert.ok(profile.layers.every((layer, i) => i === 0 || layer.rpm > profile.layers[i - 1].rpm), car.id);
    for (const layer of profile.layers) {
      assert.equal((files.get(layer.id) ?? local.get(layer.id))?.loop, true, car.id);
      if (layer.coast) assert.equal(files.get(layer.coast)?.loop, true, car.id);
    }
    const preview = engineRevId(car.id);
    assert.ok(preview);
    assert.ok(files.get(preview)?.role === 'rev' || local.get(preview)?.role === 'ui-rev', car.id);
    if (local.has(preview)) for (const skin of vehicleSkins(car.id)) {
      const variant = ENGINE_PROFILES[engineRecordingKey(car.id, skin.id)];
      assert.ok(variant.layers.every(layer => local.get(layer.id)?.loop), skin.id);
      assert.equal(local.get(variant.rev)?.role, 'ui-rev', skin.id);
    }
  }
  for (const id of REV_BLIPS) assert.equal(files.get(id)?.role, 'rev');
  for (const asset of local.values()) {
    assert.equal(readFileSync(new URL(asset.file, audio)).toString('ascii', 0, 4), 'OggS', asset.id);
  }
  for (const asset of files.values()) {
    assert.ok(['CC0-1.0', 'CC-BY-3.0', 'PD-self'].includes(asset.license), asset.id);
    assert.ok(asset.credit && asset.source.startsWith('https://'), asset.id);
    const wav = readFileSync(new URL(asset.file, audio));
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF', asset.id);
    assert.equal(wav.readUInt32LE(24), 32000, asset.id);
    assert.ok(Math.abs((wav.length - 44) / 64000 - asset.duration) < 0.002, asset.id);
    if (asset.loop) {
      const seam = Math.abs(wav.readInt16LE(wav.length - 2) - wav.readInt16LE(44));
      assert.ok(seam < 6000, `${asset.id} has an audible discontinuity at its loop seam`);
    }
  }
});

test('the recorded RPM bands crossfade smoothly and settle on the closest end at idle and redline', () => {
  const layers = [{ id: 'low', rpm: 1000 }, { id: 'mid', rpm: 4000 }, { id: 'high', rpm: 8000 }];
  assert.deepEqual(engineMix(700, layers), { lower: 0, upper: 0, blend: 0 });
  assert.deepEqual(engineMix(2000, layers), { lower: 0, upper: 1, blend: 0.5 });
  assert.deepEqual(engineMix(4000, layers), { lower: 0, upper: 1, blend: 1 });
  assert.ok(engineMix(4010, layers).blend < 0.0001);
  assert.deepEqual(engineMix(9000, layers), { lower: 2, upper: 2, blend: 0 });
});
