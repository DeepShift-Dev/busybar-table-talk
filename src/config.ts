// The app's settings as the app uses them, read from the values the bar keeps for src/appmeta/settings.json. The
// bar hands over whatever was typed in its web page, so every value is checked here and falls back to a default.

export type Edition = "family" | "friends" | "couples";

/** Friends and Couples: questions with follow-ups, dealt in rounds that deepen. */
export function deepEdition(edition: Edition): boolean {
  return edition !== "family";
}

export interface Config {
  /** Family, the bright decks for all ages; Friends, grown-ups' questions with follow-ups; Couples, for two. */
  readonly edition: Edition;
  /** Who is at the table; empty when the app was not told. */
  readonly names: readonly string[];
  /** True when, with names set, every new question names the next person in turn. */
  readonly turns: boolean;
  /** How long each line of a long question stays before it rolls on, in ms; 0 when only the wheel moves it. */
  readonly lineMs: number;
  readonly sounds: boolean;
  /** True when the first-launch tips show at every launch (Show tips: Always), not only the first time. */
  readonly tipsAlways: boolean;
}

const MAX_NAMES = 8;
/** Long enough for most names, short enough for the large letters of "Starts first". */
const MAX_NAME_LENGTH = 8;
const LINE_MS: Record<string, number> = { slow: 3000, medium: 2000, fast: 1500, wheel: 0 };

export const DEFAULTS: Config = { edition: "family", names: [], turns: false, lineMs: LINE_MS.medium, sounds: true, tipsAlways: false };

/** A name as the bar's fonts can draw it: printable ASCII only, trimmed to fit. */
function cleanName(typed: string): string {
  let out = "";
  for (let i = 0; i < typed.length; i += 1) {
    const code = typed.charCodeAt(i);
    if (code >= 32 && code <= 126) out += typed[i];
  }
  return out.trim().slice(0, MAX_NAME_LENGTH).trim();
}

/** The names typed into one setting, separated by commas: blanks and repeats dropped. */
export function readNames(typed: unknown): string[] {
  const names: string[] = [];
  if (typeof typed !== "string") return names;
  for (const part of typed.split(",")) {
    const name = cleanName(part);
    if (name !== "" && names.indexOf(name) < 0 && names.length < MAX_NAMES) names.push(name);
  }
  return names;
}

/** The settings from the bar's values (a map of field id to value). */
export function readConfig(values: Record<string, unknown>): Config {
  const pace = typeof values.pace === "string" ? LINE_MS[values.pace] : undefined;
  return {
    // Friends or Couples only by a deliberate choice in the settings; anything else is Family.
    edition: values.edition === "friends" || values.edition === "couples" ? values.edition : "family",
    names: readNames(values.names),
    turns: values.turns === "turns",
    lineMs: pace ?? DEFAULTS.lineMs,
    sounds: values.sounds !== false,
    tipsAlways: values.tips === "always",
  };
}

export function sameConfig(a: Config, b: Config): boolean {
  return (
    a.edition === b.edition &&
    a.turns === b.turns &&
    a.lineMs === b.lineMs &&
    a.sounds === b.sounds &&
    a.tipsAlways === b.tipsAlways &&
    a.names.join(",") === b.names.join(",")
  );
}
