import * as THREE from 'three';
import type { LampSettings, Point } from '../content/catalog';

export const mirrorLamp = ([x, y, z]: readonly number[]): Point => [-x, y, z];

// Numbered or ambiguous exporter names belong to a particular car.
const rearMaterials: Readonly<Record<string, readonly string[] | undefined>> = {
  'ford-gt': ['detail_glass_red', 'tail_light_lod0'],
  'toyota-celica-supra': ['rear_lens_red'],
  'subaru-impreza-gdb': ['Taillight'],
  'nissan-silvia-s15': ['tlgl'],
  'honda-s2000': ['Material.007'],
  'honda-integra-sj': ['.005'],
  'chrysler-saratoga': ['rear_lens_red'],
  'mitsubishi-lancer-evo-vii': ['rear_lens_red'],
  'mazda-rx7-veilside': ['tailight'],
  'toyota-trueno-zenki': ['rear_lens_red'],
  'ferrari-166mm': ['RC_Stop_Lens'],
  'ferrari-laferrari': ['rear_lens_red'],
  'volkswagen-fusca': ['fusca_stop_lens'],
  'fiat-uno': ['uno_stop_lens'],
  'toyota-mr2': ['Material.007'],
  'toyota-mark-ii': ['material', 'red1', 'red2'],
  'toyota-soarer': ['Material.006'],
  'honda-civic-ek9': ['glass'],
  'nissan-skyline-r33': ['Rcklichter'],
  'nissan-silvia-s14': ['Material.010'],
  'porsche-930': ['Material.006'],
  'lamborghini-huracan': ['0021_DarkRed_2'],
  'bmw-m5': ['redg'],
  'bmw-m3-e46': ['Glass_ext-red', 'Glass_-_Red_-_Bump'],
  'mitsubishi-lancer-evo-ix': ['rear_lens_red'],
  'dodge-challenger-rt': ['RearLights'],
  'koenigsegg-agera-rs': ['Mat_TaillightDetail'],
  'honda-s800': ['rear_lens_red'],
  'nissan-240sx': ['RearLight'],
  'nissan-350z': ['phare_ar_3.001'],
  'nissan-370z': ['rear_light0'],
  'mitsubishi-lancer-evo-x': ['tail_light'],
  'bmw-m3-e92': ['rear_LED'],
  'mercedes-sls-amg': ['Tail_lights', 'Brake_lights'],
  'nissan-skyline-r32': ['dark_red_glass'],
  'honda-nsx': ['Material.009'],
  'honda-nsx-na2': ['Material.009'],
  'ruf-ctr': ['Material.006'],
  'ruf-btr': ['rear_lens_red'],
  'ruf-scr': ['rear_lens_red'],
};

export function isRearLens(name: string, model: string): boolean {
  // These donors also use red glass for the passive reflectors low in the bumper.
  if (/^red_glass$/i.test(name) && ['lamborghini-huracan', 'lamborghini-revuelto', 'ferrari-sf90'].includes(model)) return false;
  return !!rearMaterials[model]?.includes(name) ||
    /super_brakelight|red_lights|taillight_glass|rear_light_c|toyota_supra_brake_light|gto84taillightr|^red_?glass$|^glass_?red$|^redlight$|^back_lights(?:\.|$)|^taillights$|^light_red_back$|rearlight_glass_red|lightglass_red|^rearlamp(?:-s)?$/i.test(name);
}

// Read the lens on the normalized model before it is put in the world.
export function rearSurface(
  root: THREE.Object3D | undefined,
  length: number,
  x: number,
  y: number,
  gap: number,
) {
  const ray = new THREE.Raycaster(
    new THREE.Vector3(x, y, -length / 2 - 0.35),
    new THREE.Vector3(0, 0, 1),
    0,
    1.05,
  );
  const surface = root ? ray.intersectObject(root, true)[0]?.point.z : undefined;
  return new THREE.Vector3(x, y, (surface ?? -length / 2 + 0.09) - gap);
}

export function headTint(cool: boolean) {
  return cool ? '#e4efff' : '#fff1dc';
}

export function headlightLevel(roadLight: number, versus: boolean) {
  return Math.max(roadLight, versus ? 0.8 : 0);
}

export const tailTint = '#ff1d32';
export function styleLenses(
  heads: THREE.Sprite[],
  tails: THREE.Sprite[],
  cool: boolean,
  width: number,
  edit: LampSettings = {},
) {
  for (const s of heads) {
    s.material.color
      .set(edit.frontColor ?? headTint(cool))
      .multiplyScalar(1.4 * (edit.frontIntensity ?? 1));
    const scale = edit.frontHalo ?? 1;
    s.scale.set((cool ? 0.48 : 0.42) * scale, (cool ? 0.25 : 0.37) * scale, 1);
  }
  for (const [index, s] of tails.entries()) {
    s.name = index === 0 ? 'rear-lamp-right' : 'rear-lamp-left';
    s.userData.lensWidth = width * (edit.rearHalo ?? 1);
    s.userData.tail = new THREE.Color(edit.rearColor ?? tailTint).multiplyScalar(
      1.45 * (edit.rearIntensity ?? 1),
    );
    s.userData.brake = new THREE.Color(edit.rearColor ?? '#ff462d').multiplyScalar(
      2.15 * (edit.rearIntensity ?? 1) * (edit.brakeIntensity ?? 1),
    );
  }
}
export function lightRear(glows: THREE.Sprite[], lamps: number, brake: boolean, forwardDot: number) {
  const facing = 1 - THREE.MathUtils.smoothstep(forwardDot, -0.72, 0.15);
  for (const s of glows) {
    // Detached cars can be drawn for a frame before their model finishes loading.
    const tint = brake ? s.userData.brake : s.userData.tail;
    if (tint) s.material.color.copy(tint);
    const w = s.userData.lensWidth ?? 0.46;
    s.material.opacity = facing * (brake ? 0.85 + 0.13 * lamps : 0.23 + 0.46 * lamps);
    s.scale.set(w * (brake ? 1.36 : 1), w * (brake ? 0.9 : 0.61), 1);
  }
}
export function brakeEmission(lamps: number, braking: boolean, style: LampSettings = {}) {
  return (
    (style.rearIntensity ?? 1) *
    (braking ? (2.1 + lamps * 1.5) * (style.brakeIntensity ?? 1) : 0.28 + lamps * 1.1)
  );
}

export function getGlowTexture(rearLens = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.18, 'rgba(255,255,255,.85)');
  gradient.addColorStop(0.45, 'rgba(255,255,255,.22)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  if (rearLens) {
    // A visible lens inside the halo, including on cars with lamps baked into the body atlas.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(18, 26, 28, 12, 6);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
