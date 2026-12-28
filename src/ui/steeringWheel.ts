/**
 * The steering wheel of the ARCADE MODE screen (R303): the top half of a sports wheel at the bottom centre of the
 * screen, as on the highway cabinets' mode select, turning when the player moves left or right.
 *
 * Original drawing (no asset from any game or maker): a leather rim with perforated grips at nine and three, red
 * stitching and a gold band at twelve; a carbon bridge with ten shift-light LEDs over the hub; three brushed-metal
 * spokes with carbon inlays and an arrow button on each side spoke; the hub with a plain chevron badge (no text, R306).
 *
 * Three SVG layers share one 220 × 220 box centred on the hub (the rim's outer edge is at radius 100):
 * - behind: the soft shadow, which stays put;
 * - the wheel itself, which the menu turns (`--steer` on the wheel element);
 * - in front: the light on the rim (it stays on top whatever the angle), the glow while it turns, the sweep of light
 *   along the rim on each move and the two curved arrows, which are buttons.
 *
 * Two pedals flank it (R304, the cabinet's controls): the brake at left goes back, the accelerator at right decides; each
 * sinks and lights while it is pressed.
 *
 * The motion is a spring (`stepWheel`): the live steering input (keys held, the pad's stick, a mouse drag) turns it as
 * far as it is pushed, and let go it comes back to the centre. R333: critically damped, with no kick on a menu move
 * (R303 swung it most of the way out and let it spring back past the centre): moving between the options never
 * shakes it.
 */

/** Spring and limits of the menu wheel. */
export const WHEEL = {
  /** Degrees at full lock. */
  maxAngle: 78,
  /** Spring stiffness (1/s²) and damping (1/s): critical (2√stiffness), so it never swings past where it goes (R333). */
  stiffness: 150,
  damping: 24.5,
  /** Integration step (s). */
  step: 1 / 120,
  /** LEDs on the bridge; half of them light per side, from the centre out, as the wheel turns. */
  leds: 10,
} as const;

export interface WheelState {
  /** Degrees, positive = clockwise (turning right). */
  angle: number;
  /** Degrees per second. */
  velocity: number;
}

