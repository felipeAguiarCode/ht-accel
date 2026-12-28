import * as THREE from 'three';
import { createSourceCar, loadSourceCar, releaseSourceCar, sourceCarOf } from './render/proceduralCar';
import { PROCEDURAL_OPTICS } from './content/proceduralOptics';
import { FACTORY_SETUP, type VehicleAction, type VehicleSetup } from './content/vehicleSetup';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CARS, LAUNCH, carTitle, launchLiftAngle, type CarConfig, type GameEvent, type GameState } from './game';
import { content } from './content/catalog';
import { assignWheelNodes, paintMaterials, paintMaterialOf, type PaintModel } from './content/vehicleRig';
import { applyMount } from './content/cameraFraming';
import { applyEnvironment, cameraSequence, setWheelPoints } from './content/scene';
import { TRAFFIC_CARS, trafficModelAt, type TrafficModel } from './trafficFleet';
import { TWO_WHEEL, bodyAngle, instability, isLeaning, leanAmount } from './twoWheel';
import { createSceneryLighting } from './render/sceneryLights';
import { createWorld, type RaceWorld } from './world';
import { auditRoad } from './world/trackAudit';
import { CIRCUIT, TUNNEL_RUSH, tunnelAt, tunnelRushAt } from './circuits';
import { RAIL_OFFSET, ROAD_HALF_WIDTH, ROSSO_TRACK, SHOULDER_HALF_WIDTH, TOTAL_LENGTH, createFlatSample, getRoadSample, roadPoint, type RoadSample } from './track';
import { brakeEmission, getGlowTexture, headlightLevel, headTint, isRearLens, lightRear, rearSurface, styleLenses } from './render/vehicleOptics';
import { CAR_SIRENS, flameHsl, hasCoolHeadlamps, headLamp, rearLayout, rearLensLayout } from './carLights';
import { createExhaustFlames } from './render/exhaustFlames';
import { createSirenLights } from './render/sirenLights';
import { createDraftStreaks } from './render/draftStreaks';
import { createHeadBeams, type BeamPose } from './render/headBeams';
import { type TrafficState } from './traffic';
import { MAX_TRAFFIC } from './courses';
import { TOTAL_DISTANCE } from './stages';
import { createChaseRig, CAMERA_PRESETS, coverShotFor, type CoverShot } from './render/camera';
import { createDriftEffects, type DriftEffects, type EffectsFrame } from './render/effects';
import { createImpactEffects } from './render/impact';
import { createJolt, createWreckFx, poseWreck, trafficLateralAt } from './render/wreckFx';
import { trafficHalfHeight, trafficHalfWidth } from './wreck';
import { createSkidMarks } from './render/skidMarks';
import { FLIP } from './physics/air';
import { setDeckRush } from './procedural/orangeTrack/surface';
import { HIGHLIGHTS, toonify, type Highlight } from './render/toon';
import { applySurfaces, SURFACE_GLOSS, SURFACE_LIGHT } from './render/pbr';
import { VOLUMETRIC, type AirFrame, type Volumetric } from './render/volumetric';
import { carSurface, sharedBodyAtlas } from './render/carSurface';
import { polishDodgeMaterial, repairCarGeometry } from './render/carRepairs';
import { VehicleReflections } from './render/vehicleReflections';
import { BodySuspension, mountSprungBody, roadIrregularities } from './render/bodyMotion';
import { getHandling } from './physics/handling';
import { createPost, POST } from './render/post';
import { createPhotoCamera, exportPhoto, type PhotoMovement } from './render/photoCamera';
import { createGarageOrbit } from './render/garageOrbit';
import type { PhotoSettings } from './photoMode';
import { isCarBatch, isFolded, isPoured } from './render/carBatch';
import { attachShadowProxy, cutByTexture, disposeShadowProxy, shadowSideOf } from './render/shadowProxy';
import { geometryForInstances } from './render/instanceGeometry';
import { LOAD_STEPS, type RenderLoad } from './render/frameGovernor';
import { collectResources, disposeResources, forgetToon } from './render/dispose';
import { meterContext, type GpuMeterReport } from './render/gpuMeter';
import { createSunFlare } from './render/sunFlare';
import { AIR_TRAILS, createLightTrails, LIGHT_TRAILS } from './render/lightTrails';
import { breeze, createPetals } from './procedural/petals';
import { createPetalShed } from './procedural/petalShed';
import { createPetalCarpet, type CarpetCar } from './procedural/petalCarpet';
import { framePackIntro, frameRollingIntro, type PackShot, type RollingShot } from './render/rollingIntroCamera';
import { SKY_SUN, createAtmosphere, type Atmosphere } from './render/atmosphere';
import { createSkyDome } from './render/skyDome';
import { installGrade } from './render/colorGrade';
import { lookAt, STUDIO_LOOK } from './render/looks';
import { createTurntableStudio } from './render/turntableStudio';
import { createParkingStudio, PARKING_VIEW } from './render/parkingStudio';
import { setTextureSharpness, sharpTexture, sharpenModel, textureSharpness } from './render/sharpTextures';
import { ULTRA, baseQuality, type Quality } from './render/quality';
import { createRoadSurface } from './render/roadSurface';
import { getCanvasDetail, setCanvasDetail } from './world/common';

export type ViewMode = 'garage' | 'countdown' | 'race' | 'paused' | 'result' | 'versus' | 'arrival';
type CarEffectBurst = {
  kind: 'smoke' | 'crash' | 'wall' | 'landing' | 'touchdown';
  amount: number;
  severity?: number;
  side?: number;
  contact?: GameEvent['contact'];
  other?: number;
};

/** The duel rival as drawn this frame (R207): its interpolated state and what its lamps show. */
export interface RivalView {
  state: GameState;
  brake: number;
  throttle: number;
}

/** The rival's arrival at the start line (R212): which camera shot is on. */
export interface ArrivalView { shot: 'approach' | 'slide' | 'stop' }

/** Extra things to draw this frame. */
export interface RenderExtras {
  /** Optional final lens for the Studio monitor, in the same vehicle frame as cinematic keys. */
  directCamera?: (camera: THREE.PerspectiveCamera, anchor: THREE.Vector3, yaw: number) => void;
  showCameraCar?: boolean;
  rearView?: boolean;
  rival?: RivalView | null;
  packRivals?: readonly (RivalView | null)[];
  packShot?: PackShot;
  arrival?: ArrivalView | null;
  /** The rival's moving introduction before the driving countdown. */
  rollingShot?: RollingShot;
  /** The start line (course distance) the arrival and VS cameras hold on while the cars roll in (R220). */
  line?: number;
  /** The player's brake pedal while its car is shown rolling in (VS screen, R220): lights the brake lamps. */
  playerBrake?: number;
}

/** The rival's place on screen for the HUD marker: fractions of the view, and metres away along the road. */
export interface RivalScreen { x: number; y: number; onScreen: boolean; distance: number }

export interface RaceRenderer {
  ready: Promise<void>;
  setCar(id: string, waitForHiRes?: boolean, sessionPaint?: string | null): Promise<void>;
  warmGarage(): void;
  /**
   * R411: load, build and compile these cars for the garage, in this order, and keep them ready until a race starts.
   * `frame` draws one garage frame (the caller has the game state); `smooth` spreads the work between frames.
   */
  prepareGarage(ids: readonly string[], options: GaragePreparation): Promise<void>;
  /** Paint colour of a car (null: factory colour); applied at once when the car is on show. */
  setPaint(id: string, color: string | null): void;
  setVehicleSetup(id: string, setup: VehicleSetup): void;
  vehicleAction(action: VehicleAction): void;
  vehicleBass(level: number): void;
  vehicleSupports(action: VehicleAction): boolean;
  /** Draw a frame. `state` must already be interpolated for this frame; `alpha` interpolates traffic. */
  render(state: GameState, traffic: TrafficState, mode: ViewMode, dt: number, time: number, cameraMode: number, alpha: number, extras?: RenderExtras): void;
  /**
   * The OUTRUN rival's car (R207), hi-res and in its paint, with every effect the player's car has: smoke,
   * fire by its multiplier, contact sparks, tyre marks, tail light trails, lit headlights, body roll and pitch, two
   * wheels. null removes it (back to the menus).
   */
  setRival(id: string | null, paint: string | null, skin?: string): Promise<void>;
  setPackRivals(cars: readonly { id: string; paint: string | null; skin?: string }[]): Promise<void>;
  packMarkers(): (RivalScreen | null)[];
  /** Visual reactions to the rival's events (smoke bursts, sparks, rail hits, two-wheel landings). */
  handleRivalEvents(events: GameEvent[]): void;
  /** The rival flashes its headlights twice (pulling up at the start line, R212). */
  flashRival(): void;
  /** Where the rival is on screen (the R marker), null when there is none. */
  rivalMarker(): RivalScreen | null;
  /** Visual reactions to simulation events (sparks, shake, FOV punch). */
  handleEvents(events: GameEvent[]): void;
  /** Driver pedals, for throttle-dependent smoke and lock-up smoke. */
  setDriverInput(throttle: number, brake: number): void;
  /** Style rank (−1..6, D..SSS) for the wheel effect tiers. */
  setStyleRank(rank: number): void;
  setQuality(quality: Quality): void;
  /**
   * R293: the frame-rate governor's load on top of the chosen quality (never above it): the render scale (share of
   * the quality's pixel ratio), the multisampling of the scene and how far the scenery and traffic are drawn.
   */
  setLoad(load: RenderLoad): void;
  /** R293: a 2D overlay drawn on top of each finished frame (the anime speed lines), null for none. */
  setOverlay(overlay: { scene: THREE.Scene; camera: THREE.Camera; readonly visible: boolean } | null): void;
  /** NFS Nitro-style drift camera (see DRIFT_CINEMATIC); on by default. */
  setCinematic(enabled: boolean): void;
  /** Camera roll in corners: 0 off, 1 light, 2 strong. */
  setCornerRoll(level: number): void;
  /** Circuit lighting used while the player has selected the circuit default. */
  /** Road markings for a two-way course (double yellow centre line). */
  setTwoWay(twoWay: boolean): void;
  /** Rebuild the scenery for the selected circuit (no-op if it is already built). */
  setCircuit(): Promise<void>;
  /** Loading screen: compile the shaders of everything in the race scene now, so the start does not stutter. */
  prepareRace(withTraffic: boolean, distance?: number): Promise<void>;
  /**
   * R412: draw these frames of the race's opening under the loading screen, and again until the graphics card keeps
   * up with them, so nothing is seen for the first time during the countdown. Resolves with what it took.
   */
  rehearse(frames: readonly (() => void)[]): Promise<Rehearsal>;
  /** R411: stop preparing garage cars (a race is about to load); the ones ready go when it starts. */
  leaveGarage(rivals: readonly string[]): void;
  /** Menu framing: where the car is parked and how the camera shoots it (title, turntable showroom, course preview). */
  setGarageView(view: GarageView, playerCar?: string): void;
  readonly garageOrbit: ReturnType<typeof createGarageOrbit>;
  garageCarStatus(): 'loading' | 'ready' | 'unavailable';
  /**
   * R326/R332: while the car the menu is showing is still loading its hi-res model (the car select's turntable or the
   * RIVAL SELECT's parking bay stands empty meanwhile), the point on screen where it will stand (shares of the canvas,
   * from the top left), for the menu's spinner; null when nothing is loading.
   */
  carLoading(): { x: number; y: number } | null;
  /**
   * Magazine cover at the goal: the car and its effects frozen exactly as the player left them, shot from a
   * random angle (`seed` in [0, 1), see coverShotFor), or null to go back to the result view.
   */
  setCover(seed: number | null): void;
  /** The next rendered frame as a JPEG data URL (the cover photo); empty if the canvas cannot be read. */
  capturePhoto(): Promise<string>;
  startPhotoMode(settings: PhotoSettings): void;
  stopPhotoMode(): void;
  resetPhotoCamera(): void;
  movePhotoCamera(delta: PhotoMovement): void;
  photoInclination(): number;
  focusPhotoCamera(x: number, y: number): number | null;
  captureStill(): Promise<Blob | null>;
  /** Top of a rear tyre on screen (fractions of the view; side +1 = right tyre), null when the car is out of sight. */
  rearTyreOnScreen(side: number): { x: number; y: number } | null;
  thumbnail(id: string, paint: string): string | null;
  captureCarPortrait(id: string, rivalPaint?: string, skin?: string): Promise<string>;
  resize(): void;
  resetView(): void;
  /** Debug: what the camera sees at a point of the view (-1..1 each way), nearest first. */
  debugPick(x: number, y: number): { name: string; type: string; material: string; color: string; parents: string; distance: number }[];
  /**
   * Debug (R293): from now on, note each object whose material (or, in the shadow pass, its depth material) is drawn
   * for the first time: a shader compiled in the race, a frame lost. Returns what was noted since the last call.
   */
  debugFirstUse(): { pass: string; name: string; parents: string; material: string; instanced: boolean }[];
  /** Tests only: hold the camera at a point around the player's car (m ahead, up, to its left) looking at it; null lets go. */
  debugView(view: { ahead: number; up: number; left: number; lookAhead?: number; lookLeft?: number; lookUp?: number; dir?: [number, number, number]; road?: boolean; rail?: { lateral: number; lookLateral: number } } | null): void;
  /** Tests only: what the sky dome shows now (R283). */
  debugSky(): ReturnType<ReturnType<typeof createSkyDome>['state']>;
  /** Tests only: compare the mountain depth treatment against the same scene. */
  debugMountainDepth(enabled: boolean): void;
  /** Tests only (R293 profiling): the three.js renderer, scene and camera themselves. */
  debugThree(): { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera };
  /** R416: the live settings of the surfaces and of the lit haze, to try values from a headless scenario. */
  debugLight(): { surface: THREE.Vector4; gloss: THREE.Vector2; volumetric: typeof VOLUMETRIC; air: AirFrame; post: typeof POST; debugVolumetric(): Volumetric | undefined };
  /** R411: the garage car on screen, the one it waits for, the models loaded and how many are built. */
  /** R413: a rival's body in this skin, borrowed from the garage or (`fresh`) built now, and the way to give it back. */
  debugBody(id: string, skin: string, fresh: boolean): { model: THREE.Group; source: ReturnType<typeof sourceCarOf>; borrowed: boolean; giveBack(): void } | null;
  /** R422: the cars in the scene, how many parts of each are drawn together and in how many calls; `on` false draws them one by one. */
  debugBatches(on?: boolean): { car: string; parts: number; batches: number; builds: number }[];
  debugGarage(): { shown: string | null; waiting: string | null; loaded: string[]; built: number; asleep: number };
  debugRoadAudit(from: number, to: number, step: number, playerDistance: number, elapsed: number): ReturnType<typeof auditRoad>;
  /**
   * R294 (`?debug&meter`): geometries the GPU still holds that nothing reachable uses any more (not in the scene,
   * the car models kept or the prepared cars): leaks, grouped by kind (type, vertices, attributes, name).
   */
  debugLeaks(): { tracked: number; reachable: number; leaked: number; groups: { kind: string; count: number }[] };
  /** R344: what the performance overlay reads four times a second (light). */
  perfReadings(): { calls: number; triangles: number; programs: number; geometries: number; textures: number; width: number; height: number; ratio: number };
  getStats(): {
    calls: number; triangles: number; programs: number;
    /** R293: the drawing buffer (px), its pixel ratio and the governor's load now. */
    buffer: { width: number; height: number; ratio: number; load: RenderLoad };
    memory: {
      geometries: number; textures: number; hiResCars: number; toonMaterials: number;
      /** R329/R330: the anisotropy now and how many textures follow it. */
      sharpness: { level: number; textures: number };
      /** R335: what ULTRA changed: LOD cars on their 512 px maps, the shadow map, the scene's samples, the canvas detail. */
      ultra: { lodCars: number; shadowMap: number; msaa: number; canvasDetail: number; worldDetail: number };
      /**
       * R294 (`?debug` only): bytes. `gpu`: what WebGL was asked to allocate (src/render/gpuMeter.ts); `cpuCopies`:
       * the vertex arrays JS still holds for the geometries in use (the scene, the car models kept), `images`: the
       * decoded images their textures keep (bitmaps, canvases, image elements).
       */
      bytes?: { gpu: GpuMeterReport; cpuCopies: number; images: number };
    };
    effects: { smoke: number; sparks: number; flames: number; wind: number; build: number; heat: number; marks: number };
    lighting: { fixtures: number; lamps: ReturnType<ReturnType<typeof createSceneryLighting>['stats']> };
    vegetation: ReturnType<RaceWorld['vegetationStats']> | null;
    scenery: ReturnType<RaceWorld['sceneryStats']> | null;
    impact: { debris: number; light: number };
    /** R338: wrecks out of control, in the air and grinding on a roof or side, and the hood smoke left (s). */
    wrecks: { wrecks: number; airborne: number; scraping: number };
    /** Spinning wheels found: on the player's car, the title rival and the traffic batches; the player's roll angle (rad). */
    wheels: { player: number; rival: number; trafficParts: number; angle: number };
    /** R293: the traffic's parts (instanced batches), the small ones drawn only up close, and those drawn this frame. */
    traffic: { parts: number; detail: number; drawn: number };
    /** The OUTRUN rival (R207): its car, whether it is drawn, its tyre marks and effect counts. */
    rival: { id: string | null; skin: string | null; visible: boolean; marks: number; smoke: number; sparks: number; flames: number; wind: number; build: number; heat: number };
    packSkins: (string | null)[];
    /** The body's pitch (rad, negative = nose up: the perfect-start lift, R193) and whether a crash shot is on (R199). */
    body: { pitch: number; roll: number; jolt: { roll: number; pitch: number } };
    /** Petals (R268/R273/R274): drawn in the air, falling from or lying under the crowns, and on the road (lying,
     *  flying); the blossom crowns round the camera. */
    petals: { air: number; shed: number; lying: number; flying: number; crowns: number };
  };
  dispose(): void;
}

export interface GarageView {
  /** title: parked beauty shot; battle: two cars drifting in tandem (title screen); showroom: the car select run
   *  (the chosen car accelerating down the circuit's longest straight); course: high view down a stage; rival: the
   *  RIVAL SELECT (R332), the rival's own car parked, still and hi-res, in a minimalist car park at night
   *  (src/render/parkingStudio.ts; the world, the sky and the petals hide meanwhile);
   *  turntable: the car select garage (R311), the car turning slowly on a lit platform in a closed studio
   *  (src/render/turntableStudio.ts; the world, the sky and the petals hide meanwhile). */
  shot: 'title' | 'scenery' | 'battle' | 'showroom' | 'course' | 'rival' | 'turntable';
  /** Fixed front three-quarter angle with a temporary paint preview. */
  paint?: { color: string | null } | null;
  /** Reserve space for the floating variant controls beside or below the turntable. */
  configuring?: boolean;
  /** The standalone Garage uses a player-controlled orbit. */
  inspect?: boolean;
  clearFrame?: boolean;
  /** Track distance where the car is parked (course preview shows each stage's start). */
  distance?: number;
  /**
   * Showroom without the car (maker select, R182): the camera rides down the empty straight. When the car comes
   * back (car select) it drives up from behind into the shot (RUN_ENTRY).
   */
  hideCar?: boolean;
  /** The rival's car, in its paint, and the rival's colour (the parking bay's sign, R332): on show in the RIVAL SELECT. */
  rival?: { id: string; paint: string; accent?: string; headlights?: boolean } | null;
}


interface TrafficBatch {
  mesh: THREE.InstancedMesh;
  /** Indices into TrafficState.cars this batch can draw (only the visible ones take its instances, R293). */
  vehicles: number[];
  /** The paint of each of those cars (by car index) when the part is painted, else null. */
  colors: THREE.Color[] | null;
  /** How far from the player (m) this part is drawn: small parts only up close (TRAFFIC_DETAIL, R293). */
  reach: number;
  localMatrix: THREE.Matrix4;
  /** A wheel part: the hub node's matrix in the car, the part relative to the hub, and the rolling radius (m). */
  wheel?: { hub: THREE.Matrix4; part: THREE.Matrix4; radius: number };
}

/** The wheel node (`rc_wheel_FL/FR/RL/RR`, origin at the hub, axle along local X) a part belongs to, if any. */
function wheelNodeOf(part: THREE.Object3D, root: THREE.Object3D): THREE.Object3D | null {
  for (let node: THREE.Object3D | null = part; node && node !== root; node = node.parent) {
    if (/^rc_wheel_[FR][LR]$/.test(node.name)) return node;
  }
  return null;
}

/** Rolling radius of a wheel node in world units: half its height, averaged with half its length. */
function wheelRadius(node: THREE.Object3D): number {
  const size = new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());
  return Math.max(0.2, (size.y + size.z) / 4);
}

/**
 * Body paint material per car. The newer models were renamed to `rc_paint` by the asset pipeline; the F430,
 * 812 Superfast and F1 LM have their paint baked into texture atlases, so they keep their factory colours.
 */

/** Paint whose texture is a livery (white base with stripes): tinted instead of replaced. */
const RED_PAINT_ATLAS = new Set(['ford-gt', 'koenigsegg-agera-rs']);
const PAINT_KEEPS_MAP = new Set(['ferrari-488', 'fiat-uno', ...RED_PAINT_ATLAS]);
const TRAFFIC_COLORS = ['#bdc2c7', '#344457', '#e3e0d6', '#6e3943', '#91846e', '#60696f', '#566453', '#d9dde0'];
const UP = new THREE.Vector3(0, 1, 0);
const STUDIO_KEY_DIRECTION = new THREE.Vector3(-42, 74, -35).normalize();
/** Anime highlight per car material name (paint, glass, chrome). */
function highlightFor(material: THREE.Material): Highlight | null {
  if (material.userData.carSurface === 'paint' && material instanceof THREE.MeshStandardMaterial && material.map) return HIGHLIGHTS.livery;
  if (material.userData.carSurface === 'paint' || material.name === 'rc_paint' || Object.values(paintMaterials).includes(material.name)) return HIGHLIGHTS.paint;
  if (material.userData.carSurface === 'glass') return HIGHLIGHTS.glass;
  if (material.userData.carSurface === 'metal') return HIGHLIGHTS.chrome;
  if (/glass|window/i.test(material.name)) return HIGHLIGHTS.glass;
  if (/chrome|metal|rim|wheel/i.test(material.name)) return HIGHLIGHTS.chrome;
  return null;
}
const SHADOW_EXTENT = 37;
const TURNTABLE_SHADOW_EXTENT = 5;
/**
 * R293: a traffic car's small parts are drawn only near the player: under `size` m of bounding box diagonal
 * (badges, calipers, mirrors, exhaust tips) within `near` m, the mid-sized ones (lamps, wheels, spoilers) within
 * `mid`. Further away they are a pixel or two at 1080p and only cost draw calls (every part of every model is one).
 */
export const TRAFFIC_DETAIL = { size: 0.6, near: 110, midSize: 1.4, mid: 260 };

/** How far away a traffic part of this size (bounding box diagonal, m) is still drawn. */
export function trafficPartReach(extent: number): number {
  return extent < TRAFFIC_DETAIL.size ? TRAFFIC_DETAIL.near : extent < TRAFFIC_DETAIL.midSize ? TRAFFIC_DETAIL.mid : Infinity;
}
/** R334: finer shadows (the light quality has none; was 2048). */
const SHADOW_MAP_SIZE = 3072;
/** R334: the drawing buffer's pixel ratio per quality (see pixelRatio in createRenderer); R335: ULTRA from 1.5× to 2×. */
export const RENDER_RATIO = { ultraMin: ULTRA.renderMin, ultraMax: ULTRA.renderMax, highMin: 1.25, highMax: 1.75, low: 1 };
/** R335: the shadow map of a quality (the light one draws none). */
export const shadowMapSize = (quality: Quality) => (quality === 'ultra' ? ULTRA.shadowMap : SHADOW_MAP_SIZE);
const TRAFFIC_INSTANCES = MAX_TRAFFIC;
const clamp = THREE.MathUtils.clamp;
/** Tyre contact points as (along × axle offset, across × half track): rear-left, rear-right, front-left, front-right. */
const WHEEL_LAYOUT = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const;

/** What the car on show is doing this frame: the race state, or the menu's scripted drive. */
interface Drive { active: boolean; speedKmh: number; slip: number; drifting: boolean; multiplier: number; steering: number }
interface DrivePose {
  distance: number; lateral: number; slip: number; steering: number;
  /** Menu rival only (R264): its speed (m/s), whether it smokes, and its two-wheel lean (right positive, 0..1). */
  speed?: number; drifting?: boolean; lean?: number;
}
interface MenuDrive extends DrivePose { speed: number; drifting: boolean; rival: DrivePose | null }

/** Car select run: launch speed, acceleration and top speed (m/s), and the length of the straight (m). */
const RUN = { launch: 14, accel: 9, top: 58, length: 700, fade: 0.3 };
/**
 * Car select entrance (R182): after the maker select (no car on the road) the chosen maker's car starts this far
 * (m) behind the shot's framing point and drives up into it over `time` seconds (eased in and out), then keeps
 * driving straight down the run.
 */
const RUN_ENTRY = { behind: 24, time: 2.0 };
/**
 * Car select garage (R311): turn speed (rad/s), camera (range factor over the car's size, height and aim above
 * the platform, m), lens (deg) and where the car sits on screen (view offset, see updateStaticCamera).
 */
const TURNTABLE = { speed: 0.3, range: 1.6, height: 1.6, aim: 0.45, fov: 34, offsetX: -95, offsetY: 30 };
/**
 * RIVAL SELECT parking bay (R332): camera range factor over the car's size, lens height and aim above the floor (m,
 * low like a street photographer crouching at the front 3/4), lens (deg) and where the car sits on screen (view
 * offset: right of the rival's card, above the carousel). The lens's side of the car is PARKING_VIEW.
 */
const PARKING = { range: 1.5, height: 0.72, aim: 0.6, fov: 32, offsetX: -200, offsetY: 30, key: 0.7, rim: 0.45, heads: 0.6 };
/** The garage's own fill (R311): hemisphere colours and strength, and the car's reflections of the studio. */
const STUDIO_LIGHT = { sky: '#c2cedd', ground: '#30343a', hemi: .82, environment: 0.4 };
/** Title screen: glide speed down the empty road (m/s). */
const SCENERY_SPEED = 13;
/** Title battle: speed (m/s), gap between the cars (m), swing period (s), peak drift angle (rad) and lateral swing (m). */
const BATTLE = { speed: 26, gap: 12, period: 3.6, angle: 0.62, sway: 2.3 };
/**
 * VS screen (R214): the two cars waiting side by side at the start line, seen from just behind and between them,
 * low, looking down the road ahead: metres behind the line at the start and how far the lens creeps in over the
 * scene (s), camera height, how far ahead it looks (m), lens (deg).
 */
const VERSUS_SCENE = { back: 6.4, push: 0.9, seconds: 5, height: 1.32, look: 30, fov: 48 };
/** Player headlight flash (R204): two pulses, on/off times (s). */
const FLASH = { on: 0.17, gap: 0.14, total: 0.62 };
/** Headlight glow (R253): sprite size (m) and how far ahead of the lens (m) it sits, so it reads as the lit lamp. */
const HEAD_GLOW_SIZE = 0.42;
const HEAD_GLOW_AHEAD = 0.025;

/** Car lights: tail-light and headlight glow colours (HDR, they bloom), traffic tail lights. */
const LIGHTS = {
  tail: new THREE.Color('#ff1d32').multiplyScalar(1.45),
  head: new THREE.Color('#fff4e2').multiplyScalar(1.1),
  trafficTail: new THREE.Color('#ff2823').multiplyScalar(1.15),
  /** Oncoming traffic shows its headlights. */
  trafficHead: new THREE.Color('#fff1d6').multiplyScalar(1.25),
  /** With linear falloff (decay 1): even light from a few metres ahead to ~40 m. */
  headlightIntensity: 10,
};

interface ModelRearOptics {
  lenses: { position: THREE.Vector3; width: number }[];
  ports: THREE.Vector3[];
  exhaustYaw?: number;
  exhaustDirections?: THREE.Vector3[];
}
const rearOptics = new WeakMap<THREE.Group, ModelRearOptics>();
function rearPoints(template: THREE.Group, car: CarConfig): ModelRearOptics {
  const source = sourceCarOf(template);
  const authored = PROCEDURAL_OPTICS[car.id];
  if (source && authored) {
    source.axis.updateMatrix();
    const point = (p: readonly [number, number, number]) => new THREE.Vector3(...p).applyMatrix4(source.axis.matrix);
    const outlets = authored.exhaustBySkin?.[source.skin] ?? authored.exhaust;
    return {
      lenses: authored.rear.map(p => ({ position: point(p), width: .15 })),
      ports: outlets.map(point), exhaustYaw: authored.exhaustYawBySkin?.[source.skin],
      exhaustDirections: authored.exhaustDirections?.map(axis => new THREE.Vector3(...axis).transformDirection(source.axis.matrix)),
    };
  }
  const cached = rearOptics.get(template);
  if (cached) return cached;
  const [, , width, outlets = [], pipeY = 0.32, pipeZ, heights] = rearLayout(car);
  const point = (x: number, y: number, gap: number) => rearSurface(template.children[0], car.length, x, y, gap);
  const edit = content.cars[car.id];
  const lenses = edit?.rearLamps
    ? edit.rearLamps.map(p => ({ position: new THREE.Vector3(...p), width }))
    : rearLensLayout(car).flatMap(([x, y, lensWidth], pair) => [-1, 1].map(side => {
      const explicit = pair === 0 && side < 0 ? edit?.rearRight : undefined;
      const mirrored = pair === 0 ? edit?.rear : undefined;
      return {
        position: explicit ? new THREE.Vector3(...explicit) : mirrored ? new THREE.Vector3(side * mirrored[0], mirrored[1], mirrored[2]) : point(side * x, y, 0.04),
        width: lensWidth,
      };
    }));
  const result = {
    lenses,
    ports: outlets.map((x, i) => {
      const y = heights?.[i] ?? pipeY;
      const z = typeof pipeZ === 'number' ? pipeZ : pipeZ?.[i];
      return z === undefined ? point(x, y, 0.025) : new THREE.Vector3(x, y, z - 0.014);
    }),
  };
  rearOptics.set(template, result);
  return result;
}

function configureCarOptics(
  car: CarConfig, template: THREE.Group, heads: THREE.Sprite[], tails: THREE.Sprite[],
  spot: THREE.SpotLight, flames: ReturnType<typeof createExhaustFlames>, effects: ReturnType<typeof createDriftEffects>,
): boolean {
  const cool = hasCoolHeadlamps(car);
  const { lenses, ports, exhaustYaw, exhaustDirections } = rearPoints(template, car);
  const edit = content.cars[car.id];
  if (edit?.frontRight) {
    heads[0].position.fromArray(edit.frontRight);
    heads[0].position.z += HEAD_GLOW_AHEAD;
  }
  styleLenses(heads, tails, cool, rearLayout(car)[2], edit?.lighting);
  if (template.getObjectByName('RH_pop-up_headlamp')) {
    for (const sprite of heads) sprite.scale.set(sprite.scale.x * .84, sprite.scale.y * .70, 1);
  }
  for (const [index, sprite] of tails.entries()) {
    const lens = lenses[index];
    sprite.visible = !!lens;
    if (!lens) { sprite.name = ''; continue; }
    if (index > 1) sprite.name = 'rear-lamp-' + (index + 1);
    sprite.position.copy(lens.position);
    sprite.userData.lensWidth = lens.width * (edit?.lighting?.rearHalo ?? 1);
  }
  spot.color.set(edit?.lighting?.frontColor ?? (cool ? '#e2edff' : '#fff0db'));
  spot.userData.lampGain = (edit?.lighting?.frontIntensity ?? 1) * (edit?.lighting?.beamIntensity ?? 1);
  const color = new THREE.Color().setHSL(...flameHsl(car.id), THREE.SRGBColorSpace);
  flames.setPorts(ports, color, exhaustYaw, exhaustDirections);
  effects.setFlameColor(color);
  return cool;
}

function authoredHeadLamp(car: CarConfig, model: THREE.Group): [number, number, number] {
  const source = sourceCarOf(model);
  const optics = PROCEDURAL_OPTICS[car.id];
  if (!source || !optics) return [...headLamp(car.id, car.length)];
  source.axis.updateMatrix();
  const front = car.id === 'mitsubishi-gto-1998' && source.edition === 'facelift' ? PROCEDURAL_OPTICS['3000gt-z15a'].front : optics.front;
  return new THREE.Vector3(...front).applyMatrix4(source.axis.matrix).toArray() as [number, number, number];
}

