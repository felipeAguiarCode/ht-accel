import { vehicleActionIds, type VehicleAction } from './content/vehicleSetup';
import { normalizeVehicleControls, validVehicleButton, vehiclePadFor, type VehicleControls } from './vehicleControls';
/**
 * Unified race and menu input in the spirit of OutRun 2 Coast 2 Coast: accelerator, brake, wheel and
 * gearbox, no handbrake. Every keyboard column (arcade arrows + X/Z, WASD) works at the same time.
 * Gamepads (XInput / Xbox and PlayStation 5 DualSense) use OutRun 2's Xbox layout: RT accelerates, LT brakes,
 * RB shifts up, LB shifts down, X looks back, Y changes the view and START pauses. The gear buttons are
 * the player's to change (GEAR_ACTIONS, "PRESS A BUTTON"); by default only X and B shift (R179). Since R336 the
 * CONTROLS screen maps every keyboard action and every pad action but steering and pause (PAD_ACTIONS), with a
 * draft: captureKey / capturePad report the key or button and the screen applies it (assignKeySlot / assignPadSlot).
 * Menus accept the mapped accelerator and brake as well as confirm/back shortcuts. Steering is right-positive.
 */
import type { GameInput } from './game';
import { browserGamepads, isWheelDevice, readRacingWheel, type RacingWheelProfile, type WheelAction } from './racingWheel';

export type Action = 'steerLeft' | 'steerRight' | 'throttle' | 'brake' | 'shiftUp' | 'shiftDown' | 'camera' | 'rearView' | 'pause' | 'driftTap' | 'twoWheel';
export type Bindings = Record<Action, string[]>;
export type EdgeAction = 'shiftUp' | 'shiftDown' | 'camera' | 'pause' | 'start' | 'confirm' | 'back' | 'up' | 'down' | 'left' | 'right'
  /** Menu tabs and car selection: LB / RB, Q / E, Page Up / Page Down. */
  | 'prevTab' | 'nextTab'
  /** Any key or pad button pressed, including the title screen prompt. */
  | 'anyButton';
export type Device = 'keyboard' | 'gamepad' | 'touch';
export type TouchControl = 'left' | 'right' | 'throttle' | 'brake' | 'handbrake';

export const ACTIONS: Action[] = ['steerLeft', 'steerRight', 'throttle', 'brake', 'shiftUp', 'shiftDown', 'camera', 'rearView', 'pause', 'driftTap'];

export const KEYBOARD_PRESETS: Record<'arcade' | 'wasd', Bindings> = {
  arcade: {
    steerLeft: ['ArrowLeft'], steerRight: ['ArrowRight'], throttle: ['ArrowUp', 'KeyX'], brake: ['ArrowDown', 'KeyZ'],
    shiftUp: ['ShiftRight', 'KeyE'], shiftDown: ['ControlRight', 'KeyQ'], camera: ['KeyC'], pause: ['Escape', 'KeyP'], driftTap: ['Space'],
    // Two-wheel driving: hold Left Shift and give a direction (Right Shift already shifts up).
    twoWheel: [], rearView: ['KeyV'],
  },
  wasd: {
    steerLeft: ['KeyA'], steerRight: ['KeyD'], throttle: ['KeyW'], brake: ['KeyS'],
    shiftUp: ['KeyE'], shiftDown: ['KeyQ'], camera: ['KeyC'], pause: ['Escape'], driftTap: ['Space'],
    twoWheel: [], rearView: ['KeyX'],
  },
};

/** Default: both keyboard columns at once. */
export const DEFAULT_BINDINGS: Bindings = {
  ...mergeBindings(KEYBOARD_PRESETS.arcade, KEYBOARD_PRESETS.wasd),
  rearView: [...KEYBOARD_PRESETS.arcade.rearView],
};
const OPTIONAL_KEYS: readonly Action[] = ['rearView'];

/** Standard Gamepad API button indices (Xbox names; DualSense: A = ✕, B = ○, X = □, Y = △, SELECT = Create, START = Options). */
export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, SELECT: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 } as const;

/** Which button glyphs to show in hints. */
export type PadStyle = 'keyboard' | 'xbox' | 'playstation';

/**
 * Gamepad actions the player can map: the gears since R179, every race action but steering and pause since R336
 * (CONTROLS). Steering stays on the left stick and the D-pad, pause on START, and the right stick always leans.
 */
export type PadAction = 'throttle' | 'brake' | 'shiftUp' | 'shiftDown' | 'camera' | 'rearView' | 'driftTap' | 'twoWheel';
export type PadBindings = Record<PadAction, number[]>;
export const PAD_ACTIONS: PadAction[] = ['throttle', 'brake', 'shiftUp', 'shiftDown', 'camera', 'rearView', 'driftTap'];
/** The gearbox: the two pad actions the OPTIONS / pause CONTROLLER rows set (R179). */
export type GearAction = 'shiftUp' | 'shiftDown';
export const GEAR_ACTIONS: GearAction[] = ['shiftUp', 'shiftDown'];
/**
 * Pad actions that may have no button: the handbrake (the pad never had one; OutRun 2's layout has none) and the
 * two-wheel button (the right stick leans anyway) and the rear view. Every other action keeps at least one.
 */
export const PAD_OPTIONAL: readonly PadAction[] = ['rearView', 'driftTap', 'twoWheel'];
/** Buttons per pad action and keys per keyboard action on the CONTROLS screen (R336). */
export const PAD_SLOTS = 2;
export const KEY_SLOTS = 3;

/**
 * RT accelerates, LT brakes, the bumpers shift down/up, X holds the rear view and Y changes the camera.
 */
