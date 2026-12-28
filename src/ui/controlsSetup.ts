/**
 * R336: the CONTROLS screen of the main menu (in place of HOW TO PLAY), in the Wangan look of the other select
 * screens. The player picks the device (TECLADO / JOYSTICK; the pad plugged in is named, Xbox, PlayStation or a
 * generic one), then maps every action of that device: a card per action, a chip per key or button; choose a chip and
 * press the new key or button. A key another action had trades places with it (assignKeySlot / assignPadSlot), so no
 * action is left without one. SALVAR keeps and applies the draft, PADRÃO puts the factory keys back in the draft,
 * VOLTAR asks first when something is not saved. TÉCNICAS opens the drift guide HOW TO PLAY used to show.
 *
 * This module holds what can be tested without a page: the cards, the cursor model and the markup. arcadeMenu.ts
 * owns the screen (frame, input, capture, sounds).
 */
import {
  DEFAULT_BINDINGS, DEFAULT_PAD_BINDINGS, KEY_SLOTS, PAD, PAD_SLOTS, keyLabel, mergeBindings, mergePadBindings, padButtonLabel,
  type Action, type Bindings, type ConnectedPad, type PadAction, type PadBindings,
} from '../input';
import { MENU_ICONS } from './menuOptions';
import { VEHICLE_ACTIONS, vehicleActionIds, type VehicleAction } from '../content/vehicleSetup';
import { normalizeVehicleControls, vehiclePadFor, VEHICLE_PAD_MODIFIER, type VehicleControls } from '../vehicleControls';

export type SetupDevice = 'keyboard' | 'gamepad';
export type ControlSection = 'driving' | 'vehicle';
export const SETUP_DEVICES: readonly SetupDevice[] = ['keyboard', 'gamepad'];

/** Icons of this screen (24 × 24, 2-unit round stroke, original), next to the shared row icons. */
export const CONTROL_ICONS = {
  keyboard: MENU_ICONS.preset,
  gamepad: MENU_ICONS.controller,
  // The CONTROLS medallion on MODE SELECT: a controller over three sliders.
  controls: 'M6 3.5h12a3.5 3.5 0 0 1 3.5 3.5v.6a3.5 3.5 0 0 1-6.1 2.3L14.3 9H9.7l-1.1 0.9A3.5 3.5 0 0 1 2.5 7.6V7A3.5 3.5 0 0 1 6 3.5zM7 5.2v3.2M5.4 6.8h3.2M16.5 6h.01M18 7.6h.01M3 14h18M3 18h18M3 22h18M8 12.5v3M16 16.5v3M11 20.5v3',
  pause: 'M8 5v14M16 5v14',
  steer: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 1 0 0-19M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 1 0 0-5.6M2.9 10.4 9.3 11.4M14.7 11.4 21.1 10.4M12 14.8v6.7',
  menus: 'M4 12.5 9 17.5 20 6.5',
  save: 'M5 3h11l3 3v15H5zM8 3v5h7V3M8 14h8v7H8z',
  defaults: MENU_ICONS.defaults,
  guide: 'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20V5M8 7h7M8 10.5h5',
  back: MENU_ICONS.back,
} as const;

export interface ControlCard {
  /** Action of the device, or a fixed control (steering, pause, menus on the pad). */
  action?: Action | PadAction;
  vehicle?: VehicleAction | typeof VEHICLE_PAD_MODIFIER;
  fixed?: 'steer' | 'pause' | 'menus';
  label: string;
  icon: string;
  /** Small line under the label (the right stick that always leans, a handbrake the pad never had). */
  note?: string;
}

const card = (action: Action | PadAction, label: string, icon: string, note?: string): ControlCard => ({ action, label, icon, note });

