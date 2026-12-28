/**
 * After a duel (R211): the YOU WIN / YOU LOSE splash with the reason, then (a winner first gets the magazine
 * cover, passed in as `beforeSheet`) the duel sheet with both faces, the longest lead and contacts, the best drift and the time, with REMATCH / NEW RACE / MENU. Original layout
 * (styles: battle.css).
 * Under the faces the rival has its say (R232): mocking or "let's race again" when it won, its loser's line
 * when it lost, typed out in the story box.
 */
import { faceBox } from '../battle/faces';
import { createStoryBox } from './rivalTalk';

export interface BattleResultDriver { id: string; name: string; nick: string; color?: string; nickJp?: string }

export interface BattleResultData {
  win: boolean;
  packPlace?: number;
  rule: import('../battle/rules').BattleRule;
  player: BattleResultDriver;
  rival: BattleResultDriver;
  maxLead: [number, number];
  contacts: number;
  bestDrift: number;
  /** R349: the points of the player's confirmed drifts only, and how many. */
  driftPoints: number;
  drifts: number;
  elapsed: number;
  distance: string;
  /** Set when this win revealed the boss. */
  /** What the rival says about it (R232) and the face it says it with. */
  rivalLine?: string;
  rivalFace?: string;
}

export interface BattleResultActions {
  rematch(): void;
  newRace(): void;
  menu(): void;
  playUi(cue: 'cursor' | 'confirm'): void;
  /** The story box's typing blip. */
  talkBlip?(): void;
}

export interface BattleResult {
  readonly open: boolean;
  /** The rival's line on the sheet (debug and tests). */
  readonly line: string;
  /** Splash, then the optional cover, then the sheet. */
  show(data: BattleResultData, beforeSheet?: () => Promise<void>): void;
  handle(edge: 'left' | 'right' | 'up' | 'down' | 'confirm' | 'back' | 'start'): void;
  hide(): void;
}

export const FINISH_TEXT = 'FIRST TO GOAL';

const SPLASH_MS = 2000;
const ACTIONS = [
  { id: 'rematch', label: 'REMATCH' },
  { id: 'new', label: 'NEW RACE' },
  { id: 'menu', label: 'MENU' },
] as const;

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}'${String(Math.floor(seconds % 60)).padStart(2, '0')}"${String(Math.floor((seconds % 1) * 100)).padStart(2, '0')}`;

