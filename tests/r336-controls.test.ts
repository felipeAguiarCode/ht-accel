// R336: CONTROLS in the main menu (in place of HOW TO PLAY): keyboard or joystick, every action mapped by pressing the
// new key or button (a key another action had trades places with it), SALVAR / PADRÃO / VOLTAR, the device saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  DEFAULT_BINDINGS, DEFAULT_PAD_BINDINGS, PAD, PAD_MAPPABLE, assignKeySlot, assignPadSlot, clearKeySlot, clearPadSlot, createInput, loadInputDevice,
  mergeBindings, mergePadBindings, padKind, saveInputDevice, type PadBindings,
} from '../src/input.ts';
import {
  BUTTONS, KEYBOARD_CARDS, PAD_CARDS, chipLabels, controlsBodyHtml, factoryDraft, firstFocus, moveFocus, padStatus, sameDraft, type ControlDraft, type Focus,
} from '../src/ui/controlsSetup.ts';
import { editVehicleButton, editVehicleKey, normalizeVehicleControls, vehiclePadFor } from '../src/vehicleControls.ts';

const project = resolve(import.meta.dirname, '..');
const read = (...parts: string[]) => readFileSync(resolve(project, ...parts), 'utf8');
const CONTEXT = { speedKmh: 0, drifting: false };

test('R336: a key into a slot; one another action had trades places; another\'s only key into an empty slot is refused', () => {
  const keys = mergeBindings(DEFAULT_BINDINGS);
  // A free key: in, the old one out.
  const fresh = assignKeySlot(keys, 'throttle', 0, 'KeyI')!;
  assert.deepEqual(fresh.throttle, ['KeyI', 'KeyX', 'KeyW']);
  assert.ok(!Object.values(fresh).flat().includes('ArrowUp'), 'the replaced key is free');
  // Z was FREAR's: the two trade (FREAR gets X).
  const traded = assignKeySlot(fresh, 'throttle', 1, 'KeyZ')!;
  assert.deepEqual(traded.throttle, ['KeyI', 'KeyZ', 'KeyW']);
  assert.deepEqual(traded.brake, ['ArrowDown', 'KeyX', 'KeyS']);
  // ESPAÇO is the TOQUE DE DRIFT's only key: into CÂMERA's empty slot would leave it with none.
  assert.equal(assignKeySlot(keys, 'camera', 1, 'Space'), null);
  // …but into an occupied slot it trades (the drift gets C).
  const swapped = assignKeySlot(keys, 'camera', 0, 'Space')!;
  assert.deepEqual([swapped.camera, swapped.driftTap], [['Space'], ['KeyC']]);
  // A key the action already has only changes place; slots past three are refused.
  assert.deepEqual(assignKeySlot(keys, 'throttle', 0, 'KeyW')!.throttle, ['KeyW', 'KeyX', 'ArrowUp']);
  assert.equal(assignKeySlot(keys, 'throttle', 3, 'KeyK'), null);
  // No action ever ends without a key, whatever is pressed.
  let walk = mergeBindings(DEFAULT_BINDINGS);
  for (const code of ['KeyC', 'Space', 'Escape', 'ShiftLeft', 'KeyQ', 'KeyE', 'ArrowLeft']) for (const card of KEYBOARD_CARDS) for (const slot of [0, 1, 2]) {
    walk = assignKeySlot(walk, card.action as keyof typeof walk, slot, code) ?? walk;
    assert.ok(KEYBOARD_CARDS.every(card => walk[card.action as keyof typeof walk].length >= 1), `${code} → ${card.action}#${slot}`);
    assert.equal(new Set(Object.values(walk).flat()).size, Object.values(walk).flat().length, 'a key belongs to one action');
  }
  // DEL: a slot empties, but never the last key of an action.
  assert.deepEqual(clearKeySlot(keys, 'throttle', 2)!.throttle, ['ArrowUp', 'KeyX']);
  assert.equal(clearKeySlot(keys, 'camera', 0), null);
  assert.equal(clearKeySlot(keys, 'camera', 1), null, 'an empty slot');
});

