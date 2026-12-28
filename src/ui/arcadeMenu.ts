import { loadSourceCar } from '../render/proceduralCar';
import { vehicleConfigurationGroups, selectedVehicleSkin, skinPortrait, vehicleSkins, vehicleActionIds, VEHICLE_ACTIONS, type VehicleSetup } from '../content/vehicleSetup';
import { editVehicleButton, editVehicleKey, normalizeVehicleControls, validVehicleButton, validVehicleKey, validVehicleModifier,
  vehiclePadFor, VEHICLE_PAD_MODIFIER, type VehicleControls } from '../vehicleControls';
import { padButtonPair } from '../input';
import { CARS, byPower, carById, carTitle, type CarConfig, type Transmission } from '../game';
import { METER_TYPES, METER_TYPE_LABELS, type MeterType } from './meters';
import { content } from '../content/catalog';
import { CIRCUITS, type CircuitConfig } from '../circuits';
import { drawCircuitMap, MAP_WIDTH, MAP_HEIGHT } from './circuitMap';
import { paintChoices } from '../paints';
import { stripLayout } from './stripLayout';
import type { GarageView } from '../renderer';
import { MENU_PRINTS } from './menuPrints';
import type { MenuEdge, UiSound } from './pauseMenu';
import type { MenuRehearsal } from './warmMenus';
import { groupLevel, groupVolumes, type SoundGroup, type Volumes } from '../audio/mixer';
import { GROUP_OPTIONS, OPTION_GROUPS, OPTION_TEXT, PAUSE_TEXT, menuIconHtml, type OptionKey } from './menuOptions';
import { PERF_CORNERS, PERF_LEVELS } from './perfOverlay';
import { duelCar } from '../battle/match';
import { WHEEL, createWheel, stepWheel, steeringWheelHtml, wheelLeds } from './steeringWheel';
import { RESERVED_KEY, assignKeySlot, assignPadSlot, clearKeySlot, clearPadSlot, keyLabel, padButtonLabel, type Action, type Bindings, type ConnectedPad, type PadAction, type PadBindings } from '../input';
import {
  BUTTONS, DEVICE_TEXT, LEAVE_CHOICES, SETUP_DEVICES, actionName, cardsOf, chipLabels, cloneDraft, controlsBodyHtml, factoryDraft, firstFocus, fixedLabels,
  moveFocus, padGlyphStyle, padName, padStatus, sameDraft, vehicleButtonLabel, vehicleChip, type ControlCard, type ControlDraft, type ControlSection, type Focus, type SetupDevice,
} from './controlsSetup';

export type MenuScreen = 'title' | 'mode' | 'arcade' | 'track' | 'car' | 'variant' | 'paint' | 'setup' | 'options' | 'controls';
/** Arcade race types. */
export type GameType = 'challenge' | 'race' | 'race4' | 'grid';
export const isPointRaceGame = (type: GameType): boolean => type === 'race' || type === 'race4';
export function rivalsForGame(type: GameType): 0 | 1 | 3 {
  switch (type) {
    case 'challenge': return 0;
    case 'race4':
    case 'grid': return 3;
    case 'race': return 1;
  }
}
export const isDuelGame = (type: GameType): boolean => rivalsForGame(type) > 0;

interface Setting<T> { get(): T; set(value: T): void }


/** R326/R332: a circle arc that turns while it grows and shrinks, like a video player's loading spinner. */
const CAR_LOADING = '<div class="cab-car-loading" data-r="carLoading" role="progressbar" aria-label="Loading car"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"></circle></svg></div>';

export interface ArcadeMenuHost {
  getCar(): string;
  setCar(id: string): void;
  getTransmission(): Transmission;
  setTransmission(value: Transmission): void;
  /** Saved paint of a car (null: factory colour). */
  getPaint(carId: string): string | null;
  setPaint(carId: string, color: string | null): void;
  getVehicleSetup(carId: string): VehicleSetup;
  setVehicleSetup(carId: string, setup: VehicleSetup): void;
  /** Stylish rank shown in the race HUD (off by default, R194). */
  styleRank: Setting<boolean>;
  /** The car's own meter or the racing meter (R200). */
  meter: Setting<MeterType>;
  battleBoost: Setting<boolean>;
  camera: Setting<number> & { labels: string[] };
  /** The drift camera (low, close and turning into the corner in a held drift), shared with the pause (R301). */
  cinematic: Setting<boolean>;
  /** Camera roll in corners and controller vibration (index into labels). */
  cameraRoll: Setting<number> & { labels: string[] };
  rumble: Setting<number> & { labels: string[] };
  /** Gamepad gear buttons (R179): index into labels (the bindable buttons) for each gear. */
  padGear: { labels: string[]; get(action: 'shiftUp' | 'shiftDown'): number; set(action: 'shiftUp' | 'shiftDown', index: number): void };
  sound: Setting<boolean>;
  music: Setting<boolean>;
  /** Volumes of the SONS channels (R265): music, cars, effects. */
  volumes: { get(): Volumes; set(volumes: Partial<Volumes>): void };
  fullscreen: { get(): boolean; toggle(): void };
  /** R344: OPTIONS › DEVELOPER: the performance overlay's level (index into PERF_LEVELS) and corner (PERF_CORNERS). */
  perf: { level: Setting<number>; corner: Setting<number> };
  bestScore(): number;
  personality(id: string): { year: string; line: string; handling: string };
  /** Circuit id now selected, and switching to another (rebuilds the scenery). */
  getCircuit(): string;
  /** Starts a race on the chosen circuit (the caller spends the credit). */
  start(circuitId: string): void;
  /** R413: the last screen before the race came up. Only for what the graphics card has no part in: it could hold the picture. */
  prepare(): void;
  /**
   * R336: the CONTROLS screen: the keys and pad buttons in use, the device chosen, the pad plugged in, the capture of
   * the next key or button (nothing is bound until SALVAR), saving (persists and applies) and the drift guide.
   */
  controlSetup: {
    bindings(): Bindings;
    padBindings(): PadBindings;
    device(): SetupDevice;
    connectedPad(): ConnectedPad | null;
    vehicleBindings(): VehicleControls;
    pressedPadButtons(): number[];
    captureKey(): Promise<string | null>;
    capturePad(vehicle?: boolean): Promise<number | null>;
    cancelCapture(): void;
    save(bindings: Bindings, padBindings: PadBindings, device: SetupDevice, vehicle: VehicleControls): void;
    showTechniques(): void;
    calibrateWheel(): void;
  };
  showCredits(): void;
  openGarage(): void;
  setView(view: GarageView): void;
  carLoading(): { x: number; y: number } | null;
  /** R317: 'count' / 'count-last' are the SELECT TIME's beeps in its last seconds. */
  playUi(sound: UiSound | 'start' | 'wipe' | 'count' | 'count-last'): void;
  /** Throttle blip of the car (car and gear confirmations). */
  playRev(carId: string): void;
  /** 3/4 render of the car for the carousel, once available. */
  thumbnail(carId: string): string | null;
  /** Device last used, for the button glyphs in the key hints. */
  padStyle(): PadStyle;
  confirmKey(): string;
  backKey(): string;
  /** ARCADE game (R204) and whether the duels can run (they need the Rapier physics). */
  gameType: Setting<GameType>;
  battleAvailable(): boolean;
  /** Live driving input, for the cabinet's wheel and pedals on the ARCADE MODE screen (R303, R304): steering −1 left … 1
   * right (keys held, the pad's stick), accelerator and brake 0 … 1. */
  steer(): number;
  throttle(): number;
  brake(): number;
}

export type PadStyle = 'keyboard' | 'xbox' | 'playstation';
export type MenuInput = MenuEdge | 'start' | 'prevTab' | 'nextTab';

export interface ArcadeMenu {
  readonly screen: MenuScreen;
  readonly vehiclePadPreview: VehicleControls | undefined;
  open(screen?: MenuScreen, selectedMode?: typeof MODES[number]['id']): void;
  hide(): void;
  /** R411: show a screen for warming, move its selection or flash its choice, without choosing or saving anything. */
  rehearse(screen: MenuScreen, part: MenuRehearsal): void;
  handle(edge: MenuInput): void;
  update(dt: number): void;
  setLoading(progress: number, ready: boolean, failed?: boolean): void;
  refresh(): void;
  /** Whether the menu covers the entire 3D viewport. */
  coversScene(): boolean;
}

export const GAME_TITLE = 'Hot Wheels AcceleRacers';
/** The local copy of the supplied title logo. */
export const LOGO_FILE = 'assets/ui/acceleracers-logo.webp';
export const TITLE_PHOTO = 'assets/ui/title-drift.webp';
/**
 * Seconds on the cabinet's SELECT TIME. Every selection screen runs one and confirms the current choice at zero,
 * as on the machines; the options page has none. The clock stops while a help dialog is open.
 */

export const SELECT_TIME: Partial<Record<MenuScreen, number>> = { mode: 40, arcade: 30, track: 30, car: 30, variant: 30, paint: 25, setup: 20 };
/** Milliseconds of the confirm flash and of each half of the screen shutter. */
export const MENU_FX = { decide: 260, close: 230, open: 320 };
/** Button glyphs per device (OutRun 2 Xbox layout; the DualSense names its face buttons by shape). */
const GLYPHS: Record<PadStyle, { confirm: string; back: string; tabs: [string, string]; lr: string; ud: string; dirs: string }> = {
  keyboard: { confirm: 'ENTER', back: 'ESC', tabs: ['Q', 'E'], lr: '← →', ud: '↑ ↓', dirs: '↑↓←→' },
  xbox: { confirm: 'A', back: 'B', tabs: ['LB', 'RB'], lr: '◀ ▶', ud: '▲ ▼', dirs: '✚' },
  playstation: { confirm: '✕', back: '○', tabs: ['L1', 'R1'], lr: '◀ ▶', ud: '▲ ▼', dirs: '✚' },
};

const MODES = [
  { id: 'arcade', label: 'PLAY GAME', text: 'Escolha o tipo de corrida e entre na pista.' },
  { id: 'options', label: 'OPTIONS', text: 'Ajuste som, câmera e controles.' },
  { id: 'controls', label: 'CONTROLS', text: 'Configure teclado, controle e volante.' },
  { id: 'credits', label: 'CREDITS', text: 'Conheça quem criou o jogo e seus recursos.' },
  { id: 'garage', label: 'MY COLLECTION', text: 'Explore os carros, as skins e o estúdio de fotos.' },
] as const;

const GAMES: readonly { id: GameType; text: string }[] = [
  { id: 'challenge', text: 'Ganhe tempo nos checkpoints e vença o relógio.' },
  { id: 'race', text: 'Chegue antes do rival ao fim do percurso.' },
  { id: 'race4', text: 'Dispute a chegada contra três rivais.' },
  { id: 'grid', text: 'Dispute três voltas em um circuito fechado.' },
];

/** R411: the pictures of the main menu, the car strip and the circuits, decoded before the title. */
export function menuPictures(thumbnail: (id: string) => string | null): string[] {
  return [
    LOGO_FILE, TITLE_PHOTO,
    ...[...MODES, ...GAMES].map(item => `assets/ui/modes/${item.id}.webp`),
    ...MENU_PRINTS.map(print => `assets/ui/${print.image}.webp`),
    ...CARS.flatMap(car => thumbnail(car.id) ?? []),
    ...CIRCUITS.map(circuit => circuitShot(circuit.id)),
  ];
}

/** R411: the skins' pictures, one car at a time in the variant screen: they follow in the background. */
export const skinPictures = (): string[] => CARS.flatMap(car => vehicleSkins(car.id).map(skin => skinPortrait(car.id, skin.id)));

const selectionIcons = {
  arcade: 'boost', options: 'options', controls: 'controller',
  credits: 'developer', garage: 'cars', challenge: 'restart', race: 'resume', race4: 'cars', grid: 'cameraRoll',
} as const;

export const GAME_LABEL: Record<GameType, string> = { challenge: 'CHECKPOINT RUSH', race: 'SPRINT DUEL', race4: 'SPRINT GRID', grid: 'CIRCUIT RACE' };

const STEPS: readonly MenuScreen[] = [
  'mode', 'arcade', 'car', 'variant', 'paint', 'track', 'setup',
];

/** What flashes when a screen's choice is taken. */
const DECIDED: Partial<Record<MenuScreen, string>> = {
  title: '.cab-press', mode: '.cab-selection-card.selected', arcade: '.cab-selection-card.selected', track: '.cab-track.selected',
  car: '.cab-strip-card.selected', paint: '.cab-swatch.selected', setup: '.cab-shift-choice.on',
};

const HEADINGS: Record<MenuScreen, string> = {
  title: '',
  mode: 'MENU PRINCIPAL',
  arcade: 'PLAY GAME',
  track: 'CIRCUIT SELECT',
  car: 'CAR SELECT',
  variant: 'VARIANTE',
  paint: 'PINTURA',
  setup: 'TRANSMISSION SELECT',
  options: 'OPTIONS',
  controls: 'CONTROLS',
};

const PROMPTS: Record<MenuScreen, string> = {
  title: '',
  mode: 'SELECT MODE',
  arcade: 'STEER TO SELECT A GAME',
  track: 'SELECT A CIRCUIT',
  car: 'SELECT A CAR',
  variant: 'ESCOLHA A VERSÃO',
  paint: 'ESCOLHA A COR',
  setup: 'CHOOSE AUTOMATIC OR MANUAL',
  options: 'ADJUST SETTINGS',
  controls: 'CHOOSE A DEVICE AND REMAP CONTROLS',
};

