/**
 * Daytime sun: a lens flare from three's Lensflare addon (glow, starburst, halo ring and hexagonal ghosts
 * along the flare axis) plus star glints where the sun bounces off the player's car (roof, bonnet, sides).
 *
 * Lensflare tests occlusion by copying framebuffer pixels, which a multisampled target does not allow, so on
 * high quality it is drawn in an overlay after post-processing and faded by the depth probe in post.ts
 * (`visibility`); on low quality (direct render) it lives in the main scene and uses its own test.
 */
import * as THREE from 'three';
import { Lensflare, LensflareElement } from 'three/addons/objects/Lensflare.js';

export const SUN_FLARE = {
  /** Lensflare elements: texture kind, size (px at 720p), position on the axis (0 sun → 1 opposite), tint. */
  elements: [
    { kind: 'glow', size: 620, distance: 0, color: '#8f7a55' },
    { kind: 'burst', size: 420, distance: 0, color: '#b8aa92' },
    { kind: 'ring', size: 330, distance: 0, color: '#5c4526' },
    { kind: 'hex', size: 70, distance: 0.22, color: '#9fe8ff' },
    { kind: 'hex', size: 46, distance: 0.34, color: '#ffc27a' },
    { kind: 'hex', size: 120, distance: 0.52, color: '#c4a6ff' },
    { kind: 'hex', size: 58, distance: 0.68, color: '#8dffcf' },
    { kind: 'ring', size: 210, distance: 0.86, color: '#9fd4ff' },
    { kind: 'hex', size: 150, distance: 1.04, color: '#ffb0c8' },
  ],
  /** Overall flare strength by day (multiplied by sun visibility and the sun disc). */
  strength: 0.48,
  glint: { size: 1.6, color: '#fff6e0', sharpness: 10, strength: 1.25 },
} as const;

type Kind = 'glow' | 'burst' | 'ring' | 'hex' | 'star';

