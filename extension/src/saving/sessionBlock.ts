import type { AnswerError, Evaluation } from "../scoring/score";
import { localTime } from "../shared/timers";
import { recordingLine } from "./recordingLink";

/**
 * Plain-text session blocks for Google Docs append log (KTD6).
 * ../history/parse.ts reads them back: change both together.
 * Every block carries its own Time line, which the userscript uses to confirm the save.
 */

/** With milliseconds: two blocks with the same time would count as one that is already saved. */
const blockTime = () => `${localTime()}.${String(Date.now() % 1000).padStart(3, "0")}`;

const SESSION_HEADER = "=== TOEFL Practice ===";

interface PromptSession {
  type: string;
  title: string;
  content: string;
  timestamp?: string;
}

export function formatPromptBlock(session: PromptSession) {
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

interface EssayResult extends Partial<Evaluation> {
  essay: string;
  attempt?: number;
  gradingFailed?: boolean;
  gradingFailedReason?: string;
  timestamp?: string;
}

export function formatScoreBlock(result: EssayResult) {
  const heading =
    (result.attempt ?? 1) > 1 ? `## Essay (attempt ${result.attempt})` : "## Essay";
  const time = `Time: ${result.timestamp ?? blockTime()}`;
  const lines = ["", heading, time, "", result.essay ?? "", ""];

  if (result.gradingFailed) {
    lines.push("## GRADING FAILED", result.gradingFailedReason || "Evaluation failed.", "");
    return lines.join("\n");
  }

  lines.push(...evaluationLines(result));
  return lines.join("\n");
}

export interface SpokenAnswer extends Omit<Evaluation, "polished"> {
  number: number;
  question: string;
  transcript: string;
  driveUrl?: string;
  polished?: string;
}

interface SpeakingSession {
  title: string;
  introduction: string;
  timestamp?: string;
  answers: SpokenAnswer[];
}

export function formatSpeakingBlock(session: SpeakingSession) {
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

const errorLine = ({ type, incorrect, suggestion, explanation }: AnswerError) =>
  `- [${type}] "${incorrect}" → ${suggestion} (${explanation})`.replaceAll(/\s+/g, " "); // one line each, for ../history/parse.ts

function evaluationLines({ score, feedback, polished, errors }: Partial<Evaluation>) {
  const lines = ["## Score", String(score ?? ""), "", "## Feedback", feedback ?? "", ""];
  if (polished) lines.push("## Polished version", polished, "");
  lines.push("## Errors");
  lines.push(...(errors?.length ? errors.map(errorLine) : ["(none)"]));
  lines.push("");
  return lines;
}

export { SESSION_HEADER };
