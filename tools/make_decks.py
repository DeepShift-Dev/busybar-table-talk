#!/usr/bin/env python3
"""
Turns QUESTIONS.md into src/decks.ts, every question (and, in Friends and Couples, its follow-up) fitted to the BUSY
Bar's displays, and writes src/widths.ts, the letter widths of the fonts the app measures text in.

    python3 tools/make_decks.py [--show]

The front display is 72x16. A question stands still on it in the small font, two lines a page: one page when it
fits, two when it does not. Where the lines break matters as much as the letters, so the breaks are chosen here,
once, and not on the bar: every way of breaking a question is tried and the one that reads best is kept (lines
that end where a phrase ends, the second page starting at "or" or after a comma, no lonely last word).

The widths are the fonts' own, read from busy-lib's font maps in node_modules (run `npm install` first), so a
line that fits here fits on the bar. Nothing is written while any question breaks a rule; the tool names it.

--show prints every question as it will stand on the display.
"""

import json
import sys
from dataclasses import dataclass, field
from itertools import combinations
from pathlib import Path

from palette import COUPLES, FAMILY, FRIENDS

APP = Path(__file__).resolve().parent.parent
SOURCE = APP / "QUESTIONS.md"
DECKS_OUT = APP / "src/decks.ts"
WIDTHS_OUT = APP / "src/widths.ts"
FONT_MAPS = APP / "node_modules/@busy-app/busy-lib/dist/Utils/font/maps"

# A question starts at x 3, after the 1 px margin and the deck's line in its colour (x 1) and a clear column. One of
# one or two lines may use the rest of the width but the right margin; a longer one, which rolls up, leaves the last
# columns to the bar that shows how far through it the display is (x 70).
ONE_PAGE_WIDTH = 68
TWO_PAGE_WIDTH = 66
RULE_WIDTH = 70
# The back display wraps a question into lines of the bold font this wide, at most this many (src/views.ts).
BACK_ROOM = 140
BACK_LINES = 3
MAX_CARDS = 60
ABOUT_WIDTH = 140

STARTERS = "Who starts"
# The editions after Family, each under its own top heading. Their cards have rounds and follow-ups.
EDITION_HEADINGS = {"# Friends edition": "friends", "# Couples edition": "couples"}
DEEP = ("friends", "couples")
FOLLOW = " // "
ROUNDS = "123"
RATHER = "Would you rather"
PICK_DECK = "pick"

# Words a line should not end with: they belong to what comes next.
LEADING = {
    "a", "an", "the", "of", "to", "in", "on", "at", "for", "with", "your", "our", "my", "is", "are", "be", "or",
    "and", "if", "what", "which", "who", "where", "when", "how", "why", "would", "could", "should", "do", "did",
    "does", "you", "it", "that", "one", "very", "most", "every", "any", "like", "as", "from", "about", "than",
    "its", "their", "this", "new", "no", "not", "was", "were", "can", "will", "we",
}
# Words a page reads well starting with.
PAGE_OPENERS = {"or", "and", "what", "which", "where", "when", "who", "how", "why"}
STOPS = ".?!:"


@dataclass
class Card:
    text: str
    # Friends and Couples: the round it belongs to ("1" Warm-up, "2" Deeper, "3" Deepest) and the follow-up OK reveals.
    round: str = ""
    follow: str = ""


@dataclass
class Deck:
    key: str
    name: str
    color: str
    edition: str
    about: str = ""
    cards: list = field(default_factory=list)


# ---------------------------------------------------------------- fonts


def font_widths(font):
    """How far each printable ASCII letter moves the pen in a font, in pixels, from busy-lib's font map."""
    raw = json.loads((FONT_MAPS / f"{font}.json").read_text())["fonts"][font]
    runs, spans, prev = raw["runs"], [], raw["firstCode"]
    # The map is runs of five numbers: the gap to the run's first code, its length, then the width of its letters.
    for i in range(0, len(runs), 5):
        first = prev + runs[i]
        last = first + runs[i + 1]
        spans.append((first, last, runs[i + 2]))
        prev = last
    fallback = raw["fallback"][0]
    return {chr(code): next((w for a, b, w in spans if a <= code <= b), fallback) for code in range(32, 127)}


