/**
 * Reads questions and graded answers back from the text that ../saving/sessionBlock.ts writes.
 * Text that does not follow the format, such as the user's own notes, is skipped.
 */

import type { Result } from "../app/types";
import { parseCustomQuestion } from "../question/custom";
import { TASKS } from "../question/tasks";
import type { AnswerError } from "../scoring/score";
import type { QuestionType } from "../shared/timers";
import type { QuestionRecord } from "./records";

interface Section {
  name: string;
  lines: string[];
}
type ParsedRecord = Omit<QuestionRecord, "id" | "doc">;

const SESSION = /^=== TOEFL (?:Practice|Writing Session|Speaking Session) ===$/;
const SECTION =
  /^## (Prompt|Essay(?: \(attempt \d+\))?|GRADING FAILED|Score|Feedback|Polished version|Errors|Question \d|Transcript)$/;
const ERROR = /^- \[([^\]]+)\] "(.*)" → (.*) \((.*)\)$/;

/** Cuts lines at the ones that match. Lines before the first match are dropped. */
function split(lines: string[], pattern: RegExp) {
  const parts: Section[] = [];
  for (const line of lines) {
    const heading = pattern.exec(line);
    if (heading) parts.push({ name: heading[1], lines: [] });
    else parts.at(-1)?.lines.push(line);
  }
  return parts;
}

const textOf = (lines: string[]) => lines.join("\n").trim();

/** Takes a "Name: value" line out of `lines`, wherever it is. */
function take(lines: string[], name: string) {
  const at = lines.findIndex((line) => line.startsWith(`${name}: `));
  return at === -1 ? "" : lines.splice(at, 1)[0].slice(name.length + 2).trim();
}

const timeOf = (lines: string[]) => take(lines, "Time").replace(/\.\d{3}$/, "");

function parseErrors(lines: string[]): AnswerError[] {
  return lines
    .map((line) => ERROR.exec(line))
    .filter((match) => match !== null)
    .map(([, type, incorrect, suggestion, explanation]) => ({
      type,
      incorrect,
      suggestion,
      explanation,
    }));
}

/** What each section adds to the answer that is being read. */
const FIELDS: Record<string, (lines: string[]) => Partial<Result>> = {
  Score: (lines) => ({ score: Number(textOf(lines) || Number.NaN) }),
  Feedback: (lines) => ({ feedback: textOf(lines) }),
  "Polished version": (lines) => ({ polished: textOf(lines) }),
  Errors: (lines) => ({ errors: parseErrors(lines) }),
  Transcript: (lines) => ({ transcript: textOf(lines) }),
};

/** An essay or a spoken answer, followed by its evaluation. Answers without a score are left out. */
function parseResults(sections: Section[], sessionTime: string): Result[] {
  const results: (Pick<Result, "label" | "time"> & Partial<Result>)[] = [];
  for (const { name, lines } of sections) {
    if (name.startsWith("Essay")) {
      const label = `Attempt ${/\d+/.exec(name)?.[0] ?? 1}`;
      results.push({ label, time: timeOf(lines), essay: textOf(lines) });
    } else if (name.startsWith("Question")) {
      take(lines, "Recording");
      results.push({ label: name, time: sessionTime, question: textOf(lines) });
    } else if (results.length && Object.hasOwn(FIELDS, name)) {
      Object.assign(results.at(-1)!, FIELDS[name](lines));
    }
  }
  return results
    .map((result) => ({ score: Number.NaN, feedback: "", polished: "", errors: [], ...result }))
    .filter((result) => Number.isFinite(result.score));
}

const isQuestionType = (type: string): type is QuestionType => Object.hasOwn(TASKS, type);

/** @returns the question, or null when it cannot be practiced */
function parsePrompt(type: string, lines: string[]) {
  const title = take(lines, "Title");
  try {
    return isQuestionType(type) ? { ...parseCustomQuestion(type, textOf(lines)), type, title } : null;
  } catch {
    return null; // for example a Speaking question with a paragraph missing
  }
}

/** Interviews were once saved without their question, so it is collected from the answers. */
function questionFromAnswers(title: string, introduction: string, results: Result[]) {
  const questions = [1, 2, 3, 4].map(
    (n) => results.find((r) => r.label === `Question ${n}`)?.question ?? "",
  );
  return questions.every(Boolean) && introduction
    ? { type: "Speaking" as const, title, content: introduction, questions }
    : null;
}

/**
 * @param text all text of one Doc tab
 * @returns in the order of the tab
 */
export function parseTab(text: string) {
  const records: ParsedRecord[] = [];
  for (const { lines } of split(text.split(/[\n\v]/), SESSION)) {
    const firstSection = lines.findIndex((line) => SECTION.test(line));
    const head = lines.slice(0, firstSection);
    const [first, ...rest] = split(lines, SECTION);
    if (!first) continue;
    const createdAt = timeOf(head);
    if (first.name === "Prompt") {
      const question = parsePrompt(take(head, "Type"), first.lines);
      if (question) records.push({ ...question, createdAt, results: parseResults(rest, "") });
      continue;
    }
    const title = take(head, "Title");
    const results = parseResults([first, ...rest], createdAt);
    const asked = records.findLast((r) => r.type === "Speaking" && r.title === title);
    const question = asked ? null : questionFromAnswers(title, textOf(head), results);
    if (asked) asked.results.push(...results);
    else if (question) records.push({ ...question, createdAt, results });
  }
  return records;
}