test('R336: the pad maps every action but steering and pause; triggers stay analog; the handbrake and the R3 may be empty', () => {
  const pad = mergePadBindings(DEFAULT_PAD_BINDINGS);
  assert.deepEqual(DEFAULT_PAD_BINDINGS, { throttle: [PAD.RT, PAD.A], brake: [PAD.LT], shiftUp: [PAD.RB], shiftDown: [PAD.LB], camera: [PAD.Y, PAD.SELECT], rearView: [PAD.X], driftTap: [], twoWheel: [] });
  assert.ok(!PAD_MAPPABLE.includes(PAD.START) && !PAD_MAPPABLE.includes(PAD.UP) && !PAD_MAPPABLE.includes(PAD.LEFT), 'START pauses, the D-pad steers');
  const lb = assignPadSlot(pad, 'throttle', 0, PAD.LB)!;
  assert.deepEqual(lb.throttle, [PAD.LB, PAD.A]);
  const traded = assignPadSlot(lb, 'shiftDown', 0, PAD.LB)!;
  assert.deepEqual([traded.shiftDown, traded.throttle], [[PAD.LB], [PAD.RT, PAD.A]]);
  // R3 into the handbrake's empty slot: the two-wheel button may be left with none (the right stick still leans).
  const r3 = assignPadSlot(pad, 'driftTap', 0, PAD.R3)!;
  assert.deepEqual(r3.driftTap, [PAD.R3]);
  // LT into an empty slot is FREAR's only button: refused. START is never mapped.
  assert.equal(assignPadSlot(pad, 'driftTap', 0, PAD.LT), null);
  assert.equal(assignPadSlot(pad, 'throttle', 0, PAD.START), null);
  assert.equal(clearPadSlot(pad, 'twoWheel', 0), null);
  assert.equal(clearPadSlot(pad, 'brake', 0), null);
  // Saves: a full one comes back as it was; one from before R336 (gears only) keeps the old rule (a gear on Y moves the
  // view to BACK); a broken one (a button in two actions) falls back to the defaults.
  assert.deepEqual(mergePadBindings(JSON.parse(JSON.stringify(traded))), traded);
  const old = mergePadBindings({ shiftUp: [PAD.Y], shiftDown: [PAD.B] });
  assert.deepEqual([old.shiftUp, old.camera, old.throttle], [[PAD.Y], [PAD.SELECT], [PAD.RT, PAD.A]]);
  assert.deepEqual(mergePadBindings({ ...DEFAULT_PAD_BINDINGS, brake: [PAD.RT] }), DEFAULT_PAD_BINDINGS);
});

function fakePad(id: string, values: Record<number, number> = {}): Gamepad {
  const buttons = Array.from({ length: 17 }, (_, index) => ({ pressed: (values[index] ?? 0) > 0.1, touched: false, value: values[index] ?? 0 }) as GamepadButton);
  return { axes: [0, 0, 0, 0], buttons, connected: true, id, index: 0, mapping: 'standard', timestamp: 0 } as unknown as Gamepad;
}

test('L3 combines with another button once, while the accelerator stays analog', () => {
  let values: Record<number, number> = {};
  const controller = createInput({ getGamepads: () => [fakePad('Xbox Wireless Controller', values)] });
  const context = { ...CONTEXT, vehicleActions: () => true };
  controller.sample(1 / 60, context);
  values = { [PAD.L3]: 1, [PAD.LB]: 1, [PAD.RT]: .65 };
  assert.equal(controller.sample(1 / 60, context).throttle, .65);
  assert.deepEqual(controller.pollVehicleActions(), ['horn']);
  assert.ok(!controller.poll().includes('shiftDown'));
  controller.sample(1 / 60, context);
  assert.deepEqual(controller.pollVehicleActions(), []);
  values = {};
  controller.sample(1 / 60, context);
  values = { [PAD.LB]: 1 };
  controller.sample(1 / 60, context);
  assert.ok(controller.poll().includes('shiftDown'));
  assert.deepEqual(mergePadBindings({ twoWheel: [PAD.L3] }).twoWheel, []);
});