export const DEFAULT_PAD_BINDINGS: PadBindings = {
  throttle: [PAD.RT, PAD.A], brake: [PAD.LT], shiftUp: [PAD.RB], shiftDown: [PAD.LB], camera: [PAD.Y, PAD.SELECT],
  rearView: [PAD.X], driftTap: [], twoWheel: [],
};
/**
 * Buttons a gear can be bound to from OPTIONS and the pause: the face buttons other than A/✕ (accelerator fallback and
 * confirm) and the shoulders. The triggers are the pedals, the D-pad steers, START pauses (and cancels a rebind).
 */
export const PAD_BINDABLE: readonly number[] = [PAD.B, PAD.X, PAD.Y, PAD.LB, PAD.RB];
/** Buttons the CONTROLS screen maps (R336): all but START (pause, cancels a capture), the D-pad (steers) and GUIDE. */
export const PAD_MAPPABLE: readonly number[] = [PAD.A, PAD.B, PAD.X, PAD.Y, PAD.LB, PAD.RB, PAD.LT, PAD.RT, PAD.SELECT, PAD.R3];

const PAD_NAMES: Record<'xbox' | 'playstation', string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'BACK', 'START', 'L3', 'R3', '↑', '↓', '←', '→', 'GUIDE'],
  playstation: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'CREATE', 'OPTIONS', 'L3', 'R3', '↑', '↓', '←', '→', 'PS'],
};

/** Name of a standard-layout button for hints (Xbox names unless the pad is a PlayStation one). */
export function padButtonLabel(index: number, style: PadStyle = 'xbox'): string {
  return PAD_NAMES[style === 'playstation' ? 'playstation' : 'xbox'][index] ?? `#${index}`;
}

/** Both families at once, for screens that don't know the pad yet: "X / □". */
export function padButtonPair(index: number): string {
  const xbox = padButtonLabel(index, 'xbox');
  const sony = padButtonLabel(index, 'playstation');
  return xbox === sony ? xbox : `${xbox} / ${sony}`;
}

const clonePad = (bindings: Partial<PadBindings>): PadBindings =>
  Object.fromEntries([['twoWheel', []], ...PAD_ACTIONS.map(action => [action, [...(bindings[action] ?? [])]])]) as PadBindings;

/**
 * Valid pad bindings, or the defaults. Each action keeps one or two mappable buttons (the optional ones may have
 * none) and no button belongs to two actions. Saves from before R336 hold the gears only: the other actions take
 * their defaults minus any button a saved gear took (a gear on Y leaves the view on BACK, as it always did).
 */
export function mergePadBindings(source?: Partial<PadBindings> | null): PadBindings {
  const result = clonePad(DEFAULT_PAD_BINDINGS);
  const given = new Set<PadAction>();
  for (const action of PAD_ACTIONS) {
    const saved = source?.[action];
    const buttons = Array.isArray(saved) ? saved.filter(button => button !== PAD.L3) : undefined;
    if (!Array.isArray(buttons) || !buttons.every(button => PAD_MAPPABLE.includes(button))) continue;
    if (!buttons.length && !PAD_OPTIONAL.includes(action) && !saved?.includes(PAD.L3)) continue;
    result[action] = [...new Set(buttons)].slice(0, PAD_SLOTS);
    given.add(action);
  }
  const owner = new Map<number, PadAction>();
  for (const action of given) for (const button of result[action]) {
    if (owner.has(button)) return clonePad(DEFAULT_PAD_BINDINGS);
    owner.set(button, action);
  }
  for (const action of PAD_ACTIONS) {
    if (given.has(action)) continue;
    result[action] = result[action].filter(button => !owner.has(button));
    if (!result[action].length && !PAD_OPTIONAL.includes(action)) return clonePad(DEFAULT_PAD_BINDINGS);
  }
  for (const action of PAD_ACTIONS) {
    const saved = source?.[action];
    if (!Array.isArray(saved) || !saved.includes(PAD.L3) || result[action].length) continue;
    const used = new Set(Object.values(result).flat());
    const available = [...DEFAULT_PAD_BINDINGS[action], ...PAD_MAPPABLE].find(button => !used.has(button));
    if (available !== undefined) result[action] = [available];
  }
  return result;
}

/** The gears alone (what the OPTIONS rows and the R179 tests look at). */
export const padGears = (bindings: PadBindings): Record<GearAction, number[]> => ({ shiftUp: [...bindings.shiftUp], shiftDown: [...bindings.shiftDown] });

/**
 * `button` becomes the only one of `action` (OPTIONS / pause, R179). If the other gear had it, the two gears swap
 * buttons; any other action just lets it go, or, if it was its only button, takes the one `action` gave up. No
 * action is ever left without a button.
 */
export function assignPadButton(bindings: PadBindings, action: PadAction, button: number): PadBindings {
  const before = mergePadBindings(bindings);
  const next = clonePad(before);
  const freed = before[action].filter(index => index !== button);
  next[action] = [button];
  for (const other of PAD_ACTIONS) {
    if (other === action || !before[other].includes(button)) continue;
    const left = before[other].filter(index => index !== button);
    if (GEAR_ACTIONS.includes(other as GearAction) && GEAR_ACTIONS.includes(action as GearAction)) {
      next[other] = freed.length ? freed : DEFAULT_PAD_BINDINGS[other].includes(button) ? [...DEFAULT_PAD_BINDINGS[action]] : [...DEFAULT_PAD_BINDINGS[other]];
    } else next[other] = left.length || PAD_OPTIONAL.includes(other) ? left : freed.slice(0, 1);
  }
  return mergePadBindings(next);
}

/**
 * The CONTROLS rule (R336), for keys and buttons alike: `value` goes into `slot` of `action`. If another action had
 * it, the two trade places: that action gets what the slot held. Taking another action's only key into an empty
 * slot would leave it with none: refused (null), unless that action may have none (`optional`).
 */
