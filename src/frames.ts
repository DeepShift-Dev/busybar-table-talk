// What the displays show for the state the app is in: the deck list or a question, and what covers it for a moment.
import { deepEdition, type Config } from "./config.ts";
import { EDITIONS, ROUNDS } from "./editions.ts";
import { cardsIn, cardsLeft, type Table } from "./dealer.ts";
import { isKept, type Kept } from "./keepers.ts";
import { placeView } from "./places.ts";
import type { Showing } from "./question.ts";
import type { Element } from "./screen.ts";
import {
  cardBack,
  cardFront,
  dealFront,
  decksBack,
  decksFront,
  helpLines,
  pickingFront,
  starterFront,
  tipFront,
  toastFront,
  type DeckView,
  type Pair,
  type TipSet,
  type Toast,
} from "./views.ts";

/** What covers the deck list or the question for a moment. */
export type Overlay =
  | { readonly kind: "tip"; readonly set: TipSet; readonly card: number }
  | { readonly kind: "dealing" }
  | { readonly kind: "shuffling"; readonly toast: Toast }
  | { readonly kind: "toast"; readonly toast: Toast }
  | { readonly kind: "picking" }
  | { readonly kind: "starter"; readonly value: string; readonly isName: boolean }
  /** Taking turns: the next name, shown between the deal and the question it is for. */
  | { readonly kind: "turn"; readonly value: string };

/** Everything the two displays are drawn from. */
export interface Scene {
  readonly overlay: Overlay | null;
  readonly showing: Showing | null;
  /** How far a long question has rolled up, and a pixel more or less while a turn past its end nudges it. */
  readonly offset: number;
  /** Counts deals, so each deal's animation starts afresh. */
  readonly deals: number;
  readonly place: number;
  readonly table: Table;
  readonly kept: readonly Kept[];
  readonly config: Config;
  /** Who starts on the question showing, for the back display. */
  readonly starter: string;
  /** Friends and Couples: the round of the sitting, and whether the follow-up shows instead of the question. */
  readonly round: number;
  readonly following: boolean;
  /** The bar's address on its network, for where to type the names; null until (or unless) the bar gives it. */
  readonly address: string | null;
}

const placeOf = (scene: Scene): DeckView => placeView(scene.place, scene.table, scene.kept.length, EDITIONS[scene.config.edition].mixIcon);

/** The question, or in Friends and Couples its follow-up once OK revealed it. */
const cardOf = (showing: Showing, following: boolean) => (following && showing.follow !== null ? showing.follow : showing.view);

export function frontOf(scene: Scene): Element[] {
  const { overlay, showing } = scene;
  switch (overlay?.kind) {
    case "tip":
      return tipFront(overlay.set, overlay.card);
    case "toast":
    case "shuffling":
      return toastFront(overlay.toast);
    case "picking":
      return pickingFront();
    case "starter":
      return starterFront(overlay.value, overlay.isName);
    case "turn":
      return starterFront(overlay.value, true);
  }
  if (showing === null) return decksFront(placeOf(scene));
  return overlay?.kind === "dealing" ? dealFront(showing.view, scene.deals) : cardFront(cardOf(showing, scene.following), scene.offset);
}

const BACK_LEAVE: Pair = ["Back", "leave"];
/** Back on a question goes one level up, to the deck list: named, as other apps name where Back goes. */
const BACK_UP: Pair = ["Back", "decks"];

/** The back display's help line on the deck list. */
export const DECKS_HELP = helpLines([["Start", "deal"], ["OK", "who starts"], ["Turn", "deck"]], [BACK_LEAVE]);

/** The help lines behind a question: what OK does in the edition. The scroll bar shows a long question turns. */
export function cardHelp(deep: boolean, hasFollow: boolean, following: boolean, kept: boolean): readonly string[] {
  const buttons: Pair[] = [["Start", "next"]];
  if (!deep) buttons.push(["OK", "who starts"]);
  else if (hasFollow) buttons.push(["OK", following ? "question" : "follow-up"]);
  return helpLines(buttons, [["Hold OK", kept ? "let go" : "keep"], BACK_UP]);
}

export function backOf(scene: Scene): Element[] {
  const { showing, table, config } = scene;
  const deep = deepEdition(config.edition);
  if (showing === null) {
    const status = deep ? `round: ${ROUNDS[scene.round]}` : "all ages";
    return decksBack(placeOf(scene), EDITIONS[config.edition].title, status, config.names, scene.address, DECKS_HELP);
  }
  const left = showing.deck < 0 ? `${scene.kept.length} kept` : `${cardsLeft(table, showing.deck)} of ${cardsIn(table, showing.deck)} left`;
  const following = scene.following && showing.follow !== null;
  const card = cardOf(showing, scene.following);
  const kept = isKept(scene.kept, showing.kept);
  const help = cardHelp(deep, showing.follow !== null, following, kept);
  return cardBack(card, following ? "follow-up" : left, scene.starter, kept, help);
}
