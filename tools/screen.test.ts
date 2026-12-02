// The screen helper (src/screen.ts) against a stand-in bar, outside the BUSY Bar:
//
//     node --test tools/screen.test.ts        (npm test runs it too)
//
// Firmware 1.5.1 answers 409 to every draw and clear of an app while a BUSY or custom timer runs ("Not drawn due to
// low priority", "not cleared due to low priority"). A stand-in plays the refusal here: the screen must not report
// it, must not get stuck, and must leave the displays showing the newest frame, whole, once the timer ends.
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { MAX_ELEMENTS, OFF_X, RETRY_MS, createScreen, refused, type Displays, type Element } from "../src/screen.ts";

/** A stand-in bar: what it shows, by element id, and every request it was sent. */
function standIn() {
  const shown = new Map<string, string>();
  const calls: string[] = [];
  let timer = false;
  const no = (words: string): Error => Object.assign(new Error(words), { status: 409 });
  const displays: Displays = {
    async DisplayDraw(params) {
      const blink = params.led_notification_color === undefined ? "" : " blink";
      calls.push(`draw ${(params.elements ?? []).map((e) => e.id).join(",")}${blink}`);
      if (timer) throw no("Not drawn due to low priority");
      for (const element of params.elements ?? []) shown.set(element.id, JSON.stringify(element));
    },
    async DisplayClear(params) {
      calls.push(params?.element_ids ? `clear ${params.element_ids.join(",")}` : "clear all");
      if (timer) throw no("not cleared due to low priority");
      if (params?.element_ids) for (const id of params.element_ids) shown.delete(id);
      else shown.clear();
    },
  };
  return {
    displays,
    shown,
    calls,
    set timer(on: boolean) {
      timer = on;
    },
  };
}

const rect = (id: string, x: number): Element => ({
  id,
  type: "rectangle",
  x,
  y: 0,
  width: 1,
  height: 1,
  fill: "solid",
  fill_colors: ["#FFFFFFFF"],
  border_width: 0,
  align: "top_left",
});

/** Lets the screen's awaited requests run to their end. */
const settle = async (): Promise<void> => {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
};

test("a refusal is told apart from other failures", () => {
  assert.equal(refused(Object.assign(new Error("not cleared due to low priority"), { status: 409 })), true);
  assert.equal(refused(new Error("Not drawn due to low priority")), true);
  assert.equal(refused(Object.assign(new Error("Elements number limit exceeded"), { status: 400 })), false);
  assert.equal(refused("409"), false);
});

test("one request swaps the screen: the new elements and the gone ones moved off, then the gone ones cleared", async () => {
  const bar = standIn();
  const reports: unknown[] = [];
  const sent: Element[][] = [];
  const draw = bar.displays.DisplayDraw;
  bar.displays.DisplayDraw = async (params) => {
    sent.push(params.elements ?? []);
    await draw(params);
  };
  const screen = createScreen("app", bar.displays, (err) => reports.push(err));
  screen.show([rect("a", 0), rect("b", 1)]);
  await settle();
  screen.show([rect("a", 0), rect("c", 2)]);
  await settle();
  screen.show([rect("d", 3)]);
  await settle();
  // Only what changed is drawn; nothing is cleared before the draw that replaces it.
  assert.deepEqual(bar.calls, ["draw a,b", "draw b,c", "clear b", "draw a,c,d", "clear a,c"]);
  // The gone elements ride in that draw as they were, moved off the display.
  assert.deepEqual(sent[1][0], { ...rect("b", 1), x: OFF_X });
  assert.deepEqual(sent[1][1], rect("c", 2));
  assert.deepEqual(sent[2].map((e) => e.x), [OFF_X, OFF_X, 3]);
  assert.deepEqual([...bar.shown.keys()], ["d"]);
  assert.deepEqual(reports, []);
  screen.close();
});

test("a frame past the request limit: every gone element goes in the first request", async () => {
  const bar = standIn();
  const screen = createScreen("app", bar.displays, () => {});
  const many = (prefix: string, n: number): Element[] => Array.from({ length: n }, (_, i) => rect(`${prefix}${i}`, i));
  screen.show(many("o", 12));
  await settle();
  screen.show(many("n", 15));
  await settle();
  const draws = bar.calls.filter((call) => call.startsWith("draw")).slice(1);
  assert.equal(draws.length, 2);
  const first = draws[0].slice(5).split(",");
  assert.equal(first.length, MAX_ELEMENTS);
  assert.ok(Array.from({ length: 12 }, (_, i) => `o${i}`).every((id) => first.includes(id)));
  assert.equal(bar.calls.at(-1), `clear ${Array.from({ length: 12 }, (_, i) => `o${i}`).join(",")}`);
  screen.close();
});

