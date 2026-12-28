import * as THREE from 'three';
import { $ } from './forms.js';

export function inspectRace(pick, report, move, onTelemetry) {
  const frame = $('#race'),
    bubble = $('#bubble'),
    message = $('#viewMessage');
  let generation = 0,
    metrics,
    runId,
    live;
  function stop() {
    generation++;
    live = undefined;
    clearInterval(metrics);
    bubble.hidden = true;
    bubble.replaceChildren();
    frame.removeAttribute('src');
    message.textContent = '';
  }
  async function waitFor(test, token) {
    const deadline = performance.now() + 120000;
    while (performance.now() < deadline) {
      if (token !== generation) return false;
      if (test()) return true;
      await new Promise((done) => setTimeout(done, 120));
    }
    throw Error('A corrida não concluiu o carregamento. Abra novamente a prévia.');
  }
  return {
    stop,
    simulateCrash() {
      if (live?.__rossoDebug.crash()) {
        frame.focus();
        live.focus();
      }
    },
    async start(url, options) {
      const token = ++generation;
      runId = token;
      const snapshot = new URL(url, location.origin);
      snapshot.searchParams.set('seed', options.seed);
      frame.src = snapshot.href;
      if (
        !(await waitFor(
          () =>
            frame.contentWindow?.location.href === snapshot.href &&
            frame.contentWindow.__rossoCoast?.getState().assetsReady,
          token,
        ))
      )
        return;
      const w = frame.contentWindow,
        api = w.__rossoDebug,
        game = w.__rossoCoast;
      api.studioSetup(options.seed, options.gear, Math.max(0, options.cam));
      await api.race({
        car: options.car,
        circuit: options.track.id,
        course: options.course,
        game: 'challenge',
      });
      if (token !== generation) return;
      api.skipLoading();
      if (
        !(await waitFor(() => {
          const s = game.getState();
          if (s.loading) api.skipLoading();
          if (s.mode === 'countdown' && !s.loading) api.auditStart();
          return s.mode === 'race';
        }, token))
      )
        return;
      update();
      metrics = setInterval(update, 250);
    },
  };
}
