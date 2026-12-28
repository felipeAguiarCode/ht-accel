import { heritageSkins } from './heritageSkins';

export interface VehicleSetup {
  edition: string;
  skin?: string;
  options: Record<string, boolean>;
}

export const FACTORY_SETUP: VehicleSetup = { edition: 'original', options: {} };

export interface VehicleOption { id: string; label: string; initial: boolean }
export interface VehicleEdition { id: string; label: string }
export interface VehicleSkin extends VehicleEdition { color?: string; fixedPaint?: boolean }

const originalSkin: VehicleSkin = { id: 'original', label: 'Original' };
const gulf: VehicleSkin = { id: 'gulf', label: 'Gulf', color: '#8ac9e8', fixedPaint: true };
const skins: Record<string, VehicleSkin[]> = {
  anthracite: [{ ...originalSkin, label: 'Silencerz' }, { id: 'veil', label: 'Veil', color: '#1d242b', fixedPaint: true }, { id: 'solar', label: 'Solar', color: '#ff6906', fixedPaint: true }],
  bassline: [{ ...originalSkin, label: 'Teku' }, { id: 'pulse', label: 'Pulse', color: '#5013ae', fixedPaint: true }, { id: 'apex', label: 'Apex', color: '#ff5810', fixedPaint: true }],
  'bone-shaker': [{ ...originalSkin, label: 'Candy Apple' }, { id: 'maniacs', label: 'Metal Maniacs', color: '#161519', fixedPaint: true }, { id: 'teku', label: 'Teku', color: '#f8f8f0', fixedPaint: true }],
  'deora-ii': [{ ...originalSkin, label: 'Azul Pacífico' }, { id: 'teku', label: 'Teku', color: '#f7f8fe', fixedPaint: true }, { id: 'sunset', label: 'Sunset', color: '#f56214', fixedPaint: true }],
  'rd-02': [{ ...originalSkin, label: 'Racing Drones' }, { id: 'ion', label: 'Ion', color: '#e8f4ff', fixedPaint: true }, { id: 'ember', label: 'Ember', color: '#b40d1c', fixedPaint: true }],
  rivited: [{ ...originalSkin, label: 'Metal Maniacs' }, { id: 'inferno', label: 'Inferno', color: '#c00c13', fixedPaint: true }, { id: 'glacier', label: 'Glacier', color: '#f2faff', fixedPaint: true }],
  'twin-mill': [{ ...originalSkin, label: 'Candy Red' }, { id: 'teku', label: 'Teku', color: '#f3f4fb', fixedPaint: true }, { id: 'metal', label: 'Metal Maniacs', color: '#292936', fixedPaint: true }],
  'celero-gt': [{ ...originalSkin, label: 'Vermelho-cereja' }, { id: 'teku', label: 'Teku nº 01', color: '#f4f9ff', fixedPaint: true }, { id: 'apex', label: 'Apex nº 9', color: '#8326b9', fixedPaint: true }],
  chicane: [{ ...originalSkin, label: 'Teku' }, { id: 'team', label: 'Team Colors', color: '#ff6506', fixedPaint: true }, { id: 'sakura', label: 'Sakura', color: '#311742', fixedPaint: true }],
  hollowback: [{ ...originalSkin, label: 'Metal Maniacs' }, { id: 'pulse', label: 'Acceleron', color: '#ff6307', fixedPaint: true }, { id: 'rally', label: 'Rally nº 776', color: '#17181c', fixedPaint: true }],
  'porsche-917-rsai': [{ ...originalSkin, label: 'Test' }, { id: 'gulf', label: 'Gulf nº 20', color: '#77c8ef', fixedPaint: true }, { id: 'hippie', label: 'Hippie nº 03', color: '#55168d', fixedPaint: true }],
  'power-rage': [{ ...originalSkin, label: 'Teku nº 7' }, { id: 'pulse', label: 'Pulse', color: '#3c176c', fixedPaint: true }, { id: 'carbon', label: 'Carbon', color: '#ffb300', fixedPaint: true }],
  'bmw-m3-gtr-e46': [originalSkin, { id: 'wanted', label: 'Most Wanted', fixedPaint: true }, { id: 'motorsport', label: 'ALMS nº 42', fixedPaint: true }],
  'alpine-vision-gt': [{ ...originalSkin, label: 'Normal nº 05' }, { id: 'gulf', label: 'Gulf nº 36', fixedPaint: true }, { id: 'noir', label: 'Noir nº 75', fixedPaint: true }],
  'mercedes-amg-vision-gt': [originalSkin, { id: 'petrol', label: 'Apex nº 63', fixedPaint: true }, { id: 'red', label: 'Rubi', fixedPaint: true }],
  'jaguar-vision-gt-coupe': [{ id: 'original', label: 'Satin Silver', fixedPaint: true }, { id: 'british', label: 'British', fixedPaint: true }, { id: 'heritage', label: 'Heritage', fixedPaint: true }],
  'lambo-v12-vision-gt': [{ ...originalSkin, label: 'Verde Gea' }, { id: 'arancio', label: 'Arancio', fixedPaint: true }, { id: 'corsa', label: 'Corsa nº 63', fixedPaint: true }],
  'mazda-lm55-vision-gt': [{ ...originalSkin, label: 'Branco Pérola' }, { id: 'renown', label: 'Renown nº 55', fixedPaint: true }, { id: 'soul', label: 'Soul Red', fixedPaint: true }],
  'mclaren-ultimate-vision-gt': [{ ...originalSkin, label: 'Performance nº 91' }, { id: 'gulf', label: 'Gulf nº 4', fixedPaint: true }, { id: 'noir', label: 'Noir nº 91', fixedPaint: true }],
  'peugeot-l750r-vision-gt': [{ ...originalSkin, label: 'Prata Sport' }, { id: 'heritage', label: 'Héritage nº 3', fixedPaint: true }, { id: 'krypto', label: 'Kryptonite nº 93', fixedPaint: true }],
  'skyline-r34': [originalSkin, { id: 'brian', label: 'Brian · 2 Fast 2 Furious', color: '#acb7c1', fixedPaint: true }],
  'supra-mk4-a80': [originalSkin, { id: 'brian', label: 'Brian · Candy Orange', color: '#ff6609', fixedPaint: true }],
  'porsche-917k': [{ ...originalSkin, label: 'Normal' }, { id: 'livery', label: 'Adesivada' }],
  'celica-st205': [originalSkin, { id: 'rally', label: 'Rali', color: '#fffffd' }],
  'ford-gt-2005': [{ ...originalSkin, label: 'Normal' }, gulf, { id: 'stripes', label: 'Duas faixas', color: '#2763d5' }],
  'nsx-na2-s-zero': [originalSkin, { id: 'circuit', label: 'Circuito', color: '#fffdf4' }],
  'ruf-scr-2025': [{ ...originalSkin, label: 'Normal' }, gulf, { id: 'castrol', label: 'Castrol', color: '#fffaf0', fixedPaint: true }],
  'starion-gsr-vr': [{ ...originalSkin, label: 'Normal' }, { id: 'race', label: 'Corrida', color: '#fffaf0', fixedPaint: true }],
  'honda-s2000-ap1': [originalSkin, gulf, { id: 'spoon', label: 'Spoon Sports', color: '#ffce00', fixedPaint: true }],
  'mazda-mx5-na': [originalSkin, gulf, { id: 'pacman', label: 'PAC-MAN', color: '#091035', fixedPaint: true }],
  'ruf-ctr-1987': [originalSkin, { id: 'rexy', label: 'REXY', color: '#05c963', fixedPaint: true }],
  'lamborghini-huracan': [originalSkin, { id: 'gold', label: 'Gold', color: '#ffb523', fixedPaint: true }],
  'lamborghini-aventador': [originalSkin, { id: 'policia', label: 'Polícia', color: '#578bd9', fixedPaint: true }],
  'lamborghini-diablo': [originalSkin, { id: 'jota', label: 'Jota', color: '#9654db', fixedPaint: true },
    { id: 'corsa', label: 'Corsa', color: '#ff610b', fixedPaint: true }],
  'lamborghini-gallardo': [originalSkin, gulf, { id: 'trofeo', label: 'Trofeo', color: '#151820', fixedPaint: true }],
  'lamborghini-murcielago': [originalSkin, { id: 'sv', label: 'SV', color: '#f4f5f6', fixedPaint: true },
    { id: 'midnight', label: 'Midnight', color: '#5620a8', fixedPaint: true }],
  'eclipse-1995': [originalSkin, { id: 'brian', label: 'Brian', color: '#93ef14', fixedPaint: true },
    { id: 'ralliart', label: 'Ralliart', color: '#f6f6f4', fixedPaint: true }],
  'impreza-wrx': [originalSkin, { id: 'han', label: 'Han', color: '#ff5b07', fixedPaint: true },
    { id: 'rally', label: 'Rally nº 5', color: '#0345c9', fixedPaint: true }],
  'rx7-veilside': [originalSkin, { id: 'han', label: 'Han', color: '#ff5e08', fixedPaint: true },
    { id: 'renown', label: 'Renown nº 55', color: '#ff571b', fixedPaint: true }],
  'skyline-r32': [originalSkin, { id: 'godzilla', label: 'Godzilla', color: '#0b192a', fixedPaint: true },
    { id: 'calsonic', label: 'Calsonic', color: '#0850c9', fixedPaint: true }],
  'skyline-r33': [originalSkin, { id: 'nismo', label: '400R', color: '#de1522', fixedPaint: true },
    { id: 'pennzoil', label: 'Pennzoil', color: '#ffcd0a', fixedPaint: true }],
  'charger-1970': [originalSkin, { id: 'toretto', label: 'Toretto · 2001', color: '#07080b', fixedPaint: true }],
  'civic-ek9': [originalSkin, { id: 'spoon', label: 'Spoon nº 95', fixedPaint: true },
    { id: 'mugen', label: 'Mugen nº 16', fixedPaint: true }],
  'fusca-1967': [originalSkin, { id: 'rally', label: 'Herbie nº 53', fixedPaint: true },
    { id: 'black', label: 'Black Edition', fixedPaint: true }],
  'uno-mille': [originalSkin, { id: 'fiber', label: 'Giro Fibra nº 07', fixedPaint: true },
    { id: 'rescue', label: 'Resgate nº 01', fixedPaint: true }],
};
export const vehicleSkins = (id: string): readonly VehicleSkin[] => {
  const additional = heritageSkins(id);
  return additional.length ? [...(skins[id] ?? [originalSkin]), ...additional] : skins[id] ?? [];
};
export const selectedVehicleSkin = (id: string, setup: VehicleSetup = FACTORY_SETUP) =>
  vehicleSkins(id).find(skin => skin.id === (setup.skin ?? (id === 'porsche-917k' && setup.edition === 'livery' ? 'livery' : 'original')));

