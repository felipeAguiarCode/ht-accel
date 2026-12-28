/**
 * Tyre marks in the spirit of the Initial D arcade games and the arcade-racer reference the player sent: long,
 * continuous ribbons of dark rubber laid by each tyre, crisp-edged, with darker shoulders (the tyre's edges scrub
 * the most) and only a little unevenness along the length. They darken as the drift goes on
 * and stay on the road (a large ring buffer: kilometres of marks before the oldest are reused), so a run leaves
 * its whole line on the tarmac. Joints share their edge vertices, so a curve is one smooth band with no gaps.
 * One draw call for all four tyres.
 */
import * as THREE from 'three';

export interface SkidMarks {
  /**
   * Lay rubber for tyre `track` (0..3) at `point` (on the road), `width` metres wide, darkness `level` 0..1. `up`
   * is the road's normal: on a banked bend the band lies on the slope instead of cutting into it.
   * Call every frame while the tyre slides; `end` the track when it stops (the next point starts a new band).
   */
  lay(track: number, point: THREE.Vector3, width: number, level: number, up?: THREE.Vector3): void;
  end(track: number): void;
  clear(): void;
  /** Segments on the road now (diagnostics). */
  readonly laid: number;
  readonly mesh: THREE.Mesh;
  dispose(): void;
}

export const SKID = {
  /** Quads in the ring buffer (shared by the four tyres) and the shortest segment (m). */
  segments: 9000,
  minStep: 0.35,
  /** A jump longer than this starts a new band (respawn, teleport). */
  maxStep: 4,
  color: '#050506',
  opacity: 0.93,
  /**
   * Polished rubber at night: a cool sheen at grazing angles (moonlight on the band), so the marks still read on
   * the dark asphalt far behind the car; seen from above they stay plain black.
   */
  sheenColor: '#97a3cc',
  sheen: 0.42,
} as const;

const VERTEX = /* glsl */`
attribute float aLevel;
varying vec2 vUv;
varying float vLevel;
varying float vGrazing;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vLevel = aLevel;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec3 upView = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
  vGrazing = 1.0 - clamp(dot(normalize(-mvPosition.xyz), upView), 0.0, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAGMENT = /* glsl */`
