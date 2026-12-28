import { createCameraWorkspace } from './camera-workspace.js';
import { lampIds, lampPoints, positionLamp } from './garage-lights.js';
import { createViewer } from './viewer.js';
import { drawMap, mapGeometry } from './track-map.js';
import { renderInspector, stopAudio } from './inspector.js';
import { $, element, button, dialog, field, hint } from './forms.js';
import { inspectRace } from './test-drive.js';
import { cameraTestCatalog } from './test-camera.ts';
import { icon, setupShell, selectPanel, readouts, telemetry } from './workbench.js';

const modes = {
  car: 'Veículos',
  objects: 'Objetos',
  track: 'Pistas',
  camera: 'Câmeras',
  environment: 'Ambiente',
  traffic: 'Tráfego',
  effects: 'Efeitos visuais',
  audio: 'Áudio',
};
const state = await fetch('/api/state').then((r) => r.json()),
  base = state.base;
let saved = state.catalog,
  revision = state.draft?.revision ?? state.revision,
  draftVersion = state.draft?.draftVersion;
let doc = structuredClone(state.draft?.catalog ?? saved),
  past = [],
  future = [],
  lastSaved = JSON.stringify(state.draft?.catalog ?? saved);
let mode = 'car',
  view = 'garage',
  query = '',
  marker = '',
  selectedProp = null,
  seg = 0,
  event = 'race',
  cameraScenario = 'race',
  scope = 'global',
  anim = 'parado',
  simLights = false,
  simBrake = false;
let carId = base.cars[0].id,
  trackId = base.tracks[0].id,
  objectId = base.objects[0].id,
  camId = 'wangan',
  course = 'expert',
  distance = 0;
let seed = 73451,
  gear = 'auto',
  quality = 'ultra',
  garageInfo = '',
  picked = null,
  transition = 0;
let viewer,
  pendingRace = 0,
  raceReady = false,
  garageAngle = 'perspective',
  metricFloor = false,
  returnView = 'garage';
const status = (msg, error = false) => {
  const n = $('#status');
  n.textContent = msg;
  n.classList.toggle('error', error);
};
const errors = (e) => status(e.message ?? String(e), true);
async function api(path, data) {
  const res = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Midnight-Studio': '1' },
    body: JSON.stringify(data),
  });
  const out = await res.json();
  if (!res.ok) throw Error(out.error);
  return out;
}
function mutate(fn) {
  const prev = JSON.stringify(doc);
  fn(doc);
  if (prev === JSON.stringify(doc)) return;
  past.push(prev);
  if (past.length > 80) past.shift();
  future = [];
  render();
  status('Alterações em rascunho');
}
function history(back) {
  const from = back ? past : future,
    to = back ? future : past;
  if (!from.length) return;
  to.push(JSON.stringify(doc));
  doc = JSON.parse(from.pop());
  ensureSelections();
  render();
  status('Rascunho atualizado');
}
function ensureSelections() {
  if (!allCars().some((x) => x.id === carId)) carId = base.cars[0].id;
  if (!allTracks().some((x) => x.id === trackId)) trackId = base.tracks[0].id;
  if (!allObjects().some((x) => x.id === objectId)) objectId = base.objects[0].id;
}
const allCars = () =>
  [...new Set([...base.cars.map((x) => x.id), ...Object.keys(doc.cars)])].map((id) => {
    const edit = doc.cars[id] ?? {},
      donor = base.cars.find((c) => c.id === (edit.base ?? id));
    return {
      ...donor,
      ...edit.props,
      id,
      limits: edit.limits ?? donor.limits,
      front: edit.front ?? donor.front,
      rear: edit.rear ?? donor.rear,
    };
  });
const allTracks = () =>
  [...new Set([...base.tracks.map((x) => x.id), ...Object.keys(doc.tracks)])].map((id) => {
    const edit = doc.tracks[id] ?? {},
      donor = base.tracks.find((c) => c.id === (edit.base ?? id));
    return { ...donor, ...edit, id };
  });
const allObjects = () => [
  ...base.objects.filter(x => !doc.assets[x.id]?.file.endsWith('.glb')),
  ...Object.entries(doc.assets)
    .filter(([, a]) => a.file.endsWith('.glb'))
    .map(([id, a]) => ({ ...a, id })),
];
const car = () => allCars().find((c) => c.id === carId),
  track = () => allTracks().find((c) => c.id === trackId);
