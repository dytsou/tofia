import type { QuestionType } from "../shared/timers";
import type { Question } from "./generate";

/**
 * Parse a pasted question. Speaking needs an introduction and four questions,
 * separated by blank lines.
 */
export function parseCustomQuestion(type: QuestionType, text: string): Question {
  const title = "Custom question";
  const content = text.trim();
  if (!content) throw new Error("Paste a question first.");
  if (type !== "Speaking") return { title, content, questions: [] };

  const [introduction, ...questions] = content
    .split(/\n\s*\n/)
    .map((part) => part.trim());
  if (questions.length !== 4) {
    throw new Error(
      "Speaking needs 5 paragraphs separated by blank lines: the introduction, then 4 questions.",
    );
  }
  return { title, content: introduction, questions };
}
