import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatPromptBlock, formatScoreBlock } from "../saving/sessionBlock.js";
import { mergeHistory } from "./syncHistory.js";

const doc = (tabId, id = "d") => ({ id, tabId, name: "Log" });
const prompt = (title) => formatPromptBlock({ type: "Email", title, content: "Write." });
const score = formatScoreBlock({ essay: "Dear", score: 4 });
const local = (id, tabId, results = 0, docId = "d") => ({
  id,
  type: "Email",
  title: id,
  createdAt: "2026-01-01 00:00:00",
  doc: doc(tabId, docId),
  results: Array.from({ length: results }, () => ({ score: 1 })),
});
const merge = (state) => mergeHistory({ before: state.now, tabs: [], unsaved: new Set(), ...state });
const summary = (records) => records.map((r) => [r.id, r.title, r.results.length]);

describe("mergeHistory", () => {
  it("adds what only Google Docs has, and takes over its changes", () => {
    const tabs = [
      { doc: doc("t.1"), text: prompt("Edited") + score },
      { doc: doc("t.2"), text: prompt("From another computer") },
    ];
    assert.deepEqual(summary(merge({ now: [local("a", "t.1")], tabs })).sort(), [
      ["a", "Edited", 1],
      ["d/t.2/0", "From another computer", 0],
    ]);
  });

  it("drops questions whose tab is gone, but not those of a Doc it could not see", () => {
    const now = [local("gone", "t.1"), local("other", "t.1", 0, "elsewhere")];
    const tabs = [{ doc: doc("t.0"), text: "" }];
    assert.deepEqual(summary(merge({ now, tabs })), [["other", "other", 0]]);
  });

  it("keeps the local copy while the Doc is behind or cannot be read", () => {
    const now = [local("unsaved", "t.1", 2), local("rewritten", "t.2", 1)];
    const tabs = [
      { doc: doc("t.1"), text: prompt("Old") },
      { doc: doc("t.2"), text: "The user's own text" },
    ];
    const merged = merge({ now, tabs, unsaved: new Set(["d/t.1"]) });
    assert.deepEqual(summary(merged).sort(), [["rewritten", "rewritten", 1], ["unsaved", "unsaved", 2]]);
  });

  it("respects what happened while it was reading", () => {
    const before = [local("scored", "t.1"), local("deleted", "t.2")];
    const now = [local("scored", "t.1", 1), local("new", "t.3")];
    const tabs = [
      { doc: doc("t.1"), text: prompt("scored") },
      { doc: doc("t.2"), text: prompt("deleted") },
    ];
    assert.deepEqual(summary(merge({ before, now, tabs })).sort(), [["new", "new", 0], ["scored", "scored", 1]]);
  });

  it("marks questions that share a tab, with stable IDs", () => {
    const tabs = [{ doc: doc("t.0"), text: prompt("One") + prompt("Two") }];
    const first = merge({ now: [], tabs });
    assert.ok(first.every((r) => r.shared));
    assert.deepEqual(merge({ now: first, tabs }).map((r) => r.id), first.map((r) => r.id));
  });
});
