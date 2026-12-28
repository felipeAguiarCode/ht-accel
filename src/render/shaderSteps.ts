import type * as THREE from 'three';

/** Adds a step to what a material does to its shader, after the steps already there. */
export function extendShader(material: THREE.Material, key: string, step: (shader: THREE.WebGLProgramParametersWithUniforms) => void): void {
  const compile = material.onBeforeCompile.bind(material), previous = material.customProgramCacheKey();
  material.customProgramCacheKey = () => previous + '-' + key;
  material.onBeforeCompile = (shader, renderer) => { compile(shader, renderer); step(shader); };
}
