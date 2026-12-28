import { element, button, section, field, hint } from './forms.js';
import { createAtmosphere } from '../../src/render/atmosphere.ts';
import { createRaceAudio } from '../../src/audio.ts';
import { createGame } from '../../src/game.ts';
import { content } from '../../src/content/catalog.ts';
import { synthesizeBuffer } from '../../src/audio/synth/client.ts';

const pairs = (items) => items.map((x) => [x.id, x.name ?? x.label ?? x.id]);
const numberList = (text) => text.split(/[,;]/).map((v) => Number(v.trim()));
import { lampIds, lampPair } from './garage-lights.js';
import { headTint, tailTint } from '../../src/render/vehicleOptics.ts';
import { gearChart } from './workbench.js';

function vector(p, name, values, set) {
  for (const [i, axis] of ['X', 'Y', 'Z'].entries())
    field(
      p,
      name + ' ' + axis,
      values[i],
      (n) => {
        const v = [...values];
        v[i] = n;
        set(v);
      },
      { step: 0.01 },
    );
}
function cut(list, i) {
  return list.filter((_, j) => i !== j);
}
function vehicle(n, x) {
  const c = x.car,
    edit = x.doc.cars[c.id] ?? {},
    set = (k, v) =>
      x.mutate((d) => {
        (x.editCar(d).props ??= {})[k] = v;
      });
  let p = section(n, 'Veículo');
  for (const [k, label] of [
    ['name', 'Nome'],
    ['short', 'Nome curto'],
    ['subtitle', 'Descrição'],
  ])
    field(p, label, c[k], (v) => set(k, v));
  field(p, 'Montadora', c.brand, (v) => set('brand', v), {
    choices: [...new Set(x.base.cars.map((c) => c.brand))],
  });
  field(p, 'Pintura', c.color, (v) => set('color', v), { type: 'color' });
  field(p, 'Modelo 3D', c.modelPath, (v) => set('modelPath', v), {
    choices: [
      ...new Map([
        ...x.base.cars.map((c) => [c.modelPath, c.name]),
        ...x.objects.filter((o) => o.file?.startsWith('assets/mdk/')).map((o) => [o.file, o.name]),
      ]).entries(),
    ],
  });
  field(p, 'Comprimento (m)', c.length, (v) => set('length', v), { min: 0.1, step: 0.01 });
  p = section(n, 'Motor e câmbio');
  const gears = [];
  gearChart(p, c.limits, (index) => {
    gears[index].focus();
    gears[index].select();
  });
  field(p, 'Potência (cv)', c.powerPs, (v) => set('powerPs', v));
  field(p, 'Aceleração', c.acceleration, (v) => set('acceleration', v));
  field(p, 'Velocidade máxima (km/h)', c.limits.at(-1), (v) =>
    x.putCar('limits', [...c.limits.slice(0, -1), v]),
  );
  field(p, 'Corte (RPM)', c.redline, (v) => set('redline', v));
  field(p, 'Troca (RPM)', c.shiftRpm, (v) => set('shiftRpm', v));
  c.limits.forEach((v, i) =>
    gears.push(
      field(
        p,
        'Marcha ' + (i + 1) + ' (km/h)',
        v,
        (value) => {
          const next = [...c.limits];
          next[i] = value;
          x.putCar('limits', next);
        },
        { step: 0.1 },
      ),
    ),
  );
  p.append(button('＋ Marcha', () => x.putCar('limits', [...c.limits, c.limits.at(-1) + 30])));
  if (c.limits.length > 1)
    p.append(button('Remover última', () => x.putCar('limits', c.limits.slice(0, -1))));
  p = section(n, 'Dirigibilidade');
  field(p, 'Aderência', c.handling, (v) => set('handling', v), { step: 0.01 });
  field(p, 'Controle de drift', c.driftControl, (v) => set('driftControl', v), { step: 0.01 });
  const handling = { ...c.drift, ...edit.drift };
  for (const [k, l] of [
    ['gripAccel', 'Aderência lateral (m/s²)'],
    ['betaMin', 'Drift mínimo (°)'],
    ['betaMax', 'Drift máximo (°)'],
    ['betaNeutral', 'Drift neutro (°)'],
    ['kick', 'Entrada (rad/s)'],
    ['neutralTime', 'Sustentar drift (s)'],
    ['driftAccel', 'Aceleração lateral no drift'],
  ]) {
    const angular = k.startsWith('beta');
    field(p, l, handling[k] * (angular ? 180 / Math.PI : 1), (v) =>
      x.putCar('drift', { ...edit.drift, [k]: v * (angular ? Math.PI / 180 : 1) }),
    );
  }
  vehicleLights(n, x);
  p = section(n, 'Pontos das rodas');
  const chips = element('div', '', 'chips');
  p.append(chips);
  const tags = { FL: 'Roda DE', FR: 'Roda DD', RL: 'Roda TE', RR: 'Roda TD' };
  for (const key of Object.keys(x.viewer.origins))
    chips.append(
      button(tags[key], () => x.setMarker(x.marker === key ? '' : key), x.marker === key ? 'active' : ''),
    );
  if (tags[x.marker]) {
    const v = edit.wheels?.[x.marker] ?? x.viewer.origins[x.marker];
    if (v) vector(p, tags[x.marker], v, (pos) => x.changePoint(x.marker, pos));
  }
  if (c.modelPath.startsWith('assets/mdk/') && x.viewer.choices.length) {
    const rig = section(n, 'Malhas das rodas');
    for (const key of ['FL', 'FR', 'RL', 'RR'])
      field(
        rig,
        tags[key],
        edit.wheelNodes?.[key] ?? '',
        (v) => {
          const next = { ...edit.wheelNodes };
          if (v) next[key] = v;
          else delete next[key];
          x.putCar('wheelNodes', next);
        },
        { choices: [['', 'Pivô do modelo'], ...x.viewer.choices] },
      );
  }
  p.append(button('Editar câmera deste carro', x.useCamera));
}
function vehicleLights(n, x) {
  const p = section(n, 'Pontos luminosos');
  p.id = 'lightInspector';
  const edit = x.doc.cars[x.car.id] ?? {},
    lighting = edit.lighting ?? {};
  const target = lampIds.includes(x.marker) ? x.marker : '',
    group = lampPair(target || 'front');
  const labels = {
    front: 'Farol esquerdo',
    frontRight: 'Farol direito',
    rear: 'Lanterna esquerda',
    rearRight: 'Lanterna direita',
  };
  const chips = element('div', '', 'chips');
  p.append(chips);
  for (const id of lampIds)
    chips.append(
      button(labels[id], () => x.setMarker(target === id ? '' : id), target === id ? 'active' : ''),
    );
  if (target) {
    hint(p, 'Arraste uma seta no modelo ou ajuste a posição em metros.');
    vector(p, labels[target], x.lampPositions[target], (pos) => x.changePoint(target, pos));
    field(
      p,
      'Espelhar o par',
      !edit[group + 'Right'],
      (linked) =>
        x.mutate((d) => {
          const e = x.editCar(d),
            key = group + 'Right';
          if (linked) delete e[key];
          else e[key] = [...x.lampPositions[key]];
        }),
      { type: 'checkbox' },
    );
  }
  const sim = button(
    x.simLights ? 'Desligar simulação' : 'Simular luzes',
    x.toggleLights,
    x.simLights ? 'active' : '',
  );
  sim.setAttribute('aria-pressed', String(x.simLights));
  p.append(sim);
  if (x.simLights) field(p, 'Simular freio', x.simBrake, x.setBrake, { type: 'checkbox' });
  const save = (key, value) =>
    x.mutate((d) => {
      (x.editCar(d).lighting ??= {})[key] = value;
    });
  const fields =
    group === 'front'
      ? [
          ['frontIntensity', 'Intensidade dos faróis'],
          ['frontHalo', 'Tamanho do halo'],
          ['beamIntensity', 'Força do facho'],
        ]
      : [
          ['rearIntensity', 'Intensidade das lanternas'],
          ['rearHalo', 'Tamanho do halo'],
          ['brakeIntensity', 'Brilho ao frear'],
        ];
  for (const [key, label] of fields) {
    const value = lighting[key] ?? 1;
    const input = field(p, label, value, (v) => save(key, v), { min: 0, max: 4, step: 0.05 });
    const row = input.parentElement,
      controls = element('span', '', 'lightAmount');
    const slider = element('input');
    slider.type = 'range';
    slider.min = 0;
    slider.max = 4;
    slider.step = 0.05;
    slider.value = value;
    slider.setAttribute('aria-label', 'Regular ' + label.toLowerCase());
    controls.append(slider, input);
    row.append(controls);
    slider.oninput = () => {
      input.value = slider.value;
      x.previewLight(key, slider.valueAsNumber);
    };
    slider.onchange = () => save(key, slider.valueAsNumber);
  }
  const key = group + 'Color',
    color = group === 'front' ? headTint(x.car.coolHeadlamps) : tailTint;
  field(
    p,
    group === 'front' ? 'Cor dos faróis' : 'Cor das lanternas',
    lighting[key] ?? color,
    (v) => save(key, v),
    { type: 'color' },
  );
}
function objects(n, x) {
  const o = x.objects.find((o) => o.id === x.objectId),
    p = section(n, 'Modelo 3D');
  hint(p, o.procedural ? 'Geometria procedural' : o.file);
  hint(p, [o.author, o.license, o.source].filter(Boolean).join(' · ') || 'Acervo do jogo');
  if (o.lods?.length) hint(p, 'LOD · ' + o.lods.join(', '));
  if (o.usage?.length) hint(p, 'Usado em ' + o.usage.join(', '));
  const usages = Object.entries(x.doc.tracks).filter(([, t]) =>
    t.props?.some((item) => item.model === o.id),
  );
  if (usages.length) hint(p, 'Instâncias editadas em ' + usages.map(([id]) => id).join(', '));
  p.append(button('Posicionar na pista', x.objectToTrack, 'accent'));
}
function track(n, x) {
  const t = x.track,
    edit = x.doc.tracks[t.id] ?? {};
  let p = section(n, 'Circuito');
  field(p, 'Nome', t.name, (v) => x.putTrack('name', v));
  field(p, 'Largura total (m)', t.width, (v) => x.putTrack('width', v), { step: 0.1 });
  field(p, 'Centros das faixas (m)', t.lanes.join(', '), (v) => x.putTrack('lanes', numberList(v)));
  p = section(n, 'Largada');
  const grid = edit.grid ?? {
    distance: 0,
    solo: 0,
    player: t.lanes.at(Math.ceil(t.lanes.length / 2)) ?? 1.4,
    rival: t.lanes[Math.max(0, Math.ceil(t.lanes.length / 2) - 1)] ?? -1.4,
  };
  for (const [k, label] of [
    ['distance', 'Metro de largada'],
    ['solo', 'Lateral solo'],
    ['player', 'Lateral no duelo'],
    ['rival', 'Lateral do rival'],
  ])
    field(p, label, grid[k], (v) => x.putTrack('grid', { ...grid, [k]: v }));
  p = section(n, 'Curvas e elevação');
  const segments = edit.segments ?? [],
    s = segments[x.seg];
  if (segments.length)
    field(p, 'Segmento', String(x.seg), (v) => x.setSeg(Number(v)), {
      choices: segments.map((s, i) => [i, s.start + '–' + s.end + ' m']),
    });
  if (s) {
    const put = (k, v) => {
      const a = structuredClone(segments);
      a[x.seg][k] = v;
      x.putTrack('segments', a);
    };
    for (const [key, label] of [
      ['start', 'Início (m)'],
      ['end', 'Fim (m)'],
      ['radius', 'Raio da curva (m)'],
      ['grade', 'Inclinação (%)'],
    ])
      field(p, label, s[key], (v) => put(key, v));
    field(p, 'Sentido', s.turn, (v) => put('turn', Number(v)), {
      choices: [
        [-1, 'Esquerda'],
        [0, 'Reta'],
        [1, 'Direita'],
      ],
    });
    p.append(
      button('Remover segmento', () => {
        x.setSeg(0);
        x.putTrack('segments', cut(segments, x.seg));
      }),
    );
  }
  p.append(
    button('＋ Segmento no cursor', () => {
      const start = Math.min(x.distance, t.length - 120);
      const a = [...segments, { start, end: start + 120, radius: 300, turn: 0, grade: 0 }].sort(
        (a, b) => a.start - b.start,
      );
      x.putTrack('segments', a);
      x.setSeg(a.findIndex((s) => s.start === start));
    }),
  );
  p = section(n, 'Checkpoints');
  t.checkpoints.forEach((v, i) =>
    field(p, 'Etapa ' + (i + 2) + ' (m)', v, (value) => {
      const a = [...t.checkpoints];
      a[i] = value;
      x.putTrack('checkpoints', a);
    }),
  );
  p = section(n, 'Objetos na pista');
  hint(
    p,
    'Em “Inspecionar trecho”, clique no objeto para editar aquela ocorrência. A biblioteca permite adicionar um modelo.',
  );
  if (edit.props?.length)
    field(p, 'Ocorrência', x.selectedProp?.id ?? '', (v) => x.selectProp(v), {
      choices: [
        ['', 'Selecionar'],
        ...edit.props.map((p) => [p.id, p.model + ' · ' + Math.round(p.distance) + ' m']),
      ],
    });
  const prop = x.selectedProp;
  if (prop) {
    hint(p, prop.model + ' · ' + prop.id);
    for (const [k, label] of [
      ['distance', 'Metro'],
      ['lateral', 'Lateral (m)'],
      ['height', 'Altura (m)'],
      ['scale', 'Tamanho (m)'],
      ['angle', 'Rotação (graus)'],
    ])
      field(p, label, k === 'angle' ? (prop[k] * 180) / Math.PI : prop[k], (v) =>
        x.propValue(k, k === 'angle' ? (v * Math.PI) / 180 : v),
      );
    field(p, 'Ocultar', !!prop.hidden, (v) => x.propValue('hidden', v), { type: 'checkbox' });
    field(
      p,
      'Obstáculo físico',
      !!prop.solid,
      (v) =>
        x.mutate((d) => {
          const arr = (x.editTrack(d).props ??= []);
          const i = arr.findIndex((p) => p.id === prop.id);
          const next = { ...prop, solid: v, width: prop.width ?? 2, length: prop.length ?? 4 };
          if (i < 0) arr.push(next);
          else arr[i] = next;
        }),
      { type: 'checkbox' },
    );
    if (prop.solid) {
      field(p, 'Colisão · largura', prop.width, (v) => x.propValue('width', v));
      field(p, 'Colisão · comprimento', prop.length, (v) => x.propValue('length', v));
    }
    p = section(n, 'Grupo · ' + prop.model);
    const g = edit.groups?.[prop.model] ?? { lateral: 0, height: 0, scale: 1 };
    for (const [k, label] of [
      ['lateral', 'Deslocamento lateral'],
      ['height', 'Deslocamento vertical'],
      ['scale', 'Multiplicador de escala'],
    ])
      field(p, label, g[k], (v) =>
        x.mutate((d) => {
          (x.editTrack(d).groups ??= {})[prop.model] = { ...g, [k]: v };
        }),
      );
  }
}
function camera(n, x) {
  const base = x.base.cameras.find((p) => p.id === x.camId),
    global = x.doc.cameras[x.camId] ?? {},
    key = x.scope === 'car' ? x.camId + '/' + x.car.id : x.camId;
  const item = x.doc.cameras[key] ?? {},
    props = { ...base, ...global.props, ...item.props };
  let p = section(n, 'Preset da câmera');
  field(p, 'Aplicação', x.scope, x.setScope, {
    choices: [
      ['global', 'Todos os carros'],
      ['car', x.car.name],
    ],
  });
  for (const [k, label] of [
    ['fovMin', 'FOV mínimo'],
    ['fovMax', 'FOV máximo'],
    ['distance', 'Distância (m)'],
    ['height', 'Altura (m)'],
    ['lookHeight', 'Altura do alvo'],
    ['roll', 'Inclinação (rad)'],
    ['rumble', 'Vibração'],
    ['frequency', 'Frequência'],
    ['damping', 'Amortecimento'],
    ['cinematic', 'Cinemática no drift'],
  ])
    field(p, label, props[k], (v) =>
      x.mutate((d) => {
        ((d.cameras[key] ??= {}).props ??= {})[k] = v;
      }),
    );
  if (item.mount)
    p.append(
      button('Restaurar posição do preset', () =>
        x.mutate((d) => {
          delete d.cameras[key].mount;
        }),
      ),
    );
  p = section(n, 'Linha do tempo');
  p.id = 'cameraTimeline';
  p.tabIndex = -1;
  field(p, 'Evento', x.event, x.setEvent, {
    choices: [
      ['race', 'Corrida'],
      ['drift', 'Drift'],
      ['countdown', 'Largada'],
      ['crash', 'Batida'],
      ['result', 'Chegada'],
      ['versus', 'Apresentação'],
      ['arrival', 'Chegada do rival'],
      ['garage', 'Garagem'],
    ],
  });
  const frames = item.clips?.[x.event] ?? global.clips?.[x.event] ?? [];
  const set = (arr) =>
    x.mutate((d) => {
      ((d.cameras[key] ??= {}).clips ??= {})[x.event] = arr.sort((a, b) => a.time - b.time);
    });
  frames.forEach((f, i) => {
    const update = (k, v) => {
      const a = structuredClone(frames);
      a[i][k] = v;
      set(a);
    };
    field(p, 'Tempo (s)', f.time, (v) => update('time', v));
    vector(p, 'Posição', f.position, (v) => update('position', v));
    vector(p, 'Alvo', f.target, (v) => update('target', v));
    field(p, 'FOV', f.fov, (v) => update('fov', v));
    p.append(
      button('Ver quadro', () => x.previewFrame(i)),
      button('Remover quadro', () => set(cut(frames, i))),
    );
  });
  const capture = button('＋ Gravar enquadramento', x.captureFrame);
  capture.id = 'captureCameraKey';
  p.append(capture);
}
function environment(n, x) {
  const id = x.track.id,
    o = x.doc.environment[id] ?? {},
    set = (k, v) =>
      x.mutate((d) => {
        (d.environment[id] ??= {})[k] = v;
      });
  const air = createAtmosphere().get(x.distance);
  let p = section(n, 'Iluminação e céu');
  for (const [k, name, def] of [
    ['skyTop', 'Topo do céu', '#' + air.skyTop.getHexString()],
    ['skyHorizon', 'Horizonte', '#' + air.skyHorizon.getHexString()],
    ['key', 'Luz principal', '#' + air.key.getHexString()],
    ['fog', 'Cor da névoa', '#' + air.fog.getHexString()],
    ['seaDeep', 'Mar profundo', '#' + air.seaDeep.getHexString()],
  ])
    field(p, name, o[k] ?? def, (v) => set(k, v), { type: 'color' });
  for (const [k, name, def] of [
    ['keyIntensity', 'Intensidade da luz', air.keyIntensity],
    ['fogNear', 'Névoa · início (m)', air.fogNear],
    ['fogFar', 'Névoa · fim (m)', air.fogFar],
    ['environment', 'Reflexos dos carros', air.environment],
    ['glitter', 'Brilho na água', air.glitter],
  ])
    field(p, name, o[k] ?? def, (v) => set(k, v));
}
function traffic(n, x) {
  const p = section(n, 'Tráfego por dificuldade'),
    data = x.doc.traffic,
    base = x.base.courses.find((c) => c.id === x.course).traffic,
    o = { ...base, ...data.courses?.[x.course] };
  const set = (k, v) =>
    x.mutate((d) => {
      ((d.traffic.courses ??= {})[x.course] ??= {})[k] = v;
    });
  for (const [k, name] of [
    ['count', 'Veículos ativos'],
    ['spacing', 'Espaçamento (m)'],
    ['oncomingShare', 'Fração na contramão'],
  ])
    field(p, name, o[k], (v) => set(k, v));
  for (const [k, label] of [
    ['speed', 'Velocidade'],
    ['oncomingSpeed', 'Contramão'],
  ])
    for (const [i, t] of ['mínima', 'máxima'].entries())
      field(p, label + ' ' + t, o[k][i], (v) => {
        const a = [...o[k]];
        a[i] = v;
        set(k, a);
      });
  field(p, 'Faixas contrárias (0…3)', o.oncomingLanes.join(', '), (v) =>
    set('oncomingLanes', v.trim() ? numberList(v) : []),
  );
  field(p, 'Frequência de spawn (×)', data.frequency ?? 1, (v) =>
    x.mutate((d) => (d.traffic.frequency = v)),
  );
  const f = section(n, 'Distribuição da frota');
  const mix = data.fleet ?? x.base.mix;
  for (const model of x.base.fleet)
    field(
      f,
      model.name,
      mix.filter((id) => id === model.id).length,
      (v) =>
        x.mutate((d) => {
          d.traffic.fleet = [
            ...mix.filter((id) => id !== model.id),
            ...Array.from({ length: Math.max(0, Math.min(20, Math.round(v))) }, () => model.id),
          ];
        }),
      { min: 0, max: 20, step: 1 },
    );
  hint(f, 'A corrida de teste exibe a Traffic Bubble com os NPCs lógicos e os corpos físicos próximos.');
}
function effects(n, x) {
  const p = section(n, 'Intensidade dos efeitos');
  for (const [k, label] of [
    ['lines', 'Linhas de velocidade'],
    ['blur', 'Motion blur radial'],
    ['bloom', 'Bloom'],
    ['smoke', 'Fumaça dos pneus'],
    ['sparks', 'Faíscas'],
    ['fire', 'Fogo das rodas'],
    ['exhaust', 'Fogo do escapamento'],
  ])
    field(p, label, x.doc.effects[k] ?? 1, (v) => x.mutate((d) => (d.effects[k] = v)), {
      min: 0,
      max: 5,
      step: 0.05,
    });
  hint(p, '1× corresponde à configuração original. O preset Leve usa o pós-processamento simplificado.');
}
let audition,
  timer,
  rpm = 4200,
  load = 0.7,
  songIndex = 0;
