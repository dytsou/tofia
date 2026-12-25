import { generateContentJson } from "../gemini/geminiClient.js";
import { normalizeSpeakingErrorType, parseEvaluation } from "../scoring/score.js";
import { EVALUATE_SPEAKING_PROMPT } from "./speakingPrompt.js";

/** @typedef {import("../gemini/geminiClient.js").GeminiConfig} GeminiConfig */

/**
 * @param {GeminiConfig} config
 * @param {string} question
 * @param {{ mimeType: string, data: string }} audio base64 audio
 */
export async function evaluateSpeaking(config, question, audio) {
  const parsed = await generateContentJson(config, [
    { text: `${EVALUATE_SPEAKING_PROMPT}\n\nQuestion: ${question}` },
    { inlineData: audio },
  ]);
  return {
    transcript: String(parsed.transcript ?? "").trim(),
    ...parseEvaluation(parsed, normalizeSpeakingErrorType),
  };
}
