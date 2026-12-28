/**
 * Shared building blocks of the scenery: road ribbons, instanced placements along the road, canvas textures.
 * Every helper samples the selected circuit (`getRoadSample` reads the live centreline), so a world must be built
 * after `selectCircuit`.
 */
import * as THREE from 'three';
import { RAIL_OFFSET, getRoadSample, sceneryPoint } from '../track';
import type { Atmosphere } from '../render/atmosphere';
import type { RoadClearance } from './clearance';
import type { RaceGate } from './raceGates';
import type { CircuitConfig } from '../circuits';
import { geometryForInstances } from '../render/instanceGeometry';
import { sharpTexture } from '../render/sharpTextures';

export const UP = new THREE.Vector3(0, 1, 0);
export const clamp = THREE.MathUtils.clamp;
export const ease = (a: number, b: number, value: number) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const hash = (value: number) => {
  const n = Math.sin(value * 127.1 + 311.7) * 43758.5453123;
  return n - Math.floor(n);
};

/** A GLB scenery model placed along the road (scenery lateral: positive = screen-left). */
export type Placement = { id?: string; solid?: boolean; width?: number; length?: number; distance: number; lateral: number; height: number; angle: number; scale: number };

export interface Chunk {
  group: THREE.Group;
  /** Small props, hidden sooner than the chunk itself. */
  detail: THREE.Group;
  start: number;
  end: number;
  placements: Record<string, Placement[]>;
  centreDashes?: THREE.Object3D | null;
  centreLines?: THREE.Object3D[];
  /** Guardrail posts, rails and their reflectors (hidden in the car select so nothing stands in front of the car). */
  guardrails?: THREE.Object3D[];
  /**
   * Blossom crowns of the trees that shed petals (R273): per tree its crown's
   * middle x, y, z, its radius, the height of the ground at its trunk and the course distance it stands at
   * (CANOPY_STRIDE numbers each).
   */
  canopies?: number[];
}

/** Numbers per tree in `Chunk.canopies`: x, y, z, radius, ground y, course distance. */
export const CANOPY_STRIDE = 6;

/** Registers a chunk's guardrail meshes (null-safe, for addInstances results). */
export function markGuardrails(chunk: Chunk, ...meshes: (THREE.Object3D | null)[]): void {
  chunk.guardrails ??= [];
  for (const mesh of meshes) if (mesh) chunk.guardrails.push(mesh);
}

export type Materials = Record<string, THREE.Material>;

/** What a circuit's look adds to the shared road: background, terrain, props and models. */
export interface WorldTheme {
  /** The course, materials and scenery are built entirely by the theme and its generators. */
  generated?: boolean;
  /** Scenery placement ids for either a GLB in assets/environment/ or a procedural species. */
  models: readonly string[];
  /** Colour overrides per imported model and material name. */
  modelTints?: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Models whose windows or signs light up at night (R281). */
  modelGlow?: Readonly<Record<string, ModelGlow>>;
  /** Models placed on the road on purpose (R357: wagons the cars must avoid): exempt from the road clearance. */
  onRoad?: readonly string[];
  /** Theme materials, merged over the shared ones. */
  materials(): Materials;
  /** Things outside the chunks (sea, far mountains, skyline); returns per-frame and time-of-day hooks. */
  background(root: THREE.Group, materials: Materials): BackgroundHooks;
  /** Terrain and roadside props of one chunk. */
  chunk(chunk: Chunk, materials: Materials): void;
  /** Street lamps every `spacing` m: alternating sides, both sides, or none. */
  lamps: { spacing: number; layout: 'alternate' | 'both' | 'none'; lateralExtra?: number };
  /** Red/white kerbs on both edges (OutRun speed cue). */
  kerbs: boolean;
  /** The centre line is always the solid double yellow (no overtaking on a mountain pass). */
  solidCentre?: boolean;
  /** Terrain materials that join the low forest mist and distant ridge palette. */
  mountainDepth?: readonly string[];
  /**
   * Lane dashes, edge lines and the two-way centre lines on the road (default true). false: a road that is not asphalt
   * (R358, the Ghost Line runs on a railway track bed: its tracks mark the lanes).
   */
  roadPaint?: boolean;
  /** Colour of the asphalt edge lines and lane dashes. */
  roadPaintColor?: number;
  /** Draw the shoulder ribbon (gravel/concrete) under the road. */
  shoulderMaterial?: string;
  /** Cat-eye reflectors on the guardrail posts (false: the theme draws its own). */
  reflectors?: boolean;
  /** A lit city at night (R198): fill light from its windows and signs over the whole scene. */
  cityLight?: CityLight;
  /** Cherry petals falling through the air around the camera (R268, render/petals.ts). */
  petals?: boolean;
  /**
   * Trees that shed petals from their crowns (R273): per model, how high up the tree (share of its height) the
   * middle of the crown is.
   */
  canopies?: Readonly<Record<string, number>>;
  /** Fallen petals lying on the road (R274): how thick they lie at a course distance, 0 none … 1 a carpet. */
  petalCarpet?: (s: number) => number;
  /** Guardrail posts and rails on both edges (false: the theme draws the wall the cars scrape itself, R305). */
  guardrails?: boolean;
  /** Moulded toy track (R402): the theme draws walls and hull, and the bend signs are blinking boards on the wall. */
  toyTrack?: boolean;
  /** Draws the start, the checkpoints and the goal itself, instead of world/raceGates.ts (R402). */
  raceGates?(materials: Materials, accent: string): (parent: THREE.Group, gate: RaceGate) => void;
  /** Position of retroreflectors on a custom concrete parapet, relative to RAIL_OFFSET. */
  parapetReflector?: { offset: number; height: number };
  /** Share of the draw distance (R305: an enclosed tube hides whatever is beyond its haze). */
  reach?: number;
  /** Draws the circuit's tunnels itself, outside the clear zones, instead of world/tunnels.ts (R305). */
  tunnels?(chunk: Chunk, circuit: CircuitConfig, materials: Materials): void;
  /** The haze inside the tunnels (R305), applied by the renderer while the car is in one. */
  tunnelAir?: TunnelAir;
  /** Height of a ceiling over the road at a course distance (the stage gates hang under it), or null (R305). */
  roofAt?(distance: number): number | null;
}

