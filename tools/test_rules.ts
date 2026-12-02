// Tests for Table Talk's rules, run outside the bar with Node 23 or newer (it runs TypeScript as it is):
//
//     npm test        (or: node tools/test_rules.ts)
//
// They cover the pure modules: dealing without repeats (bag.ts, dealer.ts, question.ts), the deck list
// (places.ts), who starts (starter.ts), the kept questions (keepers.ts), what a control means (controls.ts,
// input.ts), rolling a long question (roll.ts), the settings (config.ts) and text fitting (fonts.ts).
import assert from "node:assert/strict";
import { countOpen, createDice, fresh, isMarks, mark, pickOpen } from "../src/bag.ts";
import { readConfig, readNames } from "../src/config.ts";
import { HOLD_REPEATS, createControls } from "../src/controls.ts";
import { cardsIn, cardsLeft, chooseDeal, type Table } from "../src/dealer.ts";
import { COUPLES, FAMILY as DECKS, FRIENDS, STARTERS } from "../src/decks.ts";
import { EDITIONS, ROUNDS, keptIn, outsideRound, roundAfter, tablesFor } from "../src/editions.ts";
import { MAX_KEPT, isKept, keeperRound, readKept, toggleKept, writeKept, type Kept } from "../src/keepers.ts";
import { fairPick, nextTurn, pickFirst, seatingFor } from "../src/starter.ts";
import { intentFor } from "../src/input.ts";
import { MIX, PLACES, keepersAt, placeView, sourceAt, turnPlace } from "../src/places.ts";
import { nextQuestion } from "../src/question.ts";
import { nextStop, stayAt } from "../src/roll.ts";
import { advance, textWidth, wrap } from "../src/fonts.ts";
import { DECKS_HELP, cardHelp } from "../src/frames.ts";
import { tipsFor } from "../src/opening.ts";
import { NEW_SITTING, atDecks, picked, presented, restarted } from "../src/sitting.ts";
import { createSaver } from "../src/store.ts";
import { BACK_ROOM, BUTTON_BLUE, LINE_STEP, TIPS, TOASTS, WHITE, cardFront, controlLine, helpLines, introCard, maxOffset, rollStep, starterFront, tipFront, toastFront, whereNames, type TipSet } from "../src/views.ts";

let passed = 0;
function test(name: string, run: () => void): void {
  run();
  passed += 1;
  console.log(`  ok  ${name}`);
}

const dice = createDice(1);
const INK = "#FFFFFFFF";
const freshTable = (): Table => tablesFor("family", DECKS.map((deck) => fresh(deck.cards.length)), 0)[0];

/** Deals from a source until it is used up; the cards dealt, as "deck/card". */
function dealAll(table: Table, from: number | "mix"): string[] {
  const used = [...table.used];
  const dealt: string[] = [];
  for (;;) {
    const choice = chooseDeal({ ...table, used }, from, null, dice);
    if (choice.kind === "used up") return dealt;
    used[choice.deck] = mark(used[choice.deck], choice.card);
    dealt.push(`${choice.deck}/${choice.card}`);
  }
}

test("a row of marks deals every place once, then none", () => {
  let row = fresh(5);
  const seen = new Set<number>();
  for (let i = 0; i < 5; i += 1) {
    const at = pickOpen(row, null, dice);
    seen.add(at);
    row = mark(row, at);
  }
  assert.equal(seen.size, 5);
  assert.equal(pickOpen(row, null, dice), -1);
  assert.ok(isMarks(row, 5) && !isMarks("01x", 3) && !isMarks("01", 3));
});

test("a deck deals each of its cards once before it is used up", () => {
  const dealt = dealAll(freshTable(), 0);
  assert.equal(dealt.length, DECKS[0].cards.length);
  assert.equal(new Set(dealt).size, dealt.length);
});

