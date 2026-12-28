import { getCircuit } from '../../src/circuits.ts';
import { editedGeometry } from '../../src/content/roads.ts';
import { createFlatSample } from '../../src/track.ts';

const NS = 'http://www.w3.org/2000/svg';
function svgNode(name, attrs) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}
let cached;
export function mapGeometry(base, edit) {
  const key = JSON.stringify([base.id, edit.segments, edit.checkpoints]);
  if (cached?.key === key) return cached;
  const track = editedGeometry(getCircuit(base.id).track(), edit);
  const here = createFlatSample();
  function sample(track, d) {
    track.sampleInto(d, here);
    return [d, here.x, here.z, here.y];
  }
  const marks = new Set([
    0,
    base.length,
    ...(edit.checkpoints ?? base.checkpoints),
    ...(edit.segments ?? []).flatMap((s) => [s.start, s.end]),
  ]);
  for (let d = 0; d < base.length; d += 12) marks.add(d);
  const line = [...marks].sort((a, b) => a - b).map((d) => sample(track, d));
  cached = { key, track, line };
  return cached;
}

export function drawMap(host, base, edit, at, segmentIndex, onMove) {
  const svg = svgNode('svg', {
    viewBox: '0 0 640 430',
    role: 'img',
    'aria-label': 'Traçado e perfil de elevação',
  });
  host.replaceChildren(svg);
  const { line } = mapGeometry(base, edit);
  const xs = line.map((p) => p[1]),
    zs = line.map((p) => p[2]),
    ys = line.map((p) => p[3]);
  const minX = Math.min(...xs),
    maxX = Math.max(...xs),
    minZ = Math.min(...zs),
    maxZ = Math.max(...zs);
  const scale = Math.min(540 / Math.max(1, maxX - minX), 245 / Math.max(1, maxZ - minZ)),
    minY = Math.min(...ys),
    maxY = Math.max(...ys);
  const map = (p) => [320 + (p[1] - (maxX + minX) / 2) * scale, 160 - (p[2] - (maxZ + minZ) / 2) * scale];
  const profile = (p) => [
    40 + (p[0] / base.length) * 560,
    381 - ((p[3] - minY) / Math.max(15, maxY - minY)) * 54,
  ];
  const append = (tag, attrs) => svg.appendChild(svgNode(tag, attrs));
  for (const [projection, color, width] of [
    [map, '#202a33', 12],
    [map, '#b9eb77', 4],
    [profile, '#66d9ee', 2],
  ])
    append('polyline', {
      points: line.map((p) => projection(p).join(',')).join(' '),
      fill: 'none',
      stroke: color,
      'stroke-width': width,
      'stroke-linejoin': 'round',
    });
  const label = (s, x, y) => {
    append('text', { x, y }).textContent = s;
  };
  label('PLANTA', 20, 23);
  label('ELEVAÇÃO · ' + Math.round(minY) + '–' + Math.round(maxY) + ' m', 20, 315);
  label('0 m', 40, 411);
  label(Math.round(base.length / 1000) + ' km', 550, 411);
  const nearest = (m) => line.reduce((a, b) => (Math.abs(a[0] - m) < Math.abs(b[0] - m) ? a : b));
  function marker(m, color, key, index, pr = map) {
    const [x, y] = pr(nearest(m));
    const dot = append('circle', {
      cx: x,
      cy: y,
      r: key === 'distance' ? 5 : 6,
      fill: color,
      stroke: '#151e23',
      'stroke-width': 2,
    });
    dot.dataset.key = key;
    dot.dataset.index = index ?? 0;
    dot.dataset.projection = pr === map ? 'map' : 'profile';
    dot.appendChild(svgNode('title', {})).textContent =
      (key === 'checkpoint' ? 'Checkpoint' : key) + ' · ' + Math.round(m) + ' m';
  }
  (edit.checkpoints ?? base.checkpoints).forEach((m, i) => marker(m, '#f8cc73', 'checkpoint', i));
  if (edit.segments?.[segmentIndex]) {
    const s = edit.segments[segmentIndex];
    marker(s.start, '#ff9759', 'start', segmentIndex);
    marker(s.end, '#ff9759', 'end', segmentIndex);
    marker(s.end, '#ff9759', 'grade', segmentIndex, profile);
  }
  marker(at, '#ffffff', 'distance');
  let drag = null;
  const cursor = (e) => {
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
  };
  svg.onpointerdown = (e) => {
    const dot = e.target.closest('circle');
    drag = dot
      ? {
          key: dot.dataset.key,
          index: +dot.dataset.index,
          profile: dot.dataset.projection === 'profile',
          dot,
        }
      : { key: 'distance', profile: false };
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = (e) => {
    if (!drag?.dot) return;
    const p = cursor(e);
    drag.dot.setAttribute('cx', p.x);
    drag.dot.setAttribute('cy', p.y);
  };
  svg.onpointerup = (e) => {
    if (!drag) return;
    const p = cursor(e),
      item = drag;
    drag = null;
    const distance = item.profile
      ? Math.max(0, Math.min(base.length, ((p.x - 40) / 560) * base.length))
      : line.reduce(
          (best, v) => {
            const [x, y] = map(v),
              d = (x - p.x) ** 2 + (y - p.y) ** 2;
            return d < best.d ? { d, m: v[0] } : best;
          },
          { d: Infinity, m: 0 },
        ).m;
    onMove(
      item.key,
      item.index,
      Math.round(distance),
      minY + ((381 - p.y) / 54) * Math.max(15, maxY - minY),
    );
  };
}
