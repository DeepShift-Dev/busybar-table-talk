// Table Talk: conversation starters for the dinner table. The bar sits in the middle of the table; someone picks a
// deck, deals a question, and everybody answers.
//
//   The deck list    wheel: pick a deck (Mix is all of them)   Start: deal a question
//                    OK: who answers first                     Back: leave
//   A question       Start: the next one                       wheel: move a long question a line
//                    OK: who answers first                     hold OK: keep it, or let it go
//                    Back: back to the deck list
//
// Three editions in one app, chosen in the settings (editions.ts): Family; and Friends and Couples, where OK on a
// question reveals its follow-up and the questions deepen over rounds: Warm-up, Deeper, Deepest.
//
// This file only wires the parts together: what each control does, and when to draw. The rules are pure modules
// tested away from the bar (npm test): sitting.ts (the state of a sitting), question.ts and dealer.ts (what to deal),
// editions.ts (the editions and rounds), starter.ts (who starts), keepers.ts, places.ts (the deck list), input.ts and
// controls.ts (what a control means). opening.ts runs the title card and the tips at launch.
import { device } from "@shared/device";
import manifest from "./appmeta/manifest.json";
import { createDice, fresh, mark } from "./bag.ts";
import { DEFAULTS, deepEdition, type Config } from "./config.ts";
import { createControls } from "./controls.ts";
import type { Table } from "./dealer.ts";
import { COUPLES, FAMILY, FRIENDS, STARTERS } from "./decks.ts";
import { EDITIONS, ROUNDS, keptIn, roundAfter, tablesFor } from "./editions.ts";
import { backOf, frontOf } from "./frames.ts";
import { intentFor, type Intent } from "./input.ts";
import { toggleKept } from "./keepers.ts";
import { createOpening } from "./opening.ts";
import { GOLD, RED } from "./palette.ts";
import { PLACES, turnPlace } from "./places.ts";
import { nextQuestion, type Showing } from "./question.ts";
import { createRoll } from "./roll.ts";
import { createScreen, type ShowOptions } from "./screen.ts";
import { barAddress, readSettings, watchSettings } from "./settings.ts";
import { NEW_SITTING, atDecks, picked, presented, restarted } from "./sitting.ts";
import { createPlayer } from "./sound.ts";
import { nextTurn, pickFirst, seatingFor } from "./starter.ts";
import { createSaver, loadKept, loadState, saveKept, saveState, type Side } from "./store.ts";
import { createStage } from "./stage.ts";
import { createTimer } from "./timer.ts";
import * as ms from "./timing.ts";
import { TOASTS, deckDone, followCard, maxOffset, roundCard, rollStep, type Toast } from "./views.ts";

const APP = manifest.id;

