/**
 * What the base-track generator hands over (R286): a map preview (SVG, and PNG when sharp is installed in
 * development/), a summary with the numbers, and the TypeScript to paste into src/circuits.ts.
 */
import { createFlatSample, type Track } from '../../src/track.ts';
import { DEG } from '../../src/trackPieces.ts';
import { CLOCK_REFERENCE, LEAD_IN, STYLES, UNDERGROUND_RAMP, type CourseLevel, type TrackPlan, type TrackStats } from './generator.ts';

const STAGE_COLOURS = ['#ff8fc8', '#29e7ff', '#ffe14d', '#7dff9a', '#ff8a1e', '#b48cff', '#ff5d5d', '#5db8ff'];
const LEVELS: CourseLevel[] = ['free', 'easy', 'normal', 'hard', 'expert'];
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const km = (metres: number) => `${(metres / 1000).toFixed(1).replace('.', ',')} km`;
const fmt = (value: number, digits = 0) => value.toFixed(digits).replace('.', ',');

/** Course distance of the apex of every hairpin (a double hairpin counts once, at its first turn). */
export function hairpinApexes(plan: TrackPlan): number[] {
  const out: number[] = [];
  let s = -LEAD_IN;
  for (const group of plan.groups) {
    for (const [index, [straight, radius, degrees]] of group.pieces.entries()) {
      s += straight;
      const arc = radius * Math.abs(degrees) * DEG;
      if (group.motif !== 'loop' && (group.motif === 'doubleHairpin' ? index === 0 : Math.abs(degrees) >= 120)) out.push(s + arc / 2);
      s += arc;
    }
  }
  return out;
}

/** Course distance of the middle of every circular area (the circle of a loop motif). */
export function loopCentres(plan: TrackPlan): number[] {
  const out: number[] = [];
  let s = -LEAD_IN;
  for (const group of plan.groups) {
    for (const [index, [straight, radius, degrees]] of group.pieces.entries()) {
      s += straight;
      const arc = radius * Math.abs(degrees) * DEG;
      if (group.motif === 'loop' && index === 1) out.push(s + arc / 2);
      s += arc;
    }
  }
  return out;
}

