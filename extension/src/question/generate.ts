import { type GeminiConfig, generateContentJson } from "../gemini/client";
import type { QuestionType } from "../shared/timers";
import { joinEmailPrompt } from "./email";
import { buildGenerateUserPrompt, GENERATE_SPEAKING_PROMPT } from "./prompts";

export interface Question {
  title: string;
  content: string;
  questions: string[];
}

export async function generateQuestion(config: GeminiConfig, type: QuestionType): Promise<Question> {
  const speaking = type === "Speaking";
  const parsed = await generateContentJson(config, [
    { text: speaking ? GENERATE_SPEAKING_PROMPT : buildGenerateUserPrompt(type) },
  ]);
  const text = (field: string) => String(parsed[field] ?? "").trim();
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
