/**
 * The varnish over the paint of the cars (R420): a clear, polished layer that mirrors the sky, the studio and the lamps
 * over the colour, whatever the colour's own finish. The builders of the cars give their paint a thin and slightly dull
 * layer; every car goes through here after it is built, the player's and the rivals'.
 *
 * The sky map gives the wide reflection. The crisp ones, which make paint look wet, are worked out in the shader: rows of
 * light panels over the studio floor, the tunnels and the road, met by the mirrored ray at their height, so they run
 * along the bonnet, the roof and the wings as the car turns or drives under them.
 */
import * as THREE from 'three';
import { extendShader } from './shaderSteps';
import type { VehicleReflections } from './vehicleReflections';

export const CLEAR_COAT = {
  /** A material with less varnish than this is satin plate or trim, and stays as it is. */
  painted: 0.3,
  /** The layer: all over the panel, and polished. */
  layer: 1,
  roughness: 0.035,
  /** Mirror share looking straight at the panel (a real varnish has .04) and toward the edges. */
  facing: 0.085,
  edge: 1,
  /** The reflection of the surroundings, and the brightest a lamp's glint may get before the bloom takes the panel. */
  surroundings: 1.35,
  glint: 2.4,
  /** The panels: height over the road (m), rows in one length of the reflections' travel (whole, so that it wraps), and
   * share of the row that is lit; the two long lines run this far to the sides (m), this wide. */
  height: 13,
  rows: 6,
  lit: 0.3,
  lines: 6.5,
  lineWidth: 1.5,
  /** Brightness of the panels in the studio and in tunnels, and of their share of the open sky. */
  panel: 3.6,
  open: 1.15,
  /** The bright rim of the sky just over the horizon, along the flanks. */
  horizon: 0.5,
  /** The colour under the layer is a little deeper, as wet paint is. */
  depth: 0.93,
};

const varnished = new WeakSet<THREE.Material>();

/** Opaque paint with a layer of its own: not glass, lenses, tyres, plastic or bare metal. */
export const isPaint = (material: THREE.Material): material is THREE.MeshPhysicalMaterial =>
  material instanceof THREE.MeshPhysicalMaterial && material.clearcoat >= CLEAR_COAT.painted
  && !material.transparent && material.transmission === 0;

const glsl = (value: number) => value.toFixed(4);

function polish(material: THREE.MeshPhysicalMaterial): void {
  material.clearcoat = CLEAR_COAT.layer;
  material.clearcoatRoughness = CLEAR_COAT.roughness;
}

const PANELS = /* glsl */`
  #if NUM_HEMI_LIGHTS > 0
  {
    vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix);
    vec2 way = dot(uCoatTravel.xy, uCoatTravel.xy) > 0.0 ? normalize(uCoatTravel.xy) : vec2(0.82, 0.57);
    float up = max(ray.y, 0.05);
    vec2 met = ${glsl(CLEAR_COAT.height)} / up * vec2(dot(ray.xz, way), dot(ray.xz, vec2(-way.y, way.x)));
    float row = ${glsl(CLEAR_COAT.rows)} * (vCoatTravel + met.x / 210.0);
    float turn = abs(fract(row) - 0.5), blurRow = min(0.5, 0.05 + fwidth(row));
    float lit = ${glsl(CLEAR_COAT.lit / 2)};
    float bars = (1.0 - smoothstep(lit - blurRow, lit + blurRow, turn)) * (1.0 - smoothstep(4.4, 5.4, abs(met.y)));
    float side = abs(abs(met.y) - ${glsl(CLEAR_COAT.lines)}), blurLine = 0.3 + fwidth(met.y);
    float lines = 1.0 - smoothstep(${glsl(CLEAR_COAT.lineWidth / 2)} - blurLine, ${glsl(CLEAR_COAT.lineWidth / 2)} + blurLine, side);
    float seen = smoothstep(0.06, 0.22, ray.y);
    vec3 sky = hemisphereLights[0].skyColor;
    vec3 mirrored = (vec3(${glsl(CLEAR_COAT.panel)}) * uCoatLight.w + sky * ${glsl(CLEAR_COAT.open)} * uCoatLight.y * (1.0 - uCoatLight.w)) * max(bars, lines) * seen;
    mirrored += sky * ${glsl(CLEAR_COAT.horizon)} * uCoatLight.y * smoothstep(-0.02, 0.02, ray.y) * exp(-7.0 * max(ray.y, 0.0));
    clearcoatSpecularDirect += mirrored * F_Schlick(material.clearcoatF0, material.clearcoatF90, saturate(dot(geometryClearcoatNormal, geometryViewDir)));
  }
  #endif`;

function varnish(material: THREE.MeshPhysicalMaterial, reflections: VehicleReflections | undefined): void {
  varnished.add(material);
  polish(material);
  extendShader(material, reflections ? 'varnish-panels' : 'varnish', shader => {
    if (reflections) {
      shader.uniforms.uCoatTravel = reflections.travel;
      shader.uniforms.uCoatLight = reflections.light;
      shader.vertexShader = 'uniform vec3 uCoatTravel; varying float vCoatTravel;\n' + shader.vertexShader.replace('#include <project_vertex>', /* glsl */`
        #include <project_vertex>
        vCoatTravel = uCoatTravel.z + dot(mvPosition.xyz, mat3(viewMatrix) * vec3(uCoatTravel.x, 0.0, uCoatTravel.y));`);
      shader.fragmentShader = 'uniform vec3 uCoatTravel; uniform vec4 uCoatLight; varying float vCoatTravel;\n' + shader.fragmentShader;
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_physical_fragment>', /* glsl */`
        #include <lights_physical_fragment>
        material.clearcoatF0 = vec3(${glsl(CLEAR_COAT.facing)});
        material.clearcoatF90 = ${glsl(CLEAR_COAT.edge)};
        material.diffuseColor *= ${glsl(CLEAR_COAT.depth)};`)
      .replace('#include <lights_fragment_end>', /* glsl */`
        ${reflections ? PANELS : ''}
        // The lamps' glints are held under the bloom: only what is left of them after this adds to the mirror.
        float glint = max(clearcoatSpecularDirect.r, max(clearcoatSpecularDirect.g, clearcoatSpecularDirect.b));
        clearcoatSpecularDirect /= 1.0 + glint / ${glsl(CLEAR_COAT.glint)};
        clearcoatRadiance *= ${glsl(CLEAR_COAT.surroundings)};
        #include <lights_fragment_end>`);
  });
}

/**
 * Every painted panel of a car. `paint` is the car's main colour, whatever finish its skin asks for. To be called again
 * after a change of skin: the builders set the layer of their own paint then, and may bring new liveries.
 */
export function applyClearCoat(car: THREE.Object3D, paint: THREE.Material, reflections?: VehicleReflections): void {
  const coat = (material: THREE.Material) => {
    if (varnished.has(material)) polish(material as THREE.MeshPhysicalMaterial);
    else if (isPaint(material) || material === paint && material instanceof THREE.MeshPhysicalMaterial && !material.transparent) varnish(material, reflections);
  };
  car.traverse(node => { if (node instanceof THREE.Mesh) for (const material of [node.material].flat()) coat(material); });
}
