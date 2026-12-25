import { describeFailure } from "../shared/authorized.js";
import { parseJsonObject } from "./jsonExtract.js";

export const DEFAULT_GEMINI_MODEL = "gemini-flash-latest";
export const GEMINI_TIMEOUT_MS = 60_000;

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

/**
 * @param {GeminiConfig} config
 * @param {object[]} parts
 * @returns {Promise<any>}
 */
export async function generateContentJson({ key, model, fetch }, parts) {
  const res = await fetch(
    `${modelUrl(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    },
  );
  const raw = await res.text();
  if (!res.ok) {
    throw new Error(`Gemini HTTP ${res.status}: ${raw.slice(0, 300)}`);
  }
  return parseJsonObject(readCandidateText(raw));
}
