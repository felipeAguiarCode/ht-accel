/**
 * Physically based surfaces for the track, the scenery and the studios (R416). The materials keep the roughness and
 * the metalness they were authored with and are lit by the Cook-Torrance model of three.js: the sun and the lamps
 * leave a highlight of the right size, and the HDRI sky of the circuit is reflected with the Fresnel effect. The
 * shaders of the track and of the rock add relief and roughness of their own. The cars bring PBR materials already.
 */
import * as THREE from 'three';
import { DRY_ASPHALT_FRAGMENT, DRY_ASPHALT_VERTEX } from '../procedural/asphalt';
import { applyMountainTerrain } from '../procedural/mountainDepth';
import { applyMouldedTrack } from '../procedural/orangeTrack/surface';
import { applyKingdomRock } from '../procedural/kingdoms/rock';
import { applySubsurface } from './subsurface';
import { ROAD_ALBEDO, ROAD_FRAGMENT, ROAD_VERTEX } from './roadSurface';
import { extendShader } from './shaderSteps';
import { toToon, type ToonOptions } from './toon';
import { SHAFT_LAYER } from './volumetric';

/**
 * How the lamps of the scene fall on these surfaces: x the sun and every lamp, y the light of the sky dome, z the
 * diffuse light of the HDRI, w its reflection. The cars share the same lamps and do not read this.
 */
export const SURFACE_LIGHT = new THREE.Vector4(1.55, .82, .9, 1);
/** Share of a lamp's highlight that is kept, and how early it is held back. */
export const SURFACE_GLOSS = new THREE.Vector2(.55, 1.1);
const surfaceLight = { value: SURFACE_LIGHT }, surfaceGloss = { value: SURFACE_GLOSS };

/**
 * Relief that a surface shader works out by itself: the slope of its height (metres per metre), in the world or along
 * two coordinates of the surface in metres. Worked out and not measured between pixels, so that it does not shimmer.
 */
const RELIEF = /* glsl */`
  uniform vec4 surfaceLight;
  uniform vec2 surfaceGloss;
  vec3 leanNormal(vec3 n, vec3 slope) {
    slope = (viewMatrix * vec4(slope, 0.)).xyz;
    return normalize(n - slope + n * dot(slope, n));
  }
  vec3 leanAlong(vec3 n, vec2 at, vec2 slope) {
    vec3 right = dFdx(-vViewPosition), down = dFdy(-vViewPosition), r1 = cross(down, n), r2 = cross(n, right);
    vec2 dx = dFdx(at), dy = dFdy(at);
    vec3 u = r1 * dx.x + r2 * dy.x, v = r1 * dx.y + r2 * dy.y;
    float size = max(dot(u, u), dot(v, v));
    return size > 1e-20 && dot(slope, slope) > 1e-8 ? normalize(n - (u * slope.x + v * slope.y) * inversesqrt(size)) : n;
  }`;

const LIGHT = /* glsl */`
  #include <lights_physical_pars_fragment>
  void surfaceLamp(IncidentLight light, vec3 position, vec3 n, vec3 view, vec3 coat, PhysicalMaterial surface, inout ReflectedLight result) {
    light.color *= surfaceLight.x;
    vec3 before = result.directSpecular;
    RE_Direct_Physical(light, position, n, view, coat, surface, result);
    // The HDRI holds the sun as well: its highlight counts in part, and never burns a stretch of the track out.
    vec3 shine = (result.directSpecular - before) * surfaceGloss.x;
    result.directSpecular = before + shine / (1. + surfaceGloss.y * max(shine.r, max(shine.g, shine.b)));
  }
  #undef RE_Direct
  #define RE_Direct surfaceLamp`;

