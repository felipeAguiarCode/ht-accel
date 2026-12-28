/**
 * Race HUD. The route map and compact instrument cluster occupy opposite bottom corners, with race
 * information and the drift skill chain above the road view.
 */
import { STAGES, TOTAL_DISTANCE, type GameState } from '../game';
import type { CurveWarning, WarningShape } from '../curveWarnings';
import { STYLE_RANKS, chainTimeLeft, chainTotal, styleProgress, type SkillChain, type SkillEvent } from '../skills';
import type { MeterType } from './meters';
import { createRaceGauges, GAUGE_MARKUP } from './raceGauges';
import { drawRaceMap, type MapRival } from './raceMap';
import { routeCheckpoints } from './routeProgress';

export interface RaceHud {
  readonly rpmAngle: number | null;
  /** Set the tachometer scale and gear rail for this car. */
  setCar(state: GameState): void;
  /** The car's standard meter or the racing meter for every car (R200); rebuilds the gauges. */
  setMeterType(type: MeterType): void;
  /** Sweep the tachometer at the start. */
  sweep(): void;
  /** Shows or hides the stylish rank (D → SSS) on the HUD; it is still counted either way. */
  setStyleVisible(visible: boolean): void;
  setDriftBox(visible: boolean): void;
  reset(): void;
  update(state: GameState, chain: SkillChain, dt: number, warning?: CurveWarning | null): void;
  onSkillEvent(event: SkillEvent): void;
  /** A maneuver name in the skill feed's style, without points (two-wheel driving). */
  maneuver(name: string): void;
  /** Discreet race note in the feed (tone: info / good / bad). */
  note(text: string, tone?: 'info' | 'good' | 'bad'): void;
  /** Challenge completed flash. */
  flashChallenge(): void;
  /** Checkpoint card with the bonus time and the new stage. */
  checkpoint(bonusSeconds: number, stage: string, seconds?: number): void;
  /** "Now playing" tag for a few seconds when a song starts (title and its katakana reading). */
  nowPlaying(title: string, reading: string, seconds?: number): void;
  /** `rival`: the OUTRUN rival's dot (its distance, lateral and colour). */
  drawMap(state: GameState, finish: number, rival?: MapRival): void;
}

/** One line of the skill feed; `value` and `count` let a repeated skill stack on its line ("DRIFT ×3"). */
export interface FeedLine { label: string; points: string; tone: string; value?: number; count?: number }

/** Feed animation timings (ms), Forza Horizon-style: wipe in with a punch, leave upward, points roll up. */
export const SKILL_FX = { exit: 260, roll: 320, out: 380, maxQueued: 3 };

/** The same scoring skill again (same name and tone) stacks on its line instead of taking a new one. */
export function sameSkill(a: FeedLine | null | undefined, b: FeedLine): boolean {
  return !!a && a.value !== undefined && b.value !== undefined && a.label === b.label && a.tone === b.tone;
}

/**
 * Queues a feed line: a repeat of the last queued skill folds into it (points add up, count goes up), and when the
 * queue piles up the oldest plain skills are dropped so the feed never falls behind (hype lines always show).
 */
export function queueFeedLine(queue: FeedLine[], line: FeedLine): void {
  const last = queue[queue.length - 1];
  if (sameSkill(last, line)) {
    last.value = (last.value ?? 0) + (line.value ?? 0);
    last.count = (last.count ?? 1) + (line.count ?? 1);
    return;
  }
  queue.push({ ...line, count: line.count ?? 1 });
  while (queue.length > SKILL_FX.maxQueued) {
    const skip = queue.findIndex(item => !item.tone.startsWith('hype'));
    if (skip < 0) break;
    queue.splice(skip, 1);
  }
}

const formatPoints = (value: number) => Math.round(value).toLocaleString('en-US');
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** Checkpoint ticks on the route bar (the stages of the selected circuit). */
const stageMarkers = () => routeCheckpoints(STAGES, 0, TOTAL_DISTANCE);