export function skinPortrait(id: string, skin: string): string {
  const gallery = 'assets/ui/vehicles/';
  return skin === 'original' ? `${gallery}${id}.webp` : `${gallery}skins/${id}-${skin}.webp`;
}

const sport: VehicleEdition = { id: 'sport', label: 'Sport' };
const street: VehicleEdition = { id: 'original', label: 'Original' };
const display: VehicleEdition = { id: 'display', label: 'Exposição' };
const editions: Record<string, VehicleEdition[]> = {
  anthracite: [street, display],
  bassline: [street, display],
  'bone-shaker': [street, display],
  'deora-ii': [street, display],
  'rd-02': [street, display],
  rivited: [street, display],
  'twin-mill': [street, display],
  'celero-gt': [street, display],
  chicane: [street, display],
  hollowback: [street, display],
  'porsche-917-rsai': [street, display],
  'power-rage': [street, display],
  'bmw-m3-gtr-e46': [street, display],
  'alpine-vision-gt': [street, display],
  'mercedes-amg-vision-gt': [street, display],
  'jaguar-vision-gt-coupe': [street, display],
  'lambo-v12-vision-gt': [street, display],
  'mazda-lm55-vision-gt': [street, display],
  'mclaren-ultimate-vision-gt': [street, display],
  'peugeot-l750r-vision-gt': [street, display],
  'levin-ae85': [{ id: 'original', label: 'SR' }, sport],
  'mitsubishi-gto-1998': [{ id: 'original', label: 'Jan–Jul' }, { id: 'facelift', label: 'Ago–Dez' }, sport],
  'ferrari-enzo': [street, sport, display],
  'toyota-mr2-aw11': [street, sport, display],
  'eclipse-1995': [street, display],
  'impreza-wrx': [street, display],
  'rx7-veilside': [street, display],
  'skyline-r32': [street, display],
  'skyline-r33': [street, display],
  'charger-1970': [street, display],
  'civic-ek9': [street, display],
  'fusca-1967': [street, display],
  'uno-mille': [street, display],
};

