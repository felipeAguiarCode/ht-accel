/**
 * Loops (R427): turns of road stood on their edge, put into a course as extra distance. The course keeps its place in
 * the world: where a loop stands the distance goes round it while the base layout moves on by its short net step, and
 * the road comes out beside its own entry and eases back to the line of the course.
 *
 * Three views of the same distances:
 * - the driven track: what is drawn and where the cars are, with the way up of the road (`frameInto`) inside a loop;
 * - `flat`: the road unrolled, for the planar physics: a loop is a straight of its length;
 * - `ground`: what the terrain under a loop follows: the short step from its entry to its exit.
 */
import { createFlatSample, createTrack, type FlatSample, type Track } from './track';
import { jumpGap, type Jump } from './trackPieces';

export interface LoopPlan {
  /** Where its entry is, in distance along the base layout (m). */
  at: number;
  /** The side its exit comes out on (+1 right). */
  side: 1 | -1;
  /** Height of the top over the entry (m). */
  height?: number;
}

/** A loop as it stands in the course. */
export interface LoopSpan {
  start: number;
  end: number;
  side: 1 | -1;
  height: number;
  /** Tightest radius (m), at the top. */
  radius: number;
  /** Net step along the base layout, and where the entry is on it (m). */
  step: number;
  at: number;
  /** From the line of its entry to that of its exit (m). */
  shift: number;
  /** Plan of the turn at `along` metres into it. */
  profile(along: number): LoopPoint;
}
export interface LoopPoint {
  /** Ahead of the entry and over it (m), and the angle turned (rad, 0 to 2π). */
  x: number;
  y: number;
  angle: number;
}
/** Road that is missing: from the broken lip to where the deck starts again. */
export interface GapSpan { start: number; end: number }

export const LOOP = {
  height: 42,
  /** From the entry's edge to the exit's: the two roads never touch (m, added to both half widths). */
  apart: 2.6,
  /** Road that eases back to the line of the course after the exit (m). */
  back: 240,
  /** Share of the turn, from each foot, over which the bend closes up: a teardrop, tight at the top. */
  closing: .42,
  /** Shares of the turn between which the road steps aside. */
  aside: [.17, .83] as const,
  /** Road before the entry and after the exit over which the bank of the course is laid flat (m). */
  level: 45,
} as const;

const ease = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * u * (u * (u * 6 - 15) + 10); };

/** The turn in the plane of the loop, `height` tall: a table by metre, its length and its net step ahead. */
function teardrop(height: number) {
  const count = 1200;
  const pace = (u: number) => .1 + .9 * ease(u / LOOP.closing) * ease((1 - u) / LOOP.closing);
  let total = 0;
  for (let i = 0; i < count; i++) total += pace((i + .5) / count);
  const xs = [0], ys = [0], angles = [0];
  let tightest = 0;
  for (let i = 0; i < count; i++) {
    const turn = pace((i + .5) / count) / total * Math.PI * 2, middle = angles[i] + turn / 2;
    tightest = Math.max(tightest, turn * count);
    angles.push(angles[i] + turn);
    xs.push(xs[i] + Math.cos(middle) / count);
    ys.push(ys[i] + Math.sin(middle) / count);
  }
  const top = Math.max(...ys), rise = ys[count];
  const length = height / top;
  const at = (list: number[], u: number) => { const p = Math.max(0, Math.min(count - 1e-9, u * count)), i = Math.floor(p); return list[i] + (list[i + 1] - list[i]) * (p - i); };
  return {
    length, step: xs[count] * length, radius: length / tightest,
    point: (u: number): LoopPoint => ({ x: at(xs, u) * length, y: (at(ys, u) - rise * u) * length, angle: at(angles, u) }),
  };
}

/** How far the road has stepped to the side `along` metres into a loop (right positive), and how fast it does. */
export function across(loop: Pick<LoopSpan, 'start' | 'end' | 'side' | 'shift'>, along: number): { aside: number; drift: number } {
  const [from, to] = LOOP.aside, length = loop.end - loop.start, reach = loop.side * loop.shift;
  const t = (along / length - from) / (to - from);
  return { aside: reach * ease(t), drift: t <= 0 || t >= 1 ? 0 : reach * 30 * (t * (1 - t)) ** 2 / (length * (to - from)) };
}

export interface StuntCourse {
  /** The driven track, with its loops and gaps. */
  track: Track;
  /** Length of the course with its loops (m). */
  length: number;
  /** From distance along the base layout to distance along the course. */
  toCourse(base: number): number;
}

/**
 * Puts loops into a base layout. `width` is the whole width of the road, walls and all. `length`: the base race
 * distance (one lap on a circuit, driven `laps` times).
 */
