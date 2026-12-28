/**
 * Full-screen racing photography with progress tied to the actual preload.
 * The optional control guide follows the active device and bindings.
 */
import { keyLabel, type Bindings, type Device, type PadBindings, type PadStyle } from '../input';
import type { RacingWheelProfile } from '../racingWheel';
import { keyLegend, keyboardArt, padCallouts, padDiagram } from './controlArt';

export const LOADING = {
  /** Shortest time on screen (s): it leaves once loaded and past this, never earlier (no skipping). */
  minimum: 5.5,
  /** Fade out (s). */
  fade: 0.35,
  /**
   * R412: once loaded, it leaves after this many frames in a row shorter than `calmFrame` ms (the graphics card has no
   * work left from the preparation), or after `calmLimit` s without them (a machine that never runs that fast).
   */
  calmFrames: 8,
  calmFrame: 45,
  calmLimit: 6,
};

/** Counts the frames in a row the machine keeps up with; true once it can start (or has been waited for long enough). */
export function createCalm(): (now: number) => boolean {
  let last = -1, since = -1, steady = 0;
  return now => {
    if (since < 0) since = now;
    else steady = now - last <= LOADING.calmFrame ? steady + 1 : 0;
    last = now;
    return steady >= LOADING.calmFrames || now - since >= LOADING.calmLimit * 1000;
  };
}

/** Steps reflected in the progress bar and status label. */
export const LOADING_STEPS = ['circuit', 'car', 'shaders', 'sound'] as const;
export type LoadingStep = typeof LOADING_STEPS[number];
const STEP_LABEL: Record<LoadingStep, string> = {
  circuit: 'Pista e cenário', car: 'Carros', shaders: 'Iluminação e gráficos', sound: 'Áudio',
};

export interface LoadingControls {
  device: Device;
  padStyle: PadStyle;
  bindings: Bindings;
  padBindings: PadBindings;
  name?: string;
  wheel?: boolean;
  profile?: RacingWheelProfile;
  attached?: string[];
}

export interface LoadingContent extends LoadingControls {
  circuit: string;
  photo: string;
  course: string;
  car: string;
  tip: string;
}

type GuideMode = Device | 'wheel' | 'none';

export interface LoadingScreen {
  readonly active: boolean;
  /** Progress shown, 0..1 (tests and the debug state). */
  readonly progress: number;
  readonly mode: GuideMode;
  show(content: LoadingContent, done: () => void): void;
  setControls(content: LoadingControls): void;
  /** One preload step finished. Advances the progress bar. */
  stepDone(step: LoadingStep): void;
  /** Everything is loaded: the bar fills and the screen leaves once past `LOADING.minimum`. */
  markReady(): void;
  /** Debug only (`?debug`, tests): leave now if loaded. Players cannot skip. */
  forceLeave(): boolean;
  hide(): void;
}

const escape = (text: string) => text.replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!);

function bindingList(rows: string[][]): string {
  return `<ul class="ld-wheel-guide">${rows.map(([action, control]) => `<li>${escape(action)}<b>${escape(control)}</b></li>`).join('')}</ul>`;
}

