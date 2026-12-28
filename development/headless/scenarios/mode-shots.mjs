// Capture the selection cards from the game renderer at 16:9.
// node development/headless/run.mjs mode-shots --serve --mute [--only=mode-story,game-race]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { withStorage } from '../driver.mjs';

const output = new URL('../../../dist/assets/ui/modes/', import.meta.url);
const printOutput = new URL('../', output);
const lens = (ahead, up, left, lookAhead = 0, lookLeft = 0, lookUp = 0) =>
  ({ ahead, up, left, lookAhead, lookLeft, lookUp, road: true });

const scenes = {
  'mode-arcade': {
    game: 'race', circuit: 'aonami-crossway', car: 'skyline-r34',
    at: 7730, gap: 7, view: lens(-4.1, 1.3, 3.0, .7, 0, .72),
  },
  'mode-story': {
    story: true, car: 'trueno-ae86',
    at: 3100, gap: -5, view: lens(4.7, 1.25, -3.1, .15, 0, .72),
  },
  'mode-license': {
    circuit: 'monaco', game: 'laps', car: 'porsche-917k',
    at: 1510, speed: 0, gap: 90, view: lens(3.8, 1.2, 2.8, .25, 0, .58),
  },
  'mode-options': {
    circuit: 'underground', car: 'countach-lp400',
    at: 5570, speed: 0, view: lens(-3.35, 1.14, 2.6, -.3, 0, .68),
  },
  'mode-controls': {
    circuit: 'kurotake', car: 'nsx-na1',
    at: 1175, view: lens(3.8, 1.3, 2.9, .2, 0, .64),
  },
  'mode-credits': {
    circuit: 'coast', car: 'porsche-930',
    at: 9100, view: lens(-4.25, 1.4, -3.1, 0, 0, .69),
  },
  'game-challenge': {
    circuit: 'sakura', car: 'rx7-fd3s',
    at: 1840, speed: 115, view: lens(4.0, 1.15, 2.65, .15, 0, .68),
  },
  'game-race': {
    circuit: 'c1-inner', game: 'race', car: 'silvia-s13',
    at: 3930, gap: -4, view: lens(6.1, 1.45, 3.4, -1.3, -.3, .72),
  },
  'game-laps': {
    circuit: 'suzuka', game: 'laps', car: 'nsx-na1',
    at: 630, gap: 6, view: lens(-4.5, 1.48, 2.55, .7, .18, .62),
  },
  'game-race4': {
    circuit: 'aonami-crossway', game: 'race4', car: 'skyline-r34',
    at: 7730, pack: [[-1.2, -3.2], [-3.6, 3.2], [-7, 1.3]], view: lens(10.8, 4.5, 2.6, -2.8, 0, .7),
  },
};

const prints = {
  'menu-sakura-alto': ['sakura', 'trueno-ae86', 1840, 'day', lens(5, 4, 3, 0, 0, .5)],
  'menu-c1-dupla': ['c1-inner', 'skyline-r34', 3930, 'night', lens(5, 1.3, 3, 0, -.3, .8), 4],
  'menu-shiosai-ponte': ['shiosai', 'nsx-na1', 2625, 'day', lens(-4.5, 1.4, 3.1, .2, 0, .7)],
  'menu-miami-orla': ['miami', 'ferrari-testarossa', 1750, 'night', lens(4, 1.2, 3, 0, 0, .7)],
  'menu-kurotake-fumaca': ['kurotake', 'silvia-s13', 1175, 'day', lens(-4.2, 1.4, 2.7, 0, 0, .7)],
  'menu-monaco-detalhe': ['monaco', 'countach-lp400', 1550, 'day', lens(3.8, 1.2, 2.8, .25, 0, .58)],
  'menu-duelo': ['wangan-west', 'porsche-917k', 2380, 'night', lens(5.5, 1.4, 3, .2, .3, .7), 3],
  'menu-ghostline-trilhos': ['ghostline', 'lamborghini-veneno', 825, 'night', lens(4.6, 1.2, 2.6, 0, 0, .7)],
  'menu-suzuka-alto': ['suzuka', 'ferrari-f50', 645, 'day', lens(-4.5, 3.6, 3, .6, 0, .65)],
  'menu-sakura-lanternas': ['sakura', 'rx7-fc3s', 4510, 'night', lens(4.8, 1.3, 2.95, .2, 0, .7)],
  'menu-entrada': ['wangan-west', 'ferrari-testarossa', 4590, 'night', lens(4.15, 1.3, -2.6, .1, 0, .72)],
  'menu-c1-muro': ['c1-inner', 'nsx-na1', 3275, 'night', lens(4.25, 1.32, -2.7, 0, 0, .65)],
  'menu-kurotake-curva': ['kurotake', 'rx7-fd3s', 1550, 'day', lens(4, 1.6, 3, 0, 0, .6)],
  'menu-suzuka-detalhe': ['suzuka', 'ferrari-f50', 500, 'day', lens(-3.55, 1.12, 2.6, .2, 0, .7)],
  'menu-miami-duelo': ['miami', 'lamborghini-veneno', 1750, 'cycle', lens(4.3, 1.3, -2.97, .2, 0, .6)],
  'menu-ghostline-fumaca': ['ghostline', 'porsche-930', 1550, 'night', lens(-4, 1.4, 2.8, 0, 0, .7)],
  'menu-perseguicao': ['wangan-west', 'zonda-f', 2750, 'night', lens(-4.7, 1.4, 2.7, .2, -.2, .7)],
  'menu-shiosai-dupla': ['shiosai', 'supra-jza80', 2690, 'day', lens(5.2, 1.4, 2.8, 0, -.3, .65)],
  'menu-monaco-alto': ['monaco', 'countach-lp400', 1615, 'day', lens(4.6, 3.5, 2.9, .15, 0, .65)],
};

