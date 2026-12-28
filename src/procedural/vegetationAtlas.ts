import * as THREE from 'three';

const SPECIES = ['cedar', 'pine', 'cypress', 'birch', 'goldenBirch', 'oak', 'maple', 'cherry', 'weeping', 'palm', 'bentPalm',
  'fern', 'shrub', 'flowers', 'agave', 'reed', 'cattail', 'pampas',
  'spruce', 'larch', 'umbrellaPine', 'aspen', 'willow', 'poplar', 'snowFir', 'snowPine', 'winterBirch', 'snowShrub',
  'olive', 'fanPalm', 'juniper', 'heather', 'wildflowers', 'jungle', 'kapok'] as const;
export type Species = typeof SPECIES[number];

const tones: Record<Species, readonly string[]> = {
  cedar: ['#132b25', '#234439', '#365848', '#507659'],
  pine: ['#162d24', '#294831', '#3f603b', '#638552'],
  cypress: ['#122c29', '#234939', '#396144', '#507657'],
  birch: ['#263925', '#405333', '#637747', '#879a58'],
  goldenBirch: ['#533421', '#91642c', '#cca04a', '#e7c46c'],
  oak: ['#192e23', '#334e34', '#506838', '#708d4b'],
  maple: ['#361b27', '#663028', '#a7492d', '#dd893f'],
  cherry: ['#622f4e', '#994b72', '#d680a5', '#f3b5ca'],
  weeping: ['#613450', '#a0547e', '#d87dac', '#f8accd'],
  palm: ['#203631', '#3e6347', '#5f824e', '#8d9b55'],
  bentPalm: ['#253832', '#456547', '#688653', '#a0a76b'],
  fern: ['#254737', '#426449', '#619151', '#87a665'],
  shrub: ['#1b3329', '#345840', '#51744b', '#728d53'],
  flowers: ['#2a482b', '#4c6841', '#ab4b72', '#e48aad'],
  agave: ['#23473d', '#47725e', '#729479', '#99b18e'],
  reed: ['#314630', '#62734a', '#879157', '#a6aa70'],
  cattail: ['#3a4b37', '#5c744c', '#8e8554', '#a89970'],
  pampas: ['#5c6240', '#858858', '#b3a477', '#d8cba4'],
  spruce: ['#142d30', '#2b4948', '#40625c', '#638376'],
  larch: ['#3a432c', '#616341', '#89834c', '#afb16b'],
  umbrellaPine: ['#152d28', '#2f4b36', '#54744b', '#718c54'],
  aspen: ['#385036', '#677d44', '#8a9d57', '#b7bc78'],
  willow: ['#223f32', '#44674e', '#638454', '#91a66d'],
  poplar: ['#263e31', '#48634a', '#698458', '#9bab6a'],
  snowFir: ['#192f35', '#2e4b50', '#49676e', '#65848b'],
  snowPine: ['#223a3b', '#3f595c', '#617778', '#7b939a'],
  winterBirch: ['#575765', '#7c8793', '#b7b9b8', '#e3e2db'],
  snowShrub: ['#293841', '#485960', '#9fadb7', '#d8e6ea'],
  olive: ['#293b32', '#55624a', '#7b8667', '#a1a88a'],
  fanPalm: ['#273d2d', '#4a6540', '#73854b', '#a5a466'],
  juniper: ['#253d3c', '#3e5c51', '#678371', '#899c76'],
  heather: ['#453237', '#76565d', '#a37080', '#cc99ad'],
  wildflowers: ['#415443', '#7c914d', '#d5b554', '#e9dec2'],
  jungle: ['#123b22', '#24632c', '#3f8f35', '#79b843'],
  kapok: ['#174427', '#2c6d31', '#4d973c', '#93c552'],
};

