import { renderCredits } from './ui/credits';
import { loadingPhoto } from './ui/loadingPhotos';
import { content } from './content/catalog';
import { CARS, byPower, LAUNCH, STAGES, TOTAL_DISTANCE, applyLaunch, carById, carTitle, createGame, getResultRank, revInPlace, shiftGear, type GameState, type GameEvent, type Transmission, type GameInput } from './game';
import { paintColor } from './paints';
import { vehicleYears } from './content/proceduralGarage';
import { FACTORY_SETUP, selectedVehicleSkin, vehicleEditions, vehicleOptions, vehicleSkins, type VehicleSetup } from './content/vehicleSetup';
import { loadVehicleControls, saveVehicleControls } from './vehicleControls';
import { createRaceRenderer, type Rehearsal, type RivalView, type ViewMode } from './renderer';
import { ROSSO_TRACK, getRoadSample } from './track';
import { BROKEN_KMH } from './trackPieces';
import { CIRCUIT, CIRCUITS, circuitCourse, circuitTime, selectCircuit, tunnelRushAt } from './circuits';
import { LANES, createTraffic, resetTraffic } from './traffic';
import { createLegacySimulation, createSimulation, requestedModel, type Simulation } from './simulation';
import { COMMON, getHandling } from './physics/handling';
import { CAMERA_PRESETS, CORNER_ROLL, DEFAULT_CAMERA } from './render/camera';
import { RUMBLE, createRumble } from './rumble';
import { instability, leanAmount, twoWheelImpact } from './twoWheel';
import { createRaceAudio, type MusicTrackInfo, type RivalSound, type Volumes } from './audio';
import { createEurobeatRadio } from './audio/music';
import { synthesizeBuffer } from './audio/synth/client';
import { RACE_TRACKS } from './audio/synth/songs';
import { DEFAULT_VOLUMES, VOLUMES_VERSION, migrateVolumes } from './audio/mixer';
import { PAD, PAD_BINDABLE, assignPadButton, createInput, keyLabel, loadBindings, loadInputDevice, loadPadBindings, padButtonLabel, padButtonPair, saveBindings, saveInputDevice, savePadBindings, type Action, type GearAction, type TouchControl } from './input';
import { browserGamepads, isWheelDevice, loadRacingWheel } from './racingWheel';
import { showWheelSetup } from './ui/wheelSetup';
import { createPauseMenu, type MenuEdge, type PauseInfo } from './ui/pauseMenu';
import { createPhotoMenu } from './ui/photoMenu';
import { createGarageShowroom } from './ui/garageShowroom';
import { GAME_LABEL, circuitShot, createArcadeMenu, isPointRaceGame, menuPictures, skinPictures, rivalsForGame, type ArcadeMenu, type GameType, type MenuScreen } from './ui/arcadeMenu';
import { ROAD_OBSTACLES } from './obstacles';
import { ROLLING_START, createBattleSession, gridLanes, placeOnGrid, type BattleSession, type BattleStepResult } from './battle/session';
import { drawCircuitEntrants, drawRivals, PACK_INTRO_SECONDS, type PackRace } from './battle/packRace';
import type { BattleState } from './battle/rules';
import { raceLap } from './tracks/closedCircuit';
import { rollingIntroAt } from './render/rollingIntroCamera';
import { ARRIVAL, VERSUS_ROLL, arrivalPose, launchSpread, rivalLaunchPedal, rivalLaunchShare, versusRoll, type ArrivalShot } from './battle/arrival';
import { createRivalCard } from './ui/rivalCard';
import { createTalk, createTalkMemory, introSeconds, sayIntro, sayLine, type TalkState } from './battle/talk';
import { ALL_RIVALS, isRival, migrateRivalId, rivalAccent, rivalById, rivalCar, rivalPaint, type RivalProfile } from './battle/rivals';
import { duelCar, duelRivalCar } from './battle/match';
import type { MistakeKind } from './ai/mistakes';
import { createBattleHud, type BattleHudDriver } from './ui/battleHud';
import { VERSUS, createVersusScreen } from './ui/versusScreen';
import { createBattleResult, FINISH_TEXT } from './ui/battleResult';
import type { CourseConfig } from './courses';
import { createResultScreen } from './ui/resultScreen';
import { START_LIGHTS, createStartLights, lightPhase } from './ui/startLights';
import { createLoadingScreen, type LoadingControls } from './ui/loadingScreen';
import { createPadToast } from './ui/padToast';
import { createMobileWarning } from './ui/mobileWarning';
import { warmOverlays, type WarmOverlays, type WarmStage } from './ui/warmOverlays';
import { BOOT, carsFrom, createBootScreen, holdPictures } from './ui/bootScreen';
import { MENU_WARM, rehearseMenus } from './ui/warmMenus';
import { type MeterType } from './ui/meters';
import { PERF_KEYS, createPerfOverlay } from './ui/perfOverlay';
import { createSpeedLines } from './render/speedLines';
import { createDraftMeter } from './ui/draftMeter';
import { clampStep, createFrameGovernor, holdGovernor, loadSteps, stepGovernor, type RenderLoad } from './render/frameGovernor';
import { QUALITY_LABEL, ULTRA, baseQuality, parseQuality } from './render/quality';
import { DEFAULT_HANDICAP, parseHandicap, setHandicapSlider } from './battle/handicap';
import { setCanvasDetail } from './world/common';
import { TRAFFIC_POOL } from './physics/trafficPool';
import { createHudPreferences } from './ui/hudPreferences';
import { createCurveWarnings } from './curveWarnings';
import { createHud } from './ui/hud';
import { STYLE_RANKS, createSkillChain, stepSkills, type SkillEvent } from './skills';
import { createCoverShot } from './ui/coverShot';
import { createOnomatopoeia, type SfxKind } from './ui/onomatopoeia';
import { DRIFT_CALL_WORDS, createDriftCaller, createDriftCallView, placeDuelCall } from './ui/driftCall';
import { BATTLE_CALLS, createBattleCaller, type BattleCallKind } from './battle/calls';

