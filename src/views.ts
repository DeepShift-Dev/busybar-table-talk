// What the app puts on the displays, as lists of elements; screen.ts sends them. The front display (72x16) shows
// the deck being chosen, then one question in the small font, two lines in view, the most a person can read at a
// glance; a longer question rolls up a line at a time. The back display (160x80) shows the whole question at once, larger, for the other side of the table.
import { advance, textWidth, wrap, type MeasuredFont } from "./fonts.ts";
import { BUTTON_BLUE, GOLD, RED, WHITE } from "./palette.ts";
import type { Element } from "./screen.ts";

export { BUTTON_BLUE, GOLD, RED, WHITE };
const SOFT = "#FFFFFFB0";
const DIM = "#FFFFFF70";
const RULE = "#FFFFFF38";

/** A control's name as the device labels it; a hold is named as the whole phrase. */
const CONTROL = /\b(?:[Hh]old (?:OK|Start)|Start\/Pause|Start|OK|Back|Turn)\b/g;

type Font = MeasuredFont;
type Align = "top_left" | "top_right" | "bottom_left";

/** A question as the views need it. */
export interface CardView {
  /** Its lines with "|" between them, as tools/make_decks.py fitted them: one to four. */
  readonly text: string;
  readonly deckName: string;
  readonly color: string;
  /** Names the deal animation: the deck's key, or "keep" for a question dealt from Keepers. */
  readonly deal: string;
  /** The colour of its words: each edition's own (editions.ts). */
  readonly ink: string;
}

/** A deck as the wheel shows it. */
export interface DeckView {
  /** Names its icon. */
  readonly key: string;
  readonly name: string;
  readonly color: string;
  /** Under the name on the front: how many cards are left. */
  readonly note: string;
  /** On the back display: the same in full, and what kind of questions these are. */
  readonly count: string;
  readonly about: string;
}

/** A word shown for a moment: an icon with a title and a note, or two plain lines. */
export interface Toast {
  readonly icon?: string;
  readonly title: string;
  readonly note: string;
  readonly color: string;
}

// ---------------------------------------------------------------- the front display

const FRONT_WIDTH = 72;
const FRONT_HEIGHT = 16;
const MARGIN = 1;
/** Text beside a 12x14 icon starts here. */
const TEXT_X = 15;
/** The room for a line from the left margin to the right one. */
const LINE_ROOM = FRONT_WIDTH - 2 * MARGIN;
// The two lines of the small font: capitals on rows 1 to 5 and 9 to 13, tails below.
const LINE_1 = -1;
const LINE_2 = 7;
const LINE_MIDDLE = 3;
// A bold title beside an icon, capitals on rows 1 to 7, and a small note under it on rows 10 to 14: the pair lines up
// with the icon (rows 1 to 14), a pixel in from the top and bottom edges.
const TITLE_Y = -1;
const NOTE_Y = 8;
/** A bold line under a small one: capitals on rows 7 to 13, a row clear of the small line above. */
const BOLD_LOW = 5;

const RATHER = "Would you rather";

function text(id: string, value: string, font: Font, color: string, x: number, y: number, align: Align = "top_left"): Element {
  return { id, type: "text", text: value, font, color, x, y, align };
}

/**
 * A left-aligned line that may name controls: one text element per part, the control names in button blue and the
 * rest in `color`, each part at the x where the whole line would have put it. Ids are `id`, `id.1`, `id.2`...
 */
export function controlLine(id: string, line: string, font: MeasuredFont, color: string, x: number, y: number): Element[] {
  const parts: { words: string; blue: boolean }[] = [];
  let at = 0;
  CONTROL.lastIndex = 0;
  for (let match = CONTROL.exec(line); match !== null; match = CONTROL.exec(line)) {
    if (match.index > at) parts.push({ words: line.slice(at, match.index), blue: false });
    parts.push({ words: match[0], blue: true });
    at = match.index + match[0].length;
  }
  if (at < line.length) parts.push({ words: line.slice(at), blue: false });
  const out: Element[] = [];
  let pen = x;
  for (const { words, blue } of parts) {
    // Spaces move the pen but are not drawn, so a part never starts or ends with one.
    let start = 0;
    let end = words.length;
    while (start < end && words[start] === " ") start += 1;
    while (end > start && words[end - 1] === " ") end -= 1;
    pen += advance(words.slice(0, start), font);
    if (end > start) out.push(text(out.length === 0 ? id : `${id}.${out.length}`, words.slice(start, end), font, blue ? BUTTON_BLUE : color, pen, y));
    pen += advance(words.slice(start), font);
  }
  return out;
}

/** A 12x14 animated icon at the left, looping. */
function icon(name: string): Element {
  return { id: "icon", type: "animation", path: `animations/${name}.anim`, loop: true, section: "default", x: MARGIN, y: MARGIN, align: "top_left" };
}