/** Keyboard: driving controls on the left, gears, camera shortcuts and pause on the right. */
export const KEYBOARD_CARDS: readonly ControlCard[] = [
  card('steerLeft', 'LEFT', MENU_ICONS.steerLeft),
  card('steerRight', 'RIGHT', MENU_ICONS.steerRight),
  card('throttle', 'THROTTLE', MENU_ICONS.throttle),
  card('brake', 'BRAKE', MENU_ICONS.brake),
  card('driftTap', 'DRIFT TAP', MENU_ICONS.driftTap),
  card('pause', 'PAUSE', CONTROL_ICONS.pause),
  card('shiftUp', 'SHIFT UP', MENU_ICONS.shiftUp),
  card('shiftDown', 'SHIFT DOWN', MENU_ICONS.shiftDown),
  card('camera', 'CAMERA', MENU_ICONS.cameraKey),
  card('rearView', 'LOOK BACK', MENU_ICONS.rearView, 'HOLD'),
];

/** Joystick: mappable driving actions and fixed steering, pause and menu controls. */
export const PAD_CARDS: readonly ControlCard[] = [
  { fixed: 'steer', label: 'STEER', icon: CONTROL_ICONS.steer, note: 'FIXED' },
  card('throttle', 'THROTTLE', MENU_ICONS.throttle),
  card('brake', 'BRAKE', MENU_ICONS.brake),
  card('driftTap', 'DRIFT TAP', MENU_ICONS.driftTap, 'OPTIONAL'),
  card('shiftUp', 'SHIFT UP', MENU_ICONS.shiftUp),
  card('shiftDown', 'SHIFT DOWN', MENU_ICONS.shiftDown),
  card('camera', 'CAMERA', MENU_ICONS.cameraKey),
  card('rearView', 'LOOK BACK', MENU_ICONS.rearView, 'HOLD'),
  { fixed: 'pause', label: 'PAUSE', icon: CONTROL_ICONS.pause, note: 'FIXED' },
  { fixed: 'menus', label: 'MENUS', icon: CONTROL_ICONS.menus, note: 'FIXED' },
];

const VEHICLE_CARDS: ControlCard[] = vehicleActionIds.map(action => ({ vehicle: action, label: VEHICLE_ACTIONS[action].label, icon: CONTROL_ICONS.controls }));
const VEHICLE_PAD_CARDS: ControlCard[] = [
  { vehicle: VEHICLE_PAD_MODIFIER, label: 'Botão modificador', icon: CONTROL_ICONS.gamepad, note: 'SEGURE PARA ACIONAR A PEÇA' },
  ...VEHICLE_CARDS,
];
export const cardsOf = (device: SetupDevice, section: ControlSection = 'driving'): readonly ControlCard[] => section === 'vehicle'
  ? device === 'keyboard' ? VEHICLE_CARDS : VEHICLE_PAD_CARDS
  : device === 'keyboard' ? KEYBOARD_CARDS : PAD_CARDS;
export const slotsOf = (device: SetupDevice) => device === 'keyboard' ? KEY_SLOTS : PAD_SLOTS;
/** Six rows for the two-column keyboard and controller grids. */
export const CARD_ROWS = 6;
export const BUTTONS = ['save', 'defaults', 'guide', 'wheel', 'vehicle', 'back'] as const;
export type SetupButton = typeof BUTTONS[number];
export const BUTTON_TEXT: Record<SetupButton, { label: string; icon: string }> = {
  save: { label: 'SAVE', icon: CONTROL_ICONS.save },
  defaults: { label: 'DEFAULTS', icon: CONTROL_ICONS.defaults },
  guide: { label: 'TECHNIQUES', icon: CONTROL_ICONS.guide },
  wheel: { label: 'CALIBRATE WHEEL', icon: CONTROL_ICONS.gamepad },
  vehicle: { label: 'AÇÕES DO CARRO', icon: CONTROL_ICONS.controls },
  back: { label: 'BACK', icon: CONTROL_ICONS.back },
};
export const DEVICE_TEXT: Record<SetupDevice, { label: string }> = {
  keyboard: { label: 'KEYBOARD' },
  gamepad: { label: 'CONTROLLER' },
};
/** The unsaved-changes question when leaving (R336). */
export const LEAVE_CHOICES = ['save', 'discard', 'stay'] as const;
export type LeaveChoice = typeof LEAVE_CHOICES[number];
export const LEAVE_TEXT: Record<LeaveChoice, string> = { save: 'SAVE AND EXIT', discard: 'DISCARD', stay: 'KEEP EDITING' };