SMALL = font_widths("small")
NORMAL = font_widths("normal")
BOLD = font_widths("bold")


def width(text, widths=SMALL):
    """A line's width as drawn: its letters' advances, less the empty column after the last one."""
    return sum(widths[letter] for letter in text) - 1 if text else 0


def wrapped_lines(text, room, widths):
    """How many lines a text takes when wrapped at spaces: the rule wrap() in src/views.ts follows."""
    count, line = 0, ""
    for word in text.split(" "):
        longer = word if line == "" else f"{line} {word}"
        if line != "" and sum(widths[c] for c in longer) > room:
            count, line = count + 1, word
        else:
            line = longer
    return count + (1 if line else 0)


# ---------------------------------------------------------------- fitting a question to the front display


def lines_of(words, breaks):
    edges = [0, *breaks, len(words)]
    return [" ".join(words[a:b]) for a, b in zip(edges, edges[1:])]


def cost(lines, limit, pages):
    """How badly a way of breaking a question reads; lower is better."""
    total = 0.0
    for i, line in enumerate(lines):
        # Lines of even length: a short line beside a long one looks torn.
        total += ((limit - width(line)) / 10.0) ** 2
        if i == len(lines) - 1:
            continue
        end = line.split(" ")[-1]
        if end.lower().strip(".,?!:") in LEADING and end[-1] not in STOPS + ",":
            total += 14
        if end[-1] in STOPS:
            total -= 12
        elif end[-1] == ",":
            total -= 7
    if len(lines) > 1 and len(lines[-1]) <= 4:
        total += 18
    if pages == 2:
        # The question first rolls on after its second line: best where the sentence pauses.
        before, after = lines[1], lines[2]
        if before[-1] in STOPS:
            total -= 30
        elif before[-1] == ",":
            total -= 16
        if after.split(" ")[0].lower() in PAGE_OPENERS:
            total -= 16
        if len(lines) == 3 and width(after) < limit * 0.45:
            total += 8
    return total


def fit(text, rather=False):
    """The question as lines: two for one page, three or four for two; None when two pages are not enough."""
    words = text.split(" ")
    head = []
    if rather:
        # "Would you rather" opens every card of its deck: it has the first line to itself.
        head, words = [RATHER], words[3:]
    for pages, limit, counts in ((1, ONE_PAGE_WIDTH, (1, 2)), (2, TWO_PAGE_WIDTH, (3, 4))):
        best = None
        for count in counts:
            need = count - len(head)
            if not 1 <= need <= len(words):
                continue
            for breaks in combinations(range(1, len(words)), need - 1):
                lines = head + lines_of(words, breaks)
                if any(width(line) > limit for line in lines):
                    continue
                score = cost(lines, limit, pages)
                if best is None or score < best[0]:
                    best = (score, lines)
        if best is not None:
            return best[1]
    return None


# ---------------------------------------------------------------- reading QUESTIONS.md


def plain_ascii(text):
    return all(32 <= ord(letter) <= 126 for letter in text) and not any(c in text for c in '|"\\')


def read_card(text, edition, where):
    """One line of a deck: a Family question; in Friends and Couples, "[round] question // follow-up"."""
    if edition == "family":
        return Card(text)
    if not (len(text) > 4 and text[0] == "[" and text[1] in ROUNDS and text[2] == "]" and FOLLOW in text):
        sys.exit(f"{where}: a {edition} line is [1], [2] or [3], the question, then // and its follow-up")
    question, follow = (part.strip() for part in text[3:].split(FOLLOW, 1))
    return Card(question, round=text[1], follow=follow)


