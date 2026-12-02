// A long question rolls up a step at a time (a line, or two lines at once when it would otherwise take two steps), at
// the pace the settings ask for, and after the lowest line glides back up to the top and starts again. The wheel moves
// it a step either way, and it rolls on by itself after.
import { createTimer } from "./timer.ts";

/** A pixel this often going down a line (two for a step of two lines, so it takes as long), two going back up. */
const GLIDE_MS = 45;
const LINE_PX = 8;
const UP_PX = 2;
/** The first lines stay longer than the rest: the table is still settling down to read. */
const FIRST_STOP = 1.5;

/** Where a question rolls to from `offset`: the next line down, or back to the top from the lowest one. Pure. */
export function nextStop(offset: number, bottom: number, line: number): number {
  return offset >= bottom ? 0 : Math.min(bottom, offset + line);
}

/** How long a question stays at `offset` before it rolls on. Pure. */
export function stayAt(offset: number, lineMs: number): number {
  return offset === 0 ? lineMs * FIRST_STOP : lineMs;
}

export interface Roll {
  /** How far the question has rolled up, in pixels. */
  readonly offset: number;
  /** Back to the top, standing still. */
  reset(): void;
  /** Rolls on from where it is: `bottom` is how far it can go, `line` one step, `lineMs` the stay (0: wheel only). */
  go(bottom: number, line: number, lineMs: number): void;
  /** The wheel: a line down (clockwise) or up, then on by itself. False when the question is already at that end. */
  nudge(delta: number): boolean;
  stop(): void;
}

export function createRoll(redraw: () => void): Roll {
  const timer = createTimer();
  let offset = 0;
  let bottom = 0;
  let line = 0;
  let lineMs = 0;

  const rollOn = (): void => {
    timer.cancel();
    if (bottom > 0 && lineMs > 0) timer.start(stayAt(offset, lineMs), () => glide(nextStop(offset, bottom, line)));
  };

  const glide = (target: number): void => {
    const down = Math.max(1, Math.round(line / LINE_PX));
    offset = target > offset ? Math.min(target, offset + down) : Math.max(target, offset - Math.max(UP_PX, down));
    redraw();
    if (offset !== target) timer.start(GLIDE_MS, () => glide(target));
    else rollOn();
  };

  return {
    get offset() {
      return offset;
    },
    reset() {
      timer.cancel();
      offset = 0;
    },
    go(maxOffset, step, ms) {
      bottom = maxOffset;
      line = step;
      lineMs = ms;
      rollOn();
    },
    nudge(delta) {
      const target = Math.max(0, Math.min(bottom, offset + delta * line));
      timer.cancel();
      if (target === offset) {
        rollOn();
        return false;
      }
      glide(target);
      return true;
    },
    stop: timer.cancel,
  };
}