export const SPORT_SETUP: Record<string, { paint: number; parts: Record<string, boolean>; lamps?: boolean }> = {
  'ferrari-f50': { paint: 2, parts: { roof: false, windows: true, rims: true } },
  'integra-type-r-dc2': { paint: 2, parts: { windows: true, rims: true } },
  'lamborghini-veneno': { paint: 1, parts: { windows: true, rims: true }, lamps: true },
  'nissan-350z': { paint: 2, parts: { windows: true, rims: true }, lamps: true },
  'plymouth-superbird': { paint: 2, parts: { windows: true, rims: true }, lamps: true },
};

export const vehicleEditions = (id: string): VehicleEdition[] => editions[id] ?? (SPORT_SETUP[id] ? [street, sport] : [street]);

const skinAeroCars = new Set([
  'mercedes-amg-vision-gt',
  'lambo-v12-vision-gt', 'mazda-lm55-vision-gt', 'mclaren-ultimate-vision-gt', 'peugeot-l750r-vision-gt',
]);
const skinKitCars = new Set(['anthracite', 'bassline', 'bone-shaker', 'rd-02', 'rivited', 'twin-mill',
  'celero-gt', 'chicane', 'hollowback', 'power-rage']);
// The 917 also has markings and fences in its original paint, so its kit is always offered.
const aeroKitCars = new Set([...skinKitCars, 'porsche-917-rsai']);
export const vehicleHasAeroOption = (id: string, skin = 'original') =>
  !(skinAeroCars.has(id) || skinKitCars.has(id)) || (skin !== 'original' && skin !== 'plain');

