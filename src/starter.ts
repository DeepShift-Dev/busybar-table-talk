// Who answers first. Two ways, both fair:
//
// - OK picks: a pick at random in which everyone starts once before anyone starts twice (with no names, the same
//   goes for the rules such as "The youngest").
// - Take turns: the names in the order typed, one per question.
//
// New names at the table begin a new round of both.
import { fresh, mark, pickOpen, type Dice, type Marks } from "./bag.ts";

export interface Seating {
  /** The names these marks and this turn belong to, as one text. */
  readonly names: string;
  /** Who has started in this round of picks. */
  readonly started: Marks;
  /** Whose turn is next, as a place in the names. */
  readonly turn: number;
}

/** The seating for these names: the saved one if the names are the same, else a new round. */
export function seatingFor(names: readonly string[], saved: Seating): Seating {
  const key = names.join(",");
  return saved.names === key ? saved : { names: key, started: fresh(names.length), turn: 0 };
}

/**
 * A pick from `choices` where each comes up once before any comes twice. `used` marks this round; a new round
 * does not open with `last`, the one picked just before.
 */
export function fairPick(choices: readonly string[], used: Marks, last: string, dice: Dice): { at: number; used: Marks } {
  let round = used.length === choices.length ? used : fresh(choices.length);
  let at = pickOpen(round, null, dice);
  if (at < 0) {
    round = fresh(choices.length);
    at = pickOpen(round, null, dice);
    if (choices[at] === last && choices.length > 1) at = pickOpen(mark(round, at), null, dice);
  }
  return { at, used: mark(round, at) };
}

/** Taking turns: whose turn this question is, and the seating after it. */
export function nextTurn(names: readonly string[], seating: Seating): { name: string; seating: Seating } {
  const at = seating.turn % names.length;
  return { name: names[at], seating: { ...seating, turn: (at + 1) % names.length } };
}

/** Who answers first, picked fairly: a name, or a rule when no names are set; with the marks to save after. */
export interface Pick {
  readonly value: string;
  readonly isName: boolean;
  /** For the back display. */
  readonly line: string;
  readonly seating: Seating;
  readonly rulesUsed: Marks;
}

export function pickFirst(names: readonly string[], rules: readonly string[], seating: Seating, rulesUsed: Marks, last: string, dice: Dice): Pick {
  if (names.length > 0) {
    const current = seatingFor(names, seating);
    const pick = fairPick(names, current.started, last, dice);
    const value = names[pick.at];
    return { value, isName: true, line: `${value} starts`, seating: { ...current, started: pick.used }, rulesUsed };
  }
  const pick = fairPick(rules, rulesUsed, last, dice);
  const value = rules[pick.at];
  return { value, isName: false, line: `Starts: ${value}`, seating, rulesUsed: pick.used };
}