const MARKUP = `
  <div class="rh-stage">
    <div class="rh-stage-head">
      <b class="rh-stage-no">STAGE <span data-k="stageNo">1</span><em data-k="stageCount">/${STAGES.length}</em></b>
      <div class="rh-stage-text"><strong data-k="stageName">RIVIERA AZZURRA</strong><small data-k="stageJp">リヴィエラ</small></div>
    </div>
    <div class="rh-route" data-k="route"><span data-k="routeFill"></span>${stageMarkers()}<b data-k="routeCar"></b></div>
    <div class="rh-route-cap"><span data-k="distance">0.00 KM</span><span data-k="remaining">0.00 KM</span></div>
  </div>
  <div class="rh-challenge" data-k="challenge">
    <div class="rh-challenge-top"><span>MISSION · 課題</span><b data-k="challengeCount">00</b></div>
    <strong data-k="challengeTitle"></strong>
    <p data-k="challengeText"></p>
    <div class="rh-seg" data-k="challengeSeg"></div>
    <small data-k="challengeValue"></small>
  </div>
  <div class="rh-corner hidden" data-k="corner" role="img">
    <svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
      <path data-k="cornerPath"/>
    </svg>
    <b data-k="cornerSpeed"></b>
  </div>
  <div class="rh-check" data-k="check" aria-live="polite"><span>CHECKPOINT</span><strong data-k="checkBonus"></strong><small data-k="checkStage"></small></div>
  <div class="rh-time" data-k="timePanel"><small>TIME</small><div><span data-k="time">85</span><em data-k="timeDec">.00</em></div></div>
  <div class="rh-chain" data-k="chain">
    <div class="rh-chain-top"><strong data-k="chainPoints">0</strong><span class="rh-mult" data-k="chainMult">×1</span></div>
    <div class="rh-chain-timer"><span data-k="chainTimer"></span></div>
    <div class="rh-balance" data-k="balance"><i class="rh-zone"></i><div class="rh-balance-run" data-k="balanceRun"><b data-k="balanceMarker"></b></div><span>ANGLE <em data-k="angle">0°</em></span></div>
  </div>
  <ol class="rh-feed" data-k="feed" aria-live="polite"></ol>
  <div class="rh-banked" data-k="banked"><small data-k="bankedLabel">SKILL CHAIN</small><strong data-k="bankedPoints"></strong></div>
  <div class="rh-score"><small data-k="scoreLabel">SCORE</small><strong data-k="score">000000</strong></div>
  <div class="rh-style" data-k="style">
    <div class="rh-style-letter" data-k="styleLetter">D</div>
    <div class="rh-style-name" data-k="styleName">DRIFTER</div>
    <div class="rh-style-meter"><span data-k="styleMeter"></span></div>
  </div>
  <div class="rh-dash">
    <div class="rh-np" data-k="np" aria-live="polite"><i aria-hidden="true">♪</i><span><strong data-k="npTitle"></strong><em data-k="npReading"></em></span></div>
    <div class="rh-map" aria-label="Navegação">
      <canvas id="minimap" width="288" height="288" aria-label="Mapa da rota"></canvas>
      <div class="rh-nav-distance" aria-label="Distância até a chegada"><i aria-hidden="true"></i><b data-k="navRemaining"></b></div>
    </div>
  </div>
  ${GAUGE_MARKUP}`;

/** Kilometres with two decimals and a decimal comma. */
const kmText = (metres: number) => (Math.max(0, metres) / 1000).toFixed(2);

