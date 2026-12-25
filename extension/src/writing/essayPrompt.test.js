import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildEvaluateUserPrompt } from "./essayPrompt.js";

describe("buildEvaluateUserPrompt", () => {
  it("keeps the subject line out of the grading, for emails only", () => {
    const rule = /Do not grade them: a response without a subject/;
    assert.match(buildEvaluateUserPrompt("Email", "p", "e"), rule);
    assert.doesNotMatch(buildEvaluateUserPrompt("Academic", "p", "e"), rule);
  });
});
