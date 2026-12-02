// The app's sounds, made by tools/make_sounds.py.
import { device } from "@shared/device";
import { SOUND_MS } from "./sound-lengths.ts";

/**
 * deal: a card is dealt (dealSoft in Couples); pick: who answers first is being chosen; keep, drop: a question is
 * kept or let go; shuffle: a deck starts over; round: a Friends or Couples sitting goes a round deeper; edge: the
 * wheel turned past the end of a question.
 */
export type Sound = "deal" | "dealSoft" | "pick" | "keep" | "drop" | "shuffle" | "round" | "edge";

/** The files under sounds/, by sound; how long each lasts comes from sound-lengths.ts, written with them. */
const FILES: Record<Sound, keyof typeof SOUND_MS> = { deal: "deal", dealSoft: "deal_soft", pick: "pick", keep: "keep", drop: "drop", shuffle: "shuffle", round: "round", edge: "edge" };
/** A sound this close to its end is left to end: a stop that comes too late is refused. */
const NEARLY_OVER_MS = 80;

export interface Player {
  play(sound: Sound): void;
  /** Stops the sound, if one is still playing. */
  stop(): void;
}

export function createPlayer(app: string, enabled: () => boolean, report: (err: unknown) => void): Player {
  /** When the sound that plays now ends, in ms since 1970. */
  let until = 0;
  return {
    play(sound: Sound): void {
      if (!enabled()) return;
      until = Date.now() + SOUND_MS[FILES[sound]];
      void device.AudioPlay({ application_name: app, path: `sounds/${FILES[sound]}.snd` }).catch(report);
    },
    stop(): void {
      // The BUSY Bar refuses a stop when no sound plays: ask only while one does.
      if (Date.now() >= until - NEARLY_OVER_MS) return;
      until = 0;
      void device.AudioStop().catch(() => undefined);
    },
  };
}