export function withStunts(base: Track, options: { length: number; width: number; loops?: readonly LoopPlan[]; jumps?: readonly Jump[]; laps?: number }): StuntCourse {
  const { width, laps = 1 } = options, closed = base.lapLength !== undefined;
  const shift = width + LOOP.apart;
  let added = 0;
  const loops: LoopSpan[] = [...options.loops ?? []].sort((a, b) => a.at - b.at).map(plan => {
    const shape = teardrop(plan.height ?? LOOP.height);
    // Whole metres are added to the course, so every distance after a loop stays a round number.
    const extra = Math.round(shape.length - shape.step), length = extra + shape.step;
    const start = plan.at + added;
    added += extra;
    return { start, end: start + length, side: plan.side, height: plan.height ?? LOOP.height, radius: shape.radius, step: shape.step, at: plan.at, shift,
      profile: along => shape.point(along / length) };
  });
  const lap = closed ? base.lapLength! + added : undefined, baseLap = base.lapLength ?? 0;
  const toCourse = (distance: number) => {
    const turn = closed ? Math.floor(distance / baseLap) : 0, local = distance - turn * baseLap;
    let sum = 0;
    for (const loop of loops) if (local > loop.at + 1e-6) sum += loop.end - loop.start - loop.step;
    return local + sum + turn * (lap ?? 0);
  };
  const gaps: GapSpan[] = (options.jumps ?? []).flatMap(jump => {
    const gap = jumpGap(jump.kind);
    return gap ? [{ start: toCourse(jump.at), end: toCourse(jump.at) + gap }] : [];
  });
  if (!loops.length) {
    if (gaps.length) base.gaps = gaps;
    return { track: base, length: options.length, toCourse };
  }

  const wrap = (s: number) => lap ? s - Math.floor(s / lap) * lap : s;
  const turnOf = (s: number) => lap ? Math.floor(s / lap) : 0;
  const loopAt = (local: number) => loops.find(loop => local >= loop.start && local <= loop.end);
  /** Distance along the base layout, the step aside there and how fast it changes, for a distance outside the loops. */
  function onBase(s: number) {
    const local = wrap(s);
    let distance = local, aside = 0, drift = 0;
    for (const loop of loops) {
      if (local <= loop.end) break;
      distance -= loop.end - loop.start - loop.step;
      const t = (local - loop.end) / LOOP.back;
      if (t >= 1) continue;
      aside += loop.side * shift * (1 - ease(t));
      drift -= loop.side * shift * 30 * (t * (1 - t)) ** 2 / LOOP.back;
    }
    return { distance: distance + turnOf(s) * baseLap, aside, drift };
  }
  const scratch = createFlatSample();

  /** Inside a loop the base layout only moves by its net step. */
  const underneath = (loop: LoopSpan, s: number) => loop.at + turnOf(s) * baseLap + (wrap(s) - loop.start) / (loop.end - loop.start) * loop.step;
  function heading(s: number): number {
    const loop = loopAt(wrap(s));
    if (loop) return base.heading(underneath(loop, s));
    const { distance, drift } = onBase(s);
    return base.heading(distance) - Math.atan(drift);
  }
  const elevationOnGround = (s: number) => { const loop = loopAt(wrap(s)); return base.elevation(loop ? underneath(loop, s) : onBase(s).distance); };
  /** A loop is entered and left level. */
  const bank = (s: number) => {
    const local = wrap(s);
    let share = 1;
    for (const loop of loops) share *= local < loop.start ? ease((loop.start - local) / LOOP.level) : ease((local - loop.end) / LOOP.level);
    return share && (base.bank?.(onBase(s).distance) ?? 0) * share;
  };
  const curvature = (s: number) => loopAt(wrap(s)) ? 0 : (heading(s - 1) - heading(s + 1)) / 2;
  const start = base.start, end = lap ? lap * laps + (base.end - baseLap * laps) : base.end + added;

  /** `solid`: the road itself; otherwise the ground under it. */
  function sampler(solid: boolean) {
    return (s: number, out: FlatSample): FlatSample => {
      const loop = loopAt(wrap(s));
      let distance: number, aside: number, height = 0;
      if (loop) {
        const along = wrap(s) - loop.start;
        aside = across(loop, along).aside;
        if (solid) {
          const point = loop.profile(along);
          distance = loop.at + turnOf(s) * baseLap + point.x;
          height = point.y;
        } else distance = underneath(loop, s);
      } else ({ distance, aside } = onBase(s));
      base.sampleInto(distance, out);
      const yaw = out.heading;
      out.x -= Math.cos(yaw) * aside;
      out.z += Math.sin(yaw) * aside;
      out.y += height;
      out.heading = loop ? yaw : heading(s);
      out.curvature = curvature(s);
      out.grade = loop && solid ? 0 : (elevationOnGround(s + 1) - elevationOnGround(s - 1)) / 2;
      return out;
    };
  }
  const sampleInto = sampler(true);
  const elevation = (s: number) => {
    const loop = loopAt(wrap(s));
    if (!loop) return base.elevation(onBase(s).distance);
    const point = loop.profile(wrap(s) - loop.start);
    return base.elevation(loop.at + turnOf(s) * baseLap + point.x) + point.y;
  };
  const project: Track['project'] = (x, z, hint) => {
    const loop = loopAt(wrap(hint));
    const near = base.project(x, z, loop ? underneath(loop, hint) : onBase(hint).distance);
    const distance = loop ? hint : toCourse(near.distance);
    return { distance, lateral: near.lateral - (loop ? across(loop, wrap(hint) - loop.start).aside : onBase(distance).aside), heading: heading(distance), curvature: curvature(distance) };
  };

  // The unrolled road, over every lap: it never comes back to where it was, so each height has a level of its own.
  const flat = createTrack({ start, end, step: 2, heading, elevation: elevationOnGround, bank });
  flat.multilevel = true;
  flat.level = s => s * .06;
  flat.loops = loops;
  flat.gaps = gaps;
  if (lap) Object.assign(flat, { raceLap: lap });

  const track: Track = {
    start, end, step: base.step, heading, elevation, bank, curvature, sampleInto, project, loops, gaps, flat,
    grade: s => loopAt(wrap(s)) ? 0 : (elevationOnGround(s + 1) - elevationOnGround(s - 1)) / 2,
    frameInto(s, frame) {
      const loop = loopAt(wrap(s));
      if (!loop) return false;
      const along = wrap(s) - loop.start, point = loop.profile(along), { drift } = across(loop, along);
      base.sampleInto(loop.at + turnOf(s) * baseLap + point.x, scratch);
      const sin = Math.sin(scratch.heading), cos = Math.cos(scratch.heading), ahead = Math.cos(point.angle), climb = Math.sin(point.angle) + ahead * scratch.grade;
      const x = sin * ahead - cos * drift, z = cos * ahead + sin * drift, length = Math.hypot(x, climb, z);
      frame.forward.set(x / length, climb / length, z / length);
      frame.right.set(-cos, 0, sin);
      // The rulings of the road stay level, so its two edges run side by side all the way round.
      frame.up.crossVectors(frame.right, frame.forward).normalize();
      return true;
    },
    ...(lap ? { lapLength: lap } : {}),
    ...(base.multilevel ? { multilevel: true } : {}),
  };
  track.ground = { ...track, sampleInto: sampler(false), elevation: elevationOnGround, frameInto: undefined, ground: undefined,
    grade: s => (elevationOnGround(s + 1) - elevationOnGround(s - 1)) / 2 };
  track.ground.driven = track;
  return { track, length: closed ? lap! : options.length + added, toCourse };
}

