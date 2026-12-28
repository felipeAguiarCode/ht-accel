import { Color, MeshStandardMaterial, type AnimationClip, type Group } from 'three';
import type { Paint, Part, ViewerContext } from '../shared/types';
import { vehicleHasAeroOption, vehicleWheelStyles } from '../../../src/content/vehicleSetup';

type Finish = Paint & { finish: number; metal: number };
const positionLampCars = new Set(['eclipse-1995', 'impreza-wrx', 'rx7-veilside', 'skyline-r32', 'skyline-r33',
  'charger-1970', 'civic-ek9', 'fusca-1967', 'uno-mille']);
type Rig = {
  car: Group;
  finish?: { paint: MeshStandardMaterial };
  setPaint(rgb: number, metal: number, style?: string): void;
  setLivery?(on: boolean): void;
  setSportWheels?(on: boolean): void;
  setWheels?(style: string): void;
  setWindows(amount: number): void;
  openDoors(amount: number): void;
  openHood?(amount: number): void;
  openTrunk?(amount: number): void;
  openDriver?(amount: number): void;
  openSpoiler?(amount: number): void;
  switchGlass?(on: boolean): void;
  openPods?(amount: number): void;
  openLamps?(amount: number): void;
  popUp?(amount: number): void;
  openIntakes?(amount: number): void;
  setPods?(amount: number): void;
  setPop?(amount: number): void;
  setRoof?(amount: number | boolean): void;
  setRoofPanel?(installed: boolean): void;
  setRoofInstalled?(installed: boolean): void;
  setBoards?(installed: boolean): void;
  setWing?(on: boolean): void;
  setLadder?(on: boolean): void;
  setScreen?(installed: boolean): void;
  lights(low: boolean, brake: boolean, high: boolean, fog: boolean): void;
  steer(input: number): void;
  setDisplay?(rpm: number): void;
  setRPM?(rpm: number, load: number): void;
  setBass?(level: number): void;
  setBeacons?(on: boolean): void;
  updateBeacons?(seconds: number): void;
};