/** Where the cursor is: a device tab, a chip (card index and slot) or a button of the bottom row. */
export type Focus = { zone: 'tabs'; index: number } | { zone: 'cards'; index: number; slot: number } | { zone: 'buttons'; index: number };

const editable = (card: ControlCard | undefined) => !!(card?.action || card?.vehicle);

/** The first chip a fresh screen points at: the first mappable card. */
export function firstFocus(device: SetupDevice, section: ControlSection = 'driving'): Focus {
  return { zone: 'cards', index: cardsOf(device, section).findIndex(editable), slot: 0 };
}

/** The editable card of `col` nearest to `row` going `step` (±1), or −1. */
function walk(cards: readonly ControlCard[], rows: number, col: number, row: number, step: number): number {
  for (let r = row; r >= 0 && r < rows; r += step) if (editable(cards[col * rows + r])) return col * rows + r;
  return -1;
}
/** The editable card of `col` nearest to `row` either way. */
function nearest(cards: readonly ControlCard[], rows: number, col: number, row: number): number {
  for (let d = 0; d < rows; d++) {
    for (const r of [row - d, row + d]) if (r >= 0 && r < rows && editable(cards[col * rows + r])) return col * rows + r;
  }
  return -1;
}

/**
 * One step of the cursor. ← → walk the chips of a card, then cross to the other column; ↑ ↓ walk the cards of a
 * column (fixed cards are skipped), the tabs above and the buttons below.
 */
export function moveFocus(focus: Focus, edge: 'up' | 'down' | 'left' | 'right', device: SetupDevice, section: ControlSection = 'driving'): Focus {
  const cards = cardsOf(device, section);
  const slots = section === 'vehicle' ? 1 : slotsOf(device);
  const rows = section === 'vehicle' ? Math.ceil(cards.length / 2) : CARD_ROWS;
  if (focus.zone === 'tabs') {
    if (edge === 'left' || edge === 'right') return { zone: 'tabs', index: focus.index ? 0 : 1 };
    if (edge === 'up') return { zone: 'buttons', index: focus.index ? BUTTONS.length - 1 : 0 };
    const index = walk(cards, rows, focus.index, 0, 1);
    return index < 0 ? focus : { zone: 'cards', index, slot: 0 };
  }
  if (focus.zone === 'buttons') {
    if (edge === 'left' || edge === 'right') return { zone: 'buttons', index: (focus.index + (edge === 'left' ? -1 : 1) + BUTTONS.length) % BUTTONS.length };
    if (edge === 'down') return { zone: 'tabs', index: focus.index < BUTTONS.length / 2 ? 0 : 1 };
    const index = walk(cards, rows, focus.index < BUTTONS.length / 2 ? 0 : 1, rows - 1, -1);
    return index < 0 ? focus : { zone: 'cards', index, slot: 0 };
  }
  const col = Math.floor(focus.index / rows), row = focus.index % rows;
  if (edge === 'up' || edge === 'down') {
    const step = edge === 'up' ? -1 : 1;
    const index = walk(cards, rows, col, row + step, step);
    if (index >= 0) return { zone: 'cards', index, slot: focus.slot };
    return edge === 'up' ? { zone: 'tabs', index: col } : { zone: 'buttons', index: col ? BUTTONS.length - 1 : 0 };
  }
  const step = edge === 'left' ? -1 : 1;
  const slot = focus.slot + step;
  if (slot >= 0 && slot < slots) return { zone: 'cards', index: focus.index, slot };
  // Past the card's edge: the other column, same row (the last chip coming from the right, the first from the left).
  const index = nearest(cards, rows, col ? 0 : 1, row);
  return index < 0 ? focus : { zone: 'cards', index, slot: step < 0 ? slots - 1 : 0 };
}

