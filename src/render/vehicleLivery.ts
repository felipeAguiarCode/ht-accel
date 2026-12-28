import * as THREE from 'three';
import type { HeritageSkin } from '../content/heritageSkins';
import type { Resources } from './dispose';

const SKYLINE = 'skyline-r34';
const SUPRA = 'supra-mk4-a80';
// Some builders give their factory paint slots separate materials for the native liveries.
const paintAliases: Record<string, RegExp> = {
  'ford-gt-2005': /^GT • /,
  'honda-s2000-ap1': /^AP1 • /,
  'mazda-mx5-na': /^NA • /,
  'ruf-ctr-1987': /^CTR • /,
  'ruf-scr-2025': /^SCR • /,
  'starion-gsr-vr': /^Starion • /,
  'porsche-917k': /^(Salzburg • |Coach line$)/,
  'trueno-ae86': /^lower$/,
  'levin-ae85': /^lower$/,
  'silvia-s13': /^lower$/,
  'lamborghini-aventador': /^Strada • /,
  'lamborghini-diablo': /^Diablo • (?:Left|Right|Bonnet|Deck|Roof|Mirror|Skirt|Nose|Tail)$/,
  'lamborghini-gallardo': /^Strada • /,
  'lamborghini-murcielago': /^Strada • (?!Mirror$)/,
};

function shape(ctx: CanvasRenderingContext2D, outline: string, fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.fill(new Path2D(outline));
}

function skylineGraphics(ctx: CanvasRenderingContext2D): void {
  const blue = ctx.createLinearGradient(0, 90, 0, 250);
  blue.addColorStop(0, '#237bed');
  blue.addColorStop(.46, '#0b4cb7');
  blue.addColorStop(1, '#1775db');
  shape(ctx, 'M301 191 Q503 169 683 129 Q819 98 962 92 L975 129 Q739 144 631 167 Q457 195 301 197Z', blue);
  shape(ctx, 'M39 245 L194 228 L214 212 Q321 227 460 216 Q598 204 738 174 L982 157 L988 208 Q799 209 641 235 Q480 258 321 250 L39 257Z', blue);

  // Body colour shows through the gaps. The cuts widen with the stripe towards the rear quarter.
  ctx.globalCompositeOperation = 'destination-out';
  for (let x = 56; x < 950; x += 12 + .038 * x) {
    const width = 3 + .006 * x;
    shape(ctx, `M${x} 257 L${x + 95} 60 H${x + 95 + width} L${x + width} 257Z`, '#000');
  }
  shape(ctx, 'M273 238 C491 252 722 188 980 158 L985 162 C731 199 503 259 273 241Z', '#000');
  shape(ctx, 'M655 174 C806 169 880 181 981 221 L982 215 C890 178 801 163 655 172Z', '#000');
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#1c50a4';
  ctx.font = 'italic bold 13px sans-serif';
  ctx.fillText('GT-R', 290, 183);

  // The lower half of the atlas is the hood and front bumper seen from above.
  const hood = ctx.createLinearGradient(0, 0, 400, 0);
  hood.addColorStop(0, '#113e8c');
  hood.addColorStop(1, '#216fdb');
  ctx.fillStyle = hood;
  ctx.fillRect(0, 341, 408, 23);
  ctx.fillRect(0, 404, 408, 23);
}

function supraGraphics(ctx: CanvasRenderingContext2D): void {
  const lime = ctx.createLinearGradient(0, 108, 0, 230);
  lime.addColorStop(0, '#eaff6b');
  lime.addColorStop(.38, '#b7ed26');
  lime.addColorStop(1, '#57a51f');
  const silver = ctx.createLinearGradient(0, 89, 0, 215);
  silver.addColorStop(0, '#f0f8ef');
  silver.addColorStop(.52, '#a5b1a3');
  silver.addColorStop(1, '#4d5b59');
  shape(ctx, 'M209 217 L380 184 L315 198 L498 151 L468 174 L653 121 L704 135 L915 83 L872 112 L972 107 L866 150 L969 139 L820 195 L858 174 L706 221 L645 207 L490 234 L532 207 L343 228 L381 210Z', '#27382c');
  shape(ctx, 'M198 219 L388 180 L338 198 L547 153 L506 173 L701 125 L656 156 L898 88 L858 119 L952 110 L808 164 L907 149 L792 193 L826 172 L696 213 L650 197 L488 226 L544 198 L346 220 L391 204Z', lime);
  shape(ctx, 'M334 189 L554 140 L526 159 L683 114 L717 125 L665 154 L785 128 L751 148 L831 130 L752 169 L668 174 L722 151 L576 187 L607 161 L397 195 L468 171Z', silver);
  shape(ctx, 'M581 155 L625 113 L685 91 L736 99 L776 127 L747 137 L733 177 L698 190 L673 173 L623 192 L651 164 L660 137Z', '#263932');
  shape(ctx, 'M605 151 L637 119 L685 101 L731 108 L757 125 L735 128 L715 145 L710 170 L695 177 L678 163 L651 172 L670 141 L666 130Z', silver);
  shape(ctx, 'M672 138 L713 119 L734 123 L707 144 L687 145 L690 162 L675 157Z', '#304337');
  shape(ctx, 'M734 111 L757 113 L770 123 L752 121Z M555 166 L616 137 L599 153 L641 143 L592 168 L605 158Z', '#edffc2');
  ctx.fillStyle = '#253728';
  ctx.font = 'italic 900 14px sans-serif';
  ctx.fillText('JZA80  /  TWIN TURBO', 405, 237);
}

