import type { InlineAudio } from "../drive/upload";
import { type GeminiConfig, generateContentJson } from "../gemini/client";
import { normalizeSpeakingErrorType, parseEvaluation } from "../scoring/score";
import { EVALUATE_SPEAKING_PROMPT } from "./prompt";

export async function evaluateSpeaking(config: GeminiConfig, question: string, audio: InlineAudio) {
  const parsed = await generateContentJson(config, [
    { text: `${EVALUATE_SPEAKING_PROMPT}\n\nQuestion: ${question}` },
    { inlineData: audio },
  ]);
  return {
    transcript: String(parsed.transcript ?? "").trim(),
    ...parseEvaluation(parsed, normalizeSpeakingErrorType),
  };
}