/** The air of a long tunnel (R305): its haze per course distance and the warm cast of its lights. */
export interface TunnelAir {
  /** The haze colour at a course distance (written into `out`). */
  fog(distance: number, out: THREE.Color): THREE.Color;
  /** Where the haze starts and where it hides everything (m). */
  near: number;
  far: number;
  /** The colour the sky light takes in the tunnel, how far it goes toward it and the light it adds. */
  hemi: THREE.Color;
  tint: number;
  intensity: number;
}

/** A rectangle of a model's texture, in uv space (v down, as glTF): u0, v0, u1, v1. */
export type UvRect = readonly [number, number, number, number];

/**
 * Windows lit at night (R281). A building takes one of the `cells` variants (the texture cells its window panes use
 * glow; a variant lighting only some of them leaves the others dark) or stays dark: `lit` is the share of lit ones,
 * picked per building from where it stands. `materials`: names of untextured materials that glow whole (signs).
 */
export interface ModelGlow {
  cells?: readonly (readonly UvRect[])[];
  materials?: readonly string[];
  /** Share of the placements that are lit (default 1). */
  lit?: number;
  /** Light colour (default a warm interior light) and strength at night. */
  color?: number;
  intensity?: number;
}

/** Window panes of the Kenney suburban houses (one cell of their colormap), most of them lit at night. */
export const KENNEY_HOUSE_WINDOWS: ModelGlow = { cells: [[[11 / 16, 1 / 4, 12 / 16, 2 / 4]]], lit: 0.72 };

/** Which glow variant a placement takes (−1: dark), stable for a given spot. */
export function glowVariant(glow: ModelGlow, distance: number, lateral: number): number {
  const variants = Math.max(1, glow.cells?.length ?? 1);
  const n = hash(distance * 0.731 + lateral * 3.17);
  const lit = glow.lit ?? 1;
  return n >= lit ? -1 : Math.min(variants - 1, Math.floor((n / lit) * variants));
}

/**
 * Night light of a city (R198): thousands of windows and signs bounced off the haze lift the whole scene (road,
 * shoulders, facades, cars), not just the pools under the lamps. Faded in with the street lamps.
 */
export interface CityLight {
  /** Hemisphere intensity added at night, and the sky/ground tint it leans toward (share 0..1). */
  hemi: number;
  sky: THREE.Color;
  ground: THREE.Color;
  tint: number;
  /** Extra environment light (reflections on paint and glass). */
  environment: number;
  /** The haze colour the fog lifts toward. */
  fog: THREE.Color;
  /** Street-lamp pool opacity (the shared default is 0.42). */
  pool: number;
}

