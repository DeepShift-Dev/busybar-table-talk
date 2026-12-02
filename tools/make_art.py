#!/usr/bin/env python3
"""
Draws Table Talk's animations: every .anim under src/animations.

    python3 tools/make_art.py [--sheets <folder>]
    python3 tools/make_art.py --icons     # only the two app icons; needs Pillow, not the encoder

Everything is drawn by this code, pixel by pixel. The frames are packed with the BUSY Bar firmware's own encoder,
scripts/seq2anim.py of github.com/busy-app/busybar-firmware, so the script needs a copy of that repository's
scripts folder and Pillow (`pip install pillow`):

    BUSY_FIRMWARE_SCRIPTS=<busybar-firmware>/scripts python3 tools/make_art.py

--sheets also writes each animation as one enlarged picture, a frame after another, to look at without a bar.

Why animation files: the firmware plays a .anim by itself, 25 frames a second, while the app only names the file.

What is here:
  - an icon for each deck and each edition (12x14), which loops beside its name and on the edition's title card;
  - the deal (72x16), one for each deck: a card with the deck's emblem on its back leaves the pile, turns over
    and opens until it is the whole display. It has the display to itself; the app draws the question as the
    card opens;
  - the table (12x14): seats round a table, with a light that runs from seat to seat while the app picks who
    answers first;
  - a heart for a kept question, cards being shuffled, and a small picture of each control for the first
    launch's hints;
  - the app's two icons for the bar's menu (src/appmeta): a speech bubble with a question mark.
"""

import json
import math
import os
import sys
import tempfile
import types
from pathlib import Path

from PIL import Image

from palette import DECKS as DECK_COLORS, KEEPERS

HERE = Path(__file__).resolve().parent
APP = HERE.parent
ENCODER = os.environ.get("BUSY_FIRMWARE_SCRIPTS")
OUT = APP / "src/animations"

FPS = 25
WIDTH, HEIGHT = 12, 14
SCREEN = (72, 16)

CLEAR = (0, 0, 0, 0)
# The pictures are written as letters. Each deck has a letter for its face colour and the lower-case one for its
# shade (the colours themselves are in palette.py); the rest are greys, black and a few colours of their own.
DECKS = {
    "silly": "Yy", "pick": "Oo", "imagine": "Pp", "you": "Kk", "day": "Gg", "big": "Bb", "keep": "Rr",
    # Friends: bright and lively.
    "memories": "Mm", "values": "Vv", "whatif": "Hh", "ambition": "Aa", "hottakes": "Zz",
    # Couples: candlelight with colour in it.
    "story": "Jj", "everyday": "Qq", "dreams": "Ii", "couples": "Cc",
}
COLORS = {
    "W": "#FFFFFF", "w": "#C8D0E0", "D": "#70788A", "d": "#3A3F4C", "X": "#000000",
    "L": "#FFF6C0", "N": "#8A5A30", "n": "#5C3A1C",
    # A candle: its flame, bright and deep, and its wax, lit and in shade.
    "F": "#FFE490", "f": "#FF9A30", "E": "#F4E6CC", "e": "#A8987C",
    # Tears of laughter: a drop and its shade.
    "T": "#9ADCFF", "t": "#3C9BE8",
    # The tip cards' buttons, in the colours every app's tip pictures share (improvements/TIP_PICTURES.md): the
    # button's grey, a lighter grey for a mark's tail, and the amber of a hold (with a step on the way to it).
    "S": "#B0B0B0", "s": "#D8D8D8", "U": "#FFB020", "u": "#D7B068",
}
for _key, _name, _face, _shade in [*DECK_COLORS, KEEPERS]:
    COLORS[DECKS[_key][0]], COLORS[DECKS[_key][1]] = _face, _shade


def color(letter):
    h = COLORS[letter].lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), 255)


class Frame:
    """One frame: a grid of letters, '.' for nothing (the display shows through)."""

    def __init__(self, width=WIDTH, height=HEIGHT, fill="."):
        self.width, self.height = width, height
        self.cells = [[fill] * width for _ in range(height)]

    def dot(self, x, y, letter):
        if 0 <= x < self.width and 0 <= y < self.height:
            self.cells[y][x] = letter
        return self

    def box(self, x, y, w, h, letter):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.dot(xx, yy, letter)
        return self

    def edge(self, x, y, w, h, letter):
        """The outline of a box."""
        for xx in range(x, x + w):
            self.dot(xx, y, letter).dot(xx, y + h - 1, letter)
        for yy in range(y, y + h):
            self.dot(x, yy, letter).dot(x + w - 1, yy, letter)
        return self

    def rows(self, text, dx=0, dy=0, swap=None):
        """Paints a picture written as rows of letters; '.' leaves what is there. swap renames letters."""
        for y, row in enumerate(text.strip("\n").split("\n")):
            for x, letter in enumerate(row):
                if letter != ".":
                    self.dot(x + dx, y + dy, (swap or {}).get(letter, letter))
        return self

    def image(self):
        im = Image.new("RGBA", (self.width, self.height), CLEAR)
        for y, row in enumerate(self.cells):
            for x, letter in enumerate(row):
                if letter != ".":
                    im.putpixel((x, y), color(letter))
        return im