function heritageSide(ctx: CanvasRenderingContext2D, skin: HeritageSkin, reverseMark: boolean): void {
  for (const [ink, outline] of skin.side) shape(ctx, outline, skin.inks[ink]);
  if (skin.mark) {
    const [label, x, y, style, ink] = skin.mark;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (style === 'round') {
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.ellipse(x, y, 39, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (style === 'panel') {
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(x - 40, y - 29, 80, 58);
      ctx.fillStyle = skin.inks[ink];
      ctx.fillRect(x - 40, y - 29, 80, 4);
    }
    ctx.fillStyle = skin.inks[ink];
    ctx.font = `italic 900 ${style === 'word' ? 21 : 38}px sans-serif`;
    ctx.save();
    ctx.translate(x, y);
    if (reverseMark) ctx.scale(-1, 1);
    ctx.fillText(label, 0, 0, style === 'word' ? 220 : 65);
    ctx.restore();
  }
}

function heritageGraphics(ctx: CanvasRenderingContext2D, skin: HeritageSkin): void {
  // The two sides share the same graphics. Lettering reads left to right from either side.
  ctx.scale(1024 / 1000, 512 / 750);
  heritageSide(ctx, skin, false);
  ctx.translate(0, 250);
  heritageSide(ctx, skin, true);
  ctx.translate(0, 250);
  for (const [ink, outline] of skin.top) shape(ctx, outline, skin.inks[ink]);
}

function atlas(id: string, heritage?: HeritageSkin): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  if (heritage) heritageGraphics(ctx, heritage);
  else if (id === SKYLINE) skylineGraphics(ctx);
  else supraGraphics(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = heritage ? heritage.id : `Brian film livery · ${id}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Bind coordinates to each original panel while it is closed. The artwork then moves with
// the panel in the regular paint draw call, including the bonnet and both doors.
function bindPaintPanels(car: THREE.Group, paints: Set<THREE.Material>, resources: Resources): THREE.Box3 {
  car.updateWorldMatrix(true, true);
  const inverse = car.matrixWorld.clone().invert();
  const pose = new THREE.Matrix4();
  const point = new THREE.Vector3();
  const prepared = new Map<THREE.BufferGeometry, THREE.Matrix4>();
  const bounds = new THREE.Box3();
  car.traverse(node => {
    if (!(node instanceof THREE.Mesh) || ![node.material].flat().some(material => paints.has(material))) return;
    pose.multiplyMatrices(inverse, node.matrixWorld);
    const previous = prepared.get(node.geometry);
    if (previous?.equals(pose)) return;
    if (previous) {
      node.geometry = node.geometry.clone();
      resources.geometries.add(node.geometry);
    }
    const vertices = node.geometry.getAttribute('position');
    const packed = new Uint16Array(vertices.count * 3);
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(pose);
      bounds.expandByPoint(point);
      packed[i * 3] = Math.round(65535 * THREE.MathUtils.clamp((point.x + 3) / 6, 0, 1));
      packed[i * 3 + 1] = Math.round(65535 * THREE.MathUtils.clamp((point.y + 1) / 3, 0, 1));
      packed[i * 3 + 2] = Math.round(65535 * THREE.MathUtils.clamp((point.z + 1.5) / 3, 0, 1));
    }
    node.geometry.setAttribute('vinylPosition', new THREE.Uint16BufferAttribute(packed, 3, true));
    prepared.set(node.geometry, pose.clone());
  });
  return bounds;
}

export function vehicleLivery(id: string, car: THREE.Group, paint: THREE.MeshStandardMaterial, resources: Resources) {
  const airfoil = car.getObjectByName('Rear airfoil');
  const wingPaint = id === SKYLINE && airfoil instanceof THREE.Mesh && airfoil.material instanceof THREE.MeshStandardMaterial ? airfoil.material : undefined;
  const wingColor = wingPaint?.color.clone();
  let texture: THREE.CanvasTexture | undefined;
  let bounds: THREE.Box3 | undefined;
  const restorePanels: (() => void)[] = [];

  function clear(): void {
    if (!texture) return;
    for (const restore of restorePanels) restore();
    restorePanels.length = 0;
    if (wingPaint && wingColor) wingPaint.color.copy(wingColor);
    resources.textures.delete(texture);
    texture.dispose();
    texture = undefined;
  }

  function set(heritage: HeritageSkin | undefined, film: boolean): void {
    if (!heritage && (!film || (id !== SKYLINE && id !== SUPRA))) return;
    const paints = new Set([paint]);
    const aliases = heritage ? paintAliases[id] : undefined;
    if (aliases) car.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return;
      for (const material of [node.material].flat()) {
        if (material instanceof THREE.MeshStandardMaterial && aliases.test(material.name)) paints.add(material);
      }
    });
    bounds ??= bindPaintPanels(car, paints, resources);
    if (bounds.isEmpty()) return;
    const vinyl = atlas(id, heritage);
    texture = vinyl;
    resources.textures.add(vinyl);
    if (film && wingPaint) wingPaint.color.set('#155cc4');
    for (const panel of paints) {
      const originalMap = panel.map;
      const originalColor = panel.color.clone();
      const originalCompile = panel.onBeforeCompile;
      const originalKey = panel.customProgramCacheKey;
      restorePanels.push(() => {
        panel.map = originalMap;
        panel.color.copy(originalColor);
        panel.onBeforeCompile = originalCompile;
        panel.customProgramCacheKey = originalKey;
        panel.needsUpdate = true;
      });
      panel.map = vinyl;
      if (heritage) panel.color.set(heritage.color);
      const base = originalKey.call(panel);
      panel.customProgramCacheKey = () => `${base}-garage-vinyl-${heritage ? 'heritage' : id}`;
      panel.onBeforeCompile = (shader, renderer) => {
        originalCompile.call(panel, shader, renderer);
        projectVinyl(shader, id, heritage ? bounds : undefined);
      };
      panel.needsUpdate = true;
    }
  }
  return { clear, set };
}

function projectVinyl(shader: Parameters<THREE.Material['onBeforeCompile']>[0], id: string, bounds?: THREE.Box3): void {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 vinylPosition;\nvarying vec3 vVinyl;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvVinyl = vinylPosition * vec3(6.0, 3.0, 3.0) - vec3(3.0, 1.0, 1.5);');
  if (bounds) {
    const size = bounds.getSize(new THREE.Vector3());
    shader.uniforms.vinylFrame = { value: new THREE.Vector4(bounds.min.x, 1 / size.x, bounds.min.y + .11 * size.y, 1 / (.83 * size.y)) };
    shader.uniforms.vinylHalfWidth = { value: Math.max(-bounds.min.z, bounds.max.z) };
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vVinyl;\nuniform vec4 vinylFrame;\nuniform float vinylHalfWidth;')
      .replace('#include <map_fragment>', `
        float u = (vVinyl.x - vinylFrame.x) * vinylFrame.y;
        float sideY = (vVinyl.y - vinylFrame.z) * vinylFrame.w;
        float across = vVinyl.z / vinylHalfWidth;
        float sideRow = across < 0.0 ? 1.0 : 2.0;
        vec4 side = texture2D(map, vec2(u, (sideRow + clamp(sideY, .003, .997)) / 3.0));
        vec4 top = texture2D(map, vec2(u, clamp(.5 + across * .5, .003, .997) / 3.0));
        float sideMask = smoothstep(.55, .76, abs(across)) * step(0.0, sideY) * step(sideY, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, top.rgb, top.a * (1.0 - smoothstep(.70, .97, abs(across))));
        diffuseColor.rgb = mix(diffuseColor.rgb, side.rgb, side.a * sideMask);
      `);
    return;
  }
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vVinyl;')
    .replace('#include <map_fragment>', `
      float vinylU = (vVinyl.x + 2.65) / 5.3;
      float sideY = (vVinyl.y - .22) / .95;
      vec4 side = texture2D(map, vec2(vinylU, .5 + clamp(sideY, .001, .999) * .5));
      float sideMask = smoothstep(.54, .70, abs(vVinyl.z)) * step(0.0, sideY) * step(sideY, 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, side.rgb, side.a * sideMask);
      ${id === SKYLINE ? `
        float topV = (vVinyl.z + 1.05) / 4.2;
        vec4 hood = texture2D(map, vec2(vinylU, clamp(topV, .001, .499)));
        diffuseColor.rgb = mix(diffuseColor.rgb, hood.rgb, hood.a);
        float wing = step(1.83, vVinyl.x) * step(1.122, vVinyl.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vec2(.2, .304)).rgb, wing);
      ` : ''}
    `);
}