function makeTexture(kind: Kind): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  ctx.globalCompositeOperation = 'lighter';
  if (kind === 'glow') {
    const g = ctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.12, 'rgba(255,255,255,.85)');
    g.addColorStop(0.35, 'rgba(255,255,255,.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  } else if (kind === 'burst' || kind === 'star') {
    const rays = kind === 'star' ? 4 : 14;
    for (let i = 0; i < rays; i++) {
      const angle = (i / rays) * Math.PI * 2 + (kind === 'burst' ? (i % 2) * 0.11 : 0);
      const length = kind === 'star' ? c * 0.98 : c * (i % 2 ? 0.62 : 0.95);
      const width = kind === 'star' ? 5 : 2.4;
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(angle);
      const g = ctx.createLinearGradient(0, 0, length, 0);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -width);
      ctx.lineTo(length, 0);
      ctx.lineTo(0, width);
      ctx.fill();
      ctx.restore();
    }
    const core = ctx.createRadialGradient(c, c, 0, c, c, c * (kind === 'star' ? 0.22 : 0.16));
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);
  } else if (kind === 'ring') {
    const g = ctx.createRadialGradient(c, c, c * 0.72, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.45, 'rgba(255,255,255,.55)');
    g.addColorStop(0.6, 'rgba(255,255,255,.3)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  } else {
    // Soft-edged hexagon ghost (aperture blades).
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
      ctx[i ? 'lineTo' : 'moveTo'](c + Math.cos(angle) * c * 0.86, c + Math.sin(angle) * c * 0.86);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(c, c, 0, c, c, c * 0.9);
    g.addColorStop(0, 'rgba(255,255,255,.18)');
    g.addColorStop(0.75, 'rgba(255,255,255,.32)');
    g.addColorStop(1, 'rgba(255,255,255,.5)');
    ctx.fillStyle = g;
    ctx.filter = 'blur(2px)';
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export interface SunFlare {
  /** Overlay scene for high quality (drawn after post-processing). */
  readonly overlay: THREE.Scene;
  /**
   * Per frame: sun direction, day amount (0 night → 1 full sun), camera, the car group with its half length,
   * occlusion visibility (1 when Lensflare tests it itself) and whether the flare is in the overlay.
   */
  update(frame: { sunDirection: THREE.Vector3; day: number; camera: THREE.Camera; car: THREE.Object3D; visibility: number; inOverlay: boolean; mainScene: THREE.Scene; pixelHeight: number }): void;
  setCarLength(length: number): void;
  /** R412: the flare in the middle of the picture for one drawing of the overlay (its next update puts it back). */
  rehearse(camera: THREE.Camera): void;
}

export function createSunFlare(): SunFlare {
  const overlay = new THREE.Scene();
  const lensflare = new Lensflare();
  lensflare.frustumCulled = false;
  const textures = new Map<Kind, THREE.CanvasTexture>();
  const texture = (kind: Kind) => { if (!textures.has(kind)) textures.set(kind, makeTexture(kind)); return textures.get(kind)!; };
  const elements = SUN_FLARE.elements.map(spec => {
    const base = new THREE.Color(spec.color);
    const element = new LensflareElement(texture(spec.kind), spec.size, spec.distance, base.clone());
    lensflare.addElement(element);
    return { element, base, size: spec.size };
  });
  overlay.add(lensflare);

  // Glints: star sprites on the car where the sun reflects toward the camera.
  const glintMaterial = () => new THREE.SpriteMaterial({ map: texture('star'), color: SUN_FLARE.glint.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glints = [
    { normal: new THREE.Vector3(0, 1, -0.35).normalize(), offset: new THREE.Vector3(0, 1.18, -0.15) },
    { normal: new THREE.Vector3(0, 1, 0.55).normalize(), offset: new THREE.Vector3(0.25, 0.95, 0.55) },
    { normal: new THREE.Vector3(1, 0.35, 0).normalize(), offset: new THREE.Vector3(0.96, 0.82, 0.1) },
    { normal: new THREE.Vector3(-1, 0.35, 0).normalize(), offset: new THREE.Vector3(-0.96, 0.82, 0.1) },
  ].map(spec => {
    const sprite = new THREE.Sprite(glintMaterial());
    sprite.renderOrder = 4;
    return { ...spec, sprite, rotation: Math.random() * Math.PI };
  });
  let carLength = 4.5;
  let parent: THREE.Object3D | null = null;
  const worldNormal = new THREE.Vector3();
  const worldPosition = new THREE.Vector3();
  const reflected = new THREE.Vector3();
  const toCamera = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();

  return {
    overlay,
    setCarLength(length) { carLength = length; },
    rehearse(camera) {
      overlay.add(lensflare);
      camera.getWorldDirection(lensflare.position).multiplyScalar(15000).add(camera.position);
      lensflare.visible = true;
    },
    update({ sunDirection, day, camera, car, visibility, inOverlay, mainScene, pixelHeight }) {
      // Where the flare lives depends on the render path.
      const host = inOverlay ? overlay : mainScene;
      if (lensflare.parent !== host) host.add(lensflare);
      lensflare.position.copy(camera.position).addScaledVector(sunDirection, 15000);
      const strength = SUN_FLARE.strength * day * visibility;
      lensflare.visible = strength > 0.01;
      // Element sizes are drawing-buffer pixels: keep them proportional to the view height.
      for (const { element, base, size } of elements) {
        element.color.copy(base).multiplyScalar(strength);
        element.size = size * Math.max(360, pixelHeight) / 720;
      }

      // Glints follow the car (re-parent when the car group changes).
      if (parent !== car) {
        for (const glint of glints) car.add(glint.sprite);
        parent = car;
      }
      car.getWorldQuaternion(tmpQuat);
      for (const glint of glints) {
        glint.sprite.position.set(glint.offset.x, glint.offset.y, glint.offset.z * carLength / 2);
        glint.sprite.getWorldPosition(worldPosition);
        worldNormal.copy(glint.normal).applyQuaternion(tmpQuat);
        // Mirror the sun direction about the surface normal; bright when it points at the camera.
        reflected.copy(worldNormal).multiplyScalar(2 * worldNormal.dot(sunDirection)).sub(sunDirection);
        toCamera.copy(camera.position).sub(worldPosition).normalize();
        const facing = Math.max(0, reflected.dot(toCamera));
        const lit = worldNormal.dot(sunDirection) > 0 ? 1 : 0;
        const amount = Math.pow(facing, SUN_FLARE.glint.sharpness) * lit * day * SUN_FLARE.glint.strength;
        glint.rotation += 0.004;
        const material = glint.sprite.material;
        material.opacity = Math.min(1, amount);
        material.rotation = glint.rotation;
        glint.sprite.visible = amount > 0.02;
        const scale = SUN_FLARE.glint.size * (0.6 + Math.min(1, amount) * 0.7);
        glint.sprite.scale.set(scale, scale, 1);
      }
    },
  };
}
