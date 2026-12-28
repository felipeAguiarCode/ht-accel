import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { CIRCUITS } from '../src/circuits';
import { AIR, AIRS, SHAPES, amountAt, createAirParticles, windAt, type AirFrame } from '../src/render/airParticles';

const frame = (circuit: AirFrame['circuit'], x = 0, over: Partial<AirFrame> = {}): AirFrame => {
  const camera = new THREE.PerspectiveCamera(56, 16 / 9, .1, 1000);
  camera.position.set(x, 12, 40);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return { circuit, share: .1, camera, pixels: 1080, amount: 1, light: new THREE.Color(1, 1, 1), lamps: 0, cars: [], ...over };
};
const uniformsOf = (air: ReturnType<typeof createAirParticles>) => (air.object.material as THREE.ShaderMaterial).uniforms;

test('R426: every circuit has something of its own in the air, and no two the same', () => {
  const seen = new Set<string>();
  for (const { id } of CIRCUITS) {
    const { kinds } = AIRS[id];
    assert.ok(kinds.length >= 2 && kinds.length <= 4, id);
    assert.ok(Math.abs(kinds.reduce((sum, kind) => sum + kind.share, 0) - 1) < 1e-9, `${id}: the shares add up to the whole`);
    for (const kind of kinds) {
      assert.ok(kind.size[0] < kind.size[1] && kind.alpha > 0 && kind.alpha <= 1 && kind.shape in SHAPES, id);
      assert.ok(kind.box[0] >= 14 && kind.box[1] >= 6, `${id}: the box reaches past the car`);
    }
    seen.add(JSON.stringify(kinds.map(({ shape, tones }) => [shape, tones])));
  }
  assert.equal(seen.size, CIRCUITS.length);
  assert.ok(AIRS['reino-gelo'].kinds.some(kind => kind.shape === 'flake'));
  assert.ok(AIRS['reino-vulcao'].kinds.some(kind => kind.shape === 'ember' && kind.fall > 0), 'embers come down on the volcano');
});

test('R426: down the ice course the snow gives way to embers', () => {
  const [snow] = AIRS['reino-gelo'].kinds, ember = AIRS['reino-gelo'].kinds.find(kind => kind.shape === 'ember')!;
  assert.equal(amountAt(snow, .1), 1);
  assert.equal(amountAt(ember, .1), 0);
  assert.ok(amountAt(snow, .9) < .2);
  assert.equal(amountAt(ember, .9), 1);
  const middle = amountAt(ember, .47);
  assert.ok(middle > 0 && middle < 1, 'without a step');
});

test('R426: the graphics card works the particles out: one draw, nothing sent per particle', () => {
  const air = createAirParticles(), geometry = air.object.geometry as THREE.InstancedBufferGeometry;
  assert.deepEqual(Object.keys(geometry.attributes), ['position']);
  assert.equal(geometry.attributes.position.count, 4);
  assert.equal(geometry.instanceCount, AIR.count.high);
  const corners = geometry.attributes.position as THREE.BufferAttribute, { version } = corners;
  for (let i = 0; i < 30; i++) air.update(1 / 60, frame('reino-gelo', i));
  assert.equal(corners.version, version);
  assert.equal(air.count, AIR.count.high);
  air.setQuality('low');
  assert.equal(air.count, AIR.count.low);
  air.setDensity(.5);
  assert.equal(air.count, AIR.count.low / 2);
  const source = readFileSync(new URL('../src/render/airParticles.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /texture2D|TextureLoader|CanvasTexture|fetch\(/, 'drawn, not loaded');
});

test('R426: they stay in the world while the camera drives through them', () => {
  const air = createAirParticles(), kind = AIRS['forja-solar'].kinds[0], span = kind.box[0] * 2;
  // Where a particle of this kind is, worked out as the shader does (no wind: dt 0).
  const place = (x: number) => {
    air.update(0, frame('forja-solar', x));
    const { uOrigin, uCentre } = uniformsOf(air), half = span / 2;
    const at = (((.3 * span + uOrigin.value[0].x) % span) + span) % span - half;
    return x + uCentre.value[0].x + at;
  };
  const first = place(0);
  for (const x of [3, 7.5, 11, 400, 5000.25]) {
    const moved = (place(x) - first) / span;
    assert.ok(Math.abs(moved - Math.round(moved)) < 1e-5, `at ${x} m it is in the same place, or a whole box away`);
  }
});

test('R426: a pause holds them, a tunnel hides them, a cut does not smear them', () => {
  const air = createAirParticles();
  for (let i = 0; i < 40; i++) air.update(1 / 60, frame('reino-vulcao', i * 1.2));
  const { uTime, uMove, uOrigin, uAmount } = uniformsOf(air);
  assert.ok(uMove.value[0].length() > .5, 'streaks at 260 km/h');
  const held = [uTime.value, uMove.value[0].x, uOrigin.value[0].x];
  air.update(0, frame('reino-vulcao', 39 * 1.2));
  assert.deepEqual([uTime.value, uMove.value[0].x, uOrigin.value[0].x], held);
  air.update(1 / 60, frame('reino-vulcao', 900));
  assert.ok(uMove.value[0].length() < .2, 'the camera was put elsewhere');
  air.update(1 / 60, frame('reino-vulcao', 900, { amount: 0 }));
  assert.equal(uAmount.value, 0);
  assert.equal(air.count, 0);
  air.hide();
  assert.equal(air.object.visible, false);
});

test('R426: the wind blows, turns and gusts', () => {
  const air = AIRS['reino-gelo'], speeds = Array.from({ length: 200 }, (_, i) => windAt(air, i).length());
  assert.ok(Math.min(...speeds) >= air.wind - 1e-9);
  assert.ok(Math.max(...speeds) > air.wind + air.gust * .5);
});