export function createBattleResult(root: HTMLElement, actions: BattleResultActions): BattleResult {
  let sheetOpen = false;
  let showing = false;
  let selected = 0;
  let token = 0;
  let list: HTMLElement | null = null;
  let line = '';
  let typer = 0;
  const choose = () => {
    const id = ACTIONS[selected].id;
    actions.playUi('confirm');
    if (id === 'rematch') actions.rematch();
    else if (id === 'new') actions.newRace();
    else actions.menu();
  };
  const paint = () => list?.querySelectorAll('li').forEach((item, index) => item.classList.toggle('selected', index === selected));
  const result: BattleResult = {
    get open() { return showing; },
    get line() { return line; },
    show(data, beforeSheet) {
      const run = ++token;
      showing = true;
      sheetOpen = false;
      selected = 0;
      root.replaceChildren();
      window.clearInterval(typer);
      line = data.rivalLine ?? '';
      root.dataset.win = data.win ? '1' : '0';
      root.style.setProperty('--rival', data.rival.color ?? '#3ddc6a');
      root.classList.remove('hidden');
      const splash = document.createElement('div');
      splash.className = 'br-splash';
      const placement = data.packPlace === undefined ? '' : `${data.packPlace}º LUGAR`;
      const subtitle = data.rule === 'grid' ? 'CIRCUIT RACE · 3 VOLTAS' : placement ? 'SPRINT GRID' : FINISH_TEXT;
      splash.innerHTML = `${placement || (data.win ? 'YOU WIN' : 'YOU LOSE')}<small>${subtitle}</small>`;
      root.append(splash);
      window.setTimeout(async () => {
        if (run !== token) return;
        splash.classList.add('out');
        if (data.win && beforeSheet) {
          root.classList.add('hidden');
          await beforeSheet().catch(() => {});
          if (run !== token) return;
          root.classList.remove('hidden');
        }
        splash.remove();
        const sheet = document.createElement('div');
        sheet.className = 'br-sheet';
        const head = document.createElement('div');
        head.className = 'br-head';
        const left = faceBox(data.player.id, data.player.name, { size: 'lg', side: 'player' });
        // The rival's face as it takes the outcome (R213): beaten, or laughing at the player.
        const right = faceBox(data.rival.id, data.rival.nick, { size: 'lg', side: 'rival', expression: data.rivalFace ?? (data.win ? 'defeated' : 'laugh') });
        (data.win ? right : left).classList.add('loser');
        const title = document.createElement('div');
        title.className = 'br-title';
        const mode = data.rule === 'grid' ? 'CIRCUIT RACE' : placement ? 'SPRINT GRID' : 'SPRINT DUEL';
        title.innerHTML = `<b>${placement || (data.win ? 'VICTORY' : 'DEFEAT')}</b><small>${placement ? subtitle : `${mode} · ${FINISH_TEXT}`}</small>`;
        if (placement) { head.classList.add('br-pack-head'); head.append(title); }
        else head.append(left, title, right);
        const stats = document.createElement('div');
        stats.className = 'br-stats';
        const row = (a: string, label: string, b: string) => `<b>${a}</b><span>${label}</span><b>${b}</b>`;
        /** A figure of the duel itself (not per driver): the label and the value side by side across the sheet. */
        const single = (label: string, value: string) => `<p class="br-single"><span>${label}</span><b>${value}</b></p>`;
        stats.innerHTML = [
          placement ? '' : row(`${Math.round(data.maxLead[0])} m`, 'LONGEST LEAD', `${Math.round(data.maxLead[1])} m`),
          single('CONTACTS', String(data.contacts)),
          single('DRIFT POINTS', `${Math.round(data.driftPoints).toLocaleString('en-US')} pts · ${data.drifts} ${data.drifts === 1 ? 'drift' : 'drifts'}`),
          single('BEST DRIFT', `${Math.round(data.bestDrift).toLocaleString('en-US')} pts`),
          single(`TIME · ${data.distance}`, formatTime(data.elapsed)),
        ].join('');
        list = document.createElement('ul');
        list.className = 'br-actions';
        ACTIONS.forEach((action, index) => {
          const item = document.createElement('li');
          item.textContent = data.rule === 'grid' && action.id === 'rematch' ? 'REPETIR PISTA' : action.label;
          item.addEventListener('click', () => { selected = index; paint(); choose(); });
          list!.append(item);
        });
        sheet.append(head);
        if (line) {
          // The rival's say (R232), typed out on its own clock (the sheet does not pause).
          const talk = createStoryBox('br-talk', actions.talkBlip);
          talk.say({ id: data.rival.id, nick: data.rival.nick, nickJp: data.rival.nickJp ?? '', color: data.rival.color ?? '#3ddc6a' }, line);
          sheet.append(talk.root);
          typer = window.setInterval(() => { talk.update(0.03); if (talk.done) window.clearInterval(typer); }, 30);
        }
        sheet.append(stats, list);
        root.append(sheet);
        paint();
        sheetOpen = true;
      }, SPLASH_MS);
    },
    handle(edge) {
      if (!sheetOpen) return;
      if (edge === 'left' || edge === 'up') { selected = (selected + ACTIONS.length - 1) % ACTIONS.length; actions.playUi('cursor'); paint(); }
      else if (edge === 'right' || edge === 'down') { selected = (selected + 1) % ACTIONS.length; actions.playUi('cursor'); paint(); }
      else if (edge === 'confirm' || edge === 'start') choose();
      else if (edge === 'back') { selected = ACTIONS.length - 1; paint(); }
    },
    hide() {
      token++;
      window.clearInterval(typer);
      showing = sheetOpen = false;
      root.classList.add('hidden');
      root.replaceChildren();
    },
  };
  return result;
}