test("Mix deals every card of every deck once", () => {
  const dealt = dealAll(freshTable(), "mix");
  const total = DECKS.reduce((sum, deck) => sum + deck.cards.length, 0);
  assert.equal(dealt.length, total);
  assert.equal(new Set(dealt).size, total);
});

test("Family: every card of every deck is dealt, for all ages", () => {
  const table = freshTable();
  for (const [i, deck] of DECKS.entries()) {
    const dealt = dealAll(table, i);
    assert.equal(dealt.length, deck.cards.length, deck.name);
    assert.equal(cardsLeft(table, i), countOpen(fresh(deck.cards.length), null));
  }
});

test("a used-up source says which decks must start over", () => {
  const table: Table = { ...freshTable(), used: DECKS.map((deck) => "1".repeat(deck.cards.length)) };
  assert.deepEqual(chooseDeal(table, 2, null, dice), { kind: "used up", decks: [2] });
  assert.equal(chooseDeal(table, "mix", null, dice).kind, "used up");
});

test("a deck that starts over does not open with the card on the display", () => {
  for (let i = 0; i < 50; i += 1) {
    const choice = chooseDeal(freshTable(), 1, DECKS[1].cards[0], createDice(i));
    assert.ok(choice.kind === "card" && choice.card !== 0);
  }
});

test("a fair pick: everyone once before anyone twice, and a new round does not open with the last", () => {
  const names = ["Nora", "Ivy", "Mom", "Dad"];
  let used = fresh(names.length);
  let last = "";
  for (let round = 0; round < 20; round += 1) {
    const seen = new Set<string>();
    for (let i = 0; i < names.length; i += 1) {
      const pick = fairPick(names, used, last, dice);
      if (i === 0 && round > 0) assert.notEqual(names[pick.at], last);
      seen.add(names[pick.at]);
      used = pick.used;
      last = names[pick.at];
    }
    assert.equal(seen.size, names.length);
  }
  assert.ok(STARTERS.length > 0);
});

test("taking turns goes round in the order typed; new names start a new round", () => {
  const names = ["Nora", "Ivy", "Mom"];
  let seating = seatingFor(names, { names: "", started: "", turn: 0 });
  const order: string[] = [];
  for (let i = 0; i < 4; i += 1) {
    const turn = nextTurn(names, seating);
    order.push(turn.name);
    seating = turn.seating;
  }
  assert.deepEqual(order, ["Nora", "Ivy", "Mom", "Nora"]);
  assert.equal(seatingFor(names, seating), seating);
  assert.equal(seatingFor(["Ann", "Bo"], seating).turn, 0);
});

test("keepers: keep, let go, refuse when full, read back what was saved", () => {
  const question: Kept = { deck: "big", text: "What makes|a good leader?" };
  const once = toggleKept([], question);
  assert.equal(once.outcome, "kept");
  assert.ok(isKept(once.list, question));
  assert.equal(toggleKept(once.list, question).outcome, "let go");
  const full = Array.from({ length: MAX_KEPT }, (_x, i) => ({ deck: "silly", text: `Q${i}` }));
  assert.equal(toggleKept(full, question).outcome, "full");
  assert.deepEqual(readKept(writeKept(question)), question);
  assert.equal(readKept("nokey"), null);
  assert.equal(readKept(":text"), null);
  assert.equal(readKept(42), null);
});

test("a round of keepers holds each once and does not open with the one on the display", () => {
  for (let i = 0; i < 30; i += 1) {
    const round = keeperRound(5, 2, createDice(i));
    assert.deepEqual([...round].sort(), [0, 1, 2, 3, 4]);
    assert.notEqual(round[round.length - 1], 2);
  }
});