/** R310: the picture on each circuit's card, a shot of its main stretch taken in the game (development/headless circuit-shots). */
export const circuitShot = (id: string) => `assets/ui/circuits/${content.tracks[id]?.base ?? id}.webp`;


/** Car ratings on a 1.0 … 10.0 scale (shown with one decimal and as a segmented bar). */
const rate = (value: number) => Math.round(Math.max(1, Math.min(10, value)) * 10) / 10;
function garageScale(field: 'maxSpeed' | 'acceleration') {
  const values = CARS.map(car => car[field]);
  const min = Math.min(...values);
  const span = Math.max(1, Math.max(...values) - min);
  return (value: number) => rate(1 + 9 * (value - min) / span);
}
const speedRating = garageScale('maxSpeed');
const accelerationRating = garageScale('acceleration');
export function carStats(car: CarConfig): { label: string; value: number }[] {
  return [
    { label: 'SPEED', value: speedRating(car.maxSpeed) },
    { label: 'ACCELERATION', value: accelerationRating(car.acceleration) },
    { label: 'CONTROL', value: rate((car.handling - 0.8) / 0.03) },
    { label: 'DRIFT', value: rate((car.driftControl - 0.75) / 0.035) },
  ];
}
/** Overall rating (the big number on the spec board): the mean of the four, out of 100. */
export const carRating = (car: CarConfig) => Math.round(carStats(car).reduce((sum, stat) => sum + stat.value, 0) / 4 * 10);
const decimal = (value: number) => value.toFixed(1);

/**
 * Manufacturers: logo files (Wikimedia Commons, trademarks of their owners; see docs/credits.md) or none, in which
 * case the plate shows the name set in type.
 */
const absoluteAsset = (path: string) => new URL(path, document.baseURI).href;



const escape = (value: string) => value.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
const pad = (value: number, size = 6) => String(Math.max(0, Math.round(value))).padStart(size, '0');
const km = (metres: number) => (metres / 1000).toFixed(1);
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The shutter panels live outside the menu root (which is rebuilt on each screen). */
function shutterElement(): HTMLElement {
  let node = document.getElementById('cab-shutter');
  if (!node) {
    node = document.createElement('div');
    node.id = 'cab-shutter';
    node.className = 'cab-shutter';
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = '<i class="cab-shutter-a"><b></b></i><i class="cab-shutter-b"><b></b></i><i class="cab-shutter-seam"></i><i class="cab-shutter-flare"></i>';
    document.body.append(node);
  }
  return node;
}

