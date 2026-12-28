/**
 * The music from the title to the transmission menu uses its own rock playlist and the shared music bus.
 * Its decoded pieces are released when the player enters a race.
 *
 * Starting a race fades the menu song through a lowpass before releasing its radio.
 * Returning to the menus restarts the song.
 */
import { createEurobeatRadio, type EurobeatRadio } from './music';

export const MENU_MANIFEST_URL = 'assets/audio/music/rock-menu.json';

/**
 * The start-of-race cut: `dive` s from full to silence, the lowpass falling from
 * `from` to `to` Hz over it; the radio is let go `release` s after the cut. A stop without a cut (a screen that is not
 * a menu) fades with the radio's own release and lets it go after `idle` s.
 */
export const MENU_CUT = { dive: 0.2, from: 18000, to: 120, release: 0.35, idle: 0.6 } as const;

export interface MenuMusicDebug { alive: boolean; playing: boolean; cut: boolean; track: string | null; position: number; pieces: number; bytes: number; starts: number; cuts: number }

export interface MenuMusic {
  /** Call every frame: true while the menus' song should play. */
  update(playing: boolean): void;
  /** Start of a race: dive to silence, then let go; it plays again once the menus stop and ask again. */
  cut(): void;
  debug(): MenuMusicDebug;
  dispose(): void;
}

interface Chain { radio: EurobeatRadio; filter: BiquadFilterNode; gain: GainNode }

export function createMenuMusic(context: AudioContext, bus: AudioNode, makeRadio: (out: AudioNode) => EurobeatRadio = out => createEurobeatRadio(context, out, MENU_MANIFEST_URL)): MenuMusic {
  let chain: Chain | null = null;
  /** After a cut: no song until update(false) has been seen (the menus were left). */
  let latched = false;
  /** When the chain is let go (context time), after a cut or a stop; −1 = not scheduled. */
  let releaseAt = -1;
  let stoppedAt = -1;
  let starts = 0;
  let cuts = 0;

  function build(): Chain {
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = MENU_CUT.from;
    filter.Q.value = 0.7;
    const gain = context.createGain();
    gain.gain.value = 1;
    filter.connect(gain).connect(bus);
    starts += 1;
    return { radio: makeRadio(filter), filter, gain };
  }

  function release(): void {
    if (!chain) return;
    chain.radio.dispose();
    chain.filter.disconnect();
    chain.gain.disconnect();
    chain = null;
    releaseAt = -1;
    stoppedAt = -1;
  }

  return {
    update(playing) {
      const now = context.currentTime;
      if (releaseAt >= 0 && now >= releaseAt) release();
      if (!playing) {
        latched = false;
        if (chain && releaseAt < 0) {
          chain.radio.update(false);
          if (stoppedAt < 0) stoppedAt = now;
          if (now - stoppedAt >= MENU_CUT.idle) release();
        }
        return;
      }
      if (latched) return;
      if (chain && releaseAt >= 0) return; // still diving after a cut
      stoppedAt = -1;
      chain ??= build();
      chain.radio.update(true);
    },
    cut() {
      latched = true;
      if (!chain || releaseAt >= 0) return;
      cuts += 1;
      const now = context.currentTime;
      const { filter, gain } = chain;
      filter.frequency.cancelScheduledValues(now);
      filter.frequency.setValueAtTime(MENU_CUT.from, now);
      filter.frequency.exponentialRampToValueAtTime(MENU_CUT.to, now + MENU_CUT.dive);
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(1, now);
      gain.gain.linearRampToValueAtTime(0, now + MENU_CUT.dive);
      releaseAt = now + MENU_CUT.dive + MENU_CUT.release;
    },
    debug() {
      const radio = chain?.radio.debug();
      return {
        alive: !!chain, playing: !!radio?.playing && releaseAt < 0, cut: releaseAt >= 0, track: radio?.track ?? null,
        position: radio?.position ?? 0, pieces: radio?.pieces ?? 0, bytes: radio?.bytes ?? 0, starts, cuts,
      };
    },
    dispose() { release(); },
  };
}