def sparkle(frame, x, y, size, letter="W"):
    """A twinkle: size 1 is a dot, 2 a plus."""
    if size <= 0:
        return
    frame.dot(x, y, letter)
    if size >= 2:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            frame.dot(x + dx, y + dy, letter)


def twinkle(t, start, hold=4):
    """How big a twinkle that starts at frame `start` is at frame t: it grows, holds and shrinks."""
    steps = [1, 2, 2, 1]
    i = (t - start) // hold
    return steps[i] if 0 <= i < len(steps) else 0


# ---------------------------------------------------------------- the decks' icons


FAMILY_DECKS = ["silly", "pick", "imagine", "you", "day", "big"]
# How long each deck's card stays in front, and the widths of the front card as it turns over to the next one (it
# changes deck at the narrowest), in frames at 25 a second: about two seconds still, then half a second turning.
FAMILY_HOLD = 50
FAMILY_TURN = [9, 9, 7, 7, 5, 3, 1, 1, 3, 5, 7, 7, 9]


def family():
    """The Family edition (its title card and its Mix): three cards of the Family decks, one behind another. Now
    and then the front card turns over, calmly, to the next deck, which shows its own picture on its face; the cards
    behind take the next decks' colours at the same moment."""
    frames = []
    period = FAMILY_HOLD + len(FAMILY_TURN)
    for t in range(period * len(FAMILY_DECKS)):
        step, s = divmod(t, period)
        turning = s - FAMILY_HOLD
        width = FAMILY_TURN[turning] if turning >= 0 else 9
        if turning >= 0 and turning >= FAMILY_TURN.index(1) + 1:
            step += 1
        front, middle, back = (FAMILY_DECKS[(step + i) % len(FAMILY_DECKS)] for i in range(3))
        f = Frame()
        f.box(6, 0, 6, 8, DECKS[back][0]).edge(6, 0, 6, 8, DECKS[back][1])
        f.box(3, 2, 7, 9, DECKS[middle][0]).edge(3, 2, 7, 9, DECKS[middle][1])
        face, shade = DECKS[front]
        x = (9 - width) // 2
        # A dark line round the front card keeps it apart from the one behind.
        f.box(x - 1 if width < 9 else 0, 4, width + (2 if width < 9 else 1), 10, "X")
        f.box(x, 4, width, 10, face)
        if width == 9:
            f.edge(0, 4, 9, 10, shade)
            emblem = EMBLEMS[front].strip("\n").split("\n")
            f.rows(EMBLEMS[front].replace("#", shade), (9 - len(emblem[0])) // 2, 4 + (10 - len(emblem)) // 2)
        frames.append(f)
    return frames, []


def silly():
    """A face laughing so hard it cries: eyes squeezed shut, mouth wide open, tears flying off both sides."""
    frames = []
    for t in range(75):
        # It laughs in bursts: the face shakes and the mouth goes "ha, ha", then it catches its breath.
        laughing = t % 25 < 15
        bob = (t // 3) % 2 if laughing else 0
        y = 1 + bob
        f = Frame()
        f.rows("""
...YYYYYY...
..YYYYYYYY..
.YYYYYYYYYY.
YYYYYYYYYYYY
YYYYYYYYYYYY
YYYYYYYYYYYY
YYYYYYYYYYYY
YYYYYYYYYYYY
YYYYYYYYYYYY
.YYYYYYYYYY.
..YYYYYYYY..
...YYYYYY...
""", 0, y)
        # Eyes squeezed shut with laughter.
        f.rows(".X....X.\nX.X..X.X", 2, y + 3)
        if laughing and (t // 5) % 2:
            # "Ha": the mouth half shut.
            f.rows("XXXXXXXX\n.XXRRXX.\n..XXXX..", 2, y + 6)
        else:
            # Wide open: top teeth, and the tongue at the bottom.
            f.rows("XXXXXXXX\nXWWWWWWX\n.XXXXXX.\n..XRRX..\n...XX...", 2, y + 6)
        # A tear at the outer corner of each eye, and a drop that runs off it and falls below the face, one side
        # after the other.
        for side, offset in ((-1, 0), (1, 12)):
            s = (t + offset) % 25
            tear = ".T\nTT\nTt" if side < 0 else "T.\nTT\ntT"
            f.rows(tear, 0 if side < 0 else 10, y + 3)
            if s < 12:
                tx = 0 if side < 0 else 11
                ty = y + 6 + (s * 8) // 12
                f.dot(tx, ty, "T").dot(tx, ty + 1, "t")
        frames.append(f)
    return frames, []


def pick():
    """This one or that one: two arrows that take turns."""
    arrow = """
...A.
..AA.
.AAAA
AAAAA
.AAAA
..AA.
...A.
"""
    mirrored = "\n".join(row[::-1] for row in arrow.strip("\n").split("\n"))
    frames = []
    for t in range(60):
        left = t < 30
        nudge = 1 if t % 30 < 8 else 0
        f = Frame()
        f.rows(arrow, 0 - (nudge if left else 0) + 1, 3, {"A": "O" if left else "o"})
        f.rows(mirrored, 6 + (nudge if not left else 0), 3, {"A": "W" if not left else "D"})
        frames.append(f)
    return frames, []


def imagine():
    """An idea: a light bulb with sparks that come and go around it."""
    frames = []
    for t in range(75):
        lit = t % 75 < 60
        f = Frame()
        f.rows("""
...BBBBBB...
..BBBBBBBB..
..BBLBBBBB..
..BLBBBBBB..
..BBBBBBBB..
..BBBBBBBB..
...BBBBBB...
....BBBB....
....DDDD....
....wwww....
....DDDD....
.....ww.....
""", 0, 1, {"B": "Y" if lit else "y", "L": "L" if lit else "Y"})
        if lit:
            for (x, y), start in (((0, 2), 4), ((11, 4), 18), ((1, 8), 32), ((10, 0), 44)):
                size = twinkle(t, start, 3)
                if size:
                    f.dot(x, y, "P" if size == 1 else "W")
        frames.append(f)
    return frames, []


def you():
    """About you: a speech bubble with a heart in it, beating."""
    frames = []
    for t in range(50):
        big = t % 25 < 5 or 9 <= t % 25 < 13
        f = Frame()
        f.rows("""
.KKKKKKKKKK.
KKKKKKKKKKKK
KKKKKKKKKKKK
KKKKKKKKKKKK
KKKKKKKKKKKK
KKKKKKKKKKKK
KKKKKKKKKKKK
KKKKKKKKKKKK
KKKKKKKKKKKK
.KKKKKKKKKK.
..KKK.......
..KK........
..K.........
""", 0, 0)
        if big:
            f.rows("""
.WW.WW.
WWWWWWW
WWWWWWW
.WWWWW.
..WWW..
...W...
""", 2, 2)
        else:
            f.rows("""
.W.W.
WWWWW
.WWW.
..W..
""", 3, 3)
        frames.append(f)
    return frames, []


def day():
    """Our day: the sun comes up over a hill, and its rays turn."""
    frames = []
    for t in range(100):
        # It rises for a second, stays up, and sets in the last half second.
        rise = min(1.0, t / 25) if t < 88 else max(0.0, (100 - t) / 12)
        cy = round(10 - 5 * rise)
        f = Frame()
        if rise > 0.9:
            rays = ((0, -4), (4, 0), (-4, 0), (3, -3), (-3, -3)) if (t // 8) % 2 == 0 else ((2, -4), (-2, -4), (4, -2), (-4, -2))
            for dx, dy in rays:
                f.dot(6 + dx, cy + dy, "L")
        f.rows("""
.YYYY.
YYYYYY
YYYYYY
YYYYYY
YYYYYY
.YYYY.
""", 3, cy - 3)
        f.rows("""
....GGGG....
..GGGGGGGG..
.GGGGGGGGGG.
GGGGGGGGGGGG
gGGGGGGGGGGg
""", 0, 9)
        frames.append(f)
    return frames, []


def big():
    """Big ideas: a ringed planet, and stars that twinkle."""
    frames = []
    for t in range(90):
        f = Frame()
        f.rows("""
....BBBB....
...BBBBBB...
..BBBBBBBB..
wwwwwwwwwwww
..bBBBBBBB..
...bBBBBB...
....bbBB....
""", 0, 4)
        for (x, y), start in (((1, 1), 5), ((10, 1), 35), ((10, 12), 60), ((0, 12), 75)):
            sparkle(f, x, y, twinkle(t, start, 3))
        frames.append(f)
    return frames, []


HEART_BIG = """
.RR...RR.
RRRR.RRRR
RLRRRRRRR
RRRRRRRRR
RRRRRRRRR
.RRRRRRR.
..RRRRR..
...RRR...
....R....
"""
HEART_SMALL = """
.RR.RR.
RRRRRRR
RLRRRRR
.RRRRR.
..RRR..
...R...
"""


def keep():
    """Keepers: a heart that beats."""
    frames = []
    for t in range(50):
        beat = t % 25 < 5 or 9 <= t % 25 < 13
        f = Frame()
        if beat:
            f.rows(HEART_BIG, 1, 2)
        else:
            f.rows(HEART_SMALL, 2, 4)
        frames.append(f)
    return frames, []


def shuffle():
    """The deck is used up: two halves of it cross over, again and again."""
    frames = []
    for t in range(30):
        phase = math.sin(2 * math.pi * t / 30)
        left_x = round(2.5 - 2.5 * phase)
        right_x = round(2.5 + 2.5 * phase)
        f = Frame()
        halves = [(left_x, "B", "b"), (right_x, "Y", "y")]
        if math.cos(2 * math.pi * t / 30) < 0:
            halves.reverse()
        for x, face, edge in halves:
            f.box(x, 2, 7, 10, face)
            f.edge(x, 2, 7, 10, edge)
        frames.append(f)
    return frames, []


# Six seats round a table, clockwise from the top.
SEATS = [(5, 0), (9, 3), (9, 9), (5, 12), (0, 9), (0, 3)]


def table():
    """Who answers first: a light that runs from seat to seat round the table."""
    frames = []
    for t in range(18):
        lit = (t // 3) % len(SEATS)
        f = Frame()
        f.rows("""
..NNNN..
.NNNNNN.
NNNNNNNN
NNNNNNNN
NNNNNNNN
nNNNNNNn
.nNNNNn.
..nnnn..
""", 2, 3)
        for i, (x, y) in enumerate(SEATS):
            f.box(x, y, 2, 2, "W" if i == lit else "D")
        frames.append(f)
    return frames, []


# ---------------------------------------------------------------- Couples: candlelight, and Friends' decks
#
# Couples is warm, slow and calm: flames that flicker, wax in its decks' colours, and nothing that bounces. Friends'
# decks are bright and a little livelier.

# A flame in three shapes, flickering between them, as (rows, x, y) over a candle's wick.
FLAMES = [
    ("..F..\n.FFf.\n.FFf.\nfFFFf\n.fFf.", 0, 0),
    ("...F.\n..FFf\n.FFf.\nfFFFf\n.fFf.", 0, 0),
    (".....\n..F..\n.FFf.\nfFFFf\n.fFf.", 0, 0),
]
FLICKER = [0, 0, 1, 0, 2, 2, 0, 1, 1, 0, 0, 2]


def flame(frame, x, y, t, speed=3):
    rows, _dx, _dy = FLAMES[FLICKER[(t // speed) % len(FLICKER)]]
    frame.rows(rows, x, y)


def candle_body(frame, x, top, height, width=6):
    """A candle's wax from `top` down to the bottom of the icon, lit on the left, with its wick."""
    frame.box(x, top, width, height, "E").box(x + width - 1, top, 1, height, "e")
    frame.dot(x + width // 2, top - 1, "d")


def candle():
    """One candle of rose wax, its flame flickering: Couples' own cards (its launch, a new round, a follow-up)."""
    frames = []
    for t in range(72):
        f = Frame()
        candle_body(f, 3, 7, 7)
        f.box(3, 7, 5, 7, "C").box(8, 7, 1, 7, "c")
        flame(f, 4, 1, t)
        frames.append(f)
    return frames, []


def candles():
    """Mix, in Couples: three candles in its decks' colours, of different heights, each flame flickering on its own."""
    frames = []
    for t in range(72):
        f = Frame()
        for x, top, offset, wax in ((0, 8, 0, "Jj"), (4, 6, 5, "Ii"), (8, 9, 9, "Qq")):
            f.box(x, top, 3, HEIGHT - top, wax[0]).box(x + 2, top, 1, HEIGHT - top, wax[1])
            small = ("F\nf", "f\nF", ".\nF")[FLICKER[((t + offset) // 3) % len(FLICKER)]]
            f.rows(small, x + 1, top - 2)
        frames.append(f)
    return frames, []


def memories():
    """Memories: an old photograph, a sun setting over hills, its light now and then caught."""
    frames = []
    for t in range(80):
        f = Frame()
        f.box(1, 1, 10, 12, "W").box(2, 2, 8, 7, "m")
        f.rows("""
...MM...
..MMMM..
MMMMMMMM
""", 2, 6)
        f.rows("FF\nFF", 6, 3)
        if t < 14:
            f.dot(2 + t // 2, 10, "F")
        frames.append(f)
    return frames, []


def values():
    """Values: a balance, its pans slowly rising and falling in turn."""
    frames = []
    for t in range(96):
        tilt = (0, 1, 0, -1)[(t // 24) % 4]
        f = Frame()
        f.rows("""
.....VV.....
VVVVVVVVVVVV
.....vv.....
.....vv.....
.....vv.....
.....vv.....
.....vv.....
.....vv.....
...VVVVVV...
""", 0, 3)
        for x, dy in ((0, -tilt), (8, tilt)):
            f.rows("v..v\n.VV.\nVVVV", x, 5 + dy)
        frames.append(f)
    return frames, []


def whatif():
    """What if: a thought bubble with a question in it, the question fading in and out like a thought."""
    frames = []
    for t in range(80):
        f = Frame()
        f.rows("""
..HHHHHHH...
.HHHHHHHHH..
HHHHHHHHHHH.
HHHHHHHHHHH.
HHHHHHHHHHH.
HHHHHHHHHHH.
.HHHHHHHHH..
..HHHHHHH...
""", 0, 0)
        f.rows("Hh\n.h", 1, 9).dot(0, 12, "h")
        mark = "W" if t < 56 else "F"
        f.rows("""
.MMM.
M...M
...M.
..M..
.....
..M..
""", 3, 1, {"M": mark})
        frames.append(f)
    return frames, []


def ambition():
    """Work (key "ambition"): a mountain with a flag on its top, the flag in the wind."""
    frames = []
    for t in range(48):
        f = Frame()
        f.rows("""
.....A......
....AAA.....
...AAAAA....
..AAAAAAA...
.AAAAAAAAAa.
AAAAAAAAAAaa
""", 0, 8)
        f.rows("...WW\n..aWW", 2, 6)
        f.box(5, 3, 1, 6, "D")
        f.rows(("FFF\nFF." if (t // 8) % 2 == 0 else "FF.\nFFF"), 6, 3)
        frames.append(f)
    return frames, []


def couples():
    """Just us (key "couples"): two linked rings, the light running round them both."""
    frames = []
    rings = """
.CCC..CCC...
C...CC...C..
C...CC...C..
C...CC...C..
.CCC..CCC...
"""
    for t in range(60):
        f = Frame()
        f.rows(rings, 0, 5)
        glints = [(1, 5), (0, 7), (1, 9), (3, 9), (4, 7), (6, 5), (8, 5), (9, 7), (8, 9), (6, 9), (5, 7), (3, 5)]
        x, y = glints[(t // 5) % len(glints)]
        f.dot(x, y, "F")
        frames.append(f)
    return frames, []


BUBBLE_LEFT = """
.######.
########
########
########
.######.
.#......
"""
BUBBLE_RIGHT = """
.######.
########
########
########
.######.
......#.
"""


def friends():
    """Friends: two speech bubbles in its decks' colours, one answering the other, dots running in each as it talks."""
    frames = []
    for t in range(72):
        f = Frame()
        talking = 0 if t < 36 else 1
        f.rows(BUBBLE_LEFT, 0, 0, {"#": "M"})
        if t >= 30:
            f.rows(BUBBLE_RIGHT, 4, 7 - (1 if 30 <= t < 33 else 0), {"#": "V"})
        x, y = ((0, 0), (4, 7))[talking]
        for k in range(3):
            if (t // 4) % 4 > k:
                f.dot(x + 2 + 2 * k, y + 2, "W")
        frames.append(f)
    return frames, []


def hottakes():
    """Hot takes: a speech bubble with an exclamation mark, now and then shaking as if it cannot wait to say it."""
    frames = []
    shape = """
..ZZZZZZZ...
.ZZZZZZZZZz.
ZZZZZZZZZZZz
ZZZZZZZZZZZz
ZZZZZZZZZZZz
ZZZZZZZZZZZz
ZZZZZZZZZZZz
.ZZZZZZZZZz.
..ZZZZZZZz..
...zz.......
...z........
"""
    for t in range(64):
        shake = (0, 1, -1, 1, -1, 0)[t - 40] if 40 <= t < 46 else 0
        f = Frame()
        f.rows(shape, shake, 1)
        f.box(5 + shake, 3, 2, 4, "W").box(5 + shake, 8, 2, 1, "W")
        frames.append(f)
    return frames, []


def story():
    """Our story: an open book, now and then a page turning over from right to left."""
    frames = []
    book = """
.JJJJ..JJJJ.
JJJJJjjJJJJJ
JWWWJjjJWWWJ
JJJJJjjJJJJJ
JWWWJjjJWWWJ
JJJJJjjJJJJJ
JWWJJjjJWWWJ
JJJJJjjJJJJJ
.jjjjjjjjjj.
"""
    for t in range(72):
        f = Frame()
        f.rows(book, 0, 4)
        turn = t - 48
        if 0 <= turn < 16:
            # The page lifts off the right side, stands up over the spine, and lays down on the left.
            if turn < 8:
                width = 5 - (turn * 5) // 8
                f.box(7, 4, max(1, width), 8, "J").box(7, 3, max(1, width), 1, "J")
            else:
                width = ((turn - 8) * 5) // 8 + 1
                f.box(5 - width, 3, width, 9, "J")
        frames.append(f)
    return frames, []


def everyday():
    """Every day: two mugs side by side, steam rising from both."""
    frames = []
    mug = """
QQQQ..
QQQQqq
QQQQ.q
QQQQ.q
QQQQqq
.QQ...
"""
    for t in range(48):
        f = Frame()
        f.rows(mug, 0, 8).rows(mug, 6, 8, {"Q": "C", "q": "c"})
        for x, offset in ((1, 0), (7, 24)):
            rise = ((t + offset) // 6) % 8
            for k in range(2):
                y = 7 - ((rise + k * 4) % 8)
                if y >= 1:
                    f.dot(x + (y % 2), y, "w" if k else "W")
        frames.append(f)
    return frames, []


def dreams():
    """Dreams: a crescent moon, with stars twinkling around it in turn."""
    frames = []
    moon = """
..III...
.IIi....
IIi.....
IIi.....
IIi.....
IIi.....
.IIi....
..III...
"""
    stars = ((8, 2, 0), (10, 7, 8), (7, 11, 16))
    for t in range(48):
        f = Frame()
        f.rows(moon, 1, 3)
        for x, y, offset in stars:
            phase = (t + offset) % 24
            sparkle(f, x, y, 2 if phase < 6 else 1, "W" if phase < 6 else "w")
        frames.append(f)
    return frames, []


def sparkler():
    """The sparkle beside a name the bar picked: stars flash in turn for about a second, then it is clear."""
    frames = []
    stars = ((3, 3, 0), (9, 6, 4), (4, 10, 8), (10, 12, 12))
    for t in range(36):
        f = Frame()
        for x, y, start in stars:
            age = t - start
            size = (1, 2, 2, 2, 1, 1)[age] if 0 <= age < 6 else 0
            sparkle(f, x, y, size, "F" if size == 2 else "W")
        frames.append(f)
    # Clear at the end, padded, so the play-once animation leaves nothing behind.
    frames += [Frame() for _ in range(4)]
    return frames, []


# ---------------------------------------------------------------- the controls, for the first launch's hints
#
# The bar's own buttons as they look from above, so a hint's picture matches the button under the finger.
# Copied from the shared patterns in the BUSY Bar contest workspace (.tools/button_glyphs.py), which follow the
# top view in the official docs (docs.busy.app/bar/basics/controls): Start/Pause is a wide rounded trapezoid,
# OK is the round wheel. `#` is the button's body, `o` the wheel's centre.

START_12 = """
..########..
.##########.
############
############
############
"""
# The plate is about two and a half times wider than deep: 5 rows, set in the middle of the 14-row icon area.
START_Y = (HEIGHT - 5) // 2

OK_11 = """
...#####...
..#.....#..
.#.......#.
#...ooo...#
#..ooooo..#
#..ooooo..#
#..ooooo..#
#...ooo...#
.#.......#.
..#.....#..
...#####...
"""

# Where the wheel glyph sits in the 12x14 icon area.
OK_X, OK_Y = 0, 1


def ring_cells(pattern):
    """The pixels of a round glyph's ring, clockwise from the top: the path of the mark that shows a turn."""
    rows = pattern.strip("\n").split("\n")
    cx, cy = (len(rows[0]) - 1) / 2, (len(rows) - 1) / 2
    cells = [(x, y) for y, row in enumerate(rows) for x, letter in enumerate(row) if letter == "#"]
    return sorted(cells, key=lambda c: math.atan2(c[0] - cx, cy - c[1]) % (2 * math.pi))


RING = ring_cells(OK_11)


def wheel_glyph(frame, ring, centre):
    """The wheel: its ring and its centre in the given letters."""
    return frame.rows(OK_11, OK_X, OK_Y, {"#": ring, "o": centre})


# Each animation rests on the shared still picture for its control (white ring for a turn, white centre for a press,
# amber centre for a hold, grey plate for Start/Pause) and moves only to show the action.


def wheel():
    """Turn the wheel: a white ring round a grey centre, with a grey mark running round it."""
    frames = []
    for t in range(len(RING) * 2):
        f = wheel_glyph(Frame(), "W", "S")
        x, y = RING[(t // 2) % len(RING)]
        f.dot(OK_X + x, OK_Y + y, "S")
        px, py = RING[(t // 2 - 1) % len(RING)]
        f.dot(OK_X + px, OK_Y + py, "s")
        frames.append(f)
    return frames, []


def ok_press(hold):
    """Press OK: the wheel's centre lights white and stays lit. Held, it lights amber by degrees, stays, then lets go."""
    def draw():
        frames = []
        for t in range(60 if hold else 40):
            if hold:
                centre = "S" if t < 8 or t >= 52 else "u" if t < 20 else "U"
            else:
                centre = "S" if t < 8 else "W"
            frames.append(wheel_glyph(Frame(), "S", centre))
        return frames, []
    return draw


def start_button():
    """Press Start: the grey Start/Pause plate, lit white and one pixel lower while it is down."""
    frames = []
    for t in range(40):
        down = t < 12
        frames.append(Frame().rows(START_12, 0, START_Y + 1 if down else START_Y, {"#": "W" if down else "S"}))
    return frames, []


ICONS = {
    "family": family, "silly": silly, "pick": pick, "imagine": imagine, "you": you, "day": day, "big": big,
    "keep": keep, "shuffle": shuffle, "table": table,
    "candle": candle, "candles": candles, "memories": memories, "values": values, "whatif": whatif,
    "ambition": ambition, "couples": couples, "friends": friends, "hottakes": hottakes, "story": story,
    "everyday": everyday, "dreams": dreams, "sparkle": sparkler,
    "wheel": wheel, "ok": ok_press(False), "hold": ok_press(True), "start": start_button,
}

# ---------------------------------------------------------------- the deal
#
# A card is dealt: it slides off the pile, turns over, and opens until its edge is the edge of the display. Its
# back carries its deck's emblem, so the deal says where the question comes from. The last frames are clear: the
# app draws the question as they play.

CARD_W, CARD_H = 10, 14
PILE_X, CENTER_X = 3, 31

# Each deck's emblem, printed in its shade on the back of its cards: '#' is ink.
EMBLEMS = {
    "hottakes": """
.###.
##.##
##.##
#####
##.##
.###.
""",
    "story": """
##...##
###.###
###.###
###.###
.##.##.
""",
    "everyday": """
####..
####.#
####.#
####..
.##...
""",
    "dreams": """
..##
.#..
#...
#...
.#..
..##
""",
    "memories": """
######
#....#
#.##.#
#....#
######
""",
    "values": """
...#...
#######
#..#..#
##.#.##
...#...
.#####.
""",
    "whatif": """
.###.
#...#
...#.
..#..
.....
..#..
""",
    "ambition": """
...##.
...#..
..###.
.#####
######
""",
    "couples": """
.##..##.
#..##..#
#..##..#
.##..##.
""",
    "silly": """
.#..#.
.#..#.
......
#....#
.####.
""",
    "pick": """
.#....
######
.#....
......
....#.
######
....#.
""",
    "imagine": """
...#...
..###..
#######
.#####.
..###..
.##.##.
.#...#.
""",
    "you": """
.####.
######
######
.####.
.#....
""",
    "day": """
#..#..#
..###..
.#####.
#######
.#####.
..###..
#..#..#
""",
    "big": """
...##...
..####..
########
..####..
...##...
""",
    "keep": """
.##.##.
#######
#######
.#####.
..###..
...#...
""",
}


def card_back(f, x, w, face, shade, emblem=None):
    """The back of a card `w` wide at x: its face, its edge, and its emblem once it is full width."""
    f.box(x, 1, w, CARD_H, face)
    if w >= 6:
        f.edge(x, 1, w, CARD_H, shade)
    if emblem and w == CARD_W:
        rows = emblem.strip("\n").split("\n")
        f.rows(emblem.replace("#", shade), x + (CARD_W - len(rows[0])) // 2, 1 + (CARD_H - len(rows)) // 2)


def pile(f, face, shade, cards=3):
    """What is left of the pile: the edges of the cards under the top one."""
    for i in range(cards):
        f.box(PILE_X - 1 - i, 2 + i, 1, CARD_H - 1 - i * 2, shade if i % 2 == 0 else face)


def deal(key):
    face, shade = DECKS[key]
    emblem = EMBLEMS[key]

    def draw():
        frames = []
        # The pile waits.
        for _ in range(3):
            f = Frame(*SCREEN, fill="X")
            pile(f, face, shade)
            card_back(f, PILE_X, CARD_W, face, shade, emblem)
            frames.append(f)
        # The top card slides to the middle, fast at first.
        for i in range(1, 8):
            go = 1 - (1 - i / 7) ** 2
            f = Frame(*SCREEN, fill="X")
            pile(f, face, shade)
            card_back(f, PILE_X, CARD_W, shade, shade)
            card_back(f, round(PILE_X + (CENTER_X - PILE_X) * go), CARD_W, face, shade, emblem)
            frames.append(f)
        # It turns over: narrower, then wider again with its face up.
        for w, up in ((8, False), (4, False), (2, False), (2, True), (6, True), (10, True)):
            f = Frame(*SCREEN, fill="X")
            pile(f, face, shade)
            card_back(f, PILE_X, CARD_W, shade, shade)
            x = CENTER_X + (CARD_W - w) // 2
            if up:
                f.box(x, 1, w, CARD_H, "W")
            else:
                card_back(f, x, w, face, shade)
            frames.append(f)
        # It opens until its edge is the display's.
        for i in range(1, 7):
            go = (i / 6) ** 1.5
            left = round(CENTER_X * (1 - go))
            right = round(CENTER_X + CARD_W + (SCREEN[0] - CENTER_X - CARD_W) * go)
            f = Frame(*SCREEN, fill="X")
            top, height = (1, CARD_H) if i < 6 else (0, SCREEN[1])
            f.box(left, top, right - left, height, ".")
            f.edge(left, top, right - left, height, face if i < 5 else shade)
            frames.append(f)
        frames.append(Frame(*SCREEN))
        frames.append(Frame(*SCREEN))
        return frames, []
    return draw


WIDE = {f"deal_{key}": deal(key) for key in DECKS}

# ---------------------------------------------------------------- packing


def encoder():
    """The firmware's converter. Its command line part wants colorlog, which the converter itself does not use."""
    if not ENCODER:
        raise SystemExit("Set BUSY_FIRMWARE_SCRIPTS to the scripts folder of github.com/busy-app/busybar-firmware.")
    sys.modules.setdefault("colorlog", types.ModuleType("colorlog"))
    sys.path.insert(0, ENCODER)
    try:
        from seq2anim import BSBAnimConverter
    except ImportError as e:
        raise SystemExit(f"The firmware's encoder was not found in {ENCODER} ({e}).")
    return BSBAnimConverter()


def save_anim(convert, name, frames, sections):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{name}.anim"
    with tempfile.TemporaryDirectory(prefix="table-talk-art-") as tmp:
        folder = Path(tmp)
        for i, frame in enumerate(frames):
            frame.image().save(folder / f"frame_{i}.png")
        meta = {"fps": FPS, "color_mode": "argb8888", "sections": [{"name": n, "start": a, "end": b} for n, a, b in sections]}
        (folder / "meta.json").write_text(json.dumps(meta))
        convert.convert_dir(folder, path)
    print(f"  {path.relative_to(APP)}: {len(frames)} frames, {path.stat().st_size} bytes")


def save_overview(folder, drawn, scale=6, shown=8):
    """Every icon on one sheet: a row each, `shown` frames spread over its loop."""
    sheet = Image.new("RGBA", (shown * (WIDTH + 1) * scale, len(drawn) * (HEIGHT + 1) * scale), (0, 0, 0, 255))
    for row, frames in enumerate(drawn.values()):
        for i in range(shown):
            im = frames[i * len(frames) // shown].image().resize((WIDTH * scale, HEIGHT * scale), Image.NEAREST)
            sheet.alpha_composite(im, (i * (WIDTH + 1) * scale, row * (HEIGHT + 1) * scale))
    folder.mkdir(parents=True, exist_ok=True)
    sheet.save(folder / "overview.png")


def save_strip(folder, name, frames, scale=4, step=1):
    """The frames of an animation as large as the display, one under another, over a gray that stands for the question."""
    shown = frames[::step]
    width, height = shown[0].width, shown[0].height
    sheet = Image.new("RGBA", (width * scale, len(shown) * (height + 1) * scale), (40, 40, 40, 255))
    for i, frame in enumerate(shown):
        im = Image.new("RGBA", (width, height), (90, 90, 110, 255))
        im.alpha_composite(frame.image())
        sheet.paste(im.resize((width * scale, height * scale), Image.NEAREST), (0, i * (height + 1) * scale))
    folder.mkdir(parents=True, exist_ok=True)
    sheet.save(folder / f"{name}.png")


# ---------------------------------------------------------------- the app's icons

# A speech bubble with a question mark: a question asked at the table. Drawn to BUSY's rules for app icons.
#
# Front, 8x8: the bubble in three yellows lit from the top right (the light tone on the top and right edges, the
# dark one on the bottom, the left and the tail), the question mark in dark ink so it reads against the yellow.
# Every pixel is fully opaque or fully clear.
APP_ICON_COLORS = {"H": "#FFF4B0", "B": "#FFD030", "S": "#B07C10", "Q": "#3A2208", "#": "#888888"}
APP_ICON_FRONT = (
    ".HHHHHH.",
    "SBBQQBBH",
    "SBQBBQBH",
    "SBBBQBBH",
    "SBBBBBBH",
    "SBBBQBBH",
    ".SSSSSS.",
    ".SS.....",
)
# Back, 11x11: the same bubble in the one grey BUSY asks for, #888888, with no shading; the question mark is cut out
# of it, its slope a staircase of two pixels a row.
APP_ICON_BACK = (
    "..#######..",
    ".#########.",
    "####...####",
    "###.###.###",
    "######..###",
    "#####..####",
    "#####.#####",
    "###########",
    "#####.#####",
    ".#########.",
    ".##........",
)


def app_icon(rows):
    im = Image.new("RGBA", (len(rows[0]), len(rows)), CLEAR)
    for y, row in enumerate(rows):
        for x, mark in enumerate(row):
            if mark != ".":
                h = APP_ICON_COLORS[mark]
                im.putpixel((x, y), (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255))
    return im


def save_app_icons():
    """src/appmeta/icon_front_8x8.png and icon_back_11x11.png: the icons the bar's menu shows for the app."""
    folder = APP / "src/appmeta"
    for name, rows in [("icon_front_8x8.png", APP_ICON_FRONT), ("icon_back_11x11.png", APP_ICON_BACK)]:
        app_icon(rows).save(folder / name)
        print(f"  src/appmeta/{name}")


def main():
    args = sys.argv[1:]
    save_app_icons()
    if "--icons" in args:
        return
    sheets = Path(args[args.index("--sheets") + 1]) if "--sheets" in args else None
    convert = encoder()
    drawn = {}
    for name, draw in ICONS.items():
        frames, sections = draw()
        drawn[name] = frames
        save_anim(convert, name, frames, sections)
    if sheets:
        save_overview(sheets, drawn)
    for name, draw in WIDE.items():
        frames, sections = draw()
        save_anim(convert, name, frames, sections)
        if sheets:
            save_strip(sheets, name, frames, step=2)


if __name__ == "__main__":
    main()