const wingCars = new Set([
  'bmw-m3-gtr-e46', 'alpine-vision-gt', ...skinAeroCars,
  'deora-ii', ...aeroKitCars,
  '3000gt-z15a', 'impreza-22b', 'integra-type-r-dc2', 'lamborghini-veneno', 'levin-ae85',
  'mitsubishi-gto-1998', 'nissan-350z', 'plymouth-superbird', 'rx7-fd3s', 'silvia-s13',
  'supra-jza80', 'supra-mk4-a80', 'trueno-ae86', 'celica-st205',
  'eclipse-1995', 'impreza-wrx', 'rx7-veilside', 'skyline-r32', 'skyline-r33', 'civic-ek9',
]);
const wheelCars = new Set([
  'ferrari-enzo', 'ferrari-f50', 'ferrari-testarossa', 'integra-type-r-dc2', 'lamborghini-veneno',
  'levin-ae85', 'mitsubishi-gto-1998', 'nissan-350z', 'plymouth-superbird', 'supra-mk4-a80', 'toyota-mr2-aw11',
  'celica-st205', 'ford-gt-2005', 'nsx-na2-s-zero', 'ruf-scr-2025', 'starion-gsr-vr',
  'honda-s2000-ap1', 'mazda-mx5-na', 'ruf-ctr-1987', 'lamborghini-huracan',
  'lamborghini-aventador', 'lamborghini-diablo', 'lamborghini-gallardo', 'lamborghini-murcielago',
  'eclipse-1995', 'impreza-wrx', 'rx7-veilside', 'skyline-r32', 'skyline-r33', 'charger-1970',
]);
export const hasSoftTop = (id: string) => id === 'honda-s2000-ap1' || id === 'mazda-mx5-na';

