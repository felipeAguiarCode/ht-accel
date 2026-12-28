import assert from 'node:assert/strict';
import test from 'node:test';
import { defaults } from '../development/studio/defaults';
import { emptyCatalog } from '../src/content/catalog';

const base = await defaults();
const { validate } = await import(new URL('../development/studio/validation.mjs', import.meta.url).href);

test('publication rejects overlapping segments and out-of-order gear limits', () => {
  const doc = emptyCatalog();
  doc.cars.custom = { base: 'deora-ii', limits: [95, 85] };
  assert.throws(() => validate(doc, base), /marcha/);
  delete doc.cars.custom;
  const span = { start: 300, end: 600, radius: 200, turn: 1, grade: 1 };
  doc.tracks.custom = { base: 'forja-solar', segments: [span, { ...span, start: 550, end: 850 }] };
  assert.throws(() => validate(doc, base), /início/);
});
test('camera publication accepts legacy clips and scoped mounts, and rejects invalid rotations', () => {
  const doc = emptyCatalog();
  doc.cameras.outrun = { clips: { race: [{ time: 0, position: [0, 2, -6], target: [0, 1, 3], fov: 62 }] } };
  const mount = { position: [2, 1, 0], rotation: [0, 0, 0, 1], fov: -3 } as const;
  doc.cameras['outrun/rd-02'] = {
    mount: { position: [...mount.position], rotation: [...mount.rotation], fov: mount.fov },
  };
  const frame = doc.cameras.outrun.clips!.race[0];
  assert.equal(validate(doc, base), doc);
  frame.roll = -0.25;
  assert.equal(validate(doc, base), doc);
  const authored = doc.cameras['outrun/rd-02'].mount!;
  authored.rotation = [0, 0, 0, 0.5];
  assert.throws(() => validate(doc, base), /rotação/i);
  authored.rotation = [0, 0, 0, NaN];
  assert.throws(() => validate(doc, base));
});
test('draft headlights and tail lights validate zero intensity, independent coordinates and optical overrides', () => {
  const doc = emptyCatalog();
  doc.cars['deora-ii'] = {
    base: 'deora-ii',
    frontRight: [-0.6, 0.5, 2],
    rearRight: [-0.7, 0.6, -2],
    lighting: { frontIntensity: 0, rearHalo: 1.5, brakeIntensity: 3, frontColor: '#efc245' },
  };
  assert.equal(validate(doc, base), doc);
  doc.cars['deora-ii'].lighting!.beamIntensity = 4.1;
  assert.throws(() => validate(doc, base), /beamIntensity/);
  delete doc.cars['deora-ii'].lighting!.beamIntensity;
  doc.cars['deora-ii'].lighting!.frontColor = 'red';
  assert.throws(() => validate(doc, base), /Cor de luz/);
});
test('an ambient sound must reference credited media and stay inside its circuit', () => {
  const doc = emptyCatalog();
  const file = 'assets/mdk/media/' + 'a'.repeat(64) + '.ogg';
  doc.assets.ondas = { file, name: 'Ondas', author: 'Studio', license: 'CC0', source: 'Gravação original' };
  doc.audio.zones = [{ track: 'forja-solar', start: 40, end: 320, file, volume: 0.75 }];
  assert.equal(validate(doc, base), doc);
  doc.audio.zones[0].end = base.tracks.find((t) => t.id === 'forja-solar')!.length + 2;
  assert.throws(() => validate(doc, base), /fim/);
  doc.assets.ondas.author = '';
  assert.throws(() => validate(doc, base), /autor/);
});
