import * as THREE from 'three';

/**
 * Light that goes into a translucent material and comes out somewhere else (R405): moulded plastic, ice, snow. On top
 * of the stepped toon light a surface gets the light that crosses it from behind, light carried past the terminator,
 * and a warm rim where the shadow of the sun ends. All of it follows the lamps of the scene and their shadows.
 */
export interface Subsurface {
  /** Light that crosses the material toward the eye when the lamp is behind it. */
  through: number;
  /** How tight that glow is around the lamp. */
  focus: number;
  /** Light carried around the terminator, and how far it reaches (0..1). */
  wrap: number;
  reach: number;
  /** Glow of the material along the edge of a shadow, and the little that still arrives inside it. */
  edge: number;
  bleed: number;
  /** Colour the light takes inside; the deeper it goes the more of it. */
  tint: THREE.ColorRepresentation;
}

export const SUBSURFACE = {
  plastic: { through: 1.15, focus: 3.2, wrap: .30, reach: .55, edge: .55, bleed: .055, tint: '#ffbe82' },
  ice: { through: 1.5, focus: 2.2, wrap: .55, reach: .8, edge: .3, bleed: .16, tint: '#58b4ff' },
  snow: { through: .5, focus: 3, wrap: .4, reach: .65, edge: .25, bleed: .07, tint: '#a8cdff' },
} satisfies Record<string, Subsurface>;

export function translucent<T extends THREE.Material>(material: T, kind: keyof typeof SUBSURFACE): T {
  material.userData.subsurface = kind;
  return material;
}

const PARS = /* glsl */`
  uniform vec4 uInside;
  uniform vec3 uInsideEdge, uInsideTint;
  void subsurfaceLight(IncidentLight light, vec3 position, vec3 n, vec3 view, vec3 coat, ToonMaterial surface, inout ReflectedLight result) {
    RE_Direct(light, position, n, view, coat, surface, result);
    // Light that travels through the material keeps its strongest channel: orange goes to a deep orange, blue to blue.
    float peak = max(surface.diffuseColor.r, max(surface.diffuseColor.g, surface.diffuseColor.b));
    vec3 inside = surface.diffuseColor * mix(vec3(1.), surface.diffuseColor / max(peak, .02), .45);
    float facing = dot(n, light.direction);
    float wrapped = max(0., (facing + uInside.w) / (1. + uInside.w)) - max(0., facing);
    float behind = pow(saturate(dot(view, -normalize(light.direction + n * .28))), uInside.y) * (.35 + .65 * saturate(-facing + .35));
    vec3 carried = inside * mix(vec3(1.), uInsideTint, .35) * (uInside.x * behind * subsurfaceThin + uInside.z * wrapped);
    result.directDiffuse += light.color * carried * RECIPROCAL_PI;
    #if NUM_DIR_LIGHTS > 0
      // Only the sun has a soft shadow edge: where it is half covered, light seeps in from the lit side.
      vec3 sun = directionalLights[0].color;
      if (distance(light.direction, directionalLights[0].direction) < .001) {
        float lit = clamp(dot(light.color, vec3(1.)) / max(dot(sun, vec3(1.)), 1e-4), 0., 1.);
        result.directDiffuse += sun * inside * uInsideTint * (uInsideEdge.x * 4. * lit * (1. - lit) + uInsideEdge.y * (1. - lit)) * max(.25, facing) * RECIPROCAL_PI;
      }
    #endif
  }
  #undef RE_Direct
  #define RE_Direct subsurfaceLight
  void main() {`;

/** Adds the scattering to the toon version of a material marked by `translucent`. */
export function applySubsurface(source: THREE.Material, toon: THREE.MeshToonMaterial): void {
  const kind = source.userData.subsurface as keyof typeof SUBSURFACE | undefined;
  if (!kind) return;
  const { through, focus, wrap, reach, edge, bleed, tint } = SUBSURFACE[kind];
  const compile = toon.onBeforeCompile.bind(toon);
  const key = toon.customProgramCacheKey();
  toon.customProgramCacheKey = () => key + '-subsurface';
  toon.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.uInside = { value: new THREE.Vector4(through, focus, wrap, reach) };
    shader.uniforms.uInsideEdge = { value: new THREE.Vector3(edge, bleed, 0) };
    shader.uniforms.uInsideTint = { value: new THREE.Color(tint) };
    // How thin the material is here (1: a wall seen against the light). A surface shader may change it.
    shader.fragmentShader = 'float subsurfaceThin = 1.;\n' + shader.fragmentShader.replace('void main() {', PARS);
  };
}
