import { content, type TrackEdit } from './catalog';
import { createTrack, type Track } from '../track';
import { WAGONS, COUPLER, wagonModel } from '../obstacles';
import type { CircuitConfig, CircuitId } from '../circuits';

export function editedGeometry(source: Track, edit: TrackEdit): Track {
  const segments = [...(edit.segments ?? [])].sort((a, b) => a.start - b.start);
  if (!segments.length) return source;
  // Replace curvature and grade only inside each authored interval. Join back to the original derivatives after it.
  const valueAt = (s: number, heading: boolean) => {
    const original = heading ? source.heading : source.elevation;
    let value = original(s);
    for (const segment of segments) {
      if (s <= segment.start) break;
      const end = Math.min(s, segment.end);
      const rate = heading ? -segment.turn / segment.radius : segment.grade / 100;
      value += (end - segment.start) * rate - (original(end) - original(segment.start));
    }
    return value;
  };
  const track = createTrack({
    start: source.start,
    end: source.end,
    step: source.step,
    bank: source.bank,
    heading: (s) => valueAt(s, true),
    elevation: (s) => valueAt(s, false),
  });
  if (source.multilevel) track.multilevel = true;
  return track;
}
export function installTracks(originals: readonly CircuitConfig[]): CircuitConfig[] {
  const byId = new Map(originals.map((c) => [c.id as string, c]));
  const result = [...originals];
  for (const [id, edit] of Object.entries(content.tracks)) {
    const base = byId.get(edit.base);
    if (!base) continue;
    const circuit: CircuitConfig = {
      ...base,
      id: id as CircuitId,
      name: edit.name ?? base.name,
      profile: { ...base.profile },
    };
    if (edit.segments?.some((s) => s.turn)) circuit.straight = false;
    if (edit.width !== undefined) {
      const half = edit.width / 2,
        offset = half - base.profile.roadHalfWidth;
      circuit.profile = {
        ...base.profile,
        roadHalfWidth: half,
        railOffset: base.profile.railOffset + offset,
        edgeLineOffset: base.profile.edgeLineOffset + offset,
        shoulderHalfWidth: base.profile.shoulderHalfWidth + offset,
      };
      circuit.lanes = base.lanes.map((lane) => (lane * half) / base.profile.roadHalfWidth);
    }
    if (edit.lanes) circuit.lanes = edit.lanes;
    let modified: Track;
    circuit.track = () => (modified ??= editedGeometry(base.track(), edit));
    if (edit.checkpoints) {
      const ends = [...edit.checkpoints, base.profile.length];
      circuit.stages = base.stages.map((stage, i) => ({ ...stage, start: i ? ends[i - 1] : 0, end: ends[i] }));
    }
    const solids = (edit.props ?? [])
      .filter((p) => p.solid && !p.hidden)
      .map((p) => {
        const width = p.width!,
          length = p.length!,
          cos = Math.abs(Math.cos(p.angle)),
          sin = Math.abs(Math.sin(p.angle));
        const reach = (length * cos + width * sin) / 2;
        return {
          start: p.distance - reach,
          end: p.distance + reach,
          lateral: -p.lateral,
          halfWidth: (width * cos + length * sin) / 2,
          box: { width, length, angle: p.angle },
          model: p.model,
          kind: 'boxcar' as const,
          cars: 1,
        };
      });
    const wagonEdits = new Set(edit.props?.filter((p) => p.id.startsWith('wagon:')).map((p) => p.id));
    if (
      solids.length ||
      wagonEdits.size ||
      base.obstacles?.some((w) => w.kind !== 'divider' && edit.groups?.[wagonModel[w.kind]])
    ) {
      const retained = (base.obstacles ?? []).flatMap((wagon) => {
        const ids = Array.from({ length: wagon.cars }, (_, i) => 'wagon:' + wagon.start + ':' + i);
        if (wagon.kind === 'divider') return [wagon];
        const group = edit.groups?.[wagonModel[wagon.kind]];
        if (!group && !ids.some((key) => wagonEdits.has(key))) return [wagon];
        const length = WAGONS[wagon.kind].length;
        return ids.flatMap((key, i) => {
          const start = wagon.start + i * (length + COUPLER);
          if (wagonEdits.has(key)) return [];
          const centre = start + length / 2,
            scale = group?.scale ?? 1;
          return [
            {
              ...wagon,
              start: centre - (length * scale) / 2,
              end: centre + (length * scale) / 2,
              halfWidth: wagon.halfWidth * scale,
              lateral: wagon.lateral - (group?.lateral ?? 0),
              cars: 1,
            },
          ];
        });
      });
      circuit.obstacles = [...retained, ...solids];
    }
    const at = result.findIndex((c) => c.id === id);
    if (at < 0) result.push(circuit);
    else result[at] = circuit;
  }
  return result;
}
