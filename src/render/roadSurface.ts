import * as THREE from 'three';
import { asphaltGrain, pavementVariation } from '../procedural/asphalt';
import { sharpTexture } from './sharpTextures';

export function createRoadSurface() {
  const variation = pavementVariation();
  const aggregate = sharpTexture(asphaltGrain());
  const width = { value: 4 };
  return {
    uniforms: { roadVariation: { value: variation }, roadHalfWidth: width },
    dryUniforms: {
      dryAggregate: { value: aggregate },
      winterRoad: { value: 0 },
      packedSnow: { value: 0 },
      snowLanes: { value: new THREE.Vector3() },
      winterTunnels: { value: new THREE.Vector4(-1000, -1000, -1000, -1000) },
      dryRoadWidth: width,
    },
    dispose() { variation.dispose(); aggregate.dispose(); },
  };
}

export type RoadSurfaceRenderer = ReturnType<typeof createRoadSurface>;

export const ROAD_VERTEX = /* glsl */ `
  varying vec3 vAsphaltWorld;
  varying float vAsphaltLateral;
`;

export const ROAD_FRAGMENT = /* glsl */ `
  varying vec3 vAsphaltWorld;
  varying float vAsphaltLateral;
  uniform sampler2D roadVariation;
  uniform float roadHalfWidth;
  float asphaltGrain;
  vec4 asphaltVariation;
`;

export const ROAD_ALBEDO = /* glsl */ `
  asphaltVariation = texture2D(roadVariation, vAsphaltWorld.xz * vec2(0.024, 0.033));
  asphaltGrain = clamp(diffuseColor.g * 3.0, 0.0, 1.0);
  float acrossRoad = abs(vAsphaltLateral) / max(1.0, roadHalfWidth);
  float wheelPaths = 1.0 - smoothstep(0.045, 0.17, min(abs(acrossRoad - 0.28), abs(acrossRoad - 0.71)));
  float wearing = (0.045 + 0.05 * asphaltVariation.g) * wheelPaths * (1.0 - smoothstep(70.0, 165.0, vViewPosition.z));
  diffuseColor.rgb *= 0.86 + 0.27 * asphaltVariation.r - wearing;
`;