test("controls: a short or slow OK is a press, holding OK about 0.75 s is a hold", () => {
  const read = createControls();
  assert.deepEqual(read({ key: "ok", action: "press" }), null);
  assert.deepEqual(read({ key: "ok", action: "short" }), { kind: "press" });
  read({ key: "ok", action: "release" });
  // Slow: called long, released before the hold.
  read({ key: "ok", action: "press" });
  assert.equal(read({ key: "ok", action: "long" }), null);
  assert.equal(read({ key: "ok", action: "repeat" }), null);
  assert.deepEqual(read({ key: "ok", action: "release" }), { kind: "press" });
  // Held.
  read({ key: "ok", action: "press" });
  read({ key: "ok", action: "long" });
  const answers = Array.from({ length: HOLD_REPEATS + 2 }, () => read({ key: "ok", action: "repeat" }));
  assert.deepEqual(answers.filter((each) => each !== null), [{ kind: "hold" }]);
  assert.equal(read({ key: "ok", action: "release" }), null);
  // Start held a little is still Start; Back counts only when short.
  read({ key: "start", action: "long" });
  assert.deepEqual(read({ key: "start", action: "release" }), { kind: "start" });
  read({ key: "back", action: "long" });
  assert.equal(read({ key: "back", action: "release" }), null);
  assert.deepEqual(read({ key: "encoder", action: "counterclockwise", delta: -1 }), { kind: "turn", delta: -1 });
});

test("settings: names cleaned, defaults for anything strange", () => {
  assert.deepEqual(readNames(" Nora, Ivy ,,Nora, Grandmother, Zoë "), ["Nora", "Ivy", "Grandmot", "Zo"]);
  assert.deepEqual(readConfig({}), { edition: "family", names: [], turns: false, lineMs: 2000, sounds: true, tipsAlways: false });
  assert.equal(readConfig({ edition: "friends" }).edition, "friends");
  assert.equal(readConfig({ edition: "couples" }).edition, "couples");
  // The old Adults edition, or anything else: Family.
  assert.equal(readConfig({ edition: "adults" }).edition, "family");
  assert.equal(readConfig({ tips: "always" }).tipsAlways, true);
  assert.equal(readConfig({ tips: "sometimes" }).tipsAlways, false);
  assert.equal(readConfig({ pace: "wheel", turns: "turns" }).lineMs, 0);
  assert.equal(readConfig({ pace: "fast" }).lineMs, 1500);
  assert.equal(readConfig({ pace: "warp" }).lineMs, 2000);
});

test("fonts: widths and wrapping as the tool measures them", () => {
  assert.equal(textWidth("", "small"), 0);
  assert.ok(textWidth("Would you rather", "small") <= 70);
  for (const deck of DECKS) {
    for (const card of deck.cards) {
      const lines = card.split("|");
      assert.ok(lines.length >= 1 && lines.length <= 4, card);
      assert.ok(wrap(lines.join(" "), 140, "bold").length <= 3, card);
    }
  }
});

test("the deck list: Mix, every deck, Keepers, round and round", () => {
  const n = DECKS.length;
  assert.equal(PLACES(n), n + 2);
  assert.equal(turnPlace(MIX, -1, n), keepersAt(n));
  assert.equal(turnPlace(keepersAt(n), 1, n), MIX);
  assert.equal(sourceAt(MIX, n), "mix");
  assert.equal(sourceAt(1, n), 0);
  assert.equal(sourceAt(keepersAt(n), n), null);
  const table = freshTable();
  const all = DECKS.reduce((sum, _deck, i) => sum + cardsIn(table, i), 0);
  assert.equal(placeView(MIX, table, 0).note, `${all} left`);
  assert.equal(placeView(keepersAt(n), table, 0).note, "none yet");
  assert.equal(placeView(keepersAt(n), table, 3).note, "3 kept");
});

