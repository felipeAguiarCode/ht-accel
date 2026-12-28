/**
 * Control diagrams drawn here (R185, R187): a game controller in line art (the usual dual-stick layout with the
 * offset sticks, no logos) and a miniature keyboard. Both come with the player's own bindings: the pad's gear
 * buttons and every keyboard key follow what was set in the pause menu. Pure string builders (SVG markup), so
 * the loading screen, the controller toast and the tests share them.
 */
import { PAD, keyLabel, mergePadBindings, padButtonLabel, type Action, type Bindings, type PadBindings, type PadStyle } from '../input';

export interface Point { x: number; y: number }

/** Where each part of the controller sits in its 320 × 220 drawing. */
export const PAD_POINTS = {
  LT: { x: 82, y: 21 }, RT: { x: 238, y: 21 }, LB: { x: 80, y: 41 }, RB: { x: 240, y: 41 },
  LS: { x: 96, y: 92 }, RS: { x: 198, y: 140 }, DPAD: { x: 122, y: 140 },
  A: { x: 240, y: 114 }, B: { x: 263, y: 91 }, X: { x: 217, y: 91 }, Y: { x: 240, y: 68 },
  VIEW: { x: 140, y: 88 }, MENU: { x: 180, y: 88 }, GUIDE: { x: 160, y: 62 },
} as const;
export type PadPart = keyof typeof PAD_POINTS;

/** Standard-layout button index → part of the drawing. */
const BUTTON_PART: Record<number, PadPart> = {
  [PAD.A]: 'A', [PAD.B]: 'B', [PAD.X]: 'X', [PAD.Y]: 'Y', [PAD.LB]: 'LB', [PAD.RB]: 'RB', [PAD.LT]: 'LT', [PAD.RT]: 'RT',
  12: 'DPAD', 13: 'DPAD', 14: 'DPAD', 15: 'DPAD', [PAD.SELECT]: 'VIEW', [PAD.START]: 'MENU', [PAD.L3]: 'LS', [PAD.R3]: 'RS',
};

const OUTLINE = 'M160 46C205 46 232 41 252 48C282 57 297 84 305 122C313 163 316 197 292 207C270 215 252 197 238 177C226 160 208 157 160 157'
  + 'C112 157 94 160 82 177C68 197 50 215 28 207C4 197 7 163 15 122C23 84 38 57 68 48C88 41 115 46 160 46Z';

/**
 * The controller in line art. `hot` parts are drawn lit (the ones a callout points at); face buttons carry the
 * pad family's glyphs (A B X Y or ✕ ○ □ △).
 */
