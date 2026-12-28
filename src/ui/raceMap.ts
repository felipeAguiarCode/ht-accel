import { STAGES, type GameState } from '../game';
import { createFlatSample, ROSSO_TRACK } from '../track';

export interface MapRival { distance: number; lateral: number; color: string }

const ROUTE = '#c4ee77';
const EDGE = '#121b17';

/** A heading-up view of the actual road, projected onto the ground plane. */
export function drawRaceMap(ctx: CanvasRenderingContext2D, state: GameState, finish: number, rival?: MapRival): void {
  const { width, height } = ctx.canvas;
  const cx = width / 2, cy = height * .66;
  const reach = 330 + Math.min(state.speed, 320) * .75;
  const scale = (cy - 10) / reach;
  const start = Math.max(0, state.courseStart);
  const from = Math.max(start, state.distance - reach * .7);
  const to = Math.min(finish, state.distance + reach * 1.45);
  const carAt = Math.max(from, Math.min(state.distance, to));
  const sample = createFlatSample();
  const { x, z, heading } = ROSSO_TRACK.sampleInto(state.distance, sample);
  const sin = Math.sin(heading), cos = Math.cos(heading);
  const project = (distance: number, lateral = 0) => {
    ROSSO_TRACK.sampleInto(distance, sample);
    const dx = sample.x - x - Math.cos(sample.heading) * lateral;
    const dz = sample.z - z + Math.sin(sample.heading) * lateral;
    return [cx + (-dx * cos + dz * sin) * scale, cy - (dx * sin + dz * cos) * scale] as const;
  };

  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = ctx.lineJoin = 'round';
  function route(begin: number, end: number, color: string, lineWidth: number) {
    if (end <= begin) return;
    ctx.beginPath();
    ctx.moveTo(...project(begin));
    for (let distance = begin + 13; distance < end; distance += 13) ctx.lineTo(...project(distance));
    ctx.lineTo(...project(end));
    ctx.lineWidth = lineWidth + 4;
    ctx.strokeStyle = EDGE;
    ctx.stroke();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  route(from, carAt, '#aebcc9', 6);
  route(carAt, to, ROUTE, 7);

  function dot(distance: number, color: string, radius: number, lateral = 0) {
    const [px, py] = project(distance, lateral);
    if (px < 0 || px > width || py < 0 || py > height) return;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = EDGE;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (state.rules === 'challenge') {
    for (const stage of STAGES) {
      if (stage.end >= carAt && stage.end < finish && stage.end <= to) dot(stage.end, '#f1fff8', 4);
    }
  }
  if (finish >= from && finish <= to) dot(finish, '#ffb858', 6);
  if (rival && rival.distance >= from && rival.distance <= to) dot(rival.distance, rival.color, 5.5, rival.lateral);

  ctx.save();
  ctx.translate(cx + state.lateral * scale, cy);
  ctx.rotate(state.yawOffset);
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 9);
  ctx.lineTo(0, 5);
  ctx.lineTo(-9, 9);
  ctx.closePath();
  ctx.lineWidth = 5;
  ctx.strokeStyle = EDGE;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.restore();
}
