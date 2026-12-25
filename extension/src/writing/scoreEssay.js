import { errorMessage } from "../app/store.js";
import { formatScoreBlock } from "../saving/sessionBlock.js";
import { geminiConfig } from "../settings/settings.js";
import { evaluateEssay } from "./evaluateEssay.js";

/** @typedef {import("../app/store.js").AppContext} AppContext */

/** @param {AppContext} ctx */
export async function scoreEssay({ platform, store, save }) {
  if (!store.state.essay.trim()) {
    store.dispatch("FAIL", "Write your response first.");
    return;
  }
  store.dispatch("SCORE_START");
  const { type, prompt, essay, attempt } = store.state;
  try {
    const config = await geminiConfig(platform);
    const evaluation = await evaluateEssay(config, type, prompt, essay);
    store.dispatch("QUEUE_SAVE", formatScoreBlock({ essay, attempt, ...evaluation }));
    store.dispatch("SCORE_DONE", [{ label: `Attempt ${attempt}`, ...evaluation }]);
  } catch (e) {
    const gradingFailedReason = errorMessage(e);
    store.dispatch(
      "QUEUE_SAVE",
      formatScoreBlock({ essay, attempt, gradingFailed: true, gradingFailedReason }),
    );
    store.dispatch("FAIL", `Grading failed, but your essay is kept. ${gradingFailedReason}`);
  }
  await save();
}
