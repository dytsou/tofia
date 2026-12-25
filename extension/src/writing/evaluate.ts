import { type GeminiConfig, generateContentJson } from "../gemini/client";
import { parseEvaluation } from "../scoring/score";
import type { WritingType } from "../shared/timers";
import { buildEvaluateUserPrompt } from "./prompt";

export async function evaluateEssay(config: GeminiConfig, taskType: WritingType, prompt: string, essay: string) {
  return parseEvaluation(
    await generateContentJson(config, [
      { text: buildEvaluateUserPrompt(taskType, prompt, essay) },
    ]),
  );
}
