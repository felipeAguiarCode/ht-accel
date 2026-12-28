import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, ROSSO_TRACK, getRoadSample, sceneryPoint } from '../../track';
import { addInstances, canvasTexture, fitSignFont, type Materials } from '../../world/common';
import { checkers, drawTitle, gateRibbon, neonBand, type RaceGate } from '../../world/raceGates';

/**
 * Timing gates of the toy track (R402). A checkpoint stands on one side only: a lattice tower with a lit sign that
 * reaches over half of the road. The start and the goal span the whole road between two towers. On a banked bend they
 * lean part of the way with the track, and each tower starts at the height of its own side.
 */
export const GATE = {
  /** Tower: distance outside the rail, half width, height over the deck and depth under it. */
  tower: 1.5, half: .46, height: 8.75, footing: 1.9,
  /** Underside and height of the signs (m over the deck). */
  signBottom: 5.75, sign: 2.05, banner: 2.35, peak: .75,
  /** Share of the bank of the road that a gate takes. */
  lean: .5,
};

const TUBE = new THREE.CylinderGeometry(1, 1, 1, 9);
const UP = new THREE.Vector3(0, 1, 0);
const PAINT = { night: '#0b1526', cyan: '#35e0ff', cobalt: '#1457c9', aqua: '#29c4d8', ember: '#ff5512', amber: '#ffc02b' };

function tube(a: THREE.Vector3, b: THREE.Vector3, radius: number): THREE.Matrix4 {
  const axis = b.clone().sub(a), length = axis.length();
  return new THREE.Matrix4().compose(a.clone().lerp(b, .5), new THREE.Quaternion().setFromUnitVectors(UP, axis.divideScalar(length)),
    new THREE.Vector3(radius, length, radius));
}

/** A row of tongues of fire standing on the x axis: [place 0–1, height, lean] each, `width` long. */
export function flameShape(width: number, tongues: readonly (readonly [number, number, number])[]): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  let x = 0, y = 0;
  tongues.forEach(([place, height, lean], index) => {
    const tip = place * width + lean, next = tongues[index + 1];
    const valleyX = next ? (place + next[0]) / 2 * width : width, valleyY = next ? Math.min(height, next[1]) * .34 : 0;
    shape.bezierCurveTo(x - width * .05, y + height * .42, tip - lean * 1.1, height * .55, tip, height);
    shape.bezierCurveTo(tip - lean * .55, height * .62, valleyX + width * .07, valleyY + height * .30, valleyX, valleyY);
    x = valleyX;
    y = valleyY;
  });
  shape.closePath();
  return shape;
}

function plate(shape: THREE.Shape, depth: number): THREE.BufferGeometry {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 7 });
  return geometry.translate(0, 0, -depth / 2);
}

function flameArt(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string, seed: number) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  const tongues = Math.max(3, Math.round(width / 74));
  for (let i = 0; i < tongues; i++) {
    const from = x + i / tongues * width, to = x + (i + 1) / tongues * width;
    const rise = height * (.52 + .48 * Math.abs(Math.sin(i * 2.37 + seed))), lean = (to - from) * .42;
    ctx.bezierCurveTo(from - 7, y - rise * .5, from + lean * .3, y - rise * .62, from + (to - from) * .5 + lean, y - rise);
    ctx.bezierCurveTo(from + (to - from) * .5 + lean * .4, y - rise * .5, to + 6, y - rise * .42, to, y - rise * .16);
  }
  ctx.lineTo(x + width, y);
  ctx.closePath();
  ctx.fill();
}

