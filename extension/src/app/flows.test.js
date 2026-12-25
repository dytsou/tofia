import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSaver } from "../saving/saver.js";
import { createStore } from "./store.js";
import { startCustom } from "../question/startSession.js";
import { scoreEssay } from "../writing/scoreEssay.js";

const doc = { id: "d", tabId: null, name: "Log" };

const geminiReply = (reply) =>
  Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] });

async function setup({ gemini, append } = {}) {
  const values = { geminiApiKey: "k" };
  const written = [];
  const platform = {
    stateKey: "practice",
    getValue: async (key) => values[key],
    setValue: (key, value) => {
      values[key] = structuredClone(value);
    },
    fetch: async () => gemini(),
    getDoc: async () => doc,
    appendToDoc: append ?? (async (_doc, text) => written.push(text)),
  };
  const store = await createStore(platform);
  const ctx = { platform, store, save: createSaver(store, platform), confirmDiscard: async () => true };
  return { ctx, store, written, values, platform };
}

describe("writing flow", () => {
  it("saves the prompt, then every scored attempt", async () => {
    const { ctx, store, written } = await setup({
      gemini: () => geminiReply({ score: 4, feedback: "Good", errors: [] }),
    });
    await startCustom(ctx, "Email", "Write to the dean");
    store.dispatch("SET_ESSAY", "Dear Dean");
    await scoreEssay(ctx);
    await scoreEssay(ctx);
    assert.equal(written.length, 3);
    assert.match(written[0], /Write to the dean/);
    assert.match(written[1], /Dear Dean[\s\S]*## Score\n4/);
    assert.match(written[2], /attempt 2/);
    assert.equal(store.state.phase, "scored");
  });

  it("saves the essay even when grading fails", async () => {
    const { ctx, store, written } = await setup({
      gemini: () => new Response("quota", { status: 429 }),
    });
    await startCustom(ctx, "Email", "Prompt");
    store.dispatch("SET_ESSAY", "Dear Dean");
    await scoreEssay(ctx);
    assert.match(written[1], /Dear Dean[\s\S]*GRADING FAILED[\s\S]*429/);
    assert.match(store.state.error, /essay is kept/);
  });

  it("keeps failed saves across a reload and writes each once on retry", async () => {
    let online = false;
    const written = [];
    const { ctx, store, platform } = await setup({
      append: async (_doc, text) => {
        if (!online) throw new Error("offline");
        written.push(text);
      },
    });
    await startCustom(ctx, "Email", "Prompt");
    assert.equal(store.state.saveError, "offline");

    const reopened = await createStore(platform);
    assert.match(reopened.state.saveError, /not saved yet/);
    online = true;
    const save = createSaver(reopened, platform);
    await Promise.all([save(), save()]);
    assert.equal(written.length, 1);
    assert.equal(reopened.state.saveError, "");
  });
});
