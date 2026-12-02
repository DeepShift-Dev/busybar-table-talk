// What a control means where it is used. Pure, so the rules can be tested away from the bar.
//
//   The deck list    turn: next deck    Start: deal    OK (or hold OK): who starts    Back: leave
//   A question       turn: a line       Start: next    OK: who starts (Friends, Couples: the follow-up, and back)
//                    hold OK: keep      Back: the deck list
//
// While something covers the display for a moment, a control cuts it short and does its job; never nothing. The one
// guard: a card on its way, or a name shown before its question, is never passed over for the next card unseen.
import type { Control } from "./controls.ts";

export type Intent =
  | { readonly kind: "deal" }
  | { readonly kind: "pick" }
  | { readonly kind: "keep" }
  | { readonly kind: "follow" }
  | { readonly kind: "line"; readonly delta: number }
  | { readonly kind: "deck"; readonly delta: number }
  | { readonly kind: "decks" }
  | { readonly kind: "leave" }
  /** Cut short what covers the display and show what comes after it: the question just dealt. */
  | { readonly kind: "skip" }
  | { readonly kind: "none" };

/**
 * What covers the display for a moment, if anything. "starter" is a name picked with OK; "turn" is the next name
 * when they take turns, shown between the deal and the question it is for.
 */
export type Cover = "dealing" | "shuffling" | "toast" | "picking" | "starter" | "turn" | null;

export function intentFor(control: Control, cover: Cover, onQuestion: boolean, deep = false): Intent {
  switch (cover) {
    case "dealing":
    case "turn":
      // The card on its way is the answer to Start: a press shows it now instead of using up a card nobody saw. In
      // Friends and Couples there is no follow-up to show until the question is there.
      if (control.kind === "start" || control.kind === "hold" || control.kind === "turn") return { kind: "skip" };
      if (control.kind === "press" && deep) return { kind: "skip" };
      break;
    case "shuffling":
      // The deck starts over and the deal follows: anything but Back goes straight on to it.
      return control.kind === "back" ? { kind: "decks" } : { kind: "deal" };
    case "picking":
    case "starter":
      // OK picks again; any other control puts the name away and does its job as always.
      if (control.kind === "press") return { kind: "pick" };
      break;
  }
  switch (control.kind) {
    case "turn":
      return onQuestion ? { kind: "line", delta: control.delta } : { kind: "deck", delta: control.delta };
    case "start":
      return { kind: "deal" };
    case "press":
      return onQuestion && deep ? { kind: "follow" } : { kind: "pick" };
    case "hold":
      return onQuestion ? { kind: "keep" } : { kind: "pick" };
    case "back":
      return onQuestion ? { kind: "decks" } : { kind: "leave" };
  }
}
