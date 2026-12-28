import type { CircuitId } from '../../circuits';

/** What fills the panorama of a circuit (R404). Its colours and its hour come from the atmosphere of the course. */
export interface SkyRecipe {
  /** Share of the sky under cumulus, and how much more of it stands low over the horizon. */
  cover: number;
  bank: number;
  /** Base and top of the cumulus (km over the road) and the size of their bodies (1: about 3 km across). */
  base: number;
  top: number;
  size: number;
  /** How opaque they are, and how dark their undersides get (0..1). */
  density: number;
  shade: number;
  /** Thin high streaks, 0..1. */
  cirrus: number;
  /** Where in the cloud volume this sky is cut from: no two circuits share a cloud. */
  seed: number;
  /** The ground as the light sees it from the road, for the reflections and the light from below. */
  ground: string;
}

const FAIR: SkyRecipe = { cover: .34, bank: .10, base: 1.3, top: 3.0, size: 1, density: 1, shade: .42, cirrus: .34, seed: 1, ground: '#4b7f8e' };

const RECIPES: Partial<Record<CircuitId, Partial<SkyRecipe>>> = {
  'forja-solar': {},
  'reino-vulcao': { cover: .46, bank: .16, base: 1.0, top: 3.4, size: 1.25, density: 1.2, shade: .68, cirrus: .1, seed: 23, ground: '#4a3230' },
  'anel-ambar': { cover: .20, bank: .06, base: 1.7, top: 2.6, size: .7, density: .7, shade: .3, cirrus: .85, seed: 41, ground: '#4b7f8e' },
  'pico-cobalto': { cover: .30, bank: .30, base: 1.2, top: 4.6, size: 1.2, density: 1.15, shade: .46, cirrus: .22, seed: 59, ground: '#44778c' },
  'volta-da-caldera': { cover: .52, bank: .05, base: .9, top: 2.3, size: .85, density: 1, shade: .6, cirrus: .3, seed: 77, ground: '#50352f' },
  'reino-selva': { cover: .13, bank: .24, base: 1.1, top: 3.6, size: .85, density: 1, shade: .26, cirrus: .4, seed: 97, ground: '#3c6a3c' },
  'reino-nuvens': { cover: .09, bank: .30, base: .8, top: 5.0, size: 1.05, density: 1.25, shade: .20, cirrus: .28, seed: 113, ground: '#dbe8f6' },
  'reino-gelo': { cover: .16, bank: .12, base: 1.6, top: 2.8, size: .9, density: .8, shade: .6, cirrus: .5, seed: 131, ground: '#6b3a2c' },
};

export const skyRecipe = (circuit: CircuitId): SkyRecipe => ({ ...FAIR, ...RECIPES[circuit] });
