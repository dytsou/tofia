import assert from "node:assert/strict";
import { checkGemini } from "./geminiClient.js";
import { afterEach, describe, it, mock } from "node:test";
import { generateQuestion } from "../question/generateQuestion.js";
import { evaluateSpeaking } from "../speaking/evaluateSpeaking.js";
import { evaluateEssay } from "../writing/evaluateEssay.js";

const config = {
  key: "test-key",
  model: "test-model",
  fetch: (...args) => globalThis.fetch(...args),
};

function mockGemini(reply, status = 200) {
  const body =
    status === 200
      ? JSON.stringify({
          candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }],
        })
      : reply;
  return mock.method(globalThis, "fetch", async () => new Response(body, { status }));
}

afterEach(() => mock.restoreAll());

describe("geminiClient", () => {
  it("generates a writing question and keeps the key out of the URL", async () => {
    const fetchMock = mockGemini({ title: "T", content: "Write an email" });
    assert.deepEqual(await generateQuestion(config, "Email"), {
      title: "T",
      content: "Write an email",
      questions: [],
    });
    const [url, init] = fetchMock.mock.calls[0].arguments;
    assert.match(url, /models\/test-model:generateContent$/);
    assert.equal(init.headers["x-goog-api-key"], "test-key");
  });

  it("generates four speaking questions and rejects an incomplete set", async () => {
    const full = {
      title: "T",
      introduction: "Hi",
      question1: "a",
      question2: "b",
      question3: "c",
      question4: "d",
    };
    mockGemini(full);
    const q = await generateQuestion(config, "Speaking");
    assert.equal(q.content, "Hi");
    assert.deepEqual(q.questions, ["a", "b", "c", "d"]);

    mock.restoreAll();
    mockGemini({ ...full, question4: undefined });
    await assert.rejects(generateQuestion(config, "Speaking"), /missing part/);
  });

  it("puts the recipient and subject on top of an email question only", async () => {
    mockGemini({ title: "T", content: "Body", to: "Dr. Lee", subject: "Hours" });
    const email = await generateQuestion(config, "Email");
    assert.equal(email.content, "To: Dr. Lee\nSubject: Hours\n\nBody");
    assert.equal((await generateQuestion(config, "Academic")).content, "Body");
  });

  it("normalizes an essay evaluation", async () => {
    mockGemini({
      score: 3.2,
      feedback: "ok",
      errors: [{ type: "grammar", incorrect: "a", suggestion: "b", explanation: "c" }],
    });
    const ev = await evaluateEssay(config, "Email", "prompt", "essay");
    assert.equal(ev.score, 3);
    assert.equal(ev.errors[0].type, "Grammar and Spelling");
  });

  it("rejects an evaluation without a score instead of reporting 0", async () => {
    mockGemini({ feedback: "ok", errors: [] });
    await assert.rejects(evaluateEssay(config, "Email", "p", "e"), /missing score/);
  });

  it("sends audio and keeps speaking error types", async () => {
    const fetchMock = mockGemini({
      transcript: " hello ",
      score: 4,
      feedback: "ok",
      errors: [{ type: "Fluency and Pausing" }, { type: "weird" }],
    });
    const audio = { mimeType: "audio/webm", data: "AAAA" };
    const ev = await evaluateSpeaking(config, "Why?", audio);
    assert.equal(ev.transcript, "hello");
    assert.deepEqual(
      ev.errors.map((e) => e.type),
      ["Fluency and Pausing", "Elaboration"],
    );
    const sent = JSON.parse(fetchMock.mock.calls[0].arguments[1].body);
    assert.deepEqual(sent.contents[0].parts[1].inlineData, audio);
  });

  it("checks the key and model without generating anything", async () => {
    const fetchMock = mockGemini({});
    await checkGemini(config);
    const [url, init] = fetchMock.mock.calls[0].arguments;
    assert.match(url, /models\/test-model$/);
    assert.equal(init.headers["x-goog-api-key"], "test-key");
    assert.equal(init.method, undefined);

    mock.restoreAll();
    mockGemini(JSON.stringify({ error: { message: "API key not valid." } }), 400);
    await assert.rejects(checkGemini(config), /Gemini HTTP 400: API key not valid/);
  });

  it("waits and tries again while the model is overloaded", async () => {
    mock.method(globalThis, "setTimeout", (resume) => queueMicrotask(resume));
    const replies = [503, 503, 200].map((status) =>
      status === 200
        ? Response.json({
            candidates: [{ content: { parts: [{ text: '{"title":"T","content":"C"}' }] } }],
          })
        : new Response("{}", { status }),
    );
    mock.method(globalThis, "fetch", async () => replies.shift());
    assert.equal((await generateQuestion(config, "Academic")).title, "T");
  });

  it("explains a lasting overload and does not retry other errors", async () => {
    mock.method(globalThis, "setTimeout", (resume) => queueMicrotask(resume));
    const busy = mock.method(globalThis, "fetch", async () => new Response("{}", { status: 503 }));
    await assert.rejects(generateQuestion(config, "Email"), /very busy right now \(model test-model\)/);
    assert.equal(busy.mock.callCount(), 4);

    mock.restoreAll();
    const quota = mockGemini(JSON.stringify({ error: { message: "Quota exceeded." } }), 429);
    await assert.rejects(generateQuestion(config, "Email"), /^Error: Gemini HTTP 429: Quota exceeded\.$/);
    assert.equal(quota.mock.callCount(), 1);
  });

  it("throws on HTTP error", async () => {
    mockGemini("forbidden", 403);
    await assert.rejects(generateQuestion(config, "Academic"), /Gemini HTTP 403/);
  });
});
