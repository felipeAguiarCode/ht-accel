import * as THREE from 'three';
import { CIRCUIT } from '../circuits';
import { getRoadSample } from '../track';
import { createWater, hash, setWaterAtmosphere, type BackgroundHooks } from './common';
import type { GrandPrixId } from '../tracks/grandPrix';

// The inside of the harbour follows the quays from the tunnel to Rascasse.
const basin = [[-660,430],[-508,296],[-330,244],[-164,237],[-72,193],[-80,103],[-107,50],
  [-100,-56],[-100,-152],[-156,-225],[-348,-110],[-495,42],[-670,215]];
export function inHarbour(x: number, z: number) {
  let inside = false;
  for (let i = 0, j = basin.length - 1; i < basin.length; j = i++) {
    const [ax, az] = basin[i], [bx, bz] = basin[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}
export function addHarbour(root: THREE.Group): BackgroundHooks {
  const shape = new THREE.Shape(basin.map(([x,z]) => new THREE.Vector2(x,-z)));
  const water = createWater(root, new THREE.Vector3(), 1, new THREE.ShapeGeometry(shape), 'harbour');
  return {update(elapsed) { water.uniforms.time.value = elapsed; },
    setAtmosphere(atmosphere, dir) { setWaterAtmosphere(water, atmosphere, dir); }};
}

export function addVenueTerrain(root: THREE.Group, material: THREE.Material, id: GrandPrixId) {
  const lap = CIRCUIT.lapLength!, samples: THREE.Vector3[] = [];
  for (let s = 0; s < lap; s += 12) {
    // The bridge has its own deck and abutments. The landscape follows the road underneath.
    if (id !== 'suzuka' || s < 4640 || s > 4740) samples.push(getRoadSample(s).position);
  }
  const tile = 240, count = 24, step = tile / count;
  const bounds = new THREE.Box3().setFromPoints(samples).expandByScalar(290);
  const x0 = Math.floor(bounds.min.x / tile) * tile, z0 = Math.floor(bounds.min.z / tile) * tile;
  const cols = Math.ceil((bounds.max.x - x0) / tile), rows = Math.ceil((bounds.max.z - z0) / tile);
  const stride = cols * count + 1;
  const heights = new Float32Array(stride * (rows * count + 1));
  const grass = new THREE.Color(id === 'monaco' ? '#ae9b81' : id === 'suzuka' ? '#829849' : '#779148');
  for (let j = 0; j <= rows * count; j++) for (let i = 0; i < stride; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    let h = Infinity;
    for (const p of samples) {
      const squared = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (squared > 550 * 550) continue;
      h = Math.min(h, p.y - 1.35 + Math.max(0, Math.sqrt(squared) - 22) * (id === 'monaco' ? 0.39 : 0.2));
    }
    heights[j * stride + i] = id === 'monaco' && inHarbour(x,z) ? -1.5 : Math.min(h, 105);
  }
  const hillside = new THREE.Color('#9aa26f'), shadeColor = new THREE.Color();
  for (let tz = 0; tz < rows; tz++) for (let tx = 0; tx < cols; tx++) {
    const geo = new THREE.PlaneGeometry(tile, tile, count, count).rotateX(-Math.PI / 2);
    const pos = geo.getAttribute('position'), colors: number[] = [];
    for (let n = 0; n < pos.count; n++) {
      const i = tx * count + n % (count+1), j = tz * count + Math.floor(n / (count+1));
      pos.setXYZ(n, x0 + i * step, heights[j * stride + i], z0 + j * step);
      const shade = 0.85 + 0.1 * hash(i * 8.31 + j) + 0.05 * Math.sin(i * 0.33);
      shadeColor.copy(grass);
      if (id==='monaco') shadeColor.lerp(hillside,THREE.MathUtils.smoothstep(heights[j*stride+i],36,92));
      colors.push(shadeColor.r * shade, shadeColor.g * shade, shadeColor.b * shade);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true; mesh.name = 'venue terrain'; root.add(mesh);
  }
  // Match the two triangles of the rendered tile exactly when seating props.
  return (x: number, z: number) => {
    const gx = THREE.MathUtils.clamp((x - x0) / step, 0, stride - 1.001);
    const gz = THREE.MathUtils.clamp((z - z0) / step, 0, rows * count - 0.001);
    const i = Math.floor(gx), j = Math.floor(gz), a = gx - i, b = gz - j, n = j * stride + i;
    return a+b <= 1 ? heights[n]*(1-a-b)+heights[n+1]*a+heights[n+stride]*b
      : heights[n+stride+1]*(a+b-1)+heights[n+stride]*(1-a)+heights[n+1]*(1-b);
  };
}
