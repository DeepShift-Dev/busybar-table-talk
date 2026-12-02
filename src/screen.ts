// The app's one way to the displays. It keeps a single request in flight, sends only the elements that changed,
// and takes away the ones a new frame no longer has. A frame asked for while one is on its way waits; if another
// comes, only the newest is sent.
//
// A screen changes in one draw request: the new and changed elements, and every element the new frame no longer has
// moved off the display under its own id (x OFF_X). The bar applies a request at once, so old and new never show
// together and the display is never empty (an empty display shows the bar's "Loading..." screen). The moved-off
// elements are then cleared, which shows nothing. A short Back does not clear the displays first either: reset() only
// marks the next frame to go out whole, the old elements moved off in the same request.
//
// A request can be refused. Firmware 1.5.1 answers 409 to every draw and clear of an app while a BUSY or custom timer
// runs (the timer's screen holds the displays then). Nothing breaks: the newest frame is kept and sent again, after a
// clear and whole, every RETRY_MS until the bar takes it. Refusals are expected, so they are not reported.
import type { DisplayClearParams, DisplayDrawParams } from "@busy-app/busy-lib";
import { createTimer } from "./timer.ts";

export type Element = NonNullable<DisplayDrawParams["elements"]>[number];

/** The two calls the screen makes: the app's device client (shared/device.ts), or a stand-in in the tests. */
export interface Displays {
  DisplayDraw(params: DisplayDrawParams): Promise<void>;
  DisplayClear(params?: DisplayClearParams): Promise<void>;
}

export interface ShowOptions {
  /** The status lights blink in this colour (#RRGGBBAA) as the frame goes out. */
  readonly blink?: string;
}

export interface Screen {
  show(frame: Element[], options?: ShowOptions): void;
  /** After a short Back: the next frame is sent whole, with the old elements moved off in the same request. */
  reset(): void;
  /** Stops sending. */
  close(): void;
}

/** Above the bar's own idle screens, below its notifications. */
const PRIORITY = 50;
/** How long a frame the bar did not take waits before it is sent again. */
export const RETRY_MS = 5000;
/** Where an element the new frame no longer has goes, in the request that draws the new frame. */
export const OFF_X = -1000;
/** At most this many elements in one draw request: big frames run the bar's app out of memory. */
export const MAX_ELEMENTS = 20;

/** Whether the bar refused a request because something of higher priority holds the displays. */
export function refused(err: unknown): boolean {
  if (err === null || typeof err !== "object") return false;
  const { status, message } = err as { status?: unknown; message?: unknown };
  return status === 409 || (typeof message === "string" && /low priority/i.test(message));
}

export function createScreen(app: string, displays: Displays, report: (err: unknown) => void): Screen {
  /** What the displays show, as far as the app knows: element id to the JSON last sent. */
  let shown = new Map<string, string>();
  let wanted: { frame: Element[]; options: ShowOptions } | null = null;
  let busy = false;
  let closed = false;
  /** After a refusal the displays are in an unknown state: the next frame clears them first. */
  let clearFirst = false;
  /** After a reset: the next frame goes out whole, every element sent again, with nothing cleared first. */
  let resend = false;
  /** Goes up with every reset(): a request on its way when the displays were cleared may well fail. */
  let resets = 0;
  /** From a failed request until one goes through: a run of the same failure is reported once. */
  let failing = false;
  const retry = createTimer();

  async function send(frame: Element[], { blink }: ShowOptions): Promise<void> {
    if (clearFirst) {
      shown = new Map();
      await displays.DisplayClear({ application_name: app });
      clearFirst = false;
    }
    const next = new Map<string, string>();
    const changed: Element[] = [];
    for (const element of frame) {
      const json = JSON.stringify(element);
      next.set(element.id, json);
      if (resend || shown.get(element.id) !== json) changed.push(element);
    }
    resend = false;
    const gone: string[] = [];
    // Each gone element as it was last drawn, moved off the display: the same id and type (the bar refuses a change
    // of type), so the request that draws the new frame takes the old one away.
    const away: Element[] = [];
    shown.forEach((json, id) => {
      if (next.has(id)) return;
      gone.push(id);
      away.push({ ...(JSON.parse(json) as Element), x: OFF_X });
    });
    // The moved-off elements all go in the first request, with as many changed ones as fit; the rest follow.
    const queue = [...away, ...changed];
    if (queue.length === 0 && blink !== undefined && frame.length > 0) queue.push(frame[0]); // a blink rides on a draw
    for (let i = 0; i < queue.length; i += MAX_ELEMENTS) {
      const elements = queue.slice(i, i + MAX_ELEMENTS);
      if (i === 0 && blink !== undefined) {
        await displays.DisplayDraw({ application_name: app, priority: PRIORITY, led_notification_color: blink, elements });
      } else {
        await displays.DisplayDraw({ application_name: app, priority: PRIORITY, elements });
      }
    }
    if (gone.length > 0) await displays.DisplayClear({ application_name: app, element_ids: gone });
    shown = next;
  }

  async function pump(): Promise<void> {
    if (busy || retry.pending) return;
    busy = true;
    while (wanted !== null && !closed) {
      const { frame, options } = wanted;
      wanted = null;
      const began = resets;
      try {
        await send(frame, options);
        failing = false;
      } catch (err) {
        // The newest frame goes again. A blink is not repeated: it belonged to the moment.
        if (wanted === null) wanted = { frame, options: {} };
        if (closed) break;
        // Overtaken by a reset: firmware 1.3.1 takes the app's elements away on Back, and a request that was on its
        // way then fails. Not worth a word: the frame goes again at once, whole, as after any reset.
        if (began !== resets) continue;
        // Otherwise the displays are in an unknown state: the frame goes after a clear.
        clearFirst = true;
        if (!failing && !refused(err)) report(err);
        failing = true;
        retry.start(RETRY_MS, () => void pump());
        break;
      }
    }
    busy = false;
  }

  return {
    show(frame: Element[], options: ShowOptions = {}): void {
      // A skipped frame's blink still counts: it rides on the frame that replaces it.
      wanted = { frame, options: { blink: options.blink ?? wanted?.options.blink } };
      void pump();
    },
    reset(): void {
      resend = true;
      resets += 1;
    },
    close(): void {
      closed = true;
      retry.cancel();
    },
  };
}
