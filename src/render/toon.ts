/**
 * The painted look of cars that come from GLB files: MeshStandard/Physical materials become a MeshToonMaterial with a
 * hard three-tone ramp, an anime highlight (a hard specular band toward the sun and a thin rim light) and the coat of
 * carSurface.ts. The track, the scenery and the procedural cars are physically based instead (R416, pbr.ts).
 */
import * as THREE from 'three';
import { addCarSurface } from './carSurface';
import type { VehicleReflections } from './vehicleReflections';
import type { RoadSurfaceRenderer } from './roadSurface';

let ramp: THREE.DataTexture | null = null;
const tones = [92, 168, 236, 255] as const;

// The same nearest-filtered texels as the scene ramp, evaluated directly so the coat can use its sampler slot.
const paintedDiffuseRamp = /* glsl */`
  vec3 getGradientIrradiance(vec3 n, vec3 direction) {
    float cosine = dot(n, direction);
    float feather = clamp(fwidth(cosine) * 0.7, .002, .027);
    vec3 thresholds = vec3(-.28, .20, .66);
    vec3 bands = smoothstep(thresholds - feather, thresholds + feather, vec3(cosine));
    return vec3(.23 + dot(bands, vec3(.25, .32, .20)));
  }`;

/** Three tones: shadow, mid, lit (nearest filtering keeps the steps hard). */
export function getToonRamp(): THREE.DataTexture {
  if (ramp) return ramp;
  const data = new Uint8Array(tones.length * 4);
  tones.forEach((tone, index) => data.set([tone, tone, tone, 255], index * 4));
  ramp = new THREE.DataTexture(data, tones.length, 1, THREE.RGBAFormat);
  ramp.minFilter = THREE.NearestFilter;
  ramp.magFilter = THREE.NearestFilter;
  ramp.generateMipmaps = false;
  ramp.needsUpdate = true;
  return ramp;
}

export interface Highlight {
  /** Specular band strength and width (dot(N, H) threshold). */
  specular: number;
  threshold: number;
  /** Rim light strength and colour. */
  rim: number;
  rimColor: THREE.ColorRepresentation;
}

export const HIGHLIGHTS: Record<'paint' | 'livery' | 'glass' | 'chrome', Highlight> = {
  paint: { specular: 0.42, threshold: 0.94, rim: 0.2, rimColor: '#ffe9c4' },
  livery: { specular: 0.16, threshold: 0.94, rim: 0.09, rimColor: '#ffe9c4' },
  glass: { specular: 0.6, threshold: 0.91, rim: 0.16, rimColor: '#bfefff' },
  chrome: { specular: 0.38, threshold: 0.87, rim: 0.18, rimColor: '#ffffff' },
};

const halfVectorDot = /* glsl */`
  float halfVectorDot(vec3 normal, vec3 light, vec3 view) {
    vec3 halfDirection = light + view;
    return saturate(dot(normal, halfDirection) * inversesqrt(max(dot(halfDirection, halfDirection), 1e-8)));
  }`;

