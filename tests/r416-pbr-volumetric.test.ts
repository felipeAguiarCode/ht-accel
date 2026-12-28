import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CIRCUITS } from '../src/circuits';
import { PLASTIC, mouldedMaterial, mouldedUniforms } from '../src/procedural/orangeTrack/surface';
import { kingdomRock, stonework } from '../src/procedural/kingdoms/rock';
import { addAirLight, collectAirLights } from '../src/render/airLights';
import { createAtmosphere } from '../src/render/atmosphere';
import { applySurfaces } from '../src/render/pbr';
import { AIR_LIGHTS, SHAFT_LAYER, VOLUMETRIC, createVolumetric, lampInHaze, type AirFrame } from '../src/render/volumetric';

/** The fragment shader a material ends up with, with the chunks of three.js still named. */
function compiled(material: THREE.Material, kind: 'standard' = 'standard') {
  const library = THREE.ShaderLib[kind];
  const shader = { uniforms: {}, vertexShader: library.vertexShader, fragmentShader: library.fragmentShader } as THREE.WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, null as unknown as THREE.WebGLRenderer);
  return shader;
}

test('R416: track and scenery keep the roughness and the metal they were authored with', () => {
  const steel = new THREE.MeshStandardMaterial({ color: '#8090a0', metalness: .9, roughness: .3, flatShading: true });
  const root = new THREE.Group();
  const a = new THREE.Mesh(new THREE.BoxGeometry(), steel), b = new THREE.Mesh(new THREE.BoxGeometry(), steel);
  root.add(a, b);
  applySurfaces(root, new Map());
  const material = a.material as THREE.MeshStandardMaterial;
  assert.ok(material instanceof THREE.MeshStandardMaterial && !(material as unknown as THREE.MeshToonMaterial & { isMeshToonMaterial?: boolean }).isMeshToonMaterial);
  assert.equal(material.metalness, .9);
  assert.equal(material.roughness, .3);
  assert.equal(b.material, material, 'shared materials stay shared');
  assert.notEqual(material, steel, 'the authored material is left alone');
  const { fragmentShader, uniforms } = compiled(material);
  assert.match(fragmentShader, /RE_Direct surfaceLamp/);
  assert.match(fragmentShader, /radiance \*= surfaceLight\.w/, 'the reflection of the HDRI sky is used');
  assert.ok(uniforms.surfaceLight && uniforms.surfaceGloss);
});

test('R416: cars keep their own PBR materials, and unlit things stay unlit', () => {
  const paint = new THREE.MeshPhysicalMaterial({ clearcoat: 1 }), car = new THREE.Group();
  car.userData.originalVehicleSurface = true;
  const body = new THREE.Mesh(new THREE.BoxGeometry(), paint);
  car.add(body);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()), glow = sign.material;
  const root = new THREE.Group().add(car, sign);
  applySurfaces(root, new Map());
  assert.equal(body.material, paint);
  assert.equal(sign.material, glow);
});

test('R416: only solid scenery of a course cuts beams out of the haze', () => {
  const world = new THREE.Group(), studio = new THREE.Group();
  const wall = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  const solid = wall(), glass = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ transparent: true, opacity: .4 })), prop = wall();
  world.userData.cutsBeams = true;
  world.add(new THREE.Group().add(solid), glass);
  studio.add(prop);
  const layer = new THREE.Layers();
  layer.set(SHAFT_LAYER);
  applySurfaces(world, new Map());
  applySurfaces(studio, new Map());
  assert.ok(solid.layers.test(layer) && solid.layers.isEnabled(0), 'drawn in the picture and in the map of the beams');
  assert.ok(!glass.layers.test(layer) && !prop.layers.test(layer));
});

