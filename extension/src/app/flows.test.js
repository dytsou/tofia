import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createSaver } from "../saving/saver.js";
import { createStore } from "./store.js";
import { readHistory } from "../history/history.js";
import { deleteRecord, practiceAgain, viewRecords } from "../history/openRecord.js";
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

describe("history", () => {
  const gemini = () => geminiReply({ score: 4, feedback: "Good", errors: [] });

  it("keeps a question from the moment it is opened, Speaking included", async () => {
    const { ctx, platform, written } = await setup();
    await startCustom(ctx, "Speaking", "Hi\n\nQ1\n\nQ2\n\nQ3\n\nQ4");
    const [record] = await readHistory(platform);
    assert.deepEqual(record.questions, ["Q1", "Q2", "Q3", "Q4"]);
    assert.deepEqual(record.results, []);
    assert.match(written[0], /Hi\n\nQ1\n\nQ2/);
  });

  it("practices an old question again and adds to its records", async () => {
    const { ctx, store, platform, written } = await setup({ gemini });
    await startCustom(ctx, "Email", "First question");
    store.dispatch("SET_ESSAY", "One");
    await scoreEssay(ctx);
    await startCustom(ctx, "Academic", "Second question");

    const [, first] = await readHistory(platform);
    await practiceAgain(ctx, first);
    assert.equal(store.state.prompt, "First question");
    assert.equal(store.state.essay, "");
    store.dispatch("SET_ESSAY", "Two");
    await scoreEssay(ctx);
    assert.match(written.at(-1), /attempt 2[\s\S]*Two/);

    const [second, again] = await readHistory(platform);
    assert.deepEqual(again.results.map((r) => [r.label, r.essay]), [
      ["Attempt 1", "One"],
      ["Attempt 2", "Two"],
    ]);
    assert.deepEqual(second.results, []);

    await viewRecords(ctx, again);
    assert.equal(store.state.phase, "scored");
    assert.equal(store.state.results.length, 2);
    assert.equal(store.state.essay, "Two");

    await deleteRecord(ctx, again);
    assert.deepEqual((await readHistory(platform)).map((r) => r.id), [second.id]);
  });

  it("keeps a question whose Doc tab could not be deleted", async () => {
    const { ctx, store, platform } = await setup();
    await startCustom(ctx, "Email", "Question");
    const [record] = await readHistory(platform);
    platform.deletePracticeTab = async () => {
      throw new Error("offline");
    };
    await deleteRecord(ctx, record);
    assert.match(store.state.error, /was not deleted\. offline/);
    assert.equal((await readHistory(platform)).length, 1);
    const deleted = [];
    platform.deletePracticeTab = async (target) => deleted.push(target);
    await deleteRecord(ctx, record);
    assert.deepEqual(deleted, [record.doc]);
    assert.equal(store.state.error, "");
    assert.deepEqual(await readHistory(platform), []);
  });

  it("gives a question from a shared tab its own, and does not delete that tab", async () => {
    const { ctx, store, platform } = await setup();
    await startCustom(ctx, "Email", "Question");
    const [record] = await readHistory(platform);
    const shared = { ...record, shared: true };
    platform.deletePracticeTab = async () => assert.fail("would delete other questions");
    await deleteRecord(ctx, shared);
    assert.match(store.state.error, /shares a tab/);
    platform.openPracticeTab = async () => ({ ...doc, tabId: "t.own" });
    await practiceAgain(ctx, shared);
    assert.equal(store.state.doc.tabId, "t.own");
    assert.equal((await readHistory(platform)).length, 2);
  });
});