function assignSlot<A extends string, V>(bindings: Record<A, V[]>, actions: readonly A[], action: A, slot: number, value: V, optional: readonly A[] = []): Record<A, V[]> | null {
  if (!actions.includes(action)) return null;
  const next = { ...bindings };
  for (const each of actions) next[each] = [...bindings[each]];
  const list = next[action];
  const at = list.indexOf(value);
  const old = list[slot] as V | undefined;
  if (at >= 0) {
    // Already this action's: it only changes place inside the action.
    if (old !== undefined && at !== slot) { list[at] = old; list[slot] = value; }
    return next;
  }
  const owner = actions.find(each => each !== action && next[each].includes(value));
  if (owner !== undefined) {
    const theirs = next[owner];
    const index = theirs.indexOf(value);
    if (old !== undefined) theirs[index] = old;
    else {
      theirs.splice(index, 1);
      if (!theirs.length && !optional.includes(owner)) return null;
    }
  }
  if (old !== undefined) list[slot] = value; else list.push(value);
  return next;
}

/** Empties `slot` of `action`; null if that would leave a required action without any key or button. */
function clearSlot<A extends string, V>(bindings: Record<A, V[]>, actions: readonly A[], action: A, slot: number, optional: readonly A[] = []): Record<A, V[]> | null {
  if (!actions.includes(action) || slot >= bindings[action].length) return null;
  if (bindings[action].length === 1 && !optional.includes(action)) return null;
  const next = { ...bindings, [action]: [...bindings[action]] };
  next[action].splice(slot, 1);
  return next;
}

/** R336: a key into a slot of a keyboard action, trading places with the action that had it (see assignSlot). */
export function assignKeySlot(bindings: Bindings, action: Action, slot: number, code: string): Bindings | null {
  return slot < 0 || slot >= KEY_SLOTS ? null : assignSlot(bindings, ACTIONS, action, slot, code, OPTIONAL_KEYS);
}
/** R336: a button into a slot of a pad action, trading places with the action that had it. */
export function assignPadSlot(bindings: PadBindings, action: PadAction, slot: number, button: number): PadBindings | null {
  return slot < 0 || slot >= PAD_SLOTS || !PAD_MAPPABLE.includes(button) ? null : assignSlot(bindings, PAD_ACTIONS, action, slot, button, PAD_OPTIONAL);
}
export const clearKeySlot = (bindings: Bindings, action: Action, slot: number): Bindings | null => clearSlot(bindings, ACTIONS, action, slot, OPTIONAL_KEYS);
export const clearPadSlot = (bindings: PadBindings, action: PadAction, slot: number): PadBindings | null => clearSlot(bindings, PAD_ACTIONS, action, slot, PAD_OPTIONAL);


/** Keys the browser or the system keep (function keys, Tab, the OS and Alt keys, the menu key, Print Screen). */
export const RESERVED_KEY = /^(F\d{1,2}|Tab|Meta(Left|Right)|OS(Left|Right)|Alt(Left|Right)|ContextMenu|PrintScreen)$/;

const SONY = /054c|dualsense|dualshock|playstation|wireless controller|ps5|ps4/i;
const MICROSOFT = /xbox|xinput|045e/i;

/**
 * A PlayStation pad, by the id the browser reports. A DualShock 4 calls itself just "Wireless Controller", but so
 * does the Xbox one over Bluetooth ("Xbox Wireless Controller … Vendor: 045e"): Microsoft ids are never Sony.
 */
export function isSonyPadId(id: string): boolean {
  return SONY.test(id) && !MICROSOFT.test(id);
}

/** R336: the family of a pad by its id: PlayStation, Xbox (any XInput pad) or a generic standard pad. */
export type PadKind = 'xbox' | 'playstation' | 'generic';
export function padKind(id: string): PadKind {
  return isSonyPadId(id) ? 'playstation' : MICROSOFT.test(id) ? 'xbox' : 'generic';
}
export interface ConnectedPad { id: string; kind: PadKind; raw?: boolean }
const rawPad = (pad: Gamepad) => pad.mapping !== 'standard' && !isSonyPadId(pad.id);

/** A pad read into the standard layout (buttons pressed/value, both sticks), whatever the browser mapping. */
export interface PadReading { pressed: boolean[]; value: number[]; axisX: number; axisY: number; rightX: number; rightY: number; sony: boolean }

/**
 * Standard mapping (Chrome, Edge, Firefox with XInput) is used as is. A DualSense/DualShock that the browser
 * exposes without the standard mapping (Firefox on Windows, DirectInput) is remapped: its face buttons come as
 * □ ✕ ○ △, the triggers as axes 3/4 and the D-pad as a hat on axis 9.
 */
export function readPadLayout(pad: Gamepad): PadReading {
  const sony = isSonyPadId(pad.id);
  const rawPressed = pad.buttons.map(button => !!button?.pressed);
  const rawValue = pad.buttons.map(button => button?.value ?? 0);
  if (pad.mapping === 'standard' || !sony) {
    return { pressed: rawPressed, value: rawValue, axisX: pad.axes[0] ?? 0, axisY: pad.axes[1] ?? 0, rightX: pad.axes[2] ?? 0, rightY: pad.axes[3] ?? 0, sony };
  }
  const pressed: boolean[] = Array(17).fill(false);
  const value: number[] = Array(17).fill(0);
  const set = (index: number, down: boolean, amount = down ? 1 : 0) => { pressed[index] = pressed[index] || down; value[index] = Math.max(value[index], amount); };
  // DirectInput order: □ ✕ ○ △ L1 R1 L2 R2 Create Options L3 R3 PS Touchpad.
  const order = [PAD.X, PAD.A, PAD.B, PAD.Y, PAD.LB, PAD.RB, PAD.LT, PAD.RT, PAD.SELECT, PAD.START, 10, 11, 16];
  order.forEach((target, source) => set(target, !!rawPressed[source], rawValue[source] ?? 0));
  // Analog triggers on axes 3 (L2) and 4 (R2), resting at −1.
  const analogTriggers = pad.axes.length >= 6 && (pad.axes[3] !== 0 || pad.axes[4] !== 0);
  const trigger = (axis: number) => { const raw = pad.axes[axis]; return !analogTriggers || raw === undefined ? 0 : Math.max(0, Math.min(1, (raw + 1) / 2)); };
  const l2 = trigger(3), r2 = trigger(4);
  set(PAD.LT, l2 > 0.5, l2);
  set(PAD.RT, r2 > 0.5, r2);
  // Hat switch: −1 up, then clockwise in steps of 2/7; anything above 1.05 is centred.
  const hat = pad.axes[9];
  const step = hat === undefined ? -1 : Math.round((hat + 1) / (2 / 7));
  if (hat !== undefined && step >= 0 && step <= 7 && Math.abs(hat - (step * (2 / 7) - 1)) < 0.09) {
    set(PAD.UP, step === 0 || step === 1 || step === 7);
    set(PAD.RIGHT, step >= 1 && step <= 3);
    set(PAD.DOWN, step >= 3 && step <= 5);
    set(PAD.LEFT, step >= 5 && step <= 7);
  }
  // DirectInput DualSense: right stick on axes 2 and 5 (3 and 4 are the triggers).
  return { pressed, value, axisX: pad.axes[0] ?? 0, axisY: pad.axes[1] ?? 0, rightX: pad.axes[2] ?? 0, rightY: pad.axes[5] ?? 0, sony };
}

