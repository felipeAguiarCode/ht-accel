import * as THREE from 'three';
import type { CarConfig, GameState } from '../game';
import type { HandlingConfig } from '../physics/handling';

/** Deterministic pseudo-random sequence (the same every run). */
function sequence(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

/** Shared ramp for the additional high-speed lens effects. */
export const highSpeedEffect = (kmh: number) => THREE.MathUtils.smoothstep(kmh, 300, 345);

/** Give the shell a suspension pivot. Wheel mounts keep their authored transforms and steering axes. */
export function mountSprungBody(model: THREE.Group, wheels: readonly { node: THREE.Object3D }[]): THREE.Group {
  model.updateWorldMatrix(true, true);
  const inverse = model.matrixWorld.clone().invert();
  const shell = new THREE.Group();
  shell.name = 'sprung-body';
  const mounts = new Map<THREE.Object3D, THREE.Group>();
  for (const { node } of wheels) {
    const parent = node.parent!;
    let mount = mounts.get(parent);
    if (!mount) {
      mount = new THREE.Group();
      mount.matrixAutoUpdate = false;
      mount.matrix.multiplyMatrices(inverse, parent.matrixWorld);
      mounts.set(parent, mount);
    }
    mount.add(node);
  }
  shell.add(...model.children.slice());
  model.add(shell, ...mounts.values());
  return shell;
}

/** R410: how far the car noses into a bend per g of cornering (rad), and how quickly (1/s). */
export const ATTITUDE = { perG: 0.125, rate: 7 } as const;

type RoadHeight = (distance: number, lateral: number) => number;

/** Sparse, rounded hollows and rises in metres. Both cars sample the same surface, including on later laps. */
export function roadIrregularities(circuit: string, length: number, lapLength?: number): RoadHeight {
  const cells = Math.max(1, Math.round((lapLength ?? length) / 180));
  const span = (lapLength ?? length) / cells;
  let seed = 2166136261;
  for (const letter of circuit) seed = Math.imul(seed ^ letter.charCodeAt(0), 16777619);
  const random = sequence(seed);
  const patches = Array.from({ length: cells }, () => {
    if (random() < 0.38) return null;
    return {
      center: span * (0.16 + random() * 0.68),
      halfWidth: 4 + random() * 8,
      height: (0.024 + random() * 0.045) * (random() < 0.5 ? -1 : 1),
      skew: (random() - 0.5) * 1.7,
    };
  });
  return (distance, lateral) => {
    const index = Math.floor(distance / span);
    const patch = patches[lapLength ? THREE.MathUtils.euclideanModulo(index, cells) : index];
    if (!patch) return 0;
    const u = (distance - index * span - patch.center + THREE.MathUtils.clamp(lateral, -14, 14) * patch.skew) / patch.halfWidth;
    return Math.abs(u) < 1 ? patch.height * (1 - u * u) ** 3 : 0;
  };
}

/** Render-only heave (m), pitch and roll (rad), driven by wheel contacts and weight transfer. */
export class BodySuspension {
  private readonly travel = new THREE.Vector3();
  private readonly velocity = new THREE.Vector3();
  private readonly target = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private readonly response: number;
  private readonly omega: number;
  private readonly halfBase: number;
  private readonly dampingRatio: number;
  private readonly rollGain: number;
  private readonly pitchGain: number;
  private readonly speedStiffness: number;
  private readonly aeroPitch: number;
  private readonly aeroRate: number;
  private previousDistance = NaN;
  private previousGrade = 0;
  private previousCourse = 0;
  private lateralLoad = 0;
  private clock = 0;
  buffet = 0;
  /**
   * R410: on grip the whole car noses into the bend it is taking (rad about +Y, left-positive), up to about ten degrees,
   * and squares up as the road straightens. A slide has its own real angle, so this gives way to it.
   */
  attitude = 0;

  constructor(readonly shell: THREE.Group, setup: HandlingConfig, model: string) {
    const inverseMass = THREE.MathUtils.clamp(1400 / setup.mass, 0.55, 1.85);
    this.response = Math.sqrt(inverseMass);
    // Grip, polar inertia and axle spacing distinguish a soft saloon from a short, stiff sports car.
    const stiffness = THREE.MathUtils.clamp((setup.gripAccel - 16) / 9, 0, 1);
    const inertiaRadius = Math.sqrt(setup.inertia / setup.mass);
    let seed = 1;
    for (const c of model) seed = Math.imul(seed, 31) + c.charCodeAt(0);
    const trim = sequence(seed);
    this.omega = (7.6 + stiffness * 5.1 + trim() * 1.5) * this.response;
    this.dampingRatio = 0.76 + 0.12 * stiffness + trim() * 0.07;
    // R410: half as much again as before, for the 5 to 6 degrees of roll measured in a hard bend.
    this.rollGain = 1.5 * (0.043 - 0.023 * stiffness) * inertiaRadius * (0.88 + trim() * 0.24);
    this.pitchGain = (2.55 / setup.wheelbase) * (1.3 - 0.6 * stiffness + trim() * 0.15);
    this.speedStiffness = 0.07 + stiffness * 0.18;
    this.halfBase = setup.wheelbase * 0.5;
    const compliance = THREE.MathUtils.clamp(this.response * (2.55 / setup.wheelbase), 0.72, 1.32);
    this.aeroPitch = 0.0021 * compliance * (1.12 - 0.37 * stiffness) * (0.86 + trim() * 0.28);
    this.aeroRate = 14 + 5 * stiffness + trim() * 4;
  }

  /** Cornering felt by the body, in g, positive in a right-hand bend. */
  get cornering(): number { return this.lateralLoad; }

  reset(): void {
    this.previousDistance = NaN;
    this.lateralLoad = 0;
    this.clock = this.buffet = this.attitude = 0;
    this.travel.set(0, 0, 0);
    this.velocity.set(0, 0, 0);
    this.shell.position.y = 0;
    this.shell.rotation.set(0, 0, 0);
  }

  shift(up: boolean, perfect: boolean): void {
    this.velocity.y += (up ? (perfect ? 0.31 : 0.18) : -0.12) * this.response;
  }

  /** Four wheels back on the road after a jump: the body drops onto its springs and the nose comes up. */
  land(impact: number): void {
    this.velocity.x -= 1.25 * impact * this.response;
    this.velocity.y -= 0.62 * impact * this.response;
  }

  update(dt: number, car: Pick<GameState, 'distance' | 'speed' | 'lateral' | 'steering' | 'slip' | 'yawOffset'> & Partial<Pick<GameState, 'scraping' | 'scrapeSide' | 'airHeight'>> & { car?: Pick<CarConfig, 'maxSpeed'> },
    heading: number, grade: number, accelKmhS: number, heightAt: RoadHeight): void {
    if (dt <= 0) return;
    if (Math.abs(car.distance - this.previousDistance) > 30) this.reset();
    const fresh = Number.isNaN(this.previousDistance);
    const start = fresh ? car.distance : this.previousDistance;
    const speed = car.speed / 3.6;
    // Measure the direction of travel: countersteering in a slide can point the wheels the other way.
    const course = heading - car.yawOffset + car.slip;
    const turn = THREE.MathUtils.euclideanModulo(this.previousCourse - course + Math.PI, 2 * Math.PI) - Math.PI;
    const cornerLoad = fresh ? 0 : THREE.MathUtils.clamp(turn * speed / (dt * 9.81), -1.4, 1.4);
    this.lateralLoad += (cornerLoad - this.lateralLoad) * -Math.expm1(-11 * dt);
    const flight = car.airHeight ?? 0;
    const gripping = 1 - THREE.MathUtils.smoothstep(Math.abs(car.slip), 0.06, 0.3);
    const nose = -ATTITUDE.perG * this.lateralLoad * gripping * THREE.MathUtils.smoothstep(car.speed, 60, 140);
    this.attitude += (nose - this.attitude) * -Math.expm1(-ATTITUDE.rate * dt);
    const gradeLoad = fresh ? 0 : THREE.MathUtils.clamp((grade - this.previousGrade) * speed / (dt * 9.81), -1, 1);
    this.previousDistance = car.distance;
    this.previousGrade = grade;
    this.previousCourse = course;
    const moving = THREE.MathUtils.smoothstep(car.speed, 1, 35);
    const roadGain = moving * this.response * (0.5 + 0.5 * THREE.MathUtils.smoothstep(car.speed, 30, 200));
    const scrape = car.scraping ? (car.scrapeSide ?? Math.sign(car.lateral)) * moving : 0;
    this.clock += dt;
    const top = car.car?.maxSpeed ?? 320;
    const load = THREE.MathUtils.smoothstep(car.speed, top * 0.81, top * 0.99);
    const gust = load * this.aeroPitch * (0.81 + 0.19 * Math.sin(this.clock * 2.4 + car.distance * 0.008));
    const wave = this.clock * this.aeroRate;
    const aero = gust * (0.82 * Math.sin(wave) + 0.18 * Math.sin(wave * 1.86 + 1.1));
    const rattle = Math.sin(this.clock * 42) * .60 + Math.sin(this.clock * 67 + 1) * .40;
    const railRattle = Math.abs(scrape) * Math.sin(this.clock * 91) * 0.005;
    this.buffet = aero * 0.55 + railRattle;
    const lean = -(this.rollGain * this.lateralLoad + 0.008 * car.steering * Math.min(car.speed / 350, 1) + 0.017 * scrape) / this.response;
    const weightTransfer = fresh ? 0 : THREE.MathUtils.clamp(-accelKmhS * 0.00062 * this.pitchGain, -0.034, 0.044) * moving / this.response;

    // Exact damped-spring step for a held target. Sample between frames so a
    // short seam still reaches the front and rear axle separately on a 30 Hz display.
    const steps = Math.max(1, Math.ceil(dt * 60));
    const step = dt / steps;
    const omega = this.omega * (1 + this.speedStiffness * THREE.MathUtils.smoothstep(car.speed, 65, 320));
    const damped = omega * Math.sqrt(1 - this.dampingRatio ** 2);
    const decay = Math.exp(-this.dampingRatio * omega * step);
    const angle = damped * step;
    const cosine = decay * Math.cos(angle);
    const sine = decay * Math.sin(angle) / damped;
    const damping = this.dampingRatio * omega * sine;
    const left = car.lateral - 0.8, right = car.lateral + 0.8;
    for (let i = 0; i < steps; i++) {
      const station = start + (car.distance - start) * (i + 0.5) / steps;
      const frontLeft = heightAt(station + this.halfBase, left), frontRight = heightAt(station + this.halfBase, right);
      const rearLeft = heightAt(station - this.halfBase, left), rearRight = heightAt(station - this.halfBase, right);
      const front = (frontLeft + frontRight) * 0.5, rear = (rearLeft + rearRight) * 0.5;
      this.target.set(
        // In the air the wheels hang and the body floats up on its springs.
        flight > 0 ? Math.min(0.05, flight * 0.4)
          : roadGain * (front + rear) * 0.5 - 0.017 * gradeLoad / this.response - 0.011 * Math.abs(scrape),
        roadGain * (rear - front) / (2 * this.halfBase) + weightTransfer,
        roadGain * (frontLeft + rearLeft - frontRight - rearRight) / (2 * (right - left)) + lean,
      );
      this.offset.copy(this.travel).sub(this.target);
      this.travel.copy(this.target).addScaledVector(this.offset, cosine + damping).addScaledVector(this.velocity, sine);
      this.velocity.multiplyScalar(cosine - damping).addScaledVector(this.offset, -omega * omega * sine);
    }
    this.shell.position.y = this.travel.x + aero * 2.25 + railRattle * 2.8;
    this.shell.rotation.set(this.travel.y + aero + railRattle, 0,
      this.travel.z + gust * Math.sin(wave * 0.79 + 1.7) * 0.54 + scrape * rattle * 0.008);
  }
}
