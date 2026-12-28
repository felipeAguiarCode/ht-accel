import * as THREE from 'three';

// Two independent scales of seamless variation, sampled in world metres by all asphalt meshes.
export function pavementVariation() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  let seed = 509281;
  const noise = (cells: number) => {
    const grid = Array.from({ length: cells * cells }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    return (u: number, v: number) => {
      const x = u * cells, y = v * cells;
      const ix = Math.floor(x), iy = Math.floor(y);
      const a = THREE.MathUtils.smoothstep(x - ix, 0, 1), b = THREE.MathUtils.smoothstep(y - iy, 0, 1);
      const at = (i: number, j: number) => grid[(i % cells) + (j % cells) * cells];
      return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(ix, iy), at(ix + 1, iy), a),
        THREE.MathUtils.lerp(at(ix, iy + 1), at(ix + 1, iy + 1), a), b);
    };
  };
  const large = noise(5), small = noise(28);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const i = (y * size + x) * 4;
    data[i] = Math.round(255 * (0.8 * large(u, v) + 0.2 * small(u, v)));
    data[i + 1] = Math.round(255 * small(u, v));
    data[i + 2] = Math.round(255 * small(v, u));
    data[i + 3] = 255;
  }
  const map = new THREE.DataTexture(data, size, size);
  map.name = 'Asphalt variation';
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** Fine chippings, shallow seams and mottled binder share one seamless, mipmapped tile. */
export function asphaltGrain() {
  const size = 512;
  let seed = 8123;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const labelledNoise = (cells: number) => {
    const values = Float32Array.from({ length: cells * cells }, random);
    const at = (x: number, y: number) => values[(x % cells) + (y % cells) * cells];
    return (u: number, v: number) => {
      const x = u * cells, y = v * cells;
      const i = Math.floor(x), j = Math.floor(y);
      const a = THREE.MathUtils.smoothstep(x - i, 0, 1), b = THREE.MathUtils.smoothstep(y - j, 0, 1);
      return THREE.MathUtils.lerp(THREE.MathUtils.lerp(at(i, j), at(i + 1, j), a),
        THREE.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
    };
  };
  const patches = labelledNoise(12), stones = labelledNoise(145), binder = labelledNoise(46);
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const pebble = stones(u, v), bitumen = binder(u, v), speckle = random();
    const i = (y * size + x) * 4;
    data[i] = Math.round(255 * (0.52 * pebble + 0.28 * speckle + 0.20 * bitumen));
    data[i + 1] = Math.round(255 * patches(u, v));
    data[i + 2] = Math.round(255 * bitumen);
    data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.name = 'Dry asphalt aggregate';
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const DRY_ASPHALT_VERTEX = /* glsl */ `
  varying vec2 vPavement;
`;

export const DRY_ASPHALT_FRAGMENT = /* glsl */ `
  varying vec2 vPavement;
  uniform sampler2D dryAggregate;
  uniform float winterRoad;
  uniform float packedSnow;
  uniform float dryRoadWidth;
  uniform vec3 snowLanes;
  uniform vec4 winterTunnels;

  float tunnelCover(vec2 portals, float distance) {
    return smoothstep(portals.x - 5., portals.x + 3., distance) *
      (1. - smoothstep(portals.y - 3., portals.y + 5., distance));
  }

  float tyreGroove(float x, float lane) {
    return 1. - smoothstep(.11, .35, abs(abs(x - lane) - .78));
  }

  vec3 dryPavement(vec3 base) {
    vec2 metres = vPavement * 7.0;
    vec3 grit = texture2D(dryAggregate, metres * vec2(.35, .32)).rgb;
    vec3 paving = texture2D(dryAggregate, metres * vec2(.089, .016)).rgb;
    float lateral = min(1.15, abs(metres.x) / max(1.0, dryRoadWidth));
    float rut = min(abs(lateral - .28), abs(lateral - .72));
    float tracks = (1.0 - smoothstep(.045, .16, rut)) * mix(.56, 1.0, paving.g);
    float edge = smoothstep(.72, 1.03, lateral);
    float seam = (1.0 - smoothstep(.012, .030, abs(lateral - .49 + .015 * (paving.b - .5)))) * paving.g;
    float aggregate = 1.0 + (grit.r - .5) * .68 + (paving.g - .5) * .26;
    vec3 pavement = base * aggregate * (1.04 - .21 * tracks - .09 * seam + .13 * edge * grit.b);
    float snow = smoothstep(.91, 1.05, lateral + (paving.g - .43) * .23 + (grit.g - .5) * .041);
    float cover = max(tunnelCover(winterTunnels.xy, metres.y), tunnelCover(winterTunnels.zw, metres.y));
    if (packedSnow > .5) {
      float x = metres.x + (paving.g - .5) * .24;
      float grooves = max(tyreGroove(x, snowLanes.x), max(tyreGroove(x, snowLanes.y), tyreGroove(x, snowLanes.z)));
      grooves *= .66 + .34 * paving.r;
      float grains = .76 + .24 * grit.r + .21 * paving.b;
      vec3 powder = vec3(.78, .86, .92) * grains;
      vec3 compact = vec3(.41, .52, .63) * grains;
      // Keep the entire corridor covered. Wheel travel and old snow under a roof expose denser snow.
      return mix(powder, compact, clamp(.66 * grooves + .26 * cover, 0., .92));
    }
    return mix(pavement, vec3(.56, .66, .75) * (.86 + .2 * grit.r), snow * winterRoad * (1. - cover) * .94);
  }
`;
