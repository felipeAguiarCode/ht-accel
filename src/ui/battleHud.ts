/** Positions, timing and rivalry metrics during a race. */
import type { BattleState } from '../battle/rules';
import type { PhaseState } from '../battle/phase';
import type { PackRace } from '../battle/packRace';
import type { RivalScreen } from '../renderer';

export interface BattleHudDriver { name: string; car: string }

export interface BattleHudView {
  battle: BattleState | null;
  phase: PhaseState;
  /** Rival distance minus player distance in metres. */
  gap: number;
  approachLeft?: number;
  rivals: readonly { marker: RivalScreen | null }[];
  pack?: PackRace | null;
  lap?: number;
}

export interface BattleHud {
  show(rule: 'race' | 'grid', rivals: readonly BattleHudDriver[]): void;
  hide(): void;
  update(view: BattleHudView): void;
}

const pad = (value: number, size: number) => String(Math.max(0, Math.round(value))).padStart(size, '!');
/** Distance to the finish in kilometres. */
const kmText = (km: number | null) => km === null ? '--.-' : km.toFixed(1);
const ordinal = ['', 'ST', 'ND', 'RD', 'TH'];
/** Total time as the arcade boards write it: 0'31"35 (minutes, seconds, hundredths). */
export const raceTime = (seconds: number) => {
  const hundredths = Math.max(0, Math.floor(seconds * 100 + 1e-6)); // 31.35 s is 3134.99… hundredths in binary
  return `${Math.floor(hundredths / 6000)}'${String(Math.floor(hundredths / 100) % 60).padStart(2, '0')}"${String(hundredths % 100).padStart(2, '0')}`;
};

function lapClock(seconds: number) {
  const milliseconds = Math.floor(Math.max(0, seconds) * 1000 + 1e-6);
  const minutes = String(Math.floor(milliseconds / 60000)).padStart(2, '0');
  const wholeSeconds = String(Math.floor(milliseconds / 1000) % 60).padStart(2, '0');
  return `${minutes}:${wholeSeconds}.${String(milliseconds % 1000).padStart(3, '0')}`;
}

