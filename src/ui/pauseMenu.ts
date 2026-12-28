import { CIRCUIT } from '../circuits';
import { ACTIONS, KEYBOARD_PRESETS, DEFAULT_BINDINGS, DEFAULT_PAD_BINDINGS, keyLabel, mergeBindings, padButtonPair, type Action, type Bindings, type InputController, type PadAction, type PadBindings } from '../input';
import { METER_TYPES, METER_TYPE_LABELS, type MeterType } from './meters';
import { groupLevel, groupVolumes, type SoundGroup, type Volumes } from '../audio/mixer';
import { GROUP_OPTIONS, OPTION_GROUPS, OPTION_TEXT, PAUSE_TEXT, menuIconHtml, type MenuIcon, type OptionGroup, type OptionKey } from './menuOptions';
import { HUD_PARTS, type createHudPreferences } from './hudPreferences';
import { PERF_CORNERS, PERF_LEVELS } from './perfOverlay';
import { HANDICAP_SLIDERS, handicapBounds, handicapSliderValue, type HandicapSlider, type HandicapTuning } from '../battle/handicap';
import { VEHICLE_ACTIONS, vehicleActionIds, type VehicleAction } from '../content/vehicleSetup';
import { editVehicleKey, normalizeVehicleControls, validVehicleKey, type VehicleControls } from '../vehicleControls';

export type MenuEdge = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'prevTab' | 'nextTab';
export type UiSound = 'cursor' | 'confirm' | 'cancel' | 'change' | 'error';

interface Setting<T> { get(): T; set(value: T): void }

/** The race on the pause screen (R331): its title, a line under it and its data so far. */
export interface PauseInfo {
  title: string;
  subtitle: string;
  rows: { label: string; value: string }[];
}

export interface PauseMenuHost {
  confirmKey?(): string;
  backKey?(): string;
  resume(): void;
  restart(): void;
  photo(): void;
  garage(): void;
  /** The race on show behind the buttons (R331). */
  info?(): PauseInfo;
  camera: Setting<number> & { labels: string[] };
  cinematic: Setting<boolean>;
  battleBoost: Setting<boolean>;
  debugBoost: Setting<boolean>;
  handicap: { tuning: HandicapTuning; set(field: HandicapSlider, value: number): void; reset(): void };
  /** Camera roll in corners (index into labels: off, light, strong). */
  cameraRoll: Setting<number> & { labels: string[] };
  /** Controller vibration (index into labels: off, weak, medium, strong). */
  rumble: Setting<number> & { labels: string[] };
  /** The stylish rank (D → SSS) on the race HUD: hidden by default to keep the screen clean (R183). */
  styleRank: Setting<boolean>;
  hud: ReturnType<typeof createHudPreferences>;
  /** The car's own meter or the racing meter (R200). */
  meter: Setting<MeterType>;
  sound: Setting<boolean>;
  music: Setting<boolean>;
  volumes: { get(): Volumes; set(volumes: Partial<Volumes>): void };
  fullscreen: { get(): boolean; toggle(): Promise<void> };
  /** R344: OPTIONS › DEVELOPER: the performance overlay's level (index into PERF_LEVELS) and corner (PERF_CORNERS). */
  perf: { level: Setting<number>; corner: Setting<number> };
  controls: InputController;
  saveBindings(bindings: Bindings): void;
  savePadBindings(bindings: PadBindings): void;
  saveVehicleBindings(bindings: VehicleControls): void;
  playUi?(sound: UiSound): void;
}

/** The four buttons, then one tab per OPTIONS group. */
type PauseTab = OptionGroup | 'hud';
type Page = 'main' | PauseTab | 'vehicle';
const groups = [...OPTION_GROUPS.map(group => group.id === 'developer' ? { ...group, label: 'DEBUG MODE' } : group),
  { id: 'hud' as const, ...PAUSE_TEXT.hud }];
const PARENT: Record<Page, Page | null> = { main: null, game: 'main', camera: 'main', controller: 'main', vehicle: 'controller', sound: 'main', display: 'main', developer: 'main', hud: 'main' };
const TABS: PauseTab[] = groups.map(group => group.id);
const DUEL_HUD = new Set(['duel', 'position', 'laps', 'gap', 'marker', 'battle-calls']);
const ROAD_EFFECTS_HUD = new Set(['corner', 'comic']);
const DRAG_HUD_PREVIEWS = new Set(['rpm', 'gear', 'shift', 'speed', 'map', 'route', 'position', 'time', 'gap', 'laps', 'marker']);

interface BaseItem { id: string; label: string; hint: string; icon: MenuIcon }
type Item =
  | BaseItem & { kind: 'action'; run: () => void | Promise<void> }
  | BaseItem & { kind: 'choice'; options: () => string[]; index: () => number; choose: (index: number) => void | Promise<void> }
  | BaseItem & { kind: 'slider'; field: HandicapSlider }
  | BaseItem & { kind: 'bind'; action: Action }
  | BaseItem & { kind: 'vehiclebind'; action: VehicleAction }
  | BaseItem & { kind: 'padbind'; action: PadAction }
  | BaseItem & { kind: 'page'; page: Page };