const wheelStyles: Record<string, readonly VehicleEdition[]> = {
  anthracite: [{ id: 'plain', label: 'CM6' }, { id: 'veil', label: 'Veil' }, { id: 'solar', label: 'Solar' }],
  bassline: [{ id: 'plain', label: 'CM6' }, { id: 'pulse', label: 'Pulse' }, { id: 'apex', label: 'Apex' }],
  'bone-shaker': [{ id: 'plain', label: 'Cinco raios' }, { id: 'maniacs', label: 'Bronze' }, { id: 'teku', label: 'Dez raios' }],
  'deora-ii': [{ id: 'plain', label: 'Originais' }, { id: 'teku', label: 'Teku' }, { id: 'sunset', label: 'Sunset' }],
  'rd-02': [{ id: 'plain', label: 'Originais' }, { id: 'ion', label: 'Ion' }, { id: 'ember', label: 'Ember' }],
  rivited: [{ id: 'plain', label: 'Originais' }, { id: 'inferno', label: 'Inferno' }, { id: 'glacier', label: 'Glacier' }],
  'twin-mill': [{ id: 'plain', label: 'Cinco raios' }, { id: 'teku', label: 'Turbina' }, { id: 'metal', label: 'Slicks' }],
  'celero-gt': [{ id: 'plain', label: 'Dez raios duplos' }, { id: 'teku', label: 'Cinco raios duplos' }, { id: 'apex', label: 'Turbina' }],
  chicane: [{ id: 'plain', label: 'CM6' }, { id: 'team', label: 'Raios duplos' }, { id: 'sakura', label: 'Pétalas' }],
  hollowback: [{ id: 'plain', label: 'CM5' }, { id: 'pulse', label: 'CM6' }, { id: 'rally', label: 'Oito raios' }],
  'porsche-917-rsai': [{ id: 'plain', label: 'Discos de carbono' }, { id: 'gulf', label: 'Magnésio' }, { id: 'hippie', label: '18 aletas' }],
  'power-rage': [{ id: 'plain', label: 'Seis raios' }, { id: 'pulse', label: 'Sete raios' }, { id: 'carbon', label: 'Slicks' }],
  'bmw-m3-gtr-e46': [{ id: 'plain', label: 'Rua' }, { id: 'wanted', label: 'Most Wanted' }, { id: 'motorsport', label: 'ALMS' }],
  'alpine-vision-gt': [{ id: 'plain', label: 'Alpine' }, { id: 'gulf', label: 'Gulf' }, { id: 'noir', label: 'Noir' }],
  'mercedes-amg-vision-gt': [{ id: 'plain', label: 'Irídio' }, { id: 'petrol', label: 'Apex' }, { id: 'red', label: 'Rubi' }],
  'lambo-v12-vision-gt': [{ id: 'plain', label: 'Hexagonais' }, { id: 'arancio', label: 'Raios em Y' }, { id: 'corsa', label: '12 raios' }],
  'mazda-lm55-vision-gt': [{ id: 'plain', label: 'LM55' }, { id: 'renown', label: 'Renown' }, { id: 'soul', label: 'Bronze' }],
  'mclaren-ultimate-vision-gt': [{ id: 'plain', label: '36 aletas' }, { id: 'gulf', label: 'Raios duplos' }, { id: 'noir', label: 'Aletas invertidas' }],
  'peugeot-l750r-vision-gt': [{ id: 'plain', label: 'Prata Sport' }, { id: 'heritage', label: 'Turbofan' }, { id: 'krypto', label: 'Raios triplos' }],
  'civic-ek9': [{ id: 'plain', label: 'Honda 15″' }, { id: 'spoon', label: 'Spoon SW388' }, { id: 'mugen', label: 'Mugen MF10' }],
  'fusca-1967': [{ id: 'plain', label: 'Calotas VW' }, { id: 'rally', label: 'Herbie · Aço' }, { id: 'black', label: 'Cinco pétalas' }],
  'uno-mille': [{ id: 'plain', label: 'Calotas 13″' }, { id: 'fiber', label: 'Aço preto' }, { id: 'rescue', label: 'Brancas 14″' }],
};
export const vehicleWheelStyles = (id: string) => wheelStyles[id];