uniform vec3 uColor;
uniform vec3 uSheenColor;
uniform float uOpacity;
uniform float uSheen;
varying vec2 vUv;
varying float vLevel;
varying float vGrazing;
#include <fog_pars_fragment>
void main() {
  float across = abs(vUv.x);
  // Crisp edges (a short anti-aliased falloff), darker shoulders and just a little rubber unevenness along the band.
  float edge = 1.0 - smoothstep(0.84, 1.0, across);
  float shoulder = smoothstep(0.45, 0.72, across) * (1.0 - smoothstep(0.86, 1.0, across));
  float body = 0.8 + 0.2 * shoulder;
  float streak = 0.9 + 0.1 * sin(vUv.y * 1.9 + sin(vUv.y * 0.41) * 3.0);
  // The tyre printed in the band (R410, as measured): three dark ribs along it with the road showing between them, and
  // a fine slanted hatch. Whatever gets smaller than a pixel turns into its average, so the band never shimmers.
  float rib = (vUv.x + 1.0) * 1.5, row = vUv.y / 0.085 + vUv.x * 0.7;
  float gap = smoothstep(0.31, 0.43, abs(fract(rib) - 0.5)) * step(0.5, rib) * step(rib, 2.5);
  float hatch = smoothstep(0.22, 0.42, abs(fract(row) - 0.5));
  float tread = mix(1.0 - 0.62 * gap, 0.85, smoothstep(0.35, 1.0, fwidth(rib))) * mix(1.0 - 0.24 * hatch, 0.9, smoothstep(0.25, 0.8, fwidth(row)));
  float alpha = uOpacity * vLevel * edge * body * streak * tread;
  if (alpha < 0.004) discard;
  // Sheen along the polished middle of the band, strongest at grazing angles (far behind the car).
  float sheen = uSheen * pow(vGrazing, 7.0) * (1.0 - shoulder * 0.6) * (0.55 + 0.45 * streak);
  gl_FragColor = vec4(mix(uColor, uSheenColor, sheen), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

interface Track { last: THREE.Vector3 | null; left: THREE.Vector3; right: THREE.Vector3; level: number; along: number; open: boolean }

export function createSkidMarks(scene: THREE.Scene): SkidMarks {
  const count = SKID.segments;
  const positions = new Float32Array(count * 4 * 3);
  const uvs = new Float32Array(count * 4 * 2);
  const levels = new Float32Array(count * 4);
  const indices = new Uint32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const v = i * 4;
    // Counter-clockwise seen from above (left, right, next left...), so the band faces up and is not culled.
    indices.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], i * 6);
  }
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  const uv = new THREE.BufferAttribute(uvs, 2).setUsage(THREE.DynamicDrawUsage);
  const level = new THREE.BufferAttribute(levels, 1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', position);
  geometry.setAttribute('uv', uv);
  geometry.setAttribute('aLevel', level);
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uColor: { value: new THREE.Color(SKID.color) },
      uOpacity: { value: SKID.opacity },
      uSheenColor: { value: new THREE.Color(SKID.sheenColor) },
      uSheen: { value: SKID.sheen },
    }]),
    transparent: true,
    depthWrite: false,
    fog: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);

  const tracks: Track[] = Array.from({ length: 4 }, () => ({ last: null, left: new THREE.Vector3(), right: new THREE.Vector3(), level: 0, along: 0, open: false }));
  let cursor = 0;
  let laid = 0;
  const direction = new THREE.Vector3();
  const side = new THREE.Vector3();
  const nextLeft = new THREE.Vector3();
  const nextRight = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  function markRange(slot: number): void {
    position.addUpdateRange(slot * 12, 12);
    uv.addUpdateRange(slot * 8, 8);
    level.addUpdateRange(slot * 4, 4);
    position.needsUpdate = uv.needsUpdate = level.needsUpdate = true;
  }

  return {
    mesh,
    get laid() { return laid; },
    lay(index, point, width, darkness, up = UP) {
      const track = tracks[index];
      const target = Math.min(1, Math.max(0, darkness));
      if (!track.last || point.distanceTo(track.last) > SKID.maxStep) {
        // A new band starts transparent, so marks fade in instead of starting with a hard edge.
        track.last = point.clone();
        track.open = false;
        track.level = 0;
        return;
      }
      const step = point.distanceTo(track.last);
      if (step < SKID.minStep) return;
      direction.copy(point).sub(track.last).normalize();
      side.crossVectors(up, direction).normalize().multiplyScalar(width / 2);
      nextLeft.copy(point).add(side);
      nextRight.copy(point).sub(side);
      if (!track.open) {
        track.left.copy(track.last).add(side);
        track.right.copy(track.last).sub(side);
        track.open = true;
      }
      const slot = cursor;
      cursor = (cursor + 1) % count;
      laid = Math.min(count, laid + 1);
      const p = slot * 12;
      positions.set([track.left.x, track.left.y, track.left.z, track.right.x, track.right.y, track.right.z,
        nextLeft.x, nextLeft.y, nextLeft.z, nextRight.x, nextRight.y, nextRight.z], p);
      const along = track.along + step;
      uvs.set([-1, track.along, 1, track.along, -1, along, 1, along], slot * 8);
      levels.set([track.level, track.level, target, target], slot * 4);
      markRange(slot);
      track.left.copy(nextLeft);
      track.right.copy(nextRight);
      track.last.copy(point);
      track.level = target;
      track.along = along;
    },
    end(index) {
      const track = tracks[index];
      track.last = null;
      track.open = false;
    },
    clear() {
      positions.fill(0);
      levels.fill(0);
      position.clearUpdateRanges();
      uv.clearUpdateRanges();
      level.clearUpdateRanges();
      position.needsUpdate = uv.needsUpdate = level.needsUpdate = true;
      cursor = 0;
      laid = 0;
      for (const track of tracks) { track.last = null; track.open = false; track.along = 0; }
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.removeFromParent();
    },
  };
}
