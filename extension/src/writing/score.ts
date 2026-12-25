import { type AppContext, errorMessage } from "../app/store";
import { addResults } from "../history/records";
import { formatScoreBlock } from "../saving/sessionBlock";
import { geminiConfig } from "../settings/values";
import { localTime } from "../shared/timers";
import { evaluateEssay } from "./evaluate";

export async function scoreEssay({ platform, store, save }: AppContext) {
  const { type } = store.state;
  if (type === "Speaking") return;
  if (!store.state.essay.trim()) {
    store.dispatch("FAIL", "Write your response first.");
    return;
  }
  store.dispatch("SCORE_START");
  const { prompt, essay, attempt, recordId } = store.state;
  try {
    const config = await geminiConfig(platform);
    const evaluation = await evaluateEssay(config, type, prompt, essay);
    const result = { label: `Attempt ${attempt}`, time: localTime(), essay, ...evaluation };
    await addResults(platform, recordId, [result]);
    store.dispatch("QUEUE_SAVE", formatScoreBlock({ essay, attempt, ...evaluation }));
    store.dispatch("SCORE_DONE", [result]);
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
