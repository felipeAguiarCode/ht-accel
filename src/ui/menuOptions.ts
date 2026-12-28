/**
 * The options tree shared by the pause menu (pauseMenu.ts) and the front-end's OPTIONS screen (arcadeMenu.ts),
 * R301. It follows the classic PS2 racers: a short pause (resume, restart, options, quit), then an OPTIONS screen
 * split into groups (game, camera, controller, sound, display, and since R344 developer). Groups and top-level entries are named in English
 * with a Japanese caption, like the rest of the cabinet. Every row draws its own line icon on the left.
 * The texts and icons live here, so both menus show the same names, the same order and the same pictures.
 */

/** Line icons on a 24 × 24 grid, drawn with a 2-unit round stroke (see .cab-row-icon in cabinet.css). */
export const MENU_ICONS = {
  resume: 'M8 5.5v13l10.5-6.5z',
  restart: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4',
  options: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1',
  quit: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
  back: 'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6',
  // Groups.
  game: 'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4',
  camera: 'M3 8h4l2-3h6l2 3h4v11H3zM12 10.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7',
  controller: 'M6 8h12a4 4 0 0 1 4 4v1a4 4 0 0 1-7 2.6L14 14h-4l-1 1.6A4 4 0 0 1 2 13v-1a4 4 0 0 1 4-4zM7 10v4M5 12h4M16 11h.01M18 13h.01',
  sound: 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11',
  display: 'M3 4h18v12H3zM8 20h8M12 16v4',
  developer: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  // GAME SETTINGS.
  styleRank: 'M12 3l8 3v6c0 4.6-3.4 7.9-8 9-4.6-1.1-8-4.4-8-9V6zM14.5 9.5H11a1.75 1.75 0 0 0 0 3.5h2a1.75 1.75 0 0 1 0 3.5H9.5',
  meter: 'M4 17a8 8 0 1 1 16 0M12 17l4.5-5.5M7 17h.01M17 17h.01M12 9v.01',
  // CAMERA.
  carCamera: 'M3 7h12v10H3zM15 10.5 21 7v10l-6-3.5',
  cinematic: 'M4 10h16v10H4zM4 10 3.3 6.4 18.7 3.4l.7 3.6M8.3 5.5l2 3.8M13.6 4.4l2 3.8',
  boost: 'M3 7h4m-5 5h7m-6 5h4m7-11 6 6-6 6m-3-12 6 6-6 6',
  cameraRoll: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M3.6 15.2 20.4 8.8M12 12h.01',
  // CONTROLLER.
  preset: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
  throttle: 'M12 20V5M6 11l6-6 6 6',
  brake: 'M12 4v15M6 13l6 6 6-6',
  steerLeft: 'M20 12H5M11 6l-6 6 6 6',
  steerRight: 'M4 12h15M13 6l6 6-6 6',
  shiftUp: 'M6 12l6-6 6 6M6 18l6-6 6 6',
  shiftDown: 'M6 6l6 6 6-6M6 12l6 6 6-6',
  cameraKey: 'M3 8h4l2-3h6l2 3h4v11H3zM9 13.5h6M13 11.5l2 2-2 2',
  rearView: 'M3 12h11a4 4 0 0 1 0 8h-2M3 12l5-5M3 12l5 5',
  driftTap: 'M4 19c7 0 5-13 15-13M15.5 3.5 19.5 6l-2.5 4',
  twoWheel: 'M4 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M15 9a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M8.6 16.4l7.8-5.8M2 21h20',
  padUp: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M8.5 13.5 12 10l3.5 3.5',
  padDown: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M8.5 10.5 12 14l3.5-3.5',
  rumble: 'M8.5 4h7v16h-7zM5 8v8M19 8v8M2 10v4M22 10v4',
  defaults: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4M12 8.5V12l2.5 1.5',
  // SOUND.
  power: 'M12 3v8M7 5.8a8 8 0 1 0 10 0',
  radio: 'M3 9h18v11H3zM7 9l10-5M6.5 14.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 13h4M14 16h4',
  music: 'M9 18V5l11-2v13M3 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M14 16a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  cars: 'M2 15v-3l3-5h11l4 4 2 1v3zM5 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  effects: 'M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8',
  // DISPLAY.
  quality: 'M12 3 2 8.5l10 5.5 10-5.5zM2 14l10 5.5 10-5.5',
  fullscreen: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  // DEVELOPER (R344).
  perfOverlay: 'M3 20h18M3 13h3l2.5-6 4 11 2.5-7 1.5 2H21',
  perfCorner: 'M3 3h18v18H3zM13 6h5v4h-5',
} as const;

export type MenuIcon = keyof typeof MENU_ICONS;

/** The icon of a row, first child of the plate (decorative: the label next to it says the same). */
export function menuIconHtml(icon: MenuIcon): string {
  return `<i class="cab-row-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="${MENU_ICONS[icon]}"/></svg></i>`;
}

export type OptionGroup = 'game' | 'camera' | 'controller' | 'sound' | 'display' | 'developer';
export interface MenuText { label: string; icon: MenuIcon; hint: string }