/** Two-wheel driving on a pad: the right stick pushed past this is the modifier (its side gives the direction). */
export const LEAN_STICK = 0.55;

/**
 * Deliberate direction for the two-wheel lean: −1, +1, or 0 when none or both. Analog values count only past the
 * threshold, so a resting or slightly brushed stick never leans the car.
 */
export function leanDirection(left: boolean, right: boolean, analog = 0, threshold = LEAN_STICK): number {
  if (left !== right) return right ? 1 : -1;
  if (left && right) return 0;
  return Math.abs(analog) >= threshold ? Math.sign(analog) : 0;
}

export const STEER_DEADZONE = 0.12;
/** Keyboard/D-pad wheel: rise to full lock in ~0.15 s, recentre in ~0.09 s. */
export const DIGITAL_RISE_RATE = 9.5;
export const DIGITAL_RETURN_RATE = 16;

export function mergeBindings(...sets: Bindings[]): Bindings {
  const merged = { twoWheel: [] } as unknown as Bindings;
  for (const action of ACTIONS) merged[action] = [...new Set(sets.flatMap(set => set[action] ?? []))];
  return merged;
}

const smooth = (a: number, b: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Analog stick: deadzone rescaled to 0..1, then a soft curve that keeps small corrections gentle. */
export function shapeAnalog(value: number, deadzone = STEER_DEADZONE): number {
  const magnitude = Math.abs(value);
  if (!Number.isFinite(value) || magnitude <= deadzone) return 0;
  const x = Math.min(1, (magnitude - deadzone) / (1 - deadzone));
  return Math.sign(value) * (0.45 * x + 0.55 * x * x);
}

/** Maximum digital lock: full at low speed and in a drift, ~72% at top speed while gripping. */
export function digitalSteerLimit(speedKmh: number, drifting: boolean): number {
  return drifting ? 1 : 1 - 0.12 * smooth(90, 300, speedKmh);
}

/** Keyboard ramp: a reversal recentres at the fast return rate before building lock on the other side. */
export function rampDigital(current: number, target: number, dt: number, rise = DIGITAL_RISE_RATE, back = DIGITAL_RETURN_RATE): number {
  if (current !== 0 && (target === 0 || Math.sign(target) !== Math.sign(current))) {
    const magnitude = Math.abs(current) - back * dt;
    return magnitude > 0 ? Math.sign(current) * magnitude : 0;
  }
  if (target === 0) return 0;
  const step = (Math.abs(target) < Math.abs(current) ? back : rise) * dt;
  return Math.abs(target - current) <= step ? target : current + Math.sign(target - current) * step;
}

export interface InputContext {
  speedKmh: number;
  drifting: boolean;
  vehicleActions?: (action: VehicleAction) => boolean;
  vehiclePadPreview?: VehicleControls;
}

export interface KeyLikeEvent { code: string; repeat?: boolean; preventDefault?: () => void }

export interface InputController {
  readonly bindings: Bindings;
  /** Gamepad gear buttons (R179). */
  readonly padBindings: PadBindings;
  readonly vehicleBindings: VehicleControls;
  readonly device: Device;
  /** Glyphs for hints: the last device used (keyboard, or the pad family). */
  readonly padStyle: PadStyle;
  readonly rearView: boolean;
  readonly wheelName: string;
  readonly racingWheel: RacingWheelProfile | null;
  /** Continuous race input for this frame. */
  sample(dt: number, context: InputContext): GameInput;
  /** Discrete presses since the previous call (keyboard and gamepad). */
  poll(pedals?: boolean, arrowsAsPedals?: boolean): EdgeAction[];
  pollVehicleActions(): VehicleAction[];
  setBindings(bindings: Bindings): void;
  /** Next key pressed becomes the only binding for `action` ("PRESS A KEY"); Escape cancels. */
  rebind(action: Action): Promise<string | null>;
  setPadBindings(bindings: PadBindings): void;
  setRacingWheel(profile: RacingWheelProfile | null): void;
  /**
   * Next bindable pad button pressed becomes the only one for `action` ("PRESS A BUTTON"), and leaves the other
   * gear; START (or Escape on the keyboard) cancels. Resolves to the button index, or null.
   */
  rebindPad(action: PadAction): Promise<number | null>;
  /**
   * R336 (CONTROLS): the next key pressed, without binding it (the screen keeps a draft). Escape cancels (null).
   * Nothing reaches the menus or the race meanwhile.
   */
  captureKey(): Promise<string | null>;
  /** R336: the next mappable pad button pressed (a fresh press), without binding it; START or Escape cancels. */
  capturePad(vehicle?: boolean): Promise<number | null>;
  setVehicleBindings(settings: VehicleControls): void;
  pressedPadButtons(): number[];
  /** Ends a capture or a rebind in progress (null to whoever waits). */
  cancelCapture(): void;
  /** True while a capture or a rebind waits for its key or button. */
  readonly capturing: boolean;
  /** R336: the first pad plugged in (the browser shows a pad once one of its buttons was pressed), or null. */
  connectedPad(): ConnectedPad | null;
  /** R336: the device chosen on CONTROLS gives the hint glyphs until another device is used. */
  preferDevice(device: 'keyboard' | 'gamepad'): void;
  setTouch(control: TouchControl, down: boolean): void;
  /** Should the browser default be suppressed for this key while racing? */
  isGameKey(code: string): boolean;
  reset(): void;
  handleKeyDown(event: KeyLikeEvent): void;
  handleKeyUp(event: KeyLikeEvent): void;
  attach(target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>): () => void;
}

export interface InputOptions {
  bindings?: Bindings;
  padBindings?: Partial<PadBindings>;
  racingWheel?: RacingWheelProfile | null;
  vehicleBindings?: VehicleControls;
  getGamepads?: () => ReadonlyArray<Gamepad | null>;
}

const MENU_KEYS: Record<string, EdgeAction> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'confirm', NumpadEnter: 'confirm', Space: 'confirm', Escape: 'back', Backspace: 'back',
  KeyQ: 'prevTab', PageUp: 'prevTab', KeyE: 'nextTab', PageDown: 'nextTab',
};
type QueuedEdge = EdgeAction | 'pedalConfirm' | 'pedalBack' | 'arrowUpPedal' | 'arrowDownPedal';

