import type { CarConfig } from './game';

const dualClutch = new Set([
  '458', 'ferrari-488', 'ferrari-812', 'ferrari-roma', 'ferrari-sf90', 'ferrari-12cilindri', 'ferrari-laferrari',
  'lamborghini-huracan', 'lamborghini-revuelto', 'lamborghini-temerario', 'mclaren-570s', 'mclaren-elva',
  'mclaren-artura', 'mclaren-gt', 'mercedes-sls-amg',
]);
const automated = new Set([
  'ferrari-f430', 'ferrari-enzo', 'aventador', 'pagani-zonda-revolucion', 'koenigsegg-agera-rs',
]);
const automatic = new Set(['bmw-m4', 'bmw-m5']);
const classicManual = new Set([
  'ferrari-166mm', 'ferrari-250gto', 'ferrari-dino', 'ferrari-dino-gts', 'toyota-2000gt', 'honda-s800',
  'volkswagen-fusca', 'nissan-fairlady-240z', 'porsche-911', 'porsche-930', 'ruf-scr',
]);

/** Arcade torque-interruption times (s). The player's input mode only determines who requests the shift. */
export function shiftTiming(car: Pick<CarConfig, 'id' | 'brand' | 'gears' | 'shiftRpm' | 'redline'>) {
  const model = car.id;
  // Give each car its own small offset within its gearbox family. The same car keeps its feel in a duel.
  let hash = 2166136261;
  for (const char of car.id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const trim = (hash >>> 0) / 4294967296 - 0.5;
  const match = car.shiftRpm / car.redline;
  const base = dualClutch.has(model) ? 0.076 : automated.has(model) ? 0.096
    : automatic.has(model) ? 0.139 : classicManual.has(model) ? 0.169
      : car.gears <= 4 || car.brand === 'Police' && car.gears <= 5 ? 0.156 : 0.12;
  const up = base + trim * 0.017;
  const down = base * (0.84 + 0.15 * match) - trim * 0.013;
  return { up, down };
}
