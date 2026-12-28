import type { CircuitConfig } from '../circuits';
import { createTrack, type Track } from '../track';
import { gradeElevation, pieceHeading, piecesLength, stagesByLength, type Piece } from '../trackPieces';

const approaches: readonly Piece[][] = [
  [[440, 245, 48], [175, 180, -89], [120, 95, 128], [170, 130, -99], [190, 240, 52], [140, 105, -75]],
  [[220, 85, 160], [225, 92, -172], [235, 90, 168], [230, 96, -164], [190, 210, 34], [100, 138, -63]],
  // Broad reversals beyond Ginrei Tunnel leave braking room in the snow.
  [[160, 140, 72], [125, 150, -83], [170, 190, 56], [65, 66, 160], [72, 71, -160], [102.25, 130, -39], [140, 180, 62]],
  [[175, 200, -71], [240, 270, 45], [175, 120, 97], [190, 175, -125], [300, 300, 34], [650, 390, 0]],
];
const stages = stagesByLength([
  ['crest', 'Yukimine Crest', '雪峰峠', Math.round(piecesLength(approaches[0]))],
  ['switchbacks', 'Frost Switchbacks', '霜の七曲り', Math.round(piecesLength(approaches[1]))],
  ['forest', 'Silver Fir Forest', '白銀の樅林', Math.round(piecesLength(approaches[2]))],
  ['valley', 'Kogarashi Valley', '木枯らし谷', Math.round(piecesLength(approaches[3]))],
]);
const length = stages[stages.length - 1].end;
const tunnelStart = stages[2].start + 305;
const profile = { length, roadHalfWidth: 6.15, shoulderHalfWidth: 6.95, edgeLineOffset: 5.88, railOffset: 7.42, gradeShare: 1 };
let track: Track | undefined;

export const YUKIMINE: CircuitConfig = {
  id: 'yukimine',
  name: 'YUKIMINE TOUGE',
  jp: '雪峰峠',
  tag: 'WINTER DOWNHILL · 雪',
  place: 'MOUNTAINS · JAPAN',
  text: 'Descend through steady snowfall, six switchbacks and a forest of snow-laden firs into Kogarashi Valley.',
  accent: '#9bd1ef',
  stages, profile,
  track: () => (track ??= createTrack({
    start: -320, end: length + 800, step: 2,
    heading: pieceHeading(-320, length + 800, [[320, 200, 0], ...approaches.flat()], 30),
    elevation: gradeElevation(-320, length + 800, 438, s =>
      -.035 + .017 * Math.sin(s / 332) - .008 * Math.sin(s / 85)),
  })),
  lanes: [-3.75, 0, 3.75],
  trafficScale: 0,
  timeScale: { start: 1.08, bonus: 1.38 },

  startBanner: ['YUKIMINE TOUGE', 'WINTER DESCENT · 雪峰峠'],
  finishBanner: ['GOAL', 'KOGARASHI VALLEY · 木枯らし谷'],
  previewShare: [.06, .26, .48, .73, .89],
  tunnelHill: true,
  tunnels: [
    { start: 1260, end: 1575, name: 'SHIMO TUNNEL', jp: '霜トンネル' },
    { start: tunnelStart, end: tunnelStart + 320, name: 'GINREI TUNNEL', jp: '銀嶺トンネル' },
  ],
  snowfall: true,
};
