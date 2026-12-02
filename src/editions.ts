// The three editions of Table Talk in one app. Family: the bright decks, for all ages. Friends: grown-ups' questions,
// each with a follow-up, dealt in rounds that deepen through the evening, bright and lively. Couples: the same rounds
// and follow-ups for two, by candlelight with colour in it. Pure.
import { fresh, type Marks } from "./bag.ts";
import { deepEdition, type Edition } from "./config.ts";
import { COUPLES, FAMILY, FRIENDS, type Deck } from "./decks.ts";
import type { Table } from "./dealer.ts";
import type { Kept } from "./keepers.ts";

export interface EditionLook {
  readonly decks: readonly Deck[];
  /** The colour of a question's words. */
  readonly ink: string;
  /** The icon of Mix on the deck list, and of the edition's own cards (its launch, a new round, a follow-up). */
  readonly mixIcon: string;
  readonly cardIcon: string;
  /** The colour of the edition's own cards' words. */
  readonly accent: string;
  /** How much longer each line of a long question stays: Couples is unhurried. */
  readonly pace: number;
  readonly title: string;
  /** The title card at every launch: which edition is loading, in its own look, so nobody lands in it unawares. */
  readonly intro: { readonly title: string; readonly note: string };
}

export const EDITIONS: Record<Edition, EditionLook> = {
  family: { decks: FAMILY, ink: "#FFF0D8FF", mixIcon: "family", cardIcon: "family", accent: "#FFFFFFFF", pace: 1, title: "Table Talk", intro: { title: "Family", note: "edition" } },
  friends: {
    decks: FRIENDS, ink: "#FFFFFFFF", mixIcon: "friends", cardIcon: "friends", accent: "#FFC83DFF", pace: 1,
    title: "Table Talk Friends", intro: { title: "Friends", note: "edition" },
  },
  couples: {
    decks: COUPLES, ink: "#FFD8A8FF", mixIcon: "candles", cardIcon: "candle", accent: "#FFB050FF", pace: 1.2,
    title: "Table Talk Couples", intro: { title: "Couples", note: "edition" },
  },
};

/** The rounds of a Friends or Couples sitting, and how many questions each lasts before the next. */
export const ROUNDS = ["Warm-up", "Deeper", "Deepest"] as const;
export const QUESTIONS_PER_ROUND = 5;

/** The round a sitting is in after `dealt` questions: it deepens, then stays at the deepest. */
export function roundAfter(dealt: number): number {
  return Math.min(ROUNDS.length - 1, Math.floor(dealt / QUESTIONS_PER_ROUND));
}

/** The cards of a deck outside a round, held back while the sitting is in it. */
export function outsideRound(deck: Deck, round: number): Marks {
  let held = "";
  for (let i = 0; i < deck.cards.length; i += 1) held += deck.rounds[i] === String(round + 1) ? "0" : "1";
  return held;
}

/**
 * The tables to deal from, best first. Family: one. Friends and Couples: the round's cards first, then any card, so
 * a deck used up in its round goes on.
 */
export function tablesFor(edition: Edition, used: readonly Marks[], round: number): Table[] {
  const decks = EDITIONS[edition].decks;
  const all: Table = { decks, used, held: decks.map(() => null) };
  if (!deepEdition(edition)) return [all];
  return [{ decks, used, held: decks.map((deck) => outsideRound(deck, round)) }, all];
}

/** A fresh record of dealt cards for an edition's decks. */
export function freshUsed(edition: Edition): Marks[] {
  return EDITIONS[edition].decks.map((deck) => fresh(deck.cards.length));
}

/** The kept questions an edition shows: its own decks', and in Family any whose deck is in no edition now. */
export function keptIn(kept: readonly Kept[], edition: Edition): Kept[] {
  const own = new Set(EDITIONS[edition].decks.map((deck) => deck.key));
  const known = new Set([...FAMILY, ...FRIENDS, ...COUPLES].map((deck) => deck.key));
  return kept.filter((each) => own.has(each.deck) || (edition === "family" && !known.has(each.deck)));
}