export function vehicleOptions(id: string): VehicleOption[] {
  const options: VehicleOption[] = [];
  if (wingCars.has(id)) options.push({ id: 'wing', label: 'Aerofólio', initial: true });
  if (id === 'ferrari-f50') options.push({ id: 'roof', label: 'Teto rígido', initial: true });
  if (id === 'toyota-mr2-aw11') options.push({ id: 'roof', label: 'Retirar painéis T-bar', initial: false });
  if (hasSoftTop(id)) options.push({ id: 'roof', label: 'Capota', initial: false });
  if (id === 'fusca-1967') options.push({ id: 'roof', label: 'Teto', initial: false });
  if (id === 'rivited') options.push({ id: 'roof', label: 'Painéis do teto', initial: false });
  if (id === 'bone-shaker') options.push({ id: 'roof', label: 'Teto rígido', initial: false });
  if (id === 'deora-ii') options.push({ id: 'boards', label: 'Pranchas', initial: true });
  if (id === 'uno-mille') options.push({ id: 'ladder', label: 'Escada', initial: true });
  if (wheelCars.has(id) || wheelStyles[id]) options.push({ id: 'rims', label: 'Rodas Sport', initial: false });
  if (wheelStyles[id]) options.push({ id: 'rimsAlt', label: 'Rodas alternativas', initial: false });
  return options;
}

export const hasVehicleVariants = (id: string) => vehicleEditions(id).length > 1 || vehicleSkins(id).length > 1 || vehicleOptions(id).length > 0;

export function vehicleOptionDefault(id: string, edition: string, option: VehicleOption, skin?: string): boolean {
  if (wheelStyles[id] && (option.id === 'rims' || option.id === 'rimsAlt')) {
    return skin === wheelStyles[id][option.id === 'rims' ? 1 : 2].id;
  }
  if (id === 'lamborghini-diablo' && skin === 'jota' && option.id === 'rims') return false;
  if (option.id === 'rims' && skin && skin !== 'original' && (skin !== 'brian' || id === 'eclipse-1995') && !skin.startsWith('heritage-') && id !== 'ford-gt-2005' && wheelCars.has(id)) return true;
  if (option.id === 'roof' && id === 'honda-s2000-ap1' && skin === 'spoon') return true;
  if (edition !== 'sport') return option.initial;
  const preset = SPORT_SETUP[id]?.parts[option.id];
  if (preset !== undefined) return preset;
  return option.id === 'rims' && ['ferrari-enzo', 'toyota-mr2-aw11', 'levin-ae85', 'mitsubishi-gto-1998'].includes(id)
    ? true : option.initial;
}

export function vehicleConfigurationGroups(id: string, setup: VehicleSetup) {
  const editions = vehicleEditions(id);
  const groups: { label: string; icon: 'car' | 'skin' | 'rims' | 'roof' | 'wing'; choices: string[]; active: number; apply(index: number): VehicleSetup }[] = [];
  if (editions.length > 1) groups.push({
    label: 'Versão', icon: 'car',
    choices: editions.map(edition => edition.label),
    active: Math.max(0, editions.findIndex(edition => edition.id === setup.edition)),
    apply: (index: number) => ({ ...setup, edition: editions[index].id, options: {} }),
  });
  const skins = vehicleSkins(id);
  if (skins.length > 1) groups.push({
    label: 'Skin', icon: 'skin', choices: skins.map(skin => skin.label),
    active: Math.max(0, skins.findIndex(skin => skin.id === selectedVehicleSkin(id, setup)?.id)),
    apply: index => ({ ...setup, skin: skins[index].id, options: {} }),
  });
  const options = vehicleOptions(id);
  const wheels = vehicleWheelStyles(id);
  const isOn = (option: typeof options[number]) => setup.options[option.id] ?? vehicleOptionDefault(id, setup.edition, option, setup.skin);
  for (const option of options) {
    if (option.id === 'wing' && !vehicleHasAeroOption(id, setup.skin)) continue;
    if (wheels && option.id === 'rims') {
      const alternate = options.find(choice => choice.id === 'rimsAlt');
      groups.push({ label: 'Rodas', icon: 'rims', choices: wheels.map(choice => choice.label),
        active: alternate && isOn(alternate) ? 2 : Number(isOn(option)),
        apply: index => ({ ...setup, options: { ...setup.options, rims: index === 1, rimsAlt: index === 2 } }),
      });
      continue;
    }
    if (option.id === 'rimsAlt') continue;
    const skinAero = option.id === 'wing' && skinAeroCars.has(id);
    const skinKit = option.id === 'wing' && aeroKitCars.has(id);
    const label = skinAero ? 'Aletas' : skinKit ? 'Kit aerodinâmico' : option.id === 'rims' ? 'Rodas'
      : option.id === 'roof' && !hasSoftTop(id) && id !== 'rivited' ? 'Teto' : option.label;
    const choices = option.id === 'rims' ? ['Originais', 'Sport']
      : option.id === 'roof' ? hasSoftTop(id) ? ['Recolhida', 'Fechada'] : id === 'toyota-mr2-aw11' || id === 'rivited' ? ['Painéis instalados', 'Painéis removidos'] : id === 'fusca-1967' ? ['Fechado', 'Aberto'] : ['Aberto', 'Rígido']
      : option.id === 'ladder' ? ['Sem escada', 'Com escada']
      : option.id === 'boards' ? ['Removidas', 'Instaladas']
      : skinKit ? ['Removido', 'Instalado']
      : skinAero ? ['Removidas', 'Instaladas']
      : ['Sem aerofólio', 'Com aerofólio'];
    groups.push({
      label, choices, icon: option.id === 'rims' ? 'rims' : option.id === 'roof' || option.id === 'ladder' ? 'roof' : 'wing',
      active: Number(isOn(option)),
      apply: (index: number) => ({ ...setup, options: { ...setup.options, [option.id]: index === 1 } }),
    });
  }
  return groups;
}

