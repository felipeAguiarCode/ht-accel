import * as THREE from 'three';
import { SKY_SUN, type Atmosphere } from '../render/atmosphere';
import { PANORAMA_GLSL } from '../render/hdri/panorama';

const BODIES = {
  sea: { waves: 1, scale: 1.15, current: .78, foam: .39, tint: [.52, .65, .78] },
  harbour: { waves: .52, scale: .77, current: .43, foam: .06, tint: [.44, .60, .70] },
  river: { waves: .45, scale: .60, current: 1.25, foam: .02, tint: [.65, .53, .32] },
  lake: { waves: .40, scale: .68, current: .25, foam: .01, tint: [.43, .52, .50] },
} as const;
export type WaterBody = keyof typeof BODIES;

const SIZE = 128;
let rippleAtlas: THREE.DataTexture | undefined;

/** Periodic wind field. One texel encodes both normal slopes, wave height and crest breakup. */
function createRippleAtlas() {
  const height = new Float32Array(SIZE * SIZE);
  const pixels = new Uint8Array(height.length * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const u = x * 2 * Math.PI / SIZE, v = y * 2 * Math.PI / SIZE;
    const curl = .71 * Math.sin(2 * u - v) + .33 * Math.cos(u + 2 * v);
    const envelope = .76 + .24 * Math.cos(u - 2 * v + curl);
    const swell = .45 * Math.sin(2 * u + 5 * v + 2.1 * curl) + .28 * Math.cos(3 * u - 7 * v + 1.2 * curl);
    const facets = .12 * Math.sin(7 * u + 11 * v + curl) + .10 * Math.cos(8 * u - 13 * v + curl)
      + .05 * Math.sin(11 * u + 19 * v - curl);
    const i = y * SIZE + x;
    height[i] = envelope * swell + facets;
    pixels[4 * i + 3] = Math.round(255 * (.5 + .3 * Math.cos(3 * u + 2 * v + curl) + .2 * Math.sin(5 * u - 3 * v)));
  }
  const encode = (value: number) => Math.round(255 * THREE.MathUtils.clamp(.5 + .5 * value, 0, 1));
  const mask = SIZE - 1;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x;
    const dx = height[y * SIZE + ((x + 1) & mask)] - height[y * SIZE + ((x - 1) & mask)];
    const dz = height[((y + 1) & mask) * SIZE + x] - height[((y - 1) & mask) * SIZE + x];
    pixels[4 * i] = encode(dx * 1.94);
    pixels[4 * i + 1] = encode(dz * 1.94);
    pixels[4 * i + 2] = encode(height[i]);
  }
  const atlas = new THREE.DataTexture(pixels, SIZE, SIZE);
  atlas.name = 'Procedural water gradients';
  atlas.wrapS = atlas.wrapT = THREE.RepeatWrapping;
  atlas.magFilter = THREE.LinearFilter;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
  return atlas;
}