test("the next question: from a deck, a used-up deck, and Keepers", () => {
  const n = DECKS.length;
  const fromDeck = nextQuestion(1, [freshTable()], [], [], null, dice, INK).dealt;
  assert.ok(fromDeck.kind === "question" && fromDeck.showing.deck === 0 && fromDeck.card !== undefined);
  const usedUp: Table = { ...freshTable(), used: DECKS.map((deck) => "1".repeat(deck.cards.length)) };
  const done = nextQuestion(2, [usedUp], [], [], null, dice, INK).dealt;
  assert.ok(done.kind === "used up" && done.decks[0] === 1 && done.color === DECKS[1].color);
  assert.equal(nextQuestion(keepersAt(n), [freshTable()], [], [], null, dice, INK).dealt.kind, "no keepers");
  const kept: Kept[] = [{ deck: "big", text: "A" }, { deck: "gone", text: "B" }];
  let queue: readonly number[] = [];
  const seen: string[] = [];
  for (let i = 0; i < 2; i += 1) {
    const next = nextQuestion(keepersAt(n), [freshTable()], kept, queue, null, dice, INK);
    queue = next.queue;
    assert.ok(next.dealt.kind === "question" && next.dealt.card === undefined);
    seen.push(next.dealt.showing.view.deckName);
  }
  assert.deepEqual(seen.sort(), ["Big ideas", "Keepers"]);
});

test("who starts: a fair pick of names, or of rules when there are none", () => {
  const seating = { names: "", started: "", turn: 0 };
  const named = pickFirst(["Ann", "Bo"], STARTERS, seating, fresh(STARTERS.length), "", dice);
  assert.ok(named.isName && named.line === `${named.value} starts` && named.seating.started.includes("1"));
  const ruled = pickFirst([], STARTERS, seating, fresh(STARTERS.length), "", dice);
  assert.ok(!ruled.isName && STARTERS.includes(ruled.value) && ruled.rulesUsed.includes("1"));
});

test("what a control means, on the deck list, on a question, and while something covers the display", () => {
  const turn = { kind: "turn", delta: 1 } as const;
  assert.deepEqual(intentFor(turn, null, false), { kind: "deck", delta: 1 });
  assert.deepEqual(intentFor(turn, null, true), { kind: "line", delta: 1 });
  assert.deepEqual(intentFor({ kind: "start" }, null, false), { kind: "deal" });
  assert.deepEqual(intentFor({ kind: "press" }, null, true), { kind: "pick" });
  assert.deepEqual(intentFor({ kind: "hold" }, null, true), { kind: "keep" });
  assert.deepEqual(intentFor({ kind: "hold" }, null, false), { kind: "pick" });
  assert.deepEqual(intentFor({ kind: "back" }, null, true), { kind: "decks" });
  assert.deepEqual(intentFor({ kind: "back" }, null, false), { kind: "leave" });
  // A press while a card is dealt shows it at once; a second deal would use up a card nobody saw.
  assert.deepEqual(intentFor({ kind: "start" }, "dealing", true), { kind: "skip" });
  assert.deepEqual(intentFor(turn, "dealing", true), { kind: "skip" });
  assert.deepEqual(intentFor({ kind: "hold" }, "dealing", true), { kind: "skip" });
  assert.deepEqual(intentFor({ kind: "back" }, "dealing", true), { kind: "decks" });
  // A name picked with OK: OK picks again; anything else puts the name away and does its job.
  assert.deepEqual(intentFor({ kind: "start" }, "starter", false), { kind: "deal" });
  assert.deepEqual(intentFor({ kind: "start" }, "starter", true), { kind: "deal" });
  assert.deepEqual(intentFor({ kind: "back" }, "starter", true), { kind: "decks" });
  assert.deepEqual(intentFor({ kind: "back" }, "starter", false), { kind: "leave" });
  assert.deepEqual(intentFor(turn, "starter", false), { kind: "deck", delta: 1 });
  assert.deepEqual(intentFor({ kind: "press" }, "starter", true), { kind: "pick" });
  assert.deepEqual(intentFor({ kind: "back" }, "picking", false), { kind: "leave" });
  assert.deepEqual(intentFor({ kind: "start" }, "picking", true), { kind: "deal" });
  // Taking turns: the name comes before a question not yet seen, so Start shows that question, not the next.
  assert.deepEqual(intentFor({ kind: "start" }, "turn", true), { kind: "skip" });
  assert.deepEqual(intentFor(turn, "turn", true), { kind: "skip" });
  assert.deepEqual(intentFor({ kind: "back" }, "turn", true), { kind: "decks" });
  assert.deepEqual(intentFor({ kind: "press" }, "turn", true), { kind: "pick" });
  // A deck starting over: anything but Back goes on to the deal.
  assert.deepEqual(intentFor(turn, "shuffling", true), { kind: "deal" });
  assert.deepEqual(intentFor({ kind: "back" }, "shuffling", true), { kind: "decks" });
  // A word shown for a moment gives way to the control's own job.
  assert.deepEqual(intentFor({ kind: "start" }, "toast", true), { kind: "deal" });
  assert.deepEqual(intentFor({ kind: "back" }, "toast", false), { kind: "leave" });
});

