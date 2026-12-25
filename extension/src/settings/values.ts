import type { Platform } from "../app/store";
import { DEFAULT_GEMINI_MODEL, type GeminiConfig } from "../gemini/client";

const KEY = "geminiApiKey";
const MODEL = "geminiModel";

interface Settings {
  key: string;
  model: string;
}

export async function readSettings(platform: Platform): Promise<Settings> {
  return {
    key: (await platform.getValue(KEY)) ?? "",
    model: (await platform.getValue(MODEL)) ?? "",
  };
}

/** An empty key keeps the saved one. */
export async function writeSettings(platform: Platform, { key, model }: Settings) {
  if (key.trim()) await platform.setValue(KEY, key.trim());
  await platform.setValue(MODEL, model.trim());
}

export async function geminiConfig(platform: Platform): Promise<GeminiConfig> {
  const { key, model } = await readSettings(platform);
  if (!key) throw new Error("Add your Gemini API key in Settings first.");
  return { key, model: model || DEFAULT_GEMINI_MODEL, fetch: platform.fetch };
}