const ACTION_LABELS: Record<Action, [string, MenuIcon]> = {
  steerLeft: ['STEER LEFT', 'steerLeft'],
  steerRight: ['STEER RIGHT', 'steerRight'],
  throttle: ['THROTTLE', 'throttle'],
  brake: ['BRAKE · TAP TO DRIFT', 'brake'],
  shiftDown: ['SHIFT DOWN', 'shiftDown'],
  shiftUp: ['SHIFT UP', 'shiftUp'],
  camera: ['CHANGE CAMERA', 'cameraKey'],
  pause: ['PAUSE', 'resume'],
  driftTap: ['DRIFT SHORTCUT', 'driftTap'],
  twoWheel: ['TWO WHEELS (HOLD + STEER)', 'twoWheel'],
  rearView: ['LOOK BACK (HOLD)', 'rearView'],
};
const PAD_HINT = ' Press ENTER or A, then the new button. Press START or ESC to cancel.';

const PRESETS: { label: string; bindings: Bindings }[] = [
  { label: 'ARROWS + WASD', bindings: DEFAULT_BINDINGS },
  { label: 'ARROWS · ARCADE', bindings: KEYBOARD_PRESETS.arcade },
  { label: 'WASD', bindings: KEYBOARD_PRESETS.wasd },
];

const sameBindings = (a: Bindings, b: Bindings) => ACTIONS.every(action => a[action].join() === b[action].join());
const onOff = (value: boolean) => value ? 1 : 0;
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export interface PauseMenu {
  readonly element: HTMLElement;
  /** True while waiting for a key to rebind: the caller must not treat keys as game/menu shortcuts. */
  readonly busy: boolean;
  open(): void;
  /** Applies a menu edge; `back` on the four buttons resumes the race. */
  handle(edge: MenuEdge): void;
  refresh(): void;
}