export const VEHICLE_ACTIONS = {
  lights: { label: 'Luzes', key: 'KeyF', pad: 12 },
  pods: { label: 'Faróis escamoteáveis', key: 'KeyG', pad: 13 },
  doors: { label: 'Portas', key: 'KeyH', pad: 14 },
  hood: { label: 'Capô / tampa do motor', key: 'KeyJ', pad: 15 },
  windows: { label: 'Vidros', key: 'KeyL', pad: 0 },
  driverDoor: { label: 'Porta do motorista', key: 'Quote', pad: null },
  trunk: { label: 'Porta-malas', key: 'KeyK', pad: 1 },
  spoiler: { label: 'Spoiler móvel', key: 'KeyM', pad: 2 },
  roof: { label: 'Teto', key: 'KeyT', pad: 3 },
  horn: { label: 'Buzina', key: 'KeyN', pad: 4 },
  display: { label: 'Exposição', key: 'KeyU', pad: 5 },
  wing: { label: 'Aerofólio', key: 'KeyR', pad: 11 },
  dashboard: { label: 'Modo do painel', key: 'KeyI', pad: 8 },
  highBeams: { label: 'Faróis altos', key: 'KeyB', pad: null },
  fogLights: { label: 'Faróis de neblina', key: 'KeyY', pad: null },
  dayLights: { label: 'Luzes de posição / diurnas', key: 'Comma', pad: null },
  engineScreen: { label: 'Grade do motor', key: 'KeyO', pad: null },
  intakes: { label: 'Aletas de admissão', key: 'BracketLeft', pad: null },
  beacons: { label: 'Giroflex', key: 'BracketRight', pad: null },
  siren: { label: 'Sirene', key: 'Semicolon', pad: null },
  ladder: { label: 'Escada de teto', key: 'Period', pad: null },
  boards: { label: 'Pranchas', key: 'Slash', pad: null },
  soundstage: { label: 'Som da caçamba', key: 'Digit0', pad: null },
} as const;
export type VehicleAction = keyof typeof VEHICLE_ACTIONS;
// The driverless 917 opens an electronics capsule and cooling ducts instead of doors and a bonnet.
const actionLabels: Readonly<Record<string, Partial<Record<VehicleAction, string>>>> = {
  'porsche-917-rsai': { doors: 'Cápsula da central', hood: 'Dutos de refrigeração', windows: 'Sensores' },
};
export const vehicleActionLabel = (id: string, action: VehicleAction): string => actionLabels[id]?.[action] ?? VEHICLE_ACTIONS[action].label;
export const vehicleActionIds = Object.keys(VEHICLE_ACTIONS) as VehicleAction[];
