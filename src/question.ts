// What Start deals: the next question from the place the wheel is on, or why there is none. Pure: the record of
// dealt cards, the kept questions and the dice go in; the question, or what to do instead, comes out.
import type { Dice } from "./bag.ts";
import { chooseDeal, type Table } from "./dealer.ts";
import type { Deck } from "./decks.ts";
import { keeperRound, type Kept } from "./keepers.ts";
import { sourceAt } from "./places.ts";
import { RED, WHITE } from "./palette.ts";
import type { CardView } from "./views.ts";

/** The question on the display: how it and its follow-up are drawn, what it is kept as, its deck (-1: Keepers). */
export interface Showing {
  readonly view: CardView;
  /** Friends and Couples: the follow-up OK reveals; null in Family. */
  readonly follow: CardView | null;
  readonly kept: Kept;
  readonly deck: number;
}

export type Dealt =
  /** A question; `card` is the place in its deck to mark as dealt (none for a kept one). */
  | { readonly kind: "question"; readonly showing: Showing; readonly card?: number }
  /** The place is used up: these decks start over, and the shuffle shows in this colour. */
  | { readonly kind: "used up"; readonly decks: readonly number[]; readonly color: string }
  | { readonly kind: "no keepers" };

/** A question as shown, with its follow-up when its deck has them. `ink` is the colour of the words. */
function showingOf(deck: Deck | undefined, text: string, kept: Kept, index: number, ink: string): Showing {
  const name = deck?.name ?? "Keepers";
  const color = deck?.color ?? RED;
  const deal = index < 0 ? "keep" : (deck?.key ?? "keep");
  const card = deck === undefined ? -1 : deck.cards.indexOf(text);
  const follow = deck !== undefined && card >= 0 ? deck.follows[card] : undefined;
  return {
    view: { text, deckName: name, color, deal, ink },
    follow: follow === undefined ? null : { text: follow, deckName: name, color, deal, ink: color },
    kept,
    deck: index,
  };
}

/**
 * The next question. `tables` are the ways to deal, best first (Friends and Couples: this round's cards, then any); `queue` is
 * the round of kept questions still to come (places in `kept`, the next one last), returned with the question.
 */
export function nextQuestion(
  place: number,
  tables: readonly Table[],
  kept: readonly Kept[],
  queue: readonly number[],
  showing: string | null,
  dice: Dice,
  ink: string,
): { dealt: Dealt; queue: readonly number[] } {
  const decks = tables[0].decks;
  const source = sourceAt(place, decks.length);
  if (source === null) return dealKept(kept, queue, showing, decks, dice, ink);
  for (const table of tables) {
    const choice = chooseDeal(table, source, showing, dice);
    if (choice.kind === "used up") continue;
    const deck = decks[choice.deck];
    const text = deck.cards[choice.card];
    return { dealt: { kind: "question", showing: showingOf(deck, text, { deck: deck.key, text }, choice.deck, ink), card: choice.card }, queue };
  }
  const all = source === "mix" ? decks.map((_deck, i) => i) : [source];
  return { dealt: { kind: "used up", decks: all, color: source === "mix" ? WHITE : decks[source].color }, queue };
}

/** A question from Keepers: each kept one once a round, in a new order every round. */
function dealKept(
  kept: readonly Kept[],
  queue: readonly number[],
  showing: string | null,
  decks: readonly Deck[],
  dice: Dice,
  ink: string,
): { dealt: Dealt; queue: readonly number[] } {
  if (kept.length === 0) return { dealt: { kind: "no keepers" }, queue: [] };
  const round = queue.length > 0 ? [...queue] : keeperRound(kept.length, kept.findIndex((each) => each.text === showing), dice);
  const question = kept[round.pop() ?? 0];
  const deck = decks.find((each) => each.key === question.deck);
  return { dealt: { kind: "question", showing: showingOf(deck, question.text, question, -1, ink) }, queue: round };
}
