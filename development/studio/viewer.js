import * as THREE from 'three';
import { createGarageLights } from './garage-lights.js';
import { createGarageMotion } from './garage-motion.ts';
import { rearSurface } from '../../src/render/vehicleOptics.ts';
import { assignWheelNodes, wheelCandidates, paintMaterialOf } from '../../src/content/vehicleRig.ts';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createSourceCar, loadSourceCar, sourceCarOf } from '../../src/render/proceduralCar';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createTurntableStudio } from '../../src/render/turntableStudio.ts';
import { sceneryGeometry } from '../../src/procedural/sceneryRecipes.ts';
import { createPlantPreview, vegetationSpecies } from '../../src/procedural/vegetation.ts';
import { createSceneryMaterial } from '../../src/procedural/sceneryMaterial.ts';

export function createViewer(host, onPosition, onLoad) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(38, 1, 0.04, 400);
  const lights = createGarageLights(scene);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.maxPolarAngle = Math.PI * 0.51;
  const pmrem = new THREE.PMREMGenerator(renderer),
    room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.045);
  scene.environment = env.texture;
  room.dispose();
  pmrem.dispose();
  const grid = new THREE.GridHelper(60, 60, 0x877365, 0x636266);
  grid.material.transparent = true;
  grid.material.opacity = 0.28;
  scene.add(grid);
  const showroom = createTurntableStudio();
  showroom.group.position.y = -0.018;
  scene.add(showroom.group);
  // Soft contact shadow under the model, kept on the garage floor while the wheels are edited.
  const stamp = document.createElement('canvas');
  stamp.width = stamp.height = 128;
  const ink = stamp.getContext('2d'),
    gradient = ink.createRadialGradient(64, 64, 6, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(0,0,0,.76)');
  gradient.addColorStop(0.55, 'rgba(0,0,0,.5)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ink.fillStyle = gradient;
  ink.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(stamp),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  shadow.visible = false;
  scene.add(shadow);
  const sun = new THREE.DirectionalLight(0xfff4eb, 1.75);
  sun.position.set(4, 5, 5);
  const fill = new THREE.HemisphereLight(0xd9f7ff, 0x4a4143, 1.9);
  scene.add(sun, fill);
  function lightBench(simulating) {
    sun.intensity = simulating ? 0.65 : 1.75;
    fill.intensity = simulating ? 0.5 : 1.9;
    scene.environmentIntensity = simulating ? 0.38 : 1;
  }
  const loader = new GLTFLoader();
  const pivot = new THREE.Object3D();
  scene.add(pivot);
  const gizmo = new TransformControls(camera, renderer.domElement);
  gizmo.setMode('translate');
  gizmo.setSpace('local');
  gizmo.setSize(0.72);
  scene.add(gizmo.getHelper());
  gizmo.addEventListener('objectChange', () => lights.move(pivot.position.toArray()));
  gizmo.addEventListener('dragging-changed', (e) => {
    orbit.enabled = !e.value;
    if (!e.value && marker)
      onPosition(
        marker,
        pivot.position.toArray().map((v) => +v.toFixed(3)),
      );
  });
  let model,
    root,
    motion,
    measuredRear,
    loadedFile,
    clips = [],
    wheels = {},
    origins = {},
    marker = '',
    length = 4,
    request = 0,
    key = '',
    kind = 'parado',
    active = true;
  let choices = [],
    paints = [];
  const fit = (aspect) => Math.min(2.8, Math.max(1, 1.25 / aspect));
  function reset(view = 'perspective') {
    const [x, y, z] = {
      perspective: [0.82, 0.42, 0.99],
      front: [0, 0.24, 1.5],
      side: [1.6, 0.24, 0],
      rear: [0, 0.24, -1.5],
    }[view];
    camera.position.set(length * x, length * y, length * z);
    orbit.target.set(0, length * 0.14, 0);
    camera.position.sub(orbit.target).multiplyScalar(fit(camera.aspect)).add(orbit.target);
    orbit.update();
  }
  function clean() {
    gizmo.detach();
    marker = '';
    motion?.dispose();
    motion = undefined;
    lights.hide();
    loadedFile = undefined;
    measuredRear = undefined;
    scene.add(pivot);
    if (model) {
      scene.remove(model);
      const disposed = new Set();
      model.traverse((obj) => {
        for (const mat of [].concat(obj.material ?? [])) {
          for (const value of Object.values(mat))
            if (value?.isTexture && !disposed.has(value)) {
              disposed.add(value);
              value.dispose();
            }
          if (!disposed.has(mat)) {
            disposed.add(mat);
            mat.dispose();
          }
        }
        obj.geometry?.dispose();
      });
    }
    model = null;
    shadow.visible = false;
    wheels = {};
    origins = {};
    clips = [];
  }
  async function load(file, size, asset = false, mapping, rear, procedural) {
    const next = (procedural ?? file) + '|' + size + '|' + asset + '|' + JSON.stringify([mapping, rear]);
    if (next === key) return;
    key = next;
    const token = ++request;
    clean();
    let g;
    if (procedural) {
      const species = vegetationSpecies(procedural);
      if (species) g = { scene: createPlantPreview(species), animations: [] };
      else {
        const geometry = sceneryGeometry(procedural);
        if (!geometry) throw new Error('Cenário procedural desconhecido');
        const ink = createSceneryMaterial(procedural === 'touge_station', true);
        const scene = new THREE.Group();
        scene.add(new THREE.Mesh(geometry, ink.material));
        g = { scene, animations: [] };
      }
    } else if (file.startsWith('cars/')) {
      const car = { id: file.slice(5, -3), modelPath: file };
      await loadSourceCar(car);
      g = { scene: createSourceCar(car), animations: [] };
    } else g = await loader.loadAsync('/' + file);
    if (token !== request) {
      g.scene.traverse((o) => o.geometry?.dispose());
      return;
    }
    root = g.scene;
    const source = sourceCarOf(root);
    const bounds = new THREE.Box3().setFromObject(root),
      s = bounds.getSize(new THREE.Vector3());
    const factor = size / (asset ? Math.max(s.x, s.y, s.z, 0.01) : Math.max(s.z, 0.01));
    if (!source) root.scale.multiplyScalar(factor);
    bounds.setFromObject(root);
    const center = bounds.getCenter(new THREE.Vector3());
    if (!source) root.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z));
    model = new THREE.Group();
    model.add(root, pivot);
    scene.add(model);
    model.updateMatrixWorld(true);
    length = size;
    const footprint = bounds.getSize(new THREE.Vector3());
    shadow.scale.set(footprint.x * 1.6, footprint.z * 1.4, 1);
    shadow.visible = true;
    choices = asset
      ? []
      : [...wheelCandidates(root)].map(([path, node]) => [path, (node.name || node.type) + ' · ' + path]);
    paints = [];
    root.traverse((node) => {
      for (const material of [].concat(node.material ?? []))
        if (material.color && !paints.some((p) => p.mat === material))
          paints.push({ mat: material, original: material.color.clone(), map: material.map });
    });
    if (!source) assignWheelNodes(root, mapping);
    root.traverse((node) => {
      const m = /^(?:rc_wheel|Wheel)_([FR][LR])$/.exec(node.name);
      if (m && !wheels[m[1]]) {
        wheels[m[1]] = node;
        origins[m[1]] = model.worldToLocal(node.getWorldPosition(new THREE.Vector3())).toArray();
      }
    });
    loadedFile = file;
    if (rear)
      measuredRear = {
        left: rearSurface(root, size, rear[0], rear[1], 0.027).toArray(),
        right: rearSurface(root, size, -rear[0], rear[1], 0.027).toArray(),
      };
    clips = g.animations;
    motion = createGarageMotion(model, root, wheels, clips);
    motion.select(kind);
    reset();
    onLoad(
      Object.keys(wheels),
      clips.map((c) => c.name),
    );
  }
  const size = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    const aspect = w / h;
    camera.position
      .sub(orbit.target)
      .multiplyScalar(fit(aspect) / fit(camera.aspect))
      .add(orbit.target);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  });
  size.observe(host);
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!active || !host.clientWidth) return;
    motion?.update(dt);
    lights.update(camera, model?.rotation.y ?? 0, kind === 'freio');
    orbit.update();
    renderer.render(scene, camera);
  });
  return {
    load,
    reset,
    metricFloor(enabled) {
      grid.visible = enabled;
      showroom.group.visible = !enabled;
    },
    get choices() {
      return choices;
    },
    paint(car, base, color) {
      for (const { mat, original, map } of paints) {
        if (mat.name !== paintMaterialOf(car, base)) continue;
        mat.color.copy(original);
        const old = mat.map;
        mat.map = map;
        if (color) {
          mat.color.set(color);
          if (base !== 'ferrari-488') mat.map = null;
        }
        if (old !== mat.map) mat.needsUpdate = true;
      }
    },
    get origins() {
      return origins;
    },
    get clips() {
      return clips.map((c) => c.name);
    },
    frame() {
      return { position: camera.position.toArray(), target: orbit.target.toArray(), fov: camera.fov };
    },
    enable(value) {
      active = value;
      if (!value) lights.hide();
    },
    camera(frame) {
      if (!frame) return;
      camera.position.fromArray(frame.position);
      orbit.target.fromArray(frame.target);
      camera.fov = frame.fov;
      camera.updateProjectionMatrix();
      orbit.update();
    },
    animate(value) {
      kind = value;
      motion?.select(value);
    },
    lighting(car, edit, points, marker, simulate, brake) {
      lightBench(simulate);
      lights.configure(car, edit, points, marker, simulate, brake);
    },
    hideLights() {
      lights.hide();
      lightBench(false);
    },
    measuredRear(file) {
      return file === loadedFile ? measuredRear : undefined;
    },
    point(id, p) {
      marker = id;
      gizmo.detach();
      if (id && p) {
        pivot.position.fromArray(p);
        gizmo.attach(pivot);
      }
    },
    wheels(points = {}) {
      if (!model) return;
      model.updateMatrixWorld(true);
      for (const [id, node] of Object.entries(wheels)) {
        node.position.copy(
          node.parent.worldToLocal(model.localToWorld(new THREE.Vector3(...(points[id] ?? origins[id])))),
        );
      }
    },
    clear() {
      ++request;
      key = '';
      clean();
    },
  };
}