/** A title in bold beside an icon, with a small line under it. */
function titled(iconName: string, title: string, color: string, note: string): Element[] {
  return [icon(iconName), text("t0", title, "bold", color, TEXT_X, TITLE_Y), text("t1", note, "small", SOFT, TEXT_X, NOTE_Y)];
}

/** The decks: an icon, the deck's name, and how many cards it has left. */
export function decksFront(deck: DeckView): Element[] {
  return titled(deck.key, deck.name, deck.color, deck.note);
}

/** The height of a line of the small font: how far a long question moves in one step. */
export const LINE_STEP = LINE_2 - LINE_1;
/** A question's words start here, after the deck's line in its colour (x 1, the margin before it) and a clear column. */
const QUESTION_X = 3;
const DECK_LINE_X = MARGIN;
/**
 * The bar near the right edge that shows how far through a long question the display is: 1 px in from the edge
 * (the margin), with a clear column between it and the text (long questions are fitted to 68 px from x 1).
 */
const BAR_X = FRONT_WIDTH - 2;

/** How far a question can move up: none when it fits, a line for each line past the second. */
export function maxOffset(card: CardView): number {
  return Math.max(0, card.text.split("|").length - 2) * LINE_STEP;
}

/** How far one roll moves a question: a line, or two at once when it would otherwise take two rolls. */
export function rollStep(card: CardView): number {
  return maxOffset(card) >= 2 * LINE_STEP ? 2 * LINE_STEP : LINE_STEP;
}

/**
 * A question. One that fits stands still. A longer one is a column of lines moved up by `offset` pixels, two
 * lines in view at a time, with a thin bar at the right edge showing how far through it the display is.
 */
export function cardFront(card: CardView, offset: number): Element[] {
  const lines = card.text.split("|");
  // The opening every card of the deck shares is in the deck's colour: the eye goes to what is new.
  const colorOf = (i: number): string => (i === 0 && lines[0] === RATHER ? card.color : card.ink);
  // A question that fits on one line stands in the middle; `offset` only nudges it a pixel at the end of a turn.
  // A line in the deck's colour down the left edge, so the deck shows from across the table.
  const frame: Element[] = [
    { id: "deckline", type: "rectangle", x: DECK_LINE_X, y: MARGIN, width: 1, height: FRONT_HEIGHT - 2 * MARGIN, fill: "solid", fill_colors: [card.color], border_width: 0, align: "top_left" },
  ];
  if (lines.length === 1) return [...frame, text("q0", lines[0], "small", colorOf(0), QUESTION_X, LINE_MIDDLE - offset)];
  lines.forEach((line, i) => {
    const y = LINE_1 + i * LINE_STEP - offset;
    // Lines out of view are left out; the ones on their way in or out are drawn and the display cuts them off.
    if (y > LINE_1 - 2 * LINE_STEP && y < LINE_2 + 2 * LINE_STEP) frame.push(text(`q${i}`, line, "small", colorOf(i), QUESTION_X, y));
  });
  if (lines.length > 2) {
    const height = Math.round((FRONT_HEIGHT * 2) / lines.length);
    const top = Math.round((offset / (lines.length * LINE_STEP)) * FRONT_HEIGHT);
    frame.push({ id: "bar", type: "rectangle", x: BAR_X, y: top, width: 1, height, fill: "solid", fill_colors: [card.color], border_width: 0, align: "top_left" });
  }
  return frame;
}

/**
 * The deal: a card leaves the pile, turns over and opens. It has the display to itself; the question is drawn
 * when it ends. Deals take turns between two element ids, so each one starts its animation from the first frame.
 */
export function dealFront(card: CardView, deal: number): Element[] {
  return [{ id: `deal${deal % 2}`, type: "animation", path: `animations/deal_${card.deal}.anim`, loop: false, section: "default", x: 0, y: 0, align: "top_left" }];
}

/** Who answers first is being picked: a light runs round the table. */
export function pickingFront(): Element[] {
  return [icon("table"), text("t1", "Who starts?", "small", WHITE, TEXT_X + 1, LINE_MIDDLE)];
}

/** The sparkle beside a name the bar picked: 12x14, it twinkles for a moment and then is clear. */
const SPARKLE_W = 12;

