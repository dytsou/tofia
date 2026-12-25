export type WritingType = "Email" | "Academic";
export type QuestionType = WritingType | "Speaking";

/** Writing: soft countdown per task. Speaking: recording length per answer. */
export const TIMER_SECONDS: Readonly<Record<QuestionType, number>> = Object.freeze({
  Email: 420,
  Academic: 600,
  Speaking: 45,
});

export function timerSecondsForType(type: string) {
  if (Object.hasOwn(TIMER_SECONDS, type)) {
    return TIMER_SECONDS[type as QuestionType];
  }
  throw new Error(`Unknown question type: ${type}`);
}

/** Date and time on the user's clock, such as 2026-12-25 13:05:42. */
export const localTime = () => new Date().toLocaleString("sv-SE"); // Sweden writes dates this way

export const formatClock = (seconds: number) =>
  [seconds / 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");

/** Soft decrement: never goes below 0 (no hard lock). */
export function softDecrement(prev: number) {
  return prev > 0 ? prev - 1 : 0;
}