test('R336: the race reads the map: a trigger as a brake stays analog, a face button accelerates fully, the handbrake and the view follow', () => {
  const map: PadBindings = { throttle: [PAD.LB], brake: [PAD.RT], shiftUp: [PAD.X], shiftDown: [PAD.B], camera: [PAD.SELECT], rearView: [PAD.RB], driftTap: [PAD.Y], twoWheel: [PAD.R3] };
  let values: Record<number, number> = {};
  const controller = createInput({ padBindings: map, getGamepads: () => [fakePad('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', values)] });
  controller.sample(1 / 60, CONTEXT);
  values = { [PAD.LB]: 1, [PAD.RT]: 0.4, [PAD.Y]: 1, [PAD.R3]: 1 };
  const sample = controller.sample(1 / 60, CONTEXT);
  assert.equal(sample.throttle, 1);
  assert.equal(sample.brake, 0.4, 'a trigger gives how far it is pressed');
  assert.equal(sample.handbrake, true);
  assert.equal(sample.lean, false, 'the retired binding has no effect');
  assert.ok(!controller.poll().includes('camera'), 'Y is the handbrake now, not the view');
  values = {};
  controller.sample(1 / 60, CONTEXT);
  values = { [PAD.SELECT]: 1 };
  controller.sample(1 / 60, CONTEXT);
  assert.ok(controller.poll().includes('camera'));
  values = { [PAD.RT]: 0 };
  assert.equal(controller.sample(1 / 60, CONTEXT).throttle, 0, 'RT no longer accelerates');
  assert.deepEqual(controller.connectedPad(), { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', kind: 'xbox' });
});

test('R336: the capture reports the key or button without binding it, and nothing reaches the menus meanwhile', async () => {
  let values: Record<number, number> = {};
  const controller = createInput({ getGamepads: () => [fakePad('DualSense Wireless Controller (Vendor: 054c)', values)] });
  controller.sample(1 / 60, CONTEXT);
  const key = controller.captureKey();
  assert.equal(controller.capturing, true);
  controller.handleKeyDown({ code: 'KeyI' });
  assert.equal(await key, 'KeyI');
  assert.deepEqual(controller.bindings.throttle, DEFAULT_BINDINGS.throttle, 'the draft is the screen\'s: nothing bound');
  assert.deepEqual(controller.poll(), [], 'the key pressed reached no menu');
  const cancelled = controller.captureKey();
  controller.handleKeyDown({ code: 'Escape' });
  assert.equal(await cancelled, null);
  // A pad button: A counts here (it is the throttle's fallback and can be mapped); START cancels.
  const button = controller.capturePad();
  values = { [PAD.A]: 1 };
  controller.sample(1 / 60, CONTEXT);
  assert.equal(await button, PAD.A);
  assert.ok(!controller.poll().includes('confirm'), 'A did not confirm in the menu');
  values = {};
  controller.sample(1 / 60, CONTEXT);
  const stopped = controller.capturePad();
  values = { [PAD.START]: 1 };
  controller.sample(1 / 60, CONTEXT);
  assert.equal(await stopped, null);
  const clicked = controller.captureKey();
  controller.cancelCapture();
  assert.equal(await clicked, null, 'a click elsewhere ends the wait');
  assert.equal(padKind('DualSense Wireless Controller (Vendor: 054c)'), 'playstation');
  assert.equal(padKind('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), 'xbox');
  assert.equal(padKind('8BitDo Pro 2 (STANDARD GAMEPAD Vendor: 2dc8)'), 'generic');
  // The device chosen gives the glyphs until another one is used.
  controller.preferDevice('gamepad');
  assert.equal(controller.padStyle, 'playstation');
  controller.handleKeyDown({ code: 'KeyW' });
  assert.equal(controller.padStyle, 'keyboard');
});

test('R336: the cursor walks the chips, crosses to the other column, skips the fixed pad cards, reaches tabs and buttons', () => {
  assert.equal(KEYBOARD_CARDS.length, 10);
  assert.equal(PAD_CARDS.length, 10);
  assert.deepEqual(firstFocus('keyboard'), { zone: 'cards', index: 0, slot: 0 });
  assert.deepEqual(firstFocus('gamepad'), { zone: 'cards', index: 1, slot: 0 }, 'VOLANTE is fixed');
  const go = (focus: Focus, edges: ('up' | 'down' | 'left' | 'right')[], device: 'keyboard' | 'gamepad') => edges.reduce((at, edge) => moveFocus(at, edge, device), focus);
  // ACELERAR #2 → past the edge: CÂMERA #0 (same row, other column); ← from there comes back to ACELERAR's last chip.
  assert.deepEqual(go({ zone: 'cards', index: 2, slot: 2 }, ['right'], 'keyboard'), { zone: 'cards', index: 8, slot: 0 });
  assert.deepEqual(go({ zone: 'cards', index: 8, slot: 0 }, ['left'], 'keyboard'), { zone: 'cards', index: 2, slot: 2 });
  assert.deepEqual(go(firstFocus('keyboard'), ['up'], 'keyboard'), { zone: 'tabs', index: 0 });
  assert.deepEqual(go({ zone: 'cards', index: 5, slot: 1 }, ['down'], 'keyboard'), { zone: 'buttons', index: 0 });
  assert.deepEqual(go({ zone: 'buttons', index: 0 }, ['left'], 'keyboard'), { zone: 'buttons', index: BUTTONS.length - 1 });
  // Pad: down from the rear-view binding skips PAUSA and MENUS to the buttons.
  assert.deepEqual(go(firstFocus('gamepad'), ['up'], 'gamepad'), { zone: 'tabs', index: 0 });
  assert.deepEqual(go({ zone: 'cards', index: 8, slot: 0 }, ['down'], 'gamepad'), { zone: 'buttons', index: BUTTONS.length - 1 });
  assert.deepEqual(go({ zone: 'cards', index: 4, slot: 1 }, ['right'], 'gamepad'), { zone: 'cards', index: 7, slot: 0 });
  assert.deepEqual(BUTTONS, ['save', 'defaults', 'guide', 'wheel', 'vehicle', 'back']);
});

test('R336: the draft, PADRÃO, the pad line and the markup (tabs, a card per action, a chip per slot, the question)', () => {
  const draft: ControlDraft = { device: 'keyboard', keyboard: assignKeySlot(mergeBindings(DEFAULT_BINDINGS), 'throttle', 0, 'KeyI')!, pad: mergePadBindings(DEFAULT_PAD_BINDINGS) };
  const saved: ControlDraft = { device: 'keyboard', keyboard: mergeBindings(DEFAULT_BINDINGS), pad: mergePadBindings(DEFAULT_PAD_BINDINGS) };
  assert.equal(sameDraft(draft, saved), false);
  assert.equal(sameDraft(factoryDraft(draft), saved), true, 'PADRÃO puts the factory keys of the device on show back');
  assert.deepEqual(factoryDraft({ ...draft, device: 'gamepad' }).keyboard, draft.keyboard, '…and leaves the other device alone');
  assert.deepEqual(chipLabels(draft, 'throttle', null), ['I', 'X', 'W']);
  assert.deepEqual(chipLabels({ ...draft, device: 'gamepad' }, 'throttle', { id: 'DualSense', kind: 'playstation' }), ['R2', '✕']);
  assert.deepEqual(chipLabels({ ...draft, device: 'gamepad' }, 'driftTap', null), ['', '']);
  assert.deepEqual(padStatus(null), { on: false, text: 'NO CONTROLLER · CONNECT AND PRESS A BUTTON' });
  assert.equal(padStatus({ id: 'x', kind: 'generic' }).text, 'CONTROLLER CONNECTED · GENERIC');
  const html = controlsBodyHtml({ draft, saved, focus: firstFocus('keyboard'), pad: null, capturing: false });
  assert.equal((html.match(/data-ctl-tab=/g) ?? []).length, 2);
  assert.equal((html.match(/class="cab-ctl-card[" ]/g) ?? []).length, 10);
  assert.equal((html.match(/data-ctl-slot=/g) ?? []).length, 30, 'three keys per keyboard action');
  assert.equal((html.match(/data-ctl-button=/g) ?? []).length, BUTTONS.length);
  assert.match(html, /data-r="ctlModal" hidden/);
  const pad = controlsBodyHtml({ draft: { ...draft, device: 'gamepad' }, saved, focus: firstFocus('gamepad'), pad: null, capturing: false });
  assert.equal((pad.match(/data-ctl-slot=/g) ?? []).length, 14, 'two buttons for each of the seven pad actions');
  assert.equal((pad.match(/data-ctl-fixed=/g) ?? []).length, 5, 'steering (stick, D-pad), START, A / B');
  // The device chosen is saved apart.
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value) };
  try {
    assert.equal(loadInputDevice(), 'keyboard');
    saveInputDevice('gamepad');
    assert.equal(store.get('rosso-input-device'), 'gamepad');
    assert.equal(loadInputDevice(), 'gamepad');
  } finally { delete (globalThis as { localStorage?: unknown }).localStorage; }
});

test('R336: CONTROLS replaces HOW TO PLAY on MODE SELECT, opens its screen, saves through the game, fits (one line per label)', () => {
  const menu = read('src', 'ui', 'arcadeMenu.ts');
  assert.match(menu, /\{ id: 'controls', label: 'CONTROLS', text:/);
  assert.doesNotMatch(menu, /id: 'howto'|label: 'HOW TO PLAY'|showControls/);
  assert.match(menu, /mode === 'controls' \? 'controls'/);
  assert.match(menu, /controls: 'CONTROLS'/);
  assert.match(menu, /if \(screen === 'controls'\) \{ if \(!ctl\.capturing\) ctlLeave\(\); return; \}/, 'ESC asks before leaving with changes');
  assert.doesNotMatch(menu, /SELECT_TIME[^\n]*controls/, 'no clock on CONTROLS');
  const main = read('src', 'main.ts');
  assert.match(main, /controlSetup: \{/);
  assert.match(main, /saveBindings\(controls\.bindings\);\n\s*controls\.setPadBindings\(padBindings\);\n\s*savePadBindings\(controls\.padBindings\);[\s\S]*?saveVehicleControls\(controls\.vehicleBindings\);[\s\S]*?saveInputDevice\(device\);/);
  assert.match(main, /controls\.preferDevice\(inputDevice\);/);
  assert.doesNotMatch(main, /showControls/);
  const css = read('src', 'styles', 'wangan.css');
  for (const selector of ['.cab-ctl-tab b', '.cab-ctl-name b', '.cab-ctl-chip b', '.cab-ctl-button b', '.cab-ctl-note', '.cab-ctl-ask > b', '.cab-ctl-pad']) {
    const rule = css.split('\n').find(line => line.startsWith(`${selector} {`));
    assert.ok(rule && /white-space: nowrap/.test(rule), `${selector}: one line`);
  }
  assert.match(read('development', 'headless', 'scenarios', 'controls.mjs'), /SALVAR[\s\S]*navigate\(\)[\s\S]*after reload/);
});

test('vehicle actions can be remapped, work with either chord order, and do not fire while held', () => {
  const defaults = normalizeVehicleControls();
  const mapped = editVehicleKey(editVehicleButton(defaults, 'modifier', PAD.B), 'doors', 'KeyJ');
  assert.equal(mapped.keys.hood, 'KeyH', 'the previous owner receives the key being replaced');
  assert.equal(mapped.pad.buttons.trunk, PAD.L3, 'the previous modifier becomes the secondary button');
  let held: number[] = [];
  let connected = true;
  const input = createInput({ vehicleBindings: mapped, getGamepads: () => connected ? [{
    id: 'Xbox Controller', index: 0, mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, (_, index) => ({ pressed: held.includes(index), value: index === PAD.RT ? .41 : Number(held.includes(index)), touched: false })),
  } as unknown as Gamepad] : [] });
  const frame = (buttons: number[]) => {
    held = buttons;
    assert.ok(Math.abs(input.sample(1 / 60, { ...CONTEXT, vehicleActions: () => true }).throttle - (connected ? .41 : 0)) < .01);
    return input.pollVehicleActions();
  };
  assert.deepEqual(frame([PAD.LEFT]), []);
  assert.deepEqual(frame([PAD.LEFT, PAD.B]), ['doors']);
  assert.deepEqual(frame([PAD.LEFT, PAD.B]), []);
  assert.deepEqual(frame([PAD.LEFT]), []);
  assert.deepEqual(frame([PAD.LEFT, PAD.B]), ['doors']);
  assert.deepEqual(frame([]), []);
  assert.deepEqual(frame([PAD.B]), []);
  assert.deepEqual(frame([PAD.B, PAD.LEFT]), ['doors']);
  connected = false;
  assert.deepEqual(frame([]), []);
  connected = true;
  assert.deepEqual(frame([]), []);
  assert.deepEqual(frame([PAD.B, PAD.LEFT]), ['doors']);
  input.handleKeyDown({ code: 'KeyJ' });
  assert.deepEqual(input.pollVehicleActions(), ['doors']);
});

test('vehicle capture accepts D-pad, translates Sony buttons and isolates generic layouts', async () => {
  const rawId = 'Generic USB Joystick';
  const settings = editVehicleButton(editVehicleButton(normalizeVehicleControls(), 'modifier', 19, rawId), 'hood', 21, rawId);
  assert.equal(vehiclePadFor(settings, rawId).buttons.hood, 21);
  assert.equal(vehiclePadFor(settings).buttons.hood, PAD.RIGHT);
  let id = 'DualSense Controller', standard = false, held: number[] = [];
  const input = createInput({ vehicleBindings: settings, getGamepads: () => [{
    id, index: 0, mapping: standard ? 'standard' : '', connected: true, axes: [0, 0, 0, -1, -1, 0, 0, 0, 0, 2],
    buttons: Array.from({ length: 24 }, (_, index) => ({ pressed: held.includes(index), value: Number(held.includes(index)), touched: false })),
  } as unknown as Gamepad] });
  const frame = (buttons: number[]) => {
    held = buttons;
    input.sample(1 / 60, { ...CONTEXT, vehicleActions: () => true });
    return input.pollVehicleActions();
  };
  assert.deepEqual(frame([10, 1]), ['windows']); // legacy Sony index 1 is Cross, the canonical A
  standard = true;
  frame([]);
  const direction = input.capturePad(true);
  assert.deepEqual(frame([PAD.DOWN]), []);
  assert.equal(await direction, PAD.DOWN);
  id = rawId; standard = false;
  assert.deepEqual(frame([19, 21]), ['hood']);
  assert.equal(input.connectedPad()?.raw, true);
  frame([]);
  const rawButton = input.capturePad(true);
  assert.deepEqual(frame([22]), []);
  assert.equal(await rawButton, 22);
});
