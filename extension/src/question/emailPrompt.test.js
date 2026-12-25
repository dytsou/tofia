import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { joinEmailPrompt, splitEmailPrompt } from "./emailPrompt.js";

describe("email prompt", () => {
  it("round-trips the recipient, subject and body", () => {
    const prompt = joinEmailPrompt("Dr. Lee", "Library\nhours", "Explain:\n\n- a");
    assert.equal(prompt, "To: Dr. Lee\nSubject: Library hours\n\nExplain:\n\n- a");
    assert.deepEqual(splitEmailPrompt(prompt), {
      to: "Dr. Lee",
      subject: "Library hours",
      body: "Explain:\n\n- a",
    });
  });

  it("leaves a question without both lines as it is", () => {
    assert.equal(joinEmailPrompt("Dr. Lee", "", "Body"), "Body");
    for (const prompt of ["Write an email", "To: Dr. Lee\nWrite", "To: a\nSubject:\n\nBody"]) {
      assert.deepEqual(splitEmailPrompt(prompt), { to: "", subject: "", body: prompt });
    }
  });
});
