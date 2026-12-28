import * as THREE from 'three';
import type { CircuitId } from '../circuits';
import type { Atmosphere } from './atmosphere';
import { createPanorama, PANORAMA_GLSL, panoramaUniforms, type SkyPictures } from './hdri/panorama';
import { skyRecipe, type SkyRecipe } from './hdri/recipes';
import { mountainRidges } from '../procedural/mountainDepth';

/** The HDRI around the camera (R404), with the distant ridges of the mountain passes drawn over it. */
const FRAGMENT = /* glsl */`
  varying vec3 vDirection;
  uniform vec3 uMid, uHorizon, uHazeColor;
  uniform sampler2D tRidges;
  uniform vec3 uMountains;
  ${PANORAMA_GLSL}
  void main() {
    vec3 d = normalize(vDirection);
    // From a high road the eye sees under the horizon: air there too. The ground of the picture is for the light only.
    vec3 color = softPanorama(vec3(d.x, max(d.y, .003), d.z));
    // The picture keeps its range for the light and the reflections; on screen, only the sun goes past the bloom.
    float peak = max(color.r, max(color.g, color.b));
    if (peak > .92) color *= (.92 + .36 * (1. - exp(-(peak - .92) * .9)) + min(1.6, max(0., peak - 12.) * .05)) / peak;
    float ridgeY = d.y - uMountains.y;
    if (uMountains.x > 0. && ridgeY > -.18 && ridgeY < .138) {
      float edge = max(.0015, 1.25 * length(fwidth(d)));
      vec2 mask = vec2(1.);
      // Below the lowest crest both ridges are solid. The base dissolves into the sky haze behind the terrain.
      if (ridgeY > .012 - edge) {
        float azimuth = .5 + atan(d.x, d.z) * .15915494;
        vec2 crest = texture2D(tRidges, vec2(azimuth, .5)).rg * .135;
        mask = 1. - smoothstep(crest - edge, crest + edge, vec2(ridgeY));
      }
      float ridgeVisibility = uMountains.x * smoothstep(-.18, .035, ridgeY);
      // At the waterline the ridge base meets the same haze that colours the distant water.
      ridgeVisibility *= mix(1., smoothstep(-.012, .048, d.y), uMountains.z);
      vec3 hazeTint = mix(uHorizon, uHazeColor, .42);
      vec3 farRidge = mix(hazeTint, uMid, .14) * .89;
      vec3 nearRidge = mix(hazeTint, uMid, .30) * .72;
      color = mix(color, farRidge, mask.x * ridgeVisibility);
      color = mix(color, nearRidge, mask.y * ridgeVisibility);
    }
    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Without a renderer (tests) the dome keeps its state and stays black. */
export function createSkyDome(scene: THREE.Scene, sunDirection: THREE.Vector3, renderer?: THREE.WebGLRenderer) {
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;
  const hdri = renderer && createPanorama(renderer);
  const pictures: SkyPictures = hdri?.pictures ?? { from: { value: blank }, to: { value: blank }, fade: { value: 1 } };
  const uniforms = {
    ...panoramaUniforms(pictures),
    uMid: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uHazeColor: { value: new THREE.Color() },
    uMountains: { value: new THREE.Vector3() }, tRidges: { value: blank },
  };
  const material = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms,
    vertexShader: `varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: FRAGMENT,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(16000, 48, 24), material);
  mesh.name = 'HDRI sky dome';
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;
  scene.add(mesh);
  let ridges: THREE.DataTexture | undefined;
  material.addEventListener('dispose', () => { ridges?.dispose(); blank.dispose(); hdri?.dispose(); });
  const top = new THREE.Color();
  const reflection = { top, horizon: new THREE.Color(), pictures };
  let circuit: CircuitId | null = null;
  let recipe: SkyRecipe | null = null;
  return {
    mesh, material, reflection,
    /** The filtered light of the sky on show, and its mean colour from above and from below. */
    get light() { return hdri && { reflections: hdri.reflections, above: hdri.above, below: hdri.below }; },
    apply(id: CircuitId, air: Atmosphere, time: number, mountainDepth = 0, roadHeight = 0) {
      if (id !== circuit || !recipe) recipe = skyRecipe(id);
      circuit = id;
      if (mountainDepth > 0 && !ridges) uniforms.tRidges.value = ridges = mountainRidges();
      uniforms.uMountains.value.set(mountainDepth, -THREE.MathUtils.clamp((roadHeight - 120) * .000038, 0, .038), id === 'touge' || id === 'sakura' ? 1 : 0);
      top.copy(air.skyTop);
      uniforms.uMid.value.copy(air.skyHorizon).lerp(air.skyTop, .5);
      uniforms.uHorizon.value.copy(air.skyHorizon);
      uniforms.uHazeColor.value.copy(air.fog);
      reflection.horizon.copy(air.skyHorizon).lerp(air.skyGlow, Math.min(.24, air.glow * .18));
      hdri?.update(air, recipe, sunDirection, time);
    },
    setQuality(quality: 'high' | 'low') { hdri?.setQuality(quality); },
    state() { return { circuit, cloudCover: recipe?.cover ?? 0, mountainDepth: uniforms.uMountains.value.x, top: top.toArray() }; },
  };
}
