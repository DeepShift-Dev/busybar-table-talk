# Table Talk

Conversation starters for the dinner table, on the BUSY Bar. Put the bar in the middle of the table, pick a deck,
deal a question, and everybody answers.

![Two questions with their deck's line down the left edge (Silly in Family, Hot takes in Friends), the three editions' title cards (Family, Friends and Couples), Mix in Family, the Hot takes deck in Friends, and the back display: the whole question with what each control does, and the deck list](media/table-talk.png)

- **240 Family questions**, written for this app, in six decks: Silly, Pick one (would you rather), Imagine, About you,
  Our day and Big ideas. **Mix** deals from all of them; **Keepers** holds the questions your table kept.
- **No repeats:** a question does not come back until its deck is used up, and the bar remembers where you were.
- **For all ages:** every Family question is kind and safe for a family table.
- **Who answers first:** OK picks fairly, everyone once before anyone twice, with a sparkle round the name; or the
  names take turns, one per question.
- **Both sides of the table:** the front shows two lines at a time, with a line in the deck's colour down its left
  edge; a longer question rolls on (two lines at once when it needs two rolls) and back to the top. The back shows
  all of it at once in large letters.

Everything is built in: it needs no Wi-Fi and no account, and nothing leaves the bar.

## Three editions

**Family** is the default: the bright decks above, for all ages. **Friends** and **Couples** are switched on only in
the settings (Edition), so children do not land in them by accident. Every launch opens on a short title card naming
the edition, in its own icon and colour, which gives way to the decks by itself (any press skips it), and the back
display names the edition. Friends and Couples both have:

- **Follow-ups:** press OK on a question to reveal its follow-up, so the conversation goes deeper instead of moving
  on; OK again brings the question back.
- **Rounds:** the evening deepens. A sitting starts with Warm-up questions, and every five questions it goes a round
  deeper: Deeper, then Deepest.

**Friends**, for grown-ups around a table: 240 questions in five bright decks, Memories, Values, What if, Work and
Hot takes (playful opinions to argue about). Lively colours and icons; never explicit.

**Couples**, warm conversation for two: 144 questions in four decks, Our story, Every day, Dreams and Just us. By
candlelight with colour in it: candles in the decks' colours, warm words, a softer deal and an unhurried pace. Kind
and thoughtful, never explicit or flirty.

## Controls

| Control | On the decks | On a question |
| --- | --- | --- |
| Turn the wheel | pick a deck | move a long question up or down (a line, or two for a question that needs two rolls) |
| Start/Pause | deal a question | deal the next one |
| OK | pick who answers first | Family: pick who answers first. Friends, Couples: show the follow-up, or the question again |
| Hold OK (about 3/4 s) | | keep the question, or let it go |
| Back | leave the app | back to the decks |

The first launch shows one card per control, the control's name in blue: each press moves on one card and does
nothing else, and Back puts the cards away. **Show tips: Always** shows them at every launch. The back display names
what the controls do on that screen, Back included, in two lines of small capitals; on a long question the scroll bar
shows that the wheel moves it, and a turn past either end nudges it a pixel, with a soft low note. A press during the
deal shows the question at once.

## Settings

