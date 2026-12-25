export const CANONICAL_ERROR_TYPES = Object.freeze([
  "Grammar and Spelling",
  "Elaboration",
  "Tone and Social Conventions",
  "Adherence to Task",
  "Idiomatic Word Choice",
  "Relevance to Discussion",
]);

export const SPEAKING_ERROR_TYPES = Object.freeze([
  "Pronunciation and Intelligibility",
  "Fluency and Pausing",
  "Rhythm and Intonation",
  "Grammar and Word Choice",
  "Elaboration",
  "Idiomatic Word Choice",
  "Task Relevance and Content Development",
]);

/** One improvement to an answer. */
export interface AnswerError {
  type: string;
  incorrect: string;
  suggestion: string;
  explanation: string;
}

export interface Evaluation {
  score: number;
  feedback: string;
  polished: string;
  errors: AnswerError[];
}

export function normalizeSpeakingErrorType(raw: string) {
  return SPEAKING_ERROR_TYPES.includes(raw) ? raw : "Elaboration";
}

export function normalizeScore(raw: unknown) {
  const rawScore = Number(raw);
  const boundedScore = Math.min(
    5,
    Math.max(0, Number.isFinite(rawScore) ? rawScore : 0),
  );
  return Math.round(boundedScore * 2) / 2;
}

const ERROR_TYPE_ALIASES: Record<string, string> = {
  grammar: "Grammar and Spelling",
  spelling: "Grammar and Spelling",
  tone: "Tone and Social Conventions",
  "social conventions": "Tone and Social Conventions",
  adherence: "Adherence to Task",
  task: "Adherence to Task",
  "word choice": "Idiomatic Word Choice",
  idiomatic: "Idiomatic Word Choice",
  relevance: "Relevance to Discussion",
  "discussion relevance": "Relevance to Discussion",
};

/** Same mapping as backend/src/lib/errorTypes.ts normalizeErrorType. */
export function normalizeErrorType(raw: string | null | undefined) {
  const name = String(raw ?? "").trim().toLowerCase();
  return (
    CANONICAL_ERROR_TYPES.find((type) => type.toLowerCase() === name) ??
    ERROR_TYPE_ALIASES[name] ??
    "Elaboration"
  );
}

export function normalizeErrors(errors: unknown, normalizeType: (raw: string) => string = normalizeErrorType) {
  if (!Array.isArray(errors)) return [];
  return errors.map((error: Partial<AnswerError> | null): AnswerError => ({
    type: normalizeType(error?.type ?? ""),
    incorrect: String(error?.incorrect ?? ""),
    suggestion: String(error?.suggestion ?? ""),
    explanation: String(error?.explanation ?? ""),
  }));
}

/** @param parsed Gemini JSON */
export function parseEvaluation(parsed: any, normalizeType?: (raw: string) => string): Evaluation {
  // Without this, a missing score would be saved to the Doc as a real 0.
  if (parsed.score == null || !Number.isFinite(Number(parsed.score))) {
    throw new Error("Evaluation response missing score");
  }
  return {
    score: normalizeScore(parsed.score),
    feedback: String(parsed.feedback ?? ""),
    polished: String(parsed.polished ?? "").trim(),
    errors: normalizeErrors(parsed.errors, normalizeType),
  };
}