async function startStory(game, scene) {
  await game.debug('menus', 'story');
  for (const id of ['new', scene.car, 'create', 'next', 'ep-001', 'race-start']) {
    const clicked = await game.evaluate(`(() => {
      const button = document.querySelector('[data-story-id="${id}"]');
      if (!button) return false;
      button.click();
      return true;
    })()`);
    assert.ok(clicked, `Missing Story action ${id}`);
  }
}

async function waitForRace(game, scene) {
  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    const state = await game.getState();
    if (state.loading) await game.debug('skipLoading');
    if (state.mode === 'arrival') await game.debug('battleSkipArrival');
    if (state.mode === 'versus') await game.debug('battleSkipVersus');
    if (state.mode === 'countdown') await game.debug('auditStart');
    if (state.mode === 'race' && !state.loading) {
      if (scene.gap !== undefined) assert.equal((await game.debug('battleState'))?.phase, 'duel');
      return;
    }
    await game.sleep(150);
  }
  throw new Error(`The scene did not reach the race on ${scene.circuit ?? 'C1'}`);
}

export default async function modeShots(game, { only, write = 'true', gallery } = {}) {
  const keys = only ? String(only).split(',') : Object.keys(gallery ? prints : scenes);
  await withStorage(game, {
    'rosso-driver-name': 'ROSSO', 'rosso-quality': 'ultra',
    'rosso-circuit': 'kasumi-expressway',
  });
  await game.waitFor(state => state.assetsReady, 90000);
  await game.debug('panel', false);
  await game.debug('load', 0, false);
  mkdirSync(output, { recursive: true });
  for (const key of keys) {
    const print = prints[key];
    const scene = print ? {
      circuit: print[0], car: print[1], at: print[2], view: print[4], gap: print[5],
      game: ['monaco', 'suzuka'].includes(print[0]) ? 'laps' : print[5] === undefined ? 'challenge' : 'race',
    } : scenes[key];
    assert.ok(scene, `Unknown scene ${key}`);
    console.log(`Capturing ${key}`);
    if (scene.story) {
      await startStory(game, scene);
    } else {
      await game.debug('race', { game: scene.game ?? 'challenge', circuit: scene.circuit, car: scene.car, course: 'free' });
    }
    await waitForRace(game, scene);
    await game.debug('view', scene.view);
    const position = [scene.at, scene.speed ?? 100, scene.speed === 0 ? 1 : 3, scene.lateral ?? 0];
    await game.evaluate(`window.__rossoDebug.teleport(...${JSON.stringify(position)}); if (${scene.gap !== undefined}) window.__rossoDebug.setGap(${scene.gap ?? 0});`);
    if (scene.pack) for (const [slot, [offset, lane]] of scene.pack.entries()) {
      await game.debug('packPlaceRival', slot, scene.at + offset, position[1], lane);
    }
    await game.evaluate(`(() => {
      const style = document.createElement('style');
      style.id = 'mode-shot-hide';
      style.textContent = 'body > *:not(#viewport) { visibility: hidden !important; opacity: 0 !important; }';
      document.head.append(style);
    })()`);
    await game.sleep(450);
    const image = await game.shot(key, { png: true });
    if (write !== 'false') {
      await sharp(image).resize(960, 540, { fit: 'cover' }).webp({ quality: 86 }).toFile(fileURLToPath(new URL(`${key}.webp`, print ? printOutput : output)));
    }
    await game.evaluate("document.getElementById('mode-shot-hide').remove()");
    await game.debug('view', null);
    await game.debug('menus', 'mode');
  }
}