const getElement = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing UI: ${id}`);
  return element as T;
};
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const formatNumber = (value: number) => Math.floor(value).toLocaleString('en-US');
const setText = (id: string, value: string) => {
  const element = getElement(id);
  if (element.textContent !== value) element.textContent = value;
};
const setHidden = (id: string, hidden: boolean) => getElement(id).classList.toggle('hidden', hidden);
const getSaved = (key: string, fallback: string): string => {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
};
const setSaved = (key: string, value: string) => {
  try { localStorage.setItem(key, value); } catch { /* Private browsing can reject storage. */ }
};
const PERSONALITIES = new Map(CARS.map(car => [car.id, {
  year: vehicleYears.get(car.id) ?? '',
  line: car.subtitle,
  handling: '',
}]));
const parseGameType = (value: string): GameType =>
  value === 'race' || value === 'race4' || value === 'grid' || value === 'laps'
    ? (value === 'laps' ? 'grid' : value) : 'challenge';

selectCircuit(getSaved('rosso-circuit', 'forja-solar'));

const audio = createRaceAudio(loadVolumes(), id => getVehicleSetup(id).skin);

/** Saved per-bus volumes (SONS in the pause menu and the options), falling back to the default mix (R266). */
function loadVolumes(): Volumes {
  try {
    return migrateVolumes(JSON.parse(localStorage.getItem('rosso-volumes') ?? '{}') as Partial<Volumes> & { v?: number });
  } catch { return { ...DEFAULT_VOLUMES }; }
}
let selectedCar = carById(getSaved('rosso-procedural-car', CARS[0].id)).id;
let transmission: Transmission = getSaved('rosso-transmission', 'manual') === 'auto' ? 'auto' : 'manual';
let state = createGame(selectedCar, transmission);
const traffic = createTraffic(undefined, { ...circuitCourse('free').traffic, count: 0, oncomingLanes: [], wrongWay: false });
const FIXED_STEP = 1 / 120;
/** Vehicle model: Rapier physics by default, `?model=legacy` for the original road-space model. */
let simulation: Simulation = createLegacySimulation();
let physicsReady = false;
const DEBUG = new URLSearchParams(location.search).has('debug');
/** `?debug&fxTier=5`: preview the smoke and fire at a high multiplier on any drift. */
const FX_TIER = DEBUG ? Number(new URLSearchParams(location.search).get('fxTier') ?? 0) : 0;
/** Player values captured before each fixed step; rendering interpolates toward the current state. */
const previousPose = { distance: 0, lateral: 0, slip: 0, yawOffset: 0, steering: 0, speed: 0, airHeight: 0, airRoll: 0 };
const renderState: GameState = { ...state };
let interpolationAlpha = 1;
let mode: ViewMode = 'garage';
let pausedMode: ViewMode = 'race';
/** Start lights (R180): seconds into the sequence and the lamp last shown (−1 none yet). */
let startTime = 0;
let shownLight = -1;
/** ?debug only: a fixed pedal at the start lights (launch checks), or null for the player's throttle. */
let debugPedal: number | null = null;
/** The view of the race in progress: every start goes back to the default (R399), so it is not saved. */
const DEFAULT_CAMERA_MODE = CAMERA_PRESETS.findIndex(preset => preset.id === DEFAULT_CAMERA);
let cameraMode = DEFAULT_CAMERA_MODE;
let assetReady = false;
/** R411: the first loading screen is up, with the menus being warmed under it: no key, no sound, nothing saved. */
let booting = true;
let previewSeed: number | undefined;
let loadingFailed = false;
const quality = parseQuality(getSaved('rosso-quality', 'high'));
// R335: the first circuit is drawn with the saved quality's texture detail (no second build when ULTRA is applied).
setCanvasDetail(quality === 'ultra' ? ULTRA.canvasDetail : 1);
let soundPreferred = getSaved('rosso-sound', 'true') !== 'false';
let cinematicEnabled = getSaved('rosso-cinematic', 'true') !== 'false';
/** Camera roll in corners (0 off, 1 light, 2 strong) and controller vibration (0 off .. 3 strong). */
const clampLevel = (value: number, max: number, fallback: number) => Number.isFinite(value) ? Math.max(0, Math.min(max, Math.round(value))) : fallback;
let cameraRollLevel = clampLevel(Number(getSaved('rosso-camera-roll', '1')), CORNER_ROLL.levels.length - 1, 1);
let rumbleLevel = clampLevel(Number(getSaved('rosso-rumble', '2')), RUMBLE.levels.length - 1, 2);
const rumble = createRumble();
rumble.setLevel(rumbleLevel);
function setCameraRoll(level: number): void {
  cameraRollLevel = clampLevel(level, CORNER_ROLL.levels.length - 1, 1);
  renderer.setCornerRoll(cameraRollLevel);
  setSaved('rosso-camera-roll', String(cameraRollLevel));
}
function setRumbleLevel(level: number): void {
  rumbleLevel = clampLevel(level, RUMBLE.levels.length - 1, 2);
  rumble.setLevel(rumbleLevel);
  setSaved('rosso-rumble', String(rumbleLevel));
  // A short buzz so the player feels the new level.
  rumble.pulse('shift', 1.4);
  rumble.update(1 / 60, { active: true, speedKmh: 0, drifting: false, slip: 0, scraping: false, offRoad: false });
}

// Assigned once the DOM handlers exist (see createPauseMenu / createArcadeMenu below).
let pauseMenu: ReturnType<typeof createPauseMenu>;
let photoMenu: ReturnType<typeof createPhotoMenu>;
let garageShowroom: ReturnType<typeof createGarageShowroom>;
let menu: ArcadeMenu | undefined;
let lastCourse: CourseConfig = circuitCourse('free');
let loadProgress = 0;
let bestScore = Number(getSaved('rosso-best', '0')) || 0;
let lastTimestamp = 0;
/** The speed vignette's opacity on screen (written only when it changes). */
let shownVignette = '';
const governor = createFrameGovernor(0);
let measuredRace = false;
/** A load of the governor: the renderer's part, and the HUD's frosted glass (off: body.hud-lite). */
function applyLoad(load: RenderLoad): void {
  renderer.setLoad(load);
  document.body.classList.toggle('hud-lite', !load.hudBlur);
}
/** Stops the loading screen's invisible overlay warm-up (R293) if it is still running. */
let warm: WarmOverlays | null = null;
let accumulator = 0;
let hudAccumulator = 0;
let mapAccumulator = 0;
let notificationExpires = 0;
let bannerExpires = 0;
let frameCount = 0;
/** OutRun 2 style controls: keyboard (arrows + X/Z and WASD), both gamepad layouts and touch. */
const controls = createInput({ bindings: loadBindings(), padBindings: loadPadBindings(), racingWheel: loadRacingWheel(),
  vehicleBindings: loadVehicleControls() });
/** R336: the device chosen on CONTROLS (TECLADO / JOYSTICK) gives the button glyphs until another one is used. */
let inputDevice = loadInputDevice();
controls.preferDevice(inputDevice);
const touchButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-input]'));
/** Race HUD (gauges, stage line, skill chain, style rank) and the skill chain it shows. */
const hudPreferences = createHudPreferences(getSaved, setSaved);
const hud = createHud(getElement('hud'));
hud.setDriftBox(hudPreferences.get('drift'));
const curveWarnings = createCurveWarnings(tone => audio.playCurveWarning(tone));
/** Drift calls (R202): GO!, KEEP IT!… now and then in a long drift. */
const driftCaller = createDriftCaller();
const driftCallView = createDriftCallView(getElement('hud'));
// The duel's calls (R216): the same text system as the drift calls, a second word slot higher up.
const battleCaller = createBattleCaller((Date.now() & 0xffff) + 7);
const battleCallView = createDriftCallView(getElement('hud'), 'duel');
/** The side the next shared duel call shows on (R256): they take turns, left and right. */
let sharedCallSide = 1;
/** Tests only: hold the player's slipstream charge at this value (null: the physics decides). */
let debugDraft: number | null = null;
/** The stylish rank on the HUD (R183): hidden unless the player turned it on in the pause menu. */
// Off by default (R183/R194); a new key, so a value saved while testing the old builds does not turn it on.
let styleRankVisible = getSaved('rosso-hud-style-rank', '0') === '1';
hud.setStyleVisible(styleRankVisible);
const startLights = createStartLights(getElement('hud'));

// ---------- Rival races ----------
let gameType: GameType = parseGameType(getSaved('rosso-game-type', 'challenge'));
let battleBoost = getSaved('rosso-battle-boost', 'true') !== 'false';
const handicap = parseHandicap(getSaved('rosso-handicap', ''));
const boostShadow = DEBUG && new URLSearchParams(location.search).has('boostShadow');
/** Rivals beaten (the WIN stamps; all of them bring out the masked drivers, both of those their leader). Stamps of the
 * first roster (R211) carry over to who took each place (R213). */
const rivalWins = new Set<string>((() => {
  try { const list: unknown = JSON.parse(getSaved('rosso-procedural-battle-wins', '[]')); return Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string' && isRival(id)).map(migrateRivalId) : []; } catch { return []; }
})());
const saveWins = () => setSaved('rosso-procedural-battle-wins', JSON.stringify([...rivalWins]));
/** The duel running (null in the TIME ATTACK), the rival's last pedals, its pose before the last fixed step. */
let session: BattleSession | null = null;
let rivalInput: GameInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
/** Debug (R342): the player's inputs from a script (`__rossoDebug.drive`), in place of the keyboard and pad. */
let debugDrive: GameInput | null = null;
/** R342: skip the 3D under the title's print (false: draw it anyway, for the A/B of `__rossoDebug.titleCover`). */
let titleCover = true;
/** The 3D scene was not drawn this frame (under the title's cover): the performance overlay says so (R344). */
let sceneCovered = false;
const rivalPrevious = { distance: 0, lateral: 0, slip: 0, yawOffset: 0, steering: 0, speed: 0, airHeight: 0, airRoll: 0 };
let rivalRenderState: GameState | null = null;
const extraRivalPrevious: GameState[] = [];
const extraRivalRender: GameState[] = [];
let packIntroIndex = -1;
let battleFinished = false;
let leadCalloutAt = 0;
/** Dialogue selection for the rival's arrival and results. */
let rivalDialogue: TalkState | null = null;
const talkMemory = createTalkMemory();
/** The pre-race line (R228): the phone rings this long after the license card comes in, once the card has
 * landed (R239); the scene waits for the message to be read. */
const ARRIVAL_TALK_AT = 0.8;
let arrivalLines: string[] = [];
let rollingIntroEnd = 0;
let rollingIntroIndex = -1;
let rollingFraming = rollingIntroAt(0);
let arrivalEnd: number = ARRIVAL.length;
/**
 * The rival's arrival at the start line (R212): seconds into the scene, the cues already played, the rival as
 * drawn and heard meanwhile (its real state waits on the grid), its pedals; then the revs it holds for the green
 * (a share of its redline, by its level; the debug hook can fix it).
 */
let arrivalTime = 0;
const arrivalCues = new Set<string>();
let arrivalState: GameState | null = null;
let arrivalInput: GameInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
/** The VS screen's roll-in (R220): both cars as shown while they come up to the line together. */
let versusPlayer: GameState | null = null;
let versusRival: GameState | null = null;
let versusBrake = 0;
let versusImpact = false;
let arrivalShot: ArrivalShot = 'approach';
let rivalShare = 0.655;
let debugRivalShare: number | null = null;
const battleHud = createBattleHud(getElement('hud'));
const rivalCard = createRivalCard(document.body, cue => audio.playBattle(cue === 'ring' ? 'phone' : 'message'));
const versus = createVersusScreen(getElement('versus-overlay'));
// R187: "NOW LOADING" with the controls before every race; R185: the controller notice at the bottom.
const loading = createLoadingScreen();
const padToast = createPadToast();
// R279: not made for phones — on a screen that size, a notice says so (with a button to go on anyway).
const mobileWarning = createMobileWarning();
/** The loading screen is up: the start lights wait for it. */
let raceLoading = false;
/** A song that started under the NOW LOADING screen, announced when the screen leaves (R289). */
let unannouncedTrack: MusicTrackInfo | null = null;
let loadingTip = 0;
let skillChain = createSkillChain();
/** Manga sound effects beside the car during drifts (subtle, not on every drift). */
// Words burst from above the rear tyre on the side the tail swings out to (renderer is created below).
const sfx = createOnomatopoeia(getElement('sfx-layer'), side => renderer?.rearTyreOnScreen(side) ?? null, undefined,
  document.querySelector<HTMLElement>('#hud .rh-cluster'));
/** Goal photo on a drift magazine cover, shown between the goal and the result screen. */
const cover = createCoverShot(getElement('cover-overlay'));
/** True from the goal until the cover photo is taken: input is swallowed meanwhile. */
let coverPending = false;
let coverTimer = 0;
let input: GameInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
const infoDialog = getElement<HTMLDialogElement>('info-dialog');

function showError(message: string): void {
  setText('error-message', message);
  setHidden('error-overlay', false);
}

let renderer: ReturnType<typeof createRaceRenderer>;
let wasScraping = false;
try {
  renderer = createRaceRenderer(getElement('viewport'), (loaded, total) => {
    loadProgress = Math.min(99, loaded / Math.max(1, total) * 100);
    if (!assetReady) menu?.setLoading(loadProgress, false);
  }, { initialCar: selectedCar, onThumbnail: () => menu?.refresh(), meter: DEBUG && new URLSearchParams(location.search).has('meter') });
} catch (error) {
  console.error(error);
  getElement('reload-button').addEventListener('click', () => location.reload());
  showError('WebGL 2 could not start. Turn on hardware acceleration in your browser settings and reload.');
  throw error;
}

/** Subtle white arcade speed streaks over the 3D view (Auto Modellista style). */
const speedLines = createSpeedLines(getElement('viewport'));
renderer.setOverlay(speedLines.overlay);
/** The DRAFTING counter and the slipstream's vignette (R292). */
const draftMeter = createDraftMeter(getElement('hud'), getElement('viewport'));

/** Paint chosen per car in the car select (← / →), kept across sessions; absent means the factory colour. */
const PAINT_KEY = 'rosso-procedural-paints';
const carPaints: Record<string, string> = (() => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(PAINT_KEY) ?? '{}');
    return saved && typeof saved === 'object' ? saved as Record<string, string> : {};
  } catch { return {}; }
})();
for (const car of CARS) {
  const color = paintColor(car, carPaints[car.id]);
  if (carPaints[car.id] && (car.procedural || color !== car.color)) renderer.setPaint(car.id, color);
  else delete carPaints[car.id];
}
function getPaint(carId: string): string | null {
  const car = CARS.find(candidate => candidate.id === carId);
  if (!car) return null;
  const color = paintColor(car, carPaints[carId]);
  return carPaints[carId] && (car.procedural || color !== car.color) ? color : null;
}
function setPaint(carId: string, color: string | null): void {
  const car = CARS.find(candidate => candidate.id === carId);
  if (!car) return;
  const next = color ? paintColor(car, color) : car.color;
  const chosen = color && (car.procedural || next !== car.color) ? next : null;
  if (chosen) carPaints[carId] = chosen; else delete carPaints[carId];
  renderer.setPaint(carId, chosen);
  try { localStorage.setItem(PAINT_KEY, JSON.stringify(carPaints)); } catch { /* storage full or blocked */ }
}

const VEHICLE_SETUP_KEY = 'rosso-procedural-variants';
const vehicleSetups: Record<string, VehicleSetup> = (() => {
  try {
    const parsed: unknown = JSON.parse(getSaved(VEHICLE_SETUP_KEY, '{}'));
    if (!parsed || typeof parsed !== 'object') return {};
    const saved = parsed as Record<string, Partial<VehicleSetup>>;
    return Object.fromEntries(CARS.flatMap(car => {
      const setup = saved[car.id];
      if (!setup) return [];
      const migrated = car.id === 'porsche-917k' && setup.edition === 'livery';
      const edition = migrated ? 'original' : setup.edition;
      if (!edition || !vehicleEditions(car.id).some(choice => choice.id === edition)) return [];
      const skin = migrated ? 'livery' : vehicleSkins(car.id).find(choice => choice.id === setup.skin)?.id;
      const options = Object.fromEntries(vehicleOptions(car.id).flatMap(option => {
        const value = setup.options?.[option.id];
        return typeof value === 'boolean' ? [[option.id, value]] : [];
      }));
      return [[car.id, { edition, ...(skin ? { skin } : {}), options }]];
    }));
  } catch { return {}; }
})();

for (const [id, setup] of Object.entries(vehicleSetups)) renderer.setVehicleSetup(id, setup);
function getVehicleSetup(id: string): VehicleSetup { return vehicleSetups[id] ?? FACTORY_SETUP; }
function setVehicleSetup(id: string, setup: VehicleSetup): void {
  const previous = getVehicleSetup(id);
  if (previous.edition !== setup.edition || selectedVehicleSkin(id, previous)?.id !== selectedVehicleSkin(id, setup)?.id) setPaint(id, null);
  vehicleSetups[id] = setup;
  setSaved(VEHICLE_SETUP_KEY, JSON.stringify(vehicleSetups));
  renderer.setVehicleSetup(id, setup);
}

function setSound(enabled: boolean): void {
  soundPreferred = enabled;
  audio.setEnabled(enabled);
  document.body.classList.toggle('sound-enabled', enabled);
  getElement('sound-button').setAttribute('aria-label', enabled ? 'Mute' : 'Unmute');
  getElement('sound-button').setAttribute('title', enabled ? 'Som ativado' : 'Som desativado');
  setSaved('rosso-sound', String(enabled));
}


function setTransmission(next: Transmission): void {
  transmission = next;
  setSaved('rosso-transmission', next);
}

function configureQuality(): void {
  renderer.setQuality(quality);
  applyLoad(loadSteps(quality)[governor.step]);
  speedLines.setQuality(baseQuality(quality));
}

async function setCar(id: string): Promise<void> {
  if (!CARS.some(candidate => candidate.id === id)) return;
  const car = carById(id);
  selectedCar = car.id;
  if (!booting) setSaved('rosso-procedural-car', car.id);
  if (mode === 'garage') {
    state = createGame(car.id, transmission);
    return;
  }
  try { await renderer.setCar(car.id); }
  catch (error) {
    console.error('Vehicle loading error', error);
    showError('The car model failed to load. Reload the page to try again.');
  }
}

function resetInputs(): void {
  controls.reset();
  touchButtons.forEach(button => button.classList.remove('pressed'));
  input = { throttle: 0, brake: 0, steer: 0, handbrake: false };
}

function showNotification(title: string, detail = '', duration = 2.4): void {
  setText('notification-title', title);
  setText('notification-detail', detail);
  notificationExpires = performance.now() + duration * 1000;
  getElement('notification').classList.add('visible');
}

function showBanner(overline: string, main: string, caption: string, seconds = 2.5): void {
  setText('banner-overline', overline);
  setText('banner-main', main);
  setText('banner-caption', caption);
  getElement('race-banner').classList.toggle('long', main.length > 5);
  setHidden('race-banner', false);
  bannerExpires = performance.now() + seconds * 1000;
}

function setRacingUI(active: boolean): void {
  document.body.classList.toggle('racing', active);
  setHidden('garage', active);
  setHidden('hud', !active);
  setHidden('touch-controls', !active);
  if (!active) {
    startLights.hide();
    setHidden('race-banner', true);
    getElement('notification').classList.remove('visible');
    getElement('speed-vignette').style.opacity = '0';
    shownVignette = '0';
  }
}

/** Tips under the controls on the loading screen (R187), by circuit kind. */
const LOADING_TIPS = {
  road: [
    'Tap the brake while holding the throttle on corner entry to start a drift.',
    'Downshift and quickly shift back up to start a shift-lock drift.',
    'A close pass earns points and builds the style chain.',
    'Shift when the tachometer lights up for a perfect-shift boost.',
    'Hold the revs in the green zone for a strong launch.',
  ],
  straight: [
    'On the straight, shift when the tachometer lights up to build speed.',
    'Against oncoming traffic, change lanes early and aim for the gaps.',
    'Close passes earn points and extend the style timer.',
    'Hold the revs in the green zone for a strong launch.',
  ],
};

function pointToPointLength(start: number): number {
  return TOTAL_DISTANCE - start;
}

let nextControlScan = 0;
function loadingControls(): LoadingControls {
  const profile = controls.racingWheel;
  const pads = browserGamepads().filter((pad): pad is Gamepad => !!pad && pad.connected !== false);
  const pad = controls.connectedPad();
  const preferPad = pad && controls.device === 'gamepad' && !controls.wheelName;
  const wheel = preferPad ? undefined : pads.find(input => input.id === profile?.axes.steering.device) ?? pads.find(input => isWheelDevice(input.id, null));
  return {
    device: wheel || pad ? 'gamepad' : controls.device === 'touch' || matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard',
    padStyle: pad?.kind === 'playstation' ? 'playstation' : 'xbox',
    name: (wheel ?? pad)?.id.split(' (')[0],
    wheel: !!wheel,
    profile: wheel && profile?.axes.steering.device === wheel.id ? profile : undefined,
    attached: wheel ? pads.map(input => input.id) : undefined,
    bindings: controls.bindings,
    padBindings: controls.padBindings,
  };
}

/** When each part of the last NOW LOADING was done (ms since it came up): `__rossoDebug.loadTimes()`. */
let loadTimes: Record<string, number> = {};
let loadFrom = 0;
const loadMark = (name: string) => { loadTimes[name] = Math.round(performance.now() - loadFrom); };
function showLoading(course: CourseConfig, duel?: string): void {
  loadTimes = {};
  loadFrom = performance.now();
  const tips = CIRCUIT.straight ? LOADING_TIPS.straight : LOADING_TIPS.road;
  const car = CARS.find(candidate => candidate.id === selectedCar) ?? CARS[0];
  raceLoading = true;
  unannouncedTrack = null;
  loading.show({
    ...loadingControls(),
    circuit: CIRCUIT.name,
    photo: loadingPhoto(CIRCUIT.id, circuitShot(CIRCUIT.id)),
    course: duel ? `${course.name} · ${duel}` : course.name,
    car: `${car.brand.toUpperCase()} ${car.name.toUpperCase()} · ${transmission === 'manual' ? 'MT' : 'AT'}`,
    tip: duel && (gameType === 'grid' || isPointRaceGame(gameType)) ? 'Você já entra em velocidade. Procure espaço para ultrapassar.'
      : duel ? 'Hold your revs in the PERFECT zone until green. Your rival is aiming for a perfect launch too.'
      : tips[loadingTip++ % tips.length],
  }, () => {
    // R299: the rehearsed interface goes before the loading screen fades, never seen through it.
    warm?.stop();
    loadMark('left');
    audio.playUi('confirm');
  });
}

async function startRace(course = lastCourse, playStartCue = false, options: { reuseRivals?: boolean; rival?: string } = {}): Promise<void> {
  if (raceLoading || !assetReady || !physicsReady || loadingFailed || (mode !== 'garage' && mode !== 'paused' && mode !== 'result')) return;
  if (Boolean(CIRCUIT.lapLength) !== (gameType === 'grid')) {
    const compatible = CIRCUITS.find(circuit => Boolean(circuit.lapLength) === (gameType === 'grid'));
    if (compatible) {
      selectCircuit(compatible.id);
      course = circuitCourse('free');
    }
  }
  photoMenu?.close();
  garageShowroom?.close();
  const allowedCar = carById(selectedCar);
  if (allowedCar.id !== selectedCar) void setCar(allowedCar.id);
  if (playStartCue) {
    audio.cutMenuMusic();
    audio.playRev(selectedCar);
  }
  lastCourse = course;
  const count = simulation.model === 'legacy' ? 0 : rivalsForGame(gameType);
  const previous = options.reuseRivals && session
    ? session.pack?.rivals.map(entry => entry.profile) ?? [session.setup.rival]
    : [];
  const rivals = !count ? [] : gameType === 'grid' ? drawCircuitEntrants(selectedCar)
    : previous.length === count ? previous : drawRivals(count, options.rival ? rivalById(options.rival) : undefined, Math.random, selectedCar);
  const [profile, ...others] = rivals;
  const pack = others.length > 0;
  resetInputs();
  infoDialog.close();
  setHidden('pause-overlay', true);
  results.hide();
  clearBattle();
  closeCover();
  sfx.clear();
  showLoading(course, profile ? GAME_LABEL[gameType] : undefined);
  renderer.leaveGarage(rivals.map(entry => entry.carId));
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  try {
    simulation.setTrack(ROSSO_TRACK);
    await Promise.all([
      renderer.setCircuit(),
      renderer.setCar(selectedCar, true),
    ]);
  } catch (error) {
    raceLoading = false;
    loading.hide();
    console.error('Race scenery unavailable', error);
    showError('The race scenery failed to load. Reload the page to try again.');
    return;
  }
  loading.stepDone('circuit');
  loadMark('circuit');
  const run = { straight: !!CIRCUIT.straight, wrongWay: false };
  state = createGame(selectedCar, transmission, previewSeed, 0, circuitTime(CIRCUIT, course.time), true, {
    ...run, rules: profile ? 'battle' : 'challenge',
  });
  if (profile) state.car = duelCar(state.car);
  const grid = content.tracks[CIRCUIT.id]?.grid;
  if (grid) {
    state.distance = state.courseStart = isPointRaceGame(gameType) ? 0 : grid.distance;
    state.lateral = grid.solo;
  }
  let rival: GameState | null = null;
  const makeRival = (entry: RivalProfile, index: number) => {
    const car = duelRivalCar(rivalCar(entry), state.car);
    return createGame(entry.carId, entry.transmission, (state.rngState ^ 0x5bd1e995 ^ index * 8191) >>> 0, 0, circuitTime(CIRCUIT, course.time), true, { ...run, rules: 'ai', car });
  };
  const extras = others.map((entry, i) => ({ profile: entry, state: makeRival(entry, i + 1), handling: getHandling(entry.carId) }));
  if (profile) {
    rival = makeRival(profile, 0);
    // R212: both cars stopped side by side at the start line, in two neighbouring lanes of our way.
    placeOnGrid(state, rival, grid ?? gridLanes(LANES, []));
    rival.rpm = LAUNCH.idle;
    for (const [i, entry] of extras.entries()) {
      entry.state.distance = state.distance - 10 * (i + 1);
      entry.state.lateral = rival.lateral;
    }
  }
  resetTraffic(traffic, state.rngState, state.distance);
  renderer.setTwoWay(false);
  const duel = profile ? simulation.duel() : null;
  if (duel && rival && profile) {
    duel.reset([state, rival, ...extras.map(entry => entry.state)], traffic);
    session = createBattleSession(duel, state, rival, traffic, ROSSO_TRACK, getHandling(profile.carId), {
      rule: 'race',
      rival: profile, boost: boostShadow ? 'shadow' : battleBoost ? 'battle' : 'off', handicap,
      oncoming: [], seed: state.rngState,
      pack: pack ? { others: extras, lanes: LANES } : undefined,
    });
    battleFinished = false;
    captureRivalPose();
    if (rollingStart()) planRollingStart();
    rivalDialogue = pack ? null : createTalk(profile.id, (state.rngState ^ 0x6d2b79f5) >>> 0, talkMemory, driverName());
  } else simulation.reset(state, traffic);
  capturePreviousPose();
  interpolationAlpha = 1;
  setCameraMode(DEFAULT_CAMERA_MODE);
  renderer.resetView();
  mode = 'countdown';
  pausedMode = 'race';
  // The start lights come on once the loading screen leaves (in a duel after the VS screen and the rival's
  // arrival); the car waits at the line at idle.
  startTime = 0;
  shownLight = -1;
  state.rpm = LAUNCH.idle;
  startLights.hide();
  accumulator = 0;
  hudAccumulator = 1;
  mapAccumulator = 1;
  setRacingUI(true);
  menu?.hide();
  skillChain = createSkillChain();
  draftMeter.reset();
  curveWarnings.reset();
  hud.reset();
  hud.setCar(state);
  if (session) {
    battleHud.show(gameType === 'grid' ? 'grid' : 'race', rivals.map(entry => ({ name: entry.nick, car: rivalCar(entry).name })));
  }
  // R293, R412: the start's interface rehearsed unseen until the loading screen leaves: its first time costs a long frame.
  warm?.stop();
  const rehearsal = warm = warmOverlays(warmStage(rivals.map(entry => ({ name: entry.nick, car: rivalCar(entry).name }))), state, skillChain);
  driftCaller.reset();
  driftCallView.clear();
  battleCaller.reset();
  battleCallView.clear();
  audio.newRace();
  audio.start().then(() => { setSound(soundPreferred); audio.playUi('start'); }).catch(() => setSound(false));
  try {
    const modelsReady = (session && profile ? Promise.all([
      renderer.setRival(profile.carId, rivalPaint(profile), profile.skin),
      renderer.setPackRivals(others.map(entry => ({ id: entry.carId, paint: rivalPaint(entry), skin: entry.skin }))),
    ]) : Promise.resolve())
      .then(() => { loading.stepDone('car'); loadMark('car'); });
    const soundReady = Promise.all([
      audio.prepareCar(selectedCar),
      session && profile ? audio.prepareRival(profile.carId, profile.skin) : Promise.resolve(),
    ]).then(() => { loading.stepDone('sound'); loadMark('sound'); });
    const prepared = await Promise.allSettled([
      modelsReady.then(() => renderer.prepareRace(false, state.distance)).then(() => { loadMark('programs'); return rehearseStart(); }).then(() => { loading.stepDone('shaders'); loadMark('opening'); }),
      soundReady,
    ]);
    for (const result of prepared) if (result.status === 'rejected') console.warn('Race preload could not finish a step', result.reason);
    await rehearsal.rehearsed();
  } finally { loading.markReady(); loadMark('ready'); }
  if (!warm?.playing) updateHud();
}

/** R412: the HUD as the rehearsal under the loading screen plays with it, and how it goes back to this race's start. */
function warmStage(rivals: BattleHudDriver[]): WarmStage {
  const duel = session;
  const grid = gameType === 'grid';
  return {
    kind: grid ? 'lap' : rollingStart() ? 'rolling' : 'lights',
    root: getElement('hud'), hud, lights: startLights, draft: draftMeter, driftCall: driftCallView, duelCall: battleCallView,
    battle(turn, time) {
      if (!duel) return;
      const order = [0, ...rivals.map((_, index) => index + 1)];
      const place = turn % order.length;
      order.splice(place, 0, ...order.splice(0, 1));
      battleHud.update({
        battle: { finish: 3000, previous: [time * 60, time * 55], ...duel.battle, leader: turn % 2, elapsed: time, remain: 3000 - time * 60, gap: place ? 20 : -20, finalStretch: turn % 4 === 3 } as BattleState,
        phase: duel.phase, gap: place ? 20 : -20, approachLeft: 3000,
        // Plates on the move: between two pixels they are cut another way.
        rivals: rivals.map((_, index) => ({ marker: { x: .3 + index * .2 + time * .0137, y: .4 + time * .0071, onScreen: true, distance: 40 } })),
        pack: duel.pack ? { completedLaps: 0, ...duel.pack.race, order, place: place + 1, elapsed: time } as PackRace : undefined, lap: grid ? 1 + turn % 3 : undefined,
      });
    },
    restore() {
      startLights.hide();
      draftMeter.reset();
      driftCallView.clear();
      battleCallView.clear();
      hud.reset();
      hud.setCar(state);
      if (duel) battleHud.show(grid ? 'grid' : 'race', rivals);
      hud.update(state, skillChain, 0, null);
    },
  };
}

function setPaused(paused: boolean): void {
  // The loading screen is not paused: it waits for the player by itself.
  if (paused && raceLoading) return;
  if (paused && (mode === 'race' || mode === 'countdown')) {
    pausedMode = mode;
    session?.clearBoost();
    startLights.boostChoice(null);
    mode = 'paused';
    resetInputs();
    pauseMenu.open();
    setHidden('pause-overlay', false);
    audio.playUi('change');
  } else if (!paused && mode === 'paused') {
    photoMenu?.close();
    mode = pausedMode;
    resetInputs();
    accumulator = 0;
    setHidden('pause-overlay', true);
    audio.start().catch(() => {});
  }
}

function returnToGarage(screen: MenuScreen = 'mode'): void {
  photoMenu?.close();
  garageShowroom?.close();
  clearBattle();
  mode = 'garage';
  raceLoading = false;
  warm?.stop();
  loading.hide();
  results.hide();
  closeCover();
  sfx.clear();
  resetInputs();
  setHidden('pause-overlay', true);
  setRacingUI(false);
  state = createGame(selectedCar, transmission, undefined, 0, lastCourse.time);
  resetTraffic(traffic, undefined, 0);
  capturePreviousPose();
  interpolationAlpha = 1;
  renderer.resetView();
  menu?.open(screen);
  warmStrip();
}

function finishRace(): void {
  if (mode === 'result') return;
  mode = 'result';
  resetInputs();
  setHidden('race-banner', true);
  // The result screen takes over: the race HUD goes away, the scene stays behind the panel.
  setHidden('hud', true);
  setHidden('touch-controls', true);
  const finished = state.status === 'finished';
  const course = lastCourse;
  const score = Math.round(state.score);
  const previousBest = bestScore;
  const isRecord = score > previousBest;
  bestScore = Math.max(bestScore, score);
  setSaved('rosso-best', String(bestScore));
  sfx.clear();
  const resultData: Parameters<typeof results.show>[0] = {
    finished,
    rank: getResultRank(state),
    score,
    best: previousBest,
    record: isRecord,
    course: course.name,
    car: carTitle(state.car).toUpperCase(),
    driver: driverName(),
    elapsed: state.elapsed,
    distance: Math.max(0, Math.min(TOTAL_DISTANCE, state.distance) - state.courseStart),
    courseLength: TOTAL_DISTANCE - state.courseStart,
    drift: state.totalDriftDistance,
    bestDrift: state.bestDrift,
    driftPoints: state.driftPoints,
    drifts: state.driftsBanked,
    missions: state.challengesCompleted,
    nearMisses: state.nearMisses,
    collisions: state.collisions,
    maxMultiplier: state.maxMultiplier,
    styleRank: skillChain.bestRank,
  };
  if (!finished) { results.show(resultData); return; }
  // GOAL: the car frozen as the player left it, a random photographer's angle, the photo a moment later,
  // then the result screen.
  coverPending = true;
  renderer.setCover(Math.random());
  window.clearTimeout(coverTimer);
  coverTimer = window.setTimeout(() => {
    if (!coverPending || mode !== 'result') return;
    void renderer.capturePhoto().then(photo => {
      if (!coverPending || mode !== 'result') return;
      coverPending = false;
      if (!photo) { renderer.setCover(null); results.show(resultData); return; }
      audio.playUi('shutter');
      const style = skillChain.bestRank >= 0 ? STYLE_RANKS[Math.min(STYLE_RANKS.length - 1, skillChain.bestRank)].letter : '';
      cover.show({
        photo,
        rank: resultData.rank,
        score: resultData.score,
        driver: resultData.driver,
        brand: state.car.brand,
        car: state.car.name,
        circuit: CIRCUIT.name.toUpperCase(),
        drift: resultData.drift,
        bestDrift: resultData.bestDrift,
        maxMultiplier: resultData.maxMultiplier,
        style,
        record: resultData.record,
        confirmKey: confirmGlyph(),
      }, () => {
        renderer.setCover(null);
        if (mode === 'result') results.show(resultData);
      });
    });
  }, 900);
}

const driverName = () => 'PLAYER';
function pedalGlyph(action: 'throttle' | 'brake'): string {
  if (controls.wheelName) return action === 'throttle' ? 'GAS' : 'BRAKE';
  if (controls.padStyle !== 'keyboard') return padButtonLabel(controls.padBindings[action][0], controls.padStyle);
  const bindings = controls.bindings[action];
  return keyLabel(bindings.find(key => key !== 'ArrowUp' && key !== 'ArrowDown') ?? bindings[0]);
}

const confirmGlyph = () => pedalGlyph('throttle');
/** Leave any duel: the rival's car, engine, HUD, VS screen and result go away. */
function clearBattle(): void {
  session = null;
  rollingIntroEnd = 0;
  arrivalLines = [];
  battleCaller.reset();
  battleCallView.clear();
  rivalDialogue = null;
  rivalRenderState = null;
  extraRivalPrevious.length = 0;
  extraRivalRender.length = 0;
  battleFinished = false;
  arrivalState = null;
  rivalCard.hide();
  versus.hide();
  battleResult?.hide();
  battleHud.hide();
  void renderer.setRival(null, null);
  void renderer.setPackRivals([]);
  void audio.prepareRival(null);
}

function captureRivalPose(): void {
  if (!session) return;
  const rival = session.rival;
  rivalPrevious.distance = rival.distance;
  rivalPrevious.lateral = rival.lateral;
  rivalPrevious.slip = rival.slip;
  rivalPrevious.yawOffset = rival.yawOffset;
  rivalPrevious.steering = rival.steering;
  rivalPrevious.speed = rival.speed;
  rivalPrevious.airHeight = rival.airHeight;
  rivalPrevious.airRoll = rival.airRoll;
  session.pack?.rivals.slice(1).forEach(({ state: extra }, i) => {
    extraRivalPrevious[i] = Object.assign(extraRivalPrevious[i] ?? { ...extra }, extra);
  });
}

function getExtraRivalViews(alpha: number): (RivalView | null)[] | undefined {
  return session?.pack?.rivals.slice(1).map(({ state: extra, input: pedals, retired }, i) => {
    if (retired) return null;
    const previous = extraRivalPrevious[i] ?? extra;
    const view = extraRivalRender[i] = Object.assign(extraRivalRender[i] ?? { ...extra }, extra);
    for (const key of ['distance', 'lateral', 'steering', 'speed', 'airHeight'] as const) view[key] = previous[key] + (extra[key] - previous[key]) * alpha;
    for (const key of ['slip', 'yawOffset', 'airRoll'] as const) view[key] = blendAngle(previous[key], extra[key], alpha);
    return { state: view, brake: pedals.brake, throttle: pedals.throttle };
  });
}

/** The rival between the last two fixed steps, as the player is (getRenderState). */
function getRivalRenderState(alpha: number): GameState {
  const rival = session!.rival;
  rivalRenderState = Object.assign(rivalRenderState ?? { ...rival }, rival);
  const blend = (from: number, to: number) => from + (to - from) * alpha;
  rivalRenderState.distance = blend(rivalPrevious.distance, rival.distance);
  rivalRenderState.lateral = blend(rivalPrevious.lateral, rival.lateral);
  rivalRenderState.slip = blendAngle(rivalPrevious.slip, rival.slip, alpha);
  rivalRenderState.yawOffset = blendAngle(rivalPrevious.yawOffset, rival.yawOffset, alpha);
  rivalRenderState.airRoll = blendAngle(rivalPrevious.airRoll, rival.airRoll, alpha);
  rivalRenderState.steering = blend(rivalPrevious.steering, rival.steering);
  rivalRenderState.speed = blend(rivalPrevious.speed, rival.speed);
  rivalRenderState.airHeight = blend(rivalPrevious.airHeight, rival.airHeight);
  return rivalRenderState;
}

/**
 * VS screen (R210, R214): after the rival's arrival, the two cars side by side at the line seen from just behind,
 * the band with the circuit and the run, the big VS and the two plates; then the start lights.
 */
function startVersus(): void {
  if (!session) return;
  const profile = session.setup.rival;
  const car = rivalCar(profile);
  mode = 'versus';
  setHidden('hud', true);
  setHidden('touch-controls', true);
  // The two letters enter on the first cue. Their meeting triggers the impact.
  audio.playBattle('vs-draw');
  versusImpact = false;
  versusPlayer = null;
  versusRival = null;
  capturePreviousPose();
  captureRivalPose();
  interpolationAlpha = 1;
  const power = (config: { maxSpeed: number; acceleration: number }) => `${Math.round(config.maxSpeed)} KM/H`;
  const rule = session.setup.rule;
  versus.show({
    player: { id: 'player', name: driverName(), nick: driverName(), level: 'D', car: carTitle(state.car).toUpperCase(), power: power(state.car), color: '#ff8a1e' },
    rival: { id: profile.id, name: profile.name, nick: profile.nick, nickJp: profile.nickJp, car: carTitle(car).toUpperCase(), power: power(session.rival.car), color: rivalAccent(profile) },
    circuit: CIRCUIT.name, circuitJp: CIRCUIT.jp, course: 'FULL COURSE', courseJp: '全区間',
    rule: GAME_LABEL[gameType], ruleJp: rule === 'grid' ? 'レース' : 'ポイント・トゥ・ポイント',
    distance: 'FULL COURSE', confirmKey: confirmGlyph(),
    // Lateral is positive to the driver's right: a rival with a smaller one waits on the left of the frame.
    rivalSide: session.rival.lateral < state.lateral ? 'left' : 'right',
  }, beginStartLights);
}

/** A rolling car's revs (the VS roll-in): engine braking in the gear for its speed. */
function rollingRpm(config: GameState['car'], speedKmh: number): number {
  return Math.max(LAUNCH.idle, config.redline * (0.17 + 0.2 * Math.min(1.4, speedKmh / 85)));
}

/**
 * The VS screen (R220): both cars roll in together from behind the camera, braking side by side to their slots;
 * then the player revs freely and the rival blips its throttle twice, as at its arrival.
 */
function updateVersus(dt: number): void {
  versus.update(dt);
  if (!session || mode !== 'versus') return;
  const t = versus.time;
  if (!versusImpact && t >= VERSUS.impactAt) { versusImpact = true; audio.playBattle('versus'); }
  const rival = session.rival;
  const mine = versusRoll(t, VERSUS_ROLL.back);
  const theirs = versusRoll(t, VERSUS_ROLL.rivalBack);
  if (!mine.stopped) {
    const shown = Object.assign(versusPlayer ?? { ...state }, state);
    versusPlayer = shown;
    shown.distance = state.distance - mine.behind;
    shown.speed = mine.speed;
    shown.gear = gearAt(state.car, mine.speed);
    shown.rpm = rollingRpm(state.car, mine.speed);
    shown.drifting = false;
    shown.slip = 0;
    versusBrake = mine.brake;
  } else {
    versusPlayer = null;
    versusBrake = 0;
    revInPlace(state, debugPedal ?? input.throttle, dt);
  }
  if (!theirs.stopped) {
    const shown = Object.assign(versusRival ?? { ...rival }, rival);
    versusRival = shown;
    shown.distance = rival.distance - theirs.behind;
    shown.speed = theirs.speed;
    shown.gear = gearAt(rival.car, theirs.speed);
    shown.rpm = rollingRpm(rival.car, theirs.speed);
    shown.drifting = false;
    shown.slip = 0;
    rivalInput = { throttle: 0, brake: theirs.brake, steer: 0, handbrake: false };
    return;
  }
  versusRival = null;
  const pedal = (t > 2.75 && t < 3.07) || (t > 3.6 && t < 3.85) ? 0.85 : 0;
  revInPlace(rival, pedal, dt);
  rivalInput = { throttle: pedal, brake: 0, steer: 0, handbrake: false };
}

/**
 * The rival's arrival (R212): the player's car waits at the start line; the rival comes up from behind flat out,
 * slides to a stop in the next lane, flashes its headlights and blips its engine while its license card shows.
 * Skippable after a moment; then the start lights.
 */
function startArrival(): void {
  if (!session) return;
  mode = 'arrival';
  arrivalTime = 0;
  arrivalCues.clear();
  arrivalShot = 'approach';
  // Its pre-race line (R228): the scene lasts until the phone has rung and every message has been read (R239, R243).
  arrivalLines = rivalDialogue ? sayIntro(rivalDialogue) : [];
  arrivalEnd = Math.max(ARRIVAL.length, ARRIVAL.cardAt + ARRIVAL_TALK_AT + introSeconds(arrivalLines));
  rivalCard.skippable(false, confirmGlyph());
  setHidden('hud', true);
  setHidden('touch-controls', true);
  capturePreviousPose();
  captureRivalPose();
  interpolationAlpha = 1;
  updateArrival(0);
}

/** A cue of the arrival, once. */
const arrivalCue = (name: string, at: number): boolean => {
  if (arrivalTime < at || arrivalCues.has(name)) return false;
  arrivalCues.add(name);
  return true;
};

/** The gear a car would be in at `speedKmh` (the arriving rival's engine sound). */
function gearAt(config: GameState['car'], speedKmh: number): number {
  let gear = 1;
  while (gear < config.gears && config.shiftSpeeds[gear - 1] !== undefined && speedKmh > config.shiftSpeeds[gear - 1] * 0.92) gear++;
  return gear;
}

function updateArrival(dt: number): void {
  if (!session) return;
  arrivalTime += dt;
  const rival = session.rival;
  const side: 1 | -1 = rival.lateral >= state.lateral ? 1 : -1;
  const pose = arrivalPose(arrivalTime, state.distance, rival.lateral, side);
  const shown = Object.assign(arrivalState ?? { ...rival }, rival);
  arrivalState = shown;
  shown.distance = pose.distance;
  shown.lateral = pose.lateral;
  shown.speed = pose.speed;
  shown.yawOffset = pose.yawOffset;
  shown.slip = pose.slip;
  shown.drifting = pose.drifting;
  shown.steering = pose.steering;
  shown.multiplier = 1;
  shown.gear = pose.stopped ? 1 : gearAt(rival.car, pose.speed);
  shown.rpm = Math.max(LAUNCH.idle, pose.revs * rival.car.redline);
  arrivalInput = { throttle: pose.throttle, brake: pose.brake, steer: 0, handbrake: false };
  arrivalShot = pose.shot;
  if (arrivalCue('screech', ARRIVAL.cruise)) { audio.playBattle('screech'); rumble.pulse('landing', 0.5); }
  if (arrivalCue('card', ARRIVAL.cardAt)) { rivalCard.show(rivalCardData()); audio.playBattle('card'); }
  if (arrivalCue('flash', ARRIVAL.flashAt)) { renderer.flashRival(); audio.playBattle('flash'); }
  if (arrivalCue('skip', ARRIVAL.skipAfter)) rivalCard.skippable(true, confirmGlyph());
  if (arrivalCue('talk', ARRIVAL.cardAt + ARRIVAL_TALK_AT) && arrivalLines.length) rivalCard.say(rivalSpeaker(), arrivalLines);
  rivalCard.update(dt);
  // The player's engine already answers the pedal at the line.
  revInPlace(state, debugPedal ?? input.throttle, dt);
  if (arrivalTime >= arrivalEnd) endArrival();
}

/** Who speaks in the story boxes and on the phone. */
function rivalSpeaker() {
  const profile = session!.setup.rival;
  return { id: profile.id, nick: profile.nick, nickJp: profile.nickJp, color: rivalAccent(profile) };
}

function rivalCardData() {
  const profile = session!.setup.rival;
  return {
    id: profile.id, name: profile.name, nick: profile.nick, nickJp: profile.nickJp,
    car: carTitle(rivalCar(profile)).toUpperCase(), power: `${Math.round(session!.rival.car.maxSpeed)} KM/H`, color: rivalAccent(profile),
    circuit: CIRCUIT.name.toUpperCase(), quote: profile.quote, beaten: rivalWins.has(profile.id), confirmKey: confirmGlyph(),
  };
}

/** The arrival is over (or skipped): the VS screen (R214). */
function endArrival(): void {
  if (!session || mode !== 'arrival') return;
  rivalCard.hide();
  arrivalState = null;
  session.rival.rpm = LAUNCH.idle;
  startVersus();
}

/** Choose the tracking shot before the rolling countdown (while loading: it is rehearsed there, R412). */
function planRollingStart(): void {
  if (session?.pack) {
    rollingIntroEnd = PACK_INTRO_SECONDS;
    packIntroIndex++;
  } else {
    rollingIntroEnd = 4.4;
    rollingIntroIndex++;
    rollingFraming = rollingIntroAt(rollingIntroIndex);
    rivalInput = { throttle: .28, brake: 0, steer: 0, handbrake: false };
  }
}

/** The tracking shot begins. */
function beginRollingStart(): void {
  startTime = 0;
  setHidden('hud', true);
  setHidden('touch-controls', true);
}

const rollingStart = () => session?.setup.rule === 'race' && gameType !== 'grid';
/** R412: true while the opening is drawn under the loading screen. */
let rehearsing = false;
let lastRehearsal: Rehearsal | null = null;
/** Between two rehearsed moments of the tracking shot (s). */
const REHEARSAL_STEP = .4;

/**
 * R412: the opening drawn once under the loading screen: the staged shots from the first to the last, the grid and the
 * first frame of the race. The sky, the shadows, the sun's flare and what each camera sees used to be drawn for the
 * first time with the countdown running, and each first time stopped the picture.
 */
async function rehearseStart(): Promise<void> {
  const duel = session;
  const green = rollingIntroEnd + ROLLING_START.countdown;
  const draw = (as: ViewMode) => {
    if (session !== duel) return;
    const before = mode;
    capturePreviousPose();
    captureRivalPose();
    interpolationAlpha = 1;
    mode = as;
    rehearsing = true;
    try { drawScene(stageViews(), 0, performance.now()); }
    finally { rehearsing = false; mode = before; }
  };
  const at = (clock: number, as: ViewMode = 'countdown') => () => { startTime = clock; duel?.rollToLine(green - clock, rollingIntroEnd); draw(as); };
  const frames: (() => void)[] = [];
  if (duel && rollingStart()) {
    for (let clock = 0; clock < rollingIntroEnd; clock += REHEARSAL_STEP) frames.push(at(clock));
    frames.push(at(rollingIntroEnd), at(green), at(green, 'race'));
  } else frames.push(() => draw('countdown'), () => draw('race'));
  try { lastRehearsal = await renderer.rehearse(frames); }
  finally {
    startTime = 0;
    if (duel && session === duel && rollingStart()) duel.rollToLine(green, rollingIntroEnd);
    capturePreviousPose();
    captureRivalPose();
    renderer.resetView();
  }
}

function updateStartBoost(duel: BattleSession, dt: number): void {
  if (duel.setup.boost !== 'battle') return;
  duel.holdBrakeForNoBoost(debugDrive ?? input, dt);
  startLights.boostChoice(duel.boost === 'battle' ? 'available' : 'off');
}

function updateRollingStart(duel: BattleSession, dt: number): void {
  const green = rollingIntroEnd + ROLLING_START.countdown;
  startTime = Math.min(green, startTime + dt);
  const left = green - startTime;
  duel.rollToLine(left, rollingIntroEnd);
  if (startTime < rollingIntroEnd) {
    return;
  }
  const digit = Math.ceil(left);
  if (digit <= 3 && digit !== shownLight) {
    if (shownLight === -1) {
      renderer.resetView();
      capturePreviousPose();
      captureRivalPose();
      rivalCard.hide();
      setHidden('hud', false);
      setHidden('touch-controls', false);
    }
    shownLight = digit;
    startLights.rollingCue(digit ? String(digit) : 'GO!');
    audio.playEvent({ type: 'shift', message: digit ? String(digit) : 'VAI!', value: digit ? 2 : 5 });
  }
  if (left > 0) {
    updateStartBoost(duel, dt);
    return;
  }
  startLights.boostChoice(null);
  duel.go();
  leadCalloutAt = performance.now();
  battleCaller.hold(START_LIGHTS.goTime);
  capturePreviousPose();
  captureRivalPose();
  accumulator = 0;
  interpolationAlpha = 0;
  mode = 'race';
}

/** The VS screen is over (or skipped): the HUD and the start lights; the rival picks the revs it will hold. */
function beginStartLights(): void {
  if (!session || mode !== 'versus') return;
  versus.hide();
  versusPlayer = null;
  versusRival = null;
  versusBrake = 0;
  mode = 'countdown';
  setHidden('hud', false);
  setHidden('touch-controls', false);
  startTime = 0;
  shownLight = -1;
  state.rpm = Math.max(state.rpm, LAUNCH.idle);
  session.rival.rpm = LAUNCH.idle;
  rivalShare = debugRivalShare ?? rivalLaunchShare(launchSpread(session.setup.rival), Math.random(), Math.random());
  rivalInput = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  startLights.show(state.car);
  hud.sweep();
  capturePreviousPose();
  captureRivalPose();
  interpolationAlpha = 1;
}

/** Phase and duel events of one fixed step: HUD calls and sounds; the end of the duel. */
function processBattleStep(result: BattleStepResult): void {
  if (!session) return;
  for (const event of result.phase) if (event.type === 'result-ready') finishBattle();
  if (gameType === 'grid') return;
  const now = performance.now();
  for (const event of result.battle) {
    if (event.type === 'lead-change') {
      if (now - leadCalloutAt > 4000) {
        leadCalloutAt = now;
        battleCaller.push(event.leader === 0 ? 'lead-player' : 'lead-rival');
        audio.playBattle(event.leader === 0 ? 'lead' : 'overtaken');
      }
    } else if (event.type === 'final-stretch') battleCaller.push('final-stretch');
    else if (event.type === 'outcome') battleCaller.push(event.winner === 0 ? 'win' : 'lose');
  }
}

/** The duel is decided and the hold is over (R211): the splash, the cover for a win, the duel sheet. */
function finishBattle(): void {
  if (!session || battleFinished) return;
  const battle = session.battle;
  if (!battle?.outcome) return;
  const { outcome } = battle;
  battleFinished = true;
  mode = 'result';
  resetInputs();
  battleHud.hide();
  setHidden('race-banner', true);
  setHidden('hud', true);
  setHidden('touch-controls', true);
  sfx.clear();
  const profile = session.setup.rival;
  const win = outcome.winner === 0;
  const packPlace = session.pack?.race?.place ?? undefined;
  if (win && gameType !== 'grid') { rivalWins.add(profile.id); saveWins(); }
  if (win) audio.playBattle('win');
  battleResult.show({
    win, rule: gameType === 'grid' ? 'grid' : session.setup.rule, packPlace,
    player: { id: 'player', name: driverName(), nick: driverName(), color: '#ff8a1e' },
    rival: { id: profile.id, name: profile.name, nick: profile.nick, color: rivalAccent(profile), nickJp: profile.nickJp },
    rivalLine: gameType !== 'grid' && rivalDialogue ? sayLine(rivalDialogue, win ? 'lost' : 'won') : undefined,
    maxLead: [battle.maxLead[0], battle.maxLead[1]], contacts: battle.contacts,
    bestDrift: state.bestDrift, driftPoints: state.driftPoints, drifts: state.driftsBanked, elapsed: battle.elapsed,
    distance: gameType === 'grid' ? '3 VOLTAS' : 'FULL COURSE',
  }, win && gameType !== 'grid' ? () => battleCover(profile) : undefined);
}

/** A win's magazine cover: the frozen frame from a photographer's angle, a headline about the rival beaten. */
function battleCover(profile: RivalProfile): Promise<void> {
  return new Promise(resolve => {
    coverPending = true;
    renderer.setCover(Math.random());
    window.clearTimeout(coverTimer);
    coverTimer = window.setTimeout(() => {
      if (!coverPending || mode !== 'result') { resolve(); return; }
      void renderer.capturePhoto().then(photo => {
        coverPending = false;
        if (!photo || mode !== 'result') { renderer.setCover(null); resolve(); return; }
        audio.playUi('shutter');
        const style = skillChain.bestRank >= 0 ? STYLE_RANKS[Math.min(STYLE_RANKS.length - 1, skillChain.bestRank)].letter : '';
        cover.show({
          photo, rank: getResultRank(state), score: Math.round(state.score), driver: driverName(),
          brand: state.car.brand, car: state.car.name, circuit: CIRCUIT.name.toUpperCase(), drift: state.totalDriftDistance, bestDrift: state.bestDrift,
          maxMultiplier: state.maxMultiplier, style, record: false, confirmKey: confirmGlyph(),
          headline: { jp: [`${profile.nickJp}撃破`, `${profile.nick} GOES DOWN`], us: [`${profile.nick} DOWN`, `${driverName()} beats ${profile.name} on ${CIRCUIT.name}`] },
        }, () => { renderer.setCover(null); resolve(); });
      });
    }, 900);
  });
}

/** Drop a cover in progress or on screen (retry, back to the menus). */
function closeCover(): void {
  coverPending = false;
  window.clearTimeout(coverTimer);
  cover.hide();
  renderer.setCover(null);
}

function capturePreviousPose(): void {
  previousPose.distance = state.distance;
  previousPose.lateral = state.lateral;
  previousPose.slip = state.slip;
  previousPose.yawOffset = state.yawOffset;
  previousPose.steering = state.steering;
  previousPose.speed = state.speed;
  previousPose.airHeight = state.airHeight;
  previousPose.airRoll = state.airRoll;
}

/** The short way round between two angles: a car turning right round (R419, R421) never spins back through zero. */
function blendAngle(from: number, to: number, share: number): number {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * share;
}

/** Copy the simulation state and blend the continuously moving values between the last two fixed steps. */
function getRenderState(alpha: number): GameState {
  Object.assign(renderState, state);
  const blend = (from: number, to: number) => from + (to - from) * alpha;
  renderState.distance = blend(previousPose.distance, state.distance);
  renderState.lateral = blend(previousPose.lateral, state.lateral);
  renderState.slip = blendAngle(previousPose.slip, state.slip, alpha);
  renderState.yawOffset = blendAngle(previousPose.yawOffset, state.yawOffset, alpha);
  renderState.airRoll = blendAngle(previousPose.airRoll, state.airRoll, alpha);
  renderState.steering = blend(previousPose.steering, state.steering);
  renderState.speed = blend(previousPose.speed, state.speed);
  renderState.airHeight = blend(previousPose.airHeight, state.airHeight);
  if (FX_TIER && renderState.drifting) renderState.multiplier = Math.max(renderState.multiplier, FX_TIER);
  return renderState;
}

function processEvents(events: GameEvent[]): void {
  if (events.length) renderer.handleEvents(events);
  for (const event of events) {
    audio.playEvent(event);
    // Controller vibration: a pulse per action (crash by severity, shift tick, drift entry, near miss).
    if (event.type === 'collision') rumble.pulse('crash', event.severity ?? 1);
    else if (event.type === 'shift') rumble.pulse(event.message === 'TROCA PERFEITA' ? 'perfect-shift' : 'shift');
    else if (event.type === 'drift-start' || event.type === 'drift-transfer') rumble.pulse('drift', 0.8);
    else if (event.type === 'near-miss') rumble.pulse('near-miss');
    if (event.type === 'drift-start' || event.type === 'drift-transfer') {
      speedLines.pulse(0.25);
      // The word goes on the side the tail swings out to.
      sfx.trigger(event.type === 'drift-start' ? 'entry' : 'transfer', state.driftDirection ? -state.driftDirection : undefined);
    }
    else if (event.type === 'shift' && event.message === 'TROCA PERFEITA') { speedLines.pulse(0.35); sfx.trigger('shift', state.driftDirection ? -state.driftDirection : undefined); }
    else if (event.type === 'near-miss') sfx.trigger('nearmiss', state.driftDirection ? -state.driftDirection : undefined);
    else if (event.type === 'air-scrape') speedLines.rush((event.contact?.right ?? 1) * (controls.rearView ? -1 : 1), event.severity ?? 0.5);
    if (event.type === 'challenge-complete') {
      hud.flashChallenge();
      hud.note('MISSION COMPLETE · +4 s', 'good');
    } else if (event.type === 'checkpoint') {
      // Small, beside the road under the style rank.
      hud.checkpoint(state.checkpointBonus, STAGES[state.stageIndex].name.toUpperCase());
    } else if (event.type === 'two-wheel-start') {
      // Two-wheel driving: the maneuver name in the feed (no points), a light rumble of the weight transfer.
      hud.maneuver(event.message ?? 'TWO-WHEEL DRIVING');
      rumble.pulse('shift', 0.6);
    } else if (event.type === 'two-wheel-land') {
      rumble.pulse('landing', event.severity ?? 0.6);
    } else if (event.type === 'back-spin') {
      hud.maneuver(event.message ?? 'REVERSE DRIFT');
      rumble.pulse('drift', 1);
    } else if (event.type === 'land') {
      rumble.pulse('landing', 0.5 + 0.5 * (event.severity ?? 0.6));
    } else if (event.type === 'two-wheel-fail') {
      rumble.pulse('two-wheel-fail');
    } else if (event.type === 'looped') {
      hud.maneuver('LOOP');
      speedLines.pulse(0.3);
    } else if (event.type === 'rolled-back') {
      hud.note(`TOO SLOW · LOOP ${event.value} KM/H`, 'bad');
      rumble.pulse('two-wheel-fail');
    } else if (event.type === 'gap-fall') {
      hud.note(`TOO SLOW · JUMP ${BROKEN_KMH} KM/H`, 'bad');
    } else if (event.type === 'respawn') {
      hud.note('BACK ON THE ROAD');
    } else if (event.type === 'finish' || event.type === 'timeout') {
      finishRace();
    }
  }
}

/** Skill chain events: banked credit goes to the score; HUD feed, hype lines, rank and audio cues. */
function processSkillEvents(events: SkillEvent[]): void {
  const driftBox = hudPreferences.get('drift');
  for (const event of events) {
    if (event.type === 'chain-banked') state.score += event.credit;
    if (event.type === 'draft-start') audio.playDraft('in');
    else if (event.type === 'draft-bank') { draftMeter.bank(event.points); audio.playDraft('bank', event.points); speedLines.pulse(0.18); }
    else if (event.type === 'draft-lost') draftMeter.lose();
    if (!driftBox) continue;
    hud.onSkillEvent(event);
    // The draft meter has its own cue.
    if (event.type === 'skill') { if (event.id !== 'slipstream') audio.playSkill(Math.min(4, Math.floor(skillChain.multiplier / 2))); }
    else if (event.type === 'hype') speedLines.pulse(0.15 + event.level * 0.08);
    else if (event.type === 'rank' && event.rank > event.previous) {
      audio.playStyleRank(event.rank);
      speedLines.pulse(0.2 + event.rank * 0.05);
      if (event.rank >= 2) sfx.trigger('combo', state.driftDirection ? -state.driftDirection : undefined);
    }
    else if (event.type === 'chain-banked') audio.playChainBanked(event.total);
    else if (event.type === 'chain-lost') audio.playChainLost();
  }
}

function requestShift(direction: 1 | -1): void {
  if (mode !== 'race' || transmission !== 'manual') return;
  const event = shiftGear(state, direction);
  if (event) processEvents([event]);
}

const vehicleSupports = (action: Parameters<typeof renderer.vehicleSupports>[0]) => renderer.vehicleSupports(action);
let soundstageOn = false;
function actOnVehicle(action: Parameters<typeof renderer.vehicleAction>[0]): void {
  if (action === 'soundstage') soundstageOn = !soundstageOn;
  else renderer.vehicleAction(action);
}

function updateInput(dt: number): void {
  const inspecting = mode === 'garage' && garageShowroom?.active;
  const showroom = mode === 'garage' && (inspecting || menu?.screen === 'car' || menu?.screen === 'variant' || menu?.screen === 'paint') && !infoDialog.open;
  const canAct = !raceLoading && (showroom || mode === 'race');
  input = controls.sample(dt, {
    speedKmh: state.speed, drifting: state.drifting,
    vehicleActions: canAct ? vehicleSupports : undefined,
    vehiclePadPreview: mode === 'garage' ? menu?.vehiclePadPreview : undefined,
  });
  const cameraOnly = photoMenu?.active || inspecting;
  renderer.setDriverInput(cameraOnly ? 0 : input.throttle, cameraOnly ? 0 : input.brake);
  renderer.setStyleRank(mode === 'race' ? skillChain.rank : -1);
  const pedalMenu = mode === 'garage' || mode === 'paused' || mode === 'versus' || mode === 'arrival' || mode === 'result';
  const edges = controls.poll(pedalMenu && !inspecting);
  if (edges.length) lastInputAt = performance.now();
  const carActions = controls.pollVehicleActions();
  if (photoMenu?.active) { photoMenu.update(dt); return; }
  if (canAct && !edges.includes('pause')) for (const action of carActions) actOnVehicle(action);
  if (inspecting) { garageShowroom.update(dt, edges); return; }
  if (loading.active && performance.now() >= nextControlScan) {
    nextControlScan = performance.now() + 250;
    loading.setControls(loadingControls());
  }
  if (raceLoading || booting) return;
  if (mode === 'garage') {
    // The arcade menu owns navigation. Enter sends both start and confirm: count it once.
    if (infoDialog.open) {
      if (!infoDialog.dataset.wheelSetup && (edges.includes('back') || edges.includes('confirm'))) infoDialog.close();
      return;
    }
    // A key or controller button opens the menu from the title screen.
    if (menu?.screen === 'title') {
      if (edges.includes('anyButton')) menu.handle('start');
      return;
    }
    const confirmed = edges.includes('confirm');
    for (const edge of edges) {
      if (edge === 'start') { if (!confirmed) menu?.handle('start'); }
      else if (edge === 'up' || edge === 'down' || edge === 'left' || edge === 'right' || edge === 'confirm' || edge === 'back' || edge === 'prevTab' || edge === 'nextTab') menu?.handle(edge);
      if (mode !== 'garage') break;
    }
    return;
  }
  if (mode === 'versus') {
    if (edges.includes('confirm') || edges.includes('start')) versus.confirm();
    return;
  }
  if (mode === 'arrival') {
    if ((edges.includes('confirm') || edges.includes('start')) && arrivalTime >= ARRIVAL.skipAfter) { audio.playUi('confirm'); endArrival(); }
    return;
  }
  if (mode === 'result') {
    if (coverPending) return;
    if (battleResult.open) {
      const confirmed = edges.includes('confirm');
      for (const edge of edges) {
        if (edge === 'start') { if (!confirmed) battleResult.handle('start'); }
        else if (edge === 'up' || edge === 'down' || edge === 'left' || edge === 'right' || edge === 'confirm' || edge === 'back') battleResult.handle(edge);
        if (mode !== 'result') break;
      }
      return;
    }
    const confirmed = edges.includes('confirm');
    for (const edge of edges) {
      if (edge === 'start') { if (!confirmed) results.handle('start'); }
      else if (edge === 'up' || edge === 'down' || edge === 'left' || edge === 'right' || edge === 'confirm' || edge === 'back') results.handle(edge);
      if (mode !== 'result') break;
    }
    return;
  }
  if (mode === 'paused') {
    // The pause menu owns navigation; Escape/B/Start (pause or back) count once per poll.
    if (pauseMenu.busy) return;
    let backed = false;
    for (const edge of edges) {
      if (edge === 'pause' || edge === 'back') { if (!backed) pauseMenu.handle('back'); backed = true; }
      else if (edge === 'up' || edge === 'down' || edge === 'left' || edge === 'right' || edge === 'confirm' || edge === 'prevTab' || edge === 'nextTab') pauseMenu.handle(edge as MenuEdge);
      if (mode !== 'paused') break;
    }
    return;
  }
  for (const edge of edges) {
    if (infoDialog.open) continue;
    if (edge === 'shiftUp') requestShift(1);
    else if (edge === 'shiftDown') requestShift(-1);
    else if (edge === 'camera' && mode === 'race') setCameraMode(cameraMode + 1);
    else if (edge === 'pause' && (mode === 'race' || mode === 'countdown')) { setPaused(true); break; }
  }
}

const debugPanel = DEBUG ? Object.assign(document.createElement('pre'), { className: 'debug-panel' }) : null;
if (debugPanel) {
  debugPanel.style.cssText = 'position:fixed;left:12px;bottom:84px;z-index:50;margin:0;padding:8px 10px;background:rgba(0,0,0,.72);color:#7fffd4;font:12px/1.35 monospace;pointer-events:none;white-space:pre';
  debugPanel.hidden = true;
  document.body.append(debugPanel);
}

/** `?debug`: drift director telemetry for tuning src/physics/handling.ts in the browser. */
/** The debug panel can be switched off (`__rossoDebug.panel(false)`): the benchmark measures what players get. */
let debugPanelOn = true;
function updateDebug(): void {
  if (!debugPanel) return;
  // Only over a race (an empty panel would sit as a black box over the menus).
  const hidePanel = !debugPanelOn || (mode !== 'race' && mode !== 'countdown');
  if (debugPanel.hidden !== hidePanel) debugPanel.hidden = hidePanel;
  if (debugPanel.hidden) return;
  const info = simulation.debug();
  const deg = (value: number) => `${(value * 180 / Math.PI).toFixed(1)}°`;
  // R295: the traffic pool and its bubble (logical cars, bodies bound, free, grown; zones; time per step).
  const pool = simulation.trafficPool(traffic.cars.length, !!session);
  debugPanel.textContent = [
    `model ${simulation.model}  car ${state.car.id}  ${state.transmission}`,
    `phase ${info?.phase ?? state.driftPhase}  drifting ${state.drifting}  kind ${state.driftEntryKind || '-'}`,
    `β ${deg(state.slip)}  βt ${info ? deg(info.targetBeta) : '-'}  λ ${info ? info.lambda.toFixed(2) : '-'}`,
    `r ${info ? info.yawRate.toFixed(2) : '-'} rad/s  θc ${info ? deg(info.courseOffset) : '-'}  yawOff ${deg(state.yawOffset)}`,
    `v ${state.speed.toFixed(0)} km/h  lat ${state.lateral.toFixed(2)}  gear ${state.gear}  steer ${state.steering.toFixed(2)}`,
    `respawns ${info?.respawns ?? 0}  ghost ${info ? info.ghost.toFixed(1) : '-'}  scrape ${state.scraping}`,
    pool
      ? `traffic ${pool.logical} logical  ${pool.active} bodies (peak ${pool.peakActive})  ${pool.available}/${pool.capacity} free  grown ${pool.expansions}  reused ${pool.recycled}`
      : `traffic ${traffic.cars.length} logical  one body each (pool off)`,
    pool ? `zones A${pool.zones.active} P${pool.zones.preparation} R${pool.zones.retention} I${pool.zones.inactive}  update ${pool.updateMs.toFixed(3)} ms  bubble ${pool.managementMs.toFixed(3)} ms  world ${pool.bodies} bodies ${pool.colliders} colliders` : '',
    pool && TRAFFIC_POOL.debugVisualization ? trafficStrip(pool.zoneOf) : '',
  ].filter(Boolean).join('\n');
}

/**
 * R295 (`?debug`): the traffic bubble as a strip of the road, 300 m behind to 900 m ahead of the player in 40 m
 * cells: ▲ the player, then per cell the most relevant zone of its cars (A active, P preparation, R retention, ·
 * logical only), blank with no car.
 */
function trafficStrip(zones: readonly string[]): string {
  const cell = 40;
  const cells = Array.from({ length: 30 }, () => ' ');
  const rank: Record<string, number> = { ' ': 0, '·': 1, R: 2, P: 3, A: 4 };
  const mark: Record<string, string> = { active: 'A', preparation: 'P', retention: 'R', inactive: '·' };
  for (const car of traffic.cars) {
    const index = Math.floor((car.distance - state.distance + 300) / cell);
    if (index < 0 || index >= cells.length) continue;
    const symbol = mark[zones[car.index]] ?? '·';
    if (rank[symbol] > rank[cells[index]]) cells[index] = symbol;
  }
  cells[300 / cell] = cells[300 / cell] === ' ' ? '▲' : cells[300 / cell];
  return `bubble −300 m [${cells.join('')}] +900 m`;
}

function updateHud(dt = 0): void {
  const driftBox = hudPreferences.get('drift');
  hud.setDriftBox(driftBox);
  const warning = mode === 'race' && !session?.battle?.outcome && hudPreferences.get('corner') ? curveWarnings.step({
    track: ROSSO_TRACK, length: TOTAL_DISTANCE, finish: session?.battle?.finish ?? TOTAL_DISTANCE,
    roadHalfWidth: CIRCUIT.profile.roadHalfWidth, distance: state.distance, speed: state.speed,
    obstacles: ROAD_OBSTACLES,
  }) : null;
  hud.update(state, skillChain, dt, warning);
  if (driftBox && mode === 'race') {
    const call = driftCaller.step(dt, state.drifting, state.driftTime);
    if (call) driftCallView.show(call, state.driftDirection || 1);
  }
  if (session && mode === 'race' && gameType !== 'grid') {
    // The duel's calls (R216): its continuous moments, then one word at a time.
    battleCaller.watch({ gap: session.rival.distance - state.distance, active: session.phase.phase === 'duel' && !session.battle?.outcome }, dt);
    {
      const call = battleCaller.step(dt);
      // On the sides, like the drift calls (R256): the shared ones (side by side, contact…) alternate sides; only the
      // outcome (YOU WIN / YOU LOSE) stays in the middle, before the result splash.
      if (call) {
        const side = placeDuelCall(call.side || (call.strong ? 0 : (sharedCallSide = -sharedCallSide)), driftCallView.current());
        battleCallView.show(call, side);
      }
    }
  }
  // Written only when it changes (R293: a new value every frame restarted its transition every frame).
  const vignette = clamp((state.speed - 110) / 320, 0, .48).toFixed(2);
  if (vignette !== shownVignette) { shownVignette = vignette; getElement('speed-vignette').style.opacity = vignette; }
}

/** The OPTIONS gear choices: the usual five, plus any button a gear holds from CONTROLS (R336). */
const gearChoices = (): number[] => [...new Set([...PAD_BINDABLE, ...(['shiftUp', 'shiftDown'] as GearAction[]).flatMap(action => controls.padBindings[action])])];
/** The player's gamepad buttons for an action, both families ("X / □"), or a dash when none. */
const padKeys = (action: keyof typeof controls.padBindings) => controls.padBindings[action].map(padButtonPair).join(' · ') || '—';
/** The player's keys for an action ("↑ / X / W"). */
const keyKeys = (...actions: Action[]) => actions.map(action => controls.bindings[action].map(keyLabel).join(' / ')).join(' · ');

/**
 * The drift guide that HOW TO PLAY used to open (R336: the main menu has CONTROLS in its place; the guide opens from
 * its TÉCNICAS button). The keys and buttons shown are the player's own.
 */
function showTechniques(): void {
  const car = CARS.find(candidate => candidate.id === selectedCar) ?? CARS[0];
  getElement('dialog-content').innerHTML = `
    <div class="eyebrow">HOW TO PLAY</div><h2>SET UP THE DRIFT<br>BEFORE THE CORNER.</h2>
    <p>Use the throttle, brake, steering, and gears to drift. Finish the drift without crashing to bank your combo.</p>
    <div class="control-grid"><div><kbd>${keyKeys('throttle')}</kbd> Throttle</div><div><kbd>${keyKeys('brake')}</kbd> Brake</div><div><kbd>${keyKeys('steerLeft', 'steerRight')}</kbd> Steer</div><div><kbd>${keyKeys('shiftDown', 'shiftUp')}</kbd> Shift down / up</div><div><kbd>${keyKeys('camera')}</kbd> Camera</div><div><kbd>H</kbd> Headlights</div><div><kbd>${keyKeys('pause')}</kbd> Pause</div><div><kbd>${keyKeys('driftTap')}</kbd> Drift shortcut</div></div>
    <h3>STARTING LIGHTS</h3><p>Build revs as the lights count down. Hit the PERFECT zone at green for a launch boost. Low revs bog the engine and the limiter makes the tires spin.</p>
    <h3>01 · TAP THE BRAKE</h3><p>Above 75 km/h, turn in and tap the brake while holding the throttle. Release the brake quickly to let the car rotate.</p>
    <h3>02 · QUICK SHIFT ${keyLabel(controls.bindings.shiftDown[0] ?? 'KeyQ')} → ${keyLabel(controls.bindings.shiftUp[0] ?? 'KeyE')}</h3><p>In manual, steer into the turn, downshift, then shift back up within half a second. During a drift, a quick shift while steering the other way links the next drift and keeps the combo.</p>
    <h3>03 · HOLD AND EXIT CLEANLY</h3><p>At full throttle, more steering widens the drift angle. Center the steering or countersteer to straighten the car and bank your points.</p>
    <h3>04 · MISSIONS AND CHECKPOINTS</h3><p>In Time Attack, stage missions award points and bonus time. Checkpoints add time, and crashes cost both time and your combo.</p>
    <h3>GEARBOX · ${car.name.toUpperCase()}</h3><p>Shift near <strong>${formatNumber(car.shiftRpm)} RPM</strong> for a perfect-shift boost.</p>
    <table><thead><tr><th>SHIFT</th><th>SPEED</th><th>TARGET RPM</th></tr></thead><tbody>${car.shiftSpeeds.map((speed, index) => `<tr><td>${index + 1} → ${index + 2}</td><td>${speed} km/h</td><td>${formatNumber(car.shiftRpm)} RPM</td></tr>`).join('')}</tbody></table>
    <h3>CONTROLLER LAYOUT</h3><div class="control-grid"><div><kbd>${padKeys('throttle')}</kbd> Throttle</div><div><kbd>${padKeys('brake')}</kbd> Brake (tap to drift)</div><div><kbd>Analog stick / D-pad</kbd> Steer</div><div><kbd>${padKeys('shiftUp')}</kbd> Shift up</div><div><kbd>${padKeys('shiftDown')}</kbd> Shift down</div><div><kbd>${padKeys('camera')}</kbd> Camera</div><div><kbd>${padButtonPair(PAD.START)}</kbd> Pause</div></div>
    <p class="note">Quick-shift on XInput or DualSense with ${padKeys('shiftDown')} → ${padKeys('shiftUp')} within half a second. Remap inputs in CONTROLS. In menus, the accelerator confirms, the brake goes back, and LB / RB changes cars in the garage.</p>`;
  infoDialog.showModal();
}

function showCredits(): void {
  renderCredits(getElement('dialog-content'));
  infoDialog.showModal();
}

getElement('pause-button').addEventListener('click', () => setPaused(true));
getElement('home-link').addEventListener('click', event => { event.preventDefault(); if (mode === 'garage') return; if (mode === 'paused' || mode === 'result') returnToGarage(); else setPaused(true); });
getElement('touch-up').addEventListener('click', () => requestShift(1));
getElement('touch-down').addEventListener('click', () => requestShift(-1));
getElement('close-dialog').addEventListener('click', () => infoDialog.close());
infoDialog.addEventListener('click', event => { if (event.target === infoDialog) { const bounds = infoDialog.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) infoDialog.close(); } });
getElement('reload-button').addEventListener('click', () => location.reload());
getElement('sound-button').addEventListener('click', () => { audio.start().then(() => setSound(!soundPreferred)).catch(() => showNotification('AUDIO UNAVAILABLE', 'The browser blocked audio output.')); });
getElement('fullscreen-button').addEventListener('click', async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
  catch { showNotification('TELA CHEIA', 'Use F11 no navegador para ampliar a pista.'); }
});

for (const button of touchButtons) {
  const control = button.dataset.input as TouchControl;
  const release = (event: PointerEvent) => { event.preventDefault(); controls.setTouch(control, false); button.classList.remove('pressed'); };
  button.addEventListener('pointerdown', event => { event.preventDefault(); button.setPointerCapture(event.pointerId); controls.setTouch(control, true); button.classList.add('pressed'); });
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', () => { controls.setTouch(control, false); button.classList.remove('pressed'); });
}

window.addEventListener('keydown', event => {
  if (photoMenu?.active) { photoMenu.keyDown(event); return; }
  if (garageShowroom?.active) {
    if (garageShowroom.keyDown(event)) return;
    if (!event.ctrlKey && !event.metaKey && !event.altKey && Object.values(controls.vehicleBindings.keys).includes(event.code)) event.preventDefault();
  }
  if (infoDialog.open) return;
  if (mode !== 'garage' && mode !== 'result' && controls.isGameKey(event.code)) event.preventDefault();
  if ((event.code === 'Enter' || event.code === 'NumpadEnter' || (event.code === 'Space' && mode === 'garage')) && (mode === 'garage' || mode === 'result')) event.preventDefault();
  controls.handleKeyDown(event);
  if (event.repeat) return;
  if (event.code === 'KeyR' && !pauseMenu.busy && mode === 'paused') void startRace(lastCourse, false, { reuseRivals: true });
  if (event.code === 'KeyR' && mode === 'result') { continueRace(); }
});
window.addEventListener('keyup', event => {
  if (photoMenu?.active) photoMenu.keyUp(event);
  else controls.handleKeyUp(event);
});
// Start the AudioContext on the first gesture (not at race start): output devices take a moment to open,
// and the garage gets its menu sounds.
const unlockAudio = () => {
  window.removeEventListener('pointerdown', unlockAudio, true);
  window.removeEventListener('keydown', unlockAudio, true);
  audio.start().then(() => setSound(soundPreferred)).catch(() => {});
};
window.addEventListener('pointerdown', unlockAudio, true);
window.addEventListener('keydown', unlockAudio, true);
window.addEventListener('blur', () => { photoMenu?.clearKeys(); resetInputs(); setPaused(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { photoMenu?.clearKeys(); resetInputs(); setPaused(true); } });
window.addEventListener('resize', () => { renderer.resize(); speedLines.resize(); });
window.addEventListener('contextmenu', event => { if (mode === 'race') event.preventDefault(); });
// R185: a notice slides up at the bottom with the controller drawn in lines, on connect and on disconnect.
window.addEventListener('gamepadconnected', event => padToast.show(true, event.gamepad.id, controls.padBindings, controls.racingWheel));
window.addEventListener('gamepaddisconnected', event => padToast.show(false, event.gamepad.id, controls.padBindings, controls.racingWheel));

/**
 * One display frame: the game's frame (animate) and, for the performance overlay (R344), how long its JS took. Scheduled
 * first: an exception in one frame must not freeze the game loop for good.
 */
function frame(timestamp: number): void {
  requestAnimationFrame(frame);
  const start = performance.now();
  try { animate(timestamp); } finally { perfOverlay.frame(timestamp, performance.now() - start); }
}

function animate(timestamp: number): void {
  const interval = timestamp - (lastTimestamp || timestamp);
  const dt = Math.min(interval / 1000, .055);
  lastTimestamp = timestamp;
  const measuring = mode === 'race' && !document.hidden;
  if (measuring && governor.enabled) {
    if (!measuredRace) holdGovernor(governor);
    governor.heavy = state.drifting;
    const change = stepGovernor(governor, interval);
    if (change) applyLoad(loadSteps(quality)[change.to]);
  }
  measuredRace = measuring;
  frameCount++;
  updateInput(dt);
  if (mode === 'countdown' && raceLoading && !loading.active) {
    raceLoading = false;
    if (unannouncedTrack) { hud.nowPlaying(unannouncedTrack.title, unannouncedTrack.jp); unannouncedTrack = null; }
    if (gameType === 'grid' && session) {
      session.go();
      mode = 'race';
      accumulator = 0;
      capturePreviousPose();
      captureRivalPose();
      interpolationAlpha = 1;
    } else if (session?.setup.rule === 'race') {
      beginRollingStart();
    } else if (session) startArrival();
    else {
      // The loading screen just left: the start lights come on from red.
      startTime = 0;
      shownLight = -1;
      startLights.show(state.car);
      // The meter wakes up: both needles sweep to full scale and back (R200).
      hud.sweep();
    }
  }
  if (mode === 'versus') updateVersus(dt);
  if (mode === 'arrival') updateArrival(dt);
  if (mode === 'countdown' && !raceLoading && session?.setup.rule === 'race') {
    updateRollingStart(session, dt);
  } else if (mode === 'countdown' && !raceLoading) {
    // Start lights (R180): red, yellow, green. The accelerator already works: the engine revs freely at the line
    // (the tachometer, the engine sound, the launch meter, the body shake and the camera zoom follow the revs).
    // In a duel (R212) the rival revs next to the player and holds the revs it picked for the green.
    startTime += dt;
    const phase = lightPhase(startTime);
    revInPlace(state, debugPedal ?? input.throttle, dt);
    if (session) {
      if (phase < 3) updateStartBoost(session, dt);
      const pedal = rivalLaunchPedal(startTime, START_LIGHTS.yellow, rivalShare, session.rival.car.redline);
      revInPlace(session.rival, pedal, dt);
      rivalInput = { throttle: pedal, brake: 0, steer: 0, handbrake: false };
    }
    startLights.update(phase, state.rpm);
    if (phase !== shownLight) {
      shownLight = phase;
      if (phase > 0) audio.playEvent({ type: 'shift', message: phase === 3 ? 'VAI!' : String(3 - phase), value: phase === 3 ? 5 : 2 });
      if (phase === 1 || phase === 2) rumble.pulse('shift', 0.5);
    }
    if (phase === 3) {
      // The green: the revs right now decide the start (ProStreet launch), then the race is on.
      const grade = applyLaunch(state);
      startLights.result(grade);
      if (grade === 'perfect') { speedLines.pulse(0.45); rumble.pulse('perfect-shift', 1.2); }
      else if (grade === 'good') rumble.pulse('shift', 1);
      else if (grade === 'spin') rumble.pulse('landing', 0.9);
      if (session) {
        // The rival's own launch, from the revs it held; then the duel is on from the line.
        applyLaunch(session.rival);
        session.go();
        // The GO! has the screen first (R227): the calls wait until it has gone.
        battleCaller.hold(START_LIGHTS.goTime);
        // The lead changes a few times off the line: its callout waits, so the launch calls read.
        leadCalloutAt = performance.now();
        captureRivalPose();
      }
      mode = 'race';accumulator = 0;capturePreviousPose();interpolationAlpha = 0;
    }
  }
  if (mode === 'race') {
    const driving = debugDrive ?? input;
    accumulator = Math.min(accumulator + dt, .1);
    const running = () => (session ? !battleFinished : state.status === 'running');
    while (accumulator >= FIXED_STEP && running()) {
      capturePreviousPose();
      if (session) {
        // The duel: the rival's driving, the rubber band, both cars in one physics world, the rules and the phases.
        captureRivalPose();
        const result = session.step(driving, FIXED_STEP);
        rivalInput = result.rivalInput;
        processEvents(result.player);
        processSkillEvents(stepSkills(skillChain, state, traffic, result.player, FIXED_STEP));
        if (result.rival.length) {
          if (result.rival.some(event => event.type === 'respawn')) captureRivalPose();
          renderer.handleRivalEvents(result.rival);
          // The rival's crashes nearby are heard (contacts already sound through the player's own event).
          if (Math.abs(session.rival.distance - state.distance) < 60) for (const event of result.rival) if (event.type === 'collision' && event.kind !== 'car') audio.playEvent(event);
        }
        processBattleStep(result);
      } else {
        const stepEvents = simulation.step(state, traffic, driving, FIXED_STEP);
        processEvents(stepEvents);
        processSkillEvents(stepSkills(skillChain, state, traffic, stepEvents, FIXED_STEP));
      }
      accumulator -= FIXED_STEP;
    }
    // Guard rail grind: a word on the rail side when a scrape starts.
    if (state.scraping && !wasScraping) sfx.trigger('scrape', state.scrapeSide ?? (Math.sign(state.lateral) || 1));
    wasScraping = state.scraping;
    // Render between the last two fixed steps so motion is continuous at any display refresh rate.
    interpolationAlpha = running() ? accumulator / FIXED_STEP : 1;
  }
  if (debugDraft !== null) state.draft = debugDraft;
  const views = stageViews();
  const { view, arriving, rolling, rivalPedals } = views;
  // The speed lines are drawn inside the game's frame (R293): their triangles are built before it.
  speedLines.render(mode === 'paused' ? 0 : dt, { speedKmh: view.speed, drifting: state.drifting, twoWheel: leanAmount(state.twoWheel), draft: state.draft, tunnel: tunnelRushAt(state.distance), active: mode === 'race' });
  // The cabinet screens cover the viewport with stills or recorded footage.
  const covered = loading.active || (titleCover && mode === 'garage' && !!menu?.coversScene());
  sceneCovered = covered;
  if (!covered) drawScene(views, dt, timestamp);
  if (mode === 'garage' && !raceLoading && !covered) renderer.warmGarage();
  if (session && mode !== 'result' && !warm?.playing) {
    const approachLeft = session.setup.rule === 'race' && !session.battle ? pointToPointLength(state.courseStart) + state.courseStart - state.distance : undefined;
    const pack = session.pack;
    const showPlates = mode === 'race' && !covered && gameType !== 'grid';
    const markers = showPlates ? pack ? renderer.packMarkers() : [renderer.rivalMarker()] : [];
    const rivals = pack ? pack.rivals.map(entry => entry.state) : [session.rival];
    battleHud.update({
      battle: session.battle, phase: session.phase, gap: session.rival.distance - state.distance, approachLeft,
      rivals: rivals.map((_, index) => ({ marker: markers[index] ?? null })),
      pack: pack?.race,
      lap: pack?.race?.lapLength ? pack.race.completedLaps + 1 : CIRCUIT.lapLength ? raceLap(state.distance, CIRCUIT.lapLength) : undefined,
    });
  }
  sfx.update();
  if (!warm?.playing) draftMeter.update({ run: skillChain.draft, charge: state.draft ?? 0, active: mode === 'race', blur: quality !== 'low' }, mode === 'paused' ? 0 : dt);
  const soundstageCar = mode === 'garage' ? selectedCar : state.car.id;
  if (soundstageCar !== 'bassline' || raceLoading) soundstageOn = false;
  const soundstageActive = soundstageOn && (mode === 'garage' || mode === 'race');
  const bass = audio.updateSoundstage(soundstageActive ? getVehicleSetup('bassline').skin ?? 'original' : null);
  if (soundstageCar === 'bassline') renderer.vehicleBass(bass);
  const heard = arriving ?? session?.rival ?? null;
  const gap = heard ? heard.distance - state.distance : 0;
  const rivalSound: RivalSound | null = heard ? {
    state: heard, throttle: rivalPedals.throttle, distance: gap, across: heard.lateral - state.lateral,
    closing: Math.sign(gap) * (state.speed - heard.speed) / 3.6,
  } : null;
  audio.update(rolling ?? state, mode === 'race' || mode === 'countdown' || mode === 'arrival' || mode === 'versus', dt, input, traffic.cars, rivalSound);
  audio.updateMenuMusic(mode === 'garage' && !raceLoading);
  rumble.update(dt, {
    active: mode === 'race', speedKmh: state.speed, drifting: state.drifting, slip: state.slip, scraping: state.scraping, offRoad: state.offRoad,
    twoWheel: leanAmount(state.twoWheel), twoWheelScrape: state.twoWheel.scrape * Math.min(1, state.speed / 200), twoWheelUnstable: state.twoWheel.side ? instability(state.twoWheel) : 0,
  });
  if (mode === 'garage') {
    if (!garageShowroom?.active) menu?.update(dt);
    if (debugPanel && !debugPanel.hidden) updateDebug();
  }
  else {
    if (mode === 'result') { cover.update(dt); results.update(dt); }
    hudAccumulator += dt;mapAccumulator += dt;
    if (!warm?.playing) updateHud(mode === 'paused' ? 0 : dt);
    if (hudAccumulator > .06) { updateDebug(); hudAccumulator = 0; }
    if (mapAccumulator > .066 && hudPreferences.get('map')) {
      hud.drawMap(view, session?.battle?.finish ?? TOTAL_DISTANCE, session ? { distance: session.rival.distance, lateral: session.rival.lateral, color: rivalAccent(session.setup.rival) } : undefined);
      mapAccumulator = 0;
    }
  }
  if (notificationExpires && timestamp > notificationExpires) { getElement('notification').classList.remove('visible');notificationExpires = 0; }
  if (bannerExpires && timestamp > bannerExpires && mode !== 'countdown') { setHidden('race-banner', true);bannerExpires = 0; }
}

/** What the frame shows: the player and the rival between the last two steps, or as the staged scenes place them. */
function stageViews() {
  const view = mode === 'race' || mode === 'paused' ? getRenderState(interpolationAlpha) : getRenderState(1);
  // The rival as drawn and heard: its arrival pose in the arrival scene (R212), else its own state.
  // In the VS screen's roll-in (R220), both cars as they come up to the line.
  const arriving = mode === 'arrival' && arrivalState ? arrivalState : mode === 'versus' && versusRival ? versusRival : null;
  const rolling = mode === 'versus' && versusPlayer ? versusPlayer : null;
  const rivalPedals = mode === 'arrival' && arrivalState ? arrivalInput : rivalInput;
  const rivalView: RivalView | null = session && !session.pack?.rivals[0].retired ? {
    state: arriving ?? getRivalRenderState(mode === 'race' || mode === 'paused' ? interpolationAlpha : 1),
    brake: rivalPedals.brake, throttle: session.pack?.rivals[0].input.throttle ?? rivalPedals.throttle,
  } : null;
  return { view, arriving, rolling, rivalPedals, rivalView };
}

function drawScene({ view, rolling, rivalView }: ReturnType<typeof stageViews>, dt: number, timestamp: number): void {
  renderer.render(rolling ?? view, traffic, mode, mode === 'paused' || mode === 'result' || photoMenu?.active ? 0 : dt, timestamp / 1000, cameraMode, interpolationAlpha, {
    rearView: controls.rearView,
    rival: rivalView, arrival: mode === 'arrival' && arrivalState ? { shot: arrivalShot } : null,
    packRivals: getExtraRivalViews(mode === 'race' || mode === 'paused' ? interpolationAlpha : 1),
    packShot: (rehearsing || !raceLoading) && session?.pack && (mode === 'countdown' || (mode === 'paused' && pausedMode === 'countdown')) && startTime < rollingIntroEnd
      ? { variant: packIntroIndex % 3, progress: startTime / rollingIntroEnd } : undefined,
    rollingShot: (rehearsing || !raceLoading) && !session?.pack && session?.setup.rule === 'race' && (mode === 'countdown' || (mode === 'paused' && pausedMode === 'countdown')) && startTime < rollingIntroEnd
      ? { ...rollingFraming, time: startTime, passIn: rollingIntroEnd - ROLLING_START.pass - startTime } : undefined,
    line: mode === 'versus' ? state.distance : undefined, playerBrake: mode === 'versus' ? versusBrake : undefined,
  });
}

function setCameraMode(index: number): void {
  cameraMode = ((index % CAMERA_PRESETS.length) + CAMERA_PRESETS.length) % CAMERA_PRESETS.length;
  audio.setCameraMode(CAMERA_PRESETS[cameraMode].id);
}

function setVolumes(next: Partial<Volumes>): void {
  audio.setVolumes(next);
  setSaved('rosso-volumes', JSON.stringify({ ...audio.volumes, v: VOLUMES_VERSION }));
}

function setMusic(enabled: boolean): void {
  audio.setMusicEnabled(enabled);
  setSaved('rosso-music', String(enabled));
  if (enabled) { setSound(true); audio.start().catch(() => setSound(false)); }
}

async function toggleFullscreen(): Promise<void> {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
  catch { showNotification('TELA CHEIA', 'Use F11 no navegador para ampliar a pista.'); }
}

/** STYLISH RANK NA TELA: in the pause and in the main menu options (off by default). */
/** MEDIDOR: the car's own meter or the racing meter for every car (R200), saved. */
let meterType: MeterType = getSaved('rosso-meter', 'car') === 'race' ? 'race' : 'car';
hud.setMeterType(meterType);
const meterSetting = { get: () => meterType, set: (value: MeterType) => { meterType = value; hud.setMeterType(value); setSaved('rosso-meter', value); } };
const styleRankSetting = {
  get: () => styleRankVisible,
  set: (value: boolean) => { styleRankVisible = value; hud.setStyleVisible(value); setSaved('rosso-hud-style-rank', value ? '1' : '0'); },
};
/**
 * R344: OPTIONS › DEVELOPER: the performance overlay (src/ui/perfOverlay.ts), off by default, saved with its corner.
 * Its full level reads the renderer (draw calls, triangles, GPU objects, drawing buffer) and the quality's governor;
 * on the title the 3D is not drawn (R342), and it says so.
 */
const perfOverlay = createPerfOverlay({
  readings: () => ({ ...renderer.perfReadings(), quality: QUALITY_LABEL[quality], step: governor.step, steps: loadSteps(quality).length, drawn: !sceneCovered }),
}, { level: Number(getSaved(PERF_KEYS.level, '0')), corner: Number(getSaved(PERF_KEYS.corner, '0')) });
const perfSetting = {
  level: { get: () => perfOverlay.level, set: (value: number) => { perfOverlay.setLevel(value); setSaved(PERF_KEYS.level, String(perfOverlay.level)); } },
  corner: { get: () => perfOverlay.corner, set: (value: number) => { perfOverlay.setCorner(value); setSaved(PERF_KEYS.corner, String(perfOverlay.corner)); } },
};
/** The drift camera, in the pause's and the main menu's CAMERA group (R301). */
const cinematicSetting = { get: () => cinematicEnabled, set: (value: boolean) => { cinematicEnabled = value; renderer.setCinematic(value); setSaved('rosso-cinematic', String(value)); } };
const battleBoostSetting = { get: () => battleBoost, set: (value: boolean) => { battleBoost = value; setSaved('rosso-battle-boost', String(value)); } };
/** R331: the race on the pause screen: circuit, course and game, and the data so far. */
function pauseInfo(): PauseInfo {
  const car = CARS.find(candidate => candidate.id === selectedCar) ?? CARS[0];
  const clock = (seconds: number) => `${Math.floor(seconds / 60)}'${String(Math.floor(seconds % 60)).padStart(2, '0')}"${String(Math.floor((seconds % 1) * 100)).padStart(2, '0')}`;
  const km = (metres: number) => (metres / 1000).toFixed(1);
  const done = Math.max(0, Math.min(TOTAL_DISTANCE, state.distance) - state.courseStart);
  const length = Math.max(1, TOTAL_DISTANCE - state.courseStart);
  const rows: PauseInfo['rows'] = [
    { label: 'CAR', value: carTitle(car).toUpperCase() },
    { label: 'RACE TIME', value: clock(state.elapsed) },
    { label: 'COURSE', value: `${km(done)} / ${km(length)} KM` },
  ];
  if (session) {
    const gap = session.rival.distance - state.distance;
    if (session.pack) rows.push({ label: 'RIVALS', value: String(session.pack.rivals.length) });
    else {
      rows.push({ label: 'RIVAL', value: session.setup.rival.nick });
      rows.push({ label: 'GAP', value: `${gap > 0 ? '−' : '+'}${Math.round(Math.abs(gap))} M` });
    }
  } else {
    rows.push({ label: 'TIME LEFT', value: clock(Math.max(0, state.timeLeft)) });
    rows.push({ label: 'POINTS', value: Math.round(state.score).toLocaleString('en-US') });
  }
  rows.push({ label: 'BEST DRIFT', value: Math.round(state.bestDrift).toLocaleString('en-US') });
  const game = session && !session.pack ? `${GAME_LABEL[gameType]} VS ${session.setup.rival.nick}` : GAME_LABEL[gameType];
  return { title: CIRCUIT.name.toUpperCase(), subtitle: `${lastCourse.name.toUpperCase()} · ${game}`, rows };
}
const studioPreview = location.pathname.startsWith('/preview/');
photoMenu = createPhotoMenu(getElement('photo-mode'), {
  start: settings => renderer.startPhotoMode(settings),
  stop: () => renderer.stopPhotoMode(),
  resetCamera: () => renderer.resetPhotoCamera(),
  move: delta => renderer.movePhotoCamera(delta),
  inclination: () => renderer.photoInclination(),
  focus: (x, y) => renderer.focusPhotoCamera(x, y),
  capture: () => renderer.captureStill(),
  back() {
    photoMenu.close();
    if (garageShowroom?.active) {
      resetInputs();
      garageShowroom.focusPhoto();
      return;
    }
    if (mode !== 'paused') return;
    resetInputs();
    pauseMenu.open();
    setHidden('pause-overlay', false);
    getElement('pause-overlay').querySelector<HTMLButtonElement>('.pz-button.selected')?.focus({ preventScroll: true });
  },
});

