// How every launch opens: the edition's title card, then the tip cards when they are due, then the decks.
//
// The title card names the edition in its own look, so nobody lands in one unawares; it stays INTRO_MS, and any
// control only cuts it short. The tips come a card at a time: each control moves on one card and does nothing else,
// Back puts them away, and the cards move on by themselves too. They count as seen once the last card has shown or
// Back put them away, so an app closed partway shows them again next time.
import type { Control } from "./controls.ts";
import type { Stage } from "./stage.ts";
import { hintSeen, markHintSeen } from "./store.ts";
import * as ms from "./timing.ts";
import { TIPS, introCard, type EditionCards, type TipSet, type Toast } from "./views.ts";

/** Which tips have been seen through: Family's, and what Friends and Couples add. */
export interface Seen {
  readonly family: boolean;
  readonly deep: boolean;
}

/** The tips an edition shows now: those not yet seen, or all of them every launch with Show tips: Always. */
export function tipsFor(deep: boolean, always: boolean, seen: Seen): TipSet | null {
  if (!deep) return always || !seen.family ? "family" : null;
  if (!always && seen.deep) return null;
  // Someone who has seen Family's tips needs only what Friends and Couples add.
  return !always && seen.family ? "followUp" : "deep";
}

export interface Opening {
  /** Opens on the edition's title card, then the tips that are due; `always` shows them all. */
  begin(look: EditionCards, deep: boolean, always: boolean): void;
  /** A control while the opening covers the display: true when the opening took it. */
  take(control: Control): boolean;
}

/** `done` puts up what is under the opening: the decks. */
export function createOpening(stage: Stage, done: () => void, report: (err: unknown) => void): Opening {
  /** The title card showing, the tips to follow it, and when the tip card showing came up. */
  let title: Toast | null = null;
  let tipsNext: TipSet | null = null;
  let tipShownAt = 0;

  const showTip = (set: TipSet, card: number): void => {
    if (card >= TIPS[set].length) return endTips(set);
    tipShownAt = Date.now();
    stage.cover({ kind: "tip", set, card }, ms.HINT_CARD_MS, () => showTip(set, card + 1));
  };

  function endTips(set: TipSet): void {
    stage.clear();
    const forDeep = set !== "family";
    if (!hintSeen(forDeep)) markHintSeen(report, forDeep);
    done();
  }

  return {
    begin(look, deep, always) {
      tipsNext = tipsFor(deep, always, { family: hintSeen(), deep: hintSeen(true) });
      title = introCard(look);
      stage.cover({ kind: "toast", toast: title }, ms.INTRO_MS, () => {
        const set = tipsNext;
        title = null;
        tipsNext = null;
        if (set === null) done();
        else showTip(set, 0);
      });
    },
    take(control) {
      const overlay = stage.overlay;
      if (overlay?.kind === "tip") {
        if (control.kind === "back") endTips(overlay.set);
        // One turn of the wheel sends several steps: the rest of the turn that moved a card on does not skip the next.
        else if (control.kind !== "turn" || Date.now() - tipShownAt >= ms.TIP_TURN_GUARD_MS) showTip(overlay.set, overlay.card + 1);
        return true;
      }
      if (overlay?.kind === "toast" && overlay.toast === title) {
        stage.skip();
        return true;
      }
      return false;
    },
  };
}