export function stopAudio() {
  clearInterval(timer);
  audition?.dispose();
  audition = undefined;
}
function audio(n, x) {
  const a = x.doc.audio,
    id = x.car.id;
  let p = section(n, 'Bancada de motor');
  field(
    p,
    'Perfil de motor',
    x.car.engineSound ?? x.car.id,
    (v) =>
      x.mutate((d) => {
        (x.editCar(d).props ??= {}).engineSound = v;
      }),
    { choices: x.base.engines },
  );
  const tune = a.profiles?.[id] ?? { pitch: 1, gain: 1 };
  for (const [k, l] of [
    ['pitch', 'Tom por RPM'],
    ['gain', 'Ganho do motor'],
  ])
    field(p, l, tune[k], (v) =>
      x.mutate((d) => {
        (d.audio.profiles ??= {})[id] = { ...tune, [k]: v };
      }),
    );
  field(p, 'RPM de teste', rpm, (v) => (rpm = v), { min: 700, max: 12000 });
  field(p, 'Carga', load, (v) => (load = v), { min: 0, max: 1, step: 0.05 });
  const play = async (kind) => {
    stopAudio();
    content.audio = structuredClone(x.doc.audio);
    const session = (audition = createRaceAudio());
    await session.start();
    if (session !== audition) return;
    session.setEnabled(true);
    const engine = x.car.engineSound ?? x.doc.cars[id]?.base ?? id;
    await session.prepareCar(engine);
    if (session !== audition) return;
    const s = createGame(engine, 'auto');
    s.car = { ...s.car, id: engine };
    content.audio.profiles = { ...a.profiles, [engine]: tune };
    const tick = () => {
      s.rpm = rpm;
      s.speed = 120;
      s.drifting = kind === 'skid';
      s.slip = s.drifting ? 0.55 : 0;
      audition?.update(s, true, 0.025, { throttle: load, brake: 0 });
    };
    tick();
    timer = setInterval(tick, 25);
    if (kind === 'crash') audition.playEvent({ type: 'collision', kind: 'traffic', severity: 1 });
  };
  for (const [k, l] of [
    ['motor', 'Ouvir motor'],
    ['skid', 'Derrapagem'],
    ['crash', 'Colisão'],
  ])
    p.append(button(l, () => play(k).catch(x.errors)));
  p.append(button('Parar áudio', stopAudio));
  p = section(n, 'Mixagem');
  for (const [k, l] of [
    ['engine', 'Motores'],
    ['sfx', 'Efeitos'],
    ['skid', 'Pneus'],
    ['crash', 'Batidas'],
    ['music', 'Música'],
  ])
    field(p, l, a[k] ?? 1, (v) => x.mutate((d) => (d.audio[k] = v)), { min: 0, max: 3, step: 0.05 });
  p = section(n, 'Rádio');
  const songs = a.playlist ?? x.base.playlist;
  songIndex = Math.max(0, Math.min(songs.length - 1, songIndex));
  const song = songs[songIndex];
  field(
    p,
    'Faixa',
    songIndex,
    (v) => {
      songIndex = +v;
      x.render();
    },
    { choices: songs.map((s, i) => [i, i + 1 + ' · ' + s.title]) },
  );
  if (song.synth) {
    // A song of the game is notes, not a file: play the piece its loop starts in.
    p.append(button('Ouvir trecho', () => {
      stopAudio();
      const context = new AudioContext(), session = (audition = { dispose: () => context.close() });
      const piece = Math.floor((song.loopStart * song.sampleRate) / song.chunks.step);
      synthesizeBuffer(context, { kind: 'piece', name: song.synth, piece }).then((buffer) => {
        if (session !== audition) return;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.start();
      }, x.errors);
    }));
  } else {
    const player = element('audio');
    player.controls = true;
    player.preload = 'none';
    player.src = '/' + (song.file.startsWith('assets/') ? song.file : 'assets/audio/music/' + song.file);
    p.append(player);
  }
  const change = (k, v) =>
    x.mutate((d) => {
      const s = (d.audio.playlist ??= structuredClone(songs));
      s[songIndex][k] = v;
    });
  field(p, 'Título', song.title, (v) => change('title', v));
  field(p, 'Início do loop (s)', song.loopStart, (v) => change('loopStart', v));
  field(p, 'Repetições', song.passes ?? 2, (v) => change('passes', v));
  const move = (dir) => {
    const next = songIndex + dir;
    if (next < 0 || next >= songs.length) return;
    x.mutate((d) => {
      const s = (d.audio.playlist ??= structuredClone(songs));
      [s[next], s[songIndex]] = [s[songIndex], s[next]];
      songIndex = next;
    });
  };
  p.append(
    button('↑ Antes', () => move(-1)),
    button('↓ Depois', () => move(1)),
  );
  p.append(
    button('＋ Importar música', async () => {
      try {
        const file = await x.importAsset('audio');
        if (!file) return;
        const probe = new Audio('/' + file.file);
        const duration = await new Promise((resolve, reject) => {
          probe.onloadedmetadata = () => resolve(probe.duration);
          probe.onerror = () => reject(Error('Áudio incompatível'));
        });
        x.mutate((d) => {
          const s = (d.audio.playlist ??= structuredClone(songs));
          s.push({
            id: file.id,
            file: file.file,
            title: file.name,
            jp: file.name,
            bpm: 150,
            duration,
            loopStart: 0,
            passes: 1,
          });
          songIndex = s.length - 1;
        });
      } catch (e) {
        x.errors(e);
      }
    }),
  );
  p = section(n, 'Ambientes por trecho');
  (a.zones ?? []).forEach((zone, i) => {
    if (zone.track !== x.track.id) return;
    hint(
      p,
      x.doc.assets[Object.keys(x.doc.assets).find((k) => x.doc.assets[k].file === zone.file)]?.name ??
        zone.file,
    );
    for (const [k, label] of [
      ['start', 'Início (m)'],
      ['end', 'Fim (m)'],
      ['volume', 'Volume'],
    ])
      field(p, label, zone[k], (v) => x.mutate((d) => (d.audio.zones[i][k] = v)));
    p.append(button('Remover ambiente', () => x.mutate((d) => d.audio.zones.splice(i, 1))));
  });
  p.append(
    button('＋ Importar loop ambiente', async () => {
      try {
        const f = await x.importAsset('audio');
        if (f)
          x.mutate((d) =>
            (d.audio.zones ??= []).push({
              track: x.track.id,
              start: x.distance,
              end: Math.min(x.track.length, x.distance + 300),
              file: f.file,
              volume: 0.5,
            }),
          );
      } catch (e) {
        x.errors(e);
      }
    }),
  );
}
export function renderInspector(node, context) {
  ({ car: vehicle, objects, track, camera, environment, traffic, effects, audio })[context.mode](
    node,
    context,
  );
}
