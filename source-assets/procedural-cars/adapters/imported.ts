import { BufferAttribute, Mesh, type Group, type MeshStandardMaterial, type Object3D } from 'three';
import type { Paint } from '../shared/types';
import { standaloneSpec } from './standalone';

interface ImportedRig<Style extends string> {
  car: Group;
  finish?: { paint: MeshStandardMaterial };
  lights(low: boolean, brake: boolean, high: boolean, park: boolean): void;
  setPaint(color: number, metal: number, style: Style): void;
  setWheels(style: Style): void;
  setRPM(rpm: number, load: number): void;
  setScreen?(installed: boolean): void;
  setGlazing?(installed: boolean): void;
  raiseSpoiler?(amount: number): void;
  openDoors?(amount: number): void;
  openCockpit?(amount: number): void;
  openCell?(amount: number): void;
  setCanopy?(amount: number): void;
  setTailgate?(amount: number): void;
  setIntakeClosed?(closed: boolean): void;
  openEngine?(amount: number): void;
  setHood?(installed: boolean): void;
  setKit?(installed: boolean): void;
  setVane?(installed: boolean): void;
  setRoof?(installed: boolean): void;
  setBoards?(installed: boolean): void;
  steer?(input: number): void;
}

const paintNames: Record<string, string> = {
  'bone-shaker': 'Candy Apple', 'twin-mill': 'Candy Red', 'celero-gt': 'Celero • enamel', chicane: 'Teku',
  hollowback: 'Metal Maniacs', 'porsche-917-rsai': '917 • enamel', 'power-rage': 'Teku',
};

function compactAttributes(root: Object3D, packNormals: boolean): void {
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    const normals = node.geometry.getAttribute('normal');
    if (packNormals && normals instanceof BufferAttribute && normals.array instanceof Float32Array) {
      const packed = Int16Array.from(normals.array, value => Math.round(Math.min(1, Math.max(-1, value)) * 32767));
      node.geometry.setAttribute('normal', new BufferAttribute(packed, normals.itemSize, true));
    }
    const colors = node.geometry.getAttribute('color');
    if (!(colors instanceof BufferAttribute) || !(colors.array instanceof Float32Array)) return;
    const packed = new Uint8Array(colors.array.length);
    for (let i = 0; i < packed.length; i++) {
      const value = colors.array[i];
      if (!(value >= 0 && value <= 1)) return;
      packed[i] = Math.round(value * 255);
    }
    node.geometry.setAttribute('color', new BufferAttribute(packed, colors.itemSize, true));
  });
}

export function importedSpec<Style extends string>(
  id: string, factory: () => ImportedRig<Style>, beep: () => void,
  paints: (Paint & { finish: number; metal: number })[], setHorn: (style: Style) => void,
) {
  return standaloneSpec(id, () => {
    const { setRoof, ...rig } = factory();
    const packNormals = Object.hasOwn(paintNames, id);
    compactAttributes(rig.car, packNormals);
    let paint = rig.finish?.paint;
    if (!paint) rig.car.traverse(node => {
      if (node instanceof Mesh && node.material.name === paintNames[id]) paint ??= node.material;
    });
    if (!paint) throw new Error(`Paint material missing for ${id}`);
    const setGlass = rig.setScreen ?? rig.setGlazing;
    const openHood = rig.openEngine ?? (rig.setHood && (amount => rig.setHood!(amount < .5)));
    let activeWheels = '';
    let frontHubs: Object3D[] = [];
    const steer = rig.steer ?? ((input: number) => {
      const angle = .33 * input;
      for (const hub of frontHubs) hub.rotation.y = Math.atan2(Math.sin(angle), Math.cos(angle) - hub.position.z * Math.sin(angle) / 3.3);
    });
    return {
      ...rig,
      finish: { paint },
      setPaint: (rgb: number, metal: number, style: string) => rig.setPaint(rgb, metal, style as Style),
      setWheels(style: string) {
        if (activeWheels === style) return;
        rig.setWheels(style as Style);
        const axle = rig.car.getObjectByName('Axles_' + style)!;
        compactAttributes(axle, packNormals);
        if (!rig.steer) {
          frontHubs = [axle.getObjectByName('Hub_FL')!, axle.getObjectByName('Hub_FR')!];
        }
        activeWheels = style;
      },
      steer,
      setRPM: id === 'rd-02' ? (rpm, load) => rig.setRPM(Math.max(4800, rpm * 4), load) : rig.setRPM,
      openDoors: (rig.openDoors ?? rig.openCockpit ?? rig.openCell ?? rig.setCanopy)!,
      openHood,
      openTrunk: rig.setTailgate,
      openIntakes: rig.setIntakeClosed && (amount => rig.setIntakeClosed!(amount < .5)),
      openSpoiler: rig.raiseSpoiler,
      switchGlass: setGlass,
      setWindows: amount => setGlass?.(!amount),
      setScreen: undefined,
      setWing: rig.setKit ?? rig.setVane,
      setRoofPanel: id === 'bone-shaker' ? undefined : setRoof,
      setRoofInstalled: id === 'bone-shaker' ? setRoof : undefined,
    };
  }, undefined, beep, paints, undefined, style => setHorn(style as Style));
}
