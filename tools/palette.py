"""
The decks' colours: one place for make_decks.py (which writes them into src/decks.ts for the app) and make_art.py
(which paints the icons and the deal with them). Each deck has a bright face and a darker shade for edges and prints.
The Family and Friends decks are bright; the Couples decks are candlelight with colour in it.
"""

# key (names the icon and the deal animation), heading in QUESTIONS.md, face, shade
FAMILY = [
    ("silly", "Silly", "#FFD84A", "#B88A10"),
    ("pick", "Pick one", "#FF9A40", "#B05A10"),
    ("imagine", "Imagine", "#C89CFF", "#7848C0"),
    ("you", "About you", "#FF86B4", "#B04070"),
    ("day", "Our day", "#6CE08A", "#2C8848"),
    ("big", "Big ideas", "#62BCFF", "#2468B8"),
]

# Friends: bright and lively, colours of its own beside Family's.
FRIENDS = [
    ("memories", "Memories", "#FF8FD0", "#B0408A"),
    ("values", "Values", "#3EE6C0", "#16906E"),
    ("whatif", "What if", "#9C8CFF", "#5440C8"),
    ("ambition", "Work", "#FFC83D", "#A87A0C"),
    ("hottakes", "Hot takes", "#FF6448", "#B02A18"),
]

# Couples: candlelight, with more colour in it: coral, honey, lavender and rose.
COUPLES = [
    ("story", "Our story", "#FF9A78", "#A84C30"),
    ("everyday", "Every day", "#FFCC6A", "#A8781C"),
    ("dreams", "Dreams", "#C4A2FF", "#6E4CB8"),
    ("couples", "Just us", "#FF7A9A", "#A83050"),
]

DECKS = FAMILY + FRIENDS + COUPLES

# The Keepers deck: the kept questions, dealt from the app and not from QUESTIONS.md.
KEEPERS = ("keep", "Keepers", "#FF5060", "#A82838")