function main(): void {
  const report = (err: unknown): void => console.error(`${APP}: ${err instanceof Error ? err.message : String(err)}`);

  const screen = createScreen(APP, device, report);
  let config: Config = DEFAULTS;
  const player = createPlayer(APP, () => config.sounds, report);
  const dice = createDice();
  const readControl = createControls();
  const saved = loadState();
  saved.place %= PLACES(FAMILY.length);
  saved.friends.place %= PLACES(FRIENDS.length);
  saved.couples.place %= PLACES(COUPLES.length);
  const saver = createSaver(() => saveState(saved), ms.SAVE_GAP_MS, report);
  const roll = createRoll(() => draw());
  const stage = createStage((options) => draw(options), () => roll.stop());
  const cover = stage.cover;
  const opening = createOpening(stage, () => resume(), report);
  let settings: { stop(): void } | null = null;
  /** A turn past the end of a question moves it a pixel that way (1 up, -1 down) and back. */
  const nudgeTimer = createTimer();
  let bump = 0;
  /** The bar's address on its network, for where to type the names. */
  let address: string | null = null;
  let kept = loadKept();
  let sit = NEW_SITTING;
  let ready = false;
  let stopped = false;

  const deep = (): boolean => deepEdition(config.edition);
  const look = () => EDITIONS[config.edition];
  /** The edition's place on the deck list and record of dealt cards. */
  const side = (): Side => (config.edition === "friends" ? saved.friends : config.edition === "couples" ? saved.couples : saved);
  const tables = (): Table[] => tablesFor(config.edition, side().used, sit.round);
  /** The table the counts on the displays come from: every card the edition can deal. */
  const table = (): Table => tables()[tables().length - 1];
  const keptHere = () => keptIn(kept, config.edition);

  function draw(options?: ShowOptions): void {
    if (!ready || stopped) return;
    const { showing, deals, starter, round, following } = sit;
    const scene = { overlay: stage.overlay, showing, offset: roll.offset + bump, deals, place: side().place, table: table(), kept: keptHere(), config, starter, round, following, address };
    screen.show([...frontOf(scene), ...backOf(scene)], options);
  }

  /** A long question (or follow-up) rolls on by itself while nothing covers it; Couples at a quieter pace. */
  const rollOn = (): void => {
    if (sit.showing === null || stage.overlay !== null) return;
    const card = sit.following && sit.showing.follow !== null ? sit.showing.follow : sit.showing.view;
    roll.go(maxOffset(card), rollStep(card), config.lineMs * look().pace);
  };

  /** Back to what is under the overlays: the question, rolling on again, or the deck list. */
  function resume(): void {
    stage.clear();
    draw();
    rollOn();
  }

  const say = (toast: Toast, durationMs: number, blink?: string): void => cover({ kind: "toast", toast }, durationMs, resume, { blink });

  // ---------------------------------------------------------------- who starts

  /** OK: the light runs round the table, then a fair pick says who answers first. */
  const pickStarter = (): void => {
    sit = { ...sit, starter: "", carried: "" };
    player.play("pick");
    cover({ kind: "picking" }, ms.PICK_MS, () => {
      const pick = pickFirst(config.names, STARTERS, saved.seating, saved.rulesUsed, sit.lastPick, dice);
      saved.seating = pick.seating;
      saved.rulesUsed = pick.rulesUsed;
      sit = picked(sit, pick.line, pick.value);
      saver.soon();
      cover({ kind: "starter", value: pick.value, isName: pick.isName }, ms.STARTER_MS, resume, { blink: GOLD });
    });
  };

  /** Taking turns: the next name, shown before the question it is for. */
  const showTurn = (): void => {
    const turn = nextTurn(config.names, seatingFor(config.names, saved.seating));
    saved.seating = turn.seating;
    sit = { ...sit, starter: `${turn.name} starts` };
    saver.soon();
    cover({ kind: "turn", value: turn.name }, ms.TURN_MS, resume);
  };

  // ---------------------------------------------------------------- dealing and keeping

  /** Puts a question on the display: the deal has the display to itself, then the question (or whose turn). */
  const present = (next: Showing): void => {
    sit = presented(sit, next);
    roll.reset();
    nudgeTimer.cancel();
    bump = 0;
    player.play(config.edition === "couples" ? "dealSoft" : "deal");
    const turn = config.turns && config.names.length > 0 && sit.starter === "";
    cover({ kind: "dealing" }, ms.DEAL_MS, turn ? showTurn : resume);
  };

  /** Start: the next question from the place the wheel is on; in Friends and Couples, a new round's card first. */
  function deal(): void {
    const reached = roundAfter(sit.dealt);
    if (deep() && reached !== sit.round) {
      sit = { ...sit, round: reached };
      player.play("round");
      return cover({ kind: "toast", toast: roundCard(look(), ROUNDS[reached], reached, ROUNDS.length) }, ms.ROUND_MS, deal, { blink: GOLD });
    }
    const next = nextQuestion(side().place, tables(), keptHere(), sit.keeperQueue, sit.showing?.view.text ?? null, dice, look().ink);
    sit = { ...sit, keeperQueue: next.queue };
    const dealt = next.dealt;
    if (dealt.kind === "no keepers") {
      // The last one was just let go: the question it was is put away too.
      sit = atDecks(sit);
      say(TOASTS.noKeepers, ms.NOTE_MS);
    } else if (dealt.kind === "used up") {
      for (const deck of dealt.decks) side().used[deck] = fresh(look().decks[deck].cards.length);
      saver.soon();
      player.play("shuffle");
      cover({ kind: "shuffling", toast: deckDone(dealt.color) }, ms.SHUFFLE_MS, deal, { blink: dealt.color });
    } else {
      if (dealt.card !== undefined) {
        side().used[dealt.showing.deck] = mark(side().used[dealt.showing.deck], dealt.card);
        sit = { ...sit, dealt: sit.dealt + 1 };
        saver.soon();
      }
      present(dealt.showing);
    }
  }

  /** Hold OK on a question: it is kept, or let go if it was kept already. */
  const toggleKeep = (): void => {
    if (sit.showing === null) return;
    const result = toggleKept(kept, sit.showing.kept);
    if (result.outcome === "full") return say(TOASTS.full, ms.TOAST_MS);
    kept = [...result.list];
    // The places in the list have moved: the round of kept questions starts anew.
    sit = { ...sit, keeperQueue: [] };
    saveKept(kept, report);
    player.play(result.outcome === "kept" ? "keep" : "drop");
    if (result.outcome === "kept") say(TOASTS.kept, ms.TOAST_MS, RED);
    else say(TOASTS.letGo, ms.TOAST_MS);
  };

  /** Friends and Couples, OK on a question: its follow-up, opened with a word; OK again, back to the question. */
  const toggleFollow = (): void => {
    if (sit.showing === null || sit.showing.follow === null) return;
    sit = { ...sit, following: !sit.following };
    roll.reset();
    if (sit.following) cover({ kind: "toast", toast: followCard(look()) }, ms.FOLLOW_MS, resume);
    else resume();
  };

  /** A turn past either end of a question (or any turn of one that fits): it nudges a pixel and back, with a low note. */
  const edge = (delta: number): void => {
    if (bump === 0) player.play("edge");
    bump = delta > 0 ? 1 : -1;
    draw();
    nudgeTimer.start(ms.NUDGE_MS, () => {
      bump = 0;
      draw();
    });
  };

  /** Every launch, and every change of edition, opens on the edition's title card. */
  const begin = (launch: boolean): void => opening.begin(look(), deep(), launch && config.tipsAlways);

  const leave = (): void => {
    stopped = true;
    stage.clear();
    roll.stop();
    nudgeTimer.cancel();
    settings?.stop();
    player.stop();
    screen.close();
    saver.now();
    // Not from inside the handler: with nothing else left, the unbind ends the app while this still runs.
    setTimeout(unbind, 0);
  };

  // ---------------------------------------------------------------- controls

  const act = (intent: Intent): void => {
    switch (intent.kind) {
      case "deal":
        return deal();
      case "pick":
        return pickStarter();
      case "keep":
        return toggleKeep();
      case "follow":
        return toggleFollow();
      case "line":
        draw();
        if (!roll.nudge(intent.delta)) edge(intent.delta);
        return;
      case "deck":
        side().place = turnPlace(side().place, intent.delta, look().decks.length);
        // So it opens on this deck next time, even when it is closed from outside.
        saver.soon();
        return draw();
      case "decks":
        sit = atDecks(sit);
        return resume();
      case "leave":
        return leave();
      case "skip":
        return stage.skip();
      case "none":
        return;
    }
  };

  const unbind = listen("input", (event) => {
    if (stopped || !ready) return;
    dice.stir(Date.now());
    // Firmware 1.3.1 clears the app's elements on a short Back: the next frame goes out whole.
    if (event.key === "back" && event.action === "short") screen.reset();
    const control = readControl(event);
    if (control === null || opening.take(control)) return;
    const kind = stage.overlay?.kind ?? null;
    if (kind === "tip") return; // the opening takes every control on a tip card
    const intent = intentFor(control, kind, sit.showing !== null, deep());
    if (intent.kind === "none") return;
    if (intent.kind === "skip") return stage.skip();
    // Whatever covers the display for a moment gives way, except a deal on its way (input.ts decides about that).
    if (kind !== null && kind !== "dealing") {
      if (kind === "picking") player.stop();
      stage.clear();
    }
    act(intent);
  });

  // The settings say which cards count: nothing is drawn before they are read.
  void readSettings()
    .then((loaded) => {
      if (stopped) return;
      config = loaded;
      ready = true;
      begin(true);
      // Where the names are typed: the bar's own web page, by its address. Without it the app says "the bar's web page".
      void barAddress().then((ip) => {
        if (stopped || ip === null) return;
        address = ip;
        draw();
      });
      settings = watchSettings(
        () => config,
        (next) => {
          const newEdition = next.edition !== config.edition;
          config = next;
          if (newEdition) {
            sit = restarted(sit);
            roll.reset();
            return begin(false);
          }
          draw();
          if (stage.overlay === null) rollOn();
        },
        report,
      );
    })
    .catch(report);
}

main();
