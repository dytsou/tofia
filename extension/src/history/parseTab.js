/**
 * Reads questions and graded answers back from the text that ../saving/sessionBlock.js writes.
 * Text that does not follow the format, such as the user's own notes, is skipped.
 */

import { parseCustomQuestion } from "../question/customQuestion.js";
import { TASKS } from "../question/tasks.js";

const SESSION = /^=== TOEFL (?:Practice|Writing Session|Speaking Session) ===$/;
const SECTION =
  /^## (Prompt|Essay(?: \(attempt \d+\))?|GRADING FAILED|Score|Feedback|Polished version|Errors|Question \d|Transcript)$/;
const ERROR = /^- \[([^\]]+)\] "(.*)" → (.*) \((.*)\)$/;

/** Cuts lines at the ones that match. Lines before the first match are dropped. */
function split(lines, pattern) {
  const parts = [];
  for (const line of lines) {
    const heading = pattern.exec(line);
    if (heading) parts.push({ name: heading[1], lines: [] });
    else parts.at(-1)?.lines.push(line);
  }
  return parts;
}

const textOf = (lines) => lines.join("\n").trim();

/** Takes a "Name: value" line out of `lines`, wherever it is. */
function take(lines, name) {
  const at = lines.findIndex((line) => line.startsWith(`${name}: `));
  return at === -1 ? "" : lines.splice(at, 1)[0].slice(name.length + 2).trim();
}

const timeOf = (lines) => take(lines, "Time").replace(/\.\d{3}$/, "");

function parseErrors(lines) {
  return lines
    .map((line) => ERROR.exec(line))
    .filter(Boolean)
    .map(([, type, incorrect, suggestion, explanation]) => ({
      type,
      incorrect,
      suggestion,
      explanation,
    }));
}

/** What each section adds to the answer that is being read. */
const FIELDS = {
  Score: (lines) => ({ score: Number(textOf(lines) || Number.NaN) }),
  Feedback: (lines) => ({ feedback: textOf(lines) }),
  "Polished version": (lines) => ({ polished: textOf(lines) }),
  Errors: (lines) => ({ errors: parseErrors(lines) }),
  Transcript: (lines) => ({ transcript: textOf(lines) }),
};

/** An essay or a spoken answer, followed by its evaluation. Answers without a score are left out. */
function parseResults(sections, sessionTime) {
  const results = [];
  for (const { name, lines } of sections) {
    if (name.startsWith("Essay")) {
      const label = `Attempt ${/\d+/.exec(name)?.[0] ?? 1}`;
      results.push({ label, time: timeOf(lines), essay: textOf(lines) });
    } else if (name.startsWith("Question")) {
      take(lines, "Recording");
      results.push({ label: name, time: sessionTime, question: textOf(lines) });
    } else if (results.length && FIELDS[name]) {
      Object.assign(results.at(-1), FIELDS[name](lines));
    }
  }
  return results
    .filter((result) => Number.isFinite(result.score))
    .map((result) => ({ feedback: "", polished: "", errors: [], ...result }));
}

/** @returns the question, or null when it cannot be practiced */
function parsePrompt(type, lines) {
  const title = take(lines, "Title");
  try {
    return TASKS[type] ? { ...parseCustomQuestion(type, textOf(lines)), type, title } : null;
  } catch {
    return null; // for example a Speaking question with a paragraph missing
  }
}

/** Interviews were once saved without their question, so it is collected from the answers. */
function questionFromAnswers(title, introduction, results) {
  const questions = [1, 2, 3, 4].map(
    (n) => results.find((r) => r.label === `Question ${n}`)?.question ?? "",
  );
  return questions.every(Boolean) && introduction
    ? { type: "Speaking", title, content: introduction, questions }
    : null;
}

/**
 * @param {string} text all text of one Doc tab
 * @returns {Omit<import("./history.js").QuestionRecord, "id" | "doc">[]} in the order of the tab
 */
export function parseTab(text) {
  const records = [];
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
