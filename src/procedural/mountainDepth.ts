import * as THREE from 'three';
import type { Atmosphere } from '../render/atmosphere';
import type { RoadSample } from '../track';

/** Two periodic ridge profiles, packed into the red and green channels of one horizon texture. */
export function mountainRidges(): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * 4);
  let seed = 0x8bec5721;
  function hills(count: number) {
    const peaks = Float32Array.from({ length: count }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    return (turn: number) => {
      const x = turn * count, i = Math.floor(x), t = x - i;
      return THREE.MathUtils.lerp(peaks[i], peaks[(i + 1) % count], t);
    };
  }
  const far = hills(10), farPeaks = hills(29), near = hills(14), nearPeaks = hills(39), crags = hills(71);
  for (let i = 0; i < size; i++) {
    const turn = i / size, p = i * 4;
    data[p] = Math.round(255 * (.24 + .44 * far(turn) + .26 * farPeaks(turn)));
    data[p + 1] = Math.round(255 * (.09 + .49 * near(turn) + .28 * nearPeaks(turn) + .12 * crags(turn)));
    data[p + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, 1);
  texture.name = 'Mountain horizon profiles';
  texture.wrapS = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createMountainDepth() {
  const uniforms = {
    mountainDepthStrength: { value: new THREE.Vector2() },
    mountainAir: { value: new THREE.Color() },
    mountainHorizon: { value: new THREE.Color() },
    mountainRoad: { value: new THREE.Vector3() },
    mountainSlope: { value: new THREE.Vector2() },
  };
  return {
    uniforms,
    update(pose: RoadSample, atmosphere: Atmosphere, amount: number) {
      uniforms.mountainDepthStrength.value.set(
        amount * .16,
        amount * .48,
      );
      if (amount <= 0) return;
      uniforms.mountainRoad.value.copy(pose.position);
      const grade = pose.forward.y / Math.max(.1, Math.hypot(pose.forward.x, pose.forward.z));
      uniforms.mountainSlope.value.set(pose.forward.x * grade, pose.forward.z * grade);
      uniforms.mountainHorizon.value.copy(atmosphere.waterSky?.horizon ?? atmosphere.skyHorizon);
      uniforms.mountainAir.value.copy(atmosphere.fog).lerp(uniforms.mountainHorizon.value, .48);
    },
  };
}

export type MountainDepth = ReturnType<typeof createMountainDepth>;

export const MOUNTAIN_BANKS = /* glsl */ `
  float mountainBanks(vec2 p) {
    return .67 + .33 * sin(dot(p, vec2(.037, .019))) * cos(dot(p, vec2(-.022, .046)));
  }
`;

export const MOUNTAIN_SCENERY = /* glsl */ `
  uniform vec2 mountainDepthStrength;
  uniform vec3 mountainAir, mountainHorizon;
  vec3 mountainScenery(vec3 color, float distance, float height, float bank) {
    float low = smoothstep(18., 72., distance) * (1. - smoothstep(115., 235., distance));
    low *= 1. - smoothstep(.9, 9.5, height);
    float far = smoothstep(150., 500., distance);
    color = mix(color, mountainAir, mountainDepthStrength.x * low * bank);
    return mix(color, mountainHorizon, mountainDepthStrength.y * far);
  }
`;

const terrainDepths = new WeakMap<THREE.Material, MountainDepth>();

export function registerMountainTerrain(material: THREE.Material, depth: MountainDepth): void {
  terrainDepths.set(material, depth);
}

/** Apply the same treatment after the terrain has been shaded by the world renderer. */
export function applyMountainTerrain(source: THREE.Material, material: THREE.MeshToonMaterial): void {
  const depth = terrainDepths.get(source);
  if (!depth) return;
  const compile = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '-mountain-depth';
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    Object.assign(shader.uniforms, depth.uniforms);
    shader.vertexShader = /* glsl */ `
      uniform vec2 mountainDepthStrength, mountainSlope;
      uniform vec3 mountainRoad;
      varying vec2 vMountainGround;
      ${MOUNTAIN_BANKS}
    ` + shader.vertexShader.replace('#include <project_vertex>', /* glsl */ `
      #include <project_vertex>
      vMountainGround = vec2(0., 1.);
      if (mountainDepthStrength.x > 0.) {
        vec3 world = (modelMatrix * vec4(transformed, 1.)).xyz;
        vec3 offset = world - mountainRoad;
        // The grade keeps the mist against the verge on both sides of a crest.
        float height = offset.y - clamp(dot(offset.xz, mountainSlope), -14., 14.);
        vMountainGround = vec2(height, mountainBanks(world.xz) * smoothstep(-37., -13., height));
      }
    `);
    shader.fragmentShader = /* glsl */ `
      varying vec2 vMountainGround;
      ${MOUNTAIN_SCENERY}
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
      #ifdef USE_FOG
        if (mountainDepthStrength.y > 0. && vFogDepth > 18.)
          outgoingLight = mountainScenery(outgoingLight, vFogDepth, vMountainGround.x, vMountainGround.y);
      #endif
      #include <opaque_fragment>
    `);
  };
}