/** Night-blue board, neon rim, lit letters and the arrow that runs under them. */
function checkpointArt(title: string, subtitle: string): THREE.CanvasTexture {
  return canvasTexture(1024, 224, ctx => {
    const depth = ctx.createLinearGradient(0, 0, 0, 224);
    depth.addColorStop(0, '#16253f');
    depth.addColorStop(1, PAINT.night);
    ctx.fillStyle = depth;
    ctx.fillRect(0, 0, 1024, 224);
    ctx.fillStyle = '#1f7f9a';
    for (let row = 0; row < 14; row++) for (let col = 0; col < 64; col++) {
      const size = 5.2 * Math.max(0, 1 - row / 9);
      if (size < .6) continue;
      ctx.beginPath(); ctx.arc(col * 16 + (row % 2) * 8, 218 - row * 14, size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineWidth = 9;
    ctx.strokeStyle = PAINT.cyan;
    ctx.shadowColor = PAINT.cyan;
    ctx.shadowBlur = 16;
    ctx.strokeRect(9, 9, 1006, 206);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(566, 176); ctx.lineTo(742, 166); ctx.lineTo(722, 186); ctx.lineTo(900, 174);
    ctx.moveTo(870, 156); ctx.lineTo(904, 174); ctx.lineTo(868, 194);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fitSignFont(ctx, [title], 'italic 900', 128, 860);
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#0a6f94';
    ctx.strokeText(title, 512, 84);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(title, 512, 84);
    ctx.shadowBlur = 0;
    if (subtitle) {
      fitSignFont(ctx, [subtitle], 'bold', 32, 420);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#c9f5ff';
      ctx.fillText(subtitle, 112, 176);
    }
  });
}

/** Start and goal: halftone sky, fire along the foot, chequers at both ends. */
function bannerArt(config: RaceGate): THREE.CanvasTexture {
  const goal = config.kind === 'goal';
  return canvasTexture(1536, 236, ctx => {
    const sky = ctx.createLinearGradient(0, 0, 0, 236);
    sky.addColorStop(0, goal ? '#7a1020' : PAINT.cobalt);
    sky.addColorStop(1, goal ? '#e0342a' : PAINT.aqua);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1536, 236);
    ctx.fillStyle = goal ? '#ff8a3a66' : '#8df2ff55';
    for (let row = 0; row < 17; row++) for (let col = 0; col < 110; col++) {
      ctx.beginPath(); ctx.arc(col * 14 + (row % 2) * 7, 232 - row * 13, 5.6 * Math.max(.06, 1 - row / 13), 0, Math.PI * 2); ctx.fill();
    }
    for (const side of [-1, 1]) {
      ctx.save();
      if (side > 0) { ctx.translate(1536, 0); ctx.scale(-1, 1); }
      flameArt(ctx, 0, 236, 470, 150, PAINT.ember, 1.4);
      flameArt(ctx, 0, 236, 390, 104, PAINT.amber, 2.1);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(196, 0); ctx.lineTo(120, 236); ctx.lineTo(0, 236); ctx.closePath();
      ctx.clip();
      checkers(ctx, -4, 0, 40, 6, 6);
      ctx.restore();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.translate(768 - 512 * 1.25, 20);
    ctx.scale(1.25, 1.25);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 20;
    ctx.strokeStyle = PAINT.night;
    ctx.fillStyle = '#ffffff';
    // The title of the other gates, outlined: the same letters, once as a stroke and once filled.
    const fill = ctx.fillText.bind(ctx);
    ctx.fillText = (text, x, y) => ctx.strokeText(text, x, y);
    drawTitle(ctx, config.title);
    ctx.fillText = fill;
    drawTitle(ctx, config.title);
    fitSignFont(ctx, [config.subtitle], 'bold', 33, 640);
    ctx.lineWidth = 9;
    ctx.strokeText(config.subtitle, 512, 148);
    ctx.fillStyle = '#fff2c4';
    ctx.fillText(config.subtitle, 512, 148);
  });
}

function bannerShape(width: number, height: number, peak: number): THREE.Shape {
  const shape = new THREE.Shape();
  const half = width / 2, shoulder = width * .29, crest = width * .235;
  shape.moveTo(-half, 0); shape.lineTo(half, 0); shape.lineTo(half, height);
  shape.lineTo(shoulder, height); shape.lineTo(crest, height + peak); shape.lineTo(-crest, height + peak); shape.lineTo(-shoulder, height);
  shape.lineTo(-half, height);
  shape.closePath();
  return shape;
}

/** UVs of a flat shape across its bounding box. */
function spread(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (position.getX(i) - min.x) / (max.x - min.x), (position.getY(i) - min.y) / (max.y - min.y));
  return geometry;
}

const CHECKPOINT_TAIL = flameShape(2.15, [[.12, 1.7, .5], [.42, 3.1, .75], [.72, 2.3, .55], [.93, 1.2, .3]]);
const CHECKPOINT_CROWN = flameShape(2.3, [[.16, 1.5, -.2], [.5, 2.7, -.35], [.84, 1.7, -.15]]);

export function createTrackGates(materials: Materials, accent: string) {
  const frame = new THREE.MeshStandardMaterial({ color: '#46525f', roughness: .5, metalness: .36 });
  const card = new THREE.MeshStandardMaterial({ color: PAINT.night, roughness: .7 });
  const ember = new THREE.MeshStandardMaterial({ color: PAINT.ember, roughness: .5, emissive: PAINT.ember, emissiveIntensity: .22 });
  const amber = new THREE.MeshStandardMaterial({ color: PAINT.amber, roughness: .5, emissive: PAINT.amber, emissiveIntensity: .26 });
  const signs = new Map<string, THREE.MeshBasicMaterial>();
  const band = neonBand();
  const line = (color: string) => new THREE.MeshBasicMaterial({
    map: band, color: new THREE.Color(color).multiplyScalar(1.28), toneMapped: false,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const lines = { start: line('#71ffc3'), checkpoint: line(accent) };
  let chequers: THREE.MeshBasicMaterial | null = null;

  return (parent: THREE.Group, config: RaceGate): void => {
    const sample = getRoadSample(config.distance);
    const bank = sample.bank ?? 0, roll = bank * GATE.lean;
    const pose = new THREE.Group();
    const name = config.kind === 'goal' ? 'Goal gantry' : config.kind === 'start' ? 'Start gantry' : 'Checkpoint gantry';
    pose.position.copy(sample.position);
    pose.rotation.set(-Math.asin(sample.forward.y), sample.heading, -roll, 'YXZ');
    // Inside, +x is the right of the driver who arrives and +z faces them.
    const gate = new THREE.Group();
    gate.rotation.y = Math.PI;
    pose.add(gate);
    pose.name = gate.name = name;
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material, shadow = true) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.castShadow = shadow;
      gate.add(mesh);
      return mesh;
    };

    const stand = (RAIL_OFFSET + GATE.tower) / Math.cos(roll);
    /** Height of the deck at a tower, in the frame of the gate. */
    const deckAt = (side: number) => side * stand * (Math.tan(bank) - Math.tan(roll));
    const tubes: THREE.Matrix4[] = [];
    const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const tower = (side: number, height: number) => {
      const x = side * stand, { half } = GATE, level = deckAt(side), foot = level - GATE.footing;
      for (const dx of [-half, half]) for (const dz of [-half, half]) tubes.push(tube(at(x + dx, foot, dz), at(x + dx, height, dz), .105));
      const bays = 6, bay = (height - foot - .5) / bays;
      for (let i = 0; i < bays; i++) {
        const low = foot + .2 + i * bay, high = low + bay;
        for (const dz of [-half, half]) tubes.push(tube(at(x - half, low, dz), at(x + half, high, dz), .05), tube(at(x + half, low, dz), at(x - half, high, dz), .05),
          tube(at(x - half, high, dz), at(x + half, high, dz), .05));
        for (const dx of [-half, half]) tubes.push(tube(at(x + dx, low, i % 2 ? -half : half), at(x + dx, high, i % 2 ? half : -half), .05));
      }
      // Arms that hold the tower to the side of the track.
      for (const dz of [-half, half]) for (const y of [level - .35, level - 1.05]) tubes.push(tube(at(side * RAIL_OFFSET, y, dz), at(x, y, dz), .085));
    };
    const clear = (side: number) => {
      const foot = sceneryPoint(sample, -side * (RAIL_OFFSET + GATE.tower));
      return config.clearPost(foot.x, foot.z, .9, foot.y - GATE.footing, foot.y + GATE.height);
    };
    const signOf = (draw: () => THREE.CanvasTexture) => {
      const key = [config.kind, config.title, config.subtitle].join('/');
      let sign = signs.get(key);
      if (!sign) signs.set(key, sign = new THREE.MeshBasicMaterial({ map: draw(), toneMapped: false }));
      return sign;
    };
    const flames: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
    const flame = (shape: THREE.Shape, place: (geometry: THREE.BufferGeometry) => THREE.BufferGeometry) => {
      flames[0].push(place(plate(shape, .12)));
      const inner = plate(shape, .2);
      inner.computeBoundingBox();
      const middle = inner.boundingBox!.getCenter(new THREE.Vector3()).x;
      inner.translate(-middle, 0, 0).scale(.62, .6, 1).translate(middle, 0, 0);
      flames[1].push(place(inner));
    };

    if (config.kind === 'checkpoint') {
      // On the outside of the bend that follows, where it is seen first; on the other side if the ground is taken.
      const bend = ROSSO_TRACK.curvature(config.distance + 40);
      const preferred = bend > 0 ? -1 : 1;
      const side = !clear(preferred) && clear(-preferred) ? -preferred : preferred;
      const { signBottom: bottom, sign: height, height: top, half } = GATE;
      const inner = stand - half, width = inner + .35, middle = side * (inner - width / 2);
      tower(side, top);
      for (const y of [bottom + .16, bottom + height - .16]) for (const dz of [-.2, .2])
        tubes.push(tube(at(side * stand, y, dz), at(side * (inner - width - .5), y + .24, dz), .08));
      const board = new THREE.Group();
      board.position.set(middle, bottom + height / 2 + .1, 0);
      board.rotation.z = -side * .024;
      board.name = name;
      const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, .3), card);
      body.castShadow = true;
      const face = new THREE.PlaneGeometry(width - .1, height - .1);
      const sign = signOf(() => checkpointArt(config.title, config.subtitle));
      for (const facing of [-1, 1]) {
        const panel = new THREE.Mesh(face, sign);
        panel.position.z = facing * .31;
        if (facing < 0) panel.rotation.y = Math.PI;
        panel.name = name;
        board.add(panel);
      }
      for (const z of [-.2, .2]) { const half = new THREE.Mesh(body.geometry, card); half.scale.z = .6; half.position.z = z; half.castShadow = z > 0; half.name = name; board.add(half); }
      gate.add(board);
      // Fire trails off the free end, and rises behind the root of the sign.
      flame(CHECKPOINT_TAIL, geometry => geometry.translate(-1.07, 0, 0).rotateZ(Math.PI / 2 * side)
        .translate(side * (inner - width + .25), bottom + height / 2 + .34, 0));
      flame(CHECKPOINT_CROWN, geometry => geometry.scale(side, 1, 1).translate(side * (stand - .1) - side * 1.15, bottom + height - .25, 0));
    } else {
      const { signBottom: bottom, banner: height, peak, height: top, half } = GATE;
      for (const side of [-1, 1]) if (clear(side)) tower(side, top);
      const width = (stand - half) * 2 - .1;
      for (const y of [bottom - .05, bottom + height + .02]) for (const dz of [-half, half]) tubes.push(tube(at(-stand - .5, y, dz), at(stand + .5, y, dz), .1));
      add(plate(bannerShape(width, height, peak), .44).translate(0, bottom, 0), card);
      const face = spread(new THREE.ShapeGeometry(bannerShape(width - .16, height - .14, peak)));
      const sign = signOf(() => bannerArt(config));
      for (const facing of [-1, 1]) {
        const panel = add(face, sign, false);
        panel.position.set(0, bottom + .07, facing * .235);
        if (facing < 0) panel.rotation.y = Math.PI;
      }
      for (const side of [-1, 1]) flame(CHECKPOINT_CROWN, geometry => geometry.scale(side * 1.15, 1.3, 1)
        .translate(side * (stand - 1.35), bottom + height - .5, 0));
    }
    flames.forEach((parts, index) => {
      const merged = mergeGeometries(parts.map(part => part.index ? part.toNonIndexed() : part));
      merged.computeVertexNormals();
      add(merged, index ? amber : ember);
    });
    const poles = addInstances(gate, TUBE, frame, tubes, true);
    if (poles) poles.name = name;
    pose.userData.gantryLight = { height: GATE.signBottom - .3, color: config.kind === 'goal' ? '#ffbc67' : config.kind === 'start' ? '#8df2ff' : '#7fe9ff' };
    parent.add(pose);

    const mark = config.lineDistance ?? config.distance;
    if (config.kind !== 'goal') {
      const halo = new THREE.Mesh(gateRibbon(mark - .85, mark + .85, .053), config.kind === 'start' ? lines.start : lines.checkpoint);
      halo.name = config.kind === 'start' ? 'Start line neon' : 'Checkpoint line neon';
      halo.renderOrder = 3;
      parent.add(halo);
    }
    if (config.kind === 'goal' || (config.kind === 'start' && ROSSO_TRACK.lapLength)) {
      chequers ??= new THREE.MeshBasicMaterial({
        map: canvasTexture(768, 64, ctx => checkers(ctx, 0, 0, 32, 2, 24)), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      // Squares of the width of the road over 24.
      const depth = (ROAD_HALF_WIDTH - .15) * 2 / 24;
      const strip = new THREE.Mesh(gateRibbon(mark - depth, mark + depth, .045), chequers);
      strip.name = 'Goal road markings';
      parent.add(strip);
    }
  };
}