garageShowroom = createGarageShowroom(getElement('garage-showroom'), {
  car: () => selectedCar,
  select: id => void setCar(id),
  setup: getVehicleSetup,
  configure: setVehicleSetup,
  paint: getPaint,
  repaint: setPaint,
  supports: vehicleSupports,
  act: actOnVehicle,
  status: () => renderer.garageCarStatus(),
  shortcutAvailable: key => !Object.values(controls.vehicleBindings.keys).includes(key),
  frame: clearFrame => renderer.setGarageView({ shot: 'turntable', inspect: true, clearFrame }, selectedCar),
  orbit: renderer.garageOrbit,
  photo() {
    resetInputs();
    photoMenu.open('garage');
  },
  back() {
    resetInputs();
    garageShowroom.close();
    renderer.setGarageView({ shot: 'title' });
    menu?.open('mode', 'garage');
  },
});

pauseMenu = createPauseMenu(getElement('pause-overlay'), {
  confirmKey: confirmGlyph,
  backKey: () => pedalGlyph('brake'),
  hud: {
    get: hudPreferences.get,
    set(part, visible) {
      hudPreferences.set(part, visible);
      const driftBox = hudPreferences.get('drift');
      hud.setDriftBox(driftBox);
      if (!driftBox) { driftCaller.reset(); driftCallView.clear(); }
    },
  },
  resume: () => setPaused(false),
  photo() {
    if (mode !== 'paused') return;
    resetInputs();
    setHidden('pause-overlay', true);
    photoMenu.open();
  },
  info: pauseInfo,
  restart: () => void startRace(lastCourse, false, { reuseRivals: true }),
  garage: returnToGarage,
  camera: { labels: CAMERA_PRESETS.map(preset => preset.label), get: () => cameraMode, set: setCameraMode },
  cinematic: cinematicSetting,
  battleBoost: battleBoostSetting,
  debugBoost: {
    get: () => session ? session.boost === 'battle' : battleBoost,
    set: value => {
      battleBoostSetting.set(value);
      session?.setBoostPolicy(value ? 'battle' : 'off');
    },
  },
  handicap: {
    tuning: handicap,
    set: (field, value) => {
      setHandicapSlider(handicap, field, value);
      setSaved('rosso-handicap', JSON.stringify(handicap));
    },
    reset: () => {
      Object.assign(handicap, DEFAULT_HANDICAP);
      setSaved('rosso-handicap', JSON.stringify(handicap));
    },
  },
  cameraRoll: { labels: [...CORNER_ROLL.labels], get: () => cameraRollLevel, set: setCameraRoll },
  rumble: { labels: [...RUMBLE.labels], get: () => rumbleLevel, set: setRumbleLevel },
  styleRank: styleRankSetting,
  meter: meterSetting,
  sound: { get: () => soundPreferred, set: value => { audio.start().then(() => setSound(value)).catch(() => setSound(false)); setSound(value); } },
  music: { get: () => audio.musicEnabled, set: setMusic },
  volumes: { get: () => audio.volumes, set: setVolumes },
  fullscreen: { get: () => !!document.fullscreenElement, toggle: toggleFullscreen },
  perf: perfSetting,
  controls,
  saveBindings,
  savePadBindings,
  saveVehicleBindings: saveVehicleControls,
  playUi: cue => audio.playUi(cue),
});
document.addEventListener('fullscreenchange', () => { pauseMenu.refresh(); menu?.refresh(); });