test("help lines: one form, capitals, every control named, Back always, and both lines fit the back display", () => {
  const lines: (readonly string[])[] = [DECKS_HELP];
  for (const deep of [false, true])
    for (const hasFollow of [false, true])
      for (const following of [false, true])
        for (const kept of [false, true]) lines.push(cardHelp(deep, hasFollow, following, kept));
  for (const help of lines) {
    assert.equal(help.length, 2, help.join(" / "));
    for (const line of help) {
      assert.ok(textWidth(line, "small") <= BACK_ROOM, line);
      assert.equal(line, line.toUpperCase());
    }
    assert.ok(help[0].startsWith("START: "), help[0]);
    assert.ok(/BACK: (LEAVE|DECKS)$/.test(help[help.length - 1]), help.join(" / "));
  }
  // The wheel does not fit beside Start and OK: it moves down, beside Back, or onto a line of its own.
  assert.deepEqual(DECKS_HELP, ["START: DEAL   OK: WHO STARTS", "TURN: DECK   BACK: LEAVE"]);
  assert.deepEqual(cardHelp(false, false, false, false), ["START: NEXT   OK: WHO STARTS", "HOLD OK: KEEP   BACK: DECKS"]);
  assert.deepEqual(cardHelp(false, false, false, true), ["START: NEXT   OK: WHO STARTS", "HOLD OK: LET GO   BACK: DECKS"]);
  assert.deepEqual(cardHelp(true, true, true, false), ["START: NEXT   OK: QUESTION", "HOLD OK: KEEP   BACK: DECKS"]);
  // A pair that does not fit on the first line moves to the start of the second.
  const crowded = helpLines([["Start", "deal a question"], ["OK", "who answers first"], ["Turn", "pick a deck"]], [["Back", "leave"]]);
  assert.ok(textWidth(crowded[0], "small") <= BACK_ROOM && crowded[crowded.length - 1].endsWith("BACK: LEAVE"));
});

test("where to type the names: the bar's address when it fits, the web page otherwise", () => {
  assert.equal(whereNames("192.168.1.20"), "Names: 192.168.1.20 > Apps > Table Talk");
  for (const address of ["192.168.1.20", "192.168.100.200", "fe80::1234:5678:9abc:def0", null]) {
    assert.ok(textWidth(whereNames(address), "small") <= BACK_ROOM, String(address));
  }
  assert.equal(whereNames(null), "Names: in the bar's web page");
});

test("tips: every card's two lines fit beside its picture", () => {
  for (const cards of Object.values(TIPS))
    for (const [, control, effect] of cards) {
      assert.ok(textWidth(control, "small") <= 72 - 15 - 1, control);
      assert.ok(textWidth(effect, "small") <= 72 - 15 - 1, effect);
    }
});

