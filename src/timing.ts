// How long each moment of the app lasts, in ms.

/** The deal animation's length: its last frames are clear, and the question is drawn then. */
export const DEAL_MS = 900;
/** The light runs round the table this long, to the bell of the "pick" sound. */
export const PICK_MS = 1300;
export const STARTER_MS = 5000;
/** Taking turns: whose turn it is shows this long before each question. */
export const TURN_MS = 1800;
export const TOAST_MS = 1500;
/** A two-line note takes longer to read than a toast. */
export const NOTE_MS = 2600;
export const SHUFFLE_MS = 1700;
export const HINT_CARD_MS = 2800;
/** The edition's title card at launch; in Friends and Couples, a new round's card and the opening of a follow-up. */
export const INTRO_MS = 2200;
export const ROUND_MS = 1800;
export const FOLLOW_MS = 900;
/**
 * Dealt cards, the deck and who started are saved at the first change, then at most this often while changes go on:
 * an app closed from outside gets no word, so nothing waits long to be written.
 */
export const SAVE_GAP_MS = 2000;
/** A turn past the end of a question: it moves a pixel that way and back, this long. */
export const NUDGE_MS = 180;
/** A wheel turn this soon after a tip card came up does not move it on: one turn sends several steps. */
export const TIP_TURN_GUARD_MS = 600;
