import type { CarConfig } from '../game';

type Vehicle = [id: string, brand: CarConfig['brand'], name: string, year: number, power: number,
  gears: number, length: number, wheelbase: number, engine: string, redline: number, color: string];

// Factory specifications are shown on the card. The race calibration is shared across the garage.
const vehicles: Vehicle[] = [
  ['anthracite', 'Hot Wheels', 'Anthracite', 2005, 610, 6, 4.86, 3.516, 'anthracite', 8600, '#dce1eb'],
  ['bassline', 'Hot Wheels', 'Bassline', 2005, 540, 6, 5.26, 3.19, 'bassline', 7600, '#f6f8ff'],
  ['bone-shaker', 'Hot Wheels', 'Bone Shaker', 2006, 620, 6, 4.15, 2.95, 'bone-shaker', 7200, '#b20e1b'],
  ['deora-ii', 'Hot Wheels', 'Deora II', 2005, 490, 5, 4.87, 3.105, 'deora-ii', 7200, '#274abe'],
  ['rd-02', 'Hot Wheels', 'RD-02', 2005, 680, 6, 5.13, 3.175, 'rd-02', 9000, '#171c20'],
  ['rivited', 'Hot Wheels', 'Rivited', 2005, 580, 6, 5.32, 3.18, 'rivited', 7200, '#ffb51d'],
  ['twin-mill', 'Hot Wheels', 'Twin Mill', 1969, 715, 6, 5.26, 3.09, 'twin-mill', 6500, '#c90b13'],
  // Later additions go last: the sprint rivals and the flame colours are dealt in this order.
  ['celero-gt', 'Hot Wheels', 'Celero GT', 2023, 720, 6, 4.6, 2.727, 'celero-gt', 8400, '#cf1024'],
  ['chicane', 'Hot Wheels', 'Chicane', 2005, 700, 6, 4.95, 2.937, 'chicane', 8000, '#0276eb'],
  ['hollowback', 'Hot Wheels', 'Hollowback', 2005, 650, 6, 4.89, 2.937, 'hollowback', 8000, '#d90e1c'],
  ['porsche-917-rsai', 'Hot Wheels', 'Porsche 917-RS AI', 2025, 725, 6, 4.91, 2.95, 'porsche-917-rsai', 8400, '#262d38'],
  ['power-rage', 'Hot Wheels', 'Power Rage', 2005, 570, 6, 4.89, 2.937, 'power-rage', 9000, '#f1f0e8'],
];
// Preserve the published setup for the earlier garage when adding new catalogue entries.
const calibrationOrder = ['anthracite', 'bassline', 'deora-ii', 'rd-02', 'rivited', 'bone-shaker', 'twin-mill',
  'celero-gt', 'chicane', 'hollowback', 'porsche-917-rsai', 'power-rage'];

export const vehicleDimensions = new Map(vehicles.map(([id, , , , , , , wheelbase]) => [id, { wheelbase }]));
export const vehicleYears = new Map(vehicles.map(([id, , , year]) => [id, String(year)]));

const gearRatios: Record<number, number[]> = {
  5: [.27, .43, .58, .76], 6: [.25, .39, .53, .66, .79],
};
export const proceduralGarage: CarConfig[] = vehicles.map(([id, brand, name, year, powerPs, gears, length, , engineSound, redline, color]) => {
  const index = calibrationOrder.indexOf(id);
  const maxSpeed = Math.round(310 + 14 * Math.min(665, Math.max(0, powerPs - 85)) / 665) + Number(id === 'deora-ii');
  return {
    id, brand, name, short: name.replace(/^Porsche /, '').toUpperCase(), powerPs, gears, length, engineSound, redline, color,
    subtitle: `${year} · ${powerPs} PS`, modelPath: `cars/${id}.js`, procedural: true, maxSpeed,
    shiftRpm: Math.round(redline * .95 / 50) * 50,
    shiftSpeeds: gearRatios[gears].map(ratio => Math.round(maxSpeed * ratio)),
    acceleration: 46 + ((index + 1) % 5 - 2) * .35,
    handling: .98 + (index % 4) * .015,
    driftControl: .98 + ((index + 1) % 5) * .012,
  };
});