test("button words: every control name on the front is in button blue, lined up with the rest", () => {
  const CONTROLS = new Set(["Turn", "Start", "OK", "Hold OK", "hold OK", "Back"]);
  const texts = (elements: readonly { type?: string }[]) =>
    elements.filter((e) => e.type === "text") as unknown as { id: string; text: string; color: string; x: number; y: number }[];
  const lines: { id: string; x: number; parts: ReturnType<typeof texts> }[] = [];
  for (const set of Object.keys(TIPS) as TipSet[])
    for (let card = 0; card < TIPS[set].length; card += 1) {
      const parts = texts(tipFront(set, card));
      for (const id of ["h0", "h1"]) lines.push({ id, x: 15, parts: parts.filter((p) => p.id === id || p.id.startsWith(`${id}.`)) });
    }
  const note = texts(toastFront(TOASTS.noKeepers));
  lines.push({ id: "q1", x: 1, parts: note.filter((p) => p.id.startsWith("q1")) });
  let blue = 0;
  for (const { x, parts } of lines) {
    // The parts, spaces put back, are the line; each starts where the whole line would have put it.
    let line = "";
    for (const part of parts) {
      while (x + advance(line, "small") < part.x) line += " ";
      assert.equal(x + advance(line, "small"), part.x, `"${part.text}" lines up`);
      line += part.text;
      assert.equal(part.color === BUTTON_BLUE, CONTROLS.has(part.text), `"${part.text}" in ${part.color}`);
      if (part.color === BUTTON_BLUE) blue += 1;
    }
    assert.ok(textWidth(line, "small") <= 56 || x === 1, line);
  }
  assert.ok(blue >= 10, "every tip names its control");
  // A line naming nothing stays one element in its own colour.
  assert.deepEqual(controlLine("a", "who starts", "small", WHITE, 15, 0).map((e) => (e as { color: string }).color), [WHITE]);
  assert.deepEqual(
    controlLine("a", "Press Start", "small", WHITE, 15, 0).map((e) => [(e as { text: string }).text, (e as { color: string }).color]),
    [["Press", WHITE], ["Start", BUTTON_BLUE]],
  );
});

test("a question: the deck's line at x 1, words from x 3, two lines at once when it would take two rolls", () => {
  const card = (lines: number) => ({ text: Array.from({ length: lines }, () => "word").join("|"), color: "#FF0000FF", ink: INK, deal: "silly" });
  for (const n of [1, 2, 3, 4]) {
    const frame = cardFront(card(n), 0) as unknown as { id: string; type: string; x: number; width?: number; fill_colors?: string[] }[];
    const line = frame.find((e) => e.id === "deckline");
    assert.ok(line !== undefined && line.x === 1 && line.width === 1 && line.fill_colors?.[0] === "#FF0000FF", `${n} lines`);
    assert.ok(frame.filter((e) => e.type === "text").every((e) => e.x === 3), `${n} lines`);
  }
  assert.deepEqual([1, 2, 3, 4].map((n) => maxOffset(card(n))), [0, 0, LINE_STEP, 2 * LINE_STEP]);
  assert.equal(rollStep(card(3)), LINE_STEP);
  assert.equal(rollStep(card(4)), 2 * LINE_STEP);
  // Every question still fits the room after the line: 68 px, or 66 beside the bar of a long one.
  for (const deck of [...DECKS, ...FRIENDS, ...COUPLES])
    for (const text of [...deck.cards, ...deck.follows]) {
      const lines = text.split("|");
      for (const each of lines) assert.ok(textWidth(each, "small") <= (lines.length > 2 ? 66 : 68), each);
    }
});

test("who starts: a picked name gets a sparkle beside it, never over a letter", () => {
  for (const name of ["Al", "Ivy", "Nora", "Grandpa", "WWWWWWWW"]) {
    const frame = starterFront(name, true) as unknown as { id: string; x: number; text?: string; font?: string }[];
    const spark = frame.find((e) => e.id === "sparkle");
    const words = frame.filter((e) => e.text !== undefined);
    const right = Math.max(...words.map((e) => e.x + textWidth(e.text ?? "", e.font === "bold" ? "bold" : "small")));
    if (spark !== undefined) {
      assert.ok(spark.x > right, name);
      assert.ok(spark.x + 12 <= 71, name);
    }
  }
  assert.ok(starterFront("Ivy", true).some((e) => e.id === "sparkle"));
  assert.ok(!starterFront("the youngest", false).some((e) => e.id === "sparkle"));
});

