import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { Atmosphere } from '../atmosphere';
import { cloudVolume, VOLUME_SIZE } from './cloudVolume';
import type { SkyRecipe } from './recipes';

/**
 * The HDRI of a circuit (R404): a 360° panorama in high dynamic range, painted by a shader instead of loaded from a
 * file. The sky, the light on the cars and the reflections all read the same picture. It is painted a tile at a time
 * into a spare picture while the race goes on, then faded in, so the sky keeps up with the course at a steady cost.
 */
export const PANORAMA = {
  /** Width of the picture (texels; half as high) at each quality, and of the copy that lights the cars. */
  width: { high: 4096, low: 2048 }, light: 1024,
  /** Tiles painted one per frame, and seconds a new picture takes to fade in. */
  tiles: 256, fade: 5,
  /** Samples along a ray through the clouds: the picture on show, the first one of a circuit and the light. */
  steps: { high: 72, low: 44 }, firstSteps: { high: 40, low: 30 }, lightSteps: 24,
  /** Radiance of the sun's disc, and the most of it the light copy keeps: the sun lamp of the scene does the rest. */
  sun: 80, sunLight: 60,
  /** Share of the sky's hue left in the light on the cars. */
  lightHue: .55,
};

const FRAGMENT = /* glsl */`
  precision highp sampler3D;
  varying vec2 vUv;
  uniform sampler3D tVolume;
  uniform vec3 uTop, uMid, uHorizon, uGlowColor, uSunDir, uCloudLit, uHaze, uGround;
  uniform float uGlow, uSun, uStars, uSteps, uSunPeak, uSunSize, uVivid;
  /** cover, bank, density, shade; base, top, size, cirrus. */
  uniform vec4 uCloud, uLayer;
  uniform vec3 uDrift;

  const float EARTH = 6371.;
  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 hash33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  float lobe(float c, float g) { return (1. - g * g) / pow(max(1e-4, 1. + g * g - 2. * g * c), 1.5) * .25; }

  /** Distance along a ray from the road to a shell this high (km). */
  float shell(float up, float height) {
    float b = EARTH * up;
    return -b + sqrt(b * b + 2. * EARTH * height + height * height);
  }

  float cloud(vec3 p, float height, bool fine) {
    vec3 q = p * .082 / uLayer.z + uDrift;
    float weather = texture(tVolume, q.xzy * vec3(.27, .27, .1) + .37).r;
    float cover = uCloud.x * (.35 + 1.3 * weather) + uCloud.y * smoothstep(5., 26., length(p.xz));
    float body = smoothstep(0., .09, height) * (1. - smoothstep(.22 + .6 * weather, .55 + .6 * weather, height));
    float edge = cover * (.35 + .65 * body);
    float shape = texture(tVolume, q).r;
    float d = clamp((shape - 1. + edge) / max(.12, edge), 0., 1.) * body;
    if (fine && d > 0.) d = clamp(d - texture(tVolume, q * 4.3 + shape * .06).g * .54 * (1. - d) * (.45 + .55 * height), 0., 1.);
    return d * uCloud.z;
  }

  void main() {
    // The layout three.js gives an equirectangular picture, so its light filter reads it as it is.
    float azimuth = (vUv.x - .5) * 6.28318530718, tilt = (vUv.y - .5) * 3.14159265359;
    vec3 d = vec3(cos(azimuth) * cos(tilt), sin(tilt), sin(azimuth) * cos(tilt));
    float h = max(d.y, 0.), t = pow(h, .45), sun = dot(d, uSunDir);
    vec3 color = mix(mix(uHorizon, uMid, smoothstep(0., .55, t)), uTop, smoothstep(.45, 1., t));
    float sunward = max(dot(normalize(d.xz + 1e-5), normalize(uSunDir.xz)), 0.);
    color += uGlowColor * exp(-h * 9.) * uGlow * (.45 + .55 * sunward);
    // Light scattered forward by the air: a wide veil around the sun and a tight bright one.
    color += vec3(1., .86, .62) * uSun * (.040 * lobe(sun, .62) + .0024 * lobe(sun, .93));

    if (uStars > 0. && d.y > 0.) {
      float veil = uStars * smoothstep(.01, .28, h);
      for (int layer = 0; layer < 3; layer++) {
        float scale = 62. + 47. * float(layer);
        vec3 cell = floor(d * scale), at = hash33(cell + float(layer) * 17.);
        vec3 star = normalize(cell + .15 + .7 * at);
        float far = 1. - dot(d, star), bright = pow(hash21(at.xy + at.z), 9.);
        color += mix(vec3(.62, .78, 1.), vec3(1., .82, .62), at.z) * veil * (.09 + 2.8 * bright) * step(.60, at.x) * exp(-far * 3.1e6 / (1. + 1.2 * bright));
      }
      // The band of the galaxy: a soft veil broken by darker lanes.
      float across = dot(d, normalize(vec3(.62, .38, -.68)));
      float dust = texture(tVolume, d * 1.9 + .2).r * .65 + texture(tVolume, d * 5.1).g * .35;
      color += vec3(.045, .060, .105) * veil * exp(-across * across * 16.) * smoothstep(.24, .86, dust) * 1.7;
    }

    vec3 disc = vec3(1., .95, .82) * uSunPeak * smoothstep(uSunSize, 1. - (1. - uSunSize) * .55, sun) * uSun;
    // By night the light comes from the moon: a pale disc with its seas, under the level at which lights bloom.
    float moonlight = clamp(uStars, 0., 1.) * (1. - uSun);
    float moon = smoothstep(.99976, .99981, sun) * moonlight;
    float seas = texture(tVolume, (d - uSunDir) * 9. + .5).r * .6 + texture(tVolume, (d - uSunDir) * 23. + .2).g * .4;
    vec3 moonDisc = vec3(.80, .88, 1.) * (.58 + .42 * smoothstep(.25, .7, seas));
    color += vec3(.20, .30, .52) * moonlight * (.030 * lobe(sun, .8) + .0009 * lobe(sun, .965));

    float seen = 1.;
    vec3 clouds = vec3(0.);
    float upward = max(d.y, 0.);
    if (d.y > -.004 && uCloud.x + uCloud.y > 0.) {
      float high = shell(upward, 8.5);
      vec2 streak = (d.xz * high) * .019 + uDrift.xz * .5;
      float wisps = texture(tVolume, vec3(streak.x * 1., .31, streak.y * .34)).r * .7 + texture(tVolume, vec3(streak.x * 3.1, .77, streak.y * .9)).g * .3;
      float cirrus = uLayer.w * smoothstep(.50, .94, wisps) * smoothstep(.03, .26, h) * .62;
      color = mix(color, uCloudLit * (.92 + .22 * lobe(sun, .7) * uSun), cirrus);

      float near = shell(upward, uLayer.x), far = min(shell(upward, uLayer.y), near + 24.);
      float span = far - near, stride = span / uSteps;
      float phase = .62 + .9 * lobe(sun, .78) + .16 * lobe(sun, -.25);
      vec3 lit = uCloudLit * (uSun * 1.42 + (1. - uSun) * 1.05) * phase, dim = mix(uCloudLit, mix(uTop, uHorizon, .72) * 1.12, .62) * (1. - .42 * uCloud.w);
      float along = near + stride * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), reach = 0., weight = 0.;
      float hidden = 0.;
      for (float i = 0.; i < uSteps * 1.7; i++) {
        if (along > far) break;
        vec3 p = d * along;
        float height = (length(vec3(p.x, p.y + EARTH, p.z)) - EARTH - uLayer.x) / (uLayer.y - uLayer.x);
        float body = cloud(p, height, true), pace = hidden > 0. ? stride * .3 : stride;
        if (body > .004 && hidden <= 0.) { along -= stride * .7; hidden = 5.; continue; }
        if (body > .004) {
          hidden = 5.;
          float shadow = 0., hop = .07;
          for (int j = 0; j < 5; j++) {
            vec3 q = p + uSunDir * hop;
            shadow += cloud(q, height + uSunDir.y * hop / (uLayer.y - uLayer.x), j < 2) * hop;
            hop *= 1.9;
          }
          // Beer's law, with a slower second term for the light that bounced around inside.
          float beam = max(exp(-shadow * 9.), .55 * exp(-shadow * 2.2)) * (1. - .55 * exp(-body * 7.));
          vec3 glow = lit * beam + dim * (.58 + .44 * clamp(height, 0., 1.));
          float thin = exp(-body * pace * 7.5);
          clouds += seen * (1. - thin) * glow;
          reach += seen * (1. - thin) * along; weight += seen * (1. - thin);
          seen *= thin;
          if (seen < .012) break;
        } else hidden -= 1.;
        along += pace;
      }
      if (weight > .001) {
        // Far clouds sink into the air between them and the road.
        float air = 1. - exp(-reach / weight / 46.);
        clouds = mix(clouds, weight * mix(uHorizon, uHaze, .35), air * .82);
      }
      float rim = smoothstep(-.004, .035, d.y);
      seen = mix(1., seen, rim);
      clouds *= rim;
    }
    color = color * seen + clouds + disc * seen * seen;
    color = mix(color, moonDisc, moon * seen * seen);
    color = mix(color, uHaze, exp(-h * 24.) * .62);
    // Under the horizon: haze first, then the ground, for what faces down.
    color = mix(color, uGround, smoothstep(0., -.24, d.y));
    // The light copy keeps part of the hue only: a silver car under a blue sky is still silver.
    color = mix(vec3(dot(color, vec3(.2126, .7152, .0722))), color, uVivid);
    gl_FragColor = vec4(clamp(color, vec3(0.), vec3(200.)), 1.);
  }
`;