function continueRace(reuseRivals = false): void { void startRace(lastCourse, true, { reuseRivals }); }

const results = createResultScreen(getElement('result-overlay'), {
  retry: continueRace,
  courseSelect: () => returnToGarage('track'),
  // With no credit left the machine goes back to its attract (title) screen.
  menu: () => returnToGarage('mode'),
  playUi: cue => audio.playUi(cue),
});

const battleResult = createBattleResult(getElement('battle-result'), {
  rematch: () => continueRace(true),
  newRace: () => continueRace(),
  menu: () => returnToGarage('mode'),
  playUi: cue => audio.playUi(cue),
  talkBlip: () => audio.playBattle('talk'),
});

const carPortrait = (id: string) => `assets/ui/vehicles/${encodeURIComponent(content.cars[id]?.base ?? id)}.webp`;
menu = createArcadeMenu(getElement('garage'), {
  getCar: () => selectedCar,
  setCar: id => void setCar(id),
  getTransmission: () => transmission,
  setTransmission,
  styleRank: styleRankSetting,
  meter: meterSetting,
  camera: { labels: CAMERA_PRESETS.map(preset => preset.label), get: () => cameraMode, set: setCameraMode },
  cinematic: cinematicSetting,
  battleBoost: battleBoostSetting,
  cameraRoll: { labels: [...CORNER_ROLL.labels], get: () => cameraRollLevel, set: setCameraRoll },
  rumble: { labels: [...RUMBLE.labels], get: () => rumbleLevel, set: setRumbleLevel },
  // R336: a gear mapped on CONTROLS to a button outside the usual five (a trigger, A, BACK…) shows as itself.
  padGear: {
    get labels() { return gearChoices().map(padButtonPair); },
    get: action => Math.max(0, gearChoices().indexOf(controls.padBindings[action][0] ?? -1)),
    set: (action, index) => {
      const choices = gearChoices();
      const button = choices[((index % choices.length) + choices.length) % choices.length];
      controls.setPadBindings(assignPadButton(controls.padBindings, action, button));
      savePadBindings(controls.padBindings);
    },
  },
  controlSetup: {
    bindings: () => controls.bindings,
    padBindings: () => controls.padBindings,
    device: () => inputDevice,
    connectedPad: () => controls.connectedPad(),
    vehicleBindings: () => controls.vehicleBindings,
    pressedPadButtons: () => controls.pressedPadButtons(),
    captureKey: () => controls.captureKey(),
    capturePad: vehicle => controls.capturePad(vehicle),
    cancelCapture: () => controls.cancelCapture(),
    save: (bindings, padBindings, device, vehicle) => {
      controls.setBindings(bindings);
      saveBindings(controls.bindings);
      controls.setPadBindings(padBindings);
      savePadBindings(controls.padBindings);
      controls.setVehicleBindings(vehicle);
      saveVehicleControls(controls.vehicleBindings);
      inputDevice = device;
      saveInputDevice(device);
      controls.preferDevice(device);
    },
    showTechniques,
    calibrateWheel: () => { controls.reset(); showWheelSetup(infoDialog, profile => controls.setRacingWheel(profile)); },
  },
  sound: { get: () => soundPreferred, set: value => { audio.start().then(() => setSound(value)).catch(() => setSound(false)); setSound(value); } },
  music: { get: () => audio.musicEnabled, set: setMusic },
  volumes: { get: () => audio.volumes, set: setVolumes },
  fullscreen: { get: () => !!document.fullscreenElement, toggle: () => void toggleFullscreen() },
  perf: perfSetting,
  bestScore: () => bestScore,
  personality: id => PERSONALITIES.get(id) ?? PERSONALITIES.get(CARS[0].id)!,
  getCircuit: () => CIRCUIT.id,
  getPaint,
  setPaint,
  getVehicleSetup,
  setVehicleSetup,
  start: id => {
    const circuit = selectCircuit(id);
    setSaved('rosso-circuit', circuit.id);
    void startRace(circuitCourse('free'), true);
  },
  // The engine's recordings read and decoded while the player picks the transmission.
  prepare: () => { if (!booting && mode === 'garage') void audio.prepareCar(selectedCar).catch(() => undefined); },
  showCredits: () => void showCredits(),
  openGarage() {
    menu?.hide();
    resetInputs();
    garageShowroom.open();
  },
  setView: view => renderer.setGarageView(view, selectedCar),
  carLoading: () => renderer.carLoading(),
  playUi: cue => {
    if (booting) return;
    audio.playUi(cue);
    // R168: in the main menus, a light, short engine blip when the selection moves and when something is chosen.
    if (cue === 'cursor' || cue === 'change') audio.playUi('rev-move');
    else if (cue === 'confirm') audio.playUi('rev');
  },
  playRev: id => audio.playRev(id),
  thumbnail: carPortrait,
  padStyle: () => controls.padStyle,
  confirmKey: confirmGlyph,
  backKey: () => pedalGlyph('brake'),
  gameType: {
    get: () => gameType,
    set: requested => {
      const value = parseGameType(requested);
      gameType = value;
      setSaved('rosso-game-type', value);
    },
  },
  battleAvailable: () => physicsReady && simulation.model !== 'legacy',
  // The cabinet's wheel and pedals on the ARCADE MODE screen follow the live driving input (R303, R304).
  steer: () => input.steer,
  throttle: () => input.throttle,
  brake: () => input.brake,
});

