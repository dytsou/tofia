import { isBusy } from "../app/practiceState.js";

/**
 * Which full-page screen the state belongs to.
 * @param {import("../app/practiceState.js").PracticeState} state
 * @returns {"home" | "directions" | "writing" | "interview" | "results"}
 */
export function currentScreen(state) {
  if (!state.prompt) return "home";
  if (state.phase === "ready") return "directions";
  if (state.type !== "Speaking") return state.phase === "scored" ? "results" : "writing";
  if (state.phase === "recording") return "interview";
  const answered = state.recordings.length > 0 || state.results.length > 0;
  return answered || isBusy(state) ? "results" : "directions";
}
