import { describeFailure } from "../shared/authorized.js";
import { parseJsonObject } from "./jsonExtract.js";

export const DEFAULT_GEMINI_MODEL = "gemini-flash-latest";
export const GEMINI_TIMEOUT_MS = 60_000;
const OVERLOAD_RETRY_DELAYS_MS = [2_000, 5_000, 10_000];

/** @typedef {{ key: string, model: string, fetch: typeof fetch }} GeminiConfig */

const modelUrl = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}`;

/**
 * Rejects when Google does not accept the key or does not know the model.
 * Reads the model's description only, so it generates nothing.
 * @param {GeminiConfig} config
 */
export async function checkGemini({ key, model, fetch }) {
  const res = await fetch(modelUrl(model), {
    headers: { "x-goog-api-key": key },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(await describeFailure("Gemini", res));
}

/** @param {string} raw Gemini response body */
function readCandidateText(raw) {
  let envelope;
  try {
    envelope = JSON.parse(raw);
  } catch {
    throw new Error(`Gemini response not JSON: ${raw.slice(0, 300)}`);
  }
  const parts = envelope?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((p) => p.text ?? "").join("");
  if (!text) {
    throw new Error(`Gemini empty candidates: ${raw.slice(0, 300)}`);
  }
  return text;
}

/** Sends again after a pause while the model is overloaded, which usually passes in seconds. */
async function sendWithRetry(send) {
  for (const delay of OVERLOAD_RETRY_DELAYS_MS) {
    const res = await send();
    if (res.status !== 503) return res;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  return send();
}

/**
 * @param {GeminiConfig} config
 * @param {object[]} parts
 * @returns {Promise<any>}
 */
export async function generateContentJson({ key, model, fetch }, parts) {
  const body = JSON.stringify({
    contents: [{ parts }],
    generationConfig: { responseMimeType: "application/json" },
  });
  const res = await sendWithRetry(() =>
    fetch(`${modelUrl(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body,
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    }),
  );
  if (res.status === 503) {
    throw new Error(
      `Gemini is very busy right now (model ${model}). Try again in a few minutes, or choose another model in Settings.`,
    );
  }
  if (!res.ok) throw new Error(await describeFailure("Gemini", res));
  return parseJsonObject(readCandidateText(await res.text()));
}