export function createLoadingScreen(parent: HTMLElement = document.body): LoadingScreen {
  const element = document.createElement('section');
  element.className = 'ld-root';
  element.hidden = true;
  element.setAttribute('aria-label', 'Carregando corrida');
  parent.appendChild(element);
  let active = false;
  let ready = false;
  let calm = false;
  let settled = createCalm();
  let started = 0;
  let progress = 0;
  let frame = 0;
  let onDone: (() => void) | null = null;
  let mode: GuideMode = 'none';
  let bar: HTMLElement | null = null;
  let percent: HTMLElement | null = null;
  let status: HTMLElement | null = null;
  let cleanup = 0;
  let shownControls: LoadingControls | undefined;
  const stepsDone = new Set<LoadingStep>();

  const elapsed = () => (performance.now() - started) / 1000;

  function finish(): void {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    element.classList.add('leaving');
    const done = onDone;
    onDone = null;
    cleanup = window.setTimeout(clearPanel, LOADING.fade * 1000);
    done?.();
  }

  function clearPanel(): void {
    element.hidden = true;
    element.classList.remove('leaving', 'loaded');
    element.replaceChildren();
    bar = percent = status = null;
    shownControls = undefined;
  }

  function tick(now = performance.now()): void {
    if (!active) return;
    if (ready) calm = settled(now);
    const t = elapsed();
    // The bar follows the steps done and the time (it never reaches the end before both are through).
    const steps = stepsDone.size / LOADING_STEPS.length;
    const time = Math.min(1, t / LOADING.minimum);
    const goal = ready && calm ? Math.min(time, 1) : Math.min(0.92, Math.min(time, 0.25 + steps * 0.67));
    progress += (Math.max(goal, progress) - progress) * 0.12;
    if (ready && calm && t >= LOADING.minimum) progress = 1;
    if (bar) bar.style.setProperty('--ld-progress', `${(progress * 100).toFixed(1)}%`);
    const value = String(Math.round(progress * 100));
    if (percent && percent.textContent !== `${value}%`) {
      percent.textContent = `${value}%`;
      bar?.setAttribute('aria-valuenow', value);
    }
    element.classList.toggle('loaded', ready);
    if (ready && calm && t >= LOADING.minimum) { finish(); return; }
    frame = requestAnimationFrame(tick);
  }

  return {
    get active() { return active; },
    get progress() { return progress; },
    get mode() { return mode; },
    setControls(content) {
      if (shownControls?.device === content.device && shownControls.padStyle === content.padStyle &&
          shownControls.bindings === content.bindings && shownControls.padBindings === content.padBindings &&
          shownControls.name === content.name && shownControls.wheel === content.wheel &&
          shownControls.profile === content.profile && shownControls.attached?.join() === content.attached?.join()) return;
      const panel = element.querySelector('.ld-controls');
      if (!panel) return;
      shownControls = content;
      mode = content.wheel ? 'wheel' : content.device;
      element.dataset.mode = mode;
      const caption = { keyboard: 'TECLADO', gamepad: 'CONTROLE', wheel: 'VOLANTE', touch: 'TOQUE' }[mode];
      const keyboard = () => `<div class="ld-keys">${keyboardArt(content.bindings)}<ul class="ld-legend">${keyLegend(content.bindings).map(row => `<li style="--tone:${row.tone}"><i></i><b>${escape(row.label)}</b><span>${escape(row.keys)}</span></li>`).join('')}</ul></div>`;
      let diagram: string;
      if (mode === 'wheel' && content.profile) {
        const profile = content.profile;
        const key = (action: keyof Bindings) => content.bindings[action].map(keyLabel).join(' / ') || '—';
        const input = (control: { device: string; index: number; source?: string }) =>
          content.attached?.includes(control.device) ? `${control.source === 'axes' ? 'Eixo' : 'Botão'} ${control.index + 1}` : 'Desconectado';
        const button = (action: 'shiftUp' | 'shiftDown' | 'pause') => {
          const binding = profile.buttons[action];
          return binding ? input(binding) : key(action);
        };
        const rows = [['Direção', input(profile.axes.steering)], ['Acelerador', input(profile.axes.throttle)],
          ['Freio / iniciar drift', input(profile.axes.brake)], ['Subir marcha', button('shiftUp')], ['Reduzir marcha', button('shiftDown')],
          ['Pausa', button('pause')], ['Câmera', key('camera')], ['Freio de mão', key('driftTap')], ['Olhar para trás', key('rearView')]];
        diagram = `<div class="ld-wheel-layout"><div class="ld-wheel-art" aria-hidden="true"><i></i></div>${bindingList(rows)}</div>`;
      } else if (mode === 'touch') {
        diagram = bindingList([['Direção', '◁ / ▷'], ['Acelerador', 'GAS'], ['Freio', 'BRAKE'], ['Freio de mão', 'DRIFT'],
          ['Subir marcha', '+'], ['Reduzir marcha', '−']]);
      } else if (mode === 'gamepad') {
        diagram = `<div class="ld-pad">${padDiagram(content.padStyle, padCallouts(content.padStyle, content.padBindings))}</div>`;
      } else {
        diagram = keyboard();
      }
      const captionNote = mode === 'wheel' && !content.profile ? `${content.name} · Calibre em Controles. Teclas disponíveis abaixo.` : content.name ?? '';
      panel.innerHTML = `<h2 class="ld-caption">${caption}<small>${escape(captionNote)}</small></h2>${diagram}`;
    },
    show(content, done) {
      cancelAnimationFrame(frame);
      window.clearTimeout(cleanup);
      shownControls = undefined;
      mode = 'none';
      element.innerHTML = `
        <div class="ld-frame">
          <img class="ld-race-art" src="${escape(content.photo)}" alt="" fetchpriority="high" decoding="async">
          <header class="ld-head">
            <div class="ld-race"><b>${escape(content.circuit)}</b><span>${escape(content.course)}</span><small>${escape(content.car)}</small></div>
          </header>
          <details class="ld-guide">
            <summary>Controles</summary>
            <section class="ld-controls"></section>
          </details>
          <p class="ld-tip">${escape(content.tip)}</p>
          <footer class="ld-foot">
            <div class="ld-title"><i aria-hidden="true"></i><b>CARREGANDO</b></div>
            <div class="ld-progress">
              <div class="ld-bar" role="progressbar" aria-label="Carregamento da corrida" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-bar><i></i></div>
              <span class="ld-status" data-status></span>
            </div>
            <span class="ld-percent" data-percent aria-hidden="true">0%</span>
          </footer>
        </div>`;
      this.setControls(content);
      bar = element.querySelector<HTMLElement>('[data-bar]');
      percent = element.querySelector<HTMLElement>('[data-percent]');
      status = element.querySelector<HTMLElement>('[data-status]');
      status!.textContent = STEP_LABEL.circuit;
      element.hidden = false;
      element.classList.remove('leaving', 'loaded');
      active = true;
      ready = calm = false;
      settled = createCalm();
      progress = 0;
      stepsDone.clear();
      onDone = done;
      started = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stepDone(step) {
      if (!active) return;
      stepsDone.add(step);
      const next = LOADING_STEPS.find(item => !stepsDone.has(item));
      if (status) status.textContent = next ? STEP_LABEL[next] : 'Pronto';
    },
    markReady() {
      if (!active) return;
      for (const step of LOADING_STEPS) this.stepDone(step);
      ready = true;
    },
    forceLeave() {
      if (!active || !ready) return false;
      finish();
      return true;
    },
    hide() {
      active = false;
      onDone = null;
      cancelAnimationFrame(frame);
      window.clearTimeout(cleanup);
      clearPanel();
    },
  };
}