/** Who answers first: a name in large letters (small ones when it is too wide), or a rule to tell who. */
export function starterFront(value: string, isName: boolean): Element[] {
  const large = isName && textWidth(value, "bold") <= LINE_ROOM;
  const frame: Element[] = [
    text("t1", "Starts first:", "small", SOFT, MARGIN, LINE_1),
    large ? text("t0", value, "bold", GOLD, MARGIN, BOLD_LOW) : text("w1", value, "small", GOLD, MARGIN, LINE_2),
  ];
  // A name gets a short sparkle after it, where there is room; it never covers a letter.
  const end = MARGIN + (large ? textWidth(value, "bold") : Math.max(textWidth(value, "small"), textWidth("Starts first:", "small")));
  const x = Math.max(end + 3, textWidth("Starts first:", "small") + 3);
  if (isName && x + SPARKLE_W <= FRONT_WIDTH - MARGIN) {
    frame.push({ id: "sparkle", type: "animation", path: "animations/sparkle.anim", loop: false, section: "default", x, y: MARGIN, align: "top_left" });
  }
  return frame;
}

export function toastFront(toast: Toast): Element[] {
  if (toast.icon !== undefined) return titled(toast.icon, toast.title, toast.color, toast.note);
  return [...controlLine("q0", toast.title, "small", toast.color, MARGIN, LINE_1), ...controlLine("q1", toast.note, "small", toast.color, MARGIN, LINE_2)];
}

/** The words the app says for a moment. */
export const TOASTS = {
  kept: { icon: "keep", title: "Kept", note: "in Keepers", color: RED },
  letGo: { icon: "keep", title: "Let go", note: "not kept now", color: WHITE },
  full: { icon: "keep", title: "Full", note: "let one go first", color: RED },
  noKeepers: { title: "To keep a question,", note: "hold OK on it.", color: WHITE },
} satisfies Record<string, Toast>;

/** An edition's own cards: the title card at its launch; in Friends and Couples, a follow-up opening and a new round. */
export interface EditionCards {
  readonly cardIcon: string;
  readonly accent: string;
  readonly intro: { readonly title: string; readonly note: string };
}

/** The title card at launch: the edition's icon, its name in its own colour, and "edition". */
export function introCard(look: EditionCards): Toast {
  return { icon: look.cardIcon, title: look.intro.title, note: look.intro.note, color: look.accent };
}

export function followCard(look: EditionCards): Toast {
  return { icon: look.cardIcon, title: "Follow-up", note: "go deeper", color: look.accent };
}

/** A new round of a Friends or Couples sitting. */
export function roundCard(look: EditionCards, name: string, round: number, rounds: number): Toast {
  return { icon: look.cardIcon, title: name, note: `round ${round + 1} of ${rounds}`, color: look.accent };
}

/** A deck used up, starting over: shown in the deck's colour. */
export function deckDone(color: string): Toast {
  return { icon: "shuffle", title: "Deck done", note: "shuffling again", color };
}

/**
 * The tips, a card at a time: a picture of a control, the control, and what it does. Each edition shows its four at
 * its first launch (Show tips: Always, at every launch); Friends or Couples after Family's tips shows only the
 * follow-up card.
 */
export const TIPS = {
  family: [
    ["wheel", "Turn wheel", "pick a deck"],
    ["start", "Press Start", "deal a question"],
    ["ok", "Press OK", "who starts"],
    ["hold", "Hold OK", "keep a question"],
  ],
  deep: [
    ["wheel", "Turn wheel", "pick a deck"],
    ["start", "Press Start", "deal a question"],
    ["ok", "Press OK", "for a follow-up"],
    ["hold", "Hold OK", "keep a question"],
  ],
  /** Friends or Couples after the Family tips were seen: only what is new. */
  followUp: [["ok", "Press OK", "for a follow-up"]],
} satisfies Record<string, readonly (readonly [string, string, string])[]>;

export type TipSet = keyof typeof TIPS;

export function tipFront(set: TipSet, card: number): Element[] {
  const cards = TIPS[set];
  const [picture, control, effect] = cards[Math.min(card, cards.length - 1)];
  return [icon(picture), ...controlLine("h0", control, "small", WHITE, TEXT_X, LINE_1), ...controlLine("h1", effect, "small", SOFT, TEXT_X, LINE_2)];
}

// ---------------------------------------------------------------- the back display

// 160x80; the right 12 px are the bar's own status bar. A header row, a rule, the body, and the help lines.
const BACK_LEFT = 4;
const BACK_RIGHT = 144;
export const BACK_ROOM = BACK_RIGHT - BACK_LEFT;
const HEADER_Y = 3;
const RULE_Y = 14;
const QUESTION_Y = 17;
const QUESTION_STEP = 12;
/** tools/make_decks.py checks that every question fits in this many lines of the bold font. */
const QUESTION_LINES = 3;
/**
 * The help lines, in small capitals (BUSY's guidelines keep the tiny font off the back display): the last one's
 * capitals on rows 74 to 78, each line 9 rows above the next. Every screen needs two; a third only if a line would
 * not fit.
 */
const HELP_LAST_Y = 72;
const HELP_STEP = 9;
/** Who starts and "kept", in the small font, end two rows clear of the first help line. */
const FOOT_ABOVE_HELP = 9;
const DECK_ROWS = [17, 30, 41, 52];