export interface BackgroundHooks {
  dispose?(): void;
  update?(elapsed: number, distance: number): void;
  setAtmosphere?(atmosphere: Atmosphere, glitterDirection: THREE.Vector3): void;
  /** Settles when what the background loads itself is in place (R357: the trains); the world's `ready` waits for it. */
  ready?: Promise<unknown>;
}

type RibbonEdge = number | ((s: number) => number);
export function getRibbon(start: number, end: number, left: RibbonEdge, right: RibbonEdge, height = 0, segment = 5): THREE.BufferGeometry {
  return roadSection(start, end, [[left, height], [right, height]], segment);
}

/** A continuous shoulder with a sloped lip and a short outside face behind the posts.
 * All six columns follow exactly the same chords as the asphalt, including fork aprons. */
export function getRoadbed(start: number, end: number, shoulder: number, rail: number, widen: (s: number) => number, segment: number) {
  const outer = Math.max(shoulder + 0.55, rail + 0.55);
  const profile = [[-outer - 0.32, -1.05], [-outer, -0.19], [-shoulder, -0.035],
    [shoulder, -0.035], [outer, -0.19], [outer + 0.32, -1.05]];
  return roadSection(start, end, profile.map(([x, y]) => [s => x + Math.sign(x) * widen(s), y]), segment);
}

