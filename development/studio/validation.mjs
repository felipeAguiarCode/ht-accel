// Only fields understood by the running game can be published.
const idPattern = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const safeText = (s) =>
  typeof s === 'string' && s.trim().length > 0 && s.length <= 240 && !/[<>"&\u0000-\u001f]/.test(s);
function check(ok, message) {
  if (!ok) throw Error(message);
}
function record(o) {
  return o && typeof o === 'object' && !Array.isArray(o);
}
function keys(o, allowed, name) {
  check(record(o) && Object.keys(o).every((k) => allowed.includes(k)), 'Campos inválidos em ' + name);
}
function number(n, min, max, label) {
  check(Number.isFinite(n) && n >= min && n <= max, 'Valor inválido em ' + label);
}
function vector(v, n = 3) {
  check(
    Array.isArray(v) && v.length === n && v.every((x) => Number.isFinite(x) && Math.abs(x) <= 100000),
    'Coordenadas inválidas',
  );
}
function list(v, min, max, label) {
  check(Array.isArray(v) && v.length >= min && v.length <= max, 'Lista inválida em ' + label);
}
function ordered(v) {
  return v.every((x, i) => Number.isFinite(x) && (!i || x > v[i - 1]));
}
function id(k) {
  check(
    idPattern.test(k) && !['constructor', 'prototype', '__proto__'].includes(k),
    'Identificador inválido',
  );
}
const colors = ['skyTop', 'skyHorizon', 'fog', 'key', 'seaDeep'];
const palette = (v) => typeof v === 'string' && /^#[a-f0-9]{6}$/i.test(v);
export function validate(c, b) {
  keys(
    c,
    ['version', 'cars', 'tracks', 'cameras', 'environment', 'traffic', 'effects', 'audio', 'assets'],
    'catálogo',
  );
  check(c.version === 1, 'Versão de catálogo incompatível');
  for (const group of Object.keys(c).filter((k) => k !== 'version'))
    check(record(c[group]), 'Seção inválida: ' + group);
  for (const group of ['cars', 'tracks', 'cameras', 'environment', 'traffic', 'effects', 'audio', 'assets'])
    check(record(c[group]), 'Seção ausente: ' + group);
  const cars = new Set([...b.cars.map((x) => x.id), ...Object.keys(c.cars)]);
  const trackIds = new Set([...b.tracks.map((x) => x.id), ...Object.keys(c.tracks)]);
  const objects = new Set([...b.objects.map((x) => x.id), 'street-lamp']);
  const files = new Set(b.cars.map((x) => x.modelPath));
  for (const [key, a] of Object.entries(c.assets)) {
    id(key);
    keys(a, ['file', 'name', 'author', 'license', 'source'], 'asset');
    check(
      [a.name, a.author, a.license, a.source].every(safeText),
      'Informe nome, autor, licença e origem do asset',
    );
    check(
      /^assets\/mdk\/media\/[a-f0-9]{64}\.(glb|mp3|ogg|wav)$/.test(a.file),
      'Arquivo importado inválido',
    );
    files.add(a.file);
    if (a.file.endsWith('.glb')) objects.add(key);
  }
  for (const [key, v] of Object.entries(c.cars)) {
    id(key);
    keys(
      v,
      [
        'base',
        'props',
        'limits',
        'drift',
        'front',
        'rear',
        'frontRight',
        'rearRight',
        'lighting',
        'wheels',
        'wheelNodes',
      ],
      'veículo',
    );
    const base = b.cars.find((x) => x.id === v.base);
    check(base, 'Carro base desconhecido');
    const p = v.props ?? {};
    keys(
      p,
      [
        'name',
        'short',
        'brand',
        'subtitle',
        'color',
        'powerPs',
        'maxSpeed',
        'redline',
        'shiftRpm',
        'acceleration',
        'handling',
        'driftControl',
        'length',
        'modelPath',
        'engineSound',
      ],
      'propriedades do carro',
    );
    for (const k of ['name', 'short', 'subtitle'])
      if (k in p) check(safeText(p[k]), 'Texto inválido em ' + k);
    if (p.brand)
      check(
        b.cars.some((x) => x.brand === p.brand),
        'Marca desconhecida',
      );
    if (p.color) check(palette(p.color), 'Cor inválida');
    if (p.modelPath)
      check(files.has(p.modelPath) && p.modelPath.endsWith('.glb'), 'Modelo do veículo desconhecido');
    if (p.engineSound) check(b.engines.includes(p.engineSound), 'Perfil de motor desconhecido');
    for (const k of [
      'powerPs',
      'maxSpeed',
      'redline',
      'shiftRpm',
      'acceleration',
      'handling',
      'driftControl',
      'length',
    ])
      if (k in p) number(p[k], 0.01, k === 'maxSpeed' ? 750 : 30000, k);
    check((p.shiftRpm ?? base.shiftRpm) <= (p.redline ?? base.redline), 'RPM de troca acima do corte');
    if (v.limits) {
      list(v.limits, 1, 12, 'marchas');
      check(
        ordered(v.limits) && v.limits[0] > 0 && v.limits.at(-1) <= 750,
        'Limites de marcha devem crescer',
      );
    }
    if (v.drift) {
      keys(
        v.drift,
        [
          'gripAccel',
          'betaMin',
          'betaMax',
          'betaNeutral',
          'kick',
          'neutralTime',
          'driftAccel',
          'carveGain',
        ],
        'física de drift',
      );
      for (const [k, n] of Object.entries(v.drift)) number(n, 0, k.startsWith('beta') ? 1.57 : 200, k);
      const h = { ...base.drift, ...v.drift };
      check(h.betaMin <= h.betaMax, 'Ângulos de drift fora de ordem');
    }
    if (v.front) vector(v.front);
    if (v.rear) vector(v.rear);
    for (const key of ['frontRight', 'rearRight']) if (key in v) vector(v[key]);
    if ('lighting' in v) {
      const gains = [
        'frontIntensity',
        'rearIntensity',
        'frontHalo',
        'rearHalo',
        'beamIntensity',
        'brakeIntensity',
      ];
      keys(v.lighting, [...gains, 'frontColor', 'rearColor'], 'iluminação do veículo');
      for (const [key, value] of Object.entries(v.lighting)) {
        if (gains.includes(key)) number(value, 0, 4, key);
        else check(palette(value), 'Cor de luz inválida');
      }
    }
    if (v.wheelNodes) {
      keys(v.wheelNodes, ['FL', 'FR', 'RL', 'RR'], 'nós das rodas');
      const nodes = Object.values(v.wheelNodes);
      check(
        nodes.every((n) => typeof n === 'string' && /^(?:\d+\/)*\d+$/.test(n)) &&
          new Set(nodes).size === nodes.length,
        'Selecione uma malha diferente para cada roda',
      );
    }
    if (v.wheels) {
      keys(v.wheels, ['FL', 'FR', 'RL', 'RR'], 'rodas');
      Object.values(v.wheels).forEach((p) => vector(p));
    }
  }
  for (const [key, t] of Object.entries(c.tracks)) {
    id(key);
    keys(
      t,
      [
        'base',
        'name',
        'width',
        'lanes',
        'grid',
        'segments',
        'checkpoints',
        'props',
        'groups',
      ],
      'pista',
    );
    const base = b.tracks.find((x) => x.id === t.base);
    check(base, 'Circuito base desconhecido');
    if ('name' in t) check(safeText(t.name), 'Nome de pista inválido');
    if (t.width !== undefined) number(t.width, 4, 70, 'largura');
    if (t.lanes) {
      list(t.lanes, 1, 10, 'faixas');
      check(
        ordered(t.lanes) && t.lanes.every((n) => Math.abs(n) < (t.width ?? base.width) / 2),
        'Faixas fora do asfalto',
      );
    }
    if (t.grid) {
      keys(t.grid, ['distance', 'player', 'rival', 'solo'], 'largada');
      number(t.grid.distance, 0, (t.checkpoints ?? base.checkpoints)[0] - 1, 'largada');
      for (const k of ['player', 'rival', 'solo'])
        number(t.grid[k], -(t.width ?? base.width) / 2, (t.width ?? base.width) / 2, k);
    }
    if (t.checkpoints) {
      list(t.checkpoints, base.checkpoints.length, base.checkpoints.length, 'checkpoints');
      check(ordered([0, ...t.checkpoints, base.length]), 'Checkpoints fora de ordem');
    }
    let end = 0;
    for (const s of t.segments ?? []) {
      keys(s, ['start', 'end', 'radius', 'turn', 'grade'], 'segmento');
      number(s.start, end, base.length - 1, 'início');
      number(s.end, s.start + 1, base.length, 'fim');
      number(s.radius, 10, 20000, 'raio');
      number(s.grade, -35, 35, 'inclinação');
      check([-1, 0, 1].includes(s.turn), 'Sentido inválido');
      end = s.end;
    }
    const seen = new Set();
    for (const p of t.props ?? []) {
      keys(
        p,
        [
          'id',
          'model',
          'distance',
          'lateral',
          'height',
          'scale',
          'angle',
          'hidden',
          'solid',
          'width',
          'length',
        ],
        'objeto de pista',
      );
      check(
        typeof p.id === 'string' &&
          /^[\w:.-]{1,160}$/.test(p.id) &&
          !seen.has(p.id) &&
          objects.has(p.model),
        'Instância desconhecida ou repetida',
      );
      seen.add(p.id);
      number(p.distance, -300, base.length + 600, 'distância');
      number(p.lateral, -5000, 5000, 'lateral');
      number(p.height, -1000, 1000, 'altura');
      number(p.scale, 0.01, 1000, 'escala');
      number(p.angle, -360, 360, 'rotação');
      if (p.solid) {
        number(p.width, 0.1, 100, 'largura do obstáculo');
        number(p.length, 0.1, 300, 'comprimento do obstáculo');
      }
    }
    for (const [model, g] of Object.entries(t.groups ?? {})) {
      check(objects.has(model), 'Grupo desconhecido');
      keys(g, ['lateral', 'height', 'scale'], 'grupo');
      number(g.lateral, -1000, 1000, 'lateral');
      number(g.height, -1000, 1000, 'altura');
      number(g.scale, 0.01, 100, 'escala');
    }
  }
  for (const [key, o] of Object.entries(c.cameras)) {
    const [cam, car, ...rest] = key.split('/'),
      preset = b.cameras.find((x) => x.id === cam);
    check(preset && !rest.length && (!car || cars.has(car)), 'Câmera desconhecida');
    keys(o, ['props', 'clips', 'mount'], 'câmera');
    if (o.mount) {
      keys(o.mount, ['position', 'rotation', 'fov'], 'enquadramento');
      vector(o.mount.position);
      vector(o.mount.rotation, 4);
      check(Math.abs(Math.hypot(...o.mount.rotation) - 1) < 0.001, 'Rotação de câmera inválida');
      number(o.mount.fov, -133, 133, 'correção de FOV');
    }
    keys(
      o.props ?? {},
      Object.keys(preset).filter((k) => typeof preset[k] === 'number'),
      'preset',
    );
    for (const [k, v] of Object.entries(o.props ?? {}))
      number(v, k.startsWith('fov') ? 12 : -100, k.startsWith('fov') ? 145 : 300, k);
    check(
      (o.props?.fovMin ?? preset.fovMin) <= (o.props?.fovMax ?? preset.fovMax),
      'Intervalo de FOV inválido',
    );
    for (const [event, frames] of Object.entries(o.clips ?? {})) {
      check(
        ['countdown', 'race', 'drift', 'crash', 'result', 'versus', 'arrival', 'garage'].includes(event),
        'Evento de câmera inválido',
      );
      list(frames, 0, 200, 'keyframes');
      check(ordered(frames.map((f) => f.time)), 'Ordene os keyframes');
      for (const f of frames) {
        keys(f, ['time', 'position', 'target', 'fov', 'roll'], 'keyframe');
        if (f.roll !== undefined) number(f.roll, -2 * Math.PI, 2 * Math.PI, 'inclinação');
        number(f.time, 0, 600, 'tempo');
        vector(f.position);
        vector(f.target);
        number(f.fov, 12, 145, 'FOV');
      }
    }
  }
  for (const [key, e] of Object.entries(c.environment)) {
    check(trackIds.has(key), 'Ambiente sem pista');
    keys(
      e,
      [...colors, 'keyIntensity', 'fogNear', 'fogFar', 'environment', 'glitter', 'time'],
      'ambiente',
    );
    for (const k of colors) if (k in e) check(palette(e[k]), 'Cor inválida');
    for (const k of ['keyIntensity', 'fogNear', 'fogFar', 'environment', 'glitter'])
      if (k in e) number(e[k], 0, 100000, k);
    if ('fogNear' in e && 'fogFar' in e) check(e.fogFar > e.fogNear, 'Fim da névoa deve superar o início');
    delete e.time;
  }
  keys(c.traffic, ['courses', 'fleet', 'frequency'], 'tráfego');
  if (c.traffic.frequency !== undefined) number(c.traffic.frequency, 0.1, 5, 'frequência');
  if (c.traffic.fleet) {
    list(c.traffic.fleet, 1, 120, 'frota');
    check(
      c.traffic.fleet.every((id) => b.fleet.some((x) => x.id === id)),
      'Tipo de NPC desconhecido',
    );
  }
  for (const [key, t] of Object.entries(c.traffic.courses ?? {})) {
    check(
      b.courses.some((x) => x.id === key),
      'Dificuldade desconhecida',
    );
    keys(t, ['count', 'spacing', 'oncomingShare', 'oncomingLanes', 'speed', 'oncomingSpeed'], 'tráfego');
    if ('count' in t) {
      number(t.count, 0, 120, 'densidade');
      check(Number.isInteger(t.count), 'Quantidade inteira esperada');
    }
    if ('spacing' in t) number(t.spacing, 4, 1000, 'espaçamento');
    if ('oncomingShare' in t) number(t.oncomingShare, 0, 1, 'contramão');
    if (t.oncomingLanes)
      check(
        Array.isArray(t.oncomingLanes) &&
          t.oncomingLanes.length < 4 &&
          t.oncomingLanes.every((n) => Number.isInteger(n) && n >= 0 && n < 4),
        'Faixas de contramão inválidas',
      );
    for (const k of ['speed', 'oncomingSpeed'])
      if (t[k]) {
        vector(t[k], 2);
        check(t[k][0] >= 0 && t[k][1] >= t[k][0] && t[k][1] <= 500, 'Velocidades de tráfego inválidas');
      }
  }
  keys(c.effects, ['smoke', 'sparks', 'fire', 'exhaust', 'lines', 'blur', 'bloom'], 'efeitos');
  Object.values(c.effects).forEach((x) => number(x, 0, 5, 'efeito'));
  keys(c.audio, ['sfx', 'engine', 'music', 'skid', 'crash', 'profiles', 'zones', 'playlist'], 'áudio');
  for (const k of ['sfx', 'engine', 'music', 'skid', 'crash'])
    if (k in c.audio) number(c.audio[k], 0, 3, k);
  for (const [car, p] of Object.entries(c.audio.profiles ?? {})) {
    check(cars.has(car), 'Motor desconhecido');
    keys(p, ['pitch', 'gain'], 'motor');
    number(p.pitch, 0.25, 3, 'tom');
    number(p.gain, 0, 3, 'ganho');
  }
  if (c.audio.playlist) {
    list(c.audio.playlist, 1, 300, 'rádio');
    const songIds = new Set();
    for (const song of c.audio.playlist) {
      id(song.id);
      check(!songIds.has(song.id), 'Faixa duplicada');
      songIds.add(song.id);
      const original = b.playlist.find((t) => t.id === song.id);
      check(
        original
          ? original.file === song.file && JSON.stringify(original.chunks) === JSON.stringify(song.chunks)
          : files.has(song.file) && /\.(mp3|wav|ogg)$/.test(song.file) && !song.chunks,
        'Arquivo de rádio desconhecido',
      );
      check(safeText(song.title) && safeText(song.jp || song.title), 'Título inválido');
      number(song.duration, 0.1, 7200, 'duração');
      number(song.loopStart, 0, song.duration - 0.01, 'loop');
      number(song.bpm, 1, 400, 'BPM');
      number(song.passes ?? 1, 1, 20, 'repetições');
    }
  }
  for (const z of c.audio.zones ?? []) {
    keys(z, ['track', 'start', 'end', 'file', 'volume'], 'ambiente sonoro');
    check(
      trackIds.has(z.track) && files.has(z.file) && /\.(ogg|wav|mp3)$/.test(z.file),
      'Loop ou pista desconhecidos',
    );
    const track = b.tracks.find((t) => t.id === (c.tracks[z.track]?.base ?? z.track));
    number(z.start, 0, track.length - 0.01, 'início');
    number(z.end, z.start + 0.01, track.length, 'fim');
    number(z.volume, 0, 2, 'volume');
  }
  return c;
}