function generator(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
type Random = ReturnType<typeof generator>;
type Ink = CanvasRenderingContext2D;
type Point = readonly [number, number];

function polygon(ctx: Ink, color: string, ...points: Point[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  ctx.fill();
}

function stroke(ctx: Ink, color: string, width: number, ...points: Point[]) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  ctx.stroke();
}

function conifer(ctx: Ink, species: Species, colors: readonly string[], rand: Random) {
  const lean = (rand() - .5) * 25;
  const taper = .64 + rand() * .4;
  const uneven = 2 + rand() * 8;
  const column = species === 'cypress';
  const snow = species === 'snowFir' || species === 'snowPine';
  const pine = species === 'pine' || species === 'snowPine';
  const sparse = species === 'larch';
  polygon(ctx, '#493f34', [120, 255], [134, 255], [129 + lean, 22], [123 + lean, 22]);
  for (let i = 27; i >= 0; i--) {
    if (sparse && i % 3 === 1) continue;
    const t = i / 27;
    for (const sign of [-1, 1]) {
      const y = 13 + t * (pine ? 186 : 210) + rand() * 7;
      const x = 127 + lean * (1 - t) + Math.sin(t * 6) * uneven;
      const shape = column ? Math.sin(Math.PI * t * .91) ** .74 : t ** (species === 'spruce' ? .57 : taper);
      const span = (12 + 108 * shape) * (.46 + .54 * rand()) * (.83 + .17 * Math.sin(i * 1.3));
      const tip = x + sign * span;
      const rise = column ? -20 : pine ? 8 : sparse ? -13 : 20;
      stroke(ctx, '#253630', 1 + t * 2.7, [x, y], [x + sign * span * .55, y + rise * .3], [tip, y + rise]);
      for (let j = 0; j < 18; j += sparse ? 2 : 1) {
        const f = j / 18, along = x + sign * span * f;
        const height = (7 + 19 * t) * (1 - f * .67) * (.66 + rand() * .8);
        const fy = y + f * rise + (rand() - .5) * height * .35;
        const color = colors[Math.min(3, Math.floor(rand() * 3 + f * .9))];
        polygon(ctx, color, [along - sign * 5, fy + 4],
          [along + sign * height * .74, fy - height], [along + sign * height * .4, fy - height * .16],
          [along + sign * height, fy + height * .33], [along, fy + height * .58]);
        if (snow && rand() > .18 + .19 * f) {
          const lip = along + sign * height * (.52 + rand() * .38);
          polygon(ctx, '#a3b9c9', [along - sign * 5, fy - 1], [lip, fy - height * 1.03],
            [lip + sign * 6, fy + height * .13], [along + sign * 3, fy + height * .36]);
          polygon(ctx, rand() < .53 ? '#edf4f5' : '#d3e4ee', [along - sign * 5, fy - 2],
            [lip, fy - height * 1.05], [lip + sign * 2, fy - height * .15], [along + sign * 5, fy + .8]);
        }
      }
    }
  }
}

function leafCluster(ctx: Ink, x: number, y: number, radius: number, colors: readonly string[], rand: Random, pointed: boolean) {
  for (let i = 0; i < 38; i++) {
    const theta = rand() * Math.PI * 2;
    const d = Math.sqrt(rand());
    const px = x + Math.cos(theta) * d * radius;
    const py = y + Math.sin(theta) * d * radius * .71;
    const size = (i < 10 ? 6 : 2.4) + rand() * (i < 10 ? 7.6 : 4.7);
    const light = (1 - Math.sin(theta)) * .72 + (1 - y / 256) * .8 + rand() * 2;
    ctx.fillStyle = colors[Math.min(3, Math.floor(light))];
    ctx.beginPath();
    if (pointed) {
      for (let j = 0; j < 10; j++) {
        const angle = j * Math.PI / 5;
        const r = size * (j % 2 ? .66 : .83 + rand() * .32);
        ctx.lineTo(px + Math.cos(angle) * r, py + Math.sin(angle) * r * .72);
      }
    } else ctx.ellipse(px, py, size, size * .65, theta, 0, Math.PI * 2);
    ctx.fill();
  }
}

function broadleaf(ctx: Ink, species: Species, colors: readonly string[], rand: Random) {
  const shrub = species === 'shrub' || species === 'flowers' || species === 'snowShrub' || species === 'juniper';
  const weeping = species === 'weeping' || species === 'willow';
  const narrow = species === 'poplar' || species === 'aspen';
  const umbrella = species === 'umbrellaPine';
  const olive = species === 'olive';
  const lean = (rand() - .5) * 24;
  const birch = species === 'birch' || species === 'goldenBirch' || species === 'aspen';
  const bark = birch ? '#c3bea0' : '#48372e';
  const junction = shrub ? 199 : olive ? 167 : 135;
  polygon(ctx, bark, [118, 255], [139, 255], [132 + lean, junction], [126 + lean, junction - 22]);
  if (birch) for (let i = 0; i < 10; i++) {
    const y = junction + rand() * (250 - junction);
    stroke(ctx, '#534e46', 1.6 + rand() * 1.9, [126 + lean * (255 - y) / 140, y], [135, y - 1]);
  }
  const clusters: [number, number, number][] = [];
  for (let i = 0; i < 38; i++) {
    const theta = rand() * Math.PI * 2, r = Math.sqrt(rand());
    const x = 127 + lean + (narrow ? 55 : 99) * r * Math.cos(theta);
    const height = shrub ? 76 : umbrella ? 29 : olive ? 32 : narrow ? 77 : 51;
    const y = (shrub ? 116 : umbrella ? 51 : olive ? 88 : narrow ? 101 : 80) + r * Math.sin(theta) * height +
      (weeping ? Math.abs(x - 128) * .23 : 0);
    const end = weeping ? y - 19 : y;
    stroke(ctx, bark, 1.3 + rand() * 5, [127 + lean * .45, junction + rand() * 42],
      [127 + (x - 127) * .51, junction * .63], [x, end]);
    if (weeping) {
      stroke(ctx, bark, 1.2, [x, end], [x + lean * .2, y + 49]);
      clusters.push([x + lean * .2, y + 36 + rand() * 17, 8 + rand() * 12]);
    }
    clusters.push([x, y, (narrow ? 10 : 16) + rand() * (umbrella ? 22 : 17)]);
  }
  clusters.sort((a, b) => b[1] - a[1]);
  for (const [x, y, radius] of clusters) leafCluster(ctx, x, y, radius, colors, rand, species === 'maple');
}

/** Rainforest trees: domes of leaves lit from above; the kapok spreads three of them over a tall pale trunk. */
function rainforest(ctx: Ink, giant: boolean, colors: readonly string[], rand: Random) {
  const lean = (rand() - .5) * 18, crown = 128 + lean;
  polygon(ctx, giant ? '#8b7c66' : '#4a3a2c', [giant ? 112 : 119, 256], [giant ? 144 : 138, 256], [crown + 5, 96], [crown - 5, 96]);
  if (giant) polygon(ctx, '#a99a80', [119, 256], [126, 256], [crown - 1, 100], [crown - 4, 100]);
  const domes: [number, number, number, number][] = giant
    ? [[crown - 66, 92, 58, 27], [crown + 64, 88, 60, 28], [crown - 28, 60, 62, 32], [crown + 30, 52, 60, 34], [crown, 88, 50, 24]]
    : [[crown - 40, 128, 62, 50], [crown + 42, 122, 60, 52], [crown - 14, 84, 66, 56], [crown + 24, 74, 58, 50], [crown, 142, 72, 42]];
  for (const [x, y] of domes) stroke(ctx, giant ? '#7a6b57' : '#433426', giant ? 5 : 4, [crown, giant ? 142 : 170], [(crown + x) / 2, (y + (giant ? 142 : 170)) / 2 - 6], [x, y]);
  for (const [cx, cy, w, h] of domes) for (let i = 0; i < 300; i++) {
    const theta = rand() * Math.PI * 2, d = Math.sqrt(rand());
    const x = cx + Math.cos(theta) * d * w, y = cy + Math.sin(theta) * d * h;
    // The dome catches the light on its upper side, in scallops.
    const lit = .5 - Math.sin(theta) * d * .62 + (rand() - .5) * .5 + (Math.sin(x * .22) * Math.cos(y * .27)) * .16;
    ctx.fillStyle = colors[Math.max(0, Math.min(3, Math.floor(lit * 3.9)))];
    const size = 4.4 + rand() * 6;
    ctx.beginPath();
    ctx.ellipse(Math.max(9, Math.min(247, x)), Math.max(9, y), size, size * .72, theta, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bareBirch(ctx: Ink, colors: readonly string[], rand: Random) {
  for (const stem of [-1, 0, 1]) {
    const base = 128 + stem * 6;
    const top = 122 + stem * (22 + rand() * 21);
    const end = 13 + Math.abs(stem) * (31 + rand() * 32);
    polygon(ctx, colors[2], [base - 6, 255], [base + 6, 255], [top + 1, end], [top - 1, end]);
    for (let i = 0; i < 12; i++) {
      const t = .13 + i * .056;
      const x = base + (top - base) * t, y = 255 + (end - 255) * t;
      const side = i % 2 === 0 ? 1 : -1;
      const tip = x + side * (24 + 68 * Math.sin(t * Math.PI)) * (.55 + .45 * rand());
      const tipY = y - 29 - rand() * 35;
      stroke(ctx, colors[0], 3.8 - 2.6 * t, [x, y], [(x + tip) / 2, y - 13], [tip, tipY]);
      stroke(ctx, colors[3], 1.2, [(x + tip) / 2, y - 15], [tip, tipY - 1]);
      for (let twig = 1; twig <= 3; twig++) {
        const tx = x + (tip - x) * twig / 4, ty = y + (tipY - y) * twig / 4;
        stroke(ctx, colors[1], 1.1, [tx, ty], [tx + side * (4 + rand() * 12), ty - 15 - rand() * 24]);
      }
    }
  }
}

function palm(ctx: Ink, species: Species, colors: readonly string[], rand: Random) {
  const bend = species === 'bentPalm' ? (rand() < .5 ? -1 : 1) * 51 : (rand() - .5) * 23;
  const tip = 126 + bend;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#76604a';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(126, 255);
  ctx.quadraticCurveTo(129 - bend * .2, 127, tip, 69);
  ctx.stroke();
  for (let i = 0; i < 22; i++) {
    const t = i / 22;
    const x = 126 + bend * (.25 * t ** 4 + .75 * t ** 2);
    const y = 249 - t * 173;
    stroke(ctx, '#ac8e65', 1.2, [x - 4.7, y], [x + 4.6, y + 2]);
  }
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1, reach = 27 + rand() * Math.min(side > 0 ? 238 - tip : tip - 17, 104);
    const roll = (i / 16) * 55 - 21;
    const rise = 28 + rand() * 43;
    const frond = (t: number) => [tip + side * reach * t, 72 - Math.sin(t * Math.PI * .81) * rise + t * t * roll] as const;
    stroke(ctx, colors[2], 1.4, [tip, 72], frond(.37), frond(.7), frond(1));
    for (let j = 1; j < 26; j++) {
      const t = j / 26;
      const [x, y] = frond(t), length = Math.sin(t * Math.PI) * (8 + rand() * 16);
      polygon(ctx, colors[(i + j) % 4], [x - 1.5, y - 1.2], [x + side * length, y + length * 1.3],
        [x + side * length * .48, y + length * .57], [x + 2, y + 1]);
    }
  }
}

function groundPlant(ctx: Ink, species: Species, colors: readonly string[], rand: Random) {
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? -1 : 1, x = 127 + (rand() - .5) * 52;
    const t = rand(), reach = 8 + t * (species === 'fern' || species === 'agave' ? 99 : 49);
    const tall = 109 + rand() * 113, tipX = x + side * reach, tipY = 249 - tall + (species === 'agave' ? 57 * t : 0);
    if (species === 'agave') {
      polygon(ctx, colors[i % 4], [x - 12, 255], [x - 8 + side * reach * .48, 194 - tall * .15],
        [tipX, tipY], [x + 11 + side * reach * .68, 201 - tall * .1], [x + 8, 254]);
      continue;
    }
    stroke(ctx, colors[i % 4], 2.4, [x, 254], [x + side * reach * .43, 252 - tall * .54], [tipX, tipY]);
    if (species === 'fern') for (let j = 1; j < 14; j++) {
      const t = j / 15, leafX = x + side * reach * t, leafY = 254 + (tipY - 254) * t;
      const len = (9 + rand() * 19) * Math.sin(t * Math.PI);
      polygon(ctx, colors[j % 4], [leafX, leafY], [leafX + len, leafY + len * .55], [leafX + 4, leafY + 8],
        [leafX - len * 1.3, leafY - 4]);
    }
    if (species === 'pampas' || species === 'cattail') {
      ctx.fillStyle = colors[3];
      ctx.beginPath();
      ctx.ellipse(tipX, tipY - 12, species === 'pampas' ? 5 + 4 * rand() : 3.8, 12 + 6 * rand(), side * .27, 0, Math.PI * 2);
      ctx.fill();
    }
    if (species === 'heather' || species === 'wildflowers') {
      const count = species === 'heather' ? 7 : 4;
      for (let j = 0; j < count; j++) {
        const baseY = tipY + j * (species === 'heather' ? 5 : 2);
        const spread = species === 'heather' ? 5 : 14;
        const baseX = tipX + (rand() - .5) * spread;
        const size = species === 'heather' ? 3.4 : 5;
        ctx.fillStyle = colors[j % 2 ? 2 : 3];
        ctx.beginPath();
        ctx.ellipse(baseX, baseY, size * (1 + rand() * .4), size * .62, side * .37, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function fanPalm(ctx: Ink, colors: readonly string[], rand: Random) {
  const crown = 126 + (rand() - .5) * 34;
  stroke(ctx, '#514032', 13, [128, 256], [133, 173], [crown, 61]);
  for (let i = 0; i < 15; i++) {
    const angle = (i - 7) * .26 + (rand() - .5) * .36;
    const reach = 48 + rand() * 43;
    const x = crown + Math.sin(angle) * reach;
    const y = 72 - Math.cos(angle) * reach * .66 + rand() * 20;
    stroke(ctx, colors[1], 2.7, [crown, 75], [x, y]);
    for (let blade = -5; blade <= 5; blade++) {
      const spread = angle + blade * .145;
      const length = (29 + rand() * 13) * (1 - Math.abs(blade) * .055);
      const dx = Math.sin(spread) * length, dy = -Math.cos(spread) * length;
      polygon(ctx, colors[(blade + i + 8) % 4], [x, y],
        [x + dx * .59 - dy * .09, y + dy * .59 + dx * .09],
        [x + dx, y + dy],
        [x + dx * .57 + dy * .09, y + dy * .57 - dx * .09]);
    }
  }
}

function drawPlant(ctx: Ink, species: Species, variant: number): void {
  const rand = generator(17931 + SPECIES.indexOf(species) * 1549 + variant * 271);
  const colors = tones[species];
  if (['cedar', 'pine', 'cypress', 'spruce', 'larch', 'snowFir', 'snowPine'].includes(species)) conifer(ctx, species, colors, rand);
  else if (species === 'winterBirch') bareBirch(ctx, colors, rand);
  else if (species === 'jungle' || species === 'kapok') rainforest(ctx, species === 'kapok', colors, rand);
  else if (species === 'fanPalm') fanPalm(ctx, colors, rand);
  else if (species === 'palm' || species === 'bentPalm') palm(ctx, species, colors, rand);
  else if (['birch', 'goldenBirch', 'oak', 'maple', 'cherry', 'weeping', 'shrub', 'flowers',
    'aspen', 'willow', 'poplar', 'umbrellaPine', 'snowShrub', 'olive', 'juniper'].includes(species))
    broadleaf(ctx, species, colors, rand);
  else groundPlant(ctx, species, colors, rand);
}

export function plantAtlas(kinds: ReadonlySet<Species>, undergrowth: boolean, low: boolean) {
  const species = SPECIES.filter(kind => kinds.has(kind));
  const size = low ? 128 : 256;
  const variants = undergrowth ? 2 : 4;
  const columns = Math.min(8, Math.ceil(Math.sqrt(species.length * variants)));
  const rows = Math.ceil(species.length * variants / columns);
  const canvas = document.createElement('canvas');
  canvas.width = columns * size;
  canvas.height = rows * size;
  const ctx = canvas.getContext('2d')!;
  const pad = 4;
  for (let i = 0; i < species.length * variants; i++) {
    ctx.save();
    ctx.translate((i % columns) * size + pad, Math.floor(i / columns) * size + pad);
    ctx.beginPath();
    ctx.rect(0, 0, size - 2 * pad, size - pad);
    ctx.clip();
    ctx.scale((size - 2 * pad) / 256, (size - pad) / 256);
    drawPlant(ctx, species[Math.floor(i / variants)], i % variants);
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = undergrowth ? 'Procedural undergrowth atlas' : 'Procedural tree atlas';
  texture.colorSpace = THREE.SRGBColorSpace;
  return {
    texture,
    variants,
    uv(kind: Species, variant: number) {
      const index = species.indexOf(kind) * variants + variant % variants;
      const x = (index % columns) * size, y = Math.floor(index / columns) * size;
      return [(x + pad) / canvas.width, 1 - (y + size - .5) / canvas.height, (x + size - pad) / canvas.width,
        1 - (y + pad) / canvas.height] as const;
    },
  };
}
