import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatPromptBlock,
  formatScoreBlock,
  formatSpeakingBlock,
  SESSION_HEADER,
} from "./sessionBlock.js";

describe("sessionBlock", () => {
  it("formats prompt block", () => {
    const text = formatPromptBlock({
      type: "Email",
      title: "Office hours",
      content: "Please write…",
      timestamp: "2026-08-05T00:00:00.000Z",
    });
    assert.match(text, new RegExp(SESSION_HEADER));
    assert.match(text, /Type: Email/);
    assert.match(text, /## Prompt/);
    assert.match(text, /Please write/);
  });

  it("formats grading-failed block with essay", () => {
    const text = formatScoreBlock({
      essay: "My essay body",
      gradingFailed: true,
      gradingFailedReason: "timeout",
    });
    assert.match(text, /## Essay/);
    assert.match(text, /My essay body/);
    assert.match(text, /## GRADING FAILED/);
    assert.match(text, /timeout/);
  });

  it("formats successful score block", () => {
    const text = formatScoreBlock({
      essay: "Body",
      score: 4,
      feedback: "Good",
      errors: [
        {
          type: "Elaboration",
          incorrect: "x",
          suggestion: "y",
          explanation: "z",
        },
      ],
    });
    assert.match(text, /## Score\n4/);
    assert.match(text, /## Feedback\nGood/);
    assert.match(text, /\[Elaboration\]/);
  });

  it("includes the polished version only when there is one", () => {
    const block = (polished) => formatScoreBlock({ essay: "Body", score: 4, polished });
    assert.match(block("Better"), /## Polished version\nBetter\n\n## Errors/);
    assert.doesNotMatch(block(""), /Polished/);
  });

  it("labels a revised attempt", () => {
    const text = formatScoreBlock({ essay: "Body", attempt: 2, score: 4 });
    assert.match(text, /## Essay \(attempt 2\)/);
    assert.match(text, /^Time: \d{4}-\d\d-\d\d \d\d:\d\d:\d\d\.\d{3}$/m);
  });

  it("formats speaking answers", () => {
    const text = formatSpeakingBlock({
      title: "Commuting",
      introduction: "Hello",
      answers: [
        {
          number: 2,
          question: "Why?",
          transcript: "",
          score: 0,
          feedback: "Silent",
          errors: [],
        },
      ],
    });
    assert.match(text, /## Question 2\nWhy\?/);
    assert.match(text, /\(no speech recognized\)/);
    assert.match(text, /## Score\n0/);
  });
});