export function createInput(options: InputOptions = {}): InputController {
  let bindings = mergeBindings(options.bindings ?? DEFAULT_BINDINGS);
  let vehicleBindings = normalizeVehicleControls(options.vehicleBindings, Object.values(bindings).flat());
  let vehicleContext: InputContext['vehicleActions'];
  const getGamepads = options.getGamepads ?? browserGamepads;
  const keys = new Set<string>();
  const touch = new Set<TouchControl>();
  const edges: QueuedEdge[] = [];
  const vehicleEdges = new Set<VehicleAction>();
  const consumedPad = new Set<number>();
  let acceleratorDown = false;
  let brakeDown = false;
  let padButtons: boolean[] = [];
  let padStickDirection = 0;
  let activePad: Gamepad | null = null;
  let digitalSteer = 0;
  let device: Device = 'keyboard';
  let sonyPad = false;
  let wheelProfile = options.racingWheel ?? null;
  let wheelName = '';
  let wheelButtons: WheelAction[] = [];
  /** A key rebind (pause: `action` set, binds it) or a capture (CONTROLS: no action, only reports the key). */
  let pendingRebind: { action?: Action; resolve: (code: string | null) => void } | null = null;
  let padBindings = mergePadBindings(options.padBindings);
  let pendingPadRebind: { action?: PadAction; vehicle?: boolean; resolve: (button: number | null) => void } | null = null;
  const output: GameInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, lean: false, leanDirection: 0 };

  const held = (action: Action) => bindings[action].some(code => keys.has(code));
  const pushEdge = (edge: QueuedEdge) => { if (edges.length < 32) edges.push(edge); };

  function connectedPads(): Gamepad[] {
    return getGamepads().filter((pad): pad is Gamepad => !!pad && pad.connected !== false && !isWheelDevice(pad.id, wheelProfile));
  }

  function firstPad(pads = connectedPads()): Gamepad | null {
    return pads.find(pad => pad.index === activePad?.index && pad.id === activePad.id) ?? pads[0] ?? null;
  }

  function padActivity(reading: PadReading): boolean {
    return reading.pressed.some(Boolean) || Math.abs(reading.axisX) > 0.3 || Math.abs(reading.axisY) > 0.3 ||
      reading.value[PAD.RT] > 0.15 || reading.value[PAD.LT] > 0.15;
  }

  function readPad({ vehicleActions, vehiclePadPreview }: InputContext): { throttle: number; brake: number; analogSteer: number; digitalLeft: boolean; digitalRight: boolean; lean: boolean; leanDirection: number; handbrake: boolean } {
    const pads = connectedPads();
    let pad = firstPad(pads);
    if (!pad) {
      if (pendingPadRebind?.vehicle) controller.cancelCapture();
      padButtons = []; consumedPad.clear(); activePad = null;
      return { throttle: 0, brake: 0, analogSteer: 0, digitalLeft: false, digitalRight: false, lean: false, leanDirection: 0, handbrake: false };
    }
    let reading = readPadLayout(pad);
    if (!padActivity(reading)) {
      for (const candidate of pads) {
        if (candidate === pad) continue;
        const input = readPadLayout(candidate);
        if (padActivity(input)) { pad = candidate; reading = input; break; }
      }
    }
    if (pad.index !== activePad?.index || pad.id !== activePad.id) {
      padButtons = [];
      padStickDirection = 0;
      consumedPad.clear();
    }
    activePad = pad;
    const unstandardized = rawPad(pad);
    const raw = unstandardized ? reading.pressed.map((down, i) => down || reading.value[i] > .55) : reading.pressed;
    let pressed = raw;
    const value = (index: number) => reading.value[index] ?? 0;
    const edge = (index: number) => pressed[index] && !padButtons[index];
    const amount = (index: number) => index === PAD.LT || index === PAD.RT ? value(index) : pressed[index] ? 1 : 0;
    const strongest = (indices: number[]) => indices.reduce((most, index) => Math.max(most, amount(index)), 0);
    if (pendingPadRebind) {
      // "PRESS A BUTTON": the first bindable button becomes the gear's only one; START cancels. Nothing else
      // reaches the menus meanwhile (the button pressed must not also confirm or go back).
      // A capture (CONTROLS, R336) takes any mappable button and binds nothing itself.
      const { action, vehicle, resolve } = pendingPadRebind;
      const chosen = vehicle ? raw.findIndex((_, index) => validVehicleButton(index, unstandardized) && edge(index))
        : (action ? PAD_BINDABLE : PAD_MAPPABLE).find(index => edge(index)) ?? -1;
      if (edge(PAD.START) && !(vehicle && unstandardized)) { pendingPadRebind = null; resolve(null); }
      else if (chosen >= 0) {
        pendingPadRebind = null;
        if (action) padBindings = assignPadButton(padBindings, action, chosen);
        resolve(chosen);
      }
      padButtons = pressed;
      return { throttle: strongest(padBindings.throttle), brake: strongest(padBindings.brake), analogSteer: 0, digitalLeft: false, digitalRight: false, lean: false, leanDirection: 0, handbrake: false };
    }
    for (const button of consumedPad) if (!raw[button]) consumedPad.delete(button);
    const carPad = vehiclePadFor(vehiclePadPreview ?? vehicleBindings, unstandardized ? pad.id : undefined);
    if ((vehicleActions || vehiclePadPreview) && raw[carPad.modifier] && (!raw[PAD.START] || unstandardized)) {
      consumedPad.add(carPad.modifier);
      for (const action of vehicleActionIds) {
        const button = carPad.buttons[action];
        if (button === null || !raw[button] || (!vehiclePadPreview && !vehicleActions?.(action))) continue;
        if (!padButtons[carPad.modifier] || !padButtons[button]) {
          consumedPad.add(button);
          if (!vehiclePadPreview) vehicleEdges.add(action);
        }
      }
    }
    if (consumedPad.size) pressed = raw.map((down, index) => down && !consumedPad.has(index));
    if (padBindings.shiftUp.some(edge)) pushEdge('shiftUp');
    if (padBindings.shiftDown.some(edge)) pushEdge('shiftDown');
    if (padBindings.camera.some(edge)) pushEdge('camera');
    if (edge(PAD.START)) { pushEdge('start'); pushEdge('pause'); }
    // Menus: A/✕ confirms, B/○ (or BACK/Create) goes back. Race code ignores these edges.
    if (edge(PAD.A) && !padBindings.brake.includes(PAD.A)) pushEdge('confirm');
    if (edge(PAD.LB)) pushEdge('prevTab');
    if (edge(PAD.RB)) pushEdge('nextTab');
    if ((edge(PAD.B) && !padBindings.throttle.includes(PAD.B)) || (edge(PAD.SELECT) && !padBindings.throttle.includes(PAD.SELECT))) pushEdge('back');
    if (edge(PAD.UP)) pushEdge('up');
    if (edge(PAD.DOWN)) pushEdge('down');
    if (edge(PAD.LEFT)) pushEdge('left');
    if (edge(PAD.RIGHT)) pushEdge('right');
    // Stick as menu cursor: one edge per push past 0.6.
    const axisX = reading.axisX;
    const axisY = reading.axisY;
    const direction = Math.abs(axisX) > 0.6 ? (axisX > 0 ? 4 : 3) : Math.abs(axisY) > 0.6 ? (axisY > 0 ? 2 : 1) : 0;
    if (direction !== padStickDirection && direction) pushEdge((['up', 'down', 'left', 'right'] as const)[direction - 1]);
    padStickDirection = direction;
    if (padActivity(reading)) {
      device = 'gamepad'; sonyPad = reading.sony; wheelName = '';
    }
    if (pressed.some((down, index) => down && !padButtons[index])) pushEdge('anyButton');
    padButtons = raw;
    // A trigger gives how far it is pressed; any other button is all or nothing.
    return {
      lean: false,
      leanDirection: 0,
      // RT accelerates (A as a digital fallback for pads without analog triggers); LT brakes (R336: or what was mapped).
      throttle: strongest(padBindings.throttle),
      brake: strongest(padBindings.brake),
      handbrake: padBindings.driftTap.some(index => pressed[index]),
      analogSteer: shapeAnalog(axisX),
      digitalLeft: !!pressed[PAD.LEFT],
      digitalRight: !!pressed[PAD.RIGHT],
    };
  }

  const controller: InputController = {
    get bindings() { return bindings; },
    get padBindings() { return padBindings; },
    get vehicleBindings() { return vehicleBindings; },
    get device() { return device; },
    get padStyle(): PadStyle { return device === 'gamepad' ? (sonyPad ? 'playstation' : 'xbox') : 'keyboard'; },
    get rearView() { return !controller.capturing && (held('rearView') || padBindings.rearView.some(index => padButtons[index] && !consumedPad.has(index))); },
    get wheelName() { return device === 'gamepad' ? wheelName : ''; },
    get racingWheel() { return wheelProfile; },
    sample(dt, context) {
      vehicleContext = context.vehicleActions;
      const wasCapturing = controller.capturing;
      const pad = readPad(context);
      const reading = wheelProfile && !controller.capturing ? readRacingWheel(wheelProfile, getGamepads()) : null;
      const wheel = reading?.name ? reading : null;
      if (wheel?.name && (wheel.throttle > 0.05 || wheel.brake > 0.05 || Math.abs(wheel.steer) > 0.08 || wheel.buttons.length)) {
        device = 'gamepad'; sonyPad = false; wheelName = wheel.name;
      } else if (!wheel?.name) wheelName = '';
      for (const action of wheel?.buttons ?? []) if (!wheelButtons.includes(action)) {
        pushEdge(action);
        if (action === 'pause') pushEdge('start');
        pushEdge('anyButton');
      }
      wheelButtons = wheel?.buttons ?? [];
      const throttlePedal = Math.max(pad.throttle, wheel?.throttle ?? 0, Number(touch.has('throttle')));
      const brakePedal = Math.max(pad.brake, wheel?.brake ?? 0, Number(touch.has('brake')));
      if (!wasCapturing && !controller.capturing) {
        if (!acceleratorDown && throttlePedal >= 0.57) pushEdge('pedalConfirm');
        if (!brakeDown && brakePedal >= 0.57) pushEdge('pedalBack');
      }
      acceleratorDown = throttlePedal >= (acceleratorDown ? 0.25 : 0.57);
      brakeDown = brakePedal >= (brakeDown ? 0.25 : 0.57);
      const left = held('steerLeft') || touch.has('left') || pad.digitalLeft;
      const right = held('steerRight') || touch.has('right') || pad.digitalRight;
      const limit = digitalSteerLimit(context.speedKmh, context.drifting);
      digitalSteer = rampDigital(digitalSteer, (Number(right) - Number(left)) * limit, Math.max(0, Math.min(dt, 0.1)));
      output.steer = left || right || digitalSteer !== 0 ? digitalSteer : wheelName && wheel ? wheel.steer : pad.analogSteer * (0.82 + 0.18 * limit);
      output.throttle = Math.max(pad.throttle, wheel?.throttle ?? 0, held('throttle') || touch.has('throttle') ? 1 : 0);
      output.brake = Math.max(pad.brake, wheel?.brake ?? 0, held('brake') || touch.has('brake') ? 1 : 0);
      output.handbrake = held('driftTap') || touch.has('handbrake') || pad.handbrake;
      // Two-wheel lean: modifier held, and the direction keys (immediate, no ramp) or the pad's deliberate side.
      const keyLean = false;
      output.lean = keyLean || pad.lean;
      const keyDirection = leanDirection(held('steerLeft'), held('steerRight'));
      output.leanDirection = keyLean && keyDirection ? keyDirection : pad.lean ? pad.leanDirection : keyDirection;
      return output;
    },
    pollVehicleActions() {
      const actions = [...vehicleEdges];
      vehicleEdges.clear();
      return actions;
    },
    poll(pedals = false, arrowsAsPedals = false) {
      if (!firstPad()) padButtons = [];
      const actions = new Set<EdgeAction>();
      for (const edge of edges.splice(0)) {
        if (edge === 'pedalConfirm' || edge === 'pedalBack') {
          if (pedals) {
            actions.add(edge === 'pedalConfirm' ? 'confirm' : 'back');
            if (edge === 'pedalConfirm') actions.add('anyButton');
          }
        } else if (edge === 'arrowUpPedal' || edge === 'arrowDownPedal') {
          const up = edge === 'arrowUpPedal';
          actions.add(pedals && arrowsAsPedals ? up ? 'confirm' : 'back' : up ? 'up' : 'down');
        } else actions.add(edge);
      }
      return [...actions];
    },
    setBindings(next) { bindings = mergeBindings(next); vehicleBindings = normalizeVehicleControls(vehicleBindings, Object.values(bindings).flat()); },
    setPadBindings(next) { padBindings = mergePadBindings(next); },
    setVehicleBindings(next) { vehicleBindings = normalizeVehicleControls(next, Object.values(bindings).flat()); },
    pressedPadButtons: () => padButtons.flatMap((down, index) => down ? [index] : []),
    setRacingWheel(profile) { wheelProfile = profile; wheelName = ''; wheelButtons = []; },
    rebindPad(action) {
      pendingPadRebind?.resolve(null);
      // Buttons already held don't count: only a fresh press binds.
      return new Promise(resolve => { pendingPadRebind = { action, resolve }; });
    },
    rebind(action) {
      pendingRebind?.resolve(null);
      return new Promise(resolve => { pendingRebind = { action, resolve }; });
    },
    captureKey() {
      controller.cancelCapture();
      return new Promise(resolve => { pendingRebind = { resolve }; });
    },
    capturePad(vehicle = false) {
      controller.cancelCapture();
      return new Promise(resolve => { pendingPadRebind = { vehicle, resolve }; });
    },
    cancelCapture() {
      const key = pendingRebind, button = pendingPadRebind;
      pendingRebind = null;
      pendingPadRebind = null;
      key?.resolve(null);
      button?.resolve(null);
    },
    get capturing() { return !!(pendingRebind || pendingPadRebind); },
    connectedPad() {
      const pad = firstPad();
      return pad ? { id: pad.id, kind: padKind(pad.id), ...(rawPad(pad) ? { raw: true } : {}) } : null;
    },
    preferDevice(next) {
      wheelName = '';
      if (next === 'keyboard') { device = 'keyboard'; return; }
      device = 'gamepad';
      const pad = firstPad();
      if (pad) sonyPad = isSonyPadId(pad.id);
    },
    setTouch(control, down) {
      device = 'touch';
      if (down) touch.add(control); else touch.delete(control);
    },
    isGameKey(code) { return ACTIONS.some(action => bindings[action].includes(code)) || code in MENU_KEYS; },
    reset() {
      keys.clear();
      touch.clear();
      edges.length = 0;
      vehicleEdges.clear();
      consumedPad.clear();
      digitalSteer = 0;
      output.throttle = output.brake = output.steer = 0;
      output.handbrake = false;
      output.lean = false;
      output.leanDirection = 0;
    },
    handleKeyDown(event) {
      device = 'keyboard';
      if (pendingPadRebind && event.code === 'Escape') {
        event.preventDefault?.();
        const { resolve } = pendingPadRebind;
        pendingPadRebind = null;
        resolve(null);
        return;
      }
      if (pendingRebind) {
        event.preventDefault?.();
        if (event.repeat) return;
        const { action, resolve } = pendingRebind;
        pendingRebind = null;
        if (event.code === 'Escape') { resolve(null); return; }
        // A capture only reports the key. The controls screen applies it to its draft.
        if (!action) { resolve(event.code); return; }
        // A key belongs to one action: remove it elsewhere, then make it this action's only key.
        const next = mergeBindings(bindings);
        for (const other of ACTIONS) next[other] = next[other].filter(code => code !== event.code);
        next[action] = [event.code];
        bindings = next;
        vehicleBindings = normalizeVehicleControls(vehicleBindings, Object.values(bindings).flat());
        resolve(event.code);
        return;
      }
      keys.add(event.code);
      if (event.repeat) return;
      // Any key but the browser's own (function keys, Tab, the OS and Alt keys) counts as "any button".
      if (!RESERVED_KEY.test(event.code)) pushEdge('anyButton');
      if (!ACTIONS.some(action => bindings[action].includes(event.code))) {
        const action = vehicleActionIds.find(action => vehicleBindings.keys[action] === event.code);
        if (action && (!vehicleContext || vehicleContext(action))) {
          vehicleEdges.add(action);
          if (vehicleContext) return;
        }
      }
      if (bindings.shiftUp.includes(event.code)) pushEdge('shiftUp');
      if (bindings.shiftDown.includes(event.code)) pushEdge('shiftDown');
      if (bindings.camera.includes(event.code)) pushEdge('camera');
      if (bindings.pause.includes(event.code)) pushEdge('pause');
      if (event.code === 'Enter' || event.code === 'NumpadEnter') pushEdge('start');
      const menu = MENU_KEYS[event.code];
      if (event.code === 'ArrowUp' && bindings.throttle.includes(event.code)) pushEdge('arrowUpPedal');
      else if (event.code === 'ArrowDown' && bindings.brake.includes(event.code)) pushEdge('arrowDownPedal');
      else {
        if (bindings.throttle.includes(event.code)) pushEdge('pedalConfirm');
        else if (bindings.brake.includes(event.code)) pushEdge('pedalBack');
        else if (menu) pushEdge(menu);
      }
    },
    handleKeyUp(event) { keys.delete(event.code); },
    attach(target) {
      const down = (event: Event) => controller.handleKeyDown(event as unknown as KeyLikeEvent);
      const up = (event: Event) => controller.handleKeyUp(event as unknown as KeyLikeEvent);
      target.addEventListener('keydown', down);
      target.addEventListener('keyup', up);
      return () => { target.removeEventListener('keydown', down); target.removeEventListener('keyup', up); };
    },
  };
  return controller;
}