/** Map preview: the road coloured by stage, km marks, start and finish, hairpins, loops, tunnels; elevation and speed strips. */
export function renderSvg(plan: TrackPlan, stats: TrackStats, track: Track): string {
  const W = 1500;
  const H = 1120;
  const map = { x: 20, y: 20, w: 940, h: 760 };
  const sample = createFlatSample();
  const at = (d: number) => { track.sampleInto(d, sample); return { x: -sample.x, y: -sample.z, h: sample.heading }; };
  // Bounds of the whole road (lead-in and run-out included).
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let d = -LEAD_IN; d <= plan.length + 200; d += 10) {
    const p = at(d);
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const scale = Math.min((map.w - 80) / Math.max(1, maxX - minX), (map.h - 80) / Math.max(1, maxY - minY));
  const ox = map.x + (map.w - (maxX - minX) * scale) / 2;
  const oy = map.y + (map.h - (maxY - minY) * scale) / 2;
  const screen = (d: number) => { const p = at(d); return { x: ox + (p.x - minX) * scale, y: oy + (p.y - minY) * scale, h: p.h }; };
  const line = (from: number, to: number, step = 6) => {
    const points: string[] = [];
    for (let d = from; d < to; d += step) { const p = screen(d); points.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`); }
    const p = screen(to);
    points.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    return points.join(' ');
  };
  /** A bar across the road at `d` (the road's right on screen is (cos h, −sin h) mirrored: x = −world x). */
  const across = (d: number, half: number) => {
    const p = screen(d);
    const nx = Math.cos(p.h);
    const ny = -Math.sin(p.h);
    return { x1: p.x - nx * half, y1: p.y - ny * half, x2: p.x + nx * half, y2: p.y + ny * half, nx, ny, p };
  };
  const roadWidth = Math.max(3, plan.profile.roadHalfWidth * 2 * scale);
  const parts: string[] = [];
  parts.push(`<rect width="${W}" height="${H}" fill="#0b0d16"/>`);
  parts.push(`<rect x="${map.x}" y="${map.y}" width="${map.w}" height="${map.h}" rx="10" fill="#111526" stroke="#232a44"/>`);
  // Scale bar (500 m).
  const bar = 500 * scale;
  parts.push(`<g stroke="#8a93b8" stroke-width="2"><line x1="${map.x + 24}" y1="${map.y + map.h - 24}" x2="${map.x + 24 + bar}" y2="${map.y + map.h - 24}"/><line x1="${map.x + 24}" y1="${map.y + map.h - 30}" x2="${map.x + 24}" y2="${map.y + map.h - 18}"/><line x1="${map.x + 24 + bar}" y1="${map.y + map.h - 30}" x2="${map.x + 24 + bar}" y2="${map.y + map.h - 18}"/></g>`);
  parts.push(`<text x="${map.x + 24}" y="${map.y + map.h - 34}" fill="#8a93b8" font-size="13">500 m</text>`);
  // Lead-in and run-out, then each stage in its colour over a dark casing.
  parts.push(`<polyline points="${line(-LEAD_IN, plan.length + 200)}" fill="none" stroke="#000" stroke-opacity="0.6" stroke-width="${roadWidth + 4}" stroke-linejoin="round" stroke-linecap="round"/>`);
  parts.push(`<polyline points="${line(-LEAD_IN, 0)}" fill="none" stroke="#5a6080" stroke-width="${roadWidth}" stroke-linecap="round"/>`);
  parts.push(`<polyline points="${line(plan.length, plan.length + 200)}" fill="none" stroke="#5a6080" stroke-width="${roadWidth}" stroke-linecap="round"/>`);
  plan.stages.forEach((stage, k) => {
    parts.push(`<polyline points="${line(stage.start, stage.end)}" fill="none" stroke="${STAGE_COLOURS[k % STAGE_COLOURS.length]}" stroke-width="${roadWidth}" stroke-linejoin="round"/>`);
  });
  // Tunnels: dark over the road, dashed edges.
  for (const tunnel of stats.tunnels) {
    parts.push(`<polyline points="${line(tunnel.start, tunnel.end)}" fill="none" stroke="#05060a" stroke-width="${roadWidth + 2}"/>`);
    parts.push(`<polyline points="${line(tunnel.start, tunnel.end)}" fill="none" stroke="#e8ecff" stroke-width="1.5" stroke-dasharray="5 4"/>`);
    const mid = screen((tunnel.start + tunnel.end) / 2);
    parts.push(`<text x="${(mid.x + 10).toFixed(1)}" y="${(mid.y - 8).toFixed(1)}" fill="#e8ecff" font-size="12">túnel ${km(tunnel.start)}</text>`);
  }
  // Km marks.
  for (let d = 1000; d < plan.length; d += 1000) {
    const { p, nx, ny } = across(d, 0);
    const lx = p.x + nx * (roadWidth / 2 + 10);
    const ly = p.y + ny * (roadWidth / 2 + 10);
    parts.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.6" fill="#fff"/>`);
    parts.push(`<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" fill="#c9cfea" font-size="12" text-anchor="middle">${d / 1000}</text>`);
  }
  // Stage lines.
  plan.stages.slice(1).forEach((stage, i) => {
    const a = across(stage.start, roadWidth / 2 + 7);
    parts.push(`<line x1="${a.x1.toFixed(1)}" y1="${a.y1.toFixed(1)}" x2="${a.x2.toFixed(1)}" y2="${a.y2.toFixed(1)}" stroke="#fff" stroke-width="3"/>`);
    parts.push(`<text x="${(a.x2 + a.nx * 8).toFixed(1)}" y="${(a.y2 + a.ny * 8 + 4).toFixed(1)}" fill="#fff" font-size="13" font-weight="700">CP${i + 1}</text>`);
  });
  // Hairpins.
  for (const apex of hairpinApexes(plan)) {
    const p = screen(apex);
    parts.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="none" stroke="#ff6a3d" stroke-width="2"/>`);
  }
  // Circular areas: a double ring at the far side of each loop.
  for (const centre of loopCentres(plan)) {
    const p = screen(centre);
    parts.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="9" fill="none" stroke="#29e7ff" stroke-width="2"/><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#29e7ff"/>`);
  }
  // Passes closer than the clearance (none in a good layout).
  for (const issue of stats.clearance) {
    for (const d of [issue.from, issue.to]) { const p = screen(d); parts.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14" fill="none" stroke="#ff2222" stroke-width="3"/>`); }
  }
  // Start and finish.
  const start = across(0, roadWidth / 2 + 9);
  parts.push(`<line x1="${start.x1.toFixed(1)}" y1="${start.y1.toFixed(1)}" x2="${start.x2.toFixed(1)}" y2="${start.y2.toFixed(1)}" stroke="#39ff7a" stroke-width="5"/>`);
  parts.push(`<text x="${(start.x2 + start.nx * 10).toFixed(1)}" y="${(start.y2 + start.ny * 10 + 5).toFixed(1)}" fill="#39ff7a" font-size="15" font-weight="700">START</text>`);
  const finish = across(plan.length, roadWidth / 2 + 9);
  parts.push(`<line x1="${finish.x1.toFixed(1)}" y1="${finish.y1.toFixed(1)}" x2="${finish.x2.toFixed(1)}" y2="${finish.y2.toFixed(1)}" stroke="#fff" stroke-width="6" stroke-dasharray="4 4"/>`);
  parts.push(`<text x="${(finish.x2 + finish.nx * 10).toFixed(1)}" y="${(finish.y2 + finish.ny * 10 + 5).toFixed(1)}" fill="#fff" font-size="15" font-weight="700">GOAL</text>`);

  // Panel.
  const spec = STYLES[plan.style];
  const px = 985;
  let py = 46;
  const text = (value: string, opts: { size?: number; colour?: string; weight?: number; x?: number } = {}) => {
    parts.push(`<text x="${opts.x ?? px}" y="${py}" fill="${opts.colour ?? '#dfe4ff'}" font-size="${opts.size ?? 14}" font-weight="${opts.weight ?? 400}">${esc(value)}</text>`);
  };
  text(plan.id.toUpperCase(), { size: 26, weight: 700, colour: '#fff' }); py += 24;
  text(`${spec.label}`, { size: 13, colour: '#9aa3c7' }); py += 18;
  text(`estilo ${plan.style} · seed ${plan.seed}${plan.usedSeed !== plan.seed ? ` (traçado da seed ${plan.usedSeed})` : ''} · sempre à noite`, { size: 13, colour: '#9aa3c7' }); py += 30;
  text(`${km(plan.length)} · ${plan.stages.length} trechos · ${stats.pieces} peças · ${plan.lanes.length} faixas`, { size: 16, weight: 700 }); py += 22;
  const loopCount = stats.loops.reduce((a, b) => a + b, 0);
  text(`grampos ${stats.hairpins.reduce((a, b) => a + b, 0)}${loopCount ? ` · laços ${loopCount}` : ''} · raio mínimo ${stats.minRadius} m · área ${km(stats.extent.width)} × ${km(stats.extent.depth)}`); py += 20;
  if (plan.elevation.kind === 'bridge') { text(`tabuleiro a ${plan.elevation.base} m · ${plan.elevation.bumps.filter(b => b[1] > 0).length} vãos principais · ${plan.elevation.bumps.filter(b => b[1] < 0).length} ilhas · rampa máx. ${fmt(stats.maxGrade, 1)}%`); py += 20; }
  if (plan.elevation.kind === 'downhill') { text(`descida ${fmt(stats.drop)} m (cume ${plan.elevation.top} m) · ${plan.elevation.bumps.length} lombadas/cristas`); py += 20; }
  text(`estimativa ${fmt(stats.estimate.total, 1)} s (envelope de velocidade)`); py += 20;
  text(stats.clearance.length ? `⚠ ${stats.clearance.length} passagens perto demais (mínimo ${fmt(stats.passLimit, 1)} m)` : `sem cruzamentos · passagem mais próxima ${fmt(stats.closestPass)} m (mínimo ${fmt(stats.passLimit, 1)} m)`, { colour: stats.clearance.length ? '#ff5050' : '#7dff9a' }); py += 32;
  plan.stages.forEach((stage, k) => {
    parts.push(`<rect x="${px}" y="${py - 12}" width="12" height="12" rx="2" fill="${STAGE_COLOURS[k % STAGE_COLOURS.length]}"/>`);
    text(`${stage.name} · ${km(stage.length)} · ${fmt(stats.estimate.stages[k], 1)} s · ${stats.hairpins[k]} ${stats.hairpins[k] === 1 ? 'grampo' : 'grampos'}${stats.loops[k] ? ` · ${stats.loops[k]} ${stats.loops[k] === 1 ? 'laço' : 'laços'}` : ''}${plan.elevation.kind === 'downhill' ? ` · −${fmt(stats.stageDrops[k])} m` : ''}`, { x: px + 20, weight: 700 }); py += 18;
    const motifs = stage.motifs.join(' · ');
    for (const chunk of motifs.match(/.{1,62}(\s·\s|$)/g) ?? [motifs]) { text(chunk.trim(), { x: px + 20, size: 12, colour: '#9aa3c7' }); py += 15; }
    py += 8;
  });
  py += 8;
  text('Relógios sugeridos (início + bônus por checkpoint)', { weight: 700 }); py += 18;
  for (const level of LEVELS) {
    const clock = stats.clocks[level];
    text(`${level.padEnd(7)} ${clock.play.start} s + ${clock.play.bonus} s   (CourseVariant ${clock.start} / ${clock.bonus})`, { size: 13, colour: '#c9cfea' }); py += 16;
  }
  py += 10;
  text(`Túneis sugeridos: ${stats.tunnels.map(t => `${t.start}–${t.end} m`).join(', ') || 'nenhum trecho calmo o bastante'}`, { size: 13 }); py += 18;
  text('○ grampo   ◎ laço   ▬ verde START   ▬ tracejado GOAL   CP checkpoint', { size: 12, colour: '#8a93b8' });

  // Strips: elevation and speed along the run.
  const strip = (y: number, h: number, title: string, values: (d: number) => number, colour: string, unit: string) => {
    const x0 = 70;
    const x1 = W - 30;
    let lo = Infinity, hi = -Infinity;
    for (let d = 0; d <= plan.length; d += 10) { const v = values(d); lo = Math.min(lo, v); hi = Math.max(hi, v); }
    if (hi - lo < 1) hi = lo + 1;
    const X = (d: number) => x0 + (x1 - x0) * d / plan.length;
    const Y = (v: number) => y + h - (v - lo) / (hi - lo) * h;
    const pts: string[] = [];
    for (let d = 0; d <= plan.length; d += 10) pts.push(`${X(d).toFixed(1)},${Y(values(d)).toFixed(1)}`);
    parts.push(`<rect x="${x0}" y="${y}" width="${x1 - x0}" height="${h}" fill="#111526" stroke="#232a44"/>`);
    plan.stages.forEach((stage, k) => parts.push(`<rect x="${X(stage.start).toFixed(1)}" y="${y + h}" width="${(X(stage.end) - X(stage.start)).toFixed(1)}" height="4" fill="${STAGE_COLOURS[k % STAGE_COLOURS.length]}"/>`));
    for (const stage of plan.stages.slice(1)) parts.push(`<line x1="${X(stage.start).toFixed(1)}" y1="${y}" x2="${X(stage.start).toFixed(1)}" y2="${y + h}" stroke="#fff" stroke-opacity="0.35"/>`);
    for (const tunnel of stats.tunnels) parts.push(`<rect x="${X(tunnel.start).toFixed(1)}" y="${y}" width="${(X(tunnel.end) - X(tunnel.start)).toFixed(1)}" height="${h}" fill="#fff" fill-opacity="0.07"/>`);
    parts.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${colour}" stroke-width="2"/>`);
    parts.push(`<text x="${x0}" y="${y - 6}" fill="#dfe4ff" font-size="13" font-weight="700">${esc(title)}</text>`);
    parts.push(`<text x="${x0 - 6}" y="${y + 10}" fill="#8a93b8" font-size="11" text-anchor="end">${fmt(hi)}${unit}</text>`);
    parts.push(`<text x="${x0 - 6}" y="${y + h}" fill="#8a93b8" font-size="11" text-anchor="end">${fmt(lo)}${unit}</text>`);
    for (let d = 0; d <= plan.length; d += 1000) parts.push(`<text x="${X(d).toFixed(1)}" y="${y + h + 16}" fill="#8a93b8" font-size="10" text-anchor="middle">${d / 1000}</text>`);
  };
  strip(812, 110, 'Altitude (m) por km', d => track.elevation(d), '#7dd3ff', ' m');
  const speed = stats.estimate.speed;
  strip(970, 110, 'Velocidade estimada (km/h) por km: as quedas são as curvas e os grampos', d => (speed[Math.min(speed.length - 1, Math.round(d / stats.estimate.step))] ?? 0) * 3.6, '#ffb347', '');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Segoe UI, Arial, sans-serif">\n${parts.join('\n')}\n</svg>\n`;
}

