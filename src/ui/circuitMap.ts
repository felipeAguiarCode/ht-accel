import type { CircuitConfig } from '../circuits';
import { createFlatSample } from '../track';

// Both layers use this viewport. The canvas holds the relief, the SVG holds the road and its direction marker.
export const MAP_WIDTH = 920;
export const MAP_HEIGHT = 440;
type Point = { x: number; y: number };
const xy = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

function projectRoute(circuit: CircuitConfig) {
  const length = circuit.lapLength ?? circuit.profile.length;
  const count = Math.min(1100, Math.max(100, Math.ceil(length / (circuit.lapLength ? 5 : 20))));
  const track = circuit.track();
  const sample = createFlatSample();
  const world = Array.from({ length: count + 1 }, (_, i) => {
    track.sampleInto(i * length / count, sample);
    return { x: sample.x, y: sample.z, elevation: sample.y };
  });
  // Lay the long axis of the road across the table, including circuits that run diagonally in world space.
  const cx = world.reduce((sum, p) => sum + p.x, 0) / world.length;
  const cy = world.reduce((sum, p) => sum + p.y, 0) / world.length;
  let xx = 0, yy = 0, cross = 0;
  for (const p of world) {
    const x = p.x - cx, y = p.y - cy;
    xx += x * x; yy += y * y; cross += x * y;
  }
  const angle = .5 * Math.atan2(2 * cross, xx - yy);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const last = world[count], first = world[0];
  const sign = !circuit.lapLength && (last.x - first.x) * cos + (last.y - first.y) * sin < 0 ? -1 : 1;
  const projected = world.map(p => {
    const u = sign * ((p.x - cx) * cos + (p.y - cy) * sin);
    const v = sign * ((p.x - cx) * sin - (p.y - cy) * cos);
    return { x: u + .22 * v, y: .7 * v - .19 * u };
  });
  const xs = projected.map(p => p.x), ys = projected.map(p => p.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const scale = Math.min((MAP_WIDTH - 216) / Math.max(1, right - left), (MAP_HEIGHT - 148) / Math.max(1, bottom - top));
  const points = projected.map(p => ({
    x: MAP_WIDTH / 2 + (p.x - (left + right) / 2) * scale,
    y: MAP_HEIGHT / 2 + (p.y - (top + bottom) / 2) * scale,
  }));
  return { points, elevations: world.map(p => p.elevation), length };
}

function tag(ctx: CanvasRenderingContext2D, point: Point, text: string, above: boolean) {
  ctx.font = 'bold 14px Arial, sans-serif';
  const width = Math.ceil(ctx.measureText(text).width) + 18;
  const x = Math.max(4, Math.min(MAP_WIDTH - width - 4, point.x - width / 2));
  const y = point.y + (above ? -43 : 20);
  ctx.strokeStyle = '#253037'; ctx.lineWidth = 2; ctx.beginPath();
  ctx.moveTo(point.x, point.y); ctx.lineTo(point.x, above ? y + 22 : y); ctx.stroke();
  ctx.fillStyle = '#253037'; ctx.fillRect(x, y, width, 22);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(text, x + width / 2, y + 16);
}

function roadStroke(ctx: CanvasRenderingContext2D, path: Path2D, color: string, width: number) {
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(path);
}

function elevationPlot(elevations: number[]) {
  const min = Math.min(...elevations), span = Math.max(15, Math.max(...elevations) - min);
  const stride = Math.ceil(elevations.length / 140);
  return elevations.map((value, i) => i % stride && i !== elevations.length - 1 ? '' :
    `${i === 0 ? 'M' : 'L'}${(i * 240 / (elevations.length - 1)).toFixed(1)} ${(26 - (value - min) * 22 / span).toFixed(1)}`).join('');
}

export function drawCircuitMap(circuit: CircuitConfig, canvas: HTMLCanvasElement, overlay?: SVGSVGElement, elevation?: SVGPathElement, checkpoints = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
  const { points, elevations, length } = projectRoute(circuit);
  elevation?.setAttribute('d', elevationPlot(elevations));
  const route = points.map((p, i) => (i === 0 ? 'M' : 'L') + xy(p)).join('');
  const line = new Path2D(route);
  roadStroke(ctx, line, '#061626', 16);
  roadStroke(ctx, line, '#73d9ff', 11);
  roadStroke(ctx, line, '#ffbc42', 6);
  for (const stage of checkpoints ? circuit.stages.slice(1) : []) {
    const p = points[Math.round(stage.start / length * (points.length - 1))];
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffdb79'; ctx.fill(); ctx.strokeStyle = '#353e42'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  tag(ctx, points[0], circuit.lapLength ? 'START / FINISH' : 'START', false);
  if (!circuit.lapLength) tag(ctx, points[points.length - 1], 'GOAL', true);
  if (!overlay) return;
  // Restart at the new start line even when the existing SVG document has been open for several seconds.
  overlay.innerHTML = `<defs><path id="cab-selected-route" d="${route}" pathLength="1"/>
      <g id="cab-map-pointer"><path d="M16 0 -11 10 -6 0 -11 -10Z" fill="#fbfcf8" stroke="#20282e" stroke-width="5" stroke-linejoin="round"/>
      <path d="M11 0 -7 6 -3 0 -7 -6Z" fill="#ffb72c"/></g></defs>
    <use class="cab-route-wake" href="#cab-selected-route" fill="none" stroke="#ffac32" stroke-width="4" stroke-linecap="round" stroke-dasharray=".035 1.1">
      <animate attributeName="stroke-dashoffset" from=".035" to="-.965" dur="8s" repeatCount="indefinite"/></use>
    <g class="cab-route-runner"><animateMotion dur="8s" repeatCount="indefinite" rotate="auto"><mpath href="#cab-selected-route"/></animateMotion>
      <use href="#cab-map-pointer"/></g><use class="cab-route-still" href="#cab-map-pointer"/>`;
  overlay.setCurrentTime(0);
  const guide = overlay.querySelector<SVGPathElement>('#cab-selected-route')!;
  const start = guide.getPointAtLength(0), ahead = guide.getPointAtLength(2);
  const heading = Math.atan2(ahead.y - start.y, ahead.x - start.x) * 180 / Math.PI;
  overlay.querySelector('.cab-route-still')!.setAttribute('transform', `translate(${xy(start)}) rotate(${heading})`);
}