const BINDINGS_KEY = 'rosso-bindings';

export function loadBindings(): Bindings {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(BINDINGS_KEY) : null;
    if (!raw) return mergeBindings(DEFAULT_BINDINGS);
    const parsed = JSON.parse(raw) as Partial<Bindings>;
    const result = mergeBindings(DEFAULT_BINDINGS);
    for (const action of ACTIONS) {
      const codes = parsed[action];
      const kept = Array.isArray(codes) && codes.every(code => typeof code === 'string') ? codes : [];
      if (kept.length) result[action] = [...new Set(kept)].slice(0, KEY_SLOTS);
    }
    const occupied = new Set(ACTIONS.filter(action => action !== 'rearView').flatMap(action => result[action]));
    const rearView = parsed.rearView ?? ['KeyX', 'KeyV'];
    result.rearView = Array.isArray(rearView)
      ? [...new Set(rearView)].filter(code => typeof code === 'string' && !RESERVED_KEY.test(code) && !occupied.has(code))
        .slice(0, parsed.rearView === undefined ? 1 : KEY_SLOTS)
      : DEFAULT_BINDINGS.rearView.filter(code => !occupied.has(code));
    return result;
  } catch { return mergeBindings(DEFAULT_BINDINGS); }
}

export function saveBindings(bindings: Bindings): void {
  try { localStorage.setItem(BINDINGS_KEY, JSON.stringify(bindings)); } catch { /* storage may be unavailable */ }
}

