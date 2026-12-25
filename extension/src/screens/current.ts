import { isBusy } from "../app/practiceState";
import type { PracticeState } from "../app/types";

/** Which full-page screen the state belongs to. */
export function currentScreen(state: PracticeState) {
  if (!state.prompt) return "home";
  if (state.phase === "ready") return "directions";
  if (state.type !== "Speaking") return state.phase === "scored" ? "results" : "writing";
  if (state.phase === "recording") return "interview";
  const answered = state.recordings.length > 0 || state.results.length > 0;
  return answered || isBusy(state) ? "results" : "directions";
}
