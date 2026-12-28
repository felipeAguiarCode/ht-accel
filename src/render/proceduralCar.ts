import * as THREE from 'three';
import type { BuiltCar, CarSpec, Paint, Part } from '../../source-assets/procedural-cars/shared/types';
import type { CarConfig } from '../game';
import { FACTORY_SETUP, hasSoftTop, selectedVehicleSkin, SPORT_SETUP, vehicleOptions, type VehicleAction, type VehicleSetup } from '../content/vehicleSetup';
import { collectResources, emptyResources } from './dispose';
import { heritageSkins } from '../content/heritageSkins';
import { vehicleLivery } from './vehicleLivery';
import { applyClearCoat } from './clearCoat';
import { batchCar } from './carBatch';
import type { VehicleReflections } from './vehicleReflections';

interface SourceRig {
  steer?: (direction: number) => void;
  setDisplay?: (rpm: number, load: number) => void;
  setBass?: (level: number) => void;
  setRearSteer?: (enabled: boolean) => void;
  fan?: THREE.Object3D;
}

interface SourceSpec extends CarSpec {
  build: (viewer: Parameters<CarSpec['build']>[0]) => BuiltCar & {
    rig: SourceRig;
    setSkin?(skin: string): number;
    setPaintColor?(color: string, index: number): void;
    lampModes?(): { low: boolean; high: boolean; fog: boolean };
    supportsAction?(action: VehicleAction): boolean;
    resetAccessories?(): void;
  };
}

interface SourceModule {
  default: (document: Document, window: EventTarget, performance: { now: () => number }) => SourceSpec;
  meta: { lights?: boolean };
  prepare?(): Promise<void>;
  release?(): void;
}

const modules = new Map<string, Promise<SourceModule>>();
const loaded = new Map<string, SourceModule>();
const instances = new WeakMap<THREE.Object3D, ReturnType<typeof mountSourceCar>>();
const standard: Paint[] = [
  { label: 'Prata titânio', finish: 0xb3bac5, swatch: '#c7d0da' },
  { label: 'Vermelho Ímola', finish: 0xc30a16, swatch: '#e61a20' },
  { label: 'Amarelo Modena', finish: 0xffb809, swatch: '#ffc221' },
  { label: 'Azul meia-noite', finish: 0x124699, swatch: '#226cce' },
  { label: 'Grafite', finish: 0x232733, swatch: '#353945' },
];

export async function loadSourceCar(car: CarConfig): Promise<SourceModule> {
  let request = modules.get(car.id);
  if (!request) {
    const url = new URL(car.modelPath, import.meta.url);
    url.search = new URL(import.meta.url).search;
    request = (import(url.href) as Promise<SourceModule>).catch(error => {
      modules.delete(car.id);
      throw error;
    });
    modules.set(car.id, request);
  }
  const module = await request;
  await module.prepare?.();
  loaded.set(car.id, module);
  return module;
}

export function releaseSourceCar(id: string): void { loaded.get(id)?.release?.(); }

export function createSourceCar(car: CarConfig, reflections?: VehicleReflections): THREE.Group {
  const source = loaded.get(car.id);
  if (!source) throw Error(`Source car ${car.id} was not loaded`);
  const instance = mountSourceCar(car.id, source, reflections);
  instances.set(instance.model, instance);
  return instance.model;
}

export const sourceCarOf = (model: THREE.Object3D | undefined) => model && instances.get(model);

const smooth = (t: number) => t * t * (3 - 2 * t);
interface PartState { part: Part; open: boolean; amount: number }