function physical(source: THREE.MeshStandardMaterial, options: ToonOptions): THREE.MeshStandardMaterial {
  const material = source.clone();
  // The geometry says where an edge is hard: the faces that need it have vertices of their own.
  material.flatShading = false;
  material.userData = { ...source.userData, surfaceSource: source.uuid };
  material.customProgramCacheKey = () => 'pbr';
  material.onBeforeCompile = shader => {
    shader.uniforms.surfaceLight = surfaceLight;
    shader.uniforms.surfaceGloss = surfaceGloss;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + RELIEF)
      .replace('#include <lights_physical_pars_fragment>', LIGHT)
      .replace('#include <lights_fragment_maps>', /* glsl */`
        irradiance *= surfaceLight.y;
        #include <lights_fragment_maps>
        iblIrradiance *= surfaceLight.z;
        radiance *= surfaceLight.w;`);
  };
  if (source.userData.raceWear) extendShader(material, 'race-asphalt', shader => {
    shader.vertexShader = 'attribute vec2 raceWear; varying vec2 vRaceWear;\n' + shader.vertexShader.replace(
      '#include <uv_vertex>', '#include <uv_vertex>\n vRaceWear = raceWear;');
    shader.fragmentShader = 'varying vec2 vRaceWear;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float path = 1.0 - smoothstep(0.6, 3.5, abs(vRaceWear.x));
      float tyres = 1.0 - smoothstep(0.08, 0.56, abs(abs(vRaceWear.x) - 0.82));
      diffuseColor.rgb *= 1.0 - (0.075 + 0.17 * vRaceWear.y) * path - 0.075 * tyres * path;`);
  });
  const road = options.roadSurface;
  if (source.userData.dryPavement && road) extendShader(material, 'dry-pavement', shader => {
    Object.assign(shader.uniforms, road.dryUniforms);
    shader.vertexShader = DRY_ASPHALT_VERTEX + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPavement = uv;');
    shader.fragmentShader = DRY_ASPHALT_FRAGMENT + shader.fragmentShader.replace('#include <alphamap_fragment>',
      '#include <alphamap_fragment>\n diffuseColor.rgb = dryPavement(diffuseColor.rgb);');
  });
  if (source.userData.surfaceFinish === 'asphalt' && road) extendShader(material, 'asphalt', shader => {
    Object.assign(shader.uniforms, road.uniforms);
    shader.vertexShader = ROAD_VERTEX + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vAsphaltWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vAsphaltLateral = uv.x * 7.0;`);
    shader.fragmentShader = ROAD_FRAGMENT + shader.fragmentShader
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n' + ROAD_ALBEDO)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(.92 - .22 * asphaltGrain, .5, 1.);');
  });
  applyMouldedTrack(source, material);
  applySubsurface(source, material);
  applyKingdomRock(source, material);
  applyMountainTerrain(source, material);
  return material;
}

/** What draws one material in the race (cached per source, so shared materials stay shared). */
export function toSurface(source: THREE.Material, cache: Map<THREE.Material, THREE.Material>, options: ToonOptions = {}): THREE.Material {
  const cached = cache.get(source);
  if (cached) return cached;
  if (!(source instanceof THREE.MeshStandardMaterial)) { cache.set(source, source); return source; }
  // The coat of a car that comes from a GLB file keeps its own highlight.
  if (source.userData.carSurface || !source.userData.surfaceFinish && options.highlight?.(source)) return toToon(source, cache, options);
  const material = physical(source, options);
  cache.set(source, material);
  cache.set(material, material);
  return material;
}

/** Gives every mesh under `root` the material that draws it. */
export function applySurfaces(root: THREE.Object3D, cache: Map<THREE.Material, THREE.Material>, options: ToonOptions = {}): void {
  if (root.userData.originalVehicleSurface) return;
  if (root.userData.cutsBeams && !options.beams) options = { ...options, beams: true };
  if (root instanceof THREE.Mesh) {
    root.material = Array.isArray(root.material)
      ? root.material.map(material => toSurface(material, cache, options))
      : toSurface(root.material, cache, options);
    // What is solid cuts the beams of the haze.
    if (options.beams && root.material instanceof THREE.MeshStandardMaterial && !root.material.transparent) root.layers.enable(SHAFT_LAYER);
  }
  for (const child of root.children) applySurfaces(child, cache, options);
}