export function createHud(root: HTMLElement): RaceHud {
  root.className = 'rh hidden';
  root.setAttribute('aria-label', 'Painel da corrida');
  root.innerHTML = MARKUP;
  const el = Object.fromEntries(Array.from(root.querySelectorAll<HTMLElement>('[data-k]')).map(node => [node.dataset.k!, node])) as Record<string, HTMLElement>;
  const map = root.querySelector<HTMLCanvasElement>('#minimap')!;
  // Keep path rasterization off the race's GPU queue.
  const mapContext = map.getContext('2d', { willReadFrequently: true })!;
  const gauges = createRaceGauges(el.cluster);
  const text = (key: string, value: string) => { if (el[key].textContent !== value) el[key].textContent = value; };
  /** An inline style written only when it changes (R293: the same value again still restyles the element). */
  const setStyle = (node: HTMLElement, property: 'transform' | 'width' | 'left', value: string) => { if (node.style[property] !== value) node.style[property] = value; };
  let shownProgress = '';
  const challengeSegments = Array.from({ length: 12 }, () => el.challengeSeg.appendChild(document.createElement('i')));

  let shownChain = 0;
  let shownScore = 0;
  let shownMult = 1;
  let chainVisible = false;
  let rankShown = -2;
  let bankedTimer = 0;
  let driftBox = true;
  let shownWarning: CurveWarning | null = null;
  let checkUntil = 0;
  let nowPlayingUntil = 0;
  /** Feed line queue: each line stays at least `hold` seconds before the next one replaces it. */
  const feedQueue: FeedLine[] = [];
  let feedHold = 0;
  let feedLife = 0;
  let feedCurrent: HTMLLIElement | null = null;
  /** The line on screen, its points shown so far and the roll-up in flight. */
  let feedLine: FeedLine | null = null;
  let feedShown = 0;
  let feedRoll = 0;

  function restart(node: HTMLElement, className: string): void {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
  }

  function enqueueFeed(line: FeedLine): void {
    // The same skill while its line is still up: stack it there right away ("DRIFT ×2"), points rolling on.
    if (!feedQueue.length && feedCurrent && !feedCurrent.classList.contains('out') && sameSkill(feedLine, line)) {
      stackFeed(line);
      return;
    }
    queueFeedLine(feedQueue, line);
  }

  /** Points roll up from what is shown to the line's total (ease-out), like the chain counter. */
  function rollFeed(node: HTMLElement, from: number, to: number): void {
    cancelAnimationFrame(feedRoll);
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / SKILL_FX.roll);
      feedShown = from + (to - from) * (1 - (1 - t) ** 3);
      node.textContent = `+${formatPoints(feedShown)}`;
      if (t < 1) feedRoll = requestAnimationFrame(tick);
    };
    feedRoll = requestAnimationFrame(tick);
  }

  function stackFeed(line: FeedLine): void {
    if (!feedCurrent || !feedLine) return;
    feedLine.value = (feedLine.value ?? 0) + (line.value ?? 0);
    feedLine.count = (feedLine.count ?? 1) + (line.count ?? 1);
    let times = feedCurrent.querySelector<HTMLElement>('.rh-times');
    if (!times) {
      times = document.createElement('i');
      times.className = 'rh-times';
      feedCurrent.querySelector('b')!.after(times);
    }
    times.textContent = `×${feedLine.count}`;
    restart(times, 'pop');
    restart(feedCurrent, 'stack');
    const points = feedCurrent.querySelector<HTMLElement>('em');
    if (points) rollFeed(points, feedShown, feedLine.value);
    restart(el.chainPoints, 'punch');
    feedHold = 0.38;
    feedLife = 2.2;
  }

  function showFeed(line: FeedLine): void {
    const item = document.createElement('li');
    item.className = `rh-feed-item ${line.tone}`;
    const name = document.createElement('b');
    name.textContent = line.label;
    name.dataset.text = line.label;
    item.append(name);
    if ((line.count ?? 1) > 1) {
      const times = document.createElement('i');
      times.className = 'rh-times';
      times.textContent = `×${line.count}`;
      item.append(times);
    }
    cancelAnimationFrame(feedRoll);
    if (line.points) {
      const value = document.createElement('em');
      item.append(value);
      if (line.value !== undefined) { feedShown = 0; value.textContent = '+0'; rollFeed(value, 0, line.value); }
      else value.textContent = line.points;
    }
    if (feedCurrent) {
      // The old line leaves upward, fading, while the new one wipes in under it.
      const previous = feedCurrent;
      previous.classList.remove('stack');
      previous.classList.add('replaced');
      window.setTimeout(() => previous.remove(), SKILL_FX.exit);
    }
    el.feed.prepend(item);
    feedCurrent = item;
    feedLine = { ...line };
    // Each scoring skill punches the chain total.
    if (line.value !== undefined) restart(el.chainPoints, 'punch');
    // Hype lines stay a while before the techniques take the line back.
    feedHold = line.tone.startsWith('hype') ? 1.9 : line.tone === 'note' || line.tone === 'bad' ? 0.7 : 0.38;
    feedLife = line.tone.startsWith('hype') ? 2.4 : 2.2;
  }

  function stepFeed(step: number): void {
    feedHold -= step;
    feedLife -= step;
    if (feedQueue.length && feedHold <= 0) showFeed(feedQueue.shift()!);
    else if (feedCurrent && feedLife <= 0) {
      const done = feedCurrent;
      done.classList.add('out');
      window.setTimeout(() => done.remove(), SKILL_FX.out);
      feedCurrent = null;
      feedLine = null;
    }
  }

  function showRank(rank: number, previous: number): void {
    const style = el.style;
    if (rank < 0) { style.classList.remove('on'); rankShown = rank; return; }
    const info = STYLE_RANKS[rank];
    style.classList.add('on');
    for (let i = 0; i < STYLE_RANKS.length; i++) style.classList.toggle(`r${i}`, i === rank);
    style.style.setProperty('--rank-color', info.color);
    text('styleLetter', info.letter);
    text('styleName', info.name);
    el.styleLetter.dataset.letter = info.letter;
    restart(style, rank > previous ? 'up' : 'down');
    rankShown = rank;
  }

  return {
    get rpmAngle() { return gauges.rpmAngle; },
    setCar: gauges.setCar,
    setMeterType: gauges.setMeterType,
    sweep: gauges.sweep,
    setStyleVisible(visible) {
      // Hidden by default (R183/R194): the class hides it in the stylesheet and the element itself is `hidden`,
      // so it stays off screen even with a stale stylesheet.
      root.classList.toggle('no-style', !visible);
      el.style.hidden = !visible;
    },
    setDriftBox(visible) {
      if (visible === driftBox) return;
      driftBox = visible;
      if (!visible) clearDriftBox();
    },
    reset() {
      clearDriftBox();
      shownScore = 0; rankShown = -2;
      gauges.reset();
      el.style.classList.remove('on', 'up', 'down');
      el.np.classList.remove('on');
      nowPlayingUntil = 0;
      checkUntil = 0;
      updateWarnings(null, 0);
      // A one-shot animation still on its element would play again whenever the panel is shown.
      for (const [node, name] of [[el.challenge, 'flash'], [el.check, 'pop'], [el.corner, 'pop'], [el.chainPoints, 'punch'], [el.chainMult, 'bump']] as const) node.classList.remove(name);
      // The circuit may have changed since the last race: stage count and checkpoint ticks.
      text('stageCount', `/${STAGES.length}`);
      el.route.querySelectorAll('i').forEach(tick => tick.remove());
      el.route.querySelector('[data-k="routeFill"]')?.insertAdjacentHTML('afterend', stageMarkers());
    },
    update(state, chain, dt, warning) {
      const step = Math.min(Math.max(dt, 0), 0.1);
      // Stage line.
      const stage = STAGES[state.stageIndex];
      text('stageNo', String(state.stageIndex + 1));
      text('stageName', stage.name.toUpperCase());
      text('stageJp', stage?.jp ?? '');
      // Only the distance: km run on the left, km left to the goal on the right (R191).
      const run = clamp(state.distance, 0, TOTAL_DISTANCE);
      text('distance', `${kmText(run)} KM DRIVEN`);
      text('remaining', `${kmText(TOTAL_DISTANCE - run)} KM LEFT`);
      // Written only when it moves a tenth of a percent (R293: a new width every frame redrew the panel each frame).
      const progress = `${(clamp(state.distance / TOTAL_DISTANCE, 0, 1) * 100).toFixed(1)}%`;
      if (progress !== shownProgress) {
        shownProgress = progress;
        el.routeFill.style.width = progress;
        el.routeCar.style.left = progress;
      }
      // Time.
      text('time', String(Math.max(0, Math.floor(state.timeLeft))).padStart(2, '0'));
      text('timeDec', `.${Math.floor((state.timeLeft % 1) * 100).toString().padStart(2, '0')}`);
      el.timePanel.classList.toggle('urgent', state.timeLeft < 10);
      // Score (counts up).
      const score = state.score;
      shownScore += (score - shownScore) * (1 - Math.exp(-8 * step));
      if (Math.abs(score - shownScore) < 1) shownScore = score;
      text('score', String(Math.round(shownScore)).padStart(6, '0'));
      // Challenge.
      const challenge = state.challenge;
      const done = Math.min(challenge.target, challenge.progress);
      text('challengeTitle', challenge.title);
      text('challengeText', challenge.description);
      text('challengeCount', String(state.challengesCompleted).padStart(2, '0'));
      const decimals = challenge.unit === 's' ? 1 : 0;
      text('challengeValue', `${done.toFixed(decimals)} / ${challenge.target.toLocaleString('en-US', { maximumFractionDigits: decimals })} ${challenge.unit}`);
      const lit = Math.round(done / challenge.target * challengeSegments.length);
      challengeSegments.forEach((segment, index) => segment.classList.toggle('lit', index < lit));
      el.challenge.classList.toggle('complete', challenge.complete);
      // Corner sign.
      updateWarnings(warning ?? null, state.speed);
      gauges.update(state, step, warning ?? null);

      // Skill chain.
      const visible = driftBox && (chain.active || state.drifting);
      if (visible !== chainVisible) { el.chain.classList.toggle('on', visible); chainVisible = visible; }
      if (visible) {
        const total = chainTotal(chain, state);
        shownChain += (total - shownChain) * (1 - Math.exp(-10 * step));
        if (Math.abs(total - shownChain) < 1) shownChain = total;
        text('chainPoints', formatPoints(shownChain));
        if (chain.multiplier !== shownMult) { shownMult = chain.multiplier; restart(el.chainMult, 'bump'); }
        text('chainMult', `×${chain.multiplier % 1 ? chain.multiplier.toFixed(1) : chain.multiplier}`);
        setStyle(el.chainTimer, 'transform', `scaleX(${chainTimeLeft(chain, state).toFixed(3)})`);
        const degrees = Math.abs(state.slip * 180 / Math.PI);
        text('angle', `${Math.floor(degrees)}°`);
        // The marker rides a full-width layer moved by the compositor (R293: `left` laid the panel out every frame).
        setStyle(el.balanceRun, 'transform', `translateX(${clamp(degrees / 60 * 100, 0, 100).toFixed(1)}%)`);
        // The reverse drift is asked for: no alarm for its angle (R419).
        el.balance.classList.toggle('sweet', state.drifting && (state.backSpin || degrees >= 20 && degrees <= 45));
        el.balance.classList.toggle('danger', state.drifting && (degrees > 50 && !state.backSpin || Math.abs(state.lateral) > 6.6));
        const tier = String(Math.min(4, Math.floor(chain.multiplier / 2)));
        if (el.chain.dataset.tier !== tier) el.chain.dataset.tier = tier;
      } else shownChain = 0;

      // Style meter.
      if (chain.rank !== rankShown) showRank(chain.rank, rankShown);
      setStyle(el.styleMeter, 'transform', `scaleX(${clamp(styleProgress(chain), 0, 1).toFixed(3)})`);

      if (driftBox) stepFeed(step);
      if (bankedTimer > 0) { bankedTimer -= step; if (bankedTimer <= 0) el.banked.classList.remove('show', 'lost'); }
    },
    onSkillEvent(event) {
      if (!driftBox) return;
      if (event.type === 'skill') enqueueFeed({ label: event.name, points: `+${formatPoints(event.points)}`, tone: event.category, value: event.points });
      else if (event.type === 'hype') enqueueFeed({ label: event.text, points: '', tone: `hype hype-${event.level}` });
      else if (event.type === 'chain-banked') {
        text('bankedLabel', `SKILL CHAIN · ${event.skills} ${event.skills === 1 ? 'SKILL' : 'SKILLS'}`);
        text('bankedPoints', `+${formatPoints(event.total)}`);
        el.banked.classList.remove('lost');
        restart(el.banked, 'show');
        bankedTimer = 1.8;
      } else if (event.type === 'chain-lost') {
        text('bankedLabel', 'CHAIN PERDIDA · LINHA QUEBRADA');
        text('bankedPoints', formatPoints(event.total));
        el.banked.classList.add('lost');
        restart(el.banked, 'show');
        bankedTimer = 1.5;
      }
    },
    note(message, tone = 'info') { if (driftBox) enqueueFeed({ label: message, points: '', tone: tone === 'bad' ? 'bad' : 'note' }); },
    maneuver(name) { if (driftBox) enqueueFeed({ label: name, points: '', tone: 'move' }); },
    flashChallenge() { restart(el.challenge, 'flash'); },
    checkpoint(bonusSeconds, stage, seconds = 2.8) {
      text('checkBonus', `+${bonusSeconds} s`);
      text('checkStage', stage);
      checkUntil = performance.now() + seconds * 1000;
      restart(el.check, 'pop');
    },
    nowPlaying(title, reading, seconds = 5) {
      text('npTitle', title);
      text('npReading', reading);
      nowPlayingUntil = performance.now() + seconds * 1000;
      el.np.classList.add('on');
    },
    drawMap(state, finish, rival) {
      drawRaceMap(mapContext, state, finish, rival);
      const remaining = Math.max(0, finish - state.distance) / 1000;
      text('navRemaining', remaining.toFixed(1) + ' km');
    },
  };

  function clearDriftBox(): void {
    shownChain = 0; shownMult = 1; chainVisible = false; bankedTimer = 0;
    feedQueue.length = 0; feedCurrent = null; feedLine = null; feedHold = 0; feedLife = 0;
    cancelAnimationFrame(feedRoll);
    el.feed.replaceChildren();
    el.chain.classList.remove('on');
    el.banked.classList.remove('show', 'lost');
  }

  function updateWarnings(warning: CurveWarning | null, speedKmh: number): void {
    const now = performance.now();
    if (nowPlayingUntil && now > nowPlayingUntil) { nowPlayingUntil = 0; el.np.classList.remove('on'); }
    el.check.classList.toggle('on', now < checkUntil);
    if (warning?.kmh) el.corner.classList.toggle('slow', speedKmh < warning.kmh);
    if (warning === shownWarning) return;
    shownWarning = warning;
    el.corner.classList.toggle('hidden', !warning);
    if (!warning) return;
    const { path, label } = WARNING_ICONS[warning.shape];
    el.cornerPath.setAttribute('d', path);
    el.corner.dataset.tone = warning.tone;
    el.corner.dataset.shape = warning.shape;
    el.corner.classList.toggle('left', warning.left === true);
    // R427, R428: a loop and a broken bridge say how fast: green when the car is, red when it is not.
    el.corner.classList.toggle('stunt', warning.kmh !== undefined);
    el.cornerSpeed.textContent = warning.kmh === undefined ? '' : `${warning.shape === 'loop' ? 'LOOP' : 'JUMP'} ${warning.kmh}+`;
    const direction = warning.left === undefined ? '' : warning.left ? ' à esquerda' : ' à direita';
    el.corner.setAttribute('aria-label', label + direction + (warning.kmh ? `, ${warning.kmh} km/h ou mais` : ''));
    restart(el.corner, 'pop');
  }
}