export function padArt(style: PadStyle, hot: ReadonlySet<PadPart> = new Set(), size = 320): string {
  const p = PAD_POINTS;
  const cls = (part: PadPart) => hot.has(part) ? ' class="hot"' : '';
  const face = (part: 'A' | 'B' | 'X' | 'Y', index: number) => `<g${cls(part)}><circle cx="${p[part].x}" cy="${p[part].y}" r="10.5"/>`
    + `<text x="${p[part].x}" y="${p[part].y + 4.2}" text-anchor="middle">${padButtonLabel(index, style === 'playstation' ? 'playstation' : 'xbox')}</text></g>`;
  const stick = (part: 'LS' | 'RS') => `<g${cls(part)}><circle cx="${p[part].x}" cy="${p[part].y}" r="21"/><circle cx="${p[part].x}" cy="${p[part].y}" r="13"/></g>`;
  const d = p.DPAD;
  const arm = 8.5, reach = 23;
  const dpad = `M${d.x - arm} ${d.y - reach}H${d.x + arm}V${d.y - arm}H${d.x + reach}V${d.y + arm}H${d.x + arm}V${d.y + reach}H${d.x - arm}V${d.y + arm}H${d.x - reach}V${d.y - arm}H${d.x - arm}Z`;
  return `<svg class="pad-art" viewBox="0 0 320 220" width="${size}" height="${Math.round(size * 220 / 320)}" aria-hidden="true">
    <g${cls('LT')}><rect x="${p.LT.x - 20}" y="${p.LT.y - 12}" width="40" height="22" rx="9"/></g>
    <g${cls('RT')}><rect x="${p.RT.x - 20}" y="${p.RT.y - 12}" width="40" height="22" rx="9"/></g>
    <g${cls('LB')}><path d="M50 56C58 42 82 34 110 38"/></g>
    <g${cls('RB')}><path d="M270 56C262 42 238 34 210 38"/></g>
    <path class="pad-body" d="${OUTLINE}"/>
    ${stick('LS')}${stick('RS')}
    <g${cls('DPAD')}><path d="${dpad}"/></g>
    ${face('A', PAD.A)}${face('B', PAD.B)}${face('X', PAD.X)}${face('Y', PAD.Y)}
    <g${cls('VIEW')}><rect x="${p.VIEW.x - 7}" y="${p.VIEW.y - 4.5}" width="14" height="9" rx="4.5"/></g>
    <g${cls('MENU')}><rect x="${p.MENU.x - 7}" y="${p.MENU.y - 4.5}" width="14" height="9" rx="4.5"/></g>
    <circle class="pad-guide" cx="${p.GUIDE.x}" cy="${p.GUIDE.y}" r="9"/>
  </svg>`;
}

export interface Callout { part: PadPart; label: string; keys?: string }

/**
 * What the pad does in a race, with the player's buttons (R179 gears; R336 every mapped action, from CONTROLS). A
 * partial set (the gears only) is completed with the defaults, as a save from before R336 is.
 */
export function padCallouts(style: PadStyle, given: Partial<PadBindings>): Callout[] {
  const padBindings = mergePadBindings(given);
  const named = (index: number) => padButtonLabel(index, style === 'playstation' ? 'playstation' : 'xbox');
  const part = (index: number): PadPart => BUTTON_PART[index] ?? 'X';
  const first = (indices: number[], fallback: number) => indices[0] ?? fallback;
  const labels = (indices: number[]) => indices.map(named).join(' / ');
  const up = first(padBindings.shiftUp, PAD.RB);
  const down = first(padBindings.shiftDown, PAD.LB);
  const throttle = first(padBindings.throttle, PAD.RT);
  const brake = first(padBindings.brake, PAD.LT);
  const camera = first(padBindings.camera, PAD.SELECT);
  const list: Callout[] = [
    { part: part(throttle), label: 'THROTTLE', keys: labels(padBindings.throttle) },
    { part: part(brake), label: 'BRAKE · TAP TO DRIFT', keys: labels(padBindings.brake) },
    { part: 'LS', label: 'STEER', keys: 'STICK / D-PAD' },
    { part: part(up), label: 'SHIFT UP', keys: labels(padBindings.shiftUp) },
    { part: part(down), label: 'SHIFT DOWN', keys: labels(padBindings.shiftDown) },
    { part: part(camera), label: 'CAMERA', keys: labels(padBindings.camera) },
    { part: 'MENU', label: 'PAUSE', keys: named(PAD.START) },
  ];
  // The handbrake only when the player gave it a button (the pad has none by default).
  if (padBindings.driftTap.length) list.splice(2, 0, { part: part(padBindings.driftTap[0]), label: 'HANDBRAKE', keys: labels(padBindings.driftTap) });
  if (padBindings.rearView.length) list.push({ part: part(padBindings.rearView[0]), label: 'LOOK BACK', keys: labels(padBindings.rearView) });
  return list;
}

/**
 * The controller with its callouts: labels in two columns (left side parts to the left, right side ones to the
 * right), each joined to its part by a leader line. viewBox wide enough for the labels.
 */