const worldLamp = new THREE.Vector3();
const nativePopupFlares = new WeakMap<THREE.Object3D, THREE.Sprite>();
function movingHeadlamps(car: CarConfig, model: THREE.Group | undefined, glows: THREE.Sprite[]): boolean {
  const source = sourceCarOf(model);
  const optics = PROCEDURAL_OPTICS[car.id];
  const cover = optics?.cover && source?.built.car.getObjectByName(optics.cover);
  if (cover) return !cover.visible || Math.abs(cover.rotation.z) > .12;
  const popup = optics?.popup;
  if (!source || !popup) return true;
  let open = false;
  glows.forEach((sprite, i) => {
    const node = source.built.car.getObjectByName(popup.node + (i ? '_L' : '_R'));
    if (!node || !sprite.parent) return;
    let flare = nativePopupFlares.get(node);
    if (popup.nativeFlare && !flare) {
      node.traverse(child => { if (!flare && child instanceof THREE.Sprite) flare = child; });
      if (flare) nativePopupFlares.set(node, flare);
    }
    if (flare) flare.getWorldPosition(worldLamp);
    else node.localToWorld(worldLamp.set(popup.lens[0], popup.lens[1], popup.lens[2] * (i ? 1 : -1)));
    sprite.position.copy(sprite.parent.worldToLocal(worldLamp));
    open ||= Math.abs(node.rotation.z) > .12;
  });
  return open;
}

function placeAuxiliaryHeadlamps(car: CarConfig, model: THREE.Group, glows: THREE.Sprite[], mode: 'high' | 'fog' | 'low'): void {
  const optics = PROCEDURAL_OPTICS[car.id];
  const point = mode === 'high' ? optics.high ?? optics.front : mode === 'fog' ? optics.fog! : optics.front;
  const source = sourceCarOf(model)!;
  source.axis.updateMatrix();
  glows.forEach((sprite, i) => {
    sprite.position.set(point[0], point[1], point[2] * (i ? 1 : -1)).applyMatrix4(source.axis.matrix);
    sprite.position.z += HEAD_GLOW_AHEAD;
  });
}

function trailPoints(glows: readonly THREE.Sprite[], points: THREE.Vector3[]): readonly THREE.Vector3[] {
  let count = 0;
  for (const glow of glows) {
    if (!glow.visible) continue;
    points[count] ??= new THREE.Vector3();
    glow.getWorldPosition(points[count++]);
  }
  points.length = count;
  return points;
}

function createGroundShadow(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(8,17,20,.8)');
  gradient.addColorStop(0.5, 'rgba(8,17,20,.5)');
  gradient.addColorStop(1, 'rgba(8,17,20,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function normalizeModel(source: THREE.Group, car: CarConfig | TrafficModel): THREE.Group {
  const object = source.clone(true);
  // Every car file faces +Z with its left at +X (the asset pipeline bakes the turn), so no per-model yaw here.
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const scale = car.length / size.z;
  if ('width' in car) {
    // Refined traffic GLBs already have their road dimensions and round wheel pivots baked in.
    if (!source.userData.trafficRefined) object.scale.multiply(new THREE.Vector3(car.width / size.x, car.height / size.y, scale));
  } else object.scale.multiplyScalar(scale);
  object.updateMatrixWorld(true);
  bounds.setFromObject(object);
  const center = bounds.getCenter(new THREE.Vector3());
  object.position.x -= center.x;
  object.position.z -= center.z;
  object.position.y -= bounds.min.y;
  const container = new THREE.Group();
  container.name = 'brand' in car ? `${car.brand} ${car.name}` : car.name;
  container.userData.size = bounds.getSize(new THREE.Vector3());
  container.add(object);
  container.updateMatrixWorld(true);
  repairCarGeometry(container, content.cars[car.id]?.base ?? car.id);
  assignWheelNodes(object, content.cars[car.id]?.wheelNodes);
  setWheelPoints(container, car.id);
  return container;
}

const POP_UP_COVER = 'Pop-up headlamp cover';

function setModelMaterials(object: THREE.Group, car: PaintModel, color: string, player: boolean) {
  const brakes: THREE.MeshStandardMaterial[] = [];
  const frontLenses: THREE.MeshStandardMaterial[] = [];
  const materials = new Map<THREE.Material, THREE.Material>();
  const base = content.cars[car.id]?.base ?? car.id;
  const paintName = paintMaterialOf(car, base);
  const surfaceModel = base;
  const atlas = sharedBodyAtlas[surfaceModel];
  const wheelMaterials = new Map<THREE.Material, THREE.Material>();
  const prepare = (original: THREE.Material, wheel: boolean): THREE.Material => {
    // On a single-atlas car the tyres use the same source material as the painted panels.
    const atlasWheel = wheel && original.name === atlas;
    const cache = atlasWheel ? wheelMaterials : materials;
    if (cache.has(original)) return cache.get(original)!;
    const material = original.clone();
    cache.set(original, material);
    if (!(material instanceof THREE.MeshStandardMaterial)) return material;
    const popupCover = material.name === POP_UP_COVER;
    material.userData.carSurface = atlasWheel ? undefined : carSurface(popupCover ? paintName : material.name, paintName, surfaceModel);
    material.envMapIntensity = player ? 0.95 : 0.65;
    if ((popupCover || material.name === paintName) && !car.fixedPaint) {
      material.color.set(color);
      if (RED_PAINT_ATLAS.has(surfaceModel) && material.map) material.userData.redPaintAtlas = true;
      if (!PAINT_KEEPS_MAP.has(base)) material.map = null;
      material.metalness = 0.48;
      material.roughness = 0.23;
      if (material instanceof THREE.MeshPhysicalMaterial) {
        material.clearcoat = 1;
        material.clearcoatRoughness = 0.12;
      }
    }
    if (/glass_gray|window_glass|F40_Window|F40_Glass|^Glas_MAT$/i.test(material.name) ||
        (surfaceModel === 'pagani-zonda' && material.name === 'glass')) {
      material.color.set('#223f46');
      material.transparent = true;
      material.opacity = 0.62;
      material.depthWrite = false;
      material.roughness = 0.12;
      material.metalness = 0.17;
      material.side = THREE.DoubleSide;
    }
    // A few imports have solid white or black cabin glass with no modelled interior.
    if ((surfaceModel === 'toyota-chaser' && material.name === 'Windows') ||
        (surfaceModel === 'toyota-mr2' && material.name === 'Material.001')) {
      material.color.set('#253b43');
    }
    if (/Projector_Glass/i.test(material.name)) {
      material.transparent = true;
      material.opacity = 0.42;
      material.depthWrite = false;
      material.roughness = 0.1;
    }
    if (isRearLens(material.name, surfaceModel)) {
      material.userData.brakeLens = true;
      material.emissive.set(content.cars[car.id]?.lighting?.rearColor ?? '#ff2413');
      material.emissiveMap ??= material.map;
      material.emissiveIntensity = 0.34;
      brakes.push(material);
    }
    if (material.name === 'Pop-up headlamp lens' || material.name === 'Headlamp projector') {
      material.emissive.set(content.cars[car.id]?.lighting?.frontColor ?? headTint(hasCoolHeadlamps(car)));
      material.emissiveIntensity = 0;
      frontLenses.push(material);
    }
    if (/Tire|F40_Skin/i.test(material.name)) material.roughness = 0.9;
    polishDodgeMaterial(material, surfaceModel);
    return material;
  };
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = !child.userData.roofAccessory;
    const wheel = !!atlas && !!wheelNodeOf(child, object);
    child.material = Array.isArray(child.material) ? child.material.map(m => prepare(m, wheel)) : prepare(child.material, wheel);
  });
  return { brakes, frontLenses };
}

export interface Rehearsal {
  rounds: number;
  /** Longest frame of the first and of the last round, until the card finished it (ms). */
  first: number;
  last: number;
  took: number;
}

/** R412: a round is repeated while a frame takes longer than `calm` ms, up to `rounds` times or `limit` ms. */
const REHEARSAL = { calm: 40, rounds: 6, limit: 15000 };

export interface GaragePreparation {
  frame(): void;
  /** Share done, 0..1, and the cars ready so far. */
  onProgress?(share: number, cars: number): void;
  /**
   * In the background, one car at a time and only while this holds: building a car keeps the page for about half a
   * second, so it waits for a moment when nobody would see that. Without it everything is done as soon as possible.
   */
  quiet?(): boolean;
}

