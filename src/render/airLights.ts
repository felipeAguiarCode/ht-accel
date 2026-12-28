/** Lamps and lava that light the haze around them (R416): the themes place them, volumetric.ts draws them. */
import * as THREE from 'three';

export interface AirLight {
  position: THREE.Vector3;
  color: THREE.Color;
  /** Strength of the glow, and how wide it gets (m). */
  power: number;
  radius: number;
  /** How far away it is still drawn (m). */
  carry: number;
}
type Spec = { x: number; y: number; z: number; color: THREE.ColorRepresentation; power: number; radius: number; carry?: number };

/** Hangs a glow on an object, in the object's own space. */
export function addAirLight(object: THREE.Object3D, spec: Spec): void {
  (object.userData.airLights ??= []).push(spec);
}

/** Every glow under a circuit, in the world. The signs of the gates count too. */
export function collectAirLights(root: THREE.Object3D): AirLight[] {
  const lights: AirLight[] = [];
  root.updateWorldMatrix(true, true);
  root.traverse(owner => {
    for (const { x, y, z, color, power, radius, carry = 260 } of (owner.userData.airLights ?? []) as Spec[])
      lights.push({ position: owner.localToWorld(new THREE.Vector3(x, y, z)), color: new THREE.Color(color), power, radius, carry });
    const gate = owner.userData.gantryLight as { height: number; color: string } | undefined;
    if (gate) lights.push({ position: owner.localToWorld(new THREE.Vector3(0, gate.height, 0)), color: new THREE.Color(gate.color), power: .11, radius: 22, carry: 240 });
  });
  return lights;
}
