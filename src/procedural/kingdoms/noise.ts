/** Value noise on a lattice, smooth and the same on every machine; about -1..1. */
const lattice = (x: number, z: number, seed: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
};
export function noise2(x: number, z: number, seed = 0): number {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  const a = lattice(i, j, seed), b = lattice(i + 1, j, seed), c = lattice(i, j + 1, seed), d = lattice(i + 1, j + 1, seed);
  return a + (b - a) * s + (c + (d - c) * s - a - (b - a) * s) * t;
}
/** Octaves of it: hills with smaller hills on them. */
export function fbm(x: number, z: number, octaves = 4, seed = 0): number {
  let sum = 0, weight = .5;
  for (let i = 0; i < octaves; i++) { sum += noise2(x, z, seed + i * 7) * weight; x = x * 2.03 + 11.7; z = z * 2.03 - 5.3; weight *= .5; }
  return sum;
}
/** Sharp crests where the noise crosses zero, 0..1. */
export const ridged = (x: number, z: number, seed = 0) => {
  const a = 1 - Math.abs(noise2(x, z, seed)), b = 1 - Math.abs(noise2(x * 2.1 + 3.1, z * 2.1, seed + 3));
  return a * a * .68 + b * b * .32;
};
