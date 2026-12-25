import { expect, it, vi } from "vitest";

const generateContent = vi.hoisted(() =>
  vi.fn(async (_prompt: string) => ({
    response: { text: () => '{"score":4,"feedback":"ok","errors":[]}' },
  })),
);
vi.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel = () => ({ generateContent });
  },
}));

import { evaluateEssay } from "./gemini.js";

it("keeps the subject line out of the grading, for emails only", async () => {
  const rule = "Do not grade them: a response without a subject";
  await evaluateEssay("Email", "prompt", "essay");
  await evaluateEssay("Academic", "prompt", "essay");
  expect(generateContent.mock.calls[0]?.[0]).toContain(rule);
  expect(generateContent.mock.calls[1]?.[0]).not.toContain(rule);
});
