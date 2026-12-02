// The bar's key events turned into the app's controls. The bar reports a key as press, then short or long, then
// release, with repeat every 0.15 s while it is held; it calls a press "long" after only 0.3 s. A child's slow
// press is easily that long, so here a press of OK (the wheel) counts as a press until it has been held for
// about 0.75 s, and only then as a hold (keep the question). Start held a little is still Start.

export type Control =
  | { readonly kind: "turn"; readonly delta: number }
  | { readonly kind: "press" }
  | { readonly kind: "hold" }
  | { readonly kind: "start" }
  | { readonly kind: "back" };

/** The repeats after "long" that make a hold: 0.3 s + 3 x 0.15 s, about 0.75 s. */
export const HOLD_REPEATS = 3;

/** A reader of key events: give it each event, it answers with the control it completes, or null. */
export function createControls(): (event: BusyInputEvent) => Control | null {
  /** Per key that was called long: how many repeats since, and whether the hold was already answered. */
  const held = new Map<string, { repeats: number; done: boolean }>();

  return (event) => {
    if (event.key === "encoder") return { kind: "turn", delta: event.delta };
    const key = event.key;
    const hold = held.get(key);
    switch (event.action) {
      case "short":
        return key === "ok" ? { kind: "press" } : { kind: key };
      case "long":
        held.set(key, { repeats: 0, done: false });
        return null;
      case "repeat":
        if (hold === undefined || hold.done || key !== "ok") return null;
        hold.repeats += 1;
        if (hold.repeats < HOLD_REPEATS) return null;
        hold.done = true;
        return { kind: "hold" };
      case "release":
        held.delete(key);
        // A long press that was not a hold is still a press. Back is the bar's own when held: short only.
        if (hold === undefined || hold.done || key === "back") return null;
        return key === "ok" ? { kind: "press" } : { kind: key };
      default:
        return null;
    }
  };
}