const WARNING_ICONS: Record<WarningShape, { path: string; label: string }> = {
  gentle: { path: 'M20 45Q19 27 34 11m-13 1 13-1 1 13', label: 'Curva leve' },
  bend: { path: 'M14 45V33Q14 22 26 16l16-7M29 6l13 3-4 13', label: 'Curva média' },
  sharp: { path: 'M13 44V17h32m-10-10 10 10-10 10', label: 'Curva fechada' },
  hairpin: { path: 'M13 46V21a15 15 0 0 1 30 0v12m-9-8 9 8 9-8', label: 'Curva em U' },
  chicane: { path: 'M13 45l16-10q6-4 2-10l-9-9 8-9M19 8l11-1 1 11', label: 'Chicane, primeira curva' },
  fork: { path: 'M28 46V33L12 15m0 11V15h11m5 18 16-18m-11 0h11v11', label: 'Bifurcação à frente' },
  hazard: { path: 'M28 12v20m0 11h.1', label: 'Obstáculo à frente' },
  loop: { path: 'M6 45h20q17-3 17-19a14 14 0 0 0-28 0q0 16 17 19h18m-7-6 7 6-7 6', label: 'Looping à frente' },
  gap: { path: 'M5 41q12 0 17-9m29 9H38M22 24q9-15 21 2m0-9v9h-9', label: 'Ponte quebrada à frente' },
  divider: { path: 'M17 44V17m-6 7 6-7 6 7m16 20V17m-6 7 6-7 6 7M28 44V28', label: 'Divisória à frente' },
};
