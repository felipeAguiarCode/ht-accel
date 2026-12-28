/** Side of the cloud volume (texels). It tiles on every axis. */
export const VOLUME_SIZE = 64;

function lattice(period: number, seed: number): Float32Array {
  const values = new Float32Array(period ** 3 * 3);
  let state = (seed * 7919 + period * 104729) >>> 0;
  for (let i = 0; i < values.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    values[i] = (state >>> 8) / 16777216;
  }
  return values;
}

/** 1 at the feature points of a jittered grid, 0 a cell away: round billows side by side. */
function billows(period: number, seed: number): Float32Array {
  const out = new Float32Array(VOLUME_SIZE ** 3), points = lattice(period, seed), cell = VOLUME_SIZE / period;
  const near = new Float32Array(27 * 3);
  for (let cz = 0; cz < period; cz++) for (let cy = 0; cy < period; cy++) for (let cx = 0; cx < period; cx++) {
    let n = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const k = (((cz + dz + period) % period * period + (cy + dy + period) % period) * period + (cx + dx + period) % period) * 3;
      near[n++] = dx + points[k]; near[n++] = dy + points[k + 1]; near[n++] = dz + points[k + 2];
    }
    for (let z = 0; z < cell; z++) for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      const px = (x + .5) / cell, py = (y + .5) / cell, pz = (z + .5) / cell;
      let best = 9;
      for (let i = 0; i < 81; i += 3) {
        const ex = near[i] - px, ey = near[i + 1] - py, ez = near[i + 2] - pz, d = ex * ex + ey * ey + ez * ez;
        if (d < best) best = d;
      }
      out[((cz * cell + z) * VOLUME_SIZE + cy * cell + y) * VOLUME_SIZE + cx * cell + x] = Math.max(0, 1 - Math.sqrt(best));
    }
  }
  return out;
}

function gradient(period: number, seed: number): Float32Array {
  const out = new Float32Array(VOLUME_SIZE ** 3), values = lattice(period, seed), scale = period / VOLUME_SIZE;
  const at = (x: number, y: number, z: number) => values[((z % period * period + y % period) * period + x % period) * 3];
  let i = 0;
  for (let z = 0; z < VOLUME_SIZE; z++) for (let y = 0; y < VOLUME_SIZE; y++) for (let x = 0; x < VOLUME_SIZE; x++) {
    const ix = Math.floor(x * scale), iy = Math.floor(y * scale), iz = Math.floor(z * scale);
    let u = x * scale - ix, v = y * scale - iy, w = z * scale - iz;
    u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
    const low = (at(ix, iy, iz) * (1 - u) + at(ix + 1, iy, iz) * u) * (1 - v) + (at(ix, iy + 1, iz) * (1 - u) + at(ix + 1, iy + 1, iz) * u) * v;
    const high = (at(ix, iy, iz + 1) * (1 - u) + at(ix + 1, iy, iz + 1) * u) * (1 - v) + (at(ix, iy + 1, iz + 1) * (1 - u) + at(ix + 1, iy + 1, iz + 1) * u) * v;
    out[i++] = low * (1 - w) + high * w;
  }
  return out;
}

/** Spread over 0..1 so that a share c of the volume lies above 1 − c: the cover of a sky is the cover asked for. */
function equalise(values: Float32Array, data: Uint8Array, channel: number): void {
  const bins = 4096, count = new Uint32Array(bins);
  let low = Infinity, high = -Infinity;
  for (const value of values) { if (value < low) low = value; if (value > high) high = value; }
  const scale = (bins - 1) / (high - low);
  for (const value of values) count[Math.floor((value - low) * scale)]++;
  const rank = new Float32Array(bins);
  let sum = 0;
  for (let i = 0; i < bins; i++) { rank[i] = (sum + count[i] / 2) / values.length; sum += count[i]; }
  for (let i = 0; i < values.length; i++) data[i * 2 + channel] = Math.round(255 * rank[Math.floor((values[i] - low) * scale)]);
}

let cached: Uint8Array | undefined;

/** Two channels: the bodies of the clouds and the small billows that eat into their edges (R404). */
export function cloudVolume(): Uint8Array {
  if (cached) return cached;
  const data = new Uint8Array(VOLUME_SIZE ** 3 * 2);
  const [wide, mid, small] = [billows(4, 3), billows(8, 5), billows(16, 7)];
  const [swell, rough] = [gradient(4, 11), gradient(8, 13)];
  const body = new Float32Array(VOLUME_SIZE ** 3), edge = new Float32Array(VOLUME_SIZE ** 3);
  for (let i = 0; i < body.length; i++) {
    body[i] = wide[i] * .52 + mid[i] * .26 + small[i] * .10 + swell[i] * .34 + rough[i] * .16;
    edge[i] = mid[i] * .5 + small[i] * .5;
  }
  equalise(body, data, 0);
  equalise(edge, data, 1);
  return cached = data;
}
