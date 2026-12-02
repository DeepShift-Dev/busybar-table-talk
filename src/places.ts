// The list the wheel goes through on the deck screen: Mix, every deck, Keepers. Pure: where each place deals from,
// and what the displays say about it.
import { cardsIn, cardsLeft, type Source, type Table } from "./dealer.ts";
import { MAX_KEPT } from "./keepers.ts";
import { RED, WHITE } from "./palette.ts";
import type { DeckView } from "./views.ts";

export const MIX = 0;
export const PLACES = (decks: number): number => decks + 2;
export const keepersAt = (decks: number): number => decks + 1;

/** The place after turning the wheel by `delta` clicks, round and round. */
export function turnPlace(place: number, delta: number, decks: number): number {
  const count = PLACES(decks);
  return (((place + delta) % count) + count) % count;
}

/** What a place deals from; null for Keepers, which deals the kept questions. */
export function sourceAt(place: number, decks: number): Source | null {
  if (place === MIX) return "mix";
  return place === keepersAt(decks) ? null : place - 1;
}

/** A place as the displays show it: its name and icon, and how many cards it has left. `mixIcon` is the edition's. */
export function placeView(place: number, table: Table, keptCount: number, mixIcon = "family"): DeckView {
  const source = sourceAt(place, table.decks.length);
  if (source === null) {
    const none = keptCount === 0;
    return {
      key: "keep",
      name: "Keepers",
      color: RED,
      note: none ? "none yet" : `${keptCount} kept`,
      count: none ? "No questions kept yet" : `${keptCount} of ${MAX_KEPT} places used`,
      about: "Hold OK on a question",
    };
  }
  const decks = source === "mix" ? table.decks.map((_deck, i) => i) : [source];
  const left = decks.reduce((sum, i) => sum + cardsLeft(table, i), 0);
  const all = decks.reduce((sum, i) => sum + cardsIn(table, i), 0);
  const counts = { note: `${left} left`, count: `${left} of ${all} questions left` };
  if (source === "mix") return { key: mixIcon, name: "Mix", color: WHITE, about: "Every deck, shuffled together", ...counts };
  const deck = table.decks[source];
  return { key: deck.key, name: deck.name, color: deck.color, about: deck.about, ...counts };
}