export function waterMaterial(body: WaterBody, banks = false) {
  const profile = BODIES[body];
  const [red, green, blue] = profile.tint;
  // Texture clones share their source and GPU upload, with independent material lifetimes.
  const tile = (rippleAtlas ??= createRippleAtlas()).clone();
  const water = new THREE.ShaderMaterial({
    name: 'Procedural water · ' + body,
    vertexColors: banks,
    uniforms: {
      time: { value: 0 }, uRipples: { value: tile },
      uWave: { value: new THREE.Vector4(profile.waves, profile.scale, profile.current, profile.foam) },
      uTint: { value: new THREE.Color().setRGB(red, green, blue) },
      uDeep: { value: new THREE.Color().setRGB(.045, .47, .56) },
      uShallow: { value: new THREE.Color().setRGB(.075, .68, .69) },
      uSky: { value: new THREE.Color().setRGB(.14, .56, .76) },
      uHorizon: { value: new THREE.Color().setRGB(.69, .86, .86) },
      tSkyFrom: { value: null }, tSkyTo: { value: null }, uSkyFade: { value: 1 }, uSkyPicture: { value: 0 },
      uGlitter: { value: .5 },
      uGlitterColor: { value: new THREE.Color(1, .95, .82) }, uGlitterDir: { value: SKY_SUN.clone() },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying float vDepth, vBank;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        vWorld = world.xyz;
        vec4 mv = viewMatrix * world;
        vDepth = -mv.z;
        vBank = 0.;
        #ifdef USE_COLOR
          vBank = color.r;
        #endif
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uRipples;
      uniform float time, uGlitter;
      uniform vec4 uWave;
      uniform vec3 uTint, uDeep, uShallow, uSky, uHorizon, uGlitterColor, uGlitterDir;
      varying vec3 vWorld;
      varying float vDepth, vBank;
      uniform float uSkyPicture;
      ${PANORAMA_GLSL}

      void main() {
        vec2 p = vWorld.xz / uWave.y;
        float t = time * uWave.z;
        mat2 rotateWind = mat2(.83, .56, -.56, .83);
        vec4 swell = texture2D(uRipples, p / 104. + vec2(.006, -.008) * t);
        vec4 wind = texture2D(uRipples, rotateWind * p / 29. + .12 * swell.rg + vec2(-.011, .017) * t);
        float footprint = max(length(dFdx(p)), length(dFdy(p)));
        float capillary = 1. - smoothstep(.19, 1.55, footprint);
        vec4 detail = texture2D(uRipples, p / 6.2 - .13 * wind.rg + vec2(.023, -.029) * t);
        float gust = smoothstep(.24, .82, swell.a);
        float calm = mix(1., .60, vBank);
        vec2 slope = (swell.rg - .5) * .51 + ((wind.rg - .5) * rotateWind) * (.32 + .29 * gust);
        slope += (detail.rg - .5) * .19 * capillary;
        vec3 n = normalize(vec3(-slope.x * uWave.x * calm, 1., -slope.y * uWave.x * calm));
        vec3 eye = normalize(cameraPosition - vWorld);
        float facing = clamp(dot(eye, n), 0., 1.);
        float grazing = 1. - facing;
        float fresnel = .02 + .98 * grazing * grazing * grazing * grazing * grazing;
        vec3 ray = reflect(-eye, n);
        float elevation = max(0., ray.y);
        vec3 sky = mix(uHorizon, uSky, smoothstep(0., .74, elevation));
        // The clouds of the HDRI on the water (R404); its sun is the glitter's.
        if (uSkyPicture > 0.) sky = mix(sky, min(panorama(normalize(vec3(ray.x, max(.02, ray.y), ray.z))), vec3(1.5)), uSkyPicture);
        float haze = smoothstep(580., 2450., vDepth);
        float bottom = clamp(.12 + .19 * swell.b + .10 * wind.b + .53 * vBank, 0., 1.);
        float facet = dot(n.xz, uGlitterDir.xz);
        vec3 body = mix(uDeep, uShallow, bottom) * uTint * (.67 + .23 * wind.b + .38 * facet);
        #ifdef USE_COLOR
          body *= 1. - .19 * smoothstep(.78, 1., vBank + .14 * (wind.a - .5));
        #endif
        float luminance = dot(body, vec3(.2126, .7152, .0722));
        body = mix(body, vec3(luminance), .08);
        vec3 color = mix(body, sky * .74, fresnel);
        float crest = smoothstep(.70, .93, wind.b + .30 * (detail.b - .5));
        float whitecaps = uWave.w * crest * smoothstep(.46, .75, swell.b) * (1. - .83 * haze);
        float shore = .19 * vBank * vBank * smoothstep(.58, .84, wind.a + .16 * detail.b);
        color = mix(color, mix(uHorizon, uGlitterColor, .21) * .78, whitecaps + shore);
        float spec = max(0., dot(ray, uGlitterDir));
        float clarity = 1. - .70 * haze;
        float glint = .19 * pow(spec, 23.) + pow(spec, 92.) * clarity;
        color += uGlitterColor * uGlitter * glint * .91;
        color = mix(color, uHorizon * .88, haze * .83);
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  water.addEventListener('dispose', () => tile.dispose());
  return water;
}

export function createWater(root: THREE.Group, centre: THREE.Vector3, level: number,
  size: number | THREE.BufferGeometry = 44000, body: WaterBody = 'sea'): THREE.ShaderMaterial {
  const water = new THREE.Mesh(typeof size === 'number' ? new THREE.PlaneGeometry(size, size) : size, waterMaterial(body));
  water.name = water.material.name;
  water.rotation.x = -Math.PI / 2;
  water.position.set(centre.x, level, centre.z);
  root.add(water);
  return water.material;
}

export function setWaterAtmosphere(water: THREE.ShaderMaterial, atmosphere: Atmosphere, glitterDirection: THREE.Vector3): void {
  const u = water.uniforms;
  u.uDeep.value.copy(atmosphere.seaDeep);
  u.uShallow.value.copy(atmosphere.seaShallow);
  u.uSky.value.copy(atmosphere.waterSky?.top ?? atmosphere.skyTop);
  u.uHorizon.value.copy(atmosphere.waterSky?.horizon ?? atmosphere.skyHorizon);
  const pictures = atmosphere.waterSky?.pictures;
  u.uSkyPicture.value = pictures ? .8 : 0;
  if (pictures) { u.tSkyFrom.value = pictures.from.value; u.tSkyTo.value = pictures.to.value; u.uSkyFade.value = pictures.fade.value; }
  u.uGlitter.value = atmosphere.glitter;
  u.uGlitterColor.value.copy(atmosphere.glitterColor);
  u.uGlitterDir.value.copy(glitterDirection);
}