export function roadSection(start: number, end: number, section: readonly (readonly [RibbonEdge, number])[], segment: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const steps = Math.ceil((end - start) / segment);
  for (let i = 0; i <= steps; i++) {
    const s = THREE.MathUtils.lerp(start, end, i / steps);
    const sample = getRoadSample(s);
    for (const [edge, height] of section) {
      const offset = typeof edge === 'number' ? edge : edge(s);
      const p = sceneryPoint(sample, offset);
      positions.push(p.x, p.y + height, p.z);
      uvs.push(offset / 7, s / 7);
    }
    if (i < steps) {
      for (let col = 0; col < section.length - 1; col++) {
        const a = i * section.length + col, b = a + section.length;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Terrain strip along the road: `offsets` are scenery laterals (sorted left → right in road space, i.e. any
 * order as long as neighbours are adjacent); `shape` gives the height above the road and the colour.
 */
export function getTerrainStrip(start: number, end: number, offsets: readonly (number | ((s: number) => number))[], shape: (s: number, offset: number, index: number, roadY: number) => { y: number; color: THREE.Color }, step = 10): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const count = Math.ceil((end - start) / step);
  for (let i = 0; i <= count; i++) {
    const s = THREE.MathUtils.lerp(start, end, i / count);
    const sample = getRoadSample(s);
    for (let j = 0; j < offsets.length; j++) {
      const edge = offsets[j];
      const offset = typeof edge === 'number' ? edge : edge(s);
      const p = sceneryPoint(sample, offset);
      const { y, color } = shape(s, offset, j, sample.position.y);
      positions.push(p.x, y, p.z);
      colors.push(color.r, color.g, color.b);
      if (i < count && j < offsets.length - 1) {
        const a = i * offsets.length + j;
        const b = a + offsets.length;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.userData.vegetationGround = true;
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function addInstances(group: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, transforms: THREE.Matrix4[], castShadow = false): THREE.InstancedMesh | null {
  if (!transforms.length) return null;
  // A view of a geometry shared with other instanced meshes: a VAO of its own (R293).
  const mesh = new THREE.InstancedMesh(geometryForInstances(geometry), material, transforms.length);
  transforms.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  group.add(mesh);
  return mesh;
}

/**
 * Clear zones: a tunnel and the hill over it. Scenery props a theme places there are dropped (zero scale), so
 * nothing pokes through a tunnel wall or the hill: anything wider than `inner` (just inside the tunnel wall)
 * and narrower than `halfWidth`, or higher than 3 m over the road anywhere in the zone.
 */
export interface ClearZone { start: number; end: number; inner: number; halfWidth: number }
let clearZones: readonly ClearZone[] = [];
let clearing = false;
const NO_SCALE = new THREE.Vector3(0, 0, 0);

export function setClearZones(zones: readonly ClearZone[]): void {
  clearZones = zones;
}

export function isCleared(distance: number, lateral: number, height: number): boolean {
  const side = Math.abs(lateral);
  for (const zone of clearZones) {
    if (distance >= zone.start && distance <= zone.end && side < zone.halfWidth && (side > zone.inner || height > 3)) return true;
  }
  return false;
}

/** The road clearance of the world being built (R188): props never stand on any stretch of the road. */
let roadClearance: RoadClearance | null = null;
const clearancePoint = new THREE.Vector3();

export function setRoadClearance(clearance: RoadClearance | null): void {
  roadClearance = clearance;
}

export function getRoadClearance(): RoadClearance | null {
  return roadClearance;
}

/**
 * Whether a prop of footprint `radius` placed at a course distance and scenery lateral would stand on the road: on
 * the paved road anywhere, or with its footprint over another stretch of it (see `RoadClearance.blocksPlacement`).
 */
export function blocksRoad(distance: number, lateral: number, radius: number): boolean {
  if (!roadClearance) return false;
  const point = sceneryPoint(getRoadSample(distance), lateral, clearancePoint);
  return roadClearance.blocksPlacement(point.x, point.z, distance, lateral, radius);
}

/** Run a theme's prop placement with the clear zones enforced by `getMatrix`. */
export function keepClear<T>(build: () => T): T {
  clearing = true;
  try {
    return build();
  } finally {
    clearing = false;
  }
}

/** Transform at a course distance and scenery lateral, `height` above the road, yawed with the road. */
export function getMatrix(distance: number, lateral: number, height: number, scale: THREE.Vector3, rotation = 0, track?: import('../track').Track): THREE.Matrix4 {
  const sample = getRoadSample(distance, track);
  const position = sceneryPoint(sample, lateral);
  position.y += height;
  const quaternion = new THREE.Quaternion().setFromAxisAngle(UP, sample.heading + rotation);
  return new THREE.Matrix4().compose(position, quaternion, clearing && isCleared(distance, lateral, height) ? NO_SCALE : scale);
}

/**
 * Bend chevron at `distance`: on the rail outside the bend, facing the oncoming driver, its arrow (the texture's
 * +u, a ">") pointing into the bend: right in a right-hand bend (curvature > 0), left in a left-hand one.
 */
export function getChevronMatrix(distance: number, curvature: number): THREE.Matrix4 {
  // Right-hand bend: the outside is the screen-left side (scenery lateral > 0). Facing the driver (rotation π) the
  // plane's +x is the driver's right, so the arrow keeps its ">" there and is mirrored to "<" in a left-hand bend.
  const side = curvature > 0 ? 1 : -1;
  return getMatrix(distance, side * (RAIL_OFFSET + 0.65), 1.6, new THREE.Vector3(side, 1, 1), Math.PI);
}

/**
 * R335: resolution factor of the generated textures (signs, slopes, tunnel walls, asphalt…): 2 on the ULTRA quality,
 * 1 otherwise. Read when a texture is drawn, so it applies to the circuits built after it is set (the renderer rebuilds
 * the circuit when it changes in the menus).
 */
let canvasDetail = 1;
/** The largest side a generated texture may reach at the ULTRA detail. */
export const CANVAS_DETAIL_MAX = 2048;
export function setCanvasDetail(detail: number): void { canvasDetail = Math.max(1, detail); }
export function getCanvasDetail(): number { return canvasDetail; }

/**
 * A texture drawn on a canvas. `draw` works in the logical size (width × height); on the ULTRA detail the canvas has
 * more pixels and the drawing is scaled into it (sharper lines and lettering), never past CANVAS_DETAIL_MAX. Per-pixel
 * drawing (`putImageData`: noise, mottle) is laid in through the same scale with nearest-neighbour sampling, so the
 * grain looks the same.
 */
export function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const scale = Math.max(1, Math.min(canvasDetail, CANVAS_DETAIL_MAX / Math.max(width, height)));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d')!;
  if (scale > 1) {
    context.scale(scale, scale);
    const scratch = document.createElement('canvas');
    context.putImageData = ((data: ImageData, dx: number, dy: number) => {
      scratch.width = data.width;
      scratch.height = data.height;
      scratch.getContext('2d')!.putImageData(data, 0, 0);
      const smoothing = context.imageSmoothingEnabled;
      context.imageSmoothingEnabled = false;
      context.drawImage(scratch, dx, dy);
      context.imageSmoothingEnabled = smoothing;
    }) as CanvasRenderingContext2D['putImageData'];
  }
  draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function getAsphaltTexture(base = 83, spread = 32): THREE.CanvasTexture {
  const texture = canvasTexture(256, 256, context => {
    const pixels = context.createImageData(256, 256);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = base + Math.floor(hash(i) * spread);
      pixels.data[i] = v;
      pixels.data[i + 1] = v + 5;
      pixels.data[i + 2] = v + 7;
      pixels.data[i + 3] = 255;
    }
    context.putImageData(pixels, 0, 0);
  }, true);
  // R330: 16× on the high quality, 4× on the light one (the road runs away from the camera at a grazing angle).
  return sharpTexture(texture);
}

/** Fit a centred label using its glyph bounds, including overhangs from italic letters. */
export function fitSignFont(ctx: CanvasRenderingContext2D, lines: readonly string[], style: string, size: number, maxWidth: number): number {
  const setFont = () => { ctx.font = `${style} ${size}px Arial, sans-serif`; };
  const width = () => Math.max(...lines.map(line => {
    const glyphs = ctx.measureText(line);
    return Math.max(glyphs.width, 2 * glyphs.actualBoundingBoxLeft, 2 * glyphs.actualBoundingBoxRight);
  }));
  setFont();
  const preferredWidth = width();
  if (preferredWidth > maxWidth) {
    size = Math.max(1, Math.floor(size * maxWidth / preferredWidth));
    setFont();
    while (size > 1 && width() > maxWidth) { size -= 1; setFont(); }
  }
  return size;
}

export function getSignTexture(top: string, bottom: string, color = '#fd5b31', size = 1024, background = '#122c35'): THREE.CanvasTexture {
  // The logical size (the canvas itself is larger on the ULTRA detail, R335).
  const width = size, height = Math.round(size * 0.3);
  return canvasTexture(width, height, context => {
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.fillStyle = color;
    context.fillRect(0, 0, 18, height);
    context.fillRect(width - 18, 0, 18, height);
    context.textAlign = 'center';
    context.fillStyle = '#fff6e2';
    const labelWidth = width - Math.max(48, width * 0.1);
    fitSignFont(context, [top], 'italic 900', size * 0.082, labelWidth);
    context.fillText(top, size / 2, height * 0.48);
    context.fillStyle = color;
    fitSignFont(context, [bottom], '700', size * 0.028, labelWidth);
    context.fillText(bottom, size / 2, height * 0.78);
  });
}

/** Soft pool of light on the asphalt under a street lamp. */
export function getPoolTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 128, ctx => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,.55)');
    gradient.addColorStop(0.7, 'rgba(255,255,255,.14)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  });
}

export function getChevronTexture(): THREE.CanvasTexture {
  return canvasTexture(192, 96, ctx => {
    ctx.beginPath();
    ctx.moveTo(13, 5); ctx.lineTo(156, 5); ctx.lineTo(189, 48);
    ctx.lineTo(156, 91); ctx.lineTo(13, 91); ctx.lineTo(3, 80); ctx.lineTo(3, 16);
    ctx.closePath(); ctx.fillStyle = '#103455'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = '#52cdfc'; ctx.stroke();
    for (const x of [25, 66, 107]) {
      ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x + 20, 18); ctx.lineTo(x + 45, 48);
      ctx.lineTo(x + 20, 78); ctx.lineTo(x, 78); ctx.lineTo(x + 25, 48); ctx.closePath();
      ctx.fillStyle = x === 107 ? '#fff37c' : '#ffab28'; ctx.fill();
    }
  });
}

export { createWater, setWaterAtmosphere } from '../procedural/water';

/** Centre of the race (start + finish midpoint), for planes and far scenery. */
export function raceCentre(length: number): THREE.Vector3 {
  const first = getRoadSample(0).position;
  const last = getRoadSample(length).position;
  return first.add(last).multiplyScalar(0.5);
}

/**
 * Night-lit window grid for towers and houses: dark glass with a share of warm and cool lit windows.
 * Used as `map` and `emissiveMap`, so lit windows glow (and bloom) at night.
 */
export function getWindowTexture(seed: number, columns = 8, rows = 16, lit = 0.45, glass = '#0f1a2c'): THREE.CanvasTexture {
  const texture = canvasTexture(256, 512, ctx => {
    ctx.fillStyle = glass;
    ctx.fillRect(0, 0, 256, 512);
    const cw = 256 / columns, rh = 512 / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
      const n = hash(seed * 31 + r * 17.3 + c * 3.1);
      if (n > lit) { ctx.fillStyle = 'rgba(40,60,90,.55)'; }
      else ctx.fillStyle = n < lit * 0.25 ? '#9fe8ff' : n < lit * 0.7 ? '#ffd98a' : '#fff1c9';
      ctx.fillRect(c * cw + cw * 0.16, r * rh + rh * 0.2, cw * 0.68, rh * 0.6);
    }
  }, true);
  texture.magFilter = THREE.NearestFilter;
  return texture;
}