const blackSky = (() => {
  let texture: THREE.DataTexture | undefined;
  return () => {
    if (!texture) { texture = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); texture.needsUpdate = true; }
    return texture;
  };
})();

export interface SkyPictures {
  /** The two pictures and how far the second one has faded in. */
  from: { value: THREE.Texture };
  to: { value: THREE.Texture };
  fade: { value: number };
}

export function createPanorama(renderer: THREE.WebGLRenderer) {
  const volume = new THREE.Data3DTexture(cloudVolume(), VOLUME_SIZE, VOLUME_SIZE, VOLUME_SIZE);
  volume.name = 'Procedural cloud volume';
  volume.format = THREE.RGFormat;
  volume.wrapS = volume.wrapT = volume.wrapR = THREE.RepeatWrapping;
  volume.minFilter = volume.magFilter = THREE.LinearFilter;
  volume.unpackAlignment = 1;
  volume.needsUpdate = true;
  const uniforms = {
    tVolume: { value: volume }, uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uGlowColor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uCloudLit: { value: new THREE.Color() },
    uHaze: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uGlow: { value: 0 }, uSun: { value: 1 }, uStars: { value: 0 },
    uSteps: { value: PANORAMA.steps.high }, uSunPeak: { value: PANORAMA.sun }, uSunSize: { value: .9997 }, uVivid: { value: 1 },
    uCloud: { value: new THREE.Vector4() }, uLayer: { value: new THREE.Vector4() }, uDrift: { value: new THREE.Vector3() },
  };
  const material = new THREE.ShaderMaterial({
    name: 'HDRI sky painter', uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAGMENT,
  });
  const quad = new FullScreenQuad(material);
  // 11 + 11 + 10 bits of float: high dynamic range in half the memory of half floats.
  const picture = (width: number, name: string) => {
    const target = new THREE.WebGLRenderTarget(width, width / 2, {
      format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, depthBuffer: false, generateMipmaps: false,
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping,
    });
    target.texture.name = name;
    target.texture.colorSpace = THREE.LinearSRGBColorSpace;
    return target;
  };
  let quality: 'high' | 'low' = 'high';
  let front = picture(PANORAMA.width.high, 'HDRI sky'), back = picture(PANORAMA.width.high, 'HDRI sky (next)');
  const light = new THREE.WebGLRenderTarget(PANORAMA.light, PANORAMA.light / 2, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
  light.texture.name = 'HDRI light';
  light.texture.mapping = THREE.EquirectangularReflectionMapping;
  const probe = new THREE.WebGLRenderTarget(16, 8, { type: THREE.FloatType, depthBuffer: false });
  const pmrem = new THREE.PMREMGenerator(renderer);
  let reflections: THREE.WebGLRenderTarget | null = null;
  const pictures: SkyPictures = { from: { value: blackSky() }, to: { value: blackSky() }, fade: { value: 1 } };
  const above = new THREE.Color(1, 1, 1), below = new THREE.Color(1, 1, 1);
  const pixels = new Float32Array(16 * 8 * 4);

  function paint(target: THREE.WebGLRenderTarget, first: number, count: number, tiles: number, steps: number): void {
    const previous = renderer.getRenderTarget(), rows = target.height / tiles;
    uniforms.uSteps.value = steps;
    target.scissorTest = true;
    for (let tile = first; tile < first + count; tile++) {
      target.scissor.set(0, Math.round(tile * rows), target.width, Math.max(1, Math.round((tile + 1) * rows) - Math.round(tile * rows)));
      renderer.setRenderTarget(target);
      quad.render(renderer);
      if (count > 1) renderer.getContext().flush();
    }
    target.scissorTest = false;
    renderer.setRenderTarget(previous);
  }

  /** The copy that lights the cars: a softer, larger sun of bounded strength, filtered for every roughness. */
  function relight(): void {
    uniforms.uSunPeak.value = PANORAMA.sunLight;
    uniforms.uSunSize.value = .9975;
    uniforms.uVivid.value = PANORAMA.lightHue;
    paint(light, 0, 1, 1, PANORAMA.lightSteps);
    uniforms.uVivid.value = 1;
    uniforms.uSunPeak.value = 0;
    paint(probe, 0, 1, 1, 16);
    uniforms.uSunPeak.value = PANORAMA.sun;
    uniforms.uSunSize.value = .9997;
    reflections = pmrem.fromEquirectangular(light.texture, reflections);
    renderer.readRenderTargetPixelsAsync(probe, 0, 0, 16, 8, pixels).then(() => {
      for (const [half, out] of [[0, below], [1, above]] as const) {
        let r = 0, g = 0, b = 0, total = 0;
        for (let y = half * 4; y < half * 4 + 4; y++) {
          const tilt = ((y + .5) / 8 - .5) * Math.PI, weight = Math.cos(tilt) * Math.abs(Math.sin(tilt));
          for (let x = 0; x < 16; x++) { const i = (y * 16 + x) * 4; r += pixels[i] * weight; g += pixels[i + 1] * weight; b += pixels[i + 2] * weight; total += weight; }
        }
        if (total > 0 && Number.isFinite(r + g + b)) out.setRGB(r / total, g / total, b / total);
      }
    }).catch(() => {});
    const gl = renderer.getContext() as WebGL2RenderingContext;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  }

  /** The palette and clouds of the picture being painted. */
  function mix(air: Atmosphere, recipe: SkyRecipe, sunDirection: THREE.Vector3, time: number): void {
    uniforms.uTop.value.copy(air.skyTop);
    uniforms.uMid.value.copy(air.skyHorizon).lerp(air.skyTop, .5);
    uniforms.uHorizon.value.copy(air.skyHorizon);
    uniforms.uGlowColor.value.copy(air.skyGlow);
    uniforms.uGlow.value = air.glow;
    uniforms.uSun.value = air.sunDisk;
    uniforms.uStars.value = air.stars;
    uniforms.uSunDir.value.copy(sunDirection);
    uniforms.uCloudLit.value.copy(air.cloud);
    uniforms.uHaze.value.copy(air.fog);
    uniforms.uGround.value.set(recipe.ground).multiplyScalar(.12 + .5 * Math.min(1, air.keyIntensity / 2.6) * (.35 + .65 * air.sunDisk));
    uniforms.uCloud.value.set(recipe.cover, recipe.bank, recipe.density * (.55 + .75 * air.cloudOpacity), recipe.shade);
    uniforms.uLayer.value.set(recipe.base, recipe.top, recipe.size, recipe.cirrus);
    uniforms.uDrift.value.set(recipe.seed * .137 + time * .00042, recipe.seed * .071, recipe.seed * .219 + time * .00021);
  }

  const signature = (air: Atmosphere) => [air.skyTop, air.skyHorizon, air.skyGlow, air.cloud, air.fog].flatMap(color => color.toArray())
    .concat(air.glow, air.sunDisk, air.stars, air.cloudOpacity * .3);
  let shown: number[] = [], painted: number[] = [], recipeShown: SkyRecipe | undefined;
  let tile = -1, paintedAt = -Infinity, fading = false, lastTime = 0;

  return {
    pictures,
    above, below,
    /** The filtered light for `scene.environment`; null before the first picture. */
    get reflections() { return reflections?.texture ?? null; },
    get busy() { return tile >= 0 || fading; },
    setQuality(value: 'high' | 'low') {
      if (value === quality) return;
      quality = value;
      front.setSize(PANORAMA.width[value], PANORAMA.width[value] / 2);
      back.setSize(PANORAMA.width[value], PANORAMA.width[value] / 2);
      shown = [];
    },
    /** Once a frame. A new circuit, or a jump along the course, is painted whole at once. */
    update(air: Atmosphere, recipe: SkyRecipe, sunDirection: THREE.Vector3, time: number): void {
      const wanted = signature(air);
      const away = (from: number[]) => from.length ? from.reduce((sum, value, i) => sum + Math.abs(value - wanted[i]), 0) : Infinity;
      if (recipe !== recipeShown || away(shown) > .5) {
        recipeShown = recipe;
        shown = painted = wanted;
        tile = -1; fading = false; paintedAt = time;
        mix(air, recipe, sunDirection, time);
        paint(front, 0, 32, 32, PANORAMA.firstSteps[quality]);
        relight();
        pictures.from.value = pictures.to.value = front.texture;
        pictures.fade.value = 1;
        lastTime = time;
        return;
      }
      const elapsed = Math.max(0, Math.min(.1, time - lastTime));
      lastTime = time;
      if (fading) {
        pictures.fade.value = Math.min(1, pictures.fade.value + elapsed / PANORAMA.fade);
        if (pictures.fade.value < 1) return;
        [front, back] = [back, front];
        pictures.from.value = front.texture;
        shown = painted;
        fading = false;
        return;
      }
      if (tile < 0) {
        if (away(shown) < .035 && Math.abs(time - paintedAt) < 24) return;
        painted = wanted; paintedAt = time; tile = 0;
        mix(air, recipe, sunDirection, time);
      }
      paint(back, tile++, 1, PANORAMA.tiles, PANORAMA.steps[quality]);
      if (tile < PANORAMA.tiles) return;
      tile = -1; fading = true;
      if (away(shown) >= .035) relight();
      pictures.to.value = back.texture;
      pictures.fade.value = 0;
    },
    dispose(): void {
      front.dispose(); back.dispose(); light.dispose(); probe.dispose(); reflections?.dispose();
      pmrem.dispose(); volume.dispose(); material.dispose(); quad.dispose();
    },
  };
}
export type Panorama = ReturnType<typeof createPanorama>;

/** GLSL: the sky in a direction, from the two pictures. */
export const PANORAMA_GLSL = /* glsl */`
  uniform sampler2D tSkyFrom, tSkyTo;
  uniform float uSkyFade;
  vec3 panorama(vec3 d) {
    vec2 at = vec2(atan(d.z, d.x) * .15915494309 + .5, asin(clamp(d.y, -1., 1.)) * .31830988618 + .5);
    vec3 sky = textureLod(tSkyTo, at, 0.).rgb;
    return uSkyFade < 1. ? mix(textureLod(tSkyFrom, at, 0.).rgb, sky, uSkyFade) : sky;
  }
  /** Four samples around the texel: the grain that the steps of the rays leave on the edge of a cloud averages out. */
  vec3 softPanorama(vec3 d) {
    vec2 at = vec2(atan(d.z, d.x) * .15915494309 + .5, asin(clamp(d.y, -1., 1.)) * .31830988618 + .5), texel = .75 / vec2(textureSize(tSkyTo, 0));
    vec3 sky = vec3(0.);
    for (int i = 0; i < 4; i++) {
      vec2 tap = at + texel * vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.);
      vec3 next = textureLod(tSkyTo, tap, 0.).rgb;
      sky += uSkyFade < 1. ? mix(textureLod(tSkyFrom, tap, 0.).rgb, next, uSkyFade) : next;
    }
    return sky * .25;
  }
`;
export const panoramaUniforms = ({ from, to, fade }: SkyPictures) => ({ tSkyFrom: from, tSkyTo: to, uSkyFade: fade });
