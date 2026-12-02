// What the app remembers between launches, in the bar's localStorage: which cards of each deck were dealt, the deck
// the wheel was on, the round of who starts, the kept questions, and whether the first launch's hint was shown.
// Everything read back is checked; anything that does not fit starts fresh. Writes are rare, as every one rewrites
// the bar's flash: kept questions at once, the rest through a Saver, at the first change and then at most every 2 s.
import { fresh, isMarks, type Marks } from "./bag.ts";
import { COUPLES, COUPLES_VERSION, FAMILY, FRIENDS, FRIENDS_VERSION, STARTERS, VERSION, type Deck } from "./decks.ts";
import { MAX_KEPT, readKept, writeKept, type Kept } from "./keepers.ts";
import type { Seating } from "./starter.ts";
import { createTimer } from "./timer.ts";

const STATE_KEY = "state";
const KEPT_KEY = "kept";
const HINT_KEY = "hint-seen";
/** Friends and Couples share one tip: OK on a question shows its follow-up. */
const FOLLOW_HINT_KEY = "follow-hint-seen";

/** One edition's place on the deck list and record of dealt cards. */
export interface Side {
  /** Where the wheel was on the list of decks. */
  place: number;
  /** For each deck, which of its cards were dealt. */
  used: Marks[];
}

/** Family's side sits at the top, as it did before the other editions came; Friends and Couples have their own. */
export interface Saved extends Side {
  friends: Side;
  couples: Side;
  seating: Seating;
  /** Which ways of picking who starts were used, when no names are set. */
  rulesUsed: Marks;
}

function freshState(): Saved {
  return {
    place: 0,
    used: FAMILY.map((deck) => fresh(deck.cards.length)),
    friends: { place: 0, used: FRIENDS.map((deck) => fresh(deck.cards.length)) },
    couples: { place: 0, used: COUPLES.map((deck) => fresh(deck.cards.length)) },
    seating: { names: "", started: "", turn: 0 },
    rulesUsed: fresh(STARTERS.length),
  };
}

/** The fields of a saved object, by name; null for anything that is not an object. */
function fieldsOf(value: unknown): Map<string, unknown> | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  return new Map<string, unknown>(Object.entries(value));
}

function wholeNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function parse(key: string): unknown {
  try {
    const text = localStorage.getItem(key);
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

export function loadState(): Saved {
  const out = freshState();
  const saved = fieldsOf(parse(STATE_KEY));
  if (saved === null) return out;
  out.place = wholeNumber(saved.get("place")) ?? 0;
  const seating = fieldsOf(saved.get("seating"));
  const names = seating?.get("names");
  const started = seating?.get("started");
  if (typeof names === "string" && typeof started === "string") {
    out.seating = { names, started, turn: wholeNumber(seating?.get("turn")) ?? 0 };
  }
  const rulesUsed = saved.get("rulesUsed");
  if (isMarks(rulesUsed, STARTERS.length)) out.rulesUsed = rulesUsed;
  // A record of dealt cards is for one set of questions: after they change, that edition's decks start over.
  if (saved.get("version") === VERSION) out.used = usedRows(saved.get("used"), FAMILY);
  out.friends = readSide(saved.get("friends"), FRIENDS_VERSION, FRIENDS);
  out.couples = readSide(saved.get("couples"), COUPLES_VERSION, COUPLES);
  return out;
}

/** An edition's saved side: its place, and its dealt cards when they are for today's questions. */
function readSide(value: unknown, version: number, decks: readonly Deck[]): Side {
  const side = fieldsOf(value);
  return {
    place: wholeNumber(side?.get("place")) ?? 0,
    used: side?.get("version") === version ? usedRows(side.get("used"), decks) : decks.map((deck) => fresh(deck.cards.length)),
  };
}

/** The saved rows of dealt cards, each checked against its deck; a fresh row for any that does not fit. */
function usedRows(value: unknown, decks: readonly Deck[]): Marks[] {
  const rows: readonly unknown[] = Array.isArray(value) ? value : [];
  return decks.map((deck, i) => {
    const row = rows[i];
    return isMarks(row, deck.cards.length) ? row : fresh(deck.cards.length);
  });
}

export function saveState(saved: Saved): void {
  localStorage.setItem(
    STATE_KEY,
    JSON.stringify({
      version: VERSION,
      ...saved,
      friends: { version: FRIENDS_VERSION, ...saved.friends },
      couples: { version: COUPLES_VERSION, ...saved.couples },
    }),
  );
}

/**
 * Saving without losing a change: the first change is written at once, and changes that follow are written together
 * at most every `gapMs`. An app closed from outside (another app started, the mode selector) gets no word, so at
 * most the last `gapMs` of changes can be lost, and a run of changes still costs only a few flash writes.
 */
export interface Saver {
  /** Something changed: written now, or with the next write a moment later. */
  soon(): void;
  /** Writes anything not yet written, at once (when the app is left). */
  now(): void;
}

export function createSaver(save: () => void, gapMs: number, report: (err: unknown) => void, clock: () => number = Date.now): Saver {
  const timer = createTimer();
  let dirty = false;
  let lastWrite = -Infinity;
  const now = (): void => {
    timer.cancel();
    if (!dirty) return;
    dirty = false;
    lastWrite = clock();
    try {
      save();
    } catch (err) {
      report(err);
    }
  };
  return {
    soon() {
      dirty = true;
      if (timer.pending) return;
      const wait = lastWrite + gapMs - clock();
      if (wait <= 0) now();
      else timer.start(wait, now);
    },
    now,
  };
}

export function loadKept(): Kept[] {
  const saved = parse(KEPT_KEY);
  if (!Array.isArray(saved)) return [];
  const out: Kept[] = [];
  for (const entry of saved) {
    const kept = readKept(entry);
    if (kept !== null && out.length < MAX_KEPT) out.push(kept);
  }
  return out;
}

export function saveKept(list: readonly Kept[], report: (err: unknown) => void): void {
  write(KEPT_KEY, JSON.stringify(list.map(writeKept)), report);
}

/** Whether the first launch's tips were shown; in Friends and Couples (`deep`), the tip about follow-ups. */
export function hintSeen(deep = false): boolean {
  try {
    return localStorage.getItem(deep ? FOLLOW_HINT_KEY : HINT_KEY) !== null;
  } catch {
    return true;
  }
}

export function markHintSeen(report: (err: unknown) => void, deep = false): void {
  write(deep ? FOLLOW_HINT_KEY : HINT_KEY, "1", report);
}

/** A write that reports a failure instead of stopping the app: what was not saved only comes back next time. */
function write(key: string, value: string, report: (err: unknown) => void): void {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    report(err);
  }
}
