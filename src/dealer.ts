// Which question comes next. The rules of the deal, with nothing of the bar in them: the record of dealt cards and
// the dice go in, the choice comes out.
//
// - No card comes again until its deck is used up; then the deck starts over.
// - Mix draws from every deck at once, each card left as likely as any other.
// - Cards can be held back for now: in Friends and Couples, the ones of other rounds. The caller says which, a row
//   of marks per deck.
// - A deck that has just started over does not open with the card on the display.
import { countAll, countOpen, mark, pickOpen, type Dice, type Marks } from "./bag.ts";
import type { Deck } from "./decks.ts";

/** Where to deal from: a deck by its place in the list of decks, or all of them. */
export type Source = number | "mix";

export type Deal =
  | { readonly kind: "card"; readonly deck: number; readonly card: number }
  | { readonly kind: "used up"; readonly decks: readonly number[] };

export interface Table {
  readonly decks: readonly Deck[];
  /** For each deck, which of its cards were dealt. */
  readonly used: readonly Marks[];
  /** For each deck, the cards held back for now ("1"); null when none is. */
  readonly held: readonly (Marks | null)[];
}

function heldBack(table: Table, deck: number): Marks | null {
  return table.held[deck] ?? null;
}

/** How many cards of a deck can still be dealt. */
export function cardsLeft(table: Table, deck: number): number {
  return countOpen(table.used[deck], heldBack(table, deck));
}

/** How many cards a deck deals from at all, with what is held back as it is. */
export function cardsIn(table: Table, deck: number): number {
  return countAll(table.used[deck], heldBack(table, deck));
}

/** The decks a source deals from. */
function decksOf(table: Table, from: Source): number[] {
  return from === "mix" ? table.decks.map((_deck, i) => i) : [from];
}

/** The next card from a source, or the decks that must start over first. `showing` is the card on the display. */
export function chooseDeal(table: Table, from: Source, showing: string | null, dice: Dice): Deal {
  const decks = decksOf(table, from);
  const left = decks.map((deck) => cardsLeft(table, deck));
  const total = left.reduce((sum, n) => sum + n, 0);
  if (total === 0) return { kind: "used up", decks };
  // A throw over every card left, then the deck it lands in: each card is as likely as any other.
  let skip = dice.below(total);
  let place = 0;
  while (skip >= left[place]) {
    skip -= left[place];
    place += 1;
  }
  const deck = decks[place];
  const used = table.used[deck];
  const held = heldBack(table, deck);
  let card = pickOpen(used, held, dice);
  if (table.decks[deck].cards[card] === showing && left[place] > 1) card = pickOpen(mark(used, card), held, dice);
  return { kind: "card", deck, card };
}
