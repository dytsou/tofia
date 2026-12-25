/** @typedef {"Email" | "Academic" | "Speaking"} QuestionType */

/** Writing: soft countdown per task. Speaking: recording length per answer. */
export const TIMER_SECONDS = Object.freeze({
  Email: 420,
  Academic: 600,
  Speaking: 45,
});

/**
 * @param {string} type
 * @returns {number}
 */
export function timerSecondsForType(type) {
  if (Object.hasOwn(TIMER_SECONDS, type)) {
    return TIMER_SECONDS[type];
  }
  throw new Error(`Unknown question type: ${type}`);
}

/** Date and time on the user's clock, such as 2026-12-25 13:05:42. */
export const localTime = () => new Date().toLocaleString("sv-SE"); // Sweden writes dates this way

/** @param {number} seconds */
export const formatClock = (seconds) =>
  [seconds / 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");

/**
 * Soft decrement: never goes below 0 (no hard lock).
 * @param {number} prev
 * @returns {number}
 */
export function softDecrement(prev) {
  return prev > 0 ? prev - 1 : 0;
}