const rawTrack = () => base.tracks.find((c) => c.id === (doc.tracks[trackId]?.base ?? trackId));
const editCar = (c) => (c.cars[carId] ??= { base: carId }),
  editTrack = (c) => (c.tracks[trackId] ??= { base: trackId });
const putCar = (key, v) =>
  mutate((c) => {
    editCar(c)[key] = v;
  });
const putTrack = (key, v) =>
  mutate((c) => {
    editTrack(c)[key] = v;
  });
const selProp = () => doc.tracks[trackId]?.props?.find((p) => p.id === selectedProp) ?? picked;
function propValue(key, v) {
  const item = selProp();
  if (!item) return;
  mutate((c) => {
    const t = editTrack(c),
      props = (t.props ??= []);
    const at = props.findIndex((p) => p.id === item.id);
    const value = { ...item, [key]: v };
    if (at < 0) props.push(value);
    else props[at] = value;
  });
}
function pickProp(item) {
  if (!item) return;
  selectedProp = item.id;
  picked = item;
  mode = 'track';
  render();
  status('Ocorrência selecionada');
}
const choices = (items) => items.map((i) => [i.id, i.name ?? i.label ?? i.id]);
function drawFields() {
  const node = $('#fields'),
    scroll = node.scrollTop;
  node.replaceChildren();
  renderInspector(node, {
    mode,
    base,
    doc,
    car: car(),
    track: track(),
    raw: rawTrack(),
    camId,
    course,
    objectId,
    marker,
    simLights,
    simBrake,
    changePoint,
    toggleLights,
    setBrake(value) {
      simBrake = value;
      render();
    },
    lampPositions: pointsFor(car()),
    previewLight(key, value) {
      const c = car(),
        edit = doc.cars[c.id] ?? {};
      viewer.lighting(
        c,
        { ...edit, lighting: { ...edit.lighting, [key]: value } },
        pointsFor(c),
        marker,
        simLights,
        simBrake,
      );
    },
    event,
    scope,
    seg,
    distance,
    selectedProp: selProp(),
    viewer,
    objects: allObjects(),
    tracks: allTracks(),
    cars: allCars(),
    mutate,
    editCar,
    editTrack,
    putCar,
    putTrack,
    propValue,
    pickProp,
    dialog,
    errors,
    render,
    importAsset,
    setMarker(v) {
      marker = v;
      if (v) showGarage();
      render();
    },
    setSeg(v) {
      seg = v;
      render();
    },
    setEvent(v) {
      event = v;
      if (v === 'race' || v === 'drift') cameraScenario = v;
      render();
    },
    setScope(v) {
      scope = v;
      render();
    },
    setDistance(v) {
      distance = v;
      render();
    },
    useCamera() {
      scope = 'car';
      switchMode('camera');
    },
    objectToTrack() {
      const o = allObjects().find((x) => x.id === objectId);
      const p = {
        id: 'prop-' + crypto.randomUUID(),
        model: o.id,
        distance,
        lateral: -(track().width / 2 + 4),
        height: 0,
        angle: 0,
        scale: 3,
      };
      selectedProp = p.id;
      picked = null;
      mode = 'track';
      view = 'map';
      mutate((c) => (editTrack(c).props ??= []).push(p));
    },
    previewFrame(index) {
      cameraWork.showKey(index);
    },
    captureFrame() {
      const f = cameraWork.frame();
      if (f) recordCameraFrame(structuredClone(f));
    },
    showObject(id) {
      objectId = id;
      switchMode('objects');
    },
    selectProp(id) {
      selectedProp = id;
      picked = null;
      render();
    },
    notify: status,
  });
  node.scrollTop = scroll;
}
async function importAsset(kind) {
  const data = await dialog(
    'Importar ' + (kind === 'glb' ? 'modelo 3D' : 'áudio'),
    (parent) => {
      const p = {};
      field(parent, 'Arquivo', '', (v) => (p.file = v), {
        type: 'file',
        accept: kind === 'glb' ? '.glb' : '.wav,.ogg,.mp3',
      });
      for (const [k, label] of [
        ['name', 'Nome'],
        ['author', 'Autor'],
        ['license', 'Licença'],
        ['source', 'Origem'],
      ])
        field(parent, label, '', (v) => (p[k] = v));
      return () => p;
    },
    'Importar',
  );
  if (!data) return;
  if (!data.file || ['name', 'author', 'license', 'source'].some((k) => !data[k]?.trim()))
    throw Error('Preencha os créditos e escolha um arquivo.');
  const ext = data.file.name.split('.').at(-1).toLowerCase();
  status('Importando ' + data.name + '…');
  const r = await fetch('/api/import?ext=' + ext, {
    method: 'POST',
    headers: { 'X-Midnight-Studio': '1' },
    body: data.file,
  });
  const imported = await r.json();
  if (!r.ok) throw Error(imported.error);
  mutate((c) => {
    c.assets[imported.id] = {
      file: imported.file,
      name: data.name,
      author: data.author,
      license: data.license,
      source: data.source,
    };
  });
  if (kind === 'glb') {
    objectId = imported.id;
    render();
  }
  return { ...imported, name: data.name };
}
async function duplicate() {
  const vehicle = mode === 'car',
    original = vehicle ? car() : track();
  const data = await dialog(
    'Duplicar ' + (vehicle ? 'veículo' : 'pista'),
    (n) => {
      const value = { id: original.id + '-custom', name: original.name + ' Custom' };
      field(n, 'Identificador', value.id, (v) => (value.id = v));
      field(n, 'Nome', value.name, (v) => (value.name = v));
      return () => value;
    },
    'Criar cópia',
  );
  if (!data) return;
  if (
    !/^[a-z][a-z0-9_-]{0,75}$/.test(data.id) ||
    (vehicle ? allCars() : allTracks()).some((x) => x.id === data.id)
  )
    throw Error('Use um identificador único em minúsculas.');
  mutate((c) => {
    if (vehicle) {
      const copy = structuredClone(c.cars[carId] ?? { base: carId });
      copy.props = { ...copy.props, name: data.name, short: data.name };
      c.cars[data.id] = copy;
      carId = data.id;
    } else {
      c.tracks[data.id] = { ...structuredClone(c.tracks[trackId] ?? { base: trackId }), name: data.name };
      if (c.environment[trackId]) c.environment[data.id] = structuredClone(c.environment[trackId]);
      trackId = data.id;
    }
  });
}
function selectTrack(id) {
  trackId = id;
}
function initialView(id) {
  return id === 'camera' ? 'camera' : ['track', 'traffic', 'environment'].includes(id) ? 'map' : 'garage';
}
function switchMode(id) {
  pendingRace++;
  stopAudio();
  race.stop();
  if (mode === 'camera') cameraWork.stop();
  mode = id;
  query = '';
  $('#search').value = '';
  marker = '';
  simLights = simBrake = false;
  anim = 'parado';
  viewer.animate(anim);
  view = initialView(id);
  selectPanel('workspace');
  render();
}
function library() {
  const items =
    mode === 'objects'
      ? allObjects()
      : ['track', 'environment'].includes(mode)
        ? allTracks()
        : mode === 'camera'
          ? base.cameras
          : mode === 'traffic'
            ? base.courses.map((x) => ({ ...x, name: x.id }))
            : mode === 'effects'
              ? [{ id: 'effects', name: 'Efeitos de corrida' }]
              : allCars();
  const selected =
    mode === 'objects'
      ? objectId
      : ['track', 'environment'].includes(mode)
        ? trackId
        : mode === 'camera'
          ? camId
          : mode === 'traffic'
            ? course
            : mode === 'effects'
              ? 'effects'
              : carId;
  $('#listTitle').textContent =
    mode === 'camera'
      ? 'Presets'
      : mode === 'traffic'
        ? 'Dificuldades'
        : mode === 'audio'
          ? 'Veículos'
          : modes[mode];
  const filtered = items.filter((i) =>
    [i.name, i.brand, i.id, i.label].join(' ').toLowerCase().includes(query),
  );
  $('#count').textContent = query ? filtered.length + '/' + items.length : items.length;
  const list = $('#list');
  list.replaceChildren();
  if (!filtered.length) list.append(element('p', 'Nenhum item encontrado.', 'emptyList'));
  for (const item of filtered) {
    const n = button(
      item.name ?? item.label,
      () => {
        if (mode === 'objects') objectId = item.id;
        else if (['track', 'environment'].includes(mode)) {
          selectTrack(item.id);
          distance = 0;
          seg = 0;
          selectedProp = null;
          picked = null;
        } else if (mode === 'camera') camId = item.id;
        else if (mode === 'traffic') course = item.id;
        else if (mode !== 'effects') {
          carId = item.id;
          marker = '';
        }
        if (view === 'race') leaveRace(false);
        selectPanel('workspace');
        render();
      },
      selected === item.id ? 'active' : '',
    );
    n.setAttribute('aria-pressed', String(selected === item.id));
    if (item.brand) n.append(element('span', item.brand + ' · ' + item.powerPs + ' cv', 'listSub'));
    if (mode === 'track' || mode === 'environment') {
      const img = element('img');
      img.alt = '';
      img.loading = 'lazy';
      img.src = '/assets/ui/circuits/' + (doc.tracks[item.id]?.base ?? item.id) + '.webp';
      n.prepend(img);
      n.classList.add('trackItem');
      n.append(
        element(
          'span',
          (item.length / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km',
          'listSub',
        ),
      );
    }
    list.append(n);
  }
  const actions = $('#libraryActions');
  actions.replaceChildren();
  if (mode === 'car' || mode === 'track')
    actions.append(
      button('＋ Duplicar ' + (mode === 'car' ? 'veículo' : 'pista'), () => duplicate().catch(errors)),
    );
  if (mode === 'objects') actions.append(button('↑ Importar GLB', () => importAsset('glb').catch(errors)));
}
function showGarage() {
  if (view === 'race') leaveRace(false);
  view = 'garage';
}
function pointsFor(c) {
  return lampPoints(c, doc.cars[c.id], viewer.measuredRear(c.modelPath));
}
function toggleLights() {
  if (!simLights) showGarage();
  simLights = !simLights;
  if (!simLights) simBrake = false;
  render();
}
function changePoint(id, pos) {
  if (lampIds.includes(id)) mutate((d) => positionLamp(editCar(d), id, pos));
  else if (id)
    mutate((c) => {
      (editCar(c).wheels ??= {})[id] = pos;
    });
}
function mapChange(key, index, value, height) {
  const t = track(),
    segments = structuredClone(t.segments ?? []);
  if (key === 'checkpoint') {
    const cp = [...t.checkpoints];
    cp[index] = Math.max((cp[index - 1] ?? 0) + 1, Math.min((cp[index + 1] ?? t.length) - 1, value));
    putTrack('checkpoints', cp);
  } else if (['start', 'end', 'grade'].includes(key) && segments[index]) {
    const s = segments[index];
    if (key === 'start') s.start = Math.max(segments[index - 1]?.end ?? 0, Math.min(s.end - 1, value));
    if (key === 'end')
      s.end = Math.max(s.start + 1, Math.min(segments[index + 1]?.start ?? t.length, value));
    if (key === 'grade') {
      const startY = mapGeometry(rawTrack(), doc.tracks[trackId] ?? {}).track.elevation(s.start);
      s.grade = Math.max(-35, Math.min(35, ((height - startY) / (s.end - s.start)) * 100));
    }
    putTrack('segments', segments);
  } else {
    distance = value;
    render();
  }
}
function render() {
  const token = ++transition,
    c = car(),
    t = track(),
    asset = allObjects().find((o) => o.id === objectId);
  document.body.dataset.module = mode;
  for (const n of $('#editors').children) {
    n.classList.toggle('active', n.dataset.id === mode);
    n.setAttribute('aria-pressed', String(n.dataset.id === mode));
  }
  const testing = view === 'race';
  $('#driveTest').disabled = false;
  $('#driveLabel').textContent = testing
    ? 'Voltar à edição'
    : mode === 'camera'
      ? 'Testar câmera no jogo'
      : 'Testar no jogo';
  $('#fields').inert = testing && mode === 'camera';
  if (!testing) selectionData(c, t, asset);
  else if (!raceReady)
    readouts([
      ['Velocidade', '—', 'km/h'],
      ['Motor', '—', 'rpm'],
      ['Marcha', '—'],
      ['Ângulo de drift', '—', '°'],
    ]);
  $('#context').textContent = [
    modes[mode],
    mode === 'car' || mode === 'audio' ? c.brand : mode === 'objects' ? 'Biblioteca 3D' : null,
  ]
    .filter(Boolean)
    .join(' / ');
  $('#title').textContent =
    mode === 'objects'
      ? asset?.name
      : mode === 'camera'
        ? base.cameras.find((x) => x.id === camId).label
        : mode === 'effects'
          ? 'Efeitos de corrida'
          : mode === 'traffic'
            ? 'Tráfego · ' + course
            : ['track', 'environment'].includes(mode)
              ? t.name
              : c.name;
  $('#quality').textContent =
    view === 'race'
      ? 'TESTE / ' + quality.toUpperCase()
      : view === 'map'
        ? 'PLANTA E ELEVAÇÃO'
        : view === 'camera'
          ? 'CÂMERA EM PISTA'
          : 'GARAGEM 3D';
  $('#undo').disabled = !past.length;
  $('#redo').disabled = !future.length;
  $('#apply').disabled = JSON.stringify(doc) === JSON.stringify(saved);
  library();
  drawFields();
  $('#viewport').hidden = view !== 'garage';
  viewer.enable(view === 'garage');
  $('#motionGuide').hidden = mode !== 'car' || view !== 'garage' || anim === 'parado';
  $('#map').hidden = view !== 'map';
  $('#race').hidden = view !== 'race';
  if (view === 'garage' && asset) {
    const obj = mode === 'objects';
    viewer.metricFloor(metricFloor || obj);
    viewer
      .load(
        obj ? asset.file : c.modelPath,
        obj ? 4 : c.length,
        obj,
        obj ? undefined : doc.cars[carId]?.wheelNodes,
        obj ? undefined : base.cars.find((b) => b.id === (doc.cars[c.id]?.base ?? c.id)).rear,
        obj && asset.procedural ? asset.id : undefined,
      )
      .then(() => {
        if (token !== transition) return;
        if (!obj) {
          viewer.wheels(doc.cars[carId]?.wheels);
          viewer.paint(c, doc.cars[carId]?.base ?? c.id, doc.cars[carId]?.props?.color);
        }
        const points = pointsFor(c);
        if (mode === 'car') viewer.lighting(c, doc.cars[c.id] ?? {}, points, marker, simLights, simBrake);
        else viewer.hideLights();
        const p = points[marker] ?? doc.cars[c.id]?.wheels?.[marker] ?? viewer.origins[marker];
        viewer.point(mode === 'car' ? marker : '', p);
        $('#viewMessage').textContent = garageInfo;
      })
      .catch((e) => {
        if (token === transition) $('#viewMessage').textContent = 'Modelo: ' + e.message;
      });
  } else if (view === 'map') {
    drawMap($('#map'), rawTrack(), doc.tracks[trackId] ?? {}, distance, seg, mapChange);
    $('#viewMessage').textContent = Math.round(distance) + ' m · ' + t.name;
  }
  controls();
}
function selectionData(c, t, asset) {
  let rows;
  if (mode === 'camera') {
    const lens = cameraContext().props;
    rows = [
      ['Campo de visão', lens.fovMin + '–' + lens.fovMax, '°'],
      ['Distância', lens.distance, 'm'],
      ['Altura', lens.height, 'm'],
    ];
  } else if (mode === 'track' || mode === 'environment')
    rows = [
      ['Extensão', t.length / 1000, 'km'],
      ['Largura', t.width, 'm'],
      ['Etapas', t.stages.length],
    ];
  else if (mode === 'traffic') {
    const flow = { ...base.courses.find((c) => c.id === course).traffic, ...doc.traffic.courses?.[course] };
    rows = [
      ['Veículos', flow.count],
      ['Espaçamento', flow.spacing, 'm'],
      ['Contramão', flow.oncomingShare * 100, '%'],
    ];
  } else if (mode === 'effects')
    rows = [
      ['Bloom', doc.effects.bloom ?? 1, '×'],
      ['Fumaça', doc.effects.smoke ?? 1, '×'],
      ['Faíscas', doc.effects.sparks ?? 1, '×'],
    ];
  else if (mode === 'objects')
    rows = [
      ['Formato', asset?.procedural ? 'Procedural' : 'GLB'],
      ['LODs', asset?.procedural ? 2 : (asset?.lods?.length ?? 0)],
      ['Pistas de origem', asset?.usage?.length ?? 0],
    ];
  else if (mode === 'audio')
    rows = [
      ['Corte do motor', c.redline, 'rpm'],
      ['Ganho do motor', doc.audio.profiles?.[c.id]?.gain ?? 1, '×'],
      ['Rádio', (doc.audio.playlist ?? base.playlist).length, 'faixas'],
    ];
  else
    rows = [
      ['Potência', c.powerPs, 'cv'],
      ['Velocidade máxima', c.limits.at(-1), 'km/h'],
      ['Corte do motor', c.redline, 'rpm'],
      ['Câmbio', c.limits.length, 'marchas'],
    ];
  readouts(rows);
}
function cameraContext() {
  const preset = base.cameras.find((c) => c.id === camId),
    key = scope === 'car' ? camId + '/' + carId : camId;
  const global = doc.cameras[camId] ?? {},
    item = doc.cameras[key] ?? {};
  return {
    id: camId,
    index: base.cameras.indexOf(preset),
    key,
    scope,
    car: carId,
    track: trackId,
    distance,
    scenario: cameraScenario,
    event,
    eventLabel: $('#cameraTimeline select')?.selectedOptions[0]?.textContent ?? event,
    props: { ...preset, ...global.props, ...item.props },
    mount: item.mount ?? global.mount,
    frames: item.clips?.[event] ?? global.clips?.[event] ?? [],
    assetsKey: JSON.stringify([
      doc.tracks[trackId],
      doc.cars[carId],
      doc.environment[trackId],
      doc.effects,
      doc.assets,
    ]),
  };
}
function recordCameraFrame(pose) {
  const { key, frames } = cameraContext();
  const time = (frames.at(-1)?.time ?? -1) + 1;
  if (time > 600 || frames.length >= 200) {
    errors(Error('A animação atingiu o limite de duração ou de quadros.'));
    return;
  }
  mutate((d) => {
    ((d.cameras[key] ??= {}).clips ??= {})[event] = [...frames, { ...pose, time }];
  });
}
function controls() {
  if (view === 'race') {
    const work = $('#workControls'),
      bar = $('#viewTools');
    work.replaceChildren();
    bar.replaceChildren();
    const impact = button('Simular batida', () => race.simulateCrash());
    impact.disabled = !raceReady;
    impact.id = 'testImpact';
    if (mode === 'camera' || mode === 'effects') bar.append(impact);
    work.append(
      element(
        'span',
        car().name + '  /  ' + track().name + '  /  ' + base.cameras.find((c) => c.id === camId).label,
        'testContext',
      ),
    );
    return;
  }
  if (mode === 'camera' && view === 'camera') {
    const work = $('#workControls');
    work.replaceChildren();
    field(
      work,
      'Pista',
      trackId,
      (v) => {
        selectTrack(v);
        distance = 0;
        render();
      },
      { choices: choices(allTracks()) },
    );
    field(
      work,
      'Carro',
      carId,
      (v) => {
        carId = v;
        render();
      },
      { choices: choices(allCars()) },
    );
    field(
      work,
      'Metro',
      distance,
      (v) => {
        distance = v;
        render();
      },
      { min: 0, max: track().length - 1 },
    );
    work.append(button('Opções de teste', testOptions));
    cameraWork.sync(cameraContext());
    return;
  }
  const bar = $('#viewTools');
  bar.replaceChildren();
  for (const [key, label] of [
    ['garage', 'Garagem 3D'],
    ['map', 'Mapa'],
    ['inspect', 'Inspecionar trecho'],
  ]) {
    bar.append(
      button(
        label,
        () => {
          if (key === 'inspect') {
            run(key).catch(errors);
            return;
          }
          race.stop();
          view = key;
          render();
        },
        key === view ? 'active' : '',
      ),
    );
  }
  if (view === 'garage') {
    if (mode === 'car')
      bar.append(
        button('Editar luzes', () => {
          if (!lampIds.includes(marker)) marker = 'front';
          render();
          if (document.body.classList.contains('focused')) $('#focusMonitor').click();
          if (matchMedia('(max-width:870px)').matches) selectPanel('inspector');
          const panel = $('#lightInspector');
          panel.open = true;
          panel.scrollIntoView({ block: 'nearest' });
        }),
      );
    const angles = element('select');
    angles.setAttribute('aria-label', 'Vista do modelo');
    for (const [id, name] of [
      ['perspective', 'Perspectiva'],
      ['front', 'Frente'],
      ['side', 'Perfil'],
      ['rear', 'Traseira'],
    ]) {
      const option = element('option', name);
      option.value = id;
      angles.append(option);
    }
    if (mode !== 'objects') {
      const toggle = button(
        'Grade métrica',
        () => {
          metricFloor = !metricFloor;
          viewer.metricFloor(metricFloor);
          controls();
        },
        metricFloor ? 'active' : '',
      );
      toggle.setAttribute('aria-pressed', String(metricFloor));
      bar.append(toggle);
    }
    angles.value = garageAngle;
    angles.onchange = () => {
      garageAngle = angles.value;
      viewer.reset(garageAngle);
    };
    bar.append(
      angles,
      button('Enquadrar', () => viewer.reset(garageAngle)),
    );
  }
  const w = $('#workControls');
  w.replaceChildren();
  field(
    w,
    'Pista',
    trackId,
    (v) => {
      selectTrack(v);
      distance = 0;
      picked = null;
      selectedProp = null;
      render();
    },
    { choices: choices(allTracks()) },
  );
  field(
    w,
    'Carro',
    carId,
    (v) => {
      carId = v;
      marker = '';
      render();
    },
    { choices: choices(allCars()) },
  );
  field(
    w,
    'Metro',
    distance,
    (v) => {
      distance = Math.max(0, Math.min(track().length, v));
      render();
    },
    { min: 0, max: track().length },
  );
  if (mode === 'car' && view === 'garage')
    field(
      w,
      'Animação',
      anim,
      (v) => {
        anim = v;
        viewer.animate(v);
        $('#motionGuide').hidden = v === 'parado';
      },
      {
        choices: [
          'parado',
          'rodas',
          'esterço',
          'freio',
          'drift',
          ...viewer.clips.map((name) => ['clip:' + name, name]),
        ],
      },
    );
  else field(w, 'Semente', seed, (v) => (seed = v), { min: 1, max: 4294967295 });
  w.append(button('Opções de teste', testOptions));
}
async function testOptions() {
  const data = await dialog('Opções da corrida', (n) => {
    const v = { course, seed, quality, gear };
    field(n, 'Dificuldade', course, (x) => (v.course = x), { choices: base.courses.map((c) => c.id) });
    field(n, 'Semente', seed, (x) => (v.seed = x));
    field(n, 'Câmbio', gear, (x) => (v.gear = x), {
      choices: [
        ['auto', 'AT'],
        ['manual', 'MT'],
      ],
    });
    return () => v;
  });
  if (data) {
    ({ course, seed, quality, gear } = data);
    render();
  }
}
async function run(kind) {
  stopAudio();
  race.stop();
  const token = ++pendingRace;
  const cameraTest = mode === 'camera';
  const catalog = cameraTest ? cameraTestCatalog(doc, camId, carId, scope, cameraWork.freeMount()) : doc;
  const options = {
    kind,
    track: track(),
    car: carId,
    cam: base.cameras.findIndex((c) => c.id === camId),
    course,
    seed,
    quality,
    gear,
    distance,
    bubble: mode === 'traffic',
  };
  raceReady = false;
  returnView = view;
  if (cameraTest) cameraWork.suspend(true);
  view = 'race';
  render();
  $('#viewMessage').textContent = 'Preparando corrida jogável…';
  try {
    const snapshot = await api('preview', { catalog, revision });
    if (token !== pendingRace) return;
    await race.start(snapshot.url, options);
    if (token !== pendingRace) return;
    raceReady = true;
    if ($('#testImpact')) $('#testImpact').disabled = false;
  } catch (e) {
    if (token !== pendingRace) return;
    leaveRace();
    throw e;
  }
}
function leaveRace(redraw = true) {
  ++pendingRace;
  race.stop();
  raceReady = false;
  view = returnView;
  if (mode === 'camera') cameraWork.suspend(false);
  if (redraw) render();
}
const cameraWork = createCameraWorkspace(
  async () => {
    const snapshot = await api('preview', { catalog: { ...doc, cameras: {} }, revision });
    return snapshot.url;
  },
  errors,
  render,
  (id) => {
    cameraScenario = id;
    event = id;
    render();
  },
  recordCameraFrame,
  (mount) => {
    const { key } = cameraContext();
    mutate((d) => {
      (d.cameras[key] ??= {}).mount = mount;
    });
  },
);
const race = inspectRace(
  pickProp,
  errors,
  (item) => {
    selectedProp = item.id;
    picked = item;
    mutate((c) => {
      const props = (editTrack(c).props ??= []);
      const index = props.findIndex((p) => p.id === item.id);
      if (index < 0) props.push(item);
      else props[index] = item;
    });
  },
  telemetry,
);
setupShell();
$('#driveTest').onclick = () => {
  if (view === 'race') leaveRace();
  else run('drive').catch(errors);
};
try {
  viewer = createViewer($('#viewport'), changePoint, (wheels, clips) => {
    viewer.reset(garageAngle);
    garageInfo =
      (mode === 'objects' ? 'Órbita · arraste para girar' : wheels.length + ' rodas articuladas') +
      (clips.length ? ' · ' + clips.length + ' animações' : '');
    if (anim.startsWith('clip:') && !clips.includes(anim.slice(5))) anim = 'parado';
    viewer.animate(anim);
    render();
  });
} catch (e) {
  status('Falha ao iniciar WebGL', true);
  throw e;
}
for (const [k, name] of Object.entries(modes)) {
  const n = button(name, () => switchMode(k));
  n.dataset.id = k;
  n.prepend(icon(k));
  n.title = name;
  $('#editors').append(n);
}
$('#search').oninput = (e) => {
  query = e.target.value.toLowerCase();
  library();
};
$('#undo').onclick = () => history(true);
$('#redo').onclick = () => history(false);
$('#save').onclick = async () => {
  try {
    const snapshot = JSON.stringify(doc);
    const r = await api('draft', { catalog: JSON.parse(snapshot), revision, draftVersion });
    draftVersion = r.draftVersion;
    lastSaved = snapshot;
    status('Rascunho salvo neste computador');
  } catch (e) {
    errors(e);
  }
};
$('#discard').onclick = async () => {
  if (
    !(await dialog(
      'Descartar o rascunho?',
      (n) => {
        hint(n, 'O Studio voltará à última revisão aplicada.');
        return () => true;
      },
      'Descartar',
    ))
  )
    return;
  try {
    const data = await api('discard', { draftVersion });
    doc = structuredClone(data.catalog);
    saved = data.catalog;
    revision = data.revision;
    lastSaved = JSON.stringify(doc);
    draftVersion = undefined;
    past = [];
    future = [];
    picked = null;
    ensureSelections();
    render();
    status('Revisão aplicada carregada');
  } catch (e) {
    errors(e);
  }
};
$('#apply').onclick = async () => {
  const changes = Object.keys(doc).filter((k) => JSON.stringify(doc[k]) !== JSON.stringify(saved[k]));
  if (
    !(await dialog(
      'Aplicar ao jogo',
      (n) => {
        for (const k of changes) {
          const ids = [...new Set([...Object.keys(doc[k]), ...Object.keys(saved[k] ?? {})])].filter(
            (id) => JSON.stringify(doc[k][id]) !== JSON.stringify(saved[k]?.[id]),
          );
          hint(
            n,
            {
              cars: 'Veículos',
              tracks: 'Pistas',
              assets: 'Biblioteca',
              environment: 'Ambiente',
              cameras: 'Câmeras',
              traffic: 'Tráfego',
              effects: 'Efeitos',
              audio: 'Áudio',
            }[k] +
              ' · ' +
              ids.join(', '),
          );
        }
        return () => true;
      },
      'Aplicar revisão',
    ))
  )
    return;
  try {
    const snapshot = structuredClone(doc);
    const result = await api('apply', { catalog: snapshot, revision, draftVersion });
    saved = snapshot;
    revision = result.revision;
    lastSaved = JSON.stringify(saved);
    draftVersion = undefined;
    render();
    status('Revisão aplicada ao jogo');
  } catch (e) {
    errors(e);
  }
};
window.addEventListener('beforeunload', (e) => {
  if (JSON.stringify(doc) !== lastSaved) {
    e.preventDefault();
    e.returnValue = '';
  }
});
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  if (e.key.toLowerCase() === 's') {
    e.preventDefault();
    $('#save').click();
  } else if (e.key.toLowerCase() === 'z' && !e.target.matches('input,textarea')) {
    e.preventDefault();
    history(!e.shiftKey);
  }
});
render();
status(state.draft ? 'Rascunho recuperado' : 'Revisão aplicada');
