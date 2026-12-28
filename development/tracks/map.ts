// map (R403): plan and height profile of a circuit as the game builds it, with the crossings between its own levels.
// Prints grade, bank, tightest radius and the least height between two levels; writes map.svg and map.png.
// usage: node --import tsx development/tracks/map.ts <circuit> [--out=<folder>]
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { getCircuit, selectCircuit } from '../../src/circuits';

const id = process.argv.slice(2).find(arg => !arg.startsWith('--'));
if (!id) throw Error('usage: map.ts <circuit> [--out=<folder>]');
const out = process.argv.find(arg => arg.startsWith('--out='))?.slice(6) ?? `development/output/tracks/${id}-map`;
selectCircuit(id);
const circuit = getCircuit(id);
const track = circuit.track(), length = circuit.lapLength ?? circuit.profile.length;
const { createFlatSample } = await import('../../src/track');
const STEP = 5;
const points = Array.from({ length: Math.floor(length / STEP) + 1 }, (_, i) => ({ s: i * STEP, ...track.sampleInto(i * STEP, createFlatSample()) }));

let steepUp = 0, steepDown = 0, tightest = Infinity, bank = 0;
for (const { s, grade, curvature } of points) {
  steepUp = Math.max(steepUp, grade); steepDown = Math.min(steepDown, grade);
  tightest = Math.min(tightest, 1 / Math.max(1e-9, Math.abs(curvature)));
  bank = Math.max(bank, Math.abs(track.bank?.(s) ?? 0));
}
// Where two stretches 400 m or more apart along the course meet in plan: the closest pair of each meeting.
const room = 2 * circuit.profile.railOffset + 12;
const meetings: { a: number; b: number; gap: number; height: number }[] = [];
const grid = new Map<string, number[]>();
points.forEach(({ x, z }, i) => { const key = `${Math.floor(x / 60)},${Math.floor(z / 60)}`; const cell = grid.get(key); if (cell) cell.push(i); else grid.set(key, [i]); });
points.forEach((p, i) => {
  let best = -1, gap = room;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const j of grid.get(`${Math.floor(p.x / 60) + dx},${Math.floor(p.z / 60) + dz}`) ?? []) {
    if (points[j].s - p.s < 400 || (circuit.lapLength && length - points[j].s + p.s < 400)) continue;
    const d = Math.hypot(points[j].x - p.x, points[j].z - p.z);
    if (d < gap) { gap = d; best = j; }
  }
  if (best < 0) return;
  const last = meetings.at(-1), found = { a: p.s, b: points[best].s, gap, height: points[best].y - p.y };
  if (last && p.s - last.a < 120 && Math.abs(last.b - found.b) < 400) {
    if (Math.abs(found.height) < Math.abs(last.height)) last.height = found.height;
    if (gap < last.gap) Object.assign(last, { a: found.a, b: found.b, gap });
  } else meetings.push(found);
});
console.log(`${id}: ${length} m, height ${Math.min(...points.map(p => p.y)).toFixed(0)}–${Math.max(...points.map(p => p.y)).toFixed(0)} m, grade ${(steepDown * 100).toFixed(1)}% … +${(steepUp * 100).toFixed(1)}%, `
  + `tightest radius ${tightest.toFixed(0)} m, bank ${(bank * 180 / Math.PI).toFixed(1)}°`);
for (const { a, b, gap, height } of meetings) console.log(`  ${a} m × ${b} m: ${gap.toFixed(1)} m apart in plan, at least ${Math.abs(height).toFixed(1)} m in height (${height > 0 ? 'the later one on top' : 'the earlier one on top'})`);

const minX = Math.min(...points.map(p => p.x)) - 200, maxX = Math.max(...points.map(p => p.x)) + 200;
const minZ = Math.min(...points.map(p => p.z)) - 200, maxZ = Math.max(...points.map(p => p.z)) + 200;
const low = Math.min(...points.map(p => p.y)), high = Math.max(...points.map(p => p.y));
const scale = 1000 / Math.max(maxX - minX, maxZ - minZ);
const px = (x: number) => ((maxX - x) * scale).toFixed(1), pz = (z: number) => ((maxZ - z) * scale).toFixed(1);
const width = (maxX - minX) * scale, height = (maxZ - minZ) * scale;
const tone = (y: number) => `hsl(${(230 - 215 * (y - low) / Math.max(1, high - low)).toFixed(0)} 85% 58%)`;
const plan = points.slice(1).map((p, i) => ({ p, q: points[i] })).sort((a, b) => a.p.y - b.p.y)
  .map(({ p, q }) => `<line x1="${px(q.x)}" y1="${pz(q.z)}" x2="${px(p.x)}" y2="${pz(p.z)}" stroke="${tone(p.y)}" stroke-width="${(2 * circuit.profile.railOffset * scale + 1.5).toFixed(1)}"/>`).join('');
const marks = points.filter(p => p.s % 500 === 0).map(p => `<text x="${px(p.x - 45)}" y="${pz(p.z)}" fill="#fff" font-size="13" font-family="Arial">${p.s / 1000}</text>`).join('')
  + circuit.stages.map(stage => { const p = track.sampleInto(stage.start, createFlatSample()); return `<circle cx="${px(p.x)}" cy="${pz(p.z)}" r="7" fill="none" stroke="#fff" stroke-width="2.5"/>`; }).join('');
const profile = points.map(p => `${(p.s / length * width).toFixed(1)},${(height + 170 - 140 * (p.y - low) / Math.max(1, high - low)).toFixed(1)}`).join(' ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width.toFixed(0)}" height="${(height + 190).toFixed(0)}"><rect width="100%" height="100%" fill="#101722"/>${plan}${marks}<polyline points="${profile}" fill="none" stroke="#ff8a3c" stroke-width="2.5"/></svg>`;
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'map.svg'), svg);
const sharp = createRequire(new URL('../package.json', import.meta.url))('sharp');
await sharp(Buffer.from(svg)).png().toFile(join(out, 'map.png'));
console.log(join(out, 'map.png'));