function addHighlight(material: THREE.MeshToonMaterial, highlight: Highlight, coated: boolean): void {
  const rimColor = new THREE.Color(highlight.rimColor);
  if (coated) material.gradientMap = null;
  material.onBeforeCompile = shader => {
    if (coated) shader.fragmentShader = shader.fragmentShader.replace('#include <gradientmap_pars_fragment>', paintedDiffuseRamp);
    shader.uniforms.uSpec = { value: highlight.specular };
    shader.uniforms.uSpecThreshold = { value: highlight.threshold };
    shader.uniforms.uRim = { value: highlight.rim };
    shader.uniforms.uRimColor = { value: rimColor };
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_toon_pars_fragment>', `
      #include <lights_toon_pars_fragment>
      ${halfVectorDot}
      uniform float uSpec, uSpecThreshold, uRim;
      uniform vec3 uRimColor;
      void vehicleLight(IncidentLight light, vec3 position, vec3 n, vec3 view, vec3 coat, ToonMaterial surface, inout ReflectedLight result) {
        RE_Direct_Toon(light, position, n, view, coat, surface, result);
        float nl = saturate(dot(n, light.direction));
        float nh = halfVectorDot(n, light.direction, view);
        float edge = 1.0 - saturate(dot(n, view));
        edge = edge * edge * edge;
        float band = smoothstep(uSpecThreshold - 0.06, uSpecThreshold + 0.01, nh);
        float gloss = ${coated ? '0.20 * smoothstep(.944, .957, nh) + 0.95 * smoothstep(.978, .984, nh)' : '0.30 * band + 1.35 * pow(nh, 88.0)'};
        result.directSpecular += light.color * nl * (
          uSpec * gloss * (0.72 + 0.65 * edge) + uRimColor * uRim * edge * 0.28);
      }
      #undef RE_Direct
      #define RE_Direct vehicleLight
    `).replace('#include <opaque_fragment>', `
      outgoingLight += reflectedLight.directSpecular;
      ${coated ? '' : `#if NUM_HEMI_LIGHTS > 0
        // Uncoated trim keeps the simple sky and ground reflection.
        vec3 reflection = reflect(-normalize(vViewPosition), normal);
        float sky = smoothstep(-0.18, 0.36, dot(reflection, hemisphereLights[0].direction));
        float fresnel = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5);
        outgoingLight += mix(hemisphereLights[0].groundColor, hemisphereLights[0].skyColor, sky)
          * uRim * (0.06 + 0.62 * fresnel);
      #endif`}
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `toon-highlight-${highlight.specular}-${highlight.threshold}-${highlight.rim}-${coated}`;
}

export interface ToonOptions {
  /** Which highlight, if any, a material gets (by its name). */
  highlight?: (material: THREE.Material) => Highlight | null;
  vehicleReflections?: VehicleReflections;
  roadSurface?: RoadSurfaceRenderer;
  /** The meshes stand in the way of the sun's beams in the haze (volumetric.ts); a circuit's root turns it on. */
  beams?: boolean;
}

/** Converts one material (cached per source material so shared materials stay shared). */
export function toToon(source: THREE.Material, cache: Map<THREE.Material, THREE.Material>, options: ToonOptions = {}): THREE.Material {
  const cached = cache.get(source);
  if (cached) return cached;
  if (!(source instanceof THREE.MeshStandardMaterial)) { cache.set(source, source); return source; }
  const toon = new THREE.MeshToonMaterial({
    name: source.name,
    color: source.color,
    map: source.map,
    gradientMap: getToonRamp(),
    emissive: source.emissive,
    emissiveIntensity: source.emissiveIntensity,
    emissiveMap: source.emissiveMap,
    alphaMap: source.alphaMap,
    bumpMap: source.bumpMap,
    bumpScale: source.bumpScale,
    normalMap: source.normalMap,
    normalScale: source.normalScale,
    transparent: source.transparent,
    opacity: source.opacity,
    side: source.side,
    depthWrite: source.depthWrite,
    vertexColors: source.vertexColors,
    alphaTest: source.alphaTest,
    polygonOffset: source.polygonOffset,
    polygonOffsetFactor: source.polygonOffsetFactor,
    polygonOffsetUnits: source.polygonOffsetUnits,
    fog: source.fog,
  });
  toon.userData = { ...source.userData, toonSource: source.uuid };
  const highlight = options.highlight?.(source);
  if (highlight) addHighlight(toon, highlight, !!options.vehicleReflections && (source.userData.carSurface === 'paint' || source.userData.carSurface === 'glass'));
  if (source.userData.carSurface && options.vehicleReflections) addCarSurface(toon, source.userData.carSurface, options.vehicleReflections);
  // The GT atlas uses red for the repaintable panels. Keep the printed white stripes
  // and the grille at their original colour, reusing the map sample of the toon material.
  if (source.userData.redPaintAtlas && source.map) {
    const baseKey = toon.customProgramCacheKey();
    const compile = toon.onBeforeCompile.bind(toon);
    toon.customProgramCacheKey = () => baseKey + '-red-paint-atlas';
    toon.onBeforeCompile = (shader, renderer) => {
      compile(shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        float paintMask = smoothstep(0.035, 0.19, sampledDiffuseColor.r - max(sampledDiffuseColor.g, sampledDiffuseColor.b));
        diffuseColor.rgb = mix(sampledDiffuseColor.rgb, diffuse * min(1.2, sampledDiffuseColor.r / 0.45), paintMask);
      `);
    };
  }
  cache.set(source, toon);
  cache.set(toon, toon);
  return toon;
}

/** Converts every mesh under `root` in place. */
export function toonify(root: THREE.Object3D, cache: Map<THREE.Material, THREE.Material>, options: ToonOptions = {}): void {
  if (root.userData.originalVehicleSurface) return;
  if (root instanceof THREE.Mesh) root.material = Array.isArray(root.material)
    ? root.material.map(material => toToon(material, cache, options))
    : toToon(root.material, cache, options);
  for (const child of root.children) toonify(child, cache, options);
}