test("while a timer holds the displays, frames wait unreported and go whole when it ends", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const bar = standIn();
    const reports: unknown[] = [];
    const screen = createScreen("app", bar.displays, (err) => reports.push(err));
    screen.show([rect("a", 0), rect("b", 1)]);
    await settle();

    // A timer starts: the next frame's draw is refused.
    bar.timer = true;
    screen.show([rect("a", 0), rect("c", 2)], { blink: "#FF0000FF" });
    await settle();
    assert.equal(bar.calls.at(-1), "draw b,c blink");
    // Newer frames wait for the retry instead of hammering the bar.
    screen.show([rect("a", 5), rect("d", 3)]);
    await settle();
    assert.equal(bar.calls.at(-1), "draw b,c blink");

    // Still held at the retry: refused again, quietly.
    mock.timers.tick(RETRY_MS);
    await settle();
    assert.equal(bar.calls.at(-1), "clear all");

    // The timer ends: at the next retry the displays are cleared and the newest frame is sent whole, without the
    // blink of a moment long gone.
    bar.timer = false;
    const before = bar.calls.length;
    mock.timers.tick(RETRY_MS);
    await settle();
    assert.deepEqual(bar.calls.slice(before), ["clear all", "draw a,d"]);
    assert.deepEqual([...bar.shown.keys()].sort(), ["a", "d"]);
    assert.equal(bar.shown.get("a"), JSON.stringify(rect("a", 5)));
    assert.deepEqual(reports, [], "a refusal is expected, not an error");

    // And it carries on as before.
    screen.show([rect("a", 5)]);
    await settle();
    assert.deepEqual(bar.calls.slice(-2), ["draw d", "clear d"]);
    screen.close();
  } finally {
    mock.timers.reset();
  }
});

test("a request overtaken by Back goes again at once, unreported", async () => {
  // Firmware 1.3.1 takes the app's elements away on a short Back; removing one of them again is refused.
  let first = true;
  const calls: string[] = [];
  const reports: unknown[] = [];
  const displays: Displays = {
    async DisplayDraw(params) {
      calls.push(`draw ${(params.elements ?? []).map((e) => e.id).join(",")}`);
    },
    async DisplayClear(params) {
      calls.push(params?.element_ids ? `clear ${params.element_ids.join(",")}` : "clear all");
      if (first && params?.element_ids) {
        first = false;
        screen.reset();
        throw new Error("one of element_ids is non-existent");
      }
    },
  };
  const screen = createScreen("app", displays, (err) => reports.push(err));
  screen.show([rect("a", 0)]);
  await settle();
  screen.show([rect("b", 1)]);
  await settle();
  assert.deepEqual(calls, ["draw a", "draw a,b", "clear a", "draw a,b", "clear a"]);
  assert.deepEqual(reports, []);
  screen.close();
});

test("after a short Back the next frame goes whole, the old moved off in the same request, nothing cleared first", async () => {
  const bar = standIn();
  const screen = createScreen("app", bar.displays, () => {});
  screen.show([rect("a", 0), rect("b", 1)]);
  await settle();
  screen.reset();
  screen.show([rect("b", 1), rect("c", 2)]);
  await settle();
  assert.deepEqual(bar.calls, ["draw a,b", "draw a,b,c", "clear a"]);
  screen.close();
});

test("any other failure is reported once, and the frame still goes when the bar takes it", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    let broken = true;
    const shown: string[] = [];
    const reports: unknown[] = [];
    const displays: Displays = {
      async DisplayDraw(params) {
        if (broken) throw Object.assign(new Error("HTTP 500"), { status: 500 });
        shown.push(...(params.elements ?? []).map((e) => e.id));
      },
      async DisplayClear() {
        if (broken) throw Object.assign(new Error("HTTP 500"), { status: 500 });
      },
    };
    const screen = createScreen("app", displays, (err) => reports.push(err));
    screen.show([rect("a", 0)]);
    await settle();
    mock.timers.tick(RETRY_MS);
    await settle();
    assert.equal(reports.length, 1);
    broken = false;
    mock.timers.tick(RETRY_MS);
    await settle();
    assert.deepEqual(shown, ["a"]);
    screen.close();
  } finally {
    mock.timers.reset();
  }
});

test("closing stops a pending retry", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const bar = standIn();
    const screen = createScreen("app", bar.displays, () => {});
    bar.timer = true;
    screen.show([rect("a", 0)]);
    await settle();
    const sent = bar.calls.length;
    screen.close();
    mock.timers.tick(RETRY_MS * 3);
    await settle();
    assert.equal(bar.calls.length, sent);
  } finally {
    mock.timers.reset();
  }
});
