// The questions a table kept. They are kept by their words and their deck's key, not by a place in a deck, so they
// survive changes to QUESTIONS.md; a kept question whose deck is gone still shows, and can still be let go.
import type { Dice } from "./bag.ts";

export interface Kept {
  /** The key of the deck it was dealt from. */
  readonly deck: string;
  /** Its lines, as in decks.ts. */
  readonly text: string;
}

export const MAX_KEPT = 48;

/** How a kept question is saved: its deck's key, a colon, its text. */
export function writeKept(kept: Kept): string {
  return `${kept.deck}:${kept.text}`;
}

/** A kept question as saved; null for anything else. */
export function readKept(saved: unknown): Kept | null {
  if (typeof saved !== "string") return null;
  const cut = saved.indexOf(":");
  if (cut <= 0 || cut === saved.length - 1) return null;
  return { deck: saved.slice(0, cut), text: saved.slice(cut + 1) };
}

function same(a: Kept, b: Kept): boolean {
  return a.deck === b.deck && a.text === b.text;
}

export function isKept(list: readonly Kept[], question: Kept): boolean {
  return list.some((each) => same(each, question));
}

export type KeepOutcome = "kept" | "let go" | "full";

/** Hold OK on a question: kept if it was not, let go if it was, refused when the list is full. */
export function toggleKept(list: readonly Kept[], question: Kept): { list: readonly Kept[]; outcome: KeepOutcome } {
  if (isKept(list, question)) return { list: list.filter((each) => !same(each, question)), outcome: "let go" };
  if (list.length >= MAX_KEPT) return { list, outcome: "full" };
  return { list: [...list, question], outcome: "kept" };
}

/**
 * A round of the kept questions: each once, shuffled, as places in the list, the next one last. It does not open
 * with the question on the display (`showing`, a place in the list, or -1).
 */
export function keeperRound(count: number, showing: number, dice: Dice): number[] {
  const round: number[] = [];
  for (let i = 0; i < count; i += 1) round.push(i);
  for (let i = count - 1; i > 0; i -= 1) {
    const j = dice.below(i + 1);
    [round[i], round[j]] = [round[j], round[i]];
  }
  if (count > 1 && round[count - 1] === showing) [round[0], round[count - 1]] = [round[count - 1], round[0]];
  return round;
}