export function createRaceRenderer(container: HTMLElement, onProgress: (loaded: number, total: number) => void, options: { meter?: boolean; previewCar?: string; initialCar?: string; onThumbnail?: () => void } = {}): RaceRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  // R294: with ?debug&meter, the GPU memory meter wraps the context before anything is uploaded.
  const gpuMeter = options.meter ? meterContext(renderer.getContext() as WebGL2RenderingContext) : null;
  // R294 (`?debug&meter`): every geometry three.js uploads registers a dispose listener on it the first time it is
  // drawn; that call marks it, so the leak census can tell the ones still on the GPU.
  const uploaded = new Set<THREE.BufferGeometry>();
  if (options.meter) {
    const original = THREE.BufferGeometry.prototype.addEventListener;
    THREE.BufferGeometry.prototype.addEventListener = function (this: THREE.BufferGeometry, type: string, listener: never) {
      if (type === 'dispose' && !uploaded.has(this)) {
        uploaded.add(this);
        original.call(this, 'dispose' as never, (() => uploaded.delete(this)) as never);
      }
      return original.call(this, type as never, listener);
    } as typeof original;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Neutral tone mapping keeps the cel palette saturated and whites white (ACES greys them out); the grade of R406 is on top of it.
  const setLook = installGrade(renderer, STUDIO_LOOK);
  renderer.shadowMap.enabled = true;
  // three r182 draws the retired PCFSoft type without any filter: saw-toothed edges (R416).
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // The frame's draw calls and triangles add up over every pass (reset at each frame, R293 benchmark).
  renderer.info.autoReset = false;
  /** R293: the governor's load on top of the quality (step 0 until it says otherwise). */
  let load: RenderLoad = { ...LOAD_STEPS[0] };
  let quality: Quality = 'high';
  let studioResolution = false;
  // R329/R330: the asphalt, the walls and the car maps at the quality's anisotropy (the GPU's best on the high one).
  setTextureSharpness(baseQuality(quality), renderer.capabilities.getMaxAnisotropy());
  /**
   * The quality's pixel ratio times the governor's render scale. R334: the high quality draws above the screen's own
   * resolution (supersampling, sharper edges and textures for more GPU work): at least 1.25× on a plain monitor, the
   * screen's ratio on a HiDPI one, up to 1.75×. The light quality stays at 1× at most. R335: ULTRA 1.5× to 2×.
   */
  const pixelRatio = () => (quality === 'ultra'
    ? Math.min(RENDER_RATIO.ultraMax, Math.max(window.devicePixelRatio || 1, RENDER_RATIO.ultraMin))
    : quality === 'high'
      ? Math.min(RENDER_RATIO.highMax, Math.max(window.devicePixelRatio || 1, RENDER_RATIO.highMin))
      : Math.min(window.devicePixelRatio || 1, RENDER_RATIO.low)) * (studioResolution ? 1 : load.scale);
  /** R335: the scene's multisampling, at most what the GPU takes (ULTRA asks for 8×). */
  const msaaFor = (samples: number) => Math.min(samples, renderer.capabilities.maxSamples || 4);
  renderer.setPixelRatio(pixelRatio());
  renderer.domElement.setAttribute('aria-label', 'Pista 3D de Midnight Miami Drift');
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const roadSurface = createRoadSurface();
  let mountainDepthEnabled = true;
  scene.background = new THREE.Color('#aad5de');
  scene.fog = new THREE.Fog('#b5d5d5', 240, 1450);
  const camera = new THREE.PerspectiveCamera(56, 1, 0.12, 18000);
  camera.position.set(-8, 12, -10);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.8;
  room.dispose();
  pmrem.dispose();
  const hemi = new THREE.HemisphereLight(0xf3faff, 0x738f85, 2.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffedcc, 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 190;
  sun.shadow.camera.left = -SHADOW_EXTENT;
  sun.shadow.camera.right = SHADOW_EXTENT;
  sun.shadow.camera.top = SHADOW_EXTENT;
  sun.shadow.camera.bottom = -SHADOW_EXTENT;
  sun.shadow.bias = -0.00016;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  const sceneryLighting = createSceneryLighting(scene);
  let world: RaceWorld;
  function buildWorld(): RaceWorld {
    const built = createWorld(scene, CIRCUIT, baseQuality(quality));
    worldCircuit = CIRCUIT;
    worldDetail = getCanvasDetail();
    built.setQuality(baseQuality(quality));
    built.setReach(load.reach);
    built.setTwoWay(twoWayRoad);
    return built;
  }
  /** R335: the canvas detail the circuit now on show was built with. */
  let worldDetail = getCanvasDetail();
  let worldCircuit = CIRCUIT;
  let twoWayRoad = false;
  let circuitBuild: Promise<void> = Promise.resolve();
  const sky = createSkyDome(scene, SKY_SUN, renderer);
  const draco = new DRACOLoader();
  draco.setDecoderPath('./assets/draco/');
  draco.setWorkerLimit(2);
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  const templates = new Map<string, THREE.Group>();
  /**
   * R294 (`?debug`): the memory JS keeps beside the GPU's copies, for everything in use (the scene and the car models
   * kept): the vertex arrays of the geometries and the decoded images of the textures.
   */
  const cpuCopies = () => {
    const resources = collectResources(scene);
    for (const template of templates.values()) collectResources(template, resources);
    let arrays = 0;
    const counted = new Set<ArrayBufferLike>();
    const countArray = (array: ArrayLike<number> | null | undefined) => {
      const view = array as unknown as ArrayBufferView | null | undefined;
      if (!view || !ArrayBuffer.isView(view) || counted.has(view.buffer)) return;
      counted.add(view.buffer);
      arrays += view.buffer.byteLength;
    };
    for (const geometry of resources.geometries) {
      for (const attribute of [geometry.index, ...Object.values(geometry.attributes)]) if (!isPoured(attribute)) countArray((attribute as THREE.BufferAttribute | null)?.array);
      for (const list of Object.values(geometry.morphAttributes)) for (const attribute of list) countArray(attribute.array);
    }
    scene.traverse(node => {
      const instanced = node as THREE.InstancedMesh;
      if (instanced.isInstancedMesh) { countArray(instanced.instanceMatrix.array); countArray(instanced.instanceColor?.array); }
    });
    let images = 0;
    const seen = new Set<unknown>();
    for (const texture of resources.textures) {
      if ((texture.source as { released?: boolean }).released) continue;
      const image = texture.image as { width?: number; height?: number; data?: ArrayBufferView } | null;
      if (!image || seen.has(image)) continue;
      seen.add(image);
      if (image.data && ArrayBuffer.isView(image.data)) images += image.data.byteLength;
      else if (image.width && image.height) images += image.width * image.height * 4;
    }
    return { cpuCopies: arrays, images };
  };
  const lodTemplates = new Map<string, THREE.Group>();
  /**
   * R335: the ULTRA quality gives the LOD cars (traffic, the duel rival's stand-in) their 512 px maps. The ULTRA files
   * (<id>-lod-ultra.glb) are the LOD files with only the images changed, so image i of one is image i of the other: each
   * LOD car keeps its textures grouped by glTF image, and switching swaps the image under the same texture objects (every
   * material, the toon copies and the traffic batches share them). The ALTA image is kept to swap back.
   */
  const lodImages = new Map<string, Map<number, Set<THREE.Texture>>>();
  const lodHighSources = new Map<THREE.Texture, THREE.Source<unknown>>();
  const lodUltraCars = new Set<string>();
  let lodUltra = false;
  let ultraFiles: Promise<Set<string> | null> | undefined;
  let fleetLoad: Promise<void> | undefined;
  let lodQualityReady = Promise.resolve();
  let lodUltraRun = 0;
  const LOD_MAPS = ['map', 'emissiveMap', 'normalMap', 'alphaMap'] as const;
  type GltfImages = { scene: THREE.Object3D; parser: { json: { textures?: { source?: number; extensions?: { EXT_texture_webp?: { source?: number } } }[] }; associations: Map<unknown, { textures?: number } | undefined> } };
  function texturesByImage(gltf: GltfImages): Map<number, Set<THREE.Texture>> {
    const used = new Set<THREE.Texture>();
    gltf.scene.traverse(object => {
      const material = (object as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      for (const each of material ? (Array.isArray(material) ? material : [material]) : []) {
        for (const key of LOD_MAPS) { const map = (each as THREE.Material & Partial<Record<typeof key, THREE.Texture | null>>)[key]; if (map) used.add(map); }
      }
    });
    // The loader records the glTF texture of the textures it made; a clone (another UV set) shares its image (Source).
    const imageOf = new Map<THREE.Source<unknown>, number>();
    for (const texture of used) {
      const index = gltf.parser.associations.get(texture)?.textures;
      const def = index === undefined ? undefined : gltf.parser.json.textures?.[index];
      const image = def?.extensions?.EXT_texture_webp?.source ?? def?.source;
      if (image !== undefined) imageOf.set(texture.source, image);
    }
    const byImage = new Map<number, Set<THREE.Texture>>();
    for (const texture of used) {
      const image = imageOf.get(texture.source);
      if (image === undefined) continue;
      let group = byImage.get(image);
      if (!group) byImage.set(image, (group = new Set()));
      group.add(texture);
    }
    return byImage;
  }
  /** A new image under a texture already in use: its GPU copy goes (the size may change) and the next frame uploads it. */
  function swapImage(texture: THREE.Texture, source: THREE.Source<unknown>): void {
    if (texture.source === source) return;
    texture.dispose();
    texture.source = source;
    texture.needsUpdate = true;
    sharpTexture(texture);
  }
  async function upgradeLod(car: CarConfig, run: number): Promise<void> {
    const images = lodImages.get(car.id);
    if (!images?.size || lodUltraCars.has(car.id)) return;
    if (car.modelPath.startsWith('assets/mdk/')) { lodUltraCars.add(car.id); return; }
    ultraFiles ??= fetch('./assets/vehicle-credits.json').then(async response => {
      if (!response.ok) throw Error('Missing vehicle manifest');
      const data: { vehicles: { files: { role: string; url: string }[] }[] } = await response.json();
      return new Set(data.vehicles.flatMap(vehicle => vehicle.files.filter(f => f.role === 'lod-ultra').map(f => f.url)));
    }).catch(() => { ultraFiles = undefined; return null; });
    const available = await ultraFiles;
    if (disposed || run !== lodUltraRun || (available && !available.has('/'+car.modelPath.replace('.glb','-lod-ultra.glb')))) return;
    try {
      const gltf = await loader.loadAsync(`./${car.modelPath.replace('.glb', '-lod-ultra.glb')}`);
      if (run !== lodUltraRun || disposed) return;
      const next = texturesByImage(gltf as unknown as GltfImages);
      for (const [image, textures] of images) {
        const source = next.get(image)?.values().next().value?.source;
        if (!source) continue;
        for (const texture of textures) {
          if (!lodHighSources.has(texture)) lodHighSources.set(texture, texture.source);
          swapImage(texture, source);
        }
      }
      lodUltraCars.add(car.id);
      // Only the images were wanted: the file's own meshes never reach the GPU.
      gltf.scene.traverse(object => (object as THREE.Mesh).geometry?.dispose());
    } catch (error) { console.warn(`ULTRA traffic model ${car.id} unavailable`, error); }
  }
  async function setLodUltra(on: boolean): Promise<void> {
    if (on === lodUltra) return;
    lodUltra = on;
    const run = ++lodUltraRun;
    if (!on) {
      for (const [texture, source] of lodHighSources) swapImage(texture, source);
      lodHighSources.clear();
      lodUltraCars.clear();
      return;
    }
    // Bound simultaneous GLB decodes and bitmap allocations during a quality change.
    const cars = CARS.filter(car => lodImages.has(car.id)).values();
    async function worker(): Promise<void> {
      for (const car of cars) {
        if (disposed || run !== lodUltraRun) return;
        await upgradeLod(car, run);
      }
    }
    await Promise.all(Array.from({ length: 4 }, worker));
  }
  const carGroup = new THREE.Group();
  const chassis = new THREE.Group();
  /**
   * Two-wheel lean: rolls the body, its lamps and exhaust about the grounded tyres' contact line (the light
   * trails follow the lamps). The chassis inside keeps its own small roll and pitch.
   */
  const tilt = new THREE.Group();
  carGroup.add(tilt);
  tilt.add(chassis);
  /** Half the width at the tyres' outer contact (m), from the car model. */
  let carHalfWidth = 0.92;
  scene.add(carGroup);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 6.0), new THREE.MeshBasicMaterial({ map: createGroundShadow(), transparent: true, depthWrite: false, opacity: 0.64, polygonOffset: true, polygonOffsetFactor: -1 }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  // Car select garage (R311): the studio, its turn (rad) and the road distance it stands on.
  const studio = createTurntableStudio();
  scene.add(studio.group);
  // RIVAL SELECT parking bay (R332): stands on the road point under the parked rival, its sign in the rival's colour.
  const parking = createParkingStudio();
  scene.add(parking.group);
  let parkingAccent = '';
  let turntableSpin = 0;
  const studioCentre = new THREE.Vector3();
  /** The stage lights' places around the car, in the studio's frame (they stay put while the car turns). */
  const STUDIO_KEY = new THREE.Vector3(3.4, 6.2, 4.4);
  const STUDIO_RIM = new THREE.Vector3(-3.6, 4.4, -5.2);
  const SHOWROOM_KEY = new THREE.Vector3(2.8, 6.5, 4.5);
  const SHOWROOM_RIM = new THREE.Vector3(-3.2, 4.2, -5.5);
  const trafficBatches: TrafficBatch[] = [];
  const trafficPoses: THREE.Matrix4[] = [];
  const rig = createChaseRig();
  let currentCarId = options.previewCar ?? options.initialCar ?? CARS[0].id;
  let carRequestSequence = 0;
  let brakeMaterials: { emissiveIntensity: number }[] = [];
  let playerFrontLenses: THREE.MeshToonMaterial[] = [];
  const vehicleReflections = new VehicleReflections();
  const toonOptions = { highlight: highlightFor, vehicleReflections, roadSurface };
  const toonCache = new Map<THREE.Material, THREE.Material>();
  applySurfaces(studio.group, toonCache, toonOptions);
  let post: ReturnType<typeof createPost> | null = null;
  /** Daytime lens flare (three's Lensflare addon) and sun glints on the player's car. */
  const sunFlare = createSunFlare();
  const drawingSize = new THREE.Vector2();
  let disposed = false;
  let lastMode: ViewMode = 'garage';
  let wasLookingBack = false;
  let cameraInitialized = false;
  let previousPlayerDistance = 0;
  let previousCarPosition: THREE.Vector3 | null = null;
  let travelYaw = 0;
  let smoothedAccel = 0;
  /** Revs at the start lights 0..1, eased (R181), and the body's eased pitch and roll under the tremble. */
  let launchRev = 0;
  let bodyPitch = 0;
  let bodyRoll = 0;
  let surfaceCircuit = CIRCUIT;
  let surfaceHeight = roadIrregularities(CIRCUIT.id, CIRCUIT.profile.length, CIRCUIT.lapLength);
  let playerSuspension: BodySuspension | null = null;
  let previousSpeed = 0;
  let throttleInput = 0;
  let styleRank = -1;
  const atmosphere = createAtmosphere();
  const playSequence = cameraSequence();
  const nativeCamera = new THREE.Object3D();
  let nativeFov: number | undefined;
  const authoredCameras = Object.keys(content.cameras).length > 0;
  let atmosphereNow: Atmosphere = atmosphere.get();
  const keyDirection = SKY_SUN.clone();
  const glareDirection = new THREE.Vector3();
  const glowTexture = getGlowTexture();
  const rearGlowTexture = getGlowTexture(true);
  // Headlights: one wide spot lamp in front of the car (always present so materials never recompile).
  // Linear decay: with inverse-square the patch just ahead of the bumper was ~50× the road at 15 m and
  // showed as a white blob over low roofs (AE86). Linear keeps the far road lit and the near patch tame.
  const headlight = new THREE.SpotLight(0xfff3e4, 0, 80, 0.5, 0.9, 1);
  headlight.name = 'player-headlight';
  /** Tests only: the camera held around the player's car (see `debugView`). */
  const debugLook = new THREE.Vector3();
  let debugCamera: { ahead: number; up: number; left: number; lookAhead?: number; lookLeft?: number; lookUp?: number; dir?: [number, number, number]; road?: boolean; rail?: { lateral: number; lookLateral: number } } | null = null;
  let garageView: Required<GarageView> = { shot: 'title', paint: null, configuring: false, inspect: false, clearFrame: false, distance: 170, hideCar: false, rival: null };
  const garageOrbit = createGarageOrbit();
  let garageCarFailed = false;
  /** Car select entrance: metres the car is behind the framing point, and seconds into the drive-up (−1 none). */
  let runEntry = 0;
  let entryClock = -1;
  const showroomAnchor = new THREE.Vector3();
  /** Menu motion: the car select run and the title battle (the rival is a second car, with its own smoke). */
  let runDistance = 0;
  let runSpeed: number = RUN.launch;
  let runCar = '';
  /** Showroom loop fade (1 = fully visible), applied as the canvas opacity. */
  let runFade = 1;
  let runFadeIn = 1;
  let canvasFade = 1;
  let straight: { start: number; length: number; key: string } | null = null;
  let battleClock = 0;
  /** RIVAL SELECT lamps (R270): at least this strong whatever the hour; parked in the bay (R332) they glow lower. */
  const RIVAL_PARKED_LAMPS = 0.6;
  /**
   * R332: the rival the RIVAL SELECT is waiting for. Its parking bay never shows the light LOD stand-in: until the
   * rival's hi-res model arrives the bay stands empty and the menu shows a spinner there (`carLoading`).
   */
  let rivalWait: string | null = null;
  /** The rival whose hi-res model is on its way (one handler per load), and those that failed (shown as the LOD). */
  let rivalLoading: string | null = null;
  const hiResMissing = new Set<string>();
  let sceneryClock = 0;
  const rivalGroup = new THREE.Group();
  rivalGroup.visible = false;
  scene.add(rivalGroup);
  /** Inside the rival: the two-wheel tilt (about the grounded tyres) and the body's own roll and pitch. */
  const rivalTilt = new THREE.Group();
  const rivalBody = new THREE.Group();
  rivalGroup.add(rivalTilt);
  rivalTilt.add(rivalBody);
  /** The OUTRUN rival (R207): which car, its paint, the frame to draw, its brake lamps and pose memory. */
  let duelRival: { id: string; paint: string | null; skin?: string } | null = null;
  let duelFrame: RivalView | null = null;
  let rivalBrakes: THREE.MeshToonMaterial[] = [];
  let rivalFrontLenses: THREE.MeshToonMaterial[] = [];
  let rivalHalfWidth = 0.92;
  let rivalRoll = 0;
  let rivalSuspension: BodySuspension | null = null;
  let rivalPitch = 0;
  let rivalAccel = 0;
  let rivalPrevSpeed = 0;
  let rivalLastMultiplier = 1;
  let rivalMarkLevel = 0;
  let hasRivalPosition = false;
  const rivalPrevPosition = new THREE.Vector3();
  const rivalBursts: CarEffectBurst[] = [];
  const rivalTrailLamps: THREE.Vector3[] = [];
  /** The rival's headlight beam: in the scene from the start (never under a hidden parent), dark until a duel. */
  const rivalHeadlight = new THREE.SpotLight(0xfff3e4, 0, 80, 0.5, 0.9, 1);
  rivalHeadlight.name = 'rival-headlight';
  scene.add(rivalHeadlight, rivalHeadlight.target);
  const rivalScreenPoint = new THREE.Vector3();
  const packVisuals: {
    group: THREE.Group; template: THREE.Group | undefined; model?: THREE.Group; suspension?: BodySuspension;
    wheels: WheelNode[]; angle: number; distance: number; speed?: number; flying?: boolean;
    heads: THREE.Sprite[]; tails: THREE.Sprite[]; flames: ReturnType<typeof createExhaustFlames>;
    beams: ReturnType<typeof createHeadBeams>;
  }[] = [];
  let packLoad = 0;
  function clearPack(): void {
    for (const { group, model, heads, tails, flames, beams } of packVisuals) {
      flames.dispose();
      beams.pool.removeFromParent();
      beams.dispose();
      group.removeFromParent();
      disposeShadowProxy(group);
      if (sourceCarOf(model)) returnBody(model!);
      else if (model) for (const material of collectResources(model).materials) material.dispose();
      for (const lamp of [...heads, ...tails]) lamp.material.dispose();
    }
    packVisuals.length = 0;
  }

  function projectRival(position: THREE.Vector3, distance: number, height: number): RivalScreen {
    rivalScreenPoint.copy(position);
    rivalScreenPoint.y += height;
    rivalCameraPoint.copy(rivalScreenPoint).applyMatrix4(camera.matrixWorldInverse);
    const front = rivalCameraPoint.z < 0;
    rivalScreenPoint.project(camera);
    const x = (front ? rivalScreenPoint.x + 1 : 1 - rivalScreenPoint.x) / 2;
    const y = (1 - rivalScreenPoint.y) / 2;
    return { x, y, onScreen: front && x >= .02 && x <= .98 && y >= .04 && y <= .98, distance: distance - previousPlayerDistance };
  }
  function projectRivalAboveCar(group: THREE.Group, distance: number, model?: THREE.Object3D): RivalScreen {
    const size = model?.userData.size as THREE.Vector3 | undefined;
    return projectRival(group.position, distance, (size?.y ?? 1.5) + .6);
  }
  const rivalCameraPoint = new THREE.Vector3();
  /** Player headlight flash: seconds into the double flash (−1 none). */
  /** The rival's headlight flash: seconds into it, −1 when off. */
  let flashClock = -1;
  /** Revs at the start line, smoothed (body squat and tremble, as the player's car). */
  let rivalRev = 0;
  /** The arrival scene's shot this frame (R212), null outside it; the shot last drawn (a change cuts); the start
   * line and the player's lane (set each frame from the player's state). */
  let arrivalView: ArrivalView | null = null;
  let lastArrivalShot: ArrivalView['shot'] | null = null;
  /** Seconds into the VS screen (R214): the camera's slow push-in. */
  let versusClock = 0;
  let rivalArrivalDrift = false;
  let arrivalLine = 0;
  /** The player's brake as shown outside a race (the VS roll-in, R220). */
  let shownBrake = 0;
  let state0Lateral = 0;
  const rivalShadow = new THREE.Mesh(shadow.geometry, shadow.material);
  rivalShadow.rotation.x = -Math.PI / 2;
  rivalShadow.visible = false;
  scene.add(rivalShadow);
  let rivalId = '';
  let rivalWheels: WheelNode[] = [];
  let rivalWheelAngle = 0;
  // Created with the scene, so its light never changes the light count later (no shader recompiles).
  const rivalEffects = createDriftEffects(scene);
  const rivalWheelPoints = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const rivalForward = new THREE.Vector3();
  const rivalRight = new THREE.Vector3();
  const rivalVelocity = new THREE.Vector3();
  /** Goal photo: pose index, smoke still to puff, own clock, and the pending capture. */
  let coverShot: CoverShot | null = null;
  // Crash camera (R199): the shot, the car that was hit and how far through the shot we are. The car hit is the
  // real wreck now (R338: thrown, spun and rolled by the simulation), not a pose knocked askew for the shot.
  const coverForward = new THREE.Vector3();
  const coverRight = new THREE.Vector3();
  const coverOffset = new THREE.Vector3();
  const tyrePoint = new THREE.Vector3();
  let pendingCapture: ((url: string) => void) | null = null;
  const photoCamera = createPhotoCamera();
  let pendingStill: ((png: Blob | null) => void) | null = null;
  let photoPlayerVisible = true;
  let sceneTime = 0;
  /** R293: the speed lines, drawn over the finished frame (they were a canvas of their own over the game's). */
  let overlay: { scene: THREE.Scene; camera: THREE.Camera; readonly visible: boolean } | null = null;
  /** The template on show (hi-res or its LOD stand-in). */
  let shownTemplate: THREE.Group | null = null;
  headlight.position.set(0, 0.8, 2);
  headlight.target.position.set(0, 0, 26);
  carGroup.add(headlight, headlight.target);
  /** Showroom lights for the car select: a soft key from above the front and a cool rim from behind. */
  const showroomKey = new THREE.SpotLight(0xfff4ea, 0, 26, 0.75, 0.8, 1.2);
  const showroomRim = new THREE.SpotLight(0x9fdcff, 0, 26, 0.8, 0.9, 1.2);
  showroomKey.position.copy(SHOWROOM_KEY);
  showroomRim.position.copy(SHOWROOM_RIM);
  showroomKey.target = carGroup;
  showroomRim.target = carGroup;
  carGroup.add(showroomKey, showroomRim);
  let showroomLevel = 0;
  const lampSprite = (color: THREE.Color, scale: number, parent: THREE.Group, texture: THREE.Texture) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: color.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    sprite.scale.setScalar(scale);
    parent.add(sprite);
    return sprite;
  };
  const tailGlows = Array.from({ length: LIGHT_TRAILS.maxLamps }, () => lampSprite(LIGHTS.tail, 0.9, tilt, rearGlowTexture));
  const headGlows = [-1, 1].map(() => lampSprite(LIGHTS.head, HEAD_GLOW_SIZE, tilt, glowTexture));
  // Headlight beams (R253): two haze cones from the car's own lamps (on the body, so they pitch, roll and swing
  // with it) and a pool of light laid on the road ahead (world space). Meshes only: the light count never changes.
  const headBeams = createHeadBeams();
  tilt.add(headBeams.cones);
  scene.add(headBeams.pool);
  // Police lights (R258): the bar's lamps on the body, a tinted wash on the road under the car (on its shadow).
  const sirens = createSirenLights(glowTexture);
  tilt.add(sirens.lamps);
  shadow.add(sirens.wash);
  // The slipstream's wind streaks (R292, NFS Underground 2 style): air off the car ahead rushing back past the car.
  const wake = createDraftStreaks();
  carGroup.add(wake.mesh);
  const beamSample = createFlatSample();
  const beamHeight = (distance: number) => ROSSO_TRACK.sampleInto(distance, beamSample).y;
  const playerBeamPose: BeamPose = { position: new THREE.Vector3(), yaw: 0, distance: 0, lateral: 0, roadHeading: 0, heightAt: beamHeight, roadHalfWidth: 0, shoulderHalfWidth: 0 };
  const rivalBeamPose: BeamPose = { position: new THREE.Vector3(), yaw: 0, distance: 0, lateral: 0, roadHeading: 0, heightAt: beamHeight, roadHalfWidth: 0, shoulderHalfWidth: 0 };
  /** Fill a beam pose from a car group placed at (distance, lateral) on the road sample. */
  const poseBeams = (target: BeamPose, group: THREE.Object3D, distance: number, lateral: number, roadHeading: number): BeamPose => {
    target.position.copy(group.position);
    target.yaw = group.rotation.y;
    target.distance = distance;
    target.lateral = lateral;
    target.roadHeading = roadHeading;
    target.roadHalfWidth = ROAD_HALF_WIDTH;
    target.shoulderHalfWidth = SHOULDER_HALF_WIDTH;
    return target;
  };
  // Traffic lamps: one point per lamp, sized in world units. Tail lights (red) on cars going the player's
  // way, headlights (warm white) on oncoming cars.
  const trafficLightPositions = new Float32Array(TRAFFIC_INSTANCES * 2 * 3);
  const trafficLightColors = new Float32Array(TRAFFIC_INSTANCES * 2 * 3);
  const trafficLightGeometry = new THREE.BufferGeometry();
  const trafficOptics = new Map<string, { front: THREE.Vector3[]; rear: THREE.Vector3[] }>();
  trafficLightGeometry.setAttribute('position', new THREE.BufferAttribute(trafficLightPositions, 3).setUsage(THREE.DynamicDrawUsage));
  trafficLightGeometry.setAttribute('color', new THREE.BufferAttribute(trafficLightColors, 3).setUsage(THREE.DynamicDrawUsage));
  const trafficLights = new THREE.Points(trafficLightGeometry, new THREE.PointsMaterial({ map: glowTexture, vertexColors: true, size: 0.55, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  trafficLights.frustumCulled = false;
  scene.add(trafficLights);
  // Tail light trails at very high speed under hard throttle (render/lightTrails.ts).
  const lightTrails = createLightTrails();
  scene.add(lightTrails.object);
  // R417: the air off the four wheels in a jump, for the player and for the duel rival.
  const airTrails = createLightTrails(AIR_TRAILS), rivalAirTrails = createLightTrails(AIR_TRAILS);
  airTrails.object.name = rivalAirTrails.object.name = 'air trails';
  scene.add(airTrails.object, rivalAirTrails.object);
  const airPoints: THREE.Vector3[] = [], rivalAirPoints: THREE.Vector3[] = [];
  // Cherry petals in the air on the cherry-blossom downhill (R268, render/petals.ts), falling from the blossom crowns
  // round the camera (R273, render/petalShed.ts) and lying on the road, blown up by the cars (R274,
  // render/petalCarpet.ts).
  const petals = createPetals();
  scene.add(petals.object);
  const petalShed = createPetalShed();
  scene.add(petalShed.object);
  const petalCarpet = createPetalCarpet();
  scene.add(petalCarpet.object);
  const crowns: number[] = [];
  const petalBeams: { position: THREE.Vector3; yaw: number }[] = [];
  const carpetCars: CarpetCar[] = [];
  /** Each car's course distance at the last frame (player, rival), for the stretch it swept since. */
  const carpetPrevious = [NaN, NaN];
  const trailLamps: THREE.Vector3[] = [];
  const lampPoint = new THREE.Vector3();
  let brakeInput = 0;
  let lastMultiplier = 1;
  /** R338: a crash burst knows where the player's car was hit (its own frame) and the traffic car it hit. */
  const pendingBursts: CarEffectBurst[] = [];
  const carVelocity = new THREE.Vector3();
  const previousEffectPosition = new THREE.Vector3();
  let hasEffectPosition = false;
  const effects = createDriftEffects(scene);
  const impact = createImpactEffects(scene);
  // R338: the wrecks' effects, the player's body jolt and the smoke from a dented hood after a hard hit.
  const wreckFx = createWreckFx(effects, impact);
  const jolt = createJolt();
  const rivalJolt = createJolt();
  const trafficPaints = TRAFFIC_COLORS.map(color => new THREE.Color(color));
  const impactPoint = new THREE.Vector3();
  const scrapePoint = new THREE.Vector3();
  const rivalScrapePoint = new THREE.Vector3();
  const cameraRoad = createFlatSample();
  const markPoint = new THREE.Vector3(), markUp = new THREE.Vector3();
  const smoothstepRange = (from: number, to: number, value: number) => THREE.MathUtils.smoothstep(value, from, to);
  const impactAway = new THREE.Vector3();

  function placeScrape(point: THREE.Vector3, state: GameState, position: THREE.Vector3, right: THREE.Vector3, forward: THREE.Vector3, side: number): void {
    const contact = state.scraping ? undefined : state.carScrape;
    const across = contact?.right ?? side;
    const along = contact?.forward ?? clamp(state.yawOffset * side * 2.5, -0.8, 0.8);
    point.copy(position).addScaledVector(right, across * 0.95).addScaledVector(forward, along * state.car.length * 0.5);
    point.y += contact ? 0.58 : 0.44;
  }

  function drawCarImpact(fx: DriftEffects, burst: CarEffectBurst, frame: EffectsFrame, car: GameState, position: THREE.Vector3): void {
    const wall = burst.kind === 'wall';
    const severity = burst.severity ?? 1;
    const hit = burst.contact ?? { right: frame.scrapeSide * (wall ? 1 : 0.4), forward: wall ? 0 : 1 };
    impactPoint.copy(position).addScaledVector(frame.right, hit.right * 0.95).addScaledVector(frame.forward, hit.forward * car.car.length * 0.5);
    impactPoint.y += wall ? 0.46 : 0.55;
    impactAway.copy(frame.right).multiplyScalar(-hit.right).addScaledVector(frame.forward, -hit.forward * (wall ? 0.3 : 0.85));
    if (impactAway.lengthSq() < 1e-4) impactAway.copy(frame.forward).negate();
    else impactAway.normalize();
    if (wall) fx.railShower(impactPoint, frame.velocity, impactAway, severity);
    else fx.sparkBurst(impactPoint, frame.velocity, Math.round(burst.amount * 1.65), impactAway);
  }
  const WHITE = new THREE.Color('#ffffff');
  const wheelPoints = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const smokeColor = new THREE.Color('#f6f3ec');
  // Initial D-style tyre marks: continuous dark rubber bands that stay on the road.
  const skidMarks = createSkidMarks(scene);
  const rivalMarks = createSkidMarks(scene);
  const rivalTrails = createLightTrails();
  scene.add(rivalTrails.object);
  /** How much rubber the tyres lay now (eased in and out, so bands fade in and taper off). */
  let markLevel = 0;
  const zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  const exhaust = createExhaustFlames(tilt);

  /**
   * Wheels that can turn: models prepared with one node per wheel ("rc_wheel_FL/FR/RL/RR", pivot at the hub,
   * axle along local X). Cars whose wheels are merged into the body simply have none.
   */
  type WheelNode = { node: THREE.Object3D; hub?: THREE.Object3D; authoredSteer?: boolean; front: boolean; radius: number; contactIndex: number };
  let wheels: WheelNode[] = [];
  let wheelAngle = 0;
  function findWheels(model: THREE.Object3D): WheelNode[] {
    const found: WheelNode[] = [];
    model.updateMatrixWorld(true);
    const source = sourceCarOf(model);
    if (source) {
      for (const position of ['FL', 'FR', 'RL', 'RR']) {
        const node = source.built.car.getObjectByName('Wheel_' + position);
        const hub = source.built.car.getObjectByName('Hub_' + position);
        if (!node || !hub) continue;
        const front = position.startsWith('F');
        // At rest: a body that already raced (R413) has its wheels turned, and a turned wheel's box reads larger.
        const spin = node.rotation.z;
        node.rotation.z = 0;
        found.push({ node, hub, authoredSteer: !!source.built.rig.steer, front,
          radius: new THREE.Box3().setFromObject(node, true).getSize(new THREE.Vector3()).y / 2,
          contactIndex: (front ? 2 : 0) + Number(position.endsWith('R')) });
        node.rotation.z = spin;
      }
      return found;
    }
    model.traverse(node => {
      const match = /^rc_wheel_([FR])([LR])$/.exec(node.name);
      if (!match || /^rc_wheel_/.test(node.parent?.name ?? '')) return;
      node.rotation.order = 'YXZ';
      const front = match[1] === 'F';
      found.push({ node, front, radius: wheelRadius(node), contactIndex: (front ? 2 : 0) + Number(match[2] === 'R') });
    });
    return found;
  }
  /** Rolling distance / radius; rear wheels spin up a little more while drifting (wheelspin). Returns the new angle. */
  function spinWheels(list: WheelNode[], angle: number, speedKmh: number, steering: number, drifting: boolean, dt: number): number {
    if (!list.length) return angle;
    const travel = speedKmh / 3.6 * dt;
    for (const wheel of list) {
      const spin = drifting && !wheel.front ? 1.315 : 1;
      if (wheel.hub) {
        wheel.node.rotation.z = (wheel.node.rotation.z + travel / wheel.radius * spin) % (Math.PI * 2);
        if (wheel.front && !wheel.authoredSteer) wheel.hub.rotation.y = -steering * .42;
      } else {
        wheel.node.rotation.x = (wheel.node.rotation.x + travel / wheel.radius * spin) % (Math.PI * 2);
        wheel.node.rotation.y = wheel.front ? -steering * 0.42 : 0;
      }
    }
    return list[0].hub ? list[0].node.rotation.z : list[0].node.rotation.x;
  }

  /** Where each tyre meets the road, on its grade and bank (R401: a banked bend used to bury the smoke, or float it). */
  function wheelContacts(points: THREE.Vector3[], list: WheelNode[], position: THREE.Vector3,
    forward: THREE.Vector3, right: THREE.Vector3, length: number, road: RoadSample): void {
    if (list.length < WHEEL_LAYOUT.length) {
      WHEEL_LAYOUT.forEach(([along, across], index) => {
        points[index].copy(position).addScaledVector(forward, along * (length / 2 - 0.82)).addScaledVector(right, across * 0.82);
      });
    }
    for (const wheel of list) (wheel.hub ?? wheel.node).getWorldPosition(points[wheel.contactIndex]);
    const grade = road.forward.y / Math.max(0.25, road.forward.x ** 2 + road.forward.z ** 2);
    const bank = Math.tan(road.bank ?? 0);
    for (const point of points) {
      const x = point.x - road.position.x, z = point.z - road.position.z;
      point.y = road.position.y + 0.05 + (x * road.forward.x + z * road.forward.z) * grade + (x * road.right.x + z * road.right.z) * bank;
    }
  }
  function updateWheels(speedKmh: number, steering: number, drifting: boolean, dt: number): void {
    wheelAngle = spinWheels(wheels, wheelAngle, speedKmh, steering, drifting, dt);
  }

  /** The circuit's straightest stretch (smallest peak curvature over RUN.length), for the car select run. */
  function findStraight(): { start: number; length: number } {
    if (straight?.key === CIRCUIT.id) return straight;
    const length = Math.min(RUN.length, TOTAL_DISTANCE * 0.25);
    let best = 0, bestScore = Infinity;
    for (let start = 60; start + length < TOTAL_DISTANCE - 60; start += 25) {
      let worst = 0;
      for (let d = start; d <= start + length && worst < bestScore; d += 20) worst = Math.max(worst, Math.abs(getRoadSample(d).curvature));
      if (worst < bestScore) { bestScore = worst; best = start; }
    }
    straight = { start: best, length, key: CIRCUIT.id };
    return straight;
  }

  /** Lane for the menu cars: the first lane right of the centre line. */
  function menuLane(): number {
    const lanes = CIRCUIT.lanes.filter(lane => lane > 0);
    return lanes.length ? Math.min(...lanes) : 2;
  }

  /** The rival for the title battle: the AE86, or the Skyline when the AE86 is the car on show. */
  let titleRivalPaint = '';
  /** The template the menu rival's model was cloned from (a released hi-res one must not stay on show). */
  let rivalTemplate: THREE.Object3D | null = null;
  const vehicleSetups = new Map<string, VehicleSetup>();
  const playerSource = () => {
    const source = sourceCarOf(chassis.children[0]);
    return source?.id === currentCarId ? source : undefined;
  };
  const rivalSource = () => sourceCarOf(rivalBody.children[0]);
  const rivalSkins: Record<string, string> = {
    'porsche-917k': 'livery', 'celica-st205': 'rally', 'ford-gt-2005': 'gulf', 'nsx-na2-s-zero': 'original',
    'ruf-scr-2025': 'gulf', 'starion-gsr-vr': 'race',
    'eclipse-1995': 'brian', 'impreza-wrx': 'han', 'skyline-r32': 'godzilla', 'skyline-r33': 'nismo',
    'civic-ek9': 'spoon', 'uno-mille': 'fiber',
    'bmw-m3-gtr-e46': 'motorsport', 'alpine-vision-gt': 'gulf', 'mercedes-amg-vision-gt': 'red',
    'mclaren-ultimate-vision-gt': 'noir', 'peugeot-l750r-vision-gt': 'heritage',
  };
  const rivalSetup = (car: CarConfig, paint?: string | null, skin = rivalSkins[car.id]): VehicleSetup => {
    if (skin) return { edition: 'original', skin, options: {} };
    return paint && (car.id === 'ferrari-enzo' || car.id === 'lamborghini-veneno') ? { edition: 'sport', options: {} } : FACTORY_SETUP;
  };
  function carModel(car: CarConfig, template: THREE.Group, paint: string | null, setup = FACTORY_SETUP, ready?: THREE.Group): THREE.Group {
    if (!car.procedural) return template.clone(true);
    const model = ready ?? createSourceCar(car, vehicleReflections);
    model.name = carTitle(car);
    model.userData.originalVehicleSurface = true;
    sourceCarOf(model)!.configure(setup, paint);
    const classicHotRod = car.id === 'bone-shaker' || car.id === 'twin-mill';
    model.traverse(part => {
      if (!(part instanceof THREE.Mesh) || isCarBatch(part)) return;
      const materials = Array.isArray(part.material) ? part.material : [part.material];
      if (classicHotRod && !part.geometry.boundingSphere) part.geometry.computeBoundingSphere();
      // The authored fasteners and dashboard details keep their geometry, but do not need a shadow draw.
      part.castShadow = materials.every(material => !material.transparent)
        && (!classicHotRod || (part.geometry.boundingSphere?.radius ?? 0) > .11);
      part.receiveShadow = true;
    });
    // The parts are gathered now, so that the warm-ups meet the batches and not the parts.
    model.updateMatrixWorld(true);
    return model;
  }
  /**
   * R413: the body the garage already built for this car, for a rival: half a second of work and its textures, already
   * done. Never the player's. `returnBody` gives it back when the rival leaves the track.
   */
  function borrowBody(car: CarConfig, template: THREE.Group): THREE.Group | undefined {
    const entry = car.procedural ? preparedCars.get(template) : undefined;
    if (!entry || template === shownTemplate || chassis.children.includes(entry.model)) return undefined;
    preparedCars.delete(template);
    asleep.delete(template);
    sourceCarOf(entry.model)!.renew();
    entry.suspension.reset();
    return entry.model;
  }
  /** A rival's body, back to the garage as new. One the garage has no place for gives everything back. */
  function returnBody(model: THREE.Group): void {
    const source = sourceCarOf(model)!;
    const car = CARS.find(candidate => candidate.id === source.id);
    const template = templates.get(source.id);
    model.removeFromParent();
    if (disposed || !car || !template || preparedCars.has(template)) { disposeResources(source.resources); return; }
    source.renew();
    prepareCar(car, template, model).suspension.reset();
    source.stabilizeWheels();
  }
  function sprungBody(model: THREE.Group, wheels: WheelNode[]): THREE.Group {
    return sourceCarOf(model)?.shell ?? mountSprungBody(model, wheels);
  }
  function carMaterials(model: THREE.Group, car: CarConfig, paint: string, player: boolean) {
    return car.procedural ? { brakes: [], frontLenses: [] } : setModelMaterials(model, car, paint, player);
  }
  function modelShadow(model: THREE.Group): void {
    if (!sourceCarOf(model)) attachShadowProxy(model);
  }
  /**
   * Empty the rival's body: its own materials leave the toon cache, and its shadow proxy (R293), which belongs to it
   * alone, gives its buffers back. R294: the menu rival's proxy used to stay on the GPU after every duel or race.
   */
  function clearRivalBody(): void {
    rivalTilt.add(...rivalTailGlows);
    rivalSuspension = null;
    rivalJolt.reset();
    if (rivalBody.children.length) {
      if (rivalSource()) returnBody(rivalBody.children[0] as THREE.Group);
      else {
        const resources = collectResources(rivalBody);
        for (const material of forgetToon(toonCache, resources.materials)) resources.materials.add(material);
        for (const material of resources.materials) material.dispose();
        disposeShadowProxy(rivalBody);
      }
    }
    rivalBody.clear();
  }
  function ensureRival(): void {
    if (duelRival) return;
    const wanted = garageView.rival?.id ?? (currentCarId === 'trueno-ae86' ? 'skyline-r34' : 'trueno-ae86');
    const car = CARS.find(candidate => candidate.id === wanted) ?? CARS.find(candidate => candidate.id !== currentCarId) ?? CARS[0];
    const paint = garageView.rival?.paint ?? paintOverride.get(car.id) ?? car.color;
    // The RIVAL SELECT (R332) frames the car up close: always its hi-res model, loaded on demand; the bay waits empty
    // meanwhile (never the LOD, unless the hi-res file cannot be loaded at all).
    const demo = garageView.shot === 'rival';
    if ((demo || !lodTemplates.has(car.id)) && !templates.has(car.id) && !hiResMissing.has(car.id) && rivalLoading !== car.id) {
      rivalLoading = car.id;
      void loadHiRes(car).then(() => {
        if (rivalLoading === car.id) rivalLoading = null;
        if (!disposed && !templates.has(car.id)) { hiResMissing.add(car.id); void loadLod(car).catch(console.warn); }
      });
    }
    const template = demo
      ? templates.get(car.id) ?? (hiResMissing.has(car.id) ? lodTemplates.get(car.id) : undefined)
      : lodTemplates.get(car.id) ?? templates.get(car.id);
    rivalWait = demo && !template ? car.id : null;
    if (!template) return;
    if (rivalId === car.id && titleRivalPaint === paint && rivalTemplate === template) return;
    titleRivalPaint = paint;
    rivalId = car.id;
    rivalTemplate = template;
    if (demo) releaseHiRes(new Set([currentCarId, car.id]));
    // The old rival's materials were its own clones: forget them so they can be collected (geometry and
    // textures belong to the LOD template, which stays).
    clearRivalBody();
    const model = carModel(car, template, paint, rivalSetup(car, paint));
    const { brakes, frontLenses } = carMaterials(model, car, paint, false);
    if (!car.procedural) toonify(model, toonCache, toonOptions);
    rivalBody.add(model);
    rivalWheels = findWheels(model);
    modelShadow(model);
    rivalBrakes = brakes.map(material => toonCache.get(material) as THREE.MeshToonMaterial).filter(Boolean);
    rivalFrontLenses = frontLenses.map(material => toonCache.get(material) as THREE.MeshToonMaterial);
    rivalSuspension = new BodySuspension(sprungBody(model, rivalWheels), getHandling(car.id), car.id);
    const size = model.userData.size as THREE.Vector3 | undefined;
    rivalHalfWidth = Math.min(1.05, Math.max(0.75, (size?.x ?? 1.9) / 2 * 0.95));
    placeRivalLamps(car, size, car.procedural ? model : template);
    rivalTrails.reset();
  }

  /** Build the duel rival's model: hi-res when it is loaded (else the LOD), its own materials and brake lamps. */
  function buildDuelRival(): void {
    if (!duelRival) return;
    const car = CARS.find(candidate => candidate.id === duelRival!.id) ?? CARS[0];
    const template = templates.get(car.id) ?? lodTemplates.get(car.id);
    if (!template) return;
    clearRivalBody();
    const model = carModel(car, template, duelRival.paint, rivalSetup(car, duelRival.paint, duelRival.skin), borrowBody(car, template));
    const { brakes, frontLenses } = carMaterials(model, car, duelRival.paint ?? car.color, true);
    const cache = new Map<THREE.Material, THREE.Material>();
    if (!car.procedural) toonify(model, cache, toonOptions);
    rivalBrakes = brakes.map(material => cache.get(material) as THREE.MeshToonMaterial).filter(Boolean);
    rivalFrontLenses = frontLenses.map(material => cache.get(material) as THREE.MeshToonMaterial);
    rivalBody.add(model);
    rivalWheels = findWheels(model);
    rivalSuspension = new BodySuspension(sprungBody(model, rivalWheels), getHandling(car.id), car.id);
    modelShadow(model);
    rivalId = car.id;
    titleRivalPaint = '';
    const size = model.userData.size as THREE.Vector3 | undefined;
    rivalHalfWidth = Math.min(1.05, Math.max(0.75, (size?.x ?? 1.9) / 2 * 0.95));
    placeRivalLamps(car, size, car.procedural ? model : template);
  }

  /** The rival's lamps on its car: tail glows, headlights on the car's own lamps (R253), beams, sirens, wake, exhaust. */
  function placeRivalLamps(car: CarConfig, size: THREE.Vector3 | undefined, template: THREE.Group): void {
    rivalSuspension?.shell.add(...rivalTailGlows);
    const half = car.length / 2;
    const lamp = authoredHeadLamp(car, template);
    rivalHeadGlows.forEach((sprite, index) => sprite.position.set((index ? 1 : -1) * lamp[0], lamp[1], lamp[2] + HEAD_GLOW_AHEAD));
    rivalLampHeight = lamp[1];
    const cool = configureCarOptics(car, template, rivalHeadGlows, rivalTailGlows, rivalHeadlight, rivalExhaust, rivalEffects);
    rivalHeadBeams.setLamps(lamp, half, cool, content.cars[car.id]);
    rivalSirens.set(CAR_SIRENS[car.id] ?? null);
    rivalWake.setShape({ half, halfWidth: rivalHalfWidth, roof: size?.y ?? 1.25 });
  }

  /** Lamp sprites on the rival (tail, head, exhaust), like the player's. */
  const rivalTailGlows = Array.from({ length: LIGHT_TRAILS.maxLamps }, () => lampSprite(LIGHTS.tail, 0.9, rivalTilt, rearGlowTexture));
  const rivalHeadGlows = [-1, 1].map(() => lampSprite(LIGHTS.head, HEAD_GLOW_SIZE, rivalTilt, glowTexture));
  const rivalHeadBeams = createHeadBeams();
  rivalTilt.add(rivalHeadBeams.cones);
  scene.add(rivalHeadBeams.pool);
  const rivalSirens = createSirenLights(glowTexture);
  rivalTilt.add(rivalSirens.lamps);
  rivalShadow.add(rivalSirens.wash);
  const rivalWake = createDraftStreaks();
  rivalGroup.add(rivalWake.mesh);
  /** The rival's lamp height (m), where its spot lamp sits. */
  let rivalLampHeight = 0.62;
  const rivalExhaust = createExhaustFlames(rivalTilt);

  function positionRival(group: THREE.Group, state: GameState, road: RoadSample): void {
    roadPoint(road, state.lateral, group.position);
    group.position.y += .045;
    alignToRoad(group, road, road.heading - state.yawOffset);
  }

  /**
   * R418, R421: a car in the air, and (R410) one nosing into a bend on grip. The node holds the whole car (body, wheels,
   * lamps, flames), so the group, its shadow and its marks stay on the road. The nose follows the path through the air
   * and levels out with the road before the wheels touch it; the rolls turn about the middle of the body.
   */
  const flightPitch = new WeakMap<THREE.Object3D, number>();
  const rollShift = new THREE.Vector3();
  function poseFlight(node: THREE.Object3D, state: GameState, live: boolean, attitude: number, dt: number): void {
    const height = live ? state.airHeight ?? 0 : 0, air = state.air;
    const goal = height > 0 ? clamp(-Math.atan(air.velocity * 3.6 / Math.max(60, state.speed)), -0.16, 0.14) * smoothstepRange(0.05, 0.4, air.flight - air.time) : 0;
    const pitch = THREE.MathUtils.lerp(flightPitch.get(node) ?? 0, goal, 1 - Math.exp(-(height > 0 ? 9 : 14) * dt));
    flightPitch.set(node, pitch);
    node.position.y += height;
    node.position.x = 0;
    node.rotation.x = pitch;
    node.rotation.y = attitude;
    const roll = live ? state.airRoll ?? 0 : 0;
    if (roll) {
      node.rotation.z += roll;
      node.position.x = Math.sin(roll) * FLIP.axis;
      node.position.y += (1 - Math.cos(roll)) * FLIP.axis;
    }
  }

  /**
   * What the front wheels show (R410), as a share of full lock, right-positive. On grip the driver's wheel; in a slide
   * they point where the car is going, against the bend, whatever the player holds: the opposite lock of the reference.
   */
  function shownSteering(steering: number, slip: number, drifting: boolean): number {
    const slide = drifting ? smoothstepRange(0.1, 0.34, Math.abs(slip)) : 0;
    return steering * (1 - slide) + clamp(-Math.sin(slip) * 1.12, -0.82, 0.82) * slide;
  }

  const roadBasis = new THREE.Matrix4();
  const roadUp = new THREE.Vector3(), roadLeft = new THREE.Vector3(), bodyForward = new THREE.Vector3();
  function alignToRoad(group: THREE.Group, road: RoadSample, yaw: number) {
    if (!road.bank) {
      group.rotation.set(-Math.atan2(road.forward.y, Math.hypot(road.forward.x, road.forward.z)), yaw, 0, 'YXZ');
      return;
    }
    roadUp.copy(road.right).setY(Math.tan(road.bank)).cross(road.forward).normalize();
    bodyForward.set(Math.sin(yaw), 0, Math.cos(yaw));
    bodyForward.y = -roadUp.dot(bodyForward) / roadUp.y;
    bodyForward.normalize();
    roadLeft.crossVectors(roadUp, bodyForward);
    group.quaternion.setFromRotationMatrix(roadBasis.makeBasis(roadLeft, roadUp, bodyForward));
  }

  /**
   * The duel rival this frame (R207): pose on the road (or parked nose to nose on the VS screen), body roll and
   * pitch, two wheels, wheels, smoke and fire by its own multiplier, contact sparks, tyre marks, tail light trails, lamps
   * (brakes, headlights, the flash at the start line) and the exhaust flame on a shift.
   */
  function updateDuelRival(frame: RivalView, mode: ViewMode, dt: number, playerDistance: number): void {
    const s = frame.state;
    const versus = mode === 'versus';
    const sample = getRoadSample(s.distance);
    positionRival(rivalGroup, s, sample);
    const yaw = sample.heading - s.yawOffset;
    rivalGroup.visible = true;
    // The arrival at the start line (R212) is driven like the race: smoke, marks, trails and lamps all run.
    const racing = mode === 'race' || mode === 'arrival' || (mode === 'countdown' && s.drifting);
    const live = racing || mode === 'paused' || mode === 'countdown' || versus;
    if (dt > 0 && live) {
      rivalAccel += (clamp((s.speed - rivalPrevSpeed) / dt, -120, 120) - rivalAccel) * (1 - Math.exp(-6 * dt));
    }
    rivalPrevSpeed = s.speed;
    if (live && mode !== 'paused') {
      rivalSuspension?.update(dt, s, sample.heading, sample.forward.y, rivalAccel, surfaceHeight);
      rivalJolt.update(dt);
    }
    else if (!live && mode !== 'result') rivalSuspension?.reset();
    // Revving at the start lights: the body squats and trembles with the revs, as the player's does.
    const revGoal = mode === 'countdown' || mode === 'arrival' || versus ? clamp((s.rpm - LAUNCH.idle) / Math.max(1, s.car.redline - LAUNCH.idle), 0, 1) * (s.speed < 1 ? 1 : 0) : 0;
    if (mode !== 'paused') rivalRev += (revGoal - rivalRev) * (1 - Math.exp(-(revGoal > rivalRev ? 7 : 3.5) * dt));
    const tremble = rivalRev > 1e-3 && mode !== 'paused' ? rivalRev : 0;
    const now = performance.now() / 1000;
    rivalRoll = THREE.MathUtils.lerp(rivalRoll, rivalRev * 0.007, 1 - Math.exp(-8 * dt));
    rivalPitch = THREE.MathUtils.lerp(rivalPitch, -rivalRev * 0.011, 1 - Math.exp(-8 * dt));
    // A perfect start lifts its nose too (R193), pivoting on the rear axle.
    const lift = mode === 'race' ? launchLiftAngle(s.launchLift) : 0;
    const rearAxle = s.car.length / 2 - 0.82;
    rivalBody.rotation.set(
      rivalPitch - lift + rivalJolt.pitch + tremble * (Math.sin(now * 73.7 + 1.9) * 0.6 + Math.sin(now * 119.1) * 0.4) * 0.0026,
      0,
      rivalRoll + rivalJolt.roll + tremble * (Math.sin(now * 61.3) * 0.6 + Math.sin(now * 97.9 + 0.8) * 0.4) * 0.0032,
    );
    rivalBody.position.set(0, rivalJolt.lift + tremble * (Math.sin(now * 83.3 + 0.4) * 0.6 + Math.sin(now * 131.7) * 0.4) * 0.006 + rearAxle * Math.sin(lift), -rearAxle * (1 - Math.cos(lift)));
    const tw = live ? s.twoWheel : null;
    const angle = tw ? bodyAngle(tw) : 0;
    rivalTilt.rotation.z = angle;
    rivalTilt.position.y = rivalHalfWidth * Math.abs(Math.sin(angle));
    poseFlight(rivalTilt, s, live, live && !versus ? rivalSuspension?.attitude ?? 0 : 0, mode === 'paused' ? 0 : dt);
    const leanSide = tw && (isLeaning(tw) || tw.phase === 'exiting') ? tw.side : 0;
    const lean = tw && leanSide ? leanAmount(tw) : 0;
    roadPoint(sample, s.lateral + leanSide * 0.3 * lean, rivalShadow.position);
    rivalShadow.position.y += 0.025;
    rivalShadow.rotation.z = yaw;
    rivalShadow.scale.x = 1 - 0.24 * lean;
    rivalShadow.visible = true;
    rivalSource()?.stabilizeWheels();
    rivalWheelAngle = spinWheels(rivalWheels, rivalWheelAngle, live ? s.speed : 0, shownSteering(s.steering, s.slip, s.drifting), s.drifting, dt);
    rivalForward.set(Math.sin(yaw), 0, Math.cos(yaw));
    rivalRight.set(-Math.cos(yaw), 0, Math.sin(yaw));
    wheelContacts(rivalWheelPoints, rivalWheels, rivalGroup.position, rivalForward, rivalRight, s.car.length, sample);
    if (dt > 0 && live) {
      if (hasRivalPosition && rivalPrevPosition.distanceToSquared(rivalGroup.position) < 400) {
        const k = 1 - Math.exp(-10 * dt);
        rivalVelocity.x += ((rivalGroup.position.x - rivalPrevPosition.x) / dt - rivalVelocity.x) * k;
        rivalVelocity.z += ((rivalGroup.position.z - rivalPrevPosition.z) / dt - rivalVelocity.z) * k;
      } else rivalVelocity.copy(rivalForward).multiplyScalar(s.speed / 3.6);
      rivalPrevPosition.copy(rivalGroup.position);
      hasRivalPosition = true;
    }
    const scrapeSide = s.scrapeSide ?? (Math.sign(s.carScrape?.right ?? s.lateral) || 1);
    const touching = s.scraping || !!s.carScrape;
    if (touching) placeScrape(rivalScrapePoint, s, rivalGroup.position, rivalRight, rivalForward, scrapeSide);
    const effectsFrame: EffectsFrame = {
      active: racing && !(s.airHeight > 0), wheels: rivalWheelPoints, forward: rivalForward, right: rivalRight, velocity: rivalVelocity,
      speedKmh: s.speed, slip: s.slip, drifting: s.drifting, multiplier: s.multiplier, styleRank: -1, throttle: frame.throttle,
      braking: racing && frame.brake > 0.6 && s.speed > 80 && !s.drifting, offRoad: s.offRoad, scraping: s.scraping,
      scrapeSide, scrapePoint: touching ? rivalScrapePoint : undefined, heat: racing, smokeColor, camera,
      // Off the line: its own launch smokes its rear tyres (a wheelspin start, or the chirp of a perfect one). Its
      // arrival (R212): a thick cloud through the braking slide, lighter as it scrubs off the last of the speed.
      wheelspin: mode === 'race' ? s.launchSpin : mode === 'arrival' ? (s.drifting ? 0.7 : frame.brake > 0.5 && s.speed > 12 ? 0.35 : 0) : 0,
      twoWheel: racing && tw && leanSide ? { side: leanSide, lean, scrape: tw.scrape, unsettled: instability(tw) } : undefined,
    };
    if (racing) {
      if (s.drifting && s.multiplier > rivalLastMultiplier) rivalBursts.push({ kind: 'smoke', amount: 6 + s.multiplier * 2 });
      // Its arrival (R212): a puff as the slide starts.
      if (mode === 'arrival' && s.drifting && !rivalArrivalDrift) rivalBursts.push({ kind: 'smoke', amount: 10 });
      rivalArrivalDrift = mode === 'arrival' && s.drifting;
      for (const burst of rivalBursts) {
        if (burst.kind === 'smoke') { rivalEffects.smokeBurst(effectsFrame, burst.amount); continue; }
        if (burst.kind === 'touchdown') { rivalEffects.touchdown(effectsFrame, burst.amount); rivalMarkLevel = Math.max(rivalMarkLevel, 0.55 * burst.amount); continue; }
        if (burst.kind === 'landing') { rivalEffects.twoWheelLanding(effectsFrame, burst.side ?? 1, burst.amount); continue; }
        drawCarImpact(rivalEffects, burst, effectsFrame, s, rivalGroup.position);
      }
    }
    rivalBursts.length = 0;
    rivalLastMultiplier = s.drifting ? s.multiplier : 1;
    rivalEffects.setQuality(baseQuality(quality));
    rivalEffects.update(mode === 'paused' ? 0 : dt, effectsFrame);
    // Tyre marks, as the player's (rear bands in a drift or a lock-up, fainter fronts at big angles).
    const slide = Math.abs(s.slip);
    const laying = racing && !(s.airHeight > 0) && s.speed > 45 && (s.drifting || (frame.brake > 0.6 && s.speed > 80) || slide > 0.18);
    const markTarget = !laying ? 0 : s.drifting ? 0.62 + 0.38 * rivalEffects.levels().build : 0.45;
    rivalMarkLevel += (markTarget - rivalMarkLevel) * (1 - Math.exp(-5 * dt));
    if (s.airHeight > 0) for (let track = 0; track < 4; track++) rivalMarks.end(track);
    else if (rivalMarkLevel > 0.03 && dt > 0) {
      const front = s.drifting && slide > 0.5 ? smoothstepRange(0.5, 0.8, slide) * 0.55 : 0;
      for (let track = 0; track < 4; track++) {
        const share = track < 2 ? 1 : front;
        const up = lean > 0.35 && WHEEL_LAYOUT[track][1] === -leanSide;
        if (share < 0.05 || up) { rivalMarks.end(track); continue; }
        markPoint.copy(rivalWheelPoints[track]);
        markPoint.y = sample.position.y + 0.03;
        rivalMarks.lay(track, markPoint, track < 2 ? 0.34 : 0.26, rivalMarkLevel * share);
      }
    } else if (rivalMarkLevel <= 0.03) for (let track = 0; track < 4; track++) rivalMarks.end(track);
    // Lamps: brakes, headlights at night (and on the VS screen), the flash at the start line, the exhaust on a shift.
    const lamps = Math.max(atmosphereNow.lamps, tunnelAt(s.distance));
    const braking = live && (frame.brake > 0.2 || racing && s.drifting);
    for (const material of rivalBrakes) material.emissiveIntensity = brakeEmission(lamps, braking, content.cars[s.car.id]?.lighting);
    let flash = 0;
    if (flashClock >= 0) {
      flashClock += dt;
      const t = flashClock;
      flash = t < FLASH.on || (t > FLASH.on + FLASH.gap && t < FLASH.on * 2 + FLASH.gap) ? 1 : 0;
      if (t > FLASH.total) flashClock = -1;
    }
    const toCamera = lampPoint.copy(camera.position).sub(rivalGroup.position).setY(0).normalize();
    const frontDot = toCamera.dot(rivalForward);
    const facing = THREE.MathUtils.smoothstep(frontDot, 0.15, 0.6);
    lightRear(rivalTailGlows, lamps, braking, frontDot);
    const procedural = rivalSource();
    procedural?.update(mode === 'paused' ? 0 : dt, lamps > .1 || versus || flash > 0, braking, s.speed, shownSteering(s.steering, s.slip, s.drifting), s.rpm, frame.throttle);
    const open = movingHeadlamps(s.car, procedural?.model, rivalHeadGlows);
    if (procedural && PROCEDURAL_OPTICS[s.car.id]?.popup) {
      rivalHeadBeams.setLamps(rivalHeadGlows[1].position.toArray(), s.car.length / 2, hasCoolHeadlamps(s.car));
      rivalLampHeight = rivalHeadGlows[1].position.y;
    }
    const beams = procedural ? Number(procedural.lampsOn() && open) : Math.max(headlightLevel(lamps, versus), flash);
    for (const lens of rivalFrontLenses) lens.emissiveIntensity = beams * 1.45;
    for (const sprite of rivalHeadGlows) {
      sprite.material.opacity = Math.max(beams * facing * 0.85, flash * 0.95);
    }
    rivalHeadlight.position.copy(rivalGroup.position).addScaledVector(rivalForward, s.car.length / 2 + 0.2);
    rivalHeadlight.position.y += rivalLampHeight;
    rivalHeadBeams.update(Math.max(beams, flash) * (1 - smoothstepRange(0.2, 1.6, live ? s.airHeight : 0)), camera, poseBeams(rivalBeamPose, rivalGroup, s.distance, s.lateral, sample.heading));
    rivalSirens.update(now, lamps, true);
    rivalWake.update(mode === 'paused' ? 0 : dt, racing ? s.draft ?? 0 : 0, s.speed, camera);
    rivalHeadlight.target.position.copy(rivalGroup.position).addScaledVector(rivalForward, s.car.length / 2 + 26);
    rivalHeadlight.intensity = LIGHTS.headlightIntensity * (beams + flash * 1.6) * (rivalHeadlight.userData.lampGain ?? 1);
    if (racing) rivalExhaust.update(dt, s.speed > 50 ? s.shiftCut : 0, frame.throttle, s.rpm / s.car.redline);
    else if (mode !== 'paused') rivalExhaust.reset();
    if (racing || mode === 'paused') {
      rivalTrails.update(mode === 'paused' ? 0 : dt, {
        lamps: trailPoints(rivalTailGlows, rivalTrailLamps), camera, speedKmh: s.speed, maxSpeedKmh: s.car.maxSpeed, throttle: frame.throttle, accel: rivalAccel / 3.6,
        nitro: smoothstepRange(0, 0.3, s.shiftBoost), pulling: s.collisionCooldown <= 0, drifting: s.drifting,
        braking, cornering: Math.max(Math.abs(s.steering) * .7, Math.abs(sample.curvature) * (s.speed / 3.6) ** 2 / 18),
      });
    } else rivalTrails.update(dt, null);
    updateAirTrails(rivalAirTrails, rivalAirPoints, rivalWheels, racing ? s : null, mode === 'paused' ? 0 : dt);
  }

  /** No duel rival this frame: lamps, beam, marks and trails go dark (the title battle may still use the car). */
  function hideDuelRival(dt: number): void {
    rivalHeadlight.intensity = 0;
    rivalHeadBeams.update(0, camera, null);
    rivalSirens.update(0, 0, false);
    rivalWake.update(1, 0, 0, camera);
    for (const sprite of rivalTailGlows) sprite.material.opacity = 0;
    for (const sprite of rivalHeadGlows) sprite.material.opacity = 0;
    for (const lens of rivalFrontLenses) lens.emissiveIntensity = 0;
    rivalExhaust.reset();
    rivalTrails.update(dt, null);
    if (rivalMarkLevel > 0) { for (let track = 0; track < 4; track++) rivalMarks.end(track); rivalMarkLevel = 0; }
    hasRivalPosition = false;
  }

  /**
   * The RIVAL SELECT (R270, parked since R332): the rival's car with its lamps on, parked in the bay. Head glows facing
   * the lens, the beams, its spot lamp and the tail glows; no tail light streaks (it stands still).
   */
  function lightMenuRival(rival: DrivePose): void {
    const car = CARS.find(candidate => candidate.id === rivalId) ?? CARS[0];
    const sample = getRoadSample(rival.distance);
    const lamps = RIVAL_PARKED_LAMPS;
    const front = garageView.rival?.headlights === false ? 0 : lamps;
    for (const material of rivalBrakes) material.emissiveIntensity = brakeEmission(lamps, false, content.cars[car.id]?.lighting);
    for (const lens of rivalFrontLenses) lens.emissiveIntensity = front * 1.45;
    const toCamera = lampPoint.copy(camera.position).sub(rivalGroup.position).setY(0).normalize();
    const facing = THREE.MathUtils.smoothstep(toCamera.dot(rivalForward), 0.15, 0.6);
    lightRear(rivalTailGlows, lamps, false, toCamera.dot(rivalForward));
    for (const sprite of rivalHeadGlows) {
      sprite.material.opacity = front * facing * 0.85 * PARKING.heads;
    }
    rivalHeadlight.position.copy(rivalGroup.position).addScaledVector(rivalForward, car.length / 2 + 0.2);
    rivalHeadlight.position.y += rivalLampHeight;
    rivalHeadlight.target.position.copy(rivalGroup.position).addScaledVector(rivalForward, car.length / 2 + 26);
    rivalHeadlight.intensity = LIGHTS.headlightIntensity * front * (rivalHeadlight.userData.lampGain ?? 1);
    rivalHeadBeams.update(front, camera, poseBeams(rivalBeamPose, rivalGroup, rival.distance, rival.lateral, sample.heading));
    rivalSirens.update(performance.now() / 1000, lamps, true);
    rivalWake.update(1, 0, 0, camera);
    rivalExhaust.reset();
  }

  /** RIVAL SELECT (R332): the parked rival's front wheels, turned toward the lens (share of full lock). */
  const PARKED_STEER = 0.42;
  /** Scripted menu drive: null when the car is parked (title beauty shot, course preview). */
  function menuMotion(dt: number): MenuDrive | null {
    if (garageView.shot === 'turntable') {
      // Car select garage (R311): parked in the middle of the platform, turning slowly (about 20 s a turn). The
      // spot is on the longest straight, where the maker select's run streams the world in already.
      turntableSpin = garageView.paint || garageView.inspect ? 0 : (turntableSpin + TURNTABLE.speed * dt) % (Math.PI * 2);
      const run = findStraight();
      return { distance: run.start + Math.min(80, run.length / 2), lateral: 0, slip: -turntableSpin, steering: 0, speed: 0, drifting: false, rival: null };
    }
    if (garageView.shot === 'showroom') {
      const run = findStraight();
      // Fresh launch when the showroom opens; a car change keeps the run going (only the model swaps), or the
      // whole scene would jump back to the start of the straight under the old car for a frame.
      if (!runCar) { runDistance = 0; runSpeed = RUN.launch; runFadeIn = 1; }
      runCar = currentCarId;
      runSpeed = Math.min(RUN.top, runSpeed + RUN.accel * (1 - runSpeed / RUN.top) * dt);
      runDistance += runSpeed * dt;
      // End of the straight: launch again from its start, behind a quick dip to black instead of a hard cut.
      if (runDistance > run.length) { runDistance = 0; runSpeed = RUN.launch; runFadeIn = 0; cameraInitialized = false; }
      runFadeIn = Math.min(1, runFadeIn + dt / RUN.fade);
      runFade = Math.min(runFadeIn, Math.min(1, (run.length - runDistance) / Math.max(1, runSpeed) / RUN.fade));
      // Maker select: no car, the entrance waits armed. Car select: the car closes in on the framing point.
      let closing = 0;
      if (garageView.hideCar) { entryClock = 0; runEntry = RUN_ENTRY.behind; }
      else if (entryClock >= 0) {
        entryClock += dt;
        const s = Math.min(1, entryClock / RUN_ENTRY.time);
        runEntry = RUN_ENTRY.behind * (1 - s * s * (3 - 2 * s));
        closing = RUN_ENTRY.behind * 6 * s * (1 - s) / RUN_ENTRY.time;
        if (s >= 1) { entryClock = -1; runEntry = 0; }
      } else runEntry = 0;
      return { distance: run.start + runDistance - runEntry, lateral: menuLane(), slip: 0, steering: 0, speed: runSpeed + closing, drifting: false, rival: null };
    }
    if (garageView.shot === 'scenery') {
      // No cars: an invisible point glides down the road and the camera rides with it.
      sceneryClock += dt;
      let distance = garageView.distance + sceneryClock * SCENERY_SPEED;
      if (distance > TOTAL_DISTANCE - 300) { sceneryClock = 0; distance = garageView.distance; cameraInitialized = false; }
      return { distance, lateral: 0, slip: 0, steering: 0, speed: SCENERY_SPEED, drifting: false, rival: null };
    }
    if (garageView.shot === 'rival') {
      // RIVAL SELECT (R332): the rival's car parked in its bay, still, the front wheels turned a little toward the lens
      // like a photo car; nobody on show while its hi-res model is still loading. The bay stands on the longest
      // straight (the car select's spot), the player's hidden car on the same point.
      ensureRival();
      const run = findStraight();
      const distance = run.start + Math.min(80, run.length / 2);
      const rival: DrivePose | null = rivalWait === null && rivalId ? { distance, lateral: 0, slip: 0, steering: PARKED_STEER, speed: 0, drifting: false, lean: 0 } : null;
      return { distance, lateral: 0, slip: 0, steering: 0, speed: 0, drifting: false, rival };
    }
    if (garageView.shot === 'battle') {
      ensureRival();
      battleClock += dt;
      let lead = garageView.distance + BATTLE.gap + battleClock * BATTLE.speed;
      if (lead > TOTAL_DISTANCE - 300) { battleClock = 0; lead = garageView.distance + BATTLE.gap; cameraInitialized = false; }
      // Feint drifts swinging side to side (manji); the chaser follows the leader's line BATTLE.gap behind.
      const omega = (Math.PI * 2) / BATTLE.period;
      const at = (t: number, distance: number): DrivePose => ({
        distance, slip: BATTLE.angle * Math.sin(omega * t), lateral: -BATTLE.sway * Math.cos(omega * t), steering: -0.55 * Math.sin(omega * t),
      });
      const chaser = at(battleClock - BATTLE.gap / BATTLE.speed, lead - BATTLE.gap);
      return { ...chaser, speed: BATTLE.speed, drifting: true, rival: rivalId ? at(battleClock, lead) : null };
    }
    return null;
  }

  /** Rival car: pose on the road, wheels and its own smoke (fades out when the battle is off screen). */
  function updateRival(rival: DrivePose | null, dt: number): void {
    rivalGroup.visible = rivalShadow.visible = !!rival;
    if (rival) {
      const sample = getRoadSample(rival.distance);
      roadPoint(sample, rival.lateral, rivalGroup.position);
      rivalGroup.position.y += 0.045;
      const yaw = sample.heading - rival.slip;
      alignToRoad(rivalGroup, sample, yaw);
      roadPoint(sample, rival.lateral, rivalShadow.position);
      rivalShadow.position.y += 0.025;
      rivalShadow.rotation.z = yaw;
      rivalWheelAngle = spinWheels(rivalWheels, rivalWheelAngle, (rival.speed ?? BATTLE.speed) * 3.6, rival.steering, rival.drifting ?? true, dt);
      rivalForward.set(Math.sin(yaw), 0, Math.cos(yaw));
      rivalRight.set(-Math.cos(yaw), 0, Math.sin(yaw));
      rivalVelocity.set(Math.sin(sample.heading), 0, Math.cos(sample.heading)).multiplyScalar(rival.speed ?? BATTLE.speed);
      const car = CARS.find(candidate => candidate.id === rivalId) ?? CARS[0];
      wheelContacts(rivalWheelPoints, rivalWheels, rivalGroup.position, rivalForward, rivalRight, car.length, sample);
    }
    // Two wheels in the RIVAL SELECT demo (R264): the body rolls onto one side like the duel rival's.
    const lean = rival?.lean ?? 0;
    const roll = lean * TWO_WHEEL.angle;
    rivalTilt.rotation.z = roll;
    rivalTilt.position.y = rivalHalfWidth * Math.abs(Math.sin(roll));
    rivalBody.rotation.set(0, 0, 0);
    rivalShadow.scale.x = 1 - 0.24 * Math.abs(lean);
    const drifting = !!rival && (rival.drifting ?? true);
    rivalEffects.setQuality(baseQuality(quality));
    rivalEffects.update(dt, {
      active: !!rival, wheels: rivalWheelPoints, forward: rivalForward, right: rivalRight, velocity: rivalVelocity,
      speedKmh: (rival?.speed ?? BATTLE.speed) * 3.6, slip: rival?.slip ?? 0, drifting, multiplier: drifting ? 2 : 0, styleRank: -1, throttle: 1,
      braking: false, offRoad: false, scraping: false, scrapeSide: 1, smokeColor, camera,
      twoWheel: Math.abs(lean) > 0.05 ? { side: lean > 0 ? 1 : -1, lean: Math.abs(lean), scrape: 0, unsettled: 0 } : undefined,
    });
  }

  /** Chosen paint per car, and the player's paint materials (recoloured in place on a change). */
  const paintOverride = new Map<string, string>();
  let paintMaterials: THREE.MeshToonMaterial[] = [];
  /**
   * The player's model per template, built once (clone + paint + toon) and reused on every return to that car:
   * a car change in the garage is then a swap of ready meshes, not a rebuild, and the material caches stop growing.
   */
  interface PreparedCar {
    model: THREE.Group;
    suspension: BodySuspension;
    brakes: THREE.MeshToonMaterial[];
    frontLenses: THREE.MeshToonMaterial[];
    paints: THREE.MeshToonMaterial[];
    wheels: WheelNode[];
  }
  const preparedCars = new Map<THREE.Object3D, PreparedCar>();
  /** R413: built, with nothing on the graphics card (sleepCar). The next draw sends it back. */
  const asleep = new WeakSet<THREE.Object3D>();
  function prepareCar(car: CarConfig, template: THREE.Group, ready?: THREE.Group): PreparedCar {
    let entry = preparedCars.get(template);
    if (entry) return entry;
    const setup = vehicleSetups.get(car.id);
    const model = ready ?? carModel(car, template, car.procedural ? null : car.color, setup);
    const { brakes, frontLenses } = carMaterials(model, car, car.color, true);
    const cache = new Map<THREE.Material, THREE.Material>();
    if (!car.procedural) toonify(model, cache, toonOptions);
    const paints: THREE.MeshToonMaterial[] = [];
    const paintName = paintMaterialOf(car);
    model.traverse(part => {
      if (!(part instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
        if (!car.fixedPaint && (material.name === paintName || material.name === POP_UP_COVER)
          && material instanceof THREE.MeshToonMaterial && !paints.includes(material)) paints.push(material);
      }
    });
    // Wheels measured once, at rest (a spun wheel's bounding box reads a larger radius).
    const wheels = findWheels(model);
    const suspension = new BodySuspension(sprungBody(model, wheels), getHandling(car.id), car.id);
    entry = {
      model, suspension, paints, wheels,
      brakes: brakes.map(material => cache.get(material) as THREE.MeshToonMaterial),
      frontLenses: frontLenses.map(material => cache.get(material) as THREE.MeshToonMaterial),
    };
    // R293: the car's shadow in one or two draw calls (src/render/shadowProxy.ts), after the wheels are found.
    modelShadow(model);
    preparedCars.set(template, entry);
    return entry;
  }
  /**
   * Background GPU warm-up for the cars next to the one on show: build the model, compile its shaders (one mesh
   * per frame) and upload its textures (one per frame), so the first visit to a car is a swap, not a stall.
   * Runs only in the garage, and holds off for a moment after each swap so the swap frame stays light.
   */
  const warmTasks: (() => void)[] = [];
  const warmedCars = new WeakSet<THREE.Object3D>();
  const warmedMaterials = new WeakSet<THREE.Material>();
  const warmedTextures = new WeakSet<THREE.Texture>();
  const WARM_HOLD_MS = 500;
  const WARM_BUDGET_MS = 3;
  let warmHoldUntil = 0;
  /** Stand-in for the post chain's scene buffer while compiling (only its being a render target matters). */
  const warmTarget = new THREE.WebGLRenderTarget(1, 1);
  let warmingRace = false;
  /**
   * R293: use every shader program of the race scene once, shadow pass included, under the loading screen. A
   * program's first use reads its link status and uniforms back from the GPU process, which waits for everything
   * queued before it: mid-race that was an 80–280 ms frame each time something was drawn for the first time (the
   * first car of a traffic model in range, its first shadow). compileAsync only builds the programs; this draws the
   * whole scene once into the 1×1 stand-in with everything shown and nothing culled, then puts it all back.
   */
  /**
   * R293: three.js (r182) binds the shadow maps to the first texture units before each lit draw, then uploads the
   * material's uniforms, where the same shadow-map sampler has no update flag and is set again on a new unit: two
   * uniform calls and an extra texture bind at every material change, ~170 WebGL calls a frame for nothing (the
   * first binding is the one the shader keeps reading). Marking the sampler as never needing that second upload
   * leaves the first. Mark the current materials after warming the race programs under the loading screen.
   */
  /** The uniform sets already marked (a material that gets a new program gets a new set). */
  const quietUniforms = new WeakSet<object>();
  let watchClock = 0;
  function quietShadowSamplers(): void {
    scene.traverse(object => {
      const material = (object as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!material) return;
      for (const entry of Array.isArray(material) ? material : [material]) {
        const uniforms = (renderer.properties.get(entry) as { uniforms?: Record<string, THREE.IUniform & { needsUpdate?: boolean }> }).uniforms;
        if (!uniforms || quietUniforms.has(uniforms)) continue;
        for (const name of ['directionalShadowMap', 'spotShadowMap', 'pointShadowMap']) {
          if (uniforms[name] && uniforms[name].needsUpdate === undefined) uniforms[name].needsUpdate = false;
        }
        quietUniforms.add(uniforms);
      }
    });
  }
  /** debugFirstUse's notes (null until it is first called). */
  let firstUse: { pass: string; name: string; parents: string; material: string; instanced: boolean }[] | null = null;
  const watched = new WeakSet<THREE.Object3D>();
  /** Debug: wraps every mesh not watched yet, noting a draw that had to build its program (first use or a change). */
  function watchFirstUse(): void {
    const noted = firstUse;
    if (!noted) return;
    // A new program in renderer.info.programs during this draw: it was compiled for it.
    const program = (_material: THREE.Material) => renderer.info.programs?.length ?? 0;
    const describe = (object: THREE.Object3D) => { const names: string[] = []; for (let node = object.parent; node && names.length < 4; node = node.parent) names.push(node.name || node.type); return names.join(' < '); };
    const about = (mesh: THREE.Mesh, material: THREE.Material) => `${material.type} ${material.name} side ${material.side} alphaTest ${material.alphaTest} map ${!!(material as THREE.MeshStandardMaterial).map}`;
    scene.traverse(object => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || watched.has(mesh)) return;
      watched.add(mesh);
      const instanced = (mesh as THREE.InstancedMesh).isInstancedMesh === true;
      let before: unknown = null;
      let beforeShadow: unknown = null;
      const render = mesh.onBeforeRender, afterRender = mesh.onAfterRender;
      const shadow = mesh.onBeforeShadow, afterShadow = mesh.onAfterShadow;
      mesh.onBeforeRender = function (r, sc, c, g, material, group) { before = program(material); render.call(this, r, sc, c, g, material, group); };
      mesh.onAfterRender = function (r, sc, c, g, material, group) {
        if (program(material) !== before) noted.push({ pass: 'main', name: mesh.name || mesh.type, parents: describe(mesh), material: about(mesh, material), instanced });
        afterRender.call(this, r, sc, c, g, material, group);
      };
      mesh.onBeforeShadow = function (r, o, c, sc, g, depth, group) { beforeShadow = program(depth); shadow.call(this, r, o, c, sc, g, depth, group); };
      mesh.onAfterShadow = function (r, o, c, sc, g, depth, group) {
        if (program(depth) !== beforeShadow) noted.push({ pass: 'shadow', name: mesh.name || mesh.type, parents: describe(mesh), material: about(mesh, mesh.material as THREE.Material) + ` depth ${depth.uuid.slice(0, 4)}`, instanced });
        afterShadow.call(this, r, o, c, sc, g, depth, group);
      };
    });
  }
  function raceRenderTargets(): (THREE.WebGLRenderTarget | null)[] {
    // Low draws to the canvas until the speed lens turns on, then uses the linear scene variant.
    return !post ? [null] : quality === 'low' ? [null, warmTarget] : [warmTarget];
  }
  async function primePrograms(): Promise<void> {
    const shown: [THREE.Object3D, boolean][] = [];
    const culled: [THREE.Object3D, boolean][] = [];
    const off: THREE.Material[] = [];
    const instances: [THREE.InstancedMesh, number, THREE.Sphere | null][] = [];
    const show = (object: THREE.Object3D | null) => {
      for (let node = object; node; node = node.parent) if (!node.visible) { shown.push([node, false]); node.visible = true; }
    };
    const lit = new Set<THREE.Object3D>();
    scene.traverseVisible(object => { if (object instanceof THREE.Light) lit.add(object); });
    scene.traverse(object => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite || object instanceof THREE.Line)) return;
      show(object);
      showMaterials(object, off);
      // A single instance uploads the entire backing buffer and exercises the same shader and VAO.
      if (object instanceof THREE.InstancedMesh && object.instanceMatrix.count > 0) {
        // Three also uses the sphere for sorting. Cache the complete batch's bounds before narrowing the draw.
        if (object.count > 0 && object.boundingSphere === null) object.computeBoundingSphere();
        instances.push([object, object.count, object.boundingSphere]);
        object.count = 1;
      }
      if (object.frustumCulled) { culled.push([object, true]); object.frustumCulled = false; }
    });
    // The lights stay as they are: a light under a group just shown would change the light count of every program
    // (the race's own programs would then still be first used in the race).
    scene.traverseVisible(object => { if (object instanceof THREE.Light && !lit.has(object)) { shown.push([object, true]); object.visible = false; } });
    // The traffic's parts cast shadows only with a car near the shadow camera (drawTraffic): all of them now.
    const casting = trafficBatches.map(batch => batch.mesh.castShadow);
    for (const batch of trafficBatches) batch.mesh.castShadow = true;
    // R293: the shadow pass draws the parts with one shared depth material, and three picks that material's program
    // again only when something forces it (an instanced part after a plain one…), for whichever part is drawn then.
    // A race then meets combinations this one pass in scene order never did (a textured traffic part right after a
    // plain one): a shader compiled mid-race, a frame of 70 ms or more. Here every part asks for its own program.
    const ownShadowHook = new Map<THREE.Object3D, THREE.Object3D['onBeforeShadow'] | null>();
    scene.traverse(object => {
      if (!(object as THREE.Mesh).isMesh) return;
      const hook = object.onBeforeShadow;
      ownShadowHook.set(object, Object.prototype.hasOwnProperty.call(object, 'onBeforeShadow') ? hook : null);
      object.onBeforeShadow = function (r, o, c, shadowCamera, geometry, depthMaterial, group) {
        depthMaterial.needsUpdate = true;
        hook.call(this, r, o, c, shadowCamera, geometry, depthMaterial, group);
      };
    });
    const target = renderer.getRenderTarget();
    const autoUpdate = renderer.shadowMap.autoUpdate;
    const scissor = renderer.getScissor(new THREE.Vector4());
    const scissorEnabled = renderer.getScissorTest();
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    try {
      for (const destination of raceRenderTargets()) {
        renderer.setRenderTarget(destination);
        if (destination === null) {
          renderer.setScissor(0, 0, 1, 1);
          renderer.setScissorTest(true);
        }
        await sceneryLighting.warmVariants(() => renderer.render(scene, camera));
      }
      if (post && quality !== 'low') post.primeAir(air);
      // The speed lines' overlay is drawn on the canvas itself (no streak yet: its program is used, nothing drawn).
      if (overlay) {
        renderer.setRenderTarget(null);
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.render(overlay.scene, overlay.camera);
        renderer.autoClear = autoClear;
      }
    } finally {
      renderer.setRenderTarget(target);
      renderer.setScissor(scissor);
      renderer.setScissorTest(scissorEnabled);
      renderer.shadowMap.autoUpdate = autoUpdate;
      renderer.shadowMap.needsUpdate = true;
      for (const [object, hook] of ownShadowHook) {
        if (hook) object.onBeforeShadow = hook;
        else delete (object as Partial<Pick<THREE.Object3D, 'onBeforeShadow'>>).onBeforeShadow;
      }
      for (const [object, visible] of shown) object.visible = visible;
      for (const material of off) material.visible = false;
      for (const [object, frustumCulled] of culled) object.frustumCulled = frustumCulled;
      for (const [object, count, bounds] of instances) {
        object.count = count;
        object.boundingSphere = bounds;
      }
      trafficBatches.forEach((batch, index) => { batch.mesh.castShadow = casting[index]; });
    }
  }
  /** One flat draw into the 1×1 target uploads a mesh's vertex buffers (shared with the real mesh). */
  const warmScene = new THREE.Scene();
  warmScene.overrideMaterial = new THREE.MeshBasicMaterial();
  const warmProxy = new THREE.Mesh();
  warmProxy.frustumCulled = false;
  const warmSun = new THREE.DirectionalLight(0xffffff, 1);
  warmSun.castShadow = true;
  warmSun.shadow.mapSize.set(16, 16);
  warmScene.add(warmProxy, warmSun);
  function compileWarm(mesh: THREE.Mesh, alive: () => boolean): void {
    const known = new Set(renderer.info.programs ?? []);
    // Compile the variant the frame will use: the post chain draws the scene into a linear buffer (no tone
    // mapping), a different program from drawing straight to the screen.
    const previousTarget = renderer.getRenderTarget();
    if (post && quality !== 'low') renderer.setRenderTarget(warmTarget);
    try { renderer.compile(mesh, camera, scene); } catch { /* compiled on first draw instead */ }
    renderer.setRenderTarget(previousTarget);
    // A new program's first use reads back its uniforms (a burst of synchronous GL queries): do it a few frames
    // later, once the driver has linked it, instead of on the swap frame.
    for (const program of renderer.info.programs ?? []) {
      if (known.has(program)) continue;
      const linked = program as THREE.WebGLProgram & { isReady?: () => boolean };
      const firstUse = (): void => { if (linked.isReady?.() ?? true) linked.getUniforms(); else warmTasks.push(firstUse); };
      warmTasks.push(firstUse);
    }
    warmTasks.push(() => {
      if (!alive()) return;
      warmProxy.geometry = mesh.geometry;
      warmProxy.material = mesh.material;
      warmProxy.castShadow = true;
      // The warm scene's own tiny shadow light also compiles the part's depth variant (alpha-tested parts get one).
      const target = renderer.getRenderTarget();
      renderer.setRenderTarget(warmTarget);
      renderer.render(warmScene, camera);
      renderer.setRenderTarget(target);
      warmProxy.geometry = emptyGeometry;
      warmProxy.material = warmScene.overrideMaterial as THREE.Material;
    });
  }
  const emptyGeometry = new THREE.BufferGeometry();

  /** R411: true while a frame only places the studio and its lights. */
  let posing = false;
  const isDrawn = (object: THREE.Object3D) => object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite || object instanceof THREE.Line;
  /**
   * Ask for the programs of these objects as the garage draws them, all at once: the driver links them in parallel.
   * Drawn without this, each one is waited for in turn (about half a second on a machine that never compiled it).
   */
  function requestPrograms(objects: THREE.Object3D[]): void {
    const batch = { traverse(visit: (object: THREE.Object3D) => void) { objects.forEach(visit); }, traverseVisible() {} } as unknown as THREE.Object3D;
    const target = renderer.getRenderTarget();
    // The garage always goes through the post chain when there is one: a linear target, no tone mapping.
    if (post) renderer.setRenderTarget(warmTarget);
    try {
      renderer.compile(batch, camera, scene);
      renderer.setRenderTarget(warmTarget);
      const casters = shadowCasters(objects);
      renderer.compile({ traverse(visit: (object: THREE.Object3D) => void) { casters.forEach(visit); }, traverseVisible() {} } as unknown as THREE.Object3D, camera, scene);
    }
    catch (error) { console.warn('Garage programs left for the first draw', error); }
    finally { renderer.setRenderTarget(target); }
  }
  /**
   * The shadow pass picks its programs while it draws, and a part cut by a texture (a grille) has one of its own: the
   * page then waited for the driver with everything frozen (31 s were measured). Stand-ins ask for them beforehand; kept,
   * because three drops a program nobody holds.
   */
  const shadowStandIns = new Map<string, THREE.MeshDepthMaterial>();
  function shadowCasters(objects: THREE.Object3D[]): THREE.Object3D[] {
    const casters: THREE.Object3D[] = [];
    for (const object of objects) {
      if (!(object instanceof THREE.Mesh) || !object.castShadow) continue;
      if (object.customDepthMaterial) { casters.push(Object.create(object, { material: { value: object.customDepthMaterial } })); continue; }
      for (const material of (Array.isArray(object.material) ? object.material : [object.material]) as THREE.MeshStandardMaterial[]) {
        const cut = cutByTexture(material), side = shadowSideOf(material);
        const key = [side, object instanceof THREE.InstancedMesh, cut && !!material.map && material.map.channel, cut && !!material.alphaMap && material.alphaMap.channel, cut && material.alphaToCoverage].join();
        if (shadowStandIns.has(key)) continue;
        const depth = new THREE.MeshDepthMaterial(cut ? { side, map: material.map, alphaMap: material.alphaMap, alphaTest: material.alphaToCoverage ? .5 : material.alphaTest } : { side });
        shadowStandIns.set(key, depth);
        casters.push(Object.create(object, { material: { value: depth } }));
      }
    }
    return casters;
  }
  const wait = (ms = 0) => new Promise<void>(resolve => setTimeout(resolve, ms));
  /** Until the graphics card has done everything asked so far, without holding the page. */
  async function cardIdle(): Promise<void> {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return;
    try {
      gl.flush();
      while (!disposed && !gl.isContextLost() && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await wait(4);
    } finally { gl.deleteSync(fence); }
  }
  /**
   * Until the driver has every program asked for. Asking one for its result earlier waits for the whole queue in front
   * of it, with the page frozen (R412: up to 27 s for a shader of ten lines).
   */
  async function programsLinked(stopped = () => disposed, onReady?: (share: number) => void): Promise<void> {
    while (!stopped()) {
      const programs = renderer.info.programs ?? [];
      const waiting = programs.filter(program => !linked(program)).length;
      onReady?.(1 - waiting / Math.max(1, programs.length));
      if (!waiting) return;
      await wait(30);
    }
  }
  /** R412: true while the frame drawn is a rehearsal (the sun's flare is drawn whatever the camera sees). */
  let rehearsing = false;
  const linked = (program: THREE.WebGLProgram) => (program as THREE.WebGLProgram & { isReady?: () => boolean }).isReady?.() ?? true;
  /** Draw the garage once with this car on the turntable into the 1×1 stand-in: buffers, textures and shadow variants. */
  /** R412: a part's materials may be switched off instead of the part (a brake lamp's glow). On, and noted in `off`. */
  function showMaterials(part: THREE.Object3D, off: THREE.Material[]): void {
    const { material } = part as THREE.Mesh;
    for (const one of Array.isArray(material) ? material : material ? [material] : []) if (!one.visible) { off.push(one); one.visible = true; }
  }
  function drawOnce(model: THREE.Object3D): void {
    const shown = [...chassis.children];
    const visible = chassis.visible;
    const culled: THREE.Object3D[] = [];
    const target = renderer.getRenderTarget();
    chassis.remove(...shown);
    chassis.add(model);
    chassis.visible = true;
    // R412: the brake lamps and whatever else waits its turn too. No light: their number is part of every program.
    const lit = new Set<THREE.Object3D>();
    const dark: THREE.Object3D[] = [];
    const hidden: THREE.Object3D[] = [];
    const off: THREE.Material[] = [];
    model.traverseVisible(part => { if (part instanceof THREE.Light) lit.add(part); });
    model.traverse(part => {
      showMaterials(part, off);
      if (part.frustumCulled) { culled.push(part); part.frustumCulled = false; }
      if (part instanceof THREE.Light) { if (part.visible && !lit.has(part)) { dark.push(part); part.visible = false; } }
      else if (!part.visible) { hidden.push(part); part.visible = true; }
    });
    try {
      renderer.setRenderTarget(warmTarget);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(target);
      for (const part of hidden) part.visible = false;
      for (const material of off) material.visible = false;
      for (const part of dark) part.visible = true;
      for (const part of culled) part.frustumCulled = true;
      chassis.remove(model);
      if (shown.length) chassis.add(...shown);
      chassis.visible = visible;
    }
  }
  async function prepareGarage(ids: readonly string[], { frame, onProgress: report, quiet }: GaragePreparation): Promise<void> {
    const run = garageRun;
    const stopped = () => disposed || run !== garageRun;
    const smooth = !!quiet;
    const calm = async () => { while (quiet && !stopped() && !quiet()) await wait(150); };
    // Timers, not frames: a tab in the background gets no frames, and the cars are ready when it comes back.
    const rest = wait;
    const cars = ids.flatMap(id => CARS.find(car => car.id === id) ?? []);
    for (const car of cars) garageFleet.add(car.id);
    // Loading, building, programs and drawing, as shares of the bar.
    let loaded = 0, built = 0, ready = 0, drawn = 0;
    const tell = () => report?.((loaded * .1 + built * .2 + drawn * .15) / Math.max(1, cars.length) + ready * .55, drawn);

    // The studio's lights and camera first: a program depends on how many lights there are.
    const view = garageView;
    garageView = { ...view, shot: 'turntable', paint: null, configuring: true, inspect: false, clearFrame: false, hideCar: true };
    posing = true;
    try { frame(); }
    finally { posing = false; garageView = view; cameraInitialized = false; }
    const stage: THREE.Object3D[] = [];
    scene.traverseVisible(object => { if (isDrawn(object)) stage.push(object); });
    requestPrograms(stage);

    const models: { car: CarConfig; template: THREE.Group; model: THREE.Group }[] = [];
    await Promise.all(cars.map(car => loadHiRes(car).catch(error => console.warn(`Garage car ${car.id} unavailable`, error)).finally(() => { loaded++; tell(); })));
    for (const car of cars) {
      if (!templates.has(car.id) || !preparedCars.has(templates.get(car.id)!)) await calm();
      if (stopped()) return;
      const template = templates.get(car.id);
      if (template) {
        const { model } = prepareCar(car, template);
        sourceCarOf(model)?.configure(vehicleSetups.get(car.id), paintOverride.get(car.id) ?? null);
        model.updateMatrixWorld(true);
        trimCar(model);
        const parts: THREE.Object3D[] = [];
        model.traverse(part => { if (isDrawn(part) && !isFolded(part)) parts.push(part); });
        requestPrograms(parts);
        models.push({ car, template, model });
      }
      built++;
      tell();
      await rest(smooth ? 60 : 0);
      // In the background, one car's programs at a time: a race can start without a queue in front of its own.
      if (smooth) await programsLinked(stopped);
    }
    await programsLinked(stopped, share => { ready = share; tell(); });
    for (const { car, template, model } of models) {
      if (!warmedCars.has(template)) await calm();
      if (stopped()) return;
      asleep.delete(template);
      if (smooth) {
        const textures = new Set<THREE.Texture>();
        for (const texture of collectResources(model).textures) if (!warmedTextures.has(texture)) textures.add(texture);
        for (const texture of textures) {
          if (stopped() || templates.get(car.id) !== template) break;
          warmedTextures.add(texture);
          renderer.initTexture(texture);
          await rest(16);
        }
      }
      if (stopped()) return;
      // The car on the turntable is already drawn by the frames themselves.
      if (templates.get(car.id) === template && !warmedCars.has(template) && !chassis.children.includes(model)) { drawOnce(model); warmedCars.add(template); }
      drawn++;
      tell();
      await rest(smooth ? 30 : 0);
    }
  }
  function warmCar(car: CarConfig): void {
    const template = templates.get(car.id);
    if (!template || disposed || warmedCars.has(template)) return;
    warmedCars.add(template);
    const alive = () => templates.get(car.id) === template;
    warmTasks.push(() => {
      if (!alive()) return;
      asleep.delete(template);
      const { model } = prepareCar(car, template);
      const steps: (() => void)[] = [];
      model.traverse(part => {
        if (!(part instanceof THREE.Mesh) || isFolded(part)) return;
        const materials = (Array.isArray(part.material) ? part.material : [part.material]) as THREE.Material[];
        if (materials.some(material => !warmedMaterials.has(material))) {
          materials.forEach(material => warmedMaterials.add(material));
          steps.push(() => { if (alive()) compileWarm(part, alive); });
        }
        for (const material of materials) {
          for (const value of Object.values(material)) {
            if (!(value instanceof THREE.Texture) || warmedTextures.has(value)) continue;
            warmedTextures.add(value);
            steps.push(() => { if (alive()) renderer.initTexture(value); });
          }
        }
      });
      warmTasks.unshift(...steps);
    });
  }
  let sessionPaint: { id: string; color: string | null } | null = null;
  function applyCar(carId: string): void {
    const car = CARS.find(candidate => candidate.id === carId) ?? CARS[0];
    const template = templates.get(car.id) ?? lodTemplates.get(car.id);
    if (!template) return;
    shownTemplate = template;
    const previous = chassis.children[0];
    while (chassis.children.length) chassis.remove(chassis.children[0]);
    const { model, suspension, brakes, frontLenses, paints, wheels: carWheels } = prepareCar(car, template);
    asleep.delete(template);
    if (previous !== model) sourceCarOf(previous)?.reset();
    if (playerSuspension !== suspension) suspension.reset();
    playerSuspension = suspension;
    brakeMaterials = brakes;
    playerFrontLenses = frontLenses;
    paintMaterials = paints;
    const color = sessionPaint?.id === car.id ? sessionPaint.color ?? car.color : paintOverride.get(car.id) ?? car.color;
    for (const material of paints) material.color.set(color);
    sourceCarOf(model)?.configure(vehicleSetups.get(car.id), sessionPaint?.id === car.id ? sessionPaint.color : paintOverride.get(car.id) ?? null);
    chassis.add(model);
    suspension.shell.add(...tailGlows);
    const size = model.userData.size as THREE.Vector3 | undefined;
    carHalfWidth = Math.min(1.05, Math.max(0.75, (size?.x ?? 1.9) / 2 * 0.95));
    currentCarId = car.id;
    wheels = car.procedural ? findWheels(model) : carWheels;
    const half = car.length / 2;
    sunFlare.setCarLength(car.length);
    // The car's own lamps (R253): the glows sit on the lenses, the beams start there, the spot lamp shines from
    // their height just ahead of the bumper (inside the nose it lit the car's own front: the AE86 bloomed white).
    const lamp = authoredHeadLamp(car, model);
    headlight.position.set(0, lamp[1], half + 0.2);
    headlight.target.position.set(0, 0, half + 26);
    headGlows.forEach((sprite, index) => sprite.position.set((index ? 1 : -1) * lamp[0], lamp[1], lamp[2] + HEAD_GLOW_AHEAD));
    const cool = configureCarOptics(car, car.procedural ? model : template, headGlows, tailGlows, headlight, exhaust, effects);
    headBeams.setLamps(lamp, half, cool, content.cars[car.id]);
    sirens.set(CAR_SIRENS[car.id] ?? null);
    wake.setShape({ half, halfWidth: carHalfWidth, roof: size?.y ?? 1.25 });
  }

  /** Two-wheel pose shown this frame: side, eased lean, sway, scrape (also feeds the camera and the effects). */
  const twoWheelShown = { side: 0, lean: 0, unsettled: 0 };
  const twoWheelFrame = { side: 0, lean: 0, scrape: 0, unsettled: 0 };
  /**
   * Two-wheel driving: the body rolls about the grounded tyres' contact line, so those stay on the asphalt while
   * the other pair lifts (no floating, no clipping): rolling about the car's centre at road level and lifting it
   * by halfWidth·|sin θ| puts the lower tyres back on the road. After the landing it rocks once past flat.
   */
  function poseTwoWheel(state: GameState, mode: ViewMode, dt: number): void {
    const tw = state.twoWheel;
    const live = (mode === 'race' || mode === 'paused' || mode === 'countdown') && !!tw;
    let angle = 0;
    if (live) {
      angle = bodyAngle(tw);
      // Landing bounce: the tyres that came down overshoot a touch (rolling toward the side that was up).
      if (tw.phase === 'normal' && tw.sinceLanding < 0.7 && tw.landing > 0) {
        const t = tw.sinceLanding;
        angle += -tw.lastSide * THREE.MathUtils.degToRad(2.4) * tw.landing * Math.exp(-8 * t) * Math.sin(19 * t);
      }
      twoWheelShown.side = isLeaning(tw) || tw.phase === 'exiting' ? tw.side : 0;
      twoWheelShown.lean = twoWheelShown.side !== 0 ? leanAmount(tw) : 0;
      twoWheelShown.unsettled = twoWheelShown.side !== 0 ? instability(tw) : 0;
      twoWheelFrame.side = twoWheelShown.side;
      twoWheelFrame.lean = twoWheelShown.lean;
      twoWheelFrame.scrape = tw.scrape;
      twoWheelFrame.unsettled = twoWheelShown.unsettled;
    } else {
      twoWheelShown.side = twoWheelShown.lean = twoWheelShown.unsettled = 0;
    }
    tilt.rotation.z = angle;
    tilt.position.y = carHalfWidth * Math.abs(Math.sin(angle));
    const racing = mode === 'race' || mode === 'paused' || mode === 'result';
    poseFlight(tilt, state, racing, racing ? playerSuspension?.attitude ?? 0 : 0, mode === 'paused' ? 0 : dt);
  }

  function resetView(): void {
    playerSuspension?.reset();
    rivalSuspension?.reset();
    wreckFx.reset();
    jolt.reset();
    rivalJolt.reset();
    previousPlayerDistance = 0;
    previousCarPosition = null;
    cameraInitialized = false;
    rig.reset();
    smoothedAccel = 0;
    pendingBursts.length = 0;
    hasEffectPosition = false;
    lastMultiplier = 1;
    effects.reset();
    impact.reset();
    skidMarks.clear();
    for (let track = 0; track < 4; track++) skidMarks.end(track);
    markLevel = 0;
    rivalEffects.reset();
    rivalMarks.clear();
    for (let track = 0; track < 4; track++) rivalMarks.end(track);
    rivalTrails.reset();
    airTrails.reset();
    rivalAirTrails.reset();
    rivalMarkLevel = 0;
    rivalLastMultiplier = 1;
    rivalBursts.length = 0;
    hasRivalPosition = false;
    flashClock = -1;
  }

  /** Traffic batches share the logical traffic's model assignment. */
  function buildTraffic(count: number): void {
    for (let i = 0; i < count; i++) trafficPoses.push(new THREE.Matrix4());
    for (const car of TRAFFIC_CARS) {
      const template = lodTemplates.get(car.id)!;
      const model = template.clone(true);
      const [frontX, frontY, frontZ] = car.headlights;
      const [rearX, rearY, rearZ] = car.taillights;
      trafficOptics.set(car.id, {
        front: [-frontX, frontX].map(x => new THREE.Vector3(x, frontY, frontZ + HEAD_GLOW_AHEAD)),
        rear: [-rearX, rearX].map(x => new THREE.Vector3(x, rearY, rearZ - 0.027)),
      });
      setModelMaterials(model, car, '#ffffff', false);
      model.updateMatrixWorld(true);
      const vehicles = Array.from({ length: count }, (_, index) => index).filter(index => trafficModelAt(index) === car);
      model.traverse(part => {
        if (!(part instanceof THREE.Mesh)) return;
        // A traffic model's wheels share one geometry: each batch a view of it, a VAO of its own (R293).
        const instance = new THREE.InstancedMesh(geometryForInstances(part.geometry), part.material, vehicles.length);
        if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
        const extent = part.geometry.boundingBox!.clone().applyMatrix4(part.matrixWorld).getSize(new THREE.Vector3()).length();
        instance.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        instance.frustumCulled = false;
        const materials = Array.isArray(part.material) ? part.material : [part.material];
        const paint = materials.some(material => material.name === paintMaterialOf(car));
        const trim = materials.some(material => material.name === 'Traffic panel and hardware detail');
        instance.castShadow = !trim;
        instance.receiveShadow = true;
        const colors = paint ? Array.from({ length: count }, (_, vehicle) => new THREE.Color(TRAFFIC_COLORS[vehicle % TRAFFIC_COLORS.length])) : null;
        for (const [slot, vehicle] of vehicles.entries()) {
          instance.setMatrixAt(slot, zeroMatrix);
          if (colors) instance.setColorAt(slot, colors[vehicle]);
        }
        if (instance.instanceColor) instance.instanceColor.needsUpdate = true;
        // Nothing drawn until a car of this model is in range (drawTraffic sets the count).
        instance.count = 0;
        instance.visible = false;
        scene.add(instance);
        // Wheel parts roll: each car's matrix becomes pose × hub × spin × part (see drawTraffic).
        const hub = wheelNodeOf(part, model);
        const wheel = hub ? { hub: hub.matrixWorld.clone(), part: hub.matrixWorld.clone().invert().multiply(part.matrixWorld), radius: wheelRadius(hub) } : undefined;
        trafficBatches.push({ mesh: instance, vehicles, colors, reach: trim ? TRAFFIC_DETAIL.near : trafficPartReach(extent), localMatrix: part.matrixWorld.clone(), wheel });
      });
    }
  }

  // Make the rival's card from the same model and paint as its showroom preview.
  const paintedPortraits = new Map<string, string | null>();
  function thumbnail(id: string, paint: string): string | null {
    const car = CARS.find(candidate => candidate.id === id);
    if (!car) return null;
    const key = `${id}:${paint}`;
    if (!paintedPortraits.has(key)) {
      paintedPortraits.set(key, null);
      void loadLod(car).then(() => {
        const template = templates.get(id) ?? lodTemplates.get(id);
        if (disposed || !template) return;
        paintedPortraits.set(key, renderPortrait(car, template, paint, rivalSetup(car, paint)));
        options.onThumbnail?.();
      }).catch(() => paintedPortraits.delete(key));
    }
    return paintedPortraits.get(key) ?? null;
  }
  function renderPortrait(car: CarConfig, template: THREE.Group, paint?: string, setup = FACTORY_SETUP): string {
    const width = 360;
    const height = 180;
    const target = new THREE.WebGLRenderTarget(width, height, { samples: 4 });
    target.texture.colorSpace = THREE.SRGBColorSpace;
    const stage = new THREE.Scene();
    stage.add(new THREE.HemisphereLight(0xf2f6ff, 0x3a3150, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(4, 6, 5);
    const rim = new THREE.DirectionalLight(0x9fdcff, 1.0);
    rim.position.set(-5, 3, -4);
    stage.add(key, rim);
    const shot = new THREE.PerspectiveCamera(26, width / height, 0.1, 100);
    const pixels = new Uint8Array(width * height * 4);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(width, height);
    const previousTarget = renderer.getRenderTarget();
    const previousClear = renderer.getClearAlpha();
    const clearColor = renderer.getClearColor(new THREE.Color());
    const model = carModel(car, template, paint ?? null, setup);
    if (!car.procedural) {
      setModelMaterials(model, car, paint ?? car.color, true);
      toonify(model, toonCache, toonOptions);
    }
    model.rotation.y = -0.1;
    stage.add(model);
    const radius = car.length * 1.55;
    shot.position.set(Math.sin(0.9) * radius, car.length * 0.3, Math.cos(0.9) * radius);
    shot.lookAt(0, 0.55, 0);
    try {
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      vehicleReflections.studio();
      renderer.render(stage, shot);
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    } finally {
      renderer.setRenderTarget(previousTarget);
      renderer.setClearColor(clearColor, previousClear);
      target.dispose();
      const portrait = sourceCarOf(model)?.resources ?? collectResources(model);
      if (car.procedural) disposeResources(portrait);
      else for (const material of forgetToon(toonCache, portrait.materials)) material.dispose();
    }
    // WebGL rows run bottom-up.
    for (let y = 0; y < height; y++) image.data.set(pixels.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
    context.putImageData(image, 0, 0);
    return canvas.toDataURL('image/png');
  }

  /** Full-detail player or rival model, shared by the showroom and the race. */
  const hiRes = new Map<string, Promise<void>>();
  /** R411: the cars kept built while the player is in the menus (prepareGarage); a race lets them go. */
  const garageFleet = new Set<string>();
  /**
   * R413: a car nobody sees gives the graphics card everything back and keeps its body. Building it is half a second
   * with the page frozen, and the garage wants it again right after the race; its materials keep their programs too.
   */
  function sleepCar(template: THREE.Group, prepared: PreparedCar): void {
    if (asleep.has(template)) return;
    asleep.add(template);
    warmedCars.delete(template);
    const source = sourceCarOf(prepared.model)!;
    // It wakes as if built then: doors shut, lamps as they come.
    source.renew();
    // The list made when its setup last changed, and whatever it put on since.
    const { geometries, textures, instanced } = collectResources(prepared.model, source.resources);
    for (const texture of textures) warmedTextures.delete(texture);
    disposeResources({ geometries, textures, instanced, materials: new Set() });
  }
  /** Bumped when a race starts: a preparation still running stops there. */
  let garageRun = 0;
  /** `keep`: the race's rivals, whose bodies are about to be borrowed. */
  function closeGarage(keep: readonly string[] = []): void {
    garageRun++;
    garageFleet.clear();
    for (const id of keep) garageFleet.add(id);
    warmTasks.length = 0;
  }
  function loadHiRes(car: CarConfig): Promise<void> {
    let pending = hiRes.get(car.id);
    if (!pending) {
      if (car.procedural) {
        pending = loadSourceCar(car).then(() => { if (!disposed) templates.set(car.id, new THREE.Group()); });
        hiRes.set(car.id, pending);
        void pending.catch(() => hiRes.delete(car.id));
        return pending;
      }
      pending = loader.loadAsync(`./${car.modelPath}`)
        .then(gltf => {
          if (disposed) { disposeResources(collectResources(gltf.scene), { closeImages: true }); return; }
          sharpenModel(gltf.scene);
          templates.set(car.id, normalizeModel(gltf.scene, car));
        })
        .catch(error => { hiRes.delete(car.id); console.warn(`Model ${car.id} unavailable`, error); });
      hiRes.set(car.id, pending);
    }
    return pending;
  }
  /** R413: the textures of the skins this car wore before and does not wear now: off the card. */
  function trimCar(model: THREE.Object3D | undefined): void {
    const source = sourceCarOf(model);
    if (!source) return;
    const { textures } = collectResources(source.model);
    for (const texture of source.resources.textures) if (!textures.has(texture)) { texture.dispose(); warmedTextures.delete(texture); }
  }
  /**
   * Keep the player and the visible rival. Browsed cars give their vertex buffers
   * and textures back (GPU and decoded images) and every reference to them is dropped, so browsing the whole
   * garage no longer keeps all the cars in memory. Dispose their material instances as well, so the renderer
   * can drop programs once the other cars using them are gone.
   */
  function releaseHiRes(keep: Set<string>): void {
    let released = false;
    for (const [id, template] of [...templates]) {
      if (keep.has(id) || garageFleet.has(id) || template === shownTemplate || template === rivalTemplate || id === duelRival?.id || id === rivalLoading
        || packVisuals.some(car => car.template === template)) continue;
      const own = preparedCars.get(template);
      if (own && sourceCarOf(own.model)) { released ||= !asleep.has(template); sleepCar(template, own); continue; }
      templates.delete(id);
      hiRes.delete(id);
      releaseSourceCar(id);
      warmedCars.delete(template);
      const resources = collectResources(template);
      const prepared = preparedCars.get(template);
      if (prepared) {
        const source = sourceCarOf(prepared.model);
        if (source) disposeResources(source.resources);
        else collectResources(prepared.model, resources);
        preparedCars.delete(template);
      }
      // A scene-wide toon pass may have recorded the car's materials too.
      for (const material of forgetToon(toonCache, resources.materials)) resources.materials.add(material);
      disposeResources(resources, { closeImages: true });
      released = true;
    }
    if (released) renderer.renderLists.dispose();
  }
  /**
   * R326: the car the car select is waiting for. The car select never shows the light LOD stand-in: until the car's
   * hi-res model arrives the turntable stands empty and the menu shows a spinner there (`carLoading`). Leaving the car
   * select before it arrives shows the LOD after all (a race must never start on the previous car's model).
   */
  let hiResWait: string | null = null;
  /** Wait for the selection to settle before downloading an uncached showroom car. */
  async function showCar(id: string, immediate = false): Promise<void> {
    const car = CARS.find(candidate => candidate.id === id) ?? CARS[0];
    warmHoldUntil = performance.now() + WARM_HOLD_MS;
    const browsing = lastMode === 'garage' && (garageView.shot === 'showroom' || garageView.shot === 'turntable');
    if (browsing && garageView.hideCar && !immediate) return;
    if (templates.has(car.id) || !browsing) { hiResWait = null; applyCar(car.id); }
    else hiResWait = car.id;
    releaseHiRes(new Set([car.id]));
    if (browsing && !immediate && !templates.has(car.id)) {
      await new Promise<void>(resolve => setTimeout(resolve, 140));
      if (disposed || currentCarId !== car.id) return;
    }
    return loadHiRes(car).then(async () => {
      if (!disposed && currentCarId === car.id && !templates.has(car.id)) await loadLod(car);
      if (disposed) return;
      if (currentCarId !== car.id) { releaseHiRes(new Set([currentCarId])); return; }
      hiResWait = null;
      if (shownTemplate !== (templates.get(car.id) ?? lodTemplates.get(car.id))) applyCar(car.id);
      releaseHiRes(new Set([car.id]));
    });
  }

  const lodPending = new Map<string, ReturnType<typeof loader.loadAsync>>();
  async function loadLod(car: CarConfig): Promise<void> {
    if (car.procedural) return loadHiRes(car);
    if (lodTemplates.has(car.id)) return;
    const path = car.modelPath.startsWith('assets/mdk/') ? car.modelPath : car.modelPath.replace('.glb', '-lod.glb');
    let pending = lodPending.get(path);
    if (!pending) {
      pending = loader.loadAsync(`./${path}`).finally(() => lodPending.delete(path));
      lodPending.set(path, pending);
    }
    const gltf = await pending;
    if (disposed) { disposeResources(collectResources(gltf.scene), { closeImages: true }); return; }
    if (lodTemplates.has(car.id)) return;
    sharpenModel(gltf.scene);
    lodImages.set(car.id, texturesByImage(gltf as unknown as GltfImages));
    lodTemplates.set(car.id, normalizeModel(gltf.scene, car));
    if (lodUltra) await upgradeLod(car,lodUltraRun);
  }

  let menuLoad: Promise<void> | undefined;
  function prepareMenu(): Promise<void> {
    return menuLoad ??= loadMenuScene();
  }
  async function loadMenuScene(): Promise<void> {
    world ??= buildWorld();
    let loaded = 0;
    const first = CARS.find(car => car.id === currentCarId) ?? CARS[0];
    onProgress(0, 9);
    await Promise.all([
      world.ready.then(() => { loaded += 8; onProgress(loaded, 9); }),
      loadHiRes(first).then(() => onProgress(++loaded, 9)),
    ]);
    if (disposed) return;
    if (!templates.has(first.id)) await loadLod(first);
    applyCar(currentCarId);
    applySurfaces(scene, toonCache, toonOptions);
    warmCar(first);
  }
  function prepareFleet(): Promise<void> {
    return fleetLoad ??= (async () => {
      await Promise.all(TRAFFIC_CARS.map(async car => {
        if (lodTemplates.has(car.id)) return;
        const { scene } = await loader.loadAsync(`./${car.modelPath}`);
        if (disposed) return;
        sharpenModel(scene);
        lodTemplates.set(car.id, normalizeModel(scene, car));
      }));
      if (disposed) return;
      buildTraffic(TRAFFIC_INSTANCES);
      applySurfaces(scene, toonCache, toonOptions);
    })().catch(error => { fleetLoad = undefined; throw error; });
  }

  /** Trails off the wheels while the car is in the air, gone soon after it lands. */
  function updateAirTrails(trails: typeof airTrails, points: THREE.Vector3[], nodes: readonly WheelNode[], state: GameState | null, dt: number): void {
    const flying = !!state && state.airHeight > 0;
    if (!state || !nodes.length || !flying && trails.strength < 0.02) { trails.update(dt, null); return; }
    nodes.forEach((wheel, i) => wheel.node.getWorldPosition(points[i] ??= new THREE.Vector3()));
    points.length = nodes.length;
    trails.update(dt, { lamps: points, camera, speedKmh: state.speed, throttle: 1, pulling: false, 
      // By night the same white would read as a beam of light.
      level: flying ? smoothstepRange(0.12, 0.4, state.air.time) * (1 - 0.62 * Math.min(1, atmosphereNow.lamps)) : 0 });
  }

  const effectForward = new THREE.Vector3();
  const effectRight = new THREE.Vector3();
  const effectBackward = new THREE.Vector3();

  let brakesLit = false;
  function updateEffects(state: GameState, mode: ViewMode, dt: number, pose: RoadSample, drive: Drive, inTunnel: number): void {
    // Emission follows the drive (race, or the title battle); bursts, lamps and exhaust only in a race.
    const active = drive.active;
    const racing = mode === 'race';
    const flying = racing && state.airHeight > 0;
    const yaw = carGroup.rotation.y;
    effectForward.set(Math.sin(yaw), 0, Math.cos(yaw));
    effectRight.set(-Math.cos(yaw), 0, Math.sin(yaw));
    effectBackward.copy(effectForward).negate();
    const car = CARS.find(candidate => candidate.id === currentCarId) ?? CARS[0];
    wheelContacts(wheelPoints, wheels, carGroup.position, effectForward, effectRight, car.length, pose);
    // World velocity from the interpolated motion (smoothed), for smoke drift and spark throw.
    if (dt > 0 && mode !== 'paused') {
      if (hasEffectPosition && previousEffectPosition.distanceToSquared(carGroup.position) < 400) {
        const vx = (carGroup.position.x - previousEffectPosition.x) / dt;
        const vz = (carGroup.position.z - previousEffectPosition.z) / dt;
        const k = 1 - Math.exp(-10 * dt);
        carVelocity.x += (vx - carVelocity.x) * k;
        carVelocity.z += (vz - carVelocity.z) * k;
      } else carVelocity.set(effectForward.x * drive.speedKmh / 3.6, 0, effectForward.z * drive.speedKmh / 3.6);
      previousEffectPosition.copy(carGroup.position);
      hasEffectPosition = true;
    }
    smokeColor.copy(atmosphereNow.smoke);
    const scrapeSide = state.scrapeSide ?? (Math.sign(state.carScrape?.right ?? state.lateral) || 1);
    const touching = state.scraping || !!state.carScrape;
    if (touching) placeScrape(scrapePoint, state, carGroup.position, effectRight, effectForward, scrapeSide);
    const frame: EffectsFrame = {
      active: active && !flying,
      wheels: wheelPoints,
      forward: effectForward,
      right: effectRight,
      velocity: carVelocity,
      speedKmh: drive.speedKmh,
      slip: drive.slip,
      drifting: drive.drifting,
      multiplier: drive.multiplier,
      styleRank,
      throttle: racing ? throttleInput : 1,
      braking: racing && brakeInput > 0.6 && state.speed > 80 && !state.drifting,
      // Off the line: a wheelspin start smokes the rear tyres (a perfect one chirps them).
      wheelspin: racing ? state.launchSpin : 0,
      offRoad: state.offRoad,
      scraping: state.scraping,
      scrapeSide,
      scrapePoint: touching ? scrapePoint : undefined,
      // Drifting on dry pavement heats the tyres during a race.
      heat: racing,
      smokeColor,
      camera,
      twoWheel: racing && twoWheelShown.side !== 0 ? twoWheelFrame : undefined,
    };
    if (racing) {
      // Multiplier up: a puff of smoke from both wheels (the tier effects follow in effects.update).
      if (state.drifting && state.multiplier > lastMultiplier) pendingBursts.push({ kind: 'smoke', amount: 6 + state.multiplier * 2 });
      for (const burst of pendingBursts) {
        if (burst.kind === 'smoke') { effects.smokeBurst(frame, burst.amount); continue; }
        if (burst.kind === 'touchdown') { effects.touchdown(frame, burst.amount); markLevel = Math.max(markLevel, 0.6 * burst.amount); continue; }
        if (burst.kind === 'landing') { effects.twoWheelLanding(frame, burst.side ?? 1, burst.amount); continue; }
        drawCarImpact(effects, burst, frame, state, carGroup.position);
      }
    }
    pendingBursts.length = 0;
    // Rail contact: a flickering grinder light at the contact point.
    impact.scrape(racing && touching && state.speed > 12 ? scrapePoint : null);
    lastMultiplier = state.drifting ? state.multiplier : 1;
    effects.update(mode === 'paused' ? 0 : dt, frame);
    // Each light draws its own recent path. Hard turns, braking and shift boost extend the exposure.
    if (racing || mode === 'paused') {
      lightTrails.update(mode === 'paused' ? 0 : dt, {
        lamps: trailPoints(tailGlows, trailLamps), camera, speedKmh: state.speed, maxSpeedKmh: state.car.maxSpeed, throttle: throttleInput, accel: smoothedAccel / 3.6,
        nitro: smoothstepRange(0, 0.3, state.shiftBoost),
        pulling: state.collisionCooldown <= 0, drifting: state.drifting, braking: brakeInput > .2,
        cornering: Math.max(Math.abs(state.steering) * .7, Math.abs(pose.curvature) * (state.speed / 3.6) ** 2 / 18),
      });
    } else lightTrails.update(dt, null);
    updateAirTrails(airTrails, airPoints, wheels, racing || mode === 'paused' ? state : null, mode === 'paused' ? 0 : dt);
    impact.update(mode === 'paused' ? 0 : dt);
    // Tyre marks: the rear tyres lay rubber in a drift (darker the longer it lasts), a lock-up or a hard slide; the
    // fronts add fainter bands at big angles. The level eases in and out, so a band fades in and tapers off.
    const slideAngle = Math.abs(drive.slip);
    const laying = active && drive.speedKmh > 45 && (drive.drifting || (racing && brakeInput > 0.6 && state.speed > 80) || slideAngle > 0.18);
    // R410: a bend taken hard on grip writes on the road too, fainter, with the outside tyres first.
    const loaded = racing && !drive.drifting ? smoothstepRange(1.05, 1.4, Math.abs(playerSuspension?.cornering ?? 0)) : 0;
    const markTarget = laying ? (drive.drifting ? 1 : 0.45) : 0.34 * loaded;
    markLevel += (markTarget - markLevel) * (1 - Math.exp(-(markTarget > markLevel && drive.drifting ? 14 : 5) * dt));
    if (flying) for (let track = 0; track < 4; track++) skidMarks.end(track);
    else if (markLevel > 0.03 && dt > 0) {
      markUp.copy(pose.right).setY(Math.tan(pose.bank ?? 0)).cross(pose.forward).normalize();
      const front = drive.drifting && slideAngle > 0.5 ? smoothstepRange(0.5, 0.8, slideAngle) * 0.55 : 0;
      for (let track = 0; track < 4; track++) {
        const outside = WHEEL_LAYOUT[track][1] === -Math.sign(playerSuspension?.cornering ?? 0);
        const share = track < 2 ? (laying || outside ? 1 : 0.35) : Math.max(front, !laying && outside ? 0.7 * loaded : 0);
        // A lifted tyre lays no rubber.
        const up = twoWheelShown.lean > 0.35 && WHEEL_LAYOUT[track][1] === -twoWheelShown.side;
        if (share < 0.05 || up) { skidMarks.end(track); continue; }
        // The tyre's own contact with the road, on its grade and bank (R409: a banked bend used to bury the bands).
        markPoint.copy(wheelPoints[track]);
        markPoint.y -= 0.02;
        skidMarks.lay(track, markPoint, track < 2 ? 0.38 : 0.28, markLevel * share, markUp);
      }
    } else if (markLevel <= 0.03) for (let track = 0; track < 4; track++) skidMarks.end(track);
    // The result screen (and its goal photo) keeps the brake lights and exhaust flames of the last race frame.
    if (mode !== 'result') {
      // R417: the tail lamps burn for the whole slide.
      brakesLit = (racing && (state.brakeWasDown || state.drifting)) || shownBrake > 0.2;
    }
    if (racing) exhaust.update(dt, state.speed > 50 ? state.shiftCut : 0, throttleInput, state.rpm / state.car.redline);
    else if (mode !== 'paused' && mode !== 'result') exhaust.reset();
    const lamps = Math.max(atmosphereNow.lamps, inTunnel);
    const braking = brakesLit;
    for (const material of brakeMaterials) material.emissiveIntensity = brakeEmission(lamps, braking, content.cars[state.car.id]?.lighting);
    // Car lights at night: headlight beam, tail-light glow (brighter and bigger on the brakes). On the VS screen
    // the two cars face each other with their lamps lit.
    const procedural = playerSource();
    procedural?.update(mode === 'paused' || mode === 'result' ? 0 : dt,
      mode === 'garage' ? undefined : lamps > .1 || mode === 'versus', braking, state.speed, shownSteering(state.steering, state.slip, state.drifting), state.rpm, throttleInput);
    const optics = PROCEDURAL_OPTICS[state.car.id];
    const modes = procedural?.lampModes?.();
    const fogOnly = !!(modes?.fog && !modes.high && !procedural?.lampsOn() && optics?.fog);
    const open = movingHeadlamps(state.car, procedural?.model, headGlows);
    if (procedural && optics && (fogOnly || !optics.popup && (optics.high || optics.fog))) {
      placeAuxiliaryHeadlamps(state.car, procedural.model, headGlows, fogOnly ? 'fog' : modes?.high ? 'high' : 'low');
    }
    if (procedural && (optics?.popup || optics?.high || optics?.fog)) {
      headBeams.setLamps(headGlows[1].position.toArray(), state.car.length / 2, hasCoolHeadlamps(state.car));
      headlight.position.y = headGlows[1].position.y;
      headlight.position.z = headGlows[1].position.z;
    }
    const beams = procedural ? fogOnly ? .42 : Number((procedural.lampsOn() || modes?.high === true) && open)
      : headlightLevel(lamps, mode === 'versus');
    for (const lens of playerFrontLenses) lens.emissiveIntensity = mode === 'garage' ? 0 : beams * 1.45;
    headlight.intensity = LIGHTS.headlightIntensity * beams * (headlight.userData.lampGain ?? 1);
    // Lamp glow only when the lamps face the camera (never seen through the roof from the chase view).
    const toCamera = lampPoint.copy(camera.position).sub(carGroup.position).setY(0).normalize();
    const frontDot = toCamera.dot(effectForward);
    const facing = THREE.MathUtils.smoothstep(frontDot, 0.15, 0.6);
    lightRear(tailGlows, lamps, braking, frontDot);
    for (const sprite of headGlows) sprite.material.opacity = beams * facing * 0.85;
    // Beam haze and the light on the road: on the road only (not in the menus' showroom and title shots).
    const onRoad = mode !== 'garage';
    // In the air the lamps light nothing on the road (R418).
    headBeams.update(onRoad ? beams * (1 - smoothstepRange(0.2, 1.6, racing ? state.airHeight : 0)) : 0, camera, onRoad ? poseBeams(playerBeamPose, carGroup, state.distance, state.lateral, pose.heading) : null);
    sirens.update(performance.now() / 1000, lamps, true);
    wake.update(mode === 'paused' ? 0 : dt, racing ? state.draft ?? 0 : 0, state.speed, camera);
  }

  const trafficPosition = new THREE.Vector3();
  const trafficLightTarget = new THREE.Vector3();
  let trafficLightDistance = Infinity;
  const trafficQuaternion = new THREE.Quaternion();
  const trafficEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const trafficScale = new THREE.Vector3(1, 1, 1);
  const instanceMatrix = new THREE.Matrix4();
  const wheelSpin = new THREE.Matrix4();
  const trafficRolled: number[] = [];

  /** Draw traffic from the simulation state, interpolated between fixed steps. */
  function drawTraffic(traffic: TrafficState, playerDistance: number, alpha: number): void {
    trafficLightDistance = Infinity;
    if (trafficPoses.length < traffic.cars.length) return; // models still loading
    const range = (quality !== 'low' ? 1050 : 750) * load.reach;
    const visible: boolean[] = [];
    /** Cars around the shadow camera's square (car + 14 m ahead, ±SHADOW_EXTENT, the light slanting in). */
    const shadowed: boolean[] = [];
    /** How far each car is from the player (m, either way), for the parts drawn only up close (TRAFFIC_DETAIL). */
    const away: number[] = [];
    let lights = 0;
    const lit = atmosphereNow.lamps > 0.02;
    for (const vehicle of traffic.cars) {
      const distance = vehicle.previousDistance + (vehicle.distance - vehicle.previousDistance) * alpha;
      const delta = distance - playerDistance;
      // Every car the physics can hit is drawn (no per-quality car cap); low quality only shortens the range.
      const show = delta > -35 && delta < range && distance < TOTAL_DISTANCE + 80;
      visible[vehicle.index] = show;
      shadowed[vehicle.index] = show && delta > -SHADOW_EXTENT - 10 && delta < SHADOW_EXTENT + 40;
      away[vehicle.index] = Math.abs(delta);
      if (!show) continue;
      // Distance rolled along the car's own heading (oncoming cars count down the course).
      trafficRolled[vehicle.index] = distance * vehicle.direction;
      const pose = getRoadSample(distance);
      // Lateral interpolated too: a car changing lanes around a wreck, or a wreck sliding across (R338).
      roadPoint(pose, trafficLateralAt(vehicle, alpha), trafficPosition);
      trafficPosition.y += 0.045;
      if (delta > 0 && delta < trafficLightDistance) {
        trafficLightDistance = delta;
        trafficLightTarget.copy(trafficPosition);
      }
      const oncoming = vehicle.direction < 0;
      const pitch = -Math.atan2(pose.forward.y, Math.hypot(pose.forward.x, pose.forward.z));
      const facing = oncoming ? pose.heading + Math.PI : pose.heading;
      if (vehicle.wreck) {
        // R338: the hit car as the simulation threw it: spun, rolled, flipped, in the air or on its roof.
        poseWreck(trafficPoses[vehicle.index], trafficPosition, oncoming ? -pitch : pitch, facing, vehicle.wreck, alpha,
          vehicle.length / 2, trafficHalfWidth(vehicle), trafficHalfHeight(vehicle));
      } else {
        const turn = THREE.MathUtils.lerp(vehicle.previousSteerYaw ?? 0, vehicle.steerYaw ?? 0, alpha);
        trafficEuler.set(oncoming ? -pitch : pitch, facing + turn, 0, 'YXZ');
        trafficQuaternion.setFromEuler(trafficEuler);
        trafficPoses[vehicle.index].compose(trafficPosition, trafficQuaternion, trafficScale);
      }
      const optics = lit ? trafficOptics.get(vehicle.carId) : undefined;
      if (optics) {
        const color = oncoming ? LIGHTS.trafficHead : LIGHTS.trafficTail;
        for (const point of oncoming ? optics.front : optics.rear) {
          lampPoint.copy(point).applyMatrix4(trafficPoses[vehicle.index]);
          trafficLightPositions.set([lampPoint.x, lampPoint.y, lampPoint.z], lights * 3);
          trafficLightColors.set([color.r, color.g, color.b], lights * 3);
          lights += 1;
        }
      }
    }
    trafficLightGeometry.setDrawRange(0, lights);
    trafficLightGeometry.attributes.position.needsUpdate = true;
    trafficLightGeometry.attributes.color.needsUpdate = true;
    (trafficLights.material as THREE.PointsMaterial).opacity = Math.min(1, atmosphereNow.lamps * 1.2);
    trafficLights.visible = lit && lights > 0;
    // R293: only the cars in range take instances (packed at the front, the count cut to them), so a model with no
    // car in range costs no draw call at all, and hidden cars no vertices; only the parts with a car near the shadow
    // camera go into the shadow pass (it drew every part of every model, every frame: ~230 of ~850 draw calls).
    // The governor's lighter steps draw the small parts (badges, lamps, grilles) a little less far too: at a lower
    // resolution they are a pixel or two out there anyway, and each part is a draw call (R293).
    const detailReach = Math.min(1, load.reach);
    for (const batch of trafficBatches) {
      let count = 0;
      let shadow = false;
      for (const vehicle of batch.vehicles) {
        if (!visible[vehicle] || away[vehicle] > batch.reach * detailReach) continue;
        if (batch.wheel) {
          wheelSpin.makeRotationX((trafficRolled[vehicle] / batch.wheel.radius) % (Math.PI * 2));
          instanceMatrix.multiplyMatrices(trafficPoses[vehicle], batch.wheel.hub).multiply(wheelSpin).multiply(batch.wheel.part);
        } else instanceMatrix.multiplyMatrices(trafficPoses[vehicle], batch.localMatrix);
        batch.mesh.setMatrixAt(count, instanceMatrix);
        if (batch.colors) batch.mesh.setColorAt(count, batch.colors[vehicle]);
        if (shadowed[vehicle]) shadow = true;
        count++;
      }
      batch.mesh.count = count;
      batch.mesh.visible = count > 0;
      batch.mesh.castShadow = shadow;
      if (!count) continue;
      batch.mesh.instanceMatrix.clearUpdateRanges();
      batch.mesh.instanceMatrix.addUpdateRange(0, count * 16);
      batch.mesh.instanceMatrix.needsUpdate = true;
      if (batch.mesh.instanceColor) {
        batch.mesh.instanceColor.clearUpdateRanges();
        batch.mesh.instanceColor.addUpdateRange(0, count * 3);
        batch.mesh.instanceColor.needsUpdate = true;
      }
    }
  }

  const cameraTarget = new THREE.Vector3();
  const cameraPosition = new THREE.Vector3();
  const parkingForward = new THREE.Vector3();
  const loadingPoint = new THREE.Vector3();
  const parkingRight = new THREE.Vector3();

  /** How much narrower than 16:9 the screen is (1 at 16:9 or wider, 1.33 at 4:3). */
  const narrowness = () => Math.max(1, (16 / 9) / camera.aspect);

  /** Fixed framings for the garage and result screens (eased, not sprung). */
  function updateStaticCamera(mode: ViewMode, dt: number, time: number, pose: RoadSample): void {
    const showroom = mode === 'garage' && (garageView.shot === 'showroom' || garageView.shot === 'turntable' || garageView.shot === 'rival') ? 1 : 0;
    showroomLevel += (showroom - showroomLevel) * (1 - Math.exp(-4 * dt));
    // By day the sun already lights the car: the stage lights drop to a fill so the paint never blows out.
    const sunUp = atmosphereNow.sunDisk;
    // Light paints (white, silver, yellow) take less key light, or the AE86's white would bloom into a blob.
    const paint = paintMaterials[0]?.color;
    const luma = paint ? 0.2126 * paint.r + 0.7152 * paint.g + 0.0722 * paint.b : 0.3;
    const tame = 1 - 0.62 * THREE.MathUtils.smoothstep(luma, 0.12, 0.85);
    const stage = showroomLevel * (1 - 0.72 * sunUp) * tame;
    // The parking bay (R332) is a dark place: a softer key and rim, so the paint does not bloom against the dark wall.
    const bay = mode === 'garage' && garageView.shot === 'rival';
    showroomKey.intensity = 44 * stage * (bay ? PARKING.key : 1);
    showroomRim.intensity = 28 * stage * (bay ? PARKING.rim : 1);
    // On the VS screen the lens looks across the road at the roadside: short throws keep the stage light on the
    // cars, not on the facades behind them (the city circuits' buildings stand close to the kerb).
    showroomKey.distance = showroomRim.distance = mode === 'versus' ? 11 : 26;
    const cover = mode === 'result' ? coverShot : null;
    if (cover) {
      // Goal photo: around the car's own body (its drift angle as left), kept inside the guard rails.
      coverForward.set(0, 0, 1).applyQuaternion(carGroup.quaternion).setY(0).normalize();
      coverRight.crossVectors(coverForward, UP).normalize();
      cameraPosition.copy(carGroup.position).addScaledVector(coverForward, cover.along).addScaledVector(coverRight, cover.side);
      const offRoad = coverOffset.copy(cameraPosition).sub(pose.position).dot(pose.right);
      cameraPosition.addScaledVector(pose.right, clamp(offRoad, -8.4, 8.4) - offRoad);
      cameraPosition.y = carGroup.position.y + cover.height;
      cameraTarget.copy(carGroup.position);
      cameraTarget.y += cover.look;
    } else if (mode === 'versus') {
      // VS screen (R214): an intimate face-off on the road itself. Just behind and between the two cars waiting at
      // the line, a little above their roofs, both tails whole on each side of the frame with the road between them,
      // looking down the road they are about to take; the lens creeps in over the scene with a breath of sway.
      const ease = 1 - (1 - clamp(versusClock / VERSUS_SCENE.seconds, 0, 1)) ** 2;
      const mid = (state0Lateral + (duelFrame ? duelFrame.state.lateral : state0Lateral)) / 2;
      roadPoint(getRoadSample(arrivalLine - VERSUS_SCENE.back + VERSUS_SCENE.push * ease), mid + Math.sin(time * 0.5) * 0.05, cameraPosition);
      cameraPosition.y += VERSUS_SCENE.height - 0.1 * ease + Math.sin(time * 0.7) * 0.015;
      roadPoint(getRoadSample(arrivalLine + VERSUS_SCENE.look), mid, cameraTarget);
      cameraTarget.y += 0.5;
    } else if (mode === 'arrival' && duelFrame) {
      // The rival's arrival (R212). Approach: low by the roadside just past the line, outside the rival's slot,
      // looking back down the road as it comes up head-on flat out. Slide: a tracking shot riding alongside its
      // front outer quarter through the braking slide, the smoke rolling out behind it and the player's car coming
      // into view at the line. Stop: a close front three-quarter from its outer side, orbiting slowly, the car left
      // of its license card.
      const s = duelFrame.state;
      const side = Math.sign(s.lateral - state0Lateral) || 1;
      const rail = RAIL_OFFSET - 0.7;
      if (arrivalView?.shot === 'slide') {
        const along = getRoadSample(s.distance + 4.2);
        roadPoint(along, clamp(s.lateral + side * 5.2, -rail, rail), cameraPosition);
        cameraPosition.y += 0.8;
        cameraTarget.copy(rivalGroup.position).addScaledVector(pose.forward, -0.8);
        cameraTarget.y += 0.55;
      } else if (arrivalView?.shot !== 'stop') {
        const line = arrivalLine;
        const spot = getRoadSample(line + 7.5);
        roadPoint(spot, clamp(s.lateral + side * 4.4, -rail, rail), cameraPosition);
        cameraPosition.y += 0.85;
        cameraTarget.copy(rivalGroup.position);
        cameraTarget.y += 0.75;
      } else {
        const stop = getRoadSample(s.distance + 4.4 + Math.sin(time * 0.4) * 0.5);
        roadPoint(stop, clamp(s.lateral + side * (3 + Math.sin(time * 0.3) * 0.25), -rail, rail), cameraPosition);
        cameraPosition.y += 0.95;
        cameraTarget.copy(rivalGroup.position).addScaledVector(pose.forward, 0.4);
        cameraTarget.y += 0.55;
      }
    } else if (mode === 'garage' && garageView.shot === 'rival') {
      // RIVAL SELECT (R332): a still lens, low, at the parked car's front-left 3/4 (its nose toward the screen's left),
      // the dark wall and its sign behind; a bigger body backs the lens off. It frames the bay even while it is empty.
      const car = CARS.find(candidate => candidate.id === (garageView.rival?.id ?? rivalId)) ?? CARS[0];
      const size = (templates.get(car.id) ?? lodTemplates.get(car.id))?.userData.size as THREE.Vector3 | undefined;
      const range = (4.4 + car.length * 0.42 + (size ? Math.max(0, size.y - 1.4) * 2.8 : 0)) * PARKING.range * narrowness();
      parkingForward.set(pose.forward.x, 0, pose.forward.z).normalize();
      parkingRight.set(pose.right.x, 0, pose.right.z).normalize();
      cameraPosition.copy(studioCentre).addScaledVector(parkingForward, range * PARKING_VIEW.ahead).addScaledVector(parkingRight, -range * PARKING_VIEW.side);
      cameraPosition.y += PARKING.height;
      cameraTarget.copy(studioCentre);
      cameraTarget.y += PARKING.aim;
    } else if (mode === 'garage' && garageView.shot === 'battle' && rivalGroup.visible) {
      // Title battle: from ahead of the pair, swinging slowly from side to side, both cars coming at the lens.
      cameraTarget.copy(carGroup.position).add(rivalGroup.position).multiplyScalar(0.5);
      cameraPosition.copy(cameraTarget)
        .addScaledVector(pose.forward, 11 + Math.sin(time * 0.11) * 2.5)
        .addScaledVector(pose.right, Math.sin(time * 0.17 + 1) * 6.5);
      cameraPosition.y += 2.4 + Math.sin(time * 0.09) * 0.6;
      cameraTarget.y += 0.7;
    } else if (mode === 'garage' && garageView.shot === 'scenery') {
      // Title: the empty night road ahead, swaying gently, under the logo.
      cameraPosition.copy(carGroup.position).addScaledVector(pose.right, Math.sin(time * 0.13) * 2.2);
      cameraPosition.y += 3.4 + Math.sin(time * 0.09) * 0.4;
      cameraTarget.copy(carGroup.position).addScaledVector(pose.forward, 45);
      cameraTarget.y += 1.2;
    } else if (mode === 'garage' && garageView.shot === 'turntable') {
      // Car select garage (R311): a still lens at the platform's front-right, a little above the roofline, the car
      // turning in front of it; a bigger body (a cab) backs the lens off so it never leaves the frame.
      const car = CARS.find(candidate => candidate.id === currentCarId) ?? CARS[0];
      const size = (templates.get(car.id) ?? lodTemplates.get(car.id))?.userData.size as THREE.Vector3 | undefined;
      // A narrower screen (4:3) shows less across at the same lens: back off so the car keeps its share of the width.
      const paint = garageView.paint;
      const rangeScale = paint ? 1.19 : TURNTABLE.range * (garageView.configuring && camera.aspect <= 5 / 4 ? .76 : 1);
      const range = (4.4 + car.length * 0.42 + (size ? Math.max(0, size.y - 1.4) * 2.8 : 0)) * rangeScale * narrowness();
      cameraPosition.copy(studioCentre).addScaledVector(pose.forward, range * (paint ? 0.58 : 0.62)).addScaledVector(pose.right, range * (paint ? -0.815 : 0.78));
      cameraPosition.y += paint ? Math.max(1.48, (size?.y ?? 1.35) + 0.32) : TURNTABLE.height;
      cameraTarget.copy(studioCentre);
      cameraTarget.y += paint ? 0.60 : TURNTABLE.aim;
    } else if (mode === 'garage' && garageView.shot === 'showroom') {
      // Car select: the car accelerates down a straight; the camera rides along at its front-right 3/4
      // (nose toward screen right), low, like a tracking car in a magazine shoot.
      const car = CARS.find(candidate => candidate.id === currentCarId) ?? CARS[0];
      // A body taller than a sports car (the cab) backs the lens off so the whole car stays in frame.
      const size = (templates.get(car.id) ?? lodTemplates.get(car.id))?.userData.size as THREE.Vector3 | undefined;
      // ×1.35: the car fits whole in the window between the side boards and the paint panel (R163).
      const range = (4.4 + car.length * 0.42 + (size ? Math.max(0, size.y - 1.4) * 2.8 : 0)) * 1.35;
      // The shot frames a point on the run; during the entrance (R182) the car is still behind it, driving up.
      showroomAnchor.copy(carGroup.position).addScaledVector(pose.forward, runEntry);
      cameraPosition.copy(showroomAnchor)
        .addScaledVector(pose.forward, range * 0.72)
        .addScaledVector(pose.right, range * 0.68 + Math.sin(time * 0.6) * 0.12);
      cameraPosition.y += 1.1 + Math.sin(time * 1.7) * 0.025;
      cameraTarget.copy(showroomAnchor).addScaledVector(pose.forward, 0.25);
      cameraTarget.y += 0.5;
    } else if (mode === 'garage' && garageView.shot === 'course') {
      // Course preview: high behind the car, looking down the stage ahead.
      const sway = Math.sin(time * 0.1) * 1.2;
      cameraPosition.copy(carGroup.position).addScaledVector(pose.forward, -10).addScaledVector(pose.right, sway);
      cameraPosition.y += 5.2;
      cameraTarget.copy(carGroup.position).addScaledVector(pose.forward, 34);
      cameraTarget.y += 0.5;
    } else if (mode === 'garage') {
      const sway = Math.sin(time * 0.12) * 0.45;
      cameraPosition.copy(carGroup.position).addScaledVector(pose.forward, -7.8).addScaledVector(pose.right, 7.4 - sway);
      cameraPosition.y += 3.0;
      cameraTarget.copy(carGroup.position).addScaledVector(pose.forward, 0.5);
      cameraTarget.y += 0.9;
    } else {
      cameraPosition.copy(carGroup.position).addScaledVector(pose.forward, -8.5).addScaledVector(pose.right, 6);
      cameraPosition.y += 3.5;
      cameraTarget.copy(carGroup.position).addScaledVector(pose.right, 1.8);
      cameraTarget.y += 0.8;
    }
    const fov = cover ? cover.fov : mode === 'versus' ? VERSUS_SCENE.fov : mode === 'arrival' ? (arrivalView?.shot === 'stop' ? 44 : arrivalView?.shot === 'slide' ? 52 : 36) : mode === 'garage' ? (garageView.shot === 'course' ? 58 : garageView.shot === 'showroom' ? 38 : garageView.shot === 'battle' ? 46 : garageView.shot === 'rival' ? PARKING.fov : garageView.shot === 'scenery' ? 54 : garageView.shot === 'turntable' ? TURNTABLE.fov : 45) : 48;
    const jump = !cameraInitialized || mode !== lastMode || (mode === 'arrival' && arrivalView?.shot !== lastArrivalShot);
    lastArrivalShot = mode === 'arrival' ? arrivalView?.shot ?? null : null;
    // Moving shots ride rigidly with the cars (a lagging lerp would trail them by metres).
    const rigid = !!cover || mode === 'versus' || mode === 'arrival' || (mode === 'garage' && (garageView.shot === 'showroom' || garageView.shot === 'turntable' || garageView.shot === 'battle' || garageView.shot === 'rival' || garageView.shot === 'scenery'));
    if (jump || rigid) camera.position.copy(cameraPosition);
    else camera.position.lerp(cameraPosition, 1 - Math.exp(-(garageView.shot === 'showroom' && mode === 'garage' ? 8 : 3) * dt));
    camera.up.copy(UP);
    camera.lookAt(cameraTarget);
    camera.fov = jump ? fov : THREE.MathUtils.lerp(camera.fov, fov, 1 - Math.exp(-5 * dt));
    // Shift the framing without turning the view: title/course put the car right of the menu column (~68%
    // of the width); the showroom centres it in the free window between the spec board (left column, ~35% of
    // the width) and the paint panel (from ~84%), above the bottom band.
    // RIVAL SELECT (R332): the parked car right of the rival's card, above the carousel; in 4:3 the card (74u wide)
    // takes 55% of the width, so the car moves further right than the turntable's.
    // The turntable (R311) centres the car between the stats card (left) and the right arrow, above the thumbnails.
    // In 4:3 the stats card takes more of the width, so the car moves further right.
    if (mode === 'garage' && garageView.shot === 'turntable' && garageView.configuring) {
      const viewHeight = 1000 / camera.aspect;
      const controlsBelow = camera.aspect <= 5 / 4;
      camera.setViewOffset(1000, viewHeight, controlsBelow ? 0 : -135, viewHeight * (controlsBelow ? .08 : .02), 1000, viewHeight);
    } else if (mode === 'garage') {
      const offsetX = garageView.shot === 'turntable' ? (garageView.paint ? -63 : TURNTABLE.offsetX) - 75 * (narrowness() - 1) : garageView.shot === 'showroom' ? -100 : garageView.shot === 'course' ? -120 : garageView.shot === 'battle' ? -120 : garageView.shot === 'rival' ? PARKING.offsetX - 150 * (narrowness() - 1) : garageView.shot === 'scenery' ? 0 : -200;
      const offsetY = garageView.shot === 'turntable' ? (garageView.paint ? 40 : TURNTABLE.offsetY) : garageView.shot === 'showroom' ? 80 : garageView.shot === 'battle' ? -30 : garageView.shot === 'rival' ? PARKING.offsetY : 0;
      camera.setViewOffset(1000, 1000 / camera.aspect, offsetX, offsetY, 1000, 1000 / camera.aspect);
    }
    // The arrival's close shot puts the rival left of its license card (bottom right).
    else if (mode === 'arrival' && arrivalView?.shot === 'stop') camera.setViewOffset(1000, 1000 / camera.aspect, 150, 0, 1000, 1000 / camera.aspect);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    cameraInitialized = true;
  }

  const sunCenter = new THREE.Vector3();
  const lightX = new THREE.Vector3();
  const lightY = new THREE.Vector3();

  /** Sky, fog, lights, clouds and sea for the time of day; returns the glare source (sun or moon). */
  /** Inside a tunnel the roof blocks the sky: less sky light, no moon or sun, a warm sodium cast, no glare. */
  const TUNNEL_LIGHT = { hemi: 0.5, key: 0.9, environment: 0.55, warm: new THREE.Color('#ffb070'), warmShare: 0.45 };
  const tunnelFog = new THREE.Color();
  const skyHue = new THREE.Color();
  /** Moves a light toward the hue of another colour without changing how bright it is. */
  function tintBy(light: THREE.Color, hue: THREE.Color, share: number): void {
    const brightness = (color: THREE.Color) => .2126 * color.r + .7152 * color.g + .0722 * color.b;
    const level = brightness(hue);
    if (level > 1e-4) light.lerp(skyHue.copy(hue).multiplyScalar(brightness(light) / level), share);
  }

  function applyAtmosphere(atmo: Atmosphere, time: number, inTunnel: number, distance: number, mode: ViewMode, pose: RoadSample): { direction: THREE.Vector3; amount: number } {
    const depth = world?.mountainDepth;
    const depthStrength = depth && mountainDepthEnabled && sky.mesh.visible && mode !== 'garage'
      ? 1 - THREE.MathUtils.smoothstep(inTunnel, .06, .82) : 0;
    if (sky.mesh.visible && world) {
      sky.apply(world.circuit, atmo, time, depthStrength, pose.position.y);
      atmo.waterSky = sky.reflection;
    } else atmo.waterSky = undefined;
    depth?.update(pose, atmo, depthStrength);
    const fog = scene.fog as THREE.Fog;
    fog.color.copy(atmo.fog);
    fog.near = atmo.fogNear;
    fog.far = atmo.fogFar;
    (scene.background as THREE.Color).copy(atmo.fog);
    hemi.color.copy(atmo.hemiSky);
    hemi.groundColor.copy(atmo.hemiGround);
    // The HDRI gives the light from above and below its hue; how bright it is stays with the course (R404).
    if (sky.mesh.visible && sky.light) {
      tintBy(hemi.color, sky.light.above, .45);
      tintBy(hemi.groundColor, sky.light.below, .25);
    }
    scene.environment = sky.mesh.visible && sky.light?.reflections || environment.texture;
    hemi.intensity = atmo.hemi * (1 - TUNNEL_LIGHT.hemi * inTunnel);
    if (inTunnel > 0) hemi.color.lerp(TUNNEL_LIGHT.warm, TUNNEL_LIGHT.warmShare * inTunnel);
    sun.color.copy(atmo.key);
    sun.intensity = atmo.keyIntensity * (1 - TUNNEL_LIGHT.key * inTunnel);
    scene.environmentIntensity = atmo.environment * (1 - TUNNEL_LIGHT.environment * inTunnel);
    // A lit city at night (R198): its windows and signs fill the whole scene with light, not just the lamp pools.
    const city = world?.cityLight;
    if (city) {
      const glow = THREE.MathUtils.smoothstep(atmo.lamps, 0.1, 0.9) * (1 - 0.6 * inTunnel);
      hemi.color.lerp(city.sky, glow * city.tint);
      hemi.groundColor.lerp(city.ground, glow * city.tint);
      hemi.intensity += glow * city.hemi;
      scene.environmentIntensity += glow * city.environment;
      fog.color.lerp(city.fog, glow);
      (scene.background as THREE.Color).copy(fog.color);
    }
    // A long tunnel's own air (R305): its haze closes in and its lights tint the sky light.
    const air = world?.tunnelAir;
    if (air && inTunnel > 0) {
      fog.color.lerp(air.fog(distance, tunnelFog), inTunnel);
      fog.near = THREE.MathUtils.lerp(fog.near, air.near, inTunnel);
      fog.far = THREE.MathUtils.lerp(fog.far, air.far, inTunnel);
      (scene.background as THREE.Color).copy(fog.color);
      hemi.color.lerp(air.hemi, air.tint * inTunnel);
      hemi.intensity += air.intensity * inTunnel;
    }
    keyDirection.copy(SKY_SUN);
    if (world?.root.visible) world.setAtmosphere(atmo, keyDirection);
    glareDirection.copy(SKY_SUN);
    return { direction: glareDirection, amount: atmo.glare * (1 - inTunnel) };
  }

  /** The haze over the course and what lights it (R416). */
  const air: AirFrame = {
    sun, direction: keyDirection, color: new THREE.Color(), density: 0, ground: 0, height: 90, centre: carGroup.position, forward: new THREE.Vector3(),
    time: 0, lights: [], headlamp: { position: new THREE.Vector3(), direction: new THREE.Vector3(0, 0, 1), strength: 0 },
  };
  function lightAir(atmo: Atmosphere, pose: RoadSample, time: number, inTunnel: number): AirFrame {
    air.color.copy(atmo.key).multiplyScalar(atmo.keyIntensity * (1 - inTunnel));
    air.density = atmo.haze / 1000;
    air.height = atmo.hazeHeight;
    air.ground = pose.position.y;
    air.forward.copy(pose.forward);
    air.time = time;
    air.lights = world.airLights;
    const { headlamp } = air;
    headlamp.strength = Math.min(1.4, headlight.intensity / LIGHTS.headlightIntensity) * THREE.MathUtils.smoothstep(Math.max(atmo.lamps, inTunnel), .35, .9);
    headlight.getWorldPosition(headlamp.position);
    headlight.target.getWorldPosition(headlamp.direction).sub(headlamp.position).normalize();
    return air;
  }

  /** Snap the shadow camera to whole texels in the current light's frame. */
  function updateSun(pose: RoadSample, direction: THREE.Vector3, turntable: boolean): void {
    lightX.crossVectors(UP, direction).normalize();
    lightY.crossVectors(direction, lightX).normalize();
    sunCenter.copy(carGroup.position);
    if (turntable) sunCenter.y += 0.6;
    else sunCenter.addScaledVector(pose.forward, 14);
    // Fill the existing shadow map with the turntable so wheel arches and ladder rungs
    // resolve cleanly in close-ups. The race camera covers the road ahead.
    const extent = turntable ? TURNTABLE_SHADOW_EXTENT : SHADOW_EXTENT;
    const shadowCamera = sun.shadow.camera;
    if (shadowCamera.right !== extent) {
      shadowCamera.left = shadowCamera.bottom = -extent;
      shadowCamera.right = shadowCamera.top = extent;
      shadowCamera.updateProjectionMatrix();
    }
    const texel = (extent * 2) / sun.shadow.mapSize.x;
    const u = sunCenter.dot(lightX);
    const v = sunCenter.dot(lightY);
    sunCenter.addScaledVector(lightX, Math.round(u / texel) * texel - u).addScaledVector(lightY, Math.round(v / texel) * texel - v);
    sun.target.position.copy(sunCenter);
    sun.position.copy(sunCenter).addScaledVector(direction, 92);
    sun.target.updateMatrixWorld();
  }

  const garageViewport = new THREE.Vector2();
  function resize(): void {
    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    post?.setSize(width, height, renderer.getPixelRatio());
  }
  resize();
  try { post = createPost(renderer, scene, camera); }
  catch (error) { console.warn('Post-processing unavailable', error); post = null; }

  return {
    get ready() { return prepareMenu(); },
    thumbnail,
    async captureCarPortrait(id, paint, skin) {
      const car = CARS.find(entry => entry.id === id);
      if (!car) throw Error('Unknown car: ' + id);
      await loadHiRes(car);
      const template = templates.get(id);
      if (!template) throw Error('Full model unavailable: ' + id);
      try { return renderPortrait(car, template, paint, skin ? { ...FACTORY_SETUP, skin } : paint === undefined ? FACTORY_SETUP : rivalSetup(car, paint)); }
      finally { releaseHiRes(new Set([currentCarId])); }
    },
    async setCar(id, waitForHiRes, paint) {
      const request = ++carRequestSequence;
      sessionPaint = paint === undefined ? null : { id, color: paint };
      currentCarId = id;
      await prepareMenu();
      if (!disposed && request === carRequestSequence && currentCarId === id) {
        await showCar(id, waitForHiRes);
      }
    },
    prepareGarage,
    warmGarage() {
      if (!warmTasks.length || performance.now() <= warmHoldUntil) return;
      const start = performance.now();
      do warmTasks.shift()!(); while (warmTasks.length && performance.now() - start < WARM_BUDGET_MS);
    },
    setPaint(id, color) {
      const car = CARS.find(candidate => candidate.id === id);
      if (car?.fixedPaint) return;
      if (color) paintOverride.set(id, color); else paintOverride.delete(id);
      if (id !== currentCarId) return;
      for (const material of paintMaterials) material.color.set(color ?? car?.color ?? '#ffffff');
      playerSource()?.configure(vehicleSetups.get(id), color);
    },
    setVehicleSetup(id, setup) {
      vehicleSetups.set(id, setup);
      if (id === currentCarId && playerSource()) applyCar(id);
    },
    vehicleAction(action) { playerSource()?.act(action); },
    vehicleBass(level) { playerSource()?.built.rig.setBass?.(level); },
    vehicleSupports(action) { return playerSource()?.supports(action) ?? false; },
    async setRival(id, paint, skin) {
      if (!id) {
        duelRival = null;
        duelFrame = null;
        clearRivalBody();
        rivalId = '';
        rivalTemplate = null;
        rivalWheels = [];
        rivalBrakes = [];
        rivalFrontLenses = [];
        rivalGroup.visible = rivalShadow.visible = false;
        rivalTilt.rotation.z = 0;
        rivalTilt.position.y = 0;
        hideDuelRival(0);
        rivalEffects.reset();
        rivalMarks.clear();
        rivalTrails.reset();
        return;
      }
      const car = CARS.find(candidate => candidate.id === id) ?? CARS[0];
      const request = { id: car.id, paint: skin ? null : paint ?? car.color, skin };
      duelRival = request;
      await prepareMenu();
      if (disposed || duelRival !== request) return;
      if (!car.procedural) buildDuelRival();
      await loadHiRes(car);
      if (!disposed && duelRival === request && !templates.has(car.id)) await loadLod(car);
      if (!disposed && duelRival === request) buildDuelRival();
    },
    handleRivalEvents(events) {
      for (const event of events) {
        if (event.type === 'collision') {
          const severity = event.severity ?? 1;
          const contact = event.kind === 'car';
          rivalJolt.kick(event.contact, contact ? severity * 0.7 : severity);
          rivalBursts.push({ kind: contact || event.kind === 'wall' && !event.obstacle ? 'wall' : 'crash',
            amount: contact ? 15 + Math.round(severity * 24) : 22 + Math.round(severity * 30), severity, contact: event.contact, other: event.other });
        } else if (event.type === 'drift-start' || event.type === 'drift-transfer') {
          rivalBursts.push({ kind: 'smoke', amount: event.type === 'drift-start' ? 14 : 20 });
        } else if (event.type === 'land') {
          rivalSuspension?.land(event.severity ?? 0.6);
          rivalBursts.push({ kind: 'touchdown', amount: event.severity ?? 0.6 });
        } else if (event.type === 'two-wheel-land') {
          rivalBursts.push({ kind: 'landing', amount: event.severity ?? 0.6, side: event.value ?? 1 });
        } else if (event.type === 'respawn') {
          rivalBursts.length = 0;
          rivalTrails.reset();
          rivalExhaust.reset();
          rivalSuspension?.reset();
        } else if (event.type === 'shift' && event.message !== 'VAI!' && !/^[123]$/.test(event.message ?? '')) {
          const down = event.message === 'FREIO MOTOR' || event.message === 'REDUÇÃO ALTA';
          rivalSuspension?.shift(!down, event.message === 'TROCA PERFEITA');
        }
      }
    },
    flashRival() { flashClock = 0; },
    async setPackRivals(cars) {
      const request = ++packLoad;
      clearPack();
      if (!cars.length) return;
      const specs = cars.map(({ id, paint, skin }) => ({ car: CARS.find(entry => entry.id === id) ?? CARS[0], paint, skin }));
      await Promise.all(specs.map(async ({ car }) => {
        if (lodTemplates.has(car.id)) return;
        await loadLod(car).catch(() => loadHiRes(car));
      }));
      if (disposed || request !== packLoad) return;
      for (const { car, paint, skin } of specs) {
        const template = lodTemplates.get(car.id) ?? templates.get(car.id) ?? lodTemplates.get(CARS[0].id) ?? templates.get(CARS[0].id);
        const group = new THREE.Group();
        group.visible = false;
        scene.add(group);
        const wheels: WheelNode[] = [];
        let model: THREE.Group | undefined;
        if (template) {
          model = carModel(car, template, skin ? null : paint, rivalSetup(car, paint, skin), borrowBody(car, template));
          if (!car.procedural) {
            setModelMaterials(model, car, paint ?? car.color, true);
            toonify(model, new Map(), toonOptions);
          }
          wheels.push(...findWheels(model));
          group.add(model);
          modelShadow(model);
        }
        const suspension = model ? new BodySuspension(sprungBody(model, wheels), getHandling(car.id), car.id) : undefined;
        const shell = suspension?.shell ?? group;
        const lamp = model ? authoredHeadLamp(car, model) : headLamp(car.id, car.length);
        const heads = [-1, 1].map(side => {
          const sprite = lampSprite(LIGHTS.head, .45, shell, glowTexture);
          sprite.position.set(side * lamp[0], lamp[1], lamp[2] + HEAD_GLOW_AHEAD);
          return sprite;
        });
        const optics = model && (car.procedural || template) ? rearPoints(car.procedural ? model : template!, car) : undefined;
        const tails = optics?.lenses.map(({ position, width }) => {
          const sprite = lampSprite(LIGHTS.tail, width * 2, shell, rearGlowTexture);
          sprite.position.copy(position);
          sprite.userData.lensWidth = width;
          return sprite;
        }) ?? [];
        const flames = createExhaustFlames(shell);
        flames.setPorts(optics?.ports ?? [], new THREE.Color().setHSL(...flameHsl(car.id), THREE.SRGBColorSpace), optics?.exhaustYaw, optics?.exhaustDirections);
        const beams = createHeadBeams();
        beams.setLamps(lamp, car.length / 2, hasCoolHeadlamps(car));
        shell.add(beams.cones);
        scene.add(beams.pool);
        packVisuals.push({ group, template, model, suspension, wheels, angle: 0, distance: 0, heads, tails, flames, beams });
      }
    },
    rivalMarker() {
      if (!duelRival || !duelFrame || !rivalGroup.visible) return null;
      return projectRivalAboveCar(rivalGroup, duelFrame.state.distance, rivalBody.children[0]);
    },
    packMarkers() {
      return [duelFrame && rivalGroup.visible ? projectRivalAboveCar(rivalGroup, duelFrame.state.distance, rivalBody.children[0]) : null,
        ...packVisuals.map(({ group, distance, model }) => group.visible ? projectRivalAboveCar(group, distance, model) : null)];
    },
    handleEvents(events) {
      for (const event of events) {
        if (event.type === 'collision') {
          const severity = event.severity ?? 1;
          const strength = event.kind === 'car' ? severity * 0.7 : severity;
          jolt.kick(event.contact, strength * 1.25);
          pendingBursts.push({ kind: event.kind === 'car' || event.kind === 'wall' && !event.obstacle ? 'wall' : 'crash', amount: 22 + Math.round(severity * 30), severity, contact: event.contact, other: event.other });
        }
        else if (event.type === 'wreck-land' || event.type === 'wreck-rail' || event.type === 'wreck-hit') wreckFx.handle(event);
        else if (event.type === 'drift-start' || event.type === 'drift-transfer') {
          rig.addPunch(0.8);
          // Off the throttle into the slide: the exhaust pops (R409).
          exhaust.pop();
          pendingBursts.push({ kind: 'smoke', amount: event.type === 'drift-start' ? 14 : 20 });
        }
        else if (event.type === 'land') {
          const landing = event.severity ?? 0.6;
          playerSuspension?.land(landing);
          rig.addShake(0.08 + 0.2 * landing);
          pendingBursts.push({ kind: 'touchdown', amount: landing });
        }
        else if (event.type === 'two-wheel-land') {
          // Back on four wheels: a small kick (harder after a fall) and a puff from the tyres that came down.
          const landing = event.severity ?? 0.6;
          rig.addShake(0.12 + 0.3 * landing);
          rig.addPunch(0.1 + 0.15 * landing);
          pendingBursts.push({ kind: 'landing', amount: landing, side: event.value ?? 1 });
        }
        else if (event.type === 'two-wheel-fail') rig.addShake(0.35);
        else if (event.type === 'two-wheel-start') rig.addShake(0.06);
        else if (event.type === 'shift' && event.message !== 'VAI!' && !/^[123]$/.test(event.message ?? '')) {
          // Every gear change kicks the view (NFS arcade); a perfect shift also punches the FOV. Never on the countdown.
          const down = event.message === 'FREIO MOTOR' || event.message === 'REDUÇÃO ALTA';
          const perfect = event.message === 'TROCA PERFEITA';
          playerSuspension?.shift(!down, perfect);
          rig.addShiftKick(!down, perfect);
          rig.addPunch(perfect ? 0.6 : down ? 0.12 : 0.25);
        }
      }
    },
    render(state, traffic, mode, rawDt, time, cameraMode, alpha, extras) {
      if (disposed || warmingRace) return;
      const photo = photoCamera.settings;
      if (photo) time = sceneTime;
      else sceneTime = time;
      const garage = mode === 'garage' && garageView.shot === 'turntable';
      const parked = mode === 'garage' && garageView.shot === 'rival';
      const studioOn = garage || parked;
      if (!studioOn && !menuLoad) void prepareMenu().catch(error => console.error('Menu scenery unavailable', error));
      if (mode === 'garage' && garageView.shot === 'course' && traffic.cars.length && !fleetLoad) void prepareFleet().catch(console.warn);
      if (nativeFov !== undefined && mode !== 'paused') {
        camera.position.copy(nativeCamera.position);
        camera.quaternion.copy(nativeCamera.quaternion);
        camera.fov = nativeFov;
        camera.updateProjectionMatrix();
        nativeFov = undefined;
      }
      renderer.info.reset();
      if (firstUse) {
        watchClock += rawDt;
        if (watchClock > 1) { watchClock = 0; watchFirstUse(); }
      }
      let dt = clamp(rawDt, 0, 0.05);
      // The goal photo is the frame the player left: the result screen passes dt = 0, so the car, its smoke,
      // sparks and flames all stay exactly where they were.
      const cover = mode === 'result' ? coverShot : null;
      const menu = mode === 'garage' ? menuMotion(dt) : null;
      const fade = mode === 'garage' && garageView.shot === 'showroom' ? runFade : 1;
      if (Math.abs(fade - canvasFade) > 0.004) { canvasFade = fade; renderer.domElement.style.opacity = fade >= 0.996 ? '' : fade.toFixed(3); }
      const distance = menu ? menu.distance : mode === 'garage' ? garageView.distance : state.distance;
      const pose = getRoadSample(distance);
      // Garage: parked on the inland side of the centreline, facing the camera (course preview); the car select
      // run and the title battle drive along the road.
      const versus = mode === 'versus';
      const lateral = menu ? menu.lateral : mode === 'garage' ? -0.5 : state.lateral;
      roadPoint(pose, lateral, carGroup.position);
      carGroup.position.y += 0.045;
      // Right-positive slip turns the nose right, which is a negative rotation about +Y.
      // Body yaw relative to the road (equals the slip in the legacy model, measured on the Rapier body otherwise).
      const yaw = pose.heading + (menu ? -menu.slip : mode === 'garage' ? Math.PI + 0.15 : -state.yawOffset);
      const drive: Drive = menu
        ? { active: menu.drifting, speedKmh: menu.speed * 3.6, slip: menu.slip, drifting: menu.drifting, multiplier: menu.drifting ? 2 : 1, steering: menu.steering }
        : versus ? { active: false, speedKmh: 0, slip: 0, drifting: false, multiplier: 1, steering: 0 }
        : { active: mode === 'race' || (!!extras?.rollingShot && state.drifting), speedKmh: state.speed, slip: state.slip, drifting: state.drifting, multiplier: state.multiplier, steering: state.steering };
      alignToRoad(carGroup, pose, yaw);
      // Car select garage (R311): the platform is level whatever the road's grade; the studio stands on the road
      // point under the car, and the stage lights stay put around it while the car (their parent) turns.
      studio.group.visible = garage;
      parking.group.visible = parked;
      if (studioOn) {
        carGroup.rotation.set(0, yaw, 0, 'YXZ');
        studioCentre.copy(carGroup.position);
        studioCentre.y -= 0.045;
        const spin = garage ? turntableSpin : 0;
        if (garage) studio.update(studioCentre, pose.heading, turntableSpin);
        else {
          parking.update(studioCentre, pose.heading);
          const accent = garageView.rival?.accent ?? '#e5001f';
          if (accent !== parkingAccent) { parkingAccent = accent; parking.setAccent(accent); }
        }
        showroomKey.position.copy(STUDIO_KEY).applyAxisAngle(UP, -spin);
        showroomRim.position.copy(STUDIO_RIM).applyAxisAngle(UP, -spin);
      } else if (showroomKey.position.x !== SHOWROOM_KEY.x) {
        showroomKey.position.copy(SHOWROOM_KEY);
        showroomRim.position.copy(SHOWROOM_RIM);
      }
      // The world, its sky and the petals stay out of the studio and the parking bay.
      sky.mesh.visible = !studioOn;
      if (world) world.root.visible = !studioOn;
      // Body motion from filtered accelerations instead of an artificial vibration.
      const racing = mode === 'race' || mode === 'countdown';
      if (dt > 0) {
        const accel = (state.speed - previousSpeed) / dt;
        smoothedAccel += (clamp(accel, -120, 120) - smoothedAccel) * (1 - Math.exp(-6 * dt));
      }
      previousSpeed = state.speed;
      if (racing || mode === 'arrival') playerSuspension?.update(dt, state, pose.heading, pose.forward.y, smoothedAccel, surfaceHeight);
      else if (mode !== 'paused' && mode !== 'result') playerSuspension?.reset();
      // Revving at the start lights (R181): the body squats on its rear and rocks a little against the engine's
      // torque, with a fine tremble that grows with the revs; it all settles when the pedal comes off.
      const revGoal = (mode === 'countdown' && state.speed < 1) || mode === 'arrival' || versus ? clamp((state.rpm - LAUNCH.idle) / Math.max(1, state.car.redline - LAUNCH.idle), 0, 1) : 0;
      if (mode !== 'paused') launchRev += (revGoal - launchRev) * (1 - Math.exp(-(revGoal > launchRev ? 7 : 3.5) * dt));
      bodyRoll = THREE.MathUtils.lerp(bodyRoll, launchRev * 0.007, 1 - Math.exp(-8 * dt));
      bodyPitch = THREE.MathUtils.lerp(bodyPitch, -launchRev * 0.011, 1 - Math.exp(-8 * dt));
      const tremble = launchRev > 1e-3 && mode !== 'paused' ? launchRev : 0;
      // Perfect start (R193): the front lifts a little off the line, pivoting on the rear tyres, and settles.
      const lift = racing ? launchLiftAngle(state.launchLift) : 0;
      const rearAxle = state.car.length / 2 - 0.82;
      // R338: a hit jolts the body on its springs (frozen while paused, gone outside a race).
      if (mode !== 'paused') jolt.update(racing || mode === 'result' ? dt : 1);
      chassis.rotation.z = bodyRoll + jolt.roll + tremble * (Math.sin(time * 61.3) * 0.6 + Math.sin(time * 97.9 + 0.8) * 0.4) * 0.0032;
      chassis.rotation.x = bodyPitch + jolt.pitch - lift + tremble * (Math.sin(time * 73.7 + 1.9) * 0.6 + Math.sin(time * 119.1) * 0.4) * 0.0026;
      chassis.position.y = jolt.lift + tremble * (Math.sin(time * 83.3 + 0.4) * 0.6 + Math.sin(time * 131.7) * 0.4) * 0.006 + rearAxle * Math.sin(lift);
      chassis.position.z = -rearAxle * (1 - Math.cos(lift));
      poseTwoWheel(state, mode, dt);
      playerSource()?.stabilizeWheels();
      updateWheels(cover ? 0 : drive.speedKmh, shownSteering(drive.steering, drive.slip, drive.drifting), drive.drifting, dt);
      // On two wheels the shadow narrows and slides toward the tyres still on the road.
      const leanShare = twoWheelShown.lean;
      roadPoint(pose, lateral + twoWheelShown.side * 0.3 * leanShare, shadow.position);
      shadow.position.y += 0.025;
      shadow.rotation.z = yaw;
      shadow.scale.x = 1 - 0.24 * leanShare;
      const preset = CAMERA_PRESETS[cameraMode % CAMERA_PRESETS.length];
      const perCarCamera = authoredCameras ? content.cameras[preset.id + '/' + state.car.id] : undefined;
      const presetCamera = content.cameras[preset.id];
      const mount = perCarCamera?.mount ?? presetCamera?.mount;
      const lookingBack = mode === 'race' && !debugCamera && extras?.rearView;
      if (mode !== 'paused' || nativeFov === undefined) {
        carGroup.visible = mode === 'garage' || mode === 'result' || versus || mode === 'arrival'
          || !!extras?.rollingShot || !!extras?.packShot || lookingBack === true || !preset.mounted || !!extras?.showCameraCar || !!mount?.position.some(v => Math.abs(v) > 0.1);
      }
      // Staged shots run before the traffic simulation starts. Keep parked traffic out of their lanes.
      drawTraffic(traffic, menu || extras?.rollingShot || extras?.packShot ? -1e6 : distance, mode === 'race' ? alpha : 1);
      // R338: the wrecks' sparks, smoke, dust and fragments (none while paused: dt 0).
      if (mode === 'race' || mode === 'result') wreckFx.update(traffic, mode === 'race' ? alpha : 1, mode === 'race' ? dt : 0, distance, trafficPoses, trafficPaints, amount => rig.addShake(amount));
      const palette = content.environment[CIRCUIT.id];
      atmosphereNow = atmosphere.get(distance, CIRCUIT.id);
      // The garage keeps the paint as it is; a course has its own colour correction (R408).
      setLook(sky.mesh.visible ? lookAt(CIRCUIT.id, distance / TOTAL_LENGTH) : STUDIO_LOOK);
      applyEnvironment(atmosphereNow, palette);
      const inTunnel = mode === 'garage' ? 0 : tunnelAt(distance);
      const winter = !!world && !!worldCircuit.snowfall && mode !== 'garage';
      updateEffects(state, mode, dt, pose, drive, inTunnel);
      // Title screen (and the RIVAL SELECT demo, R264, where only the rival's car is on show): no player car. The
      // model, its shadow and lamp glows hide and the beam goes dark; the lights stay in the scene (at zero) so no
      // material recompiles on the way to the next menu.
      // R326: a car select still waiting for the hi-res model keeps the turntable empty; off the car select it gives up
      // waiting and shows the car (its LOD until the hi-res one arrives).
      const turntable = mode === 'garage' && (garageView.shot === 'showroom' || garageView.shot === 'turntable');
      if (hiResWait !== null && (!turntable || hiResWait !== currentCarId)) {
        const waited = hiResWait;
        hiResWait = null;
        if (waited === currentCarId && shownTemplate !== templates.get(waited)) applyCar(waited);
      }
      const empty = mode === 'garage' && (garageView.shot === 'scenery' || garageView.shot === 'rival' || (turntable && (garageView.hideCar || hiResWait !== null)));
      chassis.visible = shadow.visible = !empty;
      if (empty) {
        headlight.intensity = 0;
        headBeams.update(0, camera, null);
        sirens.update(0, 0, false);
        for (const sprite of [...tailGlows, ...headGlows]) sprite.material.opacity = 0;
        exhaust.reset();
      }
      // Car select: no headlight orbs on the car on show (the beam still lights the road ahead); on the turntable
      // (R311) the beam is a soft sweep across the studio floor.
      if (garage || (mode === 'garage' && garageView.shot === 'showroom')) for (const sprite of headGlows) sprite.material.opacity = 0;
      if (garage) {
        headlight.intensity *= 0.4;
        // The tail lamps glow softer in the studio (their halo was as big as the platform's edge at this range).
        for (const sprite of tailGlows) sprite.material.opacity *= 0.6;
      }
      // The duel rival (R207) when there is one, else the title battle's rival (or nobody).
      duelFrame = duelRival && mode !== 'garage' ? extras?.rival ?? null : null;
      if (duelFrame) updateDuelRival(duelFrame, mode, mode === 'result' ? 0 : dt, distance);
      else {
        updateRival(menu?.rival ?? null, dt);
        // RIVAL SELECT (R270): the rival's lamps and beams on; elsewhere on the menus they stay dark. Parked in the bay
        // (R332) the car stands level on the floor like the turntable's.
        if (parked && menu?.rival) {
          rivalGroup.rotation.set(0, rivalGroup.rotation.y, 0, 'YXZ');
          lightMenuRival(menu.rival);
          rivalTrails.update(dt, null);
        } else hideDuelRival(dt);
      }
      arrivalView = mode === 'arrival' ? extras?.arrival ?? null : null;
      for (const [i, visual] of packVisuals.entries()) {
        const frame = extras?.packRivals?.[i];
        visual.group.visible = mode !== 'garage' && !!frame;
        if (!frame) { visual.beams.update(0, camera, null); continue; }
        const s = frame.state;
        const sample = getRoadSample(s.distance);
        visual.distance = s.distance;
        positionRival(visual.group, s, sample);
        const braking = frame.brake > .2 || s.drifting;
        const night = Math.max(atmosphereNow.lamps, tunnelAt(s.distance));
        const source = sourceCarOf(visual.model);
        const step = mode === 'paused' || mode === 'result' ? 0 : dt;
        visual.suspension?.update(step, s, sample.heading, sample.forward.y, step > 0 ? (s.speed - (visual.speed ?? s.speed)) / step : 0, surfaceHeight);
        if (visual.flying && !(s.airHeight > 0)) visual.suspension?.land(s.air.impact);
        visual.flying = s.airHeight > 0;
        visual.group.position.y += s.airHeight;
        visual.group.rotateY(visual.suspension?.attitude ?? 0);
        if (s.airRoll) {
          visual.group.position.add(rollShift.set(Math.sin(s.airRoll) * FLIP.axis, (1 - Math.cos(s.airRoll)) * FLIP.axis, 0).applyQuaternion(visual.group.quaternion));
          visual.group.rotateZ(s.airRoll);
        }
        visual.speed = s.speed;
        source?.update(step, night > .1, braking, s.speed, shownSteering(s.steering, s.slip, s.drifting), s.rpm, frame.throttle);
        source?.stabilizeWheels();
        visual.angle = spinWheels(visual.wheels, visual.angle, s.speed, shownSteering(s.steering, s.slip, s.drifting), s.drifting, dt);
        const open = movingHeadlamps(s.car, visual.model, visual.heads);
        const light = source ? Number(source.lampsOn() && open) : headlightLevel(night, false);
        if (source && PROCEDURAL_OPTICS[s.car.id]?.popup) visual.beams.setLamps(visual.heads[1].position.toArray(), s.car.length / 2, hasCoolHeadlamps(s.car));
        const frontDot = lampPoint.copy(camera.position).sub(visual.group.position).setY(0).normalize().dot(sample.forward);
        lightRear(visual.tails, night, braking, frontDot);
        for (const lamp of visual.heads) lamp.material.opacity = light * THREE.MathUtils.smoothstep(frontDot, .15, .6) * .85;
        visual.beams.update(visual.group.visible ? light * (1 - smoothstepRange(0.2, 1.6, s.airHeight)) : 0, camera, poseBeams(rivalBeamPose, visual.group, s.distance, s.lateral, sample.heading));
        if (step > 0) visual.flames.update(step, s.speed > 50 ? s.shiftCut : 0, frame.throttle, s.rpm / s.car.redline);
      }
      versusClock = mode === 'versus' && lastMode === 'versus' ? versusClock + dt : 0;
      // The VS screen opens on a clear frame: the smoke of the rival's sliding stop (when the arrival is skipped at
      // its densest) would fog the two tails the camera sits behind. The tyre marks stay on the road.
      if (mode === 'versus' && lastMode !== 'versus') { rivalEffects.reset(); effects.reset(); }
      arrivalLine = extras?.line ?? state.distance;
      shownBrake = extras?.playerBrake ?? 0;
      state0Lateral = state.lateral;
      setDeckRush(mode === 'race' || mode === 'paused' ? state.speed : 0);
      if (mode === 'garage' || mode === 'result' || versus || (mode === 'arrival' && duelFrame)) updateStaticCamera(mode, dt, time, pose);
      else {
        showroomLevel = 0;
        showroomKey.intensity = showroomRim.intensity = 0;
        if (rig.presetIndex !== cameraMode % CAMERA_PRESETS.length || lastMode === 'garage' || lastMode === 'result' || lastMode === 'versus' || lastMode === 'arrival' || Math.abs(state.distance - previousPlayerDistance) > 50) {
          rig.setPreset(cameraMode);
          previousCarPosition = null;
        }
        // Direction of travel from the interpolated motion (falls back to the road heading at rest).
        if (previousCarPosition && dt > 0) {
          const dx = carGroup.position.x - previousCarPosition.x;
          const dz = carGroup.position.z - previousCarPosition.z;
          if (dx * dx + dz * dz > 1e-6) {
            const measured = Math.atan2(dx, dz);
            travelYaw += Math.atan2(Math.sin(measured - travelYaw), Math.cos(measured - travelYaw)) * (1 - Math.exp(-12 * dt));
          }
        } else travelYaw = pose.heading;
        previousCarPosition = (previousCarPosition ?? new THREE.Vector3()).copy(carGroup.position);
        camera.clearViewOffset();
        if (mode !== 'paused' || wasLookingBack) {
          rig.update(camera, {
            position: carGroup.position, bodyYaw: yaw, travelYaw, roadYaw: pose.heading, grade: pose.forward.y, bank: pose.bank,
            lateral: state.lateral, edge: racing ? RAIL_OFFSET - 0.7 : undefined,
            roadAheadYaw: preset.preview && racing ? ROSSO_TRACK.sampleInto(distance + 12 + state.speed * 0.085, cameraRoad).heading : undefined,
            speedKmh: state.speed, bodyLength: state.car.length, bodyBuffet: playerSuspension?.buffet,
            accel: smoothedAccel / 3.6, slip: state.slip, steering: state.steering, drifting: state.drifting, driftTime: state.driftTime,
            curvature: mode === 'race' ? pose.curvature : 0,
            roadHeave: playerSuspension?.shell.position.y, airHeight: state.airHeight, airVelocity: state.airHeight > 0 ? state.air.velocity : 0,
            slideSide: state.drifting ? state.driftDirection : 0,
            twoWheel: twoWheelShown.side * twoWheelShown.lean, twoWheelUnstable: twoWheelShown.unsettled,
            launchRev, draft: mode === 'race' ? state.draft ?? 0 : 0,
            scrape: state.scraping && racing ? (state.scrapeSide ?? Math.sign(state.lateral)) * smoothstepRange(12, 135, state.speed) : 0,
          }, dt, state.car.id);
        }
        cameraInitialized = true;
      }
      if (!lookingBack && !debugCamera && mode !== 'paused' && (authoredCameras || extras?.directCamera)) {
        // Feed the chase springs their own previous pose, independently of the lens used to draw this frame.
        nativeCamera.position.copy(camera.position);
        nativeCamera.quaternion.copy(camera.quaternion);
        nativeFov = camera.fov;
        if (mount && racing) applyMount(camera, mount);
        const event = mode === 'race' && state.drifting ? 'drift' : mode;
        if (playSequence(camera, preset.id, state.car.id, event, carGroup.position, yaw, dt)) carGroup.visible = true;
        extras?.directCamera?.(camera, carGroup.position, yaw);
      }
      if (lookingBack) {
        camera.position.copy(carGroup.position).addScaledVector(pose.forward, 5.6);
        camera.position.y += 2.45;
        debugLook.copy(carGroup.position).addScaledVector(pose.forward, -18);
        debugLook.y += 1.1;
        camera.up.set(0, 1, 0);
        camera.lookAt(debugLook);
      }
      wasLookingBack = lookingBack === true;
      if (extras?.rollingShot && duelFrame && !debugCamera) {
        if (nativeFov === undefined) {
          nativeCamera.position.copy(camera.position);
          nativeCamera.quaternion.copy(camera.quaternion);
          nativeFov = camera.fov;
        }
        frameRollingIntro(camera, extras.rollingShot, state, duelFrame.state, carGroup.position, rivalGroup.position);
      }
      if (extras?.packShot && !debugCamera) {
        if (nativeFov === undefined) {
          nativeCamera.position.copy(camera.position);
          nativeCamera.quaternion.copy(camera.quaternion);
          nativeFov = camera.fov;
        }
        const group = packVisuals.filter(entry => entry.group.visible).map(entry => entry.group.position);
        if (rivalGroup.visible) group.unshift(rivalGroup.position);
        framePackIntro(camera, extras.packShot, state, carGroup.position, group);
      }
      if (debugCamera?.rail) {
        // R342: a camera car on the road, `ahead` m past the player along it at road lateral `rail.lateral`, looking
        // at the road `lookAhead` m past the player at `rail.lookLateral`: the cars may weave, the lens holds its line
        // (the background stays steady, as a loop needs). `state` is interpolated, so the cars do not jitter in it.
        roadPoint(getRoadSample(state.distance + debugCamera.ahead), debugCamera.rail.lateral, camera.position);
        camera.position.y += debugCamera.up;
        const target = roadPoint(getRoadSample(state.distance + (debugCamera.lookAhead ?? 0)), debugCamera.rail.lookLateral, debugLook);
        target.y += 0.6 + (debugCamera.lookUp ?? 0);
        camera.lookAt(target);
      } else if (debugCamera) {
        // `road` frames the lens on the road's heading instead of the body's (R341: a drifting car seen from ahead).
        const frameYaw = debugCamera.road ? pose.heading : yaw;
        const forwardX = Math.sin(frameYaw), forwardZ = Math.cos(frameYaw);
        camera.position.set(
          carGroup.position.x + forwardX * debugCamera.ahead + forwardZ * debugCamera.left,
          carGroup.position.y + debugCamera.up,
          carGroup.position.z + forwardZ * debugCamera.ahead - forwardX * debugCamera.left,
        );
        const look = debugCamera.lookAhead ?? 0;
        const aside = debugCamera.lookLeft ?? 0;
        const dir = debugCamera.dir;
        if (dir) camera.lookAt(camera.position.x + dir[0], camera.position.y + dir[1], camera.position.z + dir[2]);
        else camera.lookAt(carGroup.position.x + forwardX * look + forwardZ * aside, carGroup.position.y + 0.6 + (debugCamera.lookUp ?? 0), carGroup.position.z + forwardZ * look - forwardX * aside);
      }
      if (garage && garageView.inspect) {
        renderer.getSize(garageViewport);
        garageOrbit.apply(camera, studioCentre, yaw, state.car.length,
          garageViewport.x, garageViewport.y, garageView.clearFrame || !!photo);
      }
      if (photo) {
        photoCamera.apply(camera, carGroup.position, yaw);
        carGroup.visible = photo.camera === 'free' || photoPlayerVisible;
      }
      sky.mesh.position.copy(camera.position);
      const glare = applyAtmosphere(atmosphereNow, time, inTunnel, distance, mode, pose);
      updateSun(pose, studioOn ? STUDIO_KEY_DIRECTION : keyDirection, garage);
      // The studio's own light (R311): a cool grey fill from the ceiling and a dark floor bounce, whatever the hour
      // (the parking bay too, R332).
      if (studioOn) {
        vehicleReflections.studio();
        sun.color.set('#fff2de');
        sun.intensity = 1.6;
        hemi.color.set(STUDIO_LIGHT.sky);
        hemi.groundColor.set(STUDIO_LIGHT.ground);
        hemi.intensity = STUDIO_LIGHT.hemi;
        scene.environmentIntensity = STUDIO_LIGHT.environment;
        glare.amount = 0;
      } else {
        const urban = !!world.cityLight || world.circuit === 'miami' || world.circuit === 'monaco';
        vehicleReflections.road(distance, pose.right, carGroup.position, camera.position, urban, atmosphereNow.lamps, inTunnel);
      }
      if (!studioOn) {
        world.setCheckpointsVisible(state.rules === 'challenge');
        world.update(distance, time, mode === 'race');
      }
      if (world) sceneryLighting.update(world.fixtures, carGroup.position, rivalGroup.visible ? rivalGroup.position : null,
        trafficLightDistance < 220 ? trafficLightTarget : null, atmosphereNow.lamps, !studioOn && mode !== 'garage');
      const petalNight = THREE.MathUtils.smoothstep(atmosphereNow.lamps, 0.1, 0.8);
      const petalDt = mode === 'paused' || mode === 'result' ? 0 : dt;
      if (!studioOn && world.petals) world.canopies(distance, 90, 170, crowns);
      else crowns.length = 0;
      let nearCrowns = 0;
      for (let i = 0; i + 6 <= crowns.length; i += 6) if ((crowns[i] - camera.position.x) ** 2 + (crowns[i + 2] - camera.position.z) ** 2 < 3600) nearCrowns++;
      petals.update(mode === 'paused' ? 0 : dt, {
        active: !studioOn && world.petals, camera, night: petalNight, tunnel: inTunnel,
        beam: !(mode === 'garage' && garageView.hideCar) ? { position: carGroup.position, yaw } : null,
        density: 0.3 + nearCrowns / 14,
      });
      petalBeams.length = 0;
      if (!empty) petalBeams.push({ position: carGroup.position, yaw });
      if (rivalGroup.visible) petalBeams.push({ position: rivalGroup.position, yaw: rivalGroup.rotation.y });
      petalShed.update(petalDt, { active: !studioOn && world.petals, canopies: crowns, camera, night: petalNight, tunnel: inTunnel, beams: petalBeams });
      // The cars over the fallen petals: the player's (unless hidden on the menus) and the rival's.
      carpetCars.length = 0;
      const swept = [false, false];
      const carpetCar = (slot: number, at: number, lateral: number, speed: number, drift: number) => {
        const before = carpetPrevious[slot];
        carpetCars.push({ distance: at, previous: Number.isFinite(before) && Math.abs(at - before) < 30 ? before : at, lateral, speed, drift });
        carpetPrevious[slot] = at;
        swept[slot] = true;
      };
      if (menu) {
        if (!empty) carpetCar(0, menu.distance, menu.lateral, menu.speed, menu.drifting ? 1 : 0);
        if (menu.rival) carpetCar(1, menu.rival.distance, menu.rival.lateral, menu.rival.speed ?? menu.speed, menu.rival.drifting ? 1 : 0);
      } else if (mode !== 'garage') {
        carpetCar(0, state.distance, state.lateral, state.speed / 3.6, state.drifting ? clamp(Math.abs(state.slip) / 0.45, 0.3, 1) : 0);
        if (duelFrame) carpetCar(1, duelFrame.state.distance, duelFrame.state.lateral, duelFrame.state.speed / 3.6, duelFrame.state.drifting ? clamp(Math.abs(duelFrame.state.slip) / 0.45, 0.3, 1) : 0);
      }
      for (let slot = 0; slot < 2; slot++) if (!swept[slot]) carpetPrevious[slot] = NaN;
      petalCarpet.update(petalDt, {
        density: studioOn ? null : world.petalCarpet, centre: distance, edge: SHOULDER_HALF_WIDTH - 0.3, cars: carpetCars,
        wind: breeze(time), night: petalNight, beams: petalBeams, time,
      });
      // Maker and car select (the showroom run): no guardrails, so nothing stands between the camera and the car.
      world?.setGuardrails(!(mode === 'garage' && garageView.shot === 'showroom'));
      if (!studioOn) world?.setRoadBeams?.(headlight, rivalHeadlight);
      roadSurface.uniforms.roadHalfWidth.value = ROAD_HALF_WIDTH;
      roadSurface.dryUniforms.winterRoad.value = winter ? 1 : 0;
      const packedSnow = !!world && !!worldCircuit.packedSnow;
      roadSurface.dryUniforms.packedSnow.value = packedSnow ? 1 : 0;
      if (packedSnow) {
        const [left = 0, middle = left, right = middle] = worldCircuit.lanes;
        roadSurface.dryUniforms.snowLanes.value.set(left, middle, right);
      }
      if (winter || packedSnow) {
        const [first, second = worldCircuit.snowShelter?.[0]] = worldCircuit.tunnels;
        roadSurface.dryUniforms.winterTunnels.value.set(first?.start ?? -1000, first?.end ?? -1000,
          second?.start ?? -1000, second?.end ?? -1000);
      }
      // R411: the lights and the studio are set as for this frame; its programs are asked for before anything is drawn.
      if (posing) { lastMode = mode; return; }
      // Sun flare and car glints by day: full with the sun disc, gone at night.
      // No flare over the car select stage (it would wash out the car on the turntable).
      const day = studioOn || (mode === 'garage' && garageView.shot === 'showroom') ? 0 : atmosphereNow.sunDisk * (1 - inTunnel);
      const overlayFlare = !!post && quality !== 'low';
      renderer.getDrawingBufferSize(drawingSize);
      sunFlare.update({
        sunDirection: SKY_SUN, day, camera, car: carGroup, mainScene: scene, inOverlay: overlayFlare,
        visibility: overlayFlare ? post!.sunVisibility : 1, pixelHeight: drawingSize.y,
      });
      const lensSpeed = mode === 'race' ? state.speed : 0;
      const lensScale = preset.mounted ? 0.55 : 1;
      if (post && (photo || studioOn || quality !== 'low')) {
        post.render({
          speedKmh: lensSpeed, sunDirection: glare.direction,
          photo: photo ? {
            settings: photo, distance: photoCamera.focusDistance(camera, carGroup.position),
            flash: photo.flash === 'on' || photo.flash === 'auto' && Math.max(inTunnel, atmosphereNow.lamps) > .4 ? 1 : 0,
          } : undefined,
          fisheye: lensScale,
          // R305: a tunnel built for speed (tunnelRush) streams the lights a little harder in the radial blur.
          blurBoost: 0.15 * twoWheelShown.lean + TUNNEL_RUSH.blur * (mode === 'garage' ? 0 : tunnelRushAt(distance)),
          // The slipstream's wind tunnel (R292).
          draft: mode === 'race' ? state.draft ?? 0 : 0,
          // Only the daytime flare uses the sun's occlusion (R293: the read back stalls the GPU at night for nothing).
          probe: day > 0.01,
          air: studioOn || mode === 'garage' && garageView.shot === 'showroom' ? undefined : lightAir(atmosphereNow, pose, time, inTunnel),
          glare: glare.amount * (mode === 'garage' && garageView.shot === 'showroom' ? 0.35 : 1), glareColor: atmosphereNow.glareColor,
          // On the car select stage and the VS screen only the HDR lamps bloom, never the lit paint (nor, on the VS
          // screen, the city's windows right behind the cars).
          bloomStrength: atmosphereNow.bloomStrength,
          bloomThreshold: garage || (mode === 'garage' && garageView.shot === 'showroom') ? Math.max(2.4, atmosphereNow.bloomThreshold) : atmosphereNow.bloomThreshold,
        });
        if (day > 0.01) {
          // The flare overlay goes on top of the finished frame (additive, no depth).
          const autoClear = renderer.autoClear;
          renderer.autoClear = false;
          renderer.clearDepth();
          renderer.render(sunFlare.overlay, camera);
          renderer.autoClear = autoClear;
        }
      }
      else if (!post?.renderSpeedLens(lensSpeed, lensScale)) renderer.render(scene, camera);
      if (rehearsing) {
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        sunFlare.rehearse(camera);
        renderer.render(sunFlare.overlay, camera);
        renderer.autoClear = autoClear;
      }
      if (overlay?.visible && mode !== 'garage' && !photo) {
        const autoClear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.render(overlay.scene, overlay.camera);
        renderer.autoClear = autoClear;
      }
      previousPlayerDistance = state.distance;
      if (mode !== lastMode && (mode === 'countdown' || mode === 'race')) { closeGarage(); releaseHiRes(new Set([currentCarId, ...(duelRival ? [duelRival.id] : [])])); }
      lastMode = mode;
      if (pendingStill && photo) {
        const resolve = pendingStill;
        pendingStill = null;
        void exportPhoto(renderer.domElement, photo.ratio).then(resolve, () => resolve(null));
      }
      if (pendingCapture) {
        // Read the frame just drawn, in the same task (the drawing buffer is not preserved past it).
        const resolve = pendingCapture;
        pendingCapture = null;
        let url = '';
        try { url = renderer.domElement.toDataURL('image/jpeg', 0.92); } catch { /* lost context */ }
        // The governor's render scale comes back after the photo (taken at the quality's full resolution).
        if (load.scale < 1) { renderer.setPixelRatio(pixelRatio()); resize(); }
        resolve(url);
      }
    },
    setQuality(value) {
      quality = value;
      const base = baseQuality(value);
      renderer.setPixelRatio(pixelRatio());
      renderer.shadowMap.enabled = base === 'high';
      // R335: a finer shadow map on ULTRA (the old one is freed and the next frame allocates the new size).
      const shadowSize = shadowMapSize(value);
      if (sun.shadow.mapSize.x !== shadowSize) {
        sun.shadow.mapSize.set(shadowSize, shadowSize);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      setTextureSharpness(base, renderer.capabilities.getMaxAnisotropy());
      // R335: the generated textures of the next circuit build (setCircuit rebuilds when this changes).
      setCanvasDetail(value === 'ultra' ? ULTRA.canvasDetail : 1);
      if (lodUltra !== (value === 'ultra')) lodQualityReady = setLodUltra(value === 'ultra');
      world?.setQuality(base);
      sky.setQuality(base);
      effects.setQuality(base);
      impact.setQuality(base);
      rivalEffects.setQuality(base);
      resize();
    },
    setLoad(next) {
      const resized = next.scale !== load.scale;
      load = { ...next };
      post?.setSamples(msaaFor(load.msaa));
      world?.setReach(load.reach);
      effects.setDensity(load.smoke);
      rivalEffects.setDensity(load.smoke);
      if (resized) { renderer.setPixelRatio(pixelRatio()); resize(); }
    },
    setOverlay(next) { overlay = next; },
    setCinematic(enabled) { rig.setCinematic(enabled); },
    setCornerRoll(level) { rig.setCornerRoll(level); },
    setTwoWay(twoWay) { twoWayRoad = twoWay; world?.setTwoWay(twoWay); },
    async prepareRace(withTraffic, distance = 0) {
      await prepareMenu();
      closeGarage();
      releaseHiRes(new Set([currentCarId, ...(duelRival ? [duelRival.id] : [])]));
      for (const model of [chassis.children[0], rivalBody.children[0], ...packVisuals.map(car => car.model)]) trimCar(model);
      await Promise.all([world.ready, withTraffic ? prepareFleet() : undefined]);
      if (lodUltra !== (quality === 'ultra')) lodQualityReady = setLodUltra(quality === 'ultra');
      await lodQualityReady;
      // Let the countdown frame place both cars and configure their lights before compiling.
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      if (disposed) return;
      world.update(distance, 0, false, true);
      world.uploadScenery(renderer);
      // The loading UI continues animating while the GPU finishes the race's own queues.
      warmingRace = true;
      const target = renderer.getRenderTarget();
      const packVisibility = packVisuals.map(({ group }) => group.visible);
      for (const { group } of packVisuals) group.visible = true;
      try {
        let compile: Promise<unknown>;
        try {
          compile = Promise.all(raceRenderTargets().map(destination => {
            renderer.setRenderTarget(destination);
            return sceneryLighting.warmVariants(() => renderer.compileAsync(scene, camera));
          }));
        } finally { renderer.setRenderTarget(target); }
        await compile;
        // compileAsync only waits for each material's last variant: the others are still in the driver's queue.
        await programsLinked();
        if (disposed) return;
        await primePrograms();
        quietShadowSamplers();
        post?.warm(baseQuality(quality), air);
        await cardIdle();
      } finally {
        packVisibility.forEach((visible, index) => { if (packVisuals[index]) packVisuals[index].group.visible = visible; });
        warmingRace = false;
      }
    },
    leaveGarage: closeGarage,
    async rehearse(frames) {
      const from = performance.now();
      const report: Rehearsal = { rounds: 0, first: 0, last: 0, took: 0 };
      do {
        report.last = 0;
        for (const draw of frames) {
          if (disposed) return report;
          const start = performance.now();
          rehearsing = report.rounds === 0;
          try { draw(); }
          finally { rehearsing = false; }
          await cardIdle();
          report.last = Math.max(report.last, performance.now() - start);
          // One frame of the loading screen between two of the race.
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        }
        if (!report.rounds++) report.first = report.last;
        report.took = performance.now() - from;
      } while ((report.rounds < 2 || report.last > REHEARSAL.calm) && report.rounds < REHEARSAL.rounds && report.took < REHEARSAL.limit);
      return report;
    },
    setCircuit() {
      if (surfaceCircuit !== CIRCUIT) {
        surfaceCircuit = CIRCUIT;
        surfaceHeight = roadIrregularities(CIRCUIT.id, CIRCUIT.profile.length, CIRCUIT.lapLength);
        playerSuspension?.reset();
        rivalSuspension?.reset();
      }
      // R335: the same circuit is built again when the generated textures' detail changed (ULTRA on or off).
      if (!world) return Promise.resolve();
      if (worldCircuit === CIRCUIT && worldDetail === getCanvasDetail()) return circuitBuild;
      // The toon cache and the render lists would otherwise keep the old circuit's materials and objects alive.
      forgetToon(toonCache, collectResources(world.root).materials);
      world?.dispose();
      renderer.renderLists.dispose();
      world = buildWorld();
      const built = world;
      circuitBuild = built.ready.then(() => {
        if (disposed || built !== world) return;
        applySurfaces(built.root, toonCache, toonOptions);
      });
      // Convert what exists now too (the GLB props arrive with `ready`).
      applySurfaces(built.root, toonCache, toonOptions);
      post?.resetAir();
      cameraInitialized = false;
      return circuitBuild;
    },
    carLoading() {
      const waiting = lastMode === 'garage' && ((garageView.shot === 'turntable' && hiResWait !== null && !garageView.hideCar) || (garageView.shot === 'rival' && rivalWait !== null));
      if (!waiting || !cameraInitialized) return null;
      // The lens aims at the spot where the car stands (the view offset included in the projection).
      loadingPoint.copy(cameraTarget).project(camera);
      return { x: (loadingPoint.x + 1) / 2, y: (1 - loadingPoint.y) / 2 };
    },
    garageOrbit,
    garageCarStatus() {
      if (garageCarFailed) return 'unavailable';
      if (!cameraInitialized || hiResWait || !playerSource()) return 'loading';
      return 'ready';
    },
    setGarageView(view, playerCar = currentCarId) {
      if (view.paint) {
        const car = CARS.find(candidate => candidate.id === playerCar);
        if (car && (sessionPaint?.id !== playerCar || sessionPaint.color !== view.paint.color)) {
          sessionPaint = { id: playerCar, color: view.paint.color };
          if (playerCar === currentCarId) {
            for (const material of paintMaterials) material.color.set(view.paint.color ?? car.color);
            playerSource()?.configure(vehicleSetups.get(playerCar), view.paint.color);
          }
        }
      } else if (sessionPaint) {
        const car = CARS.find(candidate => candidate.id === sessionPaint?.id);
        sessionPaint = null;
        if (car?.id === currentCarId) {
          for (const material of paintMaterials) material.color.set(paintOverride.get(car.id) ?? car.color);
          playerSource()?.configure(vehicleSetups.get(car.id), paintOverride.get(car.id) ?? null);
        }
      }
      const studio = view.shot === 'turntable' || view.shot === 'rival';
      if (studioResolution !== studio) {
        studioResolution = studio;
        if (renderer.getPixelRatio() !== pixelRatio()) { renderer.setPixelRatio(pixelRatio()); resize(); }
      }
      const revealSelection = view.shot === 'turntable' && !view.hideCar
        && (garageView.shot !== 'turntable' || garageView.hideCar || playerCar !== currentCarId);
      if (view.shot !== garageView.shot || !!view.paint !== !!garageView.paint || !!view.configuring !== garageView.configuring
        || (view.distance ?? 170) !== garageView.distance) cameraInitialized = false;
      if (view.shot === 'showroom' && garageView.shot !== 'showroom') { runCar = ''; runEntry = 0; entryClock = -1; }
      // The garage opens with the car's nose toward screen right (3/4 front) and turns from there.
      if (view.shot === 'turntable' && garageView.shot !== 'turntable') turntableSpin = 0;
      if (view.shot === 'rival' && garageView.shot !== 'rival') rivalTrails.reset();
      if (view.shot !== 'rival') rivalWait = null;
      garageView = {
        shot: view.shot, paint: view.paint ?? null, configuring: !!view.configuring,
        inspect: !!view.inspect, clearFrame: !!view.clearFrame,
        distance: view.distance ?? 170, hideCar: !!view.hideCar, rival: view.rival ?? null,
      };
      if (revealSelection) {
        garageCarFailed = false;
        currentCarId = playerCar;
        void showCar(playerCar).catch(error => {
          if (garageView.inspect && currentCarId === playerCar) garageCarFailed = true;
          console.warn(error);
        });
      }
    },
    setCover(seed) {
      coverShot = seed === null ? null : coverShotFor(seed);
      cameraInitialized = false;
    },
    capturePhoto() {
      // R293: the magazine cover is shot at the quality's full resolution even when the governor lowered the scale.
      if (load.scale < 1) { renderer.setPixelRatio(pixelRatio() / load.scale); resize(); }
      return new Promise<string>(resolve => { pendingCapture?.(''); pendingCapture = resolve; });
    },
    startPhotoMode(settings) {
      post ??= createPost(renderer, scene, camera);
      photoPlayerVisible = carGroup.visible;
      photoCamera.open(camera, settings, lastMode === 'garage' && garageView.inspect);
    },
    stopPhotoMode() {
      if (!photoCamera.settings) return;
      photoCamera.close(camera);
      carGroup.visible = photoPlayerVisible;
      pendingStill?.(null);
      pendingStill = null;
    },
    resetPhotoCamera() { photoCamera.reset(); },
    movePhotoCamera(delta) { photoCamera.move(delta, carGroup.position); },
    photoInclination() { return photoCamera.inclination(camera); },
    focusPhotoCamera(x, y) { return photoCamera.focusAt(camera, scene, x, y); },
    captureStill() {
      if (!photoCamera.settings) return Promise.resolve(null);
      pendingStill?.(null);
      return new Promise<Blob | null>(resolve => { pendingStill = resolve; });
    },
    rearTyreOnScreen(side) {
      if (!carGroup.visible) return null;
      // wheelPoints: rear left, rear right, front left, front right (on the ground). The word bursts out of the
      // tyre itself: its hub height (~0.3 m), just outside the body on that side.
      const wheel = wheelPoints[side >= 0 ? 1 : 0];
      tyrePoint.copy(wheel).addScaledVector(effectRight, (side >= 0 ? 1 : -1) * 0.3);
      tyrePoint.y = wheel.y + 0.16;
      tyrePoint.project(camera);
      if (tyrePoint.z > 1 || Math.abs(tyrePoint.x) > 1.2 || Math.abs(tyrePoint.y) > 1.2) return null;
      return { x: (tyrePoint.x + 1) / 2, y: (1 - tyrePoint.y) / 2 };
    },
    setDriverInput(throttle, brake) { throttleInput = throttle; brakeInput = brake; },
    setStyleRank(rank) { styleRank = rank; },
    resize,
    resetView,
    debugView(view) { debugCamera = view; },
    debugSky() { return sky.state(); },
    debugMountainDepth(enabled) { mountainDepthEnabled = enabled; },
    debugFirstUse() {
      if (!firstUse) firstUse = [];
      watchFirstUse();
      return firstUse.splice(0);
    },
    debugPick(x, y) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(x, y), camera);
      return ray.intersectObjects(scene.children, true).slice(0, 6).map(hit => {
        const material = (Array.isArray((hit.object as THREE.Mesh).material) ? (hit.object as THREE.Mesh<THREE.BufferGeometry, THREE.Material[]>).material[0] : (hit.object as THREE.Mesh).material) as THREE.MeshBasicMaterial | undefined;
        const parents: string[] = [];
        for (let node = hit.object.parent; node && parents.length < 4; node = node.parent) parents.push(node.name || node.type);
        return { name: hit.object.name, type: hit.object.type, material: `${material?.type ?? ''} ${material?.name ?? ''}`, color: material?.color ? `#${material.color.getHexString()}` : '', parents: parents.join(' < '), distance: Math.round(hit.distance * 10) / 10 };
      });
    },
    debugThree() { return { renderer, scene, camera }; },
    debugLight() { return { surface: SURFACE_LIGHT, gloss: SURFACE_GLOSS, volumetric: VOLUMETRIC, air, post: POST, debugVolumetric: () => post?.volumetric }; },
    debugBody(id, skin, fresh) {
      const car = CARS.find(candidate => candidate.id === id), template = templates.get(id);
      if (!car || !template) return null;
      const ready = fresh ? undefined : borrowBody(car, template);
      const model = carModel(car, template, null, rivalSetup(car, null, skin), ready);
      return { model, source: sourceCarOf(model), borrowed: !!ready, giveBack: () => returnBody(model) };
    },
    debugBatches(on) {
      const cars: ReturnType<RaceRenderer['debugBatches']> = [];
      scene.traverse(object => {
        const source = sourceCarOf(object);
        if (!source) return;
        if (on !== undefined) source.batch.enable(on);
        object.updateMatrixWorld(true);
        cars.push({ car: source.id, parts: source.batch.parts, batches: source.batch.meshes.length, builds: source.batch.builds });
      });
      return cars;
    },
    debugGarage() {
      const shown = [...templates].find(([, template]) => template === shownTemplate)?.[0] ?? null;
      return { shown: chassis.visible ? shown : null, waiting: hiResWait, loaded: [...templates.keys()], built: preparedCars.size,
        asleep: [...preparedCars.keys()].filter(template => asleep.has(template)).length };
    },
    debugRoadAudit(from, to, step, playerDistance, elapsed) { return auditRoad(world, from, to, step, playerDistance, elapsed); },
    debugLeaks() {
      const reachable = collectResources(scene);
      for (const template of templates.values()) collectResources(template, reachable);
      for (const prepared of preparedCars.values()) collectResources(prepared.model, reachable);
      for (const template of lodTemplates.values()) collectResources(template, reachable);
      const groups = new Map<string, number>();
      let leaked = 0;
      for (const geometry of uploaded) {
        if (reachable.geometries.has(geometry)) continue;
        leaked++;
        const position = geometry.getAttribute('position');
        const kind = `${geometry.type} v${position?.count ?? 0} [${Object.keys(geometry.attributes).join(',')}]${geometry.index ? ' indexed' : ''}${geometry.name ? ` "${geometry.name}"` : ''}`;
        groups.set(kind, (groups.get(kind) ?? 0) + 1);
      }
      return { tracked: uploaded.size, reachable: reachable.geometries.size, leaked, groups: [...groups].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([kind, count]) => ({ kind, count })) };
    },
    /** R344: the performance overlay's readings, light (getStats builds much more): draw calls, triangles, programs, GPU objects, drawing buffer. */
    perfReadings() {
      renderer.getDrawingBufferSize(drawingSize);
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, programs: renderer.info.programs?.length ?? 0, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, width: drawingSize.x, height: drawingSize.y, ratio: renderer.getPixelRatio() };
    },
    getStats() {
      renderer.getDrawingBufferSize(drawingSize);
      return {
        calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, programs: renderer.info.programs?.length ?? 0,
        buffer: { width: drawingSize.x, height: drawingSize.y, ratio: +renderer.getPixelRatio().toFixed(3), load: { ...load } },
        // GPU objects alive and the hi-res car models held (checks that unloading frees them).
        memory: { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, hiResCars: templates.size, toonMaterials: toonCache.size, sharpness: textureSharpness(), ultra: { lodCars: lodUltraCars.size, shadowMap: sun.shadow.mapSize.x, msaa: post ? msaaFor(load.msaa) : 0, canvasDetail: getCanvasDetail(), worldDetail }, ...(gpuMeter ? { bytes: { gpu: gpuMeter.report(), ...cpuCopies() } } : {}) },
        effects: { ...effects.stats(), marks: skidMarks.laid },
        lighting: { fixtures: world?.fixtures.count ?? 0, lamps: sceneryLighting.stats() },
        vegetation: world?.vegetationStats() ?? null,
        scenery: world?.sceneryStats() ?? null,
        impact: impact.stats(),
        wrecks: { ...wreckFx.stats() },
        wheels: { player: wheels.length, rival: rivalWheels.length, trafficParts: trafficBatches.filter(batch => batch.wheel).length, angle: wheelAngle },
        traffic: { parts: trafficBatches.length, detail: trafficBatches.filter(batch => batch.reach < Infinity).length, drawn: trafficBatches.filter(batch => batch.mesh.visible).length },
        rival: { id: duelRival?.id ?? null, skin: duelRival ? rivalSource()?.skin ?? null : null, visible: rivalGroup.visible && !!duelFrame, marks: rivalMarks.laid, ...rivalEffects.stats() },
        packSkins: packVisuals.map(({ model }) => sourceCarOf(model)?.skin ?? null),
        body: { pitch: chassis.rotation.x, roll: chassis.rotation.z, jolt: { roll: +jolt.roll.toFixed(4), pitch: +jolt.pitch.toFixed(4) } },
        petals: {
          air: petals.object.visible ? petals.object.count : 0, shed: petalShed.live,
          lying: petalCarpet.carpet.petals.filter(petal => petal.state === 1).length,
          flying: petalCarpet.carpet.petals.filter(petal => petal.state === 2).length,
          crowns: crowns.length / 6,
        },
      };
    },
    dispose() {
      disposed = true;
      world?.dispose();
      clearPack();
      impact.dispose();
      exhaust.dispose();
      rivalExhaust.dispose();
      skidMarks.dispose();
      draco.dispose();
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      const textures = new Set<THREE.Texture>();
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry);
          for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
        } else if (object instanceof THREE.Sprite) materials.add(object.material);
      });
      materials.forEach(material => {
        for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
        material.dispose();
      });
      geometries.forEach(geometry => geometry.dispose());
      textures.forEach(texture => texture.dispose());
      vehicleReflections.dispose();
      roadSurface.dispose();
      environment.dispose();
      glowTexture.dispose();
      rearGlowTexture.dispose();
      sirens.dispose();
      rivalSirens.dispose();
      studio.dispose();
      parking.dispose();
      wake.dispose();
      rivalWake.dispose();
      lightTrails.dispose();
      rivalTrails.dispose();
      airTrails.dispose();
      rivalAirTrails.dispose();
      petals.dispose();
      petalShed.dispose();
      petalCarpet.dispose();
      trafficLightGeometry.dispose();
      (trafficLights.material as THREE.Material).dispose();
      post?.dispose();
      warmTarget.dispose();
      (warmScene.overrideMaterial as THREE.Material).dispose();
      warmSun.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
