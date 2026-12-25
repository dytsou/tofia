import { localTime } from "../shared/timers.js";
import { recordingLine } from "./recordingLink.js";

/**
 * Plain-text session blocks for Google Docs append log (KTD6).
 * ../history/parseTab.js reads them back: change both together.
 * Every block carries its own Time line, which the userscript uses to confirm the save.
 */

/** With milliseconds: two blocks with the same time would count as one that is already saved. */
const blockTime = () => `${localTime()}.${String(Date.now() % 1000).padStart(3, "0")}`;

const SESSION_HEADER = "=== TOEFL Practice ===";

/**
 * @param {{ type: string, title: string, content: string, timestamp?: string }} session
 * @returns {string}
 */
export function formatPromptBlock(session) {
  const ts = session.timestamp ?? blockTime();
  return [
    SESSION_HEADER,
    `Type: ${session.type}`,
    `Time: ${ts}`,
    "",
    "## Prompt",
    `Title: ${session.title}`,
    "",
    session.content,
    "",
  ].join("\n");
}

/**
 * @param {{
 *   essay: string,
 *   attempt?: number,
 *   score?: number | null,
 *   feedback?: string | null,
 *   polished?: string,
 *   errors?: { type: string, incorrect: string, suggestion: string, explanation: string }[],
 *   gradingFailed?: boolean,
 *   gradingFailedReason?: string,
 *   timestamp?: string,
 * }} result
 * @returns {string}
 */
export function formatScoreBlock(result) {
  const heading =
    result.attempt > 1 ? `## Essay (attempt ${result.attempt})` : "## Essay";
  const time = `Time: ${result.timestamp ?? blockTime()}`;
  const lines = ["", heading, time, "", result.essay ?? "", ""];

  if (result.gradingFailed) {
    lines.push("## GRADING FAILED", result.gradingFailedReason || "Evaluation failed.", "");
    return lines.join("\n");
  }

  lines.push(...evaluationLines(result));
  return lines.join("\n");
}

/**
 * @param {{ title: string, introduction: string, timestamp?: string, answers: {
 *   number: number, question: string, transcript: string, driveUrl?: string,
 *   score: number, feedback: string, polished?: string, errors: object[],
 * }[] }} session
 * @returns {string}
 */
export function formatSpeakingBlock(session) {
  const lines = [
    "=== TOEFL Speaking Session ===",
    `Time: ${session.timestamp ?? blockTime()}`,
    `Title: ${session.title}`,
    "",
    session.introduction,
    "",
  ];
  for (const answer of session.answers) {
    lines.push(`## Question ${answer.number}`, answer.question, "");
    if (answer.driveUrl) lines.push(recordingLine(answer.driveUrl), "");
    lines.push(
      "## Transcript",
      answer.transcript || "(no speech recognized)",
      "",
      ...evaluationLines(answer),
    );
  }
  return lines.join("\n");
}

function evaluationLines({ score, feedback, polished, errors }) {
  const lines = ["## Score", String(score ?? ""), "", "## Feedback", feedback ?? "", ""];
  if (polished) lines.push("## Polished version", polished, "");
  lines.push("## Errors");
  if (!errors?.length) {
    lines.push("(none)");
  } else {
    for (const err of errors) {
      const line = `- [${err.type}] "${err.incorrect}" → ${err.suggestion} (${err.explanation})`;
      lines.push(line.replaceAll(/\s+/g, " ")); // one line each, for ../history/parseTab.js
    }
  }
  lines.push("");
  return lines;
}

export { SESSION_HEADER };
