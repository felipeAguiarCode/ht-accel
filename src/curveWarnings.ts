import type { RoadObstacle } from './obstacles';
import type { Track } from './track';
import { loopKmh } from './physics/loop';
import { BROKEN_KMH } from './trackPieces';

export type WarningTone = 'blue' | 'yellow' | 'red' | 'route' | 'hazard';
export type WarningShape = 'gentle' | 'bend' | 'sharp' | 'hairpin' | 'chicane' | 'fork' | 'hazard' | 'divider' | 'loop' | 'gap';
export interface CurveWarning {
  at: number;
  tone: WarningTone;
  shape: WarningShape;
  left?: boolean;
  /** R427, R428: the speed a loop or a broken bridge asks for. */
  kmh?: number;
}

const WINDOW: Record<WarningTone, { seconds: number; minimum: number }> = {
  blue: { seconds: 2, minimum: 45 },
  yellow: { seconds: 3, minimum: 60 },
  red: { seconds: 4, minimum: 85 },
  route: { seconds: 3, minimum: 60 },
  hazard: { seconds: 3.5, minimum: 75 },
};

export function warningDistance(tone: WarningTone, speedKmh: number): number {
  const { seconds, minimum } = WINDOW[tone];
  return Math.max(minimum, Math.min(430, speedKmh / 3.6 * seconds));
}

/** Notice of a loop or a broken bridge (m): time enough to get up to speed. */
const STUNT_NOTICE = (speedKmh: number) => Math.max(240, speedKmh / 3.6 * 4.5);

interface Bend { start: number; end: number; angle: number; peak: number }

const SAMPLE = 5;
const CURVE_MIN = 0.00065;
const JOIN_GAP = 25;
const CHICANE_GAP = 85;
const HAIRPIN_ANGLE = 140 * Math.PI / 180;

/** Read the course centreline once, using sustained curvature for direction and a smoothed peak for severity. */
export function measureCurveWarnings(track: Track, length: number, roadHalfWidth: number): CurveWarning[] {
  const span = track.lapLength ?? Math.min(track.end, length);
  const extension = track.lapLength ? 200 : 0;
  const bends: Bend[] = [];
  for (let at = Math.max(track.start, -extension); at < span + extension; at += SAMPLE) {
    const curve = (track.curvature(at - SAMPLE) + 2 * track.curvature(at) + track.curvature(at + SAMPLE)) / 4;
    if (Math.abs(curve) < CURVE_MIN) continue;
    const last = bends.at(-1);
    const angle = curve * SAMPLE;
    if (last && at - last.end < JOIN_GAP && Math.sign(last.angle) === Math.sign(curve)) {
      last.end = at + SAMPLE;
      last.angle += angle;
      last.peak = Math.max(last.peak, Math.abs(curve));
    } else {
      bends.push({ start: at, end: at + SAMPLE, angle, peak: Math.abs(curve) });
    }
  }

  const widthFactor = Math.max(.87, Math.min(1.13, 1 + (roadHalfWidth - 5.5) * .045));
  const gripBudget = 20 * widthFactor;
  const severity = (bend: Bend) => {
    const average = Math.abs(bend.angle) / (bend.end - bend.start);
    const effectiveCurve = .45 * bend.peak + .55 * average;
    const speed = Math.sqrt(gripBudget / effectiveCurve) * 3.6;
    return speed < 220 || Math.abs(bend.angle) >= HAIRPIN_ANGLE ? 2 : speed < 300 ? 1 : 0;
  };
  const meaningful = bends.filter(bend => Math.abs(bend.angle) >= .14);
  const tones = ['blue', 'yellow', 'red'] as const;
  const shapes = ['gentle', 'bend', 'sharp'] as const;
  const warnings: CurveWarning[] = [];
  for (let i = 0; i < meaningful.length; i++) {
    const bend = meaningful[i];
    const next = meaningful[i + 1];
    const turn = Math.abs(bend.angle);
    const hairpin = turn >= HAIRPIN_ANGLE;
    const chicane = next && !hairpin && Math.abs(next.angle) < HAIRPIN_ANGLE
      && next.start - bend.end <= CHICANE_GAP && Math.sign(next.angle) !== Math.sign(bend.angle)
      && Math.min(turn, Math.abs(next.angle)) >= .20 && turn + Math.abs(next.angle) >= .55;
    const grade = chicane ? Math.max(1, severity(bend), severity(next)) : severity(bend);
    if (bend.start >= 0 && bend.start < span) {
      warnings.push({
        at: bend.start, tone: tones[grade], left: bend.angle < 0,
        shape: chicane ? 'chicane' : hairpin ? 'hairpin' : shapes[grade],
      });
    }
    // A seam-spanning chicane is announced from the previous lap's first bend.
    if (chicane) i++;
  }
  return warnings;
}

