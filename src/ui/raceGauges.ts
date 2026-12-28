/**
 * The race instrument cluster (R400): a round translucent tachometer, the gear arc hugging its left side with a
 * black plate that travels from gear to gear, the AT/MT tab and an amber seven-segment speed box tucked under the
 * dial. The layout, the share of the screen and the timings were measured frame by frame (60 fps) on the arcade
 * racer the player pointed to; the drawing is our own (docs/verification.md, R400).
 *
 * One coordinate space for every part: the dial's radius is 100 and its centre is (CX, CY).
 */
import type { CurveWarning } from '../curveWarnings';
import type { GameState } from '../game';
import { carMeter, limiterRpm, stepNeedle, sweepShare, type MeterType, type Needle } from './meters';

const CX = 214;
const CY = 148;
const VIEW = '0 0 318 252';
/** Zero points straight down; the last number is at three o'clock. */
const START = 270;
const SWEEP = 270;
/** The gear arc, in degrees (180 is nine o'clock), from first gear to the last. */
const GEARS = { from: 184, to: 106, inner: 103, outer: 138 } as const;

/** Seconds from the gear change: the number fades, the blank plate slides, waits, and the new number comes up. */
export const SHIFT_ANIMATION = { fade: .035, slideFrom: .05, slideTo: .1, number: .2, end: .235 } as const;
/** On a downshift the needle dips to this share of its reading before it climbs to the new revs. */
export const DOWNSHIFT_DIP = { seconds: .17, share: .72 } as const;
/** Critically damped: a 3000 rpm drop takes a tenth of a second and never overshoots. */
const TACH_SPRING = { omega: 42, zeta: 1 };
const GHOST_STEP = 1 / 60;

const arrow = (side: 'left' | 'right') => {
  const x = CX + (side === 'left' ? -41.5 : 41.5), d = side === 'left' ? 1 : -1;
  const path = `M${x - 11 * d} ${CY}L${x - d} ${CY - 9}V${CY - 4.6}H${x + 11 * d}V${CY + 4.6}H${x - d}V${CY + 9}Z`;
  return `<g class="rh-turn" data-side="${side}"><path d="${path}"/><path class="rh-turn-lit" d="${path}"/></g>`;
};

export const GAUGE_MARKUP = `
  <div class="rh-cluster" data-k="cluster" aria-label="Instrumentos">
    <div class="rh-gear" data-k="gearRail" aria-label="Marcha">
      <svg viewBox="${VIEW}" aria-hidden="true">
        <g data-k="gearSteps"></g>
        <path class="rh-gear-plate" data-k="plate"/>
        <text class="rh-gear-now" data-k="gear" text-anchor="middle">1</text>
        <path class="rh-trans-tab" d="M67.7 163.4H113.1L118.9 185H72Z"/>
        <text class="rh-trans" data-k="trans" x="93" y="180.4" text-anchor="middle">MT</text>
      </svg>
    </div>
    <div class="rh-tach-readout" aria-label="Velocidade em quilômetros por hora">
      <svg viewBox="${VIEW}" aria-hidden="true">
        <path class="rh-speed-box" d="M12.5 188.8H119.4A103 103 0 0 0 146.5 225.8L149.1 230V241Q149.1 246.9 143 246.9H12.5Q6.5 246.9 6.5 241V194.8Q6.5 188.8 12.5 188.8Z"/>
        <text class="rh-speed-off" x="117" y="240.6" text-anchor="end">888</text>
        <text class="rh-speed-on" data-k="speed" x="117" y="240.6" text-anchor="end">000</text>
        <text class="rh-speed-unit" x="147" y="243.4" text-anchor="end">km/h</text>
      </svg>
    </div>
    <div class="rh-revs" data-k="revs" aria-label="Conta-giros">
      <svg viewBox="${VIEW}" data-k="revsSvg" aria-hidden="true"></svg>
      <svg viewBox="${VIEW}" aria-hidden="true">
        ${arrow('left')}${arrow('right')}
        <g data-k="ghosts">${'<path class="rh-needle-ghost"/>'.repeat(4)}</g>
        <path class="rh-needle" data-k="needle"/>
        <circle class="rh-needle-hub" cx="${CX}" cy="${CY}" r="12.6"/>
      </svg>
    </div>
    <div class="rh-rev-lamp" aria-hidden="true">
      <svg viewBox="${VIEW}"><circle cx="${CX - 42.5}" cy="${CY + 26}" r="6"/><text x="${CX - 33}" y="${CY + 30.6}">REV</text></svg>
    </div>
    <div class="rh-shift" data-k="shift" aria-live="polite"></div>
  </div>`;