export function padDiagram(style: PadStyle, callouts: readonly Callout[]): string {
  const hot = new Set(callouts.map(callout => callout.part));
  // Top to bottom, and of two parts at about the same height the one nearer the column first: the leader lines
  // then fan out without crossing (B above X, X above START on the right).
  const order = (side: -1 | 1) => (a: Callout, b: Callout) => {
    const key = (callout: Callout) => PAD_POINTS[callout.part].y + side * -0.75 * PAD_POINTS[callout.part].x;
    return key(a) - key(b);
  };
  const left = callouts.filter(callout => PAD_POINTS[callout.part].x < 160).sort(order(-1));
  const right = callouts.filter(callout => PAD_POINTS[callout.part].x >= 160).sort(order(1));
  const column = (items: Callout[], side: -1 | 1) => {
    const gap = 200 / Math.max(1, items.length);
    return items.map((callout, index) => {
      const point = PAD_POINTS[callout.part];
      const y = 18 + gap * index + gap / 2 - 8;
      const edge = side < 0 ? -18 : 338;
      const textX = side < 0 ? -24 : 344;
      const anchor = side < 0 ? 'end' : 'start';
      return `<path class="lead" d="M${point.x} ${point.y}L${side < 0 ? Math.min(point.x - 14, 30) : Math.max(point.x + 14, 290)} ${y}H${edge}"/>`
        + `<circle class="lead-dot" cx="${point.x}" cy="${point.y}" r="2.4"/>`
        + `<text class="call" x="${textX}" y="${y - 2}" text-anchor="${anchor}">${callout.label}</text>`
        + (callout.keys ? `<text class="call-key" x="${textX}" y="${y + 12}" text-anchor="${anchor}">${callout.keys}</text>` : '');
    }).join('');
  };
  const art = padArt(style, hot).replace(/<svg[^>]*>/, '<g class="pad-art">').replace('</svg>', '</g>');
  return `<svg class="pad-diagram" viewBox="-200 -6 720 232" aria-hidden="true">${art}${column(left, -1)}${column(right, 1)}</svg>`;
}

// ---------------------------------------------------------------------------------------------- keyboard

/** Rows of the miniature keyboard: code and width in key units (1 = a letter key). */
const KEY_ROWS: [string, number][][] = [
  [['Escape', 1], ['Digit1', 1], ['Digit2', 1], ['Digit3', 1], ['Digit4', 1], ['Digit5', 1], ['Digit6', 1], ['Digit7', 1], ['Digit8', 1], ['Digit9', 1], ['Digit0', 1], ['Backspace', 2]],
  [['Tab', 1.5], ['KeyQ', 1], ['KeyW', 1], ['KeyE', 1], ['KeyR', 1], ['KeyT', 1], ['KeyY', 1], ['KeyU', 1], ['KeyI', 1], ['KeyO', 1], ['KeyP', 1], ['Enter', 1.5]],
  [['CapsLock', 1.75], ['KeyA', 1], ['KeyS', 1], ['KeyD', 1], ['KeyF', 1], ['KeyG', 1], ['KeyH', 1], ['KeyJ', 1], ['KeyK', 1], ['KeyL', 1], ['Semicolon', 1], ['Quote', 1.25]],
  [['ShiftLeft', 2.25], ['KeyZ', 1], ['KeyX', 1], ['KeyC', 1], ['KeyV', 1], ['KeyB', 1], ['KeyN', 1], ['KeyM', 1], ['Comma', 1], ['Period', 1], ['ShiftRight', 1.75]],
  [['ControlLeft', 1.5], ['AltLeft', 1.25], ['Space', 6.25], ['AltRight', 1.25], ['ControlRight', 1.75]],
];
const ARROWS: [string, number, number][] = [['ArrowUp', 1, 3], ['ArrowLeft', 0, 4], ['ArrowDown', 1, 4], ['ArrowRight', 2, 4]];
const SHORT: Record<string, string> = {
  Escape: 'ESC', Backspace: '⌫', Tab: 'TAB', Enter: '↵', CapsLock: 'CAPS', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ControlLeft: 'CTRL',
  ControlRight: 'CTRL', AltLeft: 'ALT', AltRight: 'ALT', Space: '', Semicolon: ';', Quote: "'", Comma: ',', Period: '.',
};