| Setting | What it does | Default |
| --- | --- | --- |
| Edition | Family; Friends (grown-ups' questions with follow-ups, in rounds); or Couples (for two, by candlelight) | Family |
| Who's playing | names separated by commas, typed in the bar's web page (the back display of the deck list gives its address) | empty |
| Who starts | OK picks: a fair pick when OK is pressed. In turn: each question names the next person | OK picks |
| Scroll pace | how long a long question stays before it rolls on: slow (3 s), medium (2 s), fast (1.5 s), or wheel (it moves only when you turn it) | medium |
| Sounds | deal, pick, keep and shuffle sounds | on |
| Show tips | Once: the tip cards show the first time the app opens. Always: every time it opens | Once |

## How it is built

The app is TypeScript, built with `busy-cli` into a package the bar runs in its JavaScript engine. `src/main.ts`
only wires the parts together: the app's state, what each control does to it, and when to draw. The rules are
pure functions with nothing of the bar in them, tested on a computer; the modules that touch the bar sit around them.

| Module | Its one job |
| --- | --- |
| `main.ts` | the wiring: controls in, frames out |
| `opening.ts` | how every launch opens: the edition's title card, then the tip cards when they are due |
| **Rules (pure, tested)** | |
| `sitting.ts` | the state of a sitting: the question showing, who starts, the round, each step returning the next |
| `question.ts` | what Start/Pause deals next: a question (and its follow-up), a deck that starts over, or no keepers yet |
| `editions.ts` | the three editions and their looks, the rounds of a Friends or Couples sitting, and which kept questions each shows |
| `dealer.ts`, `bag.ts` | dealing without repeats, Mix, cards held back for a round; the dice |
| `places.ts` | the deck list the wheel goes through, and what it says about each place |
| `starter.ts` | who answers first: the fair pick and taking turns |
| `keepers.ts` | the kept questions (up to 48): keep, let go, a shuffled round |
| `controls.ts`, `input.ts` | the bar's key events as presses, holds and turns; what each means where it is used |
| `roll.ts` | a long question rolling on (a line, or two at once) and back to the top |
| `config.ts` | the settings, checked |
| **Drawing** | |
| `frames.ts` | which screen the state calls for, front and back |
| `stage.ts` | what covers the display for a moment (a tip, the deal, a word) and when it gives way, or is cut short |
| `views.ts` | every screen as display elements |
| `palette.ts` | the colours the rules and the views share |
| `fonts.ts` | text widths, for names, help lines and the back display |
| `screen.ts` | one request to the display at a time, only what changed; a new screen replaces the old in one request, so they never mix; a refused one is sent again |
| **The bar** | |
| `settings.ts` | reading the settings, at launch and every few seconds; the bar's address for the names |
| `store.ts` | what is remembered between launches, checked when read; written at the first change, then at most every 2 s |
| `sound.ts`, `timer.ts`, `timing.ts` | sounds; one timer helper that never clears a timer that fired; how long each moment lasts |
| `decks.ts`, `widths.ts`, `sound-lengths.ts` | generated from `QUESTIONS.md`, the fonts and the sounds (do not edit) |
| `shared/device.ts` | the six requests the app sends the bar (draw, clear, play, stop, read settings, its Wi-Fi address) |

**Memory.** The app asks the bar for 256 KiB of heap (`heap_size_kib` in `src/appmeta/manifest.json`). Its peak is
about 162 KiB on firmware 1.5.1 and 1.4.1, measured over a run of deals with who starts and follow-ups in each of the
three editions. Most of that is the 624 questions and their follow-ups, held from the start. The device library's own
client loads all 52 of the bar's API calls, about 27 KiB of code held for the whole run, so the app uses its own small
client in `shared/device.ts` and keeps the library for its types only.

Two things the bar cannot do drive the design. It cannot break lines, so `tools/make_decks.py` fits every
question to the 72x16 display once, at build time, choosing where the lines break. And drawing from JavaScript is
slow, so motion comes from `.anim` files the bar's firmware plays by itself: the deal, the deck icons, the table
where the light runs round. The rolling of a long question is the exception: a few text elements moved a pixel at a
time, which the bar draws quickly enough to glide.

## Tests

```sh
npm test
```

It runs `tools/test_rules.ts` with Node 24 (which runs TypeScript as it is; nothing more to install). The tests deal
every deck to the end, and check the rounds, the deck list, the next question, the fair pick, taking turns,
keepers, what each control means, slow presses against holds, the rolling, the settings, text fitting, the help
lines, the tip cards and their blue control names, the deck line, the sparkle, and saving (at once, then at most
every 2 s).

It then runs `tools/screen.test.ts` with `node --test`: the screen helper against a stand-in bar. A new screen and
the old one's elements, moved off the display, go in one request, and the old ones are cleared after. Firmware 1.5.1
refuses an app's draws and clears (409) while a BUSY or custom timer runs; the test plays that refusal and checks the
app carries on quietly and shows its newest frame, whole, once the timer ends.

## Changing the questions

The questions live in [QUESTIONS.md](QUESTIONS.md), one per line under their deck's heading, with one `>` line
saying what the deck holds. In Friends and Couples, a line is `[1]`, `[2]` or `[3]` (its round), the question, then
`//` and its follow-up.

```sh
npm install                   # once: the font metrics come from busy-lib
python3 tools/make_decks.py   # writes src/decks.ts and src/widths.ts; --show prints every question as it will look
```

The tool fits each question to at most four lines, and checks it fits the back display in three
lines. If a question breaks a rule, it says which one and writes nothing. Changing the questions restarts every
deck's no-repeat record on the bar; kept questions stay.

Letter widths are measured from the BUSY Bar's built-in fonts (SIL Open Font License 1.1, based on Ark Pixel Font, © 2021 TakWolf, © 2024-2026 Flipper FZCO).

## Art, sounds and icon

Everything is drawn or computed by the app's own Python 3 scripts. The colours of the decks are in
`tools/palette.py`, shared by the questions and the art. Family and Friends are bright; Couples is candlelight with
colour in it, with candles that flicker. Each edition has a picture of its own, on its title card and its Mix: for
Family, three cards of its decks, the front one calmly turning over every two seconds or so to the next deck's own
picture; for Friends, two speech bubbles talking; for Couples, candles. The tip cards picture the bar's real buttons as they look from above: Start/Pause as its wide
rounded plate, OK as the round wheel. Each picture moves to show the action and rests on the same look as the author's
other apps: a white ring for a turn, a white centre for a press, an amber centre for a hold, a grey plate for
Start/Pause (lit and a pixel lower while pressed).

```sh
BUSY_FIRMWARE_SCRIPTS=<busybar-firmware>/scripts python3 tools/make_art.py   # src/animations/*.anim
python3 tools/make_sounds.py                                                 # src/sounds/*.snd
```

`make_art.py` needs Pillow (`pip install pillow`) and packs the frames with the encoder in the scripts folder of
[busybar-firmware](https://github.com/busy-app/busybar-firmware). It also draws the two app icons in `src/appmeta`, a
speech bubble with a question mark; `python3 tools/make_art.py --icons` draws only those and needs no encoder.
`make_sounds.py` needs nothing: a `.snd` file is raw 16-bit PCM, computed outright.

## Building

```sh
npm install
npm run typecheck
npm run build         # dist/io.github.deepshift-dev.talk.tgz
npm run app:install   # install it on a BUSY Bar connected over USB
npm run app:run
```

Emulator-tested in the BUSY Bar Emulator on firmware 1.5.1 and 1.4.1.

## Support

Questions, bugs and ideas are welcome: open an issue in this repository on GitHub
(https://github.com/DeepShift-Dev/busybar-table-talk/issues).

## Licence

MIT.