export function createArcadeMenu(root: HTMLElement, host: ArcadeMenuHost): ArcadeMenu {
  root.classList.add('cab-root');
  // Clicks must not focus menu buttons: a focused button would also fire on Enter/Space (double confirm).
  root.addEventListener('mousedown', event => event.preventDefault());
  // CONTROLS (R336): a click anywhere while a chip waits for its key cancels the wait (a click on a chip then starts
  // a new one there).
  root.addEventListener('pointerdown', () => { if (ctl.capturing) host.controlSetup.cancelCapture(); }, true);
  const shutter = shutterElement();
  let screen: MenuScreen = 'title';
  let cursor = 0;
  let row = 0;
  let variantOpen = false;
  let variantChoice = 0;
  /** OPTIONS (R301): the open group (index into OPTION_GROUPS), -1 on the list of groups; the row that opened it. */
  let optionsGroup = -1;
  let optionsGroupRow = 0;
  let timer = 0;
  /** R317: the share of SELECT TIME left as last written to the clock's ring (only rewritten when it changes). */
  let timerLeft = '';
  let ready = false;
  let progress = 0;
  let failed = false;
  let trackIndex = 0;
  const circuitChoices = () => CIRCUITS.filter(circuit => Boolean(circuit.lapLength) === (host.gameType.get() === 'grid'));
  const arcadeSteps = () => STEPS;
  function nextArcadeStep(): MenuScreen {
    const steps = arcadeSteps();
    return steps[steps.indexOf(screen) + 1];
  }
  let transmissionChoice = host.getTransmission();
  let drawnMap = -1;
  let built: MenuScreen | null = null;
  let wheelAt = 0;
  /** ARCADE MODE (R303/R304): the steering wheel's spring, a mouse drag on it, what the page shows, the two pedals. */
  const wheel = createWheel();
  let wheelDrag: { x: number; radius: number; steer: number; moved: boolean } | null = null;
  let wheelShown = '';
  /** Which way the wheel last turned (−1 left, 1 right), for the framed backdrop's entrance. */
  let lastTurn = 0;
  let spinShown = '';
  let ledShown = '';
  /** A pedal acts on its press; it must be let go once after the screen opens (no press carried in from before). */
  let sceneTime = 0;
  let keysShown = '';
  let keysStyle: PadStyle = 'keyboard';
  /**
   * CONTROLS (R336): the draft being edited and the copy it started from (or was last saved as), the cursor, the chip
   * waiting for its key or button, the unsaved-changes question (−1 closed, else the choice), the note under the cards
   * and the pad shown (its status is read again twice a second).
   */
  const ctl = {
    section: 'driving' as ControlSection,
    draft: null as ControlDraft | null,
    saved: null as ControlDraft | null,
    focus: { zone: 'tabs', index: 0 } as Focus,
    capturing: false,
    leave: -1,
    note: { text: '', tone: '' },
    pad: null as ConnectedPad | null,
    padSeen: '',
    padTime: 0,
  };
  /** Input is locked while a confirm flash or a screen shutter runs. */
  let locked = false;
  const timeouts = new Set<ReturnType<typeof setTimeout>>();
  const later = (ms: number, run: () => void) => {
    const id = setTimeout(() => { timeouts.delete(id); run(); }, reducedMotion() ? 0 : ms);
    timeouts.add(id);
  };
  const cars = [...CARS].sort(byPower);
  const currentCar = () => carById(host.getCar());
  const garageIndex = () => Math.max(0, cars.findIndex(car => car.id === host.getCar()));
  /** Circuit facts are fixed: computed once (the elevation walk is not free). */
  const FACTS = new WeakMap<CircuitConfig, { drop: number; lanes: number; top: number; deep: number }>();

  /** Key hints for the bottom bar, in the glyphs of the device in use. */
  function keysHtml(): string {
    const style = host.padStyle();
    const glyph = GLYPHS[style];
    const key = (text: string, role = '') => `<kbd class="cab-k" data-pad="${style}"${role ? ` data-g="${role}"` : ''}>${text}</kbd>`;
    const hint = (keys: string, label: string) => `<span class="cab-hint-key">${keys}<em>${label}</em></span>`;
    const items = screen === 'car'
      ? [hint(key(glyph.lr), 'CAR')]
      : screen === 'variant' ? [hint(key(glyph.dirs), 'SELECIONAR')]
      : screen === 'paint' ? (currentCar().fixedPaint ? [] : [hint(key(glyph.lr), 'COR')])
      : screen === 'setup' ? [hint(key(glyph.lr), 'CÂMBIO')]
      : screen === 'options' ? [hint(key(glyph.ud), 'ITEM'), hint(key(glyph.lr), 'CHANGE')]
      : screen === 'controls' ? [hint(key(glyph.dirs), 'ITEM'), hint(key(glyph.tabs[0]) + key(glyph.tabs[1]), 'APARELHO'), ...(style === 'keyboard' ? [hint(key('TAB'), ctl.section === 'vehicle' ? 'CONDUÇÃO' : 'AÇÕES DO CARRO'), hint(key('DEL'), 'LIMPAR')] : [])]
      : onCockpit() ? [hint(key(glyph.lr), 'VOLANTE')]
      : [hint(key(glyph.dirs), 'SELECIONAR')];
    const portuguese = screen === 'car' || screen === 'variant' || screen === 'paint';
    items.push(hint(key(escape(host.confirmKey()), 'confirm'), screen === 'variant' && variantOpen ? 'APLICAR' : portuguese ? 'CONFIRMAR' : 'CONFIRM'));
    if (screen !== 'car') items.push(hint(key(escape(host.backKey()), 'back'), portuguese ? 'VOLTAR' : 'BACK'));
    return items.join('');
  }
  function updateKeys(): void {
    const node = q('[data-r="keys"]');
    if (!node) return;
    const html = keysHtml();
    if (html !== keysShown || node.innerHTML === '') { keysShown = html; node.innerHTML = html; }
  }

  const inShowroom = () => screen === 'car' || screen === 'variant' || screen === 'paint';
  const customizing = () => screen === 'variant' || screen === 'paint';
  let printIndex = Math.floor(Math.random() * MENU_PRINTS.length);
  let printSelection = '';
  function renderBackdrop(): void {
    const photo = q<HTMLImageElement>('.cab-action-print');
    if (!photo) { printSelection = ''; return; }
    let choice: string | number = '';
    switch (screen) {
      case 'setup': choice = transmissionChoice; break;
      case 'options': choice = optionsGroup; break;
    }
    const selection = screen + '/' + choice;
    if (printSelection !== selection) {
      printIndex = (printIndex + 1) % MENU_PRINTS.length;
      printSelection = selection;
    }
    const print = MENU_PRINTS[printIndex];
    if (photo.dataset.shot === print.image) return;
    photo.dataset.shot = print.image;
    photo.onload = () => {
      if (!photo.isConnected || photo.dataset.shot !== print.image) return;
      setText('printTrack', print.track);
      setText('printTitle', print.title);
      setText('printCaption', print.caption);
      if (reducedMotion()) return;
      photo.animate([{ transform: `translateX(${(lastTurn || 1) * 1.8}%) scale(1.04)`, opacity: .72 }, { transform: 'scale(1.04)', opacity: 1 }], { duration: 260, easing: 'ease-out' });
    };
    photo.src = `assets/ui/${print.image}.webp`;
  }

  /**
   * The cabinet frame around every screen but the title. R316: the top-left corner holds the driver's licence card
   * only (no car card and no circuit and course bars under it).
   */
  const frame = (body: string, extraClass = '') => {
    const group = screen === 'options' ? OPTION_GROUPS[optionsGroup] : undefined;
    const heading = group?.label ?? HEADINGS[screen];
    const prompt = PROMPTS[screen];
    const optionsCrumbs = screen === 'options'
      ? `<ol class="cab-steps cab-crumbs">${[HEADINGS.options, ...(group ? [group.label] : [])].map((label, index, all) => `<li class="${index === all.length - 1 ? 'now' : 'done'}"><span>${label}</span></li>`).join('')}</ol>`
      : '';
    const timed = SELECT_TIME[screen] !== undefined;
    const selection = screen === 'mode' || screen === 'arcade';
    if (screen === 'car' || customizing()) return `
      ${CAR_LOADING}
      <header class="cab-custom-head">
        <span>My Collection</span><h2>${screen === 'car' ? 'Seleção de carro' : screen === 'variant' ? 'Personalizar' : 'Pintura'}</h2>
      </header>
      ${timed ? `<div class="cab-custom-clock">${timerHtml()}</div>` : ''}
      <section class="cab-body cab-custom-body ${extraClass}">${body}</section>
      <footer class="cab-foot"><span class="cab-keys" data-r="keys">${keysHtml()}</span></footer>`;
    const photoBackdrop = !selection && !inShowroom() && screen !== 'track';
    return `
      ${photoBackdrop ? `<figure class="cab-bg">
        <img class="cab-action-print" alt="" draggable="false">
        <i class="cab-bg-shade" aria-hidden="true"></i><i class="cab-bg-scan" aria-hidden="true"></i>
        <figcaption class="cab-print-caption"><small data-r="printTrack"></small><strong data-r="printTitle"></strong><span data-r="printCaption"></span></figcaption>
      </figure>` : '<div class="cab-bg" aria-hidden="true"><i class="cab-bg-shade"></i><i class="cab-bg-scan"></i></div>'}
      ${inShowroom() ? CAR_LOADING : ''}
      <header class="cab-top">
        <div class="cab-top-title"><h2>${heading}</h2></div>
        ${optionsCrumbs}
        ${timed ? timerHtml() : ''}
      </header>
      ${selection ? '' : `
      <p class="cab-prompt"><span data-r="promptText">${prompt}</span></p>`}
      <section class="cab-body ${extraClass}">${body}</section>
      <footer class="cab-foot">
        <span class="cab-keys" data-r="keys">${keysHtml()}</span>
      </footer>`;
  };

  function stepLoading(): void {
    const spinner = q('[data-r="carLoading"]');
    if (!spinner) return;
    const at = host.carLoading();
    spinner.classList.toggle('on', !!at);
    if (at) { spinner.style.left = `${(at.x * 100).toFixed(2)}%`; spinner.style.top = `${(at.y * 100).toFixed(2)}%`; }
  }

  // ---------- title ----------
  function pressText(): string {
    if (failed) return 'FALHA NO CARREGAMENTO';
    if (!ready) return `LOADING ${Math.round(progress)}%`;
    const key = host.padStyle() === 'keyboard' ? 'ENTER' : GLYPHS[host.padStyle()].confirm;
    return `PRESS ${key} TO START`;
  }

  function buildTitle(): string {
    return `
      <canvas class="cab-scene" data-r="scene" aria-hidden="true"></canvas>
      <div class="cab-title-photo" aria-hidden="true">
        <img src="${TITLE_PHOTO}" alt="" decoding="async" draggable="false">
        ${reducedMotion() ? '' : `<video class="cab-title-video" poster="${TITLE_PHOTO}" autoplay muted loop playsinline preload="metadata">
          <source src="assets/ui/title-drift.webm" type="video/webm; codecs=av01">
          <source src="assets/ui/title-drift.mp4" type="video/mp4">
        </video>`}
      </div>
      <div class="cab-title-shade" aria-hidden="true"></div>
      <div class="cab-title">
        <div class="cab-logo" role="img" aria-label="${GAME_TITLE}">
          <img src="${LOGO_FILE}" alt="" draggable="false">
          <i class="cab-logo-glint" style="--logo:url('${absoluteAsset(LOGO_FILE)}')" aria-hidden="true"></i>
        </div>
      </div>
      <div class="cab-title-start">
        <button class="cab-press${ready ? '' : ' wait'}" data-r="press" data-confirm="1">${pressText()}</button>
        <div class="cab-loadbar" data-r="loadbar" aria-hidden="true"><i style="--p:${progress / 100}"></i></div>
      </div>`;
  }

  /** R341: the title's print is up (it covers the 2D backdrop, which then stops drawing). */
  function titlePhotoShown(): boolean {
    const photo = q<HTMLImageElement>('.cab-title-photo img');
    return !!photo && photo.complete && photo.naturalWidth > 0;
  }

  /**
   * Title backdrop while the 3D scene loads: an elevated night highway running toward a city skyline, sodium
   * street lights sweeping past and light trails, no cars (drawn here, every frame).
   */
  function drawScene(dt: number): void {
    const canvas = q<HTMLCanvasElement>('[data-r="scene"]');
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = Math.round(canvas.clientWidth * Math.min(1, window.devicePixelRatio || 1));
    const h = Math.round(canvas.clientHeight * Math.min(1, window.devicePixelRatio || 1));
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    sceneTime += dt;
    const t = sceneTime;
    const horizon = h * 0.5, vx = w * 0.5;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#020309'); sky.addColorStop(0.6, '#081330'); sky.addColorStop(1, '#1b2c58');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon + 1);
    // Skyline with lit windows.
    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    ctx.fillStyle = '#05080f';
    for (let x = -10; x < w; ) {
      const bw = 14 + rand() * 46, bh = h * (0.03 + rand() ** 2 * 0.2);
      ctx.fillRect(x, horizon - bh, bw, bh + 1);
      x += bw + rand() * 6;
    }
    ctx.fillStyle = 'rgba(255, 196, 110, .7)';
    for (let i = 0; i < 220; i++) ctx.fillRect(rand() * w, horizon - rand() * h * 0.17, 2, 2);
    // Ground and road in perspective.
    const ground = ctx.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, '#0a0f1c'); ground.addColorStop(1, '#020306');
    ctx.fillStyle = ground; ctx.fillRect(0, horizon, w, h - horizon);
    const roadAt = (z: number) => { const s = 1 / z; return { y: horizon + (h - horizon) * s * 0.9, half: w * 0.62 * s }; };
    ctx.fillStyle = '#0c0f17';
    ctx.beginPath(); ctx.moveTo(vx - 2, horizon); ctx.lineTo(vx + 2, horizon); ctx.lineTo(vx + w * 0.62 / 0.9 * 1.1, h); ctx.lineTo(vx - w * 0.62 / 0.9 * 1.1, h); ctx.fill();
    const scroll = (t * 2.6) % 1;
    for (let i = 0; i < 26; i++) {
      const z = 0.9 + (i - scroll) * 0.9;
      if (z < 0.95) continue;
      const a = roadAt(z), b = roadAt(z + 0.38);
      for (const lane of [-0.5, 0, 0.5]) {
        ctx.strokeStyle = 'rgba(235, 240, 255, .5)';
        ctx.lineWidth = Math.max(1, 5 / z);
        ctx.beginPath(); ctx.moveTo(vx + a.half * lane, a.y); ctx.lineTo(vx + b.half * lane, b.y); ctx.stroke();
      }
      // Sodium street lights on both sides.
      if (i % 3 === 0) for (const side of [-1, 1]) {
        const x = vx + a.half * 1.15 * side, top = a.y - h * 0.55 / z;
        ctx.strokeStyle = 'rgba(16, 20, 32, .95)'; ctx.lineWidth = Math.max(1, 4 / z);
        ctx.beginPath(); ctx.moveTo(x, a.y); ctx.lineTo(x, top); ctx.lineTo(x - side * a.half * 0.12, top); ctx.stroke();
        const glow = ctx.createRadialGradient(x - side * a.half * 0.12, top, 0, x - side * a.half * 0.12, top, 40 / z);
        glow.addColorStop(0, 'rgba(255, 200, 120, .95)'); glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
        ctx.fillStyle = glow; ctx.fillRect(x - side * a.half * 0.12 - 40 / z, top - 40 / z, 80 / z, 80 / z);
      }
    }
    // Light trails along the lanes.
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const lane = -0.75 + (i % 4) * 0.5, phase = (t * (0.35 + (i % 3) * 0.12) + i * 0.37) % 1;
      const z0 = 1 + phase * 9, a = roadAt(z0), b = roadAt(z0 + 2.4);
      const trail = ctx.createLinearGradient(vx + a.half * lane, a.y, vx + b.half * lane, b.y);
      trail.addColorStop(0, i % 2 ? 'rgba(255, 40, 50, .75)' : 'rgba(255, 245, 230, .55)'); trail.addColorStop(1, 'rgba(255, 60, 40, 0)');
      ctx.strokeStyle = trail; ctx.lineWidth = Math.max(1.5, 7 / z0);
      ctx.beginPath(); ctx.moveTo(vx + a.half * lane, a.y); ctx.lineTo(vx + b.half * lane, b.y); ctx.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const y = (i * 97.3 + t * 900 * (0.6 + (i % 5) * 0.2)) % h, len = 80 + (i % 7) * 40;
      const x = (i * 211.7 + t * 1500) % (w + len) - len;
      ctx.fillStyle = 'rgba(200, 220, 255, .06)'; ctx.fillRect(x, y, len, 1.5);
    }
    ctx.globalCompositeOperation = 'source-over';
    const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.95);
    vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,4,.8)');
    ctx.fillStyle = vignette; ctx.fillRect(0, 0, w, h);
  }

  // ---------- licence, mode ----------
  function buildSelection(): string {
    const modes = screen === 'mode';
    const options = modes ? MODES : GAMES.map(item => ({ ...item, label: GAME_LABEL[item.id] }));
    const cards = options.map(({ id, label }, index) => `
      <button type="button" class="cab-selection-card" ${modes ? 'data-mode' : 'data-game'}="${id}" data-selection-index="${index}">
        ${menuIconHtml(selectionIcons[id])}<span>${label}</span><i class="cab-selection-arrow" aria-hidden="true"></i>
      </button>`).join('');
    return frame(`<div class="cab-selection-deck" role="group" aria-label="${modes ? 'Menu principal' : 'Tipos de corrida'}">${cards}</div>
      <figure class="cab-selection-feature">
        <img data-r="selectionImage" alt="" draggable="false">
        <figcaption><span data-r="selectionCaption"></span></figcaption>
      </figure>`, 'cab-feature-body');
  }

  function layoutSelection(): void {
    const cards = qa('[data-selection-index]');
    const moveFocus = cards.includes(document.activeElement as HTMLElement);
    const available = host.battleAvailable();
    const modes = screen === 'mode';
    for (const [index, card] of cards.entries()) {
      const selected = index === cursor;
      const unavailable = !available && !modes && isDuelGame(GAMES[index].id);
      card.classList.toggle('selected', selected);
      card.tabIndex = selected ? 0 : -1;
      card.setAttribute('aria-pressed', String(selected));
      card.setAttribute('aria-disabled', String(unavailable));
    }
    const item = (modes ? MODES : GAMES)[cursor];
    const photo = q<HTMLImageElement>('[data-r="selectionImage"]');
    const image = `assets/ui/modes/${item.id}.webp`;
    if (photo && photo.getAttribute('src') !== image) photo.src = image;
    const unavailable = !available && !modes && isDuelGame(GAMES[cursor].id);
    setText('selectionCaption', unavailable ? 'Requer o modelo de física completo.' : item.text);
    if (moveFocus) cards[cursor]?.focus({ preventScroll: true });
  }

  /** The screens with the cabinet's steering wheel. */
  function onCockpit(): boolean {
    return false;
  }

  /** A move on the wheel screen: the wheel swings that way, the arrow on that side flashes, light runs along the rim. */
  function turnWheel(direction: number): void {
    if (!direction) return;
    lastTurn = Math.sign(direction);
    // R333: no kick on the wheel (it shook between the options): a move only lights the rim's sweep, the arrow and the
    // chevron on its side; the wheel itself turns with the live input alone.
    const node = q('[data-r="wheel"]');
    if (!node) return;
    for (const name of ['go-l', 'go-r']) node.classList.remove(name);
    void node.offsetWidth;
    node.classList.add(direction < 0 ? 'go-l' : 'go-r');
  }

  /** Pedal key in the glyphs of the device in use (↑ / ↓, RT / LT, R2 / L2). */
  function pedalKey(kind: 'accel' | 'brake'): string {
    return kind === 'accel' ? host.confirmKey() : host.backKey();
  }

  /** The cabinet pedals sink and light while held. Navigation uses discrete input edges. */
  function stepPedal(kind: 'accel' | 'brake', value: number): void {
    q(`[data-r="${kind}Pedal"]`)?.classList.toggle('pressed', value >= 0.57);
  }

  /** Every frame on the cockpit screens (onCockpit): the wheel's spring, its LEDs and glow, and the two pedals. */
  function stepCockpit(dt: number): void {
    const node = q('[data-r="wheel"]');
    if (!node) return;
    const steer = wheelDrag ? wheelDrag.steer : host.steer();
    let angle: number;
    if (reducedMotion()) { wheel.velocity = 0; angle = wheel.angle = Math.max(-1, Math.min(1, steer)) * WHEEL.maxAngle; }
    else angle = stepWheel(wheel, steer, dt);
    const shown = angle.toFixed(1);
    if (shown !== wheelShown) {
      wheelShown = shown;
      node.style.setProperty('--steer', `${shown}deg`);
      // R318 leaned the MODE SELECT's ring of medallions with the wheel (and R312 the game cards): R321/R333 took the
      // lean out, nothing on the wheel screens sways between the options.
    }
    const spin = Math.min(1, Math.abs(wheel.velocity) / 520).toFixed(2);
    if (spin !== spinShown) { spinShown = spin; node.style.setProperty('--spin', spin); }
    const leds = wheelLeds(angle);
    const lit = `${leds.side}:${leds.count}`;
    if (lit !== ledShown) {
      ledShown = lit;
      const half = WHEEL.leds / 2;
      for (const led of qa('.cw-led')) {
        const index = Number(led.dataset.led);
        led.classList.toggle('on', leds.side > 0 ? index >= half && index < half + leds.count : leds.side < 0 ? index < half && index >= half - leds.count : false);
      }
      node.dataset.turn = String(leds.side);
    }
    // On Transmission Select the vertical inputs move between the two rows.
    if (screen !== 'setup') {
      stepPedal('accel', host.throttle());
      stepPedal('brake', host.brake());
    }
  }

  // ---------- circuit ----------
  function circuitFacts(circuit: CircuitConfig): { drop: number; lanes: number; top: number; deep: number } {
    const cached = FACTS.get(circuit);
    if (cached) return cached;
    const track = circuit.track();
    let top = -Infinity, bottom = Infinity;
    for (let d = 0; d <= circuit.profile.length; d += 50) { const y = track.elevation(d); top = Math.max(top, y); bottom = Math.min(bottom, y); }
    const facts = { drop: Math.round(top - bottom), lanes: circuit.lanes.length, top: Math.round(top - (circuit.seaLevel ?? 0)), deep: Math.round((circuit.streetLevel ?? 0) - bottom) };
    FACTS.set(circuit, facts);
    return facts;
  }

  function buildTrack(): string {
    const plates = circuitChoices().map((circuit, index) => `<li class="cab-plate cab-track cab-cc" data-i="${index}" data-confirm="1" data-circuit="${circuit.id}">
        <span class="cab-cc-art"><img class="cab-track-shot" data-shot="${circuitShot(circuit.id)}" alt="" draggable="false" decoding="async"></span>
        <span class="cab-cc-label"><b>${escape(circuit.name)}</b></span>
      </li>`).join('');
    return frame(`<ul class="cab-ring cab-list">${plates}</ul>
      <button class="cab-track-arrow prev" type="button" data-track-step="-1" aria-label="Circuito anterior"></button>
      <button class="cab-track-arrow next" type="button" data-track-step="1" aria-label="Próximo circuito"></button>
      <section class="cab-track-board" aria-live="polite">
        <div class="cab-track-info">
          <div class="cab-track-category"><span data-r="trackTag"></span><span data-r="trackIndex"></span></div>
          <h3 data-r="trackName"></h3><p class="cab-track-place" data-r="trackPlace"></p>
          <p class="cab-track-text" data-r="trackText"></p>
          <dl class="cab-facts" data-r="trackFacts"></dl>
          <div class="cab-track-profile" role="img" aria-label="Perfil de elevação"><svg viewBox="0 0 240 30" preserveAspectRatio="none" aria-hidden="true"><path data-r="trackElevation"/></svg></div>
        </div>
        <div class="cab-track-map" role="img" data-r="mapFigure"><canvas width="${MAP_WIDTH}" height="${MAP_HEIGHT}" aria-hidden="true"></canvas>
          <svg viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}" aria-hidden="true"></svg></div>
      </section>`, 'cab-track-body');
  }

  function layoutRing(selector: string, chosen: number, visibleEachSide = 2): void {
    const items = qa(selector);
    const count = items.length;
    items.forEach((item, index) => {
      let offset = ((index - chosen) % count + count) % count;
      if (offset > count / 2) offset -= count;
      const previous = item.dataset.slot === undefined ? offset : Number(item.dataset.slot);
      if (Math.abs(offset - previous) > count / 2) {
        item.classList.add('jump');
        requestAnimationFrame(() => requestAnimationFrame(() => item.classList.remove('jump')));
      }
      item.dataset.slot = String(offset);
      item.style.setProperty('--slot', String(offset));
      item.style.setProperty('--dist', String(Math.abs(offset)));
      item.classList.toggle('selected', offset === 0);
      item.classList.toggle('far', Math.abs(offset) > visibleEachSide);
    });
  }

  // ---------- car ----------
  const garageIcons = {
    car: 'M3 17v-5l3-5h12l3 5v5M3 14h18M6 17v2M18 17v2M6 11h2m8 0h2',
    tune: 'M4 5h16M4 12h16M4 19h16M8 2v6m8 1v6m-6 1v6',
    skin: 'M4 4h16v16H4zM4 14 14 4M4 20 20 4M11 20l9-9',
    paint: 'M5 5h14v6H5zM19 8h2v6h-9v6',
    rims: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 0v20M3 7l18 10M3 17 21 7',
    roof: 'M2 17 8 7h7l7 10M7 12h10M2 17h20',
    wing: 'M3 6h18l-2 4H5zM7 10v6m10-6v6M3 17h18',
    back: 'm10 5-7 7 7 7M3 12h18',
    check: 'm4 13 5 5L20 6',
    next: 'm14 5 7 7-7 7M3 12h18',
    speed: 'M5 18a8 8 0 1 1 14 0M12 13l5-5M8 18h8',
    acceleration: 'm13 2-8 12h6l-1 8 9-12h-6l1-8Z',
    control: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3.8 11h16.4M12 11v9',
    drift: 'M3 15c6 0 3-9 10-9h7M3 20c8 0 6-9 12-9h6m-5-9 4 4-4 4',
  } as const;
  type GarageIcon = keyof typeof garageIcons;
  const garageIcon = (id: GarageIcon) => `<svg class="cab-custom-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${garageIcons[id]}"/></svg>`;

  /** The Hot Wheels garage, ordered by power. */
  function buildCar(): string {
    const cards = cars.map((car, index) => `<button class="cab-strip-card cab-cc" data-car="${index}" data-brand="${car.brand.toLowerCase()}" aria-label="${escape(carTitle(car))} · ${car.powerPs} PS">
        <span class="cab-strip-name">${escape(car.short)}</span>
        <span class="cab-blister-board" aria-hidden="true"><img src="${LOGO_FILE}" alt="" draggable="false"></span>
        <span class="cab-blister-shell" aria-hidden="true"><img alt="" decoding="async" draggable="false" data-thumb="${car.id}"></span>
      </button>`).join('');
    return frame(`
      <div class="cab-custom-spec-slot" data-r="customCarSpecs"></div>
      <div class="cab-strip">
        <button class="cab-arrow prev" data-strip="-1" aria-label="Previous car"></button>
        <div class="cab-strip-view"><div class="cab-strip-track" data-r="strip">${cards}</div></div>
        <button class="cab-arrow next" data-strip="1" aria-label="Next car"></button>
      </div>`, 'cab-garage-body');
  }

  /** Wrap through the cars in the garage. */
  function selectCar(index: number): void {
    const car = cars[((index % cars.length) + cars.length) % cars.length];
    if (car.id === host.getCar()) return;
    host.setCar(car.id);
    host.playUi('cursor');
    render();
  }

  function renderGarage(): void {
    const car = currentCar();
    const index = garageIndex();
    // R320: the strip is a loop from edge to edge: every card sits at its offset from the chosen one (wrapping, so the
    // last cars come before the first), the chosen one in the middle; the CSS places it there. A card that wraps round
    // jumps without a transition, and only the ones near enough to be seen are drawn.
    // Its slot fits a whole number of cards in each half of the screen (src/ui/stripLayout.ts), so the edges always cut
    // a card in half.
    const layout = stripLayout(innerWidth, innerHeight);
    q('.cab-strip')?.style.setProperty('--strip-step', layout.step.toFixed(3));
    const cards = qa('.cab-strip-card');
    const count = cards.length;
    cards.forEach((card, i) => {
      let offset = ((i - index) % count + count) % count;
      if (offset > count / 2) offset -= count;
      const previous = card.dataset.slot === undefined ? null : Number(card.dataset.slot);
      if (previous === null || Math.abs(offset - previous) > layout.shown) {
        card.classList.add('jump');
        requestAnimationFrame(() => requestAnimationFrame(() => card.classList.remove('jump')));
      }
      if (previous !== offset) { card.dataset.slot = String(offset); card.style.setProperty('--slot', String(offset)); }
      card.classList.toggle('selected', offset === 0);
      card.classList.toggle('near', Math.abs(offset) === 1);
      card.classList.toggle('far', Math.abs(offset) > layout.shown);
    });
    for (const image of qa('.cab-strip-card img[data-thumb]') as unknown as HTMLImageElement[]) {
      if (image.getAttribute('src') || image.closest('.far')) continue;
      const source = host.thumbnail(image.dataset.thumb!);
      if (source) image.src = source;
    }
    const nameNode = q('[data-r="customCarSpecs"]');
    if (nameNode && nameNode.dataset.car !== car.id) {
      nameNode.dataset.car = car.id;
      nameNode.innerHTML = customizationSpecs(car);
    }
    host.setView({ shot: 'turntable', configuring: true });
  }

  async function confirmCar(): Promise<void> {
    const car = currentCar();
    if (car.procedural) {
      locked = true;
      try { await loadSourceCar(car); }
      catch { host.playUi('error'); return; }
      finally { locked = false; }
    }
    if (screen === 'car' && currentCar().id === car.id) goTo(nextArcadeStep());
  }

  function variantGroups() {
    const { id } = currentCar();
    return vehicleConfigurationGroups(id, host.getVehicleSetup(id)).map(group => ({
      ...group,
      apply: (index: number) => host.setVehicleSetup(id, group.apply(index)),
    }));
  }

  function customizationSpecs(car: CarConfig): string {
    const performance = isDuelGame(host.gameType.get()) ? duelCar(car) : car;
    const icons = ['speed', 'acceleration', 'control', 'drift'] as const;
    return `<aside class="cab-custom-spec cab-collection-stats" aria-label="Desempenho do carro">
      <strong>${escape(car.name)}</strong>
      <span class="cab-custom-figures">${escape(car.brand)} · ${car.powerPs} PS · ${Math.round(performance.maxSpeed)} km/h</span>
      <dl>${carStats(performance).map(({ label, value }, index) => `<div>
        <dt>${garageIcon(icons[index])}<span>${escape(label)}</span></dt>
        <dd aria-label="${decimal(value)} de 10">${Array.from({ length: 8 }, (_, segment) => `<i style="--fill:${Math.max(0, Math.min(1, value * .8 - segment)) * 100}%"></i>`).join('')}</dd>
      </div>`).join('')}</dl>
    </aside>`;
  }

  function buildVariant(): string {
    const car = currentCar();
    const groups = variantGroups();
    const buttons = groups.map(({ label, icon, choices, active }, index) => `
      <button type="button" class="cab-variant-button" data-variant-group="${index}" aria-expanded="false" aria-controls="variant-panel-${index}">
        ${garageIcon(icon)}<span><b>${escape(label)}</b><small data-r="variantValue${index}">${escape(choices[active])}</small></span>
      </button>`).join('');
    const panels = groups.map(({ label, icon, choices }, index) => `
      <section class="cab-variant-popover${icon === 'skin' ? ' cab-skin-tray' : ''}" data-variant-panel="${index}" id="variant-panel-${index}" aria-label="${escape(label)}" hidden>
        <h3>${icon === 'skin' ? 'Pinturas da coleção' : escape(label)}</h3>
        <div class="cab-variant-list">
          ${choices.map((name, choice) => {
            const skin = icon === 'skin' ? vehicleSkins(car.id)[choice] : undefined;
            return `<button type="button" class="cab-variant-option${skin ? ' cab-livery-card' : ''}" data-variant-choice="${choice}">
              ${skin ? `<img src="${skinPortrait(car.id, skin.id)}" alt="" loading="lazy" decoding="async" draggable="false">` : garageIcon(icon)}
              <span>${escape(name)}</span><i aria-hidden="true"></i>
            </button>`;
          }).join('')}
        </div>
        <button type="button" class="cab-variant-return" data-variant-choice="${choices.length}">${garageIcon('back')} Voltar</button>
      </section>`).join('');
    return frame(`
      ${customizationSpecs(car)}
      <div class="cab-variant-menu cab-custom-dock" style="--slots:${groups.length + 2}">
        <div class="cab-variant-grid" data-variant-menu role="group" aria-label="Configuração do carro">
          ${buttons}
          <button type="button" class="cab-variant-button cab-variant-next" data-variant-group="${groups.length}" data-variant-next>
            ${garageIcon('paint')}<b>Cor do carro</b>
          </button>
          <button type="button" class="cab-variant-button cab-variant-next" data-variant-group="${groups.length + 1}" data-confirm-vehicle>${garageIcon('check')}<b>Confirmar</b></button>
        </div>
        ${panels}
      </div>`, 'cab-variant-body');
  }

  function renderVariant(): void {
    const groups = variantGroups();
    const menu = q('[data-variant-menu]');
    if (menu) menu.inert = variantOpen;
    for (const button of qa('[data-variant-group]')) {
      const index = Number(button.dataset.variantGroup);
      const group = groups[index];
      button.classList.toggle('selected', index === cursor);
      if (group) {
        button.setAttribute('aria-expanded', String(variantOpen && index === cursor));
        setText(`variantValue${index}`, group.choices[group.active]);
      }
    }
    for (const panel of qa('[data-variant-panel]')) {
      const index = Number(panel.dataset.variantPanel);
      panel.hidden = !variantOpen || index !== cursor;
      if (panel.hidden) continue;
      const group = groups[index];
      for (const button of panel.querySelectorAll<HTMLButtonElement>('[data-variant-choice]')) {
        const choice = Number(button.dataset.variantChoice);
        button.classList.toggle('selected', choice === variantChoice);
        if (choice < group.choices.length) button.setAttribute('aria-pressed', String(choice === group.active));
      }
    }
    host.setView({ shot: 'turntable', configuring: true });
  }

  function focusVariant(): void {
    const selector = variantOpen
      ? `[data-variant-panel="${cursor}"] [data-variant-choice="${variantChoice}"]`
      : `[data-variant-group="${cursor}"]`;
    q(selector)?.focus({ preventScroll: true });
  }

  function closeVariant(): void {
    variantOpen = false;
    host.playUi('cancel');
    render();
    focusVariant();
  }

  function chooseVariant(): void {
    const group = variantGroups()[cursor];
    if (!group) { host.playUi('confirm'); goTo(cursor === variantGroups().length ? 'paint' : 'track'); return; }
    if (variantOpen && variantChoice === group.choices.length) { closeVariant(); return; }
    host.playUi(variantOpen ? 'change' : 'confirm');
    if (variantOpen) {
      if (variantChoice !== group.active) {
        group.apply(variantChoice);
        // A factory livery can add or remove its kit and wheel options.
        if (group.icon === 'skin') built = null;
      }
    } else {
      variantOpen = true;
      variantChoice = group.active;
    }
    render();
    focusVariant();
  }

  function factoryPaintName(car: CarConfig): string {
    const skin = selectedVehicleSkin(car.id, host.getVehicleSetup(car.id));
    return skin && skin.id !== 'original' ? skin.label : car.fixedPaint ? 'Pintura original do modelo' : 'Cor de fábrica';
  }

  const garagePaintChoices = (car = currentCar()) => paintChoices(car, host.getVehicleSetup(car.id));

  function buildPaint(): string {
    const car = currentCar();
    const skin = selectedVehicleSkin(car.id, host.getVehicleSetup(car.id));
    const swatches = garagePaintChoices(car).map((paint, index) => {
      const name = paint?.name ?? factoryPaintName(car);
      return `<button type="button" class="cab-swatch" data-swatch="${index}" style="--paint:${paint?.color ?? skin?.color ?? car.color}" aria-label="${escape(name)}" title="${escape(name)}"></button>`;
    }).join('');
    return frame(`${customizationSpecs(car)}
      <div class="cab-custom-dock cab-paint-dock">
        <div class="cab-palette"><b>${garageIcon('paint')}<span data-r="paintName" aria-live="polite"></span></b><div class="cab-paint-swatches">${swatches}</div></div>
      </div>
      <button type="button" class="cab-variant-button cab-variant-next cab-paint-confirm" data-confirm-paint>${garageIcon('check')}<b>Confirmar cor</b></button>`, 'cab-paint-body');
  }

  function renderPaint(): void {
    const car = currentCar();
    const choice = garagePaintChoices(car)[cursor];
    setText('paintName', choice?.name ?? factoryPaintName(car));
    for (const button of qa('[data-swatch]')) {
      const selected = Number(button.dataset.swatch) === cursor;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    host.setView({ shot: 'turntable', paint: { color: choice?.color ?? null }, configuring: true });
  }

  function selectPaint(index: number): void {
    const count = garagePaintChoices().length;
    const next = (index + count) % count;
    if (next === cursor) return;
    cursor = next;
    host.playUi('change');
    renderPaint();
  }

  function confirmPaint(): void {
    const car = currentCar();
    host.setPaint(car.id, garagePaintChoices(car)[cursor]?.color ?? null);
    goTo(nextArcadeStep());
  }

  function transmissionButton(transmission: Transmission): string {
    const manual = transmission === 'manual';
    const name = manual ? 'MANUAL' : 'AUTOMATIC';
    const selector = manual
      ? `<span class="cab-mt-slots"><i></i><i></i><i></i></span>
        <span class="cab-mt-gears"><i>1</i><i>3</i><i>5</i><i>2</i><i>4</i><i>6</i></span>
        <span class="cab-mt-shift"><i></i></span>`
      : `<span class="cab-at-gears"><i>P</i><i>R</i><i>N</i><i>D</i></span>
        <span class="cab-at-slot"></span><span class="cab-at-shift"><i></i></span>`;
    return `<button type="button" class="cab-shift-choice" data-choice="${transmission}" aria-label="${name}">
      <span class="cab-shift-label"><b>${manual ? 'MT' : 'AT'}</b><small>${name}</small></span>
      <span class="cab-shift-art" aria-hidden="true">${selector}</span>
    </button>`;
  }

  function buildSetup(): string {
    const car = currentCar();
    const mode = host.gameType.get();
    const circuit = circuitChoices()[trackIndex];
    const rivals = rivalsForGame(mode);
    const field = rivals === 0 ? '' : rivals === 1 ? ' · 1 ADVERSÁRIO' : ` · ${rivals} ADVERSÁRIOS`;
    return frame(`
      <img class="cab-setup-photo" src="${circuitShot(circuit.id)}" alt="" decoding="async">
      <div class="cab-summary"><span>${escape(circuit.name)} · ${GAME_LABEL[mode]}${field}</span><b>${escape(car.brand.toUpperCase())} ${escape(car.name.toUpperCase())}</b></div>
      <div class="cab-setup-rows">
        <div class="cab-setup-row cab-transmission selected">
          <div class="cab-choice">${transmissionButton('auto')}${transmissionButton('manual')}</div>
        </div>
      </div>`, 'cab-setup-body');
  }


  type OptionRow = { key: OptionKey; options: () => string[]; index: () => number; choose: (index: number) => void };
  /** A SONS channel as an options row (R265), in ten steps like the pause menu. */
  const volumeBars = Array.from({ length: 11 }, (_, level) => '■'.repeat(level) + '□'.repeat(10 - level));
  const volumeRow = (key: OptionKey, group: SoundGroup): OptionRow => ({
    key, options: () => volumeBars, index: () => Math.round(groupLevel(host.volumes.get(), group) * 10),
    choose: index => {
      host.volumes.set(groupVolumes(group, index / 10));
      if (group === 'music' && index > 0 && !host.music.get()) host.music.set(true);
    },
  });
  /** Every setting of OPTIONS, keyed like the shared texts (menuOptions.ts) so the pause shows the same names. */
  const OPTION_ROWS: Record<OptionKey, OptionRow> = {
    styleRank: { key: 'styleRank', options: () => ['HIDDEN', 'VISIBLE'], index: () => host.styleRank.get() ? 1 : 0, choose: index => host.styleRank.set(index === 1) },
    meter: { key: 'meter', options: () => METER_TYPES.map(type => METER_TYPE_LABELS[type]), index: () => Math.max(0, METER_TYPES.indexOf(host.meter.get())), choose: index => host.meter.set(METER_TYPES[index]) },
    battleBoost: { key: 'battleBoost', options: () => ['OFF', 'ON'], index: () => host.battleBoost.get() ? 1 : 0, choose: index => host.battleBoost.set(index === 1) },
    carCamera: { key: 'carCamera', options: () => host.camera.labels, index: () => host.camera.get(), choose: index => host.camera.set(index) },
    cinematic: { key: 'cinematic', options: () => ['OFF', 'CINEMATIC'], index: () => host.cinematic.get() ? 1 : 0, choose: index => host.cinematic.set(index === 1) },
    cameraRoll: { key: 'cameraRoll', options: () => host.cameraRoll.labels, index: () => host.cameraRoll.get(), choose: index => host.cameraRoll.set(index) },
    padShiftUp: { key: 'padShiftUp', options: () => host.padGear.labels, index: () => host.padGear.get('shiftUp'), choose: index => host.padGear.set('shiftUp', index) },
    padShiftDown: { key: 'padShiftDown', options: () => host.padGear.labels, index: () => host.padGear.get('shiftDown'), choose: index => host.padGear.set('shiftDown', index) },
    rumble: { key: 'rumble', options: () => host.rumble.labels, index: () => host.rumble.get(), choose: index => host.rumble.set(index) },
    sound: { key: 'sound', options: () => ['OFF', 'ON'], index: () => host.sound.get() ? 1 : 0, choose: index => host.sound.set(index === 1) },
    radio: { key: 'radio', options: () => ['OFF', 'ON'], index: () => host.music.get() ? 1 : 0, choose: index => host.music.set(index === 1) },
    music: volumeRow('music', 'music'),
    cars: volumeRow('cars', 'cars'),
    effects: volumeRow('effects', 'effects'),
    // R335: three qualities, lightest first (LEVE, ALTA, ULTRA).
    fullscreen: { key: 'fullscreen', options: () => ['NO', 'YES'], index: () => host.fullscreen.get() ? 1 : 0, choose: index => { if ((index === 1) !== host.fullscreen.get()) host.fullscreen.toggle(); } },
    // R344: the performance overlay (off, FPS, FPS + MS, COMPLETO) and its corner.
    perfOverlay: { key: 'perfOverlay', options: () => [...PERF_LEVELS], index: () => host.perf.level.get(), choose: index => host.perf.level.set(index) },
    perfCorner: { key: 'perfCorner', options: () => [...PERF_CORNERS], index: () => host.perf.corner.get(), choose: index => host.perf.corner.set(index) },
  };
  /** The rows of the open group (empty on the list of groups). */
  const groupRows = (): OptionRow[] => optionsGroup < 0 ? [] : GROUP_OPTIONS[OPTION_GROUPS[optionsGroup].id]
    // Every race starts in the high chase (R399): the car camera is chosen during a race, in the pause.
    .filter(key => key !== 'carCamera').map(key => OPTION_ROWS[key]);
  /** How many plates OPTIONS shows before BACK: the groups, or the settings of the open group. */
  const optionCount = () => optionsGroup < 0 ? OPTION_GROUPS.length : groupRows().length;
  function buildOptions(): string {
    const count = optionCount();
    const rows = optionsGroup < 0
      ? OPTION_GROUPS.map((group, index) => `<li class="cab-row cab-page" data-row="${index}" data-group="${group.id}" data-confirm="1" style="--i:${index}">${menuIconHtml(group.icon)}<span>${group.label}</span><em><b>▶</b></em></li>`).join('')
      : groupRows().map((option, index) => {
        const text = OPTION_TEXT[option.key];
        return `<li class="cab-row" data-row="${index}" style="--i:${index}">${menuIconHtml(text.icon)}<span>${text.label}</span><em><i class="cab-row-arrow">◀</i><b data-opt="${index}"></b><i class="cab-row-arrow">▶</i></em></li>`;
      }).join('');
    const back = PAUSE_TEXT.back;
    return frame(`<ul class="cab-rows">${rows}<li class="cab-row cab-row-back" data-row="${count}" data-back="1" data-confirm="1" style="--i:${count}">${menuIconHtml(back.icon)}<span>${back.label}</span></li></ul>`, 'cab-options-body');
  }
  /** Opens a group, or goes back to the list of groups (-1) with the cursor on the group it came from. */
  function openOptionsGroup(next: number): void {
    const up = next < 0;
    transition(() => {
      if (!up) optionsGroupRow = row;
      optionsGroup = next;
      row = up ? optionsGroupRow : 0;
      built = null;
      render();
    }, up);
  }

  // ---------- CONTROLS (R336) ----------
  const draft = (): ControlDraft => ctl.draft ?? (ctl.draft = { device: host.controlSetup.device(), keyboard: host.controlSetup.bindings(), pad: host.controlSetup.padBindings() });
  const dirty = () => !!ctl.saved && !sameDraft(draft(), ctl.saved);
  function buildControls(): string {
    return frame(controlsBodyHtml({ draft: draft(), saved: ctl.saved ?? draft(), focus: ctl.focus, pad: ctl.pad,
      capturing: ctl.capturing, section: ctl.section }), 'cab-controls-body');
  }
  /** Opens CONTROLS on the keys in use: the draft is a copy until SALVAR. */
  function openControls(): void {
    ctl.section = 'driving';
    ctl.draft = cloneDraft({ device: host.controlSetup.device(), keyboard: host.controlSetup.bindings(),
      pad: host.controlSetup.padBindings(), vehicle: host.controlSetup.vehicleBindings() });
    ctl.saved = cloneDraft(ctl.draft);
    ctl.focus = firstFocus(ctl.draft.device);
    ctl.capturing = false;
    ctl.leave = -1;
    ctl.note = { text: '', tone: '' };
    ctl.pad = host.controlSetup.connectedPad();
    ctl.padSeen = ctl.pad ? `${ctl.pad.kind}:${ctl.pad.id}` : '';
  }
  function ctlNote(text: string, tone: '' | 'ok' | 'warn' = ''): void { ctl.note = { text, tone }; }
  /** The other device on show (tabs, LB / RB, Q / E): the cards are built again. */
  function ctlDevice(device: SetupDevice): void {
    const current = draft();
    if (current.device === device) return;
    host.controlSetup.cancelCapture();
    ctl.draft = { ...current, device };
    if (ctl.focus.zone === 'cards') ctl.focus = firstFocus(device, ctl.section);
    ctlNote(device === ctl.saved?.device ? '' : `${DEVICE_TEXT[device].label} SELECTED · SAVE TO APPLY`);
    host.playUi('change');
    built = null;
    render();
  }
  /** The key or button now in a chip ("↑", "RT"), for the notes. */
  const ctlLabel = (device: SetupDevice, value: string | number) => device === 'keyboard' ? keyLabel(value as string) : padButtonLabel(value as number, padGlyphStyle(ctl.pad));
  const vehicleDraft = (current = draft()) => current.vehicle ?? host.controlSetup.vehicleBindings();

  function setVehicleChip(action: NonNullable<ControlCard['vehicle']>, value: string | number | null): void {
    const current = draft();
    const settings = vehicleDraft(current);
    const connected = ctl.pad;
    const rawId = connected?.raw ? connected.id : undefined;
    const profile = vehiclePadFor(settings, rawId);
    let next: VehicleControls | undefined;
    if (current.device === 'keyboard' && action !== VEHICLE_PAD_MODIFIER) {
      const driving = typeof value === 'string' && Object.values(current.keyboard).some(keys => keys.includes(value));
      if (value === null || validVehicleKey(value) && !driving) next = editVehicleKey(settings, action, value);
      else ctlNote(driving ? 'TECLA EM USO NA CONDUÇÃO' : 'ESCOLHA UMA TECLA LIVRE PARA A PEÇA', 'warn');
    } else if (current.device === 'gamepad') {
      if (action === VEHICLE_PAD_MODIFIER) {
        if (validVehicleModifier(value, !!rawId) && !Object.values(current.pad).some(buttons => buttons.includes(value))) {
          next = editVehicleButton(settings, action, value, rawId);
        } else ctlNote('ESCOLHA UM MODIFICADOR LIVRE DA CONDUÇÃO', 'warn');
      } else if (value === null || validVehicleButton(value, !!rawId) && value !== profile.modifier) {
        next = editVehicleButton(settings, action, value, rawId);
      } else ctlNote('ESCOLHA UM BOTÃO DIFERENTE DO MODIFICADOR', 'warn');
    }
    if (next) {
      ctl.draft = { ...current, vehicle: next };
      ctlNote(`${vehicleChip(ctl.draft, action, connected) || 'SEM ATALHO'} · SALVE PARA APLICAR`, 'ok');
    }
    host.playUi(next ? 'change' : 'error');
    render();
    if (next) flashChip();
  }
  /** Waits for the key or button of the chosen chip, then puts it in the draft, trading places with its owner. */
  async function ctlCapture(): Promise<void> {
    const focus = ctl.focus;
    if (focus.zone !== 'cards' || ctl.capturing) return;
    const device = draft().device;
    const card = cardsOf(device, ctl.section)[focus.index];
    if (!card?.action && !card?.vehicle) return;
    if (device === 'gamepad' && !host.controlSetup.connectedPad()) {
      host.playUi('error');
      ctlNote('CONNECT A CONTROLLER AND PRESS A BUTTON TO MAP IT', 'warn');
      render();
      return;
    }
    ctl.capturing = true;
    host.playUi('confirm');
    ctlNote(device === 'keyboard' ? `PRESSIONE A NOVA TECLA PARA ${card.label} · ESC PARA CANCELAR`
      : `PRESSIONE O NOVO BOTÃO PARA ${card.label} · ESC PARA CANCELAR`, 'warn');
    render();
    const value = device === 'keyboard' ? await host.controlSetup.captureKey() : await host.controlSetup.capturePad(!!card.vehicle);
    ctl.capturing = false;
    if (screen !== 'controls' || draft().device !== device) { render(); return; }
    if (value === null) { host.playUi('cancel'); ctlNote('TROCA CANCELADA'); render(); return; }
    if (card.vehicle) { setVehicleChip(card.vehicle, value); return; }
    const action = card.action!;
    if (typeof value === 'string' && RESERVED_KEY.test(value)) { host.playUi('error'); ctlNote(`${keyLabel(value)} IS RESERVED BY THE BROWSER · CHOOSE ANOTHER KEY`, 'warn'); render(); return; }
    const before = draft();
    const list: (string | number)[] = device === 'keyboard' ? before.keyboard[action as Action] : before.pad[action as PadAction];
    const old = list[focus.slot];
    const owners = (device === 'keyboard' ? Object.entries(before.keyboard) : Object.entries(before.pad)) as [Action | PadAction, (string | number)[]][];
    const owner = owners.find(([each, values]) => each !== action && values.includes(value))?.[0];
    const next = device === 'keyboard'
      ? assignKeySlot(before.keyboard, action as Action, focus.slot, value as string)
      : assignPadSlot(before.pad, action as PadAction, focus.slot, value as number);
    if (!next) {
      host.playUi('error');
      ctlNote(`${ctlLabel(device, value)} IS THE ONLY ${device === 'keyboard' ? 'KEY' : 'BUTTON'} FOR ${actionName(device, owner!)} · SWAP WITH AN OCCUPIED SLOT`, 'warn');
      render();
      return;
    }
    ctl.draft = device === 'keyboard' ? { ...before, keyboard: next as Bindings,
      vehicle: normalizeVehicleControls(vehicleDraft(before), Object.values(next).flat() as string[]) } : { ...before, pad: next as PadBindings };
    host.playUi('change');
    const label = ctlLabel(device, value);
    ctlNote(owner === undefined ? `${label} EM ${actionName(device, action)}`
      : old !== undefined ? `${label} EM ${actionName(device, action)} · ${ctlLabel(device, old)} FOI PARA ${actionName(device, owner)}`
      : `${label} SAIU DE ${actionName(device, owner)} E FOI PARA ${actionName(device, action)}`, 'ok');
    render();
    flashChip();
  }
  /** DEL or a right click: empties the chosen chip, unless it is the action's only key. */
  function ctlClear(): void {
    const focus = ctl.focus;
    if (focus.zone !== 'cards' || ctl.capturing) return;
    const current = draft();
    const card = cardsOf(current.device, ctl.section)[focus.index];
    if (card?.vehicle) {
      if (card.vehicle !== VEHICLE_PAD_MODIFIER) setVehicleChip(card.vehicle, null);
      return;
    }
    const action = card?.action;
    if (!action) return;
    const next = current.device === 'keyboard' ? clearKeySlot(current.keyboard, action as Action, focus.slot) : clearPadSlot(current.pad, action as PadAction, focus.slot);
    if (!next) {
      const empty = !chipLabels(current, action, ctl.pad)[focus.slot];
      host.playUi('error');
      ctlNote(empty ? 'SLOT ALREADY EMPTY' : `${actionName(current.device, action)} NEEDS AT LEAST ONE ${current.device === 'keyboard' ? 'KEY' : 'BUTTON'}`, 'warn');
      render();
      return;
    }
    ctl.draft = current.device === 'keyboard' ? { ...current, keyboard: next as Bindings } : { ...current, pad: next as PadBindings };
    host.playUi('cancel');
    ctlNote(`CLEARED SLOT FOR ${actionName(current.device, action)}`);
    render();
  }
  function ctlSave(): void {
    const current = draft();
    host.controlSetup.save(current.keyboard, current.pad, current.device, vehicleDraft(current));
    ctl.saved = cloneDraft(current);
    host.playUi('confirm');
    ctlNote(`SALVO · ${DEVICE_TEXT[current.device].label} EM USO`, 'ok');
  }
  function ctlButton(index: number): void {
    const id = BUTTONS[index];
    if (id === 'save') { ctlSave(); render(); flashSelectedNow('.cab-ctl-button.selected'); return; }
    if (id === 'defaults') {
      if (ctl.section === 'vehicle') {
        const current = draft(), settings = vehicleDraft(current), defaults = normalizeVehicleControls(undefined, Object.values(current.keyboard).flat());
        const { [ctl.pad?.id ?? '']: _previous, ...otherPads } = settings.rawPads;
        ctl.draft = { ...current, vehicle: current.device === 'keyboard' ? { ...settings, keys: defaults.keys }
          : ctl.pad?.raw ? { ...settings, rawPads: otherPads } : { ...settings, pad: defaults.pad } };
      } else ctl.draft = factoryDraft(draft());
      host.playUi('change');
      ctlNote(`${draft().device === 'keyboard' ? 'KEYBOARD' : 'CONTROLLER'} DEFAULTS RESTORED · SAVE TO APPLY`, 'ok');
      render();
      return;
    }
    if (id === 'guide') { host.playUi('confirm'); host.controlSetup.showTechniques(); return; }
    if (id === 'wheel') { host.playUi('confirm'); host.controlSetup.calibrateWheel(); return; }
    if (id === 'vehicle') {
      ctl.section = ctl.section === 'vehicle' ? 'driving' : 'vehicle';
      ctl.focus = firstFocus(draft().device, ctl.section);
      ctlNote('');
      host.playUi('change');
      built = null;
      render();
      return;
    }
    ctlLeave();
  }
  /** BACK / ESC: straight back to MODE SELECT, or first the question when something is not saved. */
  function ctlLeave(): void {
    if (ctl.leave >= 0) { ctl.leave = -1; host.playUi('cancel'); render(); return; }
    if (dirty()) { ctl.leave = 0; host.playUi('error'); render(); return; }
    host.playUi('cancel');
    goTo('mode', true);
  }
  function ctlLeaveChoice(index: number): void {
    const choice = LEAVE_CHOICES[index];
    ctl.leave = -1;
    if (choice === 'stay') { host.playUi('cancel'); render(); return; }
    if (choice === 'save') ctlSave(); else host.playUi('cancel');
    goTo('mode', true);
  }
  function ctlConfirm(): void {
    if (ctl.leave >= 0) { ctlLeaveChoice(ctl.leave); return; }
    const focus = ctl.focus;
    if (focus.zone === 'tabs') {
      ctlDevice(SETUP_DEVICES[focus.index]);
      ctl.focus = firstFocus(draft().device, ctl.section);
      render();
    } else if (focus.zone === 'buttons') ctlButton(focus.index);
    else void ctlCapture();
  }
  function ctlMove(edge: 'up' | 'down' | 'left' | 'right'): void {
    if (ctl.capturing) return;
    if (ctl.leave >= 0) {
      if (edge === 'left' || edge === 'right') { ctl.leave = (ctl.leave + (edge === 'left' ? -1 : 1) + LEAVE_CHOICES.length) % LEAVE_CHOICES.length; host.playUi('cursor'); render(); }
      return;
    }
    const before = ctl.focus;
    ctl.focus = moveFocus(before, edge, draft().device, ctl.section);
    // On the tabs ← → show the other device at once.
    if (before.zone === 'tabs' && ctl.focus.zone === 'tabs' && ctl.focus.index !== before.index) { ctlDevice(SETUP_DEVICES[ctl.focus.index]); return; }
    host.playUi('cursor');
    render();
  }
  /** Patches the screen: cursor, tabs, chips, note, SALVAR's unsaved mark, the question, the pad line. */
  function renderControls(): void {
    const current = draft();
    const focus = ctl.focus;
    for (const tab of qa('[data-ctl-tab]')) {
      const index = Number(tab.dataset.ctlTab);
      tab.classList.toggle('on', SETUP_DEVICES[index] === current.device);
      tab.classList.toggle('inuse', SETUP_DEVICES[index] === ctl.saved?.device);
      tab.classList.toggle('selected', focus.zone === 'tabs' && focus.index === index);
      tab.setAttribute('aria-selected', String(SETUP_DEVICES[index] === current.device));
    }
    const cards = cardsOf(current.device, ctl.section);
    for (const node of qa('.cab-ctl-card')) node.classList.toggle('selected', focus.zone === 'cards' && Number(node.dataset.ctlIndex) === focus.index);
    for (const chip of qa('[data-ctl-slot]')) {
      const index = Number(chip.dataset.ctlCard), slot = Number(chip.dataset.ctlSlot);
      const card = cards[index];
      if (!card?.action && !card?.vehicle) continue;
      const chipValue = (state: ControlDraft) => card.vehicle ? vehicleChip(state, card.vehicle, ctl.pad) : chipLabels(state, card.action!, ctl.pad)[slot];
      const label = chipValue(current);
      const text = label || '—';
      const bold = chip.firstElementChild as HTMLElement | null;
      const selected = focus.zone === 'cards' && focus.index === index && focus.slot === slot;
      const shown = selected && ctl.capturing ? (current.device === 'keyboard' ? 'KEY?' : 'BUTTON?') : text;
      if (bold && bold.textContent !== shown) bold.textContent = shown;
      chip.classList.toggle('empty', !label);
      chip.classList.toggle('selected', selected);
      chip.classList.toggle('waiting', selected && ctl.capturing);
      // A key not saved yet shows as changed.
      const saved = ctl.saved ? chipValue({ ...ctl.saved, device: current.device }) : label;
      chip.classList.toggle('changed', saved !== label);
    }
    // The fixed controls follow the pad plugged in (START or OPTIONS, A / B or ✕ / ○).
    for (const chip of qa('[data-ctl-fixed]')) {
      const fixed = cards[Number(chip.dataset.ctlFixed)]?.fixed;
      const text = fixed ? fixedLabels(fixed, ctl.pad)[Number(chip.dataset.ctlPart)] ?? '' : '';
      const bold = chip.firstElementChild as HTMLElement | null;
      if (bold && bold.textContent !== text) bold.textContent = text;
    }
    for (const button of qa('[data-ctl-button]')) {
      const index = Number(button.dataset.ctlButton);
      button.classList.toggle('selected', focus.zone === 'buttons' && focus.index === index);
      if (BUTTONS[index] === 'save') button.classList.toggle('dirty', dirty());
    }
    const note = q('[data-r="ctlNote"]');
    const noteText = ctl.note.text || (dirty() ? 'UNSAVED CHANGES · SELECT SAVE TO APPLY' : current.device === 'keyboard' ? 'SELECT A SLOT AND PRESS THE NEW KEY' : 'SELECT A SLOT AND PRESS THE NEW BUTTON');
    if (note) {
      if (note.textContent !== noteText) note.textContent = noteText;
      note.dataset.tone = ctl.note.text ? ctl.note.tone : dirty() ? 'warn' : '';
    }
    const modal = q<HTMLElement>('[data-r="ctlModal"]');
    if (modal) {
      modal.hidden = ctl.leave < 0;
      for (const button of qa('[data-ctl-leave]')) button.classList.toggle('selected', Number(button.dataset.ctlLeave) === ctl.leave);
    }
    q('.cab-ctl')?.classList.toggle('capturing', ctl.capturing);
    renderPadLine();
  }
  function renderPadLine(): void {
    const status = padStatus(ctl.pad);
    setText('ctlPadText', status.text);
    const line = q('[data-r="ctlPad"]');
    line?.classList.toggle('on', status.on);
    line?.setAttribute('title', padName(ctl.pad));
  }

  function renderVehicleButtons(): void {
    if (ctl.section !== 'vehicle' || draft().device !== 'gamepad' || !ctl.pad || ctl.note.text && ctl.capturing) return;
    const pressed = host.controlSetup.pressedPadButtons();
    if (!pressed.length) return;
    const profile = vehiclePadFor(vehicleDraft(), ctl.pad.raw ? ctl.pad.id : undefined);
    const action = pressed.includes(profile.modifier) && vehicleActionIds.find(id => {
      const button = profile.buttons[id];
      return button !== null && pressed.includes(button);
    });
    setText('ctlNote', `DETECTADO · ${pressed.map(button => vehicleButtonLabel(button, ctl.pad)).join(' + ')}${action ? ` · ${VEHICLE_ACTIONS[action].label}` : ''}`);
  }
  /** The chip that just took a key blinks once. */
  function flashChip(): void {
    const chip = q('.cab-ctl-chip.selected');
    chip?.classList.remove('cab-tick'); void chip?.offsetWidth; chip?.classList.add('cab-tick');
  }
  function flashSelectedNow(selector: string): void {
    const node = q(selector);
    node?.classList.remove('cab-decide'); void node?.offsetWidth; node?.classList.add('cab-decide');
  }
  /** Mouse: a chip takes the next key or button (a right click empties it), tabs switch device, buttons act. */
  function bindControls(): void {
    for (const tab of qa('[data-ctl-tab]')) {
      const index = Number(tab.dataset.ctlTab);
      tab.addEventListener('mouseenter', () => { if (!locked && !ctl.capturing && ctl.leave < 0) { ctl.focus = { zone: 'tabs', index }; render(); } });
      tab.addEventListener('click', () => { if (locked || ctl.leave >= 0) return; ctl.focus = { zone: 'tabs', index }; ctlDevice(SETUP_DEVICES[index]); render(); });
    }
    for (const chip of qa('[data-ctl-slot]')) {
      const focus: Focus = { zone: 'cards', index: Number(chip.dataset.ctlCard), slot: Number(chip.dataset.ctlSlot) };
      chip.addEventListener('mouseenter', () => { if (!locked && !ctl.capturing && ctl.leave < 0) { ctl.focus = focus; render(); } });
      chip.addEventListener('click', () => { if (locked || ctl.leave >= 0) return; ctl.focus = focus; void ctlCapture(); });
      chip.addEventListener('contextmenu', event => { event.preventDefault(); if (locked || ctl.leave >= 0 || ctl.capturing) return; ctl.focus = focus; ctlClear(); });
    }
    for (const button of qa('[data-ctl-button]')) {
      const index = Number(button.dataset.ctlButton);
      button.addEventListener('mouseenter', () => { if (!locked && !ctl.capturing && ctl.leave < 0) { ctl.focus = { zone: 'buttons', index }; render(); } });
      button.addEventListener('click', () => { if (locked || ctl.leave >= 0) return; ctl.focus = { zone: 'buttons', index }; ctlButton(index); });
    }
    for (const button of qa('[data-ctl-leave]')) {
      const index = Number(button.dataset.ctlLeave);
      button.addEventListener('mouseenter', () => { if (ctl.leave >= 0) { ctl.leave = index; render(); } });
      button.addEventListener('click', event => { event.stopPropagation(); if (ctl.leave >= 0) ctlLeaveChoice(index); });
    }
  }

  const BUILDERS: Record<MenuScreen, () => string> = { title: buildTitle, mode: buildSelection, arcade: buildSelection, track: buildTrack, car: buildCar, variant: buildVariant, paint: buildPaint, setup: buildSetup, options: buildOptions, controls: buildControls };

  const q = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector);
  const qa = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
  const setText = (key: string, value: string) => { const node = q(`[data-r="${key}"]`); if (node && node.textContent !== value) node.textContent = value; };
  const setHtml = (key: string, value: string) => { const node = q(`[data-r="${key}"]`); if (node && node.innerHTML !== value) node.innerHTML = value; };

  /** Whole-route strip on the course board: the stages in alternating tones, checkpoints, start and goal. */
  function build(): void {
    root.dataset.screen = screen;
    root.innerHTML = BUILDERS[screen]();
    built = screen;
    drawnMap = -1;
    if (screen === 'track') for (const button of qa('[data-track-step]')) {
      button.addEventListener('click', () => move(button.dataset.trackStep === '-1' ? 'left' : 'right'));
    }
    if (screen === 'controls') bindControls();
    if (screen === 'car') {
      q('.cab-strip')?.addEventListener('wheel', event => {
        event.preventDefault();
        const now = performance.now();
        if (now - wheelAt < 140) return;
        wheelAt = now;
        move(event.deltaY + event.deltaX > 0 ? 'right' : 'left');
      }, { passive: false });
      for (const card of qa('.cab-strip-card')) card.addEventListener('click', () => {
        const index = Number(card.dataset.car);
        if (locked) return;
        selectCar(index);
        confirm();
      });
      for (const button of qa('[data-strip]')) button.addEventListener('click', () => move(Number(button.dataset.strip) < 0 ? 'left' : 'right'));
    }
    if (screen === 'variant') {
      for (const button of qa('[data-variant-group]')) {
        button.addEventListener('focus', () => {
          cursor = Number(button.dataset.variantGroup);
          renderVariant();
        });
        button.addEventListener('click', () => {
          if (locked) return;
          cursor = Number(button.dataset.variantGroup);
          chooseVariant();
        });
      }
      for (const button of qa('[data-variant-choice]')) {
        button.addEventListener('focus', () => {
          variantChoice = Number(button.dataset.variantChoice);
          renderVariant();
        });
        button.addEventListener('click', () => {
          if (locked) return;
          variantChoice = Number(button.dataset.variantChoice);
          chooseVariant();
        });
      }
    }
    if (screen === 'paint') {
      for (const button of qa('[data-swatch]')) button.addEventListener('click', () => {
        if (locked) return;
        const index = Number(button.dataset.swatch);
        selectPaint(index);
      });
      q('[data-confirm-paint]')?.addEventListener('click', confirm);
    }
    if (onCockpit()) {
      // The wheel: drag it to turn (let go past a third of the lock and the selection moves that way), click a side of it
      // or an arrow to move once; a pedal click decides or goes back; over the card the mouse wheel moves and a click
      // decides.
      const turn = q('.cab-wheel-turn');
      turn?.addEventListener('pointerdown', event => {
        if (locked) return;
        const box = turn.getBoundingClientRect();
        wheelDrag = { x: event.clientX, radius: box.width / 2.2, steer: 0, moved: false };
        turn.setPointerCapture(event.pointerId);
      });
      turn?.addEventListener('pointermove', event => {
        if (!wheelDrag) return;
        const dx = event.clientX - wheelDrag.x;
        if (Math.abs(dx) > 6) wheelDrag.moved = true;
        wheelDrag.steer = Math.max(-1, Math.min(1, dx / wheelDrag.radius));
      });
      const release = (event: PointerEvent) => {
        if (!wheelDrag) return;
        const drag = wheelDrag;
        wheelDrag = null;
        if (locked) return;
        const box = turn!.getBoundingClientRect();
        const direction = drag.moved ? (Math.abs(drag.steer) > 0.33 ? Math.sign(drag.steer) : 0) : (event.clientX < box.left + box.width / 2 ? -1 : 1);
        if (direction) move(direction < 0 ? 'left' : 'right');
      };
      turn?.addEventListener('pointerup', release);
      turn?.addEventListener('pointercancel', () => { wheelDrag = null; });
      for (const arrow of qa('[data-wheel-step]')) arrow.addEventListener('click', () => move(Number(arrow.dataset.wheelStep) < 0 ? 'left' : 'right'));
      for (const pedal of qa('[data-pedal]')) pedal.addEventListener('click', () => {
        if (locked) return;
        pedal.classList.add('pressed');
        later(160, () => pedal.classList.remove('pressed'));
        if (pedal.dataset.pedal === 'accel') confirm(); else back();
      });
      // Scrolling over the cards turns the wheel.
      const stage = q('.cab-selection-deck') ?? q('.cab-drive-choices');
      stage?.addEventListener('wheel', event => {
        event.preventDefault();
        const now = performance.now();
        if (now - wheelAt < 140) return;
        wheelAt = now;
        move(event.deltaY + event.deltaX > 0 ? 'right' : 'left');
      }, { passive: false });
    }
    for (const card of qa('[data-selection-index]')) {
      card.addEventListener('click', () => {
        if (locked) return;
        cursor = Number(card.dataset.selectionIndex);
        render();
        confirm();
      });
    }
    if (screen === 'setup') {
      for (const button of qa('.cab-shift-choice')) {
        button.addEventListener('click', () => confirmTransmission(button.dataset.choice as Transmission));
      }
    }
    for (const node of qa('[data-i], [data-row]')) {
      const card = node.classList.contains('cab-cc');
 if (!card) node.addEventListener('mouseenter', () => { if (!locked) hover(node); });
      node.addEventListener('click', () => {
        if (locked) return;
        // A side card comes to the middle first; the middle one confirms.
        if (card && !node.classList.contains('selected')) { hover(node); return; }
        hover(node);
        confirm();
      });
    }
    q('[data-r="press"]')?.addEventListener('click', () => { if (!locked) confirm(); });
  }

  function hover(node: HTMLElement): void {
    if (node.dataset.row !== undefined) {
      const next = Number(node.dataset.row);
      if (next !== row) { row = next; host.playUi('cursor'); }
    } else if (node.dataset.i !== undefined) {
      const index = Number(node.dataset.i);
      if (screen === 'track' && index !== trackIndex) { trackIndex = index; host.playUi('cursor'); }
     if (screen === 'mode' && index !== cursor) { host.playUi('cursor'); turnWheel(Math.sign(Number(node.dataset.slot ?? index - cursor)) || 1); }
      cursor = index;
    }
    render();
  }

  /** Re-triggers the short flash of a selector that has just moved onto a new item. */
  function flashSelected(selector: string): void {
    const node = q(selector);
    if (!node || node.dataset.flashed === '1') return;
    qa('[data-flashed="1"]').forEach(other => { other.dataset.flashed = ''; other.classList.remove('cab-arrive'); });
    node.dataset.flashed = '1';
    node.classList.remove('cab-arrive'); void node.offsetWidth; node.classList.add('cab-arrive');
  }

  function render(): void {
    if (built !== screen) build();
    if (screen === 'title') {
      const press = q('[data-r="press"]');
      if (press) {
        const text = pressText();
        if (press.textContent !== text) press.textContent = text;
        press.classList.toggle('wait', !ready);
      }
      q<HTMLElement>('[data-r="loadbar"] i')?.style.setProperty('--p', String(ready ? 1 : progress / 100));
      q('[data-r="loadbar"]')?.classList.toggle('done', ready);
    } else if (screen === 'mode' || screen === 'arcade') {
      layoutSelection();
    } else if (screen === 'track') {
      layoutRing('.cab-track', trackIndex);
      for (const image of qa('.cab-track:not(.far) img[data-shot]:not([src])') as unknown as HTMLImageElement[]) image.src = image.dataset.shot!;
      flashSelected('.cab-track.selected');
      const circuit = circuitChoices()[trackIndex];
      const facts = circuitFacts(circuit);
      setText('trackTag', circuit.tag);
      setText('trackIndex', `${String(trackIndex + 1).padStart(2, '0')} / ${String(circuitChoices().length).padStart(2, '0')}`);
      setText('trackName', circuit.name);
      setText('trackPlace', circuit.place);
      setText('trackText', circuit.text);
      setHtml('trackFacts', `<div><dt>${circuit.lapLength ? 'LAP LENGTH' : 'DISTANCE'}</dt><dd>${km(circuit.lapLength ?? circuit.profile.length)} KM</dd></div>${host.gameType.get() === 'challenge' ? `<div><dt>SECTORS</dt><dd>${circuit.stages.length}</dd></div>` : ''}
        <div><dt>ROAD</dt><dd>${facts.lanes} LANES · ${(circuit.profile.roadHalfWidth * 2).toFixed(0)} M</dd></div>
        ${circuit.streetLevel !== undefined ? `<div><dt>DEPTH</dt><dd>UP TO ${facts.deep} M BELOW STREET LEVEL</dd></div>`
          : circuit.seaLevel === undefined ? `<div><dt>ELEVATION CHANGE</dt><dd>${facts.drop} M${circuit.profile.gradeShare && !circuit.track().lapLength ? ' · DOWNHILL' : ''}</dd></div>`
          : `<div><dt>ELEVATION</dt><dd>UP TO ${facts.top} M ABOVE SEA LEVEL</dd></div>`}
        ${circuit.lapLength ? '<div><dt>VOLTAS</dt><dd>03</dd></div>' : ''}`);
      if (drawnMap !== trackIndex) {
        const map = q('[data-r="mapFigure"]')!;
        map.setAttribute('aria-label', `Mapa de ${circuit.name} com o sentido da corrida`);
        drawCircuitMap(circuit, map.querySelector('canvas')!, map.querySelector('svg')!, q<SVGPathElement>('[data-r="trackElevation"]')!, host.gameType.get() === 'challenge');
        drawnMap = trackIndex;
      }
    } else if (screen === 'car') {
      renderGarage();
      flashSelected('.cab-strip-card.selected');
    } else if (screen === 'variant') {
      renderVariant();
    } else if (screen === 'paint') {
      renderPaint();
    } else if (screen === 'setup') {
      qa('[data-row]').forEach(item => item.classList.toggle('selected', Number(item.dataset.row) === row));
      const choice = transmissionChoice;
      qa('[data-choice]').forEach(button => {
        const selected = button.dataset.choice === choice;
        button.classList.toggle('on', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      flashSelected('.cab-setup-body .selected');
    } else if (screen === 'controls') {
      renderControls();
    } else if (screen === 'options') {
      qa('.cab-row').forEach(item => item.classList.toggle('selected', Number(item.dataset.row) === row));
      const rows = groupRows();
      qa('[data-opt]').forEach(node => { const option = rows[Number(node.dataset.opt)]; const value = option ? option.options()[option.index()] ?? '' : ''; if (node.textContent !== value) node.textContent = value; });
      flashSelected('.cab-row.selected');
    }
    if (onCockpit()) { setText('accelKey', pedalKey('accel')); setText('brakeKey', pedalKey('brake')); }
    renderBackdrop();
    updateKeys();
    renderTimer();
  }

  /**
   * R317: the SELECT TIME clock of the highway racing cabinets (original drawing): over the black glass and the chrome
   * ring, a red arc that empties with the time left and a light that runs round the ring once a second; the digits, and
   * behind them the previous number that each second leaves as an afterimage.
   */
  function timerHtml(): string {
    timerLeft = '';
    return `<div class="cab-timer" data-r="timer" role="timer" aria-label="Selection time" style="--left:1">
          <i class="cab-timer-arc" aria-hidden="true"></i><i class="cab-timer-spark" aria-hidden="true"></i>
          <span class="cab-timer-num"><b class="cab-timer-ghost" data-r="timeGhost" aria-hidden="true"></b><b data-r="time">${Math.ceil(timer)}</b></span>
        </div>`;
  }

  /**
   * The clock each frame: the arc, and on each new second the count animation (the new number punches in, the old one
   * flies off as an afterimage, the light restarts its lap). The last ten seconds hurry (bigger punch, the ring flashes),
   * the last five are red, the last three shake.
   */
  function renderTimer(): void {
    const total = SELECT_TIME[screen];
    if (total === undefined) return;
    const clock = q('[data-r="timer"]');
    if (!clock) return;
    const left = Math.max(0, Math.min(1, timer / total)).toFixed(3);
    if (left !== timerLeft) { timerLeft = left; clock.style.setProperty('--left', left); }
    const time = q('[data-r="time"]');
    const shown = String(Math.max(0, Math.ceil(timer)));
    if (time && time.textContent !== shown) {
      const ghost = q('[data-r="timeGhost"]');
      if (ghost) ghost.textContent = time.textContent;
      time.textContent = shown;
      clock.classList.remove('tick'); void clock.offsetWidth; clock.classList.add('tick');
    }
    clock.classList.toggle('hurry', timer <= 10);
    clock.classList.toggle('low', timer <= 5);
    clock.classList.toggle('last', timer <= 3);
  }

  /** Runs the screen change behind the shutter: the panels close, the new screen is built, they open again. */
  function transition(apply: () => void, back = false): void {
    locked = true;
    host.playUi('wipe');
    shutter.className = `cab-shutter${back ? ' back' : ''} closing`;
    later(MENU_FX.close, () => {
      apply();
      locked = false;
      shutter.className = `cab-shutter${back ? ' back' : ''} opening`;
      later(MENU_FX.open, () => { shutter.className = 'cab-shutter'; });
    });
  }

  /** The decide flash on the chosen item, then `after` (usually a screen change). */
  function decide(selector: string, after: () => void): void {
    locked = true;
    const node = q(selector);
    node?.classList.remove('cab-decide'); void node?.offsetWidth; node?.classList.add('cab-decide');
    later(MENU_FX.decide, () => { locked = false; after(); });
  }

  function enter(next: MenuScreen, back = false): void {
    if (inShowroom() && next !== 'car' && next !== 'variant' && next !== 'paint') host.setView({ shot: 'title' });
    screen = next;
    built = null;
    cursor = 0;
    row = 0;
    variantOpen = false;
    if (next === 'setup') transmissionChoice = host.getTransmission();
    optionsGroup = -1;
    if (next === 'paint') {
      const car = currentCar();
      cursor = Math.max(0, garagePaintChoices(car).findIndex(choice => (choice?.color ?? null) === host.getPaint(car.id)));
    }
    if (next === 'track' && !back) {
      const choices = circuitChoices();
      const current = choices.findIndex(circuit => circuit.id === host.getCircuit());
      trackIndex = Math.max(0, current);
    }
    if (next === 'arcade') cursor = Math.max(0, GAMES.findIndex(game => game.id === host.gameType.get()));
    if (onCockpit()) {
      // The wheel comes up still, on its centre (R333: no shake as it appears); the pedals wait to be let go.
      Object.assign(wheel, createWheel());
      wheelDrag = null;
      wheelShown = spinShown = ledShown = '';
    }
    if (next === 'controls') openControls();
    else { host.controlSetup.cancelCapture(); ctl.draft = ctl.saved = null; }
    timer = SELECT_TIME[next] ?? 0;
    render();
    if (next === 'setup') host.prepare();
  }

  function goTo(next: MenuScreen, back = false): void {
    if ((screen === 'car' || customizing()) && (next === 'car' || next === 'variant' || next === 'paint')) {
      locked = false;
      enter(next, back);
      return;
    }
    transition(() => enter(next, back), back);
  }

  function startRace(): void {
    host.setTransmission(transmissionChoice);
    host.start(circuitChoices()[trackIndex].id);
  }

  function selectTransmission(next: Transmission): void {
    if (transmissionChoice === next) return;
    transmissionChoice = next;
    turnWheel(next === 'auto' ? -1 : 1);
    host.playUi('change');
    render();
  }

  function confirmTransmission(next: Transmission): void {
    if (locked) return;
    selectTransmission(next);
    host.playUi('confirm');
    decide('.cab-shift-choice.on', startRace);
  }

  function confirm(): void {
    if (locked) return;
    switch (screen) {
      case 'title':
        if (!ready) { host.playUi('error'); return; }
        host.playUi('confirm');
        decide('.cab-press', () => goTo('mode'));
        return;
      case 'mode': {
        const mode = MODES[cursor].id;
        host.playUi('confirm');
        if (mode === 'credits') { host.showCredits(); return; }
        if (mode === 'garage') { decide('.cab-selection-card.selected', host.openGarage); return; }
        decide('.cab-selection-card.selected', () => goTo(mode === 'arcade' ? 'arcade' : mode === 'controls' ? 'controls' : 'options'));
        return;
      }
      case 'arcade': {
        const game = GAMES[cursor];
        if (isDuelGame(game.id) && !host.battleAvailable()) { host.playUi('error'); return; }
        host.playUi('confirm');
        host.gameType.set(game.id);
        decide('.cab-selection-card.selected', () => goTo(nextArcadeStep()));
        return;
      }
      case 'track':
        host.playUi('confirm');
        decide('.cab-track.selected', () => goTo(nextArcadeStep()));
        return;
      case 'car': host.playUi('confirm'); host.playRev(host.getCar()); decide('.cab-strip-card.selected', () => void confirmCar()); return;
      case 'variant': chooseVariant(); return;
      case 'paint': host.playUi('confirm'); decide('.cab-swatch.selected', confirmPaint); return;
      case 'setup':
        confirmTransmission(transmissionChoice); return;
      case 'controls': ctlConfirm(); return;
      case 'options':
        // BACK: up one level (group → groups → MODE SELECT). A group opens with ENTER; a setting changes.
        if (row === optionCount()) { host.playUi('cancel'); if (optionsGroup >= 0) openOptionsGroup(-1); else goTo('mode', true); return; }
        if (optionsGroup < 0) { host.playUi('confirm'); decide('.cab-row.selected', () => openOptionsGroup(row)); return; }
        change(1); return;
    }
  }

  function back(): void {
    if (locked) return;
    // ESC inside an OPTIONS group goes back to the list of groups, not to MODE SELECT (R301).
    if (screen === 'options' && optionsGroup >= 0) { host.playUi('cancel'); openOptionsGroup(-1); return; }
    if (screen === 'variant' && variantOpen) { closeVariant(); return; }
    // CONTROLS (R336): asks first when something is not saved.
    if (screen === 'controls') { if (!ctl.capturing) ctlLeave(); return; }
    const steps = arcadeSteps();
    const target = screen === 'mode' ? 'title' : screen === 'options' ? 'mode'
      : steps[steps.indexOf(screen) - 1];
    if (!target) return;
    host.playUi('cancel');
    goTo(target, true);
  }

  function change(direction: number): void {
    if (screen === 'options' && row < groupRows().length) {
      const option = groupRows()[row];
      const count = option.options().length;
      option.choose((option.index() + direction + count) % count);
      host.playUi('change');
      const value = q(`[data-opt="${row}"]`);
      value?.classList.remove('cab-tick'); void value?.offsetWidth; value?.classList.add('cab-tick');
    }
    render();
  }

  function move(edge: 'up' | 'down' | 'left' | 'right'): void {
    if (locked) return;
    const vertical = edge === 'up' || edge === 'down';
    const step = edge === 'up' || edge === 'left' ? -1 : 1;
    if (screen === 'title') return;
    if (screen === 'mode' || screen === 'arcade') {
      const count = screen === 'mode' ? MODES.length : GAMES.length;
      cursor = (cursor + step + count) % count;
    } else if (screen === 'track') {
      const count = circuitChoices().length;
      trackIndex = (trackIndex + step + count) % count;
    } else if (screen === 'controls') {
      ctlMove(edge);
      return;
    } else if (screen === 'car') {
      if (!vertical) selectCar(garageIndex() + step);
      return;
    } else if (screen === 'variant') {
      const groups = variantGroups();
      if (variantOpen) {
        const count = groups[cursor].choices.length + 1;
        variantChoice = (variantChoice + step + count) % count;
      } else {
        const count = groups.length + 2;
        cursor = (cursor + step + count) % count;
      }
      host.playUi('cursor');
      render();
      focusVariant();
      return;
    } else if (screen === 'paint') {
      if (!vertical) selectPaint(cursor + step);
      return;
    } else if (screen === 'setup') {
      if (!vertical) selectTransmission(step < 0 ? 'auto' : 'manual');
      return;
    } else if (screen === 'options') {
      const rows = optionCount() + 1;
      if (vertical) row = (row + step + rows) % rows;
      else { change(step); return; }
    } else return;
    host.playUi('cursor');
    render();
  }

  /** SELECT TIME ran out: the cabinet takes the current choice. */
  function timeUp(): void {
    host.playUi('confirm');
    switch (screen) {
      case 'mode': goTo('arcade'); return;
      case 'arcade': {
        const game = GAMES[cursor];
        host.gameType.set(isDuelGame(game.id) && !host.battleAvailable() ? 'challenge' : game.id);
        goTo(nextArcadeStep());
        return;
      }
      case 'track': goTo(nextArcadeStep()); return;
      case 'car': host.playRev(host.getCar()); void confirmCar(); return;
      case 'variant': goTo(nextArcadeStep()); return;
      case 'paint': confirmPaint(); return;
      case 'setup':
        locked = false;
        startRace();
        return;
    }
  }

  // Typing the name directly on the keyboard (letters would otherwise also move the cursor).
  // R320: the car strip's slot follows the screen's shape.
  window.addEventListener('resize', () => { if (screen === 'car' && built === 'car') renderGarage(); });
  window.addEventListener('keydown', event => {
    if (screen === 'controls' && !locked && !root.classList.contains('hidden') && !ctl.capturing && ctl.leave < 0) {
      if (event.code === 'Tab') {
        event.preventDefault();
        if (!event.repeat) ctlButton(BUTTONS.indexOf('vehicle'));
        return;
      }
      if (event.code === 'Delete' && !event.repeat) { ctlClear(); return; }
    }
  });

  return {
    get screen() { return screen; },
    get vehiclePadPreview() {
      if (screen === 'controls' && ctl.section === 'vehicle' && !ctl.capturing && ctl.leave < 0 && !root.classList.contains('hidden') && draft().device === 'gamepad') return vehicleDraft();
      return undefined;
    },
    coversScene: () => !inShowroom() && built === screen && !root.classList.contains('hidden'),
    open(next = 'title', selectedMode) {
      root.classList.remove('hidden');
      timeouts.forEach(clearTimeout);
      timeouts.clear();
      locked = false;
      enter(next);
      if (next === 'mode' && selectedMode) {
        cursor = MODES.findIndex(mode => mode.id === selectedMode);
        render();
        q('.cab-selection-card.selected')?.focus({ preventScroll: true });
      }
      // Coming back from a race: the shutter opens on the menu.
      shutter.className = 'cab-shutter opening';
      later(MENU_FX.open, () => { shutter.className = 'cab-shutter'; });
    },
    rehearse(next, part) {
      if (part === 'enter') { this.open(next); return; }
      // The clock beats once a second, and hurries at the end: both are seen here without waiting for them.
      timer = part === 'move' ? timer - 1 : 3;
      renderTimer();
      if (part === 'move') {
        // Moving on the paint screen is choosing. On the car screen too, but the game holds the player's own (main.ts).
        if (screen !== 'paint') move('right');
        return;
      }
      if (screen === 'car') move('left');
      // The flash on the choice, then the shutter: except between the car screens, which have none.
      decide(DECIDED[screen] ?? '.selected', () => { if (!inShowroom()) transition(() => undefined); });
    },
    hide() {
      if (inShowroom()) host.setView({ shot: 'title' });
      host.controlSetup.cancelCapture();
      root.classList.add('hidden');
      timeouts.forEach(clearTimeout);
      timeouts.clear();
      locked = false;
      shutter.className = 'cab-shutter';
    },
    handle(edge) {
      if (locked || (screen === 'controls' && ctl.capturing)) return;
      if (edge === 'confirm' || edge === 'start') confirm();
      else if (edge === 'back') back();
      else if (edge === 'prevTab' || edge === 'nextTab') {
        const step = edge === 'prevTab' ? -1 : 1;
        if (screen === 'car') selectCar(garageIndex() + step);
        else if (screen === 'controls') { if (!ctl.capturing && ctl.leave < 0) ctlDevice(SETUP_DEVICES[(SETUP_DEVICES.indexOf(draft().device) + step + SETUP_DEVICES.length) % SETUP_DEVICES.length]); }
      }
      else move(edge);
    },
    update(dt) {
      if (root.classList.contains('hidden')) return;
      // The 2D highway runs while the models load, until the title's print has loaded over it (R341).
      if (screen === 'title' && !titlePhotoShown()) drawScene(Math.min(dt, 0.05));
      if (host.padStyle() !== keysStyle) { keysStyle = host.padStyle(); updateKeys(); if (screen === 'car') renderGarage(); if (screen === 'title' || onCockpit()) render(); }
      if (onCockpit()) stepCockpit(dt);
      if (inShowroom()) stepLoading();
      if (screen === 'controls') {
        renderVehicleButtons();
        // The pad line follows a pad plugged in or out (and the chips its glyphs).
        ctl.padTime -= dt;
        if (ctl.padTime <= 0) {
          ctl.padTime = 0.5;
          const pad = host.controlSetup.connectedPad();
          const seen = pad ? `${pad.kind}:${pad.id}` : '';
          if (seen !== ctl.padSeen) { ctl.padSeen = seen; ctl.pad = pad; render(); }
        }
      }

      const total = SELECT_TIME[screen];
      // Pause while editing a variant, reading help, or changing screens.
      if (total !== undefined && !locked && !variantOpen && !document.querySelector('dialog[open]')) {
        const before = Math.ceil(timer);
        timer -= dt;
        renderTimer();
        // R317: a beep each second of the last ten, higher in the last three.
        if (Math.ceil(timer) !== before && timer > 0 && timer <= 10) host.playUi(timer <= 3 ? 'count-last' : 'count');
        if (timer <= 0) { q('[data-r="timer"]')?.classList.add('out'); timer = total; locked = true; timeUp(); }
      }
    },
    setLoading(value, isReady, isFailed = false) {
      progress = value;
      ready = isReady;
      failed = isFailed;
      root.classList.toggle('cab-ready', isReady);
      if (screen === 'title') render();
    },
    // Settings changed from the pause menu during a race must not touch the hidden menu (or the garage camera).
    refresh() { if (!root.classList.contains('hidden')) render(); },
  };
}