setTransmission(transmission);
// The circuit supplies the base time when the player selects its default lighting.
configureQuality();
setSound(soundPreferred);
// Music on by default (the eurobeat radio); the choice in the options is remembered.
audio.setMusicEnabled(getSaved('rosso-music', 'true') === 'true');
// A song that starts under the NOW LOADING screen is announced when the screen leaves (R289), so its name is seen.
audio.onMusicTrack(track => {
  if (mode !== 'race' && mode !== 'countdown') return;
  if (raceLoading) unannouncedTrack = track;
  else hud.nowPlaying(track.title, track.jp);
});
renderer.setCinematic(cinematicEnabled);
renderer.setCornerRoll(cameraRollLevel);
audio.setCameraMode(CAMERA_PRESETS[cameraMode].id);
menu.open('title');
menu.setLoading(loadProgress, false);

/** Stillness before a car is built in the background (ms). */
const GARAGE_QUIET = 900;
/** R411: the garage's cars, built and compiled before the player can ask for them, whatever the game they pick. */
const garageStrip = [...CARS].sort(byPower).map(car => car.id);
const garageFrame = () => renderer.render(getRenderState(1), traffic, 'garage', 0, performance.now() / 1000, cameraMode, 1);
const garageOrder = () => carsFrom(garageStrip, Math.max(0, garageStrip.indexOf(selectedCar)));
/**
 * Nobody would see half a second without a frame: a still 2D screen and hands off the controls. Never with the car
 * turning on the platform.
 */
