import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCustomQuestion } from "./customQuestion.js";
import { splitEmailPrompt } from "./emailPrompt.js";
import { EXAMPLES } from "./examples.js";

describe("parseCustomQuestion", () => {
  it("splits a speaking set into introduction and questions", () => {
    const q = parseCustomQuestion("Speaking", "Intro\n\nQ1\nmore\n \nQ2\n\nQ3\n\nQ4\n");
    assert.equal(q.content, "Intro");
    assert.deepEqual(q.questions, ["Q1\nmore", "Q2", "Q3", "Q4"]);
    assert.throws(() => parseCustomQuestion("Speaking", "Intro\n\nQ1"), /5 paragraphs/);
  });

  it("keeps a writing question whole and rejects an empty one", () => {
    assert.equal(parseCustomQuestion("Email", " a\n\nb ").content, "a\n\nb");
    assert.throws(() => parseCustomQuestion("Email", " "), /Paste a question/);
  });

  it("accepts every example as it is", () => {
    for (const [type, { text }] of Object.entries(EXAMPLES)) {
      const question = parseCustomQuestion(type, text);
      assert.equal(question.questions.length, type === "Speaking" ? 4 : 0);
    }
    assert.equal(splitEmailPrompt(EXAMPLES.Email.text).to, "Professor Lee");
  });
});