const PAD_BINDINGS_KEY = 'rosso-pad-bindings';

export function loadPadBindings(): PadBindings {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(PAD_BINDINGS_KEY) : null;
    const saved: Partial<PadBindings> | null = raw ? JSON.parse(raw) : null;
    if (saved && saved.rearView === undefined && saved.shiftUp?.length === 1 && saved.shiftUp[0] === PAD.X
      && saved.shiftDown?.length === 1 && saved.shiftDown[0] === PAD.B) {
      const { shiftUp, shiftDown, ...other } = saved;
      const occupied = Object.values(other).flat();
      if (!occupied.includes(PAD.RB) && !occupied.includes(PAD.LB)) return mergePadBindings(other);
    }
    return mergePadBindings(saved);
  } catch { return mergePadBindings(null); }
}

export function savePadBindings(bindings: PadBindings): void {
  try { localStorage.setItem(PAD_BINDINGS_KEY, JSON.stringify(bindings)); } catch { /* storage may be unavailable */ }
}

/** R336: the device the player chose on CONTROLS (keyboard unless a pad was chosen and saved). */
const INPUT_DEVICE_KEY = 'rosso-input-device';
export function loadInputDevice(): 'keyboard' | 'gamepad' {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(INPUT_DEVICE_KEY) === 'gamepad' ? 'gamepad' : 'keyboard'; } catch { return 'keyboard'; }
}
export function saveInputDevice(device: 'keyboard' | 'gamepad'): void {
  try { localStorage.setItem(INPUT_DEVICE_KEY, device); } catch { /* storage may be unavailable */ }
}

/** Human label for a KeyboardEvent.code, for HUD hints and the options screen. */
export function keyLabel(code: string): string {
  const named: Record<string, string> = {
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'SPACE', Escape: 'ESC', Enter: 'ENTER',
    ShiftRight: 'SHIFT DIR.', ShiftLeft: 'SHIFT ESQ.', ControlRight: 'CTRL DIR.', ControlLeft: 'CTRL ESQ.', Backspace: '⌫',
    BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
    Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`',
  };
  if (named[code]) return named[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `NUM ${code.slice(6)}`;
  return code.toUpperCase();
}
