import * as THREE from 'three';
import { ARCADE_FLAME_FRAGMENT } from '../procedural/arcadeFlame';

const DURATION = 0.44;
/** The pop at the pipe (R409, three frames of the reference): a round yellow-white flare this wide (m) and long (s). */
export const EXHAUST_POP = { size: 0.95, seconds: 0.13 };
const EMBERS = 32;
const exhaustForward = new THREE.Vector3(0, 0, -1);

import { content } from '../content/catalog';

export function createExhaustFlames(parent: THREE.Group) {
  const geometry = new THREE.PlaneGeometry(1, 1);
  const positions = geometry.getAttribute('position');
  const sourceUv = Array.from(geometry.getAttribute('uv').array);
  const sourceIndex = Array.from(geometry.index!.array);
  const vertices: number[] = [], uv: number[] = [], indices: number[] = [];
  // Three crossed planes give the little jet a visible profile from overhead and both sides of the car.
  for (let blade = 0; blade < 3; blade++) {
    const angle = blade * Math.PI / 3;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      vertices.push(x * Math.cos(angle), x * Math.sin(angle), -positions.getY(i) - 0.5);
    }
    uv.push(...sourceUv);
    indices.push(...sourceIndex.map(i => i + positions.count * blade));
  }
  const crossed = new THREE.BufferGeometry();
  crossed.name = 'exhaust-flame-jet';
  crossed.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  crossed.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  crossed.setIndex(indices);
  geometry.dispose();

  const material = new THREE.ShaderMaterial({
    defines: { EXHAUST_JET: 1 },
    uniforms: { uFlame: { value: new THREE.Color() }, uJet: { value: 1 }, age: { value: 1 }, phase: { value: 0 } },
    vertexShader: /* glsl */`
      uniform float age;
      uniform float phase;
      varying vec2 vUv;
      varying float vOpacity;
      varying float vPhase;
      varying float vAge;
      varying float vJetDepth;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        vUv = vec2(uv.x * 2.0 - 1.0, uv.y);
        vOpacity = (1.0 - age) * (1.0 + 0.5 * age);
        vJetDepth = -eye.z;
        vPhase = phase;
        vAge = age;
        gl_Position = projectionMatrix * eye;
      }
    `,
    fragmentShader: ARCADE_FLAME_FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    toneMapped: false, forceSinglePass: true,
  });
  const emberGeometry = new THREE.BufferGeometry();
  const emberSpread = new Float32Array(EMBERS * 3);
  for (let i = 0; i < EMBERS; i++) {
    const angle = i * 2.39996;
    const spread = 0.38 + (i % 7) * 0.12;
    emberSpread.set([Math.cos(angle) * spread, Math.sin(angle) * spread + 0.12, (i % 13) / 13], i * 3);
  }
  emberGeometry.setAttribute('position', new THREE.BufferAttribute(emberSpread, 3));
  const emberMaterial = new THREE.ShaderMaterial({
    uniforms: { age: material.uniforms.age, power: { value: 1 } },
    vertexShader: /* glsl */`
      uniform float age;
      uniform float power;
      varying float glow;
      void main() {
        float time = max(0.0, age - position.z * 0.22);
        vec2 spread = position.xy * pow(time, 0.82) * power;
        vec3 plume = vec3(spread.x, spread.y - time * time * 0.55, -time * (2.5 + position.z * 4.6) * power);
        vec4 view = modelViewMatrix * vec4(plume, 1.0);
        glow = smoothstep(0.0, 0.07, time) * (1.0 - smoothstep(0.19, 0.64 + position.z * 0.23, time)) * smoothstep(1.0, 2.6, -view.z);
        gl_PointSize = clamp((6.0 + 34.0 * position.z) / max(1.0, -view.z), 1.1, 10.0);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */`
      varying float glow;
      void main() {
        float radius = length((gl_PointCoord - 0.5) * 2.0);
        float alpha = (1.0 - smoothstep(0.07, 1.0, radius)) * glow;
        if (alpha < 0.012) discard;
        gl_FragColor = vec4(mix(vec3(1.9, 0.38, 0.04), vec3(2.3, 1.66, 0.91), 1.0 - radius), alpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
  const haloMaterial = new THREE.ShaderMaterial({
    uniforms: { age: material.uniforms.age, tint: material.uniforms.uFlame },
    vertexShader: /* glsl */`
      varying vec2 jetUv;
      varying vec3 eye;
      void main() {
        jetUv = uv;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        eye = view.xyz;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */`
      uniform float age;
      uniform vec3 tint;
      varying vec2 jetUv;
      varying vec3 eye;
      void main() {
        float along = jetUv.y;
        float across = abs(jetUv.x - 0.5) * 2.0;
        float plume = exp(-across * across * 5.4 / (1.12 - 0.8 * along));
        float flash = smoothstep(0.0, 0.06, along) * (1.0 - smoothstep(0.29, 1.0, along));
        float rings = 0.8 + 0.2 * cos(along * 32.0 - age * 28.0);
        float cameraFade = smoothstep(2.6, 5.0, -eye.z);
        float alpha = plume * flash * (1.0 - age) * rings * 0.18 * cameraFade;
        if (alpha < 0.012) discard;
        vec3 ion = mix(vec3(0.82, 0.22, 0.085), tint, 0.19 * (1.0 - across));
        gl_FragColor = vec4(ion, alpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, toneMapped: false, forceSinglePass: true,
  });
  // Turned to the lens and pulled a little toward it, so the bumper never cuts it.
  const popMaterial = new THREE.ShaderMaterial({
    uniforms: { age: material.uniforms.age, size: { value: EXHAUST_POP.size } },
    vertexShader: /* glsl */`
      uniform float size;
      varying vec2 popUv;
      void main() {
        popUv = position.xy * 2.0;
        vec4 view = modelViewMatrix * vec4(0.0, 0.0, -0.12, 1.0);
        view.xy += position.xy * size;
        view.z += 0.3;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */`
      uniform float age;
      varying vec2 popUv;
      void main() {
        float angle = atan(popUv.y, popUv.x);
        float radius = length(popUv) * (1.0 + 0.10 * sin(angle * 5.0 + age * 40.0) + 0.06 * sin(angle * 11.0 - age * 23.0));
        float life = 1.0 - smoothstep(${(EXHAUST_POP.seconds * 0.6 / DURATION).toFixed(3)}, ${(EXHAUST_POP.seconds / DURATION).toFixed(3)}, age);
        float core = 1.0 - smoothstep(0.28, 0.52, radius), glow = 1.0 - smoothstep(0.25, 1.0, radius);
        float alpha = max(core, glow * glow * 0.85) * life;
        if (alpha < 0.012) discard;
        gl_FragColor = vec4(mix(vec3(0.98, 0.80, 0.22), vec3(1.0, 0.99, 0.90), core), alpha);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const popGeometry = new THREE.PlaneGeometry(1, 1);
  popGeometry.name = 'exhaust-pop';
  const group = new THREE.Group();
  group.name = 'exhaust-flames';
  group.visible = false;
  const tubes: { port: THREE.Group; core: THREE.Mesh; halo: THREE.Mesh }[] = [];
  let outlets = 0;
  parent.add(group);
  let elapsed = DURATION;
  let lastCut = 0;
  let lastThrottle = 0;
  let loadTime = 0;
  let cooldown = 0;
  let power = 1;
  let popping = false;

  function reset(): void {
    group.visible = false;
    elapsed = DURATION;
    lastCut = 0;
    lastThrottle = 0;
    loadTime = cooldown = 0;
  }

  return {
    setPorts(ports: readonly THREE.Vector3[], tint: THREE.Color, yaw = 0, directions?: readonly THREE.Vector3[]) {
      material.uniforms.uFlame.value.copy(tint);
      outlets = ports.length;
      while (tubes.length < outlets) {
        const port = new THREE.Group();
        const core = new THREE.Mesh(crossed, material);
        const halo = new THREE.Mesh(crossed, haloMaterial);
        const embers = new THREE.Points(emberGeometry, emberMaterial);
        halo.renderOrder = 7;
        core.renderOrder = 8;
        embers.renderOrder = 9;
        embers.frustumCulled = false;
        const flare = new THREE.Mesh(popGeometry, popMaterial);
        flare.renderOrder = 10;
        flare.frustumCulled = false;
        port.add(halo, core, embers, flare);
        tubes.push({ port, core, halo });
        group.add(port);
      }
      tubes.forEach((tube, index) => {
        tube.port.visible = index < ports.length;
        if (ports[index]) {
          tube.port.position.copy(ports[index]);
          const direction = directions?.[index];
          if (direction) tube.port.quaternion.setFromUnitVectors(exhaustForward, direction);
          else tube.port.rotation.set(0, yaw, 0);
        }
      });
      reset();
    },
    /** One pop at the next update, whatever the throttle does (a drift's entry). */
    pop() { popping = true; },
    update(dt: number, cut: number, throttle: number, revs: number) {
      if (!outlets) return;
      cooldown = Math.max(0, cooldown - dt);
      const shifted = cut > lastCut + 0.005;
      const lifted = lastThrottle >= 0.32 && throttle < 0.32 && loadTime > 0.2 && revs >= 0.66;
      if (cooldown === 0 && (shifted || lifted || popping)) {
        elapsed = 0;
        power = shifted ? 1.16 + Math.random() * 0.23 : 0.72 + Math.random() * 0.30;
        cooldown = shifted ? 0.36 : 0.75 + Math.random() * 0.55;
      } else elapsed = Math.min(DURATION, elapsed + dt);
      popping = false;
      loadTime = throttle > 0.65 && revs > 0.62 ? Math.min(1, loadTime + dt) : Math.max(0, loadTime - dt * 1.5);
      lastCut = cut;
      lastThrottle = throttle;
      group.visible = elapsed < DURATION;
      if (!group.visible) return;
      const age = elapsed / DURATION;
      material.uniforms.age.value = age;
      material.uniforms.phase.value = elapsed * 6;
      popMaterial.uniforms.size.value = EXHAUST_POP.size * (outlets > 1 ? 0.72 : 1) * (0.7 + 0.3 * power);
      emberMaterial.uniforms.power.value = power;
      tubes.forEach(({ port, core, halo }, index) => {
        const flash = 0.68 + 0.32 * THREE.MathUtils.smoothstep(age, 0, 0.17);
        const flicker = 0.85 + 0.15 * Math.cos(elapsed * 89 + index * 3);
        const width = THREE.MathUtils.lerp(0.39, 0.12, age) * Math.sqrt(power) * (outlets > 2 ? 0.76 : 1);
        const reach = (0.35 + 1.85 * (1 - age) ** 1.27) * flash * flicker * power;
        port.scale.setScalar(content.effects.exhaust ?? 1);
        core.scale.set(width, width * 0.89, reach);
        halo.scale.set(width * 1.55, width * 1.36, reach * 1.06);
      });
    },
    reset,
    dispose() {
      crossed.dispose();
      material.dispose();
      emberGeometry.dispose();
      emberMaterial.dispose();
      haloMaterial.dispose();
      popGeometry.dispose();
      popMaterial.dispose();
      group.removeFromParent();
    },
  };
}