function mountSourceCar(id: string, source: SourceModule, reflections?: VehicleReflections) {
  // Original presets communicate through buttons. Keep these controls off the page and the
  // standalone listener scope local so a player, a preview and a rival can coexist.
  const local = document.implementation.createHTMLDocument();
  const localWindow = Object.assign(new EventTarget(), {
    setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window),
  });
  const buttons = new Map<string, HTMLButtonElement>();
  const element = (name: string) => {
    let button = buttons.get(name);
    if (!button) {
      button = local.createElement('button');
      button.id = name;
      button.append(local.createElement('span'));
      local.body.append(button);
      buttons.set(name, button);
    }
    return button;
  };
  local.getElementById = element;
  let clock = 0;
  const spec = source.default(local, localWindow, { now: () => clock });
  const paints = spec.paints ?? standard;
  let paintIndex = 0;
  let setupPaint = 0;
  let selectedPose = 0;
  const authoredLights = source.meta.lights !== false;
  let lamps = authoredLights;
  let brake = false;
  let previousBrake = false;
  let lightOverride: boolean | null = null;
  let automaticLights: boolean | undefined;
  let activeSetup = '';
  let activeSkin = 'original';
  let edition = FACTORY_SETUP.edition;
  let activePaint: string | null | undefined;
  let mixer: THREE.AnimationMixer | undefined;
  let displayTime = 0;
  const parts = new Map<string, PartState>();
  const built = spec.build({
    request() {}, note() {},
    go(index) { selectedPose = index; built.onView?.(index); },
    isOpen: button => parts.get(button)?.open ?? false,
    amount: button => parts.get(button)?.amount ?? 0,
    setPart,
    paintIndex: () => paintIndex,
    lit: () => lamps,
    selected: index => selectedPose === index,
  });
  const displayControl = built.controls?.find(control => control.states?.length && control.set);
  let displayMode = -1;

  function setPart(name: string, open: boolean) {
    const entry = parts.get(name);
    if (!entry || entry.open === open) return;
    entry.open = open;
    if (!open && entry.part.darkWhenClosed && lamps) setLights(false, false);
    element(name).setAttribute('aria-pressed', String(open));
    built.changed?.();
  }

  function setLights(on: boolean, follow = true) {
    if (lamps !== on) built.lights(on, brake);
    lamps = on;
    element('bulbs').setAttribute('aria-pressed', String(on));
    if (follow) for (const { part } of parts.values()) if (part.followLights) setPart(part.button, on);
    built.changed?.();
  }

  for (const part of built.parts ?? []) {
    const open = !!part.initial;
    parts.set(part.button, { part, open, amount: Number(open) });
    const button = element(part.button);
    button.setAttribute('aria-pressed', String(open));
    button.onclick = () => part.press ? part.press() : setPart(part.button, !parts.get(part.button)!.open);
  }
  for (const action of built.actions ?? []) element(action.button).onclick = () => action.run();

  function applyPaint(index: number) {
    const paint = paints[index];
    if (!paint) return;
    if (paint.finish !== undefined) built.paint.color.setHex(paint.finish);
    built.setPaint?.(index);
    if (paint.metalness !== undefined) built.paint.metalness = paint.metalness;
    if (paint.iridescence !== undefined && built.paint instanceof THREE.MeshPhysicalMaterial) built.paint.iridescence = paint.iridescence;
    paintIndex = index;
    built.changed?.();
  }

  const swatches = element('swatches');
  swatches.replaceChildren(...paints.map((_, index) => {
    const button = local.createElement('button');
    button.onclick = () => applyPaint(index);
    return button;
  }));
  element('bulbs').onclick = () => setLights(!lamps);
  built.lights(lamps, false);
  built.changed?.();

  const model = new THREE.Group();
  const shell = new THREE.Group();
  const axis = new THREE.Group();
  model.add(shell);
  shell.add(axis);
  axis.rotation.y = Math.PI / 2;
  axis.add(built.car);
  model.updateMatrixWorld(true);

  const resources = emptyResources();
  const livery = vehicleLivery(id, built.car, built.paint, resources);
  const mounts = new WeakMap<THREE.Object3D, { correction: THREE.Group; basis: THREE.Matrix4; inverse: THREE.Matrix4 }>();
  const shellInverse = new THREE.Matrix4();
  let wheelMounts: NonNullable<ReturnType<typeof mounts.get>>[] = [];
  function wheelMount(hub: THREE.Object3D) {
    const cached = mounts.get(hub);
    if (cached) return cached;
    const parent = hub.parent!;
    parent.updateWorldMatrix(true, false);
    const basis = new THREE.Matrix4().copy(shell.matrixWorld).invert().multiply(parent.matrixWorld);
    const correction = new THREE.Group();
    correction.matrixAutoUpdate = false;
    parent.add(correction);
    correction.add(hub);
    const mount = { correction, basis, inverse: basis.clone().invert() };
    mounts.set(hub, mount);
    return mount;
  }
  function mountWheels(): void {
    wheelMounts = [];
    for (const suffix of ['FL', 'FR', 'RL', 'RR']) {
      const hub = built.car.getObjectByName(`Hub_${suffix}`);
      if (hub) wheelMounts.push(wheelMount(hub));
    }
    collectResources(built.car, resources);
  }
  function stabilizeWheels(): void {
    shell.updateMatrix();
    shellInverse.copy(shell.matrix).invert();
    for (const { correction, basis, inverse } of wheelMounts) {
      correction.matrix.copy(inverse).multiply(shellInverse).multiply(basis);
      correction.matrixWorldNeedsUpdate = true;
    }
  }
  const bounds = new THREE.Box3().setFromObject(axis);
  model.userData.size = bounds.getSize(new THREE.Vector3());
  bounds.getCenter(axis.position).negate();
  axis.position.y = 0;
  model.updateMatrixWorld(true);

  // R422: from here on the opaque parts are drawn together.
  const batch = batchCar(model, resources);

  function updateParts(dt: number, instant = false) {
    for (const state of parts.values()) {
      const { part, amount, open } = state;
      const target = Number(open);
      if (amount === target) continue;
      const step = instant || !part.duration ? 1 : dt * 1000 / part.duration;
      state.amount = target > amount ? Math.min(target, amount + step) : Math.max(target, amount - step);
      part.set(part.linear ? state.amount : smooth(state.amount));
    }
  }

  function stopDisplay() {
    if (!mixer) return;
    mixer.stopAllAction();
    mixer.uncacheRoot(built.car);
    mixer = undefined;
  }

  function showDisplay() {
    stopDisplay();
    const previous = [...parts.values()].map(state => [state, state.open] as const);
    setPart('doors', false);
    setPart('hood', false);
    element('display').click();
    const clip = built.animations?.(built.car)[0];
    for (const [state, open] of previous) setPart(state.part.button, open);
    if (!clip) return;
    mixer = new THREE.AnimationMixer(built.car);
    mixer.clipAction(clip).setLoop(THREE.LoopOnce, 1).play();
    displayTime = clip.duration;
  }

  function configure(setup: VehicleSetup = FACTORY_SETUP, color: string | null = null) {
    const skin = selectedVehicleSkin(id, setup);
    const heritage = heritageSkins(id).find(entry => entry.id === skin?.id);
    const filmLivery = skin?.id === 'brian' && (id === 'skyline-r34' || id === 'supra-mk4-a80');
    if (skin?.fixedPaint) color = null;
    const signature = JSON.stringify(setup);
    if (activeSetup !== signature) {
      livery.clear();
      edition = setup.edition;
      activeSkin = skin?.id ?? 'original';
      stopDisplay();
      setLights(authoredLights);
      for (const { part } of parts.values()) setPart(part.button, !!part.initial);
      applyPaint(0);
      element('street').click();
      if (id === 'porsche-917k') setPart('wing', skin?.id === 'livery');
      if (built.setSkin) {
        applyPaint(built.setSkin(heritage ? 'original' : skin?.id ?? 'original'));
        lamps = built.lampModes?.().low ?? lamps;
      }
      const sport = SPORT_SETUP[id];
      if (setup.edition === 'sport' && sport) {
        for (const [name, on] of Object.entries(sport.parts)) setPart(name, on);
        applyPaint(sport.paint);
        if (sport.lamps !== undefined) setLights(sport.lamps);
      } else if (setup.edition === 'sport' || setup.edition === 'facelift') element(setup.edition).click();
      for (const { id: name } of vehicleOptions(id)) if (name in setup.options) {
        const on = setup.options[name];
        setPart(name, on);
        if (name === 'roof' && hasSoftTop(id)) setPart('windows', !on);
      }
      updateParts(0, true);
      if (filmLivery) {
        const base = paints.findIndex(paint => paint.swatch === skin.color);
        if (base >= 0) applyPaint(base);
      }
      mountWheels();
      if (setup.edition === 'display') act('display');
      setupPaint = paintIndex;
      activeSetup = signature;
      activePaint = undefined;
    }
    if (activePaint === color) return;
    activePaint = color;
    const index = color ? paints.findIndex(paint => paint.swatch.toLowerCase() === color.toLowerCase()) : -1;
    applyPaint(index < 0 ? setupPaint : index);
    if (color && index < 0 && id !== 'porsche-917k') {
      if (built.setPaintColor) built.setPaintColor(color, setupPaint);
      else built.paint.color.set(color);
    }
    applyClearCoat(built.car, built.paint, reflections);
    livery.set(heritage, filmLivery);
    batch.stale();
  }

  function partFor(action: VehicleAction): string | undefined {
    if (action === 'pods') return ['pods', 'pop'].find(part => parts.has(part));
    if (action === 'spoiler') return ['spoiler', 'lip'].find(part => parts.has(part)) ?? (parts.get('wing')?.part.duration && id !== 'porsche-917k' ? 'wing' : undefined);
    if (action === 'wing') return vehicleOptions(id).some(option => option.id === 'wing') ? 'wing' : undefined;
    return parts.has(action) ? action : undefined;
  }

  function supports(action: VehicleAction): boolean {
    if (built.supportsAction?.(action) === false) return false;
    if (action === 'lights') return true;
    if (action === 'soundstage') return !!built.rig.setBass;
    if (built.actions?.some(source => source.button === action)) return true;
    if (action === 'display') return !!built.animations;
    if (action === 'dashboard') return !!displayControl;
    return !!partFor(action) || action === 'pods' && ['rx7-fd3s', 'trueno-ae86', 'plymouth-superbird'].includes(id);
  }

  function act(action: VehicleAction): void {
    if (!supports(action)) return;
    if (built.actions?.some(source => source.button === action)) { element(action).click(); return; }
    if (action === 'display') { showDisplay(); return; }
    if (action === 'dashboard' && displayControl) {
      displayMode = (displayMode + 1) % displayControl.states!.length;
      displayControl.set!(displayMode);
      return;
    }
    stopDisplay();
    const part = partFor(action);
    if (action === 'lights' || !part) {
      lightOverride = !lamps;
      setLights(lightOverride);
    } else if (part === 'trunk') setPart(part, !parts.get(part)!.open);
    else element(part).click();
  }

  function update(dt: number, night: boolean | undefined, braking: boolean, speed: number, steer: number, rpm: number, load = 0): void {
    if (!dt) return;
    clock += dt * 1000;
    brake = braking;
    if (night !== automaticLights) {
      automaticLights = night;
      if (lightOverride === null && night !== undefined) {
        setLights(night);
        if (parts.has('pop')) setPart('pop', night);
        if (parts.has('pods')) setPart('pods', night);
      }
    }
    if (brake !== previousBrake) { built.lights(lamps, brake); previousBrake = brake; }
    updateParts(dt);
    if (mixer) {
      mixer.update(dt);
      displayTime -= dt;
      if (displayTime <= 0) stopDisplay();
    }
    built.tick?.(dt, clock);
    built.rig.setRearSteer?.(speed >= 50);
    built.rig.steer?.(-steer);
    if (id !== 'skyline-r34') built.rig.setDisplay?.(rpm, load);
    if (built.rig.fan) built.rig.fan.rotation.y -= dt * rpm / 204;
  }

  function reset(): void { lightOverride = null; automaticLights = undefined; stopDisplay(); built.resetAccessories?.(); }

  configure();
  return { id, model, shell, axis, built, batch, configure, supports, act, update, stabilizeWheels, resources, lampModes: built.lampModes,
    get edition() { return edition; }, get skin() { return activeSkin; }, lampsOn: () => lamps,
    reset,
    /** R413: as it left the workshop, after a race as somebody's car. The next `configure` sets everything again. */
    renew() {
      reset();
      activeSetup = '';
      brake = previousBrake = false;
      built.lights(lamps, false);
      built.rig.setRearSteer?.(false);
      built.rig.steer?.(0);
      for (const child of [...shell.children]) if (child !== axis) child.removeFromParent();
    },
  };
}
