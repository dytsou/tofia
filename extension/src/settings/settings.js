import { DEFAULT_GEMINI_MODEL } from "../gemini/geminiClient.js";

const KEY = "geminiApiKey";
const MODEL = "geminiModel";

/** @param {import("../app/store.js").Platform} platform */
export async function readSettings(platform) {
  return {
    key: (await platform.getValue(KEY)) ?? "",
    model: (await platform.getValue(MODEL)) ?? "",
  };
}

/** An empty key keeps the saved one. */
export async function writeSettings(platform, { key, model }) {
  if (key.trim()) await platform.setValue(KEY, key.trim());
  await platform.setValue(MODEL, model.trim());
}

/** @returns {Promise<import("../gemini/geminiClient.js").GeminiConfig>} */
export async function geminiConfig(platform) {
  const { key, model } = await readSettings(platform);
  if (!key) throw new Error("Add your Gemini API key in Settings first.");
  return { key, model: model || DEFAULT_GEMINI_MODEL, fetch: platform.fetch };
}