/** Plain-text summary for the terminal and for summary.md. */
export function summaryText(plan: TrackPlan, stats: TrackStats): string {
  const lines = [
    `# ${plan.id} (${plan.style}, seed ${plan.seed}${plan.usedSeed !== plan.seed ? `, traçado da seed ${plan.usedSeed}` : ''})`,
    '',
    `- ${km(plan.length)} em ${plan.stages.length} trechos, ${stats.pieces} peças, ${plan.lanes.length} faixas, sempre à noite`,
    `- grampos: ${stats.hairpins.join(' / ')} por trecho${stats.loops.some(Boolean) ? `; laços: ${stats.loops.join(' / ')}` : ''}; raio mínimo ${stats.minRadius} m (construído ${stats.builtMinRadius} m); rampa máxima ${fmt(stats.maxGrade, 1)}%`,
    plan.elevation.kind === 'downhill' ? `- descida de ${fmt(stats.drop, 1)} m a partir de ${plan.elevation.top} m; por trecho ${stats.stageDrops.map(d => fmt(d)).join(' / ')} m; ${plan.elevation.bumps.length} lombadas e cristas`
      : plan.elevation.kind === 'bridge' ? `- tabuleiro a ${plan.elevation.base} m; vãos principais ${plan.elevation.bumps.filter(b => b[1] > 0).map(b => `${b[0]} m (+${b[1]})`).join(', ') || 'nenhum'}; ilhas ${plan.elevation.bumps.filter(b => b[1] < 0).map(b => `${b[0]} m (${b[1]})`).join(', ') || 'nenhuma'}`
      : `- relevo ${plan.elevation.kind}`,
    `- estimativa ${fmt(stats.estimate.total, 1)} s: ${stats.estimate.stages.map(t => fmt(t, 1)).join(' / ')} s por trecho`,
    `- ${stats.clearance.length ? `ATENÇÃO: ${stats.clearance.length} passagens perto demais: ${stats.clearance.map(c => `${c.from}↔${c.to} m (${c.distance} m)`).join(', ')}` : `sem cruzamentos; passagem mais próxima ${fmt(stats.closestPass)} m (a regra do jogo pede mais de ${fmt(stats.passLimit, 1)} m)`}`,
    `- túneis sugeridos: ${stats.tunnels.map(t => `${t.start}–${t.end} m`).join(', ') || 'nenhum'}`,
    `- área: ${km(stats.extent.width)} × ${km(stats.extent.depth)}`,
    '',
    '| trecho | início | fim | km | tempo | motivos |',
    '| --- | --- | --- | --- | --- | --- |',
    ...plan.stages.map((stage, k) => `| ${stage.name} | ${stage.start} | ${stage.end} | ${fmt(stage.length / 1000, 1)} | ${fmt(stats.estimate.stages[k], 1)} s | ${stage.motifs.join(', ')} |`),
    '',
    '| percurso | início (jogo) | bônus (jogo) | CourseVariant |',
    '| --- | --- | --- | --- |',
    ...LEVELS.map(level => `| ${level} | ${stats.clocks[level].play.start} s | ${stats.clocks[level].play.bonus} s | ${stats.clocks[level].start} / ${stats.clocks[level].bonus} |`),
  ];
  if (plan.skipped.length) lines.push('', `Seeds puladas: ${plan.skipped.map(s => `${s.seed} (${s.reason})`).join(', ')}`);
  return `${lines.join('\n')}\n`;
}

