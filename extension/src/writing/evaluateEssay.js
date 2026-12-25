import { generateContentJson } from "../gemini/geminiClient.js";
import { parseEvaluation } from "../scoring/score.js";
import { buildEvaluateUserPrompt } from "./essayPrompt.js";

/** @typedef {import("../gemini/geminiClient.js").GeminiConfig} GeminiConfig */

/**
 * @param {GeminiConfig} config
 * @param {"Email"|"Academic"} taskType
 * @param {string} prompt
 * @param {string} essay
 */
export async function evaluateEssay(config, taskType, prompt, essay) {
  return parseEvaluation(
    await generateContentJson(config, [
      { text: buildEvaluateUserPrompt(taskType, prompt, essay) },
    ]),
  );
}
