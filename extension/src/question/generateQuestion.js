import { generateContentJson } from "../gemini/geminiClient.js";
import { joinEmailPrompt } from "./emailPrompt.js";
import { buildGenerateUserPrompt, GENERATE_SPEAKING_PROMPT } from "./questionPrompts.js";

/** @typedef {import("../gemini/geminiClient.js").GeminiConfig} GeminiConfig */
/** @typedef {{ title: string, content: string, questions: string[] }} Question */

/**
 * @param {GeminiConfig} config
 * @param {import("./questionPrompts.js").QuestionType} type
 * @returns {Promise<Question>}
 */
export async function generateQuestion(config, type) {
  const speaking = type === "Speaking";
  const parsed = await generateContentJson(config, [
    { text: speaking ? GENERATE_SPEAKING_PROMPT : buildGenerateUserPrompt(type) },
  ]);
  const text = (field) => String(parsed[field] ?? "").trim();
  const question = {
    title: text("title"),
    content: text(speaking ? "introduction" : "content"),
    questions: speaking
      ? ["question1", "question2", "question3", "question4"].map(text)
      : [],
  };
  if (
    !question.title ||
    !question.content ||
    question.questions.some((q) => !q)
  ) {
    throw new Error("Generate response is missing part of the question");
  }
  if (type === "Email") {
    question.content = joinEmailPrompt(text("to"), text("subject"), question.content);
  }
  return question;
}
