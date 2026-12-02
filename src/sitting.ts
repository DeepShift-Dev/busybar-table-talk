// A sitting at the table: what is on the display, who starts, and how deep a Friends or Couples evening has gone.
// The state is a plain record and each step returns the next one, so the rules are tested away from the bar.
import type { Showing } from "./question.ts";

export interface Sitting {
  /** The question on the display, or null on the deck list; and whether its follow-up shows (Friends, Couples). */
  readonly showing: Showing | null;
  readonly following: boolean;
  /** The round of kept questions still to come, as places in the kept list, the next one last. */
  readonly keeperQueue: readonly number[];
  /** Friends and Couples: questions dealt this sitting, and the round they have reached. */
  readonly dealt: number;
  readonly round: number;
  /** Who starts on the question showing; and who was picked on the deck list, to start on the next one. */
  readonly starter: string;
  readonly carried: string;
  /** The name or rule picked last, so a new round of picks does not open with it. */
  readonly lastPick: string;
  /** Questions put on the display since launch, so each deal's animation starts afresh. */
  readonly deals: number;
}

export const NEW_SITTING: Sitting = { showing: null, following: false, keeperQueue: [], dealt: 0, round: 0, starter: "", carried: "", lastPick: "", deals: 0 };

/** A question goes on the display: whoever was picked on the deck list starts on it. */
export function presented(sitting: Sitting, showing: Showing): Sitting {
  return { ...sitting, showing, following: false, starter: sitting.carried, carried: "", deals: sitting.deals + 1 };
}

/** OK picked who starts: on the question showing, or, from the deck list, on the next one dealt. */
export function picked(sitting: Sitting, line: string, value: string): Sitting {
  return { ...sitting, starter: line, carried: sitting.showing === null ? line : "", lastPick: value };
}

/** Back to the deck list. */
export function atDecks(sitting: Sitting): Sitting {
  return { ...sitting, showing: null, following: false, starter: "" };
}

/** A new edition from the settings: its deck list, at the start of a sitting. */
export function restarted(sitting: Sitting): Sitting {
  return { ...atDecks(sitting), keeperQueue: [], dealt: 0, round: 0 };
}
