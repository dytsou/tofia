import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatPromptBlock, formatScoreBlock, formatSpeakingBlock } from "../saving/sessionBlock.js";
import { parseTab } from "./parseTab.js";

const evaluation = {
  score: 3.5,
  feedback: "Clear.\n\nBut short.",
  polished: "Dear Dean,\n\nBetter.",
  errors: [
    { type: "Elaboration", incorrect: 'a "b"', suggestion: "c (d)", explanation: "two\nlines" },
  ],
};
const readBack = {
  ...evaluation,
  errors: [{ ...evaluation.errors[0], explanation: "two lines" }],
};
const TIME = "2026-12-25 13:05:42";
const timestamp = `${TIME}.123`;

describe("parseTab", () => {
  it("reads back a writing question with its attempts", () => {
    const content = "To: Lee\nSubject: Hi\n\nWrite.\n\n• One";
    const text = [
      formatPromptBlock({ type: "Email", title: "Library: hours", content, timestamp }),
      formatScoreBlock({ essay: "Dear\n\nTime: noon", ...evaluation, timestamp }),
      formatScoreBlock({ essay: "x", attempt: 2, gradingFailed: true }),
      formatScoreBlock({ essay: "Dear again", attempt: 3, score: 0, timestamp }),
    ].join("\n");
    assert.deepEqual(parseTab(text), [
      {
        type: "Email",
        title: "Library: hours",
        content,
        questions: [],
        createdAt: TIME,
        results: [
          { label: "Attempt 1", time: TIME, essay: "Dear\n\nTime: noon", ...readBack },
          {
            label: "Attempt 3",
            time: TIME,
            essay: "Dear again",
            score: 0,
            feedback: "",
            polished: "",
            errors: [],
          },
        ],
      },
    ]);
  });

  const questions = ["Q1?", "Q2?", "Q3?", "Q4?"];
  const answers = questions.map((question, i) => ({
    number: i + 1,
    question,
    transcript: `Answer ${i + 1}`,
    driveUrl: "https://drive.google.com/file/d/1/view",
    ...evaluation,
  }));
  const interview = formatSpeakingBlock({ title: "Bus", introduction: "Hi.", answers, timestamp });

  it("reads back an interview, saved with its question or, as before, without", () => {
    const content = ["Hi.", ...questions].join("\n\n");
    const prompt = formatPromptBlock({ type: "Speaking", title: "Bus", content, timestamp });
    for (const text of [`${prompt}\n${interview}`, interview]) {
      const [record, ...others] = parseTab(text);
      assert.deepEqual(others, []);
      assert.deepEqual([record.title, record.content, record.questions], ["Bus", "Hi.", questions]);
      assert.deepEqual(record.results[3], {
        label: "Question 4",
        time: TIME,
        question: "Q4?",
        transcript: "Answer 4",
        ...readBack,
      });
    }
  });

  it("reads the tab from before practices had their own, and skips what it cannot read", () => {
    const old = (title) =>
      `=== TOEFL Writing Session ===\nType: Academic\nTime: 2026-08-05T01:02:03.000Z\n\n## Prompt\nTitle: ${title}\n\nDiscuss.\n`;
    const text = `My notes\n## Score\n5\n${old("One")}\n## Essay\n\nMine\n\n## Score\n4\n\n=== TOEFL Practice ===\nType: Unknown\n\n## Prompt\nTitle: x\n\ny\n${old("Two")}`;
    const records = parseTab(text);
    assert.deepEqual(records.map((r) => [r.title, r.results.length]), [["One", 1], ["Two", 0]]);
    assert.equal(records[0].results[0].score, 4);
    assert.deepEqual(parseTab("Just my own notes"), []);
  });
});