test("the title card: every edition names itself at launch, in its own icon and colour, and fits", () => {
  for (const [edition, look] of Object.entries(EDITIONS)) {
    const card = introCard(look);
    assert.equal(card.title.toLowerCase(), edition);
    assert.equal(card.note, "edition");
    const front = toastFront(card);
    const shown = front.find((e) => e.type === "animation");
    assert.ok(shown?.path === `animations/${look.cardIcon}.anim`, edition);
    for (const e of front.filter((each) => each.type === "text")) {
      const font = e.font === "bold" ? "bold" : "small";
      assert.ok(e.x + textWidth(e.text ?? "", font) <= 71, `${edition}: ${e.text}`);
    }
    assert.equal(front.find((e) => e.text === card.title)?.color, look.accent);
  }
});

test("a sitting: who was picked on the deck list starts on the next question; a new edition starts afresh", () => {
  const showing = { deck: 0 } as unknown as Parameters<typeof presented>[1];
  let sit = picked(NEW_SITTING, "Nora starts", "Nora");
  assert.equal(sit.carried, "Nora starts");
  sit = presented(sit, showing);
  assert.deepEqual([sit.starter, sit.carried, sit.deals, sit.following], ["Nora starts", "", 1, false]);
  sit = picked(sit, "Theo starts", "Theo");
  assert.deepEqual([sit.starter, sit.carried, sit.lastPick], ["Theo starts", "", "Theo"]);
  sit = { ...sit, following: true, dealt: 7, round: 1, keeperQueue: [2] };
  assert.deepEqual([atDecks(sit).showing, atDecks(sit).following, atDecks(sit).starter, atDecks(sit).dealt], [null, false, "", 7]);
  const next = restarted(sit);
  assert.deepEqual([next.dealt, next.round, next.keeperQueue.length, next.lastPick, next.deals], [0, 0, 0, "Theo", 1]);
});

test("the opening: tips not yet seen, only what Friends and Couples add after Family's, all of them with Always", () => {
  const none = { family: false, deep: false };
  const family = { family: true, deep: false };
  const both = { family: true, deep: true };
  assert.equal(tipsFor(false, false, none), "family");
  assert.equal(tipsFor(false, false, family), null);
  assert.equal(tipsFor(false, true, both), "family");
  assert.equal(tipsFor(true, false, none), "deep");
  assert.equal(tipsFor(true, false, family), "followUp");
  assert.equal(tipsFor(true, false, both), null);
  assert.equal(tipsFor(true, true, both), "deep");
});

