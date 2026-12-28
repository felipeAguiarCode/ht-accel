import * as THREE from 'three';
import { ROAD_HALF_WIDTH, getRoadSample, sceneryPoint } from '../track';
import { addInstances, canvasTexture, fitSignFont, getRibbon, type Materials } from './common';

export type GateKind = 'start' | 'checkpoint' | 'goal';

export interface RaceGate {
  distance: number;
  kind: GateKind;
  title: string;
  subtitle: string;
  lineDistance?: number;
  roof: number | null;
  postOffset: number;
  foundationDepth: number;
  clearPost(x: number, z: number, radius: number, minY: number, maxY: number): boolean;
}

const CHECKERS_PER_ROW = 24;
const START_NEON = '#71ffc3';

export function checkers(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rows: number, columns: number) {
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#e8f5f5' : '#16232b';
      ctx.fillRect(x + col * size, y + row * size, size, size);
    }
  }
}

export function drawTitle(ctx: CanvasRenderingContext2D, title: string): void {
  const style = 'italic 900';
  const maxWidth = 704;
  const size = fitSignFont(ctx, [title], style, 81, maxWidth);
  let lines = [title];
  if (size < 52) {
    const words = title.split(' ');
    let widest = Infinity;
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
      const width = Math.max(...pair.map(line => ctx.measureText(line).width));
      if (width < widest) { widest = width; lines = pair; }
    }
    if (lines.length === 2) fitSignFont(ctx, lines, style, 48, maxWidth);
  }
  if (lines.length === 1) ctx.fillText(title, 512, 80);
  else {
    ctx.fillText(lines[0], 512, 49);
    ctx.fillText(lines[1], 512, 103);
  }
}

function banner(config: RaceGate, accent: string) {
  return canvasTexture(1024, 192, ctx => {
    const goal = config.kind === 'goal';
    const start = config.kind === 'start';
    const trim = goal ? '#ffda72' : start ? START_NEON : accent;
    const background = ctx.createLinearGradient(0, 0, 0, 192);
    background.addColorStop(0, '#25384b');
    background.addColorStop(0.28, '#0c2232');
    background.addColorStop(1, '#070d19');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1024, 192);
    ctx.fillStyle = '#8abba62b';
    for (let y = 3; y < 192; y += 5) ctx.fillRect(0, y, 1024, 1);
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, 1024, 5);
    ctx.fillRect(0, 185, 1024, 7);

    if (goal) {
      checkers(ctx, 17, 20, 25, 6, 5);
      checkers(ctx, 882, 20, 25, 6, 5);
    } else if (start) {
      for (const x of [32, 906]) {
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = trim;
          ctx.shadowColor = trim;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(x + i * 26, 95, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Approach chevrons lead the eye from the wings towards the centre of the opening.
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side < 0 ? 16 : 1008, 0);
        ctx.scale(-side, 1);
        for (let i = 0; i < 3; i++) {
          const x = i * 36;
          ctx.fillStyle = i === 2 ? trim : '#82afc57a';
          ctx.beginPath();
          ctx.moveTo(x, 42); ctx.lineTo(x + 19, 42); ctx.lineTo(x + 49, 96);
          ctx.lineTo(x + 19, 150); ctx.lineTo(x, 150); ctx.lineTo(x + 30, 96); ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = goal ? '#fdd56c' : '#f5fdff';
    ctx.shadowColor = trim;
    ctx.shadowBlur = goal ? 13 : 8;
    drawTitle(ctx, config.title);
    ctx.shadowBlur = 0;
    fitSignFont(ctx, [config.subtitle], 'bold', 36, 704);
    ctx.fillStyle = goal ? '#fbf0ce' : '#b2e7f8';
    ctx.fillText(config.subtitle, 512, 151);
  });
}

function paint(kind: GateKind) {
  return canvasTexture(768, 96, ctx => {
    if (kind === 'goal') {
      checkers(ctx, 0, 16, 32, 2, CHECKERS_PER_ROW);
      ctx.fillStyle = '#ecae47';
      ctx.fillRect(0, 10, 768, 6);
      ctx.fillRect(0, 80, 768, 6);
      return;
    }
    ctx.fillStyle = '#eefaff';
    if (kind === 'start') {
      for (let x = 0; x < 768; x += 48) {
        ctx.fillRect(x + 5, 12, 38, 16);
        ctx.fillRect(x + 5, 68, 38, 16);
      }
      ctx.fillRect(0, 44, 768, 8);
      return;
    }
    for (let x = 0; x < 768; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x + 10, 65); ctx.lineTo(x + 48, 22); ctx.lineTo(x + 86, 65);
      ctx.lineTo(x + 79, 75); ctx.lineTo(x + 48, 40); ctx.lineTo(x + 17, 75); ctx.closePath();
      ctx.fill();
    }
  });
}