export function standaloneSpec<R extends Rig>(
  id: string, build: () => R,
  display: ((model: R, root: Group, doors: number, hood: number, trunk: number, detail: number) => AnimationClip) | undefined,
  beep: () => void, palette: Finish[],
  setSiren?: (enabled: boolean) => void,
  selectHorn?: (style: string) => void,
) {
  return {
    id,
    paints: palette,
    build(viewer: ViewerContext) {
      const rig = build();
      let style = 'plain';
      let low = false;
      let brake = false;
      let high = false;
      let fog = false;
      let displayMode = 0;
      let sirenTimer: number | undefined;
      const reducedMotion = rig.updateBeacons && window.matchMedia('(prefers-reduced-motion: reduce)');
      const huracan = id === 'lamborghini-huracan';
      const convertible = !!rig.setRoof && id !== 'fusca-1967';
      const visiblePods = () => id !== 'charger-1970' || style !== 'toretto';
      const wheelChoices = vehicleWheelStyles(id);
      const applyWheels = () => {
        if (rig.setWheels && wheelChoices) {
          const index = viewer.isOpen('rimsAlt') ? 2 : viewer.isOpen('rims') ? 1 : 0;
          rig.setWheels(wheelChoices[index].id);
        } else rig.setSportWheels?.(viewer.isOpen('rims'));
      };
      const parkingLights = !!rig.setRoof || id === 'ruf-scr-2025' || id.startsWith('lamborghini-') || positionLampCars.has(id)
        || !!rig.switchGlass || id === 'bmw-m3-gtr-e46';
      const applyLights = () => rig.lights(low || high, brake, high, fog);
      const stopSiren = () => {
        if (sirenTimer === undefined) return;
        window.clearTimeout(sirenTimer);
        sirenTimer = undefined;
        setSiren?.(false);
      };
      if (convertible) rig.setWindows(1);
      rig.setPop?.(1);
      let doors = 0;
      let driver = 0;
      const parts: Part[] = [
        { button: 'doors', key: 'd', duration: huracan ? 835 : 900, set: amount => {
          doors = amount;
          rig.openDoors(amount);
          rig.openDriver?.(Math.max(doors, driver));
        } },
        { button: 'windows', key: 'g', duration: rig.switchGlass ? 0 : huracan ? 730 : 520, initial: convertible,
          set: rig.switchGlass ? amount => rig.switchGlass!(!amount) : rig.setWindows },
        { button: 'rims', key: '', duration: 0, set: applyWheels },
      ];
      if (rig.openHood) parts.push({ button: 'hood', key: 'o', duration: huracan ? 745 : 850, set: amount => {
        rig.openHood!(amount);
        if (amount === 0) viewer.setPart('engineScreen', false);
      } });
      if (rig.openTrunk) parts.push({ button: 'trunk', key: 'k', duration: huracan ? 801 : 850, set: rig.openTrunk });
      if (rig.openDriver) parts.push({ button: 'driverDoor', key: '', duration: 900, set: amount => {
        driver = amount;
        rig.openDriver!(Math.max(doors, driver));
      } });
      if (rig.openSpoiler) parts.push({ button: 'spoiler', key: 'z', duration: 680, set: rig.openSpoiler });
      if (wheelChoices) parts.push({ button: 'rimsAlt', key: '', duration: 0, set: applyWheels });
      const popUp = rig.openPods ?? rig.setPods ?? rig.setPop ?? rig.openLamps ?? rig.popUp;
      if (popUp) parts.push({ button: 'pods', key: 'h', duration: rig.setPop ? 490 : 530, initial: !!rig.setPop, set: popUp, followLights: true, darkWhenClosed: true });
      if (rig.openIntakes) parts.push({ button: 'intakes', key: 'i', duration: 580, set: rig.openIntakes });
      if (rig.setBeacons) parts.push({ button: 'beacons', key: 'j', duration: 0, set: amount => rig.setBeacons!(!!amount) });
      if (rig.setRoof) parts.push({
        button: 'roof', key: 'j', duration: convertible ? 1780 : 0,
        set: amount => rig.setRoof!(convertible ? amount : !!amount),
        press: convertible ? () => {
          const closed = !viewer.isOpen('roof');
          viewer.setPart('roof', closed);
          viewer.setPart('windows', !closed);
        } : undefined,
      });
      if (rig.setWing) parts.push({ button: 'wing', key: 'j', duration: 0, initial: true, set: amount => rig.setWing!(!!amount) });
      if (rig.setRoofPanel) parts.push({ button: 'roof', key: '', duration: 0, set: amount => rig.setRoofPanel!(!amount) });
      if (rig.setRoofInstalled) parts.push({ button: 'roof', key: '', duration: 0, set: amount => rig.setRoofInstalled!(!!amount) });
      if (rig.setBoards) parts.push({ button: 'boards', key: '', duration: 0, initial: true, set: amount => rig.setBoards!(!!amount) });
      if (rig.setLadder) parts.push({ button: 'ladder', key: '', duration: 0, initial: true, set: amount => rig.setLadder!(!!amount) });
      if (rig.setScreen) parts.push({ button: 'engineScreen', key: 'u', duration: 0, set: amount => rig.setScreen!(!amount),
        press: () => {
          const remove = !viewer.isOpen('engineScreen');
          if (remove) viewer.setPart('hood', true);
          viewer.setPart('engineScreen', remove);
        },
      });
      let paint = rig.finish?.paint;
      if (!paint) rig.car.traverse(node => {
        const material = (node as { material?: unknown }).material;
        if (!paint && material instanceof MeshStandardMaterial && (material.name === 'paint' || material.name.endsWith(' • body'))) paint = material;
      });
      paint ??= new MeshStandardMaterial();
      const setDisplay = rig.setRPM ? (rpm: number, load: number) => {
        // Let the authored dashboard reuse its canvas between visible changes.
        rig.setRPM!(Math.round(rpm / 100) * 100, Math.round(load * 20) / 20);
      } : rig.setDisplay ? (rpm: number) => rig.setDisplay!(displayMode && rpm <= 1000 ? 4200 : rpm) : undefined;

      return {
        car: rig.car, paint, parts,
        rig: { steer: rig.steer, setDisplay, setBass: rig.setBass },
        lights(on: boolean, braking: boolean) { low = on; brake = braking; applyLights(); },
        lampModes: () => ({ low, high, fog: fog && !parkingLights }),
        ...(rig.updateBeacons ? { tick(_dt: number, now: number) {
          rig.updateBeacons!(reducedMotion?.matches ? 0 : now / 1000);
          return style === 'policia' && viewer.isOpen('beacons');
        } } : {}),
        supportsAction(action: string) {
          if (action === 'pods') return visiblePods();
          if (action === 'wing') return vehicleHasAeroOption(id, style);
          return (action !== 'beacons' && action !== 'siren') || style === 'policia';
        },
        resetAccessories: stopSiren,
        actions: [
          { button: 'horn', run() { selectHorn?.(style); beep(); } },
          ...(!display ? [{ button: 'display', run() {
            const panelIds = ['doors', 'hood', 'trunk', 'spoiler', 'intakes'].filter(id => parts.some(part => part.button === id));
            const open = !panelIds.every(part => viewer.isOpen(part));
            for (const part of panelIds) viewer.setPart(part, open);
          } }] : []),
          ...(setSiren ? [{ button: 'siren', run() {
            if (sirenTimer !== undefined) { stopSiren(); return; }
            setSiren(true);
            sirenTimer = window.setTimeout(stopSiren, 3600);
          } }] : []),
          ...(id === 'nsx-na2-s-zero' ? [] : [
            { button: 'highBeams', run: () => { high = !high; if (high && popUp) viewer.setPart('pods', true); applyLights(); } },
            { button: parkingLights ? 'dayLights' : 'fogLights', run: () => { fog = !fog; applyLights(); } },
          ]),
        ],
        controls: rig.setDisplay ? [{ id: 'dashboard', showOn: [], states: ['Normal', 'Giro do motor'], set: (state: number) => { displayMode = state; } }] : [],
        setPaint(index: number) {
          const finish = palette[index];
          if (finish) rig.setPaint(finish.finish, finish.metal, style);
          if (style === 'policia') rig.setBeacons?.(viewer.isOpen('beacons'));
        },
        setPaintColor(color: string, index: number) { rig.setPaint(new Color(color).getHex(), palette[index].metal, style); },
        setSkin(skin: string) {
          stopSiren();
          const street = skin === 'original';
          style = rig.setLivery || street ? 'plain' : skin;
          rig.setLivery?.(!street);
          const sport = !street && id !== 'ford-gt-2005' && skin !== 'jota';
          viewer.setPart('rims', wheelChoices ? skin === wheelChoices[1].id : sport);
          if (wheelChoices) viewer.setPart('rimsAlt', skin === wheelChoices[2].id);
          if (rig.openIntakes) viewer.setPart('intakes', skin === 'sv');
          if (rig.setBeacons) viewer.setPart('beacons', skin === 'policia');
          if (rig.setRoof && skin === 'spoon') {
            viewer.setPart('roof', true);
            viewer.setPart('windows', false);
          }
          if (id === 'nsx-na2-s-zero') {
            viewer.setPart('windows', !street);
            viewer.setPart('pods', !street);
          }
          high = false;
          fog = id === 'celica-st205' && !street;
          low = (id === 'celica-st205' || id === 'nsx-na2-s-zero') && !street;
          applyLights();
          return skin === 'stripes' ? 1 : rig.setLivery && !street ? 2 : 0;
        },
        ...(display ? { animations(root: Group) {
          const amount = (part: string) => viewer.amount(part);
          return [display(rig, root, amount('doors'), amount('hood'), amount('trunk'), amount(rig.openIntakes ? 'intakes' : 'pods'))];
        } } : {}),
      };
    },
  };
}