test("saving: the first change at once, then together at most every 2 s", () => {
  let clock = 0;
  let writes = 0;
  const pending: (() => void)[] = [];
  const realSetTimeout = globalThis.setTimeout;
  // A stand-in for the bar's timers: the test runs them when it says so.
  globalThis.setTimeout = ((run: () => void) => {
    pending.push(run);
    return pending.length as unknown as ReturnType<typeof setTimeout>;
  }) as typeof setTimeout;
  try {
    const saver = createSaver(() => (writes += 1), 2000, (err) => assert.fail(String(err)), () => clock);
    saver.soon();
    assert.equal(writes, 1, "the first change is written at once");
    clock = 500;
    saver.soon();
    clock = 900;
    saver.soon();
    assert.equal(writes, 1, "changes in the next 2 s wait");
    assert.equal(pending.length, 1, "one write is waiting for all of them");
    clock = 2000;
    pending.shift()?.();
    assert.equal(writes, 2);
    saver.now();
    assert.equal(writes, 2, "nothing new, nothing written");
    clock = 9000;
    saver.soon();
    assert.equal(writes, 3, "after a quiet spell, at once again");
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
});

test("a long question rolls down a line at a time, then back to the top", () => {
  const line = 8;
  const bottom = 16;
  const stops: number[] = [];
  let offset = 0;
  for (let i = 0; i < 4; i += 1) {
    offset = nextStop(offset, bottom, line);
    stops.push(offset);
  }
  assert.deepEqual(stops, [8, 16, 0, 8]);
  assert.ok(stayAt(0, 2500) > stayAt(8, 2500));
});

test("Friends and Couples: rounds deepen every few questions and stay at the deepest", () => {
  assert.deepEqual([0, 4, 5, 9, 10, 30].map(roundAfter), [0, 0, 1, 1, 2, 2]);
  assert.equal(ROUNDS.length, 3);
  for (const deck of [...FRIENDS, ...COUPLES]) {
    assert.equal(deck.follows.length, deck.cards.length, deck.name);
    assert.equal(deck.rounds.length, deck.cards.length, deck.name);
    for (let round = 0; round < ROUNDS.length; round += 1) assert.ok(outsideRound(deck, round).includes("0"), `${deck.name} round ${round}`);
  }
  assert.equal(FRIENDS.length, 5);
  assert.deepEqual(COUPLES.map((deck) => deck.cards.length), [36, 36, 36, 36]);
});

test("Friends and Couples: a deck deals its round first, then any card, then starts over", () => {
  for (const [edition, decks] of [["friends", FRIENDS], ["couples", COUPLES]] as const) {
    const used = decks.map((deck) => fresh(deck.cards.length));
    // Every Warm-up card of the first deck dealt already.
    used[0] = [...decks[0].rounds].map((round) => (round === "1" ? "1" : "0")).join("");
    const warm = nextQuestion(1, tablesFor(edition, used, 0), [], [], null, dice, INK).dealt;
    assert.ok(warm.kind === "question" && decks[0].rounds[warm.card ?? -1] !== "1", edition);
    const deeper = nextQuestion(1, tablesFor(edition, decks.map((deck) => fresh(deck.cards.length)), 1), [], [], null, dice, INK).dealt;
    assert.ok(deeper.kind === "question" && decks[0].rounds[deeper.card ?? -1] === "2" && deeper.showing.follow !== null, edition);
    const done = decks.map((deck) => "1".repeat(deck.cards.length));
    assert.equal(nextQuestion(1, tablesFor(edition, done, 2), [], [], null, dice, INK).dealt.kind, "used up", edition);
    assert.ok(tablesFor(edition, done, 0)[1].held.every((row) => row === null), edition);
  }
});

test("each edition shows its own kept questions", () => {
  const kept: Kept[] = [{ deck: "silly", text: "A" }, { deck: "couples", text: "B" }, { deck: "gone", text: "C" }, { deck: "hottakes", text: "D" }];
  assert.deepEqual(keptIn(kept, "family").map((each) => each.text), ["A", "C"]);
  assert.deepEqual(keptIn(kept, "couples").map((each) => each.text), ["B"]);
  assert.deepEqual(keptIn(kept, "friends").map((each) => each.text), ["D"]);
});

test("Friends and Couples controls: OK on a question is the follow-up; on the deck list it still picks who starts", () => {
  assert.deepEqual(intentFor({ kind: "press" }, null, true, true), { kind: "follow" });
  assert.deepEqual(intentFor({ kind: "press" }, null, false, true), { kind: "pick" });
  assert.deepEqual(intentFor({ kind: "press" }, "dealing", true, true), { kind: "skip" });
  assert.deepEqual(intentFor({ kind: "start" }, null, true, true), { kind: "deal" });
  assert.deepEqual(intentFor({ kind: "press" }, null, true, false), { kind: "pick" });
});

console.log(`${passed} tests passed`);