/** The draft the screen edits, and the copy it was opened with (or last saved). */
export interface ControlDraft { device: SetupDevice; keyboard: Bindings; pad: PadBindings; vehicle?: VehicleControls }
export const cloneDraft = (draft: ControlDraft): ControlDraft => ({
  device: draft.device, keyboard: mergeBindings(draft.keyboard), pad: mergePadBindings(draft.pad),
  ...(draft.vehicle ? { vehicle: normalizeVehicleControls(draft.vehicle, Object.values(draft.keyboard).flat()) } : {}),
});
export const sameDraft = (a: ControlDraft, b: ControlDraft) => a.device === b.device && JSON.stringify(a.keyboard) === JSON.stringify(b.keyboard)
  && JSON.stringify(a.pad) === JSON.stringify(b.pad) && JSON.stringify(a.vehicle) === JSON.stringify(b.vehicle);
/** PADRÃO: the factory keys (or buttons) of the device on show, the rest of the draft untouched. */
export function factoryDraft(draft: ControlDraft): ControlDraft {
  return draft.device === 'keyboard' ? { ...cloneDraft(draft), keyboard: mergeBindings(DEFAULT_BINDINGS) } : { ...cloneDraft(draft), pad: mergePadBindings(DEFAULT_PAD_BINDINGS) };
}

/** Button glyphs for the pad on show: PlayStation names for a PlayStation pad, the standard (Xbox) names otherwise. */
export const padGlyphStyle = (pad: ConnectedPad | null) => pad?.kind === 'playstation' ? 'playstation' as const : 'xbox' as const;
export const vehicleButtonLabel = (button: number, pad: ConnectedPad | null): string => pad?.raw ? `Botão ${button + 1}` : padButtonLabel(button, padGlyphStyle(pad));

export function vehicleChip(draft: ControlDraft, action: NonNullable<ControlCard['vehicle']>, connected: ConnectedPad | null): string {
  const settings = draft.vehicle ?? normalizeVehicleControls(undefined, Object.values(draft.keyboard).flat());
  if (draft.device === 'keyboard') {
    const key = action === VEHICLE_PAD_MODIFIER ? null : settings.keys[action];
    return key ? keyLabel(key) : '';
  }
  const pad = vehiclePadFor(settings, connected?.raw ? connected.id : undefined);
  if (action === VEHICLE_PAD_MODIFIER) return vehicleButtonLabel(pad.modifier, connected);
  const button = pad.buttons[action];
  return button === null ? '' : `${vehicleButtonLabel(pad.modifier, connected)} + ${vehicleButtonLabel(button, connected)}`;
}

/** The pad line under the tabs: connected or not, and of which family. */
export function padStatus(pad: ConnectedPad | null): { on: boolean; text: string } {
  if (!pad) return { on: false, text: 'NO CONTROLLER · CONNECT AND PRESS A BUTTON' };
  const family = pad.kind === 'playstation' ? 'PLAYSTATION' : pad.kind === 'xbox' ? 'XBOX' : 'GENERIC';
  return { on: true, text: `CONTROLLER CONNECTED · ${family}` };
}