let lastInputAt = 0;
for (const type of ['keydown', 'pointerdown', 'pointermove', 'wheel']) window.addEventListener(type, () => { lastInputAt = performance.now(); }, { capture: true, passive: true });
const garageQuiet = () => mode === 'garage' && !raceLoading && !!menu?.coversScene() && !garageShowroom?.active && !photoMenu?.active
  && performance.now() - lastInputAt > GARAGE_QUIET;
/** The whole strip in the background: at the title after the first cars, and again after each race. */
let garageWork: Promise<void> = Promise.resolve();
function warmStrip(): void {
  garageWork = garageWork.then(() => mode === 'garage' && !raceLoading
    ? renderer.prepareGarage(garageOrder(), { frame: garageFrame, quiet: garageQuiet }) : undefined)
    .catch(error => console.warn('Garage warm-up stopped', error));
}
const boot = createBootScreen(getElement('boot'));
const bootPictures = holdPictures(menuPictures(carPortrait),
  share => boot.progress('pictures', share));
const booted = () => !boot.active;
const bootFrom = performance.now();
/** When each part of the first loading screen was done (ms since the page was asked for). */
const bootTimes: Record<string, number> = {};
const bootMark = (name: string) => { bootTimes[name] = Math.round(performance.now()); };
void bootPictures.then(() => bootMark('pictures'));
/** The first cars together, then the others one by one while there is time. */
async function prepareFirstCars(): Promise<void> {
  const order = garageOrder(), total = order.length;
  const batch = (ids: string[], before: number) => renderer.prepareGarage(ids, {
    frame: garageFrame,
    onProgress: (share, ready) => boot.progress('cars', (before + share * ids.length) / total, `Carros · ${Math.min(total, before + ready + 1)} de ${total}`),
  });
  await batch(order.slice(0, BOOT.cars), 0);
  bootMark('firstCars');
  for (let i = BOOT.cars; i < total && boot.active && performance.now() - bootFrom < BOOT.whole * 1000; i++) await batch([order[i]], i);
}
const bootCars = prepareFirstCars().catch(error => console.warn('Garage warm-up stopped', error)).then(() => bootMark('cars'));
/** The menus walked under the loading screen, out of reach of the keyboard, the mouse and screen readers (index.html). */
const menuRoot = getElement('garage');
const rehearse = (screens: readonly MenuScreen[]) => rehearseMenus((screen, part) => menu?.rehearse(screen, part), screens, booted)
  .catch(error => console.warn('Menu warm-up stopped', error));