test('R416: rock and moulded plastic give the light a relief and a roughness of their own', () => {
  const rock = new THREE.Mesh(new THREE.BoxGeometry(), kingdomRock()), cliff = new THREE.Mesh(new THREE.BoxGeometry(), stonework(new THREE.MeshStandardMaterial()));
  applySurfaces(new THREE.Group().add(rock, cliff), new Map());
  const walls = compiled(rock.material), islet = compiled(cliff.material);
  for (const { fragmentShader } of [walls, islet]) {
    assert.match(fragmentShader, /roughnessFactor \*= stoneRough/);
    assert.match(fragmentShader, /normal = leanNormal\(normal, stoneSlope\)/);
    assert.ok(fragmentShader.indexOf('vec3 leanNormal') < fragmentShader.indexOf('leanNormal(normal, stoneSlope)'));
  }
  assert.match(walls.vertexShader, /attribute float heat/);
  assert.match(walls.fragmentShader, /CRACKED = 1\./);
  assert.match(islet.vertexShader, /const float heat = 0\./, 'a rock without the lava attribute needs none');
  assert.match(islet.fragmentShader, /CRACKED = 0\./);
  assert.notEqual((rock.material as THREE.Material).customProgramCacheKey(), (cliff.material as THREE.Material).customProgramCacheKey());
  const uniforms = mouldedUniforms({ piece: 40, first: 0, finishes: ['orange'], warning: [false] }, 9, 10, { length: 1000 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(), mouldedMaterial(uniforms, {}));
  applySurfaces(deck, new Map());
  const { fragmentShader } = compiled(deck.material);
  assert.match(fragmentShader, /roughnessFactor = deckRough/);
  assert.match(fragmentShader, /normal = leanAlong\(normal, vDeck, deckSlope\)/);
  assert.ok(PLASTIC.clean < PLASTIC.scuffed && PLASTIC.clean > .15, 'the racing line is worn, and the clean plastic is satin, not a mirror');
});

test('R416: the glow of a lamp in the haze is the exact sum along the ray', () => {
  const sum = (distance: number, along: number, end: number) => {
    let total = 0;
    const steps = 40000;
    for (let i = 0; i < steps; i++) { const t = (i + .5) / steps * end; total += end / steps / (distance ** 2 + (t - along) ** 2); }
    return total;
  };
  for (const [distance, along, end] of [[3, 40, 200], [12, 60, 45], [8, -20, 300], [25, 10, 10]]) {
    const exact = lampInHaze(distance, along, end);
    assert.ok(Math.abs(exact - sum(distance, along, end)) < exact * .002, `${distance}, ${along}, ${end}`);
  }
  assert.ok(lampInHaze(5, 80, 60) < lampInHaze(5, 80, 120) * .2, 'a wall in front of the lamp hides its glow');
});

test('R416: the glows of a course are found in the world, the signs of the gates among them', () => {
  const root = new THREE.Group(), chunk = new THREE.Group(), gate = new THREE.Group();
  chunk.position.set(100, 5, -40);
  chunk.rotation.y = Math.PI / 2;
  addAirLight(chunk, { x: 0, y: 2, z: 10, color: '#ff4a10', power: .4, radius: 30 });
  gate.position.set(0, 1, 500);
  gate.userData.gantryLight = { height: 9, color: '#22e6ff' };
  root.add(chunk, gate);
  const [lava, sign] = collectAirLights(root);
  assert.ok(lava.position.distanceTo(new THREE.Vector3(110, 7, -40)) < 1e-6);
  assert.equal(lava.carry, 260);
  assert.ok(sign.position.distanceTo(new THREE.Vector3(0, 10, 500)) < 1e-6);
  assert.ok(sign.power < lava.power, 'a sign tints the air, it does not cover the track');
  assert.ok(AIR_LIGHTS >= 8);
});

test('R416: every circuit has haze that receives light and never hides the track', () => {
  const atmosphere = createAtmosphere();
  for (const { id, profile } of CIRCUITS) for (let share = 0; share <= 1; share += .05) {
    const { haze, hazeHeight, key, keyIntensity } = atmosphere.get(share * profile.length, id);
    assert.ok(haze >= 1 && haze <= 2.2 && hazeHeight >= 60, `${id} at ${share.toFixed(2)}: ${haze}/km, ${hazeHeight} m`);
    // The brightest the haze can get beside the sun, 60 m ahead: the car and the bend behind it still show.
    const { forward: g, even, sun, hold, gaps } = VOLUMETRIC;
    const phase = ((1 - g * g) / (1 - g) ** 3 * (1 - even) + even) / (4 * Math.PI);
    const raw = Math.max(key.r, key.g, key.b) * keyIntensity * sun * gaps.y * phase * haze / 1000 * 60;
    assert.ok(raw / (1 + hold * raw) < .5, `${id} at ${share.toFixed(2)}: ${(raw / (1 + hold * raw)).toFixed(2)}`);
  }
});

test('R416: the map of the beams never draws the scene of the race itself, and only now and then', () => {
  const scene = new THREE.Scene(), wall = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()), sun = new THREE.DirectionalLight();
  scene.background = new THREE.Color('#123456');
  scene.add(wall, sun);
  const drawnScenes: { scene: THREE.Object3D; things: number }[] = [];
  let target: THREE.WebGLRenderTarget | null = null;
  const renderer = {
    autoClear: true, shadowMap: { enabled: true },
    getRenderTarget: () => target, setRenderTarget: (next: THREE.WebGLRenderTarget | null) => { target = next; },
    render: (what: THREE.Object3D) => { if ((what as THREE.Scene).isScene) drawnScenes.push({ scene: what, things: what.children.length }); },
  } as unknown as THREE.WebGLRenderer;
  const air = createVolumetric(renderer, scene), camera = new THREE.PerspectiveCamera(), depth = new THREE.Texture();
  const frame: AirFrame = {
    sun, direction: new THREE.Vector3(-.46, .36, .88).normalize(), color: new THREE.Color(1, 1, 1), density: .001, ground: 0, height: 90,
    centre: new THREE.Vector3(), forward: new THREE.Vector3(0, 0, 1), time: 0, lights: [],
    headlamp: { position: new THREE.Vector3(), direction: new THREE.Vector3(0, 0, 1), strength: 0 },
  };
  for (let i = 0; i < 53; i++) { frame.centre.z = i; air.render(frame, camera, depth); }
  assert.equal(air.drawn, 3, 'at the start and after every 26 m');
  // three.js keeps the lamps it last saw per scene: this camera sees none, and the race's scene must not learn that.
  assert.ok(drawnScenes.length >= 3 && drawnScenes.every(drawn => drawn.scene !== scene && drawn.things === 2));
  assert.ok(wall.parent === scene && scene.children.length === 2 && scene.background instanceof THREE.Color && !scene.overrideMaterial);
  assert.equal(target, null);
  assert.ok(renderer.autoClear);
  air.dispose();
});