const constName = (id: string) => id.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '').toUpperCase();
const camelName = (id: string) => id.toLowerCase().replace(/[^a-z0-9]+([a-z0-9])/g, (_, c: string) => c.toUpperCase()).replace(/[^a-z0-9]/gi, '');
const num = (value: number) => (Number.isInteger(value) ? String(value) : String(+value.toFixed(3)));
const tuple = (values: readonly number[]) => `[${values.map(num).join(', ')}]`;

/** What the snippet uses from src (circuits.ts already imports all of it; `smooth` is its alias of smoothstep). */
export const snippetImports = (src: string) => [
  `import type { CourseConfig, CourseVariant } from '${src}/courses';`,
  `import type { Stage } from '${src}/stages';`,
  `import type { RoadProfile } from '${src}/track';`,
  `import { gradeElevation, smoothstep as smooth, stagesByLength, type Piece } from '${src}/trackPieces';`,
].join('\n');

/**
 * The circuit in the shape of src/circuits.ts (the Hanafubuki section is the model), ready to paste and rename. With
 * `module` (the path of src from where the file will sit), it is a module of its own: the imports on top and its
 * constants exported, so tests/track-generator.test.ts can load it and check it builds the planned road.
 */
export function circuitSnippet(plan: TrackPlan, stats: TrackStats, options: { module?: string } = {}): string {
  const C = constName(plan.id);
  const c = camelName(plan.id);
  const spec = STYLES[plan.style];
  const e = plan.elevation;
  const p = plan.profile;
  const out: string[] = [];
  if (options.module) out.push(snippetImports(options.module), '');
  else out.push('// To paste into src/circuits.ts, which already has what this uses:', ...snippetImports('.').split('\n').map(line => `// ${line}`), '');
  out.push(`// ------------------------------------------------------------------ ${plan.id}: base track (${plan.style}, seed ${plan.usedSeed})`);
  out.push('');
  out.push('/**');
  out.push(` * Generated by \`npm run track -- --style=${plan.style} --seed=${plan.seed} --name=${plan.id}\` (development/tracks): a base to`);
  out.push(' * model on. Rename the stages (original names only), give the circuit its own sky and scenery, and check the clocks');
  out.push(' * on a test run (the rosso-new-track skill has the list).');
  out.push(' */');
  out.push(`const ${C}_STAGES: Stage[] = stagesByLength([`);
  plan.stages.forEach(stage => out.push(`  ['${stage.id}', '${stage.name}', '${stage.jp}', ${stage.length}],`));
  out.push(']);');
  out.push(`const ${C}_LENGTH = ${C}_STAGES[${C}_STAGES.length - 1].end;`);
  out.push(`export const ${C}_PROFILE: RoadProfile = { roadHalfWidth: ${p.roadHalfWidth}, shoulderHalfWidth: ${p.shoulderHalfWidth}, edgeLineOffset: ${p.edgeLineOffset}, railOffset: ${p.railOffset}, length: ${C}_LENGTH${p.gradeShare ? `, gradeShare: ${p.gradeShare}` : ''} };`);
  out.push(`export const ${C}_LANES: readonly number[] = ${tuple(plan.lanes)};`);
  out.push('');
  out.push('/** The road, as built (the first straight runs 300 m before the start line). */');
  out.push(`const ${C}_PIECES: readonly Piece[] = [`);
  plan.stages.forEach((stage, k) => {
    const groups = plan.groups.filter(group => group.stage === k);
    if (!groups.length) return;
    out.push(`  // Stage ${k + 1} (${stage.start}–${stage.end}): ${groups.map(g => g.motif).join(', ')}.`);
    const pieces = groups.flatMap(group => group.pieces);
    for (let i = 0; i < pieces.length; i += 8) out.push(`  ${pieces.slice(i, i + 8).map(piece => tuple(piece)).join(', ')},`);
  });
  out.push('];');
  out.push('');
  if (e.kind === 'downhill') {
    out.push('/** Crests and dips of the road: course distance, height (m, + crest / − dip) and half-width (m). */');
    out.push(`export const ${C}_BUMPS: readonly (readonly [at: number, height: number, half: number])[] = [`);
    for (let i = 0; i < e.bumps.length; i += 6) out.push(`  ${e.bumps.slice(i, i + 6).map(b => tuple(b)).join(', ')},`);
    out.push('];');
    out.push('');
    out.push('/** How steep each stage falls on average. */');
    out.push(`const ${C}_FALL = ${tuple(e.fall)} as const;`);
    out.push('');
    out.push(`function ${c}Grade(distance: number): number {`);
    out.push(`  let base: number = ${C}_FALL[0];`);
    out.push(`  for (let i = 1; i < ${C}_STAGES.length; i++) {`);
    out.push(`    const at = ${C}_STAGES[i].start;`);
    out.push(`    base += (${C}_FALL[i] - ${C}_FALL[i - 1]) * smooth(at - 160, at + 160, distance);`);
    out.push('  }');
    out.push('  // A rough mountain road: rolls, short steep drops and kicks back uphill.');
    out.push(`  const rough = ${num(e.rough[0])} * Math.sin(distance / 85 + 0.7) + ${num(e.rough[1])} * Math.sin(distance / 33 + 1.3) + ${num(e.rough[2])} * Math.sin(distance / 19 + 0.4);`);
    out.push('  const startFlat = smooth(-60, 240, distance);');
    out.push(`  const endFlat = 1 - smooth(${C}_LENGTH + 40, ${C}_LENGTH + 260, distance);`);
    out.push('  return -(base + rough) * startFlat * endFlat;');
    out.push('}');
    out.push('');
    out.push(`let ${c}Flow: ((distance: number) => number) | null = null;`);
    out.push('');
    out.push('/** Elevation of the pass: the graded descent plus the crests and dips (flat at the start line). */');
    out.push(`export function ${c}Elevation(distance: number): number {`);
    out.push(`  ${c}Flow ??= gradeElevation(-300, ${C}_LENGTH + 900, ${e.top}, ${c}Grade);`);
    out.push('  let bumps = 0;');
    out.push(`  for (const [at, height, half] of ${C}_BUMPS) bumps += height * Math.exp(-(((distance - at) / half) ** 2));`);
    out.push(`  return ${c}Flow(distance) + bumps;`);
    out.push('}');
  } else if (e.kind === 'underground') {
    const ramp = UNDERGROUND_RAMP;
    out.push('/** Jolts of the rough sections (dip, kick, dip) and the dives under the rivers: course distance, height (m), half-width (m). */');
    out.push(`export const ${C}_BUMPS: readonly (readonly [at: number, height: number, half: number])[] = [`);
    for (let i = 0; i < e.bumps.length; i += 6) out.push(`  ${e.bumps.slice(i, i + 6).map(b => tuple(b)).join(', ')},`);
    out.push('];');
    out.push('');
    out.push('/** Elevation of the road: down into the tube past the start line, the jolts and the river dips, back up to the goal. */');
    out.push(`export function ${c}Elevation(distance: number): number {`);
    const offset = (value: number) => (value >= 0 ? `${C}_LENGTH - ${value}` : `${C}_LENGTH + ${-value}`);
    out.push(`  const depth = smooth(${ramp.inFrom}, ${ramp.inTo}, distance) * (1 - smooth(${offset(ramp.outFrom)}, ${offset(ramp.outTo)}, distance));`);
    out.push('  let bumps = 0;');
    out.push(`  for (const [at, height, half] of ${C}_BUMPS) bumps += height * Math.exp(-(((distance - at) / half) ** 2));`);
    out.push(`  const swell = ${num(e.rough[0])} * Math.sin(distance / 210) * smooth(600, 1000, distance) * (1 - smooth(${C}_LENGTH - 1000, ${C}_LENGTH - 600, distance));`);
    out.push(`  return ${num(e.base)} * depth + bumps + swell;`);
    out.push('}');
  } else {
    const rises = e.rises.map(([from, to, height]) => `${num(height)} * smooth(${from - 600}, ${from + 600}, distance) * (1 - smooth(${to - 600}, ${to + 600}, distance))`);
    const bumps = e.bumps.map(([at, height, half]) => `${num(height)} * Math.exp(-(((distance - ${at}) / ${half}) ** 2))`);
    const what = e.kind === 'rolling' ? 'rolling swells and one climb' : e.kind === 'city' ? 'street level, the elevated section and the bridges'
      : e.kind === 'bridge' ? 'the deck high over the sea, a hump over each main span and down onto the islands (+ span / - island)' : 'flat, one bridge';
    out.push(`/** Elevation of the road: ${what}. */`);
    out.push(`export function ${c}Elevation(distance: number): number {`);
    out.push(`  const rises = ${rises.join(' + ') || '0'};`);
    out.push(`  const bumps = ${bumps.join(' + ') || '0'};`);
    if (e.kind === 'rolling') {
      out.push(`  const rolling = ${num(e.rough[0])} * Math.sin(distance / 620) + ${num(e.rough[1])} * Math.sin(distance / 195);`);
      out.push(`  return ${num(e.base)} + rolling * smooth(100, 700, distance) + rises + bumps;`);
    } else {
      out.push(`  return ${num(e.base)} + rises + bumps + ${num(e.rough[0])} * Math.sin(distance / 210) * smooth(500, 900, distance);`);
    }
    out.push('}');
  }
  out.push('');
  out.push(`/** The five runs, from a speed-envelope run of the course (${fmt(stats.estimate.total, 1)} s: ${stats.estimate.stages.map(t => fmt(t, 1)).join(' / ')} s a stage) with the margins of ${CLOCK_REFERENCE[plan.style] === 'sakura' ? 'the Hanafubuki pass' : 'its reference circuit'}. */`);
  out.push(`const ${C}_COURSES: Partial<Record<CourseConfig['id'], CourseVariant>> = {`);
  for (const level of LEVELS) {
    const clock = stats.clocks[level];
    const labels = spec.trafficScale === 0 ? ` flowLabel: '${spec.flowLabel}', densityLabel: 'ZERO',` : '';
    out.push(`  ${level}: { name: 'A DEFINIR', jp: '未定', tag: '',${labels} text: '', time: { start: ${clock.start}, bonus: ${clock.bonus} } },`);
  }
  out.push('};');
  out.push('');
  out.push('/* The entry for CIRCUITS (and the id in CircuitId):');
  out.push('  {');
  const tag = plan.style === 'bridge' ? 'SEA BRIDGES · 橋' : plan.style === 'underground' ? 'UNDERGROUND · 地下' : spec.trafficScale === 0 ? 'DOWNHILL · 峠' : 'NIGHT · 夜';
  out.push(`    id: '${plan.id}', name: 'NOME A DEFINIR', jp: '名前', tag: '${tag}', place: 'LUGAR', accent: '${STAGE_COLOURS[0]}',`);
  const loopTotal = stats.loops.reduce((a, b) => a + b, 0);
  out.push(`    text: '${spec.label}: ${km(plan.length)} em ${plan.stages.length} trechos, ${stats.hairpins.reduce((a, b) => a + b, 0)} grampos${loopTotal ? `, ${loopTotal} laços` : ''}.',`);
  out.push(`    stages: ${C}_STAGES, profile: ${C}_PROFILE, lanes: ${C}_LANES,`);
  out.push('    track: lazyTrack(() => createTrack({');
  out.push(`      heading: ${plan.style === 'highway' ? '() => 0' : `pieceHeading(-300, ${C}_LENGTH + 900, ${C}_PIECES, ${plan.transition})`},`);
  out.push(`      elevation: ${c}Elevation,`);
  out.push(`      start: -300, end: ${C}_LENGTH + 800, step: 2,`);
  out.push('    })),');
  out.push(`    trafficScale: ${spec.trafficScale}, timeScale: { start: ${spec.timeScale.start}, bonus: ${spec.timeScale.bonus} },`);
  out.push(`    courses: ${C}_COURSES,`);
  out.push(`    startBanner: ['NOME', 'SUBTÍTULO'], finishBanner: ['GOAL', 'CHEGADA'],`);
  out.push(`    previewShare: ${tuple([0.04, 0.3, 0.55, 0.78, 0.18])},`);
  out.push(`    tunnelHill: ${plan.style !== 'city' && plan.style !== 'highway' && plan.style !== 'underground'},`);
  out.push('    tunnels: [');
  stats.tunnels.forEach((tunnel, i) => out.push(`      { start: ${tunnel.start}, end: ${tunnel.end}, name: 'TÚNEL ${i + 1}', jp: 'トンネル' },`));
  out.push('    ],');
  if (plan.style === 'highway') out.push('    straight: true,');
  out.push('  },');
  out.push('*/');
  if (options.module) out.push('', `export { ${C}_STAGES, ${C}_PIECES, ${C}_COURSES };`);
  return `${out.join('\n')}\n`;
}

/** PNG of the SVG through sharp (installed in development/); null when sharp is missing. */
export async function svgToPng(svg: string, file: string): Promise<string | null> {
  try {
    const { default: sharp } = await import('sharp');
    await sharp(Buffer.from(svg)).png().toFile(file);
    return file;
  } catch {
    return null;
  }
}
