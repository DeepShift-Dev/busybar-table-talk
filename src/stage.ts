// What covers the display for a moment (a hint, the deal, a word, who starts) and when it gives way. One timer for
// all of them: a new overlay replaces the one before.
import type { Overlay } from "./frames.ts";
import type { ShowOptions } from "./screen.ts";
import { createTimer } from "./timer.ts";

export interface Stage {
  readonly overlay: Overlay | null;
  /** Shows `next` for `ms`, then runs `then`. */
  cover(next: Overlay, ms: number, then: () => void, options?: ShowOptions): void;
  /** Takes away whatever covers the display, without drawing. */
  clear(): void;
  /** Cuts what covers the display short: it goes, and what was to follow it runs now. */
  skip(): void;
}

/** `draw` puts the displays up to date; `pause` stops what moves under an overlay (a rolling question). */
export function createStage(draw: (options?: ShowOptions) => void, pause: () => void): Stage {
  const timer = createTimer();
  let overlay: Overlay | null = null;
  let after: (() => void) | null = null;
  return {
    get overlay() {
      return overlay;
    },
    cover(next, ms, then, options) {
      overlay = next;
      after = then;
      pause();
      draw(options);
      timer.start(ms, () => {
        overlay = null;
        after = null;
        then();
      });
    },
    clear() {
      overlay = null;
      after = null;
      timer.cancel();
    },
    skip() {
      const then = after;
      overlay = null;
      after = null;
      timer.cancel();
      if (then !== null) then();
    },
  };
}
