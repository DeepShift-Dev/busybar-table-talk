// The app's client for the BUSY Bar it runs on: the six calls Table Talk makes, under the device library's names.
//
// Why: the library's client (`new BusyBar()` from @busy-app/busy-lib) loads all 52 of the bar's API calls and a general
// request layer, about 27 KiB of code held in memory for the whole run. This one holds only what the app uses, so the
// app can ask the bar for a smaller heap. The requests are the ones the library sends: POST and DELETE
// /api/display/draw, POST and DELETE /api/audio/play, GET /api/apps/settings and GET /api/wifi/status. The library also asks the bar for its
// API version and sends it straight back in an X-API-Sem-Ver header; the bar takes requests without it.
//
// The library is kept for its types only, so the elements are still checked as before. No timeout is set here: the
// runtime's fetch gives up by itself after 5 seconds without an answer.
import type {
  AppSettingsDocument,
  AppsSettingsGetParams,
  AudioPlayParams,
  DisplayClearParams,
  DisplayDrawParams,
} from "@busy-app/busy-lib";

/** The part of the bar's Wi-Fi status the app reads: whether it is connected, and its address on the network. */
export interface WifiStatus {
  readonly state: string;
  readonly ip_config?: { readonly address?: string };
}

/** The bar's HTTP API: the bar the app runs on, unless the app was built for another (`busy-cli build --addr`). */
const API = `${/^https?:\/\//i.test(__BUSY_ADDR__) ? "" : "http://"}${__BUSY_ADDR__.trim().replace(/\/+$/, "")}/api`;

/** What the bar said was wrong, from an answer like {"error":"..."}; null when it said nothing readable. */
function complaint(text: string): string | null {
  try {
    const said: unknown = JSON.parse(text);
    if (said !== null && typeof said === "object") {
      const { error, message } = said as { error?: unknown; message?: unknown };
      if (typeof error === "string") return error;
      if (typeof message === "string") return message;
    }
    return null;
  } catch {
    return text === "" ? null : text;
  }
}

/**
 * Sends one request and gives the answer's text. An answer other than 2xx is thrown as an Error with the bar's words
 * and the answer's `status` (409: something of higher priority holds the displays, src/screen.ts).
 */
async function send(method: "GET" | "POST" | "DELETE", path: string, body?: object): Promise<string> {
  const init: RequestInit = { method };
  if (body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`${API}${path}`, init);
  const text = await res.text();
  if (!res.ok) throw Object.assign(new Error(complaint(text) ?? `HTTP ${res.status}`), { status: res.status });
  return text;
}

export const device = {
  /** Draws elements (an element drawn again under its id replaces it). Priority 50 unless given, as in the library. */
  async DisplayDraw(params: DisplayDrawParams): Promise<void> {
    await send("POST", "/display/draw", { ...params, priority: params.priority ?? 50 });
  },

  /** Takes away the app's elements: the ones named, or all of them. */
  async DisplayClear(params: DisplayClearParams = {}): Promise<void> {
    await send("DELETE", "/display/draw", params);
  },

  /** Plays a sound from the app's files (`path`) or one of the bar's own (`stock_path`). */
  async AudioPlay(params: AudioPlayParams): Promise<void> {
    await send("POST", "/audio/play", params);
  },

  /** Stops the sound that is playing (the bar refuses this when none is). */
  async AudioStop(): Promise<void> {
    await send("DELETE", "/audio/play");
  },

  /** The app's settings: every field's saved value, or its default while nothing is saved. */
  async AppsSettingsGet(params: AppsSettingsGetParams): Promise<AppSettingsDocument> {
    return JSON.parse(await send("GET", `/apps/settings?app_id=${encodeURIComponent(params.app_id)}`)) as AppSettingsDocument;
  },

  /** The bar's Wi-Fi: its address, for telling people where its web page is. */
  async WifiStatusGet(): Promise<WifiStatus> {
    return JSON.parse(await send("GET", "/wifi/status")) as WifiStatus;
  },
};