const bootMenus = Promise.all([bootPictures, document.fonts?.ready]).then(() => rehearse(MENU_WARM.flat)).then(() => { bootMark('menus'); boot.progress('menus', .6); });
/** The walk went all the way, back to a title at rest. */
let walked = false;
/** The player's car, whatever the walk left on the turntable. */
const bootCar = selectedCar;
function leaveBoot(): void {
  boot.leave();
  if (selectedCar !== bootCar) void setCar(bootCar);
  booting = false;
  bootMark('title');
  // At the limit the walk stops wherever it was, maybe with a choice flashing or the shutter down.
  if (!walked) menu?.open('title');
  menuRoot.inert = false;
  document.body.classList.remove('booting');
}
const physicsLoad = createSimulation(requestedModel(location.search)).then(created => { simulation = created; }).catch(error => {
  console.error('Physics unavailable, using the legacy model', error);
  simulation = createLegacySimulation();
}).finally(() => { physicsReady = true; });
physicsLoad.then(async () => {
  boot.progress('physics', 1);
  bootMark('physics');
  await Promise.race([
    Promise.all([bootPictures, bootCars, bootMenus]).then(() => { boot.progress('menus', .7, 'Garagem'); return rehearse(MENU_WARM.showroom); }).then(() => { walked = boot.active; }),
    // Counted from the start: the physics above may have taken a good part of it.
    new Promise(resolve => setTimeout(resolve, Math.max(0, BOOT.limit * 1000 - (performance.now() - bootFrom)))),
  ]);
  assetReady = true;
  menu?.setLoading(100, true);
  leaveBoot();
  void bootCars.then(warmStrip);
  void holdPictures(skinPictures());
}).catch(error => {
  leaveBoot();
  loadingFailed = true;
  console.error('Asset load failed', error);
  menu?.setLoading(loadProgress, false, true);
  showError('A 3D model failed to load. Check your connection and reload the page.');
});
requestAnimationFrame(frame);

// Read-only diagnostics, also useful when investigating browser compatibility.
Object.defineProperty(window, '__rossoCoast', { value: {
  audio: () => audio.debug(),
  getState: () => ({ mode, mobileWarning: mobileWarning.visible, loading: raceLoading, loadingMode: loading.mode, loadingProgress: loading.progress, startTime, startLight: shownLight, launch: state.launchGrade, launchBoost: state.launchBoost, launchSpin: state.launchSpin, model: simulation.model, phase: state.driftPhase, collisions: state.collisions, car: state.car.id, speed: state.speed, distance: state.distance, gear: state.gear, rpm: state.rpm, drift: state.drifting, driftTime: state.driftTime, driftKind: state.driftEntryKind, lateral: state.lateral, slip: state.slip, steering: state.steering, air: state.airHeight, airRoll: state.airRoll, cameraMode, score: state.score, draft: state.draft ?? 0, twoWheel: state.twoWheel.phase, assetsReady: assetReady, frames: frameCount, renderer: renderer.getStats(),
    // R293: the frame-rate governor (step of loadSteps(quality), on/off, how many changes so far).
    load: { step: governor.step, enabled: governor.enabled, changes: governor.changes, quality },
    // R295: the traffic pool (only with ?debug: counters, zones, timings and the world's bodies; null when off).
    trafficPool: DEBUG ? simulation.trafficPool(traffic.cars.length, !!session) : undefined,
    gameType,
    battle: session ? { phase: session.phase.phase, rule: session.setup.rule, rival: session.setup.rival.id, gap: session.rival.distance - state.distance, outcome: session.battle?.outcome ?? null, draft: state.draft } : null }),
}, writable: false });