/** The OPTIONS groups, in the order of both menus. */
export const OPTION_GROUPS: (MenuText & { id: OptionGroup })[] = [
  { id: 'game', label: 'GAME SETTINGS', icon: 'game', hint: 'Style rank, gauges, and catch-up assistance.' },
  { id: 'camera', label: 'CAMERA', icon: 'camera', hint: 'Camera views, drift camera, and camera roll in corners.' },
  { id: 'controller', label: 'CONTROLLER', icon: 'controller', hint: 'Keyboard, controller shift buttons, and vibration.' },
  { id: 'sound', label: 'SOUND', icon: 'sound', hint: 'Control sound, the eurobeat radio, and the volume of music, cars, and effects.' },
  { id: 'display', label: 'DISPLAY', icon: 'display', hint: 'Weather and fullscreen.' },
  { id: 'developer', label: 'DEVELOPER', icon: 'developer', hint: 'Frame rate and performance overlay.' },
];

/** The pause's own entries and the screen titles. */
export const PAUSE_TEXT = {
  pause: { label: 'PAUSE' },
  resume: { label: 'RESUME RACE', icon: 'resume', hint: 'Resume the current race.' },
  restart: { label: 'RESTART RACE', icon: 'restart', hint: 'Return to the starting line with the same car.' },
  options: { label: 'OPTIONS', icon: 'options', hint: 'Game, camera, controller, audio, display, and developer settings.' },
  hud: { label: 'HUD', icon: 'display', hint: 'Choose the information shown while driving.' },
  photo: { label: 'MODO FOTO', icon: 'carCamera', hint: 'Fotografe a corrida pausada com a câmera do jogador ou a câmera livre.' },
  quit: { label: 'QUIT RACE', icon: 'quit', hint: 'Leave the race and return to the main menu.' },
  back: { label: 'BACK', icon: 'back', hint: 'Return to the previous menu.' },
} satisfies Record<string, { label: string } & Partial<MenuText>>;

/** The settings found in both menus: same label, caption and icon everywhere. */
export const OPTION_TEXT = {
  styleRank: { label: 'STYLE RANK', icon: 'styleRank', hint: 'Show style rank (D → SSS) on the HUD. The result screen always includes your rank.' },
  meter: { label: 'GAUGES', icon: 'meter', hint: 'Choose the car’s dashboard or the shared race gauges.' },
  battleBoost: { label: 'CATCH-UP BOOST', icon: 'boost', hint: 'Help a trailing driver regain ground in duels and Story. Applies from the next race.' },
  carCamera: { label: 'CAR CAMERA', icon: 'carCamera', hint: 'Change the view for this race: close, high, wide, low or hood. Every race starts in the high chase.' },
  cinematic: { label: 'DRIFT CAMERA', icon: 'cinematic', hint: 'During a sustained drift, the camera drops behind the car and turns into the corner.' },
  cameraRoll: { label: 'CAMERA ROLL', icon: 'cameraRoll', hint: 'The camera leans into corners at speed while the HUD stays level.' },
  padShiftUp: { label: 'CONTROLLER · SHIFT UP', icon: 'padUp', hint: 'Shift-up button. Default: RB (R1 on DualSense).' },
  padShiftDown: { label: 'CONTROLLER · SHIFT DOWN', icon: 'padDown', hint: 'Shift-down button. Default: LB (L1 on DualSense).' },
  rumble: { label: 'VIBRATION', icon: 'rumble', hint: 'Feel impacts, guardrail scrapes, drifts, and high speeds through the controller.' },
  sound: { label: 'SOUND', icon: 'power', hint: 'Toggle all game audio.' },
  radio: { label: 'EUROBEAT RADIO', icon: 'radio', hint: 'Toggle the eurobeat race radio.' },
  music: { label: 'MUSIC', icon: 'music', hint: 'Set the volume of the eurobeat soundtrack.' },
  cars: { label: 'CAR AUDIO', icon: 'cars', hint: 'Set the volume of engines, turbos, tires, wind, slipstream, and impacts.' },
  effects: { label: 'EFFECTS', icon: 'effects', hint: 'Set the volume of calls, phone alerts, fanfares, voices, and menus.' },
  fullscreen: { label: 'FULLSCREEN', icon: 'fullscreen', hint: 'Fill the entire screen.' },
  perfOverlay: { label: 'PERFORMANCE OVERLAY', icon: 'perfOverlay', hint: 'Show frame rate, add frame timings, or open the full performance overlay with CPU, GPU, memory, resolution, and quality.' },
  perfCorner: { label: 'OVERLAY POSITION', icon: 'perfCorner', hint: 'Choose where the overlay appears on the screen.' },
} satisfies Record<string, MenuText>;

export type OptionKey = keyof typeof OPTION_TEXT;

/** Which shared settings each group holds, in order (the pause adds the keyboard rows to CONTROLLER). */
export const GROUP_OPTIONS: Record<OptionGroup, OptionKey[]> = {
  game: ['styleRank', 'meter', 'battleBoost'],
  camera: ['carCamera', 'cinematic', 'cameraRoll'],
  controller: ['padShiftUp', 'padShiftDown', 'rumble'],
  sound: ['sound', 'radio', 'music', 'cars', 'effects'],
  display: ['fullscreen'],
  developer: ['perfOverlay', 'perfCorner'],
};
