import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { currentScreen } from "../screens/screen.js";
import { hasUnfinishedWork, initialState, reduce } from "./practiceState.js";

const doc = { id: "d", tabId: null, name: "Log" };
const ready = (type = "Email") =>
  reduce(initialState(), {
    type: "OPEN_QUESTION",
    payload: { type, title: "t", content: "c", questions: [], doc, results: [] },
  });
const start = (type) => reduce(ready(type), { type: "BEGIN" });

describe("practiceState", () => {
  it("starts each writing task with its own timer", () => {
    assert.equal(start("Email").timerRemaining, 420);
    assert.equal(start("Academic").timerRemaining, 600);
  });

  it("keeps editor open at timer zero", () => {
    let s = start();
    for (let i = 0; i < 500; i++) s = reduce(s, { type: "TICK" });
    assert.equal(s.timerRemaining, 0);
    assert.equal(s.phase, "practicing");
    s = reduce(s, { type: "SET_ESSAY", payload: "still writing" });
    assert.equal(s.essay, "still writing");
  });

  it("starts the clock only after the directions", () => {
    const s = reduce(ready(), { type: "TICK" });
    assert.equal(s.timerRemaining, 420);
    assert.equal(reduce(reduce(s, { type: "BEGIN" }), { type: "TICK" }).timerRemaining, 419);
  });

  it("unsaved text stays bound to its Doc until confirmed, oldest first", () => {
    let s = reduce(start(), { type: "QUEUE_SAVE", payload: "one" });
    s = reduce({ ...s, doc: { ...doc, id: "other" } }, {
      type: "QUEUE_SAVE",
      payload: "two",
    });
    s = reduce(s, { type: "SAVE_FAIL", payload: "offline" });
    assert.deepEqual(s.pending.map((p) => [p.doc.id, p.text]), [
      ["d", "one"],
      ["other", "two"],
    ]);
    s = reduce(s, { type: "SAVED" });
    assert.deepEqual(s.pending.map((p) => p.text), ["two"]);
  });

  it("restores a draft interrupted while scoring", () => {
    let s = reduce(start(), { type: "SET_ESSAY", payload: "draft" });
    s = reduce(s, { type: "SCORE_START" });
    s = reduce(initialState(), {
      type: "RESTORE",
      payload: JSON.parse(JSON.stringify(s)),
    });
    assert.equal(s.phase, "practicing");
    assert.equal(s.essay, "draft");
  });

  it("leaving a question keeps text that is still waiting to be saved", () => {
    let s = reduce(start("Academic"), { type: "QUEUE_SAVE", payload: "one" });
    s = reduce(reduce(s, { type: "SET_ESSAY", payload: "draft" }), { type: "LEAVE" });
    assert.equal(s.pending.length, 1);
    assert.equal(s.type, "Academic");
    assert.equal(s.essay, "");
    assert.equal(currentScreen(s), "home");
  });

  it("only grading clears unfinished recordings", () => {
    let s = reduce(start("Speaking"), { type: "RECORD_START" });
    for (const number of [1, 2]) {
      s = reduce(s, { type: "RECORDED", payload: { number, graded: false } });
    }
    s = reduce(s, { type: "GRADED", payload: { numbers: [1], results: [{}] } });
    assert.equal(hasUnfinishedWork(s), true);
    s = reduce(s, { type: "GRADED", payload: { numbers: [2], results: [{}] } });
    assert.equal(hasUnfinishedWork(s), false);
    assert.equal(s.results.length, 2);
  });

  it("treats a revision after a score as unfinished work", () => {
    let s = reduce(start(), { type: "SET_ESSAY", payload: "draft" });
    s = reduce(s, { type: "SCORE_START" });
    s = reduce(s, { type: "SCORE_DONE", payload: [] });
    assert.equal(hasUnfinishedWork(s), false);
    assert.equal(hasUnfinishedWork(reduce(s, { type: "BEGIN" })), true);
  });

  it("walks a writing task through its screens", () => {
    let s = initialState();
    const step = (type, payload) => currentScreen((s = reduce(s, { type, payload })));
    assert.equal(step("GENERATE_START"), "home");
    s = ready();
    assert.equal(currentScreen(s), "directions");
    assert.equal(step("BEGIN"), "writing");
    assert.equal(step("SCORE_START"), "writing");
    assert.equal(step("SCORE_DONE", []), "results");
    assert.equal(step("BEGIN"), "writing");
  });

  it("walks an interview through its screens, also when stopped early", () => {
    let s = ready("Speaking");
    const step = (type, payload) => currentScreen((s = reduce(s, { type, payload })));
    assert.equal(currentScreen(s), "directions");
    assert.equal(step("RECORD_START"), "interview");
    assert.equal(step("FAIL", "stopped"), "directions");
    step("RECORD_START");
    assert.equal(step("RECORDED", { number: 1, graded: false }), "interview");
    assert.equal(step("FAIL", "stopped"), "results");
  });
});