// `?debug`: end the current race on demand (result screen checks without driving the whole course).
if (DEBUG) Object.defineProperty(window, '__rossoDebug', { value: {
  /** Read or pin the render load for benchmarks. */
  load(step?: number, enabled = governor.enabled) {
    if (step !== undefined || enabled !== governor.enabled) {
      governor.enabled = enabled;
      governor.step = clampStep(step ?? governor.step);
      holdGovernor(governor);
      applyLoad(loadSteps(quality)[governor.step]);
    }
    return { step: governor.step, enabled: governor.enabled, changes: governor.changes, load: renderer.getStats().buffer.load, blockedUntil: [...governor.blockedUntil], time: governor.time };
  },
  /**
   * R293: start a TIME ATTACK race on this circuit and course now, from wherever the game is (the benchmark goes round
   * every circuit without the menus); resolves once it is loading.
   */
  studioSetup(seed: number, gear: Transmission, camera: number) {
    previewSeed = seed >>> 0;
    setTransmission(gear); setCameraMode(camera);
  },
  async race(options: { circuit?: string; course?: string; car?: string; game?: GameType } = {}) {
    gameType = parseGameType(options.game ?? 'challenge');
    if (options.circuit) selectCircuit(options.circuit);
    if (options.car) await setCar(carById(options.car).id);
    if (mode !== 'garage') returnToGarage();
    menu?.hide();
    return startRace(circuitCourse(options.course ?? 'free'));
  },
  /** The controller notice as a connect / disconnect would show it (R185). */
  padToast(connected = true, id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)') { padToast.show(connected, id, controls.padBindings); },
  /** Tests only: leave the loading screen once loaded (players cannot skip it, R196). */
  skipLoading() { return loading.forceLeave(); },
  /** Start solo road inspections as soon as the race has finished loading. */
  auditStart() {
    if (mode === 'countdown' && !raceLoading && !session) startTime = START_LIGHTS.green;
  },
  /** R202: show a drift call now (screenshots), the louder kind with `strong`; R353: a king's line with `'king'`. */
  driftCall(strong: boolean | 'king' = false, side = 1, index?: number) {
    const king = strong === 'king';
    const pool = king ? DRIFT_CALL_WORDS.king : strong ? DRIFT_CALL_WORDS.strong : DRIFT_CALL_WORDS.normal;
    const word = pool[index ?? Math.floor(Math.random() * pool.length)];
    driftCallView.show({ ...word, strong: !!strong, ...(king ? { king: true, tone: 'king' as const } : {}) }, side);
    return word.text;
  },
  /** R353: the drift call pools (the drift-calls scenario walks every line). */
  driftCallWords() { return DRIFT_CALL_WORDS; },
  /**
   * Start a race from the debug harness, optionally pinning the first rival.
   */
  async battle(options: { rival?: string; rule?: 'race' | 'race4' | 'grid'; car?: string; course?: string } = {}) {
    gameType = options.rule === 'race4' || options.rule === 'grid' ? options.rule : 'race';
    if (options.car) await setCar(options.car);
    if (mode === 'race' || mode === 'countdown') setPaused(true);
    if (mode === 'garage') menu?.hide();
    return startRace(circuitCourse(options.course ?? 'free'), false, { rival: options.rival });
  },
  /** Leave the VS screen now for the start lights (players can skip it after 1.5 s). */
  battleSkipVersus() { if (mode === 'versus') beginStartLights(); },
  /** Skip the rival's arrival (R212) to the VS screen (R214). */
  battleSkipArrival() { if (mode === 'arrival') endArrival(); },
  /** Fix the revs (share of its redline) the rival holds for the green (null: by its level, at random). */
  battleRivalLaunch(share: number | null) { debugRivalShare = share; },
  /** CONTINUE? (R337): phase, number, time, credits and the call on screen. */
  /** The duel's state: phase, gap, the rival's driving, the rubber band. */
  battleState() {
    if (!session) return null;
    const rival = session.rival;
    return {
      phase: session.phase.phase, gap: rival.distance - state.distance,
      arrival: mode === 'arrival' ? { time: arrivalTime, shot: arrivalShot, distance: arrivalState?.distance ?? null, lateral: arrivalState?.lateral ?? null, speed: arrivalState?.speed ?? null } : null,
      grid: { player: state.lateral, rival: rival.lateral, line: state.distance - rival.distance }, rivalShare, rivalLaunch: rival.launchGrade, rivalRpm: rival.rpm,
      battle: session.battle && { rule: session.battle.rule, remain: session.battle.remain, leader: session.battle.leader, outcome: session.battle.outcome, contacts: session.battle.contacts },
      rival: { id: session.setup.rival.id, skin: session.setup.rival.skin ?? 'original', car: rival.car.id, top: rival.car.maxSpeed, distance: rival.distance, lateral: rival.lateral, speed: rival.speed, gear: rival.gear, drifting: rival.drifting, slip: rival.slip, yawOffset: rival.yawOffset, multiplier: rival.multiplier, twoWheel: rival.twoWheel.phase, draft: rival.draft, perf: { ...rival.perf } },
      player: { draft: state.draft, perf: { ...state.perf }, speed: state.speed, top: state.car.maxSpeed },
      band: { policy: session.boost, ...session.band, impactBoost: session.impactBoost, railScrapeBoost: session.railScrapeBoost, twoWheelBoost: session.twoWheelBoost }, input: { ...rivalInput },
      // R236/R237: the show-off (its lead to start, its act, what plays now) and the driver's counts.
      ai: { show: { ...session.driver.show }, showLead: session.driver.showLead, showAct: session.driver.showAct, debug: { ...session.driver.debug }, stats: { ...session.driver.stats }, hazard: session.driver.hazard },
      talk: rivalDialogue ? { intro: arrivalLines, arrivalEnd: session.setup.rule === 'race' ? rollingIntroEnd : arrivalEnd,
        card: rivalCard.line, result: battleResult.line } : null,
      versus: mode === 'versus' ? { time: versus.time, line: state.distance, player: versusPlayer?.distance ?? null, rival: versusRival?.distance ?? null, playerSpeed: versusPlayer?.speed ?? 0, rivalSpeed: versusRival?.speed ?? 0 } : null,
    };
  },
  rivalIntro(lines: string[]) {
    if (mode !== 'arrival') return null;
    arrivalLines = lines;
    arrivalEnd = Math.max(arrivalEnd, arrivalTime + introSeconds(lines) + 0.5);
    rivalCard.say(rivalSpeaker(), lines);
    return arrivalEnd;
  },
  /** Put the rival `gap` metres ahead of the player (negative: behind), at the player's speed. */
  setGap(gap: number) { if (session) { session.setGap(gap); captureRivalPose(); } },
  packState() {
    const pack = session?.pack;
    return pack ? {
      variant: packIntroIndex % 3, opening: mode === 'countdown' && !raceLoading && startTime < rollingIntroEnd,
      rivals: pack.rivals.map(({ profile, state: car, retired }) => ({ id: profile.id, car: profile.carId, skin: profile.skin ?? 'original', distance: car.distance, speed: car.speed, retired })),
      markers: renderer.packMarkers(), race: pack.race, outcome: session?.battle?.outcome, contacts: session?.battle?.contacts,
    } : null;
  },
  packPlaceRival(slot: number, distance: number, speed = 0, lateral?: number, yawOffset = 0) {
    const entry = session?.pack?.rivals[slot];
    if (!entry || entry.retired || mode !== 'race') return;
    entry.state.distance = distance;
    entry.state.speed = speed;
    entry.state.yawOffset = yawOffset;
    if (lateral !== undefined) entry.state.lateral = lateral;
    simulation.duel()?.place(slot + 1, entry.state);
    captureRivalPose();
  },
  /**
   * R342: drive the cars from a script (the title video): the player's inputs replace the keyboard and pad, the rival's
   * its AI (a duel only); null gives each back. The rules, the drift director and the physics run as in play.
   */
  drive(player?: GameInput | null, rival?: GameInput | null) {
    if (player !== undefined) debugDrive = player;
    if (rival !== undefined) session?.driveRival(rival);
  },
  /** R342: skip the 3D scene under the title's print and video (true, as in play) or draw it anyway (the A/B); now. */
  /** R344: the performance overlay: sets its level / corner when given (not saved) and returns what it shows. */
  perf(level?: number, corner?: number) { if (level !== undefined) perfOverlay.setLevel(level); if (corner !== undefined) perfOverlay.setCorner(corner); return perfOverlay.debug(); },
  /** Start a race from the menus as START does. */
  menuStart() { if (mode !== 'garage') return false; void startRace(lastCourse, true); return true; },
  /** R347: back to the menus (as QUIT does), on this screen. */
  menus(screen: MenuScreen = 'mode') { returnToGarage(screen); return mode; },
  /** R349: the race's drift totals (the result's DRIFT POINTS counts only the confirmed drifts). */
  driftTotals() { return { driftPoints: state.driftPoints, drifts: state.driftsBanked, totalDriftScore: Math.round(state.totalDriftScore), combo: Math.round(state.comboScore), score: Math.round(state.score) }; },
  titleCover(on?: boolean) { if (on !== undefined) titleCover = on; return { on: titleCover, covered: titleCover && mode === 'garage' && !!menu?.coversScene() }; },
  /** R254: hold the player's slipstream charge (0..1) for the checks of its look and sound; null lets it go. */
  draft(value: number | null = null) { debugDraft = value === null ? null : Math.min(1, Math.max(0, value)); return state.draft; },
  /** Flash the headlights (the challenge). */
  /** R216: queue a duel call (lead-player, final-stretch…), or list them. */
  battleCall(kind?: BattleCallKind) { if (kind && kind in BATTLE_CALLS) battleCaller.push(kind); return Object.keys(BATTLE_CALLS); },
  /** Make the rival make this mistake now. */
  forceMistake(kind: MistakeKind) { session?.forceMistake(kind); },
  /** Decide the duel now (result screen checks). */
  battleEnd(winner: 0 | 1 = 0) { if (session?.battle && !session.battle.outcome) session.battle.outcome = { winner, reason: 'goal' }; },
  /** The rivals beaten (WIN stamps); a list replaces them. */
  battleWins(list?: string[]) { if (list) { rivalWins.clear(); for (const id of list) rivalWins.add(id); saveWins(); menu?.refresh(); } return [...rivalWins]; },
  /** R200: pick the car (as the car select does) before starting a race. */
  selectCar(id: string) { return setCar(id); },
  /** R200: restart the race (as PAUSA → RECOMEÇAR does), optionally with another car. */
  async restart(id?: string) {
    if (id) await setCar(id);
    if (mode === 'race' || mode === 'countdown') setPaused(true);
    return startRace(lastCourse, false, { reuseRivals: true });
  },
  /** R200: the meter on screen, for checks (style, scales, needle readings). */
  meter() {
    const cluster = document.querySelector<HTMLElement>('.rh-cluster');
    return {
      car: state.car.id, type: meterType, style: cluster?.dataset.meter,
      rpmAngle: hud.rpmAngle,
      rpm: state.rpm, speed: state.speed, gear: state.gear,
    };
  },
  /**
   * R199 tests: put the car 14 m behind the next car going our way, in its lane, at `speedKmh` (a real rear-end);
   * R338: `offset` (m, right-positive) moves it off the car's centre line for an off-centre hit or a side swipe.
   */
  rearEnd(speedKmh = 240, offset = 0) {
    if (mode !== 'race') return null;
    const target = traffic.cars.filter(car => car.direction > 0 && !car.wreck && car.distance > state.distance + 30).sort((a, b) => a.distance - b.distance)[0];
    if (!target) return null;
    state.distance = target.distance - 14;
    state.lateral = target.lateral + offset;
    state.speed = speedKmh;
    state.gear = state.car.gears;
    state.yawOffset = 0;
    simulation.reset(state, traffic);
    return { index: target.index, distance: target.distance, lateral: target.lateral, speed: target.speed };
  },
  /**
   * R338: the hit traffic cars now: index, mode (nudge / wreck), gap to the player (m), lateral, speeds (m/s along and
   * across), height (m), yaw / roll / pitch (degrees), seconds since the hit, chain depth, bounces, scrape and skid.
   */
  wrecks() {
    const degrees = (angle: number) => Math.round(Math.atan2(Math.sin(angle), Math.cos(angle)) * 180 / Math.PI);
    return traffic.cars.filter(car => car.wreck).map(car => {
      const wreck = car.wreck!;
      return {
        index: car.index, mode: wreck.mode, d: +(car.distance - state.distance).toFixed(1), lat: +car.lateral.toFixed(2),
        vs: +wreck.vs.toFixed(1), vl: +wreck.vl.toFixed(1), height: +wreck.height.toFixed(2), yaw: degrees(wreck.yaw), roll: degrees(wreck.roll), pitch: degrees(wreck.pitch),
        time: +wreck.time.toFixed(2), depth: wreck.depth, bounces: wreck.bounces, scrape: +wreck.scrape.toFixed(2), skid: +wreck.skid.toFixed(2), rest: +wreck.rest.toFixed(2),
      };
    });
  },
  /** R338: the cars braking behind a wreck (index, speed, cruise) and those changing lanes (index, lateral, lane centre). */
  dodging() {
    return {
      braking: traffic.cars.filter(car => car.cruise !== undefined).map(car => ({ index: car.index, speed: Math.round(car.speed), cruise: Math.round(car.cruise!) })),
      changing: traffic.cars.filter(car => car.swerving).map(car => ({ index: car.index, lat: +car.lateral.toFixed(2), lane: LANES[car.lane] })),
    };
  },
  /** Traffic around the player: course, car count, oncoming cars and the nearest cars ahead (distance, lane, way). */
  traffic() {
    const zones = simulation.trafficPool(traffic.cars.length, !!session)?.zoneOf;
    const ahead = traffic.cars.map(car => ({ d: Math.round(car.distance - state.distance), lat: car.lateral, dir: car.direction, zone: zones?.[car.index] }))
      .filter(car => car.d > -40 && car.d < 600).sort((a, b) => a.d - b.d);
    return { course: lastCourse.id, count: traffic.cars.length, oncoming: traffic.cars.filter(car => car.direction < 0).length, ahead };
  },
  /** Two-wheel driving state: phase, side, lean, balance, apparent scrape and the collider half-width (m). */
  twoWheel() {
    const lean = state.twoWheel;
    return { phase: lean.phase, side: lean.side, lean: +lean.lean.toFixed(2), balance: +lean.balance.toFixed(2), scrape: +lean.scrape.toFixed(2), width: simulation.debug()?.width };
  },
  /** Knock the two-wheel lean as a hit of this severity would (balance only; no crash penalty). */
  twoWheelKnock(severity = 0.7) { processEvents(twoWheelImpact(state.twoWheel, severity).map(type => ({ type, value: state.twoWheel.side }))); },
  /** A guard rail hit now (effects only: sparks, debris, flash, light, shake, slow motion; no time penalty). */
  railHit(severity = 1) {
    if (mode === 'race') processEvents([{ type: 'collision', kind: 'wall', severity, contact: { right: Math.sign(state.lateral) || 1, forward: 0 } }]);
  },
  /** Hold the pedal at this share at the start lights (null: the player's throttle again); launch checks. */
  launchPedal(pedal: number | null = null) { debugPedal = pedal; },
  /** The nitro (perfect shift boost) for this long now (s): tail light trail checks. */
  nitro(seconds = 0.65) { if (mode === 'race') state.shiftBoost = Math.max(state.shiftBoost, seconds); },
  /** What the camera sees at a point of the view (-1..1 each way, 0,0 the centre): scenery checks. */
  pick(x = 0, y = 0) { return renderer.debugPick(x, y); },
  /** R293: objects drawn for the first time since the last call (a late shader compile each; the first call arms it). */
  firstUse() { return renderer.debugFirstUse(); },
  /** Hold the camera around the player's car (m ahead, up, to its left); null lets go (tests). */
  view(view: { ahead: number; up: number; left: number; lookAhead?: number; lookLeft?: number; lookUp?: number; dir?: [number, number, number]; road?: boolean; rail?: { lateral: number; lookLateral: number } } | null = null) { renderer.debugView(view); },
  /** Render the game's actual models and effects at an offline camera mark. Does not step the race. */
  cinematicFrame(time: number, dt: number,
    player: Pick<GameState, 'distance' | 'lateral' | 'speed' | 'slip' | 'yawOffset' | 'steering'>,
    rival: typeof player | null,
  ) {
    if (mode !== 'race') return false;
    const pose = (car: GameState, mark: typeof player): GameState => ({
      ...car, ...mark, rpm: car.car.redline * .73, driftTime: 3, drifting: Math.abs(mark.slip) > .08, multiplier: 3,
    });
    renderer.setDriverInput(.78, 0);
    renderer.render(pose(state, player), traffic, 'race', dt, time, cameraMode, 1, {
      rival: session && rival ? { state: pose(session.rival, rival), throttle: .8, brake: 0 } : null,
    });
    return true;
  },
  /** R293: show or hide the debug panel over the race (the benchmark hides it: players never have it). */
  panel(on = true) { debugPanelOn = on; updateDebug(); return on; },
  /**
   * R295: switch the traffic pool on or off (off: one body per logical car, as before; to compare), and the
   * debug panel's strip of zones. Returns the settings now.
   */
  /** R295: every logical traffic car: index, gap to the player (m along the course), lateral, way. */
  trafficCars: () => traffic.cars.map(car => ({ index: car.index, id: car.carId, length: car.length, d: +(car.distance - state.distance).toFixed(1), lat: car.lateral, dir: car.direction })),
  trafficPool(on?: boolean, strip?: boolean) {
    if (on !== undefined) TRAFFIC_POOL.enabled = on;
    if (strip !== undefined) TRAFFIC_POOL.debugVisualization = strip;
    return { ...TRAFFIC_POOL, report: simulation.trafficPool(traffic.cars.length, !!session) };
  },
  /** R293 profiling: the three.js renderer, scene and camera (experiments in the page; never for the game itself). */
  studioPlacement(x:number, y:number, z:number, hint:number, lamp:boolean) {
    const track = ROSSO_TRACK;
    const projected = track.project(x,z,hint);
    return {distance:projected.distance,lateral:-projected.lateral,height:y-track.elevation(projected.distance)};
  },
  three() { return renderer.debugThree(); },
  /** R416: the live settings of the PBR surfaces and of the lit haze (light-shots.mjs tries values with them). */
  light() { return renderer.debugLight(); },
  /** R411: the garage car on screen, the one it waits for and the cars held ready. */
  garageCars() { return renderer.debugGarage(); },
  /** R422: what each car in the scene is drawn with; false draws its parts one by one again, to compare. */
  batches(on?: boolean) { return renderer.debugBatches(on); },
  /** R413: a rival's body as the race takes it from the garage (or built now), for body-reuse.mjs. */
  rivalBody(id: string, skin: string, fresh = false) { return renderer.debugBody(id, skin, fresh); },
  /** R411: when each part of the first loading screen was done (ms). */
  boot() { return { ...bootTimes }; },
  /** When each part of the last NOW LOADING was done (ms since it came up). */
  loadTimes() { return { ...loadTimes }; },
  /** R412: what the last rehearsal of the opening took: the 3D views and the HUD's rounds. */
  rehearsal() { return { ...lastRehearsal, hud: warm?.report ?? null }; },
  carPortrait(id: string, skin?: string) { return renderer.captureCarPortrait(id, undefined, skin); },
  carSkins(id: string) { return vehicleSkins(id).map(skin => skin.id); },
  rivalPortraitIds() { return ALL_RIVALS.map(rival => rival.id); },
  rivalPortrait(id: string) {
    const rival = rivalById(id);
    return renderer.captureCarPortrait(rival.carId, rivalPaint(rival));
  },
  /** R294 (`?debug&meter`): geometries left on the GPU that nothing uses any more, grouped by kind. */
  leaks() { return renderer.debugLeaks(); },
  /**
   * R294: the radio's real output, rendered by the browser's audio engine offline (an OfflineAudioContext at
   * 48 kHz, the radio driven every 50 ms, each piece decoded before the render goes on), against the ideal: the same
   * decoded pieces added with the crossfade's exact gains. Over the first `seconds` of the playlist (a song end,
   * its loop or the next song included when long enough). Returns the signal-to-noise ratio of the render against
   * the ideal, overall and within 0.2 s of each piece boundary, the largest error, and the pieces and bytes held.
   */
  async radioRender(seconds = 40) {
    const rate = 48000;
    const context = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
    const radio = createEurobeatRadio(context as unknown as AudioContext, context.destination, RACE_TRACKS);
    const settle = async () => {
      for (let i = 0; i < 400 && radio.debug().pending.length; i++) await new Promise(resolve => setTimeout(resolve, 10));
    };
    let peakPieces = 0;
    let peakBytes = 0;
    radio.update(true);
    await new Promise(resolve => setTimeout(resolve, 50));
    await settle();
    radio.update(true);
    const start = 0.05;
    for (let t = 0.05; t < seconds - 0.05; t += 0.05) {
      const at = Math.round(t * rate) / rate;
      void context.suspend(at).then(async () => {
        radio.update(true);
        await settle();
        radio.update(true);
        const state = radio.debug();
        peakPieces = Math.max(peakPieces, state.pieces);
        peakBytes = Math.max(peakBytes, state.bytes);
        await context.resume();
      });
    }
    const rendered = await context.startRendering();
    radio.dispose();
    // The ideal: song 0 from `start`, its pieces decoded again and added with the linear crossfades.
    const track = RACE_TRACKS[0];
    const chunks = track.chunks;
    const songRate = track.sampleRate ?? 44100;
    const ideal = [new Float32Array(rendered.length), new Float32Array(rendered.length)];
    const decoder = new OfflineAudioContext(2, 1, rate);
    const boundaries: number[] = [];
    if (chunks && chunks.count > 1) {
      const step = chunks.step / songRate;
      const pad = chunks.pad / songRate;
      const fade = chunks.fade;
      const end = Math.min(seconds - start, (track.samples ?? 0) / songRate);
      for (let piece = 0; piece * step < end; piece++) {
        // The piece at the context's rate, as the radio's sources play it.
        const made = await synthesizeBuffer(decoder, { kind: 'piece', name: track.id, piece });
        const resampler = new OfflineAudioContext(2, Math.ceil(made.duration * rate), rate), source = resampler.createBufferSource();
        source.buffer = made; source.connect(resampler.destination); source.start();
        const buffer = await resampler.startRendering();
        const pieceStart = Math.max(0, piece * step - pad);
        if (piece > 0) boundaries.push(start + piece * step);
        for (let channel = 0; channel < 2; channel++) {
          const data = buffer.getChannelData(Math.min(channel, buffer.numberOfChannels - 1));
          for (let i = 0; i < data.length; i++) {
            const time = pieceStart + i / rate;
            if (time >= end) break;
            let gain = 1;
            if (piece > 0) gain = Math.min(gain, Math.max(0, Math.min(1, (time - (piece * step - fade / 2)) / fade)));
            if (piece < chunks.count - 1) gain = Math.min(gain, Math.max(0, Math.min(1, ((piece + 1) * step + fade / 2 - time) / fade)));
            const index = Math.round((start + time) * rate);
            if (gain > 0 && index < ideal[channel].length) ideal[channel][index] += gain * data[i];
          }
        }
      }
    }
    // Compare from 2 s (the radio's volume ramps up with a 0.12 s time constant) to the end of song 0.
    const level = 0.72;
    const from = 2 * rate;
    const to = Math.min(rendered.length, Math.round((start + (track.samples ?? 0) / songRate) * rate) - rate / 10);
    const near = (index: number) => boundaries.some(boundary => Math.abs(index / rate - boundary) < 0.2);
    let signal = 0; let noise = 0; let signalNear = 0; let noiseNear = 0; let worst = 0; let worstNear = 0;
    for (let channel = 0; channel < 2; channel++) {
      const out = rendered.getChannelData(channel);
      for (let i = from; i < to; i++) {
        const reference = ideal[channel][i];
        const error = out[i] / level - reference;
        signal += reference * reference; noise += error * error;
        if (near(i)) { signalNear += reference * reference; noiseNear += error * error; worstNear = Math.max(worstNear, Math.abs(error)); }
        else worst = Math.max(worst, Math.abs(error));
      }
    }
    const db = (s: number, n: number) => +(10 * Math.log10(s / Math.max(n, 1e-30))).toFixed(1);
    return {
      seconds, compared: +((to - from) / rate).toFixed(1), boundaries: boundaries.filter(boundary => boundary * rate < to).length,
      snr: db(signal, noise), snrAtBoundaries: db(signalNear, noiseNear), worstError: +worst.toExponential(2), worstErrorAtBoundaries: +worstNear.toExponential(2),
      peakPieces, peakMB: +(peakBytes / 1048576).toFixed(1),
    };
  },
  /** The sky dome's current values (R283): circuit look, moon, flash. */
  sky() { return renderer.debugSky(); },
  mountainDepth(enabled: boolean) { renderer.debugMountainDepth(enabled); },
  /** Set the race lighting for in-game stills without reloading the circuit. */
  /** The circuit on now: id, race length (m) and the course cards' preview shares (R310: the circuit card prints). */
  circuit() { return { id: CIRCUIT.id, total: TOTAL_DISTANCE, lapLength: CIRCUIT.lapLength, previewShare: [...CIRCUIT.previewShare],
    // R418: the lips of the jumps, on every lap.
    jumps: Array.from({ length: Math.round(TOTAL_DISTANCE / (CIRCUIT.lapLength ?? TOTAL_DISTANCE)) }, (_, lap) => (CIRCUIT.jumps ?? []).map(({ at, kind }) => ({ at: at + lap * (CIRCUIT.lapLength ?? 0), kind }))).flat(),
    // R427, R428: the loops and the missing pieces of the broken bridges, of the first lap.
    loops: (ROSSO_TRACK.loops ?? []).map(({ start, end, side, height, radius }) => ({ start, end, side, height, radius })), gaps: [...ROSSO_TRACK.gaps ?? []],
    stageStarts: CIRCUIT.stages.map(stage => stage.start), portals: CIRCUIT.tunnels.flatMap(tunnel => [tunnel.start, tunnel.end]),
    dividers: ROAD_OBSTACLES.filter(obstacle => obstacle.kind === 'divider').flatMap(obstacle => [obstacle.start, obstacle.end]) }; },
  curveApexes() {
    const apexes: number[] = [];
    let direction = 0, start = 0, peak = 0, at = 0;
    for (let s = 0; s <= TOTAL_DISTANCE; s += 3) {
      const curvature = ROSSO_TRACK.curvature(s);
      const sign = Math.abs(curvature) >= .005 ? Math.sign(curvature) : 0;
      if (sign !== direction) {
        if (direction && s - start >= 18) apexes.push(at);
        direction = sign;
        start = s;
        peak = 0;
      }
      if (sign && Math.abs(curvature) > peak + .00002) { peak = Math.abs(curvature); at = s; }
    }
    if (direction && TOTAL_DISTANCE - start >= 18) apexes.push(at);
    return apexes;
  },
  roadAudit(from: number, to: number, step = 20) {
    if (mode !== 'race' || ![from, to, step].every(Number.isFinite) || step < 2 || from < 0 ||
        to <= from || to > TOTAL_DISTANCE || to - from > 700) throw new RangeError('Use race mode and an on-course window up to 700 m');
    return renderer.debugRoadAudit(from, to, step, state.distance, state.elapsed);
  },
  /** Show the checkpoint card now (HUD layout checks). */
  checkpoint(bonus = 30) { hud.checkpoint(bonus, STAGES[state.stageIndex].name.toUpperCase()); },
  /** Show a tyre or engine sound effect immediately. */
  sfx(kind: SfxKind = 'entry', side = 1) { sfx.trigger(kind, side, true); },
  /** Move the car to `distance` on the course at `speedKmh` (tunnel, scenery and effect checks), `lateral` m off the centre if given. */
  teleport(distance: number, speedKmh = 200, gear?: number, lateral?: number) {
    if (mode !== 'race') return;
    session?.clearBoost();
    state.distance = distance;
    state.speed = speedKmh;
    if (lateral !== undefined) state.lateral = lateral;
    if (gear) state.gear = Math.max(1, Math.min(state.car.gears, Math.round(gear)));
    state.yawOffset = 0;
    // In a duel the player's car lives in the duel's world (its rival stays where it was: setGap moves it).
    const duel = session ? simulation.duel() : null;
    if (duel) duel.place(0, state);
    else simulation.reset(state, traffic);
  },
  /**
   * End the race now; `styleRank` (0..6, D..SSS) previews the best stylish rank on the result screen. `inPlace`
   * keeps the car where it is (goal photo checks) instead of moving it to the finish line.
   */
  finish(finished = true, styleRank?: number, inPlace = false) {
    if (mode !== 'race' && mode !== 'countdown') return;
    if (styleRank !== undefined) skillChain.bestRank = Math.max(skillChain.bestRank, styleRank);
    state.status = finished ? 'finished' : 'failed';
    if (finished && !inPlace) state.distance = TOTAL_DISTANCE;
    finishRace();
  },
}, writable: false });
