import { skinPortrait, vehicleActionIds, vehicleActionLabel, vehicleConfigurationGroups, vehicleSkins, type VehicleAction, type VehicleSetup } from '../content/vehicleSetup';
import { CARS, type CarConfig } from '../game';
import { readPadLayout, type EdgeAction } from '../input';
import { paintChoices } from '../paints';
import { GARAGE_ANGLES, type createGarageOrbit, type GarageAngle } from '../render/garageOrbit';
import { browserGamepads, isWheelDevice } from '../racingWheel';

interface ShowroomHost {
  car(): string;
  select(id: string): void;
  setup(id: string): VehicleSetup;
  configure(id: string, setup: VehicleSetup): void;
  paint(id: string): string | null;
  repaint(id: string, color: string | null): void;
  supports(action: VehicleAction): boolean;
  act(action: VehicleAction): void;
  status(): 'loading' | 'ready' | 'unavailable';
  shortcutAvailable(key: string): boolean;
  frame(clear: boolean): void;
  photo(): void;
  back(): void;
  orbit: ReturnType<typeof createGarageOrbit>;
}

const cars = [...CARS].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
const deadzone = (value: number) => Math.sign(value) * Math.max(0, Math.abs(value) - .18) / .82;

export function createGarageShowroom(root: HTMLElement, host: ShowroomHost) {
  root.innerHTML = `
    <div class="gs-surface" aria-hidden="true"></div>
    <div class="gs-interface">
      <header class="gs-header">
        <button type="button" class="gs-back" data-showroom="back">‹ Menu principal</button>
        <h1>My Collection</h1>
        <div class="gs-catalog">
          <label>Modelo<select data-showroom="model"></select></label>
        </div>
      </header>
      <aside class="gs-panel" aria-label="Configuração do carro">
        <div class="gs-tabs" role="group" aria-label="Controles do estúdio">
          <button type="button" data-showroom-tab="setup" aria-pressed="true">Configuração</button>
          <button type="button" data-showroom-tab="parts" aria-pressed="false">Peças</button>
        </div>
        <div class="gs-fields" data-showroom="setup"></div>
        <div class="gs-fields gs-parts" data-showroom="parts" hidden></div>
      </aside>
      <footer class="gs-footer">
        <div class="gs-angles" role="group" aria-label="Ângulos da câmera">${GARAGE_ANGLES.map(angle =>
          `<button type="button" data-showroom-angle="${angle.id}" aria-pressed="${angle.id === 'studio'}">${angle.label}</button>`).join('')}</div>
        <p>Arraste para girar · Scroll ou pinça para zoom · Shift + arraste para mover</p>
      </footer>
      <output class="gs-status" data-showroom="status" role="status" hidden></output>
    </div>
    <div class="gs-dock">
      <button type="button" data-showroom="photo"><i aria-hidden="true"></i>Modo Foto <kbd>P</kbd></button>
      <button type="button" data-showroom="toggle" aria-pressed="false" aria-controls="garage-showroom-ui">Ocultar menus <kbd>Z</kbd></button>
    </div>`;

  const find = <T extends HTMLElement>(id: string) => root.querySelector<T>(`[data-showroom="${id}"]`)!;
  const surface = root.querySelector<HTMLElement>('.gs-surface')!;
  const panel = root.querySelector<HTMLElement>('.gs-interface')!;
  panel.id = 'garage-showroom-ui';
  const model = find<HTMLSelectElement>('model');
  const setupPanel = find('setup');
  const partsPanel = find('parts');
  const statusLabel = find<HTMLOutputElement>('status');
  const photoButton = find<HTMLButtonElement>('photo');
  const toggleButton = find<HTMLButtonElement>('toggle');
  const photoKey = photoButton.querySelector('kbd')!;
  const toggleKey = toggleButton.querySelector('kbd')!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-showroom-tab]')];
  const angles = [...root.querySelectorAll<HTMLButtonElement>('[data-showroom-angle]')];
  const partButtons = new Map<VehicleAction, HTMLButtonElement>();
  const partMessage = document.createElement('p');
  partsPanel.append(partMessage);
  let status: ReturnType<ShowroomHost['status']> | undefined;
  let inspect: GarageAngle | undefined = 'studio';
  let menusHidden = false;
  const pointers = new Map<number, { x: number; y: number }>();

  model.replaceChildren(...cars.map(car => new Option(car.name, car.id)));
  for (const action of vehicleActionIds) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.showroomPart = action;
    button.addEventListener('click', () => host.act(action));
    partButtons.set(action, button);
    partsPanel.append(button);
  }

  function refreshStatus() {
    const next = host.status();
    if (status === next) return;
    status = next;
    statusLabel.textContent = next === 'unavailable' ? 'Não foi possível carregar este carro.' : 'Carregando carro…';
    statusLabel.hidden = next === 'ready';
    photoButton.disabled = next !== 'ready';
    for (const [action, button] of partButtons) button.hidden = next !== 'ready' || !host.supports(action);
    partMessage.textContent = next === 'loading' ? 'Carregando peças…' : 'Nenhuma peça disponível.';
    partMessage.hidden = [...partButtons.values()].some(button => !button.hidden);
  }

  function selectField(label: string, choices: string[], active: number, onChange: (index: number) => void) {
    const row = document.createElement('label');
    row.textContent = label;
    const select = document.createElement('select');
    select.dataset.showroomField = label;
    select.replaceChildren(...choices.map(name => new Option(name)));
    select.selectedIndex = active;
    select.disabled = choices.length < 2;
    select.addEventListener('change', () => onChange(select.selectedIndex));
    row.append(select);
    return row;
  }

  function refreshSetup(car: CarConfig) {
    const focus = (document.activeElement as HTMLElement | null)?.dataset;
    const setup = host.setup(car.id);
    const groups = vehicleConfigurationGroups(car.id, setup);
    const fields = groups.map(group => {
      const apply = (index: number) => { host.configure(car.id, group.apply(index)); refreshSetup(car); };
      if (group.icon !== 'skin') return selectField(group.label, group.choices, group.active, apply);
      const collection = document.createElement('fieldset');
      collection.className = 'gs-liveries';
      const heading = document.createElement('legend');
      heading.textContent = 'Pinturas da coleção';
      collection.append(heading);
      vehicleSkins(car.id).forEach((skin, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.showroomSkin = skin.id;
        button.setAttribute('aria-pressed', String(index === group.active));
        const portrait = document.createElement('img');
        portrait.src = skinPortrait(car.id, skin.id);
        portrait.alt = '';
        portrait.loading = 'lazy';
        const caption = document.createElement('span');
        caption.textContent = skin.label;
        button.append(portrait, caption);
        button.addEventListener('click', () => apply(index));
        collection.append(button);
      });
      return collection;
    });
    const colors = paintChoices(car, setup);
    fields.push(selectField('Pintura', colors.map(color => color?.name ?? 'Original'),
      Math.max(0, colors.findIndex(color => (color?.color ?? null) === host.paint(car.id))), next => {
        host.repaint(car.id, colors[next]?.color ?? null);
      }));
    setupPanel.replaceChildren(...fields);
    if (focus?.showroomSkin) {
      [...setupPanel.querySelectorAll<HTMLButtonElement>('[data-showroom-skin]')]
        .find(button => button.dataset.showroomSkin === focus.showroomSkin)?.focus({ preventScroll: true });
    } else if (focus?.showroomField) {
      [...setupPanel.querySelectorAll('select')]
        .find(select => select.dataset.showroomField === focus.showroomField)?.focus({ preventScroll: true });
    }
    status = undefined;
    refreshStatus();
  }

  function setAngle(angle?: GarageAngle) {
    if (inspect !== angle) {
      inspect = angle;
      angles.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.showroomAngle === angle)));
    }
    if (angle) host.orbit.preset(angle);
  }

  function setModel(car: CarConfig, remember: boolean) {
    if (remember) host.select(car.id);
    model.value = car.id;
    host.frame(menusHidden);
    for (const [action, button] of partButtons) button.textContent = vehicleActionLabel(car.id, action);
    refreshSetup(car);
  }

  function showTab(tab: string) {
    setupPanel.hidden = tab !== 'setup';
    partsPanel.hidden = tab !== 'parts';
    tabs.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.showroomTab === tab)));
  }

  function clearMenus(clear: boolean) {
    menusHidden = clear;
    panel.hidden = clear;
    toggleButton.setAttribute('aria-pressed', String(clear));
    toggleButton.firstChild!.textContent = clear ? 'Mostrar menus ' : 'Ocultar menus ';
    host.frame(clear);
  }

  function focusable() {
    return [...root.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled)')]
      .filter(element => !element.closest('[hidden]'));
  }

  function step(select: HTMLSelectElement, by: number) {
    select.selectedIndex = (select.selectedIndex + by + select.length) % select.length;
    select.dispatchEvent(new Event('change'));
  }

  model.addEventListener('change', () => {
    const car = cars.find(choice => choice.id === model.value);
    if (car) setModel(car, true);
  });
  tabs.forEach(button => button.addEventListener('click', () => showTab(button.dataset.showroomTab!)));
  angles.forEach(button => button.addEventListener('click', () => setAngle(button.dataset.showroomAngle as GarageAngle)));
  find('back').addEventListener('click', host.back);
  photoButton.addEventListener('click', host.photo);
  toggleButton.addEventListener('click', () => clearMenus(!menusHidden));

  surface.addEventListener('contextmenu', event => event.preventDefault());
  surface.addEventListener('pointerdown', event => {
    if (event.button !== 0 && event.button !== 2) return;
    surface.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    surface.classList.add('gs-dragging');
  });
  surface.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const x = event.clientX, y = event.clientY;
    const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(x - other.x, y - other.y);
      host.orbit.zoom(Math.log(Math.max(1, before) / Math.max(1, after)));
    } else if (event.shiftKey || (event.buttons & 2) !== 0) {
      host.orbit.pan((previous.x - x) * .0016, (y - previous.y) * .0016);
    } else host.orbit.rotate((previous.x - x) * .006, (y - previous.y) * .006);
    pointers.set(event.pointerId, { x, y });
    setAngle();
  });
  surface.addEventListener('lostpointercapture', event => {
    pointers.delete(event.pointerId);
    if (!pointers.size) surface.classList.remove('gs-dragging');
  });
  surface.addEventListener('dblclick', () => setAngle('studio'));
  surface.addEventListener('wheel', event => {
    event.preventDefault();
    host.orbit.zoom(event.deltaY * (event.deltaMode === 1 ? .03 : event.deltaMode === 2 ? .4 : .001));
    setAngle();
  }, { passive: false });

  return {
    get active() { return !root.hidden; },
    open() {
      root.hidden = false;
      showTab('setup');
      setAngle('studio');
      menusHidden = false;
      photoKey.hidden = !host.shortcutAvailable('KeyP');
      toggleKey.hidden = !host.shortcutAvailable('KeyZ');
      setModel(cars.find(car => car.id === host.car()) ?? cars[0], false);
      root.focus({ preventScroll: true });
    },
    close() {
      if (root.hidden) return;
      root.hidden = true;
      panel.hidden = false;
      toggleButton.setAttribute('aria-pressed', 'false');
      toggleButton.firstChild!.textContent = 'Ocultar menus ';
      for (const id of pointers.keys()) if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
      pointers.clear();
      surface.classList.remove('gs-dragging');
    },
    focusPhoto() { photoButton.focus({ preventScroll: true }); },
    keyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || !host.shortcutAvailable(event.code)) return false;
      if (event.code === 'Escape' || event.code === 'KeyZ' || event.code === 'KeyP') {
        event.preventDefault();
        if (event.repeat) return true;
        if (event.code === 'Escape') host.back();
        else if (event.code === 'KeyZ') { clearMenus(!menusHidden); toggleButton.focus({ preventScroll: true }); }
        else if (!photoButton.disabled) host.photo();
        return true;
      }
      const native = event.target instanceof HTMLElement && event.target.matches('button, select');
      if (native && /^(Arrow|Home|End|Page|Enter$|NumpadEnter$|Space$)/.test(event.code)) return true;
      if (event.code.startsWith('Arrow')) {
        event.preventDefault();
        host.orbit.rotate(event.code === 'ArrowLeft' ? -.09 : event.code === 'ArrowRight' ? .09 : 0,
          event.code === 'ArrowUp' ? .09 : event.code === 'ArrowDown' ? -.09 : 0);
        setAngle();
        return true;
      }
      return false;
    },
    update(dt: number, edges: EdgeAction[]) {
      refreshStatus();
      if (edges.includes('back')) { host.back(); return; }
      const pad = Array.from(browserGamepads()).find(device => device?.connected && !isWheelDevice(device.id, null) && device.axes.length >= 2 && device.buttons.length >= 10);
      if (pad) {
        const reading = readPadLayout(pad);
        const x = deadzone(reading.rightX), y = deadzone(reading.rightY), zoom = (reading.value[6] ?? 0) - (reading.value[7] ?? 0);
        if (x || y || Math.abs(zoom) > .1) {
          host.orbit.rotate(x * dt * 2.6, -y * dt * 2);
          host.orbit.zoom(zoom * dt * 1.6);
          setAngle();
        }
      }
      if (!edges.length) return;
      const active = document.activeElement;
      if (active instanceof HTMLSelectElement && root.contains(active) && (edges.includes('left') || edges.includes('right'))) {
        step(active, edges.includes('left') ? -1 : 1);
      } else if (edges.includes('confirm') && active instanceof HTMLButtonElement && root.contains(active)) {
        active.click();
      } else if (edges.includes('confirm') && active instanceof HTMLSelectElement && root.contains(active)) {
        step(active, 1);
      } else if (edges.some(edge => edge === 'up' || edge === 'down' || edge === 'left' || edge === 'right' || edge === 'confirm')) {
        const controls = focusable();
        const current = controls.indexOf(active as HTMLElement);
        const next = edges.includes('up') || edges.includes('left') ? -1 : 1;
        controls[current < 0 ? 0 : (current + next + controls.length) % controls.length]?.focus();
      }
    },
  };
}