export function createPauseMenu(root: HTMLElement, host: PauseMenuHost): PauseMenu {
  let page: Page = 'main';
  let cursor = 0;
  /** The card whose choices are open (an index into the tab's cards), or -1. */
  let detail = -1;
  let busy = false;
  let rebinding: Action | VehicleAction | null = null;
  let padRebinding: PadAction | null = null;
  let vehicleBindError = '';
  const remembered: Record<Page, number> = { main: 0, game: 0, camera: 0, controller: 0, vehicle: 0, sound: 0, display: 0, developer: 0, hud: 0 };
  let lastTab: OptionGroup = 'game';
  const BAR_STEPS = 10;
  const bars = Array.from({ length: BAR_STEPS + 1 }, (_, level) => `${level * 10}%`);
  /** One channel of the SOUND group (R265): music, cars or effects. Raising the music turns the radio on. */
  const volumeItem = (group: SoundGroup, text: typeof OPTION_TEXT[OptionKey]): Item => ({
    kind: 'choice', id: `volume-${group}`, ...text, options: () => bars,
    index: () => Math.round(groupLevel(host.volumes.get(), group) * BAR_STEPS),
    choose: index => {
      host.volumes.set(groupVolumes(group, index / BAR_STEPS));
      if (group === 'music' && index > 0 && !host.music.get()) host.music.set(true);
    },
  });
  const sound = (kind: UiSound) => host.playUi?.(kind);

  const choice = (id: string, key: OptionKey, options: () => string[], index: () => number, choose: (index: number) => void | Promise<void>): Item =>
    ({ kind: 'choice', id, ...OPTION_TEXT[key], options, index, choose });
  /** The settings shared with the front-end's OPTIONS (same names, captions and icons, menuOptions.ts). */
  const shared: Record<OptionKey, Item> = {
    styleRank: choice('style-rank', 'styleRank', () => ['HIDDEN', 'VISIBLE'], () => onOff(host.styleRank.get()), index => host.styleRank.set(index === 1)),
    meter: choice('meter', 'meter', () => METER_TYPES.map(type => METER_TYPE_LABELS[type]), () => Math.max(0, METER_TYPES.indexOf(host.meter.get())), index => host.meter.set(METER_TYPES[index])),
    battleBoost: choice('battle-boost', 'battleBoost', () => ['OFF', 'ON'], () => onOff(host.battleBoost.get()), index => host.battleBoost.set(index === 1)),
    carCamera: choice('camera', 'carCamera', () => host.camera.labels, () => host.camera.get(), index => host.camera.set(index)),
    cinematic: choice('cinematic', 'cinematic', () => ['OFF', 'CINEMATIC'], () => onOff(host.cinematic.get()), index => host.cinematic.set(index === 1)),
    cameraRoll: choice('camera-roll', 'cameraRoll', () => host.cameraRoll.labels, () => host.cameraRoll.get(), index => host.cameraRoll.set(index)),
    // The pause rebinds the gamepad gears by pressing the new button ("PRESS A BUTTON").
    padShiftUp: { kind: 'padbind', id: 'pad-shiftUp', action: 'shiftUp', ...OPTION_TEXT.padShiftUp, hint: OPTION_TEXT.padShiftUp.hint + PAD_HINT },
    padShiftDown: { kind: 'padbind', id: 'pad-shiftDown', action: 'shiftDown', ...OPTION_TEXT.padShiftDown, hint: OPTION_TEXT.padShiftDown.hint + PAD_HINT },
    rumble: choice('rumble', 'rumble', () => host.rumble.labels, () => host.rumble.get(), index => host.rumble.set(index)),
    sound: choice('sound', 'sound', () => ['OFF', 'ON'], () => onOff(host.sound.get()), index => host.sound.set(index === 1)),
    radio: choice('radio', 'radio', () => ['OFF', 'ON'], () => onOff(host.music.get()), index => host.music.set(index === 1)),
    music: volumeItem('music', OPTION_TEXT.music),
    cars: volumeItem('cars', OPTION_TEXT.cars),
    effects: volumeItem('effects', OPTION_TEXT.effects),
    // R335: three qualities, lightest first (LEVE, ALTA, ULTRA).
    fullscreen: choice('fullscreen', 'fullscreen', () => ['NO', 'YES'], () => onOff(host.fullscreen.get()), () => host.fullscreen.toggle()),
    // R344: the performance overlay (off, FPS, FPS + MS, COMPLETO) and its corner.
    perfOverlay: choice('perf-overlay', 'perfOverlay', () => [...PERF_LEVELS], () => host.perf.level.get(), index => host.perf.level.set(index)),
    perfCorner: choice('perf-corner', 'perfCorner', () => [...PERF_CORNERS], () => host.perf.corner.get(), index => host.perf.corner.set(index)),
  };
  /** Keyboard cards of the pause's CONTROLLER tab: the preset and one card per action. */
  const keyboard: Item[] = [
    {
      kind: 'choice', id: 'preset', label: 'KEYBOARD PRESET', icon: 'preset', hint: 'Use either the arrow keys or WASD.',
      options: () => {
        const labels = PRESETS.map(preset => preset.label);
        return presetIndex() < 0 ? [...labels, 'CUSTOM'] : labels;
      },
      index: () => { const index = presetIndex(); return index < 0 ? PRESETS.length : index; },
      choose: index => {
        const preset = PRESETS[index % PRESETS.length];
        host.controls.setBindings(preset.bindings);
        host.saveBindings(host.controls.bindings);
        host.saveVehicleBindings(host.controls.vehicleBindings);
      },
    },
    ...(['throttle', 'brake', 'steerLeft', 'steerRight', 'shiftDown', 'shiftUp', 'camera', 'rearView', 'driftTap', 'twoWheel'] as Action[]).map((action): Item => ({
      kind: 'bind', id: `bind-${action}`, action, label: ACTION_LABELS[action][0], icon: ACTION_LABELS[action][1],
      hint: 'Press ENTER, then the new key. ESC cancels. The key is unbound from any other action.',
    })),
  ];
  const defaults: Item = {
    kind: 'action', id: 'defaults', label: 'RESTORE DEFAULTS', icon: 'defaults', hint: 'Restore the default keyboard and controller bindings.',
    run: () => {
      host.controls.setBindings(DEFAULT_BINDINGS); host.saveBindings(host.controls.bindings);
      host.controls.setPadBindings(DEFAULT_PAD_BINDINGS); host.savePadBindings(host.controls.padBindings);
      host.saveVehicleBindings(host.controls.vehicleBindings);
    },
  };
  const groupItems = (group: OptionGroup): Item[] => GROUP_OPTIONS[group].map(key => shared[key]);

  const pages: Record<Page, Item[]> = {
    main: [
      { kind: 'action', id: 'resume', ...PAUSE_TEXT.resume, run: () => host.resume() },
      { kind: 'action', id: 'restart', ...PAUSE_TEXT.restart, run: () => host.restart() },
      { kind: 'page', id: 'options', ...PAUSE_TEXT.options, page: 'game' },
      { kind: 'page', id: 'hud', ...PAUSE_TEXT.hud, page: 'hud' },
      { kind: 'action', id: 'photo', ...PAUSE_TEXT.photo, run: () => host.photo() },
      { kind: 'action', id: 'garage', ...PAUSE_TEXT.quit, run: () => host.garage() },
    ],
    game: groupItems('game'),
    camera: groupItems('camera'),
    controller: [
      { kind: 'page', id: 'vehicle-actions', page: 'vehicle', label: 'Ações do carro', icon: 'preset',
        hint: 'Atalhos do teclado para portas, capô, vidros, faróis e outras peças.' },
      ...keyboard, ...groupItems('controller'), defaults,
    ],
    vehicle: [
      ...vehicleActionIds.map((action): Item => ({ kind: 'vehiclebind', id: `vehicle-${action}`, action,
        label: VEHICLE_ACTIONS[action].label, icon: 'preset', hint: '' })),
      { kind: 'action', id: 'vehicle-defaults', label: 'Restaurar atalhos', icon: 'defaults', hint: '',
        run: () => {
          const keys = normalizeVehicleControls(undefined, Object.values(host.controls.bindings).flat()).keys;
          host.controls.setVehicleBindings({ ...host.controls.vehicleBindings, keys });
          host.saveVehicleBindings(host.controls.vehicleBindings);
        } },
    ],
    sound: groupItems('sound'),
    display: groupItems('display'),
    hud: [...HUD_PARTS.map(([id, label]): Item => ({
      kind: 'choice', id: 'hud-' + id, label: label.toUpperCase(), icon: 'display',
      hint: id === 'drift'
        ? 'Drift calls, chain, angle, skill feed and banked points. Turning this on turns off curve warnings.'
        : id === 'corner'
          ? 'Upcoming bends, junctions and hazards. Turning this on turns off the drift box.'
          : 'Show or hide ' + label.toLowerCase() + ' during a race.',
      options: () => ['OFF', 'ON'],
      index: () => onOff(host.hud.get(id)), choose: index => host.hud.set(id, index === 1),
    })), choice('style-rank', 'styleRank', () => ['OFF', 'ON'], () => onOff(host.styleRank.get()), index => host.styleRank.set(index === 1))],
    developer: [
      { kind: 'choice', id: 'debug-catch-up', label: 'Catch-up', icon: 'boost',
        hint: 'Dá potência extra ao carro que está atrás nos duelos. O ajuste vale ao retomar a corrida e fica salvo para as próximas.',
        options: () => ['DESLIGADO', 'LIGADO'], index: () => onOff(host.debugBoost.get()), choose: index => host.debugBoost.set(index === 1) },
      ...HANDICAP_SLIDERS.map((field): Item => ({ kind: 'slider', id: 'handicap-' + field.key, label: field.label, hint: field.hint, icon: 'boost', field })),
      { kind: 'action', id: 'reset-handicap', label: 'Restaurar handicap', icon: 'restart',
        hint: 'Restaura os valores de fábrica dos controles de handicap.', run: () => host.handicap.reset() },
      ...groupItems('developer'),
    ],
  };

  function presetIndex(): number {
    return PRESETS.findIndex(preset => sameBindings(mergeBindings(preset.bindings), host.controls.bindings));
  }

  // `cab-pause` keeps the menus' shared components (the control pill, the keys, the line icons); everything else is `.pz-`.
  root.innerHTML = `
    <div class="cab-pause pz-root" role="dialog" aria-modal="true" aria-labelledby="pz-title" data-view="main">
      <i class="pz-film" aria-hidden="true"></i>
      <section class="pz-main">
        <header class="pz-head">
          <span class="pz-kicker"><b>PAUSE</b></span>
          <h2 id="pz-title" data-race-title></h2>
          <p class="pz-sub"><b data-race-sub></b></p>
        </header>
        <ol class="pz-buttons" data-buttons aria-label="Pause"></ol>
        <p class="pz-hint" data-hint aria-live="polite"></p>
        <dl class="pz-data" data-race-data></dl>
      </section>
      <section class="pz-options">
        <header class="pz-ohead">
          <span class="pz-kicker" id="pz-options-title"><b>OPTIONS</b></span>
          <nav class="pz-tabs" aria-label="Settings categories">
            <button type="button" class="pz-tab-key" data-tab-step="-1" aria-label="Previous tab"><kbd class="cab-k">Q</kbd><kbd class="cab-k">LB</kbd></button>
            <ol data-tabs></ol>
            <button type="button" class="pz-tab-key" data-tab-step="1" aria-label="Next tab"><kbd class="cab-k">E</kbd><kbd class="cab-k">RB</kbd></button>
          </nav>
        </header>
        <div class="pz-grid-wrap" data-grid-wrap><ol class="pz-grid" data-grid></ol></div>
        <aside class="pz-hud-preview" aria-labelledby="pz-hud-title" hidden>
          <div class="pz-hud-intro"><h3 id="pz-hud-title"></h3><p data-preview-hint></p></div>
          <div class="pz-hud-examples">
            <button type="button" data-preview-value="1"><img alt=""><span>ON</span></button>
            <button type="button" data-preview-value="0"><img alt=""><span>OFF</span></button>
          </div>
        </aside>
        <div class="pz-detail" data-detail hidden>
          <div class="pz-detail-card" role="dialog" aria-modal="true" aria-labelledby="pz-detail-title">
            <div class="pz-detail-head"><i class="pz-detail-icon" data-detail-icon></i><div><h3 id="pz-detail-title" data-detail-title></h3></div></div>
            <p class="pz-detail-text" data-detail-text></p>
            <ol class="pz-choices" data-choices></ol>
          </div>
        </div>
      </section>
      <footer class="cab-foot pz-foot"><span class="cab-keys" data-keys></span></footer>
    </div>`;
  const shell = root.querySelector<HTMLElement>('.pz-root')!;
  const buttons = root.querySelector<HTMLOListElement>('[data-buttons]')!;
  const hint = root.querySelector<HTMLElement>('[data-hint]')!;
  const tabs = root.querySelector<HTMLOListElement>('[data-tabs]')!;
  const gridWrap = root.querySelector<HTMLElement>('[data-grid-wrap]')!;
  const grid = root.querySelector<HTMLOListElement>('[data-grid]')!;
  const detailBox = root.querySelector<HTMLElement>('[data-detail]')!;
  const hudPreview = root.querySelector<HTMLElement>('.pz-hud-preview')!;
  const previews = Array.from(hudPreview.querySelectorAll<HTMLButtonElement>('[data-preview-value]'));
  const choices = root.querySelector<HTMLOListElement>('[data-choices]')!;
  const keys = root.querySelector<HTMLElement>('[data-keys]')!;
  const restartAnimation = (node: Element | null | undefined, name: string) => { if (!node) return; node.classList.remove(name); void (node as HTMLElement).offsetWidth; node.classList.add(name); };

  tabs.innerHTML = groups.map(group => `<li><button type="button" class="pz-tab" data-tab="${group.id}">${menuIconHtml(group.icon)}<span>${group.label}</span></button></li>`).join('');
  tabs.querySelectorAll<HTMLElement>('[data-tab]').forEach(node => node.addEventListener('click', () => {
    if (busy) return;
    const next = node.dataset.tab as PauseTab;
    if (next !== page) { sound('change'); showTab(next); }
  }));
  root.querySelectorAll<HTMLElement>('[data-tab-step]').forEach(node => node.addEventListener('click', () => { if (!busy) stepTab(Number(node.dataset.tabStep)); }));
  // A click on the film round the open card closes it.
  detailBox.addEventListener('click', event => { if (event.target === detailBox && !busy) closeDetail(); });
  previews.forEach(button => button.addEventListener('click', () => {
    if (!busy && page === 'hud') void pick(cursor, Number(button.dataset.previewValue));
  }));

  function valueOf(item: Item): string {
    if (item.kind === 'choice') return item.options()[item.index()] ?? '';
    if (item.kind === 'slider') return sliderLabel(item.field, handicapSliderValue(host.handicap.tuning, item.field));
    if (item.kind === 'bind') return rebinding === item.action ? 'PRESS A KEY…' : host.controls.bindings[item.action].map(keyLabel).join(' / ');
    if (item.kind === 'vehiclebind') {
      const key = host.controls.vehicleBindings.keys[item.action];
      return rebinding === item.action ? 'PRESSIONE UMA TECLA…' : key ? keyLabel(key) : '—';
    }
    if (item.kind === 'padbind') return padRebinding === item.action ? 'PRESS A BUTTON…' : host.controls.padBindings[item.action].map(padButtonPair).join(' · ') || '—';
    return '';
  }

  function sliderLabel(field: HandicapSlider, value: number): string {
    return value.toLocaleString('pt-BR') + (field.unit === '%' ? '%' : ' ' + field.unit);
  }

  /** How many cards per row: four on a 16:9 screen (177u wide), three on a 4:3 one (133u). */
  function columns(): number {
    const u = Math.min(window.innerHeight, window.innerWidth * 1.7778) / 100;
    return window.innerWidth / u >= 150 ? 4 : 3;
  }

  let builtPage: Page | null = null;
  let builtColumns = 0;

  /** The four buttons and the race's data (rebuilt on open; hover only moves the selection). */
  function buildMain(): void {
    const info = host.info?.();
    root.querySelector('[data-race-title]')!.textContent = info?.title ?? 'PAUSE';
    root.querySelector('[data-race-sub]')!.textContent = info?.subtitle ?? '';
    root.querySelector('[data-race-data]')!.innerHTML = (info?.rows ?? []).map(row => `<div><dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.value)}</dd></div>`).join('');
    buttons.innerHTML = pages.main.map((item, index) => `<li><button type="button" class="pz-button" data-index="${index}" style="--i:${index}">${menuIconHtml(item.icon)}<b>${escapeHtml(item.label)}</b></button></li>`).join('');
    buttons.querySelectorAll<HTMLElement>('.pz-button').forEach(node => {
      const index = Number(node.dataset.index);
      node.addEventListener('pointerenter', () => { if (!busy && page === 'main' && cursor !== index) { cursor = index; sound('cursor'); render(false); } });
      node.addEventListener('click', () => { if (busy || page !== 'main') return; cursor = index; void activate(); });
    });
  }

  /** The cards of the tab on show. */
  function buildGrid(): void {
    const items = pages[page];
    builtColumns = page === 'hud' ? 1 : columns();
    grid.style.setProperty('--cols', String(builtColumns));
    grid.innerHTML = page === 'hud' ? items.map((item, index) => `
      <li><button type="button" class="pz-hud-row" data-index="${index}">
        <span>${escapeHtml(item.label)}</span><em data-value></em>
      </button></li>`).join('') : items.map((item, index) => `
      <li><button type="button" class="pz-card pz-card-${item.kind}" data-index="${index}" data-item="${item.id}" style="--i:${index}">
        ${menuIconHtml(item.icon)}
        <span class="pz-card-title"><b>${escapeHtml(item.label)}</b></span>
        <span class="pz-card-text">${escapeHtml(item.hint)}</span>
        <em class="pz-card-value" data-value></em>
      </button></li>`).join('');
    grid.querySelectorAll<HTMLElement>('[data-index]').forEach(node => {
      const index = Number(node.dataset.index);
      node.addEventListener('pointerenter', () => { if (!busy && detail < 0 && cursor !== index) { cursor = index; vehicleBindError = ''; sound('cursor'); render(false); } });
      node.addEventListener('click', () => {
        if (busy || detail >= 0) return;
        cursor = index;
        if (page === 'hud') render(false);
        else void activate();
      });
    });
    tabs.querySelectorAll<HTMLElement>('[data-tab]').forEach(node => {
      const on = node.dataset.tab === (page === 'vehicle' ? 'controller' : page);
      node.classList.toggle('now', on);
      node.setAttribute('aria-selected', String(on));
    });
    gridWrap.scrollTop = 0;
    restartAnimation(grid, 'pz-in');
  }

  function keyHint(glyphs: string[], label: string, edge?: MenuEdge): string {
    const inner = `${glyphs.map(glyph => `<kbd class="cab-k">${escapeHtml(glyph)}</kbd>`).join('')}<em>${label}</em>`;
    return edge ? `<button type="button" class="cab-hint-key" data-edge="${edge}">${inner}</button>` : `<span class="cab-hint-key">${inner}</span>`;
  }

  let shownKeys = '';
  function renderKeys(): void {
    const confirm = [host.confirmKey?.() ?? 'ENTER'];
    const back = [host.backKey?.() ?? 'ESC'];
    const html = page === 'main'
      ? keyHint(['←→'], 'SELECT') + keyHint(confirm, 'CONFIRM', 'confirm') + keyHint(back, 'RESUME', 'back')
      : page === 'hud'
        ? keyHint(['↑↓'], 'SELECT') + keyHint(['←'], 'OFF', 'left') + keyHint(['→'], 'ON', 'right') + keyHint(back, 'BACK', 'back')
      : detail >= 0
        ? keyHint(['↑↓'], 'CHANGE') + keyHint(confirm, 'OK', 'confirm') + keyHint(back, 'CLOSE', 'back')
        : keyHint(['Q', 'E'], 'TAB') + keyHint(['↑↓←→'], 'ITEM') + keyHint(confirm, page === 'vehicle' ? 'ALTERAR' : 'OPEN', 'confirm') + keyHint(back, 'BACK', 'back');
    if (html === shownKeys) return;
    shownKeys = html;
    keys.innerHTML = html;
    keys.querySelectorAll<HTMLElement>('[data-edge]').forEach(node => node.addEventListener('click', () => handle(node.dataset.edge as MenuEdge)));
  }

  /** Updates the selection, the values, the open card and the keys in place. */
  function render(scroll = true): void {
    shell.dataset.view = page === 'main' ? 'main' : 'options';
    shell.setAttribute('aria-labelledby', page === 'main' ? 'pz-title' : 'pz-options-title');
    shell.dataset.page = page;
    hudPreview.hidden = page !== 'hud';
    if (page === 'main') {
      if (builtPage !== 'main') { buildMain(); builtPage = 'main'; }
      cursor = Math.max(0, Math.min(pages.main.length - 1, cursor));
      buttons.querySelectorAll<HTMLElement>('.pz-button').forEach((node, index) => node.classList.toggle('selected', index === cursor));
      hint.textContent = pages.main[cursor].hint;
    } else {
      if (builtPage !== page || builtColumns !== (page === 'hud' ? 1 : columns())) { buildGrid(); builtPage = page; }
      const items = pages[page];
      cursor = Math.max(0, Math.min(items.length - 1, cursor));
      grid.querySelectorAll<HTMLElement>('[data-index]').forEach((node, index) => {
        const item = items[index];
        const waiting = ((item.kind === 'bind' || item.kind === 'vehiclebind') && rebinding === item.action) || (item.kind === 'padbind' && padRebinding === item.action);
        node.classList.toggle('selected', index === cursor);
        if (page === 'hud') node.setAttribute('aria-current', String(index === cursor));
        node.classList.toggle('waiting', waiting);
        const value = node.querySelector<HTMLElement>('[data-value]')!;
        const text = item.kind === 'action' || item.kind === 'page' ? 'ENTER' : valueOf(item);
        if (value.textContent !== text) value.textContent = text;
        if (item.kind === 'vehiclebind') {
          const message = index === cursor && vehicleBindError ? vehicleBindError : item.hint;
          const description = node.querySelector('.pz-card-text')!;
          if (description.textContent !== message) description.textContent = message;
        }
      });
      // Keyboard and gamepad keep the chosen card in view (never under a hovering mouse: it would pick the next one).
      if (scroll) {
        const card = grid.children[cursor] as HTMLElement | undefined;
        if (card) {
          // Clear of the faded bottom edge (2.6u, wangan.css) with a little air.
          const top = card.offsetTop, bottom = top + card.offsetHeight;
          const fade = Math.min(window.innerHeight, window.innerWidth * 1.7778) / 100 * 3.2;
          if (top < gridWrap.scrollTop) gridWrap.scrollTop = top - 8;
          else if (bottom > gridWrap.scrollTop + gridWrap.clientHeight - fade) gridWrap.scrollTop = bottom - gridWrap.clientHeight + fade;
        }
      }
      if (page === 'hud') renderHudPreview(items[cursor]);
      renderDetail();
    }
    renderKeys();
  }

  function renderHudPreview(item: Item): void {
    if (item.kind !== 'choice') return;
    const id = item.id.replace(/^hud-/, '');
    const scene = DRAG_HUD_PREVIEWS.has(id) ? 'drag' : DUEL_HUD.has(id) ? 'duel' : ROAD_EFFECTS_HUD.has(id) ? 'road' : 'race';
    if (hudPreview.dataset.preview !== id) {
      hudPreview.dataset.preview = id;
      hudPreview.querySelector('h3')!.textContent = item.label;
      hudPreview.querySelector('[data-preview-hint]')!.textContent = item.hint;
      for (const button of previews) {
        const on = button.dataset.previewValue === '1';
        const image = button.querySelector('img')!;
        image.src = `assets/ui/hud/${on ? id : scene + '-off'}.webp`;
        button.setAttribute('aria-label', `${on ? 'Show' : 'Hide'} ${item.label}`);
      }
    }
    const current = item.index();
    for (const button of previews) button.setAttribute('aria-pressed', String(Number(button.dataset.previewValue) === current));
  }

  /** The open card: its icon, names, full description and its choices, the current one marked. */
  let shownDetail = '';
  function renderDetail(): void {
    const item = detail >= 0 ? pages[page][detail] : null;
    detailBox.hidden = item?.kind !== 'choice' && item?.kind !== 'slider';
    if (!item || (item.kind !== 'choice' && item.kind !== 'slider')) { shownDetail = ''; return; }
    const options = item.kind === 'choice' ? item.options() : [];
    const volume = item.id.startsWith('volume-');
    const key = `${page}:${detail}:${options.join('|')}`;
    if (key !== shownDetail) {
      shownDetail = key;
      root.querySelector('[data-detail-icon]')!.innerHTML = menuIconHtml(item.icon);
      root.querySelector('[data-detail-title]')!.textContent = item.label;
      root.querySelector('[data-detail-text]')!.textContent = item.hint;
      choices.classList.toggle('pz-volume', volume);
      choices.classList.toggle('pz-slider', item.kind === 'slider');
      if (item.kind === 'slider') {
        const { min, max } = handicapBounds(item.field, host.handicap.tuning);
        choices.innerHTML = `<li>
          <output data-slider-value for="pz-handicap-range"></output>
          <input id="pz-handicap-range" type="range" min="${min}" max="${max}" step="${item.field.step}" aria-labelledby="pz-detail-title">
          <div class="pz-slider-limits"><span>${sliderLabel(item.field, min)}</span><span>${sliderLabel(item.field, max)}</span></div>
        </li>`;
        choices.querySelector('input')!.addEventListener('input', event => {
          host.handicap.set(item.field, (event.currentTarget as HTMLInputElement).valueAsNumber);
          render(false);
        });
      } else {
        choices.innerHTML = options.map((option, index) => `<li><button type="button" class="pz-choice" data-choice="${index}"${volume ? ` aria-label="${option}"` : ''}>${volume ? '' : `<span>${escapeHtml(option)}</span>`}</button></li>`).join('')
          + (volume ? '<li class="pz-volume-read" data-volume-read></li>' : '');
      }
      choices.querySelectorAll<HTMLElement>('[data-choice]').forEach(node => node.addEventListener('click', () => { if (!busy) void pick(detail, Number(node.dataset.choice)); }));
      restartAnimation(root.querySelector('.pz-detail-card'), 'pz-pop');
    }
    if (item.kind === 'slider') {
      const value = handicapSliderValue(host.handicap.tuning, item.field);
      choices.querySelector('input')!.valueAsNumber = value;
      choices.querySelector('[data-slider-value]')!.textContent = sliderLabel(item.field, value);
      return;
    }
    const current = item.index();
    choices.querySelectorAll<HTMLElement>('[data-choice]').forEach((node, index) => {
      node.classList.toggle('now', index === current);
      node.classList.toggle('lit', volume && index > 0 && index <= current);
    });
    const read = choices.querySelector('[data-volume-read]');
    if (read) read.textContent = options[current] ?? '';
  }

  /** A choice from the open card (live: the setting changes at once, like the arrows on the old rows). */
  async function pick(row: number, index: number): Promise<void> {
    const item = pages[page][row];
    if (!item || item.kind !== 'choice') return;
    const options = item.options();
    const next = (index + options.length) % options.length;
    if (next === item.index()) return;
    sound('change');
    await item.choose(next);
    render();
  }

  function closeDetail(): void {
    if (detail < 0) return;
    sound('cancel');
    detail = -1;
    render();
  }

  function showTab(next: PauseTab): void {
    remembered[page] = cursor;
    page = next;
    if (next !== 'hud') lastTab = next;
    cursor = remembered[next];
    detail = -1;
    vehicleBindError = '';
    render();
  }

  function stepTab(step: number): void {
    if (page === 'main') return;
    if (detail >= 0) { detail = -1; }
    const at = TABS.indexOf(page === 'vehicle' ? 'controller' : page);
    sound('change');
    showTab(TABS[(at + step + TABS.length) % TABS.length]);
  }

  async function activate(): Promise<void> {
    const item = pages[page][cursor];
    vehicleBindError = '';
    if (item.kind === 'page') {
      sound('confirm');
      remembered[page] = cursor;
      page = item.page === 'game' ? lastTab : item.page;
      cursor = remembered[page];
      detail = -1;
      builtPage = null;
      render();
      return;
    }
    if (item.kind === 'slider') { sound('confirm'); detail = cursor; render(); return; }
    if (item.kind === 'choice') {
      if (page === 'hud') { await pick(cursor, 1 - item.index()); return; }
      sound('confirm'); detail = cursor; render(); return;
    }
    if (item.kind === 'action') {
      // The decide flash on the button or card, then the action (resume, restart, menu, defaults).
      sound('confirm');
      const node = page === 'main' ? buttons.querySelector(`[data-index="${cursor}"]`) : grid.querySelector(`[data-index="${cursor}"]`);
      restartAnimation(node, 'cab-decide');
      busy = true;
      await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 200));
      busy = false;
      await item.run();
      render();
      return;
    }
    if (item.kind === 'padbind') {
      // Gamepad gear: wait for the next bindable button (START or Escape cancels inside the input controller).
      busy = true;
      padRebinding = item.action;
      sound('confirm');
      render();
      const button = await host.controls.rebindPad(item.action);
      padRebinding = null;
      if (button !== null) host.savePadBindings(host.controls.padBindings);
      sound(button !== null ? 'confirm' : 'cancel');
      render();
      setTimeout(() => { busy = false; }, 160);
      return;
    }
    // Rebind: wait for the next key (Escape cancels inside the input controller).
    busy = true;
    rebinding = item.action;
    sound('confirm');
    render();
    const code = await (item.kind === 'vehiclebind' ? host.controls.captureKey() : host.controls.rebind(item.action));
    rebinding = null;
    if (code && item.kind === 'vehiclebind') {
      if (Object.values(host.controls.bindings).some(keys => keys.includes(code))) vehicleBindError = 'Tecla em uso na condução. Escolha outra.';
      else if (!validVehicleKey(code)) vehicleBindError = 'Escolha uma tecla livre para a peça.';
      else {
        host.controls.setVehicleBindings(editVehicleKey(host.controls.vehicleBindings, item.action, code));
        host.saveVehicleBindings(host.controls.vehicleBindings);
      }
    } else if (code) {
      host.saveBindings(host.controls.bindings);
      host.saveVehicleBindings(host.controls.vehicleBindings);
    }
    sound(vehicleBindError ? 'error' : code ? 'confirm' : 'cancel');
    render();
    // Let the key that finished the rebind settle before menu keys work again.
    setTimeout(() => { busy = false; }, 120);
  }

  /** Moves the selection: along the four buttons, or round the grid (left/right along a row, up/down a column). */
  function move(edge: 'up' | 'down' | 'left' | 'right'): void {
    vehicleBindError = '';
    if (page === 'hud' && (edge === 'left' || edge === 'right')) {
      void pick(cursor, edge === 'right' ? 1 : 0);
      return;
    }
    const count = pages[page].length;
    if (page === 'main') {
      const step = edge === 'left' || edge === 'up' ? -1 : 1;
      cursor = (cursor + step + count) % count;
    } else {
      const cols = builtColumns || columns();
      if (edge === 'left') cursor = (cursor - 1 + count) % count;
      else if (edge === 'right') cursor = (cursor + 1) % count;
      else if (edge === 'down') cursor = cursor + cols < count ? cursor + cols : cursor % cols;
      else cursor = cursor - cols >= 0 ? cursor - cols : Math.min(count - 1, cursor % cols + Math.floor((count - 1 - cursor % cols) / cols) * cols);
    }
    sound('cursor');
    render();
  }

  function handle(edge: MenuEdge): void {
    if (busy) return;
    if (detail >= 0) {
      // The open card: the arrows change the value live, ENTER or ESC closes it, Q/E move to the next tab.
      const item = pages[page][detail];
      if (edge === 'confirm' || edge === 'back') { if (edge === 'confirm') sound('confirm'); detail = -1; if (edge === 'back') sound('cancel'); render(); }
      else if (edge === 'prevTab' || edge === 'nextTab') stepTab(edge === 'prevTab' ? -1 : 1);
      // A list goes down to the next choice; the volume bar goes up (or right) to more.
      else if (item?.kind === 'choice') {
        const more = item.id.startsWith('volume-') ? edge === 'up' || edge === 'right' : edge === 'down' || edge === 'right';
        void pick(detail, item.index() + (more ? 1 : -1));
      } else if (item?.kind === 'slider') {
        const direction = edge === 'right' || edge === 'up' ? 1 : -1;
        const value = handicapSliderValue(host.handicap.tuning, item.field);
        host.handicap.set(item.field, value + direction * item.field.step);
        sound('change');
        render(false);
      }
      return;
    }
    if (edge === 'up' || edge === 'down' || edge === 'left' || edge === 'right') move(edge);
    else if (edge === 'prevTab' || edge === 'nextTab') stepTab(edge === 'prevTab' ? -1 : 1);
    else if (edge === 'confirm') void activate();
    else if (edge === 'back') {
      sound('cancel');
      const parent = PARENT[page];
      if (parent) { remembered[page] = cursor; page = parent; cursor = remembered[parent]; vehicleBindError = ''; render(); }
      else host.resume();
    }
  }

  window.addEventListener('resize', () => { if (!root.closest('[hidden]') && page !== 'main') render(false); });

  return {
    element: root,
    get busy() { return busy; },
    open() {
      page = 'main'; cursor = 0; detail = -1; busy = false; rebinding = null; padRebinding = null; vehicleBindError = ''; builtPage = null;
      render();
      restartAnimation(shell, 'enter');
    },
    handle,
    refresh: () => { if (page === 'main') builtPage = null; render(false); },
  };
}