export function createBattleHud(hud: HTMLElement): BattleHud {
  const root = document.createElement('div');
  root.className = 'bh hidden';
  root.innerHTML = `
    <div class="bh-pos" data-k="pos">
      <div class="bh-pos-rank" data-k="posRank"><b data-k="posValue">-</b><sup data-k="posOrdinal"></sup><span>/2</span></div>
      <div class="bh-pos-km"><div class="bh-seg"><span data-k="posKm">--.-</span></div><em>km</em></div>
      <div class="bh-pos-time"><small>TOTAL TIME</small><b data-k="posTime">0'00"00</b></div>
    </div>
    <div class="bh-clocks" aria-label="Cronômetros"><div><small>TEMPO TOTAL</small><b data-k="totalClock">00:00.000</b></div><div data-k="lapTimer"><small>TEMPO DA VOLTA</small><b data-k="lapClock">00:00.000</b></div></div>
    <div class="bh-standings"><small>VOLTA <b data-k="lap">1</b><span> / 3</span></small><ol data-k="order"></ol></div>
    <div class="bh-adv" data-k="adv"><small>ADVANTAGE</small><b data-k="advArrow"></b><div class="bh-seg"><span class="bh-ghost">888</span><span data-k="advValue">!!0</span></div><em>m</em></div>
    <div data-k="nameplates" aria-hidden="true"></div>`;
  hud.append(root);
  const el = Object.fromEntries(Array.from(root.querySelectorAll<HTMLElement>('[data-k]')).map(node => [node.dataset.k!, node])) as Record<string, HTMLElement>;
  let slots: { plate: HTMLElement; number: HTMLElement }[] = [];
  let standings: HTMLElement[] = [];
  let previousOrder = '';
  const text = (key: string, value: string) => { if (el[key].textContent !== value) el[key].textContent = value; };
  const setVar = (node: HTMLElement, name: string, value: string) => {
    if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
  };

  function buildRivals(drivers: readonly BattleHudDriver[], circuit: boolean) {
    el.nameplates.replaceChildren();
    const pack = drivers.length > 1;
    root.toggleAttribute('data-pack', pack);
    el.posRank.querySelector('span')!.textContent = '/' + (drivers.length + 1);
    standings = [];
    previousOrder = '';
    el.order.replaceChildren();
    standings = ['Você', ...drivers.map(driver => driver.car)].map((name, slot) => {
      const row = document.createElement('li');
      const position = document.createElement('b');
      const label = document.createElement('span');
      label.textContent = name;
      const badge = document.createElement('i');
      badge.className = 'bh-driver-badge';
      badge.textContent = slot === 0 ? '★' : name.split(/\s+/).map(word => word[0]).slice(0, 2).join('');
      badge.setAttribute('aria-hidden', 'true');
      row.append(position, badge, label);
      row.toggleAttribute('data-player', slot === 0);
      return row;
    });
    slots = circuit ? [] : drivers.map(({ car }) => {
      const plate = document.createElement('div');
      plate.className = 'bh-nameplate';
      plate.hidden = true;
      const number = document.createElement('b');
      const model = document.createElement('span');
      model.textContent = car;
      plate.append(number, model);
      el.nameplates.append(plate);

      return { plate, number };
    });
  }

  function updateRivals(view: BattleHudView, order: readonly number[]) {
    const width = innerWidth < 700 ? 96 : 118;
    const occupied: { x: number; y: number }[] = [];
    for (const [index, slot] of slots.entries()) {
      const rival = view.rivals[index];
      const rank = order.indexOf(index + 1) + 1;
      const position = rank ? String(rank) : '';
      const point = rival.marker;
      slot.plate.hidden = !rank || !point?.onScreen || Math.abs(point.distance) > 190;
      if (slot.plate.hidden || !point) continue;
      if (slot.number.textContent !== position) slot.number.textContent = position;
      const x = Math.max(width / 2 + 4, Math.min(innerWidth - width / 2 - 4, point.x * innerWidth));
      const anchor = point.y * innerHeight;
      let y = anchor;
      while (occupied.some(other => Math.abs(x - other.x) < width + 4 && Math.abs(y - other.y) < 27)) y -= 28;
      if (y < 34) { slot.plate.hidden = true; continue; }
      occupied.push({ x, y });
      slot.plate.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      setVar(slot.plate, '--plate-line', `${(anchor - y + 6).toFixed(1)}px`);
    }
  }

  /** POINT-TO-POINT (R300): position, the player's distance to the goal, total time and the advantage. */
  const pointToPoint = (view: BattleHudView) => {
    const battle = view.battle;
    const duel = view.phase.phase === 'duel' || view.phase.phase === 'result';
    // The rules' leader already changes only past 0.5 m, so the position does not flicker side by side.
    const position = battle && duel ? (battle.leader === 0 ? '1' : '2')
      : view.approachLeft !== undefined ? (view.gap > .5 ? '2' : '1') : '-';
    if (slots.length === 1) {
      text('posValue', position);
      text('posOrdinal', ordinal[Number(position)] ?? '');
      if (el.posRank.dataset.pos !== position) el.posRank.dataset.pos = position;
    }
    const left = battle ? Math.max(0, battle.remain + Math.max(0, battle.gap)) : view.approachLeft ?? null;
    text('posKm', kmText(left === null ? null : left / 1000));
    text('posTime', raceTime(battle?.elapsed ?? 0));
    text('advValue', pad(Math.min(999, Math.abs(view.gap)), 3));
    const lead = duel || view.approachLeft !== undefined ? (view.gap < -0.5 ? '1' : view.gap > 0.5 ? '0' : '') : '';
    text('advArrow', lead === '1' ? '▲' : lead === '0' ? '▼' : '');
    if (el.adv.dataset.lead !== lead) el.adv.dataset.lead = lead;
  };

  function refreshOrder(order: readonly number[]) {
    const key = order.join(',');
    if (previousOrder === key) return;
    previousOrder = key;
    el.order.replaceChildren(...order.map((slot, index) => {
      const row = standings[slot];
      row.firstElementChild!.textContent = String(index + 1).padStart(2, '0');
      return row;
    }));
  }

  return {
    show(nextRule, rivals) {
      hud.dataset.game = 'battle';
      root.classList.remove('hidden');
      root.dataset.rule = nextRule;
      buildRivals(rivals, nextRule === 'grid');
      el.lapTimer.hidden = nextRule !== 'grid';
    },
    hide() {
      delete hud.dataset.game;
      root.classList.add('hidden');
    },
    update(view) {
      const battle = view.battle;
      const elapsed = view.pack?.elapsed ?? battle?.elapsed ?? 0;
      text('totalClock', lapClock(elapsed));
      if (root.dataset.rule === 'grid') {
        const order = view.pack?.order ?? standings.map((_, index) => index);
        const rank = view.pack?.place ?? order.indexOf(0) + 1;
        text('posValue', String(rank));
        text('posOrdinal', ordinal[rank] ?? '');
        text('lap', String(view.lap ?? 1));
        text('posTime', raceTime(view.pack?.elapsed ?? 0));
        if (el.posRank.dataset.pos !== String(rank)) el.posRank.dataset.pos = String(rank);
        text('lapClock', lapClock(elapsed - (view.pack?.lapStartedAt ?? 0)));
        refreshOrder(order);
        return;
      }
      pointToPoint(view);
      root.classList.toggle('final', !!battle?.finalStretch);
      const order = view.pack?.order ?? (battle ? [battle.leader, 1 - battle.leader] : []);
      if (slots.length > 1) {
        const rank = String(view.pack?.place ?? (order.length ? order.indexOf(0) + 1 : '-'));
        text('posValue', rank);
        text('posOrdinal', ordinal[Number(rank)] ?? '');
        if (el.posRank.dataset.pos !== rank) el.posRank.dataset.pos = rank;
        if (battle) text('posKm', kmText(Math.max(0, battle.finish - battle.previous[0]) / 1000));
      }
      refreshOrder(order.length ? order : standings.map((_, index) => index));
      updateRivals(view, order);
    },

  };
}
