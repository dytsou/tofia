import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeErrorType, normalizeScore } from "./score.js";

describe("normalizeScore", () => {
  it("clamps to 0–5 half-steps", () => {
    assert.equal(normalizeScore(3.2), 3);
    assert.equal(normalizeScore(3.3), 3.5);
    assert.equal(normalizeScore(9), 5);
    assert.equal(normalizeScore(-1), 0);
    assert.equal(normalizeScore("4.5"), 4.5);
  });
});

describe("normalizeErrorType", () => {
  it("maps aliases and falls back to Elaboration", () => {
    assert.equal(normalizeErrorType("grammar"), "Grammar and Spelling");
    assert.equal(normalizeErrorType("Elaboration"), "Elaboration");
    assert.equal(normalizeErrorType("weird"), "Elaboration");
  });
});