def read_source():
    """The decks in the file's order, and the "who starts" rules. Stops with the line at fault."""
    known = {edition: {name: (key, face) for key, name, face, _shade in table}
             for edition, table in (("family", FAMILY), ("friends", FRIENDS), ("couples", COUPLES))}
    decks, rules, current, edition = [], [], None, "family"
    for number, raw in enumerate(SOURCE.read_text().splitlines(), 1):
        line = raw.strip()
        where = f"QUESTIONS.md line {number}"
        if line in EDITION_HEADINGS:
            edition, current = EDITION_HEADINGS[line], None
        elif line.startswith("## "):
            name = line[3:].strip()
            if name == STARTERS and edition == "family":
                current = rules
            elif name not in known[edition]:
                sys.exit(f"{where}: no {edition} deck is called '{name}' (the decks are in tools/palette.py)")
            elif any(deck.name == name for deck in decks):
                sys.exit(f"{where}: the deck '{name}' comes twice")
            else:
                key, face = known[edition][name]
                decks.append(Deck(key, name, f"{face}FF", edition))
                current = decks[-1]
        elif line.startswith("> ") and isinstance(current, Deck):
            current.about = line[2:].strip()
        elif line.startswith("- ") and current is not None:
            text = " ".join(line[2:].split())
            if current is rules:
                rules.append(text)
                continue
            card = read_card(text, current.edition, where)
            if not plain_ascii(card.text) or not plain_ascii(card.follow):
                sys.exit(f"{where}: plain letters only, please ({text})")
            current.cards.append(card)
    return decks, rules


def version(decks):
    """A number that changes with the questions: the bar's record of dealt cards is for one set of them."""
    value = 2166136261
    for deck in decks:
        for card in deck.cards:
            extra = f"|{card.round}|{card.follow}" if deck.edition in DEEP else ""
            for letter in f"{deck.name}|{card.text}{extra}":
                value = ((value ^ ord(letter)) * 16777619) & 0xFFFFFFFF
    return value % 1000000


# ---------------------------------------------------------------- checking and writing


def fit_card(deck, text, problems, what="question"):
    """A question or follow-up as lines for the front display, or None with the problem noted."""
    lines = fit(text, rather=deck.key == PICK_DECK and what == "question")
    if lines is None:
        problems.append(f"{deck.name}: {what} too long for four lines: {text}")
    elif wrapped_lines(text, BACK_ROOM, BOLD) > BACK_LINES:
        problems.append(f"{deck.name}: {what} too long for the back display: {text}")
    else:
        return lines
    return None


def check(decks, rules):
    """Every rule a question breaks, as lines to print; and each deck's fitted questions and follow-ups."""
    problems, seen, fitted, follows = [], set(), {}, {}
    for deck in decks:
        fitted[deck.key], follows[deck.key] = [], []
        if not deck.about or width(deck.about) > ABOUT_WIDTH:
            problems.append(f"{deck.name}: needs a '> ' line under its heading, at most {ABOUT_WIDTH} px")
        if len(deck.cards) > MAX_CARDS:
            problems.append(f"{deck.name}: more than {MAX_CARDS} cards")
        if deck.edition in DEEP and {card.round for card in deck.cards} != set(ROUNDS):
            problems.append(f"{deck.name}: needs questions in every round")
        for card in deck.cards:
            if card.text.lower() in seen:
                problems.append(f"{deck.name}: twice: {card.text}")
            seen.add(card.text.lower())
            if deck.key == PICK_DECK and not card.text.startswith(RATHER + " "):
                problems.append(f'{deck.name}: must start with "{RATHER}": {card.text}')
                continue
            lines = fit_card(deck, card.text, problems)
            follow = fit_card(deck, card.follow, problems, "follow-up") if card.follow else []
            if lines is not None and follow is not None:
                fitted[deck.key].append(lines)
                follows[deck.key].append(follow)
    if not rules:
        problems.append(f"{STARTERS}: at least one way to pick who starts is needed")
    problems += [f"{STARTERS}: too long for one line: {rule}" for rule in rules if width(rule) > RULE_WIDTH]
    return problems, fitted, follows


def ts_string(text):
    return json.dumps(text)