/** A point `radius` from the dial's centre, `degrees` counter-clockwise from three o'clock. */
function polar(radius: number, degrees: number): string {
  const angle = degrees * Math.PI / 180;
  return `${(CX + Math.cos(angle) * radius).toFixed(2)} ${(CY - Math.sin(angle) * radius).toFixed(2)}`;
}
const dialAngle = (share: number) => START - share * SWEEP;

/** Where a gear sits on the arc (degrees); every gearbox fills the same arc. */
export function gearAngle(gear: number, gears: number): number {
  return GEARS.from - (gear - .5) * (GEARS.from - GEARS.to) / gears;
}

/** The gear number's opacity and the plate's travel (0..1), `t` seconds after a gear change. */
export function shiftPose(t: number): { number: number; travel: number; showsNew: boolean } {
  const { fade, slideFrom, slideTo, number, end } = SHIFT_ANIMATION;
  const slide = Math.max(0, Math.min(1, (t - slideFrom) / (slideTo - slideFrom)));
  return {
    number: t < fade ? 1 - t / fade : Math.max(0, Math.min(1, (t - number) / (end - number))),
    travel: slide * slide * (3 - 2 * slide),
    showsNew: t >= number,
  };
}

/** The black plate, drawn at nine o'clock: a block outside the arc with a tab that reaches the dial. */
const PLATE = `M${polar(149, 171.6)}L${polar(149, 186.3)}L${polar(104, 188.3)}L${polar(104, 177.5)}L${polar(117.8, 177.2)}L${polar(117.8, 171.6)}Z`;
const NEEDLE = `M${CX - 5.6} ${CY + 8}H${CX + 5.6}L${CX + 1} ${CY + 90}H${CX - 1}Z`;