export function gateRibbon(from: number, to: number, height: number): THREE.BufferGeometry {
  const width = ROAD_HALF_WIDTH - 0.15;
  const geometry = getRibbon(from, to, -width, width, height, 0.5);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) * 7 + width) / (2 * width), (uv.getY(i) * 7 - from) / (to - from));
  }
  return geometry;
}

export function neonBand(): THREE.CanvasTexture {
  return canvasTexture(16, 128, ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 128);
    gradient.addColorStop(0, '#fff0');
    gradient.addColorStop(0.28, '#fff2');
    gradient.addColorStop(0.46, '#fff7');
    gradient.addColorStop(0.48, '#ffff');
    gradient.addColorStop(0.52, '#ffff');
    gradient.addColorStop(0.54, '#fff7');
    gradient.addColorStop(0.72, '#fff2');
    gradient.addColorStop(1, '#fff0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 16, 128);
  });
}

/** Shared parts and road paint for all the timing gates in one world. Route signs keep their existing layout. */
export function createRaceGates(materials: Materials, accent: string, markAsphalt: boolean) {
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const housing = materials.dark;
  const metal = materials.metal;
  const cement = materials.concrete;
  const led = (color: string, energy: number) => new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(energy), toneMapped: false,
  });
  const cold = led(accent, 2.15);
  const green = led(START_NEON, 2.2);
  const warm = led('#ffc54d', 2.4);
  const ice = led('#b0edff', 1.65);
  const stop = led('#ff4760', 2.1);
  const markings: Partial<Record<GateKind, THREE.MeshBasicMaterial>> = {};
  const signs = new Map<string, THREE.MeshBasicMaterial>();
  const band = neonBand();
  const bandMaterial = (color: string) => new THREE.MeshBasicMaterial({
    map: band, color: new THREE.Color(color).multiplyScalar(1.28), toneMapped: false,
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
  });
  const startLine = bandMaterial(START_NEON);
  const checkpointLine = bandMaterial(accent);

  return (parent: THREE.Group, config: RaceGate) => {
    const { distance, roof, postOffset, foundationDepth } = config;
    const goal = config.kind === 'goal';
    const start = config.kind === 'start';
    const sample = getRoadSample(distance);
    const gate = new THREE.Group();
    gate.name = goal ? 'Goal gantry' : start ? 'Start gantry' : 'Checkpoint gantry';
    gate.position.copy(sample.position);
    gate.rotation.y = sample.heading;

    const width = postOffset * 2 + (roof === null ? 1.04 : -1.35);
    const top = roof === null ? (goal ? 9.15 : start ? 8.65 : 8.15) : roof - 0.22;
    const panelHeight = roof === null ? (goal ? 2.5 : start ? 2.4 : 2.05) : 1.87;
    const panelY = top - panelHeight / 2;
    gate.userData.gantryLight = { height: panelY, color: goal ? '#ffbc67' : start ? '#74ffaa' : accent };
    const bottom = top - panelHeight;
    const border = goal ? warm : start ? green : cold;
    const parts = new Map<THREE.Material, THREE.Matrix4[]>();
    function box(material: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, angle = 0) {
      let batch = parts.get(material);
      if (!batch) { batch = []; parts.set(material, batch); }
      batch.push(new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), angle),
        new THREE.Vector3(w, h, d),
      ));
    }

    const span = roof === null ? width : Math.min(width, ROAD_HALF_WIDTH * 2 + 0.35);
    box(housing, 0, panelY, 0, span, panelHeight, 0.92);
    box(metal, 0, top - 0.035, 0, span + 0.25, 0.12, 1.09);
    box(metal, 0, bottom + 0.06, 0, span + 0.17, 0.17, 1.09);
    for (const side of [-1, 1]) {
      box(border, 0, top - 0.10, side * 0.555, span - 0.38, 0.053, 0.036);
      box(ice, 0, bottom + 0.055, side * 0.555, span - 0.38, 0.047, 0.036);
      if (!goal) box(border, 0, bottom - 0.072, side * 0.505, span - 0.38, 0.044, 0.036);
    }

    if (roof !== null) {
      for (const side of [-1, 1]) box(metal, side * span * 0.36, roof - 0.13, 0, 0.14, 0.26, 0.22);
    } else {
      for (const side of [-1, 1]) {
        const x = side * postOffset;
        const foot = sceneryPoint(sample, -x);
        const tower = goal ? 0.86 : 0.66;
        if (!config.clearPost(foot.x, foot.z, 0.94, foot.y - foundationDepth, foot.y + top)) continue;
        box(cement, x, (0.56 - foundationDepth) / 2, 0, 1.04, foundationDepth + 0.56, 1.53);
        box(housing, x, top / 2, 0, tower, top, 0.84);
        box(metal, x, 1.34, 0, tower + 0.12, 0.27, 1.02);
        box(metal, x, bottom - 0.48, 0, tower + 0.12, 0.29, 1.02);
        for (const front of [-1, 1]) {
          box(border, x, (bottom + 1.5) / 2, front * 0.47, 0.16, bottom - 1.75, 0.08);
          box(ice, x, 0.92, front * 0.61, tower, 0.15, 0.10);
        }
        if (goal) box(metal, x - side * 0.66, bottom - 0.53, 0, 0.34, 1.68, 0.62, side * Math.PI / 4);
        box(goal ? stop : ice, x, top + 0.12, 0, 0.48, 0.23, 0.54);
      }
      for (let i = -4; i <= 4; i++) box(i % 2 === 0 ? border : ice, i * span / 10, bottom - 0.055, 0, span / 16, 0.14, 0.47);
    }

    for (const [material, matrices] of parts) {
      const mesh = addInstances(gate, cube, material, matrices, material === housing);
      if (mesh) mesh.name = gate.name;
    }

    const key = [config.kind, config.title, config.subtitle].join('/');
    let sign = signs.get(key);
    if (!sign) {
      sign = new THREE.MeshBasicMaterial({ map: banner(config, accent), toneMapped: false });
      signs.set(key, sign);
    }
    const panel = new THREE.PlaneGeometry(span - 0.38, panelHeight - 0.2);
    for (const side of [-1, 1]) {
      const face = new THREE.Mesh(panel, sign);
      face.name = gate.name;
      face.position.set(0, panelY, side * 0.476);
      if (side < 0) face.rotation.y = Math.PI;
      gate.add(face);
    }

    parent.add(gate);
    const line = config.lineDistance ?? distance;
    if (!goal) {
      const halo = new THREE.Mesh(gateRibbon(line - 0.85, line + 0.85, 0.053), start ? startLine : checkpointLine);
      halo.name = start ? 'Start line neon' : 'Checkpoint line neon';
      halo.renderOrder = 3;
      parent.add(halo);
    }
    if (!markAsphalt) return;

    const paintFrom = line - (goal || start ? 1.65 : 4.8);
    const paintTo = line + (goal || start ? 1.65 : -0.65);
    markings[config.kind] ??= new THREE.MeshBasicMaterial({
      map: paint(config.kind), alphaTest: 0.25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const stripeMesh = new THREE.Mesh(gateRibbon(paintFrom, paintTo, 0.045), markings[config.kind]);
    stripeMesh.name = goal ? 'Goal road markings' : start ? 'Start road markings' : 'Checkpoint road markings';
    parent.add(stripeMesh);
  };
}