/** The loop at a distance (any lap), or the next one within `ahead` metres. */
export function loopNear(track: Pick<Track, 'loops' | 'lapLength'> & { raceLap?: number }, distance: number, ahead = 0): { loop: LoopSpan; along: number } | null {
  const loops = track.loops;
  if (!loops?.length) return null;
  const lap = track.lapLength ?? track.raceLap;
  const local = lap ? distance - Math.floor(distance / lap) * lap : distance;
  for (const loop of loops) if (local >= loop.start - ahead && local <= loop.end) return { loop, along: local - loop.start };
  return null;
}

/** The missing piece of road at a distance (any lap), or the next one within `ahead` metres. */
export function gapNear(track: Pick<Track, 'gaps' | 'lapLength'> & { raceLap?: number }, distance: number, ahead = 0): { gap: GapSpan; along: number } | null {
  const gaps = track.gaps;
  if (!gaps?.length) return null;
  const lap = track.lapLength ?? track.raceLap;
  const local = lap ? distance - Math.floor(distance / lap) * lap : distance;
  for (const gap of gaps) if (local > gap.start - ahead && local < gap.end) return { gap, along: local - gap.start };
  return null;
}

/** A stretch of deck: plain road, or a loop, which needs shorter pieces to look round. */
export interface RoadPart { start: number; end: number; loop?: LoopSpan }

/** The deck between two distances of one lap, without the missing pieces and with the loops apart. */
export function roadParts(track: Pick<Track, 'loops' | 'gaps'>, start: number, end: number): RoadPart[] {
  const cuts: (RoadPart & { gap?: boolean })[] = [...(track.loops ?? []).map(loop => ({ start: loop.start, end: loop.end, loop })),
    ...(track.gaps ?? []).map(gap => ({ ...gap, gap: true }))].filter(cut => cut.end > start && cut.start < end).sort((a, b) => a.start - b.start);
  const parts: RoadPart[] = [];
  let at = start;
  for (const cut of cuts) {
    const from = Math.max(start, cut.start), to = Math.min(end, cut.end);
    if (from > at) parts.push({ start: at, end: from });
    if (cut.loop) parts.push({ start: from, end: to, loop: cut.loop });
    at = to;
  }
  if (end > at) parts.push({ start: at, end });
  return parts;
}

/** There is a level deck over the ground here to hold up, to stand a mast by or to hang an arch over. */
export const hasDeck = (track: Track, distance: number, margin = 0): boolean =>
  !loopNear(track, distance, margin) && !loopNear(track, distance - margin) && !gapNear(track, distance, margin) && !gapNear(track, distance - margin);

/** A distance along the base layout, in the course with its loops. */
export function courseDistance(track: Pick<Track, 'loops'>, base: number): number {
  let distance = base;
  for (const loop of track.loops ?? []) if (base > loop.at) distance += loop.end - loop.start - loop.step;
  return distance;
}