export function createRaceGauges(cluster: HTMLElement) {
  const at = <T extends Element = HTMLElement>(key: string) => cluster.querySelector<T>(`[data-k="${key}"]`)!;
  const face = at<SVGSVGElement>('revsSvg');
  const needle = at<SVGPathElement>('needle');
  const ghosts = Array.from(at<SVGGElement>('ghosts').children) as SVGPathElement[];
  const gearRail = at('gearRail');
  const gearSteps = at('gearSteps');
  const plate = at<SVGPathElement>('plate');
  const gearLabel = at<SVGTextElement>('gear');
  const transmission = at('trans');
  const speed = at('speed');
  const shift = at('shift');
  let car: GameState['car'] | undefined;
  let type: MeterType = 'car';
  let meter: ReturnType<typeof carMeter> | undefined;
  let shownGear = 0;
  let clock = 0;
  let sweep = -1;
  /** Seconds since the last gear change (Infinity: the plate is at rest), and where the plate slides from. */
  let shifting = Infinity;
  let plateFrom = 180;
  let plateAt = 180;
  let dip = 0;
  let dipRpm = 0;
  let ghostClock = 0;
  const trail = ghosts.map(() => 0);
  const rpm: Needle = { value: 0, velocity: 0 };
  const attribute = (node: Element, name: string, value: string) => { if (node.getAttribute(name) !== value) node.setAttribute(name, value); };

  plate.setAttribute('d', PLATE);
  for (const node of [needle, ...ghosts]) node.setAttribute('d', NEEDLE);

  function buildTach() {
    if (!car) return;
    meter = carMeter(car, type);
    const { max, redFrom } = meter.tach;
    cluster.dataset.meter = meter.style.id;
    const ticks = { minor: '', major: '', 'minor red': '', 'major red': '' };
    let numbers = '';
    for (let value = 0; value <= max; value += 200) {
      const degrees = dialAngle(value / max);
      const major = value % 1000 === 0;
      const red = value >= redFrom;
      ticks[`${major ? 'major' : 'minor'}${red ? ' red' : ''}`] += `M${polar(major ? 96 : 95.5, degrees)}L${polar(major ? 82 : 88.5, degrees)}`;
      if (major) {
        const [x, y] = polar(67.5, degrees).split(' ').map(Number);
        numbers += `<text class="rh-revs-num${red ? ' red' : ''}" x="${x}" y="${(y + 6).toFixed(2)}" text-anchor="middle">${value / 1000}</text>`;
      }
    }
    const red = dialAngle(redFrom / max);
    face.innerHTML = `<circle class="rh-rpm-face" cx="${CX}" cy="${CY}" r="100"/><circle class="rh-rpm-ring" cx="${CX}" cy="${CY}" r="78"/>`
      + `<path class="rh-rpm-red" d="M${CX} ${CY}L${polar(55, red)}A55 55 0 0 1 ${polar(55, dialAngle(1))}Z"/>`
      + Object.entries(ticks).map(([name, d]) => `<path class="rh-rev-tick ${name}" d="${d}"/>`).join('')
      + numbers
      + `<text class="rh-revs-unit" x="${CX}" y="${CY - 26}" text-anchor="middle">×1000 rpm</text>`
      + `<text class="rh-revs-power" x="${CX + 50}" y="${CY + 38}" text-anchor="middle">${car.powerPs} PS</text>`
      + `<text class="rh-revs-box" x="${CX + 47}" y="${CY + 50}" text-anchor="middle">${car.gears}-SPEED</text>`;
  }

  function movePlate(degrees: number) {
    plateAt = degrees;
    attribute(plate, 'transform', `rotate(${(180 - degrees).toFixed(2)} ${CX} ${CY})`);
  }

  function placeNumber(gear: number, gears: number) {
    const [x, y] = polar(133.5, gearAngle(gear, gears) - .8).split(' ').map(Number);
    gearLabel.textContent = String(gear);
    attribute(gearLabel, 'x', String(x));
    attribute(gearLabel, 'y', (y + 8.6).toFixed(2));
  }

  /** The plate's own animation: runs on the race clock, so it holds with the pause. */
  function stepShift(dt: number, gears: number) {
    if (shifting === Infinity) return;
    shifting += dt;
    const pose = shiftPose(shifting);
    movePlate(plateFrom + (gearAngle(shownGear, gears) - plateFrom) * pose.travel);
    if (pose.showsNew) placeNumber(shownGear, gears);
    attribute(gearLabel, 'opacity', pose.number.toFixed(2));
    if (shifting >= SHIFT_ANIMATION.end) {
      shifting = Infinity;
      gearRail.classList.remove('shifting');
    }
  }

  function showGear(gear: number, gears: number, animate: boolean) {
    if (shownGear === gear) return;
    gearRail.dataset.shiftDirection = gear > shownGear ? 'up' : 'down';
    if (animate && shownGear > 0) {
      if (gear < shownGear) { dip = DOWNSHIFT_DIP.seconds; dipRpm = rpm.value * DOWNSHIFT_DIP.share; }
      plateFrom = plateAt;
      shifting = 0;
      gearRail.classList.add('shifting');
    } else {
      shifting = Infinity;
      gearRail.classList.remove('shifting');
      movePlate(gearAngle(gear, gears));
      placeNumber(gear, gears);
      attribute(gearLabel, 'opacity', '1.00');
    }
    shownGear = gear;
  }

  return {
    get rpmAngle() { return meter ? (rpm.value / meter.tach.max - .5) * SWEEP : null; },
    setCar(state: GameState) {
      car = state.car;
      buildTach();
      const band = `M${polar(GEARS.inner, GEARS.from)}L${polar(GEARS.outer, GEARS.from)}A${GEARS.outer} ${GEARS.outer} 0 0 1 ${polar(GEARS.outer, GEARS.to)}`
        + `L${polar(GEARS.inner, GEARS.to)}A${GEARS.inner} ${GEARS.inner} 0 0 0 ${polar(GEARS.inner, GEARS.from)}Z`;
      gearSteps.innerHTML = `<path class="rh-gear-band" d="${band}"/>` + Array.from({ length: state.car.gears }, (_, index) => {
        const [x, y] = polar(120.5, gearAngle(index + 1, state.car.gears)).split(' ').map(Number);
        return `<text class="rh-gear-step" x="${x}" y="${(y + 6).toFixed(2)}" text-anchor="middle">${index + 1}</text>`;
      }).join('');
      transmission.textContent = state.transmission === 'manual' ? 'MT' : 'AT';
      shownGear = 0;
      showGear(state.gear, state.car.gears, false);
    },
    setMeterType(value: MeterType) {
      if (type === value) return;
      type = value;
      buildTach();
    },
    sweep() { sweep = 0; },
    reset() {
      rpm.value = rpm.velocity = clock = dip = 0;
      trail.fill(0);
      sweep = -1;
    },
    update(state: GameState, dt: number, warning: CurveWarning | null = null) {
      if (!meter) return;
      clock += dt;
      if (sweep >= 0) sweep += dt;
      const share = sweepShare(sweep);
      if (share === null) sweep = -1;
      const { max, redFrom } = meter.tach;
      const onLimiter = state.rpm >= state.car.redline - 1;
      showGear(state.gear, state.car.gears, true);
      stepShift(dt, state.car.gears);
      let target = share !== null ? share * max : onLimiter ? limiterRpm(state.car.redline, clock) : state.rpm;
      if (dip > 0) { dip -= dt; if (share === null) target = Math.min(target, dipRpm); }
      const before = rpm.value;
      stepNeedle(rpm, target, dt, TACH_SPRING, max, max);
      const turn = (value: number) => `rotate(${(value / max * SWEEP).toFixed(1)} ${CX} ${CY})`;
      attribute(needle, 'transform', turn(rpm.value));
      // The afterimage: the needle's last positions, one per sixtieth of a second whatever the HUD's own rate is.
      ghostClock += dt;
      const steps = Math.min(trail.length, Math.floor(ghostClock / GHOST_STEP));
      ghostClock %= GHOST_STEP;
      for (let step = 1; step <= steps; step++) {
        trail.pop();
        trail.unshift(before + (rpm.value - before) * (step - 1) / steps);
      }
      ghosts.forEach((ghost, index) => attribute(ghost, 'transform', turn(trail[index])));
      const kmh = String(Math.floor(state.speed)).padStart(3, '0');
      if (speed.textContent !== kmh) speed.textContent = kmh;
      const shiftNow = state.transmission === 'manual' && state.gear < state.car.gears && state.rpm >= state.car.shiftRpm * .96;
      const feedback = state.transmission === 'manual' && state.shiftFeedbackTime > 0 ? state.shiftFeedback : '';
      const perfect = feedback === 'TROCA PERFEITA';
      cluster.classList.toggle('shift-now', shiftNow);
      cluster.classList.toggle('rev', shiftNow || onLimiter);
      cluster.classList.toggle('redzone', state.rpm >= redFrom);
      cluster.classList.toggle('perfect', perfect);
      // The indicators blink towards the next bend, and both together for a hazard on the road.
      const hazard = warning?.tone === 'hazard';
      cluster.classList.toggle('turn-left', !!warning && (hazard || warning.left === true));
      cluster.classList.toggle('turn-right', !!warning && (hazard || warning.left === false));
      const label = feedback || (shiftNow ? 'SUBA A MARCHA' : '');
      if (shift.textContent !== label) shift.textContent = label;
    },
  };
}
