import * as THREE from 'three';
import { getRoadSample } from '../track';
import type { CircuitConfig } from '../circuits';
import { sharpTexture } from '../render/sharpTextures';
import type { Materials } from '../world/common';

/** The strips and venue tiles already have positions in circuit coordinates. Sharing this projection
 * across chunks keeps the blades, gravel and cement grain continuous through their seams. */
function terrainUV(geometry: THREE.BufferGeometry) {
  const p = geometry.getAttribute('position'), uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / 5.5;
    uv[i * 2 + 1] = (p.getZ(i) + 0.3 * p.getY(i)) / 5.5;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function applyCourseSurfaces(root: THREE.Group, materials: Materials, circuit: CircuitConfig, themeId: string, useImageTiles = true) {
  const road = materials.road as THREE.MeshStandardMaterial;
  // The moulded plastic of the toy tracks (R402) has its own surface: no asphalt wear.
  road.userData.dryPavement = !road.userData.mouldedTrack;
  road.userData.raceWear = !!circuit.lapLength && !road.userData.mouldedTrack;
  if (!useImageTiles) return { ready: Promise.resolve() };
  const loader = new THREE.TextureLoader(), pending: Promise<void>[] = [];
  function tile(file: string, normal: boolean, repeat: number) {
    const url = './assets/environment/' + file + (normal ? '_normal' : '') + '.webp';
    let texture!: THREE.Texture;
    pending.push(new Promise<void>((resolve, reject) => { texture = loader.load(url, () => resolve(), undefined, reject); }));
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.setScalar(repeat);
    texture.colorSpace = normal ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    return sharpTexture(texture);
  }
  function coat(names: string[], file: string, repeat: number, relief: number) {
    const matched = names.map(name => materials[name]).filter((m): m is THREE.MeshStandardMaterial =>
      m instanceof THREE.MeshStandardMaterial && !m.userData.proceduralSurface);
    if (!matched.length) return;
    const map = tile(file, false, repeat), normalMap = tile(file, true, repeat);
    for (const m of matched) {
      m.map ??= map; m.normalMap ??= normalMap; m.normalScale.setScalar(relief); m.needsUpdate = true;
    }
  }
  if (road.userData.surfaceFinish === 'asphalt' && !road.userData.proceduralSurface) {
    road.color.set(circuit.lapLength ? '#d5dee4' : '#c5c9cd');
    coat(['road'], circuit.lapLength ? 'circuit_asphalt' : 'street_asphalt', 1.65, 0.38);
  }
  coat(['shoulder', 'forestShoulder', 'deckShoulder', 'gutter', 'gpPaving', 'lagunaDeck', 'casinoStone', 'gpDeck', 'c1Shoulder'], 'pit_concrete', 1.25, 0.30);
  const builtUp = ['ghostline', 'underground', 'highway', 'c1-inner', 'wangan-west', 'yokohane-down', 'hanshin-run'].includes(themeId);
  if (!circuit.snowfall) coat(['terrain'], builtUp ? 'pit_concrete' : 'grass_ground', 1, builtUp ? 0.21 : 0.43);
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh) return;
    if (object.material === materials.terrain || object.material === materials.gpPaving || object.material === materials.lagunaDeck)
      terrainUV(object.geometry);
    if (object.material === road && !object.geometry.getAttribute('uv')) terrainUV(object.geometry);
    if (object.material !== road || !circuit.lapLength) return;
    const uv = object.geometry.getAttribute('uv'), wear = new Float32Array(uv.count * 2);
    // Match the rubbered-in line across adjoining road meshes. The racing line moves towards
    // the inside of each bend, with two tyre paths on the fast sweepers.
    for (let i = 0; i < uv.count; i += 2) {
      const distance = uv.getY(i) * 7, bend = getRoadSample(distance).curvature;
      const center = -Math.tanh(bend * 75) * circuit.profile.roadHalfWidth * 0.52;
      for (let edge = i; edge <= i + 1; edge++) {
        wear[edge * 2] = uv.getX(edge) * 7 - center;
        wear[edge * 2 + 1] = Math.min(1, Math.abs(bend) * 110);
      }
    }
    object.geometry.setAttribute('raceWear', new THREE.BufferAttribute(wear, 2));
  });
  return { ready: Promise.all(pending).then(() => undefined) };
}