export function createWheel(): WheelState {
  return { angle: 0, velocity: 0 };
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/**
 * Advances the spring by `dt` seconds toward the steering input (−1 left … 1 right); returns the angle. Semi-implicit
 * Euler in fixed steps, so a long frame cannot make it explode.
 */
export function stepWheel(state: WheelState, steer: number, dt: number): number {
  let left = clamp(dt, 0, 0.25);
  while (left > 1e-9) {
    const h = Math.min(WHEEL.step, left);
    left -= h;
    const target = clamp(steer, -1, 1) * WHEEL.maxAngle;
    state.velocity += (WHEEL.stiffness * (target - state.angle) - WHEEL.damping * state.velocity) * h;
    state.angle += state.velocity * h;
  }
  // At rest: settle exactly on the target, so the page stops writing the angle.
  const target = clamp(steer, -1, 1) * WHEEL.maxAngle;
  if (Math.abs(state.angle - target) < 0.05 && Math.abs(state.velocity) < 1) { state.angle = target; state.velocity = 0; }
  return state.angle;
}

/** LEDs lit for an angle: the side (−1, 0, 1) and how many from the centre out (0 … leds / 2). */
export function wheelLeds(angle: number): { side: number; count: number } {
  const count = Math.round(Math.min(1, Math.abs(angle) / WHEEL.maxAngle) * (WHEEL.leds / 2));
  return { side: count ? Math.sign(angle) : 0, count };
}

// ---------- drawing ----------

const f = (value: number) => Number(value.toFixed(2));
const polar = (radius: number, degrees: number): [number, number] => {
  const a = degrees * Math.PI / 180;
  return [f(radius * Math.cos(a)), f(radius * Math.sin(a))];
};
/** An arc path from `from` to `to` degrees (0 = right, clockwise, as SVG's y points down). */
function arc(radius: number, from: number, to: number): string {
  const [x0, y0] = polar(radius, from);
  const [x1, y1] = polar(radius, to);
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  return `M${x0} ${y0}A${radius} ${radius} 0 ${large} ${to > from ? 1 : 0} ${x1} ${y1}`;
}
/** A ring sector between two radii. */
function sector(inner: number, outer: number, from: number, to: number): string {
  const [x0, y0] = polar(outer, from);
  const [x1, y1] = polar(outer, to);
  const [x2, y2] = polar(inner, to);
  const [x3, y3] = polar(inner, from);
  return `M${x0} ${y0}A${outer} ${outer} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${inner} ${inner} 0 0 0 ${x3} ${y3}Z`;
}
/** A curved arrow just outside the rim, its head at `to`. */
function curvedArrow(from: number, to: number): string {
  const radius = 107;
  const [x, y] = polar(radius, to);
  const a = to * Math.PI / 180;
  const along = Math.sign(to - from);
  const tangent: [number, number] = [-Math.sin(a) * along, Math.cos(a) * along];
  const normal: [number, number] = [Math.cos(a), Math.sin(a)];
  const tip = [f(x + tangent[0] * 9), f(y + tangent[1] * 9)];
  const outer = [f(x + normal[0] * 6.5), f(y + normal[1] * 6.5)];
  const inner = [f(x - normal[0] * 6.5), f(y - normal[1] * 6.5)];
  return `<path class="cws-arrow-hit" d="${arc(radius, from, to)}"/><path class="cws-arrow-line" d="${arc(radius, from, to)}"/><path class="cws-arrow-head" d="M${tip.join(' ')}L${outer.join(' ')}L${inner.join(' ')}Z"/>`;
}

/** LED angles across the bridge, left to right. */
export const LED_ANGLES: readonly number[] = Array.from({ length: WHEEL.leds }, (_, index) => -138 + index * 96 / (WHEEL.leds - 1));
/** LED colour by distance from the centre: green, yellow, amber, red, then blue at the ends. */
const LED_TONES = ['b', 'r', 'a', 'y', 'g', 'g', 'y', 'a', 'r', 'b'] as const;

const SPOKE_LEFT = 'M-30 -9C-45 -12 -62 -16 -81 -15L-81 17C-62 18 -45 16 -31 14Z';
const INLAY_LEFT = 'M-36 -4.5C-48 -6.5 -60 -8.5 -74 -8.5L-74 10.5C-60 11.5 -48 10.5 -37 8.5Z';
/** Right-hand copies of the left spoke paths (x mirrored). */
const flipX = (path: string) => {
  let index = 0;
  return path.replace(/-?\d+(?:\.\d+)?/g, value => (index++ % 2 === 0 ? String(-Number(value)) : value));
};

/** The wheel's three layers (see the module comment). */
export function steeringWheelHtml(): string {
  const leds = LED_ANGLES.map((angle, index) => {
    const [x, y] = polar(45, angle);
    return `<circle class="cw-led ${LED_TONES[index]}" data-led="${index}" cx="${x}" cy="${y}" r="3.7"/>`;
  }).join('');
  const seams = [145, 215, -35, 35].map(angle => {
    const [x0, y0] = polar(79.6, angle);
    const [x1, y1] = polar(98.6, angle);
    return `<path class="cw-seam" d="M${x0} ${y0}L${x1} ${y1}"/>`;
  }).join('');
  const button = (side: -1 | 1) => {
    const cx = 56 * side;
    const head = `M${cx + 3.2 * side} 1L${cx - 2.6 * side} -3.4L${cx - 2.6 * side} 5.4Z`;
    return `<circle class="cw-button" cx="${cx}" cy="1" r="6.6"/><path class="cw-button-arrow ${side < 0 ? 'l' : 'r'}" d="${head}"/>`;
  };
  return `<div class="cab-wheel" data-r="wheel" aria-hidden="true">
    <svg class="cab-wheel-layer cab-wheel-back" viewBox="-110 -110 220 220" focusable="false">
      <defs><filter id="cws-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>
      <circle class="cws-shadow" r="90" transform="translate(0 7)" filter="url(#cws-blur)"/>
    </svg>
    <svg class="cab-wheel-layer cab-wheel-turn" viewBox="-110 -110 220 220" focusable="false">
      <defs>
        <pattern id="cw-perf" width="3.4" height="3.4" patternUnits="userSpaceOnUse"><rect width="3.4" height="3.4" fill="#1d1e23"/><circle cx="1.7" cy="1.7" r=".72" fill="#070709"/></pattern>
        <pattern id="cw-carbon" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#15171b"/><rect width="2" height="2" fill="#262a31"/><rect x="2" y="2" width="2" height="2" fill="#262a31"/></pattern>
        <linearGradient id="cw-metal" x1="0" y1="-18" x2="0" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#e9edf2"/><stop offset=".35" stop-color="#9aa1ab"/><stop offset=".55" stop-color="#5d636c"/><stop offset="1" stop-color="#c3c9d1"/></linearGradient>
        <linearGradient id="cw-metal-v" x1="-20" y1="0" x2="20" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#7d848e"/><stop offset=".45" stop-color="#e3e8ee"/><stop offset=".6" stop-color="#9ba2ac"/><stop offset="1" stop-color="#5a6069"/></linearGradient>
        <radialGradient id="cw-hub" cx="0" cy="-8" r="38" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a3e46"/><stop offset=".7" stop-color="#1b1d22"/><stop offset="1" stop-color="#0e0f12"/></radialGradient>
        <linearGradient id="cw-gold" x1="0" y1="-100" x2="0" y2="-78" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff2a0"/><stop offset=".45" stop-color="#ffc21a"/><stop offset="1" stop-color="#c97a00"/></linearGradient>
      </defs>
      <path class="cw-spoke" d="${SPOKE_LEFT}"/><path class="cw-inlay" d="${INLAY_LEFT}"/>
      <path class="cw-spoke" d="${flipX(SPOKE_LEFT)}"/><path class="cw-inlay" d="${flipX(INLAY_LEFT)}"/>
      <path class="cw-spoke cw-spoke-low" d="M-11 30C-13 50 -17 66 -19 81L19 81C17 66 13 50 11 30Z"/><path class="cw-inlay" d="M-6 40C-7.5 54 -10 66 -11.5 76L11.5 76C10 66 7.5 54 6 40Z"/>
      <path class="cw-bridge" d="${sector(34, 55, -150, -30)}"/><path class="cw-bridge-edge" d="${arc(54, -148, -32)}"/>
      ${leds}
      ${button(-1)}${button(1)}
      <circle class="cw-rim" r="89"/>
      <path class="cw-grip" d="${arc(89, 145, 215)}"/><path class="cw-grip" d="${arc(89, -35, 35)}"/>
      ${seams}
      <circle class="cw-stitch" r="81.2"/><circle class="cw-stitch" r="96.8"/>
      <path class="cw-mark" d="${arc(89, -95.5, -84.5)}"/>
      <circle class="cw-rim-edge" r="99"/><circle class="cw-rim-edge" r="79.2"/>
      <circle class="cw-hub" r="33"/><circle class="cw-hub-ring" r="26.5"/>
      <g class="cw-badge"><path d="M-13 -6L0 -14L13 -6L8.6 -6L0 -10.6L-8.6 -6Z"/><path d="M-10 0L0 -6.2L10 0L6.4 0L0 -3.6L-6.4 0Z"/></g>
    </svg>
    <svg class="cab-wheel-layer cab-wheel-front" viewBox="-110 -110 220 220" focusable="false">
      <defs>
        <linearGradient id="cws-sheen" x1="0" y1="-100" x2="0" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".2" stop-color="#fff" stop-opacity=".14"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/></linearGradient>
      </defs>
      <circle class="cws-glow" r="89"/>
      <circle class="cws-sheen" r="93"/><circle class="cws-lip" r="82"/>
      <circle class="cws-sweep" r="99" pathLength="360"/>
      <g class="cws-arrow l" data-wheel-step="-1">${curvedArrow(-122, -154)}</g>
      <g class="cws-arrow r" data-wheel-step="1">${curvedArrow(-58, -26)}</g>
    </svg>
  </div>`;
}

/** A pedal under the wheel (R304): the brake (back) at left, the accelerator (decide) at right. */
export function pedalHtml(kind: 'brake' | 'accel'): string {
  const accel = kind === 'accel';
  // Seen from the seat, so the far (top) edge is narrower: the accelerator a tall organ pedal hinged on the floor,
  // the brake a wide pad hanging from its arm. Brushed metal round a ribbed black rubber insert, four screws.
  const top = accel ? -38 : -18, bottom = accel ? 32 : 22;
  const topHalf = accel ? 11 : 17, bottomHalf = accel ? 15 : 21;
  const plate = (inset: number) => {
    const t = top + inset, b = bottom - inset, th = topHalf - inset, bh = bottomHalf - inset;
    return `M${-th} ${t}L${th} ${t}Q${th + 3} ${t} ${th + 3} ${t + 3}L${bh} ${b - 3}Q${bh} ${b} ${bh - 3} ${b}L${-bh + 3} ${b}Q${-bh} ${b} ${-bh} ${b - 3}L${-th - 3} ${t + 3}Q${-th - 3} ${t} ${-th} ${t}Z`;
  };
  const ribCount = accel ? 9 : 5;
  const ribs = Array.from({ length: ribCount }, (_, index) => {
    const y = top + 9 + index * (bottom - top - 18) / (ribCount - 1);
    const half = topHalf - 6 + (bottomHalf - topHalf) * (y - top) / (bottom - top);
    return `<path class="cp-rib" d="M${f(-half)} ${f(y)}H${f(half)}"/><path class="cp-rib-light" d="M${f(-half)} ${f(y - 1.6)}H${f(half)}"/>`;
  }).join('');
  const screws = [[-1, top + 3.2], [1, top + 3.2], [-1, bottom - 3.2], [1, bottom - 3.2]].map(([side, y]) => {
    const half = topHalf + (bottomHalf - topHalf) * (y - top) / (bottom - top) - 1.6;
    return `<circle class="cp-screw" cx="${f(side * half)}" cy="${f(y)}" r="1.3"/>`;
  }).join('');
  const mount = accel
    ? '<rect class="cp-hinge" x="-10" y="33" width="20" height="8" rx="2"/>'
    : '<path class="cp-arm" d="M-3.5 -46L3.5 -46L4 -19L-4 -19Z"/>';
  return `<div class="cab-pedal" data-pedal="${kind}" data-r="${kind}Pedal">
    <svg class="cab-pedal-art" viewBox="-30 -46 60 92" focusable="false" aria-hidden="true">
      <defs><linearGradient id="cp-metal-${kind}" x1="-22" y1="0" x2="22" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#5f666f"/><stop offset=".48" stop-color="#f1f4f8"/><stop offset=".56" stop-color="#b8bfc8"/><stop offset="1" stop-color="#5f666f"/></linearGradient></defs>
      ${mount}
      <g class="cp-press"><path class="cp-plate" fill="url(#cp-metal-${kind})" d="${plate(0)}"/><path class="cp-rubber" d="${plate(4)}"/>${ribs}${screws}</g>
    </svg>
    <span class="cab-pedal-cap"><kbd data-r="${kind}Key"></kbd><b>${accel ? 'ACCEL' : 'BRAKE'}</b></span>
  </div>`;
}