/** Name of the pad in a line (the browser's id without the vendor numbers), for the status chip's title. */
export const padName = (pad: ConnectedPad | null) => pad ? pad.id.replace(/\(.*$/, '').replace(/[^\w\s\-+.]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).toUpperCase() : '';

/** What a chip shows: the key or button, or a dash for an empty slot. */
export function chipLabels(draft: ControlDraft, action: Action | PadAction, pad: ConnectedPad | null): string[] {
  const slots = slotsOf(draft.device);
  const list = draft.device === 'keyboard' ? draft.keyboard[action as Action].map(keyLabel) : draft.pad[action as PadAction].map(index => padButtonLabel(index, padGlyphStyle(pad)));
  return Array.from({ length: slots }, (_, slot) => list[slot] ?? '');
}

/** The chips of a fixed pad card. */
export function fixedLabels(fixed: NonNullable<ControlCard['fixed']>, pad: ConnectedPad | null): string[] {
  const style = padGlyphStyle(pad);
  if (fixed === 'steer') return ['LEFT STICK', 'D-PAD'];
  if (fixed === 'pause') return [padButtonLabel(PAD.START, style)];
  return [`${padButtonLabel(PAD.A, style)} DECIDE`, `${padButtonLabel(PAD.B, style)} VOLTA`];
}

const escape = (value: string) => value.replace(/[&<>"']/g, char => `&#${char.charCodeAt(0)};`);
const icon = (path: string) => `<i class="cab-row-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="${path}"/></svg></i>`;

export interface ControlsView {
  draft: ControlDraft;
  saved: ControlDraft;
  focus: Focus;
  pad: ConnectedPad | null;
  /** The chip waiting for its key or button, if any. */
  capturing: boolean;
  section?: ControlSection;
}

/** The body of the screen (the cabinet frame goes around it). Rebuilt when the device changes; the rest is patched. */
export function controlsBodyHtml(view: ControlsView): string {
  const { draft } = view;
  const section = view.section ?? 'driving';
  const status = padStatus(view.pad);
  const tabs = SETUP_DEVICES.map((device, index) => `<button type="button" class="cab-ctl-tab" data-ctl-tab="${index}" data-device="${device}">${icon(CONTROL_ICONS[device])}<span><b>${DEVICE_TEXT[device].label}</b></span><em class="cab-ctl-inuse">EM USO</em></button>`).join('');
  const list = cardsOf(draft.device, section);
  const cards = list.map((each, index) => {
    const labels = each.vehicle ? [vehicleChip(draft, each.vehicle, view.pad)] : each.action ? chipLabels(draft, each.action, view.pad) : [];
    const chips = labels.length
      ? labels.map((label, slot) => `<button type="button" class="cab-ctl-chip${label ? '' : ' empty'}" data-ctl-card="${index}" data-ctl-slot="${slot}"><b>${label ? escape(label) : '—'}</b></button>`).join('')
      : fixedLabels(each.fixed!, view.pad).map((label, slot) => `<span class="cab-ctl-chip fixed" data-ctl-fixed="${index}" data-ctl-part="${slot}"><b>${escape(label)}</b></span>`).join('');
    return `<li class="cab-ctl-card${editable(each) ? '' : ' fixed'}" data-ctl-index="${index}" data-action="${each.action ?? each.vehicle ?? each.fixed}" style="--i:${index}">
      ${icon(each.icon)}<span class="cab-ctl-name"><b>${each.label}</b>${each.note ? `<small><em>${each.note}</em></small>` : ''}</span>
      <span class="cab-ctl-chips">${chips}</span></li>`;
  }).join('');
  const buttons = BUTTONS.map((id, index) => `<button type="button" class="cab-ctl-button" data-ctl-button="${index}" data-button="${id}">${icon(BUTTON_TEXT[id].icon)}<span><b>${id === 'vehicle' && section === 'vehicle' ? 'CONDUÇÃO' : BUTTON_TEXT[id].label}</b></span></button>`);
  const sectionButton = buttons.splice(BUTTONS.indexOf('vehicle'), 1)[0];
  return `<div class="cab-ctl" data-device="${draft.device}" data-section="${section}">
    <div class="cab-ctl-head"><div class="cab-ctl-tabs" role="tablist">${tabs}</div>${sectionButton}
      <p class="cab-ctl-pad${status.on ? ' on' : ''}" data-r="ctlPad" title="${escape(padName(view.pad))}"><i aria-hidden="true"></i><span data-r="ctlPadText">${status.text}</span></p></div>
    <ol class="cab-ctl-cards"${section === 'vehicle' ? ` style="--ctl-rows:${Math.ceil(list.length / 2)}"` : ''}>${cards}</ol>
    <p class="cab-ctl-note" data-r="ctlNote" aria-live="polite"></p>
    <div class="cab-ctl-buttons">${buttons.join('')}</div>
    <div class="cab-ctl-modal" data-r="ctlModal" hidden><div class="cab-ctl-ask" role="alertdialog" aria-label="Alterações não salvas">
      <b>ALTERAÇÕES NÃO SALVAS</b>
      <div class="cab-ctl-ask-row">${LEAVE_CHOICES.map((choice, index) => `<button type="button" class="cab-ctl-leave" data-ctl-leave="${index}">${LEAVE_TEXT[choice]}</button>`).join('')}</div>
    </div></div>
  </div>`;
}

/** Name of an action as its card says it (for the notes: "TROCOU COM FREAR"). */
export function actionName(device: SetupDevice, action: Action | PadAction): string {
  return cardsOf(device).find(each => each.action === action)?.label ?? action.toUpperCase();
}