def decks_module(decks, rules, fitted, follows):
    out = [
        "// Every question, fitted to the display: made by tools/make_decks.py from QUESTIONS.md. Do not edit by hand.",
        "//",
        '// A card is its lines with "|" between them: one to four, two in view at a time.',
        "",
        "export interface Deck {",
        "  /** Names the deck's icon and deal animation. */",
        "  readonly key: string;",
        "  readonly name: string;",
        "  readonly color: string;",
        "  /** What kind of questions these are, for the back display. */",
        "  readonly about: string;",
        '  /** Friends and Couples: each card\'s round, "1" Warm-up, "2" Deeper, "3" Deepest; empty for Family. */',
        "  readonly rounds: string;",
        "  readonly cards: readonly string[];",
        "  /** Friends and Couples: each card's follow-up, fitted like the cards; empty for Family. */",
        "  readonly follows: readonly string[];",
        "}",
        "",
        "/** Change with each edition's questions: what the bar remembers of dealt cards is for one set of them. */",
        f"export const VERSION = {version([d for d in decks if d.edition == 'family'])};",
        f"export const FRIENDS_VERSION = {version([d for d in decks if d.edition == 'friends'])};",
        f"export const COUPLES_VERSION = {version([d for d in decks if d.edition == 'couples'])};",
        "",
    ]
    for edition, title in (("family", "FAMILY"), ("friends", "FRIENDS"), ("couples", "COUPLES")):
        out.append(f"export const {title}: readonly Deck[] = [")
        for deck in (d for d in decks if d.edition == edition):
            out += [
                "  {",
                f"    key: {ts_string(deck.key)},",
                f"    name: {ts_string(deck.name)},",
                f"    color: {ts_string(deck.color)},",
                f"    about: {ts_string(deck.about)},",
                f"    rounds: {ts_string(''.join(card.round for card in deck.cards))},",
                "    cards: [",
                *(f"      {ts_string('|'.join(lines))}," for lines in fitted[deck.key]),
                "    ],",
                "    follows: [",
                *(f"      {ts_string('|'.join(lines))}," for lines in follows[deck.key] if lines),
                "    ],",
                "  },",
            ]
        out += ["];", ""]
    out += [
        "/** Ways to choose who answers first at a table whose names the app was not told. */",
        "export const STARTERS: readonly string[] = [",
        *(f"  {ts_string(rule)}," for rule in rules),
        "];",
        "",
    ]
    return "\n".join(out)


def widths_module():
    out = [
        "// The fonts' letter widths: made by tools/make_decks.py from busy-lib's font maps. Do not edit by hand.",
        "// One character per code from 32 to 126; its char code less 48 is how far that letter moves the pen.",
        "",
    ]
    for name, widths in (("SMALL", SMALL), ("NORMAL", NORMAL), ("BOLD", BOLD)):
        out.append(f'export const {name} = "{"".join(chr(48 + widths[chr(c)]) for c in range(32, 127))}";')
    return "\n".join(out) + "\n"


def show(decks, fitted, follows):
    for deck in decks:
        for lines, follow, card in zip(fitted[deck.key], follows[deck.key], deck.cards):
            print(f"[{deck.name}]{' round ' + card.round if card.round else ''}")
            for line in lines:
                print(f"    {line:<24}{width(line):>3}")
            for line in follow:
                print(f"      // {line:<21}{width(line):>3}")


def main():
    decks, rules = read_source()
    problems, fitted, follows = check(decks, rules)
    if problems:
        sys.exit("Not written:\n  " + "\n  ".join(problems))
    if "--show" in sys.argv:
        show(decks, fitted, follows)
    DECKS_OUT.write_text(decks_module(decks, rules, fitted, follows))
    WIDTHS_OUT.write_text(widths_module())
    for deck in decks:
        print(f"  {deck.edition} {deck.name}: {len(deck.cards)} cards")
    total = sum(len(cards) for cards in fitted.values())
    print(f"  {total} questions; {len(rules)} ways to pick who starts")
    print(f"  wrote {DECKS_OUT.relative_to(APP)} and {WIDTHS_OUT.relative_to(APP)}")


if __name__ == "__main__":
    main()