function backText(id: string, value: string, font: Font, color: string, x: number, y: number, align: Align = "top_left"): Element {
  return { id, type: "text", display: "back", text: value, font, color, x, y, align };
}

/** A control and what it does on this screen: ["OK", "who starts"]. */
export type Pair = readonly [string, string];

/**
 * The help lines, in the form every app shares: CONTROL: ACTION in capitals, three spaces apart. Start/Pause, OK and
 * the wheel on the first line, holds and Back on the second. A pair that does not fit on the first moves to the start
 * of the second; when that one would not fit either, the pairs that moved get a line of their own between the two.
 */
export function helpLines(buttons: readonly Pair[], holdsAndBack: readonly Pair[]): readonly string[] {
  const say = (pairs: readonly Pair[]): string => pairs.map(([control, action]) => `${control}: ${action}`.toUpperCase()).join("   ");
  const fits = (pairs: readonly Pair[]): boolean => textWidth(say(pairs), "small") <= BACK_ROOM;
  const first = [...buttons];
  const moved: Pair[] = [];
  while (first.length > 1 && !fits(first)) moved.unshift(first.pop() as Pair);
  if (fits([...moved, ...holdsAndBack])) return [say(first), say([...moved, ...holdsAndBack])];
  return [say(first), say(moved), say(holdsAndBack)];
}

/** Where the first help line goes: the more lines, the higher. */
const helpTop = (help: readonly string[]): number => HELP_LAST_Y - (help.length - 1) * HELP_STEP;

function backFrame(left: string, right: string, help: readonly string[]): Element[] {
  const frame: Element[] = [
    backText("b_h", left, "small", WHITE, BACK_LEFT, HEADER_Y),
    backText("b_r", right, "small", DIM, BACK_RIGHT, HEADER_Y, "top_right"),
    { id: "b_rule", type: "rectangle", display: "back", x: BACK_LEFT, y: RULE_Y, width: BACK_ROOM, height: 1, fill: "solid", fill_colors: [RULE], border_width: 0, align: "top_left" },
  ];
  help.forEach((line, row) => frame.push(backText(`b_help${row}`, line, "small", SOFT, BACK_LEFT, helpTop(help) + row * HELP_STEP)));
  return frame;
}

/** Behind a question: all of it at once in bold, its deck, how many are left, who starts, and whether it is kept. */
export function cardBack(card: CardView, count: string, starter: string, kept: boolean, help: readonly string[]): Element[] {
  const frame = backFrame(card.deckName, count, help);
  wrap(card.text.split("|").join(" "), BACK_ROOM, "bold")
    .slice(0, QUESTION_LINES)
    .forEach((line, row) => frame.push(backText(`b_q${row}`, line, "bold", WHITE, BACK_LEFT, QUESTION_Y + row * QUESTION_STEP)));
  const footY = helpTop(help) - FOOT_ABOVE_HELP;
  if (starter !== "") frame.push(backText("b_s", starter, "small", GOLD, BACK_LEFT, footY));
  if (kept) frame.push(backText("b_k", "kept", "small", RED, BACK_RIGHT, footY, "top_right"));
  return frame;
}

/**
 * Where the names are typed: the bar's own web page, by its address when the bar gave one. The longest form that
 * fits the back display.
 */
export function whereNames(address: string | null): string {
  const forms = address === null ? [] : [`Names: ${address} > Apps > Table Talk`, `Names: ${address} > Apps`];
  for (const form of forms) if (textWidth(form, "small") <= BACK_ROOM) return form;
  return "Names: in the bar's web page";
}

/**
 * Behind the decks: the edition (in the title), the deck the wheel is on, what it holds, and who the app thinks is
 * at the table, or where to type the names. `status` sits at the top right: "all ages", or the round.
 */
export function decksBack(deck: DeckView, title: string, status: string, names: readonly string[], address: string | null, help: readonly string[]): Element[] {
  const frame = backFrame(title, status, help);
  frame.push(
    backText("b_p0", deck.name, "normal", WHITE, BACK_LEFT, DECK_ROWS[0]),
    backText("b_p1", deck.count, "small", WHITE, BACK_LEFT, DECK_ROWS[1]),
    backText("b_p2", deck.about, "small", DIM, BACK_LEFT, DECK_ROWS[2]),
  );
  const table = `Table: ${names.join(", ")}`;
  // The back display cuts a long line off: say how many when the names do not fit.
  const shown = names.length === 0 ? whereNames(address) : textWidth(table, "small") <= BACK_ROOM ? table : `Table: ${names.length} people`;
  frame.push(backText("b_p3", shown, "small", DIM, BACK_LEFT, DECK_ROWS[3]));
  return frame;
}