/** The actions on the loading screen's keyboard, grouped by colour (steering shares one entry). */
export const KEY_GROUPS: { id: string; label: string; actions: Action[]; tone: string }[] = [
  { id: 'throttle', label: 'THROTTLE', actions: ['throttle'], tone: '#3dff9a' },
  { id: 'brake', label: 'BRAKE · TAP TO DRIFT', actions: ['brake'], tone: '#ff5b6e' },
  { id: 'steer', label: 'STEER', actions: ['steerLeft', 'steerRight'], tone: '#29e7ff' },
  { id: 'shiftUp', label: 'SHIFT UP', actions: ['shiftUp'], tone: '#ffe14d' },
  { id: 'shiftDown', label: 'SHIFT DOWN', actions: ['shiftDown'], tone: '#ff9a3c' },
  { id: 'camera', label: 'CAMERA', actions: ['camera'], tone: '#b48cff' },
  { id: 'driftTap', label: 'HANDBRAKE', actions: ['driftTap'], tone: '#f4a1ab' },
  { id: 'rearView', label: 'REAR VIEW', actions: ['rearView'], tone: '#84c9ef' },
  { id: 'pause', label: 'PAUSE', actions: ['pause'], tone: '#ffffff' },
];

/** Which colour group each bound key belongs to (the first group that claims it). */
export function keyTones(bindings: Bindings): Map<string, string> {
  const tones = new Map<string, string>();
  for (const group of KEY_GROUPS) for (const action of group.actions) for (const code of bindings[action] ?? []) if (!tones.has(code)) tones.set(code, group.id);
  return tones;
}

/** The miniature keyboard with the bound keys lit in their group's colour. */
export function keyboardArt(bindings: Bindings): string {
  const tones = keyTones(bindings);
  const tone = (id: string | undefined) => KEY_GROUPS.find(group => group.id === id)?.tone;
  const unit = 30, gap = 4;
  const keys: string[] = [];
  const key = (code: string, x: number, y: number, width: number) => {
    const group = tones.get(code);
    const color = tone(group);
    const label = SHORT[code] ?? keyLabel(code);
    keys.push(`<g class="key${color ? ' hot' : ''}"${color ? ` style="--tone:${color}"` : ''}><rect x="${x}" y="${y}" width="${width * unit - gap}" height="${unit - gap}" rx="5"/>`
      + (label ? `<text x="${x + (width * unit - gap) / 2}" y="${y + 17.5}" text-anchor="middle">${label}</text>` : '') + '</g>');
  };
  KEY_ROWS.forEach((row, r) => {
    let x = 0;
    for (const [code, width] of row) { key(code, x, r * unit, width); x += width * unit; }
  });
  const arrowsX = 15.4 * unit;
  for (const [code, column, row] of ARROWS) key(code, arrowsX + column * unit, row * unit, 1);
  return `<svg class="kb-art" viewBox="-6 -6 ${18.6 * unit + 12} ${5 * unit + 12}" aria-hidden="true"><rect class="kb-case" x="-6" y="-6" width="${18.6 * unit + 12}" height="${5 * unit + 12}" rx="10"/>${keys.join('')}</svg>`;
}

/** Legend rows for the keyboard: group colour, label and the keys bound to it (labels the player reads). */
export function keyLegend(bindings: Bindings): { label: string; tone: string; keys: string }[] {
  return KEY_GROUPS.map(group => {
    const codes = [...new Set(group.actions.flatMap(action => bindings[action] ?? []))];
    return { label: group.label, tone: group.tone, keys: codes.map(keyLabel).join(' · ') || '—' };
  }).filter(row => row.keys !== '—');
}