function nextAfter(warnings: readonly CurveWarning[], distance: number): CurveWarning | undefined {
  let lo = 0;
  let hi = warnings.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (warnings[mid].at <= distance) lo = mid + 1;
    else hi = mid;
  }
  return warnings[lo];
}

interface WarningFrame {
  track: Track;
  length: number;
  finish: number;
  roadHalfWidth: number;
  distance: number;
  speed: number;
  obstacles?: readonly RoadObstacle[];
  forkAt?: number;
}

/** Keep an announced sign steady if the driver brakes, and sound each event only once per lap. */
export function createCurveWarnings(onWarning: (tone: WarningTone) => void) {
  let track: Track | undefined;
  let revision: number | undefined;
  let bends: CurveWarning[] = [];
  let hazards: CurveWarning[] = [];
  let stunts: CurveWarning[] = [];
  let previousDistance = 0;
  let active: CurveWarning | null = null;
  const heard = new Set<string>();
  return {
    reset() {
      track = undefined;
      active = null;
      previousDistance = 0;
      heard.clear();
    },
    step(frame: WarningFrame): CurveWarning | null {
      if (track !== frame.track || revision !== frame.track.revision) {
        track = frame.track;
        revision = track.revision;
        bends = measureCurveWarnings(track, frame.length, frame.roadHalfWidth);
        hazards = [];
        stunts = [
          ...(track.loops ?? []).map(loop => ({ at: loop.start, shape: 'loop' as const, tone: 'route' as const, kmh: loopKmh(loop) })),
          ...(track.gaps ?? []).map(gap => ({ at: gap.start, shape: 'gap' as const, tone: 'route' as const, kmh: BROKEN_KMH })),
        ].sort((a, b) => a.at - b.at);
        let lastEnd = -Infinity;
        for (const obstacle of frame.obstacles ?? []) {
          if (obstacle.start > lastEnd + 45) hazards.push({
            at: obstacle.start, shape: obstacle.kind === 'divider' ? 'divider' : 'hazard', tone: 'hazard',
          });
          lastEnd = Math.max(lastEnd, obstacle.end);
        }
        active = null;
      }
      const { distance, finish, speed, forkAt } = frame;
      if (distance < previousDistance - 100 || (active && (active.at <= distance || active.at >= finish))) active = null;
      previousDistance = distance;
      const lap = track.lapLength ?? 0;
      const offset = lap ? Math.floor(Math.max(0, distance) / lap) * lap : 0;
      const bend = nextAfter(bends, distance - offset);
      const curve = bend ? { ...bend, at: bend.at + offset }
        : lap && bends.length ? { ...bends[0], at: offset + lap + bends[0].at } : undefined;
      const hazard = nextAfter(hazards, distance);
      const next = stunts.find(sign => sign.at > distance - offset) ?? (lap && stunts.length ? { ...stunts[0], at: stunts[0].at + lap } : undefined);
      // A loop or a jump to come is what the driver has to know, whatever bend is in between.
      if (next && next.at + offset < finish && next.at + offset - distance <= STUNT_NOTICE(speed)) {
        const at = next.at + offset;
        if (active?.at !== at || active.shape !== next.shape) active = { ...next, at };
        const id = `${next.shape}:${at}`;
        if (!heard.has(id)) { heard.add(id); onWarning(speed < next.kmh! ? 'hazard' : 'route'); }
        return active;
      }
      const route: CurveWarning | undefined = forkAt === undefined ? undefined : { at: forkAt, tone: 'route', shape: 'fork' };
      for (const sign of [hazard, route, curve]) {
        if (!sign || sign.at <= distance || sign.at >= finish || sign.at - distance > warningDistance(sign.tone, speed)) continue;
        // A nearby obstacle takes precedence over a bend in the same stretch.
        if (active?.tone === 'hazard' && sign.tone !== 'hazard' && active.at <= sign.at + 22) continue;
        if (!active || sign.at < active.at || (sign.tone === 'hazard' && sign.at <= active.at + 22)) active = sign;
      }
      if (active) {
        const id = `${active.tone}:${active.at}`;
        if (!heard.has(id)) {
          heard.add(id);
          onWarning(active.tone);
        }
      }
      return active;
    },
  };
}
